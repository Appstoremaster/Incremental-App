import { Px, C, mulberry32 } from "./pixel-lib.mjs";

const OUTLINE = C("#3a2a1c");

/* ---------- small helpers ---------- */

function quadSpan(y, q) {
  const t = (y - q.y0) / (q.y1 - q.y0);
  return [q.x0a + (q.x0b - q.x0a) * t, q.x1a + (q.x1b - q.x1a) * t];
}

function fillQuad(p, q, col) {
  for (let y = Math.round(q.y0); y <= Math.round(q.y1); y++) {
    const t = (y - q.y0) / (q.y1 - q.y0);
    const xa = Math.round(q.x0a + (q.x0b - q.x0a) * t);
    const xb = Math.round(q.x1a + (q.x1b - q.x1a) * t);
    p.rect(xa, y, xb - xa + 1, 1, col);
  }
}

function inQuad(x, y, q) {
  if (y < q.y0 || y > q.y1) return false;
  const t = (y - q.y0) / (q.y1 - q.y0);
  const xa = q.x0a + (q.x0b - q.x0a) * t;
  const xb = q.x1a + (q.x1b - q.x1a) * t;
  return x >= xa && x <= xb;
}

/* ---------- base building (expandable farmhouse / barn) ---------- */

function makeHouse() {
  const p = new Px(150, 124);
  const r = (x, y, w, h, hex, alpha = 255) => p.rect(x, y, w, h, C(hex, alpha));
  const s = (x, y, hex, alpha = 255) => p.set(x, y, C(hex, alpha));
  const e = (cx, cy, rx, ry, hex, alpha = 255) => p.ellipse(cx, cy, rx, ry, C(hex, alpha));
  const l = (x0, y0, x1, y1, hex, th = 1) => p.line(x0, y0, x1, y1, C(hex), th);

  // Runde 31: gemütliches Landhaus mit Giebelfront, warmen Fenstern, Schornstein und Schnee
  const PL = "#cdb38e", PL_L = "#dcc5a0", PL_D = "#af967b";      // Putz
  const TIM = "#4a362d", TIM_L = "#6a5040", TIM_D = "#33251f";    // Gebälk
  const SNOW = "#f6f1e6", SNOW_S = "#d6e0ea";
  const TEAL = "#3e6b69", TEAL_L = "#548683", TEAL_D = "#2d504e"; // Fensterläden
  const dc = 75;

  // --- Dachschrägen und Giebelwand ---
  const outerHalf = (y) => Math.max(0, (y - 4) / 0.754);
  const innerHalf = (y) => (y < 15 ? 0 : Math.min(53, (y - 15) * 1.282));
  for (let y = 4; y <= 56; y++) {
    const oh = outerHalf(y);
    const ih = innerHalf(y);
    const xa = Math.round(dc - oh), xb = Math.round(dc + oh);
    for (let x = xa; x <= xb; x++) {
      const d = Math.abs(x - dc);
      if (y >= 15 && d <= ih) {
        s(x, y, x < dc - 10 ? PL_L : x > dc + 12 ? PL_D : PL);
      } else {
        const left = x < dc;
        const band = Math.floor((y - 4) / 6) % 2;
        let col = left ? (band ? "#5d6a77" : "#64727f") : (band ? "#4a5561" : "#505c68");
        if ((y - 4) % 6 === 0) col = left ? "#3f4a55" : "#353f49";
        s(x, y, col);
      }
    }
  }
  // Schnee auf dem Dach: dicke Kante an den Schrägen und weiche Flecken
  for (let y = 4; y <= 56; y++) {
    const oh = outerHalf(y);
    const ih = innerHalf(y);
    const xa = Math.round(dc - oh), xb = Math.round(dc + oh);
    for (let x = xa; x <= xb; x++) {
      const d = Math.abs(x - dc);
      if (y >= 15 && d <= ih) continue;
      const edge = oh - d;
      const noise = Math.sin(x * 0.29 + y * 0.41) + Math.sin(x * 0.13 - y * 0.23 + 1.1);
      if (edge <= 2.0 || (edge <= 6.5 && noise > 0.85) || (y <= 11 && noise > -0.1)) {
        s(x, y, edge <= 0.7 || y <= 7 || noise > 0.7 ? SNOW : SNOW_S);
      }
    }
  }
  for (const [sx, sy] of [[64, 11], [72, 9], [82, 10], [90, 14], [61, 48], [96, 37], [32, 44], [48, 24]]) {
    s(sx, sy, SNOW); s(sx + 1, sy, SNOW); if (sy < 20) s(sx, sy + 1, SNOW_S);
  }

  // --- Schornstein ---
  r(102, 12, 10, 25, "#8b776c");
  r(102, 12, 2, 25, "#a48f82");
  r(109, 12, 3, 25, "#6f5c52");
  for (const by of [17, 22, 27, 32]) r(103, by, 6, 1, "#75635a");
  s(106, 19, "#75635a"); s(107, 25, "#75635a"); s(105, 30, "#75635a");
  r(99, 11, 16, 4, "#4b3b35");
  r(99, 11, 16, 1, "#6c564c");
  r(98, 8, 18, 3, SNOW);
  r(98, 11, 18, 1, SNOW_S);
  s(101, 7, SNOW); s(108, 7, SNOW); s(114, 7, SNOW);

  // --- Giebelschmuck: Gebälk, Pfosten, Querbalken, Giebelfenster ---
  for (let y = 16; y <= 56; y++) {
    const ih = innerHalf(y);
    const xl = Math.round(dc - ih), xr = Math.round(dc + ih);
    s(xl, y, TIM); s(xl + 1, y, TIM_L); s(xl + 2, y, PL_D);
    s(xr, y, TIM); s(xr - 1, y, TIM_D); s(xr - 2, y, PL_D);
  }
  r(74, 18, 3, 38, TIM);
  r(74, 18, 1, 38, TIM_L);
  s(74, 17, "#f2e8d4"); s(75, 16, "#f2e8d4"); s(76, 17, "#d9c9b0");
  r(49, 44, 52, 3, TIM);
  r(49, 44, 52, 1, TIM_L);
  r(49, 46, 52, 1, TIM_D);
  for (const [bx, by] of [[53, 48], [97, 48], [75, 50]]) s(bx, by, TIM);
  s(52, 48, TIM); s(98, 48, TIM);
  // Giebelfenster
  r(64, 25, 22, 20, "#ffcf8a", 22);
  r(67, 26, 16, 17, TIM);
  r(67, 26, 16, 1, TIM_L);
  r(69, 28, 12, 13, "#f3c472");
  r(70, 29, 10, 4, "#ffe2a3");
  r(71, 30, 6, 2, "#fff0c4");
  r(74, 28, 2, 13, TIM); r(69, 34, 12, 2, TIM);
  for (const [sx, sy] of [[63, 28], [82, 28]]) {
    r(sx, sy, 4, 13, TEAL);
    r(sx, sy, 4, 1, TEAL_L);
    for (let yy = sy + 3; yy < sy + 12; yy += 3) r(sx + 1, yy, 2, 1, TEAL_D);
  }
  r(66, 43, 18, 2, "#5b4335");
  r(66, 43, 18, 1, "#7a5c48");

  // --- Eave / Dachkante mit Schneelast ---
  r(5, 56, 140, 4, TIM);
  r(5, 56, 140, 1, TIM_L);
  r(5, 59, 140, 1, TIM_D);
  for (let x = 5; x <= 144; x++) {
    const wv = Math.sin(x * 0.33) + Math.sin(x * 0.14 + 1.3);
    if (wv > 0.15) s(x, 55, SNOW);
    if (wv > 0.75) { s(x, 54, SNOW); s(x + 1, 55, SNOW_S); }
  }

  // --- Putzwand ---
  for (let y = 60; y < 108; y++) {
    for (let x = 20; x <= 129; x++) {
      s(x, y, x < 36 ? PL_L : x > 112 ? PL_D : PL);
    }
  }
  for (const [tx, ty] of [[30, 68], [44, 78], [36, 98], [112, 70], [120, 92], [98, 78], [60, 72], [90, 98], [26, 84], [124, 66], [88, 66]]) {
    s(tx, ty, PL_L); s(tx + 1, ty, PL_L); s(tx, ty + 1, PL_D);
  }
  r(20, 60, 110, 3, "#3a2a1c", 46);
  // Fachwerk: Ecksäulen, Stockbalken
  r(20, 60, 5, 48, TIM); r(20, 60, 1, 48, TIM_L); r(24, 60, 1, 48, TIM_D);
  r(125, 60, 5, 48, TIM); r(125, 60, 1, 48, TIM_L); r(129, 60, 1, 48, TIM_D);
  r(20, 81, 110, 4, TIM);
  r(20, 81, 110, 1, TIM_L);
  r(20, 84, 110, 1, TIM_D);
  for (const [bx, by] of [[30, 82], [50, 82], [100, 82], [118, 82]]) s(bx, by, TIM_D);
  for (const px of [26, 123]) for (let y = 62; y < 80; y += 6) s(px, y, TIM_D);
  // Steinsockel
  r(18, 108, 114, 4, "#8f8679");
  r(18, 108, 114, 1, "#b3aa9c");
  for (let bx = 24; bx < 132; bx += 11) s(bx, 109, "#6d655b");
  for (let bx = 29; bx < 132; bx += 11) s(bx - 1, 110, "#6d655b");
  r(18, 111, 114, 1, "#665f56");

  // --- Fenster mit Läden und Blumenkästen ---
  const pane = (wx, wy, w, h, lit, shut, box) => {
    if (lit) r(wx - 5, wy - 5, w + 10, h + 10, "#ffcf8a", 22);
    if (shut) {
      for (const sx of [wx - 6, wx + w + 1]) {
        r(sx, wy, 5, h, TEAL);
        r(sx, wy, 5, 1, TEAL_L);
        r(sx + 4, wy, 1, h, TEAL_D);
        for (let yy = wy + 3; yy < wy + h - 1; yy += 3) r(sx + 1, yy, 3, 1, TEAL_D);
      }
    }
    r(wx - 2, wy - 2, w + 4, h + 4, TIM);
    r(wx - 2, wy - 2, w + 4, 1, TIM_L);
    r(wx - 2, wy - 2, 1, h + 4, TIM_L);
    if (lit) {
      r(wx, wy, w, h, "#f3c472");
      r(wx + 1, wy + 1, w - 2, 3, "#ffe0a0");
      r(wx + 2, wy + 2, Math.max(2, w - 8), 2, "#fff0c4");
      r(wx, wy, 2, h, "#e8b06a", 165);
      r(wx + w - 2, wy, 2, h, "#e8b06a", 165);
      s(wx + 3, wy + h - 3, "#ffe9b8"); s(wx + w - 4, wy + h - 4, "#ffe9b8");
    } else {
      r(wx, wy, w, h, "#8aa9b8");
      r(wx + 1, wy + 1, w - 2, 3, "#a9c4d0");
      s(wx + 2, wy + 2, "#d7e7ee"); s(wx + 3, wy + 3, "#c4dae4");
      l(wx + 2, wy + h - 4, wx + w - 4, wy + 2, "#c4dae4");
    }
    r(wx + Math.floor(w / 2) - 1, wy, 2, h, TIM);
    r(wx, wy + Math.floor(h / 2) - 1, w, 2, TIM);
    r(wx - 4, wy + h + 2, w + 8, 2, "#5b4335");
    r(wx - 4, wy + h + 2, w + 8, 1, "#7a5c48");
    if (box) {
      r(wx - 4, wy + h + 4, w + 8, 4, "#6b4a33");
      r(wx - 4, wy + h + 4, w + 8, 1, "#8a6347");
      r(wx - 4, wy + h + 7, w + 8, 1, "#4a3222");
      for (let fx = wx - 3; fx < wx + w + 1; fx += 4) {
        s(fx, wy + h + 3, "#6d8f5c"); s(fx + 1, wy + h + 3, "#87a878");
        s(fx, wy + h + 1, fx % 8 === 0 ? "#c76a5a" : "#e8d9b8");
        s(fx + 1, wy + h + 1, "#d9a84a");
        s(fx + 2, wy + h + 2, "#87a878");
      }
    }
  };
  pane(39, 65, 16, 15, true, true, false);
  pane(95, 65, 16, 15, true, true, false);
  pane(31, 89, 16, 14, true, true, true);
  pane(103, 89, 16, 14, true, true, true);

  // --- Eingang: Vordach, Pfosten, Tür, Stufen ---
  for (let y = 73; y <= 84; y++) {
    const half = (y - 73) * 1.72;
    const xa = Math.round(dc - half), xb = Math.round(dc + half);
    for (let x = xa; x <= xb; x++) {
      const isLeft = x < dc;
      let col = isLeft ? "#62707d" : "#4a5561";
      if ((y - 73) % 4 === 0) col = isLeft ? "#3f4a55" : "#353f49";
      const edge = half - Math.abs(x - dc);
      if (edge <= 1.6 || (y <= 76 && ((x + y) % 5 < 2))) col = edge < 0.6 ? SNOW : SNOW_S;
      s(x, y, col);
    }
  }
  r(56, 84, 38, 3, TIM);
  r(56, 84, 38, 1, TIM_L);
  r(56, 86, 38, 1, TIM_D);
  r(59, 87, 3, 21, TIM); r(59, 87, 1, 21, TIM_L); r(61, 87, 1, 21, TIM_D);
  r(88, 87, 3, 21, TIM); r(88, 87, 1, 21, TIM_L); r(90, 87, 1, 21, TIM_D);
  // warme Laterne am linken Pfosten
  e(60, 92, 6, 6, "#ffd88f", 38);
  r(59, 90, 3, 4, "#ffd88f");
  s(60, 91, "#fff0c4");
  r(59, 89, 3, 1, "#3a2a22"); r(59, 94, 3, 1, "#3a2a22");
  // Türrahmen und Tür
  r(66, 86, 18, 22, TIM);
  r(66, 86, 18, 1, TIM_L);
  r(68, 88, 14, 20, TEAL);
  r(68, 88, 14, 3, "#ffd88f");
  s(69, 89, "#fff0c4"); s(70, 89, "#fff0c4");
  r(74, 88, 2, 3, TIM);
  r(68, 91, 14, 1, TIM_D);
  for (const [px, py, pw, ph] of [[70, 94, 4, 6], [76, 94, 4, 6], [70, 102, 4, 4], [76, 102, 4, 4]]) {
    r(px, py, pw, ph, TEAL_D);
    r(px, py, pw, 1, TEAL_L);
  }
  s(80, 99, "#e8c268"); s(80, 100, "#8f6a2a");
  // Türkranz
  for (const [wx, wy] of [[72, 93], [73, 92], [74, 92], [75, 93], [75, 94], [74, 95], [73, 95], [72, 94]]) s(wx, wy, (wx + wy) % 2 ? "#5b7a50" : "#7a9a6a");
  s(73, 93, "#c76a5a"); s(74, 94, "#e8d9b8");
  // Stufen
  r(62, 108, 26, 3, "#b2a898");
  r(62, 108, 26, 1, "#d0c7b8");
  r(62, 110, 26, 1, "#7f7668");
  r(59, 111, 32, 4, "#9a9183");
  r(59, 111, 32, 1, "#c1b8a8");
  r(59, 114, 32, 1, "#756d60");
  for (const sx of [65, 73, 81, 87]) s(sx, 113, "#756d60");
  e(75, 114, 22, 2.2, "#ffcf8a", 42);

  // --- Gras und Schneereste am Fuß ---
  e(23, 110, 8, 2.2, "#e9eef2");
  e(127, 110, 8, 2.2, "#e9eef2");
  e(12, 111, 6, 1.8, "#e9eef2");
  e(139, 112, 6, 1.8, "#e9eef2");
  s(22, 109, "#ffffff"); s(126, 110, "#ffffff"); s(11, 110, "#ffffff");
  for (const [tx, ty] of [[14, 112], [20, 112], [29, 112], [50, 111], [54, 113], [96, 111], [100, 113], [121, 112], [133, 112], [137, 113]]) {
    s(tx, ty, "#5f7c63"); s(tx, ty - 1, "#8aa387"); s(tx + 1, ty - 1, "#6c8a5f");
  }

  p.outline(OUTLINE);
  // Runde 32: Der Schornsteinrauch wird nicht mehr gebacken, sondern live im Hof gezeichnet
  // und driftet mit demselben Wind wie die Schneeflocken (pixel-preview.js).

  return p;
}

/* ---------- ground details ---------- */

function grassBlades(p, rng, n, x0, y0, x1, y1, avoid = null) {
  const cols = ["#82a06f", "#789663", "#5c7a55", "#8fa87c", "#6c8a5f", "#7c9a69"];
  for (let i = 0; i < n; i++) {
    const x = Math.round(x0 + rng() * (x1 - x0));
    const y = Math.round(y0 + rng() * (y1 - y0));
    if (avoid && avoid(x, y)) continue;
    const c = C(cols[(rng() * cols.length) | 0]);
    p.set(x, y, c);
    if (rng() < 0.5) p.set(x, y - 1, c);
    if (rng() < 0.24) p.set(x + 1, y - 1, C(cols[(rng() * cols.length) | 0]));
    if (rng() < 0.08) p.set(x - 1, y, C("#a3bb92"));
  }
}

function flower(p, x, y, petal, rng, big = false) {
  const stemH = (big ? 4 : 2) + ((rng() * 3) | 0);
  const stemDark = C("#4f7c3f");
  const stemLight = C("#6f9e58");
  for (let k = 0; k < stemH; k++) p.set(x, y - k, k === 0 ? stemDark : stemLight);
  p.set(x + 1, y - Math.max(1, stemH - 2), C("#7fae60"));
  if (rng() < 0.65) p.set(x - 1, y - Math.max(1, stemH - 1), C("#6f9e58"));
  const ty = y - stemH;
  const center = petal === "#f2cf5b" || petal === "#f6d98a" ? "#c9823a" : "#f2cf5b";
  if (big) {
    const offsets = [
      [-2, 0],
      [2, 0],
      [0, -2],
      [0, 2],
      [-2, -2],
      [2, -2],
      [-2, 2],
      [2, 2],
    ];
    for (const [dx, dy] of offsets) p.set(x + dx, ty + dy, C(petal));
    for (const [dx, dy] of [
      [-1, 0],
      [1, 0],
      [0, -1],
      [0, 1],
      [-1, -1],
      [1, -1],
      [-1, 1],
      [1, 1],
    ]) {
      p.set(x + dx, ty + dy, C(petal));
    }
    p.set(x, ty, C(center));
    p.set(x - 1, ty - 1, C("#ffffff", 110));
    p.set(x + 2, ty, C("#000000", 0));
  } else {
    p.set(x, ty, C(petal));
    p.set(x - 1, ty, C(petal));
    p.set(x + 1, ty, C(petal));
    p.set(x, ty - 1, C(petal));
    p.set(x, ty + 1, C(petal));
    p.set(x, ty, C(center));
    p.set(x + 1, ty - 1, C("#ffffff", 90));
  }
}

function flowerPatch(p, cx, cy, rx, ry, count, palette, rng) {
  for (let i = 0; i < count; i++) {
    const ang = rng() * Math.PI * 2;
    const rad = Math.sqrt(rng()) * 0.96;
    const x = Math.round(cx + Math.cos(ang) * rad * rx);
    const y = Math.round(cy + Math.sin(ang) * rad * ry);
    const petal = palette[(rng() * palette.length) | 0];
    flower(p, x, y, petal, rng, rng() < 0.34);
  }
}

function cloverPatch(p, cx, cy, rx, ry, count, rng) {
  for (let i = 0; i < count; i++) {
    const ang = rng() * Math.PI * 2;
    const rad = Math.sqrt(rng()) * 0.96;
    const x = Math.round(cx + Math.cos(ang) * rad * rx);
    const y = Math.round(cy + Math.sin(ang) * rad * ry);
    p.set(x, y + 1, C("#4f7c3f"));
    p.set(x - 1, y, C("#7fae60"));
    p.set(x + 1, y, C("#7fae60"));
    p.set(x, y - 1, C("#9cc47a"));
    p.set(x, y, C("#6f9e58"));
    if (rng() < 0.22) p.set(x + 1, y - 2, C(rng() < 0.5 ? "#f6f0e2" : "#f0c9dd"));
  }
}


/* ---------- butterflies ---------- */

function butterfly(p, x, y, w1, w2) {
  p.set(x - 2, y, C(w1));
  p.set(x - 1, y - 1, C(w1));
  p.set(x - 1, y, C(w2));
  p.set(x + 1, y - 1, C(w1));
  p.set(x + 2, y, C(w1));
  p.set(x + 1, y, C(w2));
  p.set(x, y, C("#3a2e22"));
  p.set(x, y - 1, C("#5a4632"));
  p.set(x - 2, y + 1, C(w2));
  p.set(x + 2, y + 1, C(w2));
  p.set(x - 1, y + 1, C(w1, 190));
  p.set(x + 1, y + 1, C(w1, 190));
}

/* ============================================================
   Build the ranch-hub scene
   ============================================================ */

export { makeHouse, grassBlades, flower, flowerPatch, cloverPatch, butterfly, OUTLINE };
