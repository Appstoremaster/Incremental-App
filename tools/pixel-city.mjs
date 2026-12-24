import { Px, C, mulberry32 } from "./pixel-lib.mjs";
import { grassBlades, flower, flowerPatch } from "./scene-kit.mjs";
import { makeCityPine, makeCityBirch, makeCitySnowTree, makeCityBush } from "./pixel-trees.mjs";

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
   Runde 42: Moosstadt – Neubau
   Rathaus, Dressrosa-Kolosseum, Läden, Parkbucht, Dungeon-Luke,
   Hintergrundviertel, Perspektive, Bäume, Contract für die Laufzeit.
   ============================================================ */

const CITY_SCENE = {
  lake: { cx: 284, cy: 114, rx: 64, ry: 15, benches: [{ x: 238, y: 132 }, { x: 330, y: 132 }] },
  clock: { x: 124, y: 116, r: 10 },
  flag: { x: 124, y: 42, w: 20, h: 12 },
  doors: {
    townhall: { x0: 110, y0: 188, x1: 138, y1: 236, arch: true, archCy: 200, archRy: 12 },
    arena: { x0: 416, y0: 188, x1: 444, y1: 232, arch: true, archCy: 200, archRy: 12 },
    shop: { x0: 553, y0: 196, x1: 566, y1: 222, arch: false },
    saddler: { x0: 48, y0: 287, x1: 63, y1: 317, arch: false },
    eggs: { x0: 567, y0: 289, x1: 582, y1: 322, arch: true, archCy: 293, archRy: 4 },
    tierladen: { x0: 268, y0: 236, x1: 282, y1: 250, arch: false },
  },
  npcs: { speaker: { x: 206, y: 265 }, saddler: { x: 124, y: 332 }, fighter: { x: 412, y: 272 } },
  truck: { cx: 388, groundY: 352 },
  manhole: { x: 312, y: 344, rx: 13, ry: 5 },
  hotspots: {
    townhall: { x: 46, y: 36, w: 158, h: 224 },
    arena: { x: 350, y: 122, w: 160, h: 126 },
    shop: { x: 496, y: 132, w: 108, h: 98 },
    saddler: { x: 4, y: 226, w: 110, h: 104 },
    eggs: { x: 530, y: 218, w: 94, h: 120 },
    tiere: { x: 216, y: 192, w: 86, h: 68 },
    dungeon: { x: 272, y: 285, w: 66, h: 32 },
    home: { x: 334, y: 300, w: 110, h: 60 },
  },
};

// Wird von makeCityBackground gefüllt (Outline-Sprites für die Hover-Umrandung).
const CITY_OUTLINES = {};

function mixHex(a, b, f) {
  const pa = parseInt(a.slice(1), 16), pb = parseInt(b.slice(1), 16);
  const ar = (pa >> 16) & 255, ag = (pa >> 8) & 255, ab = pa & 255;
  const br = (pb >> 16) & 255, bg = (pb >> 8) & 255, bb = pb & 255;
  const r = Math.round(ar + (br - ar) * f), g = Math.round(ag + (bg - ag) * f), bl = Math.round(ab + (bb - ab) * f);
  return "#" + ((1 << 24) | (r << 16) | (g << 8) | bl).toString(16).slice(1);
}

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

// ---------- Hintergrund-Häuser (Wohnviertel, mit Tiefe & Details) ----------
function drawHouse(p, o) {
  const rng = mulberry32(o.seed || 1);
  const x = o.x, baseY = o.baseY, w = o.w, h = o.h;
  const wall = o.wall || "#e2d0b0";
  const wallHi = o.wallHi || mixHex(wall, "#ffffff", 0.34);
  const wallSh = o.wallSh || mixHex(wall, "#3a2c22", 0.22);
  const roof = o.roof || "#8a6f7a";
  const roofHi = o.roofHi || mixHex(roof, "#ffffff", 0.26);
  const roofSh = o.roofSh || mixHex(roof, "#2a1d20", 0.32);
  const timber = !!o.timber;
  const beam = "#6b4a30", beamHi = "#946b45";
  const x0 = Math.round(x), x1 = Math.round(x + w);
  const bodyTop = baseY - h;

  // Körper
  p.rect(x0, bodyTop, w, h, C(wall));
  p.rect(x0, bodyTop, Math.min(3, w), h, C(wallHi));
  p.rect(x1 - Math.max(2, Math.round(w * 0.16)), bodyTop, Math.max(2, Math.round(w * 0.16)), h, C(wallSh));
  // Sockel
  p.rect(x0, baseY - 3, w, 3, C(mixHex(wallSh, "#3a2c22", 0.25)));
  p.rect(x0, baseY - 3, w, 1, C(mixHex(wall, "#ffffff", 0.2)));
  // dezente Wandstruktur (Putzsprenkel / Steinlinien)
  for (let i = 0; i < Math.round(w * h * 0.05); i++) {
    const px = x0 + 2 + Math.floor(rng() * Math.max(1, w - 4));
    const py = bodyTop + 3 + Math.floor(rng() * Math.max(1, h - 7));
    p.set(px, py, C(rng() < 0.5 ? wallSh : wallHi));
  }
  // Fachwerk
  if (timber) {
    p.rect(x0, bodyTop, w, 2, C(beam)); p.rect(x0, bodyTop, w, 1, C(beamHi));
    p.rect(x0, bodyTop + 1, 2, h - 2, C(beam)); p.rect(x0, bodyTop + 1, 1, h - 2, C(beamHi));
    p.rect(x1 - 2, bodyTop + 1, 2, h - 2, C(beam)); p.rect(x1 - 2, bodyTop + 1, 1, h - 2, C(beamHi));
    const midY = Math.round(bodyTop + h * 0.5);
    p.rect(x0 + 2, midY, w - 4, 2, C(beam)); p.rect(x0 + 2, midY, w - 4, 1, C(beamHi));
    // Streben
    p.line(x0 + 2, midY, x0 + Math.round(w * 0.3), bodyTop + 2, C(beam), 1);
    p.line(x1 - 2, midY, x1 - Math.round(w * 0.3), bodyTop + 2, C(beam), 1);
    p.line(x0 + 2, baseY - 4, x0 + Math.round(w * 0.28), midY + 1, C(beam), 1);
    p.line(x1 - 2, baseY - 4, x1 - Math.round(w * 0.28), midY + 1, C(beam), 1);
  } else {
    // Eckquader
    for (let yy = bodyTop + 3; yy < baseY - 4; yy += 6) {
      p.rect(x0, yy, 3, 3, C(wallHi));
      p.rect(x1 - 3, yy + 2, 3, 3, C(wallSh));
    }
  }

  // Dach
  const rh = Math.max(5, Math.round(w * (o.steep ? 0.58 : 0.42)) + 2);
  const ov = 2;
  for (let k = 0; k < rh; k++) {
    const f = (k + 1) / rh;
    const half = o.hip ? Math.round((w / 2 + ov) * (0.34 + 0.66 * f)) : Math.round((w / 2 + ov) * f);
    const yy = bodyTop - rh + k;
    for (let xx = x0 + Math.round(w / 2) - half; xx <= x0 + Math.round(w / 2) + half; xx++) {
      let col = roof;
      const row = k % 3;
      if (row === 0) col = roofHi;
      else if (row === 2) col = roofSh;
      if ((xx + k * 2) % 5 === 0 && k > 1 && k < rh - 1) col = roofSh;
      // Schnee: Firstlichter, einzelne Flecken und Traufreste (Dachfarbe bleibt sichtbar)
      if (k === 0) col = ((xx + x0) % 5 < 3) ? "#ffffff" : roofHi;
      else if (k === 1) col = ((xx + x0) % 7 < 2) ? "#f4fafd" : roofHi;
      else if (k === rh - 1 && ((xx + 1) % 4 === 0)) col = "#f4fafd";
      else if (k > 1 && rng() < 0.035) col = "#eef6fb";
      p.set(xx, yy, C(col));
    }
  }
  // Traufschatten auf der Wand
  p.rect(x0, bodyTop, w, 2, C(mixHex(wallSh, "#1f1712", 0.25)));
  if (o.hip) p.rect(x0 - ov, bodyTop - 1, w + ov * 2, 2, C(roofSh));

  // Schornstein
  if (o.chimney !== false) {
    const chx = x0 + Math.round(w * (0.22 + rng() * 0.5));
    const chTop = bodyTop - rh + 1;
    p.rect(chx, chTop - 5, 4, 7, C("#8a7a70"));
    p.rect(chx, chTop - 5, 1, 7, C("#b9a89a"));
    p.rect(chx - 1, chTop - 8, 6, 3, C("#6b5a52"));
    p.rect(chx - 1, chTop - 9, 6, 1, C("#ffffff"));
    p.rect(chx + 1, chTop - 7, 2, 1, C("#f4fafd"));
  }

  // Fenster
  const cols = Math.max(1, Math.floor((w - 6) / 8));
  const winY = bodyTop + Math.max(4, Math.round(h * 0.26));
  const ww = w >= 30 ? 5 : 4, wh = w >= 30 ? 7 : 6;
  const gap = (w - 8 - cols * ww) / Math.max(1, cols);
  for (let c = 0; c < cols; c++) {
    const wx = Math.round(x0 + 4 + c * (ww + gap) + gap * 0.5);
    const lit = rng() < (o.lit === undefined ? 0.55 : o.lit);
    // Rahmen
    p.rect(wx - 1, winY - 1, ww + 2, wh + 2, C(timber ? "#4a3322" : mixHex(wallSh, "#3a2c22", 0.35)));
    p.rect(wx, winY, ww, wh, C(lit ? "#ffe2a0" : "#7f9cb0"));
    if (lit) { p.rect(wx, winY, ww, 2, C("#fff3cd")); p.rect(wx + 1, winY + wh - 2, ww - 2, 2, C("#e9b96a")); }
    else { p.rect(wx, winY, ww, 1, C("#a9c4d4")); p.set(wx + 1, winY + 2, C("#bfd6e2")); }
    p.rect(wx + Math.floor(ww / 2), winY, 1, wh, C(timber ? "#4a3322" : "#f4ead6"));
    p.rect(wx, winY + Math.floor(wh / 2), ww, 1, C(timber ? "#4a3322" : "#f4ead6"));
    // Schneesims
    p.rect(wx - 1, winY + wh + 2, ww + 2, 1, C("#f7fbfd"));
    // Fensterladen (nur breite Häuser)
    if (w >= 30 && !timber) {
      p.rect(wx - 3, winY, 2, wh, C(o.shutter || "#5f7d55"));
      p.rect(wx + ww + 1, winY, 2, wh, C(o.shutter || "#5f7d55"));
    }
  }

  // Tür

  const dx = Math.round(x0 + w * 0.5 + (rng() < 0.5 ? -1 : 1) * Math.max(1, w * 0.18));
  const dh = Math.min(9, Math.max(6, h - winY + bodyTop - 8));
  const dy = baseY - dh - 1;
  p.rect(dx - 2, dy - 1, 6, dh + 1, C(timber ? "#4a3322" : mixHex(wallSh, "#2e221a", 0.35)));
  p.rect(dx - 1, dy, 4, dh, C(o.door || "#8a5a38"));
  p.rect(dx - 1, dy, 1, dh, C("#b27e51"));
  p.set(dx + 1, dy + Math.floor(dh * 0.55), C("#e8c268"));
  p.rect(dx - 3, baseY, 8, 2, C("#d9d2c4")); p.rect(dx - 3, baseY, 8, 1, C("#f4fafd"));

  // Markise / Vordach bei manchen Häusern
  if (o.awning) {
    const ay = winY - 3;
    for (let ax = x0 + 2; ax < x1 - 2; ax++) {
      const band = Math.floor((ax - x0) / 4) % 2;
      p.rect(ax, ay, 1, 4, C(band ? (o.awning === true ? "#f2e5cc" : o.awning) : "#c7584b"));
      p.set(ax, ay + 4, C(band ? "#d9cbb0" : "#9c4036"));
    }
    p.rect(x0 + 2, ay - 1, w - 4, 1, C("#ffffff"));
  }
  // Schnee auf der Traufe
  for (let sx = x0 - 1; sx < x1 + 1; sx += 5) {
    if (rng() < 0.7) p.rect(sx, bodyTop - 1, 3 + Math.floor(rng() * 2), 1, C("#ffffff"));
  }
}

// ---------- Ferne Stadtsilhouette hinter dem See ----------
function drawFarTown(p, rng) {
  // weicher Dunststreifen hinter der Silhouette
  for (let x = 0; x < W; x++) {
    for (let y = 86; y <= 112; y++) {
      const a = Math.round(Math.sin(((y - 86) / 26) * Math.PI) * 20);
      if (a > 0) p.set(x, y, C("#eef4f6", a));
    }
  }
  const lidar = mulberry32(8801);
  const farHouse = (bx, by, bw, bh, roofCol, wallCol) => {
    p.rect(bx, by - bh, bw, bh, C(wallCol));
    p.rect(bx, by - bh, 1, bh, C("#f2ece2"));
    const rh = Math.max(3, Math.round(bw * 0.48));
    for (let k = 0; k < rh; k++) {
      const half = Math.round((bw / 2 + 1) * ((k + 1) / rh));
      const x0 = bx + Math.round(bw / 2) - half;
      p.rect(x0, by - bh - rh + k, half * 2, 1, C(k === 0 ? "#f7fbfd" : k === 1 ? "#e3ecf2" : roofCol));
    }
    for (let wx = bx + 2; wx < bx + bw - 3; wx += 5) {
      for (let wy = by - bh + 3; wy < by - 3; wy += 6) {
        if (lidar() < 0.7) {
          p.rect(wx, wy, 2, 3, C(lidar() < 0.5 ? "#f4d99a" : "#7d93a4"));
          p.set(wx, wy, C("#fff1c8"));
        }
      }
    }
    if (lidar() < 0.6) p.rect(bx + 2 + Math.floor(lidar() * Math.max(2, bw - 5)), by - bh - rh - 3, 2, 4, C("#9a8478"));
  };
  // Häuserzeile direkt hinter dem See (Füße hinter der Schneebank)
  const roofs = ["#8f7f98", "#a08288", "#8a86a4", "#b0917f", "#96858f", "#7d88a0"];
  const walls = ["#cfc5bc", "#d8cec4", "#c9c1ba", "#ddd4cc", "#d2c8be"];
  for (let bx = 196; bx < 376;) {
    const bw = 14 + Math.floor(lidar() * 9);
    const bh = 16 + Math.floor(lidar() * 12);
    farHouse(bx, 102 + Math.floor(lidar() * 3), bw, bh, roofs[Math.floor(lidar() * roofs.length)], walls[Math.floor(lidar() * walls.length)]);
    bx += bw + 1;
  }
  // Kirchturmspitze + Rathausturm-Andeutung im Dunst
  p.rect(226, 72, 10, 32, C("#cfc5bd"));
  p.rect(226, 72, 2, 32, C("#e8dfd7"));
  for (let k = 0; k < 20; k++) p.rect(231 - Math.round(k * 0.42), 72 - 20 + k, Math.round(k * 0.84) + 1, 1, C(k < 2 ? "#f4f8fa" : k % 3 === 0 ? "#7c7896" : "#8d87a4"));
  p.rect(229, 54, 1, 8, C("#594231"));
  p.ellipse(231, 84, 3, 3, C("#f6ead0"));
  p.set(231, 83, C("#3a2a1c")); p.set(232, 84, C("#3a2a1c"));
  p.rect(330, 80, 12, 24, C("#d1c8bf"));
  p.rect(330, 80, 2, 24, C("#ebe3da"));
  for (let k = 0; k < 11; k++) p.rect(336 - k, 80 - 11 + k, k * 2 + 2, 1, C(k < 2 ? "#f4f8fa" : k % 3 === 0 ? "#96858f" : "#a5939b"));
  p.rect(335, 84, 3, 5, C("#f4d99a"));
}

// ---------- Wege zum See: Steinweg in Perspektive + schmale Seitenwege ----------
function drawLakePath(p) {
  // heller Steinweg, nach hinten schmaler & feiner (Perspektive)
  const stone = (x, y, d, row) => {
    const ly = (y - 131) - row * 3;
    const hsh = Math.sin(x * 1.7 + row * 4.3) * 0.5 + Math.sin(x * 0.5 + row * 1.9) * 0.5;
    if (ly === 2 && d > 0.5) return "#8f887c";
    if (d > 0.86) return hsh > 0 ? "#aaa396" : "#928b7f";
    let col = hsh > 0.35 ? "#dcd5c6" : hsh > -0.1 ? "#cdc6b8" : "#c0b9ab";
    if (d < 0.36 && hsh > 0.5) col = "#e8e1d2";
    if (ly === 0) col = mixHex(col, "#ffffff", 0.24);
    if (d > 0.3 && d < 0.62 && ((y + (x % 2) * 2) % 8 < 2)) col = "#b3ac9f";
    return col;
  };
  for (let y = 131; y <= 250; y++) {
    const t = (y - 131) / 119;
    const cx = 300 + Math.sin((y - 131) / 27) * 6 + t * 22;
    const half = 4 + t * 13.5;
    const row = Math.floor((y - 131) / 3);
    for (let x = Math.round(cx - half - 4); x <= Math.round(cx + half + 4); x++) {
      const d = Math.abs(x - cx) / half;
      if (d > 1.44) continue;
      if (d > 1.0) {
        const wob = Math.sin(y * 0.55 + x * 0.17) * 0.5 + Math.sin(y * 0.21) * 0.3;
        if (d <= 1.26 + wob * 0.24) p.set(x, y, C(d > 1.19 ? "#c6d9e5" : "#f7fbfd"));
        else if ((x + y) % 7 === 0) p.set(x, y, C("#ffffff"));
        continue;
      }
      const joint = ((x + row * 3) % 7 === 0) && d > 0.26;
      p.set(x, y, C(joint ? "#8a8478" : stone(x, y, d, row)));
    }
  }
  // kleiner Platz/Aufgang an der Seebank, wo der Steinweg ankommt
  for (let y = 134; y <= 148; y++) {
    const half = 6 + (y - 134) * 1.2;
    for (let x = Math.round(300 - half - 2); x <= Math.round(300 + half + 2); x++) {
      const d = Math.abs(x - 300) / half;
      if (d > 1.0) {
        if (d <= 1.34) p.set(x, y, C(d > 1.2 ? "#c6d9e5" : "#f7fbfd"));
        continue;
      }
      const hs = Math.sin(x * 1.5 + y * 2.2) * 0.5 + 0.5;
      let col = d > 0.78 ? "#b0a99c" : hs > 0.55 ? "#e4ddcf" : "#d2cbbe";
      if (y % 3 === 2 && d > 0.2) col = "#958e82";
      p.set(x, y, C(col));
    }
  }
  // Übergang zum Platz: zwei Stufen / Steinplatten
  for (const [sx, sy, sw] of [[292, 246, 28], [296, 252, 36], [300, 258, 40]]) {
    p.rect(sx, sy, sw, 3, C("#b9b3a6")); p.rect(sx, sy, sw, 1, C("#e6dfd0")); p.rect(sx, sy + 2, sw, 1, C("#8a8478"));
    for (let jx = sx + 7; jx < sx + sw - 3; jx += 9) p.set(jx, sy + 1, C("#8a8478"));
    p.rect(sx + 2, sy, Math.min(10, sw - 4), 1, C("#ffffff"));
  }
}

// ---------- See mit Bänken (Grafik wie gehabt, nur weiter hinten/kleiner) ----------
function lakeHalfAt(x) {
  const L = CITY_SCENE.lake;
  const t = (x - L.cx) / L.rx;
  if (Math.abs(t) >= 1) return 0;
  const wav = 1 + 0.055 * Math.sin(x * 0.21) + 0.035 * Math.sin(x * 0.47 + 1.3);
  return L.ry * wav * Math.sqrt(1 - t * t);
}

function drawLake(p) {
  const L = CITY_SCENE.lake;
  const cx = L.cx, cy = L.cy, rx = L.rx, ry = L.ry;
  // Schneebank
  p.ellipse(cx, cy + 2.6, rx + 15, ry + 7.2, C("#c6dbe8", 150));
  p.ellipse(cx, cy + 1.8, rx + 13.6, ry + 6.2, C("#dbe8f0"));
  p.ellipse(cx, cy + 0.8, rx + 10.6, ry + 4.6, C("#f2f8fb"));
  p.ellipse(cx - rx * 0.2, cy - ry * 0.1, rx * 0.6, ry * 0.5, C("#ffffff", 130));
  // Eisfläche
  for (let x = Math.floor(cx - rx); x <= Math.ceil(cx + rx); x++) {
    const half = lakeHalfAt(x);
    if (half <= 0) continue;
    for (let y = Math.round(cy - half); y <= Math.round(cy + half); y++) {
      const dy = (y - cy) / Math.max(1, half);
      let col = "#c4e2ef";
      if (dy < -0.3) col = "#d9eef7";
      if (dy > 0.45) col = "#abd1e4";
      if (Math.abs(dy) > 0.84) col = "#8fbfd6";
      if (((y * 5 + Math.round(Math.sin(x * 0.33) * 3)) % 7) === 0 && dy < 0.25) col = "#eef8fc";
      p.set(x, y, C(col));
    }
  }
  // Schneelippe am oberen Rand
  for (let x = Math.round(cx - rx + 10); x <= Math.round(cx + rx - 10); x += 2) {
    const half = lakeHalfAt(x);
    if (half > 2) {
      p.set(x, Math.round(cy - half) - 1, C("#ffffff"));
      if (x % 4 === 0) p.set(x + 1, Math.round(cy - half), C("#f4fafd"));
    }
  }
  // Schlittschuhspuren & Risse (auf die neue Größe skaliert)
  const oldCx = 284, oldCy = 136, oldRx = 74, oldRy = 17.5;
  const sx = (v) => Math.round(cx + (v - oldCx) * (rx / oldRx));
  const sy = (v) => Math.round(cy + (v - oldCy) * (ry / oldRy));
  const sr = (v, k) => Math.max(1, v * k);
  for (const [acx, acy, arx, ary, a0, a1] of [[248, 138, 17, 6, 0.2, 2.7], [302, 134, 21, 5, 3.3, 5.7], [322, 142, 13, 4, 0.5, 2.3], [268, 130, 12, 4, 3.6, 5.4]]) {
    for (let a = a0; a <= a1; a += 0.05) p.set(sx(acx + Math.cos(a) * arx), sy(acy + Math.sin(a) * ary), C("#f2fafd"));
  }
  for (const [x0, y0, x1, y1] of [[236, 134, 246, 139], [300, 144, 310, 146], [330, 132, 340, 129]]) p.line(sx(x0), sy(y0), sx(x1), sy(y1), C("#8fbcd3", 200), 1);
  // Spiegelungen / Glitzer
  for (let i = 0; i < 12; i++) {
    const gx = sx(oldCx + (i * 37 % 110) - 50), gy = sy(oldCy + (i * 13 % 18) - 8);
    if (lakeHalfAt(gx) > Math.abs(gy - cy)) p.set(gx, gy, C("#ffffff"));
  }
  // Bänke am Ufer
  for (const b of L.benches) drawCityBench(p, b.x, b.y, { lake: true });
}

// ---------- Wohnviertel links (Birken) & rechts (Schneebäume) ----------
function drawDistrictLeft(p) {
  // Straßenlücken (Schneepisten, die nach hinten schmaler werden)
  const lane = (xTop, xBot, yTop, yBot) => {
    for (let y = yTop; y <= yBot; y++) {
      const f = (y - yTop) / (yBot - yTop);
      const xa = Math.round(xTop[0] + (xBot[0] - xTop[0]) * f);
      const xb = Math.round(xTop[1] + (xBot[1] - xTop[1]) * f);
      for (let x = xa; x <= xb; x++) {
        let col = "#d6e2ea";
        if (x === xa || x === xb) col = "#b6c7d2";
        else if ((x + y) % 5 === 0) col = "#e9f1f6";
        else if (Math.abs(x - (xa + xb) / 2) < 1.2) col = "#c3d2dc";
        p.set(x, y, C(col));
      }
    }
  };
  // Gasse 1 (links): zwischen den Häusern nach hinten
  lane([54, 60], [40, 72], 128, 186);

  // Bäume hinter der ersten Häuserreihe (Birken)
  const birchSpecs = [
    [8, 150, 66, 11], [28, 146, 56, 12], [70, 142, 64, 13], [180, 152, 60, 15],
  ];
  for (const [x, base, h, seed] of birchSpecs) {
    const t = makeCityBirch(h, seed);
    p.blit(t, Math.round(x - t.w / 2), base - t.h + 2);
  }

  // Ferne Reihe (klein, dicht)
  const farRow = [
    { x: -4, baseY: 140, w: 22, h: 26, wall: "#e6d3b0", roof: "#8a6f7a", seed: 11, steep: true },
    { x: 20, baseY: 138, w: 18, h: 22, wall: "#e8c9b0", roof: "#a26a5a", seed: 12 },
    { x: 64, baseY: 140, w: 24, h: 28, wall: "#f0dcae", roof: "#7c6f92", seed: 13, steep: true, timber: true },
    { x: 90, baseY: 136, w: 20, h: 24, wall: "#cfe0c2", roof: "#8a6f7a", seed: 14 },
    { x: 112, baseY: 140, w: 26, h: 30, wall: "#e9d8ba", roof: "#a65a4a", seed: 15, steep: true },
    { x: 142, baseY: 136, w: 18, h: 24, wall: "#d9c2a8", roof: "#6f6a8e", seed: 16 },
    { x: 164, baseY: 140, w: 24, h: 28, wall: "#f2e0bc", roof: "#8a6f7a", seed: 17, timber: true },
    { x: 190, baseY: 138, w: 20, h: 26, wall: "#e2c7b0", roof: "#a26a5a", seed: 18 },
  ];
  farRow.forEach((h) => drawHouse(p, h));

  // Mittlere Reihe mit Lücken (Gasse 1 bleibt frei, Gasse 2 rechts)
  const midRow = [
    { x: -6, baseY: 160, w: 30, h: 36, wall: "#efd9ad", roof: "#8f5f6a", seed: 21, steep: true, timber: true, awning: true },
    { x: 28, baseY: 156, w: 24, h: 30, wall: "#e6c8a6", roof: "#6f6a8e", seed: 22, chimney: true },
    { x: 68, baseY: 160, w: 30, h: 34, wall: "#f3e2c0", roof: "#9a5f52", seed: 23, steep: true, timber: true },
    { x: 102, baseY: 158, w: 26, h: 32, wall: "#dfe8cf", roof: "#7c6f92", seed: 24 },
    { x: 132, baseY: 160, w: 32, h: 36, wall: "#eed7b2", roof: "#8f5f6a", seed: 25, steep: true, awning: "#6f9c8a" },
    { x: 168, baseY: 156, w: 26, h: 32, wall: "#e9d2b8", roof: "#6f6a8e", seed: 26, timber: true },
  ];
  midRow.forEach((h) => drawHouse(p, h));

  // Große Birken vor/hinter den mittleren Häusern (Vordergrund links, nicht zu viele)
  for (const [x, base, h, seed] of [[4, 178, 82, 31], [30, 168, 62, 32]]) {
    const t = makeCityBirch(h, seed);
    p.blit(t, Math.round(x - t.w / 2), base - t.h + 2);
  }
  // Niedrige Hecke am Fuß der Viertel (kantig)
  const hedge1 = makeCityBush(26, 5); p.blit(hedge1, 34, 172 - hedge1.h + 2);
  const hedge2 = makeCityBush(22, 7); p.blit(hedge2, 164, 172 - hedge2.h + 2);
}

function drawDistrictRight(p, rng) {
  // Gassen (Schneepisten) rechts: zwei Durchfahrten
  const lane = (xTop, xBot, yTop, yBot) => {
    for (let y = yTop; y <= yBot; y++) {
      const f = (y - yTop) / (yBot - yTop);
      const xa = Math.round(xTop[0] + (xBot[0] - xTop[0]) * f);
      const xb = Math.round(xTop[1] + (xBot[1] - xTop[1]) * f);
      for (let x = xa; x <= xb; x++) {
        let col = "#d6e2ea";
        if (x === xa || x === xb) col = "#b6c7d2";
        else if ((x + y) % 5 === 0) col = "#e9f1f6";
        else if (Math.abs(x - (xa + xb) / 2) < 1.2) col = "#c3d2dc";
        p.set(x, y, C(col));
      }
    }
  };
  lane([398, 406], [386, 420], 126, 150);
  lane([552, 558], [540, 574], 128, 170);

  // Schneebäume als Gruppe rechts: hohe Bäume HINTER den Häusern (Krone schaut über die Dächer)
  const treeSpecs = [
    [388, 142, 64, 41], [424, 138, 82, 42], [534, 138, 80, 43], [622, 138, 84, 45],
  ];
  for (const [x, base, h, seed] of treeSpecs) {
    const t = makeCitySnowTree(h, seed);
    p.blit(t, Math.round(x - t.w / 2), base - t.h + 2);
  }

  const farRow = [
    { x: 350, baseY: 138, w: 22, h: 26, wall: "#e8d6b4", roof: "#9a6a72", seed: 51, steep: true },
    { x: 376, baseY: 136, w: 18, h: 22, wall: "#d9c2a8", roof: "#7c6f92", seed: 52 },
    { x: 410, baseY: 138, w: 26, h: 30, wall: "#f0dcae", roof: "#a65a4a", seed: 53, steep: true, timber: true },
    { x: 440, baseY: 136, w: 22, h: 26, wall: "#d5e2c6", roof: "#8a6f7a", seed: 54 },
    { x: 466, baseY: 138, w: 26, h: 30, wall: "#eed7b2", roof: "#6f6a8e", seed: 55, steep: true },
    { x: 494, baseY: 136, w: 22, h: 26, wall: "#e6c8a6", roof: "#9a6a72", seed: 56 },
    { x: 518, baseY: 138, w: 26, h: 30, wall: "#f2e0bc", roof: "#a26a5a", seed: 57, timber: true },
    { x: 562, baseY: 136, w: 22, h: 28, wall: "#e2c7b0", roof: "#7c6f92", seed: 58 },
    { x: 586, baseY: 138, w: 26, h: 32, wall: "#e8d6b0", roof: "#8f5f6a", seed: 59, steep: true },
    { x: 614, baseY: 136, w: 20, h: 26, wall: "#d9e2c8", roof: "#6f6a8e", seed: 60 },
    { x: 630, baseY: 140, w: 18, h: 24, wall: "#ecd4ae", roof: "#a26a5a", seed: 61 },
  ];
  farRow.forEach((h) => drawHouse(p, h));

  // Mittlere/nähere Reihe rechts (hinter Laden & Arena, rechts sichtbar)
  const nearRow = [
    { x: 502, baseY: 160, w: 28, h: 34, wall: "#efd9ad", roof: "#7c6f92", seed: 71, steep: true },
    { x: 576, baseY: 164, w: 28, h: 36, wall: "#f3e2c0", roof: "#8f5f6a", seed: 72, steep: true, timber: true },
    { x: 606, baseY: 170, w: 26, h: 38, wall: "#e8c9b0", roof: "#6f6a8e", seed: 73, awning: true },
    { x: 628, baseY: 164, w: 20, h: 32, wall: "#ead8b8", roof: "#a65a4a", seed: 74, hip: true },
  ];
  nearRow.forEach((h) => drawHouse(p, h));

  // Ein großer Schneebaum im Vordergrund rechts (neben dem Laden, nicht in der Gasse)
  for (const [x, base, h, seed] of [[631, 194, 66, 82]]) {
    const t = makeCitySnowTree(h, seed);
    p.blit(t, Math.round(x - t.w / 2), base - t.h + 2);
  }
  // Hecken
  const h3 = makeCityBush(24, 9); p.blit(h3, 580, 178 - h3.h + 2);
  const h4 = makeCityBush(20, 11); p.blit(h4, 616, 204 - h4.h + 2);
}

// ---------- Bäume rund um den See: NUR Tannen + kantige Büsche ----------
function drawLakeTrees(p, front) {
  if (!front) {
    // große Tannen links/rechts hinter dem See (Füße hinter der Schneebank)
    for (const [x, base, h, seed] of [[204, 128, 66, 1], [226, 118, 38, 2], [344, 116, 36, 3], [372, 128, 62, 4]]) {
      const t = makeCityPine(h, seed);
      p.blit(t, Math.round(x - t.w / 2), base - t.h + 2);
    }
    return;
  }
  // ein paar kleine Tannen & kantige Büsche am Uferrand (nicht zu viele)
  for (const [x, base, h, seed] of [[212, 131, 24, 6], [356, 131, 24, 7]]) {
    const t = makeCityPine(h, seed);
    p.blit(t, Math.round(x - t.w / 2), base - t.h + 2);
  }
  const bushA = makeCityBush(15, 21); p.blit(bushA, 222 - 8, 132 - bushA.h + 2);
  const bushB = makeCityBush(14, 22); p.blit(bushB, 346 - 7, 131 - bushB.h + 2);
}


// ---------- Outline-Sprites (Hover-Umrandung) & Gebäude auf Ebenen ----------
function registerOutline(id, layer) {
  const op = (x, y) => x >= 0 && y >= 0 && x < W && y < H && layer.d[(y * W + x) * 4 + 3] >= 200;
  let bx0 = W, by0 = H, bx1 = -1, by1 = -1;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (op(x, y)) { if (x < bx0) bx0 = x; if (x > bx1) bx1 = x; if (y < by0) by0 = y; if (y > by1) by1 = y; }
  if (bx1 < 0) return;
  const ring = new Uint8Array(W * H), glow = new Uint8Array(W * H);
  for (let y = Math.max(0, by0 - 2); y <= Math.min(H - 1, by1 + 2); y++) {
    for (let x = Math.max(0, bx0 - 2); x <= Math.min(W - 1, bx1 + 2); x++) {
      if (op(x, y)) continue;
      let near = false;
      for (let dy = -1; dy <= 1 && !near; dy++) for (let dx = -1; dx <= 1; dx++) {
        if (!dx && !dy) continue;
        if (op(x + dx, y + dy)) { near = true; break; }
      }
      if (near) ring[y * W + x] = 1;
    }
  }
  for (let y = Math.max(0, by0 - 1); y <= Math.min(H - 1, by1 + 1); y++) {
    for (let x = Math.max(0, bx0 - 1); x <= Math.min(W - 1, bx1 + 1); x++) {
      if (op(x, y) || ring[y * W + x]) continue;
      let near = false;
      for (let dy = -1; dy <= 1 && !near; dy++) for (let dx = -1; dx <= 1; dx++) {
        if (!dx && !dy) continue;
        const xx = x + dx, yy = y + dy;
        if (xx >= 0 && yy >= 0 && xx < W && yy < H && ring[yy * W + xx]) { near = true; break; }
      }
      if (near) glow[y * W + x] = 1;
    }
  }
  const x0 = Math.max(0, bx0 - 2), y0 = Math.max(0, by0 - 2);
  const x1 = Math.min(W - 1, bx1 + 2), y1 = Math.min(H - 1, by1 + 2);
  const px = new Px(x1 - x0 + 1, y1 - y0 + 1);
  for (let y = y0; y <= y1; y++) {
    for (let x = x0; x <= x1; x++) {
      const i = y * W + x;
      if (ring[i]) px.set(x - x0, y - y0, [255, 255, 255, 255]);
      else if (glow[i]) px.set(x - x0, y - y0, [255, 255, 255, 110]);
    }
  }
  CITY_OUTLINES[id] = { px, x: x0, y: y0 };
}

function placeBuilding(main, layer, baseY, id) {
  registerOutline(id, layer);
  main.tag = baseY;
  main.blit(layer, 0, 0);
  main.tag = 0;
}

// ---------- Rathaus (Sandstein, Arkaden, hoher Uhrturm, eine Fahne zur Laufzeit) ----------
function buildTownHall() {
  const L = new Px(W, H);
  const r = (x, y, w, h, c) => L.rect(x, y, w, h, C(c));
  const e = (cx, cy, rx, ry, c, a) => L.ellipse(cx, cy, rx, ry, C(c, a === undefined ? 255 : a));
  const s = (x, y, c) => L.set(x, y, C(c));
  // Treppe (5 Stufen, nach unten breiter)
  for (let k = 0; k < 5; k++) {
    const y = 236 + k * 4, x0 = 80 - k * 6, x1 = 168 + k * 6, w = x1 - x0;
    r(x0, y, w, 4, k % 2 ? "#c8ae83" : "#d6bd92");
    r(x0, y, w, 1, k % 2 ? "#e3cda4" : "#f0dcb4");
    r(x0, y + 3, w, 1, "#8f7454");
    r(x0, y, 1, 4, "#e8d2a8"); r(x1 - 1, y, 1, 4, "#a58860");
    for (let jx = x0 + 10; jx < x1 - 8; jx += 17 + k * 2) r(jx, y + 1, 1, 2, "#b59a70");
    for (let sx = x0 + 3; sx < x1 - 5; sx += 13 + k * 3) r(sx, y, 4 + (k % 2) * 2, 1, "#f7fbfd");
    if (k >= 3) { r(x0 + 2, y + 2, 9, 1, "#ffffff"); r(x1 - 15, y + 2, 7, 1, "#ffffff"); }
  }
  // Treppenwangen mit Schnee
  for (const side of [-1, 1]) {
    for (let k = 0; k < 4; k++) {
      const bx = side < 0 ? 76 - k * 6 : 168 + k * 6;
      r(bx, 234 + k * 4, 4, 6, "#c9b185"); r(bx, 234 + k * 4, 4, 1, "#f0dcb4"); r(bx, 239 + k * 4, 4, 1, "#8f7454");
      if (k === 3) {
        r(bx - 3, 246, 10, 8, "#d2b98a"); r(bx - 3, 246, 10, 2, "#f0dcb4"); r(bx - 3, 253, 10, 1, "#8f7454");
        e(bx + 2, 246, 7, 2.6, "#f7fbfd"); e(bx + 2, 245, 4.4, 1.5, "#ffffff");
      }
    }
  }
  // Hauptkörper
  r(58, 152, 134, 84, "#dfc99d");
  for (let yy = 156; yy < 230; yy += 7) {
    r(58, yy, 134, 1, "#d2b98a");
    for (let xx = 64 + (((yy - 156) / 7) % 2 ? 6 : 0); xx < 190; xx += 14) { s(xx, yy + 1, "#b99c6e"); s(xx, yy + 2, "#b99c6e"); s(xx, yy + 3, "#b99c6e"); }
  }
  r(58, 152, 5, 84, "#f2e2bf"); r(60, 152, 2, 84, "#f8ebcd");
  r(183, 152, 9, 84, "#b99c6e"); r(188, 152, 4, 84, "#96795a");
  // Sockelzone
  r(58, 228, 134, 8, "#c9ad7c"); r(58, 228, 134, 2, "#ecd8b0"); r(58, 232, 134, 1, "#96795a"); r(58, 234, 134, 2, "#96795a");
  // Eckpilaster
  for (const px of [56, 186]) {
    r(px, 150, 8, 86, "#d9c193"); r(px, 150, 2, 86, "#f4e6c6"); r(px + 6, 150, 2, 86, "#b0905f"); r(px + 4, 150, 1, 86, "#c2a878");
    for (let yy = 160; yy < 230; yy += 10) r(px, yy, 8, 1, "#b99c6e");
    r(px - 2, 148, 12, 4, "#f0dcb4"); r(px - 2, 151, 12, 1, "#a58860");
    r(px - 1, 228, 10, 4, "#e6d0a4"); r(px - 1, 231, 10, 1, "#96795a");
  }
  // Hauptgesims
  r(52, 142, 146, 8, "#ecd8b0"); r(52, 142, 146, 2, "#fbf0d4"); r(52, 147, 146, 2, "#b2925f"); r(52, 149, 146, 1, "#7a6148");
  for (let x = 56; x < 194; x += 4) r(x, 145, 2, 2, "#d9c193");
  // Bogenfenster
  const archWin = (wx, wy, ww, wh, withShutter) => {
    r(wx - 3, wy + 2, ww + 6, wh + 2, "#b99c6e"); e(wx + ww / 2, wy + 4, ww / 2 + 3, 4.4, "#b99c6e");
    r(wx - 2, wy + 3, ww + 4, wh, "#f2e2bf"); e(wx + ww / 2, wy + 5, ww / 2 + 2, 3.6, "#f2e2bf");
    r(wx, wy + 6, ww, wh - 5, "#6d99ae"); e(wx + ww / 2, wy + 6, ww / 2, 3.2, "#6d99ae");
    r(wx, wy + 6, ww, 2, "#4f7689");
    r(wx + 1, wy + 9, ww - 4, 2, "#9bc7d8"); r(wx + 1, wy + 12, 2, 4, "#b9dcea");
    r(wx + ww - 4, wy + wh - 5, 2, 3, "#ffe2a0");
    r(wx + Math.floor(ww / 2), wy + 4, 1, wh - 3, "#f2e2bf");
    r(wx, wy + 6 + Math.floor((wh - 6) / 2), ww, 1, "#f2e2bf");
    r(wx - 4, wy + wh + 2, ww + 8, 2, "#e6d0a4"); r(wx - 4, wy + wh + 3, ww + 8, 1, "#96795a");
    r(wx - 3, wy + wh + 1, Math.ceil((ww + 6) * 0.55), 1, "#f7fbfd"); r(wx + 1, wy + wh, 4, 1, "#ffffff");
    if (withShutter) {
      for (const sx of [wx - 8, wx + ww + 2]) {
        r(sx, wy + 6, 6, wh - 5, "#5f7d55"); r(sx, wy + 6, 6, 1, "#83a577"); r(sx + 4, wy + 6, 2, wh - 5, "#4a6543");
        for (let sy = wy + 9; sy < wy + wh - 2; sy += 4) r(sx + 1, sy, 4, 1, "#4a6543");
      }
    }
  };
  archWin(76, 160, 14, 20, true);
  archWin(117, 158, 14, 22, false);
  archWin(158, 160, 14, 20, true);
  archWin(70, 198, 12, 24, true);
  archWin(166, 198, 12, 24, true);
  // Portalrahmen
  e(124, 200, 21, 16, "#b99c6e"); r(103, 200, 42, 36, "#b99c6e");
  e(124, 201, 17.4, 13, "#f0dcb4"); r(107, 201, 34, 35, "#f0dcb4");
  e(124, 200, 20, 15.4, "#8f7454");
  for (let a = 0; a < 11; a++) {
    const ang = Math.PI + (a / 10) * Math.PI;
    const bx = Math.round(124 + Math.cos(ang) * 18.4), by = Math.round(200 + Math.sin(ang) * 14.2);
    s(bx, by, a % 2 ? "#fbf0d4" : "#c9ad7c"); s(bx - 1, by, a % 2 ? "#ecd8b0" : "#b99c6e");
  }
  // Schlussstein
  r(121, 183, 6, 6, "#e3b341"); r(121, 183, 6, 1, "#ffe38a"); r(122, 187, 4, 2, "#b98a2e"); s(123, 185, "#fff3c4");
  // Türöffnung dunkel + geschlossene Holzflügel
  e(124, 200, 14, 12, "#1c1310"); r(110, 200, 28, 36, "#1c1310");
  for (let y = 188; y <= 235; y++) {
    for (let x = 110; x <= 137; x++) {
      const inArch = y >= 200 || ((x + 0.5 - 124) / 13.4) ** 2 + ((y + 0.5 - 200) / 11.6) ** 2 <= 1;
      if (!inArch) continue;
      const leafX = x - 110;
      const seam = leafX === 13 || leafX === 14;
      let col;
      if (seam || leafX === 0 || leafX === 27) col = "#3a2416";
      else {
        const side = leafX < 13 ? 0 : 1;
        col = side === 0 ? "#b07b4e" : "#a5713f";
        if (leafX === 4 || leafX === 9 || leafX === 17 || leafX === 21) col = "#8a5c38";
        if (leafX === 1) col = "#d09c6e";
        if (leafX === 26) col = "#7a4c2e";
        if (y < 200) col = side === 0 ? "#b9835a" : "#aa7648";
      }
      s(x, y, col);
    }
  }
  // Beschläge & Ringgriffe
  for (const hy of [204, 214, 226]) { r(111, hy, 11, 2, "#3a2f28"); r(126, hy, 11, 2, "#3a2f28"); s(112, hy, "#6a5a4a"); s(127, hy, "#6a5a4a"); }
  e(121, 211, 2.2, 2.2, "#e3b341"); e(121, 211, 1, 1, "#3a2a1c");
  e(127, 211, 2.2, 2.2, "#e3b341"); e(127, 211, 1, 1, "#3a2a1c");
  // Kranz
  e(117, 208, 3.6, 4.2, "#3f6a32"); e(117, 208, 2.2, 2.6, "#b07b4e"); s(115, 206, "#7fae5c"); s(119, 210, "#7fae5c"); s(117, 212, "#d9573f"); s(116, 209, "#d9573f");
  // Steinbänke neben dem Portal
  for (const bx of [62, 172]) {
    r(bx, 220, 14, 4, "#e6d0a4"); r(bx, 220, 14, 1, "#fbf0d4"); r(bx, 224, 14, 1, "#96795a");
    r(bx + 1, 218, 8, 2, "#f7fbfd"); r(bx + 3, 217, 4, 1, "#ffffff");
  }
  // Wandleuchten
  for (const lx of [99, 149]) {
    r(lx - 1, 202, 2, 5, "#3a2f28"); r(lx - 3, 207, 6, 7, "#3a2f28"); r(lx - 2, 208, 4, 5, "#ffd978"); r(lx - 1, 209, 2, 2, "#fff6cf");
    r(lx - 4, 206, 8, 2, "#5a4a3c"); r(lx - 4, 206, 8, 1, "#8a7a68"); s(lx - 1, 205, "#f4fafd");
  }
  // Wappen über dem Portal
  r(116, 170, 16, 10, "#b99c6e"); r(118, 172, 12, 6, "#c2483d"); r(118, 172, 12, 1, "#e07868");
  r(123, 173, 2, 4, "#f2e2bf"); r(121, 175, 6, 2, "#f2e2bf"); e(124, 173, 1.4, 1.4, "#f2e2bf");
  // Schieferdach
  for (let k = 0; k < 38; k++) {
    const y = 112 + k;
    const half = Math.round(26 + 44 * (k / 37));
    for (let x = 124 - half; x <= 124 + half; x++) {
      let col = "#5c5c86";
      const rel = (x - 124) / Math.max(1, half);
      if (k % 4 === 0) col = "#4d4d76"; else if (k % 4 === 2) col = "#6a6a98";
      if ((x + (k >> 2) * 3) % 6 === 0) col = "#454568";
      if (rel < -0.45 && k % 3 !== 0) col = mixHex(col, "#aab0d0", 0.25);
      if (k < 3) col = k === 0 ? "#ffffff" : k === 1 ? "#f2f8fc" : "#dbe9f2";
      else if (rel < -0.55 && ((x + k) % 5 < 2)) col = "#eef6fb";
      else if (k === 37 && ((x + 1) % 4 !== 0)) col = "#f7fbfd";
      else if (k > 4 && k < 34 && ((x * 7 + k * 13) % 23 === 0)) col = "#f7fbfd";
      L.set(x, y, C(col));
    }
  }
  // Dachgauben
  for (const dx of [78, 170]) {
    const dy = 128;
    r(dx - 7, dy + 4, 14, 12, "#e6d0a4"); r(dx - 7, dy + 4, 2, 12, "#fbf0d4"); r(dx + 5, dy + 4, 2, 12, "#b99c6e");
    r(dx - 3, dy + 8, 6, 6, "#5c5c86"); r(dx - 2, dy + 9, 4, 4, "#ffd978"); r(dx, dy + 9, 1, 4, "#8a6a44"); r(dx - 2, dy + 11, 4, 1, "#8a6a44");
    for (let k = 0; k < 5; k++) { const half = 5 + Math.round(k * 1.5); r(dx - half, dy - 1 + k, half * 2, 1, k < 2 ? "#f4fafd" : k % 2 ? "#4d4d76" : "#5c5c86"); }
    r(dx - 5, dy - 2, 6, 1, "#ffffff");
  }
  // Uhrturm
  r(104, 94, 40, 58, "#e2cc9e"); r(104, 94, 4, 58, "#f6e7c4"); r(138, 94, 6, 58, "#b5966a");
  for (let yy = 100; yy < 150; yy += 8) { r(104, yy, 40, 1, "#c9ac7d"); for (let xx = 110 + ((((yy - 100) / 8) % 2) ? 5 : 0); xx < 140; xx += 10) r(xx, yy + 1, 1, 6, "#c9ac7d"); }
  for (const px of [102, 140]) { r(px, 92, 5, 60, "#d9c193"); r(px, 92, 2, 60, "#f6e7c4"); r(px + 3, 92, 2, 60, "#b5966a"); }
  r(98, 90, 52, 5, "#ecd8b0"); r(98, 90, 52, 2, "#fbf0d4"); r(98, 94, 52, 1, "#8f7454");
  for (let x = 100; x < 148; x += 4) r(x, 92, 2, 2, "#d9c193");
  // Uhrzifferblatt (Zeiger zeichnet die Laufzeit)
  e(124, 116, 11.6, 11.6, "#3a2a1c"); e(124, 116, 10.4, 10.4, "#b99c6e"); e(124, 116, 9.4, 9.4, "#fff6e0"); e(124, 116, 8.2, 8.2, "#fffbf0");
  for (let a = 0; a < 12; a++) {
    const ang = (a / 12) * Math.PI * 2;
    const big = a % 3 === 0;
    const rx = 124 + Math.sin(ang) * 6.9, ry = 116 - Math.cos(ang) * 6.9;
    if (big) r(Math.round(rx) - 1, Math.round(ry) - 1, 2, 2, "#4a3a2a");
    else s(Math.round(rx), Math.round(ry), "#6b5334");
  }
  e(124, 116, 1.7, 1.7, "#c9973f"); s(123, 115, "#ffe9a8");
  // Turmspitze
  for (let k = 0; k < 34; k++) {
    const y = 60 + k;
    const half = Math.round(1 + (k / 33) * 22);
    for (let x = 124 - half; x <= 124 + half; x++) {
      let col = k % 4 === 0 ? "#4d4d76" : k % 4 === 2 ? "#6a6a98" : "#5c5c86";
      if ((x + k) % 5 === 0) col = "#454568";
      if (x < 124 - half * 0.2 && (x + k) % 3 === 0) col = "#dbe9f2";
      if (k < 3) col = "#ffffff";
      if (k === 33) col = "#3a3a5c";
      L.set(x, y, C(col));
    }
  }
  // Kugel + Mast (Fahne weht zur Laufzeit)
  e(124, 59, 2.4, 2.4, "#e3b341"); s(123, 58, "#fff3c4"); s(125, 60, "#b98a2e");
  r(123, 40, 2, 19, "#4a3a2c"); r(123, 40, 1, 19, "#8a7458");
  e(124, 39, 1.6, 1.6, "#e3b341");
  return L;
}

// ---------- Arena: Corrida-Colosseum (Dressrosa) im Pixel-Stil ----------
function buildArena() {
  const L = new Px(W, H);
  const r = (x, y, w, h, c) => L.rect(x, y, w, h, C(c));
  const e = (cx, cy, rx, ry, c, a) => L.ellipse(cx, cy, rx, ry, C(c, a === undefined ? 255 : a));
  const s = (x, y, c) => L.set(x, y, C(c));
  const cx = 430;
  const arng = mulberry32(4242);
  // Offener oberer Ring mit Zuschauerrängen
  e(cx, 150, 69, 17, "#4a3524");
  e(cx, 150, 67.6, 16, "#e8d6a8");
  e(cx, 149.6, 63, 14.2, "#c7a874");
  e(cx, 148.4, 60.5, 12.6, "#6b5142");
  e(cx, 148.2, 58, 11.6, "#b44a2e"); e(cx, 148.2, 57.4, 11.0, "#c95a3a");
  e(cx, 147.4, 52, 9.6, "#c7a874");
  e(cx, 147.0, 50.5, 8.8, "#8a6a44");
  e(cx, 146.6, 46.5, 7.8, "#d9c191");
  e(cx, 146.2, 40, 6.4, "#8a6a44");
  e(cx, 145.8, 31, 4.6, "#3f8f8a"); e(cx, 145.6, 27, 3.6, "#e8d6a8"); e(cx, 145.4, 21, 2.6, "#dcbf8a");
  // Zuschauer auf den Rängen (bunte Pixel)
  const crowdCols = ["#fff3cf", "#c2483d", "#4f86d9", "#f2cf5b", "#5f8a4c", "#f4a0b3", "#8a5a38", "#ffffff"];
  for (let i = 0; i < 110; i++) {
    const a = Math.PI + arng() * Math.PI * 2;
    const ring = [0.8, 0.68, 0.56, 0.44][Math.floor(arng() * 4)];
    const px = Math.round(cx + Math.cos(a) * 56 * ring);
    const py = Math.round(147 + Math.sin(a) * 10.2 * ring);
    if (py > 152) continue;
    s(px, py, crowdCols[Math.floor(arng() * crowdCols.length)]);
    if (arng() < 0.35) s(px + 1, py, crowdCols[Math.floor(arng() * crowdCols.length)]);
  }
  // Schnee auf dem oberen Rand
  for (let x = cx - 66; x <= cx + 66; x++) {
    const t = (x - cx) / 68;
    if (Math.abs(t) >= 0.98) continue;
    const yTop = Math.round(150 - Math.sqrt(1 - t * t) * 16);
    if ((x + 1) % 5 !== 0) { s(x, yTop, "#ffffff"); s(x, yTop + 1, "#e6f1f8"); }
    if ((x + 3) % 9 === 0) s(x, yTop - 1, "#ffffff");
  }
  // Vordere Mauer (Drum)
  for (let y = 153; y <= 230; y++) {
    const half = 69 + Math.round(((y - 153) / 77) * 4);
    for (let x = cx - half; x <= cx + half; x++) {
      const rel = (x - cx) / half;
      let col = "#d9c191";
      if (rel < -0.72) col = "#f0e0b6"; else if (rel < -0.5) col = "#e8d6a8";
      else if (rel < 0.5) col = "#d9c191"; else if (rel < 0.78) col = "#c7a874"; else col = "#a9885c";
      const row = Math.floor((y - 153) / 5);
      if ((y - 153) % 5 === 4) col = mixHex(col, "#5a4330", 0.26);
      if ((x + (row % 2) * 7) % 14 === 0) col = mixHex(col, "#5a4330", 0.2);
      L.set(x, y, C(col));
    }
  }
  // Terrakotta-Fries mit Goldpunkten
  r(cx - 69, 153, 138, 6, "#b44a2e"); r(cx - 69, 153, 138, 1, "#d97a5a"); r(cx - 69, 158, 138, 1, "#8a3420");
  for (let x = cx - 66; x <= cx + 64; x += 8) { r(x, 155, 4, 2, "#e3b341"); s(x + 1, 155, "#fff0c0"); }
  // Gesims
  r(cx - 71, 159, 142, 4, "#f0e0b6"); r(cx - 71, 159, 142, 1, "#fff6dd"); r(cx - 71, 162, 142, 2, "#8a6a44");
  for (let x = cx - 68; x <= cx + 66; x += 6) r(x, 161, 3, 2, "#c7a874");
  // 2. Arkadenreihe
  const bays = 7, wallHalf = 70, bayW = (wallHalf * 2 - 6) / bays;
  for (let b = 0; b < bays; b++) {
    const bx = cx - wallHalf + 3 + b * bayW;
    const ax = Math.round(bx + bayW / 2);
    const aw = b === 3 ? 11 : 9;
    e(ax, 170, aw / 2 + 2.4, 5.4, "#8a6a44"); r(ax - Math.round(aw / 2 + 2.4), 170, aw + 5, 14, "#8a6a44");
    e(ax, 170, aw / 2 + 1.4, 4.4, "#f0e0b6"); r(ax - Math.round(aw / 2 + 1.4), 170, aw + 3, 13, "#f0e0b6");
    e(ax, 171, aw / 2, 4, "#3a2a22"); r(ax - Math.floor(aw / 2), 171, aw, 12, "#3a2a22");
    if (b % 2 === 0) { r(ax - 2, 176, 4, 5, "#ffe2a0"); s(ax - 1, 177, "#fff6cf"); r(ax - 2, 180, 4, 1, "#b9823e"); }
    else { e(ax, 175, 2.4, 2.4, "#6b4a33"); s(ax - 1, 174, "#a8c0cf"); s(ax + 1, 175, "#a8c0cf"); }
    s(ax, 164, "#f0e0b6"); s(ax, 165, "#e3b341");
    r(ax - Math.round(aw / 2 + 2), 182, aw + 4, 2, "#e8d6a8"); r(ax - Math.round(aw / 2 + 2), 183, aw + 4, 1, "#a9885c");
    s(ax - 2, 182, "#ffffff"); s(ax + 1, 182, "#f4fafd");
  }
  // Pilaster / Halbsäulen
  for (let b = 0; b <= bays; b++) {
    const px = Math.round(cx - wallHalf + 2 + b * bayW) - 3;
    r(px, 164, 5, 22, "#ecdab0"); r(px, 164, 2, 22, "#fbf0d4"); r(px + 3, 164, 2, 22, "#b9996a");
    r(px - 1, 163, 7, 3, "#f6e8c6"); r(px - 1, 165, 7, 1, "#a9885c"); r(px - 1, 184, 7, 2, "#c7a874");
    s(px + 2, 162, "#e3b341");
  }
  // Hauptgesims
  r(cx - 72, 186, 144, 4, "#f0e0b6"); r(cx - 72, 186, 144, 1, "#fff6dd"); r(cx - 72, 189, 144, 2, "#8a6a44");
  for (let x = cx - 69; x <= cx + 67; x += 6) { r(x, 188, 3, 1, "#b9996a"); if ((x / 6) % 3 === 0) r(x + 1, 189, 3, 1, "#f0e0b6"); }
  // Erdgeschoss: Seitenbögen
  for (const ax of [379, 399, 461, 481]) {
    e(ax, 201, 8, 6, "#8a6a44"); r(ax - 8, 201, 16, 27, "#8a6a44");
    e(ax, 201, 6.6, 4.8, "#f0e0b6"); r(ax - 7, 201, 14, 26, "#f0e0b6");
    e(ax, 202, 5.2, 3.8, "#3a2a22"); r(ax - 5, 202, 10, 23, "#3a2a22");
    e(ax, 224, 4.6, 2.6, "#c9863f", 130); e(ax, 225, 2.6, 1.4, "#f2c45f", 160);
    s(ax, 195, "#e3b341"); s(ax - 1, 197, "#fbf0d4");
    r(ax - 8, 228, 16, 2, "#e8d6a8"); r(ax - 8, 230, 16, 1, "#8a6a44");
  }
  // Mittelpfeiler
  for (const px of [407, 447]) {
    r(px, 192, 7, 38, "#ecdab0"); r(px, 192, 2, 38, "#fbf0d4"); r(px + 5, 192, 2, 38, "#b9996a");
    r(px - 1, 191, 9, 4, "#f6e8c6"); r(px - 1, 194, 9, 1, "#a9885c"); r(px - 1, 227, 9, 3, "#c7a874"); s(px + 3, 190, "#e3b341");
  }
  // Großer Bogeneingang mit Rahmen
  e(cx, 200, 20, 16, "#6b5142"); r(cx - 20, 200, 40, 32, "#6b5142");
  e(cx, 200, 18.6, 14.6, "#c7a874"); r(cx - 18, 201, 36, 30, "#c7a874");
  for (let a = 0; a < 12; a++) {
    const ang = Math.PI + (a / 11) * Math.PI;
    const bx = Math.round(cx + Math.cos(ang) * 16.4), by = Math.round(200 + Math.sin(ang) * 12.6);
    s(bx, by, a % 2 ? "#fbf0d4" : "#d9c191"); s(bx - 1, by, a % 2 ? "#e8d6a8" : "#b9996a");
  }
  r(cx - 3, 182, 6, 6, "#e3b341"); r(cx - 3, 182, 6, 1, "#ffe38a"); r(cx - 2, 186, 4, 2, "#b98a2e"); s(cx - 1, 184, "#fff3c4");
  // Dunkles Inneres mit warmem Licht
  e(cx, 200, 15, 12, "#1f1512"); r(cx - 15, 200, 30, 32, "#1f1512");
  e(cx - 4, 213, 10, 14, "#3a2418", 190);
  e(cx, 228, 11, 5, "#c9863f", 130); e(cx, 229, 7, 3, "#f2c45f", 160); e(cx, 231, 4, 1.6, "#ffe9a8", 180);
  r(cx - 13, 230, 26, 2, "#b9996a"); r(cx - 13, 230, 26, 1, "#e8d6a8");
  // Geschlossenes Fallgitter (Laufzeit öffnet den Eingang bei Hover)
  const inGate = (x, y) => (y >= 200 ? Math.abs(x - cx) <= 14.5 : (((x - cx) / 14.6) ** 2 + ((y - 200) / 11.6) ** 2) <= 1);
  for (let bx = cx - 12; bx <= cx + 13; bx += 5) {
    for (let y = 189; y <= 231; y++) {
      if (!inGate(bx, y) && !inGate(bx + 1, y)) continue;
      if (y === 231) { s(bx, y, "#26242a"); s(bx + 1, y, "#26242a"); continue; }
      s(bx, y, "#3a3840"); s(bx + 1, y, "#6a6772");
    }
  }
  for (const hy of [197, 206, 215, 224]) {
    for (let x = cx - 15; x <= cx + 15; x++) {
      if (!inGate(x, hy) || !inGate(x, hy + 1)) continue;
      if (hy > 189) { s(x, hy, "#38363e"); s(x, hy + 1, "#63606b"); }
    }
  }
  // Banner an den Mittelpfeilern (Rot/Gold)
  for (const bx of [409, 452]) {
    r(bx - 3, 196, 6, 21, "#7a1f1a"); r(bx - 3, 196, 2, 21, "#c0392b"); r(bx + 1, 196, 2, 21, "#8a251e");
    r(bx - 2, 198, 4, 2, "#e3b341"); r(bx - 2, 211, 4, 2, "#e3b341");
    e(bx, 205, 2, 2.2, "#e3b341"); s(bx, 205, "#7a1f1a");
    r(bx - 3, 217, 2, 2, "#c0392b"); r(bx + 1, 217, 2, 2, "#8a251e");
  }
  // Kleine Wimpelmaste auf dem Rand
  for (const [fx, fy] of [[394, 142], [466, 142]]) {
    r(fx, fy - 16, 2, 18, "#594231"); r(fx, fy - 16, 1, 18, "#8a6a4a"); e(fx + 1, fy - 17, 1.4, 1.4, "#e3b341");
    for (let k = 0; k < 8; k++) { const yy = fy - 15 + Math.floor(k * 0.55); r(fx + 2, yy, 9 - Math.floor(k * 0.7), 1, k < 2 ? "#e3b341" : k % 2 ? "#c0392b" : "#d9573f"); }
  }
  // Sockel / Stylobat
  r(cx - 75, 231, 150, 3, "#ecdab0"); r(cx - 75, 231, 150, 1, "#fff6dd"); r(cx - 75, 234, 150, 2, "#b9996a"); r(cx - 75, 235, 150, 1, "#6b5142");
  // Stufen zum Eingang
  for (let k = 0; k < 2; k++) {
    const w2 = 27 + k * 6;
    r(cx - w2, 236 + k * 2, w2 * 2, 2, k ? "#d9c191" : "#ecdab0"); r(cx - w2, 236 + k * 2, w2 * 2, 1, "#fff6dd"); r(cx - w2, 237 + k * 2, w2 * 2, 1, "#8a6a44");
    r(cx - w2 + 4, 236 + k * 2, 10, 1, "#ffffff"); r(cx + 8, 236 + k * 2, 8, 1, "#f4fafd");
  }
  // Schneehäufchen am Fuß
  e(cx - 62, 235, 11, 3.4, "#f4fafd"); e(cx - 64, 234, 6, 1.8, "#ffffff"); e(cx + 62, 235, 11, 3.4, "#f4fafd"); e(cx + 64, 234, 6, 1.8, "#ffffff");
  return L;
}

// ---------- Edelsteinladen (Laden) ----------
function buildShop() {
  const L = new Px(W, H);
  const r = (x, y, w, h, c) => L.rect(x, y, w, h, C(c));
  const e = (cx, cy, rx, ry, c, a) => L.ellipse(cx, cy, rx, ry, C(c, a === undefined ? 255 : a));
  const s = (x, y, c) => L.set(x, y, C(c));
  // Steinsockel
  r(503, 220, 76, 6, "#b8ad9b"); r(503, 220, 76, 2, "#e3dac9"); r(503, 224, 76, 2, "#7f7566");
  for (let x = 508; x < 576; x += 9) r(x, 222, 1, 3, "#9a9082");
  e(506, 225, 6, 2.2, "#f4fafd"); e(576, 225, 6, 2.2, "#f4fafd"); e(508, 224, 3, 1.2, "#ffffff");
  // Wand
  r(507, 178, 68, 43, "#ecd3a3");
  r(507, 178, 4, 43, "#f8e6c0"); r(571, 178, 4, 43, "#c9a874");
  for (let i = 0; i < 26; i++) { const px = 513 + ((i * 29) % 55), py = 181 + ((i * 17) % 36); s(px, py, i % 2 ? "#e0c28e" : "#f6e2b8"); }
  // Vorkragendes Obergeschoss (Jetty)
  r(504, 176, 74, 15, "#f0d8aa"); r(504, 176, 74, 2, "#fbecc8"); r(504, 189, 74, 2, "#b48e5c"); r(504, 190, 74, 1, "#8a6a44");
  r(505, 178, 3, 11, "#fbecc8"); r(574, 178, 3, 11, "#c9a874");
  // Fachwerk
  for (const [bx, bw] of [[505, 4], [574, 4]]) { r(bx, 176, bw, 44, "#7a4c2e"); r(bx, 176, 1, 44, "#a5713f"); r(bx + bw - 1, 176, 1, 44, "#5f3a22"); }
  r(507, 190, 66, 3, "#7a4c2e"); r(507, 190, 66, 1, "#96653f");
  r(507, 216, 66, 3, "#7a4c2e"); r(507, 216, 66, 1, "#96653f");
  L.line(511, 193, 520, 216, C("#7a4c2e"), 1); L.line(571, 193, 562, 216, C("#7a4c2e"), 1);
  // Schaufenster mit tiefer Laibung
  r(511, 194, 37, 22, "#3f2a1c"); r(512, 195, 35, 20, "#7a5434");
  r(514, 197, 31, 16, "#33556f"); r(514, 197, 31, 2, "#27435a");
  for (const [gx, gy, gl] of [[520, 203, 5], [529, 205, 6], [538, 201, 4]]) L.line(gx, gy, gx + gl * 0.6, gy - gl * 0.8, C("#7fb2cc", 190), 1);
  e(530, 199, 9, 2, "#ffe6a8", 120); r(529, 197, 2, 2, "#f2cf5b"); r(529, 195, 2, 2, "#3a2f28");
  r(515, 208, 29, 2, "#d9c7a3"); r(515, 210, 29, 1, "#8a5c38");
  const gem = (gx, gy, col, hi, lo) => {
    r(gx - 1, gy - 3, 3, 1, hi); r(gx - 2, gy - 2, 5, 2, col); r(gx - 2, gy, 5, 1, lo); s(gx - 1, gy - 2, "#ffffff"); s(gx + 1, gy, lo); s(gx, gy + 1, lo);
  };
  gem(521, 205, "#e0574d", "#f89086", "#9e2f38");
  gem(530, 204, "#4f86d9", "#8fbcff", "#2c4f9c");
  gem(539, 205, "#3fb26b", "#80e0a0", "#1f7048");
  s(524, 201, "#fff6cf"); s(534, 200, "#fff6cf"); s(543, 203, "#ffffff");
  // Fenstersims mit Schnee
  r(509, 213, 41, 3, "#8a5c38"); r(509, 213, 41, 1, "#c99662");
  r(510, 212, 20, 1, "#f7fbfd"); r(512, 211, 9, 1, "#ffffff"); r(533, 212, 11, 1, "#eef6fb");
  // Ladentür
  r(550, 192, 19, 30, "#3f2a1c"); r(551, 193, 17, 29, "#7a4c2e"); r(551, 193, 17, 2, "#a5713f");
  r(553, 196, 13, 25, "#b98352"); r(553, 196, 13, 1, "#d9a879"); r(553, 220, 13, 1, "#8a5c38");
  r(557, 196, 1, 25, "#96663d"); r(561, 196, 1, 25, "#96663d");
  r(555, 198, 9, 6, "#8fbcd6"); r(555, 198, 9, 2, "#cfe8f4"); r(555, 201, 4, 3, "#6d99ae"); r(559, 198, 1, 6, "#7a4c2e"); r(555, 201, 9, 1, "#7a4c2e");
  e(563, 210, 1.4, 1.4, "#e8c268"); s(562, 209, "#fff3c4");
  r(553, 215, 13, 1, "#96663d");
  r(548, 222, 24, 3, "#b8ad9b"); r(548, 222, 24, 1, "#e3dac9"); r(548, 224, 24, 1, "#7f7566"); r(550, 222, 8, 1, "#ffffff");
  // Sonnensegel (rot-creme gestreift)
  for (let x = 508; x <= 578; x++) {
    const band = Math.floor((x - 508) / 6) % 2;
    const sag = Math.round(Math.abs(x - 543) * 0.045);
    const y0 = 181 + sag;
    r(x, y0, 1, 7, band ? "#f6ead0" : "#c7584b");
    r(x, y0, 1, 1, band ? "#fff8ec" : "#e07a66");
    r(x, y0 + 7, 1, 2, band ? "#d9ceb6" : "#9c4036");
    if ((x - 508) % 6 === 2 || (x - 508) % 6 === 3) r(x, y0 + 8, 1, 2, band ? "#c9bda4" : "#8a342c");
  }
  for (let x = 510; x <= 576; x += 5) r(x, 180 + Math.round(Math.abs(x - 543) * 0.045), 3, 1, "#ffffff");
  for (let x = 509; x <= 577; x++) s(x, 193 + ((x - 509) % 3 === 0 ? 1 : 0), "#c9a874");
  // Schieferdach
  for (let k = 0; k < 36; k++) {
    const y = 141 + k;
    const half = 17 + Math.round(27 * Math.pow(k / 35, 1.08));
    for (let x = 541 - half; x <= 541 + half; x++) {
      const rel = (x - 541) / half;
      const row = k % 4;
      let col = "#42648a";
      if (row === 0) col = "#6d94b8"; else if (row === 1) col = "#557a9c"; else if (row === 3) col = "#2f4c6a";
      if ((x + ((k >> 2) % 2) * 4) % 8 === 0) col = "#36577a";
      if (rel < -0.35 && row === 1) col = "#7fa4c4";
      if (rel > 0.5) col = mixHex(col, "#1f3348", 0.28);
      if (k < 3) col = k === 0 ? "#ffffff" : k === 1 ? "#f4fafd" : "#dceaf3";
      else if (k === 35 && ((x + 1) % 4 !== 0)) col = "#f7fbfd";
      else if (((x * 11 + k * 5) % 29 === 0) && k > 4 && k < 33 && rel < 0.35) col = "#eef6fb";
      L.set(x, y, C(col));
    }
  }
  r(497, 176, 88, 2, "#2a4560"); r(497, 177, 88, 1, "#7fa4c4"); r(507, 178, 68, 2, "#8a6a44");
  // Gaube links
  r(516, 154, 18, 14, "#ecd3a3"); r(516, 154, 2, 14, "#f8e6c0"); r(532, 154, 2, 14, "#c9a874");
  r(519, 158, 12, 8, "#3f2a1c"); r(520, 159, 10, 6, "#ffd978"); r(520, 159, 10, 2, "#fff3cd"); r(525, 159, 1, 6, "#8a6a44"); r(520, 161, 10, 1, "#8a6a44");
  e(521, 164, 2, 2, "#b07b4e"); e(528, 164, 2, 2, "#5f8a4c");
  for (let k = 0; k < 7; k++) { const half = 8 + Math.round(k * 0.8); r(525 - half, 148 + k, half * 2, 1, k < 2 ? "#f4fafd" : k % 2 ? "#3d5a78" : "#4a6e94"); }
  r(517, 146, 9, 1, "#ffffff");
  // Schornstein
  r(561, 135, 9, 16, "#9a5a4a"); r(561, 135, 3, 16, "#c07a60"); r(567, 135, 3, 16, "#7a4438");
  r(559, 133, 13, 3, "#5c4a42"); r(559, 131, 13, 2, "#f4fafd"); s(562, 130, "#ffffff"); s(567, 131, "#e3eef5");
  e(565, 125, 3.4, 2.2, "#ece4d7", 130); e(569, 119, 2.4, 1.6, "#ece4d7", 85);
  // Hängendes Edelstein-Schild
  r(578, 170, 14, 2, "#3a2a1c"); r(578, 170, 14, 1, "#7a5a40");
  L.line(586, 172, 586, 184, C("#3a2a1c"), 1); L.line(594, 172, 594, 184, C("#3a2a1c"), 1);
  r(580, 184, 20, 18, "#2e241a"); r(581, 185, 18, 16, "#b07b4e"); r(581, 185, 18, 2, "#d9a06a"); r(581, 199, 18, 2, "#8a5c38");
  r(588, 188, 4, 1, "#f89086"); r(586, 189, 8, 1, "#f89086"); r(585, 190, 10, 3, "#e0574d"); r(586, 193, 8, 2, "#c2483d"); r(588, 195, 4, 2, "#9e2f38"); s(589, 197, "#9e2f38");
  s(587, 189, "#ffffff"); s(589, 190, "#ffd0c9"); s(593, 191, "#b23636");
  s(584, 187, "#fff6cf"); s(596, 188, "#fff6cf");
  r(584, 183, 10, 1, "#ffffff"); s(589, 182, "#f7fbfd");
  // Schneehaufen am Fuß
  e(512, 226, 12, 3.2, "#f4fafd"); e(570, 226, 10, 2.8, "#f4fafd"); e(514, 225, 6, 1.6, "#ffffff");
  return L;
}

// ---------- Ausstatter (Fachwerk-Werkstatt mit Rundfenster & Hufeisen-Schild) ----------
function buildSaddler() {
  const L = new Px(W, H);
  const r = (x, y, w, h, c) => L.rect(x, y, w, h, C(c));
  const e = (cx, cy, rx, ry, c, a) => L.ellipse(cx, cy, rx, ry, C(c, a === undefined ? 255 : a));
  const s = (x, y, c) => L.set(x, y, C(c));
  // Sockel
  r(25, 316, 80, 6, "#b8ad9b"); r(25, 316, 80, 2, "#e3dac9"); r(25, 320, 80, 2, "#7f7566");
  for (let x = 31; x < 102; x += 9) r(x, 318, 1, 3, "#9a9082");
  // Wand
  r(30, 278, 72, 39, "#e8c995");
  r(30, 278, 4, 39, "#f6e2b8"); r(98, 278, 4, 39, "#caa56c");
  for (let i = 0; i < 22; i++) { const px = 36 + ((i * 23) % 58), py = 280 + ((i * 13) % 34); s(px, py, i % 2 ? "#dcb680" : "#f2dcae"); }
  // Fachwerk
  for (const bx of [30, 98]) { r(bx, 276, 4, 41, "#7a4c2e"); r(bx, 276, 1, 41, "#a5713f"); r(bx + 3, 276, 1, 41, "#5f3a22"); }
  r(30, 296, 72, 3, "#7a4c2e"); r(30, 296, 72, 1, "#96653f");
  r(30, 315, 72, 3, "#7a4c2e"); r(30, 315, 72, 1, "#96653f");
  L.line(34, 299, 43, 315, C("#7a4c2e"), 1); L.line(98, 299, 89, 315, C("#7a4c2e"), 1);
  // Rundfenster
  e(82, 290, 8.6, 8.6, "#5f3a22"); e(82, 290, 7.6, 7.6, "#7a5434"); e(82, 290, 6.2, 6.2, "#f6ead0"); e(82, 290, 5.2, 5.2, "#6d99ae");
  r(81, 285, 2, 10, "#f6ead0"); r(77, 289, 10, 2, "#f6ead0"); s(79, 287, "#a8d0de"); s(84, 292, "#4f7689");
  r(75, 297, 14, 2, "#f4f9fc"); s(78, 297, "#ffffff"); s(85, 296, "#ffffff");
  // Ladentür
  r(45, 284, 21, 34, "#3f2a1c"); r(46, 284, 19, 2, "#7a5434");
  r(47, 286, 17, 32, "#6d4327"); r(48, 287, 15, 30, "#b98352"); r(48, 287, 15, 1, "#d9a879"); r(48, 316, 15, 1, "#8a5c38");
  r(53, 287, 1, 30, "#8a5c38"); r(58, 287, 1, 30, "#8a5c38");
  r(51, 290, 9, 7, "#8fbcd6"); r(51, 290, 9, 1, "#cfe8f4"); r(55, 290, 1, 7, "#7a4c2e"); r(51, 293, 9, 1, "#7a4c2e");
  e(60, 304, 1.4, 1.4, "#e8c268"); s(59, 303, "#fff3c4");
  r(43, 318, 26, 3, "#b8ad9b"); r(43, 318, 26, 1, "#e3dac9"); r(43, 320, 26, 1, "#7f7566"); r(45, 318, 9, 1, "#ffffff");
  // Sattel-Auslage
  r(35, 298, 12, 2, "#7a5434"); r(35, 298, 12, 1, "#a5713f"); r(36, 300, 2, 3, "#5f3a22"); r(44, 300, 2, 3, "#5f3a22");
  r(36, 294, 10, 3, "#a8623b"); r(36, 294, 10, 1, "#d08a55"); r(35, 296, 12, 2, "#c97a4a"); r(39, 291, 4, 3, "#7a4a2c"); r(40, 290, 2, 2, "#a8623b");
  e(41, 297, 1.4, 1.4, "#ecc25c"); s(39, 290, "#d9a06a");
  // Hufeisen-Schild
  r(30, 271, 2, 3, "#3a2a1c"); r(10, 273, 22, 2, "#3a2a1c"); r(10, 273, 22, 1, "#7a5a40");
  L.line(12, 275, 12, 279, C("#3a2a1c"), 1); L.line(28, 275, 28, 279, C("#3a2a1c"), 1);
  r(7, 279, 24, 17, "#2e241a"); r(8, 280, 22, 15, "#b07b4e"); r(8, 280, 22, 2, "#d9a06a"); r(8, 293, 22, 2, "#8a5c38");
  e(19, 287, 6, 6, "#e6c792"); e(19, 286.6, 3.4, 3.6, "#b07b4e"); r(17, 291, 4, 2, "#b07b4e");
  s(15, 283, "#fff0cc"); s(23, 283, "#fff0cc"); s(15, 289, "#c99a6a"); s(23, 289, "#c99a6a");
  r(10, 277, 12, 1, "#ffffff"); s(13, 276, "#f7fbfd");
  // Wandlaterne
  r(68, 295, 2, 2, "#3a2f28"); r(66, 297, 6, 7, "#3a2f28"); r(67, 298, 4, 5, "#ffd978"); s(68, 299, "#fff6cf"); r(66, 296, 6, 1, "#6a5a48");
  // Schindeldach (warmbraun)
  for (let k = 0; k < 31; k++) {
    const y = 246 + k;
    const half = 16 + Math.round(28 * Math.pow(k / 30, 1.04));
    for (let x = 66 - half; x <= 66 + half; x++) {
      const rel = (x - 66) / half;
      const row = k % 4;
      let col = "#8a5a38";
      if (row === 0) col = "#b07a4e"; else if (row === 1) col = "#9c6840"; else if (row === 3) col = "#6b4329";
      if ((x + ((k >> 2) % 2) * 4) % 8 === 0) col = "#74492c";
      if (rel < -0.35 && row === 1) col = "#c08a58";
      if (rel > 0.5) col = mixHex(col, "#2f2018", 0.25);
      if (k < 3) col = k === 0 ? "#ffffff" : k === 1 ? "#f4fafd" : "#dceaf3";
      else if (k === 30 && ((x + 1) % 4 !== 0)) col = "#f7fbfd";
      else if (k > 4 && k < 29 && ((x * 7 + k * 11) % 23 === 0) && rel < 0.3) col = "#eef6fb";
      L.set(x, y, C(col));
    }
  }
  r(20, 276, 92, 2, "#5f3a22"); r(20, 276, 92, 1, "#a5713f"); r(30, 278, 72, 2, "#8a6a44");
  // Schornstein
  r(79, 234, 10, 17, "#8a6a5a"); r(79, 234, 3, 17, "#ac8a78"); r(86, 234, 3, 17, "#6b4f44"); r(79, 238, 10, 1, "#6b4f44"); r(80, 243, 8, 1, "#6b4f44");
  r(77, 232, 14, 3, "#5c4a42"); r(77, 230, 14, 2, "#f4fafd"); s(80, 229, "#ffffff"); s(86, 230, "#e3eef5");
  e(84, 223, 3.2, 2.2, "#ece4d7", 130); e(88, 216, 2.4, 1.6, "#ece4d7", 85);
  // Kiste links, Fass rechts
  r(33, 306, 12, 12, "#3f2a1c"); r(34, 307, 10, 10, "#a5713f"); r(34, 307, 10, 1, "#c99662"); r(34, 312, 10, 1, "#7a4c2e"); r(39, 307, 1, 10, "#7a4c2e"); r(34, 309, 10, 2, "#8a5a38");
  r(36, 305, 7, 1, "#ffffff");
  r(95, 304, 12, 18, "#3f2a1c"); r(96, 305, 10, 16, "#8a5a38"); r(96, 305, 3, 16, "#b07a4e"); r(103, 305, 3, 16, "#6b4329"); r(96, 309, 10, 2, "#3a3a42"); r(96, 316, 10, 2, "#3a3a42"); r(95, 303, 12, 2, "#2e241a");
  e(101, 304, 5, 1.6, "#f4fafd"); s(98, 303, "#ffffff");
  e(60, 323, 24, 3.4, "#f4fafd"); e(32, 322, 9, 2.4, "#f4fafd"); e(58, 322, 10, 1.6, "#ffffff");
  return L;
}

// ---------- Tierladen (kleine, sichtbare Ladenbude am oberen Platzrand) ----------
function buildTierShop() {
  const L = new Px(W, H);
  const r = (x, y, w, h, c) => L.rect(x, y, w, h, C(c));
  const e = (cx, cy, rx, ry, c, a) => L.ellipse(cx, cy, rx, ry, C(c, a === undefined ? 255 : a));
  const s = (x, y, c) => L.set(x, y, C(c));
  // Steinsockel
  r(225, 249, 70, 5, "#b8ad9b"); r(225, 249, 70, 2, "#e3dac9"); r(225, 252, 70, 2, "#7f7566");
  for (let x = 230; x < 292; x += 8) r(x, 251, 1, 2, "#9a9082");
  // Wand
  r(228, 228, 64, 22, "#f0d9a8");
  r(228, 228, 4, 22, "#fbe9bd"); r(288, 228, 4, 22, "#cfa870");
  for (let i = 0; i < 16; i++) { const px = 234 + ((i * 23) % 52), py = 230 + ((i * 11) % 18); s(px, py, i % 2 ? "#e4c48e" : "#f8e8bc"); }
  // Untere grüne Wandpaneele
  r(232, 246, 56, 4, "#5f8a6b"); r(232, 246, 56, 1, "#7fae8a"); r(232, 249, 56, 1, "#476a52");
  // Fachwerk
  for (const bx of [228, 288]) { r(bx, 227, 4, 23, "#7a4c2e"); r(bx, 227, 1, 23, "#a5713f"); r(bx + 3, 227, 1, 23, "#5f3a22"); }
  r(228, 227, 64, 3, "#7a4c2e"); r(228, 227, 64, 1, "#a5713f");
  r(262, 230, 2, 20, "#7a4c2e"); r(262, 230, 2, 1, "#a5713f");
  // Schaufenster mit warmem Licht & Tier-Silhouetten
  r(233, 235, 26, 12, "#3f2a1c"); r(234, 236, 24, 10, "#7a5434");
  r(235, 237, 22, 8, "#ffe1a0"); r(235, 237, 22, 1, "#fff3cd"); r(235, 237, 2, 7, "#f6c97e"); r(255, 237, 2, 7, "#f0bd70");
  // Katze (sitzt links)
  r(238, 239, 3, 5, "#6b4a33"); e(239.5, 239, 2, 1.8, "#6b4a33"); s(238, 237, "#6b4a33"); s(241, 237, "#6b4a33"); s(238, 239, "#ffe9a8"); s(241, 239, "#ffe9a8"); r(241, 243, 2, 1, "#6b4a33");
  // Vogelkäfig in der Mitte
  r(245, 237, 6, 1, "#8a6a44"); L.line(245, 238, 245, 241, C("#8a6a44"), 1); L.line(250, 238, 250, 241, C("#8a6a44"), 1); r(245, 241, 6, 1, "#8a6a44"); r(247, 239, 2, 1, "#f2cf5b"); s(248, 239, "#f2cf5b"); s(247, 238, "#e3b341");
  // Knochen & Ball rechts
  r(253, 242, 3, 1, "#f6ead0"); s(252, 242, "#f6ead0"); s(256, 242, "#f6ead0"); s(252, 243, "#d9ceb6"); s(256, 243, "#d9ceb6");
  // Pfotenabdruck auf der Scheibe
  s(236, 238, "#fff6df"); s(236, 240, "#fff6df");
  // Fenstersims mit Schnee
  r(231, 246, 30, 1, "#8a5c38"); r(232, 245, 12, 1, "#f7fbfd"); r(246, 245, 8, 1, "#eef6fb");
  // grün-creme Sonnensegel über dem Fenster
  for (let x = 232; x <= 260; x++) {
    const band = Math.floor((x - 232) / 4) % 2;
    const sag = Math.round(Math.abs(x - 246) * 0.06);
    const y0 = 230 + sag;
    r(x, y0, 1, 4, band ? "#f6ead0" : "#5f8a6b");
    r(x, y0, 1, 1, band ? "#fff8ec" : "#7fae8a");
    if ((x - 232) % 4 === 2) r(x, y0 + 4, 1, 1, band ? "#d9ceb6" : "#476a52");
  }
  r(236, 229, 9, 1, "#ffffff"); r(248, 229, 6, 1, "#f7fbfd");
  // Eingangstür (grün, Pfoten-Rundfenster)
  r(265, 234, 20, 17, "#3f2a1c"); r(266, 235, 18, 16, "#7a4c2e"); r(266, 235, 18, 1, "#a5713f");
  r(268, 236, 14, 14, "#5f8a6b"); r(268, 236, 14, 1, "#7fae8a"); r(268, 249, 14, 1, "#3f5f48");
  r(273, 236, 1, 14, "#476a52"); r(279, 236, 1, 14, "#476a52");
  e(275, 240.5, 3.2, 3.2, "#3f2a1c"); e(275, 240.5, 2.4, 2.4, "#f6ead0");
  e(275, 241.2, 1.2, 1, "#8a5a38"); s(273, 239, "#8a5a38"); s(275, 238.4, "#8a5a38"); s(277, 239, "#8a5a38");
  e(280, 245, 1.1, 1.1, "#e8c268"); s(279, 244, "#fff3c4");
  r(263, 251, 24, 3, "#b8ad9b"); r(263, 251, 24, 1, "#e3dac9"); r(263, 253, 24, 1, "#7f7566"); r(265, 251, 7, 1, "#ffffff");
  // Moosgrünes Schindeldach
  for (let k = 0; k < 21; k++) {
    const y = 208 + k;
    const half = 15 + Math.round(22 * Math.pow(k / 20, 1.05));
    for (let x = 260 - half; x <= 260 + half; x++) {
      const rel = (x - 260) / half;
      const row = k % 4;
      let col = "#3f6a52";
      if (row === 0) col = "#639a7a"; else if (row === 1) col = "#4f8066"; else if (row === 3) col = "#2d5040";
      if ((x + ((k >> 2) % 2) * 4) % 7 === 0) col = "#355a47";
      if (rel < -0.35 && row === 1) col = "#7fb494";
      if (rel > 0.5) col = mixHex(col, "#16261f", 0.28);
      if (k < 2) col = k === 0 ? "#ffffff" : "#f4fafd";
      else if (k === 20 && ((x + 1) % 4 !== 0)) col = "#f7fbfd";
      else if (k > 3 && k < 19 && ((x * 7 + k * 5) % 17 === 0) && rel < 0.3) col = "#eef6fb";
      L.set(x, y, C(col));
    }
  }
  r(221, 228, 78, 2, "#253f33"); r(221, 228, 78, 1, "#6fa388"); r(230, 229, 60, 1, "#b08a58");
  // Schornstein
  r(276, 200, 7, 10, "#8a7a70"); r(276, 200, 2, 10, "#b3a294"); r(281, 200, 2, 10, "#6b5c54"); r(274, 198, 11, 3, "#5c4a42"); r(274, 196, 11, 2, "#f4fafd"); s(277, 195, "#ffffff");
  e(280, 191, 2.4, 1.7, "#ece4d7", 115); e(283, 186, 1.8, 1.2, "#ece4d7", 70);
  // Pfoten-Schild auf dem Dachfirst (zentriert, gut sichtbar)
  r(250, 210, 20, 19, "#2e241a"); r(251, 211, 18, 17, "#e9d0a0"); r(251, 211, 18, 2, "#fbecc8"); r(251, 226, 18, 2, "#b99262");
  e(260, 220.4, 4, 3.2, "#8a5a38"); e(254.6, 216, 1.8, 2, "#8a5a38"); e(258, 214.2, 1.8, 2, "#8a5a38"); e(262, 214.2, 1.8, 2, "#8a5a38"); e(265.4, 216, 1.8, 2, "#8a5a38");
  r(254, 208, 9, 2, "#ffffff"); s(258, 207, "#f7fbfd"); r(256, 211, 2, 1, "#fff6df");
  // Futter-Napf & Kiste
  e(257, 252.4, 5, 2, "#3a2a1c"); e(257, 251.8, 4.2, 1.6, "#b84a3c"); e(257, 251.4, 3, 1, "#d96a5a"); r(254, 250, 6, 1.4, "#f2e2c4"); s(253, 250, "#f2e2c4"); s(260, 250, "#f2e2c4");
  r(285, 247, 8, 6, "#3f2a1c"); r(286, 248, 6, 5, "#a5713f"); r(286, 248, 6, 1, "#c99662"); r(288, 248, 1, 5, "#7a4c2e"); r(286, 245, 6, 1, "#ffffff");
  e(242, 255, 18, 2.6, "#f4fafd"); e(274, 255, 12, 2.2, "#f4fafd"); e(244, 254, 8, 1.4, "#ffffff");
  return L;
}

// ---------- Dungeon-Luke (sichtbare eiserne Doppelluke auf dem Pflaster) ----------
function buildDungeonHatch() {
  const L = new Px(W, H);
  const r = (x, y, w, h, c) => L.rect(x, y, w, h, C(c));
  const e = (cx, cy, rx, ry, c, a) => L.ellipse(cx, cy, rx, ry, C(c, a === undefined ? 255 : a));
  const s = (x, y, c) => L.set(x, y, C(c));
  const cx = 304, cy = 299;
  e(cx + 1, cy + 3, 30, 11, "#1f2a33", 70);
  // steinerne Einfassung (perspektivische Platte, leicht nach unten breiter)
  for (let y = -8; y <= 9; y++) {
    const f = (y + 8) / 17;
    const half = Math.round(26 + f * 3);
    for (let x = -half; x <= half; x++) {
      const edge = y === -8 || y === 9 || Math.abs(x) === half;
      let col = edge ? "#38352f" : y < -5 ? "#ded8cc" : y < 3 ? "#b3aea5" : "#8a857d";
      if (!edge && y === -5) col = "#f2ede2";
      if (!edge && y === -3) col = "#c9c3b8";
      if (!edge && (x + y * 3) % 11 === 0 && y > -4) col = "#8f8a82";
      L.set(cx + x, cy + y, C(col));
    }
  }
  // eiserne Doppelluke (blaugrau, zwei Flügel, Mittelspalt)
  for (let y = -5; y <= 6; y++) {
    const f = (y + 5) / 11;
    const half = Math.round(22 + f * 2);
    for (let x = -half; x <= half; x++) {
      const edge = y === -5 || y === 6 || Math.abs(x) === half;
      let col = edge ? "#1f242b" : y < -2 ? "#5d6d7c" : y < 2 ? "#46535f" : "#37424d";
      if (!edge && y === -4) col = "#7d90a2";
      if (!edge && x < -half + 5) col = "#3c4854";
      if (!edge && x > half - 6) col = "#2f3943";
      if (!edge && x === 0) col = "#1c2127";
      if (!edge && Math.abs(x) === 1) col = "#2a313a";
      if (!edge && (y === -1 || y === 2) && Math.abs(x) > 2) col = Math.abs(x) > half - 4 ? "#2a3340" : "#3b4855";
      L.set(cx + x, cy + y, C(col));
    }
  }
  // Nieten
  for (const [nx, ny] of [[-16, -3], [-11, -3], [-16, 3], [-11, 3], [11, -3], [16, -3], [11, 3], [16, 3], [-18, 0], [18, 0]]) s(cx + nx, cy + ny, "#aab4c0");
  for (const [nx, ny] of [[-15, -2], [-10, -2], [-15, 4], [-10, 4], [12, -2], [17, -2], [12, 4], [17, 4]]) s(cx + nx, cy + ny, "#2a3340");
  // Scharniere links
  r(cx - 22, cy - 3, 3, 3, "#262c33"); r(cx - 22, cy + 2, 3, 3, "#262c33"); s(cx - 21, cy - 2, "#8f9cab"); s(cx - 21, cy + 3, "#8f9cab");
  // großer eiserner Ringgriff mit goldener Fassung
  e(cx + 5, cy + 1, 5.2, 4.4, "#161a1f"); e(cx + 5, cy + 0.2, 4.6, 3.8, "#d9b050"); e(cx + 5, cy + 0.4, 3.6, 2.8, "#f2d47c"); e(cx + 5, cy + 0.8, 2.2, 1.6, "#3b4855"); s(cx + 2, cy - 2, "#fff0c0"); s(cx + 6, cy - 3, "#262c33");
  // Rost & Patina
  for (const [px, py, col] of [[-7, 1, "#6a5a48"], [-4, 4, "#3e6a68"], [8, -2, "#6a5a48"], [13, 4, "#4f6a68"], [-12, -4, "#5d6d7c"]]) s(cx + px, cy + py, col);
  // Schneeränder
  L.ellipse(cx - 10, cy - 8.6, 13, 2.2, C("#f7fbfd")); L.ellipse(cx - 12, cy - 9.2, 6, 1.1, C("#ffffff")); L.ellipse(cx + 13, cy - 7.4, 7, 1.6, C("#e9f2f8"));
  L.ellipse(cx - 2, cy + 10.4, 15, 2, C("#f4fafd")); L.ellipse(cx - 6, cy + 10, 6, 1.1, C("#ffffff"));
  return L;
}

// ---------- Eierladen (unveränderte Originalgrafik, wird um 60 px verschoben) ----------
function drawEggShopAtOld(p) {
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
}


// ---------- Pflaster mit Perspektive ----------
function paintPaving(p, rng) {
  const ghash = (x, y) => {
    let n = (Math.imul(x, 374761393) + Math.imul(y, 668265263)) | 0;
    n = Math.imul(n ^ (n >>> 13), 1274126177);
    return ((n ^ (n >>> 16)) >>> 0);
  };
  const paved = new Uint8Array(W * H);
  const markRect = (x0, y0, x1, y1) => {
    for (let y = Math.max(176, Math.floor(y0)); y <= Math.min(H - 1, Math.floor(y1)); y++)
      for (let x = Math.max(0, Math.floor(x0)); x <= Math.min(W - 1, Math.floor(x1)); x++) paved[y * W + x] = 1;
  };
  const markEllipse = (cx, cy, rx, ry) => {
    for (let y = Math.max(176, Math.floor(cy - ry)); y <= Math.min(H - 1, Math.ceil(cy + ry)); y++)
      for (let x = Math.floor(cx - rx); x <= Math.ceil(cx + rx); x++) {
        const dx = (x - cx) / rx, dy = (y - cy) / ry;
        if (dx * dx + dy * dy <= 1 && x >= 0 && x < W) paved[y * W + x] = 1;
      }
  };
  const markPoly = (pts) => {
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
        if (inside) paved[y * W + x] = 1;
      }
    }
  };
  // Straßen, Platz, Vorplätze und Gassen (Grobaufbau wie bisher, mehr Perspektive)
  markPoly([[282, 360], [340, 360], [340, 308], [286, 308]]);        // Hauptstraße vom unteren Rand bis auf den Platz
  markPoly([[446, 298], [468, 298], [504, 334], [506, 346], [484, 348], [468, 336], [452, 314]]); // Fußweg zum Eierladen
  markEllipse(332, 284, 160, 35);                                     // großer Platz
  markEllipse(326, 256, 88, 20);                                      // oberer Platz Richtung See
  markEllipse(130, 280, 68, 22); markRect(66, 248, 190, 28);          // Rathaus-Vorplatz
  markPoly([[386, 234], [470, 234], [476, 288], [382, 288]]);         // Arena-Vorplatz
  markPoly([[470, 234], [604, 230], [604, 294], [476, 294]]);         // Gasse zum Laden
  markRect(504, 222, 100, 40);
  markPoly([[484, 336], [640, 328], [640, 352], [474, 350]]);         // Gasse zum Eierladen
  markEllipse(574, 324, 48, 14);
  markRect(8, 320, 108, 26); markEllipse(60, 330, 48, 16);            // Ausstatter-Vorplatz
  markRect(96, 314, 96, 24); markEllipse(144, 326, 52, 17); markEllipse(186, 304, 30, 18); // Vorplatz für Pferd & Person (weich zum Platz)
  // Parkbucht (etwas kühleres Pflaster, wird unten separat gefüllt)
  const bayPt = (y) => [Math.round(340 - (y - 341) * 0.45), Math.round(444 + (y - 341) * 0.35)];
  for (let y = 341; y < H; y++) { const [xa, xb] = bayPt(y); for (let x = xa; x <= xb; x++) if (x >= 0 && x < W) paved[y * W + x] = 2; }
  // Mörtelgrund
  for (let y = 176; y < H; y++) for (let x = 0; x < W; x++) if (paved[y * W + x]) p.set(x, y, C(y < 300 ? "#7f7e79" : "#767671"));
  // Steine in perspektivischen Reihen (nach hinten schmaler & flacher)
  const STONES = [
    ["#b9b3a6", "#d8d2c4", "#9a958b"], ["#aaa59c", "#cac4b8", "#8d8981"], ["#c4bcae", "#e2dbcc", "#a39c91"],
    ["#a19d96", "#c1bcb2", "#87837a"], ["#b3ada3", "#d2ccbf", "#948f87"], ["#cbc3b4", "#e8e2d4", "#aaa396"],
  ];
  for (let top = 176; top < H;) {
    const h = top < 208 ? 3 : top < 250 ? 4 : top < 322 ? 4 : 5;
    const t = (top - 176) / 184;
    const wsBase = 5 + Math.round(t * 4);
    let x = -((top * 7) % (wsBase + 2));
    let i = 0;
    while (x < W) {
      const ws = Math.max(4, wsBase + (ghash(i + top * 3, top) % 3) - 1);
      const st = STONES[ghash(i * 3 + 7, top + 11) % STONES.length];
      for (let yy = top; yy < top + h && yy < H; yy++) {
        for (let xx = Math.max(0, x); xx < Math.min(W, x + ws); xx++) {
          if (paved[yy * W + xx] !== 1) continue;
          const lx = xx - x, ly = yy - top;
          if (lx === 0 || (lx === ws - 1 && h >= 4 && ly > 0 && ly < h - 1)) continue; // Fugen (Mörtel bleibt sichtbar)
          let col = st[0];
          if (ly === 0) col = mixHex(st[0], "#ffffff", 0.34);
          else if (ly === h - 1) col = st[2];
          if (lx === 1) col = mixHex(col, "#ffffff", 0.12);
          const hs = ghash(xx * 3 + yy * 17, 5) % 23;
          if (hs === 0 && ly > 0 && ly < h - 1) col = st[1];
          if (hs === 7 && ly === Math.floor(h / 2)) col = st[2];
          // hintere Reihen etwas heller (Luftperspektive)
          if (t < 0.3 && hs % 4 === 0) col = mixHex(col, "#fff8ea", 0.22);
          p.set(xx, yy, C(col));
        }
      }
      x += ws;
      i++;
    }
    top += h;
  }
  // Dezentes Platzmosaik: heller Ring + warme Mittelfläche + dunkle Außenlinie
  const hexAt = (x, y) => {
    const i = (y * W + x) * 4;
    return "#" + ((1 << 24) | (p.d[i] << 16) | (p.d[i + 1] << 8) | p.d[i + 2]).toString(16).slice(1);
  };
  for (let y = 240; y <= 332; y++) {
    for (let x = 156; x <= 508; x++) {
      if (paved[y * W + x] !== 1) continue;
      const dx = (x - 332) / 74, dy = (y - 284) / 18;
      const d = Math.sqrt(dx * dx + dy * dy);
      if (d > 1.2) continue;
      const cur = hexAt(x, y);
      if (d > 1.02 && d <= 1.1) p.set(x, y, C(mixHex(cur, "#3a3833", 0.22)));
      else if (d >= 0.86 && d < 0.98 && ((x + y) % 2 === 0)) p.set(x, y, C(mixHex(cur, "#fbf3e2", 0.5)));
      else if (d < 0.3 && ((x + y) % 2 === 0)) p.set(x, y, C(mixHex(cur, "#e9d8b8", 0.34)));
      else if (d >= 0.3 && d < 0.38) p.set(x, y, C(mixHex(cur, "#3a3833", 0.16)));
    }
  }
  // Bordsteine & Schneeräum-Ränder an den Pflasterkanten
  const isP = (x, y) => x >= 0 && y >= 0 && x < W && y < H && paved[y * W + x] === 1;
  for (let y = 178; y < H; y++) {
    for (let x = 0; x < W; x++) {
      if (!isP(x, y)) continue;
      const up = isP(x, y - 1);
      if (!up) {
        // oberer Rand: Schneerand + helle Kante
        p.set(x, y, C("#ffffff"));
        if (isP(x, y + 1)) p.set(x, y + 1, C((x + y) % 3 === 0 ? "#f4fafd" : "#e4eff6"));
        if (isP(x, y + 2) && (x + y) % 4 === 0) p.set(x, y + 2, C("#d3e3ed"));
      } else if (!isP(x, y + 1)) {
        p.set(x, y, C((x + y) % 2 ? "#d0c9bb" : "#b6afa2")); // Bordkante unten
      } else if (!isP(x - 1, y) || !isP(x + 1, y)) {
        p.set(x, y, C(mixHex(p.d[(y * W + x) * 4] !== undefined ? "#b0a99c" : "#b0a99c", "#3a3833", 0.28))); // Seitenkante
      }
    }
  }
  // Mörtel-/Kantenkorrektur: Pflasterkanten leicht abdunkeln (Tiefe)
  for (let y = 178; y < H; y++) {
    for (let x = 0; x < W; x++) {
      if (paved[y * W + x]) continue;
      const below = isP(x, y + 1), right = isP(x + 1, y);
      if (below) p.set(x, y, C("#5f5d58"));
    }
  }
  // Parkbucht füllen (kühleres Kopfsteinpflaster + Markierungen)
  for (let y = 341; y < H; y++) {
    const [xa, xb] = bayPt(y);
    const rowTop = 341 + Math.floor((y - 341) / 3) * 3;
    for (let x = xa; x <= xb; x++) {
      if (x < 0 || x >= W) continue;
      const ly = y - rowTop;
      const hs = ghash(x + rowTop * 3, 17);
      let col = ["#8b919b", "#7d838d", "#989ea8", "#858b95"][hs % 4];
      if (ly === 0) col = "#a3a9b3"; else if (ly === 2) col = "#6f7580";
      if (((x + (rowTop % 2) * 3) % 8) === 0) col = "#666c77";
      p.set(x, y, C(col));
    }
  }
  // Parklinien (leicht abgefahren, weiß)
  const line = (x0, y0, x1, y1, col) => { for (let t = 0; t <= 1; t += 0.04) { const x = Math.round(x0 + (x1 - x0) * t), y = Math.round(y0 + (y1 - y0) * t); p.set(x, y, C(col)); if (x + 1 < W) p.set(x + 1, y, C(col)); } };
  line(346, 343, 338, 359, "#efe9dc"); line(439, 343, 446, 359, "#efe9dc"); line(347, 343, 438, 343, "#efe9dc");
  line(338, 359, 446, 359, "#d9d3c6");
  // Schneereste an der Bucht
  p.ellipse(345, 342, 6, 1.6, "#f4fafd"); p.ellipse(442, 346, 5, 1.4, "#eef6fb"); p.ellipse(350, 359, 9, 2, "#f4fafd");
  return paved;
}

function drawManhole(p) {
  const m = CITY_SCENE.manhole;
  p.ellipse(m.x, m.y + 1.2, m.rx + 2.2, m.ry + 1.6, C("#55534f"));
  p.ellipse(m.x, m.y + 0.4, m.rx + 1.4, m.ry + 1, C("#3a3835"));
  p.ellipse(m.x, m.y - 0.2, m.rx, m.ry, C("#77756f"));
  p.ellipse(m.x, m.y - 0.7, m.rx - 1.4, m.ry - 0.9, C("#8a8882"));
  // Rillen + Ring
  for (let i = -2; i <= 2; i++) p.line(m.x - m.rx * 0.68, m.y - 0.5 + i * 1.7, m.x + m.rx * 0.68, m.y - 0.5 + i * 1.7, C("#5a5853", 210), 1);
  p.ellipse(m.x, m.y - 0.4, 4.4, 1.8, C("#3f3d3a")); p.ellipse(m.x, m.y - 0.5, 2.8, 1.1, C("#a5a39b"));
  p.ellipse(m.x - 8, m.y - m.ry - 0.2, 4, 1.2, C("#f7fbfd")); p.set(m.x + 9, m.y - m.ry + 0.4, C("#e3eef5"));
}

// ---------- Stadtmöbel ----------
function drawCityLamp(p, lx, ly) {
  p.tag = ly;
  // warmer Lichtschein + Kontaktschatten
  p.ellipse(lx, ly + 1, 16, 4.8, C("#ffd978", 30));
  p.ellipse(lx, ly + 1, 8.6, 2.8, C("#ffe9a8", 44));
  p.ellipse(lx + 1, ly + 1, 4.4, 1.8, C("#1f2a33", 70));
  // Sockel
  p.rect(lx - 4, ly - 4, 8, 4, C("#2e3a3a")); p.rect(lx - 4, ly - 4, 8, 1, C("#5c716f"));
  p.rect(lx - 2, ly - 9, 4, 5, C("#34413f")); p.rect(lx - 2, ly - 9, 1, 5, C("#63797a"));
  // Pfosten
  p.rect(lx - 1, ly - 37, 3, 29, C("#2f3b3a")); p.rect(lx - 1, ly - 37, 1, 29, C("#61787a")); p.rect(lx + 1, ly - 37, 1, 29, C("#1f2a29"));
  p.rect(lx - 2, ly - 23, 5, 2, C("#3f504e")); p.rect(lx - 2, ly - 23, 5, 1, C("#718a8a"));
  // Laternenkorb
  p.rect(lx - 5, ly - 49, 10, 12, C("#2b3533")); p.rect(lx - 4, ly - 48, 8, 10, C("#ffd978"));
  p.rect(lx - 2, ly - 47, 4, 7, C("#fff6cf")); p.rect(lx - 4, ly - 48, 2, 10, C("#f4c85a")); p.rect(lx + 2, ly - 48, 2, 10, C("#e5b04a"));
  p.rect(lx - 1, ly - 49, 1, 11, C("#2b3533")); p.rect(lx - 5, ly - 43, 10, 1, C("#2b3533"));
  // Dach mit Spitze & Schnee
  p.rect(lx - 6, ly - 52, 12, 3, C("#3b4a48")); p.rect(lx - 6, ly - 52, 12, 1, C("#7a918f"));
  p.rect(lx - 4, ly - 54, 8, 2, C("#2b3533")); p.rect(lx - 1, ly - 57, 2, 3, C("#2b3533")); p.set(lx, ly - 58, C("#e3b341"));
  p.rect(lx - 5, ly - 55, 10, 1, C("#f4fafd")); p.set(lx - 2, ly - 56, C("#ffffff")); p.set(lx + 3, ly - 55, C("#e3eef5"));
  p.tag = 0;
}

function drawCityBench(p, bx, by) {
  p.tag = by + 2;
  p.ellipse(bx + 1, by + 1, 17, 3, C("#1f2a33", 62));
  // gusseiserne Füße
  for (const fx of [bx - 14, bx + 11]) {
    p.rect(fx, by - 9, 3, 11, C("#2f3a3a")); p.rect(fx, by - 9, 1, 11, C("#5c6e6c")); p.rect(fx - 1, by + 1, 5, 1, C("#232d2d"));
  }
  // Rückenlehne (2 Latten)
  const backY = by - 22;
  p.rect(bx - 15, backY, 30, 4, C("#8a5a38")); p.rect(bx - 15, backY, 30, 1, C("#c08a58")); p.rect(bx - 15, backY + 4, 30, 1, C("#6b4329"));
  p.rect(bx - 15, backY + 6, 30, 4, C("#96653f")); p.rect(bx - 15, backY + 6, 30, 1, C("#c99a66")); p.rect(bx - 15, backY + 9, 30, 1, C("#6b4329"));
  for (const fx of [bx - 14, bx + 11]) { p.rect(fx, backY - 1, 3, 14, C("#3a2a1c")); p.rect(fx, backY - 1, 1, 14, C("#6b4a2f")); }
  // Sitzfläche (2 Latten mit Perspektive)
  p.rect(bx - 15, by - 9, 31, 4, C("#9a6b41")); p.rect(bx - 15, by - 9, 31, 1, C("#d0a06c")); p.rect(bx - 15, by - 6, 31, 1, C("#6b4329"));
  p.rect(bx - 15, by - 5, 31, 4, C("#8a5c38")); p.rect(bx - 15, by - 5, 31, 1, C("#c08a58")); p.rect(bx - 15, by - 2, 31, 1, C("#5f3a22"));
  // Armlehnen
  p.rect(bx - 18, by - 15, 4, 2, C("#2f3a3a")); p.rect(bx - 18, by - 13, 2, 8, C("#2f3a3a"));
  p.rect(bx + 15, by - 15, 4, 2, C("#2f3a3a")); p.rect(bx + 17, by - 13, 2, 8, C("#2f3a3a"));
  // Schnee auf Rückenlehne & Sitz
  p.rect(bx - 14, backY - 2, 13, 2, C("#f7fbfd")); p.rect(bx - 11, backY - 3, 7, 1, C("#ffffff"));
  p.rect(bx + 2, backY - 2, 10, 1, C("#e9f2f8")); p.rect(bx + 5, backY - 1, 5, 1, C("#ffffff"));
  p.rect(bx - 14, by - 10, 8, 1, C("#f2f8fb")); p.rect(bx + 4, by - 9, 5, 1, C("#e3eef5"));
  p.tag = 0;
}

function drawBollard(p, bx, by) {
  p.tag = by;
  p.ellipse(bx, by + 1, 5, 1.8, C("#1f2a33", 60));
  p.rect(bx - 3, by - 13, 6, 14, C("#3a3a42")); p.rect(bx - 3, by - 13, 2, 14, C("#6a6a76")); p.rect(bx + 1, by - 13, 2, 14, C("#26262c"));
  p.rect(bx - 4, by - 10, 8, 2, C("#c9a24a")); p.rect(bx - 4, by - 10, 8, 1, C("#f0d27a"));
  p.ellipse(bx, by - 14, 3.6, 2, C("#3a3a42")); p.ellipse(bx, by - 14.4, 3.2, 1.5, C("#f4fafd")); p.set(bx - 1, by - 15, C("#ffffff"));
  p.tag = 0;
}

function drawPlanter(p, cx, baseY, seed) {
  p.tag = baseY;
  // Steintrog
  p.rect(cx - 8, baseY - 6, 16, 7, C("#9a9590")); p.rect(cx - 8, baseY - 6, 16, 2, C("#c7c1b8")); p.rect(cx - 8, baseY - 1, 16, 1, C("#6b6762"));
  p.rect(cx - 9, baseY - 7, 18, 2, C("#b3ada4"));
  // kantiger Buchsbaum
  const b = makeCityBush(13, seed);
  p.blit(b, Math.round(cx - b.w / 2), baseY - 7 - b.h + 2);
  p.tag = 0;
}

function drawSnowHeap(p, cx, cy, rx, ry) {
  p.ellipse(cx, cy, rx, ry, C("#c9dde9", 130));
  p.ellipse(cx - rx * 0.06, cy - ry * 0.2, rx * 0.82, ry * 0.72, C("#e9f2f8", 190));
  p.ellipse(cx - rx * 0.16, cy - ry * 0.36, rx * 0.52, ry * 0.46, C("#fbfdff", 230));
}

function paintParkingSign(p) {
  // kleines blaues „P“-Schild rechts neben der Parkbucht
  const x = 452, base = 340;
  p.tag = base;
  p.ellipse(x, base + 1, 6, 2, C("#1f2a33", 60));
  p.rect(x - 1, base - 22, 3, 23, C("#4a4a52")); p.rect(x - 1, base - 22, 1, 23, C("#8a8a96"));
  p.rect(x - 7, base - 35, 14, 14, C("#2f3a5a")); p.rect(x - 6, base - 34, 12, 12, C("#3f6fb5")); p.rect(x - 6, base - 34, 12, 1, C("#7fa8e0"));
  // P (5x7)
  const P = ["11110", "10001", "10001", "11110", "10000", "10000", "10000"];
  for (let ry = 0; ry < 7; ry++) for (let rx = 0; rx < 5; rx++) if (P[ry][rx] === "1") p.set(x - 2 + rx, base - 32 + ry, C("#ffffff"));
  p.rect(x - 6, base - 37, 12, 2, C("#f4fafd")); p.set(x - 3, base - 38, C("#ffffff"));
  p.tag = 0;
}

// ---------- Zusammenbau der Stadt ----------
function makeCityBackground() {
  const rng = mulberry32(11262026);
  const p = new Px(W, H);
  p.trackDepth();

  /* 1. Himmel + ferne Hügel (Wolken zeichnet die Laufzeit) */
  skyBand(p, [[0, "#7fb2d8"], [14, "#92bedd"], [30, "#afcfe4"], [46, "#cbe1ee"], [60, "#dfeef4"], [70, "#eef3ee"]], 82);
  ridge(p, (x) => 72 - (9.5 + Math.sin(x / 86 + 1.2) * 5.2 + Math.sin(x / 37 + 0.6) * 2.4), 88, { base: "#9dbcc4", hi: "#c7dce0", light: "#b4cdd3", deep: "#90b2b8", deepAfter: 8 }, 0.4);
  ridge(p, (x) => 82 - (7.5 + Math.sin(x / 112 + 2.4) * 4.8 + Math.sin(x / 49 + 1.1) * 2.2), 96, { base: "#86a97e", hi: "#a9c59d", light: "#95b58a", deep: "#7da475", deepAfter: 5 }, 1.2);

  /* 2. Schneefeld im Hintergrund + Wiese */
  for (let y = 86; y < 150; y++) {
    const t = Math.min(1, (y - 86) / 50);
    const r0 = Math.round(232 + (212 - 232) * t), g0 = Math.round(241 + (226 - 241) * t), b0 = Math.round(244 + (234 - 244) * t);
    p.rect(0, y, W, 1, [r0, g0, b0, 255]);
  }
  for (let i = 0; i < 26; i++) {
    const x = rng() * W, y = 92 + rng() * 40;
    p.ellipse(x, y, 22 + rng() * 44, 2.5 + rng() * 3.5, C(rng() < 0.5 ? "#f7fbfc" : "#d3e1ea", 95));
  }
  const ghash = (x, y) => {
    let n = (Math.imul(x, 374761393) + Math.imul(y, 668265263)) | 0;
    n = Math.imul(n ^ (n >>> 13), 1274126177);
    return ((n ^ (n >>> 16)) >>> 0);
  };
  // Wiese (unten satt, nach hinten heller)
  for (let y = 126; y < H; y++) {
    const t = Math.min(1, (y - 126) / 200);
    for (let x = 0; x < W; x++) {
      const n = ghash(x, y);
      let col = y < 176 ? "#8cb968" : t < 0.55 ? "#82af61" : y > 330 ? "#6f9e55" : "#79a75b";
      if (n % 9 === 0) col = mixHex(col, "#3f5f35", 0.16);
      if (n % 13 === 0) col = mixHex(col, "#ffffff", 0.16);
      if (n % 41 === 0) col = mixHex(col, "#3f5f35", 0.24);
      p.set(x, y, C(col));
    }
  }
  // Schneekante am oberen Wiesenrand (weicher Übergang mit Zapfen)
  for (let x = 0; x < W; x++) {
    const d = 2 + Math.round(2.2 * Math.sin(x * 0.06) + 1.6 * Math.sin(x * 0.17 + 1.1) + 1.4 * Math.sin(x * 0.33));
    for (let k = 0; k < d; k++) {
      const yy = 126 + k;
      p.set(x, yy, C(k === d - 1 ? "#cfe0ea" : k === 0 ? "#ffffff" : (k + x) % 4 === 0 ? "#e9f2f8" : "#f7fbfd"));
    }
  }
  // Grasbüschel auf der Wiese (werden von See, Häusern und Pflaster überdeckt)
  grassBlades(p, rng, 1500, 0, 132, W, H, (x, y) => y > 142 && y < H - 2);

  /* 3. Ferne Stadt, Wohnviertel, See, Weg zum See */
  drawFarTown(p, rng);
  drawDistrictLeft(p);
  drawDistrictRight(p, rng);
  // Tannen hinter dem See zuerst (Schneebank verdeckt die Füße)
  drawLakeTrees(p, true);
  drawLake(p);
  drawLakeTrees(p, false);
  drawLakePath(p);

  /* 4. Pflaster, Parkbucht, Gullydeckel */
  const paved = paintPaving(p, rng);
  drawManhole(p);
  // Schneeflecken auf der Wiese (nur außerhalb des Pflasters)
  for (const [cx, cy, rx, ry] of [[26, 352, 22, 5], [86, 352, 16, 4], [398, 354, 14, 3.6], [606, 342, 18, 4.5], [196, 202, 16, 4], [380, 204, 18, 4], [628, 300, 9, 3.5], [18, 304, 9, 3.5], [466, 340, 8, 3]]) {
    for (let y = Math.max(140, Math.floor(cy - ry)); y <= Math.min(H - 1, Math.ceil(cy + ry)); y++) {
      for (let x = Math.max(0, Math.floor(cx - rx)); x <= Math.min(W - 1, Math.ceil(cx + rx)); x++) {
        if (paved[y * W + x]) continue;
        // keine Schneeflecken über Gebäude/Häuser (nur auf Wiesengrün)
        const i = (y * W + x) * 4;
        const r0 = p.d[i], g0 = p.d[i + 1], b0 = p.d[i + 2];
        if (!(g0 > r0 && g0 > b0)) continue;
        const dx = (x - cx) / rx, dy = (y - cy) / ry;
        const d = dx * dx + dy * dy;
        if (d > 1) continue;
        p.set(x, y, C(d > 0.82 ? "#c9deec" : d > 0.5 ? "#f2f8fc" : "#ffffff"));
      }
    }
  }
  // Blumen an den Wiesenrändern
  flowerPatch(p, 42, 354, 22, 4.5, 6, ["#f6f0e2", "#f2cf5b", "#e79ec1"], rng);
  flowerPatch(p, 606, 352, 22, 4.5, 6, ["#f6f0e2", "#f2cf5b", "#e79ec1"], rng);
  flowerPatch(p, 384, 216, 14, 3.5, 5, ["#f6f0e2", "#e79ec1", "#f2cf5b"], rng);
  flowerPatch(p, 210, 176, 14, 3.5, 5, ["#f6f0e2", "#f2cf5b", "#e79ec1"], rng);
  // kleine Schneehügel am Rand der Gassen
  drawSnowHeap(p, 478, 348, 10, 3.2);
  drawSnowHeap(p, 634, 322, 10, 3.2);
  drawSnowHeap(p, 12, 316, 9, 3);

  /* 5. Große Gebäude (jeweils auf eigener Ebene für die Hover-Umrandung) */
  // Schatten (auf die Szene, nicht in die Outline)
  p.ellipse(128, 258, 86, 6, C("#1f2a33", 44));
  p.rect(70, 232, 140, 6, C("#1f2a33", 34));
  placeBuilding(p, buildTownHall(), 256, "townhall");

  p.ellipse(436, 238, 82, 8, C("#1f2a33", 46));
  p.ellipse(430, 237, 68, 5, C("#1f2a33", 38));
  placeBuilding(p, buildArena(), 240, "arena");

  p.ellipse(546, 224, 42, 5.5, C("#1f2a33", 46));
  placeBuilding(p, buildShop(), 226, "shop");

  p.ellipse(68, 322, 46, 6, C("#1f2a33", 46));
  placeBuilding(p, buildSaddler(), 323, "saddler");

  p.ellipse(162, 334, 50, 6.5, C("#1f2a33", 46));
  placeBuilding(p, buildTierShop(), 334, "tiere");

  // Eierladen: unveränderte Grafik, um 60 px nach rechts in die Ecke gerückt
  {
    const raw = new Px(W, H);
    drawEggShopAtOld(raw);
    const L = new Px(W, H);
    L.blit(raw, 60, 0);
    p.ellipse(579, 323, 48, 6.5, C("#1f2a33", 42));
    placeBuilding(p, L, 328, "eggs");
  }

  // Dungeon-Luke (flach auf dem Pflaster, ohne Tiefen-Tag)
  placeBuilding(p, buildDungeonHatch(), 0, "dungeon");

  /* 6. Möbel, Laternen, Hecken, Poller, Schnee */
  // Bänke am Platz (die See-Bänke stecken schon in drawLake)
  drawCityBench(p, 246, 294);
  drawCityBench(p, 468, 300);
  // Laternen an Straßenrändern/Platzecken
  drawCityLamp(p, 214, 326);
  drawCityLamp(p, 498, 284);
  drawCityLamp(p, 346, 226);
  drawCityLamp(p, 454, 342);
  drawCityLamp(p, 30, 350);
  // Poller an der Hauptstraße (an den Grünstreifen links und rechts der Straße)
  drawBollard(p, 275, 318); drawBollard(p, 347, 326); drawBollard(p, 269, 350);
  drawBollard(p, 214, 344); drawBollard(p, 248, 344);
  // Pflanztröge mit kantigen Büschen an der Rathaus-Terrasse & am Platzrand
  drawPlanter(p, 58, 262, 31); drawPlanter(p, 176, 262, 32);
  drawPlanter(p, 520, 318, 33);
  // Hecken (kantig) auf den Rasenflächen (nicht vor dem Eierladen)
  for (const [hx, hy, hw, seed] of [[626, 314, 18, 41], [624, 222, 22, 42], [14, 306, 18, 45]]) {
    const b = makeCityBush(hw, seed);
    p.tag = hy;
    p.blit(b, Math.round(hx - b.w / 2), hy - b.h + 2);
    p.tag = 0;
  }
  // Parkplatz-Schild „P“ + Schneehaufen am Fuß
  paintParkingSign(p);
  // Vogelschutz? nein – ein paar Fußspuren im Schnee
  for (let i = 0; i < 10; i++) p.set(280 - i * 2, 236 - i * 3 + (i % 2), C("#cfe0ea"));
  // Schnee an der Parkbucht & an der Straße
  drawSnowHeap(p, 334, 344, 9, 2.8);
  drawSnowHeap(p, 446, 356, 8, 2.6);
  drawSnowHeap(p, 572, 334, 12, 3.4);
  drawSnowHeap(p, 636, 336, 14, 3.8);
  drawSnowHeap(p, 196, 344, 9, 2.8);
  drawSnowHeap(p, 288, 270, 8, 2.6);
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
  CITY_SCENE,
  CITY_OUTLINES,
};
