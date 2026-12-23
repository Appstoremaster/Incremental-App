import { Px, C, mulberry32 } from "./pixel-lib.mjs";

/* ============================================================
   Runde 12: Stallgehege (Pen) und Wanted-Poster für die Hasen
   Runde 15: Pen kleiner (86×50), Wanted als altes Western-Schild:
   Pfosten + Querbalken (wanted-post.png) und ein hängendes, schwingendes
   Schild (wanted-board.png).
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
// hanging wanted sign near the right fence, shown while the hares are away
export const WANTED = {
  x: 540,
  y: 182,
  w: 56,
  h: 86,
  board: { dx: 9, dy: 11, w: 46, h: 54, pivotX: 23, pivotY: 1 },
};

const WOOD = "#8a5f3c", WOOD_HI = "#b08356", WOOD_LO = "#5c3c26", WOOD_DEEP = "#43312a", RIM = "#2e241a";
const SNOW = "#f4f9fc", SNOW_HI = "#ffffff", SNOW_SH = "#dbe9f2";
const INK = "#33231a", INK_RED = "#b0492f", PAPER = "#efe3c4", PAPER_HI = "#fff6dc", PAPER_SH = "#e3d4b2";

function woodPost(p, x, y, w, h, cap = true) {
  // dark rim, body, light left edge, shaded right edge, knots
  p.rect(x - 1, y - 1, w + 2, h + 2, C(RIM));
  p.rect(x, y, w, h, C(WOOD));
  p.rect(x, y, 2, h, C(WOOD_HI));
  p.rect(x + w - 2, y, 2, h, C(WOOD_LO));
  p.rect(x + w - 1, y, 1, h, C(WOOD_DEEP));
  p.set(x + 3, y + Math.round(h * 0.3), C(WOOD_DEEP));
  p.set(x + w - 4, y + Math.round(h * 0.62), C(WOOD_DEEP));
  if (cap) {
    // post cap + snow
    p.rect(x - 2, y - 4, w + 4, 4, C(RIM));
    p.rect(x - 1, y - 3, w + 2, 3, C("#8f6c4c"));
    p.rect(x - 1, y - 3, w + 2, 1, C(WOOD_HI));
    p.rect(x - 1, y - 5, w + 2, 2, C(SNOW_SH));
    p.rect(x, y - 6, w - 1, 2, C(SNOW));
    p.set(x + 2, y - 7, C(SNOW_HI));
    p.set(x + w - 4, y - 7, C(SNOW_HI));
  }
}

/* ---------- back layer: pen floor, back + side fences, hay rack, water trough ---------- */
export function makePenBack() {
  const W = PEN.w, H = PEN.h;
  const p = new Px(W, H);
  const rng = mulberry32(1212);

  // straw / dirt paddock floor with rounded corners
  for (let y = 17; y < 49; y++) {
    for (let x = 4; x < 82; x++) {
      const cx = x < 12 ? 12 - x : x > 74 ? x - 74 : 0;
      const cy = y < 25 ? 25 - y : y > 44 ? y - 44 : 0;
      if (Math.hypot(cx, cy) > 8.4) continue;
      const edge = Math.hypot(cx, cy) > 6.8;
      let col = y > 34 ? "#a98e64" : "#b79c72";
      if (edge) col = "#8a7250";
      if (!edge && y < 27) col = "#c2a87c";
      p.set(x, y, C(col));
    }
  }
  // straw flecks, paw marks
  for (let i = 0; i < 110; i++) {
    const x = 8 + Math.floor(rng() * 70), y = 20 + Math.floor(rng() * 27);
    if (!p.opaque(x, y)) continue;
    const col = rng() < 0.45 ? "#d9c08a" : rng() < 0.5 ? "#e8d4a2" : "#8f7852";
    p.set(x, y, C(col));
    if (rng() < 0.4) p.set(x + 1, y, C(col));
  }
  for (const [x, y] of [[24, 40], [29, 43], [35, 38], [41, 44], [46, 40], [52, 42], [57, 39], [62, 44], [67, 41], [49, 46], [38, 47], [31, 36]]) {
    p.set(x, y, C("#8a7250"));
    p.set(x + 1, y - 1, C("#8a7250"));
  }

  // back fence: posts + two hanging rails
  woodPost(p, 2, 7, 7, 15);
  woodPost(p, 77, 7, 7, 15);
  for (const ry of [8, 13]) {
    p.rect(8, ry - 1, 70, 5, C(RIM));
    p.rect(9, ry, 68, 3, C(WOOD));
    p.rect(9, ry, 68, 1, C(WOOD_HI));
    p.rect(9, ry + 2, 68, 1, C(WOOD_LO));
    for (let x = 12; x < 76; x++) if (rng() < 0.3) p.set(x, ry - 1, C(rng() < 0.5 ? SNOW : SNOW_SH));
  }
  // side fences: slanted vertical planks going down to the front corners
  for (const sx of [2, 77]) {
    p.rect(sx - 1, 21, 8, 28, C(RIM));
    p.rect(sx, 22, 6, 26, C(WOOD));
    p.rect(sx, 22, 2, 26, C(WOOD_HI));
    p.rect(sx + 4, 22, 2, 26, C(WOOD_LO));
    for (let y = 28; y < 46; y += 7) p.rect(sx, y, 6, 1, C(WOOD_DEEP));
  }

  // hay rack at the back-left corner
  p.rect(10, 17, 16, 10, C(RIM));
  p.rect(11, 18, 14, 8, C("#7a5434"));
  p.rect(11, 18, 14, 2, C(WOOD_HI));
  p.ellipse(18, 22, 6.6, 3.4, C("#b98f3c"));
  p.ellipse(18, 21.7, 5.8, 2.8, C("#e8c25c"));
  for (const [hx, hy, l] of [[13, 21, 4], [17, 20, 4], [20, 22, 4], [15, 23, 3], [19, 24, 3]]) {
    p.line(hx, hy, hx + l, hy + 1, C("#f6dc8a"), 1);
  }
  for (const [hx, hy] of [[12, 24], [18, 25], [22, 25], [15, 26]]) {
    p.rect(hx, hy, 1, 2, C("#d9b24c"));
    p.set(hx - 1, hy + 2, C("#8a672c"));
    p.set(hx + 1, hy + 2, C("#8a672c"));
  }

  // water trough at the back-right corner
  p.rect(60, 17, 18, 9, C(RIM));
  p.rect(61, 18, 16, 7, C("#7a5434"));
  p.rect(61, 18, 16, 2, C(WOOD_HI));
  p.rect(62, 19, 14, 4, C("#3f6f8c"));
  p.rect(62, 19, 14, 3, C("#5b97b8"));
  p.rect(62, 19, 14, 1, C("#8fc1d9"));
  p.set(66, 21, C("#d7eef8"));
  p.set(67, 21, C("#d7eef8"));
  p.set(71, 20, C("#d7eef8"));
  p.rect(61, 25, 16, 1, C(WOOD_LO));
  // snow cap on the trough rim
  p.rect(61, 16, 6, 1, C(SNOW));
  p.set(67, 16, C(SNOW_SH));
  p.set(72, 16, C(SNOW_SH));

  return p;
}

/* ---------- front layer: closed fence with a latched gate ---------- */
export function makePenFront() {
  const W = PEN.w, H = PEN.h;
  const p = new Px(W, H);
  const rng = mulberry32(4242);

  // shadow strip under the fence
  p.rect(3, 45, 80, 4, C("#1f301a", 46));

  // rails across the front (behind the gate overlay, posts come last)
  for (const ry of [32, 39]) {
    p.rect(6, ry - 1, 74, 6, C(RIM));
    p.rect(7, ry, 72, 4, C(WOOD));
    p.rect(7, ry, 72, 1, C(WOOD_HI));
    p.rect(7, ry + 3, 72, 1, C(WOOD_LO));
    for (let x = 10; x < 78; x++) {
      if (rng() < 0.34) p.set(x, ry - 1, C(rng() < 0.5 ? SNOW : SNOW_SH));
      if (rng() < 0.08) p.set(x, ry + 1, C(WOOD_LO));
    }
  }

  // closed gate between the two gate posts: lighter planks, cross brace, iron latch
  p.rect(33, 30, 20, 16, C(RIM));
  p.rect(34, 31, 18, 14, C("#9c6b41"));
  p.rect(34, 31, 18, 1, C("#bf9060"));
  p.rect(34, 44, 18, 1, C(WOOD_LO));
  for (let x = 36; x < 52; x += 4) p.rect(x, 32, 1, 13, C("#7a5333"));
  for (const ry of [34, 40]) {
    p.rect(34, ry, 18, 3, C("#8a5f3c"));
    p.rect(34, ry, 18, 1, C("#b5875a"));
    p.rect(34, ry + 2, 18, 1, C(WOOD_LO));
  }
  p.line(35, 43, 51, 34, C(WOOD_LO), 1);
  p.line(35, 34, 51, 43, C(WOOD_LO), 1);
  // iron hinges + latch
  p.rect(35, 31, 2, 14, C("#4f5860"));
  p.rect(49, 31, 2, 14, C("#4f5860"));
  p.rect(41, 36, 5, 2, C(RIM));
  p.rect(42, 37, 4, 1, C("#aab6bd"));
  p.set(46, 37, C("#eef6fa"));
  // little snow line on the gate top
  for (let x = 35; x < 52; x++) if (rng() < 0.45) p.set(x, 29, C(SNOW));

  // posts: two corners and two gate posts with snow caps
  woodPost(p, 1, 31, 8, 16);
  woodPost(p, 77, 31, 8, 16);
  woodPost(p, 26, 29, 7, 18);
  woodPost(p, 53, 29, 7, 18);

  // snow heap at the corners
  p.ellipse(8, 48.5, 6.5, 2.2, C(SNOW));
  p.ellipse(78, 48.5, 6.5, 2.2, C(SNOW_SH));
  p.set(6, 47, C(SNOW_HI));
  p.set(80, 47, C(SNOW_HI));

  return p;
}

/* ---------- wanted sign, part 1: post with crossbar and iron hook (static) ---------- */
export function makeWantedPost() {
  const W = WANTED.w, H = WANTED.h;
  const p = new Px(W, H);
  const s = (x, y, col) => p.set(x, y, typeof col === "string" ? C(col) : col);
  const r = (x, y, w, h, col) => p.rect(x, y, w, h, typeof col === "string" ? C(col) : col);

  // snow mound and grass at the foot
  p.ellipse(5.5, 83.5, 9.5, 2.8, C(SNOW_SH));
  p.ellipse(5.5, 83, 7.6, 2.0, C(SNOW));
  s(3, 82, SNOW_HI);
  s(9, 83, SNOW_HI);
  s(14, 83, "#4f7a40");
  s(14, 82, "#6f9c55");

  // post: dark rim, weathered wood, light left edge, shaded right edge
  r(0, 4, 9, 80, C(RIM));
  r(1, 5, 7, 78, C("#7a5434"));
  r(1, 5, 2, 78, C("#a67a4e"));
  r(6, 5, 2, 78, C("#5c3c26"));
  r(7, 5, 1, 78, C(WOOD_DEEP));
  for (const [kx, ky] of [[3, 24], [5, 42], [2, 59], [5, 72]]) {
    s(kx, ky, "#43312a");
    s(kx + 1, ky, "#5c3c26");
    s(kx, ky + 1, "#43312a");
  }
  for (let y = 16; y < 80; y += 12) {
    s(4, y + 2, "#8a6544");
    s(3, y + 3, "#8a6544");
  }
  // cap on top of the post with snow
  r(0, 2, 10, 3, C(RIM));
  r(1, 3, 8, 2, C("#8a6544"));
  r(2, 3, 4, 1, C(WOOD_HI));
  r(2, 1, 6, 1, C(SNOW));
  s(3, 0, SNOW_HI);
  s(7, 1, C(SNOW_SH));

  // arm (crossbar) reaching right, with an iron strap at the joint
  r(8, 4, 45, 7, C(RIM));
  r(9, 5, 43, 5, C("#8a5f3c"));
  r(9, 5, 43, 1, C("#b08356"));
  r(9, 9, 43, 1, C(WOOD_LO));
  s(52, 6, "#5c3c26");
  s(52, 7, "#5c3c26");
  r(10, 4, 3, 7, C("#3a3f47"));
  s(11, 6, "#8a949c");
  // wooden knee brace from the post up to the arm
  for (const [bx, by] of [[9, 19], [10, 18], [11, 17], [12, 16], [13, 15], [14, 14], [15, 13], [16, 12], [17, 11]]) {
    r(bx, by, 2, 2, C(RIM));
    r(bx, by, 1, 1, C("#8a6544"));
  }
  // snow resting on the arm
  r(20, 3, 12, 2, C(SNOW));
  s(22, 2, SNOW_HI);
  s(26, 2, SNOW_HI);
  r(36, 3, 10, 1, C(SNOW_SH));
  s(38, 2, C(SNOW));
  // iron hook under the arm where the board hangs (same x as the board's top ring)
  r(31, 10, 3, 2, C("#2e3338"));
  s(32, 10, "#8a949c");
  s(32, 11, "#5b6470");

  return p;
}

/* ---------- wanted sign, part 2: hanging, swinging board with "WANTED – HASEN" ---------- */
const WANTED_FONT = {
  W: ["10001", "10001", "10001", "10101", "10101", "11011", "10001"],
  A: ["01110", "10001", "10001", "11111", "10001", "10001", "10001"],
  N: ["10001", "11001", "10101", "10011", "10001", "10001", "10001"],
  T: ["11111", "00100", "00100", "00100", "00100", "00100", "00100"],
  E: ["11111", "10000", "10000", "11110", "10000", "10000", "11111"],
  D: ["11110", "10001", "10001", "10001", "10001", "10001", "11110"],
};
const WANTED_SMALL = {
  H: ["101", "101", "111", "101", "101"],
  A: ["010", "101", "111", "101", "101"],
  S: ["011", "100", "010", "001", "110"],
  E: ["111", "100", "110", "100", "111"],
  N: ["101", "111", "111", "101", "101"],
};

export function makeWantedBoard() {
  const W = WANTED.board.w, H = WANTED.board.h;
  const p = new Px(W, H);
  const s = (x, y, col) => p.set(x, y, typeof col === "string" ? C(col) : col);
  const r = (x, y, w, h, col) => p.rect(x, y, w, h, typeof col === "string" ? C(col) : col);

  // one iron ring at the top centre, right under the hook (the pivot of the swing)
  r(21, 0, 4, 4, C(RIM));
  r(22, 0, 2, 3, C("#7f8a94"));
  s(22, 0, "#dbe3e9");
  s(23, 2, "#4f5860");
  r(22, 4, 2, 1, C("#2e3338"));

  // weathered wooden board made of three planks, dark rim, chipped corners
  r(2, 4, 42, 48, C(RIM));
  r(3, 5, 40, 46, C("#7a5434"));
  r(3, 5, 40, 2, C("#a1784e"));
  r(3, 49, 40, 2, C("#5c3c26"));
  r(41, 5, 2, 46, C("#5c3c26"));
  for (const py of [20, 35]) {
    r(3, py, 40, 1, C("#4a3020"));
    r(3, py + 1, 40, 1, C("#94673f"));
  }
  // chipped edges: the dark rim bites into the wood
  for (const [cx, cy, cw, ch] of [[3, 5, 4, 2], [3, 5, 2, 4], [39, 5, 4, 2], [41, 5, 2, 3], [3, 47, 3, 4], [40, 48, 4, 3]]) r(cx, cy, cw, ch, C(RIM));
  r(5, 6, 3, 1, C("#c99662"));
  r(36, 46, 3, 1, C("#5c3c26"));
  // knots and grain lines
  for (const [gx, gy, gl] of [[5, 12, 4], [34, 12, 5], [6, 25, 3], [33, 28, 4], [6, 42, 4], [33, 44, 5]]) {
    s(gx, gy, C("#664327"));
    s(gx + 1, gy, C("#664327"));
    s(gx + gl - 1, gy, C("#94673f"));
  }
  s(39, 34, "#43312a");
  s(40, 35, "#43312a");
  s(39, 36, "#43312a");

  // aged paper nailed onto the board
  r(6, 8, 35, 39, C(PAPER));
  r(6, 8, 35, 1, C(PAPER_HI));
  r(38, 9, 3, 38, C(PAPER_SH));
  r(6, 44, 35, 3, C(PAPER_SH));
  // tea stains and creases
  p.ellipse(11, 33, 3.2, 2.0, C("#e6d5ae"));
  p.ellipse(34, 16, 2.4, 1.8, C("#e6d5ae"));
  p.ellipse(30, 43, 2.6, 1.2, C("#e6d5ae"));
  p.ellipse(14, 12, 1.6, 1.0, C("#f7edd4"));
  for (let x = 8; x < 39; x += 4) s(x, 27, "#d8c6a0");
  for (let y = 10; y < 42; y += 5) s(24, y, "#e0d0ac");
  // torn bottom-right corner: wood shows through, with pale torn fibres
  for (let y = 42; y <= 46; y++) {
    const start = 40 - (y - 42) * 2;
    for (let x = start; x <= 40; x++) r(x, y, 1, 1, C("#6b4a2f"));
    s(start - 1, y, PAPER_HI);
  }

  // WANTED: bold ink letters with a red print shadow
  const drawWord = (word, font, x0, y0, gw, gh, gap, ink, shadow) => {
    let tx = x0;
    for (const ch of word) {
      const g = font[ch];
      for (let ry = 0; ry < gh; ry++) {
        for (let rx = 0; rx < gw; rx++) {
          if (g[ry][rx] !== "1") continue;
          if (shadow) s(tx + rx + 1, y0 + ry + 1, shadow);
          s(tx + rx, y0 + ry, ink);
        }
      }
      tx += gw + gap;
    }
  };
  drawWord("WANTED", WANTED_FONT, 6, 10, 5, 7, 1, INK, INK_RED);
  r(7, 18, 32, 1, C(INK));
  drawWord("HASEN", WANTED_SMALL, 14, 21, 3, 5, 1, "#8a2f22", null);

  // two leaping hare silhouettes facing each other, sand-brown left, grey right
  const hare = (cx, baseY, dir, base, light, shade) => {
    const mx = (dx) => cx + dir * dx;
    const el = (dx, dy, rx, ry, col) => p.ellipse(mx(dx), baseY + dy, rx, ry, C(col));
    const ln = (x0, y0, x1, y1, col, th) => p.line(mx(x0), baseY + y0, mx(x1), baseY + y1, C(col), th);
    // long ears swept back
    ln(-0.5, -10.2, -6.6, -6.2, shade, 2.3);
    ln(0.6, -10.0, -4.8, -5.0, base, 2.1);
    ln(-0.8, -10.2, -6.2, -6.4, light, 0.9);
    // tail and body
    el(-6.6, -2.6, 1.4, 1.4, light);
    el(-2.0, -2.4, 4.4, 3.0, base);
    el(-3.4, -1.8, 2.6, 2.5, base);
    el(-1.2, -3.2, 3.2, 1.6, light);
    el(-0.8, -1.0, 3.4, 1.4, shade);
    // head up front
    el(2.8, -4.0, 2.5, 2.2, base);
    el(3.4, -4.6, 1.6, 1.2, light);
    // front legs stretched forward, hind legs kicked back
    ln(2.0, -2.2, 5.2, 0.4, base, 1.9);
    ln(1.0, -2.0, 4.0, 1.2, shade, 1.7);
    ln(-5.2, -1.0, -8.4, 1.4, shade, 2.0);
    ln(-4.0, -0.6, -6.0, 2.0, base, 1.8);
  };
  hare(15, 38, 1, "#a9784e", "#c99a6c", "#8a5f3c");
  hare(31, 38, -1, "#8a9099", "#aab1ba", "#6f757e");

  // small ruby between them (the reward), with ink shadow and a sparkle
  s(22, 33, "#ff9db0");
  s(23, 33, "#ffd0d8");
  r(21, 34, 4, 2, C("#e0506a"));
  s(21, 34, C("#c23a55"));
  s(22, 34, C("#ff9db0"));
  s(23, 34, C("#ffd0d8"));
  s(24, 34, C("#c23a55"));
  s(21, 35, C("#a02c44"));
  s(22, 35, C("#e0506a"));
  s(23, 35, C("#ff7a8e"));
  s(24, 35, C("#a02c44"));
  s(22, 36, C("#c23a55"));
  s(23, 36, C("#a02c44"));
  s(22, 37, INK);
  s(23, 37, INK);
  s(19, 32, "#fffaf0");
  s(26, 36, "#f2cf5b");
  s(26, 33, "#fffaf0");

  // nails: iron heads with a glint, plus two through the paper
  for (const [nx, ny] of [[4, 6], [40, 6], [4, 48], [40, 48]]) {
    r(nx, ny, 2, 2, C("#3a3330"));
    s(nx, ny, "#8a949c");
  }
  s(8, 9, "#3a3330");
  s(8, 10, "#3a3330");
  s(8, 9, "#8a949c");
  s(37, 9, "#3a3330");
  s(37, 10, "#3a3330");

  // snow resting on the top edge of the board
  r(7, 3, 10, 2, C(SNOW));
  s(9, 2, SNOW_HI);
  s(13, 2, SNOW_HI);
  r(26, 3, 9, 1, C(SNOW_SH));
  s(28, 2, C(SNOW));

  return p;
}
