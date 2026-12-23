// Runde 30: Pixel-Grafiken für den Wildpfad-Run (4 Gebiete, 8 Gegnertypen).
// Alles wird prozedural erzeugt, es gibt keine externen Dateien.
import { Px, C, mulberry32 } from "./pixel-lib.mjs";

const W = 640;
const H = 360;
const CELL_W = 112;
const CELL_H = 104;
const R = (p, x, y, w, h, hex) => p.rect(x, y, w, h, C(hex));
const E = (p, cx, cy, rx, ry, hex) => p.ellipse(cx, cy, rx, ry, C(hex));
const L = (p, x0, y0, x1, y1, hex, th = 1) => p.line(x0, y0, x1, y1, C(hex), th);
const S = (p, x, y, hex) => p.set(x, y, C(hex));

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

function bgWildhub() {
  const p = new Px(W, H);
  const rng = mulberry32(404);
  // Abendhimmel über dem Waldrand
  grad(p, 0, 0, W, 214, [0, "#223348"], [0.34, "#3f586c"], [0.6, "#7d7d8e"], [0.8, "#c99180"], [0.93, "#efbc86"], [1, "#f6d39c"]);
  for (let i = 0; i < 30; i++) {
    const x = (rng() * W) | 0, y = (rng() * 72) | 0;
    S(p, x, y, i % 3 === 0 ? "#f3e6c8" : "#c3d2de");
  }
  for (const [cx, cy, rx, ry, col] of [[108, 78, 56, 8, "#5d6b80"], [172, 88, 44, 6, "#6d7689"], [452, 70, 52, 7, "#636d85"], [396, 92, 36, 5, "#857f92"]]) E(p, cx, cy, rx, ry, col);
  // tiefstehende Abendsonne
  E(p, 520, 150, 40, 40, "#f6d59c");
  E(p, 520, 150, 27, 27, "#fff0c0");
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
  for (let i = 0; i < 150; i++) {
    const x = (rng() * W) | 0, y = 168 + ((rng() * 42) | 0);
    if (rng() < 0.5) S(p, x, y, "#b9cbd2");
  }
  R(p, 0, 209, W, 6, "#3f5b57");
  // verschneite Lichtung
  grad(p, 0, 214, W, 146, [0, "#8ea19b"], [0.45, "#a8b9b4"], [0.8, "#c2cfcc"], [1, "#cfdad8"]);
  for (let i = 0; i < 46; i++) {
    const x = rng() * W, y = 224 + rng() * 124;
    E(p, x, y, 10 + rng() * 24, 3 + rng() * 5, i % 3 === 0 ? "#7f9387" : i % 3 === 1 ? "#92a69a" : "#74897e");
  }
  for (const [x, y, rx, ry] of [[74, 248, 52, 9], [322, 236, 64, 8], [548, 242, 48, 7], [188, 330, 74, 9], [456, 338, 86, 10], [606, 328, 46, 8], [30, 312, 34, 8]]) {
    E(p, x, y, rx, ry, "#dde8ea");
    E(p, x - rx * 0.2, y - 1, rx * 0.62, ry * 0.55, "#eef4f6");
  }
  // dunkler Waldboden hinter dem Pfadeingang
  E(p, 440, 206, 66, 17, "#3a5550");
  E(p, 440, 200, 48, 12, "#2e4644");
  // große verschneite Tannen als Rahmen
  pine(p, 34, 258, 150, "#2f4d48", "#223b38", "#3a2c28", "#cfdde2");
  pine(p, 394, 246, 114, "#33524c", "#243e3b", "#3a2c28", "#cfdde2");
  pine(p, 578, 266, 156, "#2e4c48", "#213a38", "#392b28", "#cfdde2");
  pine(p, 624, 252, 104, "#355550", "#27423f", "#392b28", "#cfdde2");
  // Wege: vom Hof rechts herein, zur Lichtung links und in den Wald hinein
  stampWildTrail(p, [[474, 264], [508, 274], [548, 286], [592, 297], [646, 305]], [11, 8.6, 5.4], rng, 46);
  stampWildTrail(p, [[474, 264], [438, 278], [398, 290], [352, 299], [306, 303], [258, 305], [206, 303], [150, 296], [106, 288]], [10.5, 8.2, 5.2], rng, 70);
  stampWildTrail(p, [[474, 268], [466, 252], [456, 236], [444, 218], [430, 200], [416, 186]], [9.5, 7.5, 4.6], rng, 26);
  // Pfadeingang (Tor in den Wildpfad)
  const gx1 = 438, gx2 = 494, gtop = 226, gbase = 278;
  R(p, gx1, gtop, 8, gbase - gtop, "#4f3b2a"); R(p, gx1 + 1, gtop, 3, gbase - gtop, "#7a5a3d");
  R(p, gx2, gtop, 8, gbase - gtop, "#4f3b2a"); R(p, gx2 + 1, gtop, 3, gbase - gtop, "#7a5a3d");
  E(p, gx1 + 4, gbase, 11, 3, "#3a2f2b"); E(p, gx2 + 4, gbase, 11, 3, "#3a2f2b");
  R(p, gx1 - 8, gtop - 10, gx2 - gx1 + 24, 14, "#4b3727");
  R(p, gx1 - 7, gtop - 9, gx2 - gx1 + 22, 9, "#8b6542");
  R(p, gx1 - 7, gtop - 9, gx2 - gx1 + 22, 2, "#ab8259");
  for (let k = 0; k < 14; k++) S(p, gx1 + 8 + k * 9, gtop - 5 - (k % 2), "#6d4f36");
  for (let k = 0; k < gx2 - gx1 + 14; k += 3) {
    if (((k / 3) | 0) % 4 === 1) continue;
    R(p, gx1 - 4 + k, gtop - 14, 3, 3, k % 6 === 0 ? "#ffffff" : "#e3edf0");
  }
  E(p, gx1 - 7, gtop - 12, 6, 3, "#eef4f6"); E(p, gx2 + 15, gtop - 12, 6, 3, "#eef4f6");
  // hängendes Schild am Tor
  const sx0 = 451, sy0 = gtop + 8, sw = 34, sh = 22;
  L(p, sx0 + 6, sy0, sx0 + 6, sy0 - 8, "#3a2a1c", 1); L(p, sx0 + sw - 6, sy0, sx0 + sw - 6, sy0 - 8, "#3a2a1c", 1);
  R(p, sx0 - 2, sy0 - 2, sw + 4, sh + 4, "#3a2a1c");
  R(p, sx0, sy0, sw, sh, "#b98a52"); R(p, sx0, sy0, sw, 2, "#d5ab78"); R(p, sx0, sy0 + sh - 2, sw, 2, "#8a6540");
  R(p, sx0 + 7, sy0 + 6, 15, 2, "#f4e2b8"); R(p, sx0 + 7, sy0 + 11, 11, 2, "#f4e2b8"); R(p, sx0 + 7, sy0 + 16, 7, 2, "#f4e2b8");
  S(p, sx0 + 24, sy0 + 7, "#f4e2b8"); S(p, sx0 + 23, sy0 + 6, "#f4e2b8"); S(p, sx0 + 23, sy0 + 8, "#f4e2b8"); S(p, sx0 + 22, sy0 + 7, "#f4e2b8");
  R(p, sx0 + 2, sy0 - 4, sw - 4, 2, "#eef4f6");
  // kleine Laternen an den Torpfosten
  for (const lx of [gx1 - 2, gx2 + 8]) {
    R(p, lx - 2, gtop + 2, 4, 7, "#ffd77a"); R(p, lx - 3, gtop + 1, 6, 2, "#3a2a1c"); S(p, lx, gtop + 4, "#fff4c4");
  }
  // Anschlagbrett links (Tier wählen)
  R(p, 64, 274, 6, 30, "#4b3727"); R(p, 65, 274, 2, 30, "#7a5a3d");
  R(p, 148, 274, 6, 30, "#4b3727"); R(p, 149, 274, 2, 30, "#7a5a3d");
  R(p, 52, 238, 114, 46, "#3a2a1c");
  R(p, 55, 241, 108, 40, "#a57c4e"); R(p, 55, 241, 108, 3, "#c79d6c"); R(p, 55, 278, 108, 3, "#7c5b39");
  R(p, 48, 232, 122, 7, "#4b3727"); R(p, 50, 230, 118, 4, "#8b6542");
  for (let k = 0; k < 108; k += 4) { if (((k / 4) | 0) % 5 === 2) continue; R(p, 56 + k, 227, 4, 3, k % 8 === 0 ? "#ffffff" : "#e3edf0"); }
  const notes = [[66, 248, "#efe2c4", "#c99752"], [94, 247, "#dfe9d0", "#6f9a58"], [122, 248, "#f0d7c2", "#b8674e"], [82, 262, "#dfe0ee", "#6f7cab"], [112, 262, "#f2e3b6", "#c29a3e"]];
  for (const [nx, ny, col, pin] of notes) {
    R(p, nx, ny, 22, 11, "#5a4430"); R(p, nx + 1, ny + 1, 20, 9, col);
    L(p, nx + 4, ny + 4, nx + 15, ny + 4, "#7a6650", 1); L(p, nx + 4, ny + 7, nx + 12, ny + 7, "#7a6650", 1);
    S(p, nx + 10, ny + 1, pin); S(p, nx + 11, ny + 1, pin);
  }
  // Lagerfeuer: Steinkreis und gekreuzte Scheite (die Flamme läuft live)
  E(p, 236, 301, 25, 9, "#6f655f");
  E(p, 236, 301, 19, 6, "#59504b");
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * Math.PI * 2;
    const cx = Math.round(236 + Math.cos(a) * 19), cy = Math.round(301 + Math.sin(a) * 6);
    E(p, cx, cy, 3.4, 2.4, i % 2 ? "#8b9097" : "#767c84");
    S(p, cx - 1, cy - 2, "#b6bbc0");
  }
  L(p, 224, 300, 250, 295, "#4a3324", 4);
  L(p, 224, 296, 250, 300, "#5c412c", 3);
  E(p, 250, 294, 3, 2.4, "#c79a62"); E(p, 250, 294, 1.4, 1.2, "#7a5434");
  E(p, 236, 298, 8, 3, "#2a211b");
  // Sitzklotz neben dem Feuer
  R(p, 184, 296, 26, 8, "#4b3727"); R(p, 184, 295, 26, 3, "#8b6542"); E(p, 210, 300, 5, 4, "#b98a52"); E(p, 210, 300, 2.4, 2, "#7a5434");
  // Steine und Gras
  rock(p, 364, 314, 7, 4, "#7e858b", "#b3b9bd", "#5d646a");
  rock(p, 552, 322, 6, 3, "#7e858b", "#b3b9bd", "#5d646a");
  rock(p, 132, 318, 6, 3, "#7e858b", "#b3b9bd", "#5d646a");
  for (let i = 0; i < 48; i++) {
    const x = Math.round(12 + rng() * (W - 24));
    const y = Math.round(312 + rng() * 42);
    if (x > 60 && x < 590 && rng() < 0.7) grassTuft(p, x, y, i % 2 ? "#6f8676" : "#8ba091", 2);
  }
  // Vordergrund-Büsche mit Schnee
  snowBush(p, 22, 348, 36, rng);
  snowBush(p, 618, 350, 38, rng);
  snowBush(p, 96, 358, 24, rng);
  snowBush(p, 566, 360, 24, rng);
  return p;
}

/* ============================================================
   Runde 41: Brunnenwiese – große Y-Kreuzung mit Brunnen, Fröschen und Apfelbaum
   ============================================================ */

function stampMeadowPaths(p, paths, rng, junction) {
  const pos = (pts, t) => {
    const f = t * (pts.length - 1);
    const seg = Math.min(pts.length - 2, Math.floor(f));
    const lt = f - seg;
    const a = pts[seg], b = pts[seg + 1];
    return [a[0] + (b[0] - a[0]) * lt, a[1] + (b[1] - a[1]) * lt];
  };
  // Alle vier Arme zusammen als EINE Wegefläche anlegen: erst Grassäume,
  // dann Erdkanten, dann Füllungen. So läuft die Kreuzung nahtlos ineinander.
  for (const pth of paths) {
    const [wo] = pth.w;
    for (let i = 0; i <= 150; i++) { const [x, y] = pos(pth.pts, i / 150); E(p, x, y - 0.5, wo + 2.4, wo * 0.62 + 1.4, "#5c8d46"); }
  }
  for (const pth of paths) {
    const [wo] = pth.w;
    for (let i = 0; i <= 150; i++) { const [x, y] = pos(pth.pts, i / 150); E(p, x, y, wo, wo * 0.6, "#7a6145"); }
  }
  for (const pth of paths) {
    const [, wi] = pth.w;
    for (let i = 0; i <= 150; i++) { const [x, y] = pos(pth.pts, i / 150); E(p, x, y, wi, wi * 0.58, "#a3855d"); }
  }
  for (const pth of paths) {
    const [, , wc] = pth.w;
    for (let i = 0; i <= 150; i++) { const [x, y] = pos(pth.pts, i / 150); E(p, x + 1, y, wc, wc * 0.56, "#bb9a6e"); }
  }
  // Kreuzungsmitte zusammenziehen, damit keine einzelnen Bänder überstehen
  if (junction) {
    const [jx, jy] = junction;
    E(p, jx, jy, 15, 8.4, "#a3855d");
    E(p, jx + 0.6, jy, 10.5, 5.8, "#bb9a6e");
    E(p, jx + 1, jy - 1, 5, 2.2, "#cbb083");
  }
  const nearJ = (x, y) => junction && Math.hypot(x - junction[0], y - junction[1]) < 26;
  for (const pth of paths) {
    const [, , wc] = pth.w;
    for (let i = 0; i <= 80; i++) {
      const [x, y] = pos(pth.pts, i / 80);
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
    for (let i = 0; i < 14; i++) {
      const [x, y] = pos(pth.pts, rng());
      if (nearJ(x, y)) continue;
      const side = rng() < 0.5 ? -1 : 1;
      grassTuft(p, Math.round(x + side * (wo + 2 + rng() * 5)), Math.round(y + (rng() - 0.5) * 4 + 2), i % 2 ? "#5c8f46" : "#6da152", 2);
    }
  }
}

function roundTree(p, x, baseY, h, rng, trunk = "#5a4030") {
  const tw = Math.max(3, Math.round(h * 0.075));
  const th = Math.round(h * 0.42);
  R(p, x - tw, baseY - th, tw * 2, th, trunk);
  R(p, x - tw, baseY - th, Math.max(1, tw), th, "#7b5a40");
  const cy = baseY - Math.round(h * 0.62);
  const r = Math.round(h * 0.34);
  E(p, x, cy, r, r * 0.86, "#3f6d44");
  E(p, x - r * 0.45, cy + r * 0.18, r * 0.66, r * 0.6, "#35603c");
  E(p, x + r * 0.42, cy + r * 0.22, r * 0.62, r * 0.56, "#4a7b4b");
  E(p, x - r * 0.2, cy - r * 0.34, r * 0.62, r * 0.5, "#5c9155");
  for (let i = 0; i < 14; i++) {
    const a = rng() * Math.PI * 2, d = rng() * r * 0.85;
    S(p, Math.round(x + Math.cos(a) * d), Math.round(cy + Math.sin(a) * d * 0.8), i % 3 === 0 ? "#76a862" : i % 3 === 1 ? "#2f5638" : "#4c7f4d");
  }
}

function bgMeadow() {
  const p = new Px(W, H);
  const rng = mulberry32(4141);
  // warmer Nachmittagshimmel
  grad(p, 0, 0, W, 116, [0, "#6fa9d2"], [0.42, "#a8d2e2"], [0.78, "#e6e6c2"], [1, "#f6e2ae"]);
  E(p, 86, 42, 22, 22, "#fbe9b4");
  E(p, 86, 42, 15, 15, "#fff6d6");
  for (const [cx, cy, rx, ry, col] of [[190, 32, 34, 6, "#e3eef2"], [220, 28, 24, 5, "#f2f7f6"], [396, 44, 40, 6, "#dcebf0"], [436, 40, 26, 5, "#f3f7f4"], [548, 26, 30, 5, "#e8f1f2"]]) E(p, cx, cy, rx, ry, col);
  // ferne Hügel und Wald
  E(p, 130, 112, 190, 42, "#8eb1a4");
  E(p, 480, 114, 230, 46, "#84a89c");
  R(p, 0, 112, W, 24, "#7ea694");
  for (let i = 0; i < 22; i++) {
    const x = 10 + i * 30 + ((rng() * 10) | 0);
    const h = 30 + rng() * 26;
    if (i % 4 === 0) pine(p, x, 126, h, "#3d6a4d", "#2f5740", "#4a3528", null);
    else roundTree(p, x, 128, h, rng, "#4c382a");
  }
  // sonnige Lichtung
  grad(p, 0, 122, W, 238, [0, "#a5cf74"], [0.35, "#8fbf62"], [0.75, "#77ac53"], [1, "#629a47"]);
  for (let i = 0; i < 34; i++) {
    const x = rng() * W, y = 136 + rng() * 208;
    const rx = 14 + rng() * 34, ry = 3.5 + rng() * 6;
    E(p, x, y, rx, ry, i % 4 === 0 ? "#b7dc88" : i % 4 === 1 ? "#9dcb70" : i % 4 === 2 ? "#84b65c" : "#6fa550");
  }
  for (let i = 0; i < 3; i++) E(p, 150 + i * 34, 176 + i * 26, 70, 9, "#b9dc8a");
  // Bach von rechts oben in den Brunnen
  const stream = [[634, 112], [612, 128], [590, 146], [570, 166], [552, 186], [534, 204], [514, 218], [494, 228], [474, 236]];
  for (let i = 0; i < stream.length - 1; i++) { const a = stream[i], b = stream[i + 1]; L(p, a[0], a[1], b[0], b[1], "#5a8a48", 12 - i * 0.4); }
  for (let i = 0; i < stream.length - 1; i++) { const a = stream[i], b = stream[i + 1]; L(p, a[0], a[1], b[0], b[1], "#4b94b5", 8 - i * 0.3); }
  for (let i = 0; i < stream.length - 1; i++) { const a = stream[i], b = stream[i + 1]; L(p, a[0] - 1, a[1] - 1, b[0] - 1, b[1] - 1, "#7cc3dc", 3); }
  for (let i = 0; i < stream.length - 1; i++) { const a = stream[i], b = stream[i + 1]; L(p, a[0] - 2, a[1] - 2, b[0] - 2, b[1] - 2, "#c4ebf4", 1); }
  for (const [sx, sy] of [[604, 140], [584, 158], [562, 178], [544, 198], [522, 214], [500, 228], [482, 240]]) rock(p, sx, sy, 3.2, 2, "#8a8f96", "#bcc1c5", "#666b72");
  // Pfade: von links (Hof) zur Kreuzung, dann Y nach oben, unten und rechts
  const paths = [
    { pts: [[-10, 238], [52, 240], [112, 239], [166, 237], [214, 236]], w: [10.5, 8.6, 5.8], pebbles: 40 },
    { pts: [[214, 236], [203, 214], [197, 190], [198, 164], [202, 140], [205, 120]], w: [8.6, 7, 4.8], pebbles: 30 },
    { pts: [[214, 236], [211, 260], [202, 286], [190, 314], [178, 340], [170, 366]], w: [8.6, 7, 4.8], pebbles: 30 },
    { pts: [[214, 236], [244, 250], [278, 268], [316, 286], [362, 300], [414, 310], [470, 314], [524, 308], [574, 298], [616, 292], [650, 290]], w: [10, 8.2, 5.4], pebbles: 70 },
  ];
  stampMeadowPaths(p, paths, rng, [214, 236]);
  const pathDist = (x, y) => {
    let best = 999;
    for (const pth of paths) {
      const pts = pth.pts;
      for (let i = 0; i < pts.length - 1; i++) {
        const a = pts[i], b = pts[i + 1];
        const dx = b[0] - a[0], dy = (b[1] - a[1]) * 1.7;
        const py = a[1] + (y - a[1]) / 1.7;
        const l2 = dx * dx + dy * dy || 1;
        let t = ((x - a[0]) * dx + (py - a[1]) * dy) / l2;
        t = Math.max(0, Math.min(1, t));
        const d = Math.hypot(x - (a[0] + dx * t), y - (a[1] + dy * t / 1.7));
        if (d < best) best = d;
      }
    }
    return best;
  };
  // Wiesenumrandung des Brunnenbeckens
  E(p, 400, 248, 92, 36, "#6b9c4f");
  E(p, 400, 246, 84, 31, "#7fae5c");
  // Steinkreis um den Brunnen (flache Steine im Kreis)
  for (let i = 0; i < 20; i++) {
    const a = (i / 20) * Math.PI * 2 + 0.12;
    const sx = Math.round(400 + Math.cos(a) * 84), sy = Math.round(251 + Math.sin(a) * 30);
    const big = i % 3 === 0;
    rock(p, sx, sy, big ? 5 : 3.6, big ? 2.8 : 2.1, i % 2 ? "#8b9097" : "#9aa0a6", "#c2c7cb", "#666b72");
  }
  // Brunnenbecken mit Steinring
  E(p, 400, 245, 71, 25, "#6d5f47");
  E(p, 400, 243, 68, 23, "#8f8577");
  for (let i = 0; i < 26; i++) {
    const a = (i / 26) * Math.PI * 2;
    if (Math.cos(a) > 0.86) continue; // Öffnung für den Bach
    const sx = Math.round(400 + Math.cos(a) * 62), sy = Math.round(241 + Math.sin(a) * 20);
    const big = i % 2 === 0;
    E(p, sx, sy, big ? 7.4 : 5.6, big ? 4.6 : 3.6, i % 3 === 0 ? "#80858c" : i % 3 === 1 ? "#9aa0a6" : "#8d9298");
    E(p, sx - 1.5, sy - 1.4, big ? 5 : 3.8, big ? 2.6 : 2, i % 2 ? "#bcc1c5" : "#aeb3b8");
    S(p, sx - 2, sy - 2, "#e2e7ea");
  }
  // Wasser im Brunnen
  E(p, 400, 240, 50, 15, "#2f7293");
  E(p, 400, 239, 47, 13.4, "#4488aa");
  E(p, 398, 238, 41, 11, "#57a1c2");
  E(p, 388, 236, 23, 5, "#77bdd6");
  E(p, 376, 235, 10, 2.4, "#a9dceb");
  for (const [wx, wy, wr] of [[402, 240, 8], [418, 243, 5], [386, 243, 6], [408, 235, 4]]) L(p, wx - wr, wy, wx + wr, wy, "#9bd3e4", 1);
  // Einlaufschaum am Bachmund
  E(p, 460, 238, 9, 5, "#dff2f6");
  E(p, 464, 238, 5, 3.4, "#bfe6ef");
  E(p, 455, 240, 4, 2.4, "#ffffff");
  // Seerosenblätter
  for (const [lx, ly] of [[366, 240], [374, 246], [356, 246], [430, 247]]) {
    E(p, lx, ly, 5.4, 2.2, "#3f7f52");
    E(p, lx - 1, ly - 0.6, 3.4, 1.2, "#5a9c66");
    S(p, lx + 3, ly, "#2f6a46");
  }
  // Schilf am rechten Ufer
  for (let i = 0; i < 7; i++) {
    const rx = 470 + (i % 4) * 4 - (i > 3 ? 2 : 0), ry = 247 - (i % 3) * 2;
    L(p, rx, ry, rx + (i % 2 ? 2 : -1), ry - 11, i % 2 ? "#4d8a4a" : "#3f7743", 1);
    R(p, rx + (i % 2 ? 1 : -2), ry - 14, 2, 3, "#7a5a3a");
  }
  // Apfelbaum (trägt gerade keine Früchte): Stamm, Äste, volle grüne Krone
  R(p, 310, 164, 16, 48, "#5a4030");
  R(p, 310, 164, 5, 48, "#80603f");
  R(p, 304, 202, 28, 8, "#5a4030");
  E(p, 318, 208, 22, 5, "#4f7f45");
  L(p, 316, 178, 288, 152, "#5a4030", 5);
  L(p, 322, 176, 348, 150, "#5a4030", 5);
  L(p, 300, 150, 284, 132, "#6b4c35", 3);
  L(p, 340, 148, 358, 128, "#6b4c35", 3);
  L(p, 282, 131, 272, 122, "#6b4c35", 2);
  L(p, 360, 127, 372, 119, "#6b4c35", 2);
  for (const [cx, cy, rx, ry, col] of [
    [318, 126, 54, 46, "#3f7045"],
    [282, 140, 34, 30, "#376540"],
    [352, 144, 36, 30, "#467a4a"],
    [318, 100, 40, 28, "#4f8a52"],
    [294, 114, 30, 24, "#5b9658"],
    [342, 112, 30, 22, "#548c54"],
    [318, 140, 34, 26, "#467a4a"],
  ]) E(p, cx, cy, rx, ry, col);
  // Blattwerk-Details, Licht oben links (keine Äpfel)
  for (let i = 0; i < 170; i++) {
    const a = rng() * Math.PI * 2, d = Math.sqrt(rng());
    const bx = Math.round(320 + Math.cos(a) * d * 58), by = Math.round(126 + Math.sin(a) * d * 46);
    if (bx < 256 || bx > 384 || by < 74 || by > 176) continue;
    const hh = (Math.sin(bx * 12.9898 + by * 78.233) * 43758.5453) % 1;
    const col = hh > 0.62 ? "#69a45f" : hh > 0.3 ? "#3a6b41" : hh > 0 ? "#4d8250" : "#7db46a";
    if (hh < -0.4) continue;
    E(p, bx, by, 3.2, 2.2, col);
  }
  for (let i = 0; i < 22; i++) {
    const bx = 286 + rng() * 44, by = 92 + rng() * 26;
    E(p, bx, by, 4, 2.4, i % 2 ? "#86bd72" : "#76ae64");
  }
  for (let i = 0; i < 12; i++) {
    const fx = 268 + rng() * 100, fy = 208 + rng() * 16;
    S(p, Math.round(fx), Math.round(fy), i % 2 ? "#8a9a4a" : "#a7b45a");
    S(p, Math.round(fx) + 1, Math.round(fy), "#6f8340");
  }
  // Bänke: links und rechts vom Brunnen, mit Blick aufs Wasser
  const drawBench = (bx, by, flip) => {
    R(p, bx - 24, by - 18, 48, 4, "#6b4a30");
    R(p, bx - 24, by - 18, 48, 1, "#966e47");
    R(p, bx - 24, by - 11, 48, 4, "#7a5638");
    R(p, bx - 24, by - 11, 48, 1, "#a37a52");
    R(p, bx - 23, by - 20, 4, 16, "#4f3727");
    R(p, bx + 19, by - 20, 4, 16, "#4f3727");
    R(p, bx - 27, by - 5, 54, 5, "#7c5a3b");
    R(p, bx - 27, by - 5, 54, 2, "#a37c53");
    R(p, bx - 27, by, 54, 2, "#4f3727");
    R(p, bx - 25, by + 1, 4, 9, "#4a3324");
    R(p, bx + 21, by + 1, 4, 9, "#4a3324");
    R(p, bx - 25, by + 9, 4, 2, "#2f231a");
    R(p, bx + 21, by + 9, 4, 2, "#2f231a");
    if (flip) { R(p, bx - 29, by - 8, 5, 3, "#8a6542"); R(p, bx + 24, by - 8, 5, 3, "#8a6542"); }
  };
  E(p, 274, 251, 23, 3.4, "#5a8b45");
  drawBench(274, 238, false);
  E(p, 530, 273, 23, 3.4, "#5a8b45");
  drawBench(532, 260, true);
  // Wegweiser an den Ausgängen (jeweils mit Abstand zum Weg)
  signpost(p, 158, 176, "#c9a26b", "#6b4a2f");
  signpost(p, 136, 338, "#c9a26b", "#6b4a2f");
  signpost(p, 590, 284, "#c9a26b", "#6b4a2f");
  signpost(p, 52, 292, "#c9a26b", "#6b4a2f");
  // Nordausgang: dunkle Waldschneise, flankiert von zwei sauberen Bäumen
  E(p, 205, 116, 20, 12, "#2f4f3a");
  E(p, 205, 118, 13, 8, "#3d6047");
  E(p, 205, 122, 8, 4.5, "#a3855d");
  roundTree(p, 164, 130, 54, rng, "#46352a");
  roundTree(p, 238, 130, 34, rng, "#46352a");
  // Walddurchlass unten: Büsche links und rechts vom Pfad
  for (const [x, y, r] of [[96, 346, 22], [128, 356, 16], [216, 346, 22], [242, 358, 28], [272, 352, 15]]) {
    E(p, x, y, r, r * 0.62, "#3d6d44");
    E(p, x - r * 0.3, y - r * 0.3, r * 0.6, r * 0.36, "#52854f");
    E(p, x + r * 0.25, y - r * 0.15, r * 0.45, r * 0.3, "#5e9458");
  }
  // Rahmen-Bäume an den Seiten (rechts unten, damit der Bach frei bleibt)
  roundTree(p, 24, 192, 138, rng, "#54402e");
  pine(p, 644, 272, 100, "#3c6a4c", "#2f5740", "#4a3528", null);
  // Blumenwiese (nicht auf Wegen, am Brunnen, am Bach oder unter dem Baum)
  const flowerCols = [["#fff6e0", "#ffe07a"], ["#ffe27a", "#f0b046"], ["#f6a8c2", "#fff0d0"], ["#a8c8f0", "#ffe07a"]];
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
  const blocked = (x, y) => {
    if (x > 244 && x < 384 && y > 72 && y < 214) return true; // Apfelbaum
    if (Math.hypot((x - 400) / 104, (y - 248) / 42) < 1) return true; // Brunnen + Steinkreis
    if (x > 244 && x < 304 && y > 214 && y < 258) return true; // Bank links
    if (x > 500 && x < 564 && y > 236 && y < 280) return true; // Bank rechts
    if (x > 134 && x < 192 && y > 136 && y < 182) return true; // Wegweiser Nord
    if (x > 112 && x < 172 && y > 298 && y < 342) return true; // Wegweiser Süd
    if (x > 566 && x < 626 && y > 244 && y < 290) return true; // Wegweiser Ost
    if (x > 28 && x < 88 && y > 252 && y < 298) return true; // Wegweiser West
    if (x > 148 && x < 258 && y < 136) return true; // Bäume am Nordausgang
    if (pathDist(x, y) < 13) return true;
    if (streamDist(x, y) < 11) return true;
    if (y > 310 && (x < 148 || (x > 188 && x < 292) || x > 540)) return true; // Büsche unten
    return false;
  };
  for (let i = 0; i < 130; i++) {
    const x = Math.round(8 + rng() * (W - 16)), y = Math.round(128 + rng() * 224);
    if (blocked(x, y)) continue;
    const [petal, center] = flowerCols[i % flowerCols.length];
    tinyFlower(p, x, y, petal, center);
    if (i % 4 === 0) tinyFlower(p, x + 4, y + 3, flowerCols[(i + 1) % flowerCols.length][0], "#ffe07a");
  }
  for (let i = 0; i < 90; i++) {
    const x = Math.round(8 + rng() * (W - 16)), y = Math.round(132 + rng() * 220);
    if (blocked(x, y)) continue;
    grassTuft(p, x, y, i % 3 === 0 ? "#5c8f45" : i % 3 === 1 ? "#72a555" : "#a3cf7a", 2);
  }
  // Vordergrund: Blumen und Blätter an den unteren Ecken
  for (const [x, y, r] of [[16, 358, 32], [44, 368, 22], [612, 358, 40], [574, 368, 22]]) {
    E(p, x, y, r, r * 0.58, "#3b6a43");
    E(p, x - r * 0.28, y - r * 0.26, r * 0.62, r * 0.36, "#4f8550");
    E(p, x + r * 0.2, y - r * 0.2, r * 0.44, r * 0.28, "#5f9959");
    for (let i = 0; i < 4; i++) tinyFlower(p, Math.round(x - r * 0.4 + rng() * r * 0.9), Math.round(y - r * 0.35 + rng() * r * 0.4), i % 2 ? "#fff6e0" : "#ffe27a");
  }
  // Farbtupfer (Schmetterlinge, die live flattern, starten hier)
  for (const [x, y] of [[148, 286], [330, 338], [566, 246]]) {
    S(p, x, y, "#fff0f4"); S(p, x + 1, y - 1, "#ffe27a"); S(p, x - 1, y - 1, "#f6a8c2");
  }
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
