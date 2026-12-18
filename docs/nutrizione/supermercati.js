// Ricerca dei supermercati vicini con i dati di OpenStreetMap.
// Le funzioni che vanno in rete ricevono `fetch` come parametro, così i test
// possono passarne uno finto.

const OVERPASS_URL = "https://overpass-api.de/api/interpreter";
const NOMINATIM_URL = "https://nominatim.openstreetmap.org/search";
const RAGGIO_PREDEFINITO_M = 2000;
const MASSIMO_RISULTATI = 30;

const TIPI_NEGOZIO = {
  supermarket: "Supermercato",
  convenience: "Minimarket",
  greengrocer: "Fruttivendolo",
};

function coordinateValide({ lat, lon }) {
  return (
    Number.isFinite(lat) && Number.isFinite(lon) && lat >= -90 && lat <= 90 && lon >= -180 && lon <= 180
  );
}

// Distanza in linea d'aria tra due punti, in km (formula dell'emisenoverso).
function distanzaKm(a, b) {
  const raggioTerra = 6371;
  const rad = (gradi) => (gradi * Math.PI) / 180;
  const dLat = rad(b.lat - a.lat);
  const dLon = rad(b.lon - a.lon);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLon / 2) ** 2;
  return 2 * raggioTerra * Math.asin(Math.min(1, Math.sqrt(h)));
}

function formattaDistanza(km) {
  if (km < 1) return `${Math.round((km * 1000) / 10) * 10} m`;
  return `${km.toLocaleString("it-IT", { maximumFractionDigits: 1 })} km`;
}

// Query Overpass per supermercati, minimarket e fruttivendoli entro `raggio` metri.
function querySupermercati({ lat, lon }, raggio = RAGGIO_PREDEFINITO_M) {
  if (!coordinateValide({ lat, lon })) throw new Error("Coordinate non valide.");
  const tipi = Object.keys(TIPI_NEGOZIO).join("|");
  return (
    "[out:json][timeout:25];" +
    `nwr["shop"~"^(${tipi})$"](around:${Math.round(raggio)},${lat},${lon});` +
    "out center tags;"
  );
}

function indirizzo(tag) {
  const via = [tag["addr:street"], tag["addr:housenumber"]].filter(Boolean).join(" ");
  return [via, tag["addr:city"]].filter(Boolean).join(", ");
}

// Trasforma la risposta di Overpass in una lista ordinata per distanza.
function elaboraSupermercati(risposta, posizione, massimo = MASSIMO_RISULTATI) {
  const elementi = Array.isArray(risposta && risposta.elements) ? risposta.elements : [];
  const negozi = [];
  for (const el of elementi) {
    const lat = el.lat ?? (el.center && el.center.lat);
    const lon = el.lon ?? (el.center && el.center.lon);
    const tag = el.tags || {};
    if (!coordinateValide({ lat, lon }) || !(tag.shop in TIPI_NEGOZIO)) continue;

    const tipo = TIPI_NEGOZIO[tag.shop];
    negozi.push({
      id: `${el.type}/${el.id}`,
      nome: tag.name || tag.brand || tipo,
      // La marca si mostra a parte solo se il nome è diverso (senza nome, la marca è già il nome).
      marca: tag.name && tag.brand && tag.brand !== tag.name ? tag.brand : "",
      tipo,
      indirizzo: indirizzo(tag),
      orari: tag.opening_hours || "",
      lat,
      lon,
      distanzaKm: distanzaKm(posizione, { lat, lon }),
    });
  }
  negozi.sort((a, b) => a.distanzaKm - b.distanzaKm);
  return negozi.slice(0, massimo);
}

// Link per le indicazioni stradali: sul telefono apre l'app delle mappe.
function linkIndicazioni({ lat, lon }) {
  return `https://www.google.com/maps/dir/?api=1&destination=${lat},${lon}`;
}

async function cercaSupermercati(posizione, { raggio = RAGGIO_PREDEFINITO_M, fetch = globalThis.fetch } = {}) {
  const risposta = await fetch(OVERPASS_URL, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: "data=" + encodeURIComponent(querySupermercati(posizione, raggio)),
  });
  if (!risposta.ok) {
    throw new Error("Il servizio di OpenStreetMap non risponde: riprova tra qualche minuto.");
  }
  return elaboraSupermercati(await risposta.json(), posizione);
}

// Cerca un indirizzo o una città in Italia e ne restituisce le coordinate.
async function cercaLuogo(testo, { fetch = globalThis.fetch } = {}) {
  const pulito = String(testo || "").trim();
  if (pulito === "") throw new Error("Scrivi una città o un indirizzo.");

  const parametri = new URLSearchParams({
    q: pulito,
    format: "jsonv2",
    limit: "1",
    countrycodes: "it",
    "accept-language": "it",
  });
  const risposta = await fetch(`${NOMINATIM_URL}?${parametri}`);
  if (!risposta.ok) throw new Error("La ricerca del luogo non ha funzionato: riprova.");

  const risultati = await risposta.json();
  if (!Array.isArray(risultati) || risultati.length === 0) {
    throw new Error(`Non ho trovato "${pulito}". Prova con il nome di una città.`);
  }
  const primo = risultati[0];
  return { lat: Number(primo.lat), lon: Number(primo.lon), nome: primo.display_name };
}

if (typeof module !== "undefined" && module.exports) {
  module.exports = {
    OVERPASS_URL,
    NOMINATIM_URL,
    RAGGIO_PREDEFINITO_M,
    TIPI_NEGOZIO,
    coordinateValide,
    distanzaKm,
    formattaDistanza,
    querySupermercati,
    elaboraSupermercati,
    linkIndicazioni,
    cercaSupermercati,
    cercaLuogo,
  };
}
