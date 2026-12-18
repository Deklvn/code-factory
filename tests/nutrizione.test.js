const { test, describe } = require("node:test");
const assert = require("node:assert/strict");

const calcoli = require("../docs/nutrizione/calcoli.js");
const { PRODOTTI, CATEGORIE_SPESA, RICETTE } = require("../docs/nutrizione/dati.js");
const pasti = require("../docs/nutrizione/pasti.js");
const supermercati = require("../docs/nutrizione/supermercati.js");

const UOMO = { sesso: "maschio", eta: 30, peso: 80, altezza: 180, attivita: "moderato", obiettivo: "mantenere" };
const DONNA = { sesso: "femmina", eta: 25, peso: 60, altezza: 165, attivita: "sedentario", obiettivo: "perdere" };

describe("calcoli: validazione del profilo", () => {
  test("accetta numeri scritti come testo, anche con la virgola", () => {
    const profilo = calcoli.validaProfilo({ ...UOMO, eta: "30", peso: "80,5", altezza: "180" });
    assert.equal(profilo.eta, 30);
    assert.equal(profilo.peso, 80.5);
    assert.equal(profilo.altezza, 180);
  });

  test("rifiuta i minorenni con un messaggio che rimanda al medico", () => {
    assert.throws(() => calcoli.validaProfilo({ ...UOMO, eta: 17 }), /18 anni.*medico/s);
  });

  test("rifiuta valori mancanti o fuori dai limiti", () => {
    assert.throws(() => calcoli.validaProfilo({ ...UOMO, sesso: "" }), /sesso/);
    assert.throws(() => calcoli.validaProfilo({ ...UOMO, eta: "" }), /età/);
    assert.throws(() => calcoli.validaProfilo({ ...UOMO, eta: undefined }), /età/);
    assert.throws(() => calcoli.validaProfilo({ ...UOMO, peso: "" }), /peso/);
    assert.throws(() => calcoli.validaProfilo({ ...UOMO, altezza: " " }), /altezza/);
    assert.throws(() => calcoli.validaProfilo({ ...UOMO, eta: 101 }), /100/);
    assert.throws(() => calcoli.validaProfilo({ ...UOMO, peso: 20 }), /peso/);
    assert.throws(() => calcoli.validaProfilo({ ...UOMO, altezza: 250 }), /altezza/);
    assert.throws(() => calcoli.validaProfilo({ ...UOMO, attivita: "boh" }), /attività/);
    assert.throws(() => calcoli.validaProfilo({ ...UOMO, obiettivo: "boh" }), /obiettivo/);
  });
});

describe("calcoli: fabbisogno", () => {
  test("metabolismo basale con Mifflin-St Jeor", () => {
    assert.equal(calcoli.metabolismoBasale(UOMO), 1780);
    assert.equal(calcoli.metabolismoBasale(DONNA), 1345.25);
  });

  test("mantenimento: il target è il fabbisogno con l'attività", () => {
    const f = calcoli.calcolaFabbisogno(UOMO);
    assert.equal(f.bmr, 1780);
    assert.equal(f.tdee, 2759);
    assert.equal(f.target, 2759);
    assert.equal(f.bmi, 24.7);
    assert.equal(f.categoriaBmi, "Normopeso");
    assert.deepEqual(f.avvisi, []);
  });

  test("perdere peso toglie il 20%, aumentare aggiunge il 10%", () => {
    assert.equal(calcoli.calcolaFabbisogno({ ...UOMO, obiettivo: "perdere" }).target, 2207);
    assert.equal(calcoli.calcolaFabbisogno({ ...UOMO, obiettivo: "aumentare" }).target, 3035);
    assert.equal(calcoli.calcolaFabbisogno(DONNA).target, 1291);
  });

  test("il deficit non supera le 750 kcal", () => {
    const f = calcoli.calcolaFabbisogno({
      sesso: "maschio",
      eta: 25,
      peso: 150,
      altezza: 190,
      attivita: "molto_attivo",
      obiettivo: "perdere",
    });
    assert.equal(f.tdee - f.target, 750);
  });

  test("il target non scende sotto la soglia minima", () => {
    const f = calcoli.calcolaFabbisogno({
      sesso: "femmina",
      eta: 70,
      peso: 45,
      altezza: 150,
      attivita: "sedentario",
      obiettivo: "perdere",
    });
    // Il mantenimento (1052) è già sotto 1200: il target resta al mantenimento.
    assert.equal(f.target, f.tdee);
    assert.equal(f.avvisi.length, 1);
    assert.match(f.avvisi[0], /alzato/);
  });

  test("chi è sottopeso non riceve un target per dimagrire", () => {
    const f = calcoli.calcolaFabbisogno({ ...DONNA, peso: 45, altezza: 170 });
    assert.equal(f.categoriaBmi, "Sottopeso");
    assert.equal(f.obiettivo, "mantenere");
    assert.equal(f.target, f.tdee);
    assert.match(f.avvisi[0], /18,5/);
  });

  test("con BMI da 35 in su consiglia di farsi seguire", () => {
    const f = calcoli.calcolaFabbisogno({ ...UOMO, eta: 40, peso: 130, altezza: 175, obiettivo: "perdere" });
    assert.equal(f.categoriaBmi, "Obesità");
    assert.ok(f.avvisi.some((a) => /medico o da un dietista/.test(a)));
  });

  test("macronutrienti: le calorie tornano con il target", () => {
    const f = calcoli.calcolaFabbisogno(UOMO);
    assert.deepEqual(f.macro, { proteine: 112, grassi: 86, carboidrati: 384 });
    const somma = f.macro.proteine * 4 + f.macro.carboidrati * 4 + f.macro.grassi * 9;
    assert.ok(Math.abs(somma - f.target) < 10);
  });

  test("le proteine si calcolano sul peso a BMI 25 se il BMI è più alto", () => {
    const macro = calcoli.calcolaMacro({ peso: 130, altezza: 175 }, 2500, "perdere");
    assert.equal(macro.proteine, 138);
  });
});

describe("calcoli: movimento e allenamento", () => {
  test("il livello dipende dall'attività", () => {
    assert.equal(calcoli.livelloAllenamento("sedentario"), "principiante");
    assert.equal(calcoli.livelloAllenamento("moderato"), "intermedio");
    assert.equal(calcoli.livelloAllenamento("molto_attivo"), "avanzato");
  });

  test("consigli di movimento in linea con l'OMS", () => {
    const m = calcoli.consigliMovimento(DONNA);
    assert.equal(m.minutiModerati, 300);
    assert.equal(m.giorniForza, 2);
    assert.equal(m.equilibrio, false);
    assert.ok(m.minutiModerati >= 150);
  });

  test("dopo i 65 anni aggiunge l'equilibrio", () => {
    const m = calcoli.consigliMovimento({ ...UOMO, eta: 70 });
    assert.equal(m.equilibrio, true);
    assert.ok(m.consigli.some((c) => /65 anni/.test(c)));
  });

  test("il piano ha 7 giorni e rispetta i giorni di forza consigliati", () => {
    for (const obiettivo of Object.keys(calcoli.OBIETTIVI)) {
      for (const attivita of Object.keys(calcoli.LIVELLI_ATTIVITA)) {
        const profilo = { ...UOMO, attivita, obiettivo };
        const piano = calcoli.pianoAllenamento(profilo);
        const { giorniForza } = calcoli.consigliMovimento(profilo);
        assert.equal(piano.length, 7);
        assert.ok(piano.filter((g) => g.tipo === "forza").length <= giorniForza);
        assert.ok(piano.some((g) => g.tipo === "riposo"));
        for (const giorno of piano) assert.ok(giorno.attivita.length > 0);
      }
    }
  });

  test("principiante che vuole dimagrire: 2 giorni di forza, il terzo diventa attivo", () => {
    const piano = calcoli.pianoAllenamento(DONNA);
    assert.equal(piano.filter((g) => g.tipo === "forza").length, 2);
    assert.equal(piano[4].tipo, "attivo");
    assert.equal(piano[0].giorno, "Lunedì");
  });

  test("dopo i 65 anni il giorno attivo diventa equilibrio", () => {
    const piano = calcoli.pianoAllenamento({ ...DONNA, eta: 70 });
    assert.equal(piano[4].tipo, "equilibrio");
    const forza = piano.find((g) => g.tipo === "forza");
    assert.ok(forza.attivita.some((a) => /Equilibrio/.test(a)));
  });
});

describe("dati", () => {
  test("ogni ingrediente delle ricette esiste tra i prodotti", () => {
    for (const ricetta of RICETTE) {
      for (const [id, grammi] of ricetta.ingredienti) {
        assert.ok(PRODOTTI[id], `${ricetta.id}: prodotto ${id} mancante`);
        assert.ok(grammi > 0);
      }
      assert.ok(ricetta.passaggi.length > 0);
    }
  });

  test("ogni prodotto ha prezzo, categoria nota e confezione se non è sfuso", () => {
    for (const [id, p] of Object.entries(PRODOTTI)) {
      assert.ok(p.prezzo > 0, id);
      assert.ok(CATEGORIE_SPESA.includes(p.categoria), id);
      assert.ok(p.sfuso || p.confezione > 0, id);
      // Le calorie devono essere coerenti con i macronutrienti (entro il 20%, per fibre e alcol).
      const stima = p.proteine * 4 + p.carboidrati * 4 + p.grassi * 9;
      assert.ok(Math.abs(stima - p.kcal) <= p.kcal * 0.2 + 5, `${id}: ${stima} vs ${p.kcal}`);
    }
  });

  test("ogni pasto ha almeno due ricette, anche vegetariane", () => {
    for (const tipo of pasti.TIPI_PASTO) {
      assert.ok(pasti.ricetteDisponibili(RICETTE, tipo).length >= 2, tipo);
      assert.ok(pasti.ricetteDisponibili(RICETTE, tipo, true).length >= 2, `${tipo} vegetariano`);
    }
  });

  test("gli id delle ricette sono unici", () => {
    const id = RICETTE.map((r) => r.id);
    assert.equal(new Set(id).size, id.length);
  });
});

describe("pasti", () => {
  test("valori di una lista di ingredienti", () => {
    assert.deepEqual(pasti.valoriIngredienti([["olio", 10]], PRODOTTI), {
      kcal: 90,
      proteine: 0,
      carboidrati: 0,
      grassi: 10,
    });
    assert.throws(() => pasti.valoriIngredienti([["inesistente", 10]], PRODOTTI), /sconosciuto/);
  });

  test("arrotondamento dei grammi", () => {
    assert.equal(pasti.arrotondaGrammi(0.2), 1);
    assert.equal(pasti.arrotondaGrammi(7.4), 7);
    assert.equal(pasti.arrotondaGrammi(123), 125);
  });

  test("scalaRicetta si avvicina alle calorie richieste", () => {
    const ricetta = RICETTE.find((r) => r.id === "pasta-tonno");
    const scalata = pasti.scalaRicetta(ricetta, 700, PRODOTTI);
    assert.ok(Math.abs(scalata.valori.kcal - 700) < 50, `${scalata.valori.kcal}`);
    assert.equal(scalata.ricetta, ricetta);
  });

  test("scalaRicetta non va oltre il doppio o sotto la metà", () => {
    const ricetta = RICETTE.find((r) => r.id === "mela-mandorle");
    assert.equal(pasti.scalaRicetta(ricetta, 10000, PRODOTTI).fattore, 2);
    assert.equal(pasti.scalaRicetta(ricetta, 1, PRODOTTI).fattore, 0.5);
  });

  test("il piano giornaliero ha 4 pasti vicini al target", () => {
    for (const target of [1800, 2000, 2500]) {
      const piano = pasti.pianoGiornaliero(target, { ricette: RICETTE, prodotti: PRODOTTI });
      assert.deepEqual(
        piano.pasti.map((p) => p.tipo),
        ["colazione", "pranzo", "cena", "spuntino"]
      );
      assert.ok(Math.abs(piano.totale.kcal - target) <= target * 0.1, `${target}: ${piano.totale.kcal}`);
    }
  });

  test("scelte e giorno cambiano la ricetta, anche con indici negativi", () => {
    const opzioni = { ricette: RICETTE, prodotti: PRODOTTI };
    const pranzi = pasti.ricetteDisponibili(RICETTE, "pranzo");
    const pranzo = (extra) => pasti.pianoGiornaliero(2000, { ...opzioni, ...extra }).pasti[1].ricetta;

    assert.equal(pranzo({}), pranzi[0]);
    assert.equal(pranzo({ scelte: { pranzo: 1 } }), pranzi[1]);
    assert.equal(pranzo({ giorno: 2 }), pranzi[2]);
    assert.equal(pranzo({ scelte: { pranzo: -1 } }), pranzi[pranzi.length - 1]);
    assert.equal(pranzo({ scelte: { pranzo: pranzi.length } }), pranzi[0]);
  });

  test("con vegetariano usa solo ricette vegetariane", () => {
    const settimana = pasti.pianoSettimanale(2000, { ricette: RICETTE, prodotti: PRODOTTI, vegetariano: true });
    assert.equal(settimana.length, 7);
    for (const giorno of settimana) {
      for (const pasto of giorno.pasti) assert.ok(pasto.ricetta.vegetariana, pasto.ricetta.id);
    }
  });

  test("quantità leggibili", () => {
    assert.equal(pasti.descriviQuantita(120, PRODOTTI.uova), "120 g (circa 2 uova)");
    assert.equal(pasti.descriviQuantita(60, PRODOTTI.uova), "60 g (circa 1 uovo)");
    assert.equal(pasti.descriviQuantita(90, PRODOTTI.uova), "90 g (circa 1,5 uova)");
    assert.equal(pasti.descriviQuantita(1500, PRODOTTI.latte), "1,5 l");
    assert.equal(pasti.formattaPeso(1000), "1 kg");
    assert.equal(pasti.formattaPeso(250), "250 g");
  });

  test("lista della spesa: confezioni intere e costo di quello che si mangia", () => {
    const giorno = { pasti: [{ ingredienti: [["olio", 10], ["banana", 250]] }] };
    const lista = pasti.listaSpesa([giorno, giorno], PRODOTTI, CATEGORIE_SPESA);

    assert.deepEqual(
      lista.voci.map((v) => v.id),
      ["banana", "olio"]
    );
    const [banana, olio] = lista.voci;
    assert.equal(banana.grammi, 500);
    assert.equal(banana.confezioni, null);
    assert.equal(banana.costoSpesa, 0.95);

    assert.equal(olio.grammi, 20);
    assert.equal(olio.confezioni, 1);
    assert.equal(olio.daComprare, "1 confezione da 920 g");
    assert.equal(olio.costoSpesa, 9.9);
    assert.equal(olio.costoConsumato, 0.22);

    assert.equal(lista.totaleSpesa, 10.85);
    assert.equal(lista.totaleConsumato, 1.17);
    assert.match(pasti.formattaEuro(lista.totaleSpesa), /10,85/);
  });

  test("lista della spesa di una settimana vera", () => {
    const settimana = pasti.pianoSettimanale(2000, { ricette: RICETTE, prodotti: PRODOTTI });
    const lista = pasti.listaSpesa(settimana, PRODOTTI, CATEGORIE_SPESA);
    assert.ok(lista.voci.length > 10);
    assert.ok(lista.totaleSpesa >= lista.totaleConsumato);
    // Una settimana da 2000 kcal al giorno dovrebbe costare una cifra realistica.
    assert.ok(lista.totaleConsumato > 25 && lista.totaleConsumato < 120, `${lista.totaleConsumato}`);
  });
});

describe("supermercati", () => {
  const DUOMO = { lat: 45.4642, lon: 9.19 };

  test("distanza tra due punti", () => {
    assert.equal(supermercati.distanzaKm(DUOMO, DUOMO), 0);
    const milanoRoma = supermercati.distanzaKm(DUOMO, { lat: 41.9028, lon: 12.4964 });
    assert.ok(milanoRoma > 470 && milanoRoma < 485, `${milanoRoma}`);
  });

  test("distanze leggibili", () => {
    assert.equal(supermercati.formattaDistanza(0.234), "230 m");
    assert.equal(supermercati.formattaDistanza(2.5), "2,5 km");
  });

  test("query Overpass", () => {
    const query = supermercati.querySupermercati(DUOMO, 1500);
    assert.match(query, /around:1500,45\.4642,9\.19/);
    assert.match(query, /supermarket\|convenience\|greengrocer/);
    assert.match(query, /out center/);
    assert.throws(() => supermercati.querySupermercati({ lat: 100, lon: 0 }), /Coordinate/);
  });

  test("elabora la risposta: nomi, distanze, ordine e scarti", () => {
    const risposta = {
      elements: [
        { type: "way", id: 2, center: { lat: 45.47, lon: 9.19 }, tags: { shop: "supermarket", brand: "Esselunga" } },
        {
          type: "node",
          id: 1,
          lat: 45.465,
          lon: 9.19,
          tags: {
            shop: "convenience",
            name: "Carrefour Express",
            brand: "Carrefour",
            "addr:street": "Via Torino",
            "addr:housenumber": "5",
            "addr:city": "Milano",
          },
        },
        { type: "node", id: 3, lat: 45.466, lon: 9.19, tags: { shop: "bakery", name: "Forno" } },
        { type: "node", id: 4, tags: { shop: "supermarket", name: "Senza coordinate" } },
        { type: "node", id: 5, lat: 45.48, lon: 9.19, tags: { shop: "greengrocer" } },
      ],
    };
    const negozi = supermercati.elaboraSupermercati(risposta, DUOMO);

    assert.deepEqual(
      negozi.map((n) => n.nome),
      ["Carrefour Express", "Esselunga", "Fruttivendolo"]
    );
    assert.equal(negozi[0].tipo, "Minimarket");
    assert.equal(negozi[0].marca, "Carrefour");
    assert.equal(negozi[0].indirizzo, "Via Torino 5, Milano");
    assert.equal(negozi[1].marca, "");
    assert.equal(negozi[1].lat, 45.47);
    assert.ok(negozi[0].distanzaKm < negozi[1].distanzaKm);
    assert.deepEqual(supermercati.elaboraSupermercati({}, DUOMO), []);
  });

  test("link per le indicazioni", () => {
    assert.equal(
      supermercati.linkIndicazioni({ lat: 45.5, lon: 9.2 }),
      "https://www.google.com/maps/dir/?api=1&destination=45.5,9.2"
    );
  });

  test("cercaSupermercati interroga Overpass con una richiesta POST", async () => {
    let richiesta = null;
    const fetchFinto = async (url, opzioni) => {
      richiesta = { url, opzioni };
      return {
        ok: true,
        json: async () => ({ elements: [{ type: "node", id: 1, lat: 45.465, lon: 9.19, tags: { shop: "supermarket", name: "Coop" } }] }),
      };
    };
    const negozi = await supermercati.cercaSupermercati(DUOMO, { raggio: 1000, fetch: fetchFinto });

    assert.equal(richiesta.url, supermercati.OVERPASS_URL);
    assert.equal(richiesta.opzioni.method, "POST");
    assert.match(decodeURIComponent(richiesta.opzioni.body), /^data=.*around:1000,/);
    assert.equal(negozi[0].nome, "Coop");
  });

  test("cercaSupermercati segnala un servizio che non risponde", async () => {
    const fetchFinto = async () => ({ ok: false, json: async () => ({}) });
    await assert.rejects(supermercati.cercaSupermercati(DUOMO, { fetch: fetchFinto }), /non risponde/);
  });

  test("cercaLuogo restituisce le coordinate del primo risultato", async () => {
    let indirizzoChiesto = "";
    const fetchFinto = async (url) => {
      indirizzoChiesto = url;
      return { ok: true, json: async () => [{ lat: "45.4642", lon: "9.19", display_name: "Milano, Lombardia" }] };
    };
    const luogo = await supermercati.cercaLuogo("  Milano ", { fetch: fetchFinto });

    assert.deepEqual(luogo, { lat: 45.4642, lon: 9.19, nome: "Milano, Lombardia" });
    const url = new URL(indirizzoChiesto);
    assert.equal(url.origin + url.pathname, supermercati.NOMINATIM_URL);
    assert.equal(url.searchParams.get("q"), "Milano");
    assert.equal(url.searchParams.get("countrycodes"), "it");
  });

  test("cercaLuogo: testo vuoto o luogo non trovato", async () => {
    let chiamate = 0;
    const fetchVuoto = async () => {
      chiamate += 1;
      return { ok: true, json: async () => [] };
    };
    await assert.rejects(supermercati.cercaLuogo("   ", { fetch: fetchVuoto }), /Scrivi una città/);
    assert.equal(chiamate, 0);
    await assert.rejects(supermercati.cercaLuogo("Xyz", { fetch: fetchVuoto }), /Non ho trovato "Xyz"/);
  });
});
