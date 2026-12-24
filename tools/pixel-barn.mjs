import { Px, C, mulberry32 } from "./pixel-lib.mjs";

/* ============================================================
   Stallgehege (Pen) – Runde 43: komplett neu texturiert
   nach Echtwelt-Vorbild: Stroheinstreu, nasse Holzzäune,
   Heuraufe mit Halmen, Wassereimer, Tor mit Scharnieren/Riegel,
   Schnee auf Pfosten und Latten. Fußabdruck bleibt 86×50.
   ============================================================ */

// footprint of the closed pen on the farm (scene pixels)
export const PEN = {
  x: 506,
  y: 130,
  w: 86,
  h: 50,
  baseY: 180, // front fence ground line (depth sorting)
  backY: 130.4, // back layer depth
  inner: { x0: 516, x1: 582, y0: 158, y1: 170 }, // where pen animals stand
};

const WOOD = "#8b6a4d", WOOD_HI = "#ab8966", WOOD_MID = "#7c5d43", WOOD_LO = "#5c4431", WOOD_DEEP = "#43312a", RIM = "#33231a";
const SNOW = "#eef6fb", SNOW_HI = "#ffffff", SNOW_SH = "#cddfe9";
const STRAW = "#c9a85e", STRAW_L = "#e0c583", STRAW_HI = "#f2d893", STRAW_D = "#8d7038";
const INK = C("#3a2a1c");

// weathered fence post: dark rim, bevel, grain, knot, rounded snow cap, wet foot
function woodPost(p, x, y, w, h, rng, cap = true, snow = true) {
  p.rect(x - 1, y - 1, w + 2, h + 2, C(RIM));
  p.rect(x, y, w, h, C(WOOD));
  p.rect(x, y, 2, h, C(WOOD_HI));
  p.rect(x + w - 2, y, 2, h, C(WOOD_LO));
  p.rect(x + w - 1, y, 1, h, C(WOOD_DEEP));
  // wood grain: broken dark strokes + a lighter wind edge
  for (let k = 0; k < Math.max(1, Math.round(h / 8)); k++) {
    const gx = x + 2 + Math.floor(rng() * Math.max(1, w - 4));
    const gy = y + 3 + Math.floor(rng() * Math.max(1, h - 8));
    const len = 2 + Math.floor(rng() * 3);
    for (let q = 0; q < len && gy + q < y + h - 2; q++) p.set(gx, gy + q, C(rng() < 0.6 ? WOOD_MID : WOOD_LO));
  }
  if (h >= 12 && w >= 5) {
    const kx = x + 2 + Math.floor(rng() * Math.max(1, w - 5));
    const ky = y + 5 + Math.floor(rng() * Math.max(1, h - 10));
    p.set(kx, ky, C(WOOD_DEEP)); p.set(kx + 1, ky, C(WOOD_LO)); p.set(kx, ky + 1, C(WOOD_LO));
  }
  // wet, darker foot
  p.rect(x, y + h - 2, w, 2, C("#3f3129"));
  p.rect(x, y + h - 2, 2, 2, C(WOOD_LO));
  if (cap) {
    // rounded post top + snow cap (wider than the post, with blue underside)
    p.rect(x - 1, y - 3, w + 2, 3, C(RIM));
    p.rect(x, y - 2, w, 2, C(WOOD_MID));
    p.rect(x, y - 2, w, 1, C(WOOD_HI));
    if (snow) {
      p.rect(x - 2, y - 5, w + 4, 2, C(SNOW_SH));
      p.rect(x - 1, y - 6, w + 1, 2, C(SNOW));
      p.set(x + 1, y - 7, C(SNOW_HI));
      p.set(x + w - 3, y - 7, C(SNOW_HI));
      p.set(x + w, y - 5, C(SNOW));
    }
    p.rect(x, y - 1, w, 1, C(WOOD_LO));
  }
}

/* ---------- back layer: straw floor, back + side fences, hay rack, water trough ---------- */
export function makePenBack() {
  const W = PEN.w, H = PEN.h;
  const p = new Px(W, H);
  const rng = mulberry32(4313);
  const r = (x, y, w, h, hex) => p.rect(x, y, w, h, typeof hex === "string" ? C(hex) : hex);
  const s = (x, y, hex) => p.set(x, y, C(hex));

  // --- Stroh-Einstreu / Paddock-Boden mit abgerundeten Ecken ---
  for (let y = 17; y <= 48; y++) {
    for (let x = 3; x <= 82; x++) {
      const cx = x < 11 ? 11 - x : x > 75 ? x - 75 : 0;
      const cy = y < 24 ? 24 - y : y > 44 ? y - 44 : 0;
      const d = Math.hypot(cx, cy);
      if (d > 8.6) continue;
      let col = y < 23 ? "#9c8760" : y < 31 ? "#b59d70" : y < 40 ? "#c2a878" : "#b89b6c";
      if (d > 7.2) col = "#8a7250";
      // unregelmäßige Strohmatten
      const n = Math.sin(x * 0.43 + y * 0.27) + Math.sin(x * 0.19 - y * 0.51 + 1.1);
      if (d <= 7.0 && n > 0.75 && y > 29) col = "#cfb17c";
      if (d <= 7.0 && n < -1.15) col = "#a5885c";
      s(x, y, col);
    }
  }
  // dunklerer Rand unter dem Zaun (Kontakt)
  for (let x = 10; x <= 75; x++) { s(x, 18, "#7a6a4c"); s(x, 19, "#8f7b58"); }
  for (let y = 22; y <= 44; y++) { s(3, y, "#77664a"); s(4, y, "#847252"); s(81, y, "#77664a"); s(82, y, "#847252"); }

  // --- Strohhalme: 1-px-Halme, unregelmäßig in Büscheln (3–5 px) ---
  for (let i = 0; i < 230; i++) {
    const x = 6 + Math.floor(rng() * 73), y = 20 + Math.floor(rng() * 27);
    if (!p.opaque(x, y)) continue;
    const col = rng() < 0.36 ? STRAW : rng() < 0.55 ? STRAW_L : rng() < 0.35 ? STRAW_HI : rng() < 0.6 ? STRAW_D : "#a38a5c";
    const len = 2 + Math.floor(rng() * 3);
    const dy = rng() < 0.3 ? 1 : 0;
    for (let k = 0; k < len; k++) if (p.opaque(x + k, y + (dy && k > 1 ? 1 : 0))) s(x + k, y + (dy && k > 1 ? 1 : 0), k === 0 && len > 2 && rng() < 0.4 ? STRAW_D : col);
  }
  // Stroh-Y-Halm-Details (kurze Gabeln)
  for (const [hx, hy, dirx] of [[18, 25, 1], [24, 29, -1], [35, 24, 1], [47, 28, 1], [52, 33, -1], [38, 36, 1], [29, 41, 1], [55, 41, -1], [44, 43, 1], [65, 32, 1]]) {
    if (!p.opaque(hx, hy)) continue;
    s(hx, hy, STRAW_L); s(hx + dirx, hy - 1, STRAW_HI); s(hx + dirx, hy - 2, STRAW_L); s(hx + dirx * 2, hy - 1, STRAW);
    s(hx - dirx, hy + 1, STRAW_D);
  }
  // festgetretene Schlammspur zum Tor (unten mittig) + Suhl-Flecken
  for (const [mx, my, mr] of [[42, 44, 5.5], [43, 40, 3.6], [41, 35, 2.4]]) { p.ellipse(mx, my, mr, mr * 0.42, C("#8a7250", 140)); }
  for (const [fx, fy] of [[40, 42], [45, 43], [43, 39], [41, 46], [46, 40]]) { s(fx, fy, "#6f5a40"); s(fx + 1, fy, "#7a6448"); }
  // Kiesel + dunkle Erdflecken
  for (const [px, py] of [[14, 39], [22, 36], [33, 31], [58, 37], [68, 30], [72, 41], [50, 25], [26, 45], [61, 45], [48, 35]]) {
    if (!p.opaque(px, py)) continue;
    s(px, py, "#9a8a70"); s(px + 1, py, "#7d6e57"); s(px, py + 1, "#6f6049");
  }
  // Schneereste am hinteren Gehegerand (leicht, leewärts)
  for (const [sx, sy, srx, sry] of [[13, 21, 4.2, 1.3], [70, 21, 4.8, 1.3], [38, 20, 3.2, 1.0], [54, 21, 2.8, 0.9]]) {
    p.ellipse(sx, sy, srx, sry, C(SNOW_SH)); p.ellipse(sx - 0.5, sy - 0.4, srx * 0.78, sry * 0.7, C(SNOW));
  }

  // --- hinterer Zaun: 2 Latten mit Maserung, Nägeln und Schnee ---
  const rail = (y, x0, x1) => {
    r(x0, y - 1, x1 - x0 + 1, 5, "#33231a");
    r(x0, y, x1 - x0 + 1, 3, WOOD);
    r(x0, y, x1 - x0 + 1, 1, "#b8956f");
    r(x0, y + 2, x1 - x0 + 1, 1, WOOD_LO);
    for (let x = x0 + 3; x < x1 - 2; x++) {
      if (rng() < 0.14) s(x, y + 1, WOOD_MID);
      if (rng() < 0.05) s(x + 1, y + 1, WOOD_DEEP);
    }
    // Schnee auf der Latte (unterbrochen, 1–2 px)
    let x = x0 + 3 + Math.floor(rng() * 6);
    while (x < x1 - 5) {
      if (x > 30 && x < 56 && rng() < 0.4) { x += 7; continue; }
      const len = 4 + Math.floor(rng() * 9);
      for (let k = 0; k < len && x + k < x1 - 1; k++) {
        if (k === 2 && rng() < 0.4) continue;
        s(x + k, y - 1, k % 6 === 1 ? SNOW_HI : rng() < 0.7 ? SNOW : SNOW_SH);
        if (k > 1 && k < len - 1 && rng() < 0.3) s(x + k, y - 2, SNOW);
      }
      x += len + 8 + Math.floor(rng() * 10);
    }
  };
  rail(7, 8, 78);
  rail(13, 8, 78);

  // Pfosten links/rechts hinten (mit Schneekappen)
  woodPost(p, 1, 5, 7, 17, rng, true, true);
  woodPost(p, 78, 5, 7, 17, rng, true, true);
  // Nägel an den hinteren Pfosten
  for (const [nx, ny] of [[7, 8], [8, 8], [77, 8], [78, 8], [7, 14], [8, 14], [77, 14], [78, 14]]) { s(nx, ny, "#2b1d15"); }

  // --- Seitenzäune: schmale Bretterzäune mit zwei Latten, nasses Holz ---
  for (const sx of [1, 78]) {
    r(sx - 1, 21, 8, 28, C(RIM));
    r(sx, 22, 6, 26, C(WOOD_MID));
    // 3 senkrechte Bretter mit Fugen
    for (let b = 0; b < 3; b++) {
      const bx = sx + b * 2;
      r(bx, 22, 2, 26, C(b === 0 ? WOOD : b === 1 ? WOOD_MID : WOOD_LO));
      s(bx, 22, WOOD_HI);
      s(bx + 1, 22, WOOD_LO);
    }
    // Maserung
    for (let k = 0; k < 5; k++) { const gx = sx + Math.floor(rng() * 5), gy = 25 + Math.floor(rng() * 19); s(gx, gy, WOOD_DEEP); s(gx, gy + 1, WOOD_DEEP); }
    // Querlatten (dunkler, mit Lichtkante) + Nägel
    for (const ry of [27, 37]) {
      r(sx, ry, 6, 3, WOOD_LO); s(sx, ry, WOOD); s(sx + 1, ry, WOOD_HI); r(sx, ry + 2, 6, 1, WOOD_DEEP);
      s(sx + 2, ry + 1, "#2b1d15"); s(sx + 5, ry + 1, "#2b1d15");
    }
    // Schnee auf der oberen Latte
    for (let x = sx; x < sx + 6; x++) if (rng() < 0.55) s(x, 26, rng() < 0.5 ? SNOW : SNOW_SH);
    // feuchter Fuß
    r(sx, 45, 6, 3, "#3f3129"); s(sx, 45, WOOD_LO); s(sx + 1, 45, WOOD_LO);
  }

  // --- Heuraufe links hinten (Holzrahmen mit 2-cm-Latten, Halme quellen heraus) ---
  const hx0 = 9, hy0 = 14;
  // Schatten der Raufe
  p.ellipse(hx0 + 11, 28.6, 12.5, 2.3, C("#3d3229", 90));
  // Rückwand / Schatten im inneren
  r(hx0, hy0 + 2, 23, 12, "#33231a");
  r(hx0 + 1, hy0 + 3, 21, 10, "#5b4433");
  // Heuberg im Inneren mit 1-px-Halmen
  p.ellipse(hx0 + 11.5, hy0 + 9.2, 9.8, 4.1, C(STRAW_D));
  p.ellipse(hx0 + 11.3, hy0 + 8.5, 9.0, 3.5, C(STRAW));
  p.ellipse(hx0 + 10.6, hy0 + 7.8, 7.4, 2.5, C(STRAW_L));
  p.ellipse(hx0 + 9.8, hy0 + 7.1, 4.4, 1.3, C(STRAW_HI));
  for (let i = 0; i < 26; i++) {
    const x = hx0 + 3 + Math.floor(rng() * 17), y = hy0 + 4 + Math.floor(rng() * 8);
    const c = [STRAW_HI, STRAW_L, STRAW_D, STRAW][Math.floor(rng() * 4)];
    const l = 2 + Math.floor(rng() * 3);
    const dy = rng() < 0.5 ? 1 : -1;
    p.line(x, y, x + l, y + dy, C(c), 1);
  }
  // Rahmen: senkrechte Pfosten + Latten mit Lücken (Heu schaut durch)
  r(hx0 - 1, hy0, 4, 15, C(RIM)); r(hx0, hy0 + 1, 2, 13, C(WOOD)); s(hx0, hy0 + 1, WOOD_HI); s(hx0 + 1, hy0 + 13, WOOD_LO);
  r(hx0 + 19, hy0, 4, 15, C(RIM)); r(hx0 + 20, hy0 + 1, 2, 13, C(WOOD)); s(hx0 + 20, hy0 + 1, WOOD_HI); s(hx0 + 21, hy0 + 13, WOOD_LO);
  for (const ry of [hy0 + 1, hy0 + 5, hy0 + 9, hy0 + 13]) {
    r(hx0 + 1, ry, 21, 2, C("#33231a"));
    r(hx0 + 2, ry, 19, 1, C(WOOD_HI));
    for (let x = hx0 + 3; x < hx0 + 20; x++) if (rng() < 0.18) s(x, ry, WOOD_MID);
    s(hx0 + 2, ry, "#2b1d15"); s(hx0 + 19, ry, "#2b1d15");
  }
  // Halme, die über die Raufenlatten hängen (1 px)
  for (const [ox, oy, len, dx, dy] of [[5, 5, 4, 1, 1], [9, 4, 5, 1, 0], [13, 6, 4, 1, 1], [16, 3, 4, 1, 1], [7, 10, 5, 1, 0], [12, 11, 3, 1, 1], [18, 9, 4, -1, 1], [15, 12, 4, 1, 1], [3, 12, 4, 1, 0]]) {
    const c = [STRAW_HI, STRAW_L, STRAW][Math.floor(rng() * 3)];
    p.line(hx0 + ox, hy0 + oy, hx0 + ox + len * dx, hy0 + oy + len * dy, C(c), 1);
  }
  // Schnee auf dem Raufendach
  for (let x = hx0 - 1; x <= hx0 + 22; x++) if (Math.sin(x * 0.7 + 0.4) > -0.35) { s(x, hy0 - 1, x % 4 === 1 ? SNOW_HI : SNOW); if (x % 5 === 2) s(x, hy0 - 2, SNOW); }
  // herausgefallenes Heu auf dem Boden vor der Raufe
  for (const [fx, fy, c] of [[12, 30, STRAW_L], [14, 31, STRAW], [17, 30, STRAW_HI], [19, 31, STRAW_D], [22, 30, STRAW], [10, 31, STRAW_D], [16, 32, STRAW_L], [21, 32, STRAW], [25, 31, STRAW_L]]) s(fx, fy, c);

  // --- Wasserstelle rechts hinten: Holztrog mit Eiskante und Schneerand ---
  const tx0 = 58, ty0 = 15;
  p.ellipse(tx0 + 10, 27.2, 12.2, 2.2, C("#3d3229", 95));
  // Füße / Kufen
  r(tx0 + 2, 24, 3, 4, "#4a3524"); r(tx0 + 15, 24, 3, 4, "#4a3524");
  s(tx0 + 2, 27, "#33231a"); s(tx0 + 15, 27, "#33231a");
  // Trogkörper (Trapez: oben breiter)
  r(tx0 - 1, ty0 + 2, 23, 9, C(RIM));
  r(tx0, ty0 + 3, 21, 7, C(WOOD));
  r(tx0, ty0 + 3, 21, 2, C(WOOD_HI));
  r(tx0, ty0 + 9, 21, 1, C(WOOD_LO));
  r(tx0, ty0 + 3, 2, 7, C("#9a7856")); r(tx0 + 19, ty0 + 3, 2, 7, C(WOOD_LO));
  // Daubenfugen + Nägel
  for (const bx of [6, 10, 14]) { r(tx0 + bx, ty0 + 4, 1, 5, C(WOOD_LO)); }
  s(tx0 + 2, ty0 + 5, "#2b1d15"); s(tx0 + 18, ty0 + 5, "#2b1d15");
  // Wasser im Trog: dunkel, Himmelsspiegelung, Eiskante
  r(tx0 + 2, ty0 + 3, 17, 4, C("#3e5a64"));
  r(tx0 + 2, ty0 + 3, 17, 1, C("#5f8492"));
  r(tx0 + 4, ty0 + 4, 6, 1, C("#8fb3bf"));
  s(tx0 + 12, ty0 + 4, "#8fb3bf"); s(tx0 + 13, ty0 + 5, "#b9d4dc");
  // dünne Eisschicht am linken Rand mit hellem Glanz
  r(tx0 + 2, ty0 + 3, 4, 2, C("#c7dde5")); s(tx0 + 2, ty0 + 3, "#eaf3f5"); s(tx0 + 5, ty0 + 3, "#9fbec9");
  // Schneerand auf dem Trog
  for (let x = tx0; x <= tx0 + 20; x++) {
    const wv = Math.sin(x * 0.6 + 0.3) + Math.sin(x * 0.25);
    if (wv > -0.2) s(x, ty0 + 2, SNOW);
    if (wv > 0.85) { s(x, ty0 + 1, SNOW); s(x + 1, ty0 + 2, SNOW_SH); }
  }
  for (let x = tx0 + 2; x < tx0 + 19; x++) if (rng() < 0.3) s(x, ty0 + 1, x % 3 ? SNOW_SH : SNOW);
  // kleiner Eimer neben dem Trog (konisch, 6→5 px, Bügel 1 px)
  r(76, 21, 5, 1, C(RIM)); r(75, 22, 6, 5, C(RIM)); r(76, 27, 5, 1, C(RIM));
  r(76, 21, 4, 1, C("#8a949c"));
  r(76, 22, 4, 4, C("#aab4bb")); r(76, 22, 1, 4, C("#d3dde2")); r(79, 21, 1, 5, C("#77828a"));
  r(76, 26, 4, 1, C("#6f7a82"));
  r(76, 20, 1, 1, C("#5a656d")); r(78, 19, 2, 1, C("#5a656d")); r(80, 20, 1, 1, C("#5a656d")); // Bügel
  s(77, 23, "#eef6fb"); s(77, 24, "#dfe9ef"); // Schnee am Eimerrand

  p.outline(INK);
  return p;
}

/* ---------- front layer: closed fence with a braced, latched gate ---------- */
export function makePenFront() {
  const W = PEN.w, H = PEN.h;
  const p = new Px(W, H);
  const rng = mulberry32(4344);

  const rail = (y, x0, x1) => {
    for (let x = x0; x <= x1; x++) {
      const yy = y + (Math.sin(x * 0.13 + y) > 0.82 ? 1 : 0);
      p.set(x, yy - 1, C("#33231a"));
      p.set(x, yy, C("#b8956f"));
      p.set(x, yy + 1, C(WOOD));
      p.set(x, yy + 2, C(WOOD_MID));
      p.set(x, yy + 3, C(WOOD_LO));
      p.set(x, yy + 4, C("#33231a"));
    }
    // Maserung + Astlöcher
    for (let x = x0 + 4; x < x1 - 4; x += 9 + Math.floor(rng() * 12)) {
      const len = 3 + Math.floor(rng() * 5);
      const col = rng() < 0.5 ? WOOD_LO : rng() < 0.6 ? WOOD_HI : WOOD_MID;
      for (let k = 0; k < len && x + k < x1 - 2; k++) p.set(x + k, y + 2, C(col));
    }
    for (let x = x0 + 7; x < x1 - 6; x += 22 + Math.floor(rng() * 16)) {
      p.set(x, y + 1, C(WOOD_MID)); p.set(x + 1, y + 1, C(WOOD_LO)); p.set(x, y + 2, C(WOOD_LO));
    }
    // Schnee auf der Latte
    let x = x0 + 2 + Math.floor(rng() * 6);
    while (x < x1 - 5) {
      const len = 5 + Math.floor(rng() * 9);
      for (let k = 0; k < len && x + k < x1 - 1; k++) {
        if (k === 3 && rng() < 0.35) continue;
        p.set(x + k, y - 2, C(k % 5 === 2 ? SNOW_HI : rng() < 0.7 ? SNOW : SNOW_SH));
        if (k > 1 && k < len - 2 && rng() < 0.35) p.set(x + k, y - 3, C(SNOW));
      }
      x += len + 7 + Math.floor(rng() * 11);
    }
  };

  // --- vordere Latten links und rechts vom Tor ---
  rail(33, 7, 25);
  rail(40, 7, 25);
  rail(33, 60, 78);
  rail(40, 60, 78);

  // --- geschlossenes Tor (Mitte): senkrechte Bretter, Querriemen, Kopfband, Eisenbeschläge ---
  // Torrahmen dunkel
  p.rect(32, 29, 22, 18, C("#33231a"));
  // 5 senkrechte Bretter mit Fugen und Maserung
  for (let b = 0; b < 5; b++) {
    const bx = 33 + b * 4;
    p.rect(bx, 30, 4, 16, C(b % 2 ? "#9c7651" : "#8f6845"));
    p.rect(bx, 30, 1, 16, C(b % 2 ? "#c39c72" : "#b8956f"));
    p.rect(bx + 3, 30, 1, 16, C(WOOD_LO));
    p.rect(bx, 45, 4, 1, C("#3f3129"));
    p.set(bx + 1, 33 + b, C(WOOD_MID)); p.set(bx + 1, 34 + b, C(WOOD_MID));
    p.set(bx + 2, 39 - (b % 2), C(WOOD_DEEP));
  }
  // zwei Querriemen + schräges Kopfband
  for (const ry of [33, 40]) {
    p.rect(33, ry, 20, 3, C("#33231a"));
    p.rect(33, ry, 20, 1, C("#c39c72"));
    p.rect(33, ry + 1, 20, 1, C(WOOD));
    p.rect(33, ry + 2, 20, 1, C(WOOD_DEEP));
  }
  // Kopfband (Diagonale) mit Lichtkante, schlank und ohne dunklen Rahmen
  for (let k = 0; k < 12; k++) {
    const x = 36 + k, y = 41 - Math.round(k * 0.62);
    p.set(x, y, C("#c39c72")); p.set(x, y + 1, C(WOOD_LO)); p.set(x + 1, y + 1, C(WOOD_DEEP));
  }
  // Nägel an den Riemenkreuzungen
  for (const [nx, ny] of [[34, 33], [38, 34], [42, 33], [49, 34], [51, 33], [35, 40], [40, 41], [46, 40], [51, 41]]) p.set(nx, ny, C("#2b1d15"));
  // zwei Eisenscharniere links (dunkel mit Glanzkante) + Riegel rechts
  for (const hy of [32, 40]) {
    p.rect(34, hy, 3, 2, C("#5a656d")); p.rect(34, hy, 3, 1, C("#aab6bd")); p.set(36, hy + 1, C("#3b434a"));
    p.rect(33, hy, 1, 2, C("#3b434a"));
  }
  p.rect(48, 36, 5, 2, C("#33231a"));
  p.rect(49, 36, 4, 1, C("#aab6bd")); p.set(52, 37, C("#eef6fa")); p.set(49, 37, C("#5a656d"));
  // kleiner Schneerand auf der Toroberkante + Schneehäufchen am Torfuß
  for (let x = 33; x < 53; x++) if (Math.sin(x * 0.7) + Math.sin(x * 0.3) > -0.55) p.set(x, 29, C(x % 5 === 1 ? SNOW_HI : SNOW));
  p.ellipse(43, 47.4, 11.5, 1.8, C(SNOW_SH)); p.ellipse(42, 46.9, 9.2, 1.3, C(SNOW));

  // --- Pfosten: zwei Eckpfosten und zwei Torpfosten, mit Kopfbändern, Nägeln und Schneekappen ---
  // Kopfbänder (diagonale Stützen) an den Torpfosten zum Tor hin
  for (const [bx, by, dir] of [[33, 30, 1], [53, 30, -1]]) {
    for (let k = 0; k < 5; k++) {
      const x = bx + dir * k, y = by + k;
      p.rect(x, y, 2, 2, C("#33231a"));
      p.set(x, y, C("#b8956f")); p.set(x + 1, y + 1, C(WOOD_MID));
    }
  }
  woodPost(p, 1, 30, 8, 18, rng, true, true);
  woodPost(p, 77, 30, 8, 18, rng, true, true);
  woodPost(p, 25, 27, 7, 21, rng, true, true);
  woodPost(p, 54, 27, 7, 21, rng, true, true);
  // Nägel an den Pfosten (dunkel mit winzigem Lichtpunkt)
  for (const [nx, ny] of [[6, 34], [5, 35], [6, 41], [5, 42], [80, 34], [81, 35], [80, 41], [81, 42], [29, 34], [28, 35], [29, 41], [58, 34], [57, 35], [58, 41]]) {
    p.set(nx, ny, C("#2b1d15"));
  }
  // Schneekappen-Verstärkung auf den Torpfosten (etwas höher)
  for (const gx of [25, 54]) {
    p.rect(gx - 2, 20, 11, 3, C(SNOW_SH)); p.rect(gx - 1, 19, 9, 2, C(SNOW)); p.set(gx + 1, 18, C(SNOW_HI)); p.set(gx + 5, 18, C(SNOW_HI));
    p.rect(gx - 1, 22, 9, 1, C("#8a7460"));
  }

  // --- Schneewehen an den Ecken und am Fuß ---
  p.ellipse(7, 48.2, 7.4, 2.3, C(SNOW_SH));
  p.ellipse(6, 47.6, 5.8, 1.7, C(SNOW));
  p.ellipse(79, 48.2, 7.4, 2.3, C(SNOW_SH));
  p.ellipse(80, 47.6, 5.8, 1.7, C(SNOW));
  p.set(4, 47, C(SNOW_HI)); p.set(7, 46, C(SNOW_HI)); p.set(83, 47, C(SNOW_HI)); p.set(80, 46, C(SNOW_HI));
  // feuchter dunkler Streifen am Fuß der Pfosten (Kontakt)
  p.rect(2, 47, 6, 1, C("#3f3129")); p.rect(78, 47, 6, 1, C("#3f3129"));

  p.outline(INK);
  return p;
}
