const { test } = require("node:test");
const assert = require("node:assert/strict");

const {
  CHIAVE,
  caricaSessioni,
  sessioneAttiva,
  avvia,
  ferma,
  durata,
  formattaDurata,
} = require("../docs/tracker.js");

// Imita il localStorage del browser tenendo i dati in memoria.
function creaArchivio(iniziale = {}) {
  const dati = { ...iniziale };
  return {
    getItem: (chiave) => (chiave in dati ? dati[chiave] : null),
    setItem: (chiave, valore) => {
      dati[chiave] = String(valore);
    },
  };
}

const ORE_9 = new Date("2026-12-18T09:00:00Z");
const ORE_10_30 = new Date("2026-12-18T10:30:00Z");

test("senza sessioni salvate non c'è nessuna sessione attiva", () => {
  const archivio = creaArchivio();
  assert.deepEqual(caricaSessioni(archivio), []);
  assert.equal(sessioneAttiva(archivio), null);
});

test("avvia crea una sessione aperta e la salva", () => {
  const archivio = creaArchivio();
  const sessione = avvia("Analisi 1", ORE_9, archivio);

  assert.deepEqual(sessione, {
    materia: "Analisi 1",
    inizio: "2026-12-18T09:00:00.000Z",
    fine: null,
  });
  assert.deepEqual(JSON.parse(archivio.getItem(CHIAVE)), [sessione]);
  assert.deepEqual(sessioneAttiva(archivio), sessione);
});

test("avvia toglie gli spazi intorno al nome della materia", () => {
  const archivio = creaArchivio();
  assert.equal(avvia("  Algebra e Geometria ", ORE_9, archivio).materia, "Algebra e Geometria");
});

test("avvia rifiuta una materia vuota", () => {
  const archivio = creaArchivio();
  assert.throws(() => avvia("   ", ORE_9, archivio), /materia/);
  assert.equal(archivio.getItem(CHIAVE), null);
});

test("avvia rifiuta un orario non valido", () => {
  const archivio = creaArchivio();
  assert.throws(() => avvia("Altro", "09:00", archivio), TypeError);
  assert.throws(() => avvia("Altro", new Date("non è una data"), archivio), TypeError);
});

test("non si può avviare una sessione se ce n'è già una aperta", () => {
  const archivio = creaArchivio();
  avvia("Analisi 1", ORE_9, archivio);
  assert.throws(() => avvia("Programmazione in C", ORE_10_30, archivio), /Analisi 1/);
  assert.equal(caricaSessioni(archivio).length, 1);
});

test("ferma chiude la sessione aperta", () => {
  const archivio = creaArchivio();
  avvia("Programmazione in C", ORE_9, archivio);
  const sessione = ferma(ORE_10_30, archivio);

  assert.equal(sessione.fine, "2026-12-18T10:30:00.000Z");
  assert.equal(sessioneAttiva(archivio), null);
  assert.deepEqual(caricaSessioni(archivio), [sessione]);
});

test("ferma senza sessioni aperte dà errore", () => {
  const archivio = creaArchivio();
  assert.throws(() => ferma(ORE_9, archivio), /Nessuna sessione aperta/);

  avvia("Altro", ORE_9, archivio);
  ferma(ORE_10_30, archivio);
  assert.throws(() => ferma(ORE_10_30, archivio), /Nessuna sessione aperta/);
});

test("ferma rifiuta un orario precedente all'inizio", () => {
  const archivio = creaArchivio();
  avvia("Analisi 1", ORE_10_30, archivio);
  assert.throws(() => ferma(ORE_9, archivio), /precedente/);
  assert.notEqual(sessioneAttiva(archivio), null);
});

test("dopo ferma si può avviare una nuova sessione", () => {
  const archivio = creaArchivio();
  avvia("Analisi 1", ORE_9, archivio);
  ferma(ORE_10_30, archivio);
  avvia("Altro", ORE_10_30, archivio);

  const sessioni = caricaSessioni(archivio);
  assert.equal(sessioni.length, 2);
  assert.equal(sessioneAttiva(archivio).materia, "Altro");
});

test("durata di una sessione aperta si calcola fino all'orario dato", () => {
  const archivio = creaArchivio();
  const sessione = avvia("Analisi 1", ORE_9, archivio);
  assert.equal(durata(sessione, ORE_10_30), 90 * 60 * 1000);
});

test("durata di una sessione chiusa usa l'orario di fine", () => {
  const archivio = creaArchivio();
  avvia("Analisi 1", ORE_9, archivio);
  const sessione = ferma(ORE_10_30, archivio);
  assert.equal(durata(sessione, new Date("2026-12-19T00:00:00Z")), 90 * 60 * 1000);
  assert.equal(durata(sessione), 90 * 60 * 1000);
});

test("durata non è mai negativa", () => {
  const sessione = { materia: "Altro", inizio: ORE_10_30.toISOString(), fine: null };
  assert.equal(durata(sessione, ORE_9), 0);
});

test("formattaDurata scrive ore, minuti e secondi a due cifre", () => {
  assert.equal(formattaDurata(0), "00:00:00");
  assert.equal(formattaDurata(999), "00:00:00");
  assert.equal(formattaDurata(61 * 1000), "00:01:01");
  assert.equal(formattaDurata((2 * 3600 + 5 * 60 + 9) * 1000), "02:05:09");
  assert.equal(formattaDurata(125 * 3600 * 1000), "125:00:00");
});

test("dati salvati non validi vengono ignorati", () => {
  assert.deepEqual(caricaSessioni(creaArchivio({ [CHIAVE]: "{non json" })), []);
  assert.deepEqual(caricaSessioni(creaArchivio({ [CHIAVE]: '{"a":1}' })), []);
});

test("senza archivio esplicito usa il localStorage globale", () => {
  const descrittore = Object.getOwnPropertyDescriptor(globalThis, "localStorage");
  const archivio = creaArchivio();
  Object.defineProperty(globalThis, "localStorage", { value: archivio, configurable: true });
  try {
    avvia("Analisi 1", ORE_9);
    assert.equal(sessioneAttiva().materia, "Analisi 1");
    ferma(ORE_10_30);
    assert.equal(JSON.parse(archivio.getItem(CHIAVE))[0].fine, "2026-12-18T10:30:00.000Z");
  } finally {
    if (descrittore) {
      Object.defineProperty(globalThis, "localStorage", descrittore);
    } else {
      delete globalThis.localStorage;
    }
  }
});
