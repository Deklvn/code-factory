// Dati di prodotti e ricette.
//
// Valori nutrizionali per 100 g di prodotto crudo, presi da tabelle di composizione
// comuni (arrotondati). I prezzi sono medie indicative dei supermercati italiani:
// variano molto tra catene, marche e città, quindi servono solo per una stima.
//
// Ogni prodotto ha:
//   nome, categoria, kcal, proteine, carboidrati, grassi (per 100 g)
//   prezzo: euro per confezione, oppure euro al kg se sfuso è true
//   confezione: grammi di una confezione (solo se non è sfuso)
//   pezzo: facoltativo, peso medio di un pezzo e nome al singolare/plurale
//   unita: facoltativo, "ml" per i liquidi (1 ml contato come 1 g)

const PRODOTTI = {
  // Frutta e verdura
  banana: { nome: "Banane", categoria: "Frutta e verdura", kcal: 89, proteine: 1.1, carboidrati: 23, grassi: 0.3, prezzo: 1.9, sfuso: true, pezzo: { grammi: 120, singolare: "banana", plurale: "banane" } },
  mela: { nome: "Mele", categoria: "Frutta e verdura", kcal: 52, proteine: 0.3, carboidrati: 14, grassi: 0.2, prezzo: 2.3, sfuso: true, pezzo: { grammi: 150, singolare: "mela", plurale: "mele" } },
  arancia: { nome: "Arance", categoria: "Frutta e verdura", kcal: 47, proteine: 0.9, carboidrati: 12, grassi: 0.1, prezzo: 1.9, sfuso: true, pezzo: { grammi: 200, singolare: "arancia", plurale: "arance" } },
  avocado: { nome: "Avocado", categoria: "Frutta e verdura", kcal: 160, proteine: 2, carboidrati: 8.5, grassi: 14.7, prezzo: 6.5, sfuso: true },
  pomodori: { nome: "Pomodori", categoria: "Frutta e verdura", kcal: 18, proteine: 0.9, carboidrati: 3.9, grassi: 0.2, prezzo: 2.6, sfuso: true },
  zucchine: { nome: "Zucchine", categoria: "Frutta e verdura", kcal: 17, proteine: 1.2, carboidrati: 3.1, grassi: 0.3, prezzo: 2.4, sfuso: true },
  peperoni: { nome: "Peperoni", categoria: "Frutta e verdura", kcal: 31, proteine: 1, carboidrati: 6, grassi: 0.3, prezzo: 3.2, sfuso: true },
  broccoli: { nome: "Broccoli", categoria: "Frutta e verdura", kcal: 34, proteine: 2.8, carboidrati: 7, grassi: 0.4, prezzo: 2.9, sfuso: true },
  carote: { nome: "Carote", categoria: "Frutta e verdura", kcal: 41, proteine: 0.9, carboidrati: 10, grassi: 0.2, prezzo: 1.4, sfuso: true },
  cipolla: { nome: "Cipolle", categoria: "Frutta e verdura", kcal: 40, proteine: 1.1, carboidrati: 9, grassi: 0.1, prezzo: 1.6, sfuso: true },
  patate: { nome: "Patate", categoria: "Frutta e verdura", kcal: 77, proteine: 2, carboidrati: 17, grassi: 0.1, prezzo: 1.5, sfuso: true },
  insalata: { nome: "Insalata mista in busta", categoria: "Frutta e verdura", kcal: 20, proteine: 1.3, carboidrati: 2.5, grassi: 0.3, prezzo: 1.4, confezione: 125 },

  // Carne e pesce
  pollo: { nome: "Petto di pollo", categoria: "Carne e pesce", kcal: 110, proteine: 23, carboidrati: 0, grassi: 1.5, prezzo: 5.9, confezione: 500 },
  tacchino: { nome: "Fesa di tacchino a fette", categoria: "Carne e pesce", kcal: 107, proteine: 24, carboidrati: 0, grassi: 1, prezzo: 5.2, confezione: 400 },
  bresaola: { nome: "Bresaola", categoria: "Carne e pesce", kcal: 151, proteine: 32, carboidrati: 0, grassi: 2.6, prezzo: 3.4, confezione: 80 },
  salmone: { nome: "Filetto di salmone", categoria: "Carne e pesce", kcal: 208, proteine: 20, carboidrati: 0, grassi: 13, prezzo: 6.9, confezione: 250 },
  tonno: { nome: "Tonno al naturale (sgocciolato)", categoria: "Carne e pesce", kcal: 103, proteine: 24, carboidrati: 0, grassi: 0.8, prezzo: 3.2, confezione: 160 },

  // Latticini e uova
  latte: { nome: "Latte parzialmente scremato", categoria: "Latticini e uova", kcal: 46, proteine: 3.3, carboidrati: 5, grassi: 1.6, prezzo: 1.4, confezione: 1000, unita: "ml" },
  yogurt_greco: { nome: "Yogurt greco 0%", categoria: "Latticini e uova", kcal: 57, proteine: 10, carboidrati: 4, grassi: 0.2, prezzo: 2.7, confezione: 500 },
  uova: { nome: "Uova (confezione da 6)", categoria: "Latticini e uova", kcal: 143, proteine: 12.6, carboidrati: 0.7, grassi: 9.5, prezzo: 2.6, confezione: 360, pezzo: { grammi: 60, singolare: "uovo", plurale: "uova" } },
  ricotta: { nome: "Ricotta", categoria: "Latticini e uova", kcal: 146, proteine: 8.8, carboidrati: 3.5, grassi: 10.9, prezzo: 1.9, confezione: 250 },
  mozzarella: { nome: "Mozzarella light", categoria: "Latticini e uova", kcal: 165, proteine: 19, carboidrati: 1, grassi: 9, prezzo: 1.3, confezione: 125 },
  feta: { nome: "Feta", categoria: "Latticini e uova", kcal: 264, proteine: 14, carboidrati: 4, grassi: 21, prezzo: 2.9, confezione: 200 },
  parmigiano: { nome: "Parmigiano grattugiato", categoria: "Latticini e uova", kcal: 392, proteine: 33, carboidrati: 0, grassi: 28, prezzo: 4.9, confezione: 200 },
  tofu: { nome: "Tofu", categoria: "Latticini e uova", kcal: 130, proteine: 13, carboidrati: 2, grassi: 8, prezzo: 2.6, confezione: 250 },

  // Pane, pasta e cereali
  avena: { nome: "Fiocchi d'avena", categoria: "Pane, pasta e cereali", kcal: 380, proteine: 13, carboidrati: 63, grassi: 7, prezzo: 1.9, confezione: 500 },
  pane: { nome: "Pane integrale in cassetta", categoria: "Pane, pasta e cereali", kcal: 240, proteine: 9, carboidrati: 44, grassi: 3, prezzo: 2.1, confezione: 400 },
  fette_biscottate: { nome: "Fette biscottate integrali", categoria: "Pane, pasta e cereali", kcal: 390, proteine: 13, carboidrati: 68, grassi: 6, prezzo: 2.1, confezione: 315 },
  gallette: { nome: "Gallette di riso", categoria: "Pane, pasta e cereali", kcal: 380, proteine: 8, carboidrati: 80, grassi: 3, prezzo: 1.3, confezione: 130 },
  pasta: { nome: "Pasta integrale", categoria: "Pane, pasta e cereali", kcal: 350, proteine: 13, carboidrati: 66, grassi: 2.5, prezzo: 1.3, confezione: 500 },
  riso: { nome: "Riso basmati", categoria: "Pane, pasta e cereali", kcal: 355, proteine: 7.5, carboidrati: 79, grassi: 0.6, prezzo: 1.9, confezione: 500 },
  quinoa: { nome: "Quinoa", categoria: "Pane, pasta e cereali", kcal: 368, proteine: 14, carboidrati: 64, grassi: 6, prezzo: 3.9, confezione: 400 },
  couscous: { nome: "Couscous", categoria: "Pane, pasta e cereali", kcal: 376, proteine: 12.8, carboidrati: 77, grassi: 0.6, prezzo: 1.9, confezione: 500 },

  // Legumi e conserve
  lenticchie: { nome: "Lenticchie secche", categoria: "Legumi e conserve", kcal: 340, proteine: 24, carboidrati: 52, grassi: 1, prezzo: 2.4, confezione: 500 },
  ceci: { nome: "Ceci in scatola (sgocciolati)", categoria: "Legumi e conserve", kcal: 130, proteine: 7, carboidrati: 20, grassi: 2.5, prezzo: 0.95, confezione: 240 },
  cannellini: { nome: "Fagioli cannellini in scatola (sgocciolati)", categoria: "Legumi e conserve", kcal: 110, proteine: 7, carboidrati: 17, grassi: 0.5, prezzo: 0.95, confezione: 240 },
  passata: { nome: "Passata di pomodoro", categoria: "Legumi e conserve", kcal: 32, proteine: 1.5, carboidrati: 5.5, grassi: 0.2, prezzo: 1.2, confezione: 700 },

  // Dispensa
  olio: { nome: "Olio extravergine d'oliva (1 L)", categoria: "Dispensa", kcal: 899, proteine: 0, carboidrati: 0, grassi: 99.9, prezzo: 9.9, confezione: 920 },
  miele: { nome: "Miele", categoria: "Dispensa", kcal: 304, proteine: 0.3, carboidrati: 82, grassi: 0, prezzo: 5.9, confezione: 500 },
  burro_arachidi: { nome: "Burro di arachidi", categoria: "Dispensa", kcal: 588, proteine: 25, carboidrati: 20, grassi: 50, prezzo: 3.9, confezione: 350 },
  noci: { nome: "Noci sgusciate", categoria: "Dispensa", kcal: 654, proteine: 15, carboidrati: 14, grassi: 65, prezzo: 3.9, confezione: 150 },
  mandorle: { nome: "Mandorle", categoria: "Dispensa", kcal: 579, proteine: 21, carboidrati: 22, grassi: 50, prezzo: 4.5, confezione: 200 },

  // Surgelati
  frutti_bosco: { nome: "Frutti di bosco surgelati", categoria: "Surgelati", kcal: 50, proteine: 1, carboidrati: 9, grassi: 0.3, prezzo: 3.2, confezione: 300 },
  spinaci: { nome: "Spinaci surgelati", categoria: "Surgelati", kcal: 25, proteine: 3, carboidrati: 1.5, grassi: 0.5, prezzo: 1.9, confezione: 450 },
  merluzzo: { nome: "Filetti di merluzzo surgelati", categoria: "Surgelati", kcal: 82, proteine: 18, carboidrati: 0, grassi: 0.7, prezzo: 5.9, confezione: 400 },
};

const CATEGORIE_SPESA = [
  "Frutta e verdura",
  "Carne e pesce",
  "Latticini e uova",
  "Pane, pasta e cereali",
  "Legumi e conserve",
  "Dispensa",
  "Surgelati",
];

// Ricette per una porzione base; il piano le scala sulle calorie del pasto.
// tipo: "colazione", "pranzo", "cena" o "spuntino".
const RICETTE = [
  // Colazioni
  {
    id: "porridge",
    nome: "Porridge con banana e frutti di bosco",
    tipo: "colazione",
    vegetariana: true,
    minuti: 10,
    ingredienti: [["avena", 60], ["latte", 250], ["banana", 100], ["frutti_bosco", 80], ["miele", 10]],
    passaggi: [
      "Cuoci l'avena nel latte a fuoco basso per 4-5 minuti, mescolando.",
      "Aggiungi la banana a fette e i frutti di bosco.",
      "Completa con il miele.",
    ],
  },
  {
    id: "yogurt-avena-noci",
    nome: "Yogurt greco con avena, noci e mela",
    tipo: "colazione",
    vegetariana: true,
    minuti: 5,
    ingredienti: [["yogurt_greco", 200], ["avena", 40], ["noci", 15], ["mela", 150], ["miele", 10]],
    passaggi: [
      "Metti lo yogurt in una ciotola e aggiungi l'avena.",
      "Taglia la mela a cubetti e spezzetta le noci.",
      "Unisci tutto e completa con il miele.",
    ],
  },
  {
    id: "toast-uova-avocado",
    nome: "Toast integrale con uova e avocado",
    tipo: "colazione",
    vegetariana: true,
    minuti: 10,
    ingredienti: [["pane", 80], ["uova", 120], ["avocado", 50], ["pomodori", 100]],
    passaggi: [
      "Tosta il pane.",
      "Cuoci le uova strapazzate in una padella antiaderente.",
      "Schiaccia l'avocado sul pane, aggiungi le uova e il pomodoro a fette.",
    ],
  },
  {
    id: "pane-burro-arachidi",
    nome: "Pane, burro di arachidi, banana e latte",
    tipo: "colazione",
    vegetariana: true,
    minuti: 5,
    ingredienti: [["pane", 70], ["burro_arachidi", 20], ["banana", 120], ["latte", 200]],
    passaggi: [
      "Spalma il burro di arachidi sul pane.",
      "Aggiungi la banana a rondelle.",
      "Accompagna con un bicchiere di latte.",
    ],
  },
  {
    id: "fette-ricotta-miele",
    nome: "Fette biscottate con ricotta e miele, e un'arancia",
    tipo: "colazione",
    vegetariana: true,
    minuti: 5,
    ingredienti: [["fette_biscottate", 40], ["ricotta", 100], ["miele", 15], ["arancia", 200]],
    passaggi: ["Spalma la ricotta sulle fette biscottate.", "Aggiungi il miele.", "Accompagna con l'arancia."],
  },

  // Pranzi
  {
    id: "pasta-tonno",
    nome: "Pasta integrale al pomodoro e tonno",
    tipo: "pranzo",
    vegetariana: false,
    minuti: 20,
    ingredienti: [["pasta", 90], ["passata", 150], ["tonno", 80], ["cipolla", 30], ["olio", 10]],
    passaggi: [
      "Soffriggi la cipolla tritata nell'olio per 2 minuti.",
      "Aggiungi la passata e cuoci 10 minuti; unisci il tonno sgocciolato alla fine.",
      "Cuoci la pasta in acqua salata, scolala e condiscila con il sugo.",
    ],
  },
  {
    id: "riso-pollo-verdure",
    nome: "Riso basmati con pollo e verdure",
    tipo: "pranzo",
    vegetariana: false,
    minuti: 25,
    ingredienti: [["riso", 80], ["pollo", 150], ["zucchine", 150], ["peperoni", 100], ["olio", 10]],
    passaggi: [
      "Cuoci il riso in acqua salata.",
      "Taglia pollo e verdure a cubetti e saltali in padella con l'olio per 10-12 minuti.",
      "Unisci il riso e mescola.",
    ],
  },
  {
    id: "quinoa-ceci-feta",
    nome: "Insalata di quinoa con ceci e feta",
    tipo: "pranzo",
    vegetariana: true,
    minuti: 20,
    ingredienti: [["quinoa", 70], ["ceci", 120], ["feta", 50], ["pomodori", 150], ["insalata", 50], ["olio", 10]],
    passaggi: [
      "Sciacqua la quinoa e cuocila in acqua per 15 minuti, poi lasciala raffreddare.",
      "Unisci ceci sgocciolati, pomodori a cubetti, insalata e feta sbriciolata.",
      "Condisci con l'olio.",
    ],
  },
  {
    id: "pasta-lenticchie",
    nome: "Pasta e lenticchie",
    tipo: "pranzo",
    vegetariana: true,
    minuti: 40,
    ingredienti: [["pasta", 70], ["lenticchie", 50], ["passata", 100], ["carote", 80], ["cipolla", 30], ["olio", 10], ["parmigiano", 10]],
    passaggi: [
      "Soffriggi cipolla e carota tritate nell'olio.",
      "Aggiungi lenticchie, passata e acqua: cuoci 25 minuti.",
      "Aggiungi la pasta e cuocila nel brodo; completa con il parmigiano.",
    ],
  },
  {
    id: "couscous-tacchino",
    nome: "Couscous con tacchino e verdure",
    tipo: "pranzo",
    vegetariana: false,
    minuti: 20,
    ingredienti: [["couscous", 80], ["tacchino", 120], ["zucchine", 150], ["carote", 80], ["olio", 10]],
    passaggi: [
      "Versa sul couscous lo stesso volume di acqua bollente salata e copri per 5 minuti.",
      "Cuoci tacchino e verdure a pezzetti in padella con l'olio.",
      "Sgrana il couscous con una forchetta e unisci tutto.",
    ],
  },

  // Cene
  {
    id: "salmone-patate-broccoli",
    nome: "Salmone al forno con patate e broccoli",
    tipo: "cena",
    vegetariana: false,
    minuti: 35,
    ingredienti: [["salmone", 130], ["patate", 200], ["broccoli", 200], ["olio", 10]],
    passaggi: [
      "Taglia le patate a spicchi e infornale a 200 °C con metà dell'olio per 15 minuti.",
      "Aggiungi il salmone e i broccoli e cuoci altri 15 minuti.",
      "Condisci con il resto dell'olio.",
    ],
  },
  {
    id: "frittata-spinaci",
    nome: "Frittata di spinaci con pane integrale",
    tipo: "cena",
    vegetariana: true,
    minuti: 20,
    ingredienti: [["uova", 180], ["spinaci", 200], ["parmigiano", 15], ["pane", 60], ["olio", 5]],
    passaggi: [
      "Cuoci gli spinaci in padella finché l'acqua evapora.",
      "Sbatti le uova con il parmigiano e versale sugli spinaci con l'olio.",
      "Cuoci a fuoco basso coperto, gira la frittata e servila con il pane.",
    ],
  },
  {
    id: "merluzzo-patate",
    nome: "Merluzzo con patate e insalata",
    tipo: "cena",
    vegetariana: false,
    minuti: 30,
    ingredienti: [["merluzzo", 200], ["patate", 250], ["insalata", 80], ["olio", 15], ["pane", 50]],
    passaggi: [
      "Lessa le patate a pezzi per 15 minuti.",
      "Cuoci il merluzzo in padella con un filo d'olio, 4-5 minuti per lato.",
      "Servi con patate, insalata condita con l'olio e il pane.",
    ],
  },
  {
    id: "tofu-riso-verdure",
    nome: "Tofu saltato con riso e verdure",
    tipo: "cena",
    vegetariana: true,
    minuti: 25,
    ingredienti: [["tofu", 150], ["riso", 70], ["broccoli", 150], ["carote", 80], ["olio", 10]],
    passaggi: [
      "Cuoci il riso.",
      "Taglia il tofu a cubetti e rosolalo in padella con l'olio.",
      "Aggiungi broccoli e carote a pezzetti, cuoci 8 minuti e servi con il riso.",
    ],
  },
  {
    id: "pollo-patate-zucchine",
    nome: "Pollo con patate al forno e zucchine",
    tipo: "cena",
    vegetariana: false,
    minuti: 40,
    ingredienti: [["pollo", 150], ["patate", 250], ["zucchine", 200], ["olio", 15]],
    passaggi: [
      "Inforna le patate a spicchi con metà dell'olio a 200 °C per 20 minuti.",
      "Aggiungi il pollo e le zucchine a rondelle e cuoci altri 15-20 minuti.",
      "Condisci con il resto dell'olio.",
    ],
  },
  {
    id: "insalatona-cannellini",
    nome: "Insalatona con cannellini e mozzarella",
    tipo: "cena",
    vegetariana: true,
    minuti: 10,
    ingredienti: [["cannellini", 200], ["mozzarella", 100], ["pomodori", 200], ["insalata", 80], ["olio", 10], ["pane", 50]],
    passaggi: [
      "Sciacqua e sgocciola i cannellini.",
      "Unisci insalata, pomodori a pezzi e mozzarella a cubetti.",
      "Condisci con l'olio e accompagna con il pane.",
    ],
  },

  // Spuntini
  {
    id: "yogurt-frutti-bosco",
    nome: "Yogurt greco con frutti di bosco",
    tipo: "spuntino",
    vegetariana: true,
    minuti: 2,
    ingredienti: [["yogurt_greco", 150], ["frutti_bosco", 100], ["miele", 5]],
    passaggi: ["Unisci lo yogurt, i frutti di bosco scongelati e il miele."],
  },
  {
    id: "mela-mandorle",
    nome: "Mela e mandorle",
    tipo: "spuntino",
    vegetariana: true,
    minuti: 1,
    ingredienti: [["mela", 150], ["mandorle", 20]],
    passaggi: ["Una mela e una manciata di mandorle."],
  },
  {
    id: "gallette-bresaola",
    nome: "Gallette di riso con bresaola",
    tipo: "spuntino",
    vegetariana: false,
    minuti: 2,
    ingredienti: [["gallette", 25], ["bresaola", 50]],
    passaggi: ["Metti la bresaola sulle gallette."],
  },
  {
    id: "banana-burro-arachidi",
    nome: "Banana con burro di arachidi",
    tipo: "spuntino",
    vegetariana: true,
    minuti: 1,
    ingredienti: [["banana", 100], ["burro_arachidi", 15]],
    passaggi: ["Taglia la banana a rondelle e spalmaci sopra il burro di arachidi."],
  },
];

if (typeof module !== "undefined" && module.exports) {
  module.exports = { PRODOTTI, CATEGORIE_SPESA, RICETTE };
}
