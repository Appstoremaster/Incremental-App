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

// Runde 43: Lager aufgewertet – Fass mit Dauben und Eisenreifen, genagelte Kisten mit Eckklötzen, Jutesack
// nach Echtwelt-Vorbild. Schatten kommt vom Boden (Runtime), nicht eingebacken.
export function makeStorageSprite() {
  const p = new Px(54, 42);
  const r = (x, y, w, h, hex, a = 255) => p.rect(x, y, w, h, C(hex, a));
  const s = (x, y, hex, a = 255) => p.set(x, y, C(hex, a));
  const wood = "#8a5f3c", hi = "#b08356", hi2 = "#c09060", lo = "#6a4630", deep = "#43312a";
  const SNOW = "#f4f9fc", SNOW_HI = "#ffffff", SNOW_SH = "#d5e5f0";

  // --- großes Fass hinten rechts (Bauch 15 px, Kopf 12 px, 4 Eisenreifen) ---
  const bx = 43;
  const halfAt = (y) => (y < 13 ? 6.2 : y < 24 ? 6.2 + ((y - 13) / 11) * 1.5 : 7.7 - ((y - 24) / 14) * 1.3);
  for (let y = 11; y <= 38; y++) {
    const hw = halfAt(y);
    for (let x = Math.round(bx - hw); x <= Math.round(bx + hw); x++) {
      const t = (x - (bx - hw)) / (hw * 2);
      let col = wood;
      if (t < 0.16) col = "#b08356"; else if (t < 0.3) col = "#a07750"; else if (t < 0.52) col = "#8f6440";
      else if (t < 0.7) col = wood; else if (t < 0.86) col = lo; else col = "#573d2a";
      s(x, y, col);
    }
  }
  // Daubenfugen (leicht gebogen)
  for (const sx of [38, 41, 45, 48]) {
    for (let y = 14; y <= 37; y++) {
      const hw = halfAt(y);
      if (sx < bx - hw + 1 || sx > bx + hw - 1) continue;
      s(sx, y, y % 5 === 0 ? "#a07750" : "#5c3c26");
    }
  }
  // vier Eisenreifen mit Glanzkante
  for (const ry of [15, 21, 27, 32]) {
    const hw = halfAt(ry + 1) + 0.6;
    for (let x = Math.round(bx - hw); x <= Math.round(bx + hw); x++) {
      s(x, ry, "#7b6650"); s(x, ry + 1, "#4c3a2c"); s(x, ry + 2, "#33261d");
      if (x === Math.round(bx - hw) + 2 || x === Math.round(bx - hw) + 3) s(x, ry, "#a08a70");
    }
  }
  // Fasskopf (vertieft) mit Spund und Schneehaube
  p.ellipse(bx, 11.4, 6.9, 2.7, C("#b08356"));
  p.ellipse(bx, 11.7, 5.6, 1.9, C("#5a402e"));
  s(bx - 2, 11, "#6a4a34"); s(bx + 2, 11, "#6a4a34");
  p.ellipse(bx + 1.5, 11.7, 1.3, 0.8, C("#3a2a20"));
  p.ellipse(bx - 0.6, 10.2, 5.9, 1.9, C(SNOW_SH));
  p.ellipse(bx - 1.0, 9.6, 4.9, 1.4, C(SNOW));
  p.ellipse(bx - 2.4, 9.2, 2.3, 0.7, C(SNOW_HI));
  s(bx + 4, 9, SNOW_HI);
  r(36, 12, 14, 1, "#2c1f17", 70);

  // --- große Kiste links (Rahmen, Eckklötze, 4 Latten mit Fugen, Kopfband, Nägel) ---
  const crate = (x, y, w, h, tone) => {
    const base = tone ? "#946843" : wood, hl = tone ? "#b98c60" : hi;
    r(x, y, w, h, base);
    // Eckklötze
    r(x, y, 3, h, tone ? "#a2764e" : "#966a45"); s(x, y, hl); r(x + 2, y, 1, h, lo);
    r(x + w - 3, y, 3, h, lo); s(x + w - 3, y, base); r(x + w - 1, y, 1, h, deep);
    // obere und untere Leiste
    r(x, y, w, 3, tone ? "#a2764e" : "#966a45"); r(x, y, w, 1, hl); r(x, y + 2, w, 1, lo);
    r(x, y + h - 2, w, 2, lo); r(x, y + h - 1, w, 1, deep);
    // Fülllatten mit dunklen Fugen und Maserung
    const innerX = x + 3, innerW = w - 6;
    const rows0 = y + 3, rowsH = h - 5;
    const slat = 4;
    for (let yy = rows0; yy < rows0 + rowsH; yy++) {
      const k = Math.floor((yy - rows0) / slat);
      const inGap = (yy - rows0) % slat === slat - 1;
      for (let xx = innerX; xx < innerX + innerW; xx++) {
        if (inGap) { s(xx, yy, k % 2 ? deep : "#5c3c26"); continue; }
        let col = k % 2 ? base : tone ? "#9a6e47" : "#906542";
        if ((yy - rows0) % slat === 0) col = hl;
        s(xx, yy, col);
      }
    }
    // Kopfband (Diagonale) mit Schattenseite
    for (let k = 0; k < innerW - 2; k++) {
      const xx = innerX + 1 + k, yy = Math.round(rows0 + rowsH - 3 - k * ((rowsH - 6) / (innerW - 3)));
      s(xx, yy, hl); s(xx, yy + 1, tone ? "#8a613f" : "#7c5638");
    }
    // Nägel
    for (const [nx, ny] of [[x + 1, y + 1], [x + w - 2, y + 1], [x + 1, y + h - 2], [x + w - 2, y + h - 2]]) { s(nx, ny, "#2b1d15"); }
  };
  crate(4, 17, 26, 22, false);
  // Schnee auf der großen Kiste
  for (let x = 5; x <= 28; x++) {
    const wv = Math.sin(x * 0.55) + Math.sin(x * 0.21 + 0.7);
    if (wv > -0.35) s(x, 16, SNOW);
    if (wv > 0.05) s(x, 15, x % 6 === 2 ? SNOW_HI : SNOW);
    if (wv > 0.95) s(x, 14, SNOW_HI);
    s(x, 17, SNOW_SH);
  }
  s(7, 14, SNOW_HI); s(13, 13, SNOW); s(14, 13, SNOW); s(15, 13, SNOW_HI);

  // --- kleine Kiste rechts unten (davor) ---
  crate(26, 26, 21, 15, true);
  for (let x = 27; x <= 45; x++) {
    const wv = Math.sin(x * 0.61 + 1.2) + Math.sin(x * 0.3);
    if (wv > -0.3) s(x, 25, SNOW);
    if (wv > 0.35) s(x, 24, x % 5 === 1 ? SNOW_HI : SNOW);
    s(x, 26, SNOW_SH);
  }
  s(33, 23, SNOW_HI); s(34, 23, SNOW_HI); s(40, 23, SNOW);

  // --- Kiste oben auf der großen Kiste ---
  crate(9, 4, 18, 13, true);
  for (let x = 10; x <= 25; x++) {
    const wv = Math.sin(x * 0.66 + 0.2) + Math.sin(x * 0.28 + 1.5);
    if (wv > -0.45) s(x, 3, SNOW);
    if (wv > 0.2) s(x, 2, x % 5 === 3 ? SNOW_HI : SNOW);
    if (wv > 1.0) s(x, 1, SNOW_HI);
    s(x, 4, SNOW_SH);
  }
  s(14, 1, SNOW); s(15, 1, SNOW_HI);

  // --- Jutesack, an die Kiste gelehnt (Webmuster, Naht, Hals, Schnee auf der Schulter) ---
  p.ellipse(19.4, 33.6, 5.7, 5.5, C("#b69b6e"));
  p.ellipse(18.8, 33.0, 4.9, 4.7, C("#c2a77a"));
  // Webmuster (feine Punkte) + Lichtkante links
  for (let y = 29; y <= 38; y++) for (let x = 15; x <= 24; x++) {
    if (!p.opaque(x, y)) continue;
    if ((x + y) % 3 === 0) s(x, y, "#a68b5f");
    else if ((x - y) % 4 === 0) s(x, y, "#cbb287");
  }
  for (let y = 30; y <= 34; y++) s(15, y, "#d9c39a");
  // Schattenseite rechts/unten
  for (let y = 34; y <= 38; y++) for (let x = 21; x <= 24; x++) if (p.opaque(x, y) && (x + y) > 56) s(x, y, "#8e744f");
  s(22, 37, "#7c6444"); s(23, 36, "#7c6444"); s(21, 38, "#7c6444");
  // Naht
  for (let y = 31; y <= 37; y++) s(19 + (y > 34 ? 1 : 0), y, "#8e744f");
  // Hals (zusammengeschnürt) + Schleife
  r(21, 27, 3, 4, "#a68b5f"); s(21, 27, "#c2a77a"); r(20, 28, 5, 1, "#6c5638"); s(21, 26, "#8e744f"); s(23, 26, "#8e744f"); s(24, 27, "#8e744f");
  // Schnee auf der Schulter
  p.ellipse(17.8, 28.4, 3.4, 1.3, C(SNOW)); s(16, 28, SNOW_HI); s(19, 27, SNOW_HI);

  // --- Schneewehe und verschüttetes Korn am Fuß ---
  p.ellipse(39, 39.8, 9.5, 1.9, C(SNOW_SH));
  p.ellipse(38, 39.3, 7.6, 1.3, C(SNOW));
  s(33, 38, SNOW_HI); s(41, 38, SNOW_HI);
  for (const [gx, gy] of [[24, 39], [25, 40], [27, 39], [23, 40], [29, 38], [31, 39]]) s(gx, gy, (gx + gy) % 2 ? "#d8b463" : "#b98f3a");

  p.outline(C(RIM));
  return p;
}

// Runde 43: Brutkasten – Holzkasten mit großer Glasfront, Lüftungsschlitzen, Thermometer und Wärmelampe.
// Das Fenster bleibt im Basissprite als dunkler, warm beleuchteter Innenraum; das Ei zeichnet die Runtime
// hinein, danach kommt incubator-glass.png (Glanzstreifen + Falz) darüber.
export const INCUBATOR_META = { w: 44, h: 40, baseY: 37, window: { x: 9, y: 16, w: 26, h: 16 } };

export function makeIncubatorSprite() {
  const p = new Px(INCUBATOR_META.w, INCUBATOR_META.h);
  const r = (x, y, w, h, hex, a = 255) => p.rect(x, y, w, h, C(hex, a));
  const s = (x, y, hex, a = 255) => p.set(x, y, C(hex, a));
  const wood = "#8a5f3c", hi = "#b08356", hi2 = "#c09060", lo = "#6a4630", deep = "#43312a";
  const SNOW = "#f4f9fc", SNOW_HI = "#ffffff", SNOW_SH = "#d5e5f0";
  const win = INCUBATOR_META.window;

  // Füße / Kufen
  r(7, 35, 5, 4, deep); r(7, 35, 2, 4, lo);
  r(32, 35, 5, 4, deep); r(32, 35, 2, 4, lo);
  r(6, 38, 34, 1, "#33261e");

  // Korpus
  r(4, 12, 36, 26, wood);
  r(4, 12, 36, 2, hi); r(4, 12, 36, 1, hi2);
  r(4, 35, 36, 3, lo); r(4, 37, 36, 1, deep);
  // linke und rechte Säule mit Lichtkante
  r(4, 15, 5, 20, hi); r(4, 15, 1, 20, "#d0a374"); r(7, 15, 2, 20, lo);
  r(35, 15, 5, 20, lo); r(35, 15, 1, 20, wood); r(38, 17, 1, 18, deep);
  // Maserung auf den Säulen
  s(5, 19, "#9a7050"); s(5, 27, "#9a7050"); s(36, 22, "#4f3727"); s(36, 30, "#4f3727");

  // Fensteröffnung: dunkler, warm beleuchteter Innenraum
  r(win.x, win.y, win.w, win.h, "#2f221c");
  for (let y = win.y + 1; y < win.y + win.h; y++) {
    for (let x = win.x + 1; x < win.x + win.w - 1; x++) {
      const t = (y - win.y) / win.h;
      s(x, y, t < 0.35 ? "#3b2b23" : t < 0.7 ? "#453128" : "#4e382b");
    }
  }
  // Wärmelampe oben mittig: schmaler Balken mit weichem Schein (2 px Orange, kleiner Glow)
  p.ellipse(22, 19.0, 8.4, 3.4, C("#5c3420", 150));
  p.ellipse(22, 18.6, 5.4, 2.2, C("#8f4f28", 170));
  r(19, 16, 6, 1, deep); s(18, 16, lo); s(25, 16, lo); s(20, 15, "#3a2a22"); s(24, 15, "#3a2a22");
  r(20, 17, 5, 2, "#e08c3c"); r(20, 17, 5, 1, "#f0a24a"); r(21, 17, 3, 1, "#ffd88a"); s(22, 18, "#c9782f");
  // Innenboden mit warmem Schimmer
  r(win.x + 1, win.y + win.h - 2, win.w - 2, 1, "#664631");
  r(win.x + 1, win.y + win.h - 1, win.w - 2, 1, "#3a2a20");
  for (let x = win.x + 5; x < win.x + win.w - 5; x += 3) s(x, win.y + win.h - 2, "#8a5c3a");
  // innerer Rahmenfalz (dunkle Kante oben und links)
  r(win.x, win.y, win.w, 1, "#211712"); r(win.x, win.y, 1, win.h, "#261a15"); r(win.x + win.w - 1, win.y, 1, win.h, "#241914");

  // Thermometer an der rechten Säule (1×9 weiß, roter Strich + Knopf)
  r(36, 17, 2, 10, "#efe7d4"); s(37, 17, "#b9b0a0");
  r(36, 21, 1, 6, "#c9483d"); r(36, 18, 1, 2, "#8fa4ad");
  r(36, 27, 2, 2, "#d9584a"); s(37, 28, "#8a2c24");
  for (const ty of [19, 22, 25]) s(38, ty, deep);

  // Lüftungsschlitze in der unteren Leiste (5 dunkle Schlitze mit heller Lippe)
  for (const vx of [10, 16, 22, 28, 33]) {
    r(vx, 33, 4, 2, "#241914"); r(vx, 33, 4, 1, "#211610"); s(vx, 35, hi2); s(vx + 1, 35, hi); s(vx + 2, 35, hi); s(vx + 3, 35, "#a9784e");
    s(vx + 1, 34, "#4a3325");
  }
  // kleiner Schließhaken links
  r(5, 23, 3, 2, "#4f5860"); s(5, 23, "#8a949c"); s(7, 24, "#2f353a");

  // Deckel mit Überstand, Lichtkante und Schneehaube
  for (let y = 6; y <= 12; y++) {
    const hw = y <= 6 ? 10 : y <= 7 ? 13 : y <= 8 ? 15 : 17;
    for (let x = 22 - hw; x <= 22 + hw; x++) {
      let col = y <= 8 ? hi : wood;
      if (y === 9) col = hi2; if (y === 10) col = hi; if (y === 11) col = lo; if (y === 12) col = deep;
      if (Math.abs(x - 22) === hw) col = y <= 9 ? "#d0a374" : lo;
      s(x, y, col);
    }
  }
  r(6, 13, 32, 1, "#2c1f17", 90);
  // Schnee auf dem Deckel
  p.ellipse(13.5, 6.2, 6.2, 1.9, C(SNOW));
  p.ellipse(27.5, 5.9, 7.2, 2.1, C(SNOW));
  p.ellipse(21, 5.2, 6.0, 1.6, C(SNOW_HI));
  p.ellipse(13.0, 7.4, 6.4, 1.3, C(SNOW_SH));
  p.ellipse(27.5, 7.2, 7.6, 1.4, C(SNOW_SH));
  s(10, 5, SNOW_HI); s(17, 4, SNOW_HI); s(29, 4, SNOW_HI); s(24, 4, SNOW);
  // warmer Lichtschein, der unten aus dem Fenster auf die Leiste fällt
  for (let x = win.x + 2; x < win.x + win.w - 2; x += 2) s(x, 36, "#d9a55a", 150);

  p.outline(C(RIM));
  return p;
}

// Runde 43: Glasebene für den Brutkasten (über dem Ei): leichte Tönung, Falz, Glanzstreifen nur an der Ecke.
export function makeIncubatorGlass() {
  const p = new Px(INCUBATOR_META.w, INCUBATOR_META.h);
  const w = INCUBATOR_META.window;
  for (let y = w.y; y < w.y + w.h; y++) {
    for (let x = w.x; x < w.x + w.w; x++) {
      const edge = Math.min(x - w.x, w.x + w.w - 1 - x, y - w.y, w.y + w.h - 1 - y);
      if (edge === 0) p.set(x, y, C("#1d3038", 88));
      else p.set(x, y, C("#cfe9f4", 20));
    }
  }
  // Glasschatten innen oben/links (Falz)
  for (let x = w.x + 1; x < w.x + w.w - 1; x++) p.set(x, w.y + 1, C("#16262d", 72));
  for (let y = w.y + 1; y < w.y + w.h - 1; y++) p.set(w.x + 1, y, C("#16262d", 58));
  // 1-px helle Kante innen (Glasstärke)
  for (let x = w.x + 2; x < w.x + w.w - 2; x++) p.set(x, w.y + 2, C("#eaf7fc", 40));
  // zwei diagonale Glanzstreifen nur an der oberen linken Ecke (deckt das Ei nicht ab)
  for (let k = 0; k < 8; k++) {
    const x = w.x + 2 + k, y = w.y + 7 - k;
    p.set(x, y, C("#eaf7fc", 150));
    p.set(x + 1, y, C("#d7eef8", 80));
  }
  for (let k = 0; k < 5; k++) {
    const x = w.x + 5 + k, y = w.y + 9 - k;
    p.set(x, y, C("#d7eef8", 95));
  }
  // kleiner Glanzpunkt oben rechts + schwacher Lichtspiegel am unteren Rand
  p.set(w.x + w.w - 4, w.y + 2, C("#eaf7fc", 135)); p.set(w.x + w.w - 5, w.y + 3, C("#d7eef8", 100));
  for (let x = w.x + 4; x < w.x + w.w - 4; x++) if ((x + w.y) % 2 === 0) p.set(x, w.y + w.h - 3, C("#bfe0ec", 40));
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

// Runde 43: schlanker ländlicher Briefkasten – Pfosten 5 px, Kastenfront ~18×12, dünne Fahne, Namensschild.
export function makeMailbox() {
  const p = new Px(30, 42);
  const wood = "#8a5f3c", woodHi = "#b08356", woodLo = "#5c3c26", woodDeep = "#43312a";
  const teal = "#4f7a8a", tealHi = "#6f9eb0", tealLight = "#7faec0", tealLo = "#355664", tealDeep = "#2c4552", rim = "#22313a";
  const SNOW = "#f4f9fc", SNOW_HI = "#ffffff", SNOW_SH = "#d5e5f0";

  // schlanker Holzpfosten (5 px) mit dunklem, feuchtem Fuß
  p.rect(12, 24, 5, 14, C(wood));
  p.rect(12, 24, 2, 14, C(woodHi));
  p.rect(15, 24, 1, 14, C(woodLo));
  p.rect(16, 24, 1, 14, C(woodDeep));
  p.rect(13, 35, 3, 3, C(woodDeep));
  p.set(14, 30, C(woodDeep)); p.set(15, 32, C(woodDeep)); p.set(13, 34, C(woodLo)); p.set(14, 27, C(woodLo));
  p.rect(11, 24, 8, 1, C(rim));
  // Schneehügel am Fuß
  p.ellipse(14.5, 40.0, 8.8, 2.1, C(SNOW_SH));
  p.ellipse(14, 39.5, 7.2, 1.6, C(SNOW));
  p.set(10, 38, C(SNOW_HI)); p.set(18, 39, C(SNOW_HI)); p.set(15, 37, C(SNOW_HI));

  // schlanker, oben gerundeter Kasten
  const body = p.unionMask([
    [14.5, 15.4, 8.8, 6.8],
    [14.5, 20.0, 9.1, 6.2],
    [14.5, 23.8, 8.1, 2.9],
  ]);
  p.paintMask(body, (x, y) => {
    if (y < 9.4) return C(tealHi);
    if (x < 6.6) return C(tealLight);
    if (x > 22.4) return C(tealLo);
    if (y > 25.2) return C(tealDeep);
    return C(teal);
  });
  // eingetiefte Frontklappe mit Rahmen
  const door = p.unionMask([
    [14.5, 16.7, 6.4, 5.4],
    [14.5, 21.2, 6.3, 3.6],
  ]);
  p.paintMask(door, (x, y) => {
    if (x <= 7 || x >= 22 || y >= 24) return C(tealLo);
    if (y <= 11) return C(tealHi);
    if (x <= 9) return C(tealHi);
    return C("#5a8798");
  });
  // Scharnier links
  p.rect(8, 12, 1, 3, C("#8a949c")); p.set(8, 13, C("#d3dde2"));
  // schmaler Einwurfschlitz mit dunkler Öffnung und heller Lippe
  p.rect(10, 13, 9, 2, C("#1f2e36"));
  p.rect(10, 12, 8, 1, C("#162229"));
  p.rect(10, 15, 9, 1, C("#7fa8b8"));
  p.set(18, 13, C("#8a949c"));
  // Namensschild (4×2) mit dunkler Schriftzeile + Nieten
  p.rect(13, 18, 5, 3, C("#efe3c4")); p.rect(13, 18, 5, 1, C("#fff6dc")); p.rect(13, 20, 5, 1, C("#c9b590"));
  p.rect(14, 19, 3, 1, C("#7a6a50"));
  for (const [rx, ry] of [[6.5, 12], [22.5, 12], [7.5, 23], [21.5, 23]]) p.set(Math.round(rx), Math.round(ry), C("#d9c08a"));
  // kleiner Messingriegel
  p.rect(13, 22, 3, 2, C("#c9a25a")); p.set(13, 22, C("#f0d58a")); p.set(15, 23, C("#8a6a2c"));

  // Schneehaube auf dem Runddach (etwas breiter als der Kasten)
  p.ellipse(14.5, 7.6, 8.6, 2.1, C(SNOW_SH));
  p.ellipse(14.5, 7.0, 7.4, 1.6, C(SNOW));
  p.ellipse(12.0, 6.4, 3.6, 1.0, C(SNOW_HI));
  p.set(19, 6, C(SNOW_HI)); p.set(14, 5, C(SNOW_HI));

  // rote Fahne rechts: 1-px Eisenstange, 4×6 Tuch
  p.rect(25, 7, 1, 19, C("#2e3338"));
  for (const yy of [9, 13, 17, 21]) p.set(25, yy, C("#8a949c"));
  p.rect(24, 25, 3, 2, C("#2e3338")); p.set(24, 25, C("#8a949c"));
  p.rect(26, 5, 4, 6, C("#8a2c24"));
  p.rect(26, 5, 3, 5, C("#b23a2e"));
  p.rect(26, 5, 2, 1, C("#d9584a"));
  p.set(28, 8, C("#9a3128")); p.set(28, 9, C("#9a3128")); p.set(29, 7, C("#7a2620"));

  p.outline(C(rim));
  return p;
}

