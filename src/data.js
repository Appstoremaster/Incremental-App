// Alle Inhalte für den Prototyp. Zahlen und Texte stehen hier, nicht im Code.

export const OFFLINE_CAP_MS = 12 * 60 * 60 * 1000;
export const REPORT_MIN_MS = 60 * 1000;

export const FOCUS_MAX_BASE = 3;
export const FOCUS_REGEN_MS = 4 * 60 * 60 * 1000;
export const WORK_COINS_PER_MIN = 5;

export const ABILITY_MAX_LEVEL = 5;
export const RESEARCH_MAX_LEVEL = 6;

export const ABILITY_COSTS = [
  { tokens: 3, coins: 100 },
  { tokens: 5, coins: 300 },
  { tokens: 8, coins: 900 },
  { tokens: 12, coins: 2700 },
  { tokens: 18, coins: 8100 },
];

export const RESEARCH_COSTS = [50, 150, 450, 1350, 4000, 10000];
export const RESEARCH_TIMES_MS = [
  5 * 60 * 1000,
  20 * 60 * 1000,
  60 * 60 * 1000,
  3 * 60 * 60 * 1000,
  8 * 60 * 60 * 1000,
  12 * 60 * 60 * 1000,
];

export const EGG_BASE_PRICE = 100;
export const EGG_PRICE_GROWTH = 1.35;
export const EGG_ODDS = { common: 0.7, rare: 0.25, epic: 0.05 };
export const PITY_RARE = 10;
export const PITY_EPIC = 30;
export const DUPLICATE_TOKENS = { common: 2, rare: 3, epic: 5, legendary: 10 };

export const RARITIES = {
  common: { label: "Häufig" },
  rare: { label: "Selten" },
  epic: { label: "Episch" },
  legendary: { label: "Legendär" },
};

// Runde 38: Brutkasten im Eierladen. Eier brüten in Echtzeit (auch offline) und schlüpfen nacheinander.
export const INCUBATOR = { price: 300, hatchMs: 30 * 1000, maxQueue: 6 };
export const LEGENDARY_EGG = { price: 800, hatchMs: 60 * 1000 };
export const DECO_MAX_PLACED = 3;

export const SPECIES = [
  {
    id: "moosrind",
    name: "Moosrind",
    emoji: "🐃",
    rarity: "common",
    palette: { from: "#e6f0d6", to: "#c3dba9", ink: "#31492f" },
    hp: 120,
    atk: 12,
    ability: {
      name: "Wurzelstampfer",
      icon: "🌱",
      type: "stomp",
      desc: "Stampft auf den Boden und betäubt den Gegner.",
      tracks: [
        { label: "Wucht", base: 20, per: 5, suffix: " Schaden", decimals: 0 },
        { label: "Betäubung", base: 1, per: 0.25, suffix: " s", decimals: 2 },
        { label: "Abklingzeit", base: 45, per: -3, suffix: " s", decimals: 0 },
      ],
    },
  },
  {
    id: "flaumfuchs",
    name: "Flaumfuchs",
    emoji: "🦊",
    rarity: "common",
    palette: { from: "#fde7d1", to: "#f5c6a0", ink: "#5c3520" },
    hp: 80,
    atk: 16,
    ability: {
      name: "Windschritt",
      icon: "🍂",
      type: "windstep",
      desc: "Huscht durch das Unterholz: mehr Beute und schnellere Angriffe.",
      tracks: [
        { label: "Beute", base: 15, per: 5, suffix: " %", decimals: 0 },
        { label: "Dauer", base: 8, per: 1, suffix: " s", decimals: 0 },
        { label: "Abklingzeit", base: 50, per: -4, suffix: " s", decimals: 0 },
      ],
    },
  },
  {
    id: "kieselkrabbe",
    name: "Kieselkrabbe",
    emoji: "🦀",
    rarity: "common",
    palette: { from: "#f8ead6", to: "#ecc9ad", ink: "#5a3a28" },
    hp: 110,
    atk: 10,
    ability: {
      name: "Panzerkamm",
      icon: "🛡️",
      type: "shield",
      desc: "Baut einen Schild, der Schaden abfängt.",
      tracks: [
        { label: "Schild", base: 30, per: 10, suffix: "", decimals: 0 },
        { label: "Dauer", base: 6, per: 1, suffix: " s", decimals: 0 },
        { label: "Abklingzeit", base: 60, per: -4, suffix: " s", decimals: 0 },
      ],
    },
  },
  {
    id: "wolkenlama",
    name: "Wolkenlama",
    emoji: "🦙",
    rarity: "rare",
    palette: { from: "#e6ebf9", to: "#c7d4f0", ink: "#2f3c60" },
    hp: 100,
    atk: 14,
    ability: {
      name: "Wolkenruf",
      icon: "☁️",
      type: "rally",
      desc: "Ruft eine Wolke, die deinen Schaden erhöht.",
      tracks: [
        { label: "Gruppenbonus", base: 10, per: 3, suffix: " %", decimals: 0 },
        { label: "Dauer", base: 10, per: 2, suffix: " s", decimals: 0 },
        { label: "Abklingzeit", base: 70, per: -5, suffix: " s", decimals: 0 },
      ],
    },
  },
  {
    id: "glutschnecke",
    name: "Glutschnecke",
    emoji: "🐌",
    rarity: "rare",
    palette: { from: "#fbe0cf", to: "#f2b598", ink: "#5a2e1e" },
    hp: 90,
    atk: 12,
    ability: {
      name: "Glutspur",
      icon: "🔥",
      type: "burn",
      desc: "Hinterlässt eine brennende Spur.",
      tracks: [
        { label: "Brandschaden", base: 8, per: 2, suffix: " /s", decimals: 0 },
        { label: "Dauer", base: 5, per: 1, suffix: " s", decimals: 0 },
        { label: "Abklingzeit", base: 40, per: -3, suffix: " s", decimals: 0 },
      ],
    },
  },
  {
    id: "nebelreiher",
    name: "Nebelreiher",
    emoji: "🦢",
    rarity: "epic",
    palette: { from: "#e2f0f1", to: "#b8d8dd", ink: "#24434a" },
    hp: 95,
    atk: 15,
    ability: {
      name: "Nebelheilung",
      icon: "🌫️",
      type: "heal",
      desc: "Hüllt dich in heilenden Nebel.",
      tracks: [
        { label: "Heilung", base: 5, per: 2, suffix: " /s", decimals: 0 },
        { label: "Dauer", base: 4, per: 1, suffix: " s", decimals: 0 },
        { label: "Abklingzeit", base: 60, per: -4, suffix: " s", decimals: 0 },
      ],
    },
  },
  // ---------- Runde 38: legendäre Tiere aus dem Brutkasten (legendäre Eier) ----------
  {
    id: "polarhirsch",
    name: "Polarhirsch",
    emoji: "🦌",
    rarity: "legendary",
    palette: { from: "#eaf3fc", to: "#bdd4ea", ink: "#2c4258" },
    hp: 118,
    atk: 17,
    ability: {
      name: "Nordlichtschritt",
      icon: "🌌",
      type: "windstep",
      desc: "Tanzt über den Schnee: mehr Beute und schnellere Angriffe.",
      tracks: [
        { label: "Beute", base: 20, per: 4, suffix: " %", decimals: 0 },
        { label: "Dauer", base: 8, per: 1, suffix: " s", decimals: 0 },
        { label: "Abklingzeit", base: 48, per: -4, suffix: " s", decimals: 0 },
      ],
    },
  },
  {
    id: "frostdrache",
    name: "Frostdrache",
    emoji: "🐉",
    rarity: "legendary",
    palette: { from: "#e2f4fb", to: "#9fd0e8", ink: "#1d3f58" },
    hp: 145,
    atk: 20,
    ability: {
      name: "Eisatem",
      icon: "❄️",
      type: "burn",
      desc: "Haucht eisigen Frost über den Gegner.",
      tracks: [
        { label: "Frostschaden", base: 10, per: 2, suffix: " /s", decimals: 0 },
        { label: "Dauer", base: 5, per: 1, suffix: " s", decimals: 0 },
        { label: "Abklingzeit", base: 55, per: -4, suffix: " s", decimals: 0 },
      ],
    },
  },
  {
    id: "mondhase",
    name: "Mondhase",
    emoji: "🐇",
    rarity: "legendary",
    palette: { from: "#eee6fb", to: "#cbb8ef", ink: "#3a2a5c" },
    hp: 100,
    atk: 18,
    ability: {
      name: "Mondsegen",
      icon: "🌙",
      type: "heal",
      desc: "Badet im Mondlicht und heilt Wunden.",
      tracks: [
        { label: "Heilung", base: 6, per: 2, suffix: " /s", decimals: 0 },
        { label: "Dauer", base: 5, per: 1, suffix: " s", decimals: 0 },
        { label: "Abklingzeit", base: 55, per: -4, suffix: " s", decimals: 0 },
      ],
    },
  },
];

export const RESEARCH_LINES = [
  {
    id: "futterkunde",
    name: "Futterkunde",
    icon: "🌾",
    desc: "Mehr Münzen aus der Arbeit deiner Tiere.",
    unlock: { type: "start" },
  },
  {
    id: "tierpflege",
    name: "Tierpflege",
    icon: "💤",
    desc: "Schnellere Fokus-Regeneration. Auf Stufe 6 ein Fokusplatz mehr.",
    unlock: { type: "start" },
  },
  {
    id: "studiertempo",
    name: "Studiertempo",
    icon: "🖋️",
    desc: "Kürzere Forschungszeiten. Wirkt auch auf sich selbst.",
    unlock: { type: "start" },
  },
  {
    id: "kraeuterkunde",
    name: "Kräuterkunde",
    icon: "🌿",
    desc: "Mehr Beute aus Mini-Läufen.",
    unlock: { type: "miniWin" },
  },
];

// Runde 38: Items beim Ausstatter. Jedes Item wird einmal gekauft und kann einem Tier angelegt werden.
export const ITEMS = [
  {
    id: "regenschirm",
    name: "Regenschirm",
    icon: "☂️",
    price: 120,
    desc: "Schützt im Regen und bringt dem Träger etwas mehr Leben im Wildpfad.",
    effects: { hp: 15 },
  },
  {
    id: "sonnenbrille",
    name: "Sonnenbrille",
    icon: "🕶️",
    price: 180,
    desc: "Cooler Blick: etwas mehr Beute im Wildpfad.",
    effects: { lootPct: 10 },
  },
  {
    id: "zylinder",
    name: "Zylinder",
    icon: "🎩",
    price: 240,
    desc: "Vornehm und fleißig: mehr Münzen bei der Arbeit.",
    effects: { workPct: 14 },
  },
  {
    id: "schal",
    name: "Warmer Schal",
    icon: "🧣",
    price: 150,
    desc: "Gemütlich: schnellere Fokus-Regeneration.",
    effects: { focusPct: 15 },
  },
  {
    id: "rose",
    name: "Rose",
    icon: "🌹",
    price: 200,
    desc: "Ein kleines Geschenk: mehr Beute und ein wenig mehr Arbeitslohn.",
    effects: { lootPct: 8, workPct: 6 },
  },
  {
    id: "umhang",
    name: "Umhang",
    icon: "🧥",
    price: 320,
    desc: "Schützt vor Wind und Wetter: mehr Arbeitslohn und schnellerer Fokus.",
    effects: { workPct: 10, focusPct: 10 },
  },
  {
    id: "laterne",
    name: "Laterne",
    icon: "🏮",
    price: 260,
    desc: "Weist den Weg: schnellere Fokus-Regeneration und mehr Beute.",
    effects: { focusPct: 20, lootPct: 5 },
  },
  {
    id: "zauberstab",
    name: "Zauberstab",
    icon: "🪄",
    price: 500,
    desc: "Stark und glücklich: mehr Arbeitslohn, mehr Beute und ein Angriffspunkt.",
    effects: { workPct: 12, lootPct: 12, atk: 2 },
  },
];

// Runde 38: Hof-Deko. Gekaufte Deko kann aufgestellt werden (höchstens drei Stücke) und gibt einen kleinen Hofbonus.
export const DECORATIONS = [
  {
    id: "schneemann",
    name: "Schneemann",
    icon: "⛄",
    price: 90,
    desc: "Ein freundlicher Schneemann im Hof: schnellere Fokus-Regeneration.",
    effects: { focusPct: 5 },
  },
  {
    id: "sonnenblume",
    name: "Sonnenblume",
    icon: "🌻",
    price: 120,
    desc: "Leuchtet gelb: etwas mehr Münzen bei der Arbeit.",
    effects: { workPct: 4 },
  },
  {
    id: "gartenbank",
    name: "Gartenbank",
    icon: "🪑",
    price: 140,
    desc: "Zum Ausruhen: schnellere Fokus-Regeneration.",
    effects: { focusPct: 8 },
  },
  {
    id: "kraeuterbeet",
    name: "Kräuterbeet",
    icon: "🪴",
    price: 160,
    desc: "Frisches Grün: etwas mehr Beute im Wildpfad.",
    effects: { lootPct: 5 },
  },
  {
    id: "vogelhaus",
    name: "Vogelhaus",
    icon: "🐦",
    price: 200,
    desc: "Gäste zwitschern: mehr Beute im Wildpfad.",
    effects: { lootPct: 8 },
  },
  {
    id: "gartenlaterne",
    name: "Gartenlaterne",
    icon: "🏮",
    price: 220,
    desc: "Warmes Licht am Abend: mehr Münzen bei der Arbeit.",
    effects: { workPct: 6 },
  },
];

export const RUN = {
  id: "wildpfad",
  name: "Wildpfad",
  icon: "🌲",
  speed: 3,
  heroAttackEvery: 1.2,
  healBetween: 0.2,
  winCoins: 30,
  lossCoins: 10,
  winTokens: 2,
  lossTokens: 1,
  stages: [
    { id: "wicht", name: "Brombeerwicht", emoji: "🌿", hp: 55, atk: 5, attackEvery: 2.0 },
    { id: "frosch", name: "Pfützenfrosch", emoji: "🐸", hp: 80, atk: 7, attackEvery: 2.0 },
    { id: "waechter", name: "Dornenwächter", emoji: "🌵", hp: 110, atk: 9, attackEvery: 2.0 },
  ],
};
