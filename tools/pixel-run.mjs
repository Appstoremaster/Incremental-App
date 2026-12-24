// Runde 30: Pixel-Grafiken für den Wildpfad-Run (4 Gebiete, 8 Gegnertypen).
// Alles wird prozedural erzeugt, es gibt keine externen Dateien.
import { Px, C, mulberry32 } from "./pixel-lib.mjs";
// Runde 52: Wildpfad-Overhaul (Brunnenwiese + Wildfahrtlichtung), umschaltbar über OVERHAUL_WILD
import {
  OVERHAUL_WILD, wildMeadowMountain, wildMeadowStream, wildMeadowHorizonTrees, wildMeadowGround, wildMeadowPathPolish,
  wildMeadowBigTree, wildMeadowLeftTree, wildMeadowFramePine, wildMeadowSnowPatches, wildMeadowFlora, wildMeadowForeBushes,
  wildMeadowWellPolish, wildHubHorizon, wildHubGround, wildHubTrailPolish, wildHubFire, wildHubProps, wildHubFlora, wildHubForeBushes,
} from "./pixel-wild-overhaul.mjs";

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
   Runde 47: Wildpfad-Gebiete – Helfer (Run)
   Licht von oben links, Schatten nach unten rechts, Winterpalette wie Hof.
   ============================================================ */

function runShadow(p, x, y, rx, ry, a = 96) {
  E(p, x, y, rx, ry, C("#0c1b22", a));
}

const RUN_CRYSTAL_PAL = {
  beeren: { light: "#ffe1e6", hi: "#ffb3bd", mid: "#d9576a", dark: "#8f2f45", base: "#3a2a30", glow: "#ff8a9a" },
  erz: { light: "#fffbe6", hi: "#fff0b0", mid: "#e0b050", dark: "#9a6b2c", base: "#3a3630", glow: "#ffd77a" },
  moos: { light: "#eefff0", hi: "#c9f2b8", mid: "#6fbf73", dark: "#2f7a52", base: "#22332c", glow: "#9fe6a0" },
  eis: { light: "#ffffff", hi: "#e6f7ff", mid: "#8fd4f0", dark: "#3f86c4", base: "#22384a", glow: "#bfeaff" },
};

/* Eckiger Kristall-Prisma: linke Fläche hell, Mitte Ton, rechte Fläche dunkel, Lichtkante oben */
function runCrystalSpike(p, px, py, h, w, pal, lean = 0) {
  const half = Math.max(1, Math.floor(w / 2));
  for (let i = 0; i < h; i++) {
    const yy = py - h + 1 + i;
    const cx = px + Math.round(lean * (1 - i / Math.max(1, h - 1)));
    for (let dx = -half; dx <= half; dx++) {
      let col = pal.mid;
      if (dx === -half) col = pal.hi;
      else if (dx === half) col = pal.dark;
      if (dx === -half && i < 2) col = pal.light;
      if (i === 0 && dx <= 0) col = dx < 0 ? pal.light : pal.hi;
      if (i === h - 1) col = dx >= 0 ? pal.base : pal.dark;
      S(p, cx + dx, yy, col);
    }
  }
  S(p, px + Math.round(lean) - half, py - h + 1, pal.light);
}

/* Kleines Kristallnest (Gesamtgröße mit Glow ca. 12 px) */
function runCrystal(p, x, y, kind, seed = 1) {
  const pal = RUN_CRYSTAL_PAL[kind] || RUN_CRYSTAL_PAL.eis;
  E(p, x, y - 3, 10, 9, C(pal.glow, 44));
  E(p, x, y, 7, 2.6, pal.base);
  E(p, x + 3, y + 1, 5.6, 1.8, C("#081018", 150));
  E(p, x - 2, y - 1, 4, 1.2, C("#000000", 70));
  // Hauptkristall + zwei Nebenprismen
  runCrystalSpike(p, x + 3, y, 5, 3, pal, 1);
  runCrystalSpike(p, x - 3, y, 6, 3, pal, -1);
  runCrystalSpike(p, x, y, 9 + (seed % 2), 4, pal, 0);
  S(p, x - 2, y - 5, pal.light);
  S(p, x + 1, y + 2, pal.base);
}

/* Eigener Run-Pfad (Palette frei wählbar, z. B. Schneeweg oder Waldboden) */
function runTrail(p, pts, widths, rng, pal) {
  const pos = (t) => {
    const f = t * (pts.length - 1);
    const seg = Math.min(pts.length - 2, Math.floor(f));
    const lt = f - seg;
    const a = pts[seg], b = pts[seg + 1];
    return [a[0] + (b[0] - a[0]) * lt, a[1] + (b[1] - a[1]) * lt];
  };
  const [wo, wi, wc] = widths;
  for (let i = 0; i <= 150; i++) { const [x, y] = pos(i / 150); E(p, x, y - 0.5, wo + 2.6, wo * 0.62 + 1.2, pal.edge); }
  for (let i = 0; i <= 150; i++) { const [x, y] = pos(i / 150); E(p, x, y, wo, wo * 0.6, pal.outer); }
  for (let i = 0; i <= 150; i++) { const [x, y] = pos(i / 150); E(p, x, y, wi, wi * 0.56, pal.mid); }
  for (let i = 0; i <= 150; i++) { const [x, y] = pos(i / 150); E(p, x + 1, y, wc, wc * 0.52, pal.center); }
  if (pal.ruts) {
    for (let x = 8; x < W - 8; x += 2) {
      let best = 0, bd = 1e9;
      for (let i = 0; i < pts.length - 1; i++) {
        const a = pts[i], b = pts[i + 1];
        if (x >= Math.min(a[0], b[0]) && x <= Math.max(a[0], b[0])) {
          const k = (x - a[0]) / Math.max(1, b[0] - a[0]);
          const yy = a[1] + (b[1] - a[1]) * k;
          if (Math.abs(yy - pts[0][1]) >= 0) { best = yy; bd = 0; }
        }
      }
      if (bd === 0) {
        S(p, x, Math.round(best - wc * 0.42), pal.ruts);
        S(p, x, Math.round(best + wc * 0.42), pal.ruts);
      }
    }
  }
  if (pal.snow) {
    for (let i = 0; i < 46; i++) {
      const [x, y] = pos(rng());
      const side = rng() < 0.5 ? -1 : 1;
      E(p, x + side * (wi + rng() * 2.2), y + (rng() - 0.5) * wi * 0.5, 2, 1.1, pal.snow);
    }
  }
  if (pal.foot) {
    for (let i = 0; i < 14; i++) {
      const [x, y] = pos(0.06 + (i / 14) * 0.88);
      const off = (i % 2 ? 1 : -1) * (2 + rng() * 3);
      E(p, x + off, y + (rng() - 0.5) * 4, 3.2, 1.5, pal.foot);
      E(p, x + off - 1, y - 0.6, 2.2, 0.8, pal.footHi || C("#f4f9fb", 130));
    }
  }
  const pebbles = pal.pebbles || 0;
  for (let i = 0; i < pebbles; i++) {
    const [x, y] = pos(rng());
    const px = Math.round(x + (rng() * 2 - 1) * wc * 1.05);
    const py = Math.round(y + (rng() - 0.5) * wc);
    S(p, px, py, pal.pebbleA || "#d8c9ae");
    S(p, px + 1, py + 1, pal.pebbleB || "#8d7351");
  }
}

/* Kleine ferne Schneetanne: klare Etagen, Schneekappe nur auf der linken Oberseite jeder Etage */
function runFarPine(p, x, baseY, height, col, dark, snow = "#e9f2f6", seed = 1) {
  const rnd = mulberry32(seed * 131 + 7);
  const trunkW = Math.max(2, Math.round(height * 0.06));
  R(p, x - Math.ceil(trunkW / 2), baseY - 4, trunkW, 6, "#24302e");
  E(p, x + Math.round(height * 0.1), baseY + 1, Math.max(7, height * 0.2), Math.max(2.4, height * 0.045), C("#0d1a22", 70));
  const tiers = height >= 56 ? 4 : 3;
  const startY = baseY - height;
  const span = height * 0.86;
  for (let i = tiers - 1; i >= 0; i--) {
    const t = (i + 1) / tiers;
    const yBot = startY + span * t;
    const yTop = i === 0 ? startY : startY + span * ((i - 0.4) / tiers);
    const maxHalf = Math.max(2, Math.round(height * (0.08 + 0.2 * t)));
    const th = Math.max(4, yBot - yTop);
    for (let y = Math.round(yTop); y <= Math.round(yBot); y++) {
      const k = Math.max(0, Math.min(1, (y - yTop) / th));
      const hw = Math.max(1, Math.round(1 + maxHalf * Math.pow(k, 0.9)));
      for (let dx = -hw; dx <= hw; dx++) {
        let c = dx > hw * 0.28 ? dark : col;
        if (k > 0.85) c = dark;
        p.set(x + dx, y, C(c));
      }
      // Schneekappe auf der Oberseite der Etage (links/mittig, nach rechts dünner)
      if (snow) {
        const sk = k / 0.42;
        if (sk < 1) {
          const capHw = Math.max(1, Math.round(hw * (0.9 - sk * 0.55)));
          const capL = -Math.round(hw * 0.92), capR = Math.round(hw * (0.34 - sk * 0.3));
          for (let dx = capL; dx <= capR; dx++) {
            if (dx >= -capHw - hw && dx <= hw) {
              if (k < 0.16 && dx <= capR - 1) p.set(x + dx, y, C(i === 0 ? "#ffffff" : snow));
              else if (dx <= capR && dx >= capL + 1) p.set(x + dx, y, C(k < 0.3 ? snow : "#c3d6de"));
            }
          }
        }
      }
    }
  }
  // Schneehaube auf der Spitze
  if (snow) {
    const tw = Math.max(1, Math.round(height * 0.05));
    for (let yy = 0; yy <= 2; yy++) R(p, x - tw + 1 - yy, Math.round(startY) + yy, tw * 2 + yy * 2, 1, yy === 0 ? "#ffffff" : snow);
  }
}

/* Weiches Polarlicht-Band (Frostlichtung) */
function runAuroraBand(p, y0, amp, phase, colHex, thick, alphaMax) {
  const rgb = hexRgb(colHex);
  for (let x = 110; x <= 630; x++) {
    const edge = Math.min(1, Math.min((x - 110) / 110, (630 - x) / 110));
    const env = edge * edge * (3 - 2 * edge);
    if (env <= 0.01) continue;
    const yc = y0 + Math.sin((x - 110) * 0.011 + phase) * amp + Math.sin((x - 110) * 0.027 + phase * 1.7) * amp * 0.28;
    for (let dy = -thick; dy <= thick; dy++) {
      const vf = 1 - Math.abs(dy) / (thick + 0.5);
      const a = Math.round(alphaMax * env * vf * vf);
      if (a < 3) continue;
      const yy = Math.round(yc + dy);
      if (yy < 0 || yy >= H) continue;
      p.set(x, yy, [rgb[0], rgb[1], rgb[2], a]);
    }
  }
}

/* Schneetanne für frost: nutzt die bewährte Kappen-Optik (wildSnowPine) */

/* ============================================================
   Gebiet 1: Brombeerhain („Dämmergrün“) – Frühwinter-Dämmerung
   ============================================================ */

function bgHain() {
  const p = new Px(W, H);
  const rng = mulberry32(301);
  // Abendhimmel
  grad(p, 0, 0, W, 214, [0, "#2c3c52"], [0.32, "#58637a"], [0.66, "#a8827a"], [0.9, "#e8b98a"], [1, "#f2cf9f"]);
  // blasse Sonne mit weichem, stufenlos auslaufendem Hof (keine harten Ringe)
  for (let r = 68; r >= 26; r -= 2) E(p, 470, 104, r, r, C("#f6d9a6", 2.4));
  E(p, 470, 104, 30, 30, C("#f9e2b8", 10));
  E(p, 470, 104, 24, 24, "#f6d9a6");
  E(p, 470, 104, 16, 16, "#fff0c8");
  // Wolkenbänder
  for (const [cx, cy, rx, ry, c] of [[140, 66, 58, 6, "#6d7890"], [250, 78, 40, 4, "#8e8a9a"], [560, 70, 52, 5, "#b08d90"], [380, 52, 34, 3.5, "#7c8298"]]) {
    E(p, cx, cy, rx, ry, C(c, 150));
  }
  // ferne verschneite Hügel
  E(p, 110, 186, 230, 68, "#4f6272");
  E(p, 96, 168, 120, 22, "#93a8b4");
  E(p, 440, 190, 260, 74, "#4a5c6c");
  E(p, 452, 168, 136, 22, "#9fb3bf");
  E(p, 620, 184, 160, 62, "#55697a");
  // Horizont-Waldlinie (schlichte Silhouetten, keine Schneestreifen)
  for (let i = 0; i < 17; i++) {
    const x = 14 + i * 38 + ((rng() * 9) | 0);
    const h = 40 + rng() * 32;
    pine(p, x, 206, h, "#2d4048", "#22333a", "#2a2a2a");
  }
  // Nebelband am Horizont
  for (let i = 0; i < 7; i++) E(p, 40 + i * 96, 202 + (i % 2) * 4, 78, 9, C("#a9b8bf", 34));
  // Winterwiese in Hof-Farben
  grad(p, 0, 200, W, 160, [0, "#6c8a62"], [0.4, "#5d7c61"], [0.8, "#4f6d5a"], [1, "#48634f"]);
  const wPatch = ["#648467", "#78947a", "#57745d", "#7d9980"];
  for (let i = 0; i < 46; i++) {
    const x = rng() * W, y = 212 + rng() * 138;
    E(p, x, y, 12 + rng() * 24, 3 + rng() * 5, C(wPatch[i % wPatch.length], 62));
  }
  // lockerer Schnee wie auf dem Hof
  for (const [x, y, rx, ry] of [[86, 232, 46, 6], [300, 226, 54, 5.5], [470, 240, 40, 5], [186, 330, 58, 7], [330, 346, 62, 7], [600, 334, 44, 7], [28, 306, 30, 6], [540, 262, 26, 4]]) {
    E(p, x, y, rx, ry, C("#dfe9ec", 200));
    E(p, x - rx * 0.2, y - 1, rx * 0.6, ry * 0.55, C("#f2f8fa", 214));
  }
  for (let i = 0; i < 24; i++) {
    const x = rng() * W, y = 220 + rng() * 130;
    E(p, x, y, 5 + rng() * 10, 1.4 + rng() * 1.5, C("#d5e2e5", 140));
  }
  // vereister Bach links (x 0..140, y≈246)
  for (let x = -4; x <= 142; x++) {
    const cy = 246 + Math.sin(x * 0.05) * 5 + x * 0.02;
    const hw = Math.max(0, Math.min(11, (x + 16) * 0.34)) * (1 - Math.max(0, x - 108) / 46);
    for (let y = Math.round(cy - hw); y <= Math.round(cy + hw); y++) {
      const edge = Math.abs(y - cy) / Math.max(1, hw);
      S(p, x, y, edge > 0.72 ? "#7fa9b8" : (x + y) % 7 === 0 ? "#c9e5ee" : "#a9cbd8");
    }
    if (x % 26 === 8) {
      R(p, x, Math.round(cy - hw - 1), 10, 2, "#e8f3f6");
    }
  }
  E(p, 40, 252, 6, 3, "#dfe9ec"); E(p, 98, 248, 5, 2.5, "#eef6f8");
  // geschwungener, schneebestäubter Erdweg (gedeckte Winterfarben)
  runTrail(p, [[0, 311], [70, 315], [140, 312], [215, 307], [300, 305], [385, 309], [465, 314], [545, 312], [640, 308]], [26, 20, 14], rng, {
    edge: "#dfe9ec", outer: "#77675a", mid: "#8e7b68", center: "#a08c76", snow: "#e6eef0",
    pebbles: 58, pebbleA: "#d8cdbb", pebbleB: "#7c6b58",
    foot: C("#5a4c40", 130), footHi: C("#e9f1f3", 140),
  });
  // alte Eiche rechts (Stamm x=552, Fuß y=300)
  runShadow(p, 566, 304, 46, 9, 78);
  // Wurzeln
  for (const [dx, dy, len] of [[-10, 0, 22], [-8, 2, 16], [10, 0, 20], [8, 2, 14], [-2, 3, 12], [4, 3, 11]]) {
    L(p, 552 + dx, 296 + dy, 552 + dx + (dx < 0 ? -len : len), 302 + dy, "#463322", 3);
    L(p, 552 + dx, 295 + dy, 552 + dx + (dx < 0 ? -len : len) * 0.9, 300 + dy, dx < 0 ? "#6b4f37" : "#392a1d", 1);
  }
  // Stamm (leicht konisch, Rinde)
  for (let y = 118; y <= 301; y++) {
    const k = (y - 118) / 183;
    const hw = Math.round(11 + k * 6);
    for (let dx = -hw; dx <= hw; dx++) {
      let c = "#5a4330";
      if (dx === -hw) c = "#7a5c40";
      else if (dx < -hw + 4) c = "#6a4f38";
      else if (dx > hw - 4) c = "#3c2c1f";
      else if (dx > hw - 1) c = "#2c2017";
      else if ((dx + y) % 9 === 0) c = "#4a3626";
      S(p, 552 + dx, y, c);
    }
  }
  for (const [kx, ky, kw, kc] of [[-4, 160, 2, "#3c2c1f"], [2, 205, 3, "#463322"], [-1, 250, 2, "#3c2c1f"], [4, 136, 2, "#3c2c1f"]]) R(p, 552 + kx, ky, kw, 8, kc);
  // starke Äste
  L(p, 548, 142, 506, 112, "#5a4330", 5); L(p, 549, 140, 508, 111, "#7a5c40", 2);
  L(p, 556, 126, 596, 96, "#5a4330", 4); L(p, 557, 124, 596, 95, "#6a4f38", 1);
  // Krone: geschichtete Blattbüschel mit Schneehauben
  const clumps = [
    [516, 100, 26, 20], [548, 82, 30, 22], [586, 96, 28, 21], [612, 122, 22, 18],
    [530, 132, 28, 20], [566, 124, 30, 22], [598, 150, 24, 18], [548, 160, 30, 20], [580, 172, 24, 16],
    [510, 156, 18, 14], [622, 166, 16, 14],
  ];
  for (const [cx, cy, rx, ry] of clumps) {
    E(p, cx + 3, cy + 3, rx, ry, "#233a30");
    E(p, cx, cy, rx, ry, "#34543c");
    E(p, cx - rx * 0.24, cy - ry * 0.28, rx * 0.62, ry * 0.55, "#44704a");
    E(p, cx - rx * 0.34, cy - ry * 0.4, rx * 0.34, ry * 0.3, "#5a8a58");
  }
  // Schneehauben auf Astoberseiten der Krone
  for (const [cx, cy, rx, ry] of [[512, 86, 15, 4], [548, 68, 19, 4.5], [588, 82, 17, 4], [614, 108, 12, 3.4], [532, 118, 14, 3.4], [568, 108, 15, 3.2], [548, 146, 13, 3], [599, 138, 11, 2.8]]) {
    E(p, cx, cy, rx, ry, "#dbe7ea");
    E(p, cx - rx * 0.22, cy - 1, rx * 0.62, ry * 0.6, "#f3f9fa");
  }
  // ein paar trockene Blätter in der Krone und auf dem Boden
  for (const [lx, ly, c] of [[536, 118, "#b9793e"], [574, 96, "#a3632f"], [602, 140, "#c98a4a"], [560, 152, "#b9793e"]]) {
    R(p, lx, ly, 3, 2, c); S(p, lx + 1, ly + 2, "#7a4a24");
  }
  // Brombeer-Rankbogen links: zwei Pfosten (x=34, 96), Querbalken, echte Ranken
  runShadow(p, 46, 294, 28, 5, 80); runShadow(p, 100, 293, 20, 4, 70);
  for (const px of [34, 96]) {
    R(p, px - 3, 216, 6, 76, "#4b3727");
    R(p, px - 3, 216, 2, 76, "#7a5a3d");
    R(p, px + 1, 216, 2, 76, "#35271c");
    E(p, px, 215, 6, 2.6, "#dfe9ec"); E(p, px - 1, 214, 4, 1.4, "#f4f9fb");
    R(p, px - 4, 291, 8, 3, "#3a2b20");
  }
  // geschwungener Querbalken (Bogen)
  for (let x = 30; x <= 100; x++) {
    const t = (x - 34) / 62;
    const y = Math.round(220 - Math.sin(Math.max(0, Math.min(1, t)) * Math.PI) * 16);
    R(p, x, y, 1, 5, "#4b3727"); S(p, x, y, "#7a5a3d"); S(p, x, y + 4, "#35271c");
    if (x % 9 < 5) S(p, x, y - 1, "#e6eff2");
    if (x % 9 === 3) S(p, x, y - 2, "#f4f9fb");
  }
  // Ranken: geschwungene Stängel mit Blättern, Dornen, Beerentrauben
  const bramStems = [
    [[34, 222], [52, 236], [46, 252], [66, 262], [60, 276], [78, 284]],
    [[96, 222], [80, 230], [86, 244], [70, 250], [76, 264], [58, 274]],
    [[34, 244], [24, 256], [32, 270], [20, 282], [28, 290]],
    [[96, 240], [108, 250], [102, 262], [114, 272], [106, 286]],
  ];
  for (const stem of bramStems) {
    for (let i = 0; i < stem.length - 1; i++) {
      L(p, stem[i][0], stem[i][1], stem[i + 1][0], stem[i + 1][1], "#2f3b2a", 2);
      L(p, stem[i][0], stem[i][1] - 1, stem[i + 1][0], stem[i + 1][1] - 1, "#4a5a3a", 1);
    }
    for (let i = 1; i < stem.length; i++) {
      const [sx, sy] = stem[i];
      const dir = i % 2 ? 1 : -1;
      // Blatt (kleines Dreiblatt)
      E(p, sx + dir * 5, sy - 3, 4, 2.6, i % 3 ? "#3f6b45" : "#5f8f58");
      E(p, sx + dir * 6, sy - 4, 2.4, 1.5, "#7db06f");
      S(p, sx + dir * 8, sy - 3, "#2f5238");
      // Dorn
      L(p, sx, sy, sx - dir * 3, sy - 3, "#8a7a52", 1);
      // Beerentraube
      if (i % 2 === 1) {
        for (const [bx, by, c] of [[sx - dir * 2, sy + 3, "#3a1f3a"], [sx - dir * 5, sy + 4, "#6b2f55"], [sx - dir * 3, sy + 6, "#4a2348"], [sx - dir * 1, sy + 6, "#3a1f3a"]]) {
          E(p, bx, by, 2.1, 2.1, c);
        }
        S(p, sx - dir * 5, sy + 3, "#d9576a"); S(p, sx - dir * 3, sy + 5, "#b0405a");
      }
    }
  }
  // Beerentrauben am Bogen
  for (const [bx, by] of [[48, 229], [82, 227], [62, 218]]) {
    for (const [dx, dy, c] of [[0, 0, "#6b2f55"], [3, 1, "#3a1f3a"], [-2, 2, "#4a2348"], [2, 4, "#6b2f55"], [-1, 5, "#3a1f3a"]]) E(p, bx + dx, by + dy, 2.2, 2.2, c);
    S(p, bx, by - 1, "#d9576a");
  }
  // 2 niedrige Brombeerbüsche mit Schneehaube (am Wegesrand, nicht auf dem Weg)
  runShadow(p, 112, 292, 22, 4, 76);
  brambleClump(p, 102, 288, 20, rng);
  E(p, 100, 271, 15, 3, "#dfe9ec"); E(p, 96, 269.4, 9, 1.8, "#f4f9fb");
  runShadow(p, 26, 294, 18, 3.4, 70);
  brambleClump(p, 16, 290, 19, rng);
  E(p, 14, 275, 13, 2.6, "#dfe9ec");
  // Wegweiser (128,286) mit Schneehaube – frei neben dem Rankbogen
  runShadow(p, 133, 289, 14, 3, 80);
  signpost(p, 128, 286);
  E(p, 126, 262, 12, 2.4, "#dfe9ec"); E(p, 124, 261, 8, 1.3, "#f4f9fb");
  E(p, 147, 270, 9, 2.2, "#dfe9ec");
  // Hasenbau (392,250) mit Reifrand und Pfotenabdrücken
  E(p, 392, 252, 27, 10, C("#523f2c", 70));
  E(p, 392, 250, 24, 11, "#3f5a48");
  E(p, 392, 250, 18, 8, "#2f3a2c");
  E(p, 392, 252, 12, 5, "#1c1712");
  E(p, 381, 245, 9, 2.2, "#dfe9ec"); E(p, 402, 245, 8, 2, "#cfdde3");
  for (const [tx, ty] of [[418, 262], [426, 268], [434, 264], [444, 272], [454, 268]]) {
    E(p, tx, ty, 2.1, 1.2, C("#6b7f74", 160)); E(p, tx + 1, ty + 1, 1.4, 0.9, C("#dfe9ec", 180));
  }
  // Fliegenpilze mit Schneekappen (5)
  for (const [x, y, s] of [[268, 282, 0.95], [178, 348, 1.05], [592, 344, 0.95], [486, 242, 0.8], [538, 260, 0.85]]) {
    runShadow(p, x + 3, y + 1, 6 * s, 2 * s, 70);
    R(p, x, y - 5, 3, 6, "#f2e3c5");
    E(p, x + 1, y - 6, 6 * s, 4 * s, "#c94a4a");
    E(p, x - 1, y - 7.5, 4.6 * s, 2.2 * s, "#e26969");
    S(p, x - 2, y - 6, "#fff3df"); S(p, x + 2, y - 7, "#fff3df"); S(p, x + 4, y - 5, "#fff3df");
    E(p, x - 1, y - 9, 4.4 * s, 1.6 * s, "#eef5f7");
  }
  // Blumen, Gras (Blumen dezenter, winterlich)
  for (let i = 0; i < 34; i++) {
    const x = 14 + rng() * 610;
    const y = rng() < 0.45 ? 228 + rng() * 34 : 334 + rng() * 18;
    if (x > 130 && x < 520 && y > 270 && y < 330) continue;
    grassTuft(p, Math.round(x), Math.round(y), rng() < 0.5 ? "#7d9980" : "#5b7863", 2);
  }
  for (let i = 0; i < 12; i++) {
    const x = 20 + rng() * 600, y = rng() < 0.5 ? 232 + rng() * 26 : 338 + rng() * 14;
    tinyFlower(p, Math.round(x), Math.round(y), ["#fff3d4", "#f4c6d0", "#f6e07a"][(rng() * 3) | 0]);
  }
  // Kiesel & Felssteine mit Schnee (3)
  for (const [x, y, s] of [[200, 336, 1], [430, 326, 0.9], [562, 338, 1.1]]) {
    runShadow(p, x + 5, y + 2, 10 * s, 2.6 * s, 76);
    rock(p, x, y - 4, 7 * s, 4.5 * s, "#7e858b", "#b3b9bd", "#5d646a");
    E(p, x - 2.4 * s, y - 8.2 * s, 4.6 * s, 1.5 * s, "#e6eff3");
  }
  // Beerenkristalle an Ranken/Büschen (nicht auf dem Weg)
  runCrystal(p, 62, 278, "beeren", 1);
  runCrystal(p, 214, 264, "beeren", 2);
  runCrystal(p, 618, 272, "beeren", 3);
  // Vordergrund-Schneebüsche in den Ecken
  snowBush(p, 18, 352, 36, rng);
  snowBush(p, 624, 354, 38, rng);
  snowBush(p, 92, 360, 24, rng);
  snowBush(p, 566, 362, 24, rng);
  return p;
}

/* ============================================================
   Gebiet 2: Steinbruch-Klamm („Fels und Erz“) – Blaustunde im Steinbruch
   ============================================================ */

function bgKlamm() {
  const p = new Px(W, H);
  const rng = mulberry32(302);
  // Blaustunden-Himmel
  grad(p, 0, 0, W, 250, [0, "#3a4d62"], [0.5, "#6b7f92"], [1, "#a9b6c0"]);
  for (const [cx, cy, rx, ry, c] of [[130, 52, 62, 6, "#8194a6"], [350, 40, 50, 5, "#8c9fb0"], [540, 68, 58, 6, "#75899c"], [250, 84, 36, 4, "#9aabb9"]]) E(p, cx, cy, rx, ry, C(c, 150));
  // ferne Felswand: ruhige, terrassierte Silhouette mit durchgehenden Schneekanten
  const ridge = [[-10, 116], [60, 94], [140, 106], [210, 86], [280, 100], [340, 90], [420, 102], [500, 88], [570, 106], [650, 96]];
  const ridgeAt = (x) => {
    let ry = 96;
    for (let i = 0; i < ridge.length - 1; i++) { const [x0, y0] = ridge[i], [x1, y1] = ridge[i + 1]; if (x >= x0 && x <= x1) ry = y0 + (y1 - y0) * ((x - x0) / (x1 - x0)); }
    return ry;
  };
  for (let x = 0; x < W; x++) {
    const ry = ridgeAt(x);
    for (let y = Math.round(ry); y < 252; y++) {
      let c = y < ry + 14 ? "#5f7084" : (y < 150 ? "#55667a" : "#4b5b6d");
      // weiche, große Felsflächen statt feiner horizontaler Streifen
      const band = Math.sin(x * 0.012 + y * 0.05) + Math.sin(x * 0.03 - y * 0.03);
      if (band > 0.9) c = "#5a6c80";
      else if (band < -1.1) c = "#506074";
      if ((x * 5 + y * 3) % 71 === 0) c = "#64768a";
      S(p, x, y, c);
    }
    // durchgehende Schneekante auf dem Grat (oben heller, darunter Schattenkante)
    const cap = 1 + (Math.sin(x * 0.05) > 0.55 ? 1 : 0);
    for (let k = 0; k < cap; k++) S(p, x, Math.round(ry) + k, k === 0 ? "#e0ebef" : "#c9d9e1");
    S(p, x, Math.round(ry) + cap, "#9cb0bd");
  }
  // zwei dezente, zusammenhängende Schneebänder auf den Terrassen (weiche Wellen, keine Striche)
  for (const [off, amp, colTop, colMid, colShade] of [[24, 3, "#b5c8d3", "#9db2c0", "#859aab"], [50, 4, "#a8bcc9", "#92a7b7", "#7d92a3"]]) {
    for (let x = 0; x < W; x++) {
      const ry = ridgeAt(x);
      const ty = Math.round(ry + off + Math.sin(x * 0.026 + off) * amp + Math.sin(x * 0.009 + 1) * 2);
      if (ty >= 149) continue; // unter y=150 liegt die weiche Wandfläche
      const th = 1 + (Math.sin(x * 0.05 + off) > 0.15 ? 1 : 0) + (Math.sin(x * 0.021 + 2) > 0.55 ? 1 : 0);
      for (let k = 0; k <= th && ty + k < 150; k++) S(p, x, ty + k, k === 0 ? colTop : k < th ? colMid : colShade);
    }
  }
  // mittlere Wandfläche hinter dem Stollen: weicher Verlauf mit dezenten Felsblöcken
  grad(p, 0, 150, W, 102, [0, "#465667"], [0.55, "#3f4d5d"], [1, "#35424f"]);
  for (let x = 0; x < W; x++) {
    const ty = 150 + Math.round(Math.sin(x * 0.021) * 2);
    S(p, x, ty, C("#5a6c80", 70));
  }
  for (let i = 0; i < 9; i++) {
    const bw = 44 + Math.round(rng() * 50), bh = 16 + Math.round(rng() * 18);
    const bx = 14 + Math.round(rng() * (W - 28 - bw)), by = 160 + Math.round(rng() * 62);
    R(p, bx, by, bw, bh, C("#465669", 80));
    R(p, bx, by, bw, 1, C("#586a7e", 80));
    R(p, bx, by, 1, bh, C("#506177", 60));
    R(p, bx, by + bh - 1, bw, 1, C("#2e3b49", 90));
    R(p, bx + bw - 1, by, 1, bh, C("#2e3b49", 70));
    if (i % 4 === 1) { R(p, bx + 4, by - 2, Math.round(bw * 0.5), 1, C("#b9ccd6", 90)); R(p, bx + 6, by - 1, Math.round(bw * 0.3), 1, C("#d5e2e8", 70)); }
  }
  // Boden: festgetretener Schnee/Kies
  grad(p, 0, 246, W, 114, [0, "#b9b6ad"], [0.35, "#a9a79e"], [0.75, "#98968e"], [1, "#8b8981"]);
  for (let i = 0; i < 40; i++) {
    const x = rng() * W, y = 252 + rng() * 102;
    E(p, x, y, 8 + rng() * 16, 2.4 + rng() * 3, C(i % 3 ? "#c7c5bb" : "#8f8d85", 90));
  }
  // Schneebank am Wandfuß (weicher Übergang)
  for (let x = 0; x < W; x++) {
    const top = 250 + Math.round(Math.sin(x * 0.035) * 3 + Math.sin(x * 0.011 + 1) * 2);
    for (let y = top; y < top + 9; y++) {
      const k = (y - top) / 9;
      if (k < 0.45) S(p, x, y, k < 0.18 ? "#eef4f5" : "#dfe9ec");
      else if (k < 0.8) S(p, x, y, "#c9d5d6");
      else if ((x + y) % 2 === 0) S(p, x, y, "#b0b3ad");
    }
  }
  // Linke Klippe: gestufte Blöcke mit Schneekappen (x 0..150)
  function block(bx, by, bw, bh, tone = 0) {
    const face = ["#6c7480", "#727b87", "#66707c"][tone % 3];
    const hi = "#8b939d", sh = "#545c68", line = "#3c434e";
    R(p, bx, by, bw, bh, face);
    R(p, bx, by, bw, 2, hi); R(p, bx, by, 2, bh, hi);
    R(p, bx, by + bh - 2, bw, 2, sh); R(p, bx + bw - 2, by, 2, bh, sh);
    R(p, bx, by + bh - 1, bw, 1, line); R(p, bx + bw - 1, by, 1, bh, line);
    // Risse
    if (bw > 34) {
      L(p, bx + bw * 0.35, by + 6, bx + bw * 0.42, by + bh * 0.5, sh, 1);
      L(p, bx + bw * 0.42, by + bh * 0.5, bx + bw * 0.38, by + bh - 6, sh, 1);
      L(p, bx + bw * 0.68, by + 8, bx + bw * 0.74, by + bh * 0.45, sh, 1);
    }
    // Schneekappe (unregelmäßig, oben links dicker)
    let sx = bx + 2;
    while (sx < bx + bw - 3) {
      const sw = 6 + ((((sx * 5 + by * 3) % 12) + 12) % 12);
      const len = Math.min(sw, bx + bw - 2 - sx);
      if (len > 0 && ((sx + by) % 4 + 4) % 4 !== 0) {
        R(p, sx, by - 3, len, 2, "#dfe9ec");
        R(p, sx, by - 4, Math.max(2, len - 2), 1, "#f4f9fb");
        if (((sx + by) % 9 + 9) % 9 === 0) R(p, sx + 2, by - 1, Math.max(1, len - 3), 1, "#f4f9fb");
      }
      sx += sw + 4;
    }
  }
  // Klippen-Grundmasse links/rechts (damit die Blöcke nicht frei schweben)
  for (let y = 126; y <= 300; y++) {
    const le = y < 150 ? 118 + (y - 126) * 1.0 : y < 262 ? 142 + Math.sin(y * 0.09) * 5 : 152 + (y - 262) * 0.35;
    const re = W - (y < 140 ? 112 + (y - 120) * 1.0 : y < 262 ? 138 + Math.sin(y * 0.08 + 1) * 6 : 140 + (y - 262) * 0.5);
    R(p, 0, y, Math.round(le), 1, y > 284 ? "#3c4654" : y % 23 === 0 ? "#526072" : "#485565");
    R(p, Math.round(re), y, W - Math.round(re), 1, y > 284 ? "#36404d" : y % 19 === 0 ? "#4c5a6b" : "#414e5d");
  }
  // linke Klippe: Treppe von links unten nach rechts oben
  block(-6, 262, 84, 40); block(26, 228, 76, 36, 1); block(58, 196, 66, 34, 2); block(88, 164, 62, 34, 0); block(108, 132, 54, 34, 1);
  block(6, 296, 66, 30, 2); block(46, 274, 60, 26, 0);
  // rechte Klippe (x 500..640), gespiegelt Richtung
  block(560, 262, 86, 40, 0); block(538, 228, 80, 36, 1); block(516, 196, 76, 34, 2); block(492, 164, 70, 34, 0); block(478, 132, 66, 34, 1);
  block(574, 296, 68, 30, 2); block(534, 274, 62, 26, 0);
  // Eiszapfen an Überhängen
  for (const [ix, iy, len] of [[146, 276, 7], [152, 280, 5], [134, 246, 6], [500, 280, 7], [494, 274, 5], [486, 246, 6], [120, 270, 5], [512, 270, 5]]) {
    for (let k = 0; k < len; k++) S(p, ix + (k > 2 ? (ix < 320 ? -1 : 1) : 0), iy + k, k < 2 ? "#e6f3f7" : "#b9d6e2");
  }
  // Stollen mittig (Balken x 226..326, Öffnung y 190..256, Fuß y=290)
  runShadow(p, 280, 292, 62, 7, 90);
  // dunkles Stollenmaul
  for (let y = 190; y <= 262; y++) {
    const hw = 46 - Math.max(0, Math.round((y - 236) * 0.5));
    R(p, 279 - hw, y, hw * 2, 1, y < 206 ? "#1a2532" : y < 236 ? "#141c26" : "#18212a");
  }
  // warmes Licht aus dem Stollen
  E(p, 280, 236, 44, 34, C("#ffb347", 26));
  E(p, 280, 230, 30, 24, C("#ffd77a", 30));
  for (let i = 0; i < 12; i++) {
    const a = rng() * Math.PI;
    const r = 26 + rng() * 18;
    const lx = Math.round(280 + Math.cos(a) * r * 0.6);
    const ly = Math.round(252 - rng() * 26);
    S(p, lx, ly, C("#ffd77a", 120));
  }
  // Holzbalken: zwei Pfosten, Querbalken, Streben
  for (const px of [228, 322]) {
    R(p, px, 190, 11, 100, "#4b3727"); R(p, px, 190, 4, 100, "#7a5a3d"); R(p, px + 4, 190, 1, 100, "#8b6542"); R(p, px + 8, 190, 3, 100, "#35271c");
    R(p, px - 3, 286, 17, 5, "#3a2b20");
  }
  R(p, 220, 176, 120, 16, "#4b3727"); R(p, 220, 176, 120, 4, "#7a5a3d"); R(p, 220, 188, 120, 4, "#35271c");
  for (let k = 0; k < 112; k += 8) { if ((k / 8) % 4 !== 2) R(p, 222 + k, 172, 6, 4, k % 16 === 0 ? "#f4f9fb" : "#dfe9ec"); }
  R(p, 222, 170, 116, 2, "#eef4f6");
  // Streben
  L(p, 236, 194, 262, 218, "#5a4330", 3); L(p, 324, 194, 298, 218, "#5a4330", 3);
  // Hänge-Laterne
  R(p, 279, 192, 2, 8, "#2a2118"); R(p, 273, 200, 14, 3, "#3a2a1c"); R(p, 275, 203, 10, 11, "#3a2a1c"); R(p, 277, 205, 6, 7, "#ffd77a"); R(p, 278, 206, 2, 4, "#fff3c4");
  E(p, 280, 208, 20, 18, C("#ffd77a", 30));
  // Schienen (x 190..330, y≈294) + Schwellen
  for (let x = 190; x <= 332; x += 12) {
    R(p, x, 291, 7, 4, "#4b3727"); R(p, x, 291, 7, 1, "#7a5a3d");
  }
  R(p, 190, 292, 142, 2, "#5c6670"); R(p, 190, 292, 142, 1, "#9aa4ad");
  R(p, 190, 296, 142, 2, "#3f4850");
  // Lore bei (272,288) mit dunklen eckigen Erzbrocken und Goldadern
  runShadow(p, 276, 295, 28, 4.4, 88);
  R(p, 246, 268, 48, 20, "#4e5862"); R(p, 246, 268, 48, 3, "#7d8893"); R(p, 248, 274, 44, 12, "#3c454e"); R(p, 246, 286, 48, 3, "#2c343c");
  for (let k = 0; k < 44; k += 7) { R(p, 250 + k, 270, 1, 15, "#59646f"); }
  // Erzbrocken in der Lore (eckig, dunkel mit goldenen/weißen Adern)
  for (const [bx, by, bw, bh] of [[250, 259, 12, 10], [261, 255, 14, 13], [274, 260, 11, 9], [283, 256, 10, 12], [266, 262, 9, 8]]) {
    R(p, bx, by, bw, bh, "#3a3630"); R(p, bx, by, bw, 2, "#585049"); R(p, bx, by, 2, bh, "#4b453d"); R(p, bx + bw - 2, by, 2, bh, "#26231f");
    L(p, bx + 3, by + 3, bx + 6, by + bh - 2, "#e0b050", 1); S(p, bx + 4, by + 4, "#fff0b0"); S(p, bx + 8, by + 5, "#fff6d0"); L(p, bx + bw - 4, by + 2, bx + bw - 5, by + bh - 3, "#c99a40", 1);
  }
  // Räder
  for (const wx of [258, 284]) {
    E(p, wx, 289, 5.4, 5.4, "#2c343c"); E(p, wx, 289, 3.6, 3.6, "#5c6670"); E(p, wx, 289, 1.4, 1.4, "#8b939d");
  }
  // Schnee auf der Lore
  R(p, 247, 267, 46, 2, "#dfe9ec"); R(p, 248, 266, 15, 1.4, "#f4f9fb"); R(p, 272, 267, 10, 1.2, "#eef4f6");
  // Laternenpfosten (120,286) und (520,284) mit Lichtpool + Schatten
  for (const [lx, ly] of [[120, 286], [520, 284]]) {
    runShadow(p, lx + 8, ly + 1, 14, 3, 84);
    R(p, lx - 2, ly - 42, 4, 44, "#3a2a1c"); R(p, lx - 2, ly - 42, 1, 44, "#6b4f36"); R(p, lx - 7, ly - 50, 14, 9, "#3a2a1c"); R(p, lx - 5, ly - 48, 10, 6, "#ffd77a"); R(p, lx - 2, ly - 47, 4, 4, "#fff3c4"); R(p, lx - 8, ly - 52, 16, 3, "#4b3727"); E(p, lx - 7, ly - 52, 6, 1.6, "#dfe9ec");
    E(p, lx, ly - 20, 34, 30, C("#ffd77a", 22));
  }
  E(p, 120, 286, 30, 3.4, C("#ffd77a", 26)); E(p, 520, 284, 30, 3.4, C("#ffd77a", 26));
  // Holzkiste (92,292) mit Schneehaube + Schatten
  runShadow(p, 98, 294, 18, 3.4, 84);
  R(p, 80, 278, 24, 16, "#6b4a2f"); R(p, 80, 278, 24, 3, "#8b6542"); R(p, 83, 281, 18, 11, "#7c5b3d"); R(p, 82, 278, 2, 16, "#4b3727"); R(p, 100, 278, 2, 16, "#4b3727"); R(p, 92, 281, 2, 11, "#a07a52"); L(p, 84, 280, 100, 292, "#5a4029", 1);
  R(p, 81, 275, 22, 3, "#dfe9ec"); R(p, 82, 274, 12, 2, "#f4f9fb");
  // Fass (552,288) mit Schnee + Schatten
  runShadow(p, 558, 291, 15, 3.2, 84);
  E(p, 552, 280, 11, 13, "#6b4a2f"); E(p, 549, 276, 6, 8, "#8b6542"); E(p, 555, 286, 6, 6, "#553a25");
  R(p, 541, 274, 22, 2, "#3a2a1c"); R(p, 541, 284, 22, 2, "#3a2a1c");
  E(p, 552, 268, 11, 3, "#dfe9ec"); E(p, 549, 267, 7, 1.8, "#f4f9fb");
  // gelbes Warnschild (586,270) mit Schnee
  runShadow(p, 590, 272, 10, 2.6, 80);
  R(p, 585, 252, 3, 20, "#4b3727"); R(p, 574, 248, 25, 14, "#3a2a1c"); R(p, 576, 250, 21, 10, "#e8c24a"); R(p, 578, 252, 17, 2, "#8a6a1c"); R(p, 578, 256, 11, 2, "#8a6a1c");
  R(p, 576, 245, 21, 2.4, "#dfe9ec"); R(p, 578, 244, 11, 1.4, "#f4f9fb");
  // fester Schnee-Kies-Weg (leicht heller, mit Fußspuren)
  runTrail(p, [[0, 311], [80, 313], [160, 310], [240, 307], [320, 308], [400, 311], [480, 311], [560, 308], [640, 311]], [23, 18, 12], rng, {
    edge: "#d5d2c8", outer: "#a8a59b", mid: "#bab7ad", center: "#cbc8bd", pebbles: 44, pebbleA: "#e6e2d6", pebbleB: "#7c7a72",
    foot: C("#7f8a8c", 150), footHi: C("#eef4f5", 140),
  });
  // eckige Erzbrocken am Boden (kein Augen-Look: eine goldene Ader)
  for (const [ox, oy, s] of [[398, 314, 1], [470, 326, 0.85], [214, 326, 0.8]]) {
    runShadow(p, ox + 5, oy + 2, 9 * s, 2.4 * s, 76);
    const w = Math.round(12 * s), h = Math.round(8 * s);
    for (let i = 0; i < h; i++) {
      const k = i / Math.max(1, h - 1);
      const inset = Math.round((1 - k) * 3.4 * s + k * 1);
      R(p, ox - w / 2 + inset, oy - h + i, w - inset * 2, 1, i < 2 ? "#5a554d" : i === h - 1 ? "#26231f" : "#3a3630");
    }
    R(p, ox - w / 2 + 1, oy - h + 1, Math.round(4 * s), 1, "#6b6459");
    L(p, ox - 2, oy - h + 2, ox + 1, oy - 2, "#e0b050", 1);
    S(p, ox, oy - h + 2, "#fff6d0"); S(p, ox - 1, oy - Math.round(h / 2), "#c99a40");
  }
  for (let i = 0; i < 20; i++) {
    const x = 12 + rng() * 616, y = 262 + rng() * 90;
    S(p, Math.round(x), Math.round(y), rng() < 0.5 ? "#d8d5ca" : "#7c7a72");
  }
  // Kristalle (Erzkristalle, golden)
  for (const [cx, cy, s] of [[48, 244, 1], [70, 206, 2], [592, 238, 3], [566, 208, 4], [136, 300, 5], [504, 300, 6]]) runCrystal(p, cx, cy, "erz", s);
  // Vordergrundfelsen in den unteren Ecken mit Schneekappen
  for (const [fx, fy, fw, fh, flip] of [[26, 338, 46, 34, 1], [612, 336, 50, 38, -1]]) {
    runShadow(p, fx + (flip ? 12 : -12), fy + fh - 2, fw * 0.8, 6, 90);
    rock(p, fx, fy, fw, fh, "#5c646e", "#8b939d", "#3c434e");
    E(p, fx - fw * 0.3, fy - fh - 2, fw * 0.5, 4.4, "#dfe9ec"); E(p, fx - fw * 0.34, fy - fh - 4, fw * 0.3, 2.4, "#f4f9fb");
  }
  // dünnes Nebelband
  for (let i = 0; i < 5; i++) E(p, 80 + i * 120, 258 + (i % 2) * 6, 90, 8, C("#c9d9e0", 26));
  return p;
}

/* ============================================================
   Gebiet 3: Moosforst („Alter Wald“) – Winternacht mit Reif
   ============================================================ */

function bgForst() {
  const p = new Px(W, H);
  const rng = mulberry32(303);
  // Winternachthimmel zwischen den Kronen
  grad(p, 0, 0, W, 300, [0, "#121f2a"], [0.45, "#223741"], [1, "#33505a"]);
  // blasse Mondschimmer-Flecken
  for (const [mx, my, rx, ry] of [[300, 62, 52, 22], [360, 94, 34, 15], [262, 128, 30, 13]]) E(p, mx, my, rx, ry, C("#7fa3ad", 30));
  // ferne, weiche Baumstämme (unregelmäßig, keine gleichmäßigen Gitterstäbe)
  for (const [fx, fw, fb, fa] of [[188, 15, 246, 78], [262, 24, 252, 86], [334, 12, 244, 66], [408, 20, 250, 82], [476, 13, 242, 62]]) {
    R(p, fx, 74, fw, fb - 74, C("#24424c", fa));
    R(p, fx, 74, Math.max(2, Math.round(fw * 0.22)), fb - 74, C("#3a616b", fa - 22));
    R(p, fx + fw - 3, 74, 3, fb - 74, C("#1b333c", fa));
    for (let k = 0; k < 3; k++) E(p, fx + Math.round(fw * 0.4), 92 + k * 46 + ((fx + k * 13) % 17), Math.max(3, fw * 0.3), 2, C("#5c828c", 70));
  }
  // tiefe Nebelbänder
  for (const [nx, ny, rx, ry, a] of [[200, 230, 140, 17, 34], [450, 238, 150, 18, 30], [320, 172, 130, 13, 24], [86, 248, 96, 13, 26], [556, 226, 100, 14, 24]]) E(p, nx, ny, rx, ry, C("#7fa3ad", a));
  // winterlicher Waldboden
  grad(p, 0, 240, W, 120, [0, "#3b5a50"], [0.4, "#34524a"], [0.8, "#2f4a44"], [1, "#293f3b"]);
  // Schneeflecken locker
  for (const [x, y, rx, ry] of [[64, 262, 34, 5], [270, 252, 42, 5], [440, 264, 36, 5], [560, 250, 30, 4.4], [140, 336, 48, 6], [330, 346, 56, 6.4], [520, 340, 44, 6], [30, 324, 26, 5]]) {
    E(p, x, y, rx, ry, C("#cfdde2", 170));
    E(p, x - rx * 0.2, y - 1, rx * 0.6, ry * 0.55, C("#e8f1f3", 190));
  }
  for (let i = 0; i < 22; i++) {
    const x = rng() * W, y = 252 + rng() * 98;
    E(p, x, y, 5 + rng() * 9, 1.4 + rng() * 1.4, C("#c2d3d8", 120));
  }
  // Moospolster
  for (const [mx, my, mr] of [[86, 316, 9], [214, 294, 7], [430, 300, 8], [588, 322, 9], [326, 330, 7]]) {
    E(p, mx, my, mr, mr * 0.4, C("#3f6b4d", 190)); E(p, mx - 2, my - 1.4, mr * 0.55, mr * 0.2, C("#5f8f6a", 170));
  }
  // heller, schneebestäubter Waldpfad (kühl, moosig)
  runTrail(p, [[0, 310], [80, 314], [160, 311], [240, 308], [320, 309], [400, 313], [480, 312], [560, 308], [640, 310]], [23, 18, 13], rng, {
    edge: "#c2d3d8", outer: "#3f4f4a", mid: "#5c6f66", center: "#75877c", snow: "#d8e5e8", pebbles: 34,
    pebbleA: "#9fb2ab", pebbleB: "#33443f", foot: C("#31443f", 150), footHi: C("#dbe7e9", 150),
  });
  // riesige bereifte Stämme (x = 24, 112, 520, 622; NICHT hinter Spieler 170 / Gegner 452)
  function frostTrunk(x, baseY, w, topY, seed) {
    // Wurfschatten nach unten rechts + Kontakt
    runShadow(p, x + w * 0.9, baseY + 2, w * 1.7, 6.5, 90);
    runShadow(p, x + 4, baseY + 1, w * 0.9, 3.2, 110);
    // Wurzeln mit Schnee auf der Oberseite
    for (const dir of [-1, 1]) {
      for (const [len, dy, th] of [[w * 1.35, 0, 4], [w * 0.95, 2, 3], [w * 0.6, 4, 2]]) {
        const ex = x + dir * (w / 2 + len), ey = baseY + dy + 1;
        L(p, x + dir * (w / 2 - 2), baseY - 5 + dy * 0.5, ex, ey, dir < 0 ? "#463424" : "#2c2119", th);
        L(p, x + dir * (w / 2 - 2), baseY - 6 + dy * 0.5, ex, ey - 1, dir < 0 ? "#6e5238" : "#3a2b20", 1);
        for (let k = 3; k < len - 2; k += 6) E(p, x + dir * (w / 2 + k), ey - th * 0.5 - 0.8, 3.4, 1.3, k % 12 < 6 ? "#dfe9ec" : "#b9cfd6");
      }
    }
    // Stamm: Rinde mit senkrechten Furchen, Reifkante links, Schatten rechts
    for (let y = topY; y <= baseY; y++) {
      const k = (y - topY) / Math.max(1, baseY - topY);
      const hw = Math.max(3, Math.round((w / 2) * (0.72 + k * 0.3)));
      for (let dx = -hw; dx <= hw; dx++) {
        let c = "#3f4f46";
        const groove = Math.sin(y * 0.21 + dx * 1.9 + seed * 1.7);
        if (dx === -hw) c = "#a9c2bf";
        else if (dx < -hw + 3) c = "#6f8a80";
        else if (dx > hw - 3) c = "#26332f";
        else if (dx > hw - 1) c = "#1c2825";
        else if (groove > 0.78) c = "#2c3a34";
        else if (groove < -0.82) c = "#52665a";
        S(p, x + dx, y, c);
      }
      // kurze Rindenkerben (nicht als Punktmuster)
      if (y % 29 === (seed * 3) % 29) R(p, x - Math.round(hw * 0.5), y, 2, 8, "#283630");
      if (y % 41 === (seed * 5) % 41) { R(p, x + Math.round(hw * 0.2), y, 2, 6, "#2a3832"); S(p, x + 1 + Math.round(hw * 0.2), y, "#5c7164"); }
    }
    // Astansätze: echter kurzer Ast + Schneehaube darauf
    for (const [ay, side, len] of [[topY + 34, -1, 13], [topY + 72, 1, 12], [topY + 108, -1, 11], [topY + 142, 1, 10]]) {
      if (ay > baseY - 26) continue;
      const hw = Math.round(w / 2 * 0.8);
      const sx = x + side * hw, sy = ay;
      const ex = sx + side * len, ey = sy - Math.round(len * 0.42);
      L(p, sx, sy, ex, ey, side < 0 ? "#4a3a2c" : "#33271d", 4);
      L(p, sx, sy - 1, ex, ey - 1, side < 0 ? "#6e5238" : "#463424", 1);
      // Schneehaube entlang der Astoberseite
      for (let k = 2; k <= len - 2; k += 3) {
        const px = sx + side * k, py = sy - (k * 0.42) - 3;
        E(p, px, py, 3.4, 1.3, "#dfe9ec");
        if (k % 2 === 0) S(p, Math.round(px), Math.round(py) - 1, "#f4f9fb");
      }
    }
    // Schneehäufchen am Fuß
    E(p, x - w * 0.2, baseY + 1.6, w * 0.9, 2.6, "#cfdde2");
    E(p, x - w * 0.34, baseY + 0.8, w * 0.5, 1.5, "#eef5f6");
  }
  frostTrunk(24, 300, 26, 30, 11);
  frostTrunk(112, 292, 22, 40, 12);
  frostTrunk(520, 296, 24, 36, 13);
  frostTrunk(622, 304, 26, 30, 14);
  // Eulenloch links in Stamm 112 (ca. 112,206)
  E(p, 112, 206, 12, 16, "#1a2420");
  E(p, 112, 206, 8.5, 12, "#0e1512");
  E(p, 112, 191, 11, 3, "#a9c2bf"); E(p, 109, 188, 7, 2, "#dfe9ec");
  // Eulenaugen
  E(p, 107, 204, 3.6, 3.6, "#ffd15a"); E(p, 117, 204, 3.6, 3.6, "#ffd15a");
  R(p, 106, 203, 1.6, 3, "#1a140c"); R(p, 116, 203, 1.6, 3, "#1a140c");
  S(p, 106, 202, "#fff3c4"); S(p, 116, 202, "#fff3c4");
  R(p, 110, 206, 4, 3, "#c99a3a"); S(p, 111, 208, "#8a6420");
  // alter Schrein rechts (x 548..606, Fuß y=290) mit Satteldach, Kerze, Moos
  runShadow(p, 584, 292, 40, 6.5, 96);
  // Stufen
  R(p, 540, 280, 68, 10, "#46504a"); R(p, 540, 280, 68, 3, "#6f7d74"); R(p, 540, 287, 68, 3, "#2c3632");
  R(p, 552, 270, 44, 10, "#4b4034"); R(p, 552, 270, 44, 2, "#7a6650"); R(p, 552, 278, 44, 2, "#2e261e");
  // Schrein-Korpus
  R(p, 560, 212, 28, 58, "#4b4034"); R(p, 560, 212, 3, 58, "#7a6650"); R(p, 585, 212, 3, 58, "#2e261e");
  R(p, 563, 214, 1, 54, "#5e5142");
  // Pfosten
  for (const px of [556, 590]) { R(p, px - 3, 190, 6, 82, "#4b3727"); R(p, px - 3, 190, 2, 82, "#7a5a3d"); R(p, px + 1, 190, 2, 82, "#35271c"); }
  // Satteldach (Giebel sichtbar)
  for (let i = 0; i < 18; i++) {
    const half = 34 - i * 1.2;
    R(p, 576 - half, 186 - i, half * 2, 1, i % 6 === 0 ? "#3a2c20" : i < 2 ? "#2c2118" : "#4b3727");
    if (i > 2) S(p, 576 - half, 186 - i, "#6b4f37");
    // Schnee auf der Dachschräge (oben dicker, links hell)
    if (i < 12) {
      const sw = Math.round((34 - i * 1.2) * (i < 4 ? 1.4 : 0.9));
      if (i < 5) R(p, 576 - half + 2, 186 - i, Math.min(half * 2 - 4, sw + 14), 1, i === 0 ? "#ffffff" : "#f4f9fb");
      else if (i % 2 === 0) { R(p, 576 - half + 3, 186 - i, Math.round(sw * 0.7), 1, "#dfe9ec"); R(p, 576 + half - Math.round(sw * 0.55) - 2, 186 - i, Math.round(sw * 0.5), 1, "#cfdde2"); }
    }
  }
  // Schneekuppe + Tropfen
  E(p, 566, 168, 12, 3.6, "#ffffff"); E(p, 580, 171, 10, 2.6, "#eef5f7");
  E(p, 558, 174, 5, 2.4, "#e6eff2"); E(p, 596, 176, 4, 2, "#dfe9ec");
  // Moosbewuchs an Dach und Basis
  for (const [mx, my, mr] of [[552, 190, 5], [604, 192, 4], [542, 282, 5], [601, 276, 4], [558, 268, 4]]) { E(p, mx, my, mr, 2.2, "#4f7a55"); E(p, mx - 1, my - 1, mr * 0.5, 1, "#7fae86"); }
  // Nische mit Kerze
  R(p, 566, 220, 20, 34, "#241d16"); R(p, 568, 222, 16, 30, "#17120d"); R(p, 566, 220, 20, 2, "#5a4330"); R(p, 566, 220, 2, 34, "#5a4330"); R(p, 584, 220, 2, 34, "#3a2c20");
  R(p, 573, 238, 5, 12, "#e8dcc0"); R(p, 574, 236, 3, 2, "#f4ecd8");
  E(p, 576, 232, 20, 18, C("#ffd77a", 42)); E(p, 576, 234, 9, 10, C("#ffb347", 74));
  E(p, 575, 231, 2.4, 3.8, "#ffd15a"); S(p, 575, 230, "#fff3c4"); S(p, 576, 234, "#fff3c4");
  // Opfersteine davor
  for (const [sx, sy, sw] of [[548, 296, 10], [606, 298, 9]]) {
    runShadow(p, sx + 5, sy + 1, sw * 1.1, 2.6, 84);
    rock(p, sx, sy - 6, sw * 0.8, 5.5, "#7e858b", "#b3b9bd", "#5d646a");
    E(p, sx - sw * 0.26, sy - 11.2, sw * 0.5, 1.6, "#eef4f6");
  }
  // warme Winterpilz-Gruppen (bernstein/gold + moosig, weicher Glow)
  function glowMushrooms(gx, gy, n, warm = true) {
    E(p, gx, gy - 3, 17, 11, C(warm ? "#ffc46a" : "#9fd0a0", 26));
    for (let i = 0; i < n; i++) {
      const dx = (i - (n - 1) / 2) * 5 + (i % 2 ? 1 : -1);
      const h = 3 + (i % 3) * 2;
      const capCol = warm ? (i % 2 ? "#e0b070" : "#c98a4a") : "#7fae86";
      const stem = warm ? "#f2e3c5" : "#c9d8c0";
      R(p, gx + dx, gy - h - 1, 2, h + 2, stem);
      E(p, gx + dx + 1, gy - h - 2, 4.2, 2.4, capCol);
      S(p, gx + dx + 1, gy - h - 3, C("#ffe8b8", 180));
      E(p, gx + dx, gy - h - 4.4, 2.8, 1.3, "#dfe9ec");
      S(p, gx + dx, gy - h - 5, "#f4f9fb");
    }
  }
  glowMushrooms(70, 292, 3, true);
  glowMushrooms(104, 276, 2, false);
  glowMushrooms(538, 286, 3, true);
  glowMushrooms(608, 296, 2, false);
  glowMushrooms(38, 302, 2, true);
  // Moos-Kristalle an Wurzeln/Steinen
  runCrystal(p, 64, 270, "moos", 1);
  runCrystal(p, 116, 298, "moos", 2);
  runCrystal(p, 506, 264, "moos", 3);
  runCrystal(p, 604, 294, "moos", 4);
  runCrystal(p, 44, 334, "moos", 5);
  // bereifte Farne mit Fiederblättchen (nur außerhalb der Figuren)
  function frostFern(fx, fy, s = 1) {
    for (let i = -3; i <= 3; i++) {
      const ang = i * 0.42;
      const len = (9 + (3 - Math.abs(i)) * 1.6) * s;
      for (let k = 1; k <= len; k++) {
        const px = fx + Math.sin(ang) * k * 1.15, py = fy - Math.cos(ang) * k * 0.86;
        S(p, Math.round(px), Math.round(py), i % 2 ? "#4f7a55" : "#5f8f6a");
        if (k % 3 === 0) { S(p, Math.round(px) + 1, Math.round(py) + 1, "#6f9f78"); S(p, Math.round(px) - 1, Math.round(py) + 1, "#3f6648"); }
      }
      S(p, Math.round(fx + Math.sin(ang) * len * 1.15), Math.round(fy - Math.cos(ang) * len * 0.86), "#e6eff1");
    }
    S(p, fx, fy + 1, "#263c36");
  }
  for (const [fx, fy, s] of [[88, 318, 0.9], [152, 326, 0.8], [222, 300, 0.75], [286, 300, 0.7], [356, 300, 0.7], [420, 302, 0.75], [478, 318, 0.85], [552, 326, 0.9], [598, 330, 0.9]]) frostFern(fx, fy, s);
  // moosige Steine mit Schnee
  for (const [sx, sy, sw] of [[182, 336, 8], [448, 338, 9], [382, 294, 6]]) {
    runShadow(p, sx + 5, sy + 1, sw * 1.1, 2.4, 80);
    rock(p, sx, sy - 5, sw * 0.8, 4.6, "#5f6b6e", "#8b989b", "#3f4a4c");
    E(p, sx - sw * 0.26, sy - 9.4, sw * 0.5, 1.5, "#dfe9ec");
    E(p, sx + sw * 0.2, sy - 2, sw * 0.3, 1.4, "#4f7a55");
  }
  // Ranken mit Blättern und Reif: weiche Kurven an den Seitenstämmen
  function leafyVine(x0, y0, cx, cy, x1, y1, seed) {
    const rr = mulberry32(seed);
    let px = x0, py = y0;
    for (let i = 1; i <= 26; i++) {
      const t = i / 26;
      const nx = (1 - t) * (1 - t) * x0 + 2 * (1 - t) * t * cx + t * t * x1;
      const ny = (1 - t) * (1 - t) * y0 + 2 * (1 - t) * t * cy + t * t * y1;
      L(p, px, py, nx, ny, "#34583c", 2);
      L(p, px, py - 1, nx, ny - 1, "#4f7a55", 1);
      px = nx; py = ny;
      if (i % 3 === 1) {
        const dir = i % 6 === 1 ? -1 : 1;
        E(p, nx + dir * 3.4, ny + 0.6, 3.2, 1.9, i % 2 ? "#5f8f58" : "#48754c");
        S(p, nx + dir * 2, ny - 1, "#cfe0dc");
        S(p, nx + dir * 5, ny, "#3f6b45");
      }
      if (i % 9 === 4) { S(p, Math.round(nx + 2), Math.round(ny), "#dfe9ec"); S(p, Math.round(nx - 2), Math.round(ny + 1), "#dfe9ec"); }
    }
  }
  leafyVine(34, 126, 58, 148, 36, 190, 5);
  leafyVine(124, 114, 148, 132, 132, 178, 6);
  leafyVine(510, 118, 486, 138, 504, 176, 7);
  leafyVine(634, 124, 610, 142, 626, 186, 8);
  // Nadelkronen / Zweigbögen oben (geschichtet, mit Schneehauben; Mitte offen für Ansagen)
  function bough(cx, cy, len, dir, seed, snow = true) {
    const rr = mulberry32(seed);
    for (let i = 0; i < len; i++) {
      const t = i / len;
      const x = cx + dir * i;
      const y = cy - Math.round(Math.sin(t * Math.PI) * 11) + Math.round(t * 5);
      const th = Math.max(2, Math.round(8 * (1 - t * 0.55)));
      for (let d = 0; d < th; d++) {
        const col = d === 0 ? "#3f6b5c" : d >= th - 2 ? "#13282a" : ((i + d + seed) % 4 === 0 ? "#2c5148" : "#1e3d3a");
        S(p, x, y + d, col);
      }
      // Nadelspitzen
      if (i % 4 === 1) { S(p, x, y + th, "#1a3334"); S(p, x + 1, y + th + 1, "#142a2c"); }
      if (i % 5 === 2) S(p, x, y - 1, "#4f7f6c");
      // Schneehaube nur auf der Oberseite, mit Lücken
      if (snow && i > 2 && i < len - 3 && rr() < 0.74) {
        const sl = 3 + ((i + seed) % 5);
        R(p, x, y - 2 - (i % 3 === 0 ? 1 : 0), sl, 1, "#dfe9ec");
        if ((i + seed) % 3 !== 0) S(p, x + 1, y - 3 - (i % 3 === 0 ? 1 : 0), "#f4f9fb");
        if ((i + seed) % 7 === 0) S(p, x + sl, y - 1, "#b9cfd6");
      }
    }
  }
  // obere Krone: links und rechts dicht, Mitte nur schmale Äste
  bough(-6, 18, 172, 1, 1); bough(-8, 46, 142, 1, 2); bough(-4, 74, 112, 1, 11);
  bough(122, 10, 124, 1, 3); bough(96, 40, 86, 1, 12);
  bough(646, 16, 172, -1, 4); bough(648, 46, 146, -1, 5); bough(642, 74, 112, -1, 13);
  bough(520, 10, 116, -1, 6); bough(540, 40, 82, -1, 14);
  bough(206, 26, 84, 1, 7); bough(446, 24, 80, -1, 8);
  bough(286, 10, 66, 1, 9); bough(376, 12, 62, -1, 10);
  // Vordergrund nur Ecken: Wurzeln + Farne + Schneehäufchen
  L(p, 0, 340, 54, 346, "#2c2119", 5); L(p, 0, 337, 46, 342, "#4a3526", 2);
  E(p, 22, 335, 22, 3.6, "#cfdde2"); E(p, 16, 333.4, 12, 2, "#eef5f6");
  L(p, 640, 342, 588, 348, "#2c2119", 5); L(p, 640, 339, 596, 344, "#3a2b20", 2);
  E(p, 618, 337, 20, 3.4, "#cfdde2"); E(p, 624, 335.4, 11, 2, "#eef5f6");
  frostFern(30, 350, 1.05); frostFern(606, 352, 1.05);
  // niedriges Nebelband über dem Boden
  for (let i = 0; i < 5; i++) E(p, 70 + i * 125, 286 + (i % 2) * 8, 98, 9, C("#8fb2b8", 20));
  return p;
}

/* ============================================================
   Gebiet 4: Frostlichtung („Nachtmarkt“) – Winternacht am Markt
   ============================================================ */

function bgFrost() {
  const p = new Px(W, H);
  const rng = mulberry32(304);
  // Nachthimmel
  grad(p, 0, 0, W, 220, [0, "#0e1730"], [0.35, "#1a2b4a"], [0.7, "#2c4568"], [1, "#4a6684"]);
  // Sterne
  for (let i = 0; i < 90; i++) {
    const x = (rng() * W) | 0, y = 6 + ((rng() * 150) | 0);
    const b = rng();
    if (b < 0.12) { S(p, x, y, "#ffffff"); S(p, x - 1, y, "#c3d2de"); S(p, x + 1, y, "#c3d2de"); S(p, x, y - 1, "#c3d2de"); S(p, x, y + 1, "#c3d2de"); }
    else S(p, x, y, b < 0.45 ? "#f3e6c8" : "#c3d2de");
  }
  // Mond mit Hof
  for (let r = 46; r >= 26; r -= 6) E(p, 96, 58, r, r, C("#cfe3f5", 12));
  E(p, 96, 58, 24, 24, "#e9f1f7");
  E(p, 87, 50, 20, 20, "#ffffff");
  E(p, 108, 66, 6, 5, "#c9d9e6"); E(p, 88, 70, 4, 3, "#cfdfea"); E(p, 100, 44, 4, 3, "#d7e4ee");
  // weiches Polarlicht (3 Bänder, ausfransend)
  runAuroraBand(p, 118, 12, 0.4, "#4fbf9a", 8, 70);
  runAuroraBand(p, 134, 14, 2.3, "#7a6fc4", 7, 58);
  runAuroraBand(p, 106, 9, 4.1, "#5f9fd0", 6, 48);
  // ferne verschneite Hügel
  E(p, 120, 200, 240, 62, "#3a5372");
  E(p, 110, 178, 130, 20, "#8ea3b0");
  E(p, 430, 204, 280, 70, "#33496a");
  E(p, 450, 180, 140, 22, "#93a8b6");
  E(p, 620, 196, 160, 60, "#3f5878");
  // ferne Schneetannen mit klaren Kappen (14–16, keine Streifen)
  for (let i = 0; i < 15; i++) {
    const x = 26 + i * 42 + ((rng() * 10) | 0);
    const base = 226 + ((rng() * 22) | 0);
    const h = 42 + rng() * 34;
    runFarPine(p, x, base, h, "#21433f", "#142c2c", "#dfeaf2", 40 + i);
  }
  // Schneeboden
  grad(p, 0, 236, W, 124, [0, "#dfe9ec"], [0.35, "#d3e0e6"], [0.8, "#c9d9e0"], [1, "#bfd2da"]);
  for (let i = 0; i < 46; i++) {
    const x = rng() * W, y = 244 + rng() * 106;
    E(p, x, y, 8 + rng() * 16, 2 + rng() * 3, C(i % 2 ? "#eef4f7" : "#b9cfd8", 90));
  }
  // gefrorener Teich (Ellipse 322,250, rx 62, ry 14) mit Ufer
  E(p, 322, 251, 68, 17, "#dfe9ec");
  E(p, 322, 250, 64, 15, "#8fbdd2");
  E(p, 322, 249, 58, 12, "#a9d4e6");
  E(p, 314, 246, 36, 6, "#cfeaf4");
  for (const [x0, y0, x1, y1] of [[282, 247, 306, 245], [296, 252, 326, 250], [318, 255, 342, 253], [338, 247, 360, 246]]) L(p, x0, y0, x1, y1, "#e6f7fb", 1);
  E(p, 280, 243, 9, 2.2, "#f4f9fb"); E(p, 366, 256, 8, 2, "#eef4f6");
  // festgefahrener Schneeweg y≈312 mit bläulichen Spurrillen
  runTrail(p, [[0, 310], [80, 313], [160, 311], [240, 308], [320, 309], [400, 312], [480, 312], [560, 309], [640, 312]], [26, 21, 15], rng, {
    edge: "#eef4f7", outer: "#a9c1d0", mid: "#c2d8e4", center: "#d8e7f1", ruts: C("#9fb8c8", 170), snow: "#f4f9fb", pebbles: 26,
    pebbleA: "#f4f9fb", pebbleB: "#93aabd", foot: C("#8fa6b6", 150), footHi: C("#eef4f7", 140),
  });
  // Marktbude mit Schrägdach-Perspektive, warmen Fenstern, Schnee, Eiszapfen, Schatten
  function stall(x, baseY, w, roofA, roofB, seed) {
    const rr = mulberry32(seed);
    const roofTop = baseY - 96, roofBot = baseY - 62, bodyTop = baseY - 62;
    runShadow(p, x + w * 0.62 + 10, baseY + 2, w * 0.72, 7, 92);
    // Körper
    R(p, x, bodyTop, w, 62, "#6b4a2f");
    R(p, x, bodyTop, w, 4, "#8b6542");
    R(p, x + w - 5, bodyTop, 5, 62, "#4b3524");
    // Fenster mit warmem Licht
    const wy = bodyTop + 14, wh2 = 28;
    R(p, x + 8, wy, w * 0.36, wh2, "#3a2a1c");
    R(p, x + 10, wy + 2, w * 0.36 - 4, wh2 - 4, "#ffcf6a");
    R(p, x + 12, wy + 4, w * 0.36 - 9, 5, "#fff3c4");
    R(p, x + w * 0.52, wy, w * 0.36, wh2, "#3a2a1c");
    R(p, x + w * 0.52 + 2, wy + 2, w * 0.36 - 4, wh2 - 4, "#ffcf6a");
    R(p, x + w * 0.52 + 4, wy + 4, w * 0.36 - 9, 5, "#fff3c4");
    // Fensterkreuze
    R(p, x + 8 + (w * 0.36) / 2 - 1, wy, 2, wh2, "#5a3f28");
    R(p, x + 8, wy + wh2 / 2 - 1, w * 0.36, 2, "#5a3f28");
    R(p, x + w * 0.52 + (w * 0.36) / 2 - 1, wy, 2, wh2, "#5a3f28");
    R(p, x + w * 0.52, wy + wh2 / 2 - 1, w * 0.36, 2, "#5a3f28");
    E(p, x + w * 0.5, wy + wh2 * 0.5, w * 0.62, 30, C("#ffcf6a", 30));
    // Theke / Verkleidung
    R(p, x - 2, baseY - 16, w + 4, 16, "#7a5a3d"); R(p, x - 2, baseY - 16, w + 4, 3, "#a07a52"); R(p, x - 2, baseY - 4, w + 4, 4, "#4b3524");
    for (let k = 6; k < w - 4; k += 12) R(p, x + k, baseY - 13, 1, 9, "#5e442e");
    // Schrägdach (Dachfläche sichtbar, Traufe vorn, Schneehaube, Überhang)
    for (let i = 0; i < 60; i++) {
      const t = i / 59;
      const yy = Math.round(roofTop + t * (roofBot - roofTop));
      const spread = Math.round(6 * (1 - t));
      const x0 = x - 6 - spread, ww = w + 12 + spread * 2;
      R(p, x0, yy, ww, 1, t < 0.16 ? "#f4f9fb" : t < 0.42 ? "#dfe9ec" : "#c9d9e0");
    }
    // Traufe mit Streifen
    for (let k = 0; k < w + 12; k += 2) R(p, x - 6 + k, roofBot, 2, 6, ((k / 2) | 0) % 2 ? roofB : roofA);
    // Dachschräge: Streifenmuster auf der Dachfläche (leicht sichtbar unter Schnee)
    for (let k = 2; k < w + 8; k += 10) L(p, x + k, roofTop + 8, x + k - 6, roofBot - 2, C(((k / 10) | 0) % 2 ? roofA : roofB, 150), 2);
    // Schneeüberhang + Eiszapfen
    for (let k = 0; k < w + 14; k += 3) {
      if (rr() < 0.72) R(p, x - 7 + k, roofBot + 6, 3, 3, rr() < 0.4 ? "#ffffff" : "#e9f2f5");
    }
    for (let k = 4; k < w + 8; k += 7) { if (rr() < 0.55) { const len = 3 + ((k + seed) % 4); R(p, x - 3 + k, roofBot + 7, 2, len, "#cfe6ef"); S(p, x - 3 + k, roofBot + 7 + len, "#a9cbd8"); } }
    // Girlandenlämpchen an der Traufe
    for (let k = 10; k < w - 4; k += 16) { E(p, x + k, roofBot + 12, 5, 5, C("#ffd77a", 44)); R(p, x + k - 1, roofBot + 9, 3, 4, "#ffd77a"); S(p, x + k - 1, roofBot + 10, "#fff3c4"); }
    // Kontaktschatten
    E(p, x + w * 0.5, baseY + 2, w * 0.56, 3.4, C("#10202c", 110));
  }
  // Marktbogen (Boss-Kulisse) mittig: Pfosten x≈296 & 392, Fuß y=290, Scheitel y≈166
  for (const px of [296, 392]) {
    runShadow(p, px + 10, 291, 16, 3.4, 92);
    R(p, px - 4, 166, 8, 124, "#5a3f28");
    for (let k = 0; k < 124; k += 12) R(p, px - 4, 166 + k, 8, 6, ((k / 12) | 0) % 2 ? "#f6ead0" : "#c84a4a");
    R(p, px - 4, 166, 2, 124, "#e8c8b0"); R(p, px + 2, 166, 2, 124, "#3a2a1c");
    E(p, px, 164, 6, 2.4, "#f4f9fb");
  }
  for (let x = 292; x <= 396; x++) {
    const t = (x - 296) / 96;
    const arch = Math.sin(Math.max(0, Math.min(1, t)) * Math.PI);
    const y = 166 - Math.round(arch * 30);
    for (let d = 0; d < 9; d++) {
      const col = ((x / 2) | 0) % 2 ? "#f6ead0" : "#c84a4a";
      R(p, x, y + d, 1, 1, d > 6 ? "#8a3030" : col);
    }
    // Schneehaube auf dem Bogen
    if (x % 7 !== 3) { R(p, x, y - 3, 1, 3, "#e9f2f5"); if (x % 14 === 0) S(p, x, y - 4, "#ffffff"); }
  }
  // Schild am Bogen (nur Deko, keine lesbare Schrift)
  R(p, 330, 146, 28, 14, "#3a2a1c"); R(p, 332, 148, 24, 10, "#b98a52"); R(p, 332, 148, 24, 2, "#d5ab78");
  for (const [dx, dy] of [[344, 150], [341, 153], [347, 153], [344, 156]]) S(p, dx, dy, "#fff0c0");
  R(p, 333, 143, 22, 2.6, "#f4f9fb");
  // Lichterkette zwischen Pfosten (x 96..548, Durchhang y≈140..158)
  const glowDots = [];
  for (const px of [96, 548]) {
    runShadow(p, px + 4, 292, 8, 2.4, 84);
    R(p, px - 2, 136, 4, 156, "#5a3f28"); R(p, px - 2, 136, 1, 156, "#8b6542"); R(p, px + 1, 136, 1, 156, "#3a2a1c");
    E(p, px, 135, 4.4, 2, "#f4f9fb"); S(p, px, 134, "#ffffff");
  }
  for (let x = 96; x <= 548; x++) {
    const t = (x - 96) / 452;
    const y = 146 + Math.round(Math.sin(t * Math.PI) * 18);
    S(p, x, y, "#2a2118");
    if (x % 3 === 0) S(p, x, y - 1, "#dfe9ec");
    if ((x - 96) % 38 === 19) {
      R(p, x, y + 1, 1, 3, "#3a2a1c");
      E(p, x, y + 8, 5, 5.4, C("#ffd77a", 46));
      R(p, x - 2, y + 5, 4, 5, "#ffcf6a"); R(p, x - 1, y + 4, 2, 2, "#fff3c4");
      glowDots.push([x, y + 6]);
    }
  }
  // Laternenpfosten am Weg (112,296) und (512,296) – außerhalb der Figuren
  for (const lx of [112, 512]) {
    runShadow(p, lx + 8, 297, 14, 3, 90);
    R(p, lx - 2, 250, 4, 46, "#3a2a1c"); R(p, lx - 2, 250, 1, 46, "#6b4f36");
    R(p, lx - 7, 242, 14, 9, "#3a2a1c"); R(p, lx - 5, 244, 10, 6, "#ffd77a"); R(p, lx - 2, 245, 4, 4, "#fff3c4");
    R(p, lx - 8, 240, 16, 3, "#4b3727"); E(p, lx - 6, 240, 6, 1.6, "#dfe9ec");
    E(p, lx, 268, 30, 28, C("#ffd77a", 24));
  }
  E(p, 112, 296, 26, 3.2, C("#ffd77a", 26)); E(p, 512, 296, 26, 3.2, C("#ffd77a", 26));
  // Verkaufswagen links und rechts
  stall(12, 290, 92, "#c84a4a", "#f6ead0", 7);
  stall(560, 292, 74, "#4f86a8", "#f6ead0", 9);
  // Schlitten links (72,304)
  (function sled(sx, sy) {
    runShadow(p, sx + 8, sy + 1, 18, 3, 90);
    // Kufen
    L(p, sx - 13, sy + 1, sx + 12, sy + 1, "#3a2a1c", 2);
    L(p, sx - 13, sy, sx - 17, sy - 3, "#3a2a1c", 2);
    L(p, sx + 10, sy, sx + 13, sy - 4, "#3a2a1c", 2);
    // Streben
    for (const dx of [-9, -2, 6]) { R(p, sx + dx, sy - 7, 2, 8, "#5a4029"); }
    // Sitzfläche / Kasten
    R(p, sx - 11, sy - 11, 25, 5, "#8b6542"); R(p, sx - 11, sy - 11, 25, 2, "#b98f5e"); R(p, sx + 11, sy - 11, 3, 5, "#5a4029");
    R(p, sx - 12, sy - 7, 27, 2, "#6b4a2f");
    // Schnee
    R(p, sx - 10, sy - 13, 16, 2.4, "#f4f9fb"); R(p, sx - 6, sy - 14, 9, 1.2, "#ffffff");
  })(72, 306);
  // Schneemann rechts (532,298)
  (function snowman(sx, sy) {
    runShadow(p, sx + 6, sy + 1, 16, 3.2, 92);
    // untere Kugel
    E(p, sx, sy - 8, 11, 9, "#dfe9ec"); E(p, sx - 3, sy - 11, 8, 6, "#f4f9fb"); E(p, sx + 4, sy - 5, 6, 4, "#b9cfd8");
    // mittlere Kugel
    E(p, sx, sy - 20, 8, 7.4, "#e9f2f5"); E(p, sx - 2.4, sy - 22, 5.4, 4.6, "#ffffff"); E(p, sx + 3, sy - 18, 4, 3, "#b9cfd8");
    // Kopf
    E(p, sx, sy - 30, 6.2, 5.8, "#f4f9fb"); E(p, sx - 1.6, sy - 31.4, 4, 3.4, "#ffffff"); E(p, sx + 2.4, sy - 29, 3, 2.4, "#c2d6de");
    // Kohleaugen + Mund
    S(p, sx - 2, sy - 31, "#1e1c1a"); S(p, sx + 2, sy - 31, "#1e1c1a");
    S(p, sx - 3, sy - 28, "#1e1c1a"); S(p, sx - 1, sy - 27, "#1e1c1a"); S(p, sx + 1, sy - 27, "#1e1c1a"); S(p, sx + 3, sy - 28, "#1e1c1a");
    // Karottennase
    R(p, sx - 8, sy - 30, 5, 2, "#e8843a"); S(p, sx - 9, sy - 30, "#c96a2a");
    // Knöpfe
    S(p, sx, sy - 20, "#1e1c1a"); S(p, sx, sy - 16, "#1e1c1a");
    // roter Schal
    R(p, sx - 6, sy - 25, 12, 3, "#c94a4a"); R(p, sx + 3, sy - 24, 3, 9, "#b03c3c"); S(p, sx - 5, sy - 25, "#e06969");
    // Zweigarme
    L(p, sx - 8, sy - 19, sx - 17, sy - 25, "#4b3727", 2); L(p, sx - 14, sy - 23, sx - 16, sy - 29, "#4b3727", 1);
    L(p, sx + 8, sy - 19, sx + 17, sy - 24, "#4b3727", 2); L(p, sx + 14, sy - 22, sx + 18, sy - 27, "#4b3727", 1);
  })(532, 298);
  // Geschenke mit Schleifen und Schnee (5)
  for (const [gx, gy, c, rib] of [[88, 304, "#c84a4a", "#f6ead0"], [96, 300, "#4f86a8", "#f6ead0"], [44, 308, "#6b9a58", "#f2cf5b"], [540, 308, "#c8861c", "#f6ead0"], [556, 313, "#9a5aa8", "#f2cf5b"]]) {
    runShadow(p, gx + 5, gy + 1, 7, 1.8, 84);
    R(p, gx - 4, gy - 8, 9, 8, c); R(p, gx - 4, gy - 8, 9, 2, C("#ffffff", 80));
    R(p, gx - 1, gy - 8, 2, 8, rib); R(p, gx - 4, gy - 5, 9, 2, rib);
    S(p, gx - 2, gy - 9, rib); S(p, gx + 1, gy - 9, rib);
    R(p, gx - 3, gy - 9, 6, 1.4, "#f4f9fb");
  }
  // Eiskristalle (eisblau) am Ufer / Wegesrand
  runCrystal(p, 94, 288, "eis", 1);
  runCrystal(p, 250, 266, "eis", 2);
  runCrystal(p, 590, 304, "eis", 3);
  runCrystal(p, 60, 342, "eis", 4);
  // Schneewehen im Vordergrund nur in den Ecken
  E(p, 16, 350, 46, 10, "#e9f2f6"); E(p, 10, 348, 28, 6, "#ffffff");
  E(p, 628, 352, 44, 10, "#dfe9ee"); E(p, 634, 350, 26, 6, "#f4f9fb");
  E(p, 140, 360, 40, 7, "#e3edf2"); E(p, 486, 362, 44, 7, "#dbe7ee");
  // Glow der Lichterkette
  for (const [gx, gy] of glowDots) E(p, gx, gy, 11, 9, C("#ffd77a", 22));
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

function enemyShadow(p, ps, rx = 23, x = 57) {
  E(p, x + Math.round(ps.lunge * 0.5), 100, rx, 3.6, C("#0c161c", 96));
}

function drawBramble(p, f) {
  const ps = framePose(f);
  baseEnemy(p, ps, () => {
    // Wurzelfüße
    R(p, 45, 93, 5, 8 + ps.step, "#3d2c1f"); R(p, 44, 99 + ps.step, 9, 3, "#2a2018");
    R(p, 63, 93, 5, 8, "#3d2c1f"); R(p, 62, 99, 9, 3, "#2a2018");
    R(p, 44, 93, 2, 6, "#5c4630");
    // Dornenranken-Arme
    if (!ps.idle) {
      // Peitsche nach links vorn
      const ax = ps.lunge;
      L(p, 40, 74, 24 + ax, 66, "#2f3b2a", 4); L(p, 40, 73, 24 + ax, 65, "#4f6a40", 2);
      L(p, 24 + ax, 66, 12 + ax, 72, "#2f3b2a", 3); L(p, 24 + ax, 65, 13 + ax, 71, "#5f8a50", 1);
      for (const [tx, ty, dx, dy] of [[34 + ax, 68, -3, -5], [22 + ax, 66, -2, -6], [14 + ax, 71, -4, -3], [28 + ax, 73, -2, 5]]) L(p, tx, ty, tx + dx, ty + dy, "#b3a476", 1);
      E(p, 10 + ax, 72, 4, 4, "#3a2440"); S(p, 9 + ax, 70, "#8f6aa8"); S(p, 11 + ax, 74, "#5a3a66");
    } else {
      L(p, 40, 78, 26, 86, "#2f3b2a", 3); L(p, 40, 77, 27, 85, "#4f6a40", 1);
      L(p, 70, 78, 84, 86, "#2f3b2a", 3); L(p, 70, 77, 83, 85, "#3f5636", 1);
      for (const [tx, ty, dx, dy] of [[30, 85, -2, -4], [36, 88, -3, 3], [80, 85, 2, -4], [76, 88, 3, 3]]) L(p, tx, ty, tx + dx, ty + dy, "#b3a476", 1);
      E(p, 24, 87, 3.4, 3.4, "#3a2440"); S(p, 23, 86, "#8f6aa8");
      E(p, 86, 87, 3.4, 3.4, "#3a2440"); S(p, 85, 86, "#8f6aa8");
    }
    // Brombeerball aus Drupelet-Kugeln
    const balls = [
      [46, 68, 6.4, "#5a3a66"], [56, 64, 7, "#5a3a66"], [65, 68, 6.2, "#4a2e56"],
      [41, 77, 6.6, "#3a2440"], [51, 74, 7, "#4a2e56"], [61, 74, 7, "#3a2440"], [70, 77, 6, "#33203a"],
      [45, 85, 6.4, "#33203a"], [55, 84, 7, "#3a2440"], [65, 85, 6.4, "#2a1a30"],
      [50, 92, 5.6, "#2a1a30"], [60, 92, 5.6, "#2a1a30"],
    ];
    E(p, 56, 86, 19, 12, C("#0a1216", 60));
    for (const [bx, by, br, col] of balls) {
      E(p, bx, by, br, br, col);
      E(p, bx - br * 0.3, by - br * 0.34, br * 0.46, br * 0.4, col === "#5a3a66" ? "#8f6aa8" : col === "#4a2e56" ? "#75508a" : "#5f4070");
      S(p, bx - br * 0.42, by - br * 0.5, "#b692c8");
      E(p, bx + br * 0.3, by + br * 0.4, br * 0.5, br * 0.34, C("#140c1a", 70));
    }
    // Blattkappe mit Adern
    for (const [lx, ly, rx, ry, col, hi] of [[40, 54, 11, 6, "#3f6b45", "#5f8f58"], [53, 48, 13, 7, "#4e7f4a", "#77a85c"], [67, 53, 12, 7, "#3f6b45", "#5f8f58"], [60, 57, 11, 6, "#4e7f4a", "#77a85c"], [79, 58, 8, 5, "#35593c", "#4e7f4a"]]) {
      E(p, lx, ly, rx, ry, col);
      E(p, lx - rx * 0.2, ly - ry * 0.3, rx * 0.62, ry * 0.52, hi);
      L(p, lx - rx * 0.7, ly, lx + rx * 0.7, ly + 1, "#2c5334", 1);
    }
    // Schneehaube auf der Blattkappe
    E(p, 54, 42, 13, 3.4, "#dfe9ec"); E(p, 50, 40.6, 9, 2.4, "#f4f9fb"); S(p, 46, 39, "#ffffff");
    E(p, 68, 46, 8, 2.2, "#dfe9ec"); S(p, 66, 44, "#f4f9fb");
    // Augen (gelb, leuchten)
    if (ps.hurt) {
      L(p, 38, 70, 44, 76, "#fff3c4", 2); L(p, 44, 70, 38, 76, "#fff3c4", 2);
      L(p, 48, 70, 54, 76, "#fff3c4", 2); L(p, 54, 70, 48, 76, "#fff3c4", 2);
    } else if (ps.blink) {
      R(p, 38, 74, 7, 1, "#f2cf4a"); R(p, 48, 74, 7, 1, "#f2cf4a");
    } else {
      E(p, 41, 73, 4.6, 4.8, "#3a2440"); E(p, 51, 73, 4.6, 4.8, "#3a2440");
      E(p, 41, 73, 3.6, 3.8, "#ffd84a"); E(p, 51, 73, 3.6, 3.8, "#ffd84a");
      R(p, 39, 72, 2, 4, "#2a1a14"); R(p, 49, 72, 2, 4, "#2a1a14");
      S(p, 40, 71, "#fff8d0"); S(p, 50, 71, "#fff8d0");
      S(p, 42, 75, "#c99a2a"); S(p, 52, 75, "#c99a2a");
    }
    // Mund
    if (!ps.idle) {
      E(p, 45, 84, 6.4, 3.6, "#140e18"); S(p, 42, 83, "#fff3df"); S(p, 47, 83, "#fff3df"); S(p, 44, 86, "#7a3a4a");
    } else {
      L(p, 42, 84, 51, 85, "#1c1220", 1); S(p, 44, 86, "#8f6aa8");
    }
  }, "#1b1220");
  enemyShadow(p, ps, 23);
}

function drawFrog(p, f) {
  const ps = framePose(f);
  baseEnemy(p, ps, () => {
    // Hinterbeine (kräftig)
    E(p, 74, 88, 13, 9, "#2f6a3a"); E(p, 78, 82, 8, 6, "#3a7a37");
    E(p, 42, 90, 11, 7.4, "#3a7a37");
    // Körper
    E(p, 56, 78, 23, 16, "#3f8a3e");
    E(p, 53, 70, 17, 11, "#58a844");
    E(p, 54, 86, 16, 8.4, "#c6df86");
    E(p, 61, 82, 12, 8, "#3a7a37");
    E(p, 48, 68, 10, 6, "#6fbc55");
    // Reifsprenkel
    for (const [sx, sy] of [[38, 76], [46, 82], [58, 68], [66, 74], [70, 66], [50, 62], [30, 84], [63, 80]]) S(p, sx, sy, "#dff3e6");
    for (const [sx, sy] of [[40, 78], [60, 70], [67, 76], [32, 86]]) S(p, sx, sy, "#a9d9c0");
    // Hinterfuß
    E(p, 80, 94, 10, 3.4, "#2a5a32"); E(p, 39, 94, 9, 3.2, "#2f6a3a");
    // Augen (gelb mit dunkler Pupille)
    E(p, 38, 64, 6.6, 6.6, "#2f6a3a"); E(p, 50, 62, 6.6, 6.6, "#2f6a3a");
    if (ps.hurt) {
      L(p, 34, 61, 41, 67, "#fff3c4", 2); L(p, 41, 61, 34, 67, "#fff3c4", 2);
      L(p, 46, 59, 53, 65, "#fff3c4", 2); L(p, 53, 59, 46, 65, "#fff3c4", 2);
    } else if (ps.blink) {
      R(p, 34, 64, 8, 1, "#1e2a1e"); R(p, 46, 62, 8, 1, "#1e2a1e");
    } else {
      E(p, 38, 64, 4.6, 4.8, "#f0b83a"); E(p, 50, 62, 4.6, 4.8, "#f0b83a");
      R(p, 36, 63, 2.2, 4, "#2a2118"); R(p, 48, 61, 2.2, 4, "#2a2118");
      S(p, 36, 62, "#fffbe0"); S(p, 48, 60, "#fffbe0");
    }
    // Mund
    L(p, 30, 77, 48, 80, "#22483f", 2);
    if (!ps.idle) {
      R(p, 30, 80, 17, 5, "#6a2438"); R(p, 32, 79, 12, 2, "#e87d92"); S(p, 35, 83, "#f6b8c4");
    } else {
      S(p, 32, 79, "#c6df86"); S(p, 34, 80, "#c6df86");
    }
    // Seerosenblatt mit Schneehaube + gefrorene Blüte
    E(p, 68, 58, 15, 5.6, "#2f6a4a"); E(p, 68, 56, 12, 3.6, "#3f8a5a");
    L(p, 68, 56, 80, 54, "#2f6a4a", 1);
    E(p, 64, 53.6, 8, 2.2, "#dfe9ec"); E(p, 62, 52.6, 5, 1.4, "#f4f9fb");
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2;
      E(p, 74 + Math.cos(a) * 3.6, 50 + Math.sin(a) * 2.2, 2.6, 1.8, "#a9d9e6");
    }
    E(p, 74, 50, 2.2, 1.8, "#e6f7ff");
    // Vorderbeine mit Zehen
    R(p, 44, 90, 8, 4.4, "#3a7a37"); R(p, 35, 92, 13, 4, "#2f6a3a"); S(p, 35, 94, "#22483f"); S(p, 38, 95, "#22483f");
    R(p, 65, 91, 8, 4, "#3a7a37"); R(p, 70, 93, 13, 4, "#2f6a3a"); S(p, 80, 95, "#22483f");
    // Zunge beim Angriff mit Frost-Puff
    if (!ps.idle) {
      const ty = 84 + (f === 5 ? 2 : 0) + (f === 6 ? 3 : 0);
      L(p, 32, 82, 18, ty, "#e87d92", 3); L(p, 32, 81, 19, ty - 1, "#f6a8bc", 1);
      E(p, 16, ty + 1, 4.4, 2.8, "#e87d92"); E(p, 15, ty, 2.2, 1.4, "#f6a8bc");
      for (const [fx, fy] of [[11, ty - 4], [15, ty - 6], [8, ty + 2], [20, ty - 5], [13, ty + 5]]) S(p, fx, fy, "#dff4ff");
    }
  }, "#173022");
  enemyShadow(p, ps, 25);
}

function drawCrab(p, f, elite) {
  const ps = framePose(f);
  const pal = elite
    ? { shell: "#4a4f58", shellHi: "#7b8490", shellDk: "#2f343c", moss: "#5c8a43", mossHi: "#8fbf68", claw: "#c98f38", clawHi: "#ffd27a", clawDk: "#8a5c22", eye: "#ff6a5a", leg: "#363c44" }
    : { shell: "#7e858b", shellHi: "#aab2b8", shellDk: "#5d646a", moss: "#6fa04a", mossHi: "#9cc76a", claw: "#e0a94a", clawHi: "#ffd27a", clawDk: "#9a6b2c", eye: "#ffe27a", leg: "#5d646a" };
  const big = elite ? 1.14 : 1;
  baseEnemy(p, ps, () => {
    const cx = 60, cy = 78;
    // Beine
    for (const [x, y, dx] of [[46, 88, -4], [56, 92, -1], [68, 92, 3], [78, 88, 6], [84, 82, 6]]) {
      L(p, x, y, x + dx * big, 98 + (ps.step && x % 2 ? 1 : 0), pal.leg, 2);
      R(p, Math.round(x + dx * big) - 3, 98, 6, 2, pal.leg);
    }
    // Steinschale
    E(p, cx, cy, 25 * big, 17 * big, pal.shell);
    E(p, cx - 5, cy - 6, 19 * big, 11 * big, pal.shellHi);
    E(p, cx - 8, cy - 9, 11 * big, 5 * big, C("#c9d2d8", 120));
    E(p, cx + 8, cy + 6, 15 * big, 8 * big, pal.shellDk);
    // Risse
    L(p, 52, 64, 58, 72, pal.shellDk, 1); L(p, 58, 72, 55, 79, pal.shellDk, 1); L(p, 66, 66, 74, 74, pal.shellDk, 1); L(p, 70, 80, 76, 86, pal.shellDk, 1);
    // Moosfleck
    E(p, 74, 67, 10, 5, pal.moss); S(p, 70, 65, pal.mossHi); S(p, 76, 64, pal.mossHi); S(p, 78, 69, "#4c7a3e");
    // Schneekappe auf der Schale + Schneekamm bei Elite
    E(p, cx - 4, cy - 17 * big, 19 * big, 4.6, "#dfe9ec");
    E(p, cx - 8, cy - 19 * big, 12 * big, 2.8, "#f4f9fb");
    S(p, cx - 12, cy - 21 * big, "#ffffff");
    E(p, cx + 12 * big, cy - 12 * big, 8, 2.4, "#dfe9ec");
    if (elite) {
      for (let i = 0; i < 4; i++) { const sx = 44 + i * 8; R(p, sx, 47 - (i % 2), 3, 7, "#dfe9ec"); S(p, sx + 1, 46 - (i % 2), "#ffffff"); }
    }
    // Augen (auf Stielen)
    if (ps.hurt) {
      L(p, 42, 74, 48, 80, "#fff3c4", 2); L(p, 48, 74, 42, 80, "#fff3c4", 2);
      L(p, 54, 74, 60, 80, "#fff3c4", 2); L(p, 60, 74, 54, 80, "#fff3c4", 2);
    } else if (ps.blink) {
      R(p, 43, 78, 6, 1, pal.eye); R(p, 55, 78, 6, 1, pal.eye);
    } else {
      R(p, 45, 72, 2, 5, pal.leg); R(p, 57, 72, 2, 5, pal.leg);
      E(p, 46, 71, 4, 4, pal.eye); E(p, 58, 71, 4, 4, pal.eye);
      R(p, 44, 70, 2, 3.4, "#2a2118"); R(p, 56, 70, 2, 3.4, "#2a2118");
      S(p, 45, 69, "#fffbe0"); S(p, 57, 69, "#fffbe0");
    }
    // Scheren (golden-bernstein)
    if (!ps.idle) {
      L(p, 38, 80, 22, 66, pal.claw, 4); L(p, 38, 79, 23, 65, pal.clawHi, 1);
      E(p, 18, 61, 10 * big, 9 * big, pal.claw); E(p, 14, 57, 6 * big, 5 * big, pal.clawHi);
      R(p, 5, 59, 13 * big, 5, pal.clawHi); R(p, 6, 59, 8, 2, "#fff3c4");
      R(p, 11, 59, 4, 6, pal.claw); E(p, 17, 69, 4.4, 3.2, pal.clawDk);
      for (const [fx, fy] of [[2, 56], [10, 52], [4, 68]]) S(p, fx, fy, "#fff3c4");
    } else {
      L(p, 40, 81, 28, 85, pal.claw, 4); L(p, 40, 80, 29, 84, pal.clawHi, 1);
      E(p, 24, 84, 8 * big, 7 * big, pal.claw); E(p, 21, 82, 4.6 * big, 3.4 * big, pal.clawHi);
      R(p, 13, 84, 11 * big, 4, pal.clawHi); R(p, 14, 84, 7, 1.6, "#fff3c4");
      R(p, 18, 84, 5, 5, pal.claw);
    }
    // rechte Schere hinter dem Körper
    L(p, 78, 84, 90, 90, pal.claw, 4); L(p, 78, 83, 90, 89, pal.clawHi, 1);
    E(p, 93, 90, 7 * big, 6 * big, pal.claw); E(p, 90, 87, 4 * big, 3 * big, pal.clawHi);
    R(p, 86, 90, 12, 4, pal.clawHi); R(p, 91, 88, 4, 8, pal.clawDk);
  }, elite ? "#161a20" : "#1d232a");
  enemyShadow(p, ps, elite ? 27 : 24);
}

function drawCrow(p, f, frost) {
  const ps = framePose(f);
  const pal = frost
    ? { body: "#8fc3e6", hi: "#d9effa", dk: "#5f93bd", belly: "#f4fbff", beak: "#f0c050", beakDk: "#b98826", eye: "#8fe8ff", wing: "#6fa6d0", wingHi: "#b5dcf2" }
    : { body: "#2c2f52", hi: "#414878", dk: "#1b1d36", belly: "#a8c4d8", beak: "#e0a33a", beakDk: "#a36e20", eye: "#b18cff", wing: "#363c64", wingHi: "#565e92" };
  const outline = frost ? "#1c2c44" : "#14152a";
  baseEnemy(p, ps, () => {
    // Hintere Schwanzfedern
    for (let i = 0; i < 4; i++) E(p, 71 + i * 5, 78 + (i % 2) * 2, 8 - i, 3.4, i < 2 ? pal.wing : pal.dk);
    // Beine
    L(p, 53, 87, 49, 98, pal.beak, 2); L(p, 46, 98, 54, 98, pal.beakDk, 1);
    L(p, 60, 87, 57, 98, pal.beakDk, 2); L(p, 54, 98, 62, 98, pal.beakDk, 1);
    // Körper
    E(p, 56, 73, 18, 16, pal.body);
    E(p, 49, 80, 12, 8.4, pal.belly);
    E(p, 64, 68, 12, 8.6, pal.hi);
    E(p, 59, 83, 11, 7, pal.dk);
    // Brustfedern
    for (const [fx, fy] of [[46, 78], [53, 82], [60, 78], [50, 73]]) S(p, fx, fy, frost ? "#ffffff" : "#d5e6f2");
    // Kopf links
    E(p, 39, 62, 11, 9.6, pal.body);
    E(p, 36, 58, 7.4, 6.2, pal.hi);
    // Federschopf
    L(p, 44, 54, 50, 48, pal.dk, 2); L(p, 48, 55, 55, 51, pal.wingHi, 2); S(p, 50, 47, frost ? "#ffffff" : "#6f78a8");
    // Schnabel
    if (!ps.idle) {
      R(p, 18, 63, 15, 4.4, pal.beak); S(p, 19, 62, "#fff3c4"); R(p, 17, 67, 12, 2.4, pal.beakDk);
      S(p, 29, 66, "#fff3c4"); S(p, 26, 66, "#fff3c4");
      E(p, 18, 68, 4, 2.6, pal.beakDk); S(p, 16, 67, "#8a5c20");
    } else {
      R(p, 23, 64, 14, 3.6, pal.beak); S(p, 24, 63, "#fff3c4"); S(p, 24, 68, pal.beakDk);
      R(p, 33, 65, 5, 2, pal.beakDk);
    }
    // Auge
    E(p, 36, 61, 3.6, 3.6, "#1b1a2a");
    if (ps.hurt) {
      L(p, 33, 58, 39, 64, "#ffffff", 2); L(p, 39, 58, 33, 64, "#ffffff", 2);
    } else if (ps.blink) {
      R(p, 33, 61, 7, 1, pal.eye);
    } else {
      E(p, 36, 61, 2.8, 2.8, pal.eye); R(p, 35, 60, 1.6, 2.6, "#14121e"); S(p, 34, 59, "#ffffff");
    }
    // Flügel
    if (!ps.idle) {
      // Klingenflügel nach vorn (Angriff)
      for (let i = 0; i < 4; i++) {
        const wx = 46 - i * 7, wy = 54 + i * 5;
        L(p, 58, 66, wx, wy - 8, pal.wing, 4);
        L(p, 58, 65, wx, wy - 9, pal.wingHi, 2);
        L(p, wx, wy - 8, wx - 6, wy - 14, frost ? "#e6f7ff" : "#c9b8ff", 2);
      }
      E(p, 50, 62, 9, 7, pal.wing); E(p, 48, 59, 5, 4, pal.wingHi);
    } else {
      E(p, 62, 70, 13, 10, pal.wing);
      E(p, 60, 67, 9, 6.4, pal.wingHi);
      for (let i = 0; i < 3; i++) L(p, 58 + i * 4, 68, 66 + i * 5, 82, pal.dk, 1);
    }
    // Schneeflocken im Gefieder (Frostkrähe) bzw. Nebelkrähe helle Reifsprenkel
    for (const [sx, sy] of [[48, 66], [64, 56], [70, 76], [44, 84], [56, 90]]) {
      if (frost) { S(p, sx, sy, "#ffffff"); S(p, sx - 1, sy, "#dff4ff"); S(p, sx + 1, sy, "#dff4ff"); S(p, sx, sy - 1, "#dff4ff"); }
      else S(p, sx, sy, "#6f78a8");
    }
  }, outline);
  // weicher Nebelschwanz / Frostwolke (nach der Outline, halbtransparent)
  for (let i = 0; i < 4; i++) {
    E(p, 78 + i * 6 + Math.round(ps.lunge * 0.4), 76 + (i % 2) * 3 - ps.step + (ps.bob ? ps.bob : 0), 9 - i * 1.2, 4.4 - i * 0.4, C(frost ? "#e6f7ff" : "#8f9ac8", 70));
  }
  enemyShadow(p, ps, 24);
}

function drawWarden(p, f) {
  const ps = framePose(f);
  baseEnemy(p, ps, () => {
    const rage = f === 5 || f === 6;
    // Wurzelfüße
    for (const [x, y, dx] of [[44, 92, -8], [50, 96, -5], [62, 96, 5], [68, 92, 9]]) {
      L(p, x, y, x + dx, 100, "#3a2b1d", 3); L(p, x, y - 1, x + dx, 99, "#5e4530", 1);
    }
    // massiver Rindenkörper
    E(p, 56, 76, 25, 24, "#4b3727");
    E(p, 52, 70, 19, 18, "#7a5a3d");
    E(p, 64, 84, 16, 13, "#3a2b1d");
    E(p, 46, 62, 12, 10, "#8b6a48");
    // Rindenkerben
    for (const [rx, ry, rh] of [[44, 62, 12], [52, 88, 7], [66, 66, 14], [72, 82, 7], [58, 72, 9]]) R(p, rx, ry, 2, rh, "#2f2217");
    // Moosflecken
    for (const [mx, my, mr] of [[70, 60, 7], [42, 84, 6], [76, 76, 5]]) { E(p, mx, my, mr, mr * 0.5, "#4f7a45"); E(p, mx - 1, my - 1, mr * 0.5, mr * 0.24, "#7aaa5c"); }
    // Moosbart unter dem Mund
    for (const [bx, by, bh] of [[44, 82, 9], [49, 84, 12], [54, 85, 10], [59, 83, 8]]) {
      R(p, bx, by, 4, bh, "#4f7a45"); R(p, bx, by, 2, bh, "#6fa05c"); S(p, bx + 1, by + bh, "#3a5c38");
    }
    // Rosenkrone mit Schnee
    E(p, 56, 44, 21, 8, "#34503c");
    for (const [rx, ry, rr] of [[38, 44, 5.4], [47, 39, 6], [57, 37, 6.4], [67, 40, 6], [75, 46, 5.2]]) {
      E(p, rx, ry, rr, rr, "#c94a5a"); E(p, rx - 1.4, ry - 1.6, rr * 0.52, rr * 0.46, "#e87a86"); E(p, rx + 1.4, ry + 1.6, rr * 0.42, rr * 0.36, "#9a2f40"); S(p, rx, ry, "#7a2233");
      L(p, rx - 3, ry + 2, rx + 3, ry + 2, "#4f7a45", 1);
    }
    E(p, 54, 31, 16, 3.6, "#dfe9ec"); E(p, 50, 29.6, 10, 2.4, "#f4f9fb"); E(p, 68, 35, 8, 2, "#dfe9ec");
    // Dornenarme
    if (!ps.idle) {
      const ax = ps.lunge;
      L(p, 40, 68, 22 + ax, 60, "#4b3727", 6); L(p, 40, 66, 23 + ax, 58, "#7a5a3d", 2);
      L(p, 22 + ax, 60, 10 + ax, 68, "#4b3727", 4); L(p, 22 + ax, 59, 11 + ax, 67, "#8b6a48", 1);
      for (const [tx, ty, dx, dy] of [[30 + ax, 63, -4, -5], [18 + ax, 61, -3, -6], [11 + ax, 68, -5, 2], [26 + ax, 68, -3, 5]]) L(p, tx, ty, tx + dx, ty + dy, "#e6efe4", 2);
      E(p, 8 + ax, 69, 4.4, 4.4, "#4b3727"); E(p, 7 + ax, 68, 2.4, 2.4, "#8b6a48");
    } else {
      L(p, 40, 70, 22, 82, "#4b3727", 5); L(p, 40, 69, 23, 81, "#7a5a3d", 2);
      L(p, 72, 70, 88, 82, "#4b3727", 5); L(p, 72, 69, 87, 81, "#6b4f37", 2);
      for (const [tx, ty, dx, dy] of [[30, 76, -3, -5], [26, 82, -4, 2], [82, 76, 3, -5], [86, 82, 4, 2], [36, 82, -2, 4]]) L(p, tx, ty, tx + dx, ty + dy, "#e6efe4", 2);
      E(p, 20, 83, 3.6, 3.6, "#4b3727"); E(p, 90, 83, 3.6, 3.6, "#4b3727");
    }
    // Augen (orange, rasen rot)
    if (ps.hurt) {
      L(p, 38, 60, 44, 66, "#fff3c4", 2); L(p, 44, 60, 38, 66, "#fff3c4", 2);
      L(p, 48, 60, 54, 66, "#fff3c4", 2); L(p, 54, 60, 48, 66, "#fff3c4", 2);
    } else if (ps.blink) {
      R(p, 38, 64, 7, 1, "#ff9a3a"); R(p, 48, 64, 7, 1, "#ff9a3a");
    } else {
      E(p, 41, 63, 4.8, 4.2, "#2f2217"); E(p, 51, 63, 4.8, 4.2, "#2f2217");
      E(p, 41, 63, 3.6, 3.2, rage ? "#ff5f4a" : "#ff9a3a"); E(p, 51, 63, 3.6, 3.2, rage ? "#ff5f4a" : "#ff9a3a");
      R(p, 39, 62, 2, 3, "#2a1a12"); R(p, 49, 62, 2, 3, "#2a1a12");
      S(p, 40, 61, "#fff3c4"); S(p, 50, 61, "#fff3c4");
    }
    // Mund wie ein Astloch
    E(p, 46, 77, 7, 4.4, "#1c130d"); R(p, 40, 76, 12, 2, "#33231a");
    if (!ps.idle) { S(p, 42, 76, "#f6ead0"); S(p, 48, 76, "#f6ead0"); }
  }, "#231810");
  enemyShadow(p, ps, 27);
}

function drawGiant(p, f) {
  const ps = framePose(f);
  baseEnemy(p, ps, () => {
    // Beine aus Eisblöcken
    for (const [bx, hi] of [[30, 38], [60, 66]]) {
      R(p, bx, 84, 20, 16, "#4f8fc4"); R(p, bx, 84, 7, 16, "#7fb8e0"); R(p, bx + 2, 86, 2, 10, "#c7e8fb"); R(p, bx + 13, 84, 7, 16, "#3a6f9e");
      R(p, bx - 2, 97, 25, 4, "#2c567c"); R(p, bx - 2, 97, 25, 1, "#4f8fc4");
      E(p, bx + 2, 95, 5, 2, "#dfe9ec");
    }
    // massiger Körper aus Eisblöcken
    E(p, 56, 68, 29, 27, "#4f8fc4");
    E(p, 50, 63, 21, 20, "#7fb8e0");
    E(p, 46, 58, 13, 12, "#a9d6ef");
    E(p, 66, 80, 19, 14, "#3a6f9e");
    E(p, 60, 86, 14, 9, "#2f5d88");
    // Kanten / Blockfugen
    L(p, 38, 58, 50, 70, "#2c567c", 2); L(p, 50, 70, 44, 88, "#2c567c", 2); L(p, 64, 50, 74, 64, "#2c567c", 2); L(p, 74, 64, 82, 80, "#2c567c", 2);
    for (const [hx, hy] of [[40, 50], [58, 46], [46, 74], [70, 62], [34, 68]]) S(p, hx, hy, "#d9f1ff");
    // Schulterblöcke
    E(p, 29, 50, 15, 13, "#4f8fc4"); E(p, 31, 46, 10, 7, "#7fb8e0"); E(p, 27, 43, 5, 3.4, "#b5dcf2");
    E(p, 83, 48, 15, 13, "#4f8fc4"); E(p, 85, 44, 10, 7, "#7fb8e0"); E(p, 82, 41, 5, 3.4, "#b5dcf2");
    // Schneekappe auf Kopf/Schultern
    E(p, 48, 34, 23, 8, "#eef6ff"); E(p, 44, 31, 15, 6, "#ffffff"); E(p, 63, 37, 17, 5, "#cfe3f2");
    for (const x of [27, 36, 47, 59, 70, 80]) E(p, x, 41 + ((x / 4) % 2), 4.4, 3.2, "#f4faff");
    // Eiszapfenbart
    for (const [x, y, len] of [[39, 55, 14], [45, 57, 19], [52, 58, 16], [59, 56, 14], [32, 54, 9], [66, 57, 9]]) {
      R(p, x, y, 4, len, "#cfe8f8"); R(p, x, y, 1.4, len, "#ffffff"); S(p, x + 1, y + len, "#a3cbe6"); S(p, x + 2, y + len - 1, "#8fbde0");
    }
    // Augen
    if (ps.hurt) {
      L(p, 39, 49, 46, 56, "#e8fbff", 2); L(p, 46, 49, 39, 56, "#e8fbff", 2);
      L(p, 54, 49, 61, 56, "#e8fbff", 2); L(p, 61, 49, 54, 56, "#e8fbff", 2);
    } else if (ps.blink) {
      R(p, 40, 52, 7, 1, "#8fe2ff"); R(p, 55, 52, 7, 1, "#8fe2ff");
    } else {
      const hot = !ps.idle;
      E(p, 42, 52, 4.8, 4.2, "#1f3c54"); E(p, 57, 52, 4.8, 4.2, "#1f3c54");
      E(p, 42, 52, 3.8, 3.4, hot ? "#bfeaff" : "#8fe2ff"); E(p, 57, 52, 3.8, 3.4, hot ? "#bfeaff" : "#8fe2ff");
      R(p, 40, 51, 2, 3.2, "#16304a"); R(p, 55, 51, 2, 3.2, "#16304a");
      S(p, 41, 50, "#ffffff"); S(p, 56, 50, "#ffffff");
    }
    // warme Laterne als Herz
    R(p, 54, 67, 2, 4, "#2a2018");
    E(p, 55, 79, 12, 12, C("#f4b552", 64)); E(p, 55, 79, 7, 7, C("#ffe08a", 80));
    R(p, 49, 74, 12, 14, "#3a2a1c"); R(p, 50, 73, 10, 2, "#4b3727"); R(p, 51, 76, 8, 10, "#ffcf6a"); R(p, 52, 77, 3, 5, "#fff3c4"); R(p, 57, 78, 1.4, 6, "#e8a940");
    R(p, 49, 87, 12, 2, "#4b3727");
    // Arme / Fäuste
    if (!ps.idle) {
      E(p, 25, 66, 15, 12, "#4f8fc4"); E(p, 21, 63, 9, 7, "#7fb8e0");
      E(p, 12, 72, 14, 13, "#5f9fd0"); E(p, 9, 69, 8, 7, "#a9d6ef"); E(p, 7, 79, 7, 5, "#3a6f9e");
      for (const [x, y] of [[4, 63], [14, 57], [2, 73], [20, 62]]) { E(p, x, y, 3.4, 3.4, "#e8fbff"); S(p, x, y, "#ffffff"); S(p, x + 2, y + 2, "#a9d6ef"); }
    } else {
      E(p, 24, 70, 10, 15, "#4f8fc4"); E(p, 22, 65, 6, 9, "#7fb8e0"); E(p, 24, 83, 11, 10, "#5f9fd0"); E(p, 22, 80, 5, 5, "#a9d6ef");
      E(p, 88, 70, 10, 15, "#4f8fc4"); E(p, 90, 65, 6, 9, "#7fb8e0"); E(p, 88, 83, 11, 10, "#5f9fd0"); E(p, 90, 80, 5, 5, "#a9d6ef");
    }
    // Schneeflocken am Körper
    for (const [x, y] of [[36, 76], [44, 88], [70, 62], [75, 72], [53, 46], [64, 42], [30, 56]]) { S(p, x, y, "#eef8ff"); S(p, x + 1, y, "#ffffff"); }
    // Eiszapfen an den Schultern
    for (const x of [20, 26, 84, 90]) { R(p, x, 58, 3, 5, "#cfe8f8"); S(p, x + 1, 63, "#8fbde0"); }
  }, "#122338");
  enemyShadow(p, ps, 32);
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
  if (OVERHAUL_WILD.wild) wildHubHorizon(p, rng);
  else {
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
  }
  if (OVERHAUL_WILD.wild) wildHubGround(p, rng);
  else {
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
  if (OVERHAUL_WILD.wild) wildHubTrailPolish(p, rng);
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
  if (OVERHAUL_WILD.wild) wildHubFire(p);
  else {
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
  }
  // Sitzklotz links neben dem Feuer (Platz fürs Lieblingstier bleibt frei bei x≈166)
  if (OVERHAUL_WILD.wild) wildHubProps(p);
  else {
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
  if (OVERHAUL_WILD.wild) wildHubFlora(p, rng, blocked, nearTrail);
  else {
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
  }
  // Vordergrund-Büsche mit Schnee
  if (OVERHAUL_WILD.wild) { wildHubForeBushes(p, rng); return p; }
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
  if (OVERHAUL_WILD.meadow) wildMeadowGround(p, rng, W);
  else {
  R(p, 0, 112, W, 248, "#6c8a62");
  for (let y = 110; y < 126; y++) R(p, 0, y, W, 1, C("#7c987c", Math.round(130 * (1 - (y - 110) / 16))));
  const patchCols = ["#76956a", "#61805a", "#82a078", "#5a7754", "#729068", "#8aa37f"];
  for (let i = 0; i < 78; i++) {
    const x = rng() * W, y = 126 + rng() * 230, rx = 20 + rng() * 50, ry = 8 + rng() * 17;
    E(p, x, y, rx, ry, C(patchCols[(rng() * patchCols.length) | 0], 46));
  }
  }

  /* ---------- 4. Baumreihe am Horizont (mit Schneise für den Nordweg) ---------- */
  if (OVERHAUL_WILD.meadow) wildMeadowHorizonTrees(p, rng, W, wildSnowPine);
  else {
  for (let i = 0; i < 24; i++) {
    const x = 8 + i * 28 + ((rng() * 8) | 0);
    if (x > 190 && x < 242) continue; // Schneise für den Nordweg
    if (x > 520) continue; // Platz für den Felsberg
    const h = 28 + rng() * 22;
    if (i % 4 === 0) pine(p, x, 122, h, "#3f6154", "#315048", "#4a3528", "#cfdde4");
    else roundTree(p, x, 124, h, rng, "#4c382a", true);
  }
  }
  // dunkle Waldschneise, in der der Nordweg endet
  E(p, 216, 120, 21, 12, "#2f4a3c");
  E(p, 216, 121, 14, 8, "#3b5a48");

  /* ---------- 5. Felsberg mit Quelle oben rechts ---------- */
  if (OVERHAUL_WILD.meadow) wildMeadowMountain(p, rng, wildSnowPine);
  else {
  meadowMountain(p);
  // kleine Bäume am Bergfuß (rechts vom Bach)
  pine(p, 600, 166, 26, "#3f6154", "#315048", "#4a3528", "#e3eef4");
  roundTree(p, 536, 168, 26, rng, "#4c382a", true);
  E(p, 556, 164, 9, 2.4, "#e9f2f7");
  }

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
  if (OVERHAUL_WILD.meadow) wildMeadowPathPolish(p, paths, rng);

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
  if (OVERHAUL_WILD.meadow) {
    wildMeadowStream(p, rng, { streamAt, streamW, streamTotal });
  } else {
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
  if (OVERHAUL_WILD.meadow) {
    wildMeadowBigTree(p, rng);
    wildMeadowLeftTree(p, rng);
    wildMeadowFramePine(p, wildSnowPine);
  } else {
  bigMeadowTree(p, rng);
  roundTree(p, 64, 232, 126, rng, "#54402e");
  // großer rechter Rahmenbaum am Rand (vor dem Berg)
  pine(p, 630, 250, 96, "#3f6154", "#315048", "#4a3528", "#dbe8ee");
  }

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
  if (OVERHAUL_WILD.meadow) wildMeadowWellPolish(p, rng);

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
  if (OVERHAUL_WILD.meadow) wildMeadowSnowPatches(p, rng);
  else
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
  if (OVERHAUL_WILD.meadow) wildMeadowFlora(p, rng, blocked);
  else {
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

  }
  /* ---------- 15. Vordergrund: winterliche Büsche mit Schneehaube ---------- */
  if (OVERHAUL_WILD.meadow) { wildMeadowForeBushes(p, rng); return p; }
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


const RUN_CRYSTAL_DEFS = [
  { id: "beerenkristall", name: "Beerenkristall", area: "hain", kind: "beeren", colors: { light: "#ffe1e6", hi: "#ffb3bd", mid: "#d9576a", dark: "#8f2f45", glow: "#ff8a9a" } },
  { id: "erzkristall", name: "Erzkristall", area: "klamm", kind: "erz", colors: { light: "#fffbe6", hi: "#fff0b0", mid: "#e0b050", dark: "#9a6b2c", glow: "#ffd77a" } },
  { id: "mooskristall", name: "Mooskristall", area: "forst", kind: "moos", colors: { light: "#eefff0", hi: "#c9f2b8", mid: "#6fbf73", dark: "#2f7a52", glow: "#9fe6a0" } },
  { id: "eiskristall", name: "Eiskristall", area: "frost", kind: "eis", colors: { light: "#ffffff", hi: "#e6f7ff", mid: "#8fd4f0", dark: "#3f86c4", glow: "#bfeaff" } },
];
const RUN_CRYSTAL_POSITIONS = {
  hain: [[62, 278], [214, 264], [618, 272]],
  klamm: [[48, 244], [70, 206], [592, 238], [566, 208], [136, 300], [504, 300]],
  forst: [[64, 270], [116, 298], [506, 264], [604, 294], [44, 334]],
  frost: [[94, 288], [250, 266], [590, 304], [60, 342]],
};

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
    crystals: { defs: RUN_CRYSTAL_DEFS, positions: RUN_CRYSTAL_POSITIONS },
  };
  return { backgrounds, sheet, meta };
}
