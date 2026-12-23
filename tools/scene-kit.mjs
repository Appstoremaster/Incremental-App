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

  const back = { x0a: 44, x1a: 106, y0: 19, x0b: 24, x1b: 126, y1: 34 };
  const front = { x0a: 24, x1a: 126, y0: 34, x0b: 6, x1b: 144, y1: 73 };

  // back roof slope
  fillQuad(p, back, C("#b96445"));
  for (let x = 46; x < 106; x += 6) {
    for (let y = 23; y <= 32; y += 4) {
      if (inQuad(x, y, back)) s(x, y, "#92452f");
      if (inQuad(x + 2, y + 1, back)) s(x + 2, y + 1, "#d17c58");
    }
  }

  // chimney
  r(108, 13, 12, 22, "#8d6c5e");
  for (let by = 16; by < 34; by += 4) {
    for (let bx = 109; bx < 120; bx += 6) {
      const off = (by / 4) % 2 ? 2 : 0;
      if (bx + off < 120) s(bx + off, by, "#755a4e");
      if (bx + 1 + off < 120) s(bx + 1 + off, by + 1, "#a38272");
    }
  }
  r(108, 13, 2, 22, "#a38272");
  r(117, 13, 3, 22, "#6f5549");
  r(105, 10, 18, 4, "#5c4a42");
  r(105, 10, 18, 1, "#816b62");
  s(121, 15, "#4b3b35");
  s(121, 16, "#4b3b35");

  // ridge cap (clean line, nothing sticking out on top)
  r(25, 31, 102, 3, "#d98660");
  r(30, 30, 92, 1, "#f0b08a");
  r(25, 34, 102, 1, "#7a3925");

  // front roof slope
  for (let y = 34; y <= 73; y++) {
    const t = (y - 34) / (73 - 34);
    const xa = Math.round(24 + (6 - 24) * t);
    const xb = Math.round(126 + (144 - 126) * t);
    r(xa, y, xb - xa + 1, 1, "#b45b3e");
  }

  // shingle pattern
  const rows = [37, 43, 49, 55, 61, 67, 72];
  rows.forEach((ry, ri) => {
    for (let x = 8; x < 140; x += 6) {
      const sx = x + (ri % 2 ? 3 : 0);
      for (let k = 0; k < 2; k++) if (inQuad(sx + k, ry, front)) s(sx + k, ry, "#8e432e");
      if (inQuad(sx + 1, ry - 1, front)) s(sx + 1, ry - 1, "#cb7554");
      if (inQuad(sx + 4, ry - 1, front)) s(sx + 4, ry - 1, "#c36b4b");
    }
  });

  // soft shading toward the eave
  for (let y = 61; y <= 73; y++) {
    const [xa, xb] = quadSpan(y, front);
    for (let x = Math.ceil(xa); x <= Math.floor(xb); x++) {
      if ((x + y) % 2 === 0) s(x, y, "#5d2a20", 42);
    }
  }

  // moss patches on the roof
  for (const [cx, cy, rx, ry] of [
    [36, 61, 9, 4],
    [104, 53, 7, 3.5],
    [52, 45, 4, 2],
    [120, 65, 7, 3],
    [64, 68, 5, 2.4],
  ]) {
    for (let y = Math.floor(cy - ry); y <= Math.ceil(cy + ry); y++) {
      for (let x = Math.floor(cx - rx); x <= Math.ceil(cx + rx); x++) {
        const dx = (x - cx) / rx;
        const dy = (y - cy) / ry;
        if (dx * dx + dy * dy <= 1 && inQuad(x, y, front)) {
          s(x, y, dx + dy < -0.4 ? "#98b167" : "#7c9555");
        }
      }
    }
  }

  // little vines hanging from the eave
  for (const [vx, vy, len] of [
    [18, 73, 6],
    [22, 73, 4],
    [131, 73, 5],
  ]) {
    for (let k = 0; k < len; k++) s(vx + (k % 2), vy + k, k % 2 ? "#5f8347" : "#7c9d58");
  }

  // subtle fresh snow: thin line on the ridge, a few soft patches, snow on the chimney cap
  for (let x = 27; x < 126; x++) {
    const wave = Math.sin(x * 0.42) + Math.sin(x * 0.17 + 1.2);
    if (wave > 0.55) {
      s(x, 30, "#ffffff");
      if (wave > 1.15) s(x, 31, "#eef6fb");
      if (wave > 0.95) s(x, 29, "#f7fbfd");
    } else if (wave > 0.1 && (x + 3) % 5 !== 0) {
      s(x, 30, "#e4f0f7");
    }
  }
  const snowPatch = (cx, cy, rx, ry, quad) => {
    for (let y = Math.floor(cy - ry); y <= Math.ceil(cy + ry); y++) {
      for (let x = Math.floor(cx - rx); x <= Math.ceil(cx + rx); x++) {
        const dx = (x - cx) / rx, dy = (y - cy) / ry;
        if (dx * dx + dy * dy <= 1 && inQuad(x, y, quad)) {
          s(x, y, dx + dy < -0.4 ? "#ffffff" : dx + dy > 0.45 ? "#c9dce9" : "#e8f3f9");
        }
      }
    }
  };
  snowPatch(60, 27, 9, 2.2, back);
  snowPatch(96, 28, 6, 1.8, back);
  snowPatch(41, 44, 5.2, 1.5, front);
  snowPatch(111, 47, 4.2, 1.4, front);
  snowPatch(58, 66, 4.6, 1.3, front);
  snowPatch(27, 67, 2.8, 1.2, front);
  // snow on the chimney cap
  r(108, 9, 12, 1, "#f2f8fb");
  s(109, 9, "#ffffff");
  s(110, 9, "#ffffff");
  s(115, 9, "#ffffff");
  s(116, 9, "#e4f0f7");
  s(107, 10, "#e4f0f7");
  s(118, 10, "#d3e5ef");

  // eave board
  r(6, 73, 139, 3, "#ead3a6");
  r(6, 73, 139, 1, "#fff0cc");
  r(8, 76, 135, 2, "#6f4a32");
  for (let bx = 10; bx < 142; bx += 16) r(bx, 77, 3, 3, "#7a4c2f");

  // front wall
  r(22, 79, 106, 25, "#e6c792");
  for (const [tx, ty] of [
    [27, 83],
    [42, 95],
    [52, 88],
    [56, 98],
    [96, 94],
    [99, 85],
    [122, 90],
    [124, 96],
    [35, 91],
    [31, 80],
  ]) {
    s(tx, ty, "#d2b07a");
  }
  // timber frame
  r(20, 79, 110, 3, "#8a5a38");
  r(20, 79, 110, 1, "#b27e51");
  r(20, 102, 110, 3, "#7c4f30");
  r(20, 102, 110, 1, "#96653f");
  for (const px of [20, 53, 93, 126]) {
    r(px, 79, 4, 26, "#8a5a38");
    r(px, 79, 1, 26, "#a9754a");
    r(px + 3, 79, 1, 26, "#6b452b");
  }

  // barn door
  r(59, 83, 32, 22, "#73462a");
  r(59, 83, 32, 1, "#93613d");
  r(62, 86, 26, 19, "#bb8552");
  r(75, 86, 1, 19, "#5c3a23");
  for (const px of [65, 68, 71, 79, 82, 85]) r(px, 86, 1, 19, "#9a6b41");
  r(76, 86, 12, 1, "#d19a63");
  l(63, 102, 73, 88, "#96663d", 1);
  l(77, 88, 87, 102, "#a06e44", 1);
  for (const hy of [90, 99]) {
    r(62, hy, 4, 1, "#3a2f28");
    r(84, hy, 4, 1, "#3a2f28");
    s(65, hy, "#6c5c50");
    s(87, hy, "#6c5c50");
  }
  s(73, 96, "#f0c95f");
  s(76, 96, "#f0c95f");
  s(73, 97, "#8f6a2a");
  s(76, 97, "#8f6a2a");
  // lintel with a little leaf emblem
  r(57, 81, 36, 3, "#6d4327");
  r(57, 81, 36, 1, "#8a5a38");
  s(74, 82, "#9cc07a");
  s(75, 81, "#9cc07a");
  s(76, 81, "#9cc07a");
  s(75, 82, "#6f9452");
  s(76, 82, "#9cc07a");
  s(77, 82, "#6f9452");

  // threshold + stone steps
  r(59, 105, 32, 2, "#b8ad9b");
  r(59, 105, 32, 1, "#d6ccb9");
  r(58, 107, 34, 4, "#c1b6a3");
  r(58, 107, 34, 1, "#ded5c4");
  r(56, 111, 38, 4, "#a99e8b");
  r(56, 114, 38, 1, "#7f7566");
  s(62, 113, "#7f7566");
  s(70, 113, "#7f7566");
  s(79, 113, "#7f7566");
  s(88, 113, "#7f7566");

  // windows with shutters and flower boxes
  const win = (wx, wc) => {
    for (const sx of [wx - 6, wx + 17]) {
      r(sx, 84, 5, 13, "#5f7d55");
      r(sx, 84, 5, 1, "#7a9a6f");
      for (const sy of [87, 90, 93, 95]) r(sx + 1, sy, 3, 1, "#4a6543");
    }
    r(wx, 84, 16, 13, "#f0dcb0");
    r(wx + 1, 84, 14, 1, "#fff0cc");
    r(wx + 2, 86, 12, 9, "#6d99ae");
    r(wx + 2, 86, 12, 1, "#527a8d");
    for (const [dx, dy] of [
      [0, 1],
      [1, 2],
      [0, 3],
      [1, 4],
      [8, 5],
      [9, 6],
      [2, 6],
    ]) {
      s(wx + 2 + dx, 86 + dy, "#a8d0de");
    }
    r(wx + 7, 86, 1, 9, "#ead3a6");
    r(wx + 2, 90, 12, 1, "#ead3a6");
    r(wx - 2, 97, 20, 2, "#a9754a");
    r(wx - 2, 97, 20, 1, "#c99662");
    for (let i = 0; i < 6; i++) {
      const fx = wx + 1 + i * 3;
      s(fx, 98, "#5f8a4c");
      s(fx + 1, 97, "#6f9e58");
      s(fx - 1, 97, "#6f9e58");
      const col = wc[i % wc.length];
      s(fx, 96, col);
      s(fx + 1, 96, col);
      s(fx, 95, col);
      s(fx + 1, 98, "#3f6f42");
    }
    r(wx - 2, 99, 20, 4, "#8a5a38");
    r(wx - 2, 99, 20, 1, "#b17c50");
    r(wx - 2, 102, 20, 1, "#5f3d26");
    s(wx + 2, 101, "#6f4a30");
    s(wx + 9, 101, "#6f4a30");
    s(wx + 16, 101, "#6f4a30");
  };
  win(31, ["#e2694f", "#f2cf5b", "#f6f0e2", "#e2694f", "#f2cf5b", "#e79ec1"]);
  win(103, ["#f2cf5b", "#e2694f", "#e79ec1", "#f6f0e2", "#f2cf5b", "#e2694f"]);

  // dormer on the front slope
  for (let y = 39; y <= 61; y++) {
    const half = (y - 39) * 0.72 + 1.4;
    const xa = Math.round(75 - half);
    const xb = Math.round(75 + half);
    r(xa, y, xb - xa + 1, 1, "#5b2c20");
  }
  for (let y = 40; y <= 60; y++) {
    const half = (y - 40) * 0.68;
    const xa = Math.round(75 - half);
    const xb = Math.round(75 + half);
    r(xa, y, xb - xa + 1, 1, y % 6 === 0 ? "#b96546" : "#c77152");
  }
  for (let y = 44; y <= 58; y += 5) {
    for (let x = 64; x <= 86; x += 5) {
      if (Math.abs(x - 75) < (y - 40) * 0.68 - 1) s(x, y, "#964a33");
    }
  }
  s(75, 40, "#efb08a");
  // light snow dusting on the dormer roof edge
  s(75, 39, "#ffffff");
  s(74, 40, "#f4f9fc");
  s(75, 40, "#ffffff");
  s(76, 40, "#dfeef6");
  for (let y = 41; y <= 48; y++) {
    const half = (y - 39) * 0.72 + 1.4;
    const xa = Math.round(75 - half);
    s(xa, y, y % 3 === 0 ? "#ffffff" : "#eef6fb");
    if (y <= 44) s(xa + 1, y, "#e2eef5");
  }
  r(60, 59, 30, 13, "#3a2a1c");
  r(61, 60, 28, 11, "#e6c792");
  r(61, 60, 28, 1, "#f7e3ba");
  r(64, 61, 22, 8, "#9c6a41");
  r(66, 62, 18, 6, "#6d99ae");
  for (const [dx, dy] of [
    [0, 1],
    [1, 2],
    [0, 3],
    [10, 3],
    [11, 4],
  ]) {
    s(66 + dx, 62 + dy, "#a8d0de");
  }
  r(74, 62, 1, 6, "#ead3a6");
  r(66, 64, 18, 1, "#ead3a6");
  for (let i = 0; i < 5; i++) {
    const fx = 66 + i * 4;
    s(fx, 69, "#5f8a4c");
    s(fx + 1, 68, ["#e2694f", "#f2cf5b", "#f6f0e2", "#e79ec1"][i % 4]);
    s(fx + 1, 69, "#6f9e58");
  }
  r(63, 70, 26, 3, "#8a5a38");
  r(63, 70, 26, 1, "#b17c50");
  r(63, 72, 26, 1, "#5f3d26");

  // grass and snow tufts at the foot of the walls so the house sits in the meadow
  const tuft = (tx, ty, col, light) => {
    s(tx, ty, col);
    s(tx, ty - 1, light);
    s(tx + 1, ty - 1, col);
    s(tx - 1, ty, col);
  };
  for (const [tx, ty] of [[13, 107], [17, 108], [24, 108], [31, 109], [103, 109], [110, 108], [118, 108], [126, 109], [133, 107], [137, 108]]) {
    tuft(tx, ty, "#5c8742", "#9dc47c");
  }
  for (const [tx, ty] of [[12, 109], [22, 110], [34, 110], [106, 110], [120, 110], [134, 109]]) s(tx, ty, "#7ba553");
  // small snow remnants at the corners
  e(20, 110, 5.5, 1.7, "#e6f1f8");
  e(126, 110, 6, 1.8, "#e6f1f8");
  s(22, 110, "#ffffff");
  s(121, 110, "#ffffff");

  p.outline(OUTLINE);

  // soft chimney smoke (after outline)
  e(112, 5, 2.6, 2.2, "#ece4d7", 205);
  e(117, 1.6, 1.8, 1.5, "#ece4d7", 145);
  s(111, 4, "#ffffff", 190);

  return p;
}

/* ---------- ground details ---------- */

function grassBlades(p, rng, n, x0, y0, x1, y1, avoid = null) {
  const cols = ["#86b05c", "#7ba553", "#5c8742", "#95ba66", "#6f9a4d", "#7ea95a"];
  for (let i = 0; i < n; i++) {
    const x = Math.round(x0 + rng() * (x1 - x0));
    const y = Math.round(y0 + rng() * (y1 - y0));
    if (avoid && avoid(x, y)) continue;
    const c = C(cols[(rng() * cols.length) | 0]);
    p.set(x, y, c);
    if (rng() < 0.5) p.set(x, y - 1, c);
    if (rng() < 0.24) p.set(x + 1, y - 1, C(cols[(rng() * cols.length) | 0]));
    if (rng() < 0.08) p.set(x - 1, y, C("#a7cc7a"));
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
