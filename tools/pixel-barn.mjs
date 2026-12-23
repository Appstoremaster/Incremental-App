import { Px, C, mulberry32 } from "./pixel-lib.mjs";

/* ============================================================
   Runde 12: Stallgehege (Pen)
   Runde 15: Pen kleiner (86×50)
   Runde 24: Wanted-Schild komplett entfernt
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
