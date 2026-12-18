// Logica del tracker delle sessioni di studio, senza dipendenze dalla pagina.
//
// Ogni sessione è un oggetto con le chiavi:
//   materia: nome della materia
//   inizio:  orario di inizio, stringa ISO (es. "2026-12-18T09:00:00.000Z")
//   fine:    orario di fine, stringa ISO, oppure null se la sessione è ancora aperta
//
// Le funzioni ricevono l'orario come parametro (un Date) e salvano le sessioni
// nel localStorage del browser. L'ultimo parametro, `archivio`, permette di
// usare un altro oggetto con getItem/setItem al posto del localStorage (nei test).

const CHIAVE = "sessioni-studio";
const CHIAVE_MATERIE = "materie-studio";
const MATERIE_PREDEFINITE = [
  "Analisi 1",
  "Algebra e Geometria",
  "Programmazione in C",
  "Altro",
];
const LUNGHEZZA_MASSIMA_MATERIA = 40;

function archivioPredefinito() {
  return globalThis.localStorage;
}

function caricaMaterieAggiunte(archivio) {
  const testo = archivio.getItem(CHIAVE_MATERIE);
  if (!testo) return [];
  try {
    const materie = JSON.parse(testo);
    return Array.isArray(materie) ? materie.filter((m) => typeof m === "string") : [];
  } catch {
    return [];
  }
}

// Restituisce tutte le materie: prima le predefinite, poi quelle aggiunte.
function elencoMaterie(archivio = archivioPredefinito()) {
  return [...MATERIE_PREDEFINITE, ...caricaMaterieAggiunte(archivio)];
}

// Aggiunge una nuova materia all'elenco e restituisce il nome salvato.
function aggiungiMateria(nome, archivio = archivioPredefinito()) {
  if (typeof nome !== "string" || nome.trim() === "") {
    throw new Error("Il nome della materia non può essere vuoto.");
  }
  const pulito = nome.trim().replace(/\s+/g, " ");
  if (pulito.length > LUNGHEZZA_MASSIMA_MATERIA) {
    throw new Error(
      `Il nome della materia può avere al massimo ${LUNGHEZZA_MASSIMA_MATERIA} caratteri.`
    );
  }
  const giaPresente = elencoMaterie(archivio).some(
    (m) => m.toLocaleLowerCase("it") === pulito.toLocaleLowerCase("it")
  );
  if (giaPresente) {
    throw new Error(`La materia "${pulito}" è già nell'elenco.`);
  }

  const aggiunte = caricaMaterieAggiunte(archivio);
  aggiunte.push(pulito);
  archivio.setItem(CHIAVE_MATERIE, JSON.stringify(aggiunte));
  return pulito;
}

function caricaSessioni(archivio = archivioPredefinito()) {
  const testo = archivio.getItem(CHIAVE);
  if (!testo) return [];
  try {
    const sessioni = JSON.parse(testo);
    return Array.isArray(sessioni) ? sessioni : [];
  } catch {
    return [];
  }
}

function salvaSessioni(sessioni, archivio) {
  archivio.setItem(CHIAVE, JSON.stringify(sessioni));
}

function controllaOrario(ora) {
  if (!(ora instanceof Date) || Number.isNaN(ora.getTime())) {
    throw new TypeError("L'orario deve essere un Date valido.");
  }
}

// Restituisce la sessione aperta, oppure null se non ce n'è una attiva.
function sessioneAttiva(archivio = archivioPredefinito()) {
  const sessioni = caricaSessioni(archivio);
  const ultima = sessioni[sessioni.length - 1];
  return ultima && ultima.fine === null ? ultima : null;
}

// Avvia una sessione per `materia` all'orario `ora` e la restituisce.
function avvia(materia, ora, archivio = archivioPredefinito()) {
  if (typeof materia !== "string" || materia.trim() === "") {
    throw new Error("La materia non può essere vuota.");
  }
  controllaOrario(ora);

  const sessioni = caricaSessioni(archivio);
  const ultima = sessioni[sessioni.length - 1];
  const aperta = ultima && ultima.fine === null ? ultima : null;
  if (aperta) {
    throw new Error(
      `C'è già una sessione aperta per "${aperta.materia}": fermala prima di iniziarne un'altra.`
    );
  }

  const sessione = { materia: materia.trim(), inizio: ora.toISOString(), fine: null };
  sessioni.push(sessione);
  salvaSessioni(sessioni, archivio);
  return sessione;
}

// Ferma la sessione aperta all'orario `ora` e la restituisce.
function ferma(ora, archivio = archivioPredefinito()) {
  controllaOrario(ora);

  const sessioni = caricaSessioni(archivio);
  const sessione = sessioni[sessioni.length - 1];
  if (!sessione || sessione.fine !== null) {
    throw new Error("Nessuna sessione aperta da fermare.");
  }
  if (ora.getTime() < new Date(sessione.inizio).getTime()) {
    throw new Error("L'orario di fine è precedente all'inizio della sessione.");
  }

  sessione.fine = ora.toISOString();
  salvaSessioni(sessioni, archivio);
  return sessione;
}

// Durata di una sessione in millisecondi. Se la sessione è ancora aperta
// si calcola fino a `ora`; se è chiusa si usa il suo orario di fine.
function durata(sessione, ora) {
  const inizio = new Date(sessione.inizio).getTime();
  let fine;
  if (sessione.fine !== null) {
    fine = new Date(sessione.fine).getTime();
  } else {
    controllaOrario(ora);
    fine = ora.getTime();
  }
  return Math.max(0, fine - inizio);
}

// Formatta una durata in millisecondi come "hh:mm:ss".
function formattaDurata(millisecondi) {
  const secondiTotali = Math.floor(millisecondi / 1000);
  const ore = Math.floor(secondiTotali / 3600);
  const minuti = Math.floor((secondiTotali % 3600) / 60);
  const secondi = secondiTotali % 60;
  return [ore, minuti, secondi].map((n) => String(n).padStart(2, "0")).join(":");
}

const FRASI_MOTIVAZIONALI = [
  "Un'ora di studio oggi vale tre ore di panico prima dell'esame.",
  "Non serve essere perfetti, serve essere costanti.",
  "Ogni esercizio che finisci è un esercizio in meno all'esame.",
  "Il tuo io del giorno dell'esame ti ringrazierà.",
  "Inizia con 25 minuti: il difficile è solo cominciare.",
  "Anche i limiti notevoli, prima o poi, diventano notevolmente facili.",
  "Un segmentation fault oggi è un bug in meno domani.",
  "Le matrici non si invertono da sole: forza!",
  "Piccoli passi ogni giorno fanno grandi risultati a fine semestre.",
  "Chiudi i social, apri il libro: ce la puoi fare.",
  "Non hai bisogno di motivazione, hai bisogno di cominciare. La motivazione arriva dopo.",
  "Ogni esperto è stato un principiante che non ha mollato.",
];

// Sceglie una frase a caso, diversa da `precedente` quando possibile.
// `casuale` restituisce un numero in [0, 1); di default è Math.random.
function fraseMotivazionale(precedente = null, casuale = Math.random) {
  const candidate = FRASI_MOTIVAZIONALI.filter((frase) => frase !== precedente);
  const indice = Math.min(Math.floor(casuale() * candidate.length), candidate.length - 1);
  return candidate[indice];
}

// In Node (test) esporta le funzioni; nel browser restano globali per app.js.
if (typeof module !== "undefined" && module.exports) {
  module.exports = {
    CHIAVE,
    CHIAVE_MATERIE,
    MATERIE_PREDEFINITE,
    FRASI_MOTIVAZIONALI,
    fraseMotivazionale,
    elencoMaterie,
    aggiungiMateria,
    caricaSessioni,
    sessioneAttiva,
    avvia,
    ferma,
    durata,
    formattaDurata,
  };
}
