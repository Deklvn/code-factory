// Piano dei pasti e lista della spesa. Solo logica: ricette e prodotti
// arrivano come parametri (in pagina sono quelli di dati.js).

const TIPI_PASTO = ["colazione", "pranzo", "cena", "spuntino"];

const NOMI_PASTI = {
  colazione: "Colazione",
  pranzo: "Pranzo",
  cena: "Cena",
  spuntino: "Spuntino",
};

// Quota delle calorie giornaliere per ogni pasto.
const RIPARTIZIONE_PASTI = { colazione: 0.25, pranzo: 0.35, cena: 0.3, spuntino: 0.1 };

// Un piatto si scala al massimo fino a metà o al doppio della porzione base.
const FATTORE_MINIMO = 0.5;
const FATTORE_MASSIMO = 2;

function trovaProdotto(prodotti, id) {
  const prodotto = prodotti[id];
  if (!prodotto) throw new Error(`Prodotto sconosciuto: ${id}`);
  return prodotto;
}

// Calorie e macronutrienti di una lista di ingredienti [[id, grammi], ...].
function valoriIngredienti(ingredienti, prodotti) {
  const totale = { kcal: 0, proteine: 0, carboidrati: 0, grassi: 0 };
  for (const [id, grammi] of ingredienti) {
    const prodotto = trovaProdotto(prodotti, id);
    for (const chiave of Object.keys(totale)) {
      totale[chiave] += (prodotto[chiave] * grammi) / 100;
    }
  }
  return {
    kcal: Math.round(totale.kcal),
    proteine: Math.round(totale.proteine),
    carboidrati: Math.round(totale.carboidrati),
    grassi: Math.round(totale.grassi),
  };
}

// Le quantità piccole (olio, miele...) si arrotondano al grammo, le altre a 5 g.
function arrotondaGrammi(grammi) {
  if (grammi < 20) return Math.max(1, Math.round(grammi));
  return Math.round(grammi / 5) * 5;
}

// Scala una ricetta per avvicinarsi a `kcalObiettivo`.
function scalaRicetta(ricetta, kcalObiettivo, prodotti) {
  const base = valoriIngredienti(ricetta.ingredienti, prodotti);
  const grezzo = kcalObiettivo / base.kcal;
  const limitato = Math.min(FATTORE_MASSIMO, Math.max(FATTORE_MINIMO, grezzo));
  const fattore = Math.round(limitato * 20) / 20;

  const ingredienti = ricetta.ingredienti.map(([id, grammi]) => [id, arrotondaGrammi(grammi * fattore)]);
  return {
    ricetta,
    fattore,
    kcalObiettivo: Math.round(kcalObiettivo),
    ingredienti,
    valori: valoriIngredienti(ingredienti, prodotti),
  };
}

// Le ricette di un tipo di pasto, eventualmente solo vegetariane.
function ricetteDisponibili(ricette, tipo, vegetariano = false) {
  return ricette.filter((r) => r.tipo === tipo && (!vegetariano || r.vegetariana));
}

// Piano di un giorno. `scelte` indica per ogni pasto quale ricetta usare
// (indice nella lista disponibile); `giorno` fa ruotare le ricette nella settimana.
function pianoGiornaliero(target, { ricette, prodotti, vegetariano = false, scelte = {}, giorno = 0 }) {
  const pasti = [];
  for (const tipo of TIPI_PASTO) {
    const disponibili = ricetteDisponibili(ricette, tipo, vegetariano);
    if (disponibili.length === 0) continue;
    const indice = ((((scelte[tipo] || 0) + giorno) % disponibili.length) + disponibili.length) % disponibili.length;
    pasti.push({ tipo, ...scalaRicetta(disponibili[indice], target * RIPARTIZIONE_PASTI[tipo], prodotti) });
  }

  const totale = { kcal: 0, proteine: 0, carboidrati: 0, grassi: 0 };
  for (const pasto of pasti) {
    for (const chiave of Object.keys(totale)) totale[chiave] += pasto.valori[chiave];
  }
  return { pasti, totale };
}

// Piani di `giorni` giorni consecutivi, con le ricette che ruotano ogni giorno.
function pianoSettimanale(target, opzioni, giorni = 7) {
  return Array.from({ length: giorni }, (_, giorno) => pianoGiornaliero(target, { ...opzioni, giorno }));
}

function formattaPeso(grammi, unita = "g") {
  if (grammi >= 1000) {
    const grande = unita === "ml" ? "l" : "kg";
    return `${(grammi / 1000).toLocaleString("it-IT", { maximumFractionDigits: 1 })} ${grande}`;
  }
  return `${Math.round(grammi)} ${unita}`;
}

// Quantità leggibile, ad esempio "120 g (circa 2 uova)".
function descriviQuantita(grammi, prodotto) {
  let testo = formattaPeso(grammi, prodotto.unita);
  if (prodotto.pezzo) {
    const pezzi = Math.max(1, Math.round((grammi / prodotto.pezzo.grammi) * 2) / 2);
    const nome = pezzi === 1 ? prodotto.pezzo.singolare : prodotto.pezzo.plurale;
    testo += ` (circa ${pezzi.toLocaleString("it-IT")} ${nome})`;
  }
  return testo;
}

// Lista della spesa per una serie di piani giornalieri.
// costoSpesa: quanto si paga comprando confezioni intere.
// costoConsumato: il valore di quello che si mangia davvero nel periodo.
function listaSpesa(piani, prodotti, ordineCategorie = []) {
  const grammiPerProdotto = new Map();
  for (const piano of piani) {
    for (const pasto of piano.pasti) {
      for (const [id, grammi] of pasto.ingredienti) {
        grammiPerProdotto.set(id, (grammiPerProdotto.get(id) || 0) + grammi);
      }
    }
  }

  const voci = [...grammiPerProdotto].map(([id, grammi]) => {
    const prodotto = trovaProdotto(prodotti, id);
    if (prodotto.sfuso) {
      const costo = (grammi / 1000) * prodotto.prezzo;
      return {
        id,
        nome: prodotto.nome,
        categoria: prodotto.categoria,
        grammi,
        daComprare: descriviQuantita(grammi, prodotto),
        confezioni: null,
        costoSpesa: costo,
        costoConsumato: costo,
      };
    }
    const confezioni = Math.ceil(grammi / prodotto.confezione);
    return {
      id,
      nome: prodotto.nome,
      categoria: prodotto.categoria,
      grammi,
      daComprare:
        `${confezioni} ${confezioni === 1 ? "confezione" : "confezioni"} da ` +
        formattaPeso(prodotto.confezione, prodotto.unita),
      confezioni,
      costoSpesa: confezioni * prodotto.prezzo,
      costoConsumato: (grammi / prodotto.confezione) * prodotto.prezzo,
    };
  });

  const posizione = (categoria) => {
    const i = ordineCategorie.indexOf(categoria);
    return i === -1 ? ordineCategorie.length : i;
  };
  voci.sort((a, b) => posizione(a.categoria) - posizione(b.categoria) || a.nome.localeCompare(b.nome, "it"));

  const arrotondaEuro = (n) => Math.round(n * 100) / 100;
  return {
    voci: voci.map((v) => ({ ...v, costoSpesa: arrotondaEuro(v.costoSpesa), costoConsumato: arrotondaEuro(v.costoConsumato) })),
    totaleSpesa: arrotondaEuro(voci.reduce((s, v) => s + v.costoSpesa, 0)),
    totaleConsumato: arrotondaEuro(voci.reduce((s, v) => s + v.costoConsumato, 0)),
  };
}

function formattaEuro(euro) {
  return euro.toLocaleString("it-IT", { style: "currency", currency: "EUR" });
}

if (typeof module !== "undefined" && module.exports) {
  module.exports = {
    TIPI_PASTO,
    NOMI_PASTI,
    RIPARTIZIONE_PASTI,
    valoriIngredienti,
    arrotondaGrammi,
    scalaRicetta,
    ricetteDisponibili,
    pianoGiornaliero,
    pianoSettimanale,
    formattaPeso,
    descriviQuantita,
    listaSpesa,
    formattaEuro,
  };
}
