import { Px, C, mulberry32 } from "./pixel-lib.mjs";
import { grassBlades, flower, flowerPatch } from "./scene-kit.mjs";

const W = 640, H = 360;
const OUTLINE = C("#2e241a");

/* ============================================================
   Runde 11: Stadttor links, Truck, Fahrt und die Stadt
   ============================================================ */

// side gate in the left fence (top-down map: the fence runs along x = 27..40)
export const CITY_GATE = { x: 24, y: 190, w: 30, h: 62 };
export const CITY_GATE_HIT = { x0: 8, x1: 66, y0: 160, y1: 244 };

// truck start and the road it drives along (scene pixels)
export const TRUCK = { startX: 52, startY: 214, roadY: 222 };

// 5x7 pixel letters for wooden signs (used by makeSign and the town signpost)
const SIGN_FONT = {
  A: ["01110", "10001", "10001", "11111", "10001", "10001", "10001"],
  B: ["11110", "10001", "10001", "11110", "10001", "10001", "11110"],
  C: ["01110", "10001", "10000", "10000", "10000", "10001", "01110"],
  D: ["11110", "10001", "10001", "10001", "10001", "10001", "11110"],
  E: ["11111", "10000", "10000", "11110", "10000", "10000", "11111"],
  F: ["11111", "10000", "10000", "11110", "10000", "10000", "10000"],
  G: ["01110", "10001", "10000", "10111", "10001", "10001", "01110"],
  H: ["10001", "10001", "10001", "11111", "10001", "10001", "10001"],
  I: ["11111", "00100", "00100", "00100", "00100", "00100", "11111"],
  K: ["10001", "10010", "10100", "11000", "10100", "10010", "10001"],
  L: ["10000", "10000", "10000", "10000", "10000", "10000", "11111"],
  M: ["10001", "11011", "10101", "10101", "10001", "10001", "10001"],
  N: ["10001", "11001", "10101", "10011", "10001", "10001", "10001"],
  O: ["01110", "10001", "10001", "10001", "10001", "10001", "01110"],
  P: ["11110", "10001", "10001", "11110", "10000", "10000", "10000"],
  R: ["11110", "10001", "10001", "11110", "10100", "10010", "10001"],
  S: ["01111", "10000", "10000", "01110", "00001", "00001", "11110"],
  T: ["11111", "00100", "00100", "00100", "00100", "00100", "00100"],
  U: ["10001", "10001", "10001", "10001", "10001", "10001", "01110"],
  V: ["10001", "10001", "10001", "10001", "10001", "01010", "00100"],
  W: ["10001", "10001", "10001", "10101", "10101", "11011", "10001"],
  Z: ["11111", "00001", "00010", "00100", "01000", "10000", "11111"],
  " ": ["00000", "00000", "00000", "00000", "00000", "00000", "00000"],
};

/* ---------- signs above the city buildings (pixel lettering on wood) ---------- */

function makeSign(text, colors, w, h, icon) {
  const p = new Px(w, h);
  const wood = "#8a5a38", woodHi = "#b27e51", woodLo = "#5f3d26", rim = "#2e241a";
  p.rect(0, 0, w, h, C(rim));
  p.rect(1, 1, w - 2, h - 2, C(wood));
  p.rect(1, 1, w - 2, 2, C(woodHi));
  p.rect(1, h - 3, w - 2, 2, C(woodLo));
  for (let x = 5; x < w - 4; x += 9) p.set(x, 4, C("#7a4f30"));
  for (let x = 8; x < w - 4; x += 13) p.set(x, h - 5, C("#a67a4e"));
  // tiny nails in the corners
  p.set(3, 3, C("#d8c08a"));
  p.set(w - 4, 3, C("#d8c08a"));
  p.set(3, h - 4, C("#d8c08a"));
  p.set(w - 4, h - 4, C("#d8c08a"));
  // text: 5x7 pixel letters, one colour per letter so the eye catches the word
  const FONT = SIGN_FONT;
  const tw = text.length * 6 - 1;
  let tx = Math.round((w - tw) / 2) + (icon ? 6 : 0);
  const ty = Math.round((h - 7) / 2) + 1;
  for (let i = 0; i < text.length; i++) {
    const g = FONT[text[i]] || FONT[" "];
    const col = colors[i % colors.length];
    for (let ry = 0; ry < 7; ry++) {
      for (let rx = 0; rx < 5; rx++) {
        if (g[ry][rx] !== "1") continue;
        // drop shadow + light face for a chunky, readable look
        p.set(tx + rx, ty + ry + 1, C("#3a2416"));
        p.set(tx + rx, ty + ry, C(col));
      }
    }
    tx += 6;
  }
  return p;
}

// little hanging icon board (left of the text on wider signs)
function stampIcon(p, kind, x, y) {
  const s = (dx, dy, hex) => p.set(x + dx, y + dy, C(hex));
  const r = (dx, dy, w, h, hex) => p.rect(x + dx, y + dy, w, h, C(hex));
  if (kind === "townhall") {
    // tiny tower with flag
    r(2, 2, 5, 5, "#d9c7a3"); r(2, 2, 5, 1, "#b8916c"); s(4, 0, "#c7584b"); s(4, 1, "#e8c268"); s(3, 1, "#c7584b"); s(5, 1, "#c7584b");
    r(1, 6, 7, 1, "#7a5434");
  } else if (kind === "arena") {
    // crossed swords
    s(1, 1, "#d6dadd"); s(2, 2, "#b7bcc0"); s(3, 3, "#ecc25c"); s(4, 4, "#b7bcc0"); s(5, 5, "#d6dadd"); s(5, 1, "#d6dadd"); s(4, 2, "#b7bcc0"); s(2, 4, "#b7bcc0"); s(1, 5, "#d6dadd"); s(6, 0, "#f2cf5b"); s(0, 6, "#f2cf5b");
  } else if (kind === "shop") {
    // gem
    r(2, 1, 3, 1, "#e0574d"); r(1, 2, 5, 1, "#f48a80"); r(2, 3, 3, 1, "#4f86d9"); r(3, 4, 1, 2, "#86b4f2");
  } else if (kind === "saddler") {
    // little saddle
    r(1, 2, 5, 2, "#8a5a38"); r(0, 4, 2, 1, "#b27e51"); r(5, 4, 2, 1, "#b27e51"); r(2, 1, 1, 1, "#5f3d26"); s(3, 4, "#ecc25c");
  } else if (kind === "eggs") {
    // egg
    r(2, 1, 3, 1, "#fff6e2"); r(1, 2, 5, 3, "#f6ead0"); r(2, 5, 3, 1, "#e6d5b6"); s(2, 2, "#ffffff"); s(3, 3, "#e6b34a");
  }
}

/* ============================================================
   Left side gate (frames the new city track in the left fence)
   ============================================================ */

// Runde 13: dirt lane that runs through the opening in the left fence (drawn before the fence,
// the gate posts come from the fence itself). Sprite is placed at scene (0, 196).
function makeSideGate() {
  const p = new Px(80, 46);
  const cy = 24;
  const noise = (x, dy) => ((x * 29 + (dy + 20) * 53) % 23) / 23;
  for (let x = 0; x < 80; x++) {
    const half = 13 + Math.sin(x * 0.09) * 1.2;
    const wob = Math.sin(x * 0.23) * 0.9 + Math.sin(x * 0.07 + 1.3) * 0.7;
    const fade = x > 50 ? Math.max(0, 1 - (x - 50) / 30) : 1;
    for (let dy = -16; dy <= 16; dy++) {
      const d = Math.abs(dy + wob) / half;
      if (d > 1.12) continue;
      // ragged, dithered edge; the lane dissolves into the grass inside the yard
      if (d > 0.8 && fade < 1 && noise(x, dy) > fade * 1.05) continue;
      let col = "#bd9769";
      if (d > 0.82) col = "#876846";
      else if (d > 0.56) col = "#a17c53";
      else if (d > 0.36) col = "#b28b5d";
      // two worn wheel ruts
      const rut = Math.abs(Math.abs(dy) - 6);
      if (rut < 1 && x < 62 && d < 0.78) col = noise(x + 3, dy) < 0.72 ? "#c9a678" : "#b8926a";
      p.set(x, cy + dy, C(col));
    }
  }
  // pebbles in the lane
  for (const [x, y] of [[4, 20], [9, 28], [14, 17], [19, 31], [24, 23], [30, 29], [36, 19], [41, 29], [47, 24], [52, 20], [56, 27]]) {
    p.set(x, y, C("#d9c9aa"));
    p.set(x + 1, y, C("#8d7351"));
  }
  // snow dust on the outer lane edge (left of the fence) and grass tufts where the lane meets the yard
  for (const [x, y] of [[2, 10], [6, 11], [11, 10], [17, 12], [21, 11]]) {
    p.set(x, y, C("#e9f2f7"));
    p.set(x + 1, y, C("#ffffff"));
  }
  for (const [x, y] of [[44, 11], [48, 37], [53, 12], [57, 36], [61, 15], [65, 33], [69, 19], [72, 30]]) {
    p.set(x, y, C("#7aa455"));
    p.set(x, y - 1, C("#93ba68"));
    p.set(x + 1, y, C("#6f9a4d"));
  }
  return p;
}

// Runde 13: wooden arrow sign "STADT" with rounded corners, pointing left toward the city
function makeTownSignpost() {
  const p = new Px(54, 40);
  const s = (x, y, hex) => p.set(x, y, typeof hex === "string" ? C(hex) : hex);
  const r = (x, y, w, h, hex) => p.rect(x, y, w, h, typeof hex === "string" ? C(hex) : hex);
  // post
  r(28, 15, 9, 23, C("#3a2a1c"));
  r(29, 15, 7, 22, C("#816148"));
  r(29, 15, 2, 22, C("#a78663"));
  r(34, 15, 2, 22, C("#594231"));
  s(32, 21, C("#43312a"));
  s(32, 29, C("#43312a"));
  s(30, 25, C("#bb9a77"));
  // base snow
  p.ellipse(33, 36.5, 9, 2.1, C("#c9dce8", 170));
  p.ellipse(32.5, 36, 7.5, 1.5, C("#eef6fb"));
  s(30, 35, C("#ffffff"));
  s(36, 35, C("#ffffff"));
  // arrow board pointing left: blunt tip at x=2, body with rounded right corners
  const y0 = 4, y1 = 19, cyB = 11.5;
  const inBoard = (x, y) => {
    if (y < y0 || y > y1) return false;
    const dy = Math.abs(y - cyB);
    const tipX = 2 + Math.max(0, Math.round(dy - 0.4));
    const cut = y === y0 || y === y1 ? 3 : y === y0 + 1 || y === y1 - 1 ? 2 : y === y0 + 2 || y === y1 - 2 ? 1 : 0;
    const rightX = 51 - cut;
    return x >= tipX && x <= rightX;
  };
  for (let y = y0; y <= y1; y++) {
    for (let x = 0; x < 54; x++) {
      if (!inBoard(x, y)) continue;
      const edge = !inBoard(x - 1, y) || !inBoard(x + 1, y) || !inBoard(x, y - 1) || !inBoard(x, y + 1);
      if (edge) {
        s(x, y, "#2e241a");
        continue;
      }
      let col = "#8f5f3b";
      if (y === y0 + 1) col = "#b27e51";
      else if (y === y1 - 1) col = "#6a452a";
      else if (y === y1 - 2) col = "#7c5232";
      if ((x * 7 + y * 13) % 17 === 0) col = "#7c5232";
      if ((x * 5 + y * 11) % 29 === 0) col = "#a6744a";
      s(x, y, col);
    }
  }
  // letters "STADT" (5x7) with a dark drop shadow
  const word = "STADT";
  const cols = ["#fff3cf", "#ffd978", "#fff3cf", "#ffd978", "#fff3cf"];
  let tx = 17;
  for (let i = 0; i < word.length; i++) {
    const g = SIGN_FONT[word[i]];
    for (let gy = 0; gy < 7; gy++) {
      for (let gx = 0; gx < 5; gx++) {
        if (g[gy][gx] !== "1") continue;
        s(tx + gx, 7 + gy + 1, "#3a2416");
        s(tx + gx, 7 + gy, cols[i]);
      }
    }
    tx += 6;
  }
  // nails at the rounded end
  s(47, 6, "#d8c08a");
  s(47, 17, "#d8c08a");
  // snow on the upper edge of the board and on the arrowhead slope
  for (const [x, w] of [[15, 10], [27, 7], [37, 8]]) r(x, y0 - 1, w, 1, C("#eef6fb"));
  for (const [x, w] of [[17, 5], [29, 3], [39, 3]]) r(x, y0 - 2, w, 1, C("#ffffff"));
  r(4, y0 + 2, 3, 1, C("#eef6fb"));
  s(6, y0 + 1, C("#ffffff"));
  s(7, y0 + 2, C("#e3eef5"));
  // a little icicle under the board
  r(20, y1 + 1, 1, 2, C("#cfe4ef"));
  s(21, y1 + 1, C("#eef6fb"));
  return p;
}

function makeSideGateFront() {
  // one tall post with a name board "STADT" (fits the left fence, y 176..232)
  const p = new Px(30, 58);
  const r = (x, y, w, h, hex) => p.rect(x, y, w, h, C(hex));
  const s = (x, y, hex) => p.set(x, y, C(hex));
  // post
  r(2, 6, 11, 50, "#816148");
  r(2, 6, 2, 50, "#a78663");
  r(10, 6, 3, 50, "#594231");
  r(12, 6, 1, 50, "#43312a");
  for (const [gx, gy] of [[5, 14], [7, 22], [5, 31], [8, 39], [6, 45]]) s(gx, gy, "#43312a");
  s(4, 18, "#bb9a77");
  s(4, 35, "#bb9a77");
  // cap
  r(0, 2, 15, 4, "#8f6c4c");
  r(0, 2, 15, 1, "#b8916c");
  r(12, 2, 3, 4, "#5b4331");
  r(1, 1, 13, 2, "#eef6fb");
  s(3, 0, "#ffffff");
  s(8, 0, "#ffffff");
  s(12, 1, "#cddfe9");
  // arrow board pointing left (toward the road): cream plank, brown arrow
  r(11, 17, 18, 3, "#5f3d26");
  r(11, 18, 18, 1, "#3f2a1c");
  r(12, 20, 18, 14, "#3a2a1c");
  r(13, 21, 16, 12, "#f3d79c");
  r(13, 21, 16, 1, "#fff0cc");
  r(13, 32, 16, 1, "#c99a5e");
  // arrow head: tip at the left, wide at the right
  for (let k = 0; k <= 4; k++) {
    r(13 + k, 27 - k, 5 - k, 1, "#8a5a38");
    r(13 + k, 27 + k, 5 - k, 1, "#8a5a38");
  }
  r(17, 26, 10, 3, "#8a5a38");
  r(17, 26, 10, 1, "#a67a4e");
  return p;
}

/* ============================================================
   City scene (640 x 360)
   ============================================================ */

function skyBand(p, stops, height) {
  for (let y = 0; y < height; y++) {
    let col = C(stops[stops.length - 1][1]);
    for (let i = 0; i < stops.length - 1; i++) {
      const [y0, c0] = stops[i];
      const [y1, c1] = stops[i + 1];
      if (y >= y0 && y <= y1) {
        const t = Math.abs(y1 - y0) < 1e-6 ? 0 : (y - y0) / (y1 - y0);
        const a0 = C(c0), a1 = C(c1);
        col = [Math.round(a0[0] + (a1[0] - a0[0]) * t), Math.round(a0[1] + (a1[1] - a0[1]) * t), Math.round(a0[2] + (a1[2] - a0[2]) * t), 255];
        break;
      }
    }
    p.rect(0, y, W, 1, col);
  }
}

function ridge(p, fn, yEnd, cols, snow) {
  for (let x = 0; x < W; x++) {
    const top = Math.round(fn(x));
    for (let y = top; y < yEnd; y++) {
      const d = y - top;
      let col = cols.base;
      if (d <= 1) col = cols.hi;
      else if (d <= 3) col = cols.light;
      else if (d > cols.deepAfter) col = cols.deep;
      p.set(x, y, C(col));
    }
  }
  if (snow) {
    for (let x = 2; x < W - 2; x += 2) {
      const top = Math.round(fn(x));
      const v = Math.sin(x * 0.27 + snow) + Math.sin(x * 0.11 + 1.3);
      if (v > 0.85) {
        p.set(x, top, C("#f4f9fc"));
        if (v > 1.25) p.set(x + 1, top, C("#e3eef5"));
      }
    }
  }
}

function makeCityBackground() {
  const rng = mulberry32(11262026);
  let p = new Px(W, H);
  p.trackDepth(); // Runde 34: Tiefenkarte für Verdeckung (Stadtleben, Vögel)

  /* 1. winter sky + far hills */
  skyBand(p, [[0, "#8fb9d8"], [14, "#9cc3dd"], [28, "#b3d2e6"], [42, "#cbe1ee"], [54, "#dfeef4"], [64, "#edf3ef"], [76, "#f1f4ea"]], 84);
  // static soft clouds painted in the sky (the live clouds drift in front of the runtime layer)
  for (const [cx, cy, rx, ry] of [[74, 34, 34, 7], [198, 24, 26, 5], [348, 40, 40, 8], [486, 26, 30, 6], [584, 44, 34, 7]]) {
    p.ellipse(cx, cy + 2, rx, ry, C("#d7e6ef", 115));
    p.ellipse(cx - rx * 0.2, cy - 1, rx * 0.68, ry * 0.72, C("#f4f9fc", 150));
    p.ellipse(cx - rx * 0.34, cy - 2, rx * 0.34, ry * 0.5, C("#ffffff", 170));
  }
  ridge(p, (x) => 72 - (9.5 + Math.sin(x / 86 + 1.2) * 5.2 + Math.sin(x / 37 + 0.6) * 2.4), 86, { base: "#9dbcc4", hi: "#c7dce0", light: "#b4cdd3", deep: "#90b2b8", deepAfter: 8 }, 0.4);
  ridge(p, (x) => 82 - (7.5 + Math.sin(x / 112 + 2.4) * 4.8 + Math.sin(x / 49 + 1.1) * 2.2), 94, { base: "#86a97e", hi: "#a9c59d", light: "#95b58a", deep: "#7da475", deepAfter: 5 }, 1.2);

  /* 1b. snowy far ground between hills and the town square (misty winter distance) */
  for (let y = 84; y < 178; y++) {
    const t = (y - 84) / 94;
    const r0 = Math.round(232 + (216 - 232) * t), g0 = Math.round(241 + (226 - 241) * t), b0 = Math.round(244 + (233 - 244) * t);
    p.rect(0, y, W, 1, [r0, g0, b0, 255]);
  }
  for (let i = 0; i < 26; i++) {
    const x = rng() * W, y = 100 + rng() * 66;
    p.ellipse(x, y, 24 + rng() * 50, 3 + rng() * 5, C(rng() < 0.5 ? "#f4f8fa" : "#cfdde6", 90));
  }
  for (let i = 0; i < 40; i++) {
    const x = Math.round(rng() * W), y = Math.round(118 + rng() * 54);
    if (x > 202 && x < 366) continue; // room for the frozen lake
    p.set(x, y, C(rng() < 0.5 ? "#d3e0e9" : "#c4d5e0"));
  }
  // Runde 17: große Stadt im Hintergrund – dichte Reihe kleiner Häuser, Giebel, Türme und Schornsteine
  const lidar = mulberry32(8801);
  const farHouse = (bx, by, bw, bh, steep) => {
    const wall = ["#cdc3bb", "#d6ccc2", "#c7bfb8", "#d9d0c8"][Math.floor(lidar() * 4)];
    const roof = ["#9a8797", "#a89298", "#8f8aa6", "#b29a8f", "#96858f"][Math.floor(lidar() * 5)];
    const rh = Math.round(bw * (steep ? 0.62 : 0.4)) + 1;
    p.rect(bx, by - bh, bw, bh, C(wall));
    p.rect(bx, by - bh, 1, bh, C("#efe6de"));
    for (let k = 0; k < rh; k++) {
      const half = Math.round((bw / 2 + 1) * ((k + 1) / rh));
      const x0 = bx + Math.round(bw / 2) - half;
      p.rect(x0, by - bh - rh + k, half * 2, 1, C(k === 0 ? "#f4f8fa" : k === 1 ? "#e3ecf2" : roof));
    }
    for (let wx = bx + 3; wx < bx + bw - 4; wx += 6) {
      for (let wy = by - bh + 4; wy < by - 5; wy += 8) {
        if (lidar() < 0.78) {
          p.rect(wx, wy, 3, 4, C(lidar() < 0.5 ? "#f4d99a" : "#7d93a4"));
          p.set(wx, wy, C("#fff1c8"));
        }
      }
    }
    if (lidar() < 0.6) p.rect(bx + 2 + Math.floor(lidar() * Math.max(2, bw - 6)), by - bh - rh - 4, 2, 5, C("#9a8478"));
  };
  // center row behind the frozen lake (their feet are hidden later by the lake snow bank)
  for (let bx = 186; bx < 380;) {
    const bw = 14 + Math.floor(lidar() * 9);
    const bh = 14 + Math.floor(lidar() * 12);
    farHouse(bx, 140 + Math.floor(lidar() * 4), bw, bh, lidar() < 0.6);
    bx += bw + 1;
  }
  // left and right rows behind the big buildings
  for (let bx = -4; bx < 196;) {
    const bw = 15 + Math.floor(lidar() * 10);
    const bh = 20 + Math.floor(lidar() * 16);
    farHouse(bx, 150 + Math.floor(lidar() * 5), bw, bh, lidar() < 0.55);
    bx += bw + 1;
  }
  for (let bx = 368; bx < 644;) {
    const bw = 15 + Math.floor(lidar() * 10);
    const bh = 22 + Math.floor(lidar() * 18);
    farHouse(bx, 152 + Math.floor(lidar() * 5), bw, bh, lidar() < 0.55);
    bx += bw + 1;
  }
  // a slim church spire and a second tower peeking over the lake and the roofs
  p.rect(232, 104, 11, 40, C("#cfc5bd"));
  p.rect(232, 104, 2, 40, C("#e8dfd7"));
  for (let k = 0; k < 22; k++) p.rect(237 - Math.round(k * 0.42), 104 - 22 + k, Math.round(k * 0.84) + 1, 1, C(k < 2 ? "#f4f8fa" : k % 3 === 0 ? "#7c7896" : "#8d87a4"));
  p.rect(235, 80, 1, 10, C("#594231"));
  p.ellipse(237, 116, 3.4, 3.4, C("#f6ead0"));
  p.set(237, 115, C("#3a2a1c"));
  p.set(238, 116, C("#3a2a1c"));
  p.rect(331, 108, 13, 34, C("#d1c8bf"));
  p.rect(331, 108, 2, 34, C("#ebe3da"));
  for (let k = 0; k < 12; k++) p.rect(337 - k, 108 - 12 + k, k * 2 + 2, 1, C(k < 2 ? "#f4f8fa" : k % 3 === 0 ? "#96858f" : "#a5939b"));
  p.rect(336, 112, 3, 5, C("#f4d99a"));
  // pale far street and mist line
  for (let x = 0; x < W; x++) {
    for (let y = 158; y <= 176; y++) {
      const a = Math.round(Math.sin(((y - 158) / 18) * Math.PI) * 30);
      if (a > 0) p.set(x, y, C("#eef4f6", a));
    }
  }

  /* 1c. Runde 14: Eislaufbahn auf einem zugefrorenen See im Hintergrund – mit Bänken, Zuschauern, Tannen und Büschen */
  // Runde 17: der zugefrorene See liegt weiter hinten (Mitte y 136 statt 152), Größe bleibt gleich
  // snow bank around the pond
  p.ellipse(284, 138, 84, 25, C("#dbe8f0"));
  p.ellipse(284, 137, 81, 23, C("#f2f8fb"));
  // ice surface (wavy outline, cold blue with light reflections)
  const lakeHalf = (x) => {
    const t = (x - 284) / 74;
    if (Math.abs(t) >= 1) return 0;
    const wav = 1 + 0.055 * Math.sin(x * 0.21) + 0.035 * Math.sin(x * 0.47 + 1.3);
    return 17.5 * wav * Math.sqrt(1 - t * t);
  };
  for (let x = 204; x <= 364; x++) {
    const half = lakeHalf(x);
    if (half <= 0) continue;
    for (let y = Math.round(136 - half); y <= Math.round(136 + half); y++) {
      const dy = (y - 136) / Math.max(1, half);
      let col = "#c4e2ef";
      if (dy < -0.3) col = "#d9eef7";
      if (dy > 0.45) col = "#abd1e4";
      if (Math.abs(dy) > 0.84) col = "#8fbfd6";
      if (((y * 5 + Math.round(Math.sin(x * 0.33) * 3)) % 7) === 0 && dy < 0.25) col = "#eef8fc";
      p.set(x, y, C(col));
    }
  }
  // thin snow lip on the upper edge of the ice
  for (let x = 216; x <= 352; x += 2) {
    const half = lakeHalf(x);
    if (half > 2) {
      p.set(x, Math.round(136 - half) - 1, C("#ffffff"));
      if (x % 4 === 0) p.set(x + 1, Math.round(136 - half), C("#f4fafd"));
    }
  }
  // skate marks and cracks on the ice
  for (const [acx, acy, arx, ary, a0, a1] of [[248, 138, 17, 6, 0.2, 2.7], [302, 134, 21, 5, 3.3, 5.7], [322, 142, 13, 4, 0.5, 2.3], [268, 130, 12, 4, 3.6, 5.4]]) {
    for (let a = a0; a <= a1; a += 0.05) p.set(Math.round(acx + Math.cos(a) * arx), Math.round(acy + Math.sin(a) * ary), C("#f2fafd"));
  }
  for (const [x0, y0, x1, y1] of [[236, 134, 246, 139], [300, 144, 310, 146], [330, 132, 340, 129]]) p.line(x0, y0, x1, y1, C("#8fbcd3", 200), 1);
  // snow-covered firs behind the pond
  for (const [fx, fy, fh, fs] of [[216, 124, 26, 3], [233, 117, 17, 7], [337, 117, 16, 11], [352, 126, 28, 5]]) {
    const fir = makeCityFir(fh, fs);
    p.ellipse(fx + 3, fy - 1, fh * 0.2, 2.2, C("#1f321d", 40));
    p.blit(fir, Math.round(fx - fir.w / 2), fy - fir.h + 1);
  }
  // round snowy trees at the bank ends and low snowy bushes along the front
  for (const [cx, by, rad, seed] of [[206, 144, 9, 41], [362, 142, 8, 47]]) {
    const spr = makeCityTree(rad, seed);
    p.ellipse(cx + 2, by - 1, rad * 0.7, 2.0, C("#1f321d", 40));
    p.blit(spr, cx - Math.round(spr.w / 2), by - spr.h + 1);
  }
  for (const [bx, by, br] of [[228, 155, 5], [340, 155, 5], [256, 156, 4], [312, 156, 4]]) {
    p.ellipse(bx, by, br, br * 0.75, C("#2f4a2c"));
    p.ellipse(bx, by - 0.5, br - 1, br * 0.62, C("#4f7a45"));
    p.ellipse(bx - 1, by - br * 0.5, br * 0.72, br * 0.34, C("#eef6fb"));
    p.ellipse(bx - 1.5, by - br * 0.6, br * 0.42, br * 0.2, C("#ffffff"));
  }
  // benches left and right of the pond, with people watching
  const pondBench = (bx, by) => {
    p.ellipse(bx, by + 3, 12, 2, C("#1f2a33", 45));
    p.rect(bx - 11, by - 6, 22, 3, C("#8a5a38"));
    p.rect(bx - 11, by - 6, 22, 1, C("#b27e51"));
    p.rect(bx - 11, by - 3, 22, 3, C("#9a6b41"));
    p.rect(bx - 11, by - 3, 22, 1, C("#c99662"));
    p.rect(bx - 9, by, 3, 4, C("#4a3a2c"));
    p.rect(bx + 6, by, 3, 4, C("#4a3a2c"));
    p.rect(bx - 10, by - 7, 7, 1, C("#f7fbfd"));
  };
  // seated spectator seen from behind: coat, scarf, hat
  const sitter = (sx, headY, coat, coatDark, hat, scarf, kid) => {
    const w = kid ? 6 : 8;
    const bodyH = kid ? 9 : 11;
    p.rect(sx - w / 2 - 1, headY, w + 2, bodyH + 1, C("#2e2a2c"));
    p.rect(sx - w / 2, headY + 1, w, bodyH - 1, C(coat));
    p.rect(sx + w / 2 - 2, headY + 1, 2, bodyH - 1, C(coatDark));
    p.rect(sx - w / 2, headY + 1, w, 2, C(scarf));
    p.rect(sx - 3, headY - 4, 6, 5, C("#2e2a2c"));
    p.rect(sx - 2, headY - 3, 4, 3, C("#f0c9a4"));
    p.rect(sx - 3, headY - 6, 6, 3, C(hat));
    p.rect(sx - 2, headY - 7, 4, 1, C(hat));
    if (kid) p.rect(sx - 1, headY - 8, 2, 1, C("#ffffff"));
  };
  pondBench(238, 156);
  pondBench(330, 156);
  sitter(233, 147, "#c7584b", "#9c4036", "#f6ead0", "#f2cf5b", false);
  sitter(242, 149, "#e6bb58", "#b98d3e", "#c7584b", "#f6ead0", true);
  sitter(325, 147, "#4f86d9", "#2c4f9c", "#f2cf5b", "#f6ead0", false);
  sitter(335, 148, "#5f8a4c", "#456d3b", "#f6ead0", "#c7584b", false);

  /* 2. town silhouette in the haze: roofs, towers, chimneys behind the real buildings */
  const hazy = mulberry32(5150);
  // houses in three loose rows at the left and right edge
  const hazeHouse = (x, baseY, w, h, roofCol, wallCol, steep) => {
    p.rect(x, baseY - h, w, h, C(wallCol));
    const rh = Math.round(w * (steep ? 0.62 : 0.42));
    for (let k = 0; k < rh; k++) {
      const half = Math.round((w / 2) * ((k + 1) / rh)) + 1;
      p.rect(x + Math.round(w / 2) - half, baseY - h - rh + k + 1, half * 2, 1, C(roofCol));
    }
    p.rect(x + Math.round(w / 2) - 1, baseY - h - rh - 2, 3, 4, C("#8d6c5e"));
    p.set(x + Math.round(w / 2) - 1, baseY - h - rh - 3, C("#f4f9fc"));
    for (let wx = x + 3; wx < x + w - 4; wx += 6) {
      if (hazy() < 0.75) {
        p.rect(wx, baseY - h + 4, 3, 4, C("#e6c792"));
        p.rect(wx, baseY - h + 4, 3, 1, C("#fff0cc"));
      }
    }
  };
  // far left cluster behind the town hall
  hazeHouse(54, 188, 34, 30, "#8a6f7a", "#c9b79c", true);
  hazeHouse(90, 186, 28, 24, "#7c6270", "#bfae95", true);
  hazeHouse(118, 182, 24, 22, "#8a6f7a", "#c6b59b", false);
  // tall clock tower hint far left
  p.rect(36, 120, 18, 66, C("#b9a58a"));
  p.rect(36, 120, 5, 66, C("#cdbb9f"));
  p.rect(38, 116, 14, 5, C("#7c6270"));
  p.rect(42, 106, 7, 11, C("#8a6f7a"));
  for (let k = 0; k < 8; k++) p.rect(41 - k, 100 + k, 9 + k * 2, 1, C("#7c6270"));
  p.rect(43, 132, 5, 7, C("#f6ead0"));
  p.set(45, 135, C("#3a2a1c"));
  // far right cluster behind the arena
  hazeHouse(530, 186, 30, 26, "#8a6f7a", "#c6b59b", true);
  hazeHouse(562, 190, 34, 32, "#7c6270", "#b9a88f", true);
  hazeHouse(600, 188, 30, 28, "#8a6f7a", "#c2b198", false);
  p.rect(590, 146, 6, 24, C("#8a6f7a"));
  p.rect(588, 144, 10, 3, C("#6f5763"));

  /* 3. Runde 17: Winterwiese mit Schnee-Frosting, Pflasterstraßen und Plätzen */
  const ghash = (x, y) => {
    let n = (Math.imul(x, 374761393) + Math.imul(y, 668265263)) | 0;
    n = Math.imul(n ^ (n >>> 13), 1274126177);
    return ((n ^ (n >>> 16)) >>> 0);
  };
  // green lawn over the whole ground first (no grey ash look any more)
  for (let y = 172; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const n = ghash(x, y);
      let col = y < 200 ? "#87b567" : y > 330 ? "#75a35a" : "#7eab5e";
      if (n % 9 === 0) col = "#77a459";
      if (n % 13 === 0) col = "#8cb96c";
      if (n % 41 === 0) col = "#6d9a52";
      p.set(x, y, C(col));
    }
  }
  // paved areas: cobblestone streets and squares
  const paved = new Uint8Array(W * H);
  const markRect = (x0, y0, x1, y1) => {
    for (let y = Math.max(172, Math.floor(y0)); y <= Math.min(H - 1, Math.floor(y1)); y++)
      for (let x = Math.max(0, Math.floor(x0)); x <= Math.min(W - 1, Math.floor(x1)); x++) paved[y * W + x] = 1;
  };
  const markEllipse = (cx, cy, rx, ry) => {
    for (let y = Math.max(172, Math.floor(cy - ry)); y <= Math.min(H - 1, Math.ceil(cy + ry)); y++)
      for (let x = Math.floor(cx - rx); x <= Math.ceil(cx + rx); x++) {
        const dx = (x - cx) / rx, dy = (y - cy) / ry;
        if (dx * dx + dy * dy <= 1) paved[y * W + x] = 1;
      }
  };
  const markPoly = (pts) => {
    let y0 = 1e9, y1 = -1e9;
    for (const [, y] of pts) { y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
    for (let y = Math.max(172, Math.floor(y0)); y <= Math.min(H - 1, Math.ceil(y1)); y++) {
      const yc = y + 0.5;
      for (let x = 0; x < W; x++) {
        const xc = x + 0.5;
        let inside = false;
        for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
          const [xi, yi] = pts[i], [xj, yj] = pts[j];
          if ((yi > yc) !== (yj > yc) && xc < ((xj - xi) * (yc - yi)) / (yj - yi) + xi) inside = !inside;
        }
        if (inside) paved[y * W + x] = 1;
      }
    }
  };
  // main street from the bottom edge, market square, forecourts and side lanes
  markPoly([[290, 360], [350, 360], [340, 326], [336, 300], [304, 300], [300, 326]]);
  markEllipse(320, 286, 174, 34); // market square
  markRect(68, 248, 186, 284); // forecourt of the town hall
  markRect(400, 236, 464, 274); // apron at the arena gate
  markRect(468, 244, 600, 290); // lane to the gem shop
  markRect(510, 226, 600, 262); // shop forecourt
  markEllipse(130, 318, 46, 18); // lane to the saddler
  markRect(138, 294, 180, 322);
  markRect(12, 320, 112, 344); // saddler forecourt
  markEllipse(480, 312, 40, 20); // lane to the egg shop
  markRect(468, 320, 584, 344); // egg shop forecourt
  // mortar base under the cobblestones
  for (let y = 172; y < H; y++) for (let x = 0; x < W; x++) if (paved[y * W + x]) p.set(x, y, C(y < 300 ? "#83827c" : "#7b7a75"));
  // cobblestone rows (running bond, warm grey stones with light top and dark foot)
  const STONES = [
    ["#b9b3a6", "#d6d0c2", "#98938a"],
    ["#aaa59c", "#c8c2b6", "#8b8780"],
    ["#c4bcae", "#dfd8c9", "#a29b90"],
    ["#a19d96", "#bfbab0", "#868279"],
    ["#b3ada3", "#d0cabe", "#938e86"],
    ["#cbc3b4", "#e6e0d2", "#a9a295"],
  ];
  const paintRow = (top, h, seed) => {
    let x = -((seed * 5) % 9), i = 0;
    while (x < W) {
      const ws = 6 + (ghash(i + seed * 16, seed) % 4); // stone width 6..9
      const st = STONES[ghash(i * 3 + 7, seed + 11) % STONES.length];
      for (let yy = top; yy < top + h; yy++) {
        for (let xx = Math.max(0, x); xx < Math.min(W, x + ws); xx++) {
          if (yy < 0 || yy >= H || !paved[yy * W + xx]) continue;
          const lx = xx - x, ly = yy - top;
          if ((lx === 0 || lx === ws - 1) && (ly === 0 || ly === h - 1)) continue; // rounded corner stays mortar
          const edge = !paved[yy * W + xx - 1] || !paved[yy * W + xx + 1] || (yy + 1 < H && !paved[(yy + 1) * W + xx]);
          let col = st[0];
          if (ly === 0) col = st[1];
          else if (ly === h - 1) col = st[2];
          if (edge && ly > 0) col = ly === h - 1 ? "#66645f" : "#716f69";
          p.set(xx, yy, C(col));
        }
      }
      x += ws;
      i++;
    }
  };
  for (let top = 174; top < H;) {
    const h = top < 300 ? 4 : 5;
    paintRow(top, h, Math.floor((top - 172) / 4) + 1);
    top += h;
  }
  // snow shoved onto the edges: a soft white rim on the upper edge of every paved area
  for (let y = 176; y < H; y++) {
    for (let x = 0; x < W; x++) {
      if (!paved[y * W + x] || paved[(y - 1) * W + x]) continue;
      const d = 1 + (ghash(x, y) % 3 === 0 ? 1 : 0);
      for (let k = 0; k < d; k++) if (y + k < H && paved[(y + k) * W + x]) p.set(x, y + k, C(k === 0 ? "#ffffff" : "#e3eef6"));
    }
  }
  // cupcake frosting: thick white snow on the top edge of every lawn piece, with soft drips
  for (let x = 0; x < W; x++) {
    let y = 172;
    while (y < H) {
      if (paved[y * W + x]) { y++; continue; }
      const top = y;
      while (y < H && !paved[y * W + x]) y++;
      const bot = y;
      let d = 3 + Math.round(1.4 * Math.sin(x * 0.19) + 1.0 * Math.sin(x * 0.47 + 1.3));
      if (ghash(x, 7) % 5 === 0) d += 2 + (ghash(x, 11) % 3);
      else if (ghash(x - 1, 7) % 5 === 0) d += 1;
      d = Math.max(2, Math.min(8, d));
      d = Math.min(d, bot - top);
      for (let k = 0; k < d; k++) {
        const yy = top + k;
        const edge = k === d - 1;
        if (edge && ghash(x, yy) % 4 === 0) continue; // ragged melt edge
        p.set(x, yy, C(k === 0 ? "#ffffff" : edge ? "#c6dceb" : k === 1 ? "#f2f8fc" : "#e2eff7"));
      }
    }
  }

  /* 4. Rathaus: big stone steps, pillars, clock gable and flags, left of centre */
  p.tag = 252;
  const th = { x0: 46, x1: 200, baseY: 236 };
  // soft building shadow to the right (sun from the south-west)
  p.rect(th.x0 + 8, th.baseY - 4, th.x1 - th.x0 + 10, 6, C("#1f2a33", 42));
  p.ellipse(126, th.baseY + 1, 84, 7, C("#1f2a33", 48));
  // main body
  p.rect(60, 148, 126, 84, C("#d9c7a3"));
  p.rect(60, 148, 126, 4, C("#efe1c2"));
  for (let x = 66; x < 184; x += 12) {
    for (let y = 156; y < 230; y += 10) {
      p.rect(x, y, 1, 5, C("#c9b58e"));
      p.rect(x + 6, y + 5, 1, 5, C("#c9b58e"));
      p.rect(x + 3, y + 3, 3, 1, C("#c3ae86"));
    }
  }
  p.rect(60, 226, 126, 6, C("#a99a80"));
  p.rect(60, 226, 126, 2, C("#c4b497"));
  // corner pilasters
  for (const px of [58, 180]) {
    p.rect(px, 146, 8, 86, C("#c9b592"));
    p.rect(px, 146, 2, 86, C("#eadcbe"));
    p.rect(px + 6, 146, 2, 86, C("#a3906e"));
  }
  // cornice
  p.rect(54, 140, 138, 8, C("#e7d8b6"));
  p.rect(54, 140, 138, 2, C("#fbf1d8"));
  p.rect(54, 146, 138, 2, C("#a8956f"));
  // roof behind the cornice (Runde 14: schmaler First oben, breite Traufe zur Kornische)
  for (let k = 0; k < 22; k++) {
    const half = 22 + Math.round(k * 1.9);
    p.rect(122 - half, 140 - 22 + k, half * 2, 1, k < 2 ? C("#e9f2f8") : k < 4 ? C("#d7e2ea") : C(k % 3 === 0 ? "#8a5a64" : "#9a6a72"));
  }
  // tiny snow patches on the roof
  for (const [sx, sy, sw] of [[96, 122, 12], [128, 120, 16], [152, 124, 8]]) p.rect(sx, sy, sw, 2, C("#f7fbfd"));
  // clock tower (centre of the town hall)
  p.rect(108, 96, 34, 50, C("#e2d2b0"));
  p.rect(108, 96, 4, 50, C("#f4e8cc"));
  p.rect(138, 96, 4, 50, C("#b5a17f"));
  p.rect(104, 140, 42, 6, C("#c9b592"));
  p.rect(104, 140, 42, 2, C("#efe1c2"));
  // pointed slate roof (Runde 14: Spitze oben, breit unten)
  for (let k = 0; k < 22; k++) {
    const half = Math.round(k * 0.95) + 1;
    p.rect(125 - half, 96 - 22 + k, half * 2 + 1, 1, k < 2 ? C("#f7fbfd") : C(k % 4 === 0 ? "#6a5f7e" : "#7a6d8f"));
  }
  p.rect(124, 68, 2, 8, C("#3a2a1c"));
  p.rect(126, 68, 8, 5, C("#d9573f"));
  p.rect(126, 68, 8, 1, C("#f08b72"));
  p.set(134, 69, C("#4a2a22"));
  // clock face
  p.ellipse(125, 116, 12, 12, C("#3a2a1c"));
  p.ellipse(125, 116, 11, 11, C("#f6ead0"));
  p.ellipse(125, 116, 9.6, 9.6, C("#fff8e6"));
  for (let a = 0; a < 12; a++) {
    const ang = (a / 12) * Math.PI * 2;
    p.set(Math.round(125 + Math.sin(ang) * 8), Math.round(116 - Math.cos(ang) * 8), C("#6b5334"));
  }
  // Runde 17: Zeiger werden live in drawCity() gezeichnet – sie zeigen die aktuelle Uhrzeit
  p.ellipse(125, 116, 1.6, 1.6, C("#c9973f"));
  // flag poles with warm banners on the cornice
  for (const fx of [68, 182]) {
    p.rect(fx, 116, 2, 26, C("#594231"));
    p.rect(fx + 2, 117, 10, 7, C("#d9573f"));
    p.rect(fx + 2, 117, 10, 2, C("#ef8a70"));
    p.set(fx + 11, 118, C("#f2cf5b"));
    p.rect(fx - 1, 114, 4, 2, C("#ecc25c"));
  }
  // windows: tall arched with warm shutters and snow on the sills
  const tallWin = (wx, wy, ww, wh) => {
    p.rect(wx - 3, wy, ww + 6, wh + 4, C("#7a5434"));
    p.rect(wx - 3, wy, ww + 6, 2, C("#a67a4e"));
    p.rect(wx - 1, wy + 2, ww + 2, wh, C("#f6ead0"));
    p.rect(wx + 1, wy + 4, ww - 2, wh - 4, C("#6d99ae"));
    p.rect(wx + 1, wy + 4, ww - 2, 2, C("#527a8d"));
    for (let k = 0; k < 4; k++) p.rect(wx + 2 + k, wy + 7 + k, ww - 5 - k * 2, 1, C("#a8d0de"));
    p.rect(wx + Math.floor(ww / 2), wy + 4, 1, wh - 4, C("#f6ead0"));
    p.rect(wx + 1, wy + 4 + Math.floor((wh - 4) / 2), ww - 2, 1, C("#f6ead0"));
    // shutters
    p.rect(wx - 8, wy + 2, 6, wh, C("#5f7d55"));
    p.rect(wx - 8, wy + 2, 6, 2, C("#7a9a6f"));
    p.rect(wx + ww + 2, wy + 2, 6, wh, C("#5f7d55"));
    p.rect(wx + ww + 2, wy + 2, 6, 2, C("#7a9a6f"));
    for (let sy = wy + 6; sy < wy + wh; sy += 5) {
      p.rect(wx - 7, sy, 4, 1, C("#4a6543"));
      p.rect(wx + ww + 3, sy, 4, 1, C("#4a6543"));
    }
    // snow on the sill
    p.rect(wx - 4, wy + wh + 3, ww + 8, 2, C("#f4f9fc"));
    p.set(wx - 2, wy + wh + 3, C("#ffffff"));
    p.set(wx + 3, wy + wh + 3, C("#ffffff"));
  };
  tallWin(78, 160, 14, 24);
  tallWin(160, 160, 14, 24);
  // round gable windows
  for (const gx of [80, 170]) {
    p.ellipse(gx, 126, 7, 7, C("#7a5434"));
    p.ellipse(gx, 126, 5, 5, C("#f6ead0"));
    p.ellipse(gx, 126, 3.4, 3.4, C("#6d99ae"));
    p.set(gx - 1, 124, C("#a8d0de"));
  }
  // main portal: arched double door with wreath and lanterns
  p.rect(104, 196, 42, 40, C("#7a5434"));
  p.rect(104, 196, 42, 3, C("#b27e51"));
  p.ellipse(125, 197, 21, 12, C("#7a5434"));
  p.rect(107, 199, 36, 37, C("#3f2a1c"));
  p.ellipse(125, 199, 18, 10, C("#3f2a1c"));
  p.rect(109, 201, 14, 35, C("#b07b4e"));
  p.rect(127, 201, 14, 35, C("#a5713f"));
  // planks
  for (const px of [112, 116, 121, 130, 134, 138]) p.rect(px, 202, 1, 34, C("#8a5c38"));
  p.rect(109, 201, 14, 2, C("#d09c6e"));
  p.rect(127, 201, 14, 2, C("#c08f5f"));
  // iron hinges and ring handles
  for (const hy of [212, 226]) {
    p.rect(109, hy, 12, 2, C("#3a2f28"));
    p.rect(129, hy, 12, 2, C("#3a2f28"));
  }
  p.ellipse(122, 220, 1.6, 1.6, C("#ecc25c"));
  p.ellipse(128, 220, 1.6, 1.6, C("#ecc25c"));
  // wreath on the left leaf
  p.ellipse(116, 208, 3.6, 4.2, C("#3f6a32"));
  p.ellipse(116, 208, 2.0, 2.4, C("#b07b4e"));
  p.set(114, 206, C("#7fae5c"));
  p.set(118, 210, C("#7fae5c"));
  p.set(116, 212, C("#d9573f"));
  // warm wall lanterns next to the door
  for (const lx of [98, 152]) {
    p.rect(lx - 1, 206, 2, 5, C("#3a2f28"));
    p.rect(lx - 3, 211, 6, 7, C("#3a2f28"));
    p.rect(lx - 2, 212, 4, 5, C("#ffd978"));
    p.rect(lx - 1, 213, 2, 2, C("#fff6cf"));
    p.rect(lx - 3, 210, 6, 2, C("#6a4a32"));
  }
  // steps
  for (let k = 0; k < 5; k++) {
    const sx0 = 84 - k * 7, sx1 = 166 + k * 7;
    p.rect(sx0, 232 + k * 4, sx1 - sx0, 4, k % 2 === 0 ? C("#cbbfa8") : C("#bdb19a"));
    p.rect(sx0, 232 + k * 4, sx1 - sx0, 1, k % 2 === 0 ? C("#e6dcc9") : C("#d8ccb6"));
    p.rect(sx0, 235 + k * 4, sx1 - sx0, 1, C("#8f8573"));
    for (const jx of [sx0 + 6, sx0 + 22]) p.set(jx, 233 + k * 4, C("#9a8f7c"));
  }
  // snow piles at the step ends
  p.ellipse(82, 248, 10, 4, C("#f1f8fb"));
  p.ellipse(168, 248, 10, 4, C("#f1f8fb"));
  p.ellipse(80, 247, 5, 2, C("#ffffff"));
  // flower tubs beside the portal
  for (const tx of [92, 158]) {
    p.rect(tx - 5, 226, 10, 9, C("#8a5a38"));
    p.rect(tx - 5, 226, 10, 2, C("#b27e51"));
    p.rect(tx - 6, 233, 12, 2, C("#5f3d26"));
    p.ellipse(tx, 224, 5, 3, C("#f4f9fc"));
    for (const [dx, dy, col] of [[-3, -1, "#d9573f"], [0, -3, "#e6bb58"], [3, -1, "#e79ec1"], [-1, 0, "#f6f0e2"]]) p.set(tx + dx, 224 + dy, C(col));
    p.set(tx - 2, 220, C("#d9573f"));
    p.set(tx + 2, 219, C("#e6bb58"));
  }
  // town banner above the portal
  p.rect(110, 182, 30, 9, C("#7a5434"));
  p.rect(112, 184, 26, 5, C("#b8553f"));
  p.set(119, 186, C("#f2cf5b"));
  p.set(124, 186, C("#f6ead0"));
  p.set(129, 186, C("#f2cf5b"));
  p.set(134, 186, C("#f2cf5b"));
  p.tag = 0;

  /* 5. Arena: round colosseum-style ring, right of centre. Drawn on its own layer
     and placed a bit further left so the gem shop does not cover its right side. */
  const mainP = p;
  p = new Px(W, H);
  const ar = { cx: 462, baseY: 236 };
  // ground shadow to the right
  p.ellipse(ar.cx + 10, ar.baseY + 2, 78, 9, C("#1f2a33", 50));
  p.ellipse(ar.cx, ar.baseY + 1, 68, 7, C("#1f2a33", 40));
  // back rim of the ring (seen from above a little): roof arch + wall
  // outer drum
  p.rect(396, 168, 132, 66, C("#b9a58a"));
  p.ellipse(ar.cx, 168, 66, 20, C("#c9b69a"));
  // drum shading and stone rows
  for (let y = 170; y < 234; y += 8) {
    p.rect(396, y, 132, 1, C("#a5927a"));
    for (let x = 400 + ((y - 170) / 8 % 2 ? 6 : 0); x < 526; x += 12) p.rect(x, y + 1, 1, 6, C("#a5927a"));
  }
  // warm arena wall band with red awning stripes
  p.rect(398, 186, 128, 14, C("#d9c7a3"));
  for (let x = 400; x < 524; x += 16) {
    p.rect(x, 186, 8, 14, C("#c7584b"));
    p.rect(x, 186, 8, 2, C("#e07a66"));
    p.rect(x + 8, 186, 8, 14, C("#f0e2c0"));
    p.rect(x + 8, 186, 8, 2, C("#fff6df"));
  }
  p.rect(398, 199, 128, 2, C("#7a5434"));
  // upper gallery arches
  for (let ax = 408; ax < 524; ax += 16) {
    p.rect(ax, 206, 10, 16, C("#8a745c"));
    p.ellipse(ax + 5, 207, 5, 4, C("#8a745c"));
    p.rect(ax + 2, 206, 6, 13, C("#5c4a3c"));
    p.ellipse(ax + 5, 206, 3, 3, C("#5c4a3c"));
    p.rect(ax + 2, 219, 6, 3, C("#3a2f28"));
  }
  // lower arcade: big entrance arch + side arches
  p.rect(440, 210, 44, 30, C("#7a5434"));
  p.ellipse(ar.cx, 212, 22, 13, C("#7a5434"));
  p.rect(444, 212, 36, 26, C("#2c1f18"));
  p.ellipse(ar.cx, 212, 18, 10, C("#2c1f18"));
  // warm glow inside the entrance
  p.ellipse(ar.cx, 228, 12, 6, C("#c9863f", 110));
  p.ellipse(ar.cx, 231, 7, 3, C("#f2c45f", 150));
  // portcullis bars
  for (let bx = 450; bx < 478; bx += 7) p.rect(bx, 212, 2, 26, C("#4a3a2c"));
  p.rect(444, 218, 36, 2, C("#4a3a2c"));
  // side arches
  for (const ax of [404, 498]) {
    p.rect(ax, 212, 16, 26, C("#7a5434"));
    p.ellipse(ax + 8, 213, 8, 6, C("#7a5434"));
    p.rect(ax + 3, 213, 10, 22, C("#3a2a22"));
    p.ellipse(ax + 8, 213, 5, 4, C("#3a2a22"));
    p.rect(ax + 5, 226, 6, 6, C("#b9823e", 150));
  }
  // pilasters between the arches
  for (const px of [394, 430, 488, 524]) {
    p.rect(px, 170, 7, 66, C("#c9b592"));
    p.rect(px, 170, 2, 66, C("#eadcbe"));
    p.rect(px + 5, 170, 2, 66, C("#a3906e"));
    p.rect(px - 2, 168, 11, 5, C("#e2d2b0"));
    p.rect(px - 2, 168, 11, 1, C("#fbf1d8"));
  }
  // top rim: snowy parapet ring
  p.ellipse(ar.cx, 168, 70, 21, C("#3a2a1c"));
  p.ellipse(ar.cx, 168, 68, 19, C("#e2d2b0"));
  p.ellipse(ar.cx, 169, 60, 15, C("#c9b592"));
  for (let a = 0; a < 26; a++) {
    const ang = (a / 26) * Math.PI * 2;
    const x = ar.cx + Math.cos(ang) * 63, y = 168 + Math.sin(ang) * 16;
    if (Math.sin(ang) < 0.2) p.rect(Math.round(x) - 2, Math.round(y), 4, 2, C(Math.abs(Math.cos(ang)) > 0.4 ? "#f7fbfd" : "#dbe9f2"));
  }
  p.ellipse(ar.cx, 170, 60, 13, C("#8a745c"));
  p.ellipse(ar.cx, 170, 56, 11, C("#b9a58a"));
  p.ellipse(ar.cx, 170, 48, 8, C("#d9c7a3"));
  p.ellipse(ar.cx, 170, 42, 6, C("#c9b592"));
  // flags on the rim
  for (const [fx, fy] of [[404, 160], [462, 146], [520, 160]]) {
    p.rect(fx, fy - 20, 2, 22, C("#594231"));
    p.rect(fx + 2, fy - 19, 11, 7, C("#c7584b"));
    p.rect(fx + 2, fy - 19, 11, 2, C("#ef8a70"));
    p.set(fx + 12, fy - 18, C("#f2cf5b"));
    p.set(fx + 1, fy - 22, C("#ecc25c"));
  }
  // snow piles at the arena feet
  p.ellipse(400, 237, 12, 4, C("#f1f8fb"));
  p.ellipse(526, 238, 12, 4, C("#f1f8fb"));
  p.ellipse(470, 250, 34, 6, C("#e3edf4", 160));
  const arenaLayerPx = p;

  // put the arena layer into the scene, shifted left by 32 px
  p = mainP;
  p.tag = 240;
  p.blit(arenaLayerPx, -32, 0);
  p.tag = 0;

  /* 6. Shop corner right: gem shop (deep blue roof, big display window) */
  p.tag = 226;
  const sh = { x: 536, baseY: 226 };
  p.ellipse(sh.x + 4, sh.baseY + 1, 44, 6, C("#1f2a33", 46));
  // body
  p.rect(508, 172, 66, 52, C("#dcb581"));
  for (let x = 512; x < 574; x += 5) {
    p.rect(x, 172, 1, 50, C("#bd9160"));
    p.set(x + 1, 178, C("#ecc896"));
  }
  // timber frame
  p.rect(506, 170, 70, 4, C("#8a5a38"));
  p.rect(506, 170, 70, 1, C("#b27e51"));
  p.rect(506, 170, 4, 54, C("#8a5a38"));
  p.rect(506, 170, 1, 54, C("#b27e51"));
  p.rect(572, 170, 4, 54, C("#7c4f30"));
  p.rect(574, 170, 1, 54, C("#96653f"));
  // plinth
  p.rect(504, 220, 74, 5, C("#b8ad9b"));
  p.rect(504, 220, 74, 1, C("#ded5c4"));
  p.rect(505, 225, 72, 1, C("#7f7566"));
  // roof: steep slate blue with snow (Runde 14: First oben, Traufe unten)
  for (let k = 0; k < 26; k++) {
    const half = 11 + Math.round(k * 1.08);
    for (let x = 541 - half; x <= 541 + half; x++) {
      let col = k < 2 ? "#f7fbfd" : (x + k) % 7 === 0 ? "#3d5a78" : (x - k) % 5 === 0 ? "#557a9c" : "#42648a";
      p.set(x, 170 - 26 + k, C(col));
    }
  }
  p.rect(538, 138, 6, 8, C("#2e241a"));
  // dormer with a diamond window
  p.rect(534, 152, 14, 12, C("#dcb581"));
  p.rect(533, 150, 16, 3, C("#3d5a78"));
  p.rect(536, 155, 10, 7, C("#f6ead0"));
  p.rect(537, 156, 8, 5, C("#6d99ae"));
  p.set(540, 157, C("#a8d0de"));
  // display window with gems on a shelf
  p.rect(514, 180, 32, 24, C("#f0dcb0"));
  p.rect(514, 180, 32, 1, C("#fff0cc"));
  p.rect(516, 182, 28, 20, C("#3c5f7c"));
  p.rect(516, 182, 28, 2, C("#2d4a63"));
  // gem shapes in the window (ruby, sapphire, emerald)
  const gemDot = (gx, gy, col, colHi, colLo) => {
    p.rect(gx - 2, gy - 3, 5, 1, C(colHi));
    p.rect(gx - 3, gy - 2, 7, 2, C(col));
    p.rect(gx - 2, gy, 5, 1, C(col));
    p.rect(gx - 1, gy + 1, 3, 1, C(colLo));
    p.set(gx, gy + 2, C(colLo));
    p.set(gx - 1, gy - 2, C("#ffffff"));
  };
  // shelf
  p.rect(517, 196, 26, 2, C("#d9c7a3"));
  p.rect(517, 198, 26, 1, C("#8a5c38"));
  gemDot(524, 193, "#e0574d", "#f48a80", "#9e2f38");
  gemDot(533, 192, "#4f86d9", "#86b4f2", "#2c4f9c");
  gemDot(541, 193, "#3fb26b", "#7ddb9b", "#1f7048");
  // sparkle
  p.set(538, 185, C("#fff6cf"));
  p.set(523, 186, C("#fff6cf"));
  p.rect(546, 182, 1, 20, C("#f0dcb0"));
  // door right of the window with a little awning
  p.rect(556, 184, 14, 38, C("#6d4327"));
  p.rect(558, 187, 10, 33, C("#b98352"));
  p.rect(562, 187, 1, 33, C("#8a5c38"));
  p.ellipse(564, 205, 1.4, 1.4, C("#ecc25c"));
  // striped awning over door + window
  for (let x = 510; x < 574; x++) {
    const band = Math.floor((x - 510) / 6) % 2;
    const top = 176 + Math.round(Math.abs(x - 542) * 0.075);
    p.rect(x, top, 1, 7, C(band ? "#f6ead0" : "#c7584b"));
    p.rect(x, top + 7, 1, 1, C(band ? "#d9ceb6" : "#9c4036"));
  }
  // snow on the awning
  for (const [ax, aw] of [[516, 12], [538, 8], [556, 10]]) {
    p.rect(ax, 177, aw, 1, C("#ffffff"));
    p.set(ax + 2, 178, C("#e3eef5"));
  }
  // hanging gem sign on a bracket
  p.rect(578, 178, 6, 2, C("#3a2a1c"));
  p.rect(580, 180, 2, 3, C("#594231"));
  p.rect(577, 183, 9, 10, C("#2e241a"));
  p.rect(578, 184, 7, 8, C("#f6ead0"));
  p.rect(580, 185, 3, 1, C("#f48a80"));
  p.rect(579, 186, 5, 2, C("#e0574d"));
  p.rect(580, 188, 3, 1, C("#9e2f38"));
  p.set(581, 189, C("#9e2f38"));
  p.tag = 0;

  /* 7. Sattler left front: leather workshop with round window, horseshoe sign */
  p.tag = 323;
  const sa = { x: 60, baseY: 322 };
  p.ellipse(sa.x + 4, sa.baseY + 1, 46, 6, C("#1f2a33", 46));
  // body: plaster lower half, timber upper
  p.rect(30, 270, 70, 50, C("#e6c792"));
  for (const [tx, ty] of [[36, 282], [44, 296], [52, 280], [88, 284], [92, 298], [60, 312], [80, 310]]) p.set(tx, ty, C("#d2b07a"));
  p.rect(28, 268, 74, 4, C("#8a5a38"));
  p.rect(28, 268, 74, 1, C("#b27e51"));
  p.rect(28, 268, 4, 52, C("#8a5a38"));
  p.rect(28, 268, 1, 52, C("#b27e51"));
  p.rect(98, 268, 4, 52, C("#7c4f30"));
  p.rect(100, 268, 1, 52, C("#96653f"));
  // lower timber band
  p.rect(30, 302, 70, 2, C("#8a5a38"));
  p.rect(30, 302, 70, 1, C("#b27e51"));
  // stone plinth
  p.rect(26, 318, 78, 5, C("#b8ad9b"));
  p.rect(26, 318, 78, 1, C("#ded5c4"));
  p.rect(27, 323, 76, 1, C("#7f7566"));
  // roof: warm brown shingles with snow (Runde 14: First oben, Traufe unten)
  for (let k = 0; k < 25; k++) {
    const half = 13 + Math.round(k * 1.17);
    for (let x = 65 - half; x <= 65 + half; x++) {
      let col = k < 2 ? "#f7fbfd" : (x + k * 2) % 8 === 0 ? "#5f3d26" : (x - k) % 5 === 0 ? "#a5713f" : "#8a5a38";
      p.set(x, 268 - 25 + k, C(col));
    }
  }
  // small chimney with snow cap and smoke (sits on the right roof slope)
  p.rect(74, 236, 8, 16, C("#8d6c5e"));
  p.rect(74, 236, 2, 16, C("#a38272"));
  p.rect(72, 233, 12, 4, C("#5c4a42"));
  p.rect(72, 232, 12, 2, C("#f2f8fb"));
  p.set(75, 232, C("#ffffff"));
  p.set(81, 232, C("#ffffff"));
  p.ellipse(78, 228, 2.4, 2.0, C("#ece4d7", 200));
  p.ellipse(82, 224, 1.6, 1.4, C("#ece4d7", 140));
  // door + round window
  p.rect(46, 284, 18, 34, C("#6d4327"));
  p.rect(46, 284, 18, 1, C("#8a5a38"));
  p.rect(49, 287, 12, 30, C("#b98352"));
  p.rect(54, 287, 1, 30, C("#5c3a23"));
  p.ellipse(56, 303, 1.4, 1.4, C("#ecc25c"));
  p.ellipse(79, 288, 9, 9, C("#7a5434"));
  p.ellipse(79, 288, 7, 7, C("#f6ead0"));
  p.ellipse(79, 288, 5, 5, C("#6d99ae"));
  p.rect(78, 284, 1, 9, C("#f6ead0"));
  p.rect(75, 288, 9, 1, C("#f6ead0"));
  p.set(77, 286, C("#a8d0de"));
  // display saddle on a stand left of the door: little shelf
  p.rect(33, 296, 10, 2, C("#7a5434"));
  p.rect(34, 292, 8, 4, C("#a8623b"));
  p.rect(33, 294, 10, 2, C("#c97a4a"));
  p.rect(36, 290, 4, 2, C("#7a4a2c"));
  p.set(38, 294, C("#ecc25c"));
  // snow on the window sill
  p.rect(70, 297, 18, 2, C("#f4f9fc"));
  p.set(73, 297, C("#ffffff"));
  // hanging horseshoe sign
  p.rect(18, 282, 8, 2, C("#3a2a1c"));
  p.rect(20, 284, 2, 3, C("#594231"));
  p.rect(14, 286, 14, 12, C("#2e241a"));
  p.rect(15, 287, 12, 10, C("#b07b4e"));
  p.rect(15, 287, 12, 1, C("#d9a06a"));
  // horseshoe: light ring with an opening at the bottom
  p.ellipse(21, 292, 4.4, 4.4, C("#e6c792"));
  p.ellipse(21, 291.4, 2.2, 2.4, C("#b07b4e"));
  p.rect(19, 295, 4, 2, C("#b07b4e"));
  p.set(18, 289, C("#fff0cc"));
  p.set(24, 289, C("#fff0cc"));
  // little snooze puff on the sign
  p.set(24, 285, C("#ffffff"));
  p.tag = 0;

  /* 8. Eierladen rechts vorn: Runde 14 – ein richtiges Riesenei mit Fenstern, Tür, rosa-roten Sprenkeln und Schnee auf der Spitze */
  p.tag = 328;
  const eg = { cx: 514, top: 228, baseY: 322, rx: 34 };
  const eggHalf = (y) => {
    const t = Math.min(1, Math.max(0, (y - eg.top) / (eg.baseY - eg.top)));
    if (t <= 0.86) return eg.rx * Math.pow(Math.sin(Math.PI * t), 0.62) * (0.78 + 0.34 * t);
    // flattened foot so the egg stands like a little house
    return eg.rx * Math.pow(Math.sin(Math.PI * 0.86), 0.62) * (0.78 + 0.34 * 0.86) * (1 - 0.16 * ((t - 0.86) / 0.14));
  };
  const eggIn = (x, y) => y >= eg.top && y <= eg.baseY && Math.abs(x - eg.cx) <= eggHalf(y);
  // soft shadow on the snow
  p.ellipse(eg.cx + 5, eg.baseY + 1, 42, 6, C("#1f2a33", 50));
  p.ellipse(eg.cx, eg.baseY, 34, 4, C("#1f2a33", 40));
  // white shell with soft shading and a dark rim
  for (let y = eg.top; y <= eg.baseY; y++) {
    const t = (y - eg.top) / (eg.baseY - eg.top);
    const half = eggHalf(y);
    for (let x = Math.floor(eg.cx - half) - 1; x <= Math.ceil(eg.cx + half) + 1; x++) {
      if (!eggIn(x, y)) continue;
      const edge = !eggIn(x - 1, y) || !eggIn(x + 1, y) || !eggIn(x, y - 1) || !eggIn(x, y + 1);
      if (edge) {
        p.set(x, y, C("#2e2428"));
        continue;
      }
      const rel = (x - eg.cx) / Math.max(1, half);
      let col = "#f8ece2";
      if (rel < -0.62) col = "#fffaf4";
      else if (rel < -0.1) col = "#fbf1e9";
      else if (rel < 0.45) col = "#f2e2d8";
      else if (rel < 0.78) col = "#e6d0c6";
      else col = "#d9bfb5";
      if (t > 0.86) col = t > 0.95 ? "#c9aca2" : "#d2b6ac";
      if (t < 0.14 && rel < 0.35) col = rel < -0.1 ? "#ffffff" : "#fbf4ee";
      p.set(x, y, C(col));
    }
  }
  // pink and red speckles, denser toward the lower half; door and windows stay clean
  const egRng = mulberry32(1414);
  const speckCols = ["#f4a7b8", "#e97488", "#d9526b", "#f7c3cf", "#e97488", "#d9526b"];
  for (let i = 0; i < 150; i++) {
    const t = 0.08 + Math.pow(egRng(), 0.85) * 0.86;
    const y = Math.round(eg.top + t * (eg.baseY - eg.top));
    const half = eggHalf(y);
    const rel = (egRng() * 2 - 1) * 0.76;
    const x = Math.round(eg.cx + rel * half);
    if (!eggIn(x, y) || !eggIn(x + 1, y + 1) || !eggIn(x - 1, y - 1)) continue;
    if (x > 500 && x < 529 && y > 284) continue; // door
    if (x > 484 && x < 506 && y > 262 && y < 292) continue; // left window
    if (x > 522 && x < 544 && y > 262 && y < 292) continue; // right window
    if (y > 242 && y < 262 && x > 494 && x < 534) continue; // round windows
    const col = speckCols[Math.floor(egRng() * speckCols.length)];
    if (egRng() < 0.38) {
      p.rect(x, y, 2, 2, C(col));
      if (rel < 0.2) p.set(x, y, C("#fff6f2"));
    } else {
      p.set(x, y, C(col));
    }
  }
  // snow cap resting on the egg tip
  p.ellipse(eg.cx - 1, eg.top + 2, 13, 4, C("#eef6fb"));
  p.ellipse(eg.cx - 3, eg.top + 1, 9, 2.6, C("#ffffff"));
  p.ellipse(eg.cx + 5, eg.top + 4, 5, 1.8, C("#dbe9f2"));
  // small round windows high on the shell
  for (const [wx, wy] of [[503, 252], [525, 252]]) {
    p.ellipse(wx, wy, 6.6, 6.6, C("#2e2428"));
    p.ellipse(wx, wy, 5.6, 5.6, C("#f4a0b3"));
    p.ellipse(wx, wy, 4.2, 4.2, C("#ffe9b4"));
    p.rect(wx - 4, wy, 9, 1, C("#fff6df"));
    p.rect(wx, wy - 4, 1, 9, C("#fff6df"));
    p.set(wx - 2, wy - 2, C("#ffffff"));
  }
  // two big arched shop windows left and right of the door (warm light, pink frames, eggs on a shelf)
  const eggWin = (wx, wy, ww, wh) => {
    p.rect(wx - 2, wy - 2, ww + 4, wh + 4, C("#2e2428"));
    p.ellipse(wx + ww / 2, wy + 1, ww / 2 + 2, 4, C("#2e2428"));
    p.rect(wx - 1, wy - 1, ww + 2, wh + 2, C("#f4a0b3"));
    p.ellipse(wx + ww / 2, wy + 1, ww / 2 + 1, 3, C("#f4a0b3"));
    p.rect(wx + 1, wy + 1, ww - 2, wh - 2, C("#ffe6a8"));
    p.ellipse(wx + ww / 2, wy + 2, ww / 2 - 1, 2, C("#ffe6a8"));
    p.rect(wx + 1, wy + 1, ww - 2, 3, C("#fff4cf"));
    p.rect(wx + 1, wy + 2, 3, wh - 4, C("#f28aa0"));
    p.rect(wx + ww - 4, wy + 2, 3, wh - 4, C("#f28aa0"));
    p.rect(wx + Math.floor(ww / 2), wy + 1, 1, wh - 2, C("#fff6df"));
    p.rect(wx + 1, wy + Math.floor(wh / 2), ww - 2, 1, C("#fff6df"));
    p.rect(wx + 2, wy + wh - 6, ww - 4, 2, C("#b07b4e"));
    for (const [ex, ey] of [[wx + 4, wy + wh - 8], [wx + Math.floor(ww / 2), wy + wh - 9], [wx + ww - 5, wy + wh - 8]]) {
      p.ellipse(ex, ey, 1.8, 2.4, C("#fffaf0"));
      p.set(ex, ey + 1, C("#f4d9b0"));
    }
  };
  eggWin(488, 272, 13, 16);
  eggWin(527, 272, 13, 16);
  // front door: arched, pink frame, wooden leaf with a heart cut-out
  p.rect(502, 286, 25, 36, C("#2e2428"));
  p.ellipse(eg.cx, 287, 12.5, 8, C("#2e2428"));
  p.rect(503, 288, 23, 34, C("#f4a0b3"));
  p.ellipse(eg.cx, 289, 11.5, 7, C("#f4a0b3"));
  p.rect(506, 291, 17, 31, C("#3a2320"));
  p.ellipse(eg.cx, 292, 8.5, 5, C("#3a2320"));
  p.rect(507, 292, 15, 30, C("#b98352"));
  p.ellipse(eg.cx, 293, 7.2, 4, C("#b98352"));
  for (const px of [511, 517]) p.rect(px, 289, 1, 33, C("#96663d"));
  p.rect(507, 292, 15, 2, C("#d9a879"));
  for (const [hx, hy] of [[1, 0], [2, 0], [4, 0], [5, 0], [0, 1], [1, 1], [2, 1], [3, 1], [4, 1], [5, 1], [6, 1], [0, 2], [1, 2], [2, 2], [3, 2], [4, 2], [5, 2], [6, 2], [1, 3], [2, 3], [3, 3], [4, 3], [5, 3], [2, 4], [3, 4], [4, 4], [3, 5]]) p.set(511 + hx, 300 + hy, C("#fbe3da"));
  p.ellipse(519, 309, 1.4, 1.4, C("#ecc25c"));
  // stone step in front of the door with snow
  p.rect(496, 321, 36, 4, C("#bdb19a"));
  p.rect(496, 321, 36, 1, C("#e6dcc9"));
  p.rect(497, 325, 34, 1, C("#857c6b"));
  p.rect(499, 321, 12, 1, C("#ffffff"));
  p.rect(520, 321, 9, 1, C("#f2f8fb"));
  // hanging egg sign on a bracket right of the egg
  p.rect(548, 262, 8, 2, C("#3a2a1c"));
  p.rect(551, 264, 2, 3, C("#594231"));
  p.rect(546, 266, 12, 14, C("#2e241a"));
  p.rect(547, 267, 10, 12, C("#f6ead0"));
  p.ellipse(552, 273, 3.4, 4.4, C("#fffaf0"));
  p.ellipse(552, 274, 1.6, 2.0, C("#f2cf5b"));
  p.set(550, 270, C("#ffffff"));
  p.set(554, 271, C("#f4a7b8"));
  p.set(553, 276, C("#e97488"));
  // basket of eggs and the little hen beside the egg house
  p.rect(472, 312, 13, 9, C("#b98a4e"));
  p.rect(472, 312, 13, 2, C("#d9aa66"));
  p.rect(472, 319, 13, 2, C("#96683a"));
  for (let x = 474; x < 484; x += 3) p.rect(x, 315, 1, 4, C("#96683a"));
  p.ellipse(476, 311, 2, 2.8, C("#fff6e2"));
  p.ellipse(480, 310, 2, 2.8, C("#fffaf0"));
  p.ellipse(483, 311, 2, 2.6, C("#f4e2c4"));
  p.set(476, 310, C("#f4a7b8"));
  p.set(480, 309, C("#e97488"));
  makeCityHen(p, 541, 328);
  // snow at the foot
  p.ellipse(488, 322, 12, 3.4, C("#f1f8fb"));
  p.ellipse(543, 326, 11, 3, C("#f1f8fb"));
  p.ellipse(486, 321, 5, 1.6, C("#ffffff"));
  p.tag = 0;

  /* 9. street furniture: lamp posts, snowy pines in planters, benches, snow heaps, edge flames */
  const lamp = (lx, ly) => {
    p.tag = ly;
    // warm pool of light around the lamp head and a soft glow on the ground
    p.ellipse(lx, ly - 42, 15, 13, C("#ffd978", 26));
    p.ellipse(lx, ly + 1, 13, 4, C("#ffd978", 30));
    p.ellipse(lx + 1, ly + 1, 7, 2.4, C("#1f2a33", 60));
    p.rect(lx - 2, ly - 40, 4, 40, C("#4a3a2c"));
    p.rect(lx - 2, ly - 40, 1, 40, C("#6f5a48"));
    p.rect(lx - 3, ly - 42, 6, 3, C("#3a2f28"));
    p.rect(lx - 5, ly - 52, 10, 10, C("#3a2f28"));
    p.rect(lx - 4, ly - 51, 8, 8, C("#ffd978"));
    p.rect(lx - 2, ly - 49, 4, 4, C("#fff6cf"));
    p.rect(lx - 6, ly - 54, 12, 2, C("#5f4a38"));
    p.rect(lx - 4, ly - 55, 8, 1, C("#f4f9fc"));
    p.rect(lx - 6, ly - 3, 12, 3, C("#3a2f28"));
    p.tag = 0;
  };
  // Runde 17: Laternen stehen dichter an Straßen und Wegen, nicht mehr mitten auf dem Platz
  lamp(152, 302); lamp(488, 302); lamp(272, 326); lamp(370, 326); lamp(16, 308); lamp(610, 272);
  // snowy pines in wooden planters
  const planterPine = (cx, baseY, h, seed) => {
    p.tag = baseY;
    const rng2 = mulberry32(seed);
    // planter box
    p.rect(cx - 9, baseY - 9, 18, 10, C("#7a5434"));
    p.rect(cx - 9, baseY - 9, 18, 2, C("#a67a4e"));
    p.rect(cx - 10, baseY - 10, 20, 2, C("#f4f9fc"));
    p.ellipse(cx, baseY - 10, 8, 2.4, C("#f7fbfd"));
    // fir
    for (let y = 0; y < h; y++) {
      const t = y / h;
      const half = Math.round((h * 0.34) * (0.2 + 0.8 * t) * (0.62 + 0.38 * Math.abs(Math.sin(y * 0.55 + seed))));
      for (let dx = -half; dx <= half; dx++) {
        let col = dx < -half * 0.3 ? "#6f9d7c" : dx > half * 0.4 ? "#3f6a4f" : "#558569";
        if (Math.sin(y * 0.62 + seed) < -0.4 && dx <= half * 0.6) col = dx < 0 ? "#ffffff" : "#e3eef5";
        if (rng2() < 0.06) col = "#3a6349";
        p.set(cx + dx, baseY - 10 - h + y, C(col));
      }
    }
    p.tag = 0;
  };
  planterPine(20, 276, 30, 3); planterPine(622, 276, 30, 9); planterPine(204, 252, 24, 5); planterPine(130, 356, 24, 8); planterPine(390, 356, 24, 6);
  // bench under the left lamp
  const bench = (bx, by) => {
    p.tag = by + 8;
    p.ellipse(bx, by + 7, 18, 3, C("#1f2a33", 50));
    p.rect(bx - 16, by - 8, 32, 4, C("#8a5a38"));
    p.rect(bx - 16, by - 8, 32, 1, C("#b27e51"));
    p.rect(bx - 16, by, 32, 4, C("#9a6b41"));
    p.rect(bx - 16, by, 32, 1, C("#c99662"));
    p.rect(bx - 14, by + 4, 4, 4, C("#4a3a2c"));
    p.rect(bx + 10, by + 4, 4, 4, C("#4a3a2c"));
    p.rect(bx - 15, by - 9, 12, 2, C("#f7fbfd"));
    p.rect(bx + 3, by - 1, 9, 2, C("#f7fbfd"));
    p.tag = 0;
  };
  bench(244, 250); bench(214, 342); bench(426, 344);
  // bollards with snow caps along the main street
  for (const [bx, by] of [[297, 318], [343, 318], [291, 344], [349, 344]]) {
    p.tag = by;
    p.ellipse(bx, by + 1, 5, 1.8, C("#1f2a33", 55));
    p.rect(bx - 3, by - 12, 6, 13, C("#594231"));
    p.rect(bx - 3, by - 12, 2, 13, C("#816148"));
    p.ellipse(bx, by - 12, 3.4, 1.8, C("#f4f9fc"));
    p.set(bx - 1, by - 13, C("#ffffff"));
    p.tag = 0;
  }
  // snow heaps and footprints along the square
  const drift = (cx, cy, rx, ry) => {
    p.ellipse(cx, cy, rx, ry, C("#cbdde9", 110));
    p.ellipse(cx - rx * 0.08, cy - ry * 0.16, rx * 0.82, ry * 0.76, C("#e9f2f8", 165));
    p.ellipse(cx - rx * 0.16, cy - ry * 0.3, rx * 0.56, ry * 0.5, C("#f9fcfe", 190));
  };
  // snow patches on the lawns (kept off the paving)
  const snowOnLawn = (cx, cy, rx, ry) => {
    for (let y = Math.max(172, Math.floor(cy - ry)); y <= Math.min(H - 1, Math.ceil(cy + ry)); y++) {
      for (let x = Math.floor(cx - rx); x <= Math.ceil(cx + rx); x++) {
        if (x < 0 || x >= W || paved[y * W + x]) continue;
        const dx = (x - cx) / rx, dy = (y - cy) / ry;
        const d = dx * dx + dy * dy;
        if (d > 1) continue;
        p.set(x, y, C(d > 0.82 ? "#c9deec" : d > 0.5 ? "#f2f8fc" : "#ffffff"));
      }
    }
  };
  for (const [cx, cy, rx, ry] of [[24, 352, 22, 5], [86, 352, 16, 4], [244, 344, 20, 4], [398, 350, 16, 4], [452, 354, 14, 4], [606, 340, 20, 5], [300, 250, 24, 4], [376, 246, 16, 4], [628, 302, 9, 4], [30, 286, 9, 3], [48, 352, 12, 4]]) snowOnLawn(cx, cy, rx, ry);
  // flowers along the lawn edges and in the beds
  flowerPatch(p, 52, 352, 24, 5, 7, ["#f6f0e2", "#f2cf5b", "#e79ec1"], rng);
  flowerPatch(p, 606, 354, 24, 5, 7, ["#f6f0e2", "#f2cf5b", "#e79ec1"], rng);
  flowerPatch(p, 232, 354, 20, 4, 6, ["#f6f0e2", "#e79ec1", "#f2cf5b"], rng);
  flowerPatch(p, 408, 354, 16, 4, 5, ["#f6f0e2", "#f2cf5b", "#e79ec1"], rng);
  // Runde 17: mehr Gewächse – snowy bushes, trees, firs and grass tufts on the green
  const snowBush = (bx, by, br) => {
    p.tag = by + 3;
    p.ellipse(bx + 1, by + 1, br + 1, br * 0.7, C("#2c4429"));
    p.ellipse(bx, by, br, br * 0.78, C("#3f6a3a"));
    p.ellipse(bx - br * 0.2, by - br * 0.25, br * 0.72, br * 0.55, C("#5b8a4f"));
    p.ellipse(bx - br * 0.15, by - br * 0.52, br * 0.86, br * 0.36, C("#ffffff"));
    p.ellipse(bx - br * 0.3, by - br * 0.7, br * 0.5, br * 0.22, C("#e6f1f8"));
    p.set(Math.round(bx + br * 0.5), Math.round(by - br * 0.1), C("#8cc06a"));
    p.tag = 0;
  };
  for (const [bx, by, br] of [[78, 348, 6], [158, 346, 5], [246, 336, 5], [404, 338, 5], [450, 348, 6], [590, 350, 6], [190, 246, 5], [286, 246, 5], [356, 244, 5], [10, 288, 5], [620, 302, 6]]) snowBush(bx, by, br);
  for (const [cx, by, rad, seed] of [[10, 242, 12, 61], [632, 244, 12, 67], [176, 354, 11, 71], [574, 354, 11, 73]]) {
    const spr = makeCityTree(rad, seed);
    p.ellipse(cx + 2, by - 1, rad * 0.7, 2.0, C("#1f321d", 40));
    p.tag = by;
    p.blit(spr, cx - Math.round(spr.w / 2), by - spr.h + 1);
    p.tag = 0;
  }
  for (const [fx, fy, fh, fs] of [[92, 354, 18, 13], [250, 354, 16, 17], [444, 354, 18, 19], [626, 214, 18, 23]]) {
    const fir = makeCityFir(fh, fs);
    p.ellipse(fx + 2, fy - 1, fh * 0.18, 1.8, C("#1f321d", 40));
    p.tag = fy;
    p.blit(fir, Math.round(fx - fir.w / 2), fy - fir.h + 1);
    p.tag = 0;
  }
  const lawnFree = (x, y) => x > 2 && x < W - 3 && y > 178 && y < H - 2 && !paved[y * W + x];
  grassBlades(p, rng, 1500, 0, 180, W, H, (x, y) => lawnFree(x, y) && rng() < 0.6);

  /* 10. high border: snowy trees left and right of the skyline so the town sits in winter */
  for (const [cx, by, rad] of [[10, 120, 18], [190, 118, 11], [208, 104, 10], [350, 102, 11], [376, 126, 11], [628, 128, 18], [0, 204, 12]]) {
    const spr = makeCityTree(rad, cx * 13 + 3);
    p.ellipse(cx + 3, by - 2, rad * 0.75, 2.6, C("#1f321d", 44));
    p.blit(spr, cx - Math.round(spr.w / 2), by - spr.h);
  }
  return p;
}

/* tiny helpers for the city background */

// Runde 14: small snowy fir with a real pointed tip (for the frozen pond)
function makeCityFir(h, seed) {
  const rng = mulberry32(seed);
  const w = Math.round(h * 0.7) + 8;
  const trunkH = Math.max(2, Math.round(h * 0.16));
  const p = new Px(w, h + trunkH + 2);
  const cx = Math.floor(w / 2);
  p.rect(cx - 1, h - 1, 3, trunkH + 2, C("#6b4a2f"));
  p.rect(cx - 1, h - 1, 1, trunkH + 2, C("#8a6544"));
  const tiers = 3 + (h >= 22 ? 1 : 0);
  const baseHalf = Math.max(3, Math.round(h * 0.34));
  for (let k = 0; k < tiers; k++) {
    const y0 = Math.round((h * k) / tiers);
    const y1 = Math.round((h * (k + 1)) / tiers) - 1;
    const tierH = y1 - y0 + 1;
    const maxHalf = Math.max(2, Math.round(baseHalf * (0.36 + (0.64 * (k + 1)) / tiers)));
    for (let y = y0; y <= y1; y++) {
      const tt = tierH <= 1 ? 1 : (y - y0) / (tierH - 1);
      const half = k === 0 ? Math.round(maxHalf * tt) : Math.round(maxHalf * (0.42 + 0.58 * tt));
      for (let dx = -half; dx <= half; dx++) {
        let col = dx < -half * 0.3 ? "#6f9d7c" : dx > half * 0.4 ? "#3f6a4f" : "#558569";
        if (tt < 0.5 && dx <= half * 0.6) col = dx < -half * 0.05 ? "#ffffff" : tt < 0.26 ? "#eef6fb" : "#cfe1ec";
        if (rng() < 0.05 && tt > 0.5) col = "#3a6349";
        p.set(cx + dx, y, C(col));
      }
    }
  }
  p.set(cx, 0, C("#ffffff"));
  p.outline(C("#25372f"));
  return p;
}

function makeCityTree(radius, seed) {
  const r = radius;
  const rng = mulberry32(seed);
  const w = Math.ceil(r * 2 + 12), cx = w / 2, cy = 4 + r * 0.9;
  const h = Math.round(4 + r * 1.68 + 12);
  const p = new Px(w, h);
  const tx = Math.round(cx);
  p.rect(tx - 2, Math.round(cy + r * 0.2), 5, h - Math.round(cy + r * 0.2) - 2, C("#6b4a2f"));
  p.rect(tx - 2, Math.round(cy + r * 0.2), 1, h - Math.round(cy + r * 0.2) - 2, C("#8a6544"));
  // round snowy canopy
  const m = p.ellipseMask(cx, cy, r, r * 0.9);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      if (!m[y * w + x]) continue;
      const dx = x - cx, dy = y - cy;
      const jitter = Math.sin(x * 0.9 + seed) * 1.6 + Math.sin(y * 1.3 + seed * 0.3) * 1.2;
      const up = dy < -r * 0.1 + jitter;
      if (up) {
        const edge = dy < -r * 0.55 + jitter * 0.6;
        p.set(x, y, C(edge ? "#ffffff" : "#e8f3f9"));
      } else {
        const dark = dx * 0.6 + dy > 0;
        p.set(x, y, C(dark ? "#456d3b" : "#79a257"));
        if (rng() < 0.2) p.set(x, y, C(dark ? "#4b7540" : "#86ae5e"));
      }
    }
  }
  p.outline(C("#25372f"));
  return p;
}

// a small city hen (not a playable animal, just decoration by the egg shop)
function makeCityHen(p, x, y) {
  const s = (dx, dy, hex) => p.set(x + dx, y + dy, C(hex));
  const r = (dx, dy, w, h, hex) => p.rect(x + dx, y + dy, w, h, C(hex));
  const e = (dx, dy, rx, ry, hex) => p.ellipse(x + dx, y + dy, rx, ry, C(hex));
  // legs
  r(-2, 4, 1, 4, "#c58a34"); r(2, 4, 1, 4, "#c58a34");
  s(-3, 8, "#a56f2c"); s(-2, 8, "#a56f2c"); s(1, 8, "#c58a34"); s(2, 8, "#a56f2c");
  // body
  e(0, 0, 7, 5.4, "#3a2a1c");
  e(0, 0, 6.2, 4.6, "#f8f2e2");
  e(0, 2.4, 5, 2, "#d9ceb6");
  // tail feathers
  e(-7, -3, 2.6, 2.2, "#3a2a1c");
  e(-7, -3, 2, 1.6, "#f8f2e2");
  e(-8, -5, 2.2, 1.8, "#3a2a1c");
  e(-8, -5, 1.6, 1.2, "#d9ceb6");
  // head
  e(5, -5, 3.4, 3.2, "#3a2a1c");
  e(5, -5, 2.7, 2.5, "#f8f2e2");
  // comb + wattle
  r(3, -9, 2, 2, "#d4523e"); r(5, -10, 2, 2, "#d4523e"); r(6, -8, 1, 2, "#a93a2c");
  r(6, 0, 1, 2, "#d4523e");
  // beak
  r(8, -5, 2, 1, "#e8ad4a"); s(10, -4, "#c58c32");
  // eye
  s(5, -6, "#2c2219");
}

/* ============================================================
   Truck (Runde 34): roter Ford F-150, Seitenprofil, Front links.
   Canvas 92 x 48, Räder stehen auf y = 46. Der Auspuff ist ein
   echtes Rohr hinten rechts unten (Spitze bei x 90, y 42); Rauch
   wird erst zur Laufzeit an dieser Stelle gezeichnet.
   ============================================================ */

export const TRUCK_EXHAUST = { x: 90, y: 42 };

function makeTruck() {
  const p = new Px(92, 48);
  const r = (x, y, w, h, hex) => p.rect(x, y, w, h, C(hex));
  const s = (x, y, hex) => p.set(x, y, C(hex));
  const e = (cx, cy, rx, ry, hex) => p.ellipse(cx, cy, rx, ry, C(hex));
  const OUT = "#241a14", RED = "#c63a2f", HI = "#e7604e", LIGHT = "#f28c75", LOW = "#96261f", DEEP = "#701e19";
  const CHROME = "#d7dde3", CHROME_HI = "#f4f8fb", CHROME_LO = "#8f99a3", DARK = "#241a14";
  const GLASS = "#8fbcd6", GLASS_HI = "#cfe8f4", GLASS_LO = "#5b8aa6";

  // Unterboden / Chassis zwischen den Rädern
  r(16, 37, 64, 3, "#2a2522");

  // Ladefläche (rechts): hohe Bordwand, Sicke, unterer Schatten
  r(54, 21, 31, 16, RED);
  r(54, 33, 31, 4, LOW);
  r(54, 21, 1, 12, LOW);
  r(54, 19, 31, 2, HI);
  r(54, 19, 31, 1, LIGHT);
  r(56, 24, 27, 1, LOW);
  r(56, 30, 27, 1, "#a82d25");
  // Schnee auf der Ladekante
  r(55, 18, 9, 1, "#ffffff");
  r(69, 18, 6, 1, "#f7fbfd");
  r(77, 18, 6, 1, "#ffffff");
  s(59, 17, "#f7fbfd"); s(72, 17, "#f7fbfd");

  // Heck: Rückleuchte, Radlauf-Ecke, Stoßstange
  r(84, 22, 4, 8, DARK);
  r(85, 23, 2, 6, "#e8483c");
  s(85, 23, "#ff8a76");
  r(85, 28, 2, 1, "#f2a63c");
  r(84, 30, 3, 5, LOW);
  r(85, 34, 6, 4, CHROME);
  r(85, 34, 6, 1, CHROME_HI);
  r(85, 37, 6, 1, CHROME_LO);

  // Kabine (Crew Cab): Grundkörper, Dach, Schulterlinie
  r(21, 9, 33, 28, RED);
  r(21, 33, 33, 4, LOW);
  r(25, 6, 25, 4, RED);
  r(26, 5, 23, 1, LIGHT);
  r(27, 6, 21, 1, HI);
  r(50, 6, 2, 3, RED);
  r(52, 8, 2, 3, LOW);
  // Schnee auf dem Dach
  r(29, 4, 14, 1, "#ffffff");
  s(32, 3, "#f7fbfd"); s(39, 3, "#f7fbfd"); s(35, 4, "#e3eef5");

  // Windschutzscheibe (schräge A-Säule) und zwei Seitenfenster
  for (let y = 9; y <= 20; y++) {
    const xl = Math.round(26 - (y - 8) * 0.63); // 25 oben, 18 unten
    r(xl - 1, y, 1, 1, DARK);
    r(xl, y, 27 - xl, 1, y < 13 ? GLASS_HI : y > 17 ? GLASS_LO : GLASS);
  }
  s(22, 18, "#f4fbfe"); s(23, 17, "#f4fbfe");
  // vordere Tür
  r(27, 10, 10, 10, DARK);
  r(28, 11, 8, 8, GLASS);
  r(28, 11, 8, 2, GLASS_HI);
  r(28, 17, 8, 2, GLASS_LO);
  r(30, 13, 2, 2, "#f4fbfe"); s(31, 15, "#bfe0ef");
  // B-Säule
  r(37, 9, 2, 12, DARK);
  // hintere Tür
  r(39, 10, 11, 10, DARK);
  r(40, 11, 9, 8, GLASS);
  r(40, 11, 9, 2, GLASS_HI);
  r(40, 17, 9, 2, GLASS_LO);
  r(43, 13, 2, 2, "#f4fbfe"); s(44, 15, "#bfe0ef");
  // C-Säule
  r(50, 9, 3, 11, LOW);
  r(51, 9, 2, 11, RED);

  // Türfugen, Griffe, Außenspiegel
  r(38, 21, 1, 13, "#8a221d");
  r(51, 21, 1, 13, "#8a221d");
  r(32, 22, 3, 1, CHROME_HI);
  r(45, 22, 3, 1, CHROME_HI);
  r(17, 16, 4, 3, DARK);
  r(18, 17, 2, 1, HI);

  // Haube und vorderer Kotflügel
  r(8, 21, 18, 14, RED);
  r(8, 33, 18, 4, LOW);
  r(7, 18, 20, 3, HI);
  r(7, 18, 20, 1, LIGHT);
  r(8, 21, 18, 2, HI);
  r(20, 20, 6, 1, LOW);
  // F-150-Plakette am vorderen Kotflügel
  r(29, 26, 6, 2, CHROME_HI);
  r(30, 27, 4, 1, CHROME_LO);

  // Front: Kühlergrill mit Chromstäben, Scheinwerfer, Stoßstange
  r(1, 21, 8, 14, DARK);
  r(2, 22, 6, 12, "#3a3532");
  r(2, 24, 6, 1, CHROME);
  r(2, 27, 6, 1, CHROME);
  r(2, 30, 6, 1, CHROME);
  r(3, 25, 4, 2, "#243b66");
  s(4, 25, "#f4f8fb"); s(5, 26, "#f4f8fb"); // Ford-Oval
  r(4, 19, 7, 4, DARK);
  r(5, 20, 5, 2, "#ffe7a3");
  s(5, 20, "#fff6d2");
  r(9, 20, 1, 2, "#f2a63c");
  r(1, 34, 11, 4, CHROME);
  r(1, 34, 11, 1, CHROME_HI);
  r(1, 37, 11, 1, CHROME_LO);
  s(3, 38, "#3a3532"); s(4, 38, "#3a3532");

  // Trittbrett unter den Türen
  r(34, 38, 25, 2, "#39332f");
  r(34, 38, 25, 1, CHROME_LO);

  // Räder mit dunklem Radlauf
  const wheel = (wx) => {
    e(wx, 38, 11.6, 11.6, DEEP);
    e(wx, 38, 10.4, 10.4, "#1c1714");
    e(wx, 38, 8.4, 8.4, "#1d1815");
    e(wx, 38, 6.2, 6.2, "#2a2420");
    // grobes Profil
    s(wx - 7, 34, "#3a322c"); s(wx + 7, 34, "#3a322c"); s(wx - 7, 42, "#3a322c"); s(wx + 7, 42, "#3a322c");
    s(wx - 5, 32, "#3a322c"); s(wx + 5, 32, "#3a322c");
    // Felge mit sechs Speichen
    e(wx, 38, 4.7, 4.7, CHROME_LO);
    e(wx, 38, 3.9, 3.9, "#c9d0d8");
    r(wx - 1, 35, 2, 6, "#6f7782");
    r(wx - 3, 37, 6, 2, "#6f7782");
    s(wx - 2, 36, "#6f7782"); s(wx + 1, 36, "#6f7782");
    s(wx - 2, 39, "#6f7782"); s(wx + 1, 39, "#6f7782");
    e(wx, 38, 1.5, 1.5, "#e9edf1");
    s(wx - 2, 35, CHROME_HI);
  };
  wheel(21);
  wheel(72);

  // Auspuff: Rohr unter dem Heck, Spitze (Blende) bei x 88..90, y 40..43
  r(80, 41, 9, 2, "#5c646c");
  r(80, 41, 8, 1, "#aeb7c0");
  r(88, 40, 3, 4, "#4a5058");
  r(88, 40, 2, 1, CHROME_HI);
  r(89, 41, 2, 2, "#14110f");

  p.outline(C(OUT));
  return p;
}

/* ============================================================
   Town tiles: interactive city objects in the scene get a soft
   hover ring from the runtime (no baked hover). Icons:
   ============================================================ */

function makeCityIcons() {
  const out = {};
  const icon = (draw) => {
    const p = new Px(14, 14);
    draw(p);
    p.outline(C("#2a1e15"));
    return p;
  };
  // town hall: little tower with red flag
  out.townhall = icon((p) => {
    p.rect(4, 4, 6, 8, C("#e2d2b0")); p.rect(4, 4, 2, 8, C("#fbf1d8")); p.rect(4, 4, 6, 2, C("#8f6b6f"));
    p.rect(6, 1, 2, 4, C("#c9b592")); p.rect(7, 0, 4, 2, C("#d9573f")); p.set(7, 0, C("#f08b72"));
    p.rect(6, 9, 2, 3, C("#7a5434"));
  });
  // arena: crossed swords
  out.arena = icon((p) => {
    p.line(2, 12, 11, 3, C("#c9d4db"), 2); p.line(11, 12, 3, 3, C("#c9d4db"), 2);
    p.line(2, 12, 4, 10, C("#ecc25c"), 2); p.line(11, 12, 9, 10, C("#ecc25c"), 2);
    p.set(12, 2, C("#ffe9a8")); p.set(12, 3, C("#ffe9a8")); p.set(11, 2, C("#ffe9a8"));
  });
  // shop: diamond gem
  out.shop = icon((p) => {
    p.rect(5, 2, 4, 1, C("#f48a80")); p.rect(3, 3, 8, 2, C("#e0574d")); p.rect(4, 5, 6, 2, C("#4f86d9"));
    p.rect(5, 7, 4, 2, C("#86b4f2")); p.rect(6, 9, 2, 2, C("#2c4f9c")); p.set(5, 3, C("#ffffff")); p.set(8, 5, C("#4f86d9"));
  });
  // saddler: saddle
  out.saddler = icon((p) => {
    p.rect(3, 4, 8, 3, C("#a8623b")); p.rect(2, 7, 3, 3, C("#c97a4a")); p.rect(9, 7, 3, 3, C("#c97a4a"));
    p.rect(6, 2, 2, 2, C("#7a4a2c")); p.rect(6, 8, 2, 3, C("#7a4a2c")); p.set(6, 5, C("#ecc25c")); p.set(7, 3, C("#d9a06a"));
  });
  // egg shop: speckled pink egg
  out.eggs = icon((p) => {
    p.ellipse(7, 8, 4.4, 5.6, C("#fffaf2")); p.ellipse(8.2, 9.6, 2.6, 3.4, C("#f0dcd6"));
    p.set(5, 5, C("#f4a7b8")); p.set(8, 4, C("#e97488")); p.set(6, 8, C("#d9526b")); p.set(9, 7, C("#f4a7b8")); p.set(5, 10, C("#e97488")); p.set(8, 11, C("#d9526b"));
    p.set(5, 3, C("#ffffff"));
  });
  // Runde 39: Marktstand – gestreiftes Sonnendach über einem Tresen
  out.markt = icon((p) => {
    p.rect(2, 5, 10, 2, C("#d9573f")); p.rect(3, 4, 2, 2, C("#f4e3c2")); p.rect(7, 4, 2, 2, C("#f4e3c2")); p.rect(11, 4, 1, 2, C("#f4e3c2"));
    p.rect(2, 7, 1, 6, C("#8a6240")); p.rect(11, 7, 1, 6, C("#8a6240"));
    p.rect(3, 9, 8, 4, C("#b98552")); p.rect(3, 9, 8, 1, C("#e0b57a"));
    p.set(5, 11, C("#ecc25c")); p.set(8, 11, C("#ecc25c"));
  });
  // Runde 39: Tierladen – Pfote
  out.tiere = icon((p) => {
    p.ellipse(7, 9.5, 4.2, 3.4, C("#d9a56a"));
    p.ellipse(3, 5.5, 1.6, 1.9, C("#f0c890")); p.ellipse(6, 3.8, 1.6, 1.9, C("#f0c890")); p.ellipse(9, 3.8, 1.6, 1.9, C("#f0c890")); p.ellipse(12, 5.5, 1.6, 1.9, C("#f0c890"));
    p.set(7, 9, C("#8a5a38"));
  });
  // Runde 39: Dungeon-Luke – dunkle Falltür mit Eisenring
  out.dungeon = icon((p) => {
    p.rect(2, 4, 10, 8, C("#4a3a2e")); p.rect(3, 5, 8, 6, C("#2a1e17"));
    p.rect(2, 4, 10, 1, C("#7a5a40")); p.rect(2, 4, 1, 8, C("#6a4c36")); p.rect(11, 4, 1, 8, C("#6a4c36"));
    p.rect(6, 7, 3, 2, C("#c9b592")); p.set(6, 7, C("#ffe9a8"));
    p.set(5, 9, C("#8a2f2a")); p.set(8, 9, C("#8a2f2a"));
  });
  // Runde 39: Goldmünze
  out.gold = icon((p) => {
    p.ellipse(7, 7, 5.2, 5.2, C("#e8b84a")); p.ellipse(7, 7, 3.8, 3.8, C("#ffe38a"));
    p.ellipse(7, 7, 2.2, 2.2, C("#d99a32")); p.set(5, 4, C("#fff7cc")); p.set(6, 4, C("#fff7cc"));
  });
  // red truck (for the "Zurück zum Hof" button at the city entrance)
  out.truck = icon((p) => {
    p.rect(1, 6, 8, 4, C("#c2483d")); p.rect(1, 6, 8, 1, C("#e07868"));
    p.rect(8, 4, 4, 6, C("#c2483d")); p.rect(9, 5, 2, 2, C("#9cc9de"));
    p.rect(3, 3, 4, 3, C("#558569")); p.set(4, 2, C("#eef6fb")); p.set(5, 3, C("#ffffff"));
    p.rect(2, 10, 2, 2, C("#2e241a")); p.rect(8, 10, 2, 2, C("#2e241a"));
    p.set(11, 8, C("#ffd978"));
  });
  return out;
}

function makeCityHenSheet() {
  return new Px(1, 1);
}

/* ============================================================
   Birds: small flock sprites (3 frames each, 16 x 12)
   ============================================================ */

function makeBirdFrame(kind, frame) {
  const p = new Px(16, 12);
  const s = (x, y, hex) => p.set(x, y, C(hex));
  const r = (x, y, w, h, hex) => p.rect(x, y, w, h, C(hex));
  const BIRD_PALS = [
    { body: "#3d4b5c", bodyHi: "#5d7086", belly: "#e9eef2", beak: "#e8ad4a", dark: "#222c38" }, // Meise
    { body: "#7a5a3d", bodyHi: "#a67c52", belly: "#f6e6c8", beak: "#e8ad4a", dark: "#4a3220" }, // Spatz
    { body: "#f0c95f", bodyHi: "#ffe08a", belly: "#fff6cf", beak: "#d9862e", dark: "#8a5c22" }, // Zeisig
    { body: "#1f2a36", bodyHi: "#34465a", belly: "#2c3a4a", beak: "#2c2f36", dark: "#0e141c" }, // Krähe
    { body: "#e6edf2", bodyHi: "#ffffff", belly: "#fbfdff", beak: "#e8ad4a", dark: "#8a97a6" }, // Taube
    { body: "#8a6448", bodyHi: "#b48a66", belly: "#f08a4a", beak: "#4a3a2a", dark: "#3c2a1e" }, // Rotkehlchen
  ];
  const pal = BIRD_PALS[((kind % BIRD_PALS.length) + BIRD_PALS.length) % BIRD_PALS.length];
  if (frame === 3) {
    // perched: wings folded, sitting on a roof or fence rail
    r(5, 6, 6, 4, pal.body);
    r(6, 5, 4, 1, pal.bodyHi);
    r(7, 9, 4, 1, pal.belly);
    // folded wing
    r(6, 6, 4, 2, pal.bodyHi);
    s(6, 8, pal.dark); s(7, 8, pal.dark); s(10, 7, pal.body);
    // tail
    s(3, 8, pal.dark); s(4, 8, pal.dark); s(4, 7, pal.body); s(5, 7, pal.body);
    // head
    r(10, 3, 3, 3, pal.body);
    s(10, 3, pal.bodyHi); s(11, 2, pal.bodyHi); s(12, 3, pal.bodyHi);
    r(13, 4, 2, 1, pal.beak); s(13, 4, pal.beak);
    s(11, 4, pal.dark); s(11, 5, pal.body);
    // legs
    s(8, 10, pal.beak); s(8, 11, pal.dark); s(10, 10, pal.beak); s(10, 11, pal.dark);
    return p;
  }
  // facing right: 0 = upstroke, 1 = glide, 2 = downstroke
  if (frame === 0) {
    // wings high
    s(7, 3, pal.bodyHi); s(6, 2, pal.body); s(5, 1, pal.body); s(8, 4, pal.body);
    s(10, 3, pal.bodyHi); s(11, 2, pal.body); s(12, 1, pal.body);
    r(6, 5, 6, 3, pal.body); r(7, 7, 5, 1, pal.belly);
    s(12, 5, pal.body); r(13, 5, 2, 1, pal.beak); s(13, 4, pal.bodyHi);
    s(4, 6, pal.dark); s(3, 7, pal.dark); s(4, 7, pal.body);
  } else if (frame === 2) {
    // wings low
    s(7, 8, pal.body); s(6, 9, pal.bodyHi); s(5, 10, pal.body); s(4, 10, pal.bodyHi);
    s(10, 8, pal.body); s(11, 9, pal.bodyHi); s(12, 10, pal.body); s(11, 10, pal.bodyHi);
    r(6, 5, 6, 3, pal.body); r(7, 7, 5, 1, pal.belly);
    s(12, 5, pal.body); r(13, 5, 2, 1, pal.beak); s(13, 4, pal.bodyHi);
    s(4, 6, pal.dark); s(3, 7, pal.dark); s(4, 7, pal.body);
  } else {
    // glide: wings straight out (seen from the side as a thin wing)
    r(5, 4, 7, 1, pal.body);
    r(6, 5, 6, 3, pal.body); r(7, 7, 5, 1, pal.belly);
    s(4, 5, pal.bodyHi);
    s(12, 5, pal.body); r(13, 5, 2, 1, pal.beak); s(13, 4, pal.bodyHi); s(12, 4, pal.bodyHi);
    s(4, 6, pal.dark); s(3, 7, pal.dark); s(4, 7, pal.body); s(3, 6, pal.body);
  }
  // eye
  s(12, 5, pal.dark);
  return p;
}

function buildBirdSheet() {
  const frames = [];
  // Runde 21: 6 Vogelarten, je 3 Flug-Frames + 1 Sitz-Frame (auf Dächern)
  for (let k = 0; k < 6; k++) for (let f = 0; f < 4; f++) frames.push(makeBirdFrame(k, f));
  const sheet = new Px(16 * frames.length, 12);
  frames.forEach((fr, i) => sheet.blit(fr, i * 16, 0));
  return sheet;
}

// Runde 39: Gegner-Gesichter für Arena und Dungeon (18×18 Pixel)
function makeFoeIcons() {
  const out = {};
  const icon = (draw) => {
    const p = new Px(18, 18);
    draw(p);
    p.outline(C("#2a1e15"));
    return p;
  };
  const r = (p, x, y, w, h, c) => p.rect(x, y, w, h, C(c));
  const e = (p, x, y, rx, ry, c) => p.ellipse(x, y, rx, ry, C(c));
  // Streunender Hahn
  out.hahn = icon((p) => {
    e(p, 9, 10, 6, 4.6, "#f4eedf"); e(p, 12, 6, 3, 3, "#f4eedf");
    r(p, 4, 3, 2, 3, "#d4523e"); r(p, 7, 2, 2, 3, "#d4523e"); r(p, 10, 3, 2, 2, "#a93a2c");
    r(p, 14, 6, 3, 2, "#e8ad4a"); r(p, 10, 5, 1, 1, "#2c2219"); r(p, 5, 6, 3, 2, "#d9ceb6");
    r(p, 13, 11, 1, 3, "#c58a34"); r(p, 9, 11, 1, 3, "#c58a34");
  });
  // Kieselkrabbe
  out.krabbe = icon((p) => {
    e(p, 9, 10, 5.4, 4, "#c9573f"); e(p, 9, 9, 3.4, 2.2, "#e8846a");
    e(p, 3, 7, 2.4, 2, "#d96a50"); e(p, 15, 7, 2.4, 2, "#d96a50");
    r(p, 9, 5, 1, 2, "#2a1e15"); r(p, 4, 8, 1, 1, "#2a1e15"); r(p, 13, 8, 1, 1, "#2a1e15");
    for (const x of [5, 8, 11]) r(p, x, 13, 1, 2, "#8a3a2a");
  });
  // Nebelkrähe
  out.kraehe = icon((p) => {
    e(p, 9, 9, 5.4, 4.2, "#3b4654"); e(p, 12, 6, 2.8, 2.8, "#4b5868");
    r(p, 3, 9, 4, 2, "#232b35"); e(p, 9, 9, 3, 2.2, "#5a6a7c");
    r(p, 14, 6, 3, 2, "#e8ad4a"); r(p, 12, 5, 1, 1, "#f4e3c2"); r(p, 8, 13, 1, 2, "#e8ad4a"); r(p, 11, 13, 1, 2, "#e8ad4a");
  });
  // Dornenwächter
  out.waechter = icon((p) => {
    e(p, 9, 10, 5.4, 4.6, "#4f7a4a"); e(p, 9, 9, 3.4, 2.8, "#6f9d5e");
    r(p, 4, 4, 2, 4, "#3a5c38"); r(p, 9, 3, 2, 4, "#3a5c38"); r(p, 13, 6, 2, 3, "#3a5c38");
    r(p, 6, 9, 1, 1, "#f0c95f"); r(p, 11, 9, 1, 1, "#f0c95f"); r(p, 8, 11, 2, 1, "#2a1e15");
  });
  // Frostriese
  out.riese = icon((p) => {
    e(p, 9, 8, 4.2, 4.2, "#8fc4e6"); e(p, 9, 13, 5.4, 3, "#5a9bc9");
    r(p, 6, 7, 1, 2, "#1f3a55"); r(p, 11, 7, 1, 2, "#1f3a55");
    r(p, 5, 2, 2, 3, "#e6f3fa"); r(p, 11, 2, 2, 3, "#e6f3fa"); r(p, 7, 10, 4, 1, "#2c4f6b");
  });
  // Schatten-Champion
  out.champion = icon((p) => {
    e(p, 9, 9, 5.4, 5.4, "#5b4a7a"); e(p, 9, 8, 3.4, 3.2, "#2a2138");
    r(p, 4, 3, 2, 4, "#3f3358"); r(p, 12, 3, 2, 4, "#3f3358");
    r(p, 6, 8, 2, 1, "#ffd76a"); r(p, 10, 8, 2, 1, "#ffd76a"); r(p, 8, 11, 2, 2, "#8a2f4a");
  });
  // Blutiger Rottweiler
  out.rottweiler = icon((p) => {
    e(p, 9, 10, 5.4, 4.6, "#7a4a2c"); e(p, 9, 11, 3.6, 2.8, "#a8673e");
    r(p, 3, 5, 2, 4, "#3a2a1c"); r(p, 13, 5, 2, 4, "#3a2a1c");
    r(p, 6, 8, 2, 2, "#1c120c"); r(p, 10, 8, 2, 2, "#1c120c");
    r(p, 7, 12, 4, 2, "#2a1e15"); r(p, 5, 14, 8, 2, "#c2483d"); r(p, 8, 13, 2, 1, "#e8e0d0");
  });
  // Sumpfwyvern
  out.wyvern = icon((p) => {
    e(p, 9, 9, 5.4, 4.2, "#4f7a4a"); e(p, 11, 6, 3.2, 2.8, "#6f9d5e");
    r(p, 4, 4, 4, 2, "#3a5c38"); r(p, 3, 6, 2, 2, "#3a5c38");
    r(p, 12, 5, 1, 1, "#ffd76a"); r(p, 14, 8, 2, 1, "#e8e0d0"); r(p, 7, 12, 5, 1, "#2a1e15"); r(p, 8, 13, 1, 2, "#e8e0d0");
  });
  // Knochenmagier
  out.knochenmagier = icon((p) => {
    e(p, 9, 9, 5.2, 6, "#6a4a8a"); e(p, 9, 9, 3.6, 3.8, "#f0ead8");
    r(p, 6, 8, 2, 2, "#2a1e15"); r(p, 10, 8, 2, 2, "#2a1e15"); r(p, 8, 11, 2, 1, "#2a1e15");
    r(p, 5, 13, 8, 2, "#c9b592"); r(p, 14, 3, 2, 1, "#a96fd0"); r(p, 13, 2, 1, 1, "#e8d4ff");
  });
  // Schattenfürst
  out.schattenfuerst = icon((p) => {
    e(p, 9, 10, 5.6, 5, "#2a2138"); e(p, 9, 9, 3.4, 3.2, "#3f3358");
    r(p, 3, 2, 2, 5, "#4a3a5e"); r(p, 13, 2, 2, 5, "#4a3a5e"); r(p, 4, 1, 1, 2, "#8a2f4a"); r(p, 13, 1, 1, 2, "#8a2f4a");
    r(p, 6, 8, 2, 1, "#ff5a4a"); r(p, 10, 8, 2, 1, "#ff5a4a"); r(p, 8, 11, 2, 2, "#d4a0e8");
  });
  return out;
}

export {
  makeSign,
  stampIcon,
  makeSideGate,
  makeTownSignpost,
  makeSideGateFront,
  makeCityBackground,
  makeTruck,
  makeCityIcons,
  makeFoeIcons,
  buildBirdSheet,
  makeCityHenSheet,
};
