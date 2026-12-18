// Calcoli sul profilo: fabbisogno calorico, macronutrienti, movimento e allenamento.
// Solo logica, nessun accesso alla pagina: le funzioni si possono testare in Node.
//
// Un profilo è un oggetto con le chiavi:
//   sesso:     "maschio" o "femmina" (serve alla formula del metabolismo)
//   eta:       anni (18-100)
//   peso:      kg (35-300)
//   altezza:   cm (130-230)
//   attivita:  una chiave di LIVELLI_ATTIVITA
//   obiettivo: "perdere", "mantenere" o "aumentare"

const LIVELLI_ATTIVITA = {
  sedentario: { fattore: 1.2, nome: "Sedentario", descrizione: "Lavoro seduto, quasi niente sport" },
  leggero: { fattore: 1.375, nome: "Leggero", descrizione: "Sport leggero 1-3 volte a settimana" },
  moderato: { fattore: 1.55, nome: "Moderato", descrizione: "Sport 3-5 volte a settimana" },
  attivo: { fattore: 1.725, nome: "Attivo", descrizione: "Sport intenso 6-7 volte a settimana" },
  molto_attivo: {
    fattore: 1.9,
    nome: "Molto attivo",
    descrizione: "Lavoro fisico pesante o allenamenti due volte al giorno",
  },
};

const OBIETTIVI = {
  perdere: "Perdere peso",
  mantenere: "Mantenere il peso",
  aumentare: "Aumentare la massa muscolare",
};

// Sotto queste calorie non si scende senza il controllo di un medico.
const CALORIE_MINIME = { maschio: 1500, femmina: 1200 };

const LIMITI = {
  eta: [18, 100],
  peso: [35, 300],
  altezza: [130, 230],
};

// Converte in numero; un campo vuoto diventa NaN (Number("") darebbe 0).
function numero(valore) {
  if (typeof valore === "string") {
    const pulito = valore.trim().replace(",", ".");
    return pulito === "" ? NaN : Number(pulito);
  }
  return typeof valore === "number" ? valore : NaN;
}

// Controlla il profilo e lo restituisce con i numeri già convertiti.
// Lancia un Error con un messaggio leggibile se qualcosa non va.
function validaProfilo(profilo) {
  if (profilo.sesso !== "maschio" && profilo.sesso !== "femmina") {
    throw new Error("Indica il sesso: serve alla formula del metabolismo.");
  }

  const eta = numero(profilo.eta);
  const peso = numero(profilo.peso);
  const altezza = numero(profilo.altezza);

  if (!Number.isFinite(eta)) throw new Error("Inserisci la tua età.");
  if (eta < LIMITI.eta[0]) {
    throw new Error(
      "Questo calcolo è pensato per gli adulti (dai 18 anni in su). " +
        "Per chi è ancora in crescita le formule non valgono: chiedi al tuo medico o a un nutrizionista."
    );
  }
  if (eta > LIMITI.eta[1]) throw new Error("L'età deve essere al massimo 100 anni.");

  if (!Number.isFinite(peso) || peso < LIMITI.peso[0] || peso > LIMITI.peso[1]) {
    throw new Error(`Il peso deve essere tra ${LIMITI.peso[0]} e ${LIMITI.peso[1]} kg.`);
  }
  if (!Number.isFinite(altezza) || altezza < LIMITI.altezza[0] || altezza > LIMITI.altezza[1]) {
    throw new Error(`L'altezza deve essere tra ${LIMITI.altezza[0]} e ${LIMITI.altezza[1]} cm.`);
  }
  if (!(profilo.attivita in LIVELLI_ATTIVITA)) {
    throw new Error("Scegli il tuo livello di attività.");
  }
  if (!(profilo.obiettivo in OBIETTIVI)) {
    throw new Error("Scegli il tuo obiettivo.");
  }

  return { ...profilo, eta, peso, altezza };
}

// Metabolismo basale (kcal/giorno) con la formula di Mifflin-St Jeor.
function metabolismoBasale({ sesso, eta, peso, altezza }) {
  const base = 10 * peso + 6.25 * altezza - 5 * eta;
  return sesso === "maschio" ? base + 5 : base - 161;
}

function indiceMassaCorporea(peso, altezzaCm) {
  const metri = altezzaCm / 100;
  return peso / (metri * metri);
}

function categoriaBmi(bmi) {
  if (bmi < 18.5) return "Sottopeso";
  if (bmi < 25) return "Normopeso";
  if (bmi < 30) return "Sovrappeso";
  return "Obesità";
}

// Calcola il fabbisogno e il target calorico del profilo.
function calcolaFabbisogno(profiloGrezzo) {
  const profilo = validaProfilo(profiloGrezzo);
  const avvisi = [];

  const bmr = metabolismoBasale(profilo);
  const tdee = bmr * LIVELLI_ATTIVITA[profilo.attivita].fattore;
  const bmi = indiceMassaCorporea(profilo.peso, profilo.altezza);

  let obiettivo = profilo.obiettivo;
  if (obiettivo === "perdere" && bmi < 18.5) {
    obiettivo = "mantenere";
    avvisi.push(
      "Il tuo BMI è sotto 18,5: non è consigliato dimagrire. Il calcolo usa il mantenimento; " +
        "se vuoi cambiare peso parlane con un medico."
    );
  }

  let target = tdee;
  if (obiettivo === "perdere") target = tdee - Math.min(tdee * 0.2, 750);
  if (obiettivo === "aumentare") target = tdee + Math.min(tdee * 0.1, 400);

  // Mai sotto la soglia minima, a meno che il mantenimento stesso sia più basso.
  const minimo = Math.min(CALORIE_MINIME[profilo.sesso], tdee);
  if (target < minimo) {
    target = minimo;
    avvisi.push(
      `Il target è stato alzato a ${Math.round(minimo)} kcal: scendere più in basso ` +
        "senza il controllo di un medico non è sicuro."
    );
  }

  if (bmi >= 35) {
    avvisi.push(
      "Con un BMI di 35 o più è consigliato farsi seguire da un medico o da un dietista, " +
        "anche per scegliere l'attività fisica più adatta."
    );
  }

  return {
    profilo,
    obiettivo,
    bmr: Math.round(bmr),
    tdee: Math.round(tdee),
    target: Math.round(target),
    bmi: Math.round(bmi * 10) / 10,
    categoriaBmi: categoriaBmi(bmi),
    macro: calcolaMacro(profilo, Math.round(target), obiettivo),
    avvisi,
  };
}

// Ripartizione in grammi di proteine, grassi e carboidrati.
// Le proteine si calcolano sul peso, ma oltre un BMI di 25 si usa il peso
// corrispondente a BMI 25, per non gonfiare la quota con la massa grassa.
function calcolaMacro(profilo, target, obiettivo) {
  const metri = profilo.altezza / 100;
  const pesoRiferimento = Math.min(profilo.peso, 25 * metri * metri);
  const grammiPerKg = obiettivo === "mantenere" ? 1.4 : 1.8;

  const proteine = Math.round(pesoRiferimento * grammiPerKg);
  const grassi = Math.round((target * 0.28) / 9);
  const carboidrati = Math.max(0, Math.round((target - proteine * 4 - grassi * 9) / 4));
  return { proteine, grassi, carboidrati };
}

function livelloAllenamento(attivita) {
  if (attivita === "sedentario" || attivita === "leggero") return "principiante";
  if (attivita === "moderato") return "intermedio";
  return "avanzato";
}

// Quanto muoversi, secondo le linee guida dell'OMS per gli adulti.
function consigliMovimento(profiloGrezzo, obiettivo = profiloGrezzo.obiettivo) {
  const profilo = validaProfilo(profiloGrezzo);
  const livello = livelloAllenamento(profilo.attivita);

  const passi = livello === "principiante" ? 7000 : 9000;
  const minutiModerati = obiettivo === "perdere" ? 300 : obiettivo === "aumentare" ? 150 : 200;
  const giorniForza = obiettivo === "aumentare" ? (livello === "principiante" ? 3 : 4) : livello === "principiante" ? 2 : 3;
  const equilibrio = profilo.eta >= 65;

  const consigli = [
    `Almeno ${passi.toLocaleString("it-IT")} passi al giorno` +
      (livello === "principiante" ? ", poi aumenta di 1.000 ogni settimana fino a 9.000." : "."),
    `${minutiModerati} minuti a settimana di attività moderata (camminata veloce, bici, nuoto), ` +
      "oppure metà del tempo con attività intensa (corsa, intervalli).",
    `${giorniForza} giorni a settimana di esercizi di forza per tutto il corpo.`,
  ];
  if (equilibrio) {
    consigli.push("Dopo i 65 anni: esercizi di equilibrio almeno 3 giorni a settimana, per prevenire le cadute.");
  }
  consigli.push("Interrompi la sedentarietà: alzati e muoviti qualche minuto ogni ora.");

  return { livello, passi, minutiModerati, giorniForza, equilibrio, consigli };
}

const ESERCIZI_FORZA = {
  principiante: [
    "Squat a corpo libero: 3 × 10",
    "Piegamenti sulle ginocchia: 3 × 8",
    "Affondi alternati: 2 × 8 per gamba",
    "Ponte per i glutei: 3 × 12",
    "Plank: 3 × 20 secondi",
  ],
  intermedio: [
    "Squat: 4 × 12",
    "Piegamenti: 4 × 10",
    "Affondi alternati: 3 × 10 per gamba",
    "Rematore con manubri o zaino: 3 × 10",
    "Plank: 3 × 40 secondi",
  ],
  avanzato: [
    "Squat bulgaro: 4 × 10 per gamba",
    "Piegamenti: 4 × 15",
    "Trazioni (o rematore con manubri): 4 × 8",
    "Affondi in camminata: 3 × 12 per gamba",
    "Plank: 3 × 60 secondi",
  ],
};

const ESERCIZI_EQUILIBRIO = [
  "Equilibrio su una gamba vicino a un appoggio: 3 × 20 secondi per gamba",
  "Camminata tallone-punta in linea retta: 3 × 10 passi",
  "Alzarsi e sedersi dalla sedia senza mani: 3 × 8",
];

const SETTIMANE = {
  perdere: ["forza", "cardio", "forza", "cardio", "forza", "cardio-lungo", "riposo"],
  mantenere: ["forza", "cardio", "riposo", "forza", "cardio", "attivo", "riposo"],
  aumentare: ["forza", "cardio", "forza", "riposo", "forza", "forza", "riposo"],
};

const GIORNI = ["Lunedì", "Martedì", "Mercoledì", "Giovedì", "Venerdì", "Sabato", "Domenica"];

// Piano di allenamento di 7 giorni, adattato a obiettivo, livello ed età.
function pianoAllenamento(profiloGrezzo, obiettivo = profiloGrezzo.obiettivo) {
  const profilo = validaProfilo(profiloGrezzo);
  const livello = livelloAllenamento(profilo.attivita);
  const { giorniForza } = consigliMovimento(profilo, obiettivo);
  const anziano = profilo.eta >= 65;

  const durataForza = { principiante: 30, intermedio: 45, avanzato: 60 }[livello];
  const durataCardio = { principiante: 25, intermedio: 35, avanzato: 45 }[livello];
  const cardio = {
    principiante: "Camminata veloce",
    intermedio: "Camminata veloce, bici o nuoto",
    avanzato: "Corsa, oppure intervalli: 8 × (1 minuto veloce + 1 minuto lento)",
  }[livello];

  let forzaFatte = 0;
  return SETTIMANE[obiettivo].map((tipo, indice) => {
    // Oltre i giorni di forza consigliati, il giorno diventa attivo leggero.
    if (tipo === "forza") {
      forzaFatte += 1;
      if (forzaFatte > giorniForza) tipo = "attivo";
    }

    const giorno = GIORNI[indice];
    if (tipo === "forza") {
      return {
        giorno,
        tipo,
        titolo: "Forza per tutto il corpo",
        minuti: durataForza,
        attivita: [
          "Riscaldamento: 5 minuti di camminata o mobilità",
          ...ESERCIZI_FORZA[livello],
          ...(anziano ? ESERCIZI_EQUILIBRIO.slice(0, 1) : []),
          "Recupero di 60-90 secondi tra le serie",
        ],
      };
    }
    if (tipo === "cardio" || tipo === "cardio-lungo") {
      const minuti = durataCardio + (tipo === "cardio-lungo" ? 15 : 0);
      return {
        giorno,
        tipo: "cardio",
        titolo: tipo === "cardio-lungo" ? "Cardio lungo" : "Cardio",
        minuti,
        attivita: [`${cardio}: ${minuti} minuti a un ritmo in cui riesci ancora a parlare`],
      };
    }
    if (tipo === "attivo") {
      return anziano
        ? {
            giorno,
            tipo: "equilibrio",
            titolo: "Equilibrio e mobilità",
            minuti: 25,
            attivita: [...ESERCIZI_EQUILIBRIO, "Stretching leggero: 10 minuti"],
          }
        : {
            giorno,
            tipo: "attivo",
            titolo: "Riposo attivo",
            minuti: 30,
            attivita: ["Passeggiata tranquilla: 20 minuti", "Stretching e mobilità: 10 minuti"],
          };
    }
    return {
      giorno,
      tipo: "riposo",
      titolo: "Riposo",
      minuti: 0,
      attivita: ["Recupero: dormi bene e cerca comunque di camminare un po'"],
    };
  });
}

if (typeof module !== "undefined" && module.exports) {
  module.exports = {
    LIVELLI_ATTIVITA,
    OBIETTIVI,
    CALORIE_MINIME,
    validaProfilo,
    metabolismoBasale,
    indiceMassaCorporea,
    categoriaBmi,
    calcolaFabbisogno,
    calcolaMacro,
    livelloAllenamento,
    consigliMovimento,
    pianoAllenamento,
  };
}
