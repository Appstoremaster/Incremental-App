// Runde 53: Stadt Moosstadt – visuelles Qualitäts-Upgrade und neues Straßennetz.
//
// Die Stadt bleibt in Identität, Palette, Architektur, Perspektive und Aufbau genau
// wie sie ist: dieselben Gebäude an denselben Plätzen, dieselben Farben, dieselben
// Hintergrundviertel, derselbe See, dieselben Figuren- und Tieranker.
// Überarbeitet werden nur die Ausführung und das Pflaster:
//   1. Wiese & Schneefeld: dichter, feiner texturiert (Sprenkel, Horste, Halme,
//      weiche Schneewehen) – gleiche Grüntöne wie bisher.
//   2. Straßennetz: klares Stadtstraßen-System mit definierten Bordsteinen,
//      Hauptstraße mit Bürgersteig, Marktplatz, Rathausplatz, Arena-/Ladenvorplatz,
//      Eiergasse, Ausstatter-Vorplatz und Parkbucht. Keine großen amorphen Flächen mehr.
//   3. Details & Möbel: Schneeflecken, Blumen, Schneewehen an Bordsteinen, Gully,
//      P-Schild, Laternen, Bänke, Poller, Pflanztröge und Hecke feiner gezeichnet.
//
// Die alte Fassung bleibt vollständig erhalten: OVERHAUL_CITY schaltet die neuen
// Zweige in tools/pixel-city.mjs ein/aus (jeder Zweig hat einen else-Zweig mit dem
// bisherigen Code). Bei false entsteht wieder das unveränderte alte Stadtbild.
//
// ---------------------------------------------------------------------------
// PALETTE (dokumentiert; bestehende Stadtpalette aus pixel-city.mjs, nur ergänzt)
// ---------------------------------------------------------------------------
// Wiese:   #8cb968 (hinten) · #82af61 · #79a75b · #6f9e55 (vorn)
//   Schatten #3f5f35 · Licht #ffffff · Halme #6c9456 #5c8450 #9cc27a #a9cf86 #4f7747
// Schnee:  #ffffff #f7fbfd #f4fafd #e9f2f8 #e3eef5 #cfe0ea #c9deec #c9dde9 #bcd3e2
// Kopfstein (Gassen, Vorplätze): Mörtel #6f6659 / #665e52 · Steine wie COBBLE
//   (Sand, Grau, Schiefer, Ziegel) · Fugen dunkel
// Bürgersteig: Platten #c4bcab #e2dbc9 #a29a89 · #bab2a1 #d8d1c0 #989080 · #c9c1b0
// Rathausplatz: Sandsteinplatten wie SLABS (#c3b08e #e0d0af #a08e70 …)
// Marktplatz: Bogenpflaster wie FAN + Granit-Einfassung #7f776a #958d7e #6b6458 #8a8172
// Arena/Laden/Eiergasse: Klinker wie BRICKS (#946552 #aa7c67 #74503f …)
// Parkbucht: #525b65 · Steine #8893a0 #7c8793 #949fab #828d99 · Linien #efe9dc
// Bordsteine: hell #ebe4d5 #dcd3c2 · Schatten #b3a999 #a79d8d · Fugen #8d8474
//   dunkel #9a9182 #8a8172 · Parkbucht kühl #9aa5b1 #8a95a1 #6d7884 #5b6570
// Kantschatten auf Gras: #1f3324 (leicht eingemischt)
// ---------------------------------------------------------------------------
import { C } from "./pixel-lib.mjs";
import { flower } from "./scene-kit.mjs";
import { makeCityBush } from "./pixel-trees.mjs";

/** Schalter: false stellt die alte Malweise (Code in pixel-city.mjs) wieder her. */
export const OVERHAUL_CITY = { landscape: true, streets: true, furniture: true };

export const CITY_PALETTE = {
  grass: { back: "#8cb968", base: "#82af61", front: "#79a75b", deep: "#6f9e55", dark: "#3f5f35", light: "#ffffff" },
  grassBlades: ["#6c9456", "#5c8450", "#9cc27a", "#a9cf86", "#4f7747"],
  snow: { white: "#ffffff", light: "#f7fbfd", soft: "#eef6fb", mid: "#e3eef5", shade: "#cfe0ea", blue: "#c9deec", deep: "#bcd3e2" },
  kerb: { hi: "#ebe4d5", hi2: "#dcd3c2", mid: "#b3a999", mid2: "#a79d8d", joint: "#8d8474", dark: "#9a9182", dark2: "#8a8172", coolHi: "#9aa5b1", coolHi2: "#8a95a1", coolMid: "#6d7884", coolDark: "#5b6570" },
};

/* ------------------------------------------------------------------ */
/* kleine Helfer                                                       */
/* ------------------------------------------------------------------ */
const S = (p, x, y, hex, a = 255) => p.set(x, y, C(hex, a));
const R = (p, x, y, w, h, hex, a = 255) => p.rect(x, y, w, h, C(hex, a));
const E = (p, cx, cy, rx, ry, hex, a = 255) => p.ellipse(cx, cy, rx, ry, C(hex, a));
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);

function hx(hex) {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
function hexMix(a, b, f) {
  const A = hx(a), B = hx(b);
  const r = Math.round(A[0] + (B[0] - A[0]) * f), g = Math.round(A[1] + (B[1] - A[1]) * f), bl = Math.round(A[2] + (B[2] - A[2]) * f);
  return "#" + ((1 << 24) | (r << 16) | (g << 8) | bl).toString(16).slice(1);
}
function pixHex(p, x, y) {
  if (!p.inBounds(x, y)) return null;
  const i = (y * p.w + x) * 4;
  if (p.d[i + 3] < 200) return null;
  return "#" + ((1 << 24) | (p.d[i] << 16) | (p.d[i + 1] << 8) | p.d[i + 2]).toString(16).slice(1);
}
// mischt einen Farbton in den vorhandenen Pixel (deckend, für Schatten/Schnee auf Wiese)
function blendPx(p, x, y, hex, f) {
  if (!p.inBounds(x, y)) return;
  const i = (y * p.w + x) * 4;
  if (p.d[i + 3] < 200) return;
  const c = hx(hex);
  p.set(x, y, [
    Math.round(p.d[i] + (c[0] - p.d[i]) * f),
    Math.round(p.d[i + 1] + (c[1] - p.d[i + 1]) * f),
    Math.round(p.d[i + 2] + (c[2] - p.d[i + 2]) * f),
    255,
  ]);
}
function hash2(x, y, s = 0) {
  let h = Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263) + Math.imul(s | 0, 1442695041);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
const isGrassHex = (hex) => {
  if (!hex) return false;
  const [r, g, b] = hx(hex);
  return g > r + 6 && g > b + 6;
};

/* ================================================================== */
/* 1. WIESE & SCHNEEFELD (Schritt 2 in makeCityBackground)            */
/* ================================================================== */
export function paintCityMeadow(p, rng) {
  const W = p.w, H = p.h;
  // Schneefeld im Hintergrund (weicher Verlauf wie bisher, dazu weiche Wehen)
  for (let y = 86; y < 152; y++) {
    const t = Math.min(1, (y - 86) / 50);
    const r0 = Math.round(232 + (212 - 232) * t), g0 = Math.round(241 + (226 - 241) * t), b0 = Math.round(244 + (234 - 244) * t);
    R(p, 0, y, W, 1, "#" + ((1 << 24) | (r0 << 16) | (g0 << 8) | b0).toString(16).slice(1));
  }
  // Schneewehen: lange, flache Wellen mit Lichtkante oben und blauem Schatten unten
  for (let y = 88; y < 148; y++) {
    for (let x = 0; x < W; x++) {
      const n = Math.sin(x * 0.021 + y * 0.31) * 0.55 + Math.sin(x * 0.053 - y * 0.19 + 1.4) * 0.35 + Math.sin(x * 0.011 + 2.1) * 0.35;
      if (n > 0.62) blendPx(p, x, y, "#fbfdfe", (n - 0.62) * 1.1);
      else if (n < -0.5) blendPx(p, x, y, "#c6d9e5", Math.min(0.42, (-0.5 - n) * 0.55));
      const h = hash2(x, y, 11);
      if (n > 0.35 && h > 0.9965 && y < 136) S(p, x, y, "#fbfdfe"); // feine Glitzerpunkte nur auf den Wehenkämmen
    }
  }
  // Wiese (unten satt, nach hinten heller) mit dichter Sprenkelstruktur
  for (let y = 124; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const t = Math.min(1, (y - 124) / 200);
      let col = y < 176 ? "#8cb968" : t < 0.55 ? "#82af61" : y > 330 ? "#6f9e55" : "#79a75b";
      // weiche Tonflecken (Licht- und Schattennester, kein Muster)
      const nest = Math.sin(x * 0.034 + y * 0.052) + Math.sin(x * 0.017 - y * 0.061 + 1.7) + Math.sin(y * 0.083 + x * 0.011 + 0.6);
      if (nest > 1.15) col = hexMix(col, "#a6cd7c", 0.34);
      else if (nest > 0.55) col = hexMix(col, "#98c271", 0.2);
      else if (nest < -1.2) col = hexMix(col, "#5f8c4a", 0.22);
      else if (nest < -0.55) col = hexMix(col, "#6b9a53", 0.14);
      // Sprenkel: dunkle und helle Einzelpixel, sehr dicht wie auf dem Hof
      const n1 = hash2(x, y, 1), n2 = hash2(x, y, 2);
      if (n1 < 0.085) col = hexMix(col, "#3f5f35", 0.24);
      else if (n1 < 0.17) col = hexMix(col, "#3f5f35", 0.13);
      if (n2 > 0.925) col = hexMix(col, "#ffffff", 0.17);
      else if (n2 > 0.84) col = hexMix(col, "#d6ecc0", 0.12);
      S(p, x, y, col);
    }
  }
  // Grasbüschel & Halme (dichter als bisher, in den bisherigen Grüntönen)
  const BL = ["#6c9456", "#5c8450", "#7fa763", "#9cc27a", "#a9cf86", "#4f7747", "#86b268"];
  for (let i = 0; i < 5200; i++) {
    const x = Math.round(rng() * W), y = Math.round(128 + rng() * (H - 130));
    const c = BL[(rng() * BL.length) | 0];
    S(p, x, y, c);
    if (rng() < 0.62) S(p, x, y - 1, rng() < 0.3 ? "#a9cf86" : c);
    if (rng() < 0.3) S(p, x + 1, y - (rng() < 0.5 ? 1 : 0), BL[(rng() * BL.length) | 0]);
    if (rng() < 0.16) S(p, x - 1, y, "#4f7747");
    if (rng() < 0.07) { S(p, x, y - 2, "#b6d89a"); S(p, x + 1, y - 1, "#7fa763"); }
  }
  // kleine Klee- und Blattnester
  for (let i = 0; i < 170; i++) {
    const x = Math.round(10 + rng() * (W - 20)), y = Math.round(134 + rng() * 214);
    S(p, x, y + 1, "#4f7c3f"); S(p, x - 1, y, "#7fae60"); S(p, x + 1, y, "#7fae60"); S(p, x, y - 1, "#9cc47a"); S(p, x, y, "#6f9e58");
  }
  // Schneekante am oberen Wiesenrand (unregelmäßig, mit Zapfen und dunklem Gras darunter)
  for (let x = 0; x < W; x++) {
    const d = 2 + Math.round(
      2.1 * Math.sin(x * 0.06) + 1.5 * Math.sin(x * 0.17 + 1.1) + 1.3 * Math.sin(x * 0.33) +
      0.9 * Math.sin(x * 0.71 + 2.3) + (hash2(x, 5, 7) - 0.5) * 1.6
    );
    for (let k = 0; k < d; k++) {
      const yy = 126 + k;
      const col = k === 0 ? "#ffffff" : k === 1 ? "#f7fbfd" : k === d - 1 ? "#cfe0ea" : k === d - 2 ? "#e3eef5" : (k + x) % 4 === 0 ? "#e9f2f8" : "#f7fbfd";
      S(p, x, yy, col);
    }
    // Schattenkante auf dem Gras unter der Schneekante + einzelne Halme, die in den Schnee stechen
    if (d >= 2) blendPx(p, x, 126 + d, "#3f5f35", 0.24);
    if ((x % 9 === 3) || hash2(x, 9, 3) > 0.9) { S(p, x, 126 + Math.max(0, d - 2), "#6c9456"); S(p, x, 126 + Math.max(0, d - 3), "#4f7747"); }
    if (hash2(x, 4, 2) > 0.93) S(p, x, 125 + d - 1, "#ffffff");
  }
}

/* ================================================================== */
/* 2. STRASSENNETZ (Schritt 4 in makeCityBackground)                  */
/* ================================================================== */
// Parkbucht: beginnt an der Straße (unter dem Truck) und wird nach vorn breiter (wie bisher).
function bayPt(y) {
  const hw = 50 + Math.max(0, y - 312) * 0.44;
  return [Math.round(388 - hw), Math.round(388 + hw)];
}

export function paintCityStreets(p, rng) {
  const W = p.w, H = p.h;
  const paved = new Uint8Array(W * H);   // 0 Gras · 1 Pflaster · 2 Parkbucht
  const zone = new Uint8Array(W * H);    // 0 Kopfstein · 1 Bürgersteig · 3 Platten · 4 Bogen · 5 Klinker
  const ghash = (x, y) => {
    let n = (Math.imul(x, 374761393) + Math.imul(y, 668265263)) | 0;
    n = Math.imul(n ^ (n >>> 13), 1274126177);
    return ((n ^ (n >>> 16)) >>> 0);
  };
  const inB = (x, y) => x >= 0 && y >= 0 && x < W && y < H;
  const put = (x, y, z) => { if (!inB(x, y) || y < 176) return; const i = y * W + x; paved[i] = 1; zone[i] = z; };
  const fillRect = (x0, y0, x1, y1, z) => { for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) put(x, y, z); };
  const fillEllipse = (cx, cy, rx, ry, z) => {
    for (let y = Math.floor(cy - ry); y <= Math.ceil(cy + ry); y++) for (let x = Math.floor(cx - rx); x <= Math.ceil(cx + rx); x++) {
      const dx = (x + 0.5 - cx) / rx, dy = (y + 0.5 - cy) / ry;
      if (dx * dx + dy * dy <= 1) put(x, y, z);
    }
  };
  const fillRoundRect = (x0, y0, x1, y1, z, rad) => {
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
      let ok = true;
      const inC = (cx, cy, r) => (x + 0.5 - cx) ** 2 + (y + 0.5 - cy) ** 2 <= r * r;
      if (rad.tl && x < x0 + rad.tl - 1 && y < y0 + rad.tl - 1) ok = inC(x0 + rad.tl, y0 + rad.tl, rad.tl);
      if (ok && rad.tr && x > x1 - rad.tr + 1 && y < y0 + rad.tr - 1) ok = inC(x1 - rad.tr + 1, y0 + rad.tr, rad.tr);
      if (ok && rad.br && x > x1 - rad.br + 1 && y > y1 - rad.br + 1) ok = inC(x1 - rad.br + 1, y1 - rad.br + 1, rad.br);
      if (ok && rad.bl && x < x0 + rad.bl - 1 && y > y1 - rad.bl + 1) ok = inC(x0 + rad.bl, y1 - rad.bl + 1, rad.bl);
      if (ok) put(x, y, z);
    }
  };
  const fillPoly = (pts, z) => {
    let y0 = 1e9, y1 = -1e9;
    for (const [, y] of pts) { y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
    for (let y = Math.max(176, Math.floor(y0)); y <= Math.min(H - 1, Math.ceil(y1)); y++) {
      const yc = y + 0.5;
      for (let x = 0; x < W; x++) {
        const xc = x + 0.5;
        let inside = false;
        for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
          const [xi, yi] = pts[i], [xj, yj] = pts[j];
          if ((yi > yc) !== (yj > yc) && xc < ((xj - xi) * (yc - yi)) / (yj - yi) + xi) inside = !inside;
        }
        if (inside) put(x, y, z);
      }
    }
  };
  // Straßenband aus Mittelpunkten mit halber Breite je Stützpunkt
  const fillRibbon = (pts, z) => {
    const left = [], right = [];
    for (let i = 0; i < pts.length; i++) {
      const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)];
      let dx = b[0] - a[0], dy = b[1] - a[1];
      const len = Math.hypot(dx, dy) || 1; dx /= len; dy /= len;
      const nx = -dy, ny = dx, hw = pts[i][2];
      left.push([pts[i][0] + nx * hw, pts[i][1] + ny * hw]);
      right.push([pts[i][0] - nx * hw, pts[i][1] - ny * hw]);
    }
    fillPoly(left.concat(right.reverse()), z);
    for (const [cx, cy, hw] of pts) fillEllipse(cx, cy, hw, hw, z);
  };

  /* ---------- 2a. Grundriss des Straßennetzes ---------- */
  // Marktplatz (Bogenpflaster): ein zusammenhängender Platz zwischen Rathaus, Tierladen,
  // Arena und Laden – mit eigener Kante gegen die Klinkerstraße
  fillRoundRect(204, 257, 358, 323, 4, { tl: 0, tr: 0, br: 12, bl: 12 });
  fillRoundRect(354, 277, 450, 311, 4, { br: 10 });                 // Ostteil des Platzes (Spielbereich der Kinder, südlich des Arena-Vorplatzes)
  // Rathausplatz (Sandstein): Terrasse vor dem Portal, nach vorn breiter
  fillPoly([[67, 256], [206, 256], [208, 303], [59, 303]], 3);
  // Ladengasse (Klinker): klare Straße vor Arena und Laden, Ecke mit Bank, Abzweig zur Eiergasse
  fillRect(355, 236, 508, 268, 5);                                  // Straße vor der Arena (bis an den Sockel)
  fillRect(355, 268, 450, 277, 5);                                  // Klinkervorplatz vor der Arena (der Kämpfer steht darauf)
  fillRect(500, 226, 574, 268, 5);                                  // Vorplatz vor dem Laden
  fillRect(448, 268, 498, 314, 5);                                  // Straßenecke mit Bank und Laterne
  fillRect(553, 324, 595, 330, 5);                                  // Türschwelle am Eierladen (verbindet Stufe und Eiergasse)
  fillRibbon([[472, 312, 16], [479, 324, 14.5], [492, 335, 13], [508, 340, 12]], 5);       // Gasse zum Eierladen
  fillRibbon([[508, 340, 12], [540, 341, 12], [600, 341, 12], [644, 341, 12]], 5);         // Eiergasse nach rechts
  // Ausstatter-Vorplatz (Kopfstein) mit Pferde-Gasse zum Rathausplatz
  fillPoly([[143, 303], [206, 303], [206, 323], [126, 323]], 0);
  fillRoundRect(16, 322, 198, 349, 0, { tl: 6, tr: 6, br: 6, bl: 6 });
  // Hauptstraße (Kopfstein) vom unteren Bildrand bis zum Marktplatz
  fillPoly([[282, 323], [336, 323], [326, 360], [268, 360]], 0);
  // Bürgersteig links der Hauptstraße (helle Platten, läuft vor der Wiese zur Hauptstraße)
  for (let y = 323; y < H; y++) {
    const xs = 282 - (12 * (y - 323)) / 37;
    const nose = y < 326 ? (326 - y) * 2 : 0;
    for (let x = Math.ceil(xs - 8 + nose); x <= Math.floor(xs) - 1; x++) put(x, y, 1);
  }
  // Parkbucht (kühles Kopfsteinpflaster, beginnt am Platz und trägt den Truck)
  for (let y = 312; y < H; y++) {
    const [xa, xb] = bayPt(y);
    for (let x = Math.max(0, xa); x <= Math.min(W - 1, xb); x++) { const i = y * W + x; paved[i] = 2; zone[i] = 0; }
  }
  // Mörtelgrund (warmes Dunkelgrau; an der Parkbucht kühler)
  for (let y = 176; y < H; y++) for (let x = 0; x < W; x++) {
    const i = y * W + x;
    if (paved[i] === 1) p.set(x, y, C(zone[i] === 1 ? "#6d665a" : y < 300 ? "#6f6659" : "#665e52"));
    else if (paved[i] === 2) p.set(x, y, C("#525b65"));
  }

  /* ---------- 2b. Kopfsteinpflaster (Reihen, warme Sand-, Grau-, Schiefer- und Ziegeltöne) ---------- */
  const COBBLE = [
    ["#b3a48c", "#d2c4aa", "#93856f"],
    ["#a39a8c", "#c4baa9", "#857c6f"],
    ["#97a0a6", "#bac4c9", "#7b868d"],
    ["#ac8872", "#cba78d", "#8a6753"],
    ["#c0af92", "#dfd0b2", "#9e8e74"],
    ["#9c8b7a", "#bca994", "#7d6d5e"],
  ];
  for (let top = 176; top < H;) {
    const h = top < 208 ? 3 : top < 250 ? 4 : top < 322 ? 4 : 5;
    const t = (top - 176) / 184;
    const wsBase = 5 + Math.round(t * 4);
    let x = -((top * 7) % (wsBase + 3)), i = 0;
    while (x < W) {
      let ws = Math.max(4, wsBase + (ghash(i + top * 3, top) % 3) - 1);
      if (ghash(i * 5 + 1, top + 29) % 9 === 0) ws += 2;
      const pick = ghash(i * 3 + 7, top + 11) % (COBBLE.length + 1);
      const st = COBBLE[pick % COBBLE.length];
      const accent = pick === COBBLE.length;
      for (let yy = top; yy < top + h && yy < H; yy++) {
        for (let xx = Math.max(0, x); xx < Math.min(W, x + ws); xx++) {
          if (paved[yy * W + xx] !== 1 || zone[yy * W + xx] !== 0) continue;
          const lx = xx - x, ly = yy - top;
          if (lx === 0) continue;
          let col = st[0];
          if (ly === 0) col = st[1];
          else if (ly === h - 1) col = st[2];
          if (lx === 1 && ly > 0 && ly < h - 1) col = hexMix(col, "#ffffff", 0.12);
          if (accent) col = hexMix(st[2], "#4c4038", 0.35);
          else {
            const hs = ghash(xx * 3 + yy * 17, 5) % 29;
            if (hs === 0 && ly > 0 && ly < h - 1) col = st[1];
            else if (hs === 9) col = st[2];
          }
          if (t < 0.3 && ghash(xx, yy) % 5 === 0) col = hexMix(col, "#fff6e6", 0.2);
          // Runde 53: leicht abgerundete Steinecken – der Mörtel blitzt in einzelnen Ecken durch
          if (h >= 4 && ws >= 6 && ((yy === top && xx === x + 1) || (yy === top + h - 1 && xx === x + ws - 1)) && ghash(i * 7 + top, 3) % 4 === 0) col = "#6f6659";
          p.set(xx, yy, C(col));
        }
      }
      x += ws; i++;
    }
    top += h;
  }

  /* ---------- 2c. Bürgersteig-Platten (helle, kleine Rechtecke) ---------- */
  const WALK = [
    ["#c4bcab", "#e2dbc9", "#a29a89"],
    ["#bab2a1", "#d8d1c0", "#989080"],
    ["#c9c1b0", "#e7e0ce", "#a69e8e"],
  ];
  for (let top = 322; top < H; top += 4) {
    const row = Math.floor((top - 322) / 4);
    let x = 254 - (row % 2) * 4, i = 0;
    while (x < 292) {
      const ws = 6 + (ghash(i * 7 + row, top) % 3);
      const st = WALK[ghash(i * 3 + row * 11, 47) % WALK.length];
      for (let yy = top; yy < top + 4 && yy < H; yy++) for (let xx = Math.max(0, x); xx < Math.min(W, x + ws); xx++) {
        if (paved[yy * W + xx] !== 1 || zone[yy * W + xx] !== 1) continue;
        const lx = xx - x, ly = yy - top;
        if (lx === 0 || ly === 3) continue; // Fuge
        let col = st[0];
        if (ly === 0) col = st[1];
        else if (ly === 2) col = st[2];
        if (lx === 1) col = hexMix(col, "#ffffff", 0.12);
        if (lx === ws - 1) col = st[2];
        if (ghash(xx * 5 + yy * 3, 71) % 37 === 0) col = hexMix(col, "#ffffff", 0.28); // Frostsprenkel
        p.set(xx, yy, C(col));
      }
      x += ws; i++;
    }
  }

  /* ---------- 2d. Rathausplatz: warme Sandsteinplatten im Bogenmuster (liest sich als Boden, nicht als Wand) ---------- */
  const SLABS = [
    ["#c3b08e", "#e0d0af", "#a08e70"],
    ["#b5a287", "#d4c2a3", "#938266"],
    ["#b99a83", "#d9bca4", "#987c68"],
    ["#a9a69b", "#cdc9bd", "#89867c"],
    ["#c9b696", "#e6d6b8", "#a59174"],
    ["#bfa687", "#ddc7aa", "#9a8268"],
  ];
  const SLAB_RIM = ["#8f7d63", "#a18e72", "#84735c", "#97856a"];
  const slabAt = (x, y) => inB(x, y) && paved[y * W + x] === 1 && zone[y * W + x] === 3;
  const srim = new Uint8Array(W * H);
  for (let pass = 0; pass < 2; pass++) {
    const mark = [];
    for (let y = 254; y < 306; y++) for (let x = 56; x < 212; x++) {
      if (!slabAt(x, y) || srim[y * W + x]) continue;
      let edge = false;
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const xx = x + dx, yy = y + dy;
        if (!slabAt(xx, yy) || (pass === 1 && srim[yy * W + xx] === 1)) { edge = true; break; }
      }
      if (edge) mark.push(y * W + x);
    }
    for (const i of mark) srim[i] = pass === 0 ? 1 : 2;
  }
  for (let y = 254; y < 306; y++) for (let x = 56; x < 212; x++) {
    const r = srim[y * W + x];
    if (!r) continue;
    const arc = Math.atan2((y + 0.5 - 279) / 1.0, (x + 0.5 - 132) / 1.9) * 52;
    const idx = Math.floor(arc / 9), tf = arc / 9 - idx;
    if (tf < 0.14) continue;
    let col = SLAB_RIM[((idx % SLAB_RIM.length) + SLAB_RIM.length) % SLAB_RIM.length];
    col = r === 1 ? hexMix(col, "#ffffff", 0.16) : hexMix(col, "#3a3024", 0.24);
    p.set(x, y, C(col));
  }
  for (let y = 256; y < 304; y++) for (let x = 58; x < 210; x++) {
    if (!slabAt(x, y) || srim[y * W + x]) continue;
    // Diagonales Rautenpflaster aus großen Sandsteinplatten (klassischer Platzbelag, liest sich als Boden)
    const u = (x + 0.5 + 2 * (y + 0.5)) / 13.6;
    const v = (x + 0.5 - 2 * (y + 0.5)) / 13.6;
    const iu = Math.floor(u), iv = Math.floor(v);
    const fu = u - iu, fv = v - iv;
    if (fu < 0.09 || fv < 0.09) continue; // Fugen – Mörtel bleibt sichtbar
    const pick = ghash(iu * 5 + 17, iv * 3 + 5) % 9;
    const pal = SLABS[pick === 0 ? 2 : pick === 1 ? 3 : pick === 2 ? 4 : pick === 3 ? 5 : 0];
    let col = pal[0];
    if (pick === 4 || pick === 5) col = pal[1];
    else if (pick === 6) col = pal[2];
    else if (pick === 0 || pick === 1) col = hexMix(pal[0], "#b58f7c", 0.3); // einzelne rosige Platte
    // Lichtkante an der Nordwestflanke, Schattenkante an der Südostflanke
    if (fu < 0.23) col = hexMix(col, pal[1], 0.72);
    else if (fv < 0.22) col = hexMix(col, pal[2], 0.55);
    if (fu < 0.14) col = hexMix(col, "#fff6e4", 0.22);
    // festgetretener Weg vom Portal zur Platzmitte (leicht heller) und Frostsprenkel
    if (x > 104 && x < 146 && ghash(x * 2 + y, 49) % 5 === 0) col = hexMix(col, "#fff3dd", 0.14);
    if (ghash(x * 3 + y * 7, 43) % 53 === 0) col = hexMix(col, "#ffffff", 0.24);
    p.set(x, y, C(col));
  }

  /* ---------- 2e. Klinkerpflaster auf Arena-Vorplatz, Ladenplatz und Eiergasse ---------- */
  const BRICKS = [
    ["#946552", "#aa7c67", "#74503f"],
    ["#8c604e", "#a17663", "#6c4839"],
    ["#9c705b", "#b38872", "#7a5645"],
    ["#87614f", "#9f7a67", "#694738"],
  ];
  for (let top = 226; top < 356; top += 3) {
    const row = Math.floor((top - 226) / 3);
    let x = 348 - (row % 2) * 4 - ((row * 3) % 5), i = 0;
    while (x < 648) {
      const ws = 7 + (ghash(i * 5 + row, top + 7) % 3);
      const st = BRICKS[ghash(i * 3 + row * 7, 53) % BRICKS.length];
      for (let yy = top; yy < top + 3 && yy < H; yy++) for (let xx = Math.max(0, x); xx < Math.min(W, x + ws); xx++) {
        if (paved[yy * W + xx] !== 1 || zone[yy * W + xx] !== 5) continue;
        const lx = xx - x, ly = yy - top;
        if (lx === 0) continue; // Fuge
        let col = st[0];
        if (ly === 0) col = st[1];
        else if (ly === 2) col = st[2];
        if (lx === 1) col = hexMix(col, "#ffffff", 0.1);
        if (ghash(xx * 7 + yy * 5, 61) % 31 === 0) col = hexMix(st[1], "#f0e2c8", 0.32);
        if (ghash(xx * 11 + yy * 3, 67) % 43 === 0) col = hexMix(col, "#ffffff", 0.22); // Frost auf einzelnen Ziegeln
        p.set(xx, yy, C(col));
      }
      x += ws; i++;
    }
  }

  /* ---------- 2f. Bogenpflaster auf dem Marktplatz mit Granit-Einfassung ---------- */
  const FAN = [
    ["#b8a98f", "#d6c8ac", "#95876f"],
    ["#c7b79a", "#e4d6ba", "#a39379"],
    ["#a29c90", "#c6c0b2", "#837d72"],
    ["#90999f", "#b7c1c6", "#737d84"],
    ["#b09a80", "#cfb99c", "#8d7860"],
    ["#ab8a74", "#cba98f", "#886853"],
    ["#c1b092", "#dfd0b2", "#9c8c71"],
    ["#8c887f", "#b0aca2", "#6f6c64"],
  ];
  const RIM = ["#7f776a", "#958d7e", "#6b6458", "#8a8172"];
  const fanAt = (x, y) => inB(x, y) && paved[y * W + x] === 1 && zone[y * W + x] === 4;
  const rim = new Uint8Array(W * H);
  for (let pass = 0; pass < 2; pass++) {
    const mark = [];
    for (let y = 254; y < 326; y++) for (let x = 200; x < 474; x++) {
      if (!fanAt(x, y) || rim[y * W + x]) continue;
      let edge = false;
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const xx = x + dx, yy = y + dy;
        if (!fanAt(xx, yy) || (pass === 1 && rim[yy * W + xx] === 1)) { edge = true; break; }
      }
      if (edge) mark.push(y * W + x);
    }
    for (const i of mark) rim[i] = pass === 0 ? 1 : 2;
  }
  // Einfassung: außen helle, innen dunkle Randsteine, radial geteilt
  for (let y = 254; y < 326; y++) for (let x = 200; x < 474; x++) {
    const r = rim[y * W + x];
    if (!r) continue;
    const ang = Math.atan2((y + 0.5 - 291) / 1.0, (x + 0.5 - 300) / 1.35);
    const arc = ang * 52;
    const idx = Math.floor(arc / 8.5);
    const tf = arc / 8.5 - idx;
    if (tf < 0.14) continue; // Fuge – Mörtel bleibt sichtbar
    let col = RIM[((idx % RIM.length) + RIM.length) % RIM.length];
    if (r === 1) col = hexMix(col, "#ffffff", 0.2);
    else col = hexMix(col, "#3a342c", 0.26);
    p.set(x, y, C(col));
  }
  const FAN_BAND = 5.2, fcx = 282, fcy = 352;
  for (let y = 257; y <= 323; y++) for (let x = 204; x <= 452; x++) {
    if (!fanAt(x, y) || rim[y * W + x]) continue;
    const dx = (x + 0.5 - fcx) * 0.62, dy = y + 0.5 - fcy;
    const r = Math.sqrt(dx * dx + dy * dy);
    const k = Math.floor(r / FAN_BAND);
    const tr = r - k * FAN_BAND;
    const ang = Math.atan2(dx, -dy);
    const segLen = 6.5 + (k % 3) * 0.8;
    const pos = (ang * r) / segLen + (k % 2) * 0.5;
    const idx = Math.floor(pos), ta = pos - idx;
    if (tr < 0.85 || ta < 0.13) continue; // Fugen
    const pal = FAN[((k % FAN.length) + FAN.length) % FAN.length];
    const pick = ghash(idx * 5 + 11, k * 7 + 3) % 7;
    let col = pal[0];
    if (pick === 0 || pick === 1) col = pal[1];
    else if (pick === 2) col = pal[2];
    else if (pick === 4) col = hexMix(pal[0], "#ffffff", 0.16);
    if (tr > FAN_BAND - 1.3) col = hexMix(col, pal[1], 0.55);      // Lichtkante außen
    else if (tr < 1.9) col = hexMix(col, pal[2], 0.5);             // Schattenkante innen
    if (ta < 0.24) col = hexMix(col, "#ffffff", 0.14);
    p.set(x, y, C(col));
  }

  /* ---------- 2g. Parkbucht: feines, kühleres Kopfsteinpflaster mit dunklem Rand ---------- */
  for (let y = 312; y < H; y++) {
    const [xa, xb] = bayPt(y);
    const rowIdx = Math.floor((y - 312) / 3);
    const rowTop = 312 + rowIdx * 3;
    for (let x = Math.max(0, xa); x <= Math.min(W - 1, xb); x++) {
      if (paved[y * W + x] !== 2) continue;
      if (y === 312) { p.set(x, y, C("#4f5963")); continue; }
      if (x === xa || x === xb) { p.set(x, y, C("#5b6570")); continue; }
      if (x === xa + 1 || x === xb - 1) { p.set(x, y, C("#8692a0")); continue; }
      const ly = y - rowTop;
      const hs = ghash((x + (rowIdx % 2) * 3) * 3, rowTop);
      let col = ["#8893a0", "#7c8793", "#949fab", "#828d99"][hs % 4];
      if (ly === 0) col = "#a4aeb9";
      else if (ly === 2) col = "#6d7884";
      if ((x + (rowIdx % 2) * 3) % 7 === 0) col = "#606b77";
      if (ghash(x * 3, y * 5) % 37 === 0) col = "#b5c0cb"; // Frostglanz
      p.set(x, y, C(col));
    }
  }

  /* ---------- 2h. Bordsteine, Fugen & Kantenschatten ---------- */
  const isPav = (x, y) => inB(x, y) && paved[y * W + x] > 0;
  const zoneAt = (x, y) => (inB(x, y) ? zone[y * W + x] : 0);
  const grassLike = (x, y) => { const h = pixHex(p, x, y); return isGrassHex(h); };
  // Flächen, an denen das Pflaster direkt an einen Gebäudesockel stößt (kein Bordstein/Schnee, nur Fuge)
  const underWallN = (x, y) => (y === 236 && x >= 355 && x <= 505) || (y === 226 && x >= 500 && x <= 580) || (y === 256 && x >= 66 && x <= 198);
  // Bürgersteig-Kante zur Fahrbahn: helle Bordsteine + Schattenfuge auf dem Kopfstein
  for (let y = 323; y < H; y++) {
    const xsR = Math.round(282 - (12 * (y - 323)) / 37);
    if (zoneAt(xsR - 1, y) !== 1 || zoneAt(xsR, y) !== 0 || paved[y * W + xsR] !== 1) continue;
    const joint = (y + 3) % 6 === 0;
    p.set(xsR - 1, y, C(joint ? "#8d8474" : y % 2 ? "#e6dfd0" : "#d5cdbc"));
    p.set(xsR, y, C(joint ? "#6f675b" : "#8a8172"));
    if (paved[y * W + xsR + 1] === 1) blendPx(p, xsR + 1, y, "#1f2a33", 0.2);
  }
  // Kanten der Pflasterflächen: 4 Durchgänge (Nord, Süd, West, Ost)
  // Nordkante: zwei Reihen helle Bordsteine
  for (let y = 226; y < H; y++) for (let x = 0; x < W; x++) {
    const i = y * W + x, pv = paved[i];
    if (!pv || isPav(x, y - 1)) continue;
    if (underWallN(x, y)) {
      // Sockelfuge: dunkle Kontaktlinie, darunter leichte Verschattung
      blendPx(p, x, y, "#1f2a33", 0.34);
      if (isPav(x, y + 1)) blendPx(p, x, y + 1, "#1f2a33", 0.14);
      continue;
    }
    const cool = pv === 2;
    const q = (x + (y % 3)) % 7;
    const top = q === 0 ? (cool ? "#6d7884" : "#8d8474") : cool ? (q < 4 ? "#9aa5b1" : "#8a95a1") : (q < 4 ? "#ebe4d5" : "#dcd3c2");
    p.set(x, y, C(top));
    if (isPav(x, y + 1)) {
      const q2 = (x + 2) % 7;
      const bot = q2 === 0 ? (cool ? "#5b6570" : "#8d8474") : cool ? (q2 < 4 ? "#7c8894" : "#6d7884") : (q2 < 4 ? "#b9af9f" : "#aca292");
      p.set(x, y + 1, C(bot));
    }
  }
  // Südkante: dunkle Bordkante + weicher Schatten auf der Wiese darunter
  for (let y = 228; y < H; y++) for (let x = 0; x < W; x++) {
    const i = y * W + x, pv = paved[i];
    if (!pv || isPav(x, y + 1)) continue;
    const cool = pv === 2;
    const q = (x + (y % 2) * 3) % 7;
    const bot = q === 0 ? (cool ? "#5b6570" : "#7c7465") : cool ? (q < 4 ? "#6d7884" : "#5b6570") : q < 4 ? "#a09889" : "#918a7c";
    p.set(x, y, C(bot));
    if (isPav(x, y - 1) && zoneAt(x, y - 1) !== 3) {
      const q3 = (x + 1) % 7;
      const hi = q3 === 0 ? (cool ? "#5b6570" : "#8d8474") : cool ? (q3 < 4 ? "#8a95a1" : "#6d7884") : q3 < 4 ? "#cbc2b2" : "#bdb4a4";
      if (zoneAt(x, y - 1) === 0 || zoneAt(x, y - 1) === 1) p.set(x, y - 1, C(hi));
    }
    // Kantenschatten auf der Wiese
    const n = hash2(x, y, 5);
    if (y + 1 < H && grassLike(x, y + 1)) blendPx(p, x, y + 1, "#1f3324", 0.36);
    if (y + 2 < H && grassLike(x, y + 2) && n > 0.25) blendPx(p, x, y + 2, "#1f3324", 0.17);
  }
  // Westkante: helle Bordsteine (Licht von links oben)
  for (let y = 228; y < H; y++) for (let x = 1; x < W; x++) {
    const i = y * W + x, pv = paved[i];
    if (!pv || isPav(x - 1, y)) continue;
    const cool = pv === 2;
    const q = (y + (x % 2) * 2) % 6;
    const col = q === 0 ? (cool ? "#5b6570" : "#8d8474") : cool ? (q < 3 ? "#9aa5b1" : "#83909c") : q < 3 ? "#e2dacb" : "#d2c9b9";
    p.set(x, y, C(col));
    if (isPav(x + 1, y) && zoneAt(x + 1, y) === 0) blendPx(p, x + 1, y, "#ffffff", 0.07);
  }
  // Ostkante: dunkle Bordsteine + Kantenschatten nach rechts
  for (let y = 228; y < H; y++) for (let x = 0; x < W - 1; x++) {
    const i = y * W + x, pv = paved[i];
    if (!pv || isPav(x + 1, y)) continue;
    const cool = pv === 2;
    const q = (y + (x % 2) * 2) % 6;
    const col = q === 0 ? (cool ? "#4a545e" : "#756d60") : cool ? (q < 3 ? "#7c8894" : "#6d7884") : q < 3 ? "#9a9182" : "#8a8172";
    p.set(x, y, C(col));
    const n = hash2(x, y, 9);
    if (grassLike(x + 1, y)) blendPx(p, x + 1, y, "#1f3324", 0.32);
    if (grassLike(x + 2, y) && n > 0.3) blendPx(p, x + 2, y, "#1f3324", 0.15);
  }
  // Schneepolster auf der Wiese an der Nordkante (unregelmäßig, keine weiße Rundum-Linie)
  for (let y = 228; y < H; y++) for (let x = 0; x < W; x++) {
    const i = y * W + x, pv = paved[i];
    if (!pv || isPav(x, y - 1)) continue;
    if (underWallN(x, y)) continue;
    if (!grassLike(x, y - 1)) continue;
    const hh = Math.sin(x * 0.53 + 0.7) * 0.62 + Math.sin(x * 0.19 + y * 0.07) * 0.48 + (hash2(x, y, 13) - 0.5) * 0.9;
    if (hh > 0.12) blendPx(p, x, y - 1, "#ffffff", 0.95);
    if (hh > 0.5) blendPx(p, x, y - 2, "#f7fbfd", 0.95);
    if (hh > 1.0) blendPx(p, x, y - 3, "#e3eef5", 0.92);
    if (hh > 1.42) blendPx(p, x, y - 4, "#c9dde9", 0.85);
  }
  // Schneereste an der Westkante (kleine Wulste auf der Wiese)
  for (let y = 228; y < H; y++) for (let x = 1; x < W; x++) {
    const i = y * W + x, pv = paved[i];
    if (!pv || isPav(x - 1, y)) continue;
    const n = Math.sin(y * 0.47 + x * 0.21 + 1.1) * 0.6 + Math.sin(y * 0.23) * 0.4 + (hash2(x, y, 17) - 0.5) * 0.6;
    if (n > 0.5 && grassLike(x - 1, y)) blendPx(p, x - 1, y, "#ffffff", 0.92);
    if (n > 0.95 && grassLike(x - 2, y)) blendPx(p, x - 2, y, "#e9f2f8", 0.9);
  }

  // Parklinien: klare weiße Begrenzung der Bucht, leicht abgefahren; obere Kante hinter dem Truck
  for (let y = 322; y < H; y++) {
    const [xa, xb] = bayPt(y);
    for (let k = 0; k < 2; k++) {
      const lx = xa + 3 + k, rx = xb - 3 - k;
      if (ghash(lx, y) % 9 !== 0) p.set(lx, y, C(k === 0 ? "#efe9dc" : "#ded8ca"));
      if (ghash(rx, y + 4) % 9 !== 0) p.set(rx, y, C(k === 0 ? "#efe9dc" : "#ded8ca"));
    }
  }
  {
    const [txa, txb] = bayPt(322);
    for (let x = txa + 3; x <= txb - 3; x++) {
      if (ghash(x, 322) % 11 === 0) continue;
      p.set(x, 322, C("#efe9dc"));
      if (x < txb - 3 && ghash(x, 323) % 12 !== 0) p.set(x, 323, C("#e3ddd0"));
    }
  }
  return paved;
}

/* ================================================================== */
/* 2i. Gullydeckel (Runde 53: feiner gezeichnet, gleiche Stelle)      */
/* ================================================================== */
export function cityManhole(p) {
  const x = 312, y = 344;
  // Kontaktschatten
  E(p, x, y + 1.6, 16, 6.2, "#1f2a33", 70);
  // steinerner Einfassungsring
  E(p, x, y + 0.8, 15.6, 6.2, "#4a4640");
  E(p, x, y, 15.2, 5.8, "#958b7c");
  E(p, x - 0.6, y - 0.5, 14.2, 5.1, "#b3a898");
  E(p, x + 0.8, y + 0.5, 13.6, 4.6, "#7c7466");
  // eiserner Deckel
  E(p, x, y, 12.4, 4.4, "#3a3835");
  E(p, x - 0.3, y - 0.3, 11.6, 3.9, "#74726c");
  E(p, x - 0.9, y - 0.7, 10.2, 3.2, "#87857f");
  E(p, x + 1.4, y + 0.6, 9.6, 2.7, "#67655f");
  // konzentrische Ringe & Rillen
  E(p, x, y - 0.2, 7.6, 2.5, "#55534e");
  E(p, x, y - 0.3, 6.8, 2.1, "#7d7b75");
  E(p, x, y - 0.3, 3.4, 1.2, "#4b4945");
  E(p, x, y - 0.4, 2.6, 0.8, "#8f8d86");
  for (let i = -2; i <= 2; i++) {
    const yy = y - 0.2 + i * 1.35;
    if (Math.abs(i) === 2) continue;
    p.line(x - 9.6, yy, x - 3.6, yy, C("#56544f", 190), 1);
    p.line(x + 3.6, yy, x + 9.6, yy, C("#56544f", 190), 1);
  }
  // Bolzen & Glanzlicht
  for (const [dx, dy] of [[-10, -1], [10, -1], [0, 2.6], [0, -2.6]]) S(p, x + dx, Math.round(y + dy), "#a8a69e");
  p.line(x - 9, y - 2.2, x - 3, y - 3, C("#c9c7bf", 150), 1);
  S(p, x - 8, Math.round(y - 2), "#ecebe4");
  // Schneereste am Rand
  const sn = (cx, cy, rx, ry) => { E(p, cx, cy + 0.8, rx, ry, "#c9dde9", 170); E(p, cx, cy, rx * 0.92, ry * 0.85, "#f4fafd"); E(p, cx - rx * 0.15, cy - ry * 0.25, rx * 0.55, ry * 0.45, "#ffffff"); };
  sn(x - 9, y - 5.2, 5, 1.5);
  sn(x + 10, y + 3.4, 4, 1.2);
  sn(x + 1, y - 5.8, 3, 1);
}

/* ================================================================== */
/* 3. BODENDETAILS AUF DER WIESE (nach dem Pflaster)                  */
/* ================================================================== */
function snowPatch(p, cx, cy, rx, ry, free) {
  for (let y = Math.floor(cy - ry - 2); y <= Math.ceil(cy + ry + 2); y++) {
    for (let x = Math.floor(cx - rx - 2); x <= Math.ceil(cx + rx + 2); x++) {
      if (!p.inBounds(x, y) || !free(x, y)) continue;
      const h = pixHex(p, x, y);
      if (!isGrassHex(h)) continue;
      const dx = (x + 0.5 - cx) / rx, dy = (y + 0.5 - cy) / ry;
      let d = dx * dx + dy * dy;
      d /= 1 + 0.2 * Math.sin(x * 0.6 + y * 1.3 + cx * 0.3) + 0.16 * (hash2(x, y, 31) - 0.5);
      if (d > 1) continue;
      let col = d > 0.82 ? "#c9deec" : d > 0.5 ? "#eef6fb" : "#ffffff";
      // Licht oben links, bläulicher Rand unten rechts
      if (d > 0.5 && d <= 0.82 && (dx + dy > 0.55)) col = "#b9d3e3";
      if (d <= 0.5 && (dx + dy < -0.45) && hash2(x, y, 37) > 0.35) col = "#ffffff";
      p.set(x, y, C(col));
    }
  }
  // ein paar Schneekrümel neben dem Fleck
  for (let i = 0; i < 5; i++) {
    const a = hash2(cx | 0, i, 41) * Math.PI * 2, rr = 1.02 + hash2(cy | 0, i, 43) * 0.28;
    const x = Math.round(cx + Math.cos(a) * rx * rr), y = Math.round(cy + Math.sin(a) * ry * rr);
    if (p.inBounds(x, y) && free(x, y) && isGrassHex(pixHex(p, x, y))) p.set(x, y, C(i % 2 ? "#f4fafd" : "#e3eef5"));
  }
}

function smallDrift(p, cx, cy, w, h = 2) {
  for (let y = Math.floor(cy - h - 1); y <= Math.ceil(cy + h); y++) {
    for (let x = Math.floor(cx - w); x <= Math.ceil(cx + w); x++) {
      if (!p.inBounds(x, y)) continue;
      const dx = (x - cx) / w, dy = (y - cy) / h;
      const wob = 1 + 0.22 * Math.sin(x * 0.9 + cy) + 0.15 * (hash2(x, y, 51) - 0.5);
      const d = (dx * dx + dy * dy) / wob;
      if (d > 1) continue;
      let col = d > 0.72 ? "#b9d3e2" : d > 0.42 ? "#e9f2f8" : "#fbfdff";
      if (d <= 0.42 && dy < 0 && hash2(x, y, 53) > 0.3) col = "#ffffff";
      if (p.d && y >= 0) p.set(x, y, C(col));
    }
  }
  // Schattenfuge unter der Wehe
  for (let x = Math.floor(cx - w * 0.8); x <= Math.ceil(cx + w * 0.8); x++) {
    const yy = Math.round(cy + h);
    if (hash2(x, cy, 57) > 0.3 && p.inBounds(x, yy + 1)) blendPx(p, x, yy + 1, "#1f3324", 0.22);
  }
}

export function paintCityGroundDetails(p, rng, paved) {
  const W = p.w, H = p.h;
  const free = (x, y) => x >= 0 && y >= 0 && x < W && y < H && !paved[y * W + x];
  // Schneeflecken auf der Wiese (nur dort, wo wirklich Gras liegt)
  const PATCHES = [
    [28, 355, 21, 3.4], [86, 356, 14, 2.8], [122, 356, 9, 2.2],
    [236, 331, 9, 2.2], [205, 352, 8, 2.0], [264, 330, 6, 1.8],
    [210, 240, 7, 2.4], [316, 246, 8, 2.2], [334, 213, 9, 2.2],
    [11, 233, 7, 2.8], [7, 296, 6, 2.0], [210, 199, 9, 3.0],
    [206, 178, 10, 3.0], [606, 242, 9, 2.6], [630, 268, 7, 2.2], [613, 300, 8, 2.2],
    [152, 153, 13, 2.8], [420, 151, 15, 2.8], [520, 146, 11, 2.4], [580, 154, 9, 2.2], [262, 146, 9, 2.2],
  ];
  for (const [cx, cy, rx, ry] of PATCHES) snowPatch(p, cx, cy, rx, ry, free);
  // Blumen an den Wiesenrändern (Palette wie bisher; nur auf freiem Gras)
  const FLOWERS = [
    [44, 356, 14, 2.2, 5, ["#f6f0e2", "#f2cf5b", "#e79ec1"]],
    [598, 356, 13, 1.8, 4, ["#f6f0e2", "#f2cf5b", "#e79ec1"]],
    [316, 225, 9, 4, 5, ["#f6f0e2", "#e79ec1", "#f2cf5b"]],
    [208, 178, 13, 3.2, 5, ["#f6f0e2", "#f2cf5b", "#e79ec1"]],
    [234, 337, 7, 3, 3, ["#f6f0e2", "#f2cf5b"]],
    [12, 242, 6, 4, 3, ["#e79ec1", "#f6f0e2"]],
    [618, 236, 7, 4, 3, ["#f6f0e2", "#f2cf5b"]],
    [150, 156, 10, 3, 4, ["#f6f0e2", "#e79ec1"]],
    [430, 154, 10, 2.6, 3, ["#f2cf5b", "#f6f0e2"]],
  ];
  for (const [cx, cy, rx, ry, count, palette] of FLOWERS) {
    for (let i = 0; i < count; i++) {
      const ang = rng() * Math.PI * 2, rad = Math.sqrt(rng()) * 0.96;
      const x = Math.round(cx + Math.cos(ang) * rad * rx), y = Math.round(cy + Math.sin(ang) * rad * ry);
      if (!free(x, y) || !isGrassHex(pixHex(p, x, y))) continue;
      if (!free(x, y - 1) && !free(x, y - 2)) continue;
      flower(p, x, y, palette[(rng() * palette.length) | 0], rng, rng() < 0.34);
    }
  }
  // Schneewehen, die der Räumdienst an die Bordsteine geschoben hat
  const DRIFTS = [
    [58, 303, 7], [198, 304, 4], [140, 320, 4], [176, 349, 7], [24, 322, 6],
    [220, 257, 6], [300, 256, 5], [334, 257, 6], [211, 313, 5], [351, 321, 5],
    [356, 250, 4], [455, 311, 4], [479, 330, 4], [516, 328, 7], [566, 329, 5], [624, 328, 5],
    [604, 353, 6], [280, 334, 4], [272, 353, 5], [307, 354, 4],
  ];
  for (const [cx, cy, w] of DRIFTS) smallDrift(p, cx, cy, w, w > 5 ? 2.2 : 1.6);
}

/* ================================================================== */
/* 4. STADTMÖBEL (Schritt 6 in makeCityBackground)                    */
/* ================================================================== */
function cityLamp(p, lx, ly) {
  p.tag = ly;
  // warmer Lichtschein (fein gedithert) + Kontaktschatten
  for (let dy = -6; dy <= 6; dy++) for (let dx = -18; dx <= 18; dx++) {
    const ex = dx / 18, ey = dy / 5.4, d = ex * ex + ey * ey;
    if (d > 1) continue;
    const a = Math.round((1 - d) * (1 - d) * 54);
    if (a > 2) p.set(lx + dx, ly + 1 + dy, C("#ffd978", a));
  }
  E(p, lx + 1.5, ly + 1, 6, 2, "#1f2a33", 76);
  // Sockel mit Steinplinthe und Schneerand
  R(p, lx - 5, ly - 4, 10, 4, "#2c3837"); R(p, lx - 5, ly - 4, 10, 1, "#607776"); R(p, lx - 5, ly - 1, 10, 1, "#1c2626");
  R(p, lx - 3, ly - 9, 6, 5, "#34423f"); R(p, lx - 3, ly - 9, 1, 5, "#6b8486"); R(p, lx + 2, ly - 9, 1, 5, "#22302e");
  R(p, lx - 3, ly - 8, 6, 1, "#4b5f5d");
  S(p, lx - 5, ly - 5, "#f4fafd"); S(p, lx - 4, ly - 5, "#ffffff"); S(p, lx - 6, ly - 3, "#e3eef5"); S(p, lx + 5, ly - 4, "#dbe9f2");
  // Pfosten
  R(p, lx - 1, ly - 37, 3, 29, "#2f3b3a"); R(p, lx - 1, ly - 37, 1, 29, "#6b8486"); R(p, lx + 1, ly - 37, 1, 29, "#1c2726");
  R(p, lx - 2, ly - 24, 5, 2, "#3f504e"); R(p, lx - 2, ly - 24, 5, 1, "#7d9696");
  // Laternenkorb: Rahmen, Glas mit Verlauf, Sprossen
  R(p, lx - 6, ly - 49, 12, 12, "#2b3533"); R(p, lx - 5, ly - 48, 10, 10, "#ffd978");
  R(p, lx - 5, ly - 48, 10, 2, "#fff1b8"); R(p, lx - 4, ly - 46, 8, 6, "#ffe390"); R(p, lx - 2, ly - 46, 4, 6, "#fff6cf");
  R(p, lx - 4, ly - 46, 2, 8, "#f4c85a"); R(p, lx + 2, ly - 46, 2, 8, "#e5b04a");
  R(p, lx - 5, ly - 45, 10, 1, "#fff6cf", 150); S(p, lx - 3, ly - 41, "#ffffff");
  R(p, lx - 1, ly - 48, 1, 10, "#2b3533"); R(p, lx - 6, ly - 43, 12, 1, "#2b3533"); R(p, lx - 6, ly - 39, 12, 1, "#232c2a");
  // Dach mit Spitze, Kugel, Schneehaube
  R(p, lx - 7, ly - 52, 14, 3, "#3b4a48"); R(p, lx - 7, ly - 52, 14, 1, "#809996");
  R(p, lx - 5, ly - 54, 10, 2, "#2b3533"); R(p, lx - 4, ly - 54, 10, 1, "#5c7370");
  R(p, lx - 1, ly - 57, 2, 3, "#2b3533"); S(p, lx, ly - 58, "#e3b341"); S(p, lx, ly - 59, "#ffe38a");
  R(p, lx - 6, ly - 55, 11, 1, "#f4fafd"); S(p, lx - 3, ly - 56, "#ffffff"); S(p, lx + 2, ly - 55, "#ffffff"); S(p, lx + 4, ly - 54, "#e3eef5"); S(p, lx - 7, ly - 51, "#dbe9f2");
  p.tag = 0;
}

function cityBench(p, bx, by) {
  p.tag = by + 2;
  // weicher Kontaktschatten
  E(p, bx + 1, by + 2, 17.5, 3.2, "#1f2a33", 64);
  // gusseiserne Füße mit Lichtkante
  for (const fx of [bx - 14, bx + 11]) {
    R(p, fx, by - 9, 3, 11, "#2f3a3a"); R(p, fx, by - 9, 1, 11, "#63766f"); R(p, fx + 2, by - 9, 1, 11, "#1f2828");
    R(p, fx - 1, by + 1, 5, 1, "#232d2d"); S(p, fx, by + 2, "#1b2424");
  }
  // Rückenlehne (2 Latten mit Holzmaserung)
  const backY = by - 22;
  R(p, bx - 15, backY, 30, 4, "#8a5a38"); R(p, bx - 15, backY, 30, 1, "#c08a58"); R(p, bx - 15, backY + 4, 30, 1, "#6b4329");
  for (let x = bx - 13; x < bx + 14; x += 5) S(p, x, backY + 2, "#7a4f32");
  R(p, bx - 15, backY + 6, 30, 4, "#96653f"); R(p, bx - 15, backY + 6, 30, 1, "#c99a66"); R(p, bx - 15, backY + 9, 30, 1, "#6b4329");
  for (let x = bx - 11; x < bx + 14; x += 6) S(p, x, backY + 8, "#855636");
  for (const fx of [bx - 14, bx + 11]) { R(p, fx, backY - 1, 3, 14, "#3a2a1c"); R(p, fx, backY - 1, 1, 14, "#70503a"); R(p, fx + 2, backY - 1, 1, 14, "#241a12"); }
  // Sitzfläche (2 Latten mit Perspektive)
  R(p, bx - 15, by - 9, 31, 4, "#9a6b41"); R(p, bx - 15, by - 9, 31, 1, "#d5a672"); R(p, bx - 15, by - 6, 31, 1, "#6b4329");
  R(p, bx - 15, by - 5, 31, 4, "#8a5c38"); R(p, bx - 15, by - 5, 31, 1, "#c08a58"); R(p, bx - 15, by - 2, 31, 1, "#5a3720");
  for (let x = bx - 10; x < bx + 13; x += 7) S(p, x, by - 4, "#7b4f30");
  // Armlehnen
  R(p, bx - 18, by - 15, 4, 2, "#2f3a3a"); R(p, bx - 18, by - 15, 4, 1, "#63766f"); R(p, bx - 18, by - 13, 2, 8, "#2f3a3a");
  R(p, bx + 15, by - 15, 4, 2, "#2f3a3a"); R(p, bx + 15, by - 15, 4, 1, "#63766f"); R(p, bx + 17, by - 13, 2, 8, "#2f3a3a");
  // Schnee auf Rückenlehne & Sitz (unregelmäßige Wulste)
  R(p, bx - 14, backY - 2, 13, 2, "#f7fbfd"); R(p, bx - 12, backY - 3, 7, 1, "#ffffff"); S(p, bx - 15, backY - 1, "#dbe9f2");
  R(p, bx + 2, backY - 2, 10, 1, "#e9f2f8"); R(p, bx + 5, backY - 2, 5, 1, "#ffffff"); S(p, bx + 12, backY - 1, "#cfe0ea");
  R(p, bx - 14, by - 10, 8, 1, "#f2f8fb"); S(p, bx - 15, by - 9, "#ffffff"); R(p, bx + 4, by - 10, 5, 1, "#e3eef5"); R(p, bx - 12, by - 7, 4, 1, "#eef6fb");
  S(p, bx - 9, by - 11, "#ffffff"); S(p, bx + 7, by - 10, "#ffffff");
  p.tag = 0;
}

function cityBollard(p, bx, by) {
  p.tag = by;
  E(p, bx + 1, by + 1.2, 5.6, 2, "#1f2a33", 66);
  R(p, bx - 3, by - 13, 6, 14, "#3a3a42");
  R(p, bx - 3, by - 13, 2, 14, "#71717e"); R(p, bx - 2, by - 13, 1, 14, "#55555f"); R(p, bx + 1, by - 13, 2, 14, "#26262c");
  R(p, bx - 4, by - 10, 8, 2, "#c9a24a"); R(p, bx - 4, by - 10, 8, 1, "#f2d47c"); R(p, bx + 2, by - 9, 2, 1, "#a5813a");
  E(p, bx, by - 14, 3.8, 2.1, "#3a3a42"); E(p, bx, by - 14.4, 3.3, 1.6, "#f4fafd");
  S(p, bx - 1, by - 15, "#ffffff"); S(p, bx + 1, by - 14, "#ffffff"); S(p, bx + 2, by - 15, "#dbe9f2"); S(p, bx - 3, by - 13, "#e3eef5");
  p.tag = 0;
}

function cityPlanter(p, cx, baseY, seed) {
  p.tag = baseY;
  E(p, cx + 1, baseY + 1, 10, 2.2, "#1f2a33", 52);
  // Steintrog mit Lichtkante, Fuge und Schnee an den Ecken
  R(p, cx - 8, baseY - 6, 16, 7, "#9a9590"); R(p, cx - 8, baseY - 6, 16, 2, "#c9c3ba"); R(p, cx - 8, baseY - 1, 16, 1, "#6b6762");
  R(p, cx - 8, baseY - 6, 2, 7, "#b3ada4"); R(p, cx + 6, baseY - 6, 2, 7, "#827d78");
  R(p, cx - 9, baseY - 7, 18, 2, "#bfb8ae"); R(p, cx - 9, baseY - 7, 18, 1, "#ded8cd");
  S(p, cx - 6, baseY - 7, "#ffffff"); S(p, cx - 5, baseY - 7, "#f4fafd"); S(p, cx + 4, baseY - 6, "#e3eef5"); S(p, cx - 8, baseY - 4, "#e3eef5");
  const b = makeCityBush(13, seed);
  p.blit(b, Math.round(cx - b.w / 2), baseY - 7 - b.h + 2);
  p.tag = 0;
}

function citySnowHeap(p, cx, cy, rx, ry) {
  // unregelmäßiger Haufen: kühler Fuß, heller Kern, Licht oben links
  for (let y = Math.floor(cy - ry - 1); y <= Math.ceil(cy + ry + 1); y++) for (let x = Math.floor(cx - rx - 1); x <= Math.ceil(cx + rx + 1); x++) {
    const dx = (x + 0.5 - cx) / rx, dy = (y + 0.5 - cy) / ry;
    const wob = 1 + 0.16 * Math.sin(x * 0.7 + cy) + 0.12 * (hash2(x, y, 61) - 0.5);
    const d = (dx * dx + dy * dy) / (wob * wob);
    if (d > 1) continue;
    let col = d > 0.78 ? "#b9d0df" : d > 0.5 ? "#e3eef5" : d > 0.24 ? "#f7fbfd" : "#ffffff";
    if (dy < -0.1 && dx < 0.25 && d <= 0.5) col = "#ffffff";
    if (dy > 0.35 && d > 0.24) col = d > 0.78 ? "#a9c4d6" : "#cfe0ea";
    p.set(x, y, C(col));
  }
  // Glitzer & Schattenfuge
  S(p, Math.round(cx - rx * 0.25), Math.round(cy - ry * 0.3), "#ffffff");
  S(p, Math.round(cx + rx * 0.2), Math.round(cy - ry * 0.1), "#eef6fb");
  for (let x = Math.floor(cx - rx * 0.7); x <= Math.ceil(cx + rx * 0.7); x++) if (hash2(x, cy, 63) > 0.35) blendPx(p, x, Math.round(cy + ry), "#1f3324", 0.2);
}

function cityParkingSign(p) {
  // kleines blaues „P“-Schild am rechten Rand der Parkbucht (gleiche Stelle wie bisher)
  const x = 460, base = 347;
  p.tag = base;
  E(p, x + 1, base + 1.4, 7, 2.2, "#1f2a33", 70);
  // Pfosten mit Licht- und Schattenkante
  R(p, x - 1, base - 22, 3, 23, "#4a4a52"); R(p, x - 1, base - 22, 1, 23, "#9696a4"); R(p, x + 1, base - 22, 1, 23, "#33333a");
  S(p, x - 2, base, "#e3eef5"); S(p, x - 3, base - 1, "#ffffff"); S(p, x + 2, base - 1, "#cfe0ea");
  // Schildplatte mit Rand, Verlauf und Lichtkante
  R(p, x - 7, base - 36, 14, 15, "#26314e"); R(p, x - 7, base - 36, 14, 1, "#3a4a6e");
  R(p, x - 6, base - 35, 12, 13, "#3f6fb5"); R(p, x - 6, base - 35, 12, 2, "#5f8fd4"); R(p, x - 6, base - 24, 12, 2, "#2f5798"); R(p, x - 6, base - 35, 1, 13, "#6fa0e2");
  R(p, x + 5, base - 35, 1, 13, "#345f9f");
  // P (5×7) klar und weiß
  const P = ["11110", "10001", "10001", "11110", "10000", "10000", "10000"];
  for (let ry = 0; ry < 7; ry++) for (let rx = 0; rx < 5; rx++) if (P[ry][rx] === "1") p.set(x - 2 + rx, base - 32 + ry, C("#ffffff"));
  // Schneehaube auf dem Schild
  R(p, x - 6, base - 38, 12, 2, "#f4fafd"); R(p, x - 4, base - 39, 7, 1, "#ffffff"); S(p, x - 7, base - 37, "#dbe9f2"); S(p, x + 5, base - 37, "#e9f2f8");
  p.tag = 0;
}

export function paintCityFurniture(p) {
  // Bänke am Platz (die See-Bänke stecken schon in drawLake)
  cityBench(p, 246, 294);
  cityBench(p, 468, 300);
  // Laternen an Straßenrändern und Platzecken
  cityLamp(p, 214, 326);
  cityLamp(p, 498, 284);
  cityLamp(p, 346, 226);
  cityLamp(p, 30, 350);
  // Poller: Platzmündung und Bürgersteig der Hauptstraße
  cityBollard(p, 275, 318);
  cityBollard(p, 272, 334);
  cityBollard(p, 267, 349);
  cityBollard(p, 264, 358);
  // Pflanztröge mit kantigen Büschen an der Rathaus-Terrasse & am Platzrand
  cityPlanter(p, 58, 262, 31);
  cityPlanter(p, 176, 262, 32);
  cityPlanter(p, 520, 318, 33);
  // Hecke auf der Rasenfläche links (nicht vor dem Eierladen)
  {
    const b = makeCityBush(18, 45);
    p.tag = 306;
    p.blit(b, Math.round(14 - b.w / 2), 306 - b.h + 2);
    p.tag = 0;
  }
  // Parkplatz-Schild „P“ am Rand der Parkbucht
  cityParkingSign(p);
  // Schneehaufen an den Bordsteinrändern
  citySnowHeap(p, 478, 348, 10, 3.0);
  citySnowHeap(p, 572, 333, 11, 3.2);
  citySnowHeap(p, 636, 327, 8, 2.8);
  citySnowHeap(p, 198, 347, 8, 2.6);
  citySnowHeap(p, 288, 270, 8, 2.4);
  citySnowHeap(p, 12, 316, 9, 3.0);
  citySnowHeap(p, 630, 353, 8, 2.6);
}

