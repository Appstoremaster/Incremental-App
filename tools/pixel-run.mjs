// Runde 30: Pixel-Grafiken für den Wildpfad-Run (4 Gebiete, 8 Gegnertypen).
// Alles wird prozedural erzeugt, es gibt keine externen Dateien.
import { Px, C, mulberry32 } from "./pixel-lib.mjs";

const W = 640;
const H = 360;
const CELL_W = 112;
const CELL_H = 104;
const colOf = (hex) => (Array.isArray(hex) ? hex : C(hex));
const R = (p, x, y, w, h, hex) => p.rect(x, y, w, h, colOf(hex));
const E = (p, cx, cy, rx, ry, hex) => p.ellipse(cx, cy, rx, ry, colOf(hex));
const L = (p, x0, y0, x1, y1, hex, th = 1) => p.line(x0, y0, x1, y1, colOf(hex), th);
const S = (p, x, y, hex) => p.set(x, y, colOf(hex));

/* ============================================================
   Hintergrund-Werkzeuge
   ============================================================ */

function verticalGradient(p, x, y, w, h, stops) {
  for (let yy = 0; yy < h; yy++) {
    const t = yy / Math.max(1, h - 1);
    let a = stops[0], b = stops[stops.length - 1];
    for (let i = 0; i < stops.length - 1; i++) {
      if (t >= stops[i][0] && t <= stops[i + 1][0]) {
        a = stops[i];
        b = stops[i + 1];
        break;
      }
    }
    const k = b[0] === a[0] ? 0 : (t - a[0]) / (b[0] - a[0]);
    const mix = (ch) => Math.round(a[1][ch] + (b[1][ch] - a[1][ch]) * k);
    p.rect(x, y + yy, w, 1, [mix(0), mix(1), mix(2), 255]);
  }
}
const hexRgb = (hex) => [parseInt(hex.slice(1, 3), 16), parseInt(hex.slice(3, 5), 16), parseInt(hex.slice(5, 7), 16)];
const grad = (p, x, y, w, h, ...pairs) => verticalGradient(p, x, y, w, h, pairs.map(([t, hex]) => [t, hexRgb(hex)]));

function ditherLine(p, x0, x1, y, seed, colA, colB) {
  for (let x = x0; x <= x1; x++) {
    const h = (Math.sin(x * 12.9898 + seed) * 43758.5453) % 1;
    p.set(x, y + ((h * 2.3) | 0), C((x + seed) % 2 ? colA : colB));
  }
}

function grassTuft(p, x, y, hex, size = 3) {
  const h = size + 1;
  for (let i = -1; i <= 1; i++) {
    L(p, x + i * 2, y, x + i * 3, y - h - (i === 0 ? 2 : 0), hex, 1);
  }
}

function tinyFlower(p, x, y, petal, center = "#ffe07a") {
  S(p, x, y - 1, petal);
  S(p, x - 1, y, petal);
  S(p, x + 1, y, petal);
  S(p, x, y + 1, petal);
  S(p, x, y, center);
  L(p, x, y + 1, x, y + 3, "#4e7c3d");
}

function pine(p, x, baseY, height, col, dark, trunk = "#4a3324", snow = null) {
  const tw = Math.max(3, Math.round(height * 0.05));
  R(p, x - tw, baseY - 5, tw * 2, 6, trunk);
  const start = baseY - height;
  const layers = 4;
  for (let i = 0; i < layers; i++) {
    const top = start + (height * 0.62 * i) / layers;
    const bottom = start + (height * 0.9 * (i + 1)) / layers;
    const half = Math.max(2, Math.round(((i + 1) / layers) * height * 0.27));
    for (let y = Math.round(top); y <= Math.round(bottom); y++) {
      const k = (y - top) / Math.max(1, bottom - top);
      const hw = Math.round(1 + half * k);
      R(p, x - hw, y, hw * 2 + 1, 1, (y + i) % 5 === 0 ? dark : col);
      if (snow && y % 4 === 0) {
        R(p, x - Math.max(0, hw - 2), y, Math.max(1, hw), 1, snow);
      }
    }
  }
  R(p, x - 1, start, 2, Math.round(height * 0.12), dark);
}

function rock(p, x, y, w, h, base, light, dark) {
  E(p, x, y, w, h, base);
  p.rect(x - w, y, w * 2 + 1, h, C(base));
  E(p, x - w * 0.25, y - h * 0.4, w * 0.48, h * 0.42, light);
  L(p, x - w * 0.5, y + 2, x + w * 0.4, y + h * 0.45, dark, 1);
  L(p, x + w * 0.15, y - h * 0.1, x + w * 0.45, y + h * 0.6, dark, 1);
}

function brambleClump(p, x, y, r, rng, berries = true) {
  for (let i = 0; i < 9; i++) {
    const a = rng() * Math.PI * 2;
    const d = rng() * r * 0.65;
    E(p, x + Math.cos(a) * d, y + Math.sin(a) * d * 0.7, r * 0.42, r * 0.34, i % 3 === 0 ? "#3f7045" : i % 3 === 1 ? "#2e5736" : "#355f3b");
  }
  for (let i = 0; i < 6; i++) {
    const a = rng() * Math.PI * 2;
    const d = rng() * r * 0.75;
    const bx = Math.round(x + Math.cos(a) * d);
    const by = Math.round(y + Math.sin(a) * d * 0.65);
    L(p, bx, by, bx + Math.round((rng() - 0.5) * 5), by - 3, "#4f7a4a");
    if (berries && rng() < 0.75) {
      S(p, bx, by, "#c44460");
      S(p, bx + 1, by, "#8f2f45");
      S(p, bx, by - 1, "#e36b82");
    }
  }
}

function signpost(p, x, y, boardCol = "#b98a52", dark = "#6b4a2f") {
  R(p, x - 2, y - 36, 4, 38, dark);
  R(p, x - 1, y - 36, 1, 38, "#8a6544");
  R(p, x - 18, y - 34, 28, 10, dark);
  R(p, x - 16, y - 32, 24, 6, boardCol);
  R(p, x - 14, y - 30, 14, 2, "#f0d8a8");
  R(p, x + 2, y - 22, 27, 9, dark);
  R(p, x + 4, y - 20, 23, 5, boardCol);
  R(p, x + 7, y - 18, 12, 2, "#f0d8a8");
  S(p, x + 14, y - 22, dark);
}

/* ============================================================
   Gebiet 1: Brombeerhain
   ============================================================ */

function bgHain() {
  const p = new Px(W, H);
  const rng = mulberry32(301);
  grad(p, 0, 0, W, 200, [0, "#8fb79f"], [0.45, "#bcd7ae"], [0.8, "#ead9a8"], [1, "#f3e4b6"]);
  // Abendsonne
  E(p, 490, 86, 34, 34, "#f6e6a8");
  E(p, 490, 86, 24, 24, "#fff3c4");
  // ferne Hügel
  E(p, 120, 186, 210, 76, "#7fa985");
  E(p, 420, 192, 260, 82, "#6c9978");
  E(p, 590, 182, 160, 64, "#82ab86");
  R(p, 0, 190, W, 50, "#6c9978");
  // Wald-Silhouetten
  for (let i = 0; i < 16; i++) {
    const x = 20 + i * 39 + ((rng() * 10) | 0);
    const h = 48 + rng() * 34;
    pine(p, x, 212, h, "#3d6a55", "#2d5545", "#2b4637");
  }
  R(p, 0, 206, W, 24, "#3c6947");
  // große alte Eiche rechts
  R(p, 540, 58, 30, 168, "#5c4630");
  R(p, 544, 58, 8, 168, "#7b5d40");
  R(p, 562, 58, 6, 168, "#443221");
  L(p, 556, 92, 510, 70, "#5c4630", 4);
  L(p, 560, 118, 614, 90, "#5c4630", 3);
  for (let i = 0; i < 13; i++) {
    const a = rng() * Math.PI * 2, d = rng() * 44;
    E(p, 558 + Math.cos(a) * d, 48 + Math.sin(a) * d * 0.7, 26, 20, i % 3 ? "#3d6a43" : "#2f5537");
  }
  for (let i = 0; i < 10; i++) E(p, 556 + rng() * 36, 30 + rng() * 38, 13, 9, "#4a7b48");
  // Brombeerbögen links und oben
  for (let i = 0; i < 26; i++) {
    const t = i / 25;
    const x = 20 + t * 300;
    const y = 36 + Math.sin(t * Math.PI) * 40 + Math.sin(t * 6.3) * 6;
    E(p, x, y, 18, 12, i % 2 ? "#2e5736" : "#3f7045");
    if (i % 3 === 1) {
      S(p, Math.round(x + 4), Math.round(y + 8), "#c44460");
      S(p, Math.round(x - 6), Math.round(y + 9), "#e36b82");
    }
  }
  // geschwungene Ranke, die den Bogen trägt
  for (let x = 24; x <= 306; x += 2) {
    const t = (x - 24) / 282;
    const y = 74 + Math.round(Math.sin(t * Math.PI) * -32 + Math.sin(t * 7.5) * 4);
    p.set(x, y, C("#4a3a28"));
    if (x % 6 === 0) p.set(x, y + 1, C("#6b543a"));
  }
  // Wiese / Boden
  grad(p, 0, 212, W, 148, [0, "#5f8c4d"], [0.3, "#4f7d43"], [1, "#3c6637"]);
  for (let i = 0; i < 240; i++) {
    const x = (rng() * W) | 0, y = 222 + ((rng() * 132) | 0);
    if (y > 268 && y < 338 && x > 30 && x < 620) continue;
    S(p, x, y, rng() < 0.5 ? "#6b9a55" : "#44713c");
  }
  // geschwungener Weg
  for (let x = 0; x < W; x++) {
    const cy = 311 + Math.sin(x * 0.014) * 13 + Math.sin(x * 0.031 + 1) * 4;
    const half = 22 + Math.sin(x * 0.02) * 5;
    for (let y = Math.round(cy - half); y <= Math.round(cy + half); y++) {
      const edge = Math.abs(y - cy) / half;
      if (edge > 0.86 && (x + y) % 3 === 0) continue;
      const col = edge > 0.62 ? "#a07d54" : (x * 7 + y * 3) % 11 === 0 ? "#947146" : "#a9855b";
      S(p, x, y, col);
    }
    if (x % 37 === 5) {
      const py = Math.round(cy + 8 + rng() * 6);
      S(p, x, py, "#7e7a70");
      S(p, x + 1, py + 1, "#5e5b55");
    }
  }
  // Dämmerlicht-Flecken auf dem Weg
  for (let i = 0; i < 9; i++) {
    const x = 60 + i * 65, y = 302 + Math.round(Math.sin(x * 0.014) * 13);
    E(p, x, y, 14, 3, "#c7a671");
  }
  // Farne, Gras, Blumen, Pilze
  for (let i = 0; i < 40; i++) {
    const x = 12 + rng() * 616;
    const y = rng() < 0.5 ? 246 + rng() * 18 : 334 + rng() * 18;
    grassTuft(p, Math.round(x), Math.round(y), rng() < 0.5 ? "#77a85a" : "#588846", 3);
  }
  for (let i = 0; i < 18; i++) {
    const x = 30 + rng() * 580, y = rng() < 0.5 ? 240 + rng() * 26 : 334 + rng() * 16;
    tinyFlower(p, Math.round(x), Math.round(y), ["#fff3d4", "#f4c6d0", "#f6e07a"][(rng() * 3) | 0]);
  }
  // Fliegenpilze
  [[46, 286], [96, 240], [588, 330], [452, 238]].forEach(([x, y]) => {
    R(p, x, y - 5, 3, 6, "#f2e3c5");
    E(p, x + 1, y - 6, 6, 4, "#c44448");
    S(p, x - 2, y - 7, "#fff3df"); S(p, x + 2, y - 8, "#fff3df"); S(p, x + 4, y - 6, "#fff3df");
  });
  // Brombeersträucher am Rand
  for (const [x, y, r] of [[22, 258, 34], [616, 268, 38], [104, 348, 36], [540, 344, 30], [330, 232, 22]]) {
    brambleClump(p, x, y, r, rng);
  }
  // Hasenbau
  E(p, 392, 244, 26, 12, "#6f8f4b");
  E(p, 392, 244, 17, 8, "#4a3828");
  E(p, 392, 246, 11, 5, "#2a2118");
  // Wegweiser
  signpost(p, 78, 262);
  // Vordergrund-Büsche
  for (const [x, y, r] of [[8, 352, 34], [636, 354, 38]]) brambleClump(p, x, y, r, rng, false);
  return p;
}

/* ============================================================
   Gebiet 2: Steinbruch-Klamm
   ============================================================ */

function bgKlamm() {
  const p = new Px(W, H);
  const rng = mulberry32(302);
  grad(p, 0, 0, W, 250, [0, "#9fb4bf"], [0.45, "#c6d2cd"], [1, "#e2d8be"]);
  // ferne Felswand
  for (let x = 0; x < W; x++) {
    const top = 54 + Math.round(Math.sin(x * 0.027) * 18 + Math.sin(x * 0.011 + 2) * 14);
    R(p, x, top, 1, 220, (x >> 3) % 3 === 0 ? "#768692" : (x >> 3) % 3 === 1 ? "#697986" : "#83929e");
    if (x % 23 === 0) R(p, x, top + 8, 2, 48, "#566570");
  }
  // linke Klippe
  for (let y = 0; y < 320; y++) {
    const w = 96 + Math.sin(y * 0.035) * 22 + Math.sin(y * 0.013 + 1) * 12;
    R(p, 0, y, Math.max(10, Math.round(w)), 1, (y >> 5) % 2 ? "#5c6773" : "#66737f");
    if (y % 19 === 0) R(p, 0, y, Math.round(w * 0.72), 2, "#4a5560");
  }
  for (let i = 0; i < 12; i++) {
    const x = 8 + rng() * 80, y = 40 + rng() * 230;
    R(p, x, y, 14 + rng() * 22, 2 + rng() * 2, rng() < 0.5 ? "#7f8c99" : "#4b5661");
  }
  // rechte Klippe
  for (let y = 0; y < 320; y++) {
    const w = 118 + Math.sin(y * 0.04 + 1) * 26 + Math.sin(y * 0.017) * 14;
    R(p, W - Math.round(w), y, Math.round(w), 1, (y >> 6) % 2 ? "#56616d" : "#616e7a");
    if (y % 23 === 0) R(p, W - Math.round(w), y, Math.round(w * 0.7), 2, "#434e59");
  }
  for (let i = 0; i < 14; i++) {
    const x = 548 + rng() * 84, y = 30 + rng() * 250;
    R(p, x, y, 12 + rng() * 26, 2 + rng() * 2, rng() < 0.5 ? "#7f8c99" : "#47525d");
  }
  // Stollen mit Holzbalken
  E(p, 278, 190, 58, 62, "#303943");
  R(p, 224, 190, 108, 68, "#303943");
  E(p, 278, 192, 44, 50, "#1c232b");
  R(p, 234, 192, 88, 60, "#1c232b");
  R(p, 220, 122, 12, 108, "#6b4a2f"); R(p, 220, 122, 4, 108, "#8a6544");
  R(p, 324, 122, 12, 108, "#6b4a2f"); R(p, 324, 122, 4, 108, "#8a6544");
  R(p, 212, 118, 132, 12, "#7a5636"); R(p, 212, 118, 132, 4, "#9b7350");
  L(p, 226, 130, 324, 222, "#5a3d27", 2);
  L(p, 330, 130, 232, 222, "#5a3d27", 2);
  // Stollengleise + Lore
  L(p, 278, 250, 240, 310, "#39414a", 4);
  L(p, 286, 250, 250, 310, "#39414a", 4);
  for (let i = 0; i < 7; i++) {
    const t = i / 6;
    R(p, Math.round(280 - t * 34), Math.round(252 + t * 52), 22, 3, "#8a6a45");
  }
  R(p, 226, 236, 44, 18, "#4b5560"); R(p, 226, 236, 44, 4, "#6c7782"); R(p, 234, 244, 28, 3, "#2f363e");
  R(p, 230, 254, 44, 4, "#3a424b");
  E(p, 232, 264, 5, 5, "#2a3037"); E(p, 272, 264, 5, 5, "#2a3037"); E(p, 232, 264, 2, 2, "#8f9aa3"); E(p, 272, 264, 2, 2, "#8f9aa3");
  for (const [x, y] of [[240, 232], [250, 228], [260, 232], [246, 236], [256, 235], [263, 238]]) {
    E(p, x, y, 5, 4, "#3fb6b0"); S(p, x - 1, y - 1, "#a8f0ea");
  }
  // warme Stollenlaterne
  R(p, 270, 138, 2, 10, "#3a2a1c");
  E(p, 271, 150, 5, 6, "#ffcf6a"); S(p, 271, 148, "#fff3c4");
  // Erzadern in den Klippen
  const ore = [[52, 210], [70, 250], [590, 214], [566, 256], [36, 146], [612, 152]];
  for (const [x, y] of ore) {
    for (let k = 0; k < 5; k++) {
      const dx = Math.round((rng() - 0.5) * 12), dy = Math.round((rng() - 0.5) * 10);
      R(p, x + dx, y + dy, 2 + ((rng() * 2) | 0), 2, rng() < 0.35 ? "#a8f0ea" : "#3fb6b0");
    }
    p.ellipse(x, y + 2, 12, 9, C("#3fb6b0", 28));
  }
  // Boden: Kiesweg
  grad(p, 0, 250, W, 110, [0, "#8b8172"], [0.35, "#a49478"], [1, "#8d7d63"]);
  for (let i = 0; i < 320; i++) {
    const x = (rng() * W) | 0, y = 262 + ((rng() * 96) | 0);
    S(p, x, y, rng() < 0.5 ? "#bba98b" : rng() < 0.5 ? "#786b58" : "#958571");
  }
  // Bretter / Schienen im Vordergrund
  for (let i = 0; i < 9; i++) {
    const x = 20 + i * 72 + rng() * 16;
    R(p, Math.round(x), 336 + ((i % 2) * 6), 28, 3, "#7a6248");
  }
  // Laternenpfosten
  for (const x of [126, 520]) {
    R(p, x - 2, 214, 4, 52, "#3a2a1c"); R(p, x - 1, 214, 1, 52, "#6b4a2f");
    R(p, x - 8, 208, 16, 10, "#3a2a1c"); R(p, x - 6, 210, 12, 6, "#ffcf6a"); R(p, x - 2, 211, 4, 4, "#fff3c4");
    p.ellipse(x, 216, 20, 12, C("#ffcf6a", 24));
  }
  // Kisten, Fässer, Warnschild
  R(p, 92, 268, 24, 20, "#7a5636"); R(p, 92, 268, 24, 3, "#9b7350"); R(p, 94, 272, 3, 14, "#5a3d27"); R(p, 111, 272, 3, 14, "#5a3d27"); L(p, 94, 270, 114, 286, "#9b7350", 1);
  R(p, 548, 270, 22, 24, "#6b4a2f"); R(p, 549, 277, 20, 3, "#a9b3bd"); R(p, 549, 287, 20, 3, "#a9b3bd");
  R(p, 590, 262, 3, 34, "#5a3d27"); R(p, 578, 264, 28, 14, "#e6c15c"); R(p, 581, 268, 22, 2, "#3a2a1c"); S(p, 592, 272, "#3a2a1c"); S(p, 592, 276, "#3a2a1c");
  // Steine
  for (const [x, y, w, h] of [[160, 318, 7, 4], [350, 326, 8, 5], [470, 286, 6, 4], [32, 302, 9, 5]]) rock(p, x, y, w, h, "#7f8c99", "#a8b4bf", "#55606b");
  // Vordergrundfelsen
  rock(p, 6, 344, 39, 28, "#48525d", "#66737f", "#343c44");
  rock(p, 636, 342, 42, 32, "#48525d", "#66737f", "#343c44");
  return p;
}

/* ============================================================
   Gebiet 3: Moosforst
   ============================================================ */

function bgForst() {
  const p = new Px(W, H);
  const rng = mulberry32(303);
  grad(p, 0, 0, W, 260, [0, "#0d1d1a"], [0.4, "#163128"], [0.8, "#27483d"], [1, "#3a5a4b"]);
  // ferne Stämme
  for (let i = 0; i < 14; i++) {
    const x = 18 + i * 47 + ((rng() * 16) | 0);
    R(p, x, 120, 12 + ((rng() * 10) | 0), 170, "#1d3a31");
  }
  // Nebelbänder
    for (let i = 0; i < 40; i++) {
    const x = (rng() * W) | 0, y = 150 + ((rng() * 110) | 0), w = 24 + rng() * 70;
    p.rect(x, y, w, 2, C("#8fb4a8", 30));
    p.rect(x + 12, y + 3, w * 0.6, 1, C("#8fb4a8", 20));
  }
  // riesige Baumstämme
  const trunks = [[26, 46], [150, 34], [488, 38], [600, 48]];
  for (const [x, w] of trunks) {
    R(p, x, 0, w, 300, "#2b3a2c");
    R(p, x + 4, 0, Math.round(w * 0.24), 300, "#3b4c37");
    R(p, x + w - 7, 0, 6, 300, "#1d2a22");
    for (let y = 30; y < 280; y += 31) {
      R(p, x + 8 + ((y * 7) % 9), y, 9, 2, "#223025");
      if (y % 3 === 0) R(p, x + 10, y + 9, 12, 2, "#5f9a4a");
    }
    // Wurzeln
    L(p, x + 6, 288, x - 26, 312, "#2b3a2c", 8);
    L(p, x + w - 8, 288, x + w + 26, 314, "#2b3a2c", 8);
    L(p, x + 6, 288, x - 24, 310, "#3b4c37", 2);
    L(p, x + w - 8, 288, x + w + 24, 312, "#3b4c37", 2);
  }
  // Blätterdach
  for (let i = 0; i < 90; i++) {
    const x = rng() * W, y = rng() * 92;
    E(p, x, y, 26 + rng() * 26, 12 + rng() * 12, ["#12261f", "#18332a", "#1f4034", "#234a39"][(rng() * 4) | 0]);
  }
  for (let i = 0; i < 24; i++) {
    const x = rng() * W, y = 10 + rng() * 65;
    E(p, x, y, 14, 6, i % 3 ? "#2b5740" : "#346646");
  }
  // hängende Ranken
  for (let i = 0; i < 16; i++) {
    const x = 30 + rng() * 580, len = 36 + rng() * 66;
    for (let k = 0; k < len; k += 3) S(p, x + Math.round(Math.sin(k * 0.25 + i) * 2), 70 + k, k % 6 ? "#4b7d4c" : "#6fa05a");
    S(p, x, 70 + len, "#9cc76a");
  }
  // alters Schrein rechts
  R(p, 420, 172, 66, 8, "#4b3626"); R(p, 424, 180, 6, 54, "#6b4a33"); R(p, 476, 180, 6, 54, "#6b4a33");
  R(p, 416, 164, 74, 7, "#3a2a1d"); R(p, 424, 148, 58, 6, "#7a563b"); R(p, 430, 140, 46, 6, "#5c4630");
  R(p, 440, 184, 26, 38, "#221c16"); R(p, 448, 194, 10, 14, "#f2cf5b"); R(p, 451, 197, 4, 8, "#fff3c4");
  // glühende Pilze und Moos
  for (const [x, y, n] of [[96, 292, 4], [200, 306, 3], [382, 276, 4], [552, 300, 4], [320, 248, 2], [128, 160, 3], [520, 232, 3]]) {
    for (let i = 0; i < n; i++) {
      const mx = x + Math.round((rng() - 0.5) * 26), my = y - 2 + Math.round(rng() * 5);
      R(p, mx, my, 2, 5, "#c9e6d4");
      E(p, mx + 1, my - 1, 4, 2.4, i % 2 ? "#66d9c0" : "#4bb7a7");
      S(p, mx, my - 2, "#c8fff0");
      p.ellipse(mx + 1, my, 7, 5, C("#66d9c0", 30));
    }
  }
  for (let i = 0; i < 28; i++) {
    const x = (rng() * W) | 0, y = 268 + ((rng() * 86) | 0);
    if (x > 60 && x < 580 && y > 276 && y < 332) continue;
    E(p, x, y, 7 + rng() * 10, 3, i % 2 ? "#5f9a4a" : "#477a41");
    S(p, x, y - 1, "#9cc76a");
  }
  // Waldboden / Pfad
  grad(p, 0, 250, W, 110, [0, "#2e4737"], [0.4, "#3a5440"], [1, "#2a3d31"]);
  for (let x = 0; x < W; x++) {
    const cy = 312 + Math.sin(x * 0.016 + 1) * 11;
    const half = 21 + Math.sin(x * 0.024) * 4;
    for (let y = Math.round(cy - half); y <= Math.round(cy + half); y++) {
      const edge = Math.abs(y - cy) / half;
      if (edge > 0.83 && (x + y) % 3 === 0) continue;
      S(p, x, y, edge > 0.58 ? "#4a5440" : (x * 5 + y) % 9 === 0 ? "#5b644c" : "#545e47");
    }
  }
  // Steine mit Moos
  for (const [x, y, w, h] of [[86, 326, 9, 5], [268, 342, 8, 5], [566, 340, 10, 6], [430, 286, 7, 4]]) {
    rock(p, x, y, w, h, "#4c5b55", "#71847a", "#33413d");
    E(p, x - 1, y - h, w * 0.7, 2, "#5f9a4a");
  }
  // Farne
  for (let i = 0; i < 22; i++) {
    const x = 14 + rng() * 612, y = rng() < 0.6 ? 248 + rng() * 20 : 334 + rng() * 18;
    for (let k = -2; k <= 2; k++) L(p, x, y, x + k * 6, y - 8 - Math.abs(k) * -2 + (k === 0 ? 3 : 0), k % 2 ? "#4b8a55" : "#3d7449", 1);
  }
  // Eulenaugen im dunklen Loch links
  E(p, 118, 202, 18, 27, "#121d19");
  E(p, 118, 202, 12, 20, "#0a1210");
  for (const dx of [-5, 5]) {
    S(p, 118 + dx, 198, "#f2cf5b"); S(p, 118 + dx + 1, 198, "#f2cf5b"); S(p, 118 + dx, 199, "#f2cf5b");
  }
  // Vordergrundwurzeln
  L(p, 0, 348, 76, 330, "#223025", 9);
  L(p, 640, 348, 560, 332, "#223025", 9);
  for (let x = 20; x < 620; x += 36) {
    if (x > 100 && x < 540) continue;
    grassTuft(p, x, 344, "#4b8a55", 4);
  }
  return p;
}

/* ============================================================
   Gebiet 4: Frostlichtung
   ============================================================ */

function bgFrost() {
  const p = new Px(W, H);
  const rng = mulberry32(304);
  grad(p, 0, 0, W, 250, [0, "#12213e"], [0.35, "#233d68"], [0.72, "#44648f"], [1, "#8aa2bd"]);
  // Sterne
  for (let i = 0; i < 90; i++) {
    const x = (rng() * W) | 0, y = (rng() * 145) | 0;
    S(p, x, y, rng() < 0.25 ? "#ffffff" : rng() < 0.5 ? "#cfe4ff" : "#8fb4d8");
  }
  // Mond
  E(p, 96, 58, 22, 22, "#dbe8f6"); E(p, 102, 53, 16, 16, "#f4f9ff"); E(p, 86, 64, 6, 5, "#c2d5e8");
  // Nordlicht
  for (let b = 0; b < 4; b++) {
    const baseY = 58 + b * 18;
    for (let x = 150; x < 590; x++) {
      const y = baseY + Math.round(Math.sin(x * 0.021 + b * 1.3) * 13 + Math.sin(x * 0.008 + b) * 8);
      const col = b % 2 === 0 ? C("#7fe0c4", 56) : C("#b08cff", 46);
      p.rect(x, y, 1, 5 + (b % 2) * 2, col);
      p.rect(x, y + 7, 1, 4, C("#7fe0c4", 22));
    }
  }
  // ferne verschneite Hügel
  E(p, 140, 200, 250, 62, "#6f8fae");
  E(p, 510, 196, 230, 58, "#7c9bb9");
  R(p, 0, 194, W, 82, "#7c9bb9");
  E(p, 180, 192, 180, 40, "#9ab6cf");
  E(p, 470, 190, 170, 36, "#a8c2d8");
  R(p, 0, 214, W, 80, "#c5d8e8");
  // ferne Tannen
  for (let i = 0; i < 18; i++) {
    const x = 25 + i * 36 + ((rng() * 14) | 0);
    const base = 214 + ((rng() * 14) | 0), h = 38 + rng() * 38;
    pine(p, x, base, h, "#34566b", "#274354", "#3a2f2a", "#dce9f4");
  }
  // gefrorener Teich
  E(p, 320, 228, 88, 20, "#8fc1d2");
  E(p, 320, 227, 78, 15, "#a8d7e4");
  for (let i = 0; i < 8; i++) {
    const x = 258 + rng() * 128, y = 219 + rng() * 14;
    L(p, x, y, x + 10 + rng() * 16, y - 2, "#d6f0f6", 1);
  }
  // verschneiter Boden
  grad(p, 0, 232, W, 128, [0, "#d5e5f1"], [0.3, "#e7f0f8"], [0.72, "#f1f6fb"], [1, "#dce9f3"]);
  for (let i = 0; i < 80; i++) {
    const x = (rng() * W) | 0, y = 246 + ((rng() * 112) | 0);
    E(p, x, y, 4 + rng() * 9, 2, i % 2 ? "#f8fbff" : "#cddfec");
  }
  // festgefahrener Schneeweg
  for (let x = 0; x < W; x++) {
    const cy = 312 + Math.sin(x * 0.017) * 8;
    for (let y = Math.round(cy - 23); y <= Math.round(cy + 23); y++) {
      const edge = Math.abs(y - cy) / 23;
      if (edge > 0.86 && (x + y) % 2 === 0) continue;
      S(p, x, y, edge > 0.65 ? "#c2d8e8" : (x + y * 3) % 13 === 0 ? "#b7cfe2" : "#d8e7f3");
    }
  }
  // Tannen links/rechts
  pine(p, 34, 292, 140, "#1f4038", "#18352f", "#4a3324", "#e9f3fb");
  pine(p, 88, 272, 102, "#254c41", "#1b3c34", "#4a3324", "#e9f3fb");
  pine(p, 600, 298, 152, "#1f4038", "#18352f", "#4a3324", "#e9f3fb");
  pine(p, 556, 268, 92, "#274f43", "#1c3e35", "#4a3324", "#e9f3fb");
  // Marktbuden links und rechts
  function stall(x, y, w, roofA, roofB) {
    R(p, x, y, w, 46, "#6b4a2f");
    R(p, x + 3, y + 6, w - 6, 34, "#8a6544");
    R(p, x + 7, y + 12, w * 0.34, 22, "#f4c05a");
    R(p, x + w * 0.52, y + 12, w * 0.34, 22, "#f4c05a");
    R(p, x + 8, y + 13, w * 0.32, 3, "#fff3c4");
    R(p, x + w * 0.52 + 1, y + 13, w * 0.3, 3, "#fff3c4");
    for (let i = 0; i < w; i += 2) {
      R(p, x - 4 + Math.round((i * (w + 8)) / w), y - 16, 2, 16, i % 4 === 0 ? roofA : roofB);
    }
    R(p, x - 5, y - 15, w + 10, 4, "#f4f8ff");
    R(p, x - 4, y + 44, w + 8, 3, "#b9cfe0");
    p.ellipse(x + w / 2, y + 26, w * 0.62, 26, C("#f4c05a", 24));
  }
  stall(14, 218, 76, "#c84a4a", "#f6ead0");
  stall(550, 212, 78, "#4f86a8", "#f6ead0");
  // Laterngirlande
  const glowDots = [];
  for (let x = 92; x <= 550; x += 4) {
    const t = (x - 92) / 458;
    const y = 144 + Math.round(Math.sin(t * Math.PI) * 18);
    S(p, Math.round(x), y, "#2a2118");
    if ((x - 92) % 36 === 16) {
      R(p, x, y + 2, 1, 4, "#3a2a1c");
      E(p, x, y + 8, 4, 5, "#ffcf6a");
      S(p, x, y + 7, "#fff3c4");
      glowDots.push([x, y + 8]);
    }
  }
  // Marktbogen als Boss-Arena
  for (const x of [292, 404]) {
    R(p, x - 5, 160, 10, 90, "#6b4a2f"); R(p, x - 5, 160, 3, 90, "#8a6544");
    R(p, x - 5, 160, 10, 6, "#f4f8ff");
  }
  for (let x = 292; x <= 404; x++) {
    const y = 160 - Math.round(Math.sin(((x - 292) / 112) * Math.PI) * 26);
    R(p, x, y, 1, 10, x % 8 < 4 ? "#c84a4a" : "#f6ead0");
    R(p, x, y - 3, 1, 3, "#f4f8ff");
  }
  R(p, 336, 146, 24, 12, "#7a563b"); R(p, 338, 148, 20, 8, "#f2cf5b"); S(p, 348, 150, "#8a6544"); S(p, 348, 152, "#8a6544");
  // Geschenke, Schlitten, Schneemann
  for (const [x, y, c] of [[132, 276, "#c84a4a"], [140, 282, "#4f86a8"], [512, 278, "#c8861c"]]) {
    R(p, x, y - 10, 10, 10, c); R(p, x + 4, y - 10, 2, 10, "#f6ead0"); R(p, x, y - 6, 10, 2, "#f6ead0");
  }
  // Laternenpfosten am Weg
  for (const x of [120, 528]) {
    R(p, x - 2, 238, 4, 44, "#3a2a1c"); R(p, x - 7, 234, 14, 10, "#3a2a1c"); R(p, x - 5, 236, 10, 6, "#ffcf6a"); R(p, x - 2, 237, 4, 4, "#fff3c4");
  }
  // Schnee auf Dächern und Boden
  for (const [x, y] of glowDots) p.ellipse(x, y, 10, 8, C("#ffcf6a", 24));
  // Vordergrund-Schneewehen
  for (let i = 0; i < 12; i++) {
    const x = (rng() * W) | 0;
    E(p, x, 354, 26 + rng() * 30, 8, i % 2 ? "#f6faff" : "#d5e6f2");
  }
  return p;
}

/* ============================================================
   Gegner-Sprites (8 Typen × 8 Frames, Zelle 112×104, Blick nach links)
   Frame 0–3: Idle, 4–6: Angriff, 7: Treffer
   ============================================================ */

function framePose(f) {
  return {
    idle: f < 4,
    bob: f < 4 ? [0, -1, 0, 1][f] : 0,
    lunge: f === 4 ? -2 : f === 5 ? -5 : f === 6 ? -8 : 0,
    hurt: f === 7,
    blink: f === 2,
    step: f === 1 || f === 3 ? 1 : 0,
  };
}

function newCell() {
  return new Px(CELL_W, CELL_H);
}

function baseEnemy(p, pose, draw, outlineCol = "#201914") {
  p.ox = pose.lunge + (pose.hurt ? 3 : 0);
  p.oy = pose.bob + (pose.hurt ? 2 : 0);
  draw();
  p.ox = 0;
  p.oy = 0;
  p.outline(C(outlineCol));
  return p;
}

function drawBramble(p, f) {
  const ps = framePose(f);
  baseEnemy(p, ps, () => {
    // runder Brombeerball
    E(p, 56, 76, 22, 19, "#2f5235");
    E(p, 49, 68, 16, 13, "#3d6a43");
    E(p, 63, 82, 13, 10, "#27452f");
    // Blattkappe
    for (const [x, y, rx, ry] of [[42, 53, 10, 6], [54, 49, 12, 7], [68, 54, 10, 7], [62, 58, 11, 6]]) E(p, x, y, rx, ry, "#4f8347");
    for (const [x, y] of [[44, 50], [52, 45], [63, 44], [74, 50], [66, 51]]) E(p, x, y, 4, 2.5, "#7aa85a");
    // Stacheln
    for (const [x, y, dx, dy] of [[34, 68, -4, -2], [36, 82, -5, 2], [78, 64, 4, -3], [76, 86, 5, 2], [52, 94, 0, 4]]) {
      L(p, x, y, x + dx, y + dy, "#1d3323", 2);
    }
    // Beeren als Knöpfe
    for (const [x, y] of [[44, 82], [56, 88], [67, 73], [62, 64]]) { E(p, x, y, 3.4, 3.4, "#c44460"); S(p, x - 1, y - 1, "#ee8399"); }
    // Augen (links Richtung Spieler)
    if (ps.hurt) {
      L(p, 39, 70, 44, 75, "#1b1b1b", 2); L(p, 44, 70, 39, 75, "#1b1b1b", 2);
      L(p, 49, 70, 54, 75, "#1b1b1b", 2); L(p, 54, 70, 49, 75, "#1b1b1b", 2);
    } else if (ps.blink) {
      R(p, 39, 73, 6, 1, "#ffe27a"); R(p, 49, 73, 6, 1, "#ffe27a");
    } else {
      E(p, 42, 72, 4, 4.5, "#f2cf4a"); E(p, 52, 72, 4, 4.5, "#f2cf4a");
      R(p, 40, 71, 2, 4, "#2a2118"); R(p, 50, 71, 2, 4, "#2a2118");
      S(p, 41, 70, "#fff3c4"); S(p, 51, 70, "#fff3c4");
    }
    // Mund
    if (!ps.idle) { E(p, 45, 81, 6, 3, "#1c2a1c"); S(p, 42, 80, "#fff3df"); S(p, 47, 80, "#fff3df"); }
    else R(p, 43, 81, 10, 1, "#1c2a1c");
    // Stielbeine
    R(p, 48, 92, 4, 7 + ps.step, "#3a5a3a"); R(p, 62, 92, 4, 7 - ps.step + (ps.step ? 1 : 0), "#3a5a3a");
    R(p, 45, 98 + ps.step, 8, 3, "#2a402c"); R(p, 61, 98 - ps.step, 8, 3, "#2a402c");
  }, "#1b2a1c");
}

function drawFrog(p, f) {
  const ps = framePose(f);
  baseEnemy(p, ps, () => {
    // Hinterbeine
    E(p, 73, 88, 12, 8, "#33695a"); E(p, 42, 89, 10, 7, "#3a7766");
    // Körper
    E(p, 56, 79, 22, 15, "#3f7f6a");
    E(p, 54, 86, 15, 8, "#d9e6a8");
    E(p, 48, 71, 15, 10, "#4c9279");
    // Augen
    E(p, 39, 66, 6, 6, "#2f6858"); E(p, 51, 64, 6, 6, "#2f6858");
    if (ps.hurt) {
      L(p, 36, 64, 42, 69, "#1b1b1b", 2); L(p, 42, 64, 36, 69, "#1b1b1b", 2);
      L(p, 48, 62, 54, 67, "#1b1b1b", 2); L(p, 54, 62, 48, 67, "#1b1b1b", 2);
    } else if (ps.blink) {
      R(p, 36, 66, 6, 1, "#1e2a1e"); R(p, 48, 64, 6, 1, "#1e2a1e");
    } else {
      E(p, 39, 66, 4, 4, "#f0b83a"); E(p, 51, 64, 4, 4, "#f0b83a");
      R(p, 37, 65, 2, 3, "#2a2118"); R(p, 49, 63, 2, 3, "#2a2118");
    }
    // Mund
    L(p, 31, 78, 47, 81, "#22483f", 2);
    if (!ps.idle) { R(p, 31, 81, 15, 4, "#7a2d3d"); R(p, 33, 80, 11, 2, "#e87d92"); }
    // Seerosenblatt + Blüte
    E(p, 66, 58, 14, 5, "#3f7d4a"); E(p, 66, 56, 11, 3, "#5fa05a");
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2;
      E(p, 70 + Math.cos(a) * 4, 52 + Math.sin(a) * 2.4, 3, 2, "#f4a7c0");
    }
    E(p, 70, 52, 2.5, 2, "#ffe07a");
    // Vorderbeine
    R(p, 44, 90, 7, 4, "#3a7766"); R(p, 36, 92, 12, 4, "#2f6858");
    R(p, 64, 91, 7, 4, "#3a7766"); R(p, 68, 93, 12, 4, "#2f6858");
    // Zunge beim Angriff
    if (!ps.idle) {
      L(p, 32, 82, 20, 86 + (f === 5 ? 2 : 0), "#e87d92", 3);
      E(p, 19, 87, 4, 2.5, "#e87d92");
    }
  }, "#1c3028");
}

function drawCrab(p, f, elite) {
  const ps = framePose(f);
  const pal = elite
    ? { shell: "#5b6672", shellHi: "#808d99", shellDk: "#3f4752", moss: "#5c8a43", claw: "#2f8f86", clawHi: "#6fd0c2", clawDk: "#1f625c", eye: "#ff7a6a", leg: "#434c56" }
    : { shell: "#7f8c99", shellHi: "#aab6c1", shellDk: "#5b6672", moss: "#6fa04a", claw: "#3fa69a", clawHi: "#8fe3d7", clawDk: "#28756d", eye: "#ffe27a", leg: "#5b6672" };
  baseEnemy(p, ps, () => {
    // Steinschale
    E(p, 60, 76, 25, 17, pal.shell);
    E(p, 55, 70, 19, 11, pal.shellHi);
    E(p, 68, 84, 15, 8, pal.shellDk);
    // Risse
    L(p, 52, 64, 58, 72, pal.shellDk, 1); L(p, 58, 72, 55, 79, pal.shellDk, 1); L(p, 66, 66, 74, 74, pal.shellDk, 1);
    // Moosfleck
    E(p, 74, 67, 10, 5, pal.moss); S(p, 70, 65, "#9cc76a"); S(p, 76, 64, "#9cc76a"); S(p, 78, 69, "#4c7a3e");
    // Beine
    for (const [x, y, dx] of [[46, 88, -4], [56, 92, -1], [68, 92, 3], [78, 88, 6]]) {
      L(p, x, y, x + dx, 98 + (ps.step && x % 2 ? 1 : 0), pal.leg, 2);
      R(p, x + dx - 2, 98, 5, 2, pal.leg);
    }
    // Augen
    if (ps.hurt) {
      L(p, 44, 76, 49, 81, "#1b1b1b", 2); L(p, 49, 76, 44, 81, "#1b1b1b", 2);
      L(p, 55, 76, 60, 81, "#1b1b1b", 2); L(p, 60, 76, 55, 81, "#1b1b1b", 2);
    } else {
      E(p, 47, 79, 3.2, 3.2, pal.eye); E(p, 57, 79, 3.2, 3.2, pal.eye);
      R(p, 45, 78, 2, 3, "#2a2118"); R(p, 55, 78, 2, 3, "#2a2118");
    }
    // Scheren (links und rechts vorn)
    if (!ps.idle) {
      L(p, 38, 76, 22, 66, pal.claw, 3);
      E(p, 18, 62, 9, 8, pal.claw); E(p, 14, 58, 5, 5, pal.clawHi);
      R(p, 8, 60, 11, 4, pal.clawHi); R(p, 12, 60, 6, 4, pal.claw);
      E(p, 16, 68, 4, 3, pal.clawDk);
    } else {
      L(p, 40, 80, 28, 84, pal.claw, 3);
      E(p, 25, 83, 7, 6, pal.claw); E(p, 22, 81, 4, 3, pal.clawHi);
      R(p, 16, 83, 9, 3, pal.clawHi); R(p, 20, 83, 5, 3, pal.claw);
    }
    // rechte Schere hinter dem Körper
    L(p, 78, 82, 88, 88, pal.claw, 3);
    E(p, 90, 88, 6, 5, pal.claw); E(p, 88, 87, 3, 2, pal.clawHi);
  }, "#1d232a");
}

function drawCrow(p, f, frost) {
  const ps = framePose(f);
  const pal = frost
    ? { body: "#34445e", hi: "#6f8aa8", dk: "#222e42", belly: "#f0f7ff", beak: "#e8b84a", eye: "#8fe8ff", wing: "#486184" }
    : { body: "#262b45", hi: "#414d72", dk: "#171a2c", belly: "#a8c4d8", beak: "#e0a33a", eye: "#c49cff", wing: "#333c5e" };
  baseEnemy(p, ps, () => {
    // Nebelschwanz
    for (let i = 0; i < 4; i++) E(p, 72 + i * 5, 74 + (i % 2) * 2 - ps.step, 7 - i, 3, i < 2 ? pal.wing : pal.dk);
    // Körper
    E(p, 55, 72, 17, 15, pal.body);
    E(p, 49, 78, 11, 8, pal.belly);
    E(p, 63, 67, 11, 8, pal.hi);
    // Kopf links
    E(p, 38, 63, 10, 9, pal.body);
    E(p, 35, 60, 7, 6, pal.hi);
    // Schnabel
    if (!ps.idle) {
      R(p, 19, 64, 14, 4, pal.beak); S(p, 20, 63, "#f7dc86"); R(p, 18, 67, 10, 2, "#b67a26");
    } else {
      R(p, 24, 65, 12, 3, pal.beak); S(p, 25, 64, "#f7dc86"); S(p, 24, 68, "#b67a26");
    }
    // Beine
    L(p, 52, 86, 48, 98, pal.beak, 2); L(p, 46, 98, 53, 98, pal.beak, 1);
    L(p, 62, 86, 58, 98, pal.beak, 2); L(p, 56, 98, 63, 98, pal.beak, 1);
    // Auge
    if (ps.hurt) { L(p, 32, 59, 38, 65, "#0e1018", 2); L(p, 38, 59, 32, 65, "#0e1018", 2); }
    else if (ps.blink) R(p, 32, 62, 6, 1, pal.eye);
    else { E(p, 35, 62, 3, 3, pal.eye); R(p, 33, 61, 2, 3, "#141422"); S(p, 34, 60, "#ffffff"); }
    // Flügel: Idle leicht bewegt, Angriff weit nach vorn
    if (!ps.idle) {
      E(p, 38, 52, 16, 7, pal.wing); L(p, 48, 58, 22, 48, pal.hi, 3); L(p, 42, 62, 18, 56, pal.dk, 2);
      E(p, 60, 60, 12, 6, pal.wing);
    } else {
      const lift = f === 1 ? -5 : f === 3 ? 2 : 0;
      E(p, 61, 65 + lift, 15, 8, pal.wing); E(p, 55, 62 + lift, 10, 5, pal.hi);
      L(p, 68, 66 + lift, 84, 58 + lift, pal.dk, 3);
      E(p, 48, 66, 6, 5, pal.hi);
    }
    // Federklingen beim Angriff
    if (!ps.idle) {
      for (const [x, y, dx, dy] of [[18, 58, 12, 2], [15, 70, 12, -2], [22, 74, 10, 3]]) L(p, x, y, x + dx, y + dy, "#c8d8ea", 1);
    }
  }, "#11141d");
}

function drawWarden(p, f) {
  const ps = framePose(f);
  baseEnemy(p, ps, () => {
    // Wurzelbeine
    L(p, 50, 90, 40, 100, "#5b3f2c", 6); L(p, 64, 90, 76, 100, "#5b3f2c", 6);
    L(p, 50, 90, 42, 99, "#8a6a48", 2); L(p, 64, 90, 74, 99, "#8a6a48", 2);
    // Rindenkörper
    E(p, 56, 72, 16, 24, "#5b3f2c");
    R(p, 42, 56, 28, 34, "#5b3f2c");
    R(p, 46, 54, 8, 38, "#8a6a48");
    R(p, 66, 58, 6, 34, "#4a3324");
    for (const y of [62, 72, 82]) L(p, 46, y, 68, y + 3, "#3f2b1e", 1);
    // Moosbart
    for (const [x, y] of [[44, 80], [50, 84], [57, 86], [64, 84]]) E(p, x, y, 6, 4, "#5f7a45");
    S(p, 48, 84, "#9cc76a"); S(p, 58, 88, "#9cc76a");
    // Rosenkrone
    for (const [x, y] of [[40, 48], [49, 43], [60, 42], [70, 47], [58, 50]]) {
      E(p, x, y, 5, 4, "#3f7a45"); E(p, x, y - 2, 4, 3, "#c84a5a"); S(p, x - 1, y - 3, "#f29caa"); S(p, x, y - 1, "#8f2f45");
    }
    // Dornenarme
    const atk = !ps.idle;
    L(p, 42, 64, 26, 54, "#4a3324", 5);
    L(p, 26, 54, 12, 64 + (f === 5 ? 3 : 0), "#5b3f2c", 4);
    for (const [x, y] of [[22, 52], [15, 58], [14, 66]]) L(p, x, y, x - 4, y - 3, "#3a2a1c", 2);
    if (atk) {
      L(p, 40, 68, 18, 72, "#5b3f2c", 5);
      L(p, 18, 72, 6, 62, "#5b3f2c", 4);
      L(p, 8, 61, 17, 60, "#8a6a48", 2);
      for (const [x, y] of [[15, 74], [10, 69], [22, 68]]) L(p, x, y, x - 3, y + 3, "#3a2a1c", 2);
    } else {
      L(p, 70, 68, 86, 82, "#4a3324", 5);
      L(p, 86, 82, 92, 72, "#5b3f2c", 4);
      for (const [x, y] of [[82, 84], [87, 88], [90, 78]]) L(p, x, y, x + 4, y, "#3a2a1c", 2);
    }
    // Gesicht
    if (ps.hurt) {
      L(p, 46, 61, 52, 67, "#ffcf6a", 2); L(p, 52, 61, 46, 67, "#ffcf6a", 2);
      L(p, 58, 61, 64, 67, "#ffcf6a", 2); L(p, 64, 61, 58, 67, "#ffcf6a", 2);
    } else {
      const rage = !ps.idle;
      E(p, 49, 64, 3.5, 3.5, rage ? "#ff5f4a" : "#ffb84a"); E(p, 61, 64, 3.5, 3.5, rage ? "#ff5f4a" : "#ffb84a");
      R(p, 47, 63, 2, 3, "#2a1a12"); R(p, 59, 63, 2, 3, "#2a1a12");
      S(p, 48, 62, "#fff3c4"); S(p, 60, 62, "#fff3c4");
    }
    // Mund wie ein Astloch
    E(p, 55, 75, 6, 4, "#241811"); R(p, 50, 74, 10, 2, "#3a2618");
    if (!ps.idle) { S(p, 52, 74, "#f6ead0"); S(p, 57, 74, "#f6ead0"); }
  }, "#231810");
}

function drawGiant(p, f) {
  const ps = framePose(f);
  baseEnemy(p, ps, () => {
    // Beine aus Eisblöcken
    R(p, 34, 86, 18, 14, "#5f86a6"); R(p, 36, 86, 6, 14, "#86b0d0"); R(p, 32, 98, 22, 4, "#3f5f7c");
    R(p, 60, 86, 18, 14, "#5f86a6"); R(p, 62, 86, 6, 14, "#86b0d0"); R(p, 58, 98, 22, 4, "#3f5f7c");
    // massiger Körper
    E(p, 56, 68, 27, 26, "#6f99ba");
    E(p, 50, 64, 19, 19, "#93bad6");
    E(p, 65, 80, 17, 13, "#56809f");
    // Schulterblöcke
    E(p, 32, 52, 14, 12, "#7fa9c9"); E(p, 34, 49, 9, 6, "#b9d9ea");
    E(p, 80, 50, 14, 12, "#7fa9c9"); E(p, 82, 47, 9, 6, "#b9d9ea");
    // Schneekappe
    E(p, 48, 36, 22, 8, "#eef6ff"); E(p, 44, 33, 14, 6, "#ffffff"); E(p, 62, 39, 16, 5, "#cfe3f2");
    for (const x of [30, 38, 48, 60, 70, 78]) E(p, x, 44 + ((x / 4) % 2), 4, 3, "#f4faff");
    // gefrorener Bart
    for (const [x, y, len] of [[40, 56, 14], [46, 58, 18], [53, 59, 16], [60, 57, 13]]) {
      R(p, x, y, 4, len, "#d5e8f6"); S(p, x, y + len, "#a9cbe2"); S(p, x + 1, y + 2, "#ffffff");
    }
    // Augen
    if (ps.hurt) {
      L(p, 40, 50, 46, 56, "#e8fbff", 2); L(p, 46, 50, 40, 56, "#e8fbff", 2);
      L(p, 54, 50, 60, 56, "#e8fbff", 2); L(p, 60, 50, 54, 56, "#e8fbff", 2);
    } else {
      const hot = !ps.idle;
      E(p, 43, 53, 4, 3.5, hot ? "#bfeaff" : "#8fe2ff"); E(p, 57, 53, 4, 3.5, hot ? "#bfeaff" : "#8fe2ff");
      R(p, 41, 52, 2, 3, "#1e3448"); R(p, 55, 52, 2, 3, "#1e3448");
      S(p, 42, 51, "#ffffff"); S(p, 56, 51, "#ffffff");
    }
    // warme Laterne als Herz
    R(p, 52, 74, 2, 3, "#3a2a1c");
    p.ellipse(53, 77, 9, 9, C("#f4c05a", 60));
    R(p, 48, 74, 10, 12, "#3a2a1c"); R(p, 50, 76, 6, 8, "#ffcf6a"); R(p, 51, 77, 2, 4, "#fff3c4");
    R(p, 47, 73, 12, 2, "#4a3324"); R(p, 47, 86, 12, 2, "#4a3324");
    // Arme / Fäuste
    if (!ps.idle) {
      // großer Schwinger nach links
      E(p, 24, 66, 14, 11, "#7fa9c9"); E(p, 20, 63, 8, 6, "#b9d9ea");
      E(p, 12, 72, 13, 12, "#8fb6d4"); E(p, 9, 70, 7, 6, "#cbe4f2"); E(p, 7, 78, 6, 4, "#6f99ba");
      for (const [x, y] of [[4, 64], [14, 58], [2, 72]]) { E(p, x, y, 3, 3, "#e8fbff"); S(p, x, y, "#ffffff"); }
    } else {
      E(p, 25, 70, 9, 14, "#7fa9c9"); E(p, 23, 66, 5, 8, "#b9d9ea"); E(p, 24, 82, 10, 9, "#8fb6d4");
      E(p, 86, 70, 9, 14, "#7fa9c9"); E(p, 87, 66, 5, 8, "#b9d9ea"); E(p, 87, 82, 10, 9, "#8fb6d4");
    }
    // Schneeflocken am Körper
    for (const [x, y] of [[38, 76], [44, 88], [70, 62], [74, 72], [53, 46]]) S(p, x, y, "#eef8ff");
  }, "#1b2a3a");
}

/* ============================================================
   Aufbau: Blätter und Manifest
   ============================================================ */

const ENEMY_DRAWERS = [
  ["bramble", "Brombeerwicht", (p, f) => drawBramble(p, f)],
  ["frog", "Moosfrosch", (p, f) => drawFrog(p, f)],
  ["crab", "Kieselkrabbe", (p, f) => drawCrab(p, f, false)],
  ["crabelite", "Große Kieselkrabbe", (p, f) => drawCrab(p, f, true)],
  ["crow", "Nebelkrähe", (p, f) => drawCrow(p, f, false)],
  ["crowfrost", "Frostkrähe", (p, f) => drawCrow(p, f, true)],
  ["warden", "Dornenwächter", (p, f) => drawWarden(p, f)],
  ["giant", "Frostriese", (p, f) => drawGiant(p, f)],
];

/* ============================================================
   Runde 41: Wildpfad-Lager am Waldrand (2,5D-Hub statt Menü)
   ============================================================ */

function snowBush(p, x, y, r, rng) {
  for (let i = 0; i < 7; i++) {
    const a = rng() * Math.PI * 2, d = rng() * r * 0.6;
    E(p, x + Math.cos(a) * d, y + Math.sin(a) * d * 0.55, r * 0.5, r * 0.36, i % 2 ? "#33514a" : "#284440");
  }
  E(p, x - r * 0.15, y - r * 0.28, r * 0.55, r * 0.24, "#dbe6e8");
  E(p, x - r * 0.25, y - r * 0.32, r * 0.32, r * 0.13, "#f0f5f6");
}

function stampWildTrail(p, pts, widths, rng, pebbles) {
  const pos = (t) => {
    const f = t * (pts.length - 1);
    const seg = Math.min(pts.length - 2, Math.floor(f));
    const lt = f - seg;
    const a = pts[seg], b = pts[seg + 1];
    return [a[0] + (b[0] - a[0]) * lt, a[1] + (b[1] - a[1]) * lt];
  };
  const [wo, wi, wc] = widths;
  for (let i = 0; i <= 140; i++) { const [x, y] = pos(i / 140); E(p, x, y - 0.5, wo + 2.6, wo * 0.64 + 1.2, "#dde8ea"); }
  for (let i = 0; i <= 140; i++) { const [x, y] = pos(i / 140); E(p, x, y, wo, wo * 0.6, "#756354"); }
  for (let i = 0; i <= 140; i++) { const [x, y] = pos(i / 140); E(p, x, y, wi, wi * 0.58, "#a8835f"); }
  for (let i = 0; i <= 140; i++) { const [x, y] = pos(i / 140); E(p, x + 1, y, wc, wc * 0.56, "#bb946c"); }
  for (let i = 0; i <= 100; i++) {
    const [x, y] = pos(i / 100);
    const off = wc * 0.55;
    E(p, x - off, y, 2.3, 1.4, "#c8a67c");
    E(p, x + off - 1, y, 2.3, 1.4, "#c8a67c");
  }
  for (let i = 0; i < 50; i++) {
    const [x, y] = pos(rng());
    const side = rng() < 0.5 ? -1 : 1;
    const ox = side * (wi + rng() * 2.2);
    const oy = (rng() - 0.5) * wi * 0.6;
    E(p, x + ox, y + oy, 1.8, 1.1, side < 0 ? "#dbe6e8" : "#cddbdd");
  }
  for (let i = 0; i < pebbles; i++) {
    const [x, y] = pos(rng());
    const px = Math.round(x + (rng() * 2 - 1) * wc * 1.1);
    const py = Math.round(y + (rng() - 0.5) * wc);
    S(p, px, py, "#d8c9ae");
    S(p, px + 1, py + 1, "#8d7351");
  }
}

/* ============================================================
   Runde 46: Wildfahrtlichtung – verschneite Tannen mit Schneekappen,
   ein Weg von links, Schilder mittig, mehr Details
   ============================================================ */

const WILD_SNOW = { light: "#edf4f6", white: "#ffffff", mid: "#c6d8e0", shade: "#93aebd", deep: "#7694a6" };

/* Verschneite Tanne: Etagen aus Nadelbüscheln, Schnee nur als Kappe oben auf jeder Etage.
   Licht von oben links, Abendlicht (kühle Schneetöne), Schatten nach unten rechts. */
function wildSnowPine(p, x, baseY, height, opts = {}) {
  const col = opts.col || "#2f4d48";
  const dark = opts.dark || "#1e3635";
  const hi = opts.hi || "#41655d";
  const SN = WILD_SNOW;
  const clear = opts.clearTrunk != null ? opts.clearTrunk : Math.round(Math.max(12, height * 0.15));
  const wide = opts.wide || 1;
  const seed = opts.seed || 1;
  const rnd = mulberry32(seed * 7919 + 17);
  const rint = (a, b) => a + Math.floor(rnd() * (b - a + 1));
  const trunkW = Math.max(4, Math.round(height * 0.055));
  // Wurfschatten nach unten rechts + Kontakt am Fuß (kühles Dunkel, kein Weiß)
  E(p, x + Math.round(height * 0.09), baseY + 2, Math.max(12, Math.round(height * 0.2)), Math.max(4, height * 0.05), C("#132629", 60));
  E(p, x + 2, baseY + 1, trunkW + 4, 3, C("#0c1c1f", 105));
  // Wurzeln (zwei Finger je Seite, links mit Lichtkante)
  for (const dir of [-1, 1]) {
    const base = Math.round(trunkW / 2);
    const lenA = Math.round(height * (dir < 0 ? 0.06 : 0.082));
    for (let k = 0; k < lenA; k++) {
      const drop = Math.round((k / lenA) * 2.2);
      const px = x + dir * (base + k);
      const py = baseY - 2 + drop;
      p.set(px, py, C(dir < 0 ? "#3a2b21" : "#261d18"));
      p.set(px, py + 1, C("#1b1411"));
      if (dir < 0 && k < lenA - 2) p.set(px, py, C("#5f4835"));
    }
    const lenB = Math.max(3, Math.round(lenA * 0.55));
    for (let k = 0; k < lenB; k++) {
      const px = x + dir * (base + 1 + k * 0.8);
      const py = baseY - 1 + Math.round((k / lenB) * 1.5);
      p.set(px, py, C(dir < 0 ? "#33261e" : "#211915"));
    }
  }
  // Stamm (bis oben durchgezogen, unter der Krone schattig)
  const topY = baseY - height;
  const crownBottom = baseY - clear;
  const trunkTop = topY + Math.round(height * 0.07);
  for (let y = baseY; y >= trunkTop; y--) {
    const k = (baseY - y) / Math.max(1, baseY - trunkTop);
    const hw = Math.max(1, Math.round((trunkW / 2) * (1 - k * 0.72)));
    for (let dx = -hw; dx <= hw; dx++) {
      let c;
      if (dx === -hw) c = y > crownBottom ? "#6a5140" : "#3a2c24";
      else if (dx === hw) c = "#211915";
      else if (dx === -hw + 1 && y > crownBottom) c = "#57412f";
      else c = y > crownBottom ? "#3d2e24" : "#2a211c";
      p.set(x + dx, y, C(c));
    }
  }
  // Rindenkerben am sichtbaren Stamm
  for (const [kdy, kdx, kw, kc] of [[0.25, 0.02, 2, "#2a1f18"], [0.5, -0.12, 2, "#57412f"], [0.72, 0.06, 3, "#281d16"]]) {
    const yy = Math.round(baseY - (baseY - crownBottom) * kdy);
    const xx = x + Math.round(trunkW * kdx);
    if (yy > crownBottom + 2) R(p, xx, yy, kw, 1, kc);
  }
  // Schneehäufchen am Fuß (links hell, rechts Schatten)
  E(p, x - trunkW * 0.3, baseY + 1.4, trunkW * 0.9 + 2, 2.4, SN.mid);
  E(p, x - trunkW * 0.5, baseY + 0.8, trunkW * 0.6 + 1.4, 1.4, SN.light);
  // Etagen der Krone: von unten nach oben zeichnen, obere überlappen die unteren
  const n = opts.tiers || (height >= 120 ? 6 : height >= 84 ? 5 : 4);
  const folTop = topY + Math.round(height * 0.025);
  const span = Math.max(12, crownBottom - folTop);
  const snowWeights = opts.snow === false ? null : [1.12, 1.04, 0.92, 0.78, 0.62, 0.46];
  for (let i = n - 1; i >= 0; i--) {
    const t = (i + 1) / n;
    const yBot = folTop + span * t;
    const yTop = i === 0 ? folTop : folTop + span * ((i - 0.42) / n);
    const maxHalf = Math.max(3, Math.round(height * (0.055 + 0.225 * Math.pow(t, 1.05)) * wide));
    const th = Math.max(5, yBot - yTop);
    // Nadelbüschel: ruhige Fläche, rechte Seite und Unterseite im Schatten
    for (let y = Math.round(yTop); y <= Math.round(yBot); y++) {
      const k = Math.max(0, Math.min(1, (y - yTop) / th));
      const hw = Math.max(1, Math.round(1.2 + (maxHalf - 1.2) * Math.pow(k, 0.86)));
      const rightShade = x + Math.ceil(hw * 0.34);
      const leftRim = x - hw;
      for (let dx = -hw; dx <= hw; dx++) {
        const ax = Math.abs(dx);
        let c = col;
        if (x + dx >= rightShade) c = dark;
        if (k > 0.86) c = ax > hw * 0.4 || (x + dx + y) % 3 === 0 ? dark : col;
        // feine Nadelstriche (unregelmäßig, kein Raster)
        const hsh = (Math.imul(y + i * 17, 374761393) + Math.imul(dx + 101, 668265263)) >>> 0;
        if (c === col && hsh % 13 === 0) c = dark;
        if (c === col && hsh % 23 === 0) c = hi;
        p.set(x + dx, y, C(c));
      }
      // Lichtkante links (nur an der Außenkante, nicht jede Zeile)
      if ((y + i) % 3 === 0) p.set(leftRim, y, C(hi));
    }
    // Fransen/Spitzen an der Unterkante (Büschel hängen leicht durch)
    const yb = Math.round(yBot);
    for (let dx = -maxHalf + 1; dx <= maxHalf - 1; dx++) {
      if (dx % 3 === 0 && Math.abs(dx) > 1) {
        p.set(x + dx, yb + 1, C(dark));
        if (Math.abs(dx) > maxHalf * 0.6) p.set(x + dx, yb + 2, C(dark));
      }
    }
    // Schneekappe: liegt nur oben auf der Etage (unregelmäßige Klumpen, oben links am dicksten)
    const wgt = snowWeights ? snowWeights[Math.min(snowWeights.length - 1, i)] * (opts.snowAmt || 1) : 0;
    if (wgt > 0.15 && (i < 2 || rnd() > 0.08)) {
      const cover = Math.min(0.94, 0.82 + rnd() * 0.1);
      const halfCap = maxHalf * cover;
      const phase = rnd() * 6.28;
      const gapPhase = rnd() * 6.28;
      // Der obere Teil der Etage wird von der Etage darüber verdeckt: Schnee sitzt auf dem sichtbaren Schulterstück
      const kVis = i === 0 ? 0 : 0.3;
      const capLim = Math.floor(halfCap);
      for (let dx = -capLim; dx <= capLim; dx++) {
        const q = Math.abs(dx) / Math.max(1, halfCap);
        // untere Etagen: Schnee in Klumpen mit Lücken (kein durchgehendes Band)
        if (i >= 3 && Math.sin(dx * 0.17 + gapPhase) < -0.42) continue;
        const edge = Math.pow(1 - q, 0.35);
        const clump = 0.82 + 0.18 * Math.sin(dx * 0.42 + phase);
        let thk = (1.3 + 2.9 * wgt) * edge * clump;
        if (dx < 0) thk += 0.5 * wgt * edge; // Licht von links: links etwas mehr Schnee
        if (dx > halfCap * 0.7) thk *= 0.7;
        thk = Math.round(thk);
        if (thk <= 0) continue;
        const ax = Math.abs(dx);
        const k0 = Math.pow(Math.max(0, ax - 1.2) / Math.max(1, maxHalf - 1.2), 1 / 0.86);
        const ey = Math.round(yTop + (kVis + k0 * (1 - kVis)) * th);
        // leichte Beule nach oben in der Mitte
        if (thk >= 3 && q < 0.5) p.set(x + dx, ey - 1, C(dx <= halfCap * 0.2 ? SN.light : SN.mid));
        for (let j = 0; j < thk; j++) {
          const yy = ey + j;
          let sc;
          if (j === thk - 1) sc = thk >= 3 && dx < halfCap * 0.12 ? SN.deep : SN.shade;
          else if (j === 0) sc = dx <= halfCap * 0.34 ? SN.light : SN.mid;
          else sc = dx < -halfCap * 0.22 ? SN.light : SN.mid;
          p.set(x + dx, yy, C(sc));
        }
        // reine Lichtspitze oben links
        if (thk >= 3 && dx < -halfCap * 0.05 && dx > -halfCap * 0.55 && ((dx + i) & 1) === 0) p.set(x + dx, ey, C(SN.white));
        // Nadelschatten direkt unter der Kappe
        p.set(x + dx, ey + thk, C("#152a2c"));
      }
    }
  }
  // Schneehaube auf der Spitze
  if (snowWeights) {
    E(p, x - 0.5, folTop + 2.2, 4.8, 3, SN.light);
    E(p, x + 1.3, folTop + 3.8, 3.4, 1.9, SN.mid);
    E(p, x, folTop + 4.6, 2.4, 1.1, SN.shade);
    p.set(x - 2, folTop + 1, C(SN.white));
    p.set(x - 1, folTop + 1, C(SN.white));
  }
}

function wildGroundShadow(p, x, y, rx, ry, a = 76) {
  E(p, x + rx * 0.18, y + 1, rx, ry, C("#0f2226", a));
  E(p, x, y, rx * 0.55, Math.max(1.4, ry * 0.48), C("#0b1a1d", Math.min(125, a + 22)));
}

/* Holzpfosten mit pfeilförmigen Brettern (Rückweg-Schild links) */
function wildSignPost(p, x, baseY, dir, topLen = 40) {
  const top = baseY - topLen;
  wildGroundShadow(p, x, baseY + 0.5, 11, 3, 72);
  R(p, x - 3, top, 6, topLen + 1, "#2a1f17");
  R(p, x - 2, top + 1, 4, topLen - 1, "#6b4b33");
  R(p, x - 2, top + 1, 1, topLen - 1, "#93704b");
  R(p, x + 1, top + 1, 1, topLen - 1, "#493323");
  R(p, x - 4, baseY - 2, 2, 3, "#2a1f17");
  R(p, x + 2, baseY - 2, 2, 3, "#2a1f17");
  R(p, x - 4, baseY - 2, 1, 2, "#5a3f2c");
  R(p, x + 2, baseY - 2, 1, 1, "#3f2d20");
  E(p, x, top - 1, 4.6, 2.8, "#edf4f6");
  E(p, x - 0.8, top - 1.7, 2.6, 1.3, "#ffffff");
  S(p, x + 2, top, "#a9c2ce");
  E(p, x - 1.5, baseY + 1, 6.5, 2, "#c6d8e0");
  E(p, x - 2.2, baseY + 0.5, 3.4, 1.1, "#edf4f6");
  const A = "#a27a4c", B = "#af8555", hi = "#d0a572", lo = "#7d5935";
  if (dir === "left") {
    arrowBoard(p, x - 1, top + 13, -1, 0.02, 27, 8, { wood: A, hi, lo });
    arrowBoard(p, x - 1, top + 25, -1, -0.03, 21, 7, { wood: B, hi, lo });
  } else if (dir === "right") {
    arrowBoard(p, x + 1, top + 13, 1, 0.02, 27, 8, { wood: A, hi, lo });
    arrowBoard(p, x + 1, top + 25, 1, -0.03, 21, 7, { wood: B, hi, lo });
  }
}

/* Anschlagbrett mittig (Tier wählen) – 114×46 px Brett, zwei Pfosten, Schneehaube */
function wildNoticeBoard(p, cx, footY) {
  const x0 = cx - 57, y0 = 224;
  wildGroundShadow(p, cx, footY + 2.6, 62, 8, 70);
  for (const px of [cx - 32, cx + 32]) {
    R(p, px - 3, y0 + 44, 6, footY - (y0 + 44), "#2a1f17");
    R(p, px - 2, y0 + 45, 2, footY - (y0 + 45), "#7a5a3d");
    R(p, px - 2, y0 + 45, 1, footY - (y0 + 45), "#96724d");
    R(p, px + 1, y0 + 45, 1, footY - (y0 + 45), "#4a3424");
    R(p, px - 4, footY - 2, 2, 3, "#2a1f17");
    R(p, px + 3, footY - 2, 2, 3, "#2a1f17");
    E(p, px - 1.5, footY + 1, 6.5, 2, "#c6d8e0");
    E(p, px - 2.4, footY + 0.6, 3.2, 1.1, "#edf4f6");
  }
  // Brett mit Rahmen, Lichtkante oben links, Schattenkante unten rechts
  R(p, x0, y0, 114, 46, "#2c2018");
  R(p, x0 + 3, y0 + 3, 108, 40, "#a57c4e");
  R(p, x0 + 3, y0 + 3, 108, 3, "#c79d6c");
  R(p, x0 + 3, y0 + 40, 108, 3, "#7c5b39");
  R(p, x0 + 3, y0 + 3, 2, 40, "#bd9262");
  R(p, x0 + 109, y0 + 3, 2, 40, "#8a6540");
  // Holzmaserung
  for (const [gx, gy, gl] of [[x0 + 10, y0 + 11, 16], [x0 + 78, y0 + 36, 18], [x0 + 56, y0 + 8, 12], [x0 + 14, y0 + 35, 10]]) {
    L(p, gx, gy, gx + gl, gy, "#966f45", 1);
    S(p, gx + 2, gy + 1, "#8a6540");
  }
  // Schatten der Traufe aufs Brett
  R(p, x0 + 3, y0 + 4, 108, 2, C("#2a1d13", 64));
  // Querbalken oben
  R(p, cx - 60, y0 - 7, 120, 7, "#3a2a1c");
  R(p, cx - 59, y0 - 9, 118, 4, "#8b6542");
  R(p, cx - 59, y0 - 9, 118, 1, "#b08658");
  // Schneehaube auf dem Balken (Klumpen mit Lücken)
  for (let k = 0; k < 118; k += 4) {
    if (((k / 4) | 0) % 6 === 3) continue;
    R(p, cx - 57 + k, y0 - 12, 4, 3, k % 8 === 0 ? "#ffffff" : "#e3eef2");
  }
  E(p, cx - 57, y0 - 10, 6, 3, "#edf4f6");
  E(p, cx + 58, y0 - 10, 5, 2.6, "#e3eef2");
  E(p, cx - 28, y0 - 12.5, 8, 1.8, "#ffffff");
  // Notizzettel mit Nadeln
  const notes = [
    [cx - 45, y0 + 11, "#efe2c4", "#c99752"],
    [cx - 17, y0 + 10, "#dfe9d0", "#6f9a58"],
    [cx + 11, y0 + 11, "#f0d7c2", "#b8674e"],
    [cx - 26, y0 + 25, "#dfe0ee", "#6f7cab"],
    [cx + 2, y0 + 25, "#f2e3b6", "#c29a3e"],
  ];
  for (const [nx, ny, col, pin] of notes) {
    R(p, nx, ny, 22, 11, "#5a4430");
    R(p, nx + 1, ny + 1, 20, 9, col);
    L(p, nx + 4, ny + 4, nx + 15, ny + 4, "#7a6650", 1);
    L(p, nx + 4, ny + 7, nx + 12, ny + 7, "#7a6650", 1);
    S(p, nx + 10, ny + 1, pin);
    S(p, nx + 11, ny + 1, pin);
  }
}

/* Run-Schild direkt rechts neben dem Anschlagbrett: Pfosten mit Holzbrett, eingeritzte Pfote + Pfeil nach rechts */
function wildRunSign(p, x, footY) {
  const top = 234;
  wildGroundShadow(p, x, footY + 0.5, 15, 3.8, 74);
  R(p, x - 3, top, 6, footY - top + 1, "#2a1f17");
  R(p, x - 2, top + 1, 2, footY - top - 1, "#7a5a3d");
  R(p, x - 2, top + 1, 1, footY - top - 1, "#94704c");
  R(p, x + 1, top + 1, 1, footY - top - 1, "#4a3424");
  R(p, x - 5, footY - 2, 2, 3, "#2a1f17");
  R(p, x + 4, footY - 2, 2, 3, "#2a1f17");
  E(p, x, top - 1, 4.4, 2.4, "#edf4f6");
  S(p, x - 1.2, top - 1.8, "#ffffff");
  S(p, x + 2, top - 0.6, "#a9c2ce");
  E(p, x - 1.5, footY + 1, 7, 2, "#c6d8e0");
  E(p, x - 2.2, footY + 0.5, 3.4, 1.1, "#edf4f6");
  // Schatten des Bretts auf den Pfosten
  R(p, x + 2, 274, 2, 8, C("#1c1410", 70));
  // Brett 58×30
  const bx = x - 29, by = 244, bw = 58, bh = 30;
  R(p, bx - 2, by - 2, bw + 4, bh + 4, "#2c2018");
  R(p, bx, by, bw, bh, "#b18357");
  R(p, bx, by, bw, 3, "#d0a572");
  R(p, bx, by + bh - 3, bw, 3, "#8a623f");
  R(p, bx, by, 2, bh, "#c79a6a");
  R(p, bx + bw - 2, by, 2, bh, "#8a623f");
  // Maserung + Nägel
  L(p, bx + 6, by + 7, bx + 24, by + 7, "#9a7046", 1);
  L(p, bx + 36, by + 25, bx + 52, by + 25, "#9a7046", 1);
  S(p, bx + 3, by + 3, "#7a5a3d");
  S(p, bx + bw - 4, by + 3, "#7a5a3d");
  S(p, bx + 3, by + bh - 4, "#7a5a3d");
  S(p, bx + bw - 4, by + bh - 4, "#7a5a3d");
  // Eingeritztes Symbol (V-Schnitt: dunkle Kerbe, helle Kante unten rechts)
  const light = "#eccb98", groove = "#5c3f28";
  const paw = (ox, oy, col) => {
    E(p, bx + 10.5 + ox, by + 19 + oy, 2.6, 1.9, C(col));
    E(p, bx + 7 + ox, by + 13 + oy, 1.1, 1.4, C(col));
    E(p, bx + 10.5 + ox, by + 11.4 + oy, 1.1, 1.5, C(col));
    E(p, bx + 14 + ox, by + 12.8 + oy, 1.1, 1.4, C(col));
  };
  const arrow = (ox, oy, col) => {
    R(p, bx + 18 + ox, by + 13 + oy, 20, 4, col);
    polyFill(p, [[bx + 37 + ox, by + 7 + oy], [bx + 52 + ox, by + 15 + oy], [bx + 37 + ox, by + 23 + oy], [bx + 40 + ox, by + 15 + oy]], C(col));
  };
  paw(0.9, 1.2, light);
  arrow(0.9, 1.2, light);
  paw(0, 0, groove);
  arrow(0, 0, groove);
  // Schneehaube auf der Brettkante
  for (let k = 0; k < 60; k += 4) {
    if (((k / 4) | 0) % 5 === 2) continue;
    R(p, bx - 1 + k, by - 4, 4, 3, k % 8 === 0 ? "#ffffff" : "#e6f0f3");
  }
  E(p, bx - 1, by - 3, 5, 2.4, "#edf4f6");
  E(p, bx + 59, by - 3, 4, 2.2, "#d5e4ea");
  E(p, bx + 20, by - 4.6, 7, 1.7, "#ffffff");
}

/* Kleine Laterne am Wegrand mit warmem Schein */
function wildLantern(p, x, footY) {
  const top = footY - 40;
  wildGroundShadow(p, x, footY + 0.5, 9, 2.6, 70);
  E(p, x, top + 4, 22, 16, C("#ffcf6a", 24));
  R(p, x - 2, top + 8, 4, 32, "#2a1f17");
  R(p, x - 1, top + 9, 1, 31, "#6a4d36");
  R(p, x + 1, top + 9, 1, 31, "#3f2d20");
  E(p, x - 1.2, footY + 0.8, 5.6, 1.8, "#c6d8e0");
  E(p, x - 2, footY + 0.3, 2.8, 1, "#edf4f6");
  R(p, x - 3, top + 8, 6, 3, "#2a1f17");
  R(p, x - 6, top + 2, 12, 3, "#2c2118");
  R(p, x - 5, top + 3, 10, 1, "#5a4430");
  R(p, x - 5, top + 5, 10, 9, "#3a2a1c");
  R(p, x - 3, top + 6, 6, 7, "#ffd77a");
  R(p, x - 1, top + 7, 2, 5, "#fff4c4");
  E(p, x - 0.5, top + 1.4, 5.4, 2.2, "#edf4f6");
  E(p, x - 1.6, top + 0.8, 3, 1.1, "#ffffff");
}

function bgWildhub() {
  const p = new Px(W, H);
  const rng = mulberry32(404);
  // Abendhimmel über dem Waldrand (Stimmung und Perspektive bleiben)
  grad(p, 0, 0, W, 214, [0, "#26394f"], [0.34, "#44607a"], [0.6, "#868a9c"], [0.8, "#cf9c8a"], [0.93, "#f0c08c"], [1, "#f7d7a2"]);
  for (let i = 0; i < 30; i++) {
    const x = (rng() * W) | 0, y = (rng() * 72) | 0;
    S(p, x, y, i % 3 === 0 ? "#f3e6c8" : "#c3d2de");
  }
  // tiefstehende Abendsonne
  E(p, 520, 150, 42, 42, C("#f6d59c", 80));
  E(p, 520, 150, 34, 34, "#f6d59c");
  E(p, 520, 150, 23, 23, "#fff0c0");
  // ferne verschneite Hügel
  E(p, 96, 194, 236, 78, "#5f7688"); E(p, 86, 170, 112, 24, "#95aab6");
  E(p, 430, 198, 270, 82, "#546b7e"); E(p, 440, 174, 130, 24, "#8ea3b0");
  E(p, 628, 186, 150, 62, "#657d8e");
  R(p, 0, 196, W, 40, "#546b7e");
  // Wald-Silhouetten am Horizont
  for (let i = 0; i < 17; i++) {
    const x = 14 + i * 39 + ((rng() * 9) | 0);
    const h = 46 + rng() * 36;
    pine(p, x, 212, h, "#2f4a4b", "#223839", "#3b2f2c", null);
  }
  for (let i = 0; i < 110; i++) {
    const x = (rng() * W) | 0, y = 168 + ((rng() * 42) | 0);
    if (rng() < 0.5) S(p, x, y, "#b9cbd2");
  }
  R(p, 0, 209, W, 6, "#3f5b57");
  // verschneite Lichtung mit Wintergrün wie auf dem Hof (Abendlicht)
  grad(p, 0, 214, W, 146, [0, "#67866b"], [0.45, "#58765e"], [0.8, "#4e6c58"], [1, "#47634f"]);
  const wPatch = ["#5f7d63", "#718e72", "#53705a", "#7d9980"];
  for (let i = 0; i < 54; i++) {
    const x = rng() * W, y = 222 + rng() * 128;
    E(p, x, y, 10 + rng() * 24, 3 + rng() * 5, C(wPatch[i % wPatch.length], 58));
  }
  // dunkler Waldboden unter den rechten Rahmen-Tannen (natürlicher Waldrand)
  E(p, 566, 264, 78, 14, C("#2c4847", 110));
  E(p, 620, 276, 44, 16, C("#28423f", 120));
  E(p, 508, 254, 34, 8, C("#355250", 86));
  // Schneeflecken wie auf dem Hof (nicht flächig, Wege/Schilder freihalten)
  for (const [x, y, rx, ry] of [[96, 258, 40, 6], [548, 236, 28, 4.6], [26, 282, 20, 4], [154, 344, 32, 5], [318, 342, 50, 6], [604, 332, 32, 5], [546, 286, 24, 4], [398, 288, 22, 3.6], [250, 262, 22, 3.6], [452, 282, 18, 3.2]]) {
    E(p, x, y, rx, ry, C("#dfe9ec", 210));
    E(p, x - rx * 0.2, y - 1, rx * 0.62, ry * 0.55, C("#f1f7f9", 226));
  }
  for (let i = 0; i < 26; i++) {
    const x = rng() * W, y = 232 + rng() * 118;
    E(p, x, y, 5 + rng() * 10, 1.4 + rng() * 1.6, C("#d5e2e5", 150));
  }
  // Mittelgrund: kleinere Schneetannen (hinter der Lichtung)
  wildSnowPine(p, 128, 247, 76, { col: "#2c4945", dark: "#1c3433", hi: "#3c5f58", seed: 11 });
  wildSnowPine(p, 168, 241, 56, { col: "#31504a", dark: "#203a38", hi: "#42665e", seed: 12, wide: 1.04 });
  wildSnowPine(p, 366, 243, 80, { col: "#2d4b46", dark: "#1d3634", hi: "#3e615a", seed: 13 });
  wildSnowPine(p, 488, 251, 72, { col: "#2b4844", dark: "#1c3432", hi: "#3b5e57", seed: 14 });
  // Rahmen-Tannen mit sichtbarem Kletterstamm (links und rechts)
  wildSnowPine(p, 34, 258, 150, { col: "#2f4d48", dark: "#1e3635", hi: "#42655d", seed: 21, clearTrunk: 54 });
  wildSnowPine(p, 578, 266, 156, { col: "#2e4c48", dark: "#1d3534", hi: "#40645c", seed: 22, clearTrunk: 54 });
  wildSnowPine(p, 624, 252, 102, { col: "#345550", dark: "#213c3a", hi: "#466a62", seed: 23, clearTrunk: 26, wide: 0.96 });
  // Hauptweg: kommt von links, läuft flach vor Feuer und Schildern entlang, endet am rechten Waldrand
  const trailPts = [[0, 312], [56, 319], [118, 324], [176, 326], [236, 326], [296, 324], [352, 320], [404, 316], [448, 315], [478, 314]];
  stampWildTrail(p, trailPts, [10.2, 8.0, 5.2], rng, 84);
  // Wegausläufer in den dunklen Wald (läuft spitz und schmal im Schatten aus)
  for (let k = 0; k <= 44; k++) {
    const t = k / 44;
    const cx = 474 + t * 40;
    const cy = 314 + t * 0.8 - t * t * 1.2;
    const f = 1 - t * 0.9;
    E(p, cx, cy - 0.5, 11.6 * f + 1.2, 7.2 * f + 0.8, C("#dde8ea", 235));
    E(p, cx, cy, 9.6 * f, 6.2 * f, "#756354");
    E(p, cx, cy, 7.6 * f, 4.6 * f, "#a8835f");
    E(p, cx + 0.8 * f, cy, 4.9 * f, 2.8 * f, "#bb946c");
  }
  E(p, 512, 314, 13, 7, C("#243d3b", 110));
  // Fußspuren auf dem Weg (Stiefelabdrücke)
  const trailAt = (t) => {
    const f = t * (trailPts.length - 1);
    const i = Math.min(trailPts.length - 2, Math.floor(f));
    const k = f - i;
    return [trailPts[i][0] + (trailPts[i + 1][0] - trailPts[i][0]) * k, trailPts[i][1] + (trailPts[i + 1][1] - trailPts[i][1]) * k];
  };
  for (let i = 0; i < 16; i++) {
    const [fx, fy] = trailAt(0.05 + i * 0.056);
    const left = i % 2 === 0;
    const px = Math.round(fx + (left ? -3.6 : 3.6));
    const py = Math.round(fy + 2 + (left ? 1.6 : 0));
    E(p, px, py, 2.3, 1.25, C("#6c5a4b", 190));
    E(p, px + 0.6, py + 0.8, 1.5, 0.8, C("#d0b691", 190));
    E(p, px + 1.2, py + 1.6, 1.6, 0.7, C("#e8d9bb", 120));
  }
  // Rückweg-Schild links am Weg (zur Brunnenwiese) + kleine Laterne am Wegrand
  wildSignPost(p, 56, 300, "left");
  wildLantern(p, 116, 309);
  // Anschlagbrett mittig (Tier wählen) und Run-Schild direkt rechts daneben
  wildNoticeBoard(p, 300, 308);
  wildRunSign(p, 424, 300);
  // Lagerfeuer: Steinkreis und gekreuzte Scheite um (236, 297–301); die Flamme läuft live
  E(p, 240, 303, 31, 8.4, C("#142524", 74));
  E(p, 236, 301, 25, 9, "#6f655f");
  E(p, 236, 301, 19, 6, "#59504b");
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * Math.PI * 2;
    const cx = Math.round(236 + Math.cos(a) * 19), cy = Math.round(301 + Math.sin(a) * 6);
    E(p, cx, cy, 3.4, 2.4, i % 2 ? "#8b9097" : "#767c84");
    S(p, cx - 1, cy - 2, "#b6bbc0");
    if (i % 2 === 0) {
      S(p, cx - 1, cy - 2, "#e6eff3");
      S(p, cx, cy - 2, "#c6d8e0");
    }
  }
  L(p, 224, 300, 250, 295, "#4a3324", 4);
  L(p, 224, 296, 250, 300, "#5c412c", 3);
  E(p, 250, 294, 3, 2.4, "#c79a62");
  E(p, 250, 294, 1.4, 1.2, "#7a5434");
  E(p, 236, 298, 8, 3, "#2a211b");
  S(p, 228, 294, "#dfeaee");
  S(p, 246, 293, "#dfeaee");
  // Sitzklotz links neben dem Feuer (Platz fürs Lieblingstier bleibt frei bei x≈166)
  E(p, 198, 306, 20, 4.4, C("#142524", 72));
  R(p, 184, 296, 26, 8, "#4b3727");
  R(p, 184, 295, 26, 3, "#8b6542");
  E(p, 210, 300, 5, 4, "#b98a52");
  E(p, 210, 300, 2.4, 2, "#7a5434");
  E(p, 192, 294, 8, 1.8, "#e6eff3");
  E(p, 189, 293.4, 4, 1, "#ffffff");
  // Scheitstapel zwischen Anschlagbrett und Run-Schild
  E(p, 365, 306, 16, 3.8, C("#0f2226", 70));
  for (const [lx, ly, lw, lh, c1, c2] of [[352, 301, 22, 4.6, "#6b4d33", "#8a6544"], [354, 296, 19, 4.2, "#7a5a3d", "#9a7550"], [356, 292, 16, 3.8, "#86643f", "#a88259"]]) {
    R(p, lx, ly, lw, lh, "#3a2a1c");
    R(p, lx + 1, ly + 1, lw - 2, lh - 2, c1);
    R(p, lx + 1, ly + 1, lw - 2, 1.4, c2);
    E(p, lx + lw - 3, ly + lh / 2, 2.2, lh / 2 - 0.4, "#c79a62");
    E(p, lx + lw - 3, ly + lh / 2, 1.1, lh / 2 - 1.4, "#8a6544");
  }
  E(p, 364, 292, 10, 1.8, "#e6f0f3");
  E(p, 360, 291, 5, 1.1, "#ffffff");
  // Steine mit Schneekappen
  for (const [rx, ry, rw, rh] of [[132, 302, 6, 3.4], [486, 296, 6, 3.2], [554, 322, 6, 3], [86, 333, 5, 2.8]]) {
    rock(p, rx, ry, rw, rh, "#7e858b", "#b3b9bd", "#5d646a");
    E(p, rx - rw * 0.3, ry - rh - 0.6, rw * 0.62, 1.2, "#e6eff3");
    S(p, rx - 2, ry - rh - 1, "#ffffff");
  }
  // Grasbüschel (freie Flächen, nicht auf Weg, Schildern oder Feuerplatz)
  const blocked = [
    [232, 208, 368, 314], [382, 228, 466, 316], [30, 248, 82, 316], [98, 262, 134, 318],
    [138, 284, 186, 314], [176, 282, 266, 314], [342, 286, 384, 312], [462, 284, 504, 310],
    [128, 296, 138, 308], [478, 290, 494, 302], [544, 316, 562, 328],
  ];
  const nearTrail = (x, y) => {
    for (let i = 0; i <= 30; i++) {
      const [tx, ty] = trailAt(i / 30);
      if (Math.abs(tx - x) < 17 && Math.abs(ty - y) < 11) return true;
    }
    return Math.abs(x - 500) < 22 && Math.abs(y - 313) < 9;
  };
  let placed = 0;
  for (let i = 0; i < 320 && placed < 76; i++) {
    const x = Math.round(10 + rng() * (W - 20));
    const y = Math.round(262 + rng() * 92);
    if (nearTrail(x, y)) continue;
    if (blocked.some(([x0, y0, x1, y1]) => x >= x0 && x <= x1 && y >= y0 && y <= y1)) continue;
    if (y > 336 && (x < 132 || x > 594 || (x > 540 && x < 590) || (x > 124 && x < 160))) continue;
    grassTuft(p, x, y, i % 3 === 0 ? "#6d8a72" : i % 3 === 1 ? "#89a28d" : "#5b7863", 2);
    placed++;
  }
  // Vordergrund-Büsche mit Schnee
  snowBush(p, 22, 348, 36, rng);
  snowBush(p, 618, 350, 38, rng);
  snowBush(p, 96, 358, 24, rng);
  snowBush(p, 566, 360, 24, rng);
  snowBush(p, 142, 356, 14, rng);
  snowBush(p, 458, 358, 15, rng);
  return p;
}

/* ============================================================
   Runde 45: Winter-Brunnenwiese & Wildfahrtlichtung – Werkzeuge
   ============================================================ */

function polyFill(p, pts, col) {
  let minY = Infinity, maxY = -Infinity;
  for (const [, y] of pts) { if (y < minY) minY = y; if (y > maxY) maxY = y; }
  const y0 = Math.max(0, Math.floor(minY)), y1 = Math.min(p.h - 1, Math.ceil(maxY));
  for (let y = y0; y <= y1; y++) {
    const yc = y + 0.5;
    const xs = [];
    for (let i = 0; i < pts.length; i++) {
      const a = pts[i], b = pts[(i + 1) % pts.length];
      if ((a[1] <= yc && b[1] > yc) || (b[1] <= yc && a[1] > yc)) {
        xs.push(a[0] + ((yc - a[1]) / (b[1] - a[1])) * (b[0] - a[0]));
      }
    }
    xs.sort((m, n) => m - n);
    for (let k = 0; k + 1 < xs.length; k += 2) {
      const xa = Math.round(xs[k]), xb = Math.round(xs[k + 1]);
      for (let x = xa; x < xb; x++) p.set(x, y, col);
    }
  }
}

function expandPoly(pts, d) {
  let cx = 0, cy = 0;
  for (const [x, y] of pts) { cx += x; cy += y; }
  cx /= pts.length; cy /= pts.length;
  return pts.map(([x, y]) => {
    const ex = x - cx, ey = y - cy, l = Math.hypot(ex, ey) || 1;
    return [x + (ex / l) * d, y + (ey / l) * d];
  });
}

function polyPoint(pts, t) {
  const f = Math.max(0, Math.min(1, t)) * (pts.length - 1);
  const i = Math.min(pts.length - 2, Math.floor(f));
  const k = f - i;
  return [pts[i][0] + (pts[i + 1][0] - pts[i][0]) * k, pts[i][1] + (pts[i + 1][1] - pts[i][1]) * k];
}

/* Pfeilförmig abgeschnittenes Wegweiser-Brett (Skyrim-Stil), Anker = Brettanfang am Pfosten */
function arrowBoard(p, ax, ay, dx, dy, len, hgt, opts = {}) {
  const n = Math.hypot(dx, dy) || 1;
  const ux = dx / n, uy = dy / n;
  const nx = -uy, ny = ux;
  const tip = opts.tip || 7;
  const shaftEnd = len - tip;
  const hh = hgt / 2, hw = hgt * 0.8;
  const P = (along, across) => [ax + ux * along + nx * across, ay + uy * along + ny * across];
  const body = [P(0, -hh), P(shaftEnd, -hh), P(shaftEnd, -hw), P(len, 0), P(shaftEnd, hw), P(shaftEnd, hh), P(0, hh)];
  const outline = "#2c2118";
  const wood = opts.wood || "#a97b4c";
  const woodHi = opts.hi || "#c99d66";
  const woodLo = opts.lo || "#825c38";
  // weicher Wurf-Schatten des Bretts auf der Wiese
  polyFill(p, body.map(([x, y]) => [x + 2.4, y + 3.4]), C("#1f2c1c", 40));
  polyFill(p, expandPoly(body, 1.5), C(outline));
  polyFill(p, body, C(wood));
  // helle Oberkante, dunkle Unterkante (Licht von oben links)
  polyFill(p, [P(1.2, -hh + 0.5), P(shaftEnd - 0.4, -hh + 0.5), P(shaftEnd - 0.4, -hh + 2.3), P(1.2, -hh + 2.3)], C(woodHi));
  polyFill(p, [P(1.2, hh - 2.1), P(shaftEnd - 0.4, hh - 2.1), P(shaftEnd - 0.4, hh - 0.3), P(1.2, hh - 0.3)], C(woodLo));
  // Pfeilspitze: untere Hälfte schattiert
  polyFill(p, [P(shaftEnd, 0.2), P(shaftEnd, hw - 0.6), P(len - 1.2, 0.2)], C(woodLo));
  polyFill(p, [P(shaftEnd, -hw + 0.6), P(shaftEnd, -0.4), P(len - 1.6, -0.4)], C(woodHi));
  // Holzkerben (keine Schrift – Text kommt nur beim Drüberfahren)
  for (const [q, w, th] of [[0.24, 0.7, 0.5], [0.46, 0.55, 0.8], [0.7, 0.7, 0.5]]) {
    const a = shaftEnd * q;
    polyFill(p, [P(a, -hh + 2.4), P(a + w, -hh + 2.4), P(a + w + 1.1 * th, hh - 2.2), P(a + 1.1 * th, hh - 2.2)], C(woodLo));
  }
  // Schneekante auf der oberen Kante
  if (opts.snow !== false) {
    polyFill(p, [P(2.2, -hh - 0.9), P(shaftEnd * 0.74, -hh - 0.9), P(shaftEnd * 0.74, -hh + 0.9), P(2.2, -hh + 0.9)], C("#f3f9fc"));
    polyFill(p, [P(2.2, -hh - 0.9), P(shaftEnd * 0.4, -hh - 0.9), P(shaftEnd * 0.4, -hh - 0.2), P(2.2, -hh - 0.2)], C("#ffffff"));
  }
}

/* Großer Wegweiser-Pfosten mit Schneehaube und Pfeilbrettern */
function winterPost(p, x, baseY, dir) {
  const top = baseY - 40;
  // Bodenschatten (Kontakt + Wurf nach unten rechts)
  E(p, x + 4.5, baseY + 1.6, 9.5, 2.8, C("#22331f", 74));
  E(p, x + 1, baseY + 0.9, 5, 1.8, C("#1c2a1a", 105));
  // Pfosten
  R(p, x - 3, top, 6, 41, "#2f2319");
  R(p, x - 2, top + 1, 4, 39, "#6b4b33");
  R(p, x - 2, top + 1, 1, 39, "#8d6846");
  R(p, x + 1, top + 1, 1, 39, "#4d3626");
  // Wurzelansatz
  R(p, x - 4, baseY - 3, 2, 3, "#2f2319"); R(p, x + 2, baseY - 3, 2, 3, "#2f2319");
  R(p, x - 4, baseY - 2, 1, 2, "#5a3f2c"); R(p, x + 2, baseY - 2, 1, 2, "#3f2d20");
  // Schneehaube
  E(p, x, top - 1, 4.6, 2.8, "#f2f8fb");
  E(p, x - 0.8, top - 1.7, 2.6, 1.3, "#ffffff");
  S(p, x + 2, top, "#d3e3ea");
  const woodA = "#a97b4c", woodB = "#b98a56";
  if (dir === "left") {
    arrowBoard(p, x - 1, top + 13, -1, 0.02, 27, 8, { wood: woodA });
    arrowBoard(p, x - 1, top + 25, -1, -0.03, 20, 7, { wood: woodB });
  } else if (dir === "right") {
    arrowBoard(p, x + 1, top + 13, 1, 0.02, 27, 8, { wood: woodA });
    arrowBoard(p, x + 1, top + 25, 1, -0.03, 20, 7, { wood: woodB });
  } else if (dir === "up") {
    arrowBoard(p, x - 1, top + 9, -0.93, -0.36, 27, 8, { wood: woodA });
    arrowBoard(p, x - 1, top + 21, -0.94, -0.34, 19, 7, { wood: woodB });
  } else {
    arrowBoard(p, x + 1, top + 12, -0.94, 0.34, 25, 8, { wood: woodA });
    arrowBoard(p, x + 1, top + 23, -0.95, 0.31, 18, 6.5, { wood: woodB });
  }
}

/* Schräg gestellte Bank im 2,5D-Parallelblick; Sitzfläche schaut zum Brunnen */
function winterBench(p, cx, cy, dir) {
  // dir = +1: schaut nach rechts (Bank links vom Brunnen), -1: nach links (rechts vom Brunnen)
  const A = dir > 0 ? [cx - 19, cy + 7] : [cx + 19, cy + 7]; // nahes Ende (unten)
  const B = dir > 0 ? [cx + 19, cy - 7] : [cx - 19, cy - 7]; // fernes Ende (oben)
  const D = [8.5 * dir, 4.2]; // Tiefe: Rücken -> Sitzvorderkante
  const top = -13.5;
  // Wurf-Schatten nach unten rechts + Kontakt
  E(p, cx + 6, cy + 10, 25, 5.4, C("#22331f", 66));
  E(p, cx + 3, cy + 8, 19, 3.6, C("#1f2e1c", 72));
  // hintere Beine (dunkler, halb verdeckt)
  const backLeg = (P, off) => {
    R(p, P[0] - 1.5 + off, P[1] - 1, 3, 7.5, "#35261c");
    R(p, P[0] - 1.5 + off, P[1] - 1, 1, 7.5, "#5a4030");
  };
  backLeg(A, 2); backLeg(B, -2);
  // Rückenlehnen-Latten
  const rail = (h0, h1) => {
    const pts = [[A[0], A[1] + h1], [B[0], B[1] + h1], [B[0], B[1] + h0], [A[0], A[1] + h0]];
    polyFill(p, expandPoly(pts, 1.3), C("#2c2118"));
    polyFill(p, pts, C("#7a5638"));
    polyFill(p, [[A[0], A[1] + h1], [B[0], B[1] + h1], [B[0], B[1] + h1 + 1.7], [A[0], A[1] + h1 + 1.7]], C("#a37a52"));
    polyFill(p, [[A[0], A[1] + h0 - 1.4], [B[0], B[1] + h0 - 1.4], [B[0], B[1] + h0], [A[0], A[1] + h0]], C("#5f422d"));
  };
  rail(top + 7, top + 10.5);
  rail(top + 1.5, top + 5.0);
  // Pfosten der Lehne (A = nah, B = fern)
  for (const P of [A, B]) {
    R(p, P[0] - 2, P[1] + top, 4, -top + 2, "#2c2118");
    R(p, P[0] - 1, P[1] + top, 2, -top + 1, "#6b4b33");
    S(p, P[0] - 1, P[1] + top - 1, "#ffffff"); S(p, P[0], P[1] + top - 1, "#f2f8fb"); S(p, P[0] - 1, P[1] + top, "#e3eef4"); S(p, P[0] + 0, P[1] + top, "#e3eef4");
  }
  // Sitzfläche als Parallelogramm
  const seat = [A, B, [B[0] + D[0], B[1] + D[1]], [A[0] + D[0], A[1] + D[1]]];
  polyFill(p, expandPoly(seat, 1.4), C("#2c2118"));
  polyFill(p, seat, C("#8a6442"));
  const seatHi = [[A[0], A[1]], [B[0], B[1]], [B[0] + D[0] * 0.45, B[1] + D[1] * 0.45], [A[0] + D[0] * 0.45, A[1] + D[1] * 0.45]];
  polyFill(p, seatHi, C("#a98058"));
  // Lattenfugen parallel zur Längsachse
  for (const f of [0.38, 0.7]) {
    const X0 = [A[0] + D[0] * f, A[1] + D[1] * f], X1 = [B[0] + D[0] * f, B[1] + D[1] * f];
    L(p, X0[0], X0[1], X1[0], X1[1], "#5f452e", 1);
  }
  // Schattenkante vorn
  polyFill(p, [[A[0] + D[0], A[1] + D[1] - 1.6], [B[0] + D[0], B[1] + D[1] - 1.6], [B[0] + D[0], B[1] + D[1] + 1.2], [A[0] + D[0], A[1] + D[1] + 1.2]], C("#6f4f34"));
  // vordere Beine an den sichtbaren Ecken
  const legAt = (P, drop) => {
    const lx = P[0], ly = P[1];
    R(p, lx - 1.6, ly - 1, 3.4, drop, "#2c2118");
    R(p, lx - 1, ly - 1, 1.6, drop - 1, "#6b4b33");
    R(p, lx - 1, ly - 1, 1, 3, "#8d6846");
  };
  legAt([A[0] + D[0] - 2.4, A[1] + D[1] - 0.5], 8.5);
  legAt([B[0] + D[0] - 0.4, B[1] + D[1] - 0.5], 7.5);
  // Schnee auf der oberen Lehnenlatte (in Stücken) und auf der Sitzfläche
  for (let k = 0; k < 7; k++) {
    if ((k + (dir > 0 ? 0 : 1)) % 4 === 2) continue;
    const f0 = 0.12 + k * 0.105, f1 = Math.min(0.86, f0 + 0.085);
    const a0 = [A[0] + (B[0] - A[0]) * f0, A[1] + (B[1] - A[1]) * f0 + top + 7 - 0.6];
    const a1 = [A[0] + (B[0] - A[0]) * f1, A[1] + (B[1] - A[1]) * f1 + top + 7 - 0.6];
    L(p, a0[0], a0[1], a1[0], a1[1], k % 2 ? "#e3eef4" : "#ffffff", 2);
  }
  E(p, cx + dir * 1.5, cy - 4.2, 7.5, 2.0, C("#e6eff4", 190));
  E(p, cx + dir * 1.5, cy - 4.8, 4.6, 1.1, C("#ffffff", 210));
}

/* Angel-Schild „Under Construction“ am Brunnen */
function fishingSign(p, x, y) {
  // Bodenschatten + Pfosten
  E(p, x + 3.5, y + 1.2, 8, 2.2, C("#22331f", 78));
  E(p, x + 1, y + 0.6, 4.2, 1.5, C("#1c2a1a", 100));
  R(p, x - 2.5, y - 15, 5, 16, "#2f2319");
  R(p, x - 1.5, y - 14, 3, 15, "#6b4b33");
  R(p, x - 1.5, y - 14, 1, 15, "#8d6846");
  // Tafel (leicht schräg), Outline, Fläche und Lichtkante
  const b = [[x - 15, y - 28], [x + 12.5, y - 30.5], [x + 15, y - 15], [x - 12.5, y - 12.5]];
  polyFill(p, expandPoly(b, 1.5), C("#2c2118"));
  polyFill(p, b, C("#c79a63"));
  polyFill(p, [[x - 14, y - 27.2], [x + 11.6, y - 29.5], [x + 12.1, y - 26.1], [x - 13.5, y - 23.8]], C("#dcb27a"));
  polyFill(p, [[x - 12.4, y - 15.2], [x + 14.2, y - 17.6], [x + 14.4, y - 15.6], [x - 12.4, y - 13.2]], C("#a57c4e"));
  // Fisch-Symbol
  const fy = y - 22;
  E(p, x - 8, fy, 4.6, 2.3, "#3d6e86");
  E(p, x - 7.2, fy - 0.4, 2.9, 1.2, "#7fb2c6");
  polyFill(p, [[x - 12, fy], [x - 15.2, fy - 2.3], [x - 15.2, fy + 2.3]], C("#3d6e86"));
  S(p, x - 5.5, fy - 0.8, "#14232b");
  // Baustellen-Schraffur (gelb/dunkel)
  for (let k = 0; k < 5; k++) {
    const tx = x - 1 + k * 2.7;
    L(p, tx, y - 16.5, tx + 3, y - 26, k % 2 ? "#e8b93e" : "#3a3a3a", 2);
  }
  // Schneehaube auf der Tafel
  E(p, x - 1, y - 29.6, 10, 1.8, "#f4f9fc");
  E(p, x - 2.5, y - 29.9, 5.5, 1.0, "#ffffff");
}

/* Schneebedeckter Felsberg oben rechts mit Quellgrotte */
function meadowMountain(p) {
  const ridge = [[526, 164], [538, 152], [546, 143], [554, 135], [562, 125], [568, 115], [576, 105], [582, 95], [589, 85], [595, 73], [601, 61], [608, 54], [613, 58], [618, 68], [624, 78], [630, 84], [635, 82], [640, 90]];
  const topAt = (x) => {
    if (x <= ridge[0][0]) return 200;
    for (let i = 0; i < ridge.length - 1; i++) {
      const a = ridge[i], b = ridge[i + 1];
      if (x >= a[0] && x <= b[0]) return a[1] + ((b[1] - a[1]) * (x - a[0])) / Math.max(1, b[0] - a[0]);
    }
    return 90;
  };
  // Grundmasse mit Licht von links oben
  for (let x = 526; x < W; x++) {
    const top = Math.round(topAt(x));
    for (let y = top; y < 166; y++) {
      const lit = x < 607 ? (x < 566 ? 0.6 : 0.9) : 0.3;
      const col = lit > 0.75 ? "#a6b3bc" : lit > 0.5 ? "#8b9aa5" : "#6f7f8b";
      S(p, x, y, col);
    }
  }
  // dunkle Felsflanken (rechte Schattenseite) und Stufen
  const darkFacets = [
    [[610, 86], [622, 78], [640, 92], [640, 126], [622, 112], [612, 104]],
    [[602, 96], [612, 104], [618, 126], [606, 140], [598, 120]],
    [[584, 100], [596, 108], [592, 128], [580, 120]],
    [[566, 118], [578, 124], [572, 142], [560, 134]],
    [[625, 118], [640, 112], [640, 146], [630, 138]],
    [[552, 148], [566, 136], [572, 148], [560, 158]],
  ];
  darkFacets.forEach((pts, i) => polyFill(p, pts, C(["#667683", "#74848f", "#84939e", "#6c7c89", "#60707d", "#7a8994"][i])));
  // helle Grate (linke Lichtseite)
  for (const pts of [
    [[552, 140], [566, 122], [574, 130], [560, 148]],
    [[578, 104], [590, 88], [598, 96], [586, 114]],
    [[596, 76], [606, 58], [610, 68], [600, 86]],
    [[540, 152], [552, 140], [557, 148], [546, 160]],
  ]) polyFill(p, pts, C("#aab7c0"));
  // Schneerinnen vom Gipfel bergab
  for (const pts of [
    [[606, 62], [610, 64], [604, 104], [600, 100]],
    [[598, 72], [602, 74], [588, 116], [584, 112]],
    [[614, 70], [617, 76], [620, 112], [615, 108]],
    [[588, 92], [591, 94], [572, 134], [568, 130]],
    [[622, 86], [626, 92], [634, 108], [628, 104]],
  ]) polyFill(p, pts, C("#e9f2f7"));
  // Schneekappe oben (Lichtseite heller)
  for (let x = 584; x < 637; x++) {
    const top = Math.round(topAt(x));
    const cap = top + (x < 607 ? 26 - (607 - x) * 0.4 : 16 - (x - 607) * 0.22);
    for (let y = top; y < Math.min(164, cap); y++) {
      S(p, x, y, y < top + 4 ? "#f6fbfd" : x < 607 ? "#e3eef4" : "#cbdae2");
    }
  }
  // Felsstufe und Quellgrotte am Fuß
  E(p, 562, 156, 18, 8, "#5e6e7a");
  E(p, 559, 152, 12, 6.4, "#7d8d98");
  E(p, 556, 149, 7.4, 3.4, "#a4b2bb");
  E(p, 571, 157, 9, 5.8, "#26343d");
  E(p, 571, 158, 6.2, 3.6, "#17232a");
  E(p, 552, 150, 5, 2, "#e9f2f7");
  // Geröll und Schnee am Fuß
  rock(p, 542, 160, 5.2, 2.6, "#7e8c96", "#b3c0c8", "#5f6e79");
  rock(p, 590, 162, 6, 3, "#7e8c96", "#b3c0c8", "#5f6e79");
  rock(p, 534, 163, 4, 2.2, "#7e8c96", "#b3c0c8", "#5f6e79");
  E(p, 553, 161, 10, 2.4, "#e9f2f7");
  E(p, 600, 163, 11, 2.6, "#e9f2f7");
}

/* Großer Apfelbaum (Krone wie bisher, winterlich) mit Wurzeln, Schnee und Schatten */
function bigMeadowTree(p, rng) {
  const bx = 316, by = 207;
  // weicher Wurf-Schatten der Krone nach unten rechts
  E(p, bx + 26, by + 10, 80, 18, C("#263a28", 52));
  E(p, bx + 12, by + 8, 54, 12, C("#263a28", 68));
  // Wurzeln (nach links/rechts auslaufend)
  polyFill(p, [[bx - 8, by - 5], [bx - 32, by + 4], [bx - 26, by + 8], [bx - 4, by + 1]], C("#4c3527"));
  polyFill(p, [[bx + 6, by - 5], [bx + 34, by + 5], [bx + 26, by + 8], [bx + 3, by + 1]], C("#463125"));
  polyFill(p, [[bx - 5, by], [bx - 17, by + 8], [bx - 10, by + 9], [bx - 1, by + 2]], C("#5a4030"));
  polyFill(p, [[bx + 2, by], [bx + 15, by + 8], [bx + 8, by + 9], [bx, by + 2]], C("#5a4030"));
  L(p, bx - 26, by + 5, bx - 32, by + 4, "#7a5a3f", 1);
  L(p, bx + 27, by + 5, bx + 34, by + 5, "#7a5a3f", 1);
  // Stamm mit Lichtkante
  R(p, bx - 8, by - 48, 17, 48, "#4c3527");
  R(p, bx - 7, by - 48, 6, 46, "#7a5a3f");
  R(p, bx - 5, by - 46, 2, 43, "#8d6b4b");
  R(p, bx + 3, by - 48, 5, 47, "#5f4532");
  // Rindenkerben
  for (const [yy, hh] of [[by - 34, 5], [by - 20, 7], [by - 12, 4]]) L(p, bx - 3, yy, bx - 2, yy + hh, "#3f2d20", 1);
  // Starkäste
  L(p, bx - 2, by - 46, bx - 32, by - 68, "#5a4030", 5);
  L(p, bx + 4, by - 46, bx + 32, by - 70, "#5a4030", 5);
  L(p, bx - 26, by - 74, bx - 42, by - 90, "#6b4c35", 3);
  L(p, bx + 26, by - 76, bx + 44, by - 94, "#6b4c35", 3);
  L(p, bx - 4, by - 50, bx - 10, by - 80, "#5a4030", 4);
  L(p, bx + 6, by - 52, bx + 12, by - 84, "#5a4030", 4);
  // Krone in Schichten (Textur wie bisher, leicht winterlicher)
  const crown = [
    [bx + 2, by - 80, 56, 47, "#3d644c"],
    [bx - 38, by - 66, 35, 31, "#365e48"],
    [bx + 38, by - 62, 37, 31, "#456f56"],
    [bx + 2, by - 104, 42, 29, "#4f7b5e"],
    [bx - 24, by - 90, 31, 25, "#5a8868"],
    [bx + 30, by - 92, 32, 23, "#487459"],
    [bx - 8, by - 118, 30, 19, "#5f8f6e"],
    [bx + 22, by - 116, 26, 18, "#517d60"],
    [bx - 46, by - 78, 24, 20, "#42694f"],
    [bx + 48, by - 76, 24, 19, "#3b624b"],
    [bx - 2, by - 56, 44, 26, "#355b46"],
  ];
  for (const [cx, cy, rx, ry, col] of crown) E(p, cx, cy, rx, ry, col);
  // dunkle Kronenunterseite für Volumen
  E(p, bx + 6, by - 46, 38, 14, "#2f5341");
  E(p, bx - 30, by - 54, 20, 10, "#2f5341");
  // Blattflecken (Textur)
  const speckCols = ["#7ba886", "#2f5242", "#5e8f6e", "#6f9d79", "#3a614e", "#86b490", "#33594a", "#79a583"];
  for (let i = 0; i < 110; i++) {
    const a = rng() * Math.PI * 2, d = Math.sqrt(rng()) * 0.92;
    const sx = Math.round(bx + 2 + Math.cos(a) * d * 58);
    const sy = Math.round(by - 84 + Math.sin(a) * d * 42);
    S(p, sx, sy, speckCols[(rng() * speckCols.length) | 0]);
    if (i % 5 === 0) S(p, sx + 1, sy, speckCols[(rng() * speckCols.length) | 0]);
  }
  // Schneehauben nur auf den oberen Kronenbüscheln (dünn, nicht extrem)
  for (const [sx, sy, rx, ry, col] of [
    [300, 71, 11, 2.6, "#eef6fb"], [326, 69, 8, 2.3, "#f4f9fc"], [284, 83, 7, 2.1, "#e6f0f6"],
    [344, 81, 8, 2.1, "#e9f2f7"], [314, 82, 4.5, 1.5, "#edf5fa"], [272, 99, 5, 1.8, "#e6f0f6"],
    [360, 97, 5, 1.7, "#e0ebf2"], [252, 112, 4.5, 1.6, "#e6f0f6"], [378, 110, 4.5, 1.6, "#e0ebf2"],
  ]) E(p, sx, sy, rx, ry, col);
  // Schneehäufchen am Stammfuß
  E(p, bx - 8, by + 3, 16, 4, "#e6eff5");
  E(p, bx - 11, by + 2, 9, 2.4, "#f6fafc");
  E(p, bx + 12, by + 4, 8, 2.2, "#dfeaf1");
}

/* Kleiner winterlicher Laubbaum mit Wurzeln, Schatten und Schneehauch */
function roundTree(p, x, baseY, h, rng, trunk = "#5a4030", far = false) {
  const tw = Math.max(3, Math.round(h * 0.075));
  const th = Math.round(h * 0.42);
  if (!far) {
    E(p, x + h * 0.1, baseY + 1.5, h * 0.26, h * 0.07, C("#263a28", 58));
    E(p, x + 1, baseY + 0.8, h * 0.12, h * 0.035, C("#1f2e1c", 84));
  }
  R(p, x - tw, baseY - th, tw * 2, th, trunk);
  R(p, x - tw, baseY - th, Math.max(1, tw), th, "#7b5a40");
  if (!far) {
    R(p, x - tw - 2, baseY - 2, 2, 3, trunk); R(p, x + tw, baseY - 2, 2, 3, "#463125");
    R(p, x - tw - 1, baseY - 1, 1, 2, "#8a6544");
  }
  const cy = baseY - Math.round(h * 0.62);
  const r = Math.round(h * 0.34);
  E(p, x, cy, r, r * 0.86, "#3f6650");
  E(p, x - r * 0.45, cy + r * 0.18, r * 0.66, r * 0.6, "#365c49");
  E(p, x + r * 0.42, cy + r * 0.22, r * 0.62, r * 0.56, "#4a7359");
  E(p, x - r * 0.2, cy - r * 0.34, r * 0.62, r * 0.5, "#5c886a");
  for (let i = 0; i < 14; i++) {
    const a = rng() * Math.PI * 2, d = rng() * r * 0.85;
    S(p, Math.round(x + Math.cos(a) * d), Math.round(cy + Math.sin(a) * d * 0.8), i % 3 === 0 ? "#7ba88a" : i % 3 === 1 ? "#2f5242" : "#517c60");
  }
  // Schneehauch auf der Krone (dünn, in Stücken)
  for (let i = 0; i < 4; i++) {
    const sx = Math.round(x - r * 0.55 + i * r * 0.34 + rng() * 2);
    const sy = Math.round(cy - r * 0.64 + Math.abs(i - 1.5) * r * 0.13);
    E(p, sx, sy, Math.max(2, r * 0.17), Math.max(1, r * 0.058), i % 2 ? "#e6f0f6" : "#f3f9fc");
  }
  if (!far) {
    E(p, x - 2, baseY + 0.6, tw * 2.4, Math.max(1.4, tw * 0.7), "#e6eff5");
  }
}

/* ============================================================
   Runde 45: Brunnenwiese im Winter (Hof-Palette, Bergbach, Bänke am Brunnen)
   ============================================================ */

function stampMeadowPaths(p, paths, rng, junction) {
  const pos = (pts, t) => polyPoint(pts, t);
  // Erst Grassäume (winterlich), dann Erdkanten, Füllungen und Kern
  for (const pth of paths) {
    const [wo] = pth.w;
    for (let i = 0; i <= 170; i++) { const [x, y] = pos(pth.pts, i / 170); E(p, x, y - 0.5, wo + 2.4, wo * 0.62 + 1.4, "#5f7f5a"); }
  }
  for (const pth of paths) {
    const [wo] = pth.w;
    for (let i = 0; i <= 170; i++) { const [x, y] = pos(pth.pts, i / 170); E(p, x, y, wo, wo * 0.6, "#7a6145"); }
  }
  for (const pth of paths) {
    const [, wi] = pth.w;
    for (let i = 0; i <= 170; i++) { const [x, y] = pos(pth.pts, i / 170); E(p, x, y, wi, wi * 0.58, "#a3855d"); }
  }
  for (const pth of paths) {
    const [, , wc] = pth.w;
    for (let i = 0; i <= 170; i++) { const [x, y] = pos(pth.pts, i / 170); E(p, x + 1, y, wc, wc * 0.56, "#bb9a6e"); }
  }
  if (junction) {
    for (const [jx, jy, k] of junction) {
      E(p, jx, jy, 14 * k, 7.8 * k, "#a3855d");
      E(p, jx + 0.6, jy, 10 * k, 5.4 * k, "#bb9a6e");
      E(p, jx + 1, jy - 1, 4.6 * k, 2 * k, "#cbb083");
    }
  }
  const nearJ = (x, y) => !!junction && junction.some(([jx, jy]) => Math.hypot(x - jx, y - jy) < 24);
  for (const pth of paths) {
    const [, , wc] = pth.w;
    for (let i = 0; i <= 100; i++) {
      const [x, y] = pos(pth.pts, i / 100);
      if (nearJ(x, y)) continue;
      const off = wc * 0.55;
      E(p, x - off, y, 2.1, 1.2, "#cbb083");
      E(p, x + off - 1, y, 2.1, 1.2, "#cbb083");
    }
  }
  for (const pth of paths) {
    const [, , wc] = pth.w;
    for (let i = 0; i < pth.pebbles; i++) {
      const [x, y] = pos(pth.pts, rng());
      if (nearJ(x, y)) continue;
      const px = Math.round(x + (rng() * 2 - 1) * wc * 1.15);
      const py = Math.round(y + (rng() - 0.5) * wc);
      S(p, px, py, "#e2d2b4");
      S(p, px + 1, py + 1, "#94795a");
    }
  }
  for (const pth of paths) {
    const [wo] = pth.w;
    for (let i = 0; i < 16; i++) {
      const [x, y] = pos(pth.pts, rng());
      if (nearJ(x, y)) continue;
      const side = rng() < 0.5 ? -1 : 1;
      // Schneereste am Wegesrand
      if (i % 2 === 0) E(p, x + side * (wo + 1.2 + rng() * 2), y + (rng() - 0.5) * 4, 2.6 + rng() * 3, 1.1 + rng() * 0.7, C("#e6eff4", 205));
      else grassTuft(p, Math.round(x + side * (wo + 2 + rng() * 5)), Math.round(y + (rng() - 0.5) * 4 + 2), i % 2 ? "#5f7f5a" : "#76946c", 2);
    }
  }
}

function bgMeadow() {
  const p = new Px(W, H);
  const rng = mulberry32(4545);

  /* ---------- 1. gedeckter Winterhimmel ---------- */
  grad(p, 0, 0, W, 114, [0, "#7fa1c0"], [0.34, "#98b6cf"], [0.62, "#b9cad8"], [0.84, "#d6d7d4"], [1, "#e8d8c8"]);
  // blasse Wintersonne hinter Dunst
  E(p, 94, 40, 30, 30, C("#f6eedd", 30));
  E(p, 94, 40, 22, 22, C("#f8f1e2", 46));
  E(p, 94, 40, 13, 13, C("#fff7e8", 92));
  // ruhige Wolkenbänder (die ziehenden Wolken zeichnet die Runtime)
  for (const [cx, cy, rx, ry, a] of [[180, 30, 40, 6, 120], [214, 26, 26, 4, 110], [330, 44, 46, 5, 90], [372, 40, 28, 4, 80], [478, 24, 34, 5, 110], [512, 22, 22, 4, 90]]) {
    E(p, cx, cy, rx, ry, C("#f2f6f8", a));
  }

  /* ---------- 2. ferne Hügel (wie Hof, blau & salbeigrün) ---------- */
  const hill1 = (x) => 86 - (10 + Math.sin(x / 74 + 0.4) * 5.4 + Math.sin(x / 31 + 1.9) * 2.4);
  for (let x = 0; x < W; x++) {
    const top = Math.round(hill1(x));
    for (let y = top; y < 118; y++) {
      const d = y - top;
      let col = "#9bb4bd";
      if (d <= 1) col = "#c6d8dc"; else if (d <= 3) col = "#b3c9cf"; else if (d > 10) col = "#8eaab1";
      S(p, x, y, col);
    }
  }
  for (let x = 0; x < W; x += 2) {
    if (Math.sin(x * 0.3) + Math.sin(x * 0.13 + 2) > 0.85) { S(p, x, Math.round(hill1(x)), "#f2f8fb"); S(p, x + 1, Math.round(hill1(x)), "#e5f1f7"); }
  }
  const hill2 = (x) => 101 - (8.2 + Math.sin(x / 98 + 2.6) * 4.6 + Math.sin(x / 41 + 0.7) * 2.0);
  for (let x = 0; x < W; x++) {
    const top = Math.round(hill2(x));
    for (let y = top; y < 120; y++) {
      const d = y - top;
      let col = "#7e9a80";
      if (d <= 1) col = "#a6bfa2"; else if (d <= 3) col = "#90ab8e"; else if (d > 5) col = "#769374";
      S(p, x, y, col);
    }
  }
  for (let x = 1; x < W - 2; x += 2) {
    if (Math.sin(x * 0.22 + 0.9) + Math.sin(x * 0.11 + 1.4) > 0.95) S(p, x, Math.round(hill2(x)), "#f4f9fc");
  }

  /* ---------- 3. Wiese in der Palette des Hofs ---------- */
  R(p, 0, 112, W, 248, "#6c8a62");
  for (let y = 110; y < 126; y++) R(p, 0, y, W, 1, C("#7c987c", Math.round(130 * (1 - (y - 110) / 16))));
  const patchCols = ["#76956a", "#61805a", "#82a078", "#5a7754", "#729068", "#8aa37f"];
  for (let i = 0; i < 78; i++) {
    const x = rng() * W, y = 126 + rng() * 230, rx = 20 + rng() * 50, ry = 8 + rng() * 17;
    E(p, x, y, rx, ry, C(patchCols[(rng() * patchCols.length) | 0], 46));
  }

  /* ---------- 4. Baumreihe am Horizont (mit Schneise für den Nordweg) ---------- */
  for (let i = 0; i < 24; i++) {
    const x = 8 + i * 28 + ((rng() * 8) | 0);
    if (x > 190 && x < 242) continue; // Schneise für den Nordweg
    if (x > 520) continue; // Platz für den Felsberg
    const h = 28 + rng() * 22;
    if (i % 4 === 0) pine(p, x, 122, h, "#3f6154", "#315048", "#4a3528", "#cfdde4");
    else roundTree(p, x, 124, h, rng, "#4c382a", true);
  }
  // dunkle Waldschneise, in der der Nordweg endet
  E(p, 216, 120, 21, 12, "#2f4a3c");
  E(p, 216, 121, 14, 8, "#3b5a48");

  /* ---------- 5. Felsberg mit Quelle oben rechts ---------- */
  meadowMountain(p);
  // kleine Bäume am Bergfuß (rechts vom Bach)
  pine(p, 600, 166, 26, "#3f6154", "#315048", "#4a3528", "#e3eef4");
  roundTree(p, 536, 168, 26, rng, "#4c382a", true);
  E(p, 556, 164, 9, 2.4, "#e9f2f7");

  /* ---------- 6. Wege: lange, flache Hauptstraße + Nord- und Südabzweig ---------- */
  const paths = [
    { pts: [[-12, 292], [40, 294], [95, 291], [150, 288], [205, 286], [250, 287], [300, 291], [345, 296], [390, 299], [438, 297], [482, 291], [525, 286], [568, 285], [608, 288], [652, 287]], w: [9.6, 8.0, 5.4], pebbles: 76 },
    { pts: [[250, 287], [240, 270], [230, 252], [220, 232], [213, 212], [208, 192], [206, 172], [208, 148], [213, 128], [217, 113]], w: [7.8, 6.3, 4.2], pebbles: 28 },
    { pts: [[270, 289], [279, 305], [287, 321], [292, 338], [296, 352], [300, 368]], w: [7.8, 6.3, 4.2], pebbles: 24 },
  ];
  stampMeadowPaths(p, paths, rng, [[254, 287, 1], [268, 288.5, 0.82]]);
  // Waldöffnung über dem Nordweg-Ende: der Weg verschwindet in der Schneise
  E(p, 216, 116, 21, 10.5, "#2f4a3c");
  E(p, 216, 116.5, 13, 6.2, "#3a5847");
  E(p, 217, 119.5, 7, 3.2, "#9c825f");

  const pathDist = (x, y) => {
    let best = 999;
    for (const pth of paths) {
      const pts = pth.pts;
      for (let i = 0; i < pts.length - 1; i++) {
        const a = pts[i], b = pts[i + 1];
        const dx = b[0] - a[0], dy = (b[1] - a[1]) * 1.7;
        const py = y;
        const l2 = dx * dx + dy * dy || 1;
        let t = ((x - a[0]) * dx + (py - a[1]) * dy) / l2;
        t = Math.max(0, Math.min(1, t));
        const d = Math.hypot(x - (a[0] + dx * t), py - (a[1] + dy * t));
        if (d < best) best = d;
      }
    }
    return best;
  };

  /* ---------- 7. Bach vom Berg zur Brunnenmündung ---------- */
  const stream = [[572, 156], [571, 165], [562, 174], [558, 183], [561, 192], [552, 199], [537, 205], [521, 211], [505, 218], [490, 224], [476, 229], [464, 232]];
  const streamCum = [0];
  for (let i = 0; i < stream.length - 1; i++) streamCum.push(streamCum[i] + Math.hypot(stream[i + 1][0] - stream[i][0], stream[i + 1][1] - stream[i][1]));
  const streamTotal = streamCum[streamCum.length - 1];
  const streamAt = (s) => {
    const d = Math.max(0, Math.min(streamTotal, s));
    let i = 0;
    while (i < stream.length - 2 && streamCum[i + 1] < d) i++;
    const a = stream[i], b = stream[i + 1];
    const segLen = Math.max(0.001, streamCum[i + 1] - streamCum[i]);
    const k = Math.max(0, Math.min(1, (d - streamCum[i]) / segLen));
    const tx = (b[0] - a[0]) / segLen, ty = (b[1] - a[1]) / segLen;
    return { x: a[0] + (b[0] - a[0]) * k, y: a[1] + (b[1] - a[1]) * k, tx, ty, t: d / streamTotal };
  };
  const streamW = (t) => 4.0 + 7.6 * Math.pow(t, 0.9);
  // feuchte Uferkante
  for (let s = 0; s <= streamTotal; s += 0.8) {
    const q = streamAt(s), w = streamW(q.t);
    E(p, q.x, q.y + 0.4, w + 3.2, (w + 3.2) * 0.62, "#566a60");
  }
  for (let s = 0; s <= streamTotal; s += 0.8) {
    const q = streamAt(s), w = streamW(q.t);
    E(p, q.x, q.y, w + 1.6, (w + 1.6) * 0.6, C("#dbe7ec", 160));
  }
  // Wasser in Schichten
  for (let s = 0; s <= streamTotal; s += 0.7) {
    const q = streamAt(s), w = streamW(q.t);
    E(p, q.x, q.y, w, w * 0.62, "#3b7c9c");
  }
  for (let s = 0; s <= streamTotal; s += 0.7) {
    const q = streamAt(s), w = streamW(q.t);
    E(p, q.x - 0.3, q.y - 0.5, w * 0.72, w * 0.44, "#4c93b4");
  }
  for (let s = 0; s <= streamTotal; s += 0.7) {
    const q = streamAt(s), w = streamW(q.t);
    E(p, q.x - w * 0.2, q.y - w * 0.24, w * 0.34, w * 0.2, "#77bed7");
  }
  // kleine Becken mit Gischt
  const streamPool = (tx, ty, rx, ry) => {
    E(p, tx, ty + 0.4, rx + 1.8, ry + 1.3, "#566a60");
    E(p, tx, ty, rx, ry, "#3b7c9c");
    E(p, tx, ty - 0.4, rx * 0.76, ry * 0.72, "#4c93b4");
    E(p, tx - 1, ty - 0.7, rx * 0.42, ry * 0.38, "#79c0d8");
    E(p, tx - 1, ty - ry * 0.3, rx * 0.5, 0.9, "#e6f6fa");
    E(p, tx + 1, ty + ry * 0.25, rx * 0.34, 0.8, "#c9eaf3");
  };
  streamPool(557.5, 185.5, 7.4, 4.2);
  streamPool(532, 206.5, 8.4, 4.6);
  // Kaskaden- und Riffelstriche (Gischt, quer zur Fließrichtung)
  for (const t of [0.05, 0.11, 0.18, 0.25, 0.33, 0.4, 0.47, 0.54, 0.64, 0.72, 0.8, 0.88, 0.95]) {
    const q = streamAt(t * streamTotal), w = streamW(q.t);
    const nx = -q.ty, ny = q.tx;
    const hw = w * 0.66;
    L(p, q.x - nx * hw, q.y - ny * hw * 0.62, q.x + nx * hw, q.y + ny * hw * 0.62, "#c9eaf3", 1);
    L(p, q.x - nx * hw * 0.45 + q.tx * 1.0, q.y - ny * hw * 0.28 + q.ty * 1.0, q.x + nx * hw * 0.45 + q.tx * 1.0, q.y + ny * hw * 0.28 + q.ty * 1.0, "#f2fbfd", 1);
  }
  // Steine im und am Bach
  for (const [rx, ry, rw, rh] of [[567, 169, 2.6, 1.6], [552, 177, 2.2, 1.4], [551, 195, 2.8, 1.7], [543, 202, 2.4, 1.4], [512, 214, 2.6, 1.6], [497, 223, 2.3, 1.4], [483, 226, 2.1, 1.3]]) {
    rock(p, rx, ry, rw, rh, "#7e8c96", "#b3c0c8", "#5f6e79");
    E(p, rx - rw * 0.3, ry - rh - 0.4, rw * 0.7, 0.9, "#eef6fb");
  }
  // Kies- und Schotterbank an der Mündung
  for (let i = 0; i < 30; i++) {
    const a = rng() * Math.PI * 2, d = Math.sqrt(rng());
    const px = Math.round(468 + Math.cos(a) * d * 13), py = Math.round(235 + Math.sin(a) * d * 5.4);
    if (py < 234) continue;
    E(p, px, py, 1.7 + rng() * 1.3, 0.9 + rng() * 0.6, i % 3 === 0 ? "#d6cab2" : i % 3 === 1 ? "#a79883" : "#8e8170");
  }
  const streamDist = (x, y) => {
    let best = 999;
    for (let i = 0; i < stream.length - 1; i++) {
      const a = stream[i], b = stream[i + 1];
      const dx = b[0] - a[0], dy = b[1] - a[1];
      const l2 = dx * dx + dy * dy || 1;
      let t = ((x - a[0]) * dx + (y - a[1]) * dy) / l2;
      t = Math.max(0, Math.min(1, t));
      const d = Math.hypot(x - (a[0] + dx * t), y - (a[1] + dy * t));
      if (d < best) best = d;
    }
    return best;
  };

  /* ---------- 8. Großer Baum & linker Baum ---------- */
  bigMeadowTree(p, rng);
  roundTree(p, 64, 232, 126, rng, "#54402e");
  // großer rechter Rahmenbaum am Rand (vor dem Berg)
  pine(p, 630, 250, 96, "#3f6154", "#315048", "#4a3528", "#dbe8ee");

  /* ---------- 9. Brunnen mit Steinkreis, Wasser, Schilf, Seerosen ---------- */
  // Wiesenumrandung
  E(p, 400, 248, 98, 35, C("#5c7d58", 150));
  E(p, 400, 246, 91, 31, "#68885f");
  // weicher Schatten unter dem Ring nach unten rechts
  E(p, 405, 250, 88, 29, C("#22331f", 62));
  // Steinkreis außen
  E(p, 400, 245, 86, 29, "#6c645a");
  E(p, 399, 243, 84, 27, "#998f81");
  // Steine einzeln (mit Lücke für den Einlauf oben rechts)
  for (let i = 0; i < 24; i++) {
    let a = (i / 24) * Math.PI * 2 + 0.08;
    if (a > Math.PI) a -= Math.PI * 2;
    if (a > -0.78 && a < -0.26) continue; // Einlauföffnung
    const sx = 400 + Math.cos(a) * 77, sy = 243 + Math.sin(a) * 24.5;
    const big = i % 2 === 0;
    const rx = big ? 7.6 : 5.8, ry = big ? 4.8 : 3.8;
    E(p, sx + 1.4, sy + 1.5, rx + 0.8, ry + 0.7, C("#2c3d2b", 80));
    E(p, sx, sy, rx + 0.9, ry + 0.9, "#3b4a40");
    E(p, sx, sy, rx, ry, i % 3 === 0 ? "#82888e" : i % 3 === 1 ? "#9aa0a6" : "#8d9298");
    E(p, sx - 1.6, sy - 1.5, rx * 0.64, ry * 0.6, i % 2 ? "#bcc1c5" : "#aeb3b8");
    S(p, sx - 2, sy - 2, "#e2e7ea");
    // Schneehauch auf einigen Steinen oben
    if (i % 3 === 0) { E(p, sx - 1.5, sy - ry - 0.8, rx * 0.5, 1.3, "#eef6fb"); S(p, sx - 2, sy - ry - 1, "#ffffff"); }
  }
  // Innenrand
  E(p, 400, 243, 68, 21, "#75695a");
  E(p, 400, 242, 64, 19, "#8f8577");
  // Wasser (cx 400, cy 242, rx 54, ry 17)
  E(p, 400, 242, 54, 17, "#2c6888");
  E(p, 400, 241.2, 51.5, 15.6, "#3d7d9e");
  E(p, 400, 240.5, 47, 13.6, "#4f97b8");
  E(p, 390, 238.5, 29, 7, "#66afc9");
  E(p, 380, 237, 14, 3, "#8fcbe0");
  for (const [wx, wy, wr] of [[396, 245, 9], [414, 246, 6], [380, 244, 7], [408, 236, 5], [422, 240, 5], [366, 240, 4]]) {
    L(p, wx - wr, wy, wx + wr, wy, "#a9dceb", 1);
  }
  // Seerosenblätter
  for (const [lx, ly] of [[364, 243], [373, 247], [356, 247], [430, 248], [438, 245]]) {
    E(p, lx + 0.8, ly + 0.8, 5.6, 2.3, C("#1e3326", 90));
    E(p, lx, ly, 5.4, 2.2, "#3f7f52");
    E(p, lx - 1, ly - 0.6, 3.4, 1.2, "#5a9c66");
    S(p, lx + 3, ly, "#2f6a46");
  }
  // Schilf am rechten unteren Ufer
  for (let i = 0; i < 7; i++) {
    const rx = 478 + (i % 4) * 3.6 - (i > 3 ? 2 : 0), ry = 258 - (i % 3) * 1.6;
    E(p, rx + 1, ry + 0.5, 3, 1.2, C("#22331f", 80));
    L(p, rx, ry, rx + (i % 2 ? 2.4 : -1.2), ry - 11, i % 2 ? "#4d8a4a" : "#3f7743", 1);
    R(p, rx + (i % 2 ? 1 : -2), ry - 14, 2, 3, "#7a5a3a");
    S(p, rx + (i % 2 ? 1 : -2), ry - 15, "#eef6fb");
  }
  // Trittsteine vom Weg zum Brunnen
  for (const [sx, sy, rx, ry] of [[399, 279, 6.5, 2.2], [388, 287, 5.6, 1.9], [404, 292.5, 5.4, 1.8], [393, 297, 4.8, 1.6]]) {
    E(p, sx + 1, sy + 1.2, rx + 0.8, ry + 0.8, C("#2c3d2b", 70));
    E(p, sx, sy, rx + 0.8, ry + 0.8, "#5e5a54");
    E(p, sx, sy, rx, ry, "#9a948a");
    E(p, sx - 1, sy - 0.7, rx * 0.6, ry * 0.55, "#c2bcb0");
  }
  // Einlauf: Wasser läuft über die Ringlücke in das Becken
  E(p, 465, 231, 8, 4.4, "#3b7c9c");
  E(p, 463, 232, 5.6, 3.0, "#4c93b4");
  E(p, 461, 232.5, 3, 1.6, "#77bed7");
  rock(p, 473, 229, 3.2, 2.0, "#7e8c96", "#b3c0c8", "#5f6e79");
  E(p, 472, 226.6, 2.4, 1.0, "#eef6fb");
  // Einlaufschaum im Becken (dezent, mit Schaumlinie)
  E(p, 460, 235, 8.6, 3.4, "#cdebf2");
  E(p, 456, 236.2, 5.6, 2.2, "#e8f6fa");
  E(p, 451, 237, 3, 1.4, "#ffffff");
  for (const [ax1, ay1, ax2, ay2] of [[450, 234.4, 457, 235.2], [461, 237.4, 467, 236.8], [447, 238.2, 452, 238.8]]) L(p, ax1, ay1, ax2, ay2, "#ffffff", 1);
  for (const [dx2, dy2] of [[462, 231], [468, 233], [452, 233], [456, 240]]) S(p, dx2, dy2, "#ffffff");

  /* ---------- 10. Bänke: schräg, mit Blick zum Brunnen ---------- */
  winterBench(p, 288, 258, 1);
  winterBench(p, 518, 258, -1);

  /* ---------- 11. Wegweiser im Skyrim-Stil (Bretter ohne Text) ---------- */
  winterPost(p, 88, 262, "left");
  winterPost(p, 566, 256, "right");
  winterPost(p, 242, 164, "up");
  winterPost(p, 320, 328, "down");

  /* ---------- 12. Angel-Schild „Under Construction“ am Brunnen ---------- */
  fishingSign(p, 438, 286);

  /* ---------- 13. Schneereste auf der Wiese (locker, wie auf dem Hof) ---------- */
  for (const [x, y, rx, ry] of [[60, 186, 16, 4], [430, 154, 20, 4.5], [518, 168, 13, 3.2], [150, 206, 18, 4], [584, 198, 14, 3.4], [104, 246, 12, 2.8], [354, 324, 22, 4.4], [468, 344, 17, 3.6], [196, 342, 16, 3.4], [600, 336, 13, 3], [334, 176, 12, 2.6], [248, 216, 10, 2.2]]) {
    E(p, x, y, rx, ry, C("#e6eff4", 175));
    E(p, x - rx * 0.2, y - 0.8, rx * 0.6, ry * 0.55, C("#f6fafc", 195));
  }

  /* ---------- 14. Blumen, Gras und Struktur ---------- */
  const flowerCols = [["#fff6e0", "#ffe07a"], ["#ffe27a", "#f0b046"], ["#f6a8c2", "#fff0d0"], ["#a8c8f0", "#ffe07a"]];
  const blocked = (x, y) => {
    if (x > 238 && x < 396 && y > 56 && y < 224) return true;    // großer Baum
    if (x > 20 && x < 108 && y > 130 && y < 240) return true;    // linker Baum
    if (x > 606 && y > 148 && y < 256) return true;              // rechter Rahmenbaum
    if (Math.hypot((x - 400) / 106, (y - 247) / 44) < 1) return true; // Brunnen + Steinkreis
    if (x > 255 && x < 322 && y > 230 && y < 284) return true;   // Bank links
    if (x > 484 && x < 552 && y > 228 && y < 284) return true;   // Bank rechts
    if (x > 58 && x < 100 && y > 218 && y < 270) return true;    // Pfosten West
    if (x > 548 && x < 616 && y > 212 && y < 262) return true;   // Pfosten Ost
    if (x > 210 && x < 256 && y > 100 && y < 172) return true;   // Pfosten Nord
    if (x > 284 && x < 340 && y > 278 && y < 334) return true;   // Pfosten Süd
    if (x > 418 && x < 462 && y > 250 && y < 294) return true;   // Angel-Schild
    if (x > 522 && y < 168) return true;                         // Felsberg
    if (y > 330 && (x < 96 || x > 556)) return true;             // Vordergrundbüsche
    if (pathDist(x, y) < 12) return true;
    if (streamDist(x, y) < 15) return true;
    return false;
  };
  // feine Grashalme & Farbtupfer (Hof-Palette)
  for (let i = 0; i < 560; i++) {
    const x = Math.round(rng() * W), y = Math.round(124 + rng() * 234);
    if (blocked(x, y)) continue;
    if (rng() < 0.55) {
      S(p, x, y, "#5c7a54"); S(p, x + 1, y, "#7c9a6c"); S(p, x, y - 1, "#9bb38a");
    } else {
      S(p, x, y, rng() < 0.5 ? "#b3c79a" : "#4f6d49");
    }
  }
  for (let i = 0; i < 110; i++) {
    const x = Math.round(8 + rng() * (W - 16)), y = Math.round(132 + rng() * 220);
    if (blocked(x, y)) continue;
    const [petal, center] = flowerCols[i % flowerCols.length];
    tinyFlower(p, x, y, petal, center);
    if (i % 4 === 0) tinyFlower(p, x + 4, y + 3, flowerCols[(i + 1) % flowerCols.length][0], "#ffe07a");
  }
  for (let i = 0; i < 84; i++) {
    const x = Math.round(8 + rng() * (W - 16)), y = Math.round(134 + rng() * 220);
    if (blocked(x, y)) continue;
    grassTuft(p, x, y, i % 3 === 0 ? "#5f7f5a" : i % 3 === 1 ? "#76946c" : "#93ac87", 2);
  }

  /* ---------- 15. Vordergrund: winterliche Büsche mit Schneehaube ---------- */
  const fgBush = (x, y, r) => {
    for (let i = 0; i < 8; i++) {
      const a = rng() * Math.PI * 2, d = rng() * r * 0.6;
      E(p, x + Math.cos(a) * d, y + Math.sin(a) * d * 0.55, r * 0.5, r * 0.36, i % 3 === 0 ? "#4e7259" : i % 3 === 1 ? "#3f5f4c" : "#466753");
    }
    for (let i = 0; i < 3; i++) {
      const a = rng() * Math.PI * 2, d = rng() * r * 0.36;
      E(p, x + Math.cos(a) * d - r * 0.12, y + Math.sin(a) * d * 0.4 - r * 0.3, r * 0.36, r * 0.17, i % 2 ? "#e6eff4" : "#f4f9fc");
    }
  };
  fgBush(18, 354, 33); fgBush(62, 366, 21); fgBush(610, 354, 37); fgBush(564, 366, 21);
  for (let i = 0; i < 8; i++) tinyFlower(p, 12 + Math.round(rng() * 70), 340 + Math.round(rng() * 14), i % 2 ? "#fff6e0" : "#ffe27a");
  return p;
}

export const RUN_AREAS = [
  { id: "hain", name: "Brombeerhain", sub: "Dämmergrün", bg: "run-hain.png", ambient: "fireflies" },
  { id: "klamm", name: "Steinbruch-Klamm", sub: "Fels und Erz", bg: "run-klamm.png", ambient: "dust" },
  { id: "forst", name: "Moosforst", sub: "Alter Wald", bg: "run-forst.png", ambient: "spores" },
  { id: "frost", name: "Frostlichtung", sub: "Nachtmarkt", bg: "run-frost.png", ambient: "snow" },
];

export function buildRunArt() {
  const backgrounds = {
    "run-hain.png": bgHain().scaled(2),
    "run-klamm.png": bgKlamm().scaled(2),
    "run-forst.png": bgForst().scaled(2),
    "run-frost.png": bgFrost().scaled(2),
    "wild-bg.png": bgWildhub().scaled(2),
    "meadow-bg.png": bgMeadow().scaled(2),
  };
  const framesPerEnemy = 8;
  const sheet = new Px(CELL_W * framesPerEnemy * ENEMY_DRAWERS.length, CELL_H);
  const enemies = {};
  ENEMY_DRAWERS.forEach(([id, name, draw], idx) => {
    for (let f = 0; f < framesPerEnemy; f++) {
      const cell = newCell();
      draw(cell, f);
      sheet.blit(cell, (idx * framesPerEnemy + f) * CELL_W, 0);
    }
    enemies[id] = { id, name, index: idx, frames: framesPerEnemy };
  });
  const meta = {
    sheet: "run-enemies.png",
    cellW: CELL_W,
    cellH: CELL_H,
    anchorX: Math.round(CELL_W / 2),
    anchorY: CELL_H - 3,
    frames: framesPerEnemy,
    idle: 4,
    attackStart: 4,
    attackCount: 3,
    hurt: 7,
    areas: RUN_AREAS,
    enemies,
  };
  return { backgrounds, sheet, meta };
}
