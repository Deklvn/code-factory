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

function archivioPredefinito() {
  return globalThis.localStorage;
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

// In Node (test) esporta le funzioni; nel browser restano globali per app.js.
if (typeof module !== "undefined" && module.exports) {
  module.exports = {
    CHIAVE,
    caricaSessioni,
    sessioneAttiva,
    avvia,
    ferma,
    durata,
    formattaDurata,
  };
}
