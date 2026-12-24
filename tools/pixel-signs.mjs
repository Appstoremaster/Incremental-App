// Runde 45: engraved stone tablets for the farm exits (city, wild path, resource areas).
// Drawn in scene pixels (640x360 space, 2x on the farm canvas) and saved with .scaled(2).
// Each tablet has a chipped warm sandstone slab, V-cut lettering (dark groove, light
// lower-right lip), engraved arrow + pictogram, cracks, moss, a thin snow cap and a
// soft drop shadow baked in (light from upper left, shadow to lower right).
import { writeFileSync, mkdirSync } from "node:fs";
import { resolve } from "node:path";
import { Px, C, mulberry32 } from "./pixel-lib.mjs";

const SOLID = 1;
const CARVE = 2; // inside a glyph/pictogram hole: never gets ink or a highlight lip

const PAL = {
  outline: "#2e251c",
  hi: "#efe4c9",
  light: "#d0c1a6",
  light2: "#bcad95",
  base: "#ad9e88",
  baseHi: "#b4a58f",
  baseLo: "#a4957f",
  shadow: "#897a65",
  shadow2: "#8e7f6a",
  deep: "#6c5e4c",
  groove: "#33271d",
  grooveB: "#3a2d22",
  lip: "#f4e8ce",
  crack: "#46392d",
  crackHi: "#d3c5aa",
  snow: "#ffffff",
  snowMid: "#eef6fb",
  snowLo: "#cfe0ea",
  snowDeep: "#b3cddb",
  moss: ["#44602f", "#587640", "#6d8b4b", "#83a05a"],
};

// 5x7 pixel capitals (1 px strokes, 2 px letter gap)
const FONT = {
  A: ["01110", "10001", "10001", "11111", "10001", "10001", "10001"],
  B: ["11110", "10001", "10001", "11110", "10001", "10001", "11110"],
  C: ["01110", "10001", "10000", "10000", "10000", "10001", "01110"],
  D: ["11110", "10001", "10001", "10001", "10001", "10001", "11110"],
  E: ["11111", "10000", "10000", "11110", "10000", "10000", "11111"],
  F: ["11111", "10000", "10000", "11110", "10000", "10000", "10000"],
  G: ["01110", "10001", "10000", "10111", "10001", "10001", "01111"],
  H: ["10001", "10001", "10001", "11111", "10001", "10001", "10001"],
  I: ["11111", "00100", "00100", "00100", "00100", "00100", "11111"],
  L: ["10000", "10000", "10000", "10000", "10000", "10000", "11111"],
  M: ["10001", "11011", "10101", "10101", "10001", "10001", "10001"],
  N: ["10001", "11001", "10101", "10011", "10001", "10001", "10001"],
  O: ["01110", "10001", "10001", "10001", "10001", "10001", "01110"],
  P: ["11110", "10001", "10001", "11110", "10000", "10000", "10000"],
  R: ["11110", "10001", "10001", "11110", "10100", "10010", "10001"],
  S: ["01111", "10000", "10000", "01110", "00001", "00001", "11110"],
  T: ["11111", "00100", "00100", "00100", "00100", "00100", "00100"],
  U: ["10001", "10001", "10001", "10001", "10001", "10001", "01110"],
  W: ["10001", "10001", "10101", "10101", "10101", "11011", "10001"],
  Z: ["11111", "00001", "00010", "00100", "01000", "10000", "11111"],
  " ": ["00000", "00000", "00000", "00000", "00000", "00000", "00000"],
};

const ARROW_LEFT = [
  "...##........",
  "..###........",
  ".############",
  "#############",
  ".############",
  "..###........",
  "...##........",
];
const ARROW_RIGHT = ARROW_LEFT.map((row) => [...row].reverse().join(""));
const ARROW_DOWN = [
  "...###...",
  "...###...",
  "...###...",
  "...###...",
  "#########",
  ".#######.",
  "..#####..",
  "...###...",
  "....#....",
];
// fortified town gate: raised crenellated tower over lower side walls with arch (13x13)
const ICON_TOWER = [
  "....#.#.#....",
  "....#####....",
  "....##.##....",
  "....##.##....",
  "#.#.#####.#.#",
  "#############",
  "#############",
  "#############",
  "######.######",
  "#####...#####",
  "#####...#####",
  "#####...#####",
  "#####...#####",
];
// paw print (15x12)
const ICON_PAW = [
  "....###.###....",
  "....###.###....",
  "###.###.###.###",
  "###.........###",
  "###.........###",
  ".....#####.....",
  "....#######....",
  "...#########...",
  "..###########..",
  "..###########..",
  "...#########...",
  "....#######....",
];
// pickaxe: crescent head with pointed tips and a straight handle (15x13)
const ICON_PICK = [
  ".....#####.....",
  "...#########...",
  ".##.#######.##.",
  "##...#####...##",
  "......##.......",
  "......##.......",
  "......##.......",
  "......##.......",
  "......##.......",
  "......##.......",
  "......##.......",
  "......##.......",
  "......##.......",
];

function measureText(text) {
  return text.length * 7 - 2;
}

/* ---------- mask helpers (plate coordinates) ---------- */

function makeMask(w, h) {
  return new Uint8Array(w * h);
}
function maskSet(m, w, h, x, y, val = SOLID) {
  if (x < 0 || y < 0 || x >= w || y >= h) return;
  const i = y * w + x;
  if (val === CARVE) {
    m[i] = CARVE;
  } else if (m[i] !== CARVE) {
    m[i] = SOLID;
  }
}
function stampText(m, w, h, text, x, y) {
  let cx = x;
  for (const ch of text) {
    const g = FONT[ch] || FONT[" "];
    for (let ry = 0; ry < 7; ry++) {
      for (let rx = 0; rx < 5; rx++) {
        if (g[ry][rx] === "1") maskSet(m, w, h, cx + rx, y + ry);
      }
    }
    cx += 7;
  }
}
function stampPattern(m, w, h, rows, x, y) {
  for (let ry = 0; ry < rows.length; ry++) {
    for (let rx = 0; rx < rows[ry].length; rx++) {
      if (rows[ry][rx] === "#") maskSet(m, w, h, x + rx, y + ry);
    }
  }
}

/* ---------- slab silhouette ---------- */

function plateMask(w, h, variant) {
  const m = makeMask(w, h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) m[y * w + x] = 1;
  const cut = (x, y) => {
    if (x >= 0 && y >= 0 && x < w && y < h) m[y * w + x] = 0;
  };
  // rounded / knocked-off corners
  for (const [x, y] of [[0, 0], [1, 0], [0, 1]]) cut(x, y);
  for (const [x, y] of [[w - 1, 0], [w - 2, 0], [w - 1, 1]]) cut(x, y);
  for (const [x, y] of [[0, h - 1], [1, h - 1], [0, h - 2]]) cut(x, y);
  // bigger broken chunk at the lower right
  for (const [x, y] of [
    [w - 1, h - 1], [w - 2, h - 1], [w - 3, h - 1],
    [w - 1, h - 2], [w - 2, h - 2], [w - 1, h - 3],
    [w - 4, h - 1], [w - 2, h - 3],
  ]) cut(x, y);
  // per-tablet edge chips (kept small so the slab stays one solid piece)
  const chips = [
    [[34, h - 1], [35, h - 1], [0, 22], [0, 23], [w - 5, 0]],
    [[68, h - 1], [69, h - 1], [0, 17], [w - 6, 0], [w - 7, 0]],
    [[118, h - 1], [119, h - 1], [0, 25], [0, 26], [w - 5, 0], [34, 0]],
  ][variant % 3];
  for (const [x, y] of chips) cut(x, y);
  return m;
}

/* ---------- content (engraved) mask ---------- */

function makeContentMask(cfg) {
  const { plateW, plateH, textLines, arrow, icon, iconX, arrowX, textX, textY, iconY, arrowY } = cfg;
  const m = makeMask(plateW, plateH);
  textLines.forEach((line, i) => {
    const width = measureText(line);
    let tx;
    if (cfg.textZoneW > 0) tx = textX + Math.round((cfg.textZoneW - width) / 2);
    else if (textX !== null) tx = textX;
    else tx = Math.round((plateW - width) / 2);
    stampText(m, plateW, plateH, line, tx, textY + i * 11);
  });
  if (arrow) stampPattern(m, plateW, plateH, arrow.rows, arrowX, arrowY);
  if (icon) stampPattern(m, plateW, plateH, icon.rows, iconX, iconY);
  return m;
}

/* ---------- drawing on the final canvas (plate offset baked in) ---------- */

function drawShadow(p, mask, plateW, plateH, offX, offY, rng) {
  const soft = C("#16110c", 46);
  const core = C("#120e0a", 78);
  const solid = (x, y) => {
    const px = x - offX, py = y - offY;
    return px >= 0 && py >= 0 && px < plateW && py < plateH && mask[py * plateW + px] === 1;
  };
  // soft outer shadow (2 px spread, 1 px down)
  for (let y = 3; y < p.h; y++) {
    for (let x = 2; x < p.w; x++) {
      if (!solid(x, y) && (solid(x - 2, y - 1) || solid(x - 1, y - 2))) p.set(x, y, soft);
    }
  }
  // darker core shadow shifted down-right
  for (let y = 3; y < p.h; y++) {
    for (let x = 2; x < p.w; x++) {
      if (!solid(x, y) && solid(x - 2, y - 2)) p.set(x, y, core);
    }
  }
  // shadow directly under the lower edge and right of the right edge
  for (let y = 3; y < p.h; y++) {
    for (let x = 2; x < p.w; x++) {
      if (!solid(x, y) && (solid(x - 2, y - 1) || solid(x - 1, y - 2))) p.set(x, y, core);
    }
  }
  void rng;
}

function drawPlate(p, mask, plateW, plateH, offX, offY, rng) {
  const colTop = new Int32Array(plateW).fill(-1);
  const colBot = new Int32Array(plateW).fill(-1);
  const rowLeft = new Int32Array(plateH).fill(-1);
  const rowRight = new Int32Array(plateH).fill(-1);
  for (let y = 0; y < plateH; y++) {
    for (let x = 0; x < plateW; x++) {
      if (!mask[y * plateW + x]) continue;
      if (colTop[x] < 0) colTop[x] = y;
      colBot[x] = y;
      if (rowLeft[y] < 0) rowLeft[y] = x;
      rowRight[y] = x;
    }
  }
  const inside = (x, y) => x >= 0 && y >= 0 && x < plateW && y < plateH && mask[y * plateW + x] === 1;
  const coarse = (x, y) => {
    // low-contrast mottling in small stone cells
    const h = Math.sin(x * 12.9898 + y * 78.233) * 43758.5453;
    return h - Math.floor(h);
  };
  for (let y = 0; y < plateH; y++) {
    for (let x = 0; x < plateW; x++) {
      if (!mask[y * plateW + x]) continue;
      const fx = x + offX, fy = y + offY;
      const edge = !inside(x - 1, y) || !inside(x + 1, y) || !inside(x, y - 1) || !inside(x, y + 1) ||
        !inside(x - 1, y - 1) || !inside(x + 1, y - 1) || !inside(x - 1, y + 1) || !inside(x + 1, y + 1);
      if (edge) { p.set(fx, fy, C(PAL.outline)); continue; }
      const dTop = y - colTop[x];
      const dBot = colBot[x] - y;
      const dLeft = x - rowLeft[y];
      const dRight = rowRight[y] - x;
      let hex;
      if (dTop === 1) hex = PAL.hi;
      else if (dLeft === 1) hex = PAL.hi;
      else if (dBot === 1) hex = PAL.deep;
      else if (dRight === 1) hex = PAL.deep;
      else if (dTop === 2) hex = PAL.light;
      else if (dLeft === 2) hex = PAL.light2;
      else if (dBot === 2) hex = PAL.shadow;
      else if (dRight === 2) hex = PAL.shadow2;
      else {
        // interior stone with faint mottled tone shifts (cells 6x4, kept subtle)
        const cell = coarse(Math.floor(x / 6) + (rng() * 0.0001), Math.floor(y / 4));
        const cnt = coarse(Math.floor((x + 3) / 5), Math.floor((y + 2) / 3) + 17);
        const v = (cell * 0.6 + cnt * 0.4) % 1;
        hex = v < 0.2 ? PAL.baseLo : v > 0.8 ? PAL.baseHi : PAL.base;
        // sparse single-pixel grain
        const gr = coarse(x * 3 + 1, y * 7 + 5);
        if (gr > 0.965) hex = PAL.baseLo;
        else if (gr < 0.035) hex = PAL.baseHi;
      }
      p.set(fx, fy, C(hex));
    }
  }
}

function drawCracks(p, cracks, mask, plateW, plateH, offX, offY, content) {
  const block = [];
  for (const line of cracks) {
    // densify the polyline (1 px steps)
    for (let i = 0; i < line.length - 1; i++) {
      let [x0, y0] = line[i];
      const [x1, y1] = line[i + 1];
      const steps = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1);
      for (let s = 0; s < steps; s++) {
        const x = Math.round(x0 + ((x1 - x0) * s) / steps);
        const y = Math.round(y0 + ((y1 - y0) * s) / steps);
        if (x > 2 && y > 2 && x < plateW - 3 && y < plateH - 3 && mask[y * plateW + x] && !content[y * plateW + x]) {
          block.push([x, y]);
        }
      }
    }
  }
  const set = new Set(block.map(([x, y]) => x + "," + y));
  for (const [x, y] of block) {
    p.set(x + offX, y + offY, C(PAL.crack));
  }
  for (const [x, y] of block) {
    const nx = x + 1, ny = y + 1;
    if (nx >= plateW - 3 || ny >= plateH - 3) continue;
    if (!mask[ny * plateW + nx] || content[ny * plateW + nx] || set.has(nx + "," + ny)) continue;
    p.set(nx + offX, ny + offY, C(PAL.crackHi));
  }
}

function drawMoss(p, plateW, plateH, offX, offY, variant) {
  // small tuft on the lower-left corner, climbing over the bottom edge a little
  const shapes = [
    ["...####..", ".######..", "########.", "#######..", "######...", ".####....", "..###...."],
    ["..####...", ".######..", "########.", "#######..", ".#####...", "..###....", "..##....."],
    ["...####..", ".#####...", "#######..", ".######..", "..####...", "...##....", "........."],
  ];
  const shape = shapes[variant % shapes.length];
  const ax = 2 + (variant % 2);
  const ay = plateH - shape.length - 1;
  for (let ry = 0; ry < shape.length; ry++) {
    for (let rx = 0; rx < shape[ry].length; rx++) {
      if (shape[ry][rx] !== "#") continue;
      const x = ax + rx, y = ay + ry;
      if (x >= plateW - 4 || y >= plateH - 1) continue;
      // dark toward upper-left, light toward lower-right
      const light = (rx + ry) / (shape[ry].length + shape.length);
      const col = ry === 0 || rx === 0 ? PAL.moss[0] : light > 0.62 ? PAL.moss[3] : light > 0.38 ? PAL.moss[2] : PAL.moss[1];
      p.set(x + offX, y + offY, C(col));
    }
  }
  // a couple of moss specks at the lower edge
  const sx = ax + 9 + variant;
  if (sx < plateW - 5) {
    p.set(sx + offX, plateH - 3 + offY, C(PAL.moss[1]));
    p.set(sx + 1 + offX, plateH - 3 + offY, C(PAL.moss[2]));
  }
}

function drawSnow(p, plateW, plateH, offX, offY, variant) {
  // snow cap resting on the top edge of the slab: it covers the top rim, has a white lit
  // top, soft blue-grey underside, rounded ends, gentle bumps and a few drips over the rim
  const start = 6 + (variant % 2);
  const end = plateW - 9 - ((variant + 1) % 2);
  const rng = mulberry32(900 + variant * 37);
  const heights = [];
  let h = 3;
  for (let x = start; x <= end; x++) {
    if (x > start + 3 && x < end - 3) {
      if (h === 3 && rng() < 0.2) h = 4;
      else if (h === 4 && rng() < 0.34) h = 3;
      else if (h === 3 && rng() < 0.12) h = 2;
      else if (h === 2 && rng() < 0.5) h = 3;
    }
    let hh = h;
    const ed = Math.min(x - start, end - x);
    if (ed === 0) hh = 2;
    else if (ed === 1) hh = Math.min(hh, 3);
    heights.push(hh);
  }
  const drips = new Map();
  for (const add of [7 + (variant % 3), Math.floor((end - start) * 0.44), Math.floor((end - start) * 0.8)]) {
    const dx = start + add;
    drips.set(dx, 2);
    drips.set(dx + 1, 1);
  }
  for (let i = 0; i < heights.length; i++) {
    const x = start + i;
    const hh = heights[i];
    for (let k = 0; k < hh; k++) {
      const y = offY - k; // k=0 rests on the slab rim (bottom), k=hh-1 is the lit top
      let col;
      if (k === hh - 1) col = PAL.snow;
      else if (k === 0) col = PAL.snowDeep;
      else if (k === 1) col = PAL.snowLo;
      else col = PAL.snowMid;
      p.set(x + offX, y, C(col));
    }
  }
  // drips hanging over the top rim onto the slab face
  for (const [dx, depth] of drips) {
    if (dx <= start || dx >= end) continue;
    p.set(dx + offX, offY + 1, C(PAL.snowLo));
    if (depth > 1) p.set(dx + offX, offY + 2, C(PAL.snowDeep));
  }
  // little snow dusting rests on the lower-right broken corner
  const cx = plateW - 6, cy = plateH - 6;
  p.set(cx + offX, cy + offY, C(PAL.snowMid));
  p.set(cx - 1 + offX, cy + offY, C(PAL.snow));
  p.set(cx + offX, cy - 1 + offY, C(PAL.snow));
}

function engrave(p, content, mask, plateW, plateH, offX, offY, rng) {
  // 1) dark V-groove
  for (let y = 0; y < plateH; y++) {
    for (let x = 0; x < plateW; x++) {
      if (content[y * plateW + x] !== SOLID) continue;
      if (!mask[y * plateW + x]) continue;
      const fx = x + offX, fy = y + offY;
      // thin top/left wall is deepest, floor slightly warmer
      const above = y > 0 && content[(y - 1) * plateW + x] === SOLID;
      const left = x > 0 && content[y * plateW + x - 1] === SOLID;
      p.set(fx, fy, C(above || left ? PAL.groove : PAL.grooveB));
    }
  }
  // 2) light lower-right lip where the chisel catches the light from upper left
  for (let y = 0; y < plateH; y++) {
    for (let x = 0; x < plateW; x++) {
      if (content[y * plateW + x] === SOLID) continue;
      const px = x - 1, py = y - 1;
      if (px < 0 || py < 0) continue;
      if (content[py * plateW + px] !== SOLID) continue;
      if (!mask[y * plateW + x]) continue;
      const fx = x + offX, fy = y + offY;
      // only inside the flat interior (not on outline / bevel rims)
      const nearEdge = x < 3 || y < 3 || x > plateW - 4 || y > plateH - 4;
      if (nearEdge) continue;
      p.set(fx, fy, C(PAL.lip));
    }
  }
  void rng;
}

/* ---------- tablet definitions ---------- */

const OFF_X = 1;
const OFF_Y = 3;
const PAD_RIGHT = 5;
const PAD_BOTTOM = 4;

const TABLETS = {
  city: {
    plateW: 114,
    plateH: 44,
    textLines: ["ZUR STADT"],
    textY: 18,
    textX: 26,
    textZoneW: 0,
    arrow: { rows: ARROW_LEFT },
    arrowX: 8,
    arrowY: 18,
    icon: { rows: ICON_TOWER },
    iconX: 93,
    iconY: 15,
    cracks: [
      [[100, 5], [102, 7], [102, 9], [104, 11], [104, 13]],
      [[57, 40], [60, 38], [62, 38], [65, 36], [67, 36], [69, 34]],
    ],
  },
  wild: {
    plateW: 136,
    plateH: 44,
    textLines: ["ZUM WILDPFAD"],
    textY: 18,
    textX: 28,
    textZoneW: 0,
    arrow: { rows: ARROW_RIGHT },
    arrowX: 115,
    arrowY: 18,
    icon: { rows: ICON_PAW },
    iconX: 8,
    iconY: 16,
    cracks: [
      [[15, 5], [18, 7], [20, 7], [23, 9], [25, 9]],
      [[97, 39], [100, 37], [102, 37], [105, 35], [107, 35]],
    ],
  },
  mine: {
    plateW: 162,
    plateH: 46,
    textLines: ["ZU DEN", "ROHSTOFFGEBIETEN"],
    textY: 14,
    textX: 22,
    textZoneW: 110,
    arrow: { rows: ARROW_DOWN },
    arrowX: 8,
    arrowY: 19,
    icon: { rows: ICON_PICK },
    iconX: 138,
    iconY: 17,
    cracks: [
      [[43, 5], [45, 7], [48, 7], [51, 9], [53, 9]],
      [[143, 39], [146, 37], [148, 37], [151, 35], [153, 35]],
    ],
  },
};

function buildTablet(name, variant) {
  const cfg = TABLETS[name];
  const { plateW, plateH } = cfg;
  const W = plateW + OFF_X + PAD_RIGHT;
  const H = plateH + OFF_Y + PAD_BOTTOM;
  const rng = mulberry32(4400 + variant * 101);
  const mask = plateMask(plateW, plateH, variant);
  const content = makeContentMask(cfg);
  const p = new Px(W, H);
  drawShadow(p, mask, plateW, plateH, OFF_X, OFF_Y, rng);
  drawPlate(p, mask, plateW, plateH, OFF_X, OFF_Y, rng);
  drawCracks(p, cfg.cracks, mask, plateW, plateH, OFF_X, OFF_Y, content);
  drawMoss(p, plateW, plateH, OFF_X, OFF_Y, variant);
  engrave(p, content, mask, plateW, plateH, OFF_X, OFF_Y, rng);
  drawSnow(p, plateW, plateH, OFF_X, OFF_Y, variant);
  return { px: p, meta: { src: `sign-tablet-${name}.png`, w: W, h: H, plateW, plateH, pad: PAD_RIGHT, offsetX: OFF_X, offsetY: OFF_Y } };
}

export function buildSignTablets() {
  const order = [["city", 0], ["wild", 1], ["mine", 2]];
  const dateien = {};
  const meta = {};
  for (const [name, variant] of order) {
    const { px, meta: m } = buildTablet(name, variant);
    dateien[`sign-tablet-${name}.png`] = px.scaled(2);
    meta[name] = m;
  }
  return { dateien, meta };
}

if (import.meta.main) {
  const root = resolve(import.meta.dir, "..");
  const outDir = resolve(root, "assets/pixel");
  mkdirSync(outDir, { recursive: true });
  const { dateien, meta } = buildSignTablets();
  for (const [file, px] of Object.entries(dateien)) writeFileSync(resolve(outDir, file), px.toPNG());
  writeFileSync(resolve(outDir, "sign-tablets.json"), JSON.stringify(meta, null, 2) + "\n");
  console.log("Runde 45 Steintafeln:");
  for (const [k, m] of Object.entries(meta)) console.log(`  ${m.src} (${m.w}x${m.h} Szenen-px, Platte ${m.plateW}x${m.plateH})`);
}
