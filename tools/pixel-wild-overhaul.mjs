// Runde 52: Wildpfad – visuelles Qualitäts-Upgrade für Brunnenwiese (meadow-bg.png)
// und Wildfahrtlichtung (wild-bg.png).
//
// Der Wildpfad bleibt in Perspektive, Aufbau und Inhalten genau wie er ist
// (Kamera, Wege, Pfosten, Anschlagbrett, Feuerstelle, Brunnen, Bachlauf, Berg).
// Nur die Ausführung wird auf das Niveau des Hofs gehoben: dieselbe Pinselsprache
// (Licht von oben links, Schatten nach unten rechts, dunkle Kontur an Silhouetten,
// gestufte Farbrampen, dichte Gras-/Blattstruktur, Schnee in Klumpen statt Ellipsen).
//
// Die alte Fassung bleibt vollständig erhalten: OVERHAUL_WILD schaltet die neuen
// Zweige in tools/pixel-run.mjs ein/aus (jeder Zweig hat einen else-Zweig mit dem
// bisherigen Code).
//
// ---------------------------------------------------------------------------
// PALETTE (dokumentiert; abgeleitet aus Hof-/Außenstelle-Palette + Recherche
// aus Runde 50: Winter Wonderland, Resurrect 64, Endesga 32, Apollo)
// ---------------------------------------------------------------------------
// Wiese (Brunnenwiese, gedämpfter Winter-Nachmittag – Hof-Grün leicht kühler):
//   Grund  #6c8a62 · Flecken #76956a #61805a #82a078 #5a7754 #729068 #8aa37f
//   Halme  #4f6d49 #5c7a54 #7c9a6c #9bb38a · Blüten #fff6e0 #ffe07a #f0b046
//          #f6a8c2 #a8c8f0
// Schnee (geteilt mit dem Hof): #ffffff #f4f9fc #e3eef4 #c4d8e2 #9fbccb
// Laub (Brunnenwiese): Kontur #26443a · Schatten #2e5444 · Grund #37614d
//   Mittel #437157 · Licht #548567 · Spitze #65977a · Sprenkel #7daa86 #86b490 #2c5140
// Nadelholz Tag: #3d6754 / #2a4c44 / #537f6c (Schnee wie oben)
// Gebirge (kühles Blaugrau, eine Stufe dunkler als der Steinbruch-Fels):
//   #dbe5ec #c2d1db #a6b8c6 #8a9fb2 #6f859c #566b85 #42546c · Kontur #2f4058
// Wasser (Bach + Becken): Tiefe #1f4a66 #245a78 · Grund #327699 · Mitte #3f88ab
//   Licht #57a3c2 · Himmel #84c4d9 · Glanz #b8e3ee · Gischt #e4f6fa #ffffff
// Ufer: nass #495a50 · Kies #d6cab2 #b9ab93 #a99b84 #8e8170 #6f6455 #5e564a
// Wildfahrtlichtung (Abenddämmerung, Sonne tief rechts hinter den Hügeln):
//   Himmel wie bisher (#26394f → #44607a → #868a9c → #cf9c8a → #f0c08c → #f7d7a2)
//   Hügel fern #7d93a3 #5c7387 #4d6377 · Wald-Silhouette #2c4247 #233739
//   Lichtung #67866b → #47634f (Nachtgrün) · warmes Feuerlicht nur lokal
//   Nadelholz Abend #2f4d48 / #1e3635 / #42655d · Schnee #edf4f6 #c6d8e0 #93aebd
//   Lagerfeuer: Stein #767c84 #8b9097 #b6bbc0 · Glut #d95728 #ef7f2c #ffd052 #fff2b0
// ---------------------------------------------------------------------------
import { C, mulberry32 } from "./pixel-lib.mjs";

/** Schalter: false stellt die alte Malweise (Code in pixel-run.mjs) wieder her. */
export const OVERHAUL_WILD = { meadow: true, wild: true };

export const WILD_PALETTE = {
  grass: { base: "#6c8a62", blade: "#4f6d49", mid: "#5c7a54", light: "#7c9a6c", hi: "#9bb38a" },
  snow: { white: "#ffffff", light: "#f4f9fc", mid: "#e3eef4", shade: "#c4d8e2", deep: "#9fbccb" },
  leaf: { out: "#26443a", dark: "#2e5444", base: "#37614d", mid: "#437157", lit: "#548567", hi: "#65977a" },
  rock: ["#dbe5ec", "#c2d1db", "#a6b8c6", "#8a9fb2", "#6f859c", "#566b85", "#42546c"],
  mountainInk: "#2f4058",
  water: { deep: "#1f4a66", base: "#327699", mid: "#3f88ab", light: "#57a3c2", sky: "#84c4d9", glow: "#b8e3ee", foam: "#e4f6fa", white: "#ffffff" },
  bank: { wet: "#495a50", kies0: "#d6cab2", kies1: "#b9ab93", kies2: "#a99b84", kies3: "#8e8170", kies4: "#6f6455", kies5: "#5e564a" },
  evening: { hill0: "#7d93a3", hill1: "#5c7387", hill2: "#4d6377", fir0: "#2c4247", fir1: "#233739", base: "#67866b", low: "#47634f" },
  fire: { stone0: "#767c84", stone1: "#8b9097", stone2: "#b6bbc0", glow0: "#d95728", glow1: "#ef7f2c", glow2: "#ffd052", glow3: "#fff2b0" },
};

/* ------------------------------------------------------------------ */
/* kleine Helfer                                                       */
/* ------------------------------------------------------------------ */
const S = (p, x, y, hex, a = 255) => p.set(x, y, C(hex, a));
const R = (p, x, y, w, h, hex, a = 255) => p.rect(x, y, w, h, C(hex, a));
const E = (p, cx, cy, rx, ry, hex, a = 255) => p.ellipse(cx, cy, rx, ry, C(hex, a));
const L = (p, x0, y0, x1, y1, hex, th = 1, a = 255) => p.line(x0, y0, x1, y1, C(hex, a), th);
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);

function hash2(x, y, s = 0) {
  let h = Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263) + Math.imul(s | 0, 1442695041);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

function interpX(pts, x) {
  if (x <= pts[0][0]) return pts[0][1];
  for (let i = 0; i < pts.length - 1; i++) {
    const a = pts[i], b = pts[i + 1];
    if (x >= a[0] && x <= b[0]) return a[1] + ((b[1] - a[1]) * (x - a[0])) / Math.max(0.0001, b[0] - a[0]);
  }
  return pts[pts.length - 1][1];
}

// Umkehrung: y -> x für eine in y monotone Punktfolge (rechte Bergflanke)
function interpY(pts, y) {
  if (y <= pts[0][1]) return pts[0][0];
  for (let i = 0; i < pts.length - 1; i++) {
    const a = pts[i], b = pts[i + 1];
    if (y >= a[1] && y <= b[1]) return a[0] + ((b[0] - a[0]) * (y - a[1])) / Math.max(0.0001, b[1] - a[1]);
  }
  return pts[pts.length - 1][0];
}

function polyFill(p, pts, hex, a = 255) {
  let minY = Infinity, maxY = -Infinity;
  for (const [, y] of pts) { if (y < minY) minY = y; if (y > maxY) maxY = y; }
  const y0 = Math.max(0, Math.floor(minY)), y1 = Math.min(p.h - 1, Math.ceil(maxY));
  const col = C(hex, a);
  for (let y = y0; y <= y1; y++) {
    const yc = y + 0.5, xs = [];
    for (let i = 0; i < pts.length; i++) {
      const a1 = pts[i], b1 = pts[(i + 1) % pts.length];
      if ((a1[1] <= yc && b1[1] > yc) || (b1[1] <= yc && a1[1] > yc)) xs.push(a1[0] + ((yc - a1[1]) / (b1[1] - a1[1])) * (b1[0] - a1[0]));
    }
    xs.sort((m, n) => m - n);
    for (let k = 0; k + 1 < xs.length; k += 2) {
      const xa = Math.round(xs[k]), xb = Math.round(xs[k + 1]);
      for (let x = xa; x < xb; x++) p.set(x, y, col);
    }
  }
}

function strokePoly(p, pts, hex, th = 1, a = 255) {
  for (let i = 0; i < pts.length - 1; i++) L(p, pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1], hex, th, a);
}

/* Grasbüschel im Hof-Stil: 3–5 gebogene Halme, dunkel → hell */
function grassClump(p, x, y, cols, size = 2) {
  const [c0, c1, c2] = cols;
  S(p, x, y, c0); S(p, x + 1, y, c0);
  S(p, x - 1, y - 1, c1); S(p, x, y - 1, c1);
  S(p, x - 2, y - 2, c2); S(p, x + 1, y - 2, c1); S(p, x + 2, y - 3, c2);
  if (size > 2) { S(p, x - 3, y - 3, c1); S(p, x + 3, y - 4, c1); S(p, x - 1, y - 2, c2); }
}

/* Blume im Hof-Stil: Kreuzblüte mit Stiel und Blatt */
function bloom(p, x, y, petal, center, tall = 2) {
  if (tall > 0) {
    L(p, x, y + 1, x, y + 1 + tall, "#4e7c3d", 1);
    S(p, x + 1, y + tall, "#5f8a4a");
    S(p, x + 1, y + tall - 2, "#6f9a58");
  }
  S(p, x, y - 1, petal); S(p, x - 1, y, petal); S(p, x + 1, y, petal); S(p, x, y + 1, petal); S(p, x, y, center);
  S(p, x - 1, y - 1, petal);
}

/* Unregelmäßige Schneefläche: Grundform + Ausbuchtungen + Licht- und Schattenkante */
function snowPatch(p, x, y, rx, ry, rng, alpha = 1) {
  const A = (v) => Math.round(v * alpha);
  E(p, x + 0.8, y + ry * 0.45, rx * 1.02, ry * 0.62, "#5d7a60", A(62)); // weicher Schatten unten
  E(p, x, y, rx, ry, "#dbe8ee", A(228));
  // Ausbuchtungen für unregelmäßigen Rand
  const bulge = 2 + ((rx * 0.18) | 0);
  for (let k = 0; k < bulge; k++) {
    const side = k % 2 ? 1 : -1;
    const bx = x + side * rx * (0.35 + 0.4 * hash2(k, (x * 7) | 0, 3));
    const by = y + (hash2(k, (y * 5) | 0, 4) - 0.5) * ry * 0.9;
    E(p, bx, by, rx * 0.34, ry * 0.7, "#dbe8ee", A(222));
  }
  E(p, x + rx * 0.2, y + ry * 0.42, rx * 0.6, ry * 0.4, "#c6d9e2", A(140));
  E(p, x - rx * 0.14, y - 0.7, rx * 0.72, ry * 0.58, "#f3f9fc", A(236));
  E(p, x - rx * 0.3, y - ry * 0.3, rx * 0.36, ry * 0.32, "#ffffff", A(240));
  if (rng && rx > 9) {
    for (let k = 0; k < 5; k++) S(p, Math.round(x + (rng() * 2 - 1) * rx * 0.7), Math.round(y + (rng() * 2 - 1) * ry * 0.8), "#ffffff", A(220));
  }
}

/* ------------------------------------------------------------------ */
/* Berg mit Quelle (Brunnenwiese, oben rechts)                         */
/* Silhouette und Fuß bleiben an der alten Stelle (x 520–640, Gipfel 606,56). */
/* ------------------------------------------------------------------ */
const MTN = {
  ridgeL: [[520, 170], [530, 160], [538, 156], [541, 148], [550, 144], [553, 136], [562, 132], [565, 124], [575, 118], [578, 109], [588, 102], [591, 93], [598, 86], [600, 77], [606, 56]],
  ridgeR: [[606, 56], [610, 63], [611, 73], [617, 79], [619, 89], [626, 94], [629, 103], [635, 107], [640, 113], [640, 172]],
  ribA: [[606, 56], [598, 76], [596, 94], [588, 112], [584, 130], [576, 148], [573, 172]],
  ribB: [[606, 56], [604, 76], [603, 96], [606, 118], [605, 142], [609, 172]],
  ribC: [[606, 56], [610, 70], [614, 86], [620, 104], [624, 124], [628, 146], [632, 172]],
};

/* Geröllstein am Bergfuß mit Schneehaube */
function talusStone(p, x, y, w, h) {
  E(p, x + 1.4, y + 1.8, w + 0.8, h * 0.8, "#3f5445", 95);
  E(p, x, y + 1.3, w + 0.6, h, "#3b4e66");
  E(p, x, y, w, h, "#7f94a8");
  E(p, x - w * 0.24, y - h * 0.26, w * 0.6, h * 0.52, "#a6b8c6");
  E(p, x - w * 0.34, y - h * 0.42, w * 0.3, h * 0.24, "#cbd8e1");
  L(p, x - w * 0.1, y + h * 0.2, x + w * 0.5, y + h * 0.55, "#566b85", 1);
  E(p, x - w * 0.18, y - h * 0.78, w * 0.62, h * 0.34, "#eef6fb");
  E(p, x - w * 0.32, y - h * 0.9, w * 0.34, h * 0.2, "#ffffff");
  S(p, x + w * 0.34, y - h * 0.5, "#c3d7e2");
}

export function wildMeadowMountain(p, rng, snowPine) {
  const W = p.w;
  const ridgeAll = MTN.ridgeL.concat(MTN.ridgeR.slice(1));
  const topAt = (x) => interpX(ridgeAll, x);
  const footY = 171;
  // 1. Grundmasse in mittlerem Ton (linke Seite heller als rechte Schattenflanke)
  for (let x = 520; x < W; x++) {
    const top = Math.round(topAt(x));
    for (let y = top; y <= footY; y++) S(p, x, y, x < 606 ? "#9fb2c1" : "#6f859c");
  }
  // 2. Grate: Flächen zwischen den Felsrippen
  polyFill(p, MTN.ridgeL.concat(MTN.ribA.slice(1).reverse()), "#a3b5c4");
  polyFill(p, MTN.ribA.concat(MTN.ribB.slice(1).reverse()), "#8a9fb2");
  polyFill(p, MTN.ribB.concat(MTN.ribC.slice(1).reverse()), "#7389a0");
  polyFill(p, MTN.ribC.concat(MTN.ridgeR.slice(1).reverse()), "#566b85");
  // 3. Licht- und Schattenkeile (Licht von links oben)
  polyFill(p, [[530, 160], [550, 144], [553, 136], [566, 122], [576, 116], [584, 104], [590, 96], [588, 112], [576, 128], [566, 140], [552, 152], [538, 162]], "#b7c8d4");
  polyFill(p, [[573, 172], [576, 148], [584, 130], [588, 112], [586, 124], [578, 146], [577, 170]], "#8a9fb2");
  polyFill(p, [[606, 56], [598, 76], [596, 94], [588, 112], [592, 116], [600, 100], [602, 80], [606, 64]], "#a6b8c6");
  polyFill(p, [[584, 130], [576, 148], [573, 172], [580, 172], [582, 152], [588, 138]], "#7489a0");
  polyFill(p, [[606, 56], [603, 76], [603, 96], [606, 118], [610, 112], [607, 96], [607, 80], [609, 66]], "#879cb0");
  polyFill(p, [[620, 104], [624, 124], [628, 146], [632, 172], [626, 172], [622, 146], [617, 122], [614, 108]], "#5b7189");
  polyFill(p, [[632, 108], [638, 112], [640, 118], [640, 172], [636, 172], [635, 130], [632, 116]], "#42546c");
  // 4. Felsstruktur: kurze Risse und helle Splitter
  const inRock = (x, y) => x >= 520 && x < W && y >= topAt(x) + 1 && y <= 168;
  for (let i = 0; i < 110; i++) {
    const x = Math.round(522 + rng() * 116), y = Math.round(60 + rng() * 104);
    if (!inRock(x, y)) continue;
    const len = 2 + ((rng() * 4) | 0);
    const dir = rng() < 0.5 ? 1 : -1;
    if (rng() < 0.62) {
      L(p, x, y, x + len, y + dir, "#4a5e76", 1, 150);
      if (rng() < 0.5) S(p, x + 1, y - 1, "#d6e0e7", 120);
    } else {
      L(p, x, y, x + len * 0.6, y - len * dir * 0.6, "#c2d1db", 1, 110);
    }
  }
  // 5. Gratkanten: dunkle Kerbe + Lichtkante
  for (const rib of [MTN.ribA, MTN.ribB, MTN.ribC]) {
    for (let i = 0; i < rib.length - 1; i++) {
      const a = rib[i], b = rib[i + 1];
      L(p, a[0], a[1], b[0], b[1], "#3b4e66", 1, 235);
      L(p, a[0] - 1, a[1], b[0] - 1, b[1], "#cbd8e1", 1, 110);
    }
  }
  // 6. Gipfelkappe: Schnee mit ausgefranster Unterkante, rechts kühler im Schatten
  for (let x = 564; x < W; x++) {
    const top = Math.round(topAt(x));
    const capD = 9 + (x < 606 ? 21 : 15) * Math.exp(-((x - 604) * (x - 604)) / 520);
    const jag = 2.4 * Math.sin(x * 0.52 + 1.3) + 1.6 * Math.sin(x * 1.31 + 0.4);
    const sb = Math.round(top + capD + jag);
    const rightSide = x > 608;
    for (let y = top; y <= sb; y++) {
      const d = y - top;
      if (y >= sb - 1 && hash2(x, y, 31) < 0.45) continue;
      let col;
      if (d <= 1) col = rightSide ? "#d5e4ec" : "#ffffff";
      else if (rightSide) col = x > 626 ? "#a9c3d3" : d < 5 ? "#d7e5ed" : "#c3d7e2";
      else if (d < 5) col = x < 590 ? "#ffffff" : "#f4f9fc";
      else col = x < 598 ? "#edf4f8" : "#dbe9f0";
      if (!rightSide && y > sb - 3 && col === "#edf4f8") col = "#d3e2ea";
      S(p, x, y, col);
    }
  }
  // 7. Schneezungen in den Rinnen
  const tongues = [
    [[600, 92], [604, 92], [606, 128], [601, 150], [597, 148], [601, 126]],
    [[596, 84], [602, 86], [584, 132], [577, 142], [573, 136], [582, 124]],
    [[608, 96], [613, 99], [619, 128], [615, 133], [611, 112]],
    [[548, 140], [558, 133], [565, 127], [567, 131], [559, 139], [551, 146]],
    [[580, 140], [587, 133], [585, 148], [578, 152], [576, 149]],
  ];
  for (const t of tongues) {
    polyFill(p, t, "#e6f0f6");
    S(p, t[0][0], t[0][1], "#ffffff");
  }
  // 7b. Felsausbisse in der Schneefläche (brechen die helle linke Flanke auf)
  for (const pts of [
    [[534, 160], [545, 148], [551, 146], [546, 154], [539, 163]],
    [[548, 152], [560, 138], [566, 140], [560, 150], [553, 157]],
    [[570, 132], [582, 112], [588, 115], [582, 128], [574, 140]],
    [[562, 156], [574, 140], [579, 143], [571, 154], [565, 162]],
    [[554, 132], [564, 120], [569, 122], [562, 134], [557, 138]],
  ]) {
    polyFill(p, pts, "#7389a0");
    L(p, pts[0][0], pts[0][1], pts[1][0], pts[1][1], "#a6b8c6", 1);
    S(p, pts[1][0] + 1, pts[1][1] + 2, "#3b4e66");
    S(p, (pts[2][0] + pts[3][0]) / 2, (pts[2][1] + pts[3][1]) / 2, "#3b4e66");
  }
  for (let i = 0; i < 26; i++) {
    const x = Math.round(540 + rng() * 90), y = Math.round(topAt(550) + 14 + rng() * 70);
    if (y > 164 || y < topAt(x) + 6) continue;
    L(p, x, y, x + 2 + ((rng() * 3) | 0), y + (rng() < 0.5 ? 1 : -1), "#6f859c", 1, 170);
  }
  // 8. Schneebänder auf Felsvorsprüngen (helle Kante + Schatten darunter)
  for (const [lx, ly, lw] of [[574, 142, 9], [586, 128, 7], [590, 110, 6], [566, 152, 8], [600, 132, 8], [610, 118, 6], [622, 140, 8], [630, 122, 5], [582, 158, 10], [614, 156, 9], [600, 162, 12], [592, 146, 6], [606, 150, 7]]) {
    L(p, lx, ly, lx + lw, ly, "#edf4f8", 1);
    L(p, lx + 1, ly + 1, lx + lw, ly + 1, "#9db3c5", 1);
    S(p, lx, ly - 1, "#ffffff");
  }
  // 9. Rechte Silhouette mit dunkler Kontur (Farm-Stil)
  for (let y = 56; y <= 171; y++) S(p, Math.round(interpY(MTN.ridgeR, y)), y, "#2f4058");
  // 10. Geröll, Schneeapron und Kontaktschatten am Fuß
  E(p, 596, 173, 52, 4.6, "#3f5a45", 78);
  E(p, 566, 172, 34, 3, "#3f5a45", 54);
  for (const [bx, by, bw, bh] of [[528, 166, 7, 4.2], [543, 169, 6, 3.4], [588, 167, 6, 3.4], [603, 168, 8, 4.4], [617, 165, 5, 3], [632, 167, 7, 4]]) talusStone(p, bx, by, bw, bh);
  for (const [sx, sy, srx, sry] of [[534, 169, 12, 3.4], [552, 171, 10, 2.8], [578, 170, 14, 3.2], [598, 172, 12, 3], [618, 170, 13, 3.4], [634, 172, 9, 2.8]]) {
    E(p, sx, sy, srx, sry, "#e3eef4", 235);
    E(p, sx - srx * 0.22, sy - 0.8, srx * 0.6, sry * 0.52, "#f6fafc", 240);
    E(p, sx + srx * 0.3, sy + sry * 0.3, srx * 0.5, sry * 0.36, "#c9dbe4", 150);
  }
  // 11. Quellgrotte: Felsbogen mit dunklem Schlund, Schneehaube, Wasserlippe
  E(p, 571, 155.5, 12, 8, "#3b4e66");
  E(p, 571, 155, 11, 7.4, "#7f94a8");
  E(p, 569.6, 154, 8.6, 5.6, "#a6b8c6");
  E(p, 568.2, 152.4, 4.6, 2.8, "#cbd8e1");
  E(p, 571.4, 156.6, 7.2, 5.0, "#22394a");
  E(p, 571.4, 157.6, 5.4, 3.4, "#0f1b25");
  S(p, 568, 154, "#3a556a"); S(p, 569, 153, "#3a556a"); S(p, 570, 152, "#3a556a");
  E(p, 562.6, 159, 4.2, 3, "#566b85"); E(p, 561.4, 157.6, 2.6, 1.8, "#8a9fb2"); S(p, 560.4, 156.6, "#cbd8e1");
  E(p, 580, 159.4, 4.4, 3, "#42546c"); E(p, 579, 157.8, 2.4, 1.6, "#6f859c");
  E(p, 570, 148.4, 9.4, 3, "#e9f2f7");
  E(p, 567.6, 147.4, 5, 1.7, "#ffffff");
  E(p, 576, 149, 5, 1.5, "#c3d7e2");
  E(p, 571, 160.6, 5.6, 2.0, "#1f4a66");
  E(p, 571, 160.4, 4.8, 1.6, "#327699");
  E(p, 570.4, 160.2, 3, 1.0, "#4d9cbb");
  E(p, 569.6, 159.8, 1.8, 0.6, "#e4f6fa");
  // 12. Bäume am Bergfuß (gleiche Stellen wie bisher)
  if (snowPine) snowPine(p, 601, 166, 30, { col: "#3d6754", dark: "#2a4c44", hi: "#537f6c", seed: 31, clearTrunk: 7, tiers: 4, wide: 0.95 });
  wildRoundTree(p, 536, 168, 30, rng, { far: true });
  E(p, 556, 165, 9, 2.4, "#e9f2f7", 235);
}

/* ------------------------------------------------------------------ */
/* Bach vom Berg zum Brunnen (gleicher Lauf wie meadow-meta.json)      */
/* ------------------------------------------------------------------ */
export function wildMeadowStream(p, rng, geo) {
  const { streamAt, streamW, streamTotal } = geo;
  const step = 0.55;
  const sideN = (q) => [-q.ty, q.tx]; // Normalenrichtung (Uferseite oben links)
  // 1. Grasnarbe/Schatten am oberen Ufer
  for (let s = 0; s <= streamTotal; s += step) {
    const q = streamAt(s), w0 = streamW(q.t);
    E(p, q.x - 0.8, q.y - 1.0, w0 + 2.8, (w0 + 2.8) * 0.58, "#4d684c", 120);
  }
  // 2. nasses Erdreich rundum (unregelmäßige Breite)
  for (let s = 0; s <= streamTotal; s += step) {
    const q = streamAt(s), w0 = streamW(q.t);
    const wob = 1.8 + 0.7 * Math.sin(s * 0.9) + 0.5 * Math.sin(s * 2.3 + 1);
    E(p, q.x + 0.4, q.y + 0.5, w0 + wob, (w0 + wob) * 0.6, "#495a50");
  }
  // 3. Wasser in Schichten: Tiefe → Grund → Mitte → helle Bahn → Himmelsreflex
  for (let s = 0; s <= streamTotal; s += step) {
    const q = streamAt(s), w0 = streamW(q.t);
    E(p, q.x + 0.4, q.y + 0.4, w0 + 0.9, (w0 + 0.9) * 0.6, "#1f4a66");
  }
  for (let s = 0; s <= streamTotal; s += step) {
    const q = streamAt(s), w0 = streamW(q.t);
    E(p, q.x, q.y, w0, w0 * 0.6, "#327699");
  }
  for (let s = 0; s <= streamTotal; s += step) {
    const q = streamAt(s), w0 = streamW(q.t);
    E(p, q.x - 0.3, q.y - 0.4, w0 * 0.8, w0 * 0.48, "#3f88ab");
  }
  for (let s = 0; s <= streamTotal; s += step) {
    const q = streamAt(s), w0 = streamW(q.t);
    E(p, q.x - 0.55, q.y - 0.65, w0 * 0.5, w0 * 0.3, "#57a3c2");
  }
  for (let s = 0; s <= streamTotal; s += step) {
    const q = streamAt(s), w0 = streamW(q.t);
    E(p, q.x - 0.7, q.y - 0.8, Math.max(0.9, w0 * 0.26), Math.max(0.6, w0 * 0.15), "#84c4d9");
  }
  const sNear = (px2, py2) => {
    let best = 0, bd = 1e9;
    for (let s = 0; s <= streamTotal; s += 0.4) {
      const q = streamAt(s), d = Math.hypot(q.x - px2, q.y - py2);
      if (d < bd) { bd = d; best = s; }
    }
    return best;
  };
  // 4. Kleine Wasserfälle an den Beckeneingängen (dunkle Fallkante, Gischt, Stippen)
  const fall = (sIn) => {
    const q = streamAt(sIn), w0 = streamW(q.t);
    const [nx, ny] = sideN(q), hw = w0 * 0.62;
    L(p, q.x - nx * hw, q.y - ny * hw * 0.6, q.x + nx * hw, q.y + ny * hw * 0.6, "#1f4a66", 2);
    const q2 = streamAt(sIn + 2.0), w2 = streamW(q2.t), hw2 = w2 * 0.6;
    L(p, q2.x - nx * hw2, q2.y - ny * hw2 * 0.58, q2.x + nx * hw2, q2.y + ny * hw2 * 0.58, "#cdeef5", 2);
    L(p, q2.x - nx * hw2 * 0.66 - 0.2, q2.y - ny * hw2 * 0.38, q2.x + nx * hw2 * 0.66 - 0.2, q2.y + ny * hw2 * 0.38, "#ffffff", 1);
    const q3 = streamAt(sIn + 4.2);
    for (let k = 0; k < 6; k++) S(p, q3.x + (rng() - 0.5) * w2 * 1.1, q3.y + (rng() - 0.5) * w2 * 0.5, k % 2 ? "#e4f6fa" : "#ffffff");
  };
  // 5. Becken mit Strömungsbögen
  const pool = (tx, ty, rx, ry) => {
    E(p, tx + 0.8, ty + 0.9, rx + 2.6, ry + 1.6, "#44544b");
    E(p, tx, ty, rx + 1.5, ry + 1.0, "#1f4a66");
    E(p, tx, ty, rx + 0.4, ry, "#2c6c8d");
    E(p, tx, ty - 0.2, rx - 0.4, ry - 0.6, "#3a83a6");
    E(p, tx - 0.5, ty - 0.5, rx * 0.78, ry * 0.74, "#4d9cbb");
    E(p, tx - 1.0, ty - 0.8, rx * 0.5, ry * 0.46, "#69b6d0");
    E(p, tx - 1.3, ty - 1.1, rx * 0.26, ry * 0.24, "#93d2e3");
    for (const [ox, oy, ww] of [[-0.42, 0.34, 0.44], [-0.16, 0.5, 0.36], [0.2, 0.36, 0.3], [-0.52, 0.02, 0.3]]) {
      const ax = tx + rx * ox, ay = ty + ry * oy;
      L(p, ax, ay, ax + rx * ww, ay + 0.5, "#a9dbe9", 1);
      S(p, ax + 1, ay - 1, "#d7f0f6");
    }
  };
  const s1 = sNear(559, 186), s2 = sNear(533, 206.5);
  fall(s1 - 12.5);
  fall(s2 - 14);
  pool(559, 185.8, 6.8, 4.0);
  pool(532.6, 206.4, 8.2, 4.6);
  // Gischt am Beckeneingang
  const foam = (sIn, poolX, poolY) => {
    const q = streamAt(sIn);
    const fx = poolX + (q.x - poolX) * 0.62, fy = poolY + (q.y - poolY) * 0.5 - 0.6;
    E(p, fx, fy, 3.6, 1.7, "#e4f6fa", 240);
    E(p, fx - 0.6, fy - 0.4, 2.2, 1.0, "#ffffff");
    for (let k = 0; k < 5; k++) S(p, fx + (rng() - 0.5) * 8, fy + (rng() - 0.5) * 3, k % 2 ? "#ffffff" : "#cdeef5");
  };
  foam(s1 - 12.5, 559, 185.8);
  foam(s2 - 14, 532.6, 206.4);
  // 6. Riffel im Lauf: V-förmige Wellen mit Spitze stromabwärts, dunkle Gegenwelle unten
  for (const t of [0.05, 0.1, 0.24, 0.31, 0.5, 0.57, 0.74, 0.81, 0.88, 0.95]) {
    const q = streamAt(t * streamTotal), w0 = streamW(q.t);
    const [nx, ny] = sideN(q), hw = w0 * 0.3;
    const px = q.x - 0.55, py = q.y - 0.7;
    L(p, px - nx * hw - q.tx * 1.8, py - ny * hw * 0.6 - q.ty * 1.8, px, py, "#bfe8f2", 1);
    L(p, px, py, px + nx * hw - q.tx * 1.8, py + ny * hw * 0.6 - q.ty * 1.8, "#bfe8f2", 1);
    S(p, Math.round(px + q.tx), Math.round(py + q.ty), "#ffffff");
    S(p, Math.round(q.x - nx * w0 * 0.55 - q.tx * 1.2), Math.round(q.y - ny * w0 * 0.33 - q.ty * 1.2), "#2c6c8d");
  }
  // 7. Steine im und am Bach (Wasserschatten, Wasserlinie, Gischt, Schneehaube)
  for (const [sx, sy, r] of [[576, 163.5, 2.2], [553.5, 179.5, 2.5], [547, 197.6, 2.7], [514, 216, 2.5], [494.5, 223.5, 2.3], [483, 227.5, 2.0]]) {
    E(p, sx + 1.0, sy + 0.9, r + 2.0, (r + 2.0) * 0.55, "#183c52", 150);
    E(p, sx, sy, r + 0.6, r * 0.74 + 0.3, "#3e5468");
    E(p, sx, sy - 0.2, r, r * 0.74, "#7f94a8");
    E(p, sx - r * 0.24, sy - r * 0.42, r * 0.62, r * 0.42, "#a9bac8");
    E(p, sx - r * 0.38, sy - r * 0.58, r * 0.3, r * 0.2, "#d0dce4");
    L(p, sx - r - 1.9, sy + r * 0.42, sx - r * 0.3, sy + r * 0.86, "#8fd0e1", 1);
    L(p, sx + r * 0.2, sy + r * 0.86, sx + r + 1.7, sy + r * 0.46, "#3a83a6", 1);
    S(p, sx - r * 0.8, sy - r * 0.86, "#e4f6fa");
    if (r > 2.2) { E(p, sx - r * 0.16, sy - r * 0.78, r * 0.62, r * 0.22, "#eef6fb"); S(p, sx - r * 0.4, sy - r * 0.86, "#ffffff"); }
  }
  // 8. Ufersaum: oben Kiesel, Schneereste, Grasbüschel; unten dunkle Erde und Steinchen
  for (let s = 2; s < streamTotal - 1; s += 2.4) {
    const q = streamAt(s), w0 = streamW(q.t);
    const [nx, ny] = sideN(q);
    const k1 = hash2((s * 10) | 0, 3, 61);
    if (k1 < 0.8) {
      const off = w0 + 1.9 + hash2((s * 10) | 0, 5, 62) * 1.1;
      const px = q.x + nx * off - 0.3, py = q.y + ny * off * 0.6;
      const kind = hash2((s * 10) | 0, 7, 63);
      if (kind < 0.4) { E(p, px, py, 1.5, 0.85, kind < 0.18 ? "#d6cab2" : "#a99b84"); S(p, px - 1, py - 1, "#e8dfcb"); }
      else if (kind < 0.62) {
        E(p, px, py, 2.3 + hash2((s * 10) | 0, 9, 64) * 1.4, 0.95, "#e9f2f6");
        S(p, px - 0.7, py - 0.5, "#ffffff"); S(p, px + 1, py + 0.6, "#c3d7e2");
      } else if (kind < 0.9) grassClump(p, Math.round(px), Math.round(py + 1), kind < 0.78 ? ["#4f6d49", "#5c7a54", "#7c9a6c"] : ["#5c7a54", "#7c9a6c", "#9bb38a"], 2);
    }
    const k2 = hash2((s * 10) | 0, 11, 65);
    if (k2 < 0.5) {
      const off = w0 + 1.5 + hash2((s * 10) | 0, 13, 66) * 0.9;
      const px = q.x - nx * off, py = q.y - ny * off * 0.6 + 0.4;
      if (k2 < 0.3) {
        E(p, px, py, 1.5, 0.85, k2 < 0.14 ? "#b9ab93" : "#8e8170");
        S(p, px - 0.8, py - 0.8, "#d6cab2"); S(p, px + 0.8, py + 0.8, "#5e564a");
      } else if (k2 < 0.42) S(p, px, py, "#6f6455");
    }
  }
  // 9. Kiesbank an der Mündung (geschwungen, mit kleinen Steinen und Schneeresten)
  E(p, 470, 234.6, 14, 5.2, "#a2937c", 215);
  E(p, 467, 234.2, 7.5, 2.8, "#b9ab93", 200);
  for (let i = 0; i < 34; i++) {
    const a = rng() * Math.PI * 2, d = Math.sqrt(rng());
    const px = 469 + Math.cos(a) * d * 13.5, py = 234 + Math.sin(a) * d * 5.2;
    if (py < 231.4) continue;
    const r = 0.9 + rng() * 1.1;
    const col = i % 4 === 0 ? "#d9cdb6" : i % 4 === 1 ? "#a99b84" : i % 4 === 2 ? "#8b7f6e" : "#736858";
    E(p, px + 0.5, py + 0.6, r, r * 0.62, "#4b4238", 120);
    E(p, px, py, r, r * 0.62, col);
    S(p, px - r * 0.4, py - r * 0.5, "#efe6d2");
  }
  for (const [sx, sy] of [[461, 236.4], [477, 238.2], [472, 236]]) { E(p, sx, sy, 2.6, 1.1, "#e9f2f6", 220); S(p, sx - 0.6, sy - 0.4, "#ffffff"); }
}

/* ------------------------------------------------------------------ */
/* Laubbäume (Brunnenwiese) im Hof-Stil: Kontur, Lappen, Sprenkel, Schnee */
/* ------------------------------------------------------------------ */
const DAY_LEAF = { out: "#26443a", dark: "#2e5444", base: "#37614d", mid: "#437157", lit: "#548567", hi: "#65977a" };
const DAY_SPECK = ["#7daa86", "#2c5140", "#5e9070", "#6f9d79", "#39624e", "#86b490", "#33594a", "#79a583"];
const FAR_LEAF = { out: "#2c483c", dark: "#325446", base: "#3b5f4d", mid: "#456e57", lit: "#58836a", hi: "#6f9a7e" };
const FAR_SPECK = ["#7ba88a", "#2f5242", "#61906f", "#4f7b60", "#84b091"];

export function wildRoundTree(p, x, baseY, h, rng, opts = {}) {
  const far = !!opts.far;
  const pal = far ? FAR_LEAF : DAY_LEAF;
  const speckCols = far ? FAR_SPECK : DAY_SPECK;
  const tw = Math.max(2, Math.round(h * 0.06));
  const th = Math.round(h * 0.4);
  const cy = baseY - Math.round(h * 0.64);
  const r = Math.round(h * 0.36);
  // Bodenschatten
  if (!far) {
    E(p, x + h * 0.11, baseY + 1.8, h * 0.27, h * 0.075, "#2c4430", 62);
    E(p, x + 1.5, baseY + 0.9, h * 0.13 + tw, h * 0.036, "#22361f", 92);
  }
  // Stamm: Kontur, Grundton, Lichtkante, Schattenseite, Rindenkerben
  R(p, x - tw - 1, baseY - th, tw * 2 + 2, th + 1, far ? "#3a2c22" : pal.out);
  R(p, x - tw, baseY - th - 1, tw * 2, th, "#5c4330");
  R(p, x - tw, baseY - th - 1, Math.max(1, Math.round(tw * 0.7)), th, "#87684a");
  R(p, x - tw, baseY - th - 1, 1, th, "#a17f5c");
  R(p, x + Math.round(tw * 0.4), baseY - th - 1, Math.max(1, tw), th, "#463225");
  for (const [k, l] of [[0.3, 3], [0.55, 4], [0.78, 2]]) L(p, Math.round(x - tw * 0.2), Math.round(baseY - th * (1 - k)), Math.round(x - tw * 0.2), Math.round(baseY - th * (1 - k) + l), "#3b2b20", 1);
  if (!far) {
    R(p, x - tw - 3, baseY - 2, 3, 3, pal.out); R(p, x + tw, baseY - 2, 3, 3, pal.out);
    R(p, x - tw - 2, baseY - 2, 2, 2, "#7b5a40"); R(p, x + tw, baseY - 2, 2, 2, "#463225");
    R(p, x - tw, baseY - 1, 2, 2, pal.out); R(p, x + tw - 1, baseY - 1, 2, 2, pal.out);
  }
  // Krone: Lappen von dunkel nach hell
  const lobes = [
    [0, 0.05, 1.0, 0.86, "base"],
    [-0.5, 0.28, 0.72, 0.62, "dark"], [0.5, 0.26, 0.7, 0.6, "mid"],
    [0.02, -0.34, 0.78, 0.62, "mid"],
    [-0.42, -0.16, 0.64, 0.52, "lit"], [0.34, -0.12, 0.6, 0.5, "lit"],
    [-0.16, -0.52, 0.56, 0.44, "hi"], [0.3, -0.44, 0.48, 0.38, "lit"],
    [-0.62, 0.02, 0.46, 0.42, "base"], [0.64, 0.04, 0.44, 0.4, "dark"],
    [0.0, 0.42, 0.72, 0.42, "dark"],
  ];
  // Konturpass (nur Nahbäume): leicht vergrößerte dunkle Lappen zuerst
  if (!far) for (const [ox, oy, lx, ly] of lobes) E(p, x + ox * r, cy + oy * r * 0.86, r * lx + 1.8, r * ly * 0.86 + 1.6, pal.out);
  for (const [ox, oy, lx, ly, c] of lobes) E(p, x + ox * r, cy + oy * r * 0.86, r * lx, r * ly * 0.86, pal[c]);
  E(p, x + r * 0.12, cy + r * 0.62, r * 0.66, r * 0.3, pal.dark);
  E(p, x - r * 0.36, cy + r * 0.5, r * 0.4, r * 0.26, pal.dark);
  // Blattflecken
  const nSpeck = Math.round(r * (far ? 0.42 : 0.64));
  for (let i = 0; i < nSpeck; i++) {
    const a = rng() * Math.PI * 2, d = Math.sqrt(rng()) * 0.9;
    const sx = Math.round(x + Math.cos(a) * d * r), sy = Math.round(cy - r * 0.08 + Math.sin(a) * d * r * 0.74);
    S(p, sx, sy, speckCols[(rng() * speckCols.length) | 0]);
    if (!far && i % 6 === 0) S(p, sx + 1, sy, speckCols[(rng() * speckCols.length) | 0]);
  }
  // Schneehauben auf den oberen Lappen (unregelmäßige Klumpen)
  for (const [ox, oy, lx, ly] of [[-0.42, -0.5, 0.3, 0.11], [-0.08, -0.62, 0.26, 0.1], [0.22, -0.5, 0.2, 0.085], [-0.62, -0.2, 0.17, 0.075], [0.48, -0.28, 0.18, 0.075], [-0.2, -0.3, 0.16, 0.07]]) {
    E(p, x + ox * r, cy + oy * r * 0.86, r * lx, Math.max(1, r * ly), "#e0edf3");
    E(p, x + ox * r + r * lx * 0.55, cy + oy * r * 0.86 + r * ly * 0.2, r * lx * 0.5, Math.max(0.8, r * ly * 0.6), "#e0edf3");
    E(p, x + ox * r - r * lx * 0.25, cy + oy * r * 0.86 - Math.max(0.4, r * ly * 0.35), r * lx * 0.62, Math.max(0.6, r * ly * 0.55), "#f4f9fc");
    if (r > 12) S(p, Math.round(x + ox * r - r * lx * 0.35), Math.round(cy + oy * r * 0.86 - r * ly * 0.5), "#ffffff");
  }
  if (!far) {
    E(p, x - 2, baseY + 1.2, tw * 2.2, 1.6, "#e3eef4");
    E(p, x - 3, baseY + 0.6, tw * 1.2, 0.9, "#ffffff");
  }
}

/* Großer Apfelbaum (Brunnenwiese): gleiche Stelle/Größe wie bisher (bx 316, by 207) */
export function wildMeadowBigTree(p, rng) {
  const bx = 316, by = 207;
  const cx = 318, cy = 123;
  // Wurf-Schatten
  E(p, bx + 26, by + 8, 78, 16, "#263a28", 54);
  E(p, bx + 10, by + 5, 52, 11, "#263a28", 70);
  // Wurzeln (mit Lichtkante links)
  polyFill(p, [[bx - 7, by - 8], [bx - 30, by + 1], [bx - 36, by + 5], [bx - 28, by + 8], [bx - 5, by + 1]], "#4a3325");
  polyFill(p, [[bx - 7, by - 8], [bx - 30, by + 1], [bx - 33, by + 3], [bx - 8, by - 5]], "#6b4c35");
  polyFill(p, [[bx + 5, by - 8], [bx + 30, by + 2], [bx + 36, by + 6], [bx + 27, by + 8], [bx + 3, by + 1]], "#463125");
  polyFill(p, [[bx - 4, by - 1], [bx - 16, by + 7], [bx - 20, by + 9], [bx - 11, by + 10], [bx - 1, by + 2]], "#5a4030");
  polyFill(p, [[bx + 2, by - 1], [bx + 15, by + 7], [bx + 19, by + 9], [bx + 10, by + 10], [bx, by + 2]], "#5a4030");
  L(p, bx - 31, by + 3, bx - 36, by + 5, "#8a6546", 1);
  L(p, bx + 31, by + 4, bx + 36, by + 6, "#6b4c35", 1);
  // Stamm: Kontur, Grundton, Lichtseite, Schattenseite
  R(p, bx - 10, by - 52, 21, 53, "#33241a");
  R(p, bx - 9, by - 52, 19, 52, "#5a4030");
  R(p, bx - 8, by - 51, 7, 49, "#7a5a3f");
  R(p, bx - 6, by - 49, 2, 44, "#96754f");
  R(p, bx + 3, by - 51, 6, 50, "#4a3426");
  for (const [xx, yy, hh] of [[bx - 3, by - 38, 6], [bx - 1, by - 24, 8], [bx + 1, by - 44, 4], [bx + 5, by - 34, 6], [bx - 5, by - 16, 5]]) L(p, xx, yy, xx, yy + hh, "#3b2b20", 1);
  // Knorren
  E(p, bx + 1, by - 30, 4, 5, "#4a3426"); E(p, bx - 0.5, by - 31, 2.4, 3, "#6b4c35"); S(p, bx - 2, by - 33, "#8a6546");
  // Äste in die Krone
  for (const [x1, y1, th2, c1, c2] of [[284, 132, 5, "#4a3426", "#5a4030"], [348, 130, 5, "#4a3426", "#5a4030"], [296, 106, 4, "#4a3426", "#6b4c35"], [338, 104, 4, "#4a3426", "#6b4c35"], [318, 100, 4, "#463125", "#5a4030"], [270, 150, 3, "#3f2d20", "#5a4030"], [362, 148, 3, "#3f2d20", "#4a3426"]]) {
    L(p, bx + 1, by - 48, x1, y1, c1, th2);
    L(p, bx, by - 49, x1 - 1, y1 - 1, c2, Math.max(1, th2 - 2));
  }
  // Krone: Lappen (dunkel → hell), Kontur zuerst
  const lobes = [
    [-30, 30, 34, 21, "dark"], [10, 34, 36, 21, "dark"], [44, 22, 27, 19, "dark"],
    [-56, 10, 22, 19, "base"], [0, 6, 46, 34, "base"], [46, 6, 28, 24, "base"],
    [-58, -12, 23, 18, "base"], [-38, -14, 30, 25, "mid"], [22, -12, 34, 27, "mid"], [56, -14, 22, 19, "mid"],
    [-22, -28, 28, 21, "mid"], [40, -30, 26, 19, "mid"],
    [-44, -34, 22, 17, "lit"], [-8, -40, 26, 18, "lit"], [22, -40, 24, 17, "lit"], [-24, -10, 20, 15, "lit"],
    [-24, -46, 17, 11, "hi"], [8, -48, 15, 10, "hi"],
  ];
  for (const [ox, oy, rx, ry] of lobes) E(p, cx + ox, cy + oy, rx + 2, ry + 1.8, DAY_LEAF.out);
  for (const [ox, oy, rx, ry, c] of lobes) E(p, cx + ox, cy + oy, rx, ry, DAY_LEAF[c]);
  // dunkle Kronenunterseite
  E(p, cx + 8, cy + 44, 40, 14, DAY_LEAF.dark);
  E(p, cx - 32, cy + 34, 22, 10, DAY_LEAF.dark);
  // Blattwerk-Gliederung: dunkle Fugen zwischen den Lappen, helle Kuppen auf den Lichtlappen
  for (const [x1, y1, x2, y2] of [[286, 156, 306, 162], [330, 150, 358, 142], [272, 132, 292, 124], [342, 122, 366, 114], [300, 108, 318, 104], [324, 96, 344, 92], [352, 148, 372, 138], [296, 168, 320, 172], [354, 166, 376, 156], [262, 144, 274, 150], [368, 128, 382, 124]]) L(p, x1, y1, x2, y2, "#2c5140", 1, 150);
  for (const [hx, hy, hw] of [[300, 84, 9], [318, 76, 8], [336, 76, 8], [354, 86, 8], [288, 100, 7], [366, 100, 6], [310, 96, 7], [342, 108, 6], [272, 112, 6]]) L(p, hx, hy, hx + hw, hy - 1, "#5f9174", 1, 190);
  // Blattflecken
  for (let i = 0; i < 170; i++) {
    const a = rng() * Math.PI * 2, d = Math.sqrt(rng()) * 0.94;
    const sx = Math.round(cx + Math.cos(a) * d * 68), sy = Math.round(cy - 2 + Math.sin(a) * d * 44);
    S(p, sx, sy, DAY_SPECK[(rng() * DAY_SPECK.length) | 0]);
    if (i % 5 === 0) S(p, sx + 1, sy, DAY_SPECK[(rng() * DAY_SPECK.length) | 0]);
  }
  // Schneehauben auf den oberen Lappen
  for (const [sx, sy, rx, ry] of [[280, 86, 20, 4.0], [305, 73, 17, 3.6], [331, 72, 15, 3.2], [355, 83, 14, 3.2], [265, 101, 12, 2.8], [377, 101, 11, 2.6], [290, 67, 9, 2.0], [344, 66, 8, 1.8]]) {
    E(p, sx + 0.5, sy + 1.6, rx, ry, "#c7dbe5");
    E(p, sx, sy, rx, ry, "#e3eef4");
    E(p, sx + rx * 0.45, sy + ry * 0.25, rx * 0.5, ry * 0.62, "#e3eef4");
    E(p, sx - rx * 0.6, sy + ry * 0.1, rx * 0.34, ry * 0.5, "#d9e8ef");
    E(p, sx - rx * 0.22, sy - ry * 0.3, rx * 0.62, ry * 0.56, "#f4f9fc");
    S(p, Math.round(sx - rx * 0.36), Math.round(sy - ry * 0.5), "#ffffff");
    if (rx > 12) S(p, Math.round(sx - rx * 0.1), Math.round(sy - ry * 0.6), "#ffffff");
  }
  // Schneehäufchen am Stammfuß
  E(p, bx - 8, by + 3, 17, 4.2, "#e3eef4");
  E(p, bx - 11, by + 2, 10, 2.6, "#f6fafc");
  E(p, bx + 12, by + 4, 9, 2.4, "#d9e7ef");
}

/* Linker Baum + rechte Rahmen-Tanne (gleiche Stellplätze wie bisher) */
export function wildMeadowLeftTree(p, rng) {
  wildRoundTree(p, 64, 232, 126, rng);
}
export function wildMeadowFramePine(p, snowPine) {
  if (snowPine) snowPine(p, 630, 250, 96, { col: "#3d6754", dark: "#2a4c44", hi: "#537f6c", seed: 7, clearTrunk: 22, wide: 0.98 });
}

/* ------------------------------------------------------------------ */
/* Brunnenwiese: Wiese, Baumreihe, Wege, Schneeflächen, Flora, Büsche   */
/* ------------------------------------------------------------------ */
export function wildMeadowGround(p, rng, W) {
  R(p, 0, 112, W, 248, "#6c8a62");
  for (let y = 110; y < 130; y++) R(p, 0, y, W, 1, "#7c987c", Math.round(130 * (1 - (y - 110) / 20)));
  // weiche große Flecken (wie bisher)
  const patchCols = ["#76956a", "#61805a", "#82a078", "#5a7754", "#729068", "#8aa37f"];
  for (let i = 0; i < 70; i++) {
    const x = rng() * W, y = 128 + rng() * 226, rx = 20 + rng() * 50, ry = 8 + rng() * 16;
    E(p, x, y, rx, ry, patchCols[(rng() * patchCols.length) | 0], 44);
  }
  // mittlere Flecken für mehr Tiefe
  for (let i = 0; i < 100; i++) {
    const x = rng() * W, y = 132 + rng() * 222, rx = 8 + rng() * 16, ry = 2.4 + rng() * 4.2;
    const light = rng() < 0.5;
    E(p, x, y, rx, ry, light ? "#86a27c" : "#5d7a57", light ? 52 : 46);
  }
  // feines Stipple-Muster auf der ganzen Wiese (Hof-Dichte)
  for (let i = 0; i < 5200; i++) {
    const x = (rng() * W) | 0, y = (114 + rng() * 244) | 0;
    const h = hash2(x, y, 21);
    if (h < 0.34) S(p, x, y, "#73926a");
    else if (h < 0.55) S(p, x, y, "#658460");
    else if (h < 0.62) S(p, x, y, "#7d9a72");
  }
}

/* Baumreihe am Horizont: Schneetannen (wildSnowPine) + runde Laubbäume im selben Raster wie bisher */
export function wildMeadowHorizonTrees(p, rng, W, snowPine) {
  for (let i = 0; i < 24; i++) {
    const x = 8 + i * 28 + ((rng() * 8) | 0);
    if (x > 190 && x < 242) continue; // Schneise für den Nordweg
    if (x > 520) continue; // Platz für den Felsberg
    const h = 28 + rng() * 22;
    if (i % 4 === 0) {
      if (snowPine) snowPine(p, x, 123, h + 6, { col: "#3d6754", dark: "#2a4c44", hi: "#537f6c", seed: 100 + i, wide: 0.92, clearTrunk: 8, tiers: 4, snowAmt: 1.05 });
      else wildRoundTree(p, x, 124, h, rng, { far: true });
    } else wildRoundTree(p, x, 125, h, rng, { far: true });
  }
}

/* Wege im Hof-Stil nachschärfen: Randdither, Steinchen, Grasüberhang, Schneereste */
export function wildMeadowPathPolish(p, paths, rng) {
  const polyPoint = (pts, t) => {
    const f = Math.max(0, Math.min(1, t)) * (pts.length - 1);
    const i = Math.min(pts.length - 2, Math.floor(f));
    const k = f - i;
    return [pts[i][0] + (pts[i + 1][0] - pts[i][0]) * k, pts[i][1] + (pts[i + 1][1] - pts[i][1]) * k];
  };
  for (const pth of paths) {
    const [wo, , wc] = pth.w;
    const n = 130;
    for (let i = 0; i <= n; i++) {
      const [x, y] = polyPoint(pth.pts, i / n);
      const side = i % 2 ? 1 : -1;
      const jx = (hash2(i, 3, 41) - 0.5) * 3;
      // dunkle Erdkante / heller Rand abwechselnd
      if (hash2(i, 7, 43) < 0.7) {
        E(p, x + side * (wo * 0.98), y + 1.4 + jx * 0.4, 2.2, 1.1, "#8a6f51", 150);
        E(p, x + side * (wo * 1.06), y + 2.0 + jx * 0.4, 1.6, 0.8, "#5f7f5a", 130);
      }
      // heller Kern (ausgetretener Sand)
      if (i % 3 === 0) E(p, x + (hash2(i, 11, 45) - 0.5) * wc * 0.8, y, 2.6, 1.1, "#d2b58a", 60);
    }
    // Steinchen und Gras am Rand
    for (let k = 0; k < 46; k++) {
      const [x, y] = polyPoint(pth.pts, rng());
      const side = rng() < 0.5 ? 1 : -1;
      const off = wo + 0.8 + rng() * 2.2;
      const px = Math.round(x + side * off), py = Math.round(y + (rng() - 0.5) * 3);
      if (k % 3 === 0) { E(p, px, py, 1.6, 1.0, "#bfb39b"); S(p, px - 1, py - 1, "#e6dcc4"); S(p, px + 1, py + 1, "#8a7d67"); }
      else if (k % 3 === 1) grassClump(p, px, py + 1, k % 2 ? ["#4f6d49", "#5c7a54", "#7c9a6c"] : ["#5c7a54", "#7c9a6c", "#9bb38a"], 2);
      else { E(p, px, py, 2.4 + rng() * 1.6, 0.9, "#e9f2f6", 215); S(p, px - 0.6, py - 0.4, "#ffffff"); }
    }
  }
}

/* Schneeflächen auf der Wiese (gleiche Stellen wie bisher, unregelmäßig ausgeführt) */
export function wildMeadowSnowPatches(p, rng) {
  for (const [x, y, rx, ry] of [[60, 186, 16, 4], [430, 154, 20, 4.5], [518, 168, 13, 3.2], [150, 206, 18, 4], [584, 198, 14, 3.4], [104, 246, 12, 2.8], [354, 324, 22, 4.4], [468, 344, 17, 3.6], [196, 342, 16, 3.4], [600, 336, 13, 3], [352, 188, 11, 2.4], [248, 216, 10, 2.2]]) snowPatch(p, x, y, rx, ry, rng);
}

/* Dichte Gras-, Klee- und Blütenstruktur (Hof-Niveau) */
export function wildMeadowFlora(p, rng, blocked) {
  const grassSets = [["#4f6d49", "#5c7a54", "#7c9a6c"], ["#5c7a54", "#7c9a6c", "#9bb38a"], ["#557250", "#6a8a60", "#88a57c"]];
  // feine Halme
  for (let i = 0; i < 1250; i++) {
    const x = Math.round(rng() * p.w), y = Math.round(122 + rng() * 236);
    if (blocked(x, y)) continue;
    const h = hash2(x, y, 71);
    if (h < 0.42) { S(p, x, y, "#5c7a54"); S(p, x + 1, y, "#7c9a6c"); S(p, x, y - 1, "#9bb38a"); }
    else if (h < 0.72) { S(p, x, y, h < 0.58 ? "#4f6d49" : "#7c9a6c"); S(p, x + 1, y - 1, "#8aa57e"); }
    else if (h < 0.9) { S(p, x, y, "#b3c79a"); S(p, x, y + 1, "#5c7a54"); }
    else { S(p, x, y, "#3f5c41"); S(p, x + 1, y + 1, "#4f6d49"); }
  }
  // Grasbüschel
  for (let i = 0; i < 150; i++) {
    const x = Math.round(10 + rng() * (p.w - 20)), y = Math.round(126 + rng() * 228);
    if (blocked(x, y)) continue;
    grassClump(p, x, y, grassSets[i % grassSets.length], 2 + (i % 2));
  }
  // Kleeflächen (kleine Dreiblatt-Tupfer)
  for (let i = 0; i < 34; i++) {
    const cx = Math.round(12 + rng() * (p.w - 24)), cy = Math.round(130 + rng() * 220);
    for (let k = 0; k < 7; k++) {
      const x = Math.round(cx + (rng() - 0.5) * 22), y = Math.round(cy + (rng() - 0.5) * 9);
      if (blocked(x, y)) continue;
      S(p, x, y, "#4f7350"); S(p, x - 1, y, "#6d9163"); S(p, x + 1, y, "#3f5f45");
      if (k % 2 === 0) S(p, x, y - 1, "#86a77a");
    }
  }
  // Blüten: Horste aus 2–5 Blumen + einzelne Blüten
  const palettes = [["#fff6e0", "#ffe07a"], ["#ffe27a", "#f0b046"], ["#f6a8c2", "#fff0d0"], ["#a8c8f0", "#ffe07a"], ["#ffd9e6", "#ffe07a"]];
  for (let i = 0; i < 42; i++) {
    const cx = Math.round(16 + rng() * (p.w - 32)), cy = Math.round(134 + rng() * 208);
    if (blocked(cx, cy)) continue;
    const cnt = 2 + ((rng() * 4) | 0);
    for (let k = 0; k < cnt; k++) {
      const x = Math.round(cx + (rng() - 0.5) * 20), y = Math.round(cy + (rng() - 0.5) * 9);
      if (blocked(x, y)) continue;
      const [petal, center] = palettes[(i + k) % palettes.length];
      bloom(p, x, y, petal, center, 1 + ((rng() * 3) | 0));
      if (k % 2 === 0) { S(p, x + 2, y + 2, "#5c7a54"); S(p, x - 2, y + 1, "#7c9a6c"); }
    }
  }
  for (let i = 0; i < 70; i++) {
    const x = Math.round(8 + rng() * (p.w - 16)), y = Math.round(132 + rng() * 214);
    if (blocked(x, y)) continue;
    const [petal, center] = palettes[i % palettes.length];
    bloom(p, x, y, petal, center, 1 + (i % 3));
  }
  // winzige Reif- und Schneetupfer im Gras
  for (let i = 0; i < 40; i++) {
    const x = Math.round(10 + rng() * (p.w - 20)), y = Math.round(128 + rng() * 224);
    if (blocked(x, y)) continue;
    S(p, x, y, "#dbe9ef"); if (i % 3 === 0) S(p, x + 1, y, "#f3f9fc");
  }
}

/* Schneebüsche im Vordergrund (Hof-Stil: Kontur, Lappen, Sprenkel, Schneehaube) */
function snowBushLayered(p, x, y, r, rng, pal) {
  E(p, x + r * 0.16, y + r * 0.42, r * 0.92, r * 0.28, "#16292b", 80);
  const lobes = [
    [0, -0.05, 0.62, 0.5, "base"], [-0.42, 0.04, 0.42, 0.36, "dark"], [0.42, 0.04, 0.42, 0.36, "mid"],
    [-0.2, -0.3, 0.44, 0.34, "mid"], [0.26, -0.28, 0.42, 0.32, "base"], [0.02, -0.44, 0.38, 0.3, "lit"],
    [-0.5, -0.2, 0.28, 0.24, "base"], [0.54, -0.16, 0.28, 0.24, "dark"], [0.1, 0.24, 0.5, 0.3, "dark"],
  ];
  for (const [ox, oy, lx, ly] of lobes) E(p, x + ox * r, y + oy * r * 0.8, r * lx + 1.4, r * ly * 0.8 + 1.2, pal.out);
  for (const [ox, oy, lx, ly, c] of lobes) E(p, x + ox * r, y + oy * r * 0.8, r * lx, r * ly * 0.8, pal[c]);
  for (let i = 0; i < Math.round(r * 0.42); i++) {
    const a = rng() * Math.PI * 2, d = Math.sqrt(rng()) * 0.8;
    S(p, Math.round(x + Math.cos(a) * d * r), Math.round(y - r * 0.06 + Math.sin(a) * d * r * 0.56), pal.speck[(rng() * pal.speck.length) | 0]);
  }
  // Schneehauben (Klumpen mit Schattenkante)
  for (const [ox, oy, lx, ly] of [[-0.2, -0.46, 0.44, 0.17], [0.22, -0.42, 0.34, 0.14], [-0.46, -0.26, 0.24, 0.11], [0.04, -0.3, 0.26, 0.1]]) {
    E(p, x + ox * r, y + oy * r * 0.8 + 1.4, r * lx, r * ly, "#a9c4d2", 200);
    E(p, x + ox * r, y + oy * r * 0.8, r * lx, r * ly, pal.snowM);
    E(p, x + ox * r - r * lx * 0.24, y + oy * r * 0.8 - r * ly * 0.3, r * lx * 0.6, r * ly * 0.56, pal.snowL);
    S(p, Math.round(x + ox * r - r * lx * 0.36), Math.round(y + oy * r * 0.8 - r * ly * 0.5), pal.snowH);
  }
  // dürre Zweige
  for (const [dx, dy] of [[-0.3, -0.2], [0.36, -0.16]]) {
    const tx = x + dx * r, ty = y + dy * r * 0.8;
    L(p, tx, ty, tx + dx * 6, ty - 8, pal.twig, 1); S(p, Math.round(tx + dx * 6), Math.round(ty - 8), pal.twig);
  }
}
const DAY_BUSH = { out: "#22382e", dark: "#3a5d4d", base: "#486f5f", mid: "#57806c", lit: "#69927a", speck: ["#86ad92", "#33564a", "#5e8a73", "#3f6455"], snowM: "#e3eef4", snowL: "#f6fafc", snowH: "#ffffff", twig: "#4a3a2c" };
const NIGHT_BUSH = { out: "#142628", dark: "#263f40", base: "#2f4d4b", mid: "#3a5b56", lit: "#476b63", speck: ["#5c8278", "#223a3a", "#476a62", "#395c56"], snowM: "#c9dce3", snowL: "#e9f2f5", snowH: "#ffffff", twig: "#3a2f28" };

export function wildMeadowForeBushes(p, rng) {
  snowBushLayered(p, 18, 352, 34, rng, DAY_BUSH);
  snowBushLayered(p, 62, 364, 22, rng, DAY_BUSH);
  snowBushLayered(p, 610, 352, 38, rng, DAY_BUSH);
  snowBushLayered(p, 564, 364, 22, rng, DAY_BUSH);
  for (let i = 0; i < 10; i++) bloom(p, 10 + Math.round(rng() * 74), 340 + Math.round(rng() * 12), i % 2 ? "#fff6e0" : "#ffe27a", "#ffe07a", 1 + (i % 2));
}

/* Brunnen: Ringsteine mit Schnee/Moos, Wasser mit Himmelsreflex und Glanzstrichen, Seerosenblüten */
export function wildMeadowWellPolish(p, rng) {
  for (let i = 0; i < 24; i++) {
    let a = (i / 24) * Math.PI * 2 + 0.08;
    if (a > Math.PI) a -= Math.PI * 2;
    if (a > -0.78 && a < -0.26) continue; // Einlauföffnung
    const sx = 400 + Math.cos(a) * 77, sy = 243 + Math.sin(a) * 24.5;
    const big = i % 2 === 0;
    const rx = big ? 7.6 : 5.8, ry = big ? 4.8 : 3.8;
    if (i % 2 === 1) {
      E(p, sx - 1.4, sy - ry - 0.6, rx * 0.56, 1.5, "#eef6fb");
      E(p, sx - 2.2, sy - ry - 1.0, rx * 0.3, 0.8, "#ffffff");
      S(p, sx - 2, sy - ry, "#c6d8e2");
    }
    if (i % 5 === 2) E(p, sx + 2.4, sy + ry * 0.55, rx * 0.44, 1.2, "#5d8a5c", 150);
    E(p, sx + 2, sy + ry * 0.7, rx * 0.6, 1.3, "#33463a", 70);
  }
  // Wasser: Himmelsreflex oben links, Glanzstriche, Schattenkante unten rechts
  E(p, 382, 236.4, 22, 5.4, "#a4d9ea", 92);
  E(p, 372, 238.6, 9, 2.2, "#d7f1f8", 150);
  E(p, 414, 246.6, 30, 7.5, "#1f4f6b", 34);
  for (const [gx, gy, gl] of [[366, 246, 7], [388, 240, 9], [410, 244, 6], [428, 243, 5], [402, 248, 5], [376, 242, 5]]) L(p, gx, gy, gx + gl, gy, "#bfe7f2", 1, 190);
  // kleine Seerosenblüten auf zwei Blättern
  for (const [fx, fy] of [[366, 241.6], [431, 246.6]]) {
    S(p, fx, fy, "#ffffff"); S(p, fx - 1, fy, "#f6e6f0"); S(p, fx + 1, fy, "#ffffff"); S(p, fx, fy - 1, "#fff6fb"); S(p, fx, fy, "#ffe07a");
  }
}

/* ------------------------------------------------------------------ */
/* Wildfahrtlichtung: Hügel/Waldrand, Lichtung, Weg, Feuer, Requisiten  */
/* ------------------------------------------------------------------ */
function vgrad(p, x, y, w, h, stops) {
  const rgb = (hex) => [parseInt(hex.slice(1, 3), 16), parseInt(hex.slice(3, 5), 16), parseInt(hex.slice(5, 7), 16)];
  for (let yy = 0; yy < h; yy++) {
    const t = yy / Math.max(1, h - 1);
    let a = stops[0], b = stops[stops.length - 1];
    for (let i = 0; i < stops.length - 1; i++) {
      if (t >= stops[i][0] && t <= stops[i + 1][0]) { a = stops[i]; b = stops[i + 1]; break; }
    }
    const k = b[0] === a[0] ? 0 : (t - a[0]) / (b[0] - a[0]);
    const ca = rgb(a[1]), cb = rgb(b[1]);
    p.rect(x, y + yy, w, 1, [Math.round(ca[0] + (cb[0] - ca[0]) * k), Math.round(ca[1] + (cb[1] - ca[1]) * k), Math.round(ca[2] + (cb[2] - ca[2]) * k), 255]);
  }
}

/* Ersetzt die flachen Hügel-Ellipsen: gestaffelte Hügelzüge mit Kantenlicht der tiefen Sonne,
   Tannen-Silhouetten mit Gegenlicht und ein Waldsaum mit Schneeresten vor der Lichtung. */
export function wildHubHorizon(p, rng) {
  const W = p.w, sunX = 520;
  // erste Hügelstaffel (fern)
  const ridgeA = (x) => 176 - (14 + Math.sin(x / 118 + 0.5) * 7 + Math.sin(x / 43 + 1.7) * 3.5);
  for (let x = 0; x < W; x++) {
    const top = Math.round(ridgeA(x));
    for (let y = top; y < 200; y++) {
      const d = y - top;
      let col = "#4f6579";
      if (d <= 1) col = "#7b93a5"; else if (d <= 3) col = "#64798c"; else if (d <= 7) col = "#597085"; else if (d > 20) col = "#42586d"; else col = "#4c6277";
      S(p, x, y, col);
    }
  }
  for (let x = 0; x < W; x++) {
    const top = Math.round(ridgeA(x));
    const near = Math.abs(x - sunX);
    if (Math.sin(x * 0.21 + 0.9) + Math.sin(x * 0.09 + 0.3) > 0.78) {
      S(p, x, top, near < 90 ? "#f0c08c" : "#c2d3dc");
      if (Math.sin(x * 0.21 + 0.9) > 0.6) S(p, x, top + 1, near < 90 ? "#d99f82" : "#9fb4c1");
    } else if (near < 80 && x % 3 !== 0) S(p, x, top, "#c99a86");
  }
  // Schneefelder und Dunstbänder auf den fernen Hängen
  for (const [cx, cy, rx, ry, col] of [[150, 186, 64, 6, "#8fa6b5"], [330, 184, 48, 5, "#8098a8"], [590, 190, 40, 5, "#7b93a3"], [430, 178, 34, 3.4, "#9fb1bc"]]) E(p, cx, cy, rx, ry, col, 64);
  // zweite Hügelstaffel (näher, dunkler)
  const ridgeB = (x) => 197 - (7 + Math.sin(x / 152 + 2.2) * 4 + Math.sin(x / 61 + 0.8) * 2.2);
  for (let x = 0; x < W; x++) {
    const top = Math.round(ridgeB(x));
    for (let y = top; y < 214; y++) {
      const d = y - top;
      S(p, x, y, d <= 1 ? "#6d8494" : d <= 3 ? "#4e6678" : "#41576b");
    }
  }
  // Tannen-Silhouetten am Horizont (zwei Reihen, gezackte Flanken, Gegenlicht rechts)
  const fir = (x, baseY, h, body, rim) => {
    const half = h * 0.26;
    const seed = ((x * 13) | 0) * 0.37;
    for (let y = 0; y < h; y++) {
      const k = y / h;
      const jag = 0.82 + 0.18 * Math.abs(Math.sin(y * 0.85 + seed));
      const hw = Math.max(0.6, half * Math.pow(k, 0.82) * jag);
      for (let dx = -hw; dx <= hw + 0.5; dx++) S(p, x + dx, baseY - h + y, body);
      if (hw > 1) S(p, Math.round(x + hw), baseY - h + y, rim);
    }
    S(p, x, baseY - h - 2, body); S(p, x, baseY - h - 1, body);
  };
  for (let i = 0; i < 24; i++) {
    const x = 6 + i * 28 + ((rng() * 9) | 0), h = 30 + rng() * 26;
    const near = Math.abs(x - sunX) < 110;
    fir(x, 206, h, "#2c4247", near ? "#c98f78" : "#3d5659");
    if (i % 3 === 0) fir(x + 12, 204, h * 0.62, "#263b40", near ? "#a97a6c" : "#354c50");
  }
  for (let i = 0; i < 36; i++) { const x = (rng() * W) | 0; S(p, x, 197 + ((rng() * 8) | 0), rng() < 0.5 ? "#bfd0d8" : "#8ea3b0", 150); }
  // niedriger Waldsaum mit Schneestreifen, darunter der Rand der Lichtung
  for (let x = 0; x < W; x++) {
    const hb = 3 + Math.round(2.2 * Math.sin(x * 0.17 + 1) + 1.6 * Math.sin(x * 0.41));
    for (let y = 207 - hb; y < 214; y++) S(p, x, y, y === 207 - hb ? "#35504e" : "#2c4344");
  }
  R(p, 0, 210, W, 5, "#3f5b57");
  for (let x = 0; x < W; x += 2) if (Math.sin(x * 0.3) + Math.sin(x * 0.11 + 2) > 0.9) S(p, x, 210, "#4a6862");
  for (let x = 0; x < W; x += 3) if (Math.sin(x * 0.23 + 0.6) > 0.2) { S(p, x, 214, "#5d7a70", 180); S(p, x + 1, 215, "#587568", 140); }
}

/* Lichtung: Abendgras mit Dichte, Feuerlicht auf dem Boden, unregelmäßige Schneeflächen */
export function wildHubGround(p, rng) {
  const W = p.w;
  vgrad(p, 0, 214, W, 146, [[0, "#67866b"], [0.45, "#58765e"], [0.8, "#4e6c58"], [1, "#47634f"]]);
  // aufgelichtete Mitte (Sichtachse zu Schildern, Feuer und Tier)
  E(p, 300, 296, 190, 52, "#6f8d72", 34);
  E(p, 250, 290, 90, 30, "#7a9679", 26);
  // warmes Feuerlicht auf dem Boden (statisch; der Rest kommt live)
  E(p, 238, 303, 84, 24, "#c9945a", 16);
  E(p, 238, 303, 46, 14, "#f0a45a", 22);
  // wechselnde Grasflecken
  const wPatch = ["#5f7d63", "#718e72", "#53705a", "#7d9980"];
  for (let i = 0; i < 52; i++) {
    const x = rng() * W, y = 222 + rng() * 128;
    E(p, x, y, 10 + rng() * 24, 3 + rng() * 5, wPatch[i % wPatch.length], 56);
  }
  // dunkler Waldboden unter den Rahmen-Tannen (rechts und links)
  E(p, 566, 264, 78, 14, "#2c4847", 110);
  E(p, 620, 276, 44, 16, "#28423f", 120);
  E(p, 508, 254, 34, 8, "#355250", 86);
  E(p, 34, 262, 44, 10, "#2f4a49", 70);
  // feines Abend-Stipple (kurze Halme, Moos)
  for (let i = 0; i < 4200; i++) {
    const x = (rng() * W) | 0, y = (216 + rng() * 142) | 0;
    const h = hash2(x, y, 81);
    if (h < 0.3) S(p, x, y, "#628067");
    else if (h < 0.52) S(p, x, y, "#4d6a58");
    else if (h < 0.6) S(p, x, y, "#6f8b72");
  }
  // Schneeflächen (Stellen wie bisher, als Klumpen mit Licht- und Schattenkante)
  for (const [x, y, rx, ry] of [[96, 258, 38, 5.6], [548, 236, 26, 4.2], [26, 282, 19, 3.8], [154, 344, 30, 4.6], [318, 342, 48, 5.6], [604, 332, 30, 4.6], [546, 286, 23, 3.8], [398, 288, 21, 3.4], [250, 262, 21, 3.4], [452, 282, 17, 3]]) snowPatch(p, x, y, rx, ry, rng, 0.94);
  // kleine Schneehäufchen verstreut
  for (let i = 0; i < 30; i++) {
    const x = 8 + rng() * (W - 16), y = 228 + rng() * 122;
    const rx = 4 + rng() * 8, ry = 1.2 + rng() * 1.3;
    E(p, x, y, rx, ry, "#cfe0e5", 165);
    E(p, x - rx * 0.2, y - 0.5, rx * 0.58, ry * 0.52, "#e9f2f4", 185);
  }
}

/* Weg der Lichtung: Randkanten, Steinchen, Grasüberhang, Schneereste (Lauf wie bisher) */
export function wildHubTrailPolish(p, rng) {
  const pts = [[0, 312], [56, 319], [118, 324], [176, 326], [236, 326], [296, 324], [352, 320], [404, 316], [448, 315], [478, 314]];
  const at = (t) => {
    const f = Math.max(0, Math.min(1, t)) * (pts.length - 1);
    const i = Math.min(pts.length - 2, Math.floor(f));
    const k = f - i;
    return [pts[i][0] + (pts[i + 1][0] - pts[i][0]) * k, pts[i][1] + (pts[i + 1][1] - pts[i][1]) * k];
  };
  const wo = 10.2, wc = 5.2;
  for (let i = 0; i <= 190; i++) {
    const [x, y] = at(i / 190);
    const side = i % 2 ? 1 : -1;
    if (hash2(i, 5, 91) < 0.72) {
      E(p, x + side * (wo * 0.98), y + 1.6, 2.4, 1.2, "#5c4d42", 170);
      if (side < 0) E(p, x - wo * 1.02, y - 1.4, 2.2, 1.0, "#3f5a4c", 120);
    }
    if (i % 3 === 0) E(p, x + (hash2(i, 9, 93) - 0.5) * wc * 0.8, y - 0.2, 2.4, 1.0, "#cfae83", 70);
    if (i % 4 === 0) E(p, x + side * (wo * 1.05), y + 2.2 + (hash2(i, 13, 95) - 0.5) * 2, 2.2 + hash2(i, 15, 97) * 1.8, 0.95, "#d5e3e7", 190);
  }
  for (let k = 0; k < 44; k++) {
    const [x, y] = at(rng());
    const side = rng() < 0.5 ? 1 : -1;
    const px = Math.round(x + side * (wo + 0.4 + rng() * 2.2)), py = Math.round(y + (rng() - 0.5) * 3);
    if (k % 3 === 0) { E(p, px, py, 1.5, 0.9, "#c8a67c"); S(p, px - 1, py - 1, "#e8cfa4"); S(p, px + 1, py + 1, "#5c4d42"); }
    else if (k % 3 === 1) grassClump(p, px, py + 1, k % 2 ? ["#3f5a4c", "#5b7863", "#6d8a72"] : ["#4d6a58", "#6d8a72", "#89a28d"], 2);
    else { E(p, px, py, 2.2 + rng() * 1.4, 0.85, "#d5e3e7", 205); S(p, px - 0.6, py - 0.4, "#f4f9fb"); }
  }
}

/* Lagerfeuer: Steinkreis mit Schnee auf den hinteren Steinen, gekreuzte Scheite mit Glut.
   Die Flamme zeichnet die Laufzeit weiterhin live über (236, 297). */
export function wildHubFire(p) {
  // Bodenschatten, Aschebett, Glut im Inneren
  E(p, 240, 303, 31, 8.4, "#142524", 74);
  E(p, 236, 302.4, 27, 8, "#49413b");
  E(p, 236, 301.8, 20, 5.6, "#382f2b");
  E(p, 236, 300.6, 12, 3.4, "#2a211b");
  // Steine (hinten zuerst, dann Scheite, dann die vorderen Steine)
  const stone = (sx, sy, rx, ry, snow, tone) => {
    E(p, sx + 1.3, sy + 1.2, rx + 0.6, ry + 0.4, "#142524", 130);
    E(p, sx, sy + 0.7, rx + 0.5, ry + 0.5, "#2a2624");
    E(p, sx, sy, rx, ry, tone);
    E(p, sx - rx * 0.24, sy - ry * 0.3, rx * 0.62, ry * 0.5, "#b6bbc0");
    S(p, Math.round(sx - rx * 0.36), Math.round(sy - ry * 0.52), "#e2e9ec");
    L(p, sx + rx * 0.1, sy + ry * 0.1, sx + rx * 0.6, sy + ry * 0.5, "#4f5157", 1);
    if (snow) { E(p, sx - rx * 0.1, sy - ry * 0.86, rx * 0.66, ry * 0.4, "#e6eff3"); E(p, sx - rx * 0.26, sy - ry * 1.0, rx * 0.36, ry * 0.22, "#ffffff"); }
  };
  const back = [], front = [];
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2 + 0.26;
    const sx = 236 + Math.cos(a) * 20, sy = 301.2 + Math.sin(a) * 6.4;
    const big = i % 2 === 0;
    const s = [sx, sy, big ? 4.0 : 3.2, big ? 2.8 : 2.3, Math.sin(a) < -0.15, i % 2 ? "#8b9097" : "#767c84"];
    (Math.sin(a) < 0.05 ? back : front).push(s);
  }
  for (const s of back) stone(...s);
  // Scheite: gekreuzt, mit Rinde, Lichtkante und verkohlter Mitte
  L(p, 223, 302.5, 250, 296.5, "#241a15", 6);
  L(p, 222, 301.5, 249, 295.5, "#5c412c", 4);
  L(p, 222, 300.5, 249, 294.5, "#8a6542", 1);
  L(p, 224, 297.5, 250, 303.4, "#241a15", 6);
  L(p, 223, 296.2, 249, 302.2, "#66492f", 4);
  L(p, 223, 295.4, 249, 301.4, "#92714b", 1);
  // verkohlte Enden + Rindenringe
  E(p, 250, 296, 2.8, 2.6, "#2a211b"); E(p, 250, 296, 1.6, 1.4, "#3d2c20"); S(p, 249.2, 295.4, "#c79a62");
  E(p, 250, 302.6, 2.6, 2.4, "#2a211b"); E(p, 250, 302.6, 1.4, 1.2, "#3d2c20");
  for (const [bx, by] of [[229, 300.6], [234, 299.4], [243, 298], [240, 300.4]]) L(p, bx, by, bx + 2, by - 0.4, "#33241a", 1);
  // Glutstellen in der Mitte und zwischen den Scheiten
  for (const [gx, gy, col] of [[229.6, 299.6, "#d95728"], [233.4, 300.4, "#ffd052"], [236.6, 299.4, "#ef7f2c"], [239.2, 299.8, "#ffb347"], [242, 298.6, "#d95728"], [234.8, 298.4, "#ef7f2c"], [237.6, 301.2, "#ffd052"]]) { S(p, gx, gy, col); S(p, gx + 1, gy + 1, "#7a2c16"); }
  E(p, 236, 300.2, 8, 2.4, "#241c17"); S(p, 230.6, 299, "#ef7f2c"); S(p, 241, 300.8, "#ffb347"); S(p, 237, 298.2, "#ffd052");
  for (const s of front) stone(...s);
  // Ascheflocken und Schneereste neben dem Ring
  for (const [ax, ay] of [[218, 305.6], [252, 306.4], [224, 308], [247, 308.6]]) { S(p, ax, ay, "#8d8880", 190); S(p, ax + 1, ay, "#6f6a63", 170); }
  E(p, 219, 303, 5.6, 1.6, "#e6eff3", 210); E(p, 217.6, 302.4, 3.2, 0.9, "#ffffff");
  E(p, 255, 303.6, 4.8, 1.5, "#c6d8e0", 190);
}

/* Sitzklotz, Scheitstapel, Steine mit Schneekappen (gleiche Stellen wie bisher) */
export function wildHubProps(p) {
  // Sitzklotz links neben dem Feuer
  E(p, 200, 306, 21, 4.6, "#142524", 76);
  E(p, 198, 304.6, 15, 2.6, "#0f1e20", 90);
  R(p, 183, 295, 29, 10, "#241a15");
  R(p, 184, 296, 27, 8, "#4f3a29");
  R(p, 185, 296, 25, 3, "#7a5a3e");
  R(p, 185, 296, 25, 1, "#9a744d");
  R(p, 185, 302, 25, 2, "#3a2b1f");
  for (const [lx, ly, lh] of [[188, 299, 3], [193, 298, 4], [199, 299, 3], [204, 300, 2]]) L(p, lx, ly, lx, ly + lh, "#33251b", 1);
  E(p, 210.4, 300, 5.4, 4.8, "#3a2a1e");
  E(p, 210, 300, 4.8, 4.2, "#c79a62");
  E(p, 210.2, 300.2, 3.4, 3.0, "#a87c4c");
  E(p, 210.4, 300.4, 2.0, 1.8, "#d8b27c");
  S(p, 209.6, 300.4, "#8a6544"); S(p, 208.2, 297.6, "#e8c894");
  E(p, 193, 293.6, 9, 2.0, "#d5e3e7"); E(p, 192, 293, 6.2, 1.5, "#eef4f6"); E(p, 190, 292.4, 3.2, 0.9, "#ffffff");
  E(p, 203, 295, 5, 1.2, "#d5e3e7"); S(p, 201.4, 294.2, "#ffffff");
  // Scheitstapel zwischen Anschlagbrett und Run-Schild
  E(p, 366, 306, 17, 3.8, "#0f2226", 84);
  const row = (lx, ly, lw, lh) => {
    R(p, lx, ly, lw, lh, "#241a15");
    R(p, lx + 1, ly + 1, lw - 2, lh - 2, "#5c412c");
    R(p, lx + 1, ly + 1, lw - 2, 1.4, "#8a6542");
    R(p, lx + 1, ly + lh - 2, lw - 2, 1, "#3a2a1c");
    E(p, lx + 4, ly + lh / 2, 1.6, lh / 2 - 1.2, "#c79a62"); S(p, lx + 3, ly + lh / 2 - 1, "#e8c894");
    E(p, lx + lw - 3, ly + lh / 2, 2.6, lh / 2 - 0.4, "#3a2a1e");
    E(p, lx + lw - 3, ly + lh / 2, 2.1, lh / 2 - 1.0, "#d8b27c");
    E(p, lx + lw - 3, ly + lh / 2, 1.1, lh / 2 - 1.9, "#a87c4c");
    S(p, lx + lw - 4, ly + lh / 2 - 1, "#f0d6a4");
  };
  row(352, 301, 22, 4.6); row(354, 296, 19, 4.2); row(356, 292, 16, 3.8);
  E(p, 364, 291, 10, 1.8, "#d5e3e7"); E(p, 361, 290.2, 5, 1.1, "#f4f9fb"); S(p, 359, 289.6, "#ffffff");
  // Steine mit Schneekappen
  const hubStone = (x, y, w, h) => {
    E(p, x + 1.6, y + 1.6, w + 1, h * 0.8, "#142524", 96);
    E(p, x, y + 0.9, w + 0.8, h, "#2c3238");
    E(p, x, y, w, h, "#6f767d");
    E(p, x - w * 0.26, y - h * 0.3, w * 0.62, h * 0.52, "#9aa1a7");
    E(p, x - w * 0.38, y - h * 0.46, w * 0.32, h * 0.24, "#c2c8cc");
    L(p, x - w * 0.1, y + h * 0.15, x + w * 0.5, y + h * 0.6, "#4c5259", 1);
    E(p, x - w * 0.16, y - h * 0.86, w * 0.66, h * 0.36, "#d5e3e7");
    E(p, x - w * 0.32, y - h * 1.0, w * 0.36, h * 0.22, "#f4f9fb");
    S(p, x + w * 0.34, y - h * 0.55, "#a9c2ce");
  };
  for (const [rx, ry, rw, rh] of [[132, 302, 7, 4], [486, 296, 7, 3.8], [554, 322, 7, 3.6], [86, 333, 6, 3.2]]) hubStone(rx, ry, rw, rh);
}

/* Abendgras: dichte Büschel und Nadelreste auf freien Flächen */
export function wildHubFlora(p, rng, blocked, nearTrail) {
  let placed = 0;
  for (let i = 0; i < 560 && placed < 130; i++) {
    const x = Math.round(10 + rng() * (p.w - 20));
    const y = Math.round(259 + rng() * 95);
    if (nearTrail(x, y)) continue;
    if (blocked.some(([x0, y0, x1, y1]) => x >= x0 && x <= x1 && y >= y0 && y <= y1)) continue;
    if (y > 336 && (x < 132 || x > 594 || (x > 540 && x < 590) || (x > 124 && x < 160))) continue;
    const set = i % 3 === 0 ? ["#3f5a4c", "#5b7863", "#6d8a72"] : i % 3 === 1 ? ["#4d6a58", "#6d8a72", "#89a28d"] : ["#49654f", "#627f66", "#7d987f"];
    grassClump(p, x, y, set, 2);
    if (i % 5 === 0) { S(p, x + 3, y + 1, "#89a28d"); S(p, x + 4, y, "#6d8a72"); }
    placed++;
  }
  for (let i = 0; i < 46; i++) {
    const x = Math.round(10 + rng() * (p.w - 20)), y = Math.round(258 + rng() * 96);
    if (nearTrail(x, y)) continue;
    E(p, x, y, 2.2, 0.9, i % 3 === 0 ? "#8a7a5c" : "#4d5c4a", 190);
    S(p, x - 1, y - 1, "#a3916c", 200);
  }
}

/* Vordergrund-Büsche der Lichtung: geschichtet, mit Schneehauben und Grassaum */
export function wildHubForeBushes(p, rng) {
  snowBushLayered(p, 22, 348, 36, rng, NIGHT_BUSH);
  snowBushLayered(p, 618, 350, 38, rng, NIGHT_BUSH);
  snowBushLayered(p, 96, 358, 24, rng, NIGHT_BUSH);
  snowBushLayered(p, 566, 360, 24, rng, NIGHT_BUSH);
  snowBushLayered(p, 142, 356, 14, rng, NIGHT_BUSH);
  snowBushLayered(p, 458, 358, 15, rng, NIGHT_BUSH);
  for (const [gx, gy] of [[8, 352], [44, 356], [76, 360], [120, 360], [160, 358], [440, 358], [476, 360], [540, 362], [588, 362], [634, 356]]) grassClump(p, gx, gy, ["#223b3c", "#2f4d4b", "#3a5b56"], 3);
}

