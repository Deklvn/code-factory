// Collega la pagina alla logica di tracker.js (caricato prima di questo file).

const selettore = document.getElementById("materia");
const pulsanteStart = document.getElementById("start");
const pulsanteStop = document.getElementById("stop");
const testoMateria = document.getElementById("materia-attiva");
const testoTempo = document.getElementById("tempo");
const testoMessaggio = document.getElementById("messaggio");

let timer = null;

function mostraMessaggio(testo) {
  testoMessaggio.textContent = testo;
}

function aggiornaTempo() {
  const sessione = sessioneAttiva();
  testoTempo.textContent = formattaDurata(sessione ? durata(sessione, new Date()) : 0);
}

function aggiornaPagina() {
  const sessione = sessioneAttiva();

  pulsanteStart.disabled = sessione !== null;
  pulsanteStop.disabled = sessione === null;
  selettore.disabled = sessione !== null;

  clearInterval(timer);
  timer = null;

  if (sessione) {
    selettore.value = sessione.materia;
    testoMateria.textContent = `Stai studiando: ${sessione.materia}`;
    aggiornaTempo();
    timer = setInterval(aggiornaTempo, 1000);
  } else {
    testoMateria.textContent = "Nessuna sessione attiva";
  }
}

pulsanteStart.addEventListener("click", () => {
  try {
    avvia(selettore.value, new Date());
    mostraMessaggio("");
  } catch (errore) {
    mostraMessaggio(errore.message);
  }
  aggiornaPagina();
});

pulsanteStop.addEventListener("click", () => {
  try {
    const sessione = ferma(new Date());
    aggiornaPagina();
    testoTempo.textContent = formattaDurata(durata(sessione));
    testoMateria.textContent = `Sessione di ${sessione.materia} terminata`;
    mostraMessaggio("");
  } catch (errore) {
    mostraMessaggio(errore.message);
    aggiornaPagina();
  }
});

// Il telefono può sospendere il timer quando la pagina è in background:
// al ritorno si ricalcola subito il tempo dall'orario di inizio salvato.
document.addEventListener("visibilitychange", () => {
  if (!document.hidden) aggiornaPagina();
});

// Se la pagina è aperta in un'altra scheda, resta allineata.
window.addEventListener("storage", aggiornaPagina);

aggiornaPagina();
