import { Px, C, mulberry32 } from "./pixel-lib.mjs";

/* ============================================================
   Runde 16: Grasbüschel (Wachstumsstufen), Deko-Kiste und
   Farm-Dekorationen für den Laden.
   ============================================================ */

const RIM = "#33231a";
const SNOW = "#f4f9fc", SNOW_HI = "#ffffff", SNOW_SH = "#d5e5f0";

/* ---------- Gras: 3 Sorten × 4 Stufen (16×12 pro Feld) ---------- */
export const GRASS = { fw: 16, fh: 12, variants: 3, stages: 4 };

const G = { rim: "#2c4629", deep: "#3d6537", mid: "#5a8a48", hi: "#82b45c", top: "#aed37e", tip: "#d6eda6" };

function bladeX(b, t) {
  return Math.max(1, Math.min(14, Math.round(b.bx + b.lean * t * t)));
}

function drawGrassCell(p, ox, oy, variant, stage) {
  const rng = mulberry32(700 + variant * 37);
  const baseY = oy + 10;
  if (stage === 0) {
    // abgefressen: kurze Stoppeln und Erde
    for (const [dx, h] of [[4, 1], [7, 2], [10, 1], [12, 2]]) {
      p.set(ox + dx, baseY, C(G.deep));
      p.set(ox + dx, baseY - 1, C(G.mid));
      if (h > 1) p.set(ox + dx, baseY - 2, C(G.hi));
    }
    p.set(ox + 6, baseY + 1, C("#6b523a"));
    p.set(ox + 9, baseY + 1, C("#7d6144"));
    return;
  }
  // Bodenpolster
  const pad = stage === 1 ? 2.6 : stage === 2 ? 4.2 : 5.2;
  p.ellipse(ox + 8, baseY + 0.2, pad + 0.8, 1.7, C(G.deep));
  p.ellipse(ox + 8, baseY - 0.2, pad, 1.1, C(G.rim));
  // Halme: außen kurz und schräg, innen lang und aufrecht
  const list = [];
  const outer = stage === 1 ? 2 : stage === 2 ? 4 : 5;
  for (let i = 0; i < outer; i++) {
    const t = outer === 1 ? 0.5 : i / (outer - 1);
    const bx = 3 + t * 10;
    const side = t - 0.5;
    const len = Math.max(2, (stage === 1 ? 3 : stage === 2 ? 5 : 7) + Math.round(rng() * 2) - Math.round(Math.abs(side) * 3));
    list.push({ bx, len, lean: Math.round(side * (stage === 3 ? 4.6 : 3.4)) });
  }
  const inner = stage === 1 ? 1 : stage === 2 ? 2 : 3;
  for (let i = 0; i < inner; i++) {
    const bx = inner === 1 ? 8 : stage === 2 ? 6 + i * 4 : 5.5 + i * 2.6;
    list.push({ bx, len: (stage === 1 ? 4 : stage === 2 ? 6 : 9) - (i % 2), lean: Math.round((i - (inner - 1) / 2) * 1.1) + (rng() < 0.5 ? 1 : -1) });
  }
  // 1) dunkle Ränder, 2) grüne Halme, 3) Spitzen
  for (const b of list) {
    for (let i = 0; i <= b.len; i++) {
      const x = bladeX(b, i / b.len), y = baseY - i;
      p.set(ox + x - 1, y, C(G.rim));
      p.set(ox + x + 1, y, C(G.rim));
    }
  }
  for (const b of list) {
    for (let i = 0; i <= b.len; i++) {
      const t = i / b.len;
      const x = bladeX(b, t), y = baseY - i;
      const c = t > 0.72 ? G.tip : t > 0.42 ? G.top : t > 0.18 ? G.hi : G.mid;
      p.set(ox + x, y, C(c));
    }
  }
  if (stage >= 2 && variant !== 0) {
    // kleiner Schneerest am Fuß
    p.set(ox + 3, baseY + 1, C(SNOW_SH));
    p.set(ox + 4, baseY + 1, C(SNOW));
    p.set(ox + 4, baseY, C(SNOW_HI));
  }
}

export function makeGrassSheet() {
  const p = new Px(GRASS.fw * GRASS.stages, GRASS.fh * GRASS.variants);
  for (let v = 0; v < GRASS.variants; v++) {
    for (let s = 0; s < GRASS.stages; s++) {
      drawGrassCell(p, s * GRASS.fw, v * GRASS.fh, v, s);
    }
  }
  return p;
}

/* ---------- Deko-Kiste (Geschenkkiste unten links im Hof) ---------- */
export function makeDecoCrate() {
  const p = new Px(46, 42);
  const wood = "#8a5f3c", hi = "#b08356", lo = "#5c3c26", deep = "#43312a";
  // Korpus
  p.rect(6, 16, 34, 22, C(wood));
  for (let x = 8; x < 40; x += 6) p.rect(x, 17, 1, 20, C(lo));
  p.rect(6, 16, 34, 2, C(hi));
  p.rect(6, 35, 34, 3, C(deep));
  // Deckel, leicht schräg / überstehend
  p.rect(3, 8, 40, 9, C("#9a6b44"));
  p.rect(3, 8, 40, 2, C(hi));
  p.rect(3, 15, 40, 2, C(lo));
  // Schleife (rotes Band)
  const red = "#c9483d", redHi = "#e8695c", redLo = "#8f3230", gold = "#f0c98a";
  p.rect(21, 8, 4, 28, C(red));
  p.rect(21, 8, 1, 28, C(redHi));
  p.rect(24, 8, 1, 28, C(redLo));
  // Schleifenbogen oben
  p.ellipse(15, 5, 6, 3.4, C(red));
  p.ellipse(31, 5, 6, 3.4, C(red));
  p.ellipse(15, 4.4, 3, 1.2, C(redHi));
  p.ellipse(31, 4.4, 3, 1.2, C(redHi));
  p.ellipse(15, 6.2, 3, 1.4, C(redLo));
  p.ellipse(31, 6.2, 3, 1.4, C(redLo));
  p.ellipse(23, 7, 3.2, 2.6, C(red));
  p.set(22, 6, C(redHi));
  // Schnee auf dem Deckel
  p.ellipse(10, 8, 6, 1.8, C(SNOW));
  p.ellipse(36, 8, 6, 1.8, C(SNOW));
  p.rect(12, 6, 22, 2, C(SNOW));
  p.rect(14, 5, 8, 1, C(SNOW_HI));
  p.set(8, 7, C(SNOW_HI));
  // Steckschloss
  p.rect(20, 18, 6, 5, C(gold));
  p.rect(22, 19, 2, 3, C("#5c3c26"));
  p.rect(21, 22, 4, 1, C("#b8903e"));
  p.outline(C(RIM));
  return p;
}

/* ---------- Farm-Dekorationen ---------- */
export const DECOS = [
  { id: "snowman", name: "Schneemann", desc: "Ein freundlicher Schneemann mit roter Mütze und Schal.", price: 1, w: 30, h: 38, baseY: 35 },
  { id: "hay", name: "Heuballen", desc: "Goldener Heuballen mit Schnur – ein gemütlicher Platz zum Anlehnen.", price: 1, w: 34, h: 26, baseY: 23 },
  { id: "scarecrow", name: "Vogelscheuche", desc: "Vogelscheuche mit Strohhut und geflicktem Mantel.", price: 2, w: 34, h: 52, baseY: 49 },
  { id: "bench", name: "Holzbank", desc: "Verschneite Gartenbank für eine Pause zwischendurch.", price: 1, w: 38, h: 24, baseY: 21 },
  { id: "planter", name: "Tannenkasten", desc: "Holzkasten mit Tannenzweigen und roten Beeren.", price: 1, w: 30, h: 26, baseY: 23 },
  { id: "sled", name: "Schlitten", desc: "Alter Holzschlitten mit roten Kufen.", price: 1, w: 38, h: 22, baseY: 19 },
];

function r3(p, x, y, w, h, col) {
  p.rect(x, y, w, h, C(col));
}

function decoSnowman() {
  const p = new Px(30, 38);
  const rim = "#3a4a58";
  // Körperkugeln
  p.ellipse(15, 27, 9.4, 8.2, C("#e7f0f7"));
  p.ellipse(15, 16, 7.2, 6.4, C("#edf5fa"));
  p.ellipse(15, 7.6, 5.2, 4.8, C("#f6fafc"));
  // Schattierung rechts
  p.ellipse(19, 28, 4, 6, C("#c9dbe8"));
  p.ellipse(18.4, 17, 3, 4.4, C("#d5e4ef"));
  p.ellipse(17.6, 8.4, 2, 3, C("#dbe9f2"));
  p.ellipse(15, 27, 7.2, 6.2, C("#eef5fa"));
  p.ellipse(15, 16, 5.4, 4.6, C("#f4f9fc"));
  // Augen, Mund, Nase
  p.set(13, 6, C("#2b2320")); p.set(17, 6, C("#2b2320"));
  p.set(13, 7, C("#2b2320")); p.set(17, 7, C("#2b2320"));
  p.set(15, 8, C("#e8802e")); p.set(16, 9, C("#e8802e")); p.set(17, 9, C("#c9641f"));
  for (const [mx, my] of [[12, 11], [14, 12], [16, 12], [18, 11]]) p.set(mx, my, C("#4a4038"));
  // Knöpfe
  p.set(13, 18, C("#35292a")); p.set(17, 18, C("#35292a"));
  p.set(13, 24, C("#35292a")); p.set(17, 24, C("#35292a"));
  // Schal
  r3(p, 9, 12, 12, 3, "#c9483d");
  r3(p, 9, 12, 12, 1, "#e8695c");
  r3(p, 18, 14, 3, 7, "#c9483d");
  r3(p, 18, 14, 1, 7, "#e8695c");
  r3(p, 18, 20, 3, 1, "#8f3230");
  // Eimer als Hut
  r3(p, 11, 1, 8, 2, "#7a8794");
  r3(p, 10, 3, 10, 3, "#9aa7b3");
  r3(p, 10, 3, 2, 3, "#c2ccd6");
  // Arme
  for (const [x, y] of [[5, 18], [4, 16], [6, 20], [25, 17], [26, 19], [24, 15], [27, 15]]) p.set(x, y, C("#5c3c26"));
  p.set(6, 17, C("#5c3c26")); p.set(24, 17, C("#5c3c26"));
  p.outline(C(rim));
  return p;
}

function decoHay() {
  const p = new Px(34, 26);
  const rng = mulberry32(4242);
  p.rect(3, 7, 28, 16, C("#e0b35c"));
  p.rect(3, 7, 28, 3, C("#f0cd7a"));
  p.rect(3, 20, 28, 3, C("#b88a3e"));
  for (let i = 0; i < 46; i++) {
    const x = 4 + Math.floor(rng() * 26), y = 8 + Math.floor(rng() * 14);
    const l = rng() < 0.5 ? "#c79a45" : rng() < 0.5 ? "#f6da93" : "#a67c36";
    p.set(x, y, C(l));
    if (rng() < 0.4) p.set(x + 1, y, C(l));
  }
  // Schnüre
  for (const sx of [10, 23]) {
    p.rect(sx, 6, 2, 18, C("#7a5434"));
    p.rect(sx, 6, 1, 18, C("#a67a4e"));
  }
  // Schneehaube
  p.ellipse(17, 6.4, 13, 3.2, C(SNOW));
  p.ellipse(14, 5.2, 7, 1.4, C(SNOW_HI));
  p.ellipse(24, 7, 5, 1.2, C(SNOW_SH));
  p.outline(C(RIM));
  return p;
}

function decoScarecrow() {
  const p = new Px(34, 52);
  // Pfosten
  p.rect(16, 24, 3, 25, C("#7a5434"));
  p.rect(16, 24, 1, 25, C("#a67a4e"));
  // Querbalken
  p.rect(4, 22, 27, 3, C("#8a5f3c"));
  p.rect(4, 22, 27, 1, C("#b08356"));
  // Mantel
  p.rect(9, 23, 17, 14, C("#4f7ea6"));
  p.rect(9, 23, 17, 2, C("#6f9cc4"));
  p.rect(12, 27, 4, 4, C("#c9483d"));
  p.rect(18, 30, 5, 4, C("#e0b35c"));
  p.set(13, 28, C("#8f3230")); p.set(20, 31, C("#b88a3e"));
  p.rect(11, 36, 13, 2, C("#3f6a8c"));
  // Ärmel + Stroh
  for (const sx of [3, 7, 25, 29]) {
    p.set(sx, 23, C("#e0b35c")); p.set(sx, 24, C("#c79a45")); p.set(sx + (sx < 15 ? -1 : 1), 24, C("#f0cd7a"));
    if (sx % 2) p.set(sx, 25, C("#a67c36"));
  }
  p.rect(5, 20, 5, 5, C("#4f7ea6"));
  p.rect(24, 20, 5, 5, C("#4f7ea6"));
  // Kopf (Stoffsack)
  p.ellipse(17, 13, 6.4, 6.4, C("#e6d3ae"));
  p.ellipse(19, 14.5, 3.4, 4.4, C("#cdb78e"));
  p.ellipse(17, 12.6, 4.6, 4.8, C("#eddcbb"));
  p.set(14, 12, C("#35292a")); p.set(20, 12, C("#35292a"));
  p.set(15, 16, C("#8f3230")); p.set(16, 17, C("#8f3230")); p.set(17, 17, C("#8f3230")); p.set(18, 16, C("#8f3230"));
  p.set(17, 13, C("#c9641f"));
  // Strohhut
  p.ellipse(17, 7, 11.5, 2.8, C("#e0b35c"));
  p.ellipse(17, 6.2, 9, 1.6, C("#f0cd7a"));
  p.rect(12, 2, 10, 4, C("#d0a250"));
  p.rect(12, 2, 10, 1, C("#f0cd7a"));
  p.rect(12, 5, 10, 2, C("#c9483d"));
  // Schnee auf der Hutkrempe
  p.rect(8, 5, 6, 1, C(SNOW));
  p.rect(22, 5, 5, 1, C(SNOW));
  p.set(10, 4, C(SNOW_HI));
  p.outline(C(RIM));
  return p;
}

function decoBench() {
  const p = new Px(38, 24);
  const wood = "#8a5f3c", hi = "#b08356", lo = "#5c3c26";
  // Rückenlehne
  p.rect(4, 3, 30, 2, C(hi));
  p.rect(4, 6, 30, 2, C(wood));
  p.rect(4, 9, 30, 2, C(wood));
  p.rect(4, 9, 30, 1, C(lo));
  // Seitenteile
  p.rect(4, 3, 2, 16, C(lo));
  p.rect(32, 3, 2, 16, C(lo));
  p.rect(4, 3, 1, 16, C(wood));
  p.rect(32, 3, 1, 16, C(wood));
  // Sitzfläche
  p.rect(2, 12, 34, 3, C(wood));
  p.rect(2, 12, 34, 1, C(hi));
  p.rect(2, 15, 34, 1, C(lo));
  // Beine
  p.rect(5, 16, 2, 5, C(lo));
  p.rect(31, 16, 2, 5, C(lo));
  p.rect(14, 16, 2, 5, C("#43312a"));
  p.rect(23, 16, 2, 5, C("#43312a"));
  // Schnee auf Rückenlehne und Sitz
  p.rect(6, 1, 26, 2, C(SNOW));
  p.rect(8, 0, 10, 1, C(SNOW_HI));
  p.rect(26, 0, 6, 1, C(SNOW_SH));
  p.ellipse(8, 13, 4, 1.4, C(SNOW));
  p.ellipse(31, 13, 4, 1.4, C(SNOW));
  p.set(7, 12, C(SNOW_HI));
  p.outline(C(RIM));
  return p;
}

function decoPlanter() {
  const p = new Px(30, 26);
  // Holzkasten
  p.rect(4, 15, 22, 9, C("#8a5f3c"));
  p.rect(4, 15, 22, 2, C("#b08356"));
  p.rect(4, 22, 22, 2, C("#5c3c26"));
  for (const x of [9, 15, 21]) p.rect(x, 17, 1, 6, C("#5c3c26"));
  // Tannenzweige
  const green = "#3f7a4a", greenHi = "#63a86a", greenLo = "#2f5c3c";
  for (const [x, y, w] of [[7, 12, 12], [6, 9, 10], [8, 6, 7], [16, 11, 9], [17, 8, 8], [16, 4, 6]]) {
    p.ellipse(x + 2, y, w / 2, 3.4, C(green));
    p.ellipse(x + 1, y - 1, w / 3, 1.6, C(greenHi));
    p.ellipse(x + 3, y + 1.4, w / 3, 1.4, C(greenLo));
  }
  p.set(15, 1, C(greenHi)); p.set(14, 2, C(green));
  // rote Beeren
  for (const [x, y] of [[9, 8], [13, 11], [20, 9], [22, 13], [17, 14]]) {
    p.set(x, y, C("#d0473c")); p.set(x + 1, y, C("#a83030")); p.set(x, y - 1, C("#f08a80"));
  }
  // Schnee
  p.rect(5, 14, 20, 2, C(SNOW_SH));
  p.ellipse(10, 13, 5, 1.6, C(SNOW));
  p.ellipse(21, 13, 5, 1.6, C(SNOW));
  p.set(8, 12, C(SNOW_HI));
  p.outline(C(RIM));
  return p;
}

function decoSled() {
  const p = new Px(38, 22);
  const wood = "#8a5f3c", hi = "#b08356", lo = "#5c3c26";
  const red = "#c9483d", redHi = "#e8695c", redLo = "#8f3230";
  // Kufen
  for (const y of [17, 19]) {
    p.rect(3, y, 30, 2, C(red));
    p.rect(3, y, 30, 1, C(redHi));
    p.rect(1, y - 3, 3, 5, C(red));
    p.rect(1, y - 4, 2, 2, C(redHi));
  }
  p.rect(30, 17, 3, 2, C(redLo));
  // Streben
  for (const x of [8, 17, 26]) p.rect(x, 12, 2, 7, C(lo));
  // Sitzfläche
  p.rect(5, 9, 28, 4, C(wood));
  p.rect(5, 9, 28, 1, C(hi));
  p.rect(5, 12, 28, 1, C(lo));
  // Lehne
  p.rect(26, 3, 2, 8, C(lo));
  p.rect(28, 3, 6, 2, C(wood));
  p.rect(28, 3, 6, 1, C(hi));
  // Schnee
  p.rect(7, 8, 16, 1, C(SNOW));
  p.set(9, 7, C(SNOW_HI));
  p.set(14, 7, C(SNOW_HI));
  p.rect(29, 2, 4, 1, C(SNOW));
  p.outline(C(RIM));
  return p;
}

const DECO_DRAW = {
  snowman: decoSnowman,
  hay: decoHay,
  scarecrow: decoScarecrow,
  bench: decoBench,
  planter: decoPlanter,
  sled: decoSled,
};

export function makeDeco(id) {
  const fn = DECO_DRAW[id];
  return fn ? fn() : new Px(1, 1);
}

/* ============================================================
   Runde 21: Tier-Produkte (Rohstoffe), Lager-Kisten, Brutkasten
   ============================================================ */

// Jedes Tier sammelt beim Arbeiten genau einen Rohstoff (1 pro Sekunde im Test).
export const PRODUCTS = [
  { id: "milch", animal: "cow", name: "Milch", desc: "Frische Milch von der Bergkuh." },
  { id: "fundstueck", animal: "cat", name: "Fundstück", desc: "Ein glänzendes Fundstück, das die Katze im Gras entdeckt hat." },
  { id: "stock", animal: "dog", name: "Stock", desc: "Ein sauberer Stock, den der Hund angeschleppt hat." },
  { id: "ei", animal: "chicken", name: "Eier", desc: "Frische Eier, die das Huhn gelegt hat. Am Tauschstand gelten sie als Ersatzware für fast jede Bestellung." },
  { id: "wolle", animal: "sheep", name: "Wolle", desc: "Dichte Schafwolle vom Suffolk-Schaf." },
  { id: "trueffel", animal: "pig", name: "Trüffel", desc: "Ein Trüffel, den das Schwein aus dem Boden gewühlt hat." },
  { id: "feinwolle", animal: "alpaca", name: "Feinwolle", desc: "Weiche, feine Wolle vom Alpaka." },
  { id: "feder", animal: "peacock", name: "Pfauenfeder", desc: "Eine schillernde Feder vom Pfau." },
  { id: "maehne", animal: "horse", name: "Mähnenhaar", desc: "Ein Büschel glänzendes Mähnenhaar vom Rappen." },
  { id: "moos", animal: "mosscow", name: "Moos", desc: "Uraltes Waldmoos vom Rücken des Moosrinds." },
  { id: "goldhaar", animal: "tiger", name: "Goldhaar", desc: "Ein feines Büschel Goldfell vom Tiger." },
  { id: "ziegenmilch", animal: "goat", name: "Ziegenmilch", desc: "Frische Milch von der Bergziege." },
];

const PROD_DRAW = {
  milch(p) {
    // Milchflasche mit blauem Deckel
    p.rect(6, 3, 4, 2, C("#7fa8c9"));
    p.rect(5, 5, 6, 2, C("#cfe4f2"));
    p.rect(4, 7, 8, 7, C("#f6fafc"));
    p.rect(4, 7, 2, 7, C("#ffffff"));
    p.rect(10, 8, 2, 6, C("#cfe0ec"));
    p.rect(5, 9, 6, 3, C("#e5eff6"));
    p.rect(4, 13, 8, 1, C("#9fb6c5"));
  },
  fundstueck(p) {
    // goldener Knopf / Glitzerfund
    p.ellipse(8, 9, 4.2, 4.2, C("#e8b84a"));
    p.ellipse(8, 9, 2.8, 2.8, C("#ffe38a"));
    p.set(7, 8, C("#fff7cc")); p.set(8, 8, C("#fff7cc")); p.set(7, 9, C("#f0c45a"));
    p.set(8, 9, C("#a9762a")); p.set(9, 10, C("#a9762a"));
    p.set(3, 4, C("#fff3b0")); p.set(12, 6, C("#fff3b0")); p.set(12, 3, C("#ffe38a"));
  },
  stock(p) {
    // brauner Stock mit Ast
    for (let i = 0; i < 10; i++) { const x = 3 + i, y = 11 - Math.round(i * 0.45); p.rect(x, y, 2, 2, C(i % 3 ? "#9a6b44" : "#7a5334")); }
    p.rect(9, 5, 2, 3, C("#7a5334")); p.rect(11, 4, 2, 1, C("#9a6b44"));
    p.set(4, 10, C("#c09060")); p.set(5, 10, C("#c09060"));
  },
  ei(p) {
    // cremefarbenes Ei mit Glanzpunkt
    p.ellipse(8, 9, 4.2, 5.4, C("#f6ecd8"));
    p.ellipse(7, 7.5, 2.4, 2.6, C("#fffaf0"));
    p.ellipse(9.6, 11, 2.2, 2.6, C("#dcc8a8"));
    p.set(6, 4, C("#ffffff")); p.set(5, 5, C("#ffffff"));
    p.set(7, 10, C("#e3d2b6")); p.set(9, 7, C("#e3d2b6"));
  },
  wolle(p) {
    // flauschiges Wollknäuel
    p.ellipse(8, 8, 5.6, 4.8, C("#f2f6f8"));
    p.ellipse(6, 6.5, 3, 2.6, C("#ffffff"));
    p.ellipse(10.5, 10, 3, 2.6, C("#cfdbe4"));
    p.set(7, 9, C("#c4d2dc")); p.set(8, 9, C("#c4d2dc")); p.set(9, 8, C("#c4d2dc"));
  },
  trueffel(p) {
    // dunkler Trüffel mit Erdkrümeln
    p.ellipse(8, 9, 5, 4.2, C("#5a4030"));
    p.ellipse(7, 8, 3, 2.4, C("#7a5a44"));
    p.set(6, 7, C("#a58264")); p.set(9, 9, C("#3d2a1e")); p.set(10, 9, C("#3d2a1e"));
    p.set(7, 11, C("#3d2a1e")); p.set(11, 7, C("#8a6a4c"));
    p.rect(11, 3, 1, 3, C("#5b8a4a")); p.set(12, 3, C("#7fb060")); p.set(10, 4, C("#7fb060"));
  },
  feinwolle(p) {
    // rosa-cremefarbenes Wollknäuel
    p.ellipse(8, 8, 5.6, 4.8, C("#f6e2d8"));
    p.ellipse(6, 6.5, 3, 2.6, C("#fff4ee"));
    p.ellipse(10.5, 10, 3, 2.6, C("#e0c2b4"));
    p.set(8, 9, C("#d4b3a4")); p.set(9, 9, C("#d4b3a4")); p.set(9, 8, C("#d4b3a4"));
  },
  feder(p) {
    // Pfauenfeder mit Auge
    for (let i = 0; i < 9; i++) { const x = 5 + Math.round(i * 0.5), y = 13 - i; p.set(x + 1, y, C("#3f8a6a")); p.set(x, y, C(i > 5 ? "#2f6a5a" : "#4fa07a")); }
    p.ellipse(10, 5, 3.4, 4.2, C("#2f7a8a"));
    p.ellipse(10, 5, 2.2, 2.8, C("#3fa0b0"));
    p.ellipse(10, 5, 1.2, 1.6, C("#f0c95f"));
    p.set(10, 5, C("#2a3f6a"));
  },
  maehne(p) {
    // schwarzes Mähnenhaar mit Glanz
    for (const [x0, len] of [[4, 8], [6, 10], [8, 10], [10, 9], [12, 7]]) {
      for (let i = 0; i < len; i++) p.set(x0 + Math.round(Math.sin(i * 0.6) * 1.2), 12 - i, C(i < 3 ? "#1c222c" : i % 4 === 0 ? "#4a5a72" : "#2a3342"));
    }
    p.set(7, 4, C("#6a7f9c")); p.set(9, 3, C("#6a7f9c"));
  },
  moos(p) {
    // Moosbüschel
    p.ellipse(8, 10, 5.4, 2.8, C("#3f6a3c"));
    for (const [x, y, r] of [[5, 8, 2.2], [8, 6.5, 2.6], [11, 8, 2.2], [8, 9.5, 2.8]]) {
      p.ellipse(x, y, r, r * 0.9, C("#5a8a4a"));
      p.set(Math.round(x - 1), Math.round(y - 1), C("#8ab464"));
    }
    p.set(7, 5, C("#f0d05a")); p.set(10, 7, C("#f0d05a"));
  },
  goldhaar(p) {
    // orangefarbenes Fellbüschel mit schwarzen Streifen
    for (const [x0, len, col] of [[4, 8, "#e08a3a"], [6, 10, "#f0a04a"], [8, 10, "#e08a3a"], [10, 9, "#f0a04a"], [12, 7, "#d07a2e"]]) {
      for (let i = 0; i < len; i++) p.set(x0 + Math.round(Math.sin(i * 0.5) * 1), 12 - i, C(i === 2 || i === 3 ? "#2a2018" : i > 6 ? col : "#f5b866"));
    }
  },
  ziegenmilch(p) {
    // Milchfläschchen mit blauem Deckel und gelbem Etikett
    p.rect(6, 2, 4, 2, C("#7fa8c9"));
    p.rect(7, 4, 2, 1, C("#5f86a6"));
    p.rect(5, 5, 6, 2, C("#e8f2f8"));
    p.rect(4, 7, 8, 7, C("#fbfaf3"));
    p.rect(4, 7, 2, 7, C("#ffffff"));
    p.rect(10, 8, 2, 6, C("#d9d2bd"));
    p.rect(5, 9, 6, 4, C("#e6d8a8"));
    p.set(7, 10, C("#8a5f3c")); p.set(8, 10, C("#8a5f3c")); p.set(7, 11, C("#8a5f3c"));
    p.rect(4, 13, 8, 1, C("#b8ae96"));
  },
};

export function makeProductIcon(prod) {
  const p = new Px(16, 16);
  const fn = PROD_DRAW[prod.id];
  if (fn) fn(p);
  p.outline(C(RIM));
  return p;
}

export function makeLagerIcon() {
  const p = new Px(16, 16);
  const wood = "#8a5f3c", hi = "#b08356", lo = "#5c3c26", deep = "#43312a";
  p.rect(2, 5, 12, 9, C(wood));
  p.rect(2, 5, 12, 2, C(hi));
  p.rect(2, 12, 12, 2, C(deep));
  p.rect(2, 5, 2, 9, C(lo));
  p.rect(12, 5, 2, 9, C(lo));
  for (const x of [5, 8, 11]) p.rect(x, 7, 1, 5, C(lo));
  p.rect(7, 1, 2, 4, C("#6b4a30"));
  p.rect(7, 1, 2, 1, C(hi));
  p.outline(C(RIM));
  return p;
}

export function makeStorageSprite() {
  // kleines Lager: ein paar Kisten mit Schnee, Sack und Fass
  const p = new Px(54, 42);
  const wood = "#8a5f3c", hi = "#b08356", lo = "#5c3c26", deep = "#43312a";
  const crate = (x, y, w, h, light) => {
    p.rect(x, y, w, h, C(wood));
    p.rect(x, y, w, 2, C(hi));
    p.rect(x, y + h - 2, w, 2, C(deep));
    p.rect(x, y, 2, h, C(light ? "#9a6f48" : lo));
    p.rect(x + w - 2, y, 2, h, C(lo));
    p.rect(x, y + Math.round(h / 2) - 1, w, 2, C(lo));
    for (let i = x + 4; i < x + w - 3; i += 5) { p.rect(i, y + 3, 1, Math.round(h / 2) - 5, C(hi)); p.rect(i + 1, y + Math.round(h / 2) + 2, 1, Math.round(h / 2) - 5, C(deep)); }
  };
  // großes Fass hinten rechts
  p.ellipse(43, 22, 7.5, 10.5, C("#7a5a40"));
  p.ellipse(42, 22, 5.6, 9.4, C("#96714f"));
  p.rect(36, 15, 14, 2, C("#4c3a2c")); p.rect(36, 26, 14, 2, C("#4c3a2c"));
  p.ellipse(41, 13, 5.6, 1.8, C(SNOW));
  // Kiste links unten
  crate(5, 18, 24, 20, false);
  // Kiste rechts unten
  crate(25, 23, 19, 15, false);
  // kleine Kiste oben auf der linken Kiste
  crate(10, 5, 16, 14, true);
  // Schnee auf den Deckeln
  p.rect(11, 4, 14, 2, C(SNOW)); p.rect(13, 3, 8, 1, C(SNOW_HI));
  p.rect(6, 17, 22, 2, C(SNOW)); p.rect(8, 16, 10, 1, C(SNOW_HI)); p.set(24, 17, C(SNOW_SH));
  p.rect(26, 22, 17, 2, C(SNOW));
  p.ellipse(40, 39, 8, 1.4, C("#cddfe9"));
  // Sack an der Kiste
  p.ellipse(22, 33, 5, 4.6, C("#d9c39a"));
  p.rect(20, 27, 4, 3, C("#c4ab80")); p.set(20, 28, C("#8a7150")); p.set(23, 28, C("#8a7150"));
  p.outline(C(RIM));
  return p;
}

export function makeIncubatorSprite() {
  // Brutkasten: Holzkasten mit Glasfenster und warmem Laempchen
  const p = new Px(38, 34);
  const wood = "#8a5f3c", hi = "#b08356", lo = "#5c3c26", deep = "#43312a";
  // Fuesse
  p.rect(6, 29, 4, 4, C(deep)); p.rect(28, 29, 4, 4, C(deep));
  // Korpus
  p.rect(4, 10, 30, 20, C(wood));
  p.rect(4, 10, 30, 3, C(hi));
  p.rect(4, 27, 30, 3, C(deep));
  p.rect(4, 10, 3, 20, C(lo)); p.rect(31, 10, 3, 20, C(lo));
  // Dach mit Schnee
  p.rect(2, 7, 34, 4, C("#9a6f48"));
  p.rect(2, 7, 34, 1, C(hi));
  p.ellipse(12, 6, 8, 2, C(SNOW)); p.ellipse(26, 6, 7, 2, C(SNOW));
  p.rect(8, 5, 8, 1, C(SNOW_HI));
  // Glasfenster
  p.rect(9, 14, 20, 11, C("#3d5a66"));
  p.rect(9, 14, 20, 1, C("#7fa8b4"));
  p.rect(9, 14, 1, 11, C("#7fa8b4"));
  p.rect(27, 15, 2, 10, C("#2c444e"));
  p.rect(9, 24, 20, 1, C("#263c44"));
  // Gluehbirne oben im Fenster
  p.rect(17, 15, 4, 2, C("#ffe38a")); p.set(18, 15, C("#fff7cc")); p.set(19, 15, C("#fff7cc"));
  p.set(18, 16, C("#ffd05a")); p.set(19, 16, C("#ffd05a"));
  // Kurbel rechts
  p.rect(34, 17, 3, 2, C("#c9a25a")); p.rect(36, 15, 2, 6, C("#c9a25a"));
  // kleine Lampe oben links
  p.rect(5, 4, 2, 3, C("#ffe38a")); p.set(5, 4, C("#fff7cc"));
  p.outline(C(RIM));
  return p;
}

// Runde 22: Schneefleck zum Aufstellen in der Layout-Werkstatt
export function makeSnowPatch() {
  const p = new Px(44, 14);
  // weicher Schneefleck mit blauem Rand
  p.ellipse(22, 8, 19, 4.6, C("#c7dbe8"));
  p.ellipse(21, 7, 17, 3.8, C("#e8f2f8"));
  p.ellipse(19, 6, 12, 2.6, C("#ffffff"));
  p.ellipse(30, 8, 6, 2.2, C("#f4f9fc"));
  // blaue Schattenpunkte
  p.set(8, 8, C("#b3cadb")); p.set(14, 10, C("#b3cadb")); p.set(29, 10, C("#b3cadb")); p.set(36, 8, C("#b3cadb"));
  // kleine Eiskristalle
  p.set(12, 6, C("#ffffff")); p.set(24, 5, C("#ffffff")); p.set(33, 7, C("#ffffff"));
  return p;
}

// Runde 24: alter Briefkasten auf einem Holzpfosten mit hochgeklapptem rotem Fähnchen
export function makeMailbox() {
  const p = new Px(36, 42);
  const wood = "#8a5f3c", woodHi = "#b08356", woodLo = "#5c3c26", woodDeep = "#43312a";
  const teal = "#4f7a8a", tealHi = "#6f9eb0", tealLight = "#7faec0", tealLo = "#355664", tealDeep = "#2c4552", rim = "#22313a";

  // wooden post (behind the box)
  p.rect(13, 24, 8, 16, C(woodDeep));
  p.rect(14, 25, 6, 15, C(wood));
  p.rect(14, 25, 2, 15, C(woodHi));
  p.rect(18, 25, 2, 15, C(woodLo));
  p.set(16, 31, C(woodDeep)); p.set(17, 33, C(woodDeep)); p.set(15, 37, C(woodLo));
  p.rect(12, 23, 10, 2, C(rim));
  // snow mound at the foot of the post
  p.ellipse(17, 40, 10.5, 2.4, C(SNOW_SH));
  p.ellipse(16, 39.4, 8.6, 1.8, C(SNOW));
  p.set(12, 38, C(SNOW_HI)); p.set(21, 39, C(SNOW_HI));

  // rounded old-school mailbox body
  const body = p.unionMask([
    [17, 15.0, 12.0, 8.8],
    [17, 20.5, 12.4, 8.0],
    [17, 25.0, 11.2, 3.8],
  ]);
  p.paintMask(body, (x, y) => {
    if (y < 9.4) return C(tealHi);
    if (x < 7.2) return C(tealLight);
    if (x > 27.4) return C(tealLo);
    if (y > 25.4) return C(tealDeep);
    return C(teal);
  });
  // inset front door, a little lighter with dark edges
  const door = p.unionMask([
    [17, 16.6, 8.8, 7.2],
    [17, 21.8, 8.6, 4.6],
  ]);
  p.paintMask(door, (x, y) => {
    if (x <= 9 || x >= 25 || y >= 25) return C(tealLo);
    if (y <= 11) return C(tealHi);
    if (x <= 11) return C(tealHi);
    return C("#5a8798");
  });
  // big letter slot (dark opening) with a bright lip
  p.rect(11, 14, 12, 3, C("#1f2e36"));
  p.rect(12, 13, 10, 1, C("#162229"));
  p.rect(12, 17, 10, 1, C("#7fa8b8"));
  p.set(22, 15, C("#8a949c"));
  // rivets and handle
  for (const [rx, ry] of [[6.5, 13], [27.5, 13], [7.5, 24], [26.5, 24]]) p.set(Math.round(rx), Math.round(ry), C("#d9c08a"));
  p.rect(16, 21, 3, 2, C("#c9a25a")); p.set(16, 21, C("#f0d58a")); p.set(18, 22, C("#8a6a2c"));

  // snow cap resting on the arched roof
  p.ellipse(17, 7.2, 9.6, 2.3, C(SNOW_SH));
  p.ellipse(17, 6.5, 8.4, 1.8, C(SNOW));
  p.ellipse(14.0, 6.0, 4.2, 1.1, C(SNOW_HI));
  p.set(23, 6, C(SNOW_HI));

  // red flag, raised, on an iron pole at the right side
  p.rect(29, 8, 2, 19, C("#2e3338"));
  p.rect(29, 9, 1, 17, C("#7f8a94"));
  p.rect(28, 26, 4, 2, C("#2e3338"));
  p.set(29, 26, C("#8a949c"));
  p.rect(30, 6, 5, 7, C("#7a2c24"));
  p.rect(31, 7, 3, 5, C("#c9483d"));
  p.rect(31, 7, 2, 1, C("#e8695c"));
  p.set(33, 9, C("#a83a30"));
  p.set(33, 11, C("#a83a30"));
  p.outline(C(rim));
  return p;
}
