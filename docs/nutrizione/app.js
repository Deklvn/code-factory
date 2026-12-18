// Collega la pagina alla logica di calcoli.js, dati.js, pasti.js e supermercati.js.
// Tutto è dentro una funzione per non mescolare i nomi con quelli degli altri script.

(() => {
  const CHIAVE_SALVATAGGIO = "nutrizione-profilo";

  const modulo = document.getElementById("profilo");
  const testoErrore = document.getElementById("errore");
  const risultati = document.getElementById("risultati");

  let fabbisogno = null;
  let ultimoProfilo = null;
  let vegetariano = false;
  let scelte = { colazione: 0, pranzo: 0, cena: 0, spuntino: 0 };

  // Crea un elemento. Il testo passa sempre da textContent, mai da innerHTML,
  // perché i nomi dei negozi arrivano da OpenStreetMap.
  function crea(tag, attributi = {}, ...figli) {
    const elemento = document.createElement(tag);
    for (const [chiave, valore] of Object.entries(attributi)) {
      if (chiave === "classe") elemento.className = valore;
      else if (chiave === "testo") elemento.textContent = valore;
      else if (chiave.startsWith("on")) elemento.addEventListener(chiave.slice(2), valore);
      else elemento.setAttribute(chiave, valore);
    }
    for (const figlio of figli) {
      if (figlio === null || figlio === undefined || figlio === false) continue;
      elemento.append(figlio);
    }
    return elemento;
  }

  const kcal = (n) => `${Math.round(n).toLocaleString("it-IT")} kcal`;
  const nomeBreve = (prodotto) => prodotto.nome.replace(/\s*\(.*\)$/, "");

  // --- Salvataggio nel browser ---

  function salva(profilo) {
    try {
      localStorage.setItem(CHIAVE_SALVATAGGIO, JSON.stringify({ ...profilo, vegetariano, scelte }));
    } catch {
      // Navigazione privata o spazio pieno: il piano funziona lo stesso.
    }
  }

  function caricaSalvato() {
    try {
      return JSON.parse(localStorage.getItem(CHIAVE_SALVATAGGIO)) || null;
    } catch {
      return null;
    }
  }

  // --- Modulo ---

  function preparaModulo() {
    for (const [valore, livello] of Object.entries(LIVELLI_ATTIVITA)) {
      modulo.attivita.append(crea("option", { value: valore, testo: `${livello.nome}: ${livello.descrizione}` }));
    }
    for (const [valore, nome] of Object.entries(OBIETTIVI)) {
      modulo.obiettivo.append(crea("option", { value: valore, testo: nome }));
    }
    modulo.attivita.value = "leggero";
    modulo.obiettivo.value = "mantenere";
  }

  function leggiModulo() {
    return {
      sesso: modulo.sesso.value,
      eta: modulo.eta.value,
      peso: modulo.peso.value,
      altezza: modulo.altezza.value,
      attivita: modulo.attivita.value,
      obiettivo: modulo.obiettivo.value,
    };
  }

  function compilaModulo(salvato) {
    for (const campo of ["eta", "peso", "altezza", "attivita", "obiettivo"]) {
      if (salvato[campo] !== undefined) modulo[campo].value = salvato[campo];
    }
    for (const radio of modulo.querySelectorAll('input[name="sesso"]')) {
      radio.checked = radio.value === salvato.sesso;
    }
    modulo.vegetariano.checked = Boolean(salvato.vegetariano);
  }

  function calcola({ scorri }) {
    const profilo = leggiModulo();
    try {
      fabbisogno = calcolaFabbisogno(profilo);
    } catch (errore) {
      testoErrore.textContent = errore.message;
      return;
    }
    testoErrore.textContent = "";
    ultimoProfilo = profilo;
    vegetariano = modulo.vegetariano.checked;

    mostraCalorie();
    mostraAllenamento();
    mostraPasti();
    risultati.hidden = false;
    salva(profilo);

    if (scorri) document.getElementById("sezione-calorie").scrollIntoView();
  }

  modulo.addEventListener("submit", (evento) => {
    evento.preventDefault();
    calcola({ scorri: true });
  });

  // Con il piano già visibile, la spunta "vegetariane" aggiorna subito pasti e spesa.
  modulo.vegetariano.addEventListener("change", () => {
    if (!fabbisogno) return;
    vegetariano = modulo.vegetariano.checked;
    salva(ultimoProfilo);
    mostraPasti();
  });

  // --- Calorie ---

  function mostraCalorie() {
    const f = fabbisogno;
    document.getElementById("target-kcal").textContent = f.target.toLocaleString("it-IT");
    document.getElementById("target-obiettivo").textContent = OBIETTIVI[f.obiettivo];

    const differenza = f.target - f.tdee;
    const dettagli = [
      ["Metabolismo basale", kcal(f.bmr)],
      ["Fabbisogno con la tua attività", kcal(f.tdee)],
      ["Differenza per l'obiettivo", differenza === 0 ? "0 kcal" : `${differenza > 0 ? "+" : "−"}${kcal(Math.abs(differenza))}`],
      ["Indice di massa corporea (BMI)", `${f.bmi.toLocaleString("it-IT")} · ${f.categoriaBmi}`],
    ];
    document.getElementById("dettagli-calorie").replaceChildren(
      ...dettagli.flatMap(([nome, valore]) => [crea("dt", { testo: nome }), crea("dd", { testo: valore })])
    );

    const macro = [
      ["Proteine", f.macro.proteine, 4, "--proteine"],
      ["Carboidrati", f.macro.carboidrati, 4, "--carboidrati"],
      ["Grassi", f.macro.grassi, 9, "--grassi"],
    ];
    document.getElementById("macro").replaceChildren(
      ...macro.map(([nome, grammi, kcalPerGrammo, colore]) => {
        const percentuale = Math.round(((grammi * kcalPerGrammo) / f.target) * 100);
        const barra = crea("span");
        barra.style.width = `${Math.min(100, percentuale)}%`;
        barra.style.background = `var(${colore})`;
        return crea(
          "div",
          { classe: "macro-riga" },
          crea("span", { testo: nome }),
          crea("span", { classe: "macro-barra", "aria-hidden": "true" }, barra),
          crea("span", { testo: `${grammi} g · ${percentuale}%` })
        );
      })
    );

    document.getElementById("avvisi").replaceChildren(...f.avvisi.map((testo) => crea("li", { testo })));
  }

  // --- Allenamento ---

  function mostraAllenamento() {
    const { profilo, obiettivo } = fabbisogno;
    const movimento = consigliMovimento(profilo, obiettivo);
    document.getElementById("consigli-movimento").replaceChildren(
      ...movimento.consigli.map((testo) => crea("li", { testo }))
    );

    const giorni = pianoAllenamento(profilo, obiettivo);
    document.getElementById("piano-allenamento").replaceChildren(
      ...giorni.map((giorno) =>
        crea(
          "details",
          {},
          crea(
            "summary",
            {},
            crea("span", { classe: "giorno-nome" }, crea("span", { classe: `etichetta-tipo tipo-${giorno.tipo}`, "aria-hidden": "true" }), giorno.giorno),
            crea("span", { classe: "giorno-titolo", testo: giorno.minuti ? `${giorno.titolo} · ${giorno.minuti} min` : giorno.titolo })
          ),
          crea("ul", {}, ...giorno.attivita.map((testo) => crea("li", { testo })))
        )
      )
    );
  }

  // --- Pasti e spesa ---

  function opzioniPiano() {
    return { ricette: RICETTE, prodotti: PRODOTTI, vegetariano, scelte };
  }

  function mostraPasti() {
    const piano = pianoGiornaliero(fabbisogno.target, opzioniPiano());

    document.getElementById("pasti").replaceChildren(
      ...piano.pasti.map((pasto) => {
        const { ricetta, valori } = pasto;
        const cambia = crea("button", {
          type: "button",
          classe: "pulsante secondario piccolo",
          testo: "Cambia",
          "aria-label": `Cambia ${NOMI_PASTI[pasto.tipo].toLowerCase()}`,
          onclick: () => {
            scelte[pasto.tipo] = (scelte[pasto.tipo] || 0) + 1;
            salva(ultimoProfilo);
            mostraPasti();
          },
        });

        return crea(
          "article",
          { classe: "pasto" },
          crea(
            "div",
            { classe: "pasto-testa" },
            crea("div", {}, crea("p", { classe: "pasto-tipo", testo: NOMI_PASTI[pasto.tipo] }), crea("h3", { classe: "pasto-nome", testo: ricetta.nome })),
            cambia
          ),
          crea("p", {
            classe: "pasto-valori",
            testo: `${kcal(valori.kcal)} · Proteine ${valori.proteine} g · Carboidrati ${valori.carboidrati} g · Grassi ${valori.grassi} g · ${ricetta.minuti} min`,
          }),
          crea(
            "details",
            {},
            crea("summary", { testo: "Ingredienti e preparazione" }),
            crea(
              "div",
              { classe: "corpo-pasto" },
              crea(
                "ul",
                {},
                ...pasto.ingredienti.map(([id, grammi]) => {
                  const prodotto = PRODOTTI[id];
                  return crea("li", { testo: `${nomeBreve(prodotto)}: ${descriviQuantita(grammi, prodotto)}` });
                })
              ),
              crea("ol", {}, ...ricetta.passaggi.map((testo) => crea("li", { testo })))
            )
          )
        );
      })
    );

    const t = piano.totale;
    document.getElementById("totale-pasti").textContent =
      `Totale del giorno: ${kcal(t.kcal)} (target ${kcal(fabbisogno.target)}) · ` +
      `Proteine ${t.proteine} g · Carboidrati ${t.carboidrati} g · Grassi ${t.grassi} g`;

    mostraSpesa();
  }

  function mostraSpesa() {
    const piani = pianoSettimanale(fabbisogno.target, opzioniPiano());
    const lista = listaSpesa(piani, PRODOTTI, CATEGORIE_SPESA);

    const perCategoria = new Map();
    for (const voce of lista.voci) {
      if (!perCategoria.has(voce.categoria)) perCategoria.set(voce.categoria, []);
      perCategoria.get(voce.categoria).push(voce);
    }

    document.getElementById("spesa").replaceChildren(
      ...[...perCategoria].map(([categoria, voci]) =>
        crea(
          "div",
          { classe: "categoria-spesa" },
          crea("h3", { testo: categoria }),
          crea(
            "ul",
            { classe: "voci-spesa" },
            ...voci.map((voce) =>
              crea(
                "li",
                {},
                crea(
                  "label",
                  { classe: "voce-spesa" },
                  crea("input", { type: "checkbox" }),
                  crea("span", { classe: "voce-testo" }, voce.nome, crea("span", { classe: "voce-quantita", testo: voce.daComprare })),
                  crea("span", { classe: "voce-prezzo", testo: formattaEuro(voce.costoSpesa) })
                )
              )
            )
          )
        )
      )
    );

    document.getElementById("totale-spesa").replaceChildren(
      crea("span", { testo: "Spesa da fare (confezioni intere)" }),
      crea("strong", { testo: formattaEuro(lista.totaleSpesa) }),
      crea("span", { testo: "Valore di quello che mangi in 7 giorni" }),
      crea("strong", { testo: formattaEuro(lista.totaleConsumato) }),
      crea("span", { testo: "In media al giorno" }),
      crea("strong", { testo: formattaEuro(lista.totaleConsumato / 7) })
    );
  }

  // --- Supermercati ---

  const pulsantePosizione = document.getElementById("usa-posizione");
  const moduloLuogo = document.getElementById("cerca-luogo");
  const campoLuogo = document.getElementById("luogo");
  const selettoreRaggio = document.getElementById("raggio");
  const statoMappa = document.getElementById("stato-mappa");
  const contenitoreMappa = document.getElementById("mappa");
  const elencoNegozi = document.getElementById("elenco-supermercati");

  let mappa = null;
  let livelloSegnaposti = null;
  let ultimaPosizione = null;
  let ricercaInCorso = 0;

  function occupato(si) {
    pulsantePosizione.disabled = si;
    for (const elemento of moduloLuogo.elements) elemento.disabled = si;
    selettoreRaggio.disabled = si;
  }

  function preparaMappa() {
    if (typeof L === "undefined") return false;
    contenitoreMappa.hidden = false;
    if (!mappa) {
      mappa = L.map(contenitoreMappa);
      L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
        maxZoom: 19,
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
      }).addTo(mappa);
      livelloSegnaposti = L.layerGroup().addTo(mappa);
    }
    mappa.invalidateSize();
    return true;
  }

  function disegnaMappa(posizione, negozi) {
    if (!preparaMappa()) return;
    livelloSegnaposti.clearLayers();

    L.circleMarker([posizione.lat, posizione.lon], {
      radius: 9,
      color: "#ffffff",
      weight: 3,
      fillColor: "#2f6fb3",
      fillOpacity: 1,
    })
      .bindPopup(crea("strong", { testo: "Sei qui" }))
      .addTo(livelloSegnaposti);

    for (const negozio of negozi) {
      const contenuto = crea(
        "div",
        {},
        crea("strong", { testo: negozio.nome }),
        crea("br"),
        `${negozio.tipo} · ${formattaDistanza(negozio.distanzaKm)}`,
        crea("br"),
        crea("a", { href: linkIndicazioni(negozio), target: "_blank", rel: "noopener", testo: "Indicazioni" })
      );
      L.circleMarker([negozio.lat, negozio.lon], {
        radius: 8,
        color: "#ffffff",
        weight: 2,
        fillColor: "#1e6b4a",
        fillOpacity: 1,
      })
        .bindPopup(contenuto)
        .addTo(livelloSegnaposti);
    }

    const punti = [[posizione.lat, posizione.lon], ...negozi.map((n) => [n.lat, n.lon])];
    if (punti.length > 1) mappa.fitBounds(punti, { padding: [24, 24], maxZoom: 16 });
    else mappa.setView(punti[0], 15);
  }

  function mostraNegozi(negozi) {
    elencoNegozi.replaceChildren(
      ...negozi.map((negozio) => {
        const info = [negozio.tipo, negozio.marca, formattaDistanza(negozio.distanzaKm), negozio.indirizzo]
          .filter(Boolean)
          .join(" · ");
        return crea(
          "li",
          { classe: "supermercato" },
          crea("span", { classe: "supermercato-nome", testo: negozio.nome }),
          crea("a", {
            href: linkIndicazioni(negozio),
            target: "_blank",
            rel: "noopener",
            testo: "Indicazioni",
            "aria-label": `Indicazioni per ${negozio.nome}`,
          }),
          crea("span", { classe: "supermercato-info", testo: info })
        );
      })
    );
  }

  async function cercaVicino(posizione) {
    ultimaPosizione = posizione;
    const raggio = Number(selettoreRaggio.value);
    const numeroRicerca = ++ricercaInCorso;

    occupato(true);
    statoMappa.textContent = "Cerco i negozi vicini…";
    try {
      const negozi = await cercaSupermercati(posizione, { raggio });
      if (numeroRicerca !== ricercaInCorso) return;

      disegnaMappa(posizione, negozi);
      mostraNegozi(negozi);
      const km = (raggio / 1000).toLocaleString("it-IT");
      statoMappa.textContent =
        negozi.length === 0
          ? `Nessun negozio trovato entro ${km} km: prova ad aumentare la distanza.`
          : `${negozi.length} negozi entro ${km} km, dal più vicino.` +
            (typeof L === "undefined" ? " (La mappa non è disponibile, ma l'elenco sì.)" : "");
    } catch (errore) {
      if (numeroRicerca !== ricercaInCorso) return;
      statoMappa.textContent =
        errore instanceof TypeError ? "Non riesco a collegarmi a OpenStreetMap: controlla la connessione." : errore.message;
    } finally {
      if (numeroRicerca === ricercaInCorso) occupato(false);
    }
  }

  pulsantePosizione.addEventListener("click", () => {
    if (!("geolocation" in navigator)) {
      statoMappa.textContent = "Il tuo browser non permette di usare la posizione: scrivi la città qui sotto.";
      return;
    }
    occupato(true);
    statoMappa.textContent = "Cerco la tua posizione…";
    navigator.geolocation.getCurrentPosition(
      (pos) => cercaVicino({ lat: pos.coords.latitude, lon: pos.coords.longitude }),
      (errore) => {
        occupato(false);
        statoMappa.textContent =
          errore.code === errore.PERMISSION_DENIED
            ? "Non hai dato il permesso di usare la posizione: scrivi la città o l'indirizzo qui sotto."
            : "Non riesco a trovare la tua posizione: scrivi la città o l'indirizzo qui sotto.";
      },
      { enableHighAccuracy: false, timeout: 15000, maximumAge: 300000 }
    );
  });

  moduloLuogo.addEventListener("submit", async (evento) => {
    evento.preventDefault();
    occupato(true);
    statoMappa.textContent = "Cerco il luogo…";
    try {
      const luogo = await cercaLuogo(campoLuogo.value);
      await cercaVicino({ lat: luogo.lat, lon: luogo.lon });
    } catch (errore) {
      statoMappa.textContent =
        errore instanceof TypeError ? "Non riesco a collegarmi a OpenStreetMap: controlla la connessione." : errore.message;
      occupato(false);
    }
  });

  selettoreRaggio.addEventListener("change", () => {
    if (ultimaPosizione) cercaVicino(ultimaPosizione);
  });

  // --- Avvio ---

  preparaModulo();
  const salvato = caricaSalvato();
  if (salvato) {
    compilaModulo(salvato);
    if (salvato.scelte) scelte = { ...scelte, ...salvato.scelte };
    calcola({ scorri: false });
  }
})();
