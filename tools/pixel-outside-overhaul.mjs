import { Px, C, mulberry32 } from "./pixel-lib.mjs";

/* ============================================================
   Runde 51: 2,5D-Overhaul für Steinbruch und Holzfällerlager
   ------------------------------------------------------------
   Nicht-destruktiv: pixel-outside.mjs behält seinen alten Aufbau.
   Über OUTSIDE_ART (siehe pixel-outside.mjs) lässt sich das alte
   Bild jederzeit wieder einschalten.

   PALETTE (dokumentiert, für beide Orte verbindlich)
   ------------------------------------------------------------
   Vorbilder: Winter Wonderland + Resurrect 64 (Schnee/Kälte),
   Endesga 32 (Stein/Schatten), Apollo (ruhige Hölzer).
   Regel: Licht von oben links. Flächen oben = hell, Frontflächen
   = mittel, rechte Seiten = Schatten. Schatten kippen nach
   Blauviolett, Lichter nach Warmgelb. Ferne Ebenen (Hügel) sind
   schon im Bestand entsättigt; das Spielfeld bleibt voll gesättigt.

   Gemeinsam (ganze Welt):
     Schnee   #ffffff → #f4f9fc → #e8f2f5 → #c3d7e8 → #9db9cb
     Kontur   #25372f (kalt) / #32200f (warm)
     Wiese    #86a873 (Bestand)

   Steinbruch – kühl, hell, niedrige Sättigung, Akzent Eisblau:
     Fels     #e9f1f4 → #cbd8e1 → #aabac8 → #8fa1b4 → #7386a0 → #566a86
     Fels-Tinte #3b4c68 (Fugen, Kanten)
     Boden    #d4dde2 → #bcc8d1 → #a3b1bd → #8b9aa9 → #738394 → #5d6d80
     Eis      #e6fbf8 → #a9e6e0 → #7cc9cf → #569fb3 (nur Pfütze/Risse)

   Holzfällerlager – warm, mittlere Helligkeit, höhere Sättigung, Akzent Bernstein:
     Holz hell #f3ddb0 → #d9b47c → #b98a55 → #9c7145 → #77522f → #523621 (Tinte #32200f)
     Altholz   #93755a → #775b42 → #5d4433 → #3f2d21
     Dach      #7b564b → #5c3d36 → #472d29 → #362220
     Erde      #c0a077 → #a98a62 → #8e7150 → #6f5840 → #54412f
     Sägemehl  #f6e3b4 → #ecd3a0 → #d3b47c → #b08c58
     Licht     #ffe7a6 → #ffd98a → #ffcf7a → #f39a3a (Laternen)
   ============================================================ */

export const OUTSIDE_PALETTE = {
  snow: { hi: "#ffffff", lit: "#f4f9fc", mid: "#e8f2f5", shade: "#c3d7e8", deep: "#9db9cb" },
  quarry: {
    rock: ["#e9f1f4", "#cbd8e1", "#aabac8", "#8fa1b4", "#7386a0", "#566a86"],
    ink: "#3b4c68",
    floor: { hi: "#d4dde2", light: "#bcc8d1", base: "#a3b1bd", mid: "#8b9aa9", dark: "#738394", deep: "#5d6d80" },
    ice: { hi: "#e6fbf8", light: "#a9e6e0", base: "#7cc9cf", dark: "#569fb3" },
  },
  camp: {
    wood: { hi: "#f3ddb0", light: "#d9b47c", base: "#b98a55", mid: "#9c7145", dark: "#77522f", deep: "#523621", ink: "#32200f" },
    old: { light: "#93755a", base: "#775b42", dark: "#5d4433", deep: "#3f2d21" },
    roof: { light: "#7b564b", base: "#5c3d36", dark: "#472d29", deep: "#362220" },
    earth: { hi: "#c0a077", light: "#a98a62", base: "#8e7150", dark: "#6f5840", deep: "#54412f" },
    sawdust: { hi: "#f6e3b4", base: "#ecd3a0", shade: "#d3b47c", dark: "#b08c58" },
    amber: { glow: "#ffe7a6", light: "#ffd98a", base: "#ffcf7a", deep: "#f39a3a" },
  },
};

const SNOW = OUTSIDE_PALETTE.snow;
const ROCK = OUTSIDE_PALETTE.quarry.rock;
const ROCK_INK = OUTSIDE_PALETTE.quarry.ink;
const ICE = OUTSIDE_PALETTE.quarry.ice;
const WOOD = OUTSIDE_PALETTE.camp.wood;
const OLD = OUTSIDE_PALETTE.camp.old;
const ROOF = OUTSIDE_PALETTE.camp.roof;
const EARTH = OUTSIDE_PALETTE.camp.earth;
const SAWDUST = OUTSIDE_PALETTE.camp.sawdust;
const AMBER = OUTSIDE_PALETTE.camp.amber;

const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const lerp = (a, b, t) => a + (b - a) * t;

function interp(pts, x) {
  if (x <= pts[0][0]) return pts[0][1];
  for (let i = 1; i < pts.length; i++) {
    if (x <= pts[i][0]) {
      const [x0, y0] = pts[i - 1];
      const [x1, y1] = pts[i];
      return y0 + ((y1 - y0) * (x - x0)) / (x1 - x0);
    }
  }
  return pts[pts.length - 1][1];
}

function hash2(x, y, s) {
  const v = Math.sin(x * 127.1 + y * 311.7 + s * 74.7) * 43758.5453;
  return v - Math.floor(v);
}

function pointInPoly(pts, x, y) {
  let hit = false;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
    const xi = pts[i][0], yi = pts[i][1], xj = pts[j][0], yj = pts[j][1];
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) hit = !hit;
  }
  return hit;
}

// scanline fill with a painter function; painter returns a colour array or null
function paintPoly(p, pts, painter) {
  let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
  for (const [x, y] of pts) {
    x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y);
  }
  for (let y = Math.floor(y0); y <= Math.ceil(y1); y++) {
    for (let x = Math.floor(x0); x <= Math.ceil(x1); x++) {
      if (!pointInPoly(pts, x, y)) continue;
      const col = painter(x, y);
      if (col) p.set(x, y, col);
    }
  }
}

/* ---------- rock primitives (2.5D: top face, lit front, shaded right) ---------- */

// angular raw boulder: slightly leaning boxy shape, snow-dusted flat top, lit front with chiselled facets, shaded right return
function rawRock(p, cx, baseY, w, h, seed, opt = {}) {
  const rx = w / 2, ry = h;
  const cy = baseY - ry;
  const snow = opt.snow === undefined ? 0.45 : opt.snow;
  const fresh = opt.fresh === true;
  if (opt.shadow !== false) p.ellipse(cx + Math.max(2, rx * 0.16), baseY + 0.4, rx * 0.96, Math.max(2, h * 0.2), C("#1c2838", 76));
  const inside = (x, y) => {
    const ny = (y - cy) / ry;
    const nx = (x - cx) / rx + 0.1 * ny; // slight lean for a natural profile
    if (Math.abs(nx) >= 1 || Math.abs(ny) >= 1) return false;
    const e = Math.pow(Math.abs(nx), 3.2) + Math.pow(Math.abs(ny), 3.0);
    if (e > 1.02) return false;
    if (ny < -0.46 && (nx > 0.56 || nx < -0.76)) return false; // asymmetric cut shoulders
    if (ny > 0.6 && Math.abs(nx) > 0.93) return false; // tucked base
    return true;
  };
  const edge = (x, y) => inside(x, y) && (!inside(x - 1, y) || !inside(x + 1, y) || !inside(x, y - 1) || !inside(x, y + 1));
  const topAt = (nx) => -0.38 + 0.12 * nx + 0.05 * Math.sin(seed * 1.7 + nx * 2.6);
  const rightAt = (ny) => 0.34 + 0.2 * ny;
  for (let y = Math.floor(baseY - h) - 1; y <= Math.ceil(baseY) + 1; y++) {
    for (let x = Math.floor(cx - rx) - 2; x <= Math.ceil(cx + rx) + 2; x++) {
      if (!inside(x, y)) continue;
      const ny = (y - cy) / ry;
      const nx = (x - cx) / rx + 0.1 * ny;
      if (edge(x, y)) { p.set(x, y, C(ROCK_INK)); continue; }
      let col;
      const tl = topAt(nx);
      if (ny < tl) {
        // top face: snow clusters over pale rock
        const sn = snow > 0 && hash2(x >> 1, y >> 1, seed) < snow + 0.12;
        if (sn) col = ny < tl - 0.2 && nx < 0.05 ? SNOW.hi : nx > 0.22 ? SNOW.shade : SNOW.lit;
        else col = nx < 0 ? ROCK[1] : ROCK[2];
      } else if (nx > rightAt(ny)) {
        // shaded right return
        col = ny < -0.05 ? ROCK[4] : ROCK[5];
      } else {
        // front face: lit from upper left, darker toward the foot
        col = nx < -0.2 ? ROCK[2] : ROCK[3];
        if (ny > 0.3) col = nx > -0.05 ? ROCK[4] : ROCK[3];
        if (ny > 0.78) col = ROCK[4];
        if (ny > 0.94) col = ROCK[5];
        if (fresh) {
          // freshly worked face: crisp pale facet and a dark undercut
          if (ny > tl + 0.12 && ny < 0.72 && nx > -0.42 && nx < 0.16) col = nx < -0.05 ? ROCK[1] : ROCK[2];
          if (Math.abs(nx - 0.24) < 0.08 && ny > tl + 0.15 && ny < 0.82) col = ROCK[4];
          if (Math.abs(ny - 0.55) < 0.06 && nx > -0.35 && nx < 0.2) col = ROCK[3];
        }
      }
      p.set(x, y, C(col));
    }
  }
  // bright sunlit rim pixels along the upper-left corner
  for (let y = Math.floor(baseY - h); y <= Math.ceil(baseY); y++) {
    for (let x = Math.floor(cx - rx) - 1; x <= Math.ceil(cx + rx) + 1; x++) {
      if (!inside(x, y) || edge(x, y)) continue;
      const ny = (y - cy) / ry;
      const nx = (x - cx) / rx + 0.1 * ny;
      const tl = topAt(nx);
      if (ny < tl && nx < 0.1 && (edge(x - 1, y) || edge(x, y - 1))) p.set(x, y, C(ROCK[0]));
      if (ny >= tl && ny < tl + 0.12 && edge(x, y - 1)) p.set(x, y, C(ROCK[0]));
    }
  }
  // cracks on the front face
  const cr = mulberry32(seed * 17 + 3);
  for (let k = 0; k < 2; k++) {
    let x = Math.round(cx + (cr() - 0.55) * rx * 0.7);
    let y = Math.round(cy + ry * (0.1 + cr() * 0.3));
    const len = 2 + Math.floor(cr() * 3);
    for (let i = 0; i < len; i++) {
      if (inside(x, y) && !edge(x, y)) p.set(x, y, C(ROCK_INK, 200));
      x += cr() < 0.5 ? 1 : -1;
      y += 1;
    }
  }
}

// dressed ashlar block in cavalier oblique: front face, top face, right return (shaded), optional snow cap
function ashlar(p, cx, baseY, w, h, seed, opt = {}) {
  const sk = Math.max(2, Math.round(w * 0.24));
  const td = Math.max(2, Math.round(h * 0.32));
  const fw = w - sk, fh = h - td;
  const x0 = Math.round(cx - w / 2), yb = Math.round(baseY);
  const yf = yb - fh, yt = yf - td;
  const xr = x0 + fw;
  const top = [[x0, yf], [x0 + sk, yt], [xr + sk, yt], [xr, yf]];
  const right = [[xr, yf], [xr + sk, yt], [xr + sk, yt + fh], [xr, yb]];
  if (opt.shadow !== false) p.ellipse(cx + 2, yb + 0.3, w * 0.56, Math.max(1.6, h * 0.17), C("#1c2838", 72));
  paintPoly(p, right, (x, y) => {
    const t = (y - yt) / Math.max(1, fh + td);
    return C(t > 0.74 ? ROCK[5] : t > 0.4 ? ROCK[4] : ROCK[3]);
  });
  for (let y = yf; y <= yb; y++) {
    for (let x = x0; x <= xr; x++) {
      let col = ROCK[2];
      if (y === yf) col = ROCK[1];
      else if (x === x0) col = ROCK[1];
      else if (x === xr) col = ROCK[4];
      else if (y >= yb - 1) col = ROCK[4];
      else if (y >= yb - 3) col = ROCK[3];
      if (y > yf + 1 && y < yb - 3 && hash2(x >> 1, y, seed) > 0.9) col = ROCK[3];
      p.set(x, y, C(col));
    }
  }
  // chisel marks (short diagonal ticks on the front face)
  if (opt.marks) {
    for (const [ox, oy] of [[0.28, 0.4], [0.52, 0.62], [0.68, 0.36]]) {
      const mx = Math.round(x0 + fw * ox), my = Math.round(yf + fh * oy);
      p.set(mx, my, C(ROCK[4]));
      p.set(mx + 1, my + 1, C(ROCK[4]));
    }
  }
  // top face
  const snowTop = opt.snow === true;
  paintPoly(p, top, (x, y) => {
    const row = y - yt;
    if (snowTop) {
      if (row === 0) return C(SNOW.hi);
      if (row === td - 1) return C(SNOW.shade);
      return C(hash2(x >> 1, y, seed + 3) > 0.84 ? SNOW.mid : SNOW.lit);
    }
    if (y === yt) return C(ROCK[1]);
    if (x < x0 + sk + 1) return C(ROCK[1]);
    return C(ROCK[2]);
  });
  // crisp edges: front/top chisel edge, top-left diagonal, back edge, right seam
  for (let x = x0; x <= xr; x++) p.set(x, yf, C(ROCK[0]));
  for (let t = 0; t <= sk; t++) {
    const yy = Math.round(lerp(yf, yt, t / sk));
    p.set(x0 + t, yy, C(ROCK[0]));
    p.set(xr + t, yy, C(ROCK[4]));
  }
  for (let x = x0 + sk; x <= xr + sk; x++) p.set(x, yt, C(snowTop ? SNOW.hi : ROCK[0]));
  for (let y = yf + 1; y <= yb; y++) p.set(xr, y, C(ROCK_INK));
  for (let x = x0; x <= xr; x++) p.set(x, yb, C(ROCK_INK));
  for (let t = 0; t <= sk; t++) p.set(xr + t, Math.round(yb - (t * td) / sk), C(ROCK_INK));
}

/* ---------- timber primitives ---------- */

// horizontal log: bark body with lit top and shaded bottom, cut face (rings) on left or right end
function bigLog(p, x0, y0, len, th, opt = {}) {
  const end = opt.end || "right";
  const snow = opt.snow === true;
  const x = Math.round(x0), y = Math.round(y0), w = Math.round(len), t = Math.round(th);
  if (opt.shadow !== false) p.rect(x - 1, y + t, w + 2, Math.max(1, Math.round(t * 0.22)), C("#3a2b1c", 62));
  // bark body
  p.rect(x, y, w, t, C(WOOD.dark));
  p.rect(x, y, w, Math.min(2, t - 2), C("#b08556"));
  p.rect(x, y, w, 1, C("#c89a63"));
  p.rect(x, y + t - 2, w, 2, C("#4f3520"));
  const rng = mulberry32((x0 * 13 + y0 * 7 + len) | 0);
  for (let gx = x + 4; gx < x + w - 3; gx += 5 + Math.floor(rng() * 3)) {
    const gy = y + 2 + Math.floor(rng() * Math.max(1, t - 5));
    p.set(gx, gy, C("#5f4128"));
    p.set(gx + 1, gy + 1, C("#9c7044"));
    if (rng() < 0.5) p.set(gx - 1, gy + 2, C("#68462c"));
  }
  // knot
  if (t >= 7) {
    const kx = x + Math.round(w * (0.35 + rng() * 0.2)), ky = y + 3;
    p.rect(kx, ky, 2, 2, C("#5a3c26"));
    p.set(kx, ky, C("#8a603a"));
  }
  // cut face with growth rings
  const ex = end === "left" ? x : x + w - 1;
  const dir = end === "left" ? -1 : 1;
  p.ellipse(ex, y + t / 2, 2.9, t / 2 + 0.6, C("#46301f"));
  p.ellipse(ex + dir * 0.2, y + t / 2, 2.2, t / 2 - 0.5, C("#e8cfa1"));
  p.ellipse(ex + dir * 0.2, y + t / 2, 1.3, t / 2 - 1.4, C("#c49a60"));
  p.set(ex + dir * 0.2, Math.round(y + t / 2), C("#94703f"));
  p.set(Math.round(ex + dir * 0.2) - 1, Math.round(y + t / 2) - 1, C("#f6e0b0"));
  if (snow) {
    for (let sx = x + 3; sx < x + w - 3; sx++) {
      if (Math.sin(sx * 0.6 + x0) + Math.sin(sx * 0.23) > -0.35) {
        p.set(sx, y - 1, C(SNOW.mid));
        if (Math.sin(sx * 0.8 + 1) > 0.1) p.set(sx, y - 2, C(SNOW.hi));
      }
    }
    p.set(x + 5, y - 1, C(SNOW.hi));
  }
}

// stacked logs, pyramid of rows (bottom row has the most logs, lying end to end)
function logStack(p, cx, baseY, len, th, rows, seed, opt = {}) {
  p.ellipse(cx + 3, baseY, len * (rows * 0.5) + 2, Math.max(2, th * 0.3), C("#2c281c", 66));
  for (let r = 0; r < rows; r++) {
    const n = rows - r;
    const y = Math.round(baseY - th * (r + 1) + r * 0.5);
    const xStart = Math.round(cx - (n * len) / 2);
    for (let i = 0; i < n; i++) {
      const flip = (i + r + seed) % 2 === 0;
      bigLog(p, xStart + i * len, y, len, th, { end: flip ? "left" : "right", snow: opt.snow && r === rows - 1, shadow: false });
    }
    if (opt.snow && r === rows - 1) {
      for (let sx = xStart + 4; sx < xStart + n * len - 4; sx += 1) {
        if (Math.sin(sx * 0.5 + seed) + Math.sin(sx * 0.21 + 1) > 0.1) p.set(sx, y - 1, C(SNOW.mid));
        if (Math.sin(sx * 0.7 + seed) > 0.5) p.set(sx, y - 2, C(SNOW.hi));
      }
    }
  }
}

// neatly stacked split firewood seen from the cut side (rows of small round ends)
function roundStack(p, cx, baseY, cols, rows, r, seed, opt = {}) {
  const step = r * 2 - 0.6;
  p.ellipse(cx + 2, baseY + 0.2, cols * r + 1, 2.4, C("#2c281c", 66));
  for (let row = 0; row < rows; row++) {
    const n = cols - row;
    const y = baseY - r - row * (step - 0.4);
    const xStart = cx - (n * step) / 2 + step / 2;
    for (let i = 0; i < n; i++) {
      const x = xStart + i * step;
      const tone = (i * 7 + row * 13 + seed) % 3;
      p.ellipse(x, y, r + 0.4, r + 0.4, C("#4a3120"));
      p.ellipse(x, y, r, r, C(tone === 0 ? "#ead2a4" : "#e0c393"));
      p.ellipse(x, y, r * 0.55, r * 0.55, C(tone === 1 ? "#cfa76d" : "#c49a60"));
      p.set(Math.round(x - r * 0.45), Math.round(y - r * 0.4), C("#f8e7c0"));
      if (tone === 2) { p.set(Math.round(x), Math.round(y), C("#7a5a34")); p.set(Math.round(x + 0.6), Math.round(y + 0.4), C("#7a5a34")); }
    }
  }
  if (opt.snow !== false) {
    const yTop = baseY - r - (rows - 1) * (step - 0.4) - r;
    for (let sx = cx - cols * 0.55 * r; sx <= cx + cols * 0.55 * r; sx++) {
      if (Math.sin(sx * 0.7 + seed) + Math.sin(sx * 0.3) > -0.2) p.set(Math.round(sx), Math.round(yTop) - 1, C(SNOW.mid));
      if (Math.sin(sx * 0.9 + 1 + seed) > 0.35) p.set(Math.round(sx), Math.round(yTop) - 2, C(SNOW.hi));
    }
  }
}

/* ============================================================
   STEINBRUCH – terrassierte Felsarena (Grundriss + Höhenstufen)
   Licht von oben links: rechte Rückseite der Wand ist sonnig,
   linke Rückseite im Schatten, Frontflächen mittel.
   ============================================================ */
const Q_PTS = [[26, 204], [27, 190], [34, 185], [36, 174], [48, 165], [50, 157], [66, 152], [82, 146], [96, 138], [112, 134], [132, 130], [150, 134], [158, 140], [176, 146], [184, 152], [192, 162], [195, 174], [200, 179], [202, 204]];
const QX0 = 26, QX1 = 202;
const qArc = (x) => Math.sin(Math.PI * clamp((x - QX0) / (QX1 - QX0), 0, 1));
const qRim = (x) => interp(Q_PTS, x);
const qTop = (x) => qRim(x) - (6 + 7 * Math.pow(qArc(x), 0.6));
const qD1 = (x) => 8 + 18 * Math.pow(qArc(x), 0.5);
const qBench = (x) => 3 + 8 * Math.pow(qArc(x), 0.5);
const qD2 = (x) => 4 + 11 * Math.pow(qArc(x), 0.72);
const qB1 = (x) => qRim(x) + qD1(x);
const qB2 = (x) => qB1(x) + qBench(x);
const qFloor = (x) => qB2(x) + qD2(x);

// gravel apron of the quarry floor (drawn before the paths)
export function drawQuarryGround(p, kit) {
  const { groundPatch } = kit;
  groundPatch(p, 114, 246, 88, 43, [[1.0, ["#3b4954", 90]], [0.96, "#74848d"], [0.9, "#8b9a9e"], [0.8, "#a1afad"], [0.64, "#b5c0b8"]], 11);
  groundPatch(p, 60, 222, 34, 15, [[0.96, ["#485761", 78]], [0.88, "#7e8f96"], [0.72, "#94a3a5"]], 13);
  groundPatch(p, 168, 228, 44, 22, [[0.96, ["#43525c", 78]], [0.88, "#7f8f96"], [0.72, "#96a4a5"]], 17);
  groundPatch(p, 118, 206, 52, 13, [[0.95, ["#4c5b66", 74]], [0.85, "#84939a"]], 19);
  groundPatch(p, 134, 238, 36, 14, [[0.9, ["#c6cfca", 86]], [0.6, ["#d3dad3", 96]]], 23);
  // gravel bowl right up to the cliff foot, so the wall sits in the pit instead of above the meadow
  const floorBottom = (x) => {
    const dx = (x - 114) / 93;
    if (Math.abs(dx) >= 1) return -1;
    return Math.round(247 + 43 * Math.sqrt(1 - dx * dx) * (0.92 + 0.08 * Math.sin(x * 0.27 + 1)));
  };
  for (let x = QX0 - 2; x <= QX1 + 2; x++) {
    const cx2 = clamp(x, QX0, QX1);
    const top = Math.round(qFloor(cx2)) - 1;
    const bottom = floorBottom(x);
    if (bottom <= top) continue;
    for (let y = top; y <= bottom; y++) {
      const rel = (y - top) / Math.max(1, bottom - top);
      const wave = Math.sin(x * 0.09 + 0.6) + Math.sin(x * 0.23 + y * 0.17);
      let col = rel < 0.15 ? "#6b7b84" : rel < 0.36 ? "#80909a" : rel < 0.72 ? "#93a2a5" : "#a4b2b0";
      if (rel > 0.3 && rel < 0.86 && wave > 0.7) col = rel < 0.55 ? "#a6b3b1" : "#b7c2bd";
      if (rel > 0.9) col = "#6d7d82";
      if (y >= bottom - 2 && ((x * 5 + y * 7) & 3) === 0) continue; // dithered lower rim
      if (hash2(x >> 1, y >> 1, 7) > 0.9) col = "#9eaca9";
      p.set(x, y, C(col));
    }
  }
  // fine gravel speckles on the apron
  const rng = mulberry32(0x511);
  for (let i = 0; i < 300; i++) {
    const a = rng() * Math.PI * 2, rad = Math.sqrt(rng());
    const x = Math.round(124 + Math.cos(a) * rad * 80);
    const y = Math.round(242 + Math.sin(a) * rad * 38);
    if (y < qFloor(clamp(x, QX0, QX1)) + 1) continue;
    const pick = rng();
    if (pick < 0.36) p.set(x, y, C("#c6cfca"));
    else if (pick < 0.58) p.set(x, y, C("#85938f"));
    else if (pick < 0.74) { p.set(x, y, C("#d8ded7")); p.set(x + 1, y, C("#aeb9b4")); }
    else if (pick < 0.88) p.set(x, y, C("#6c7b7c"));
    else { p.set(x, y, C("#a8b3ae")); p.set(x, y + 1, C("#79878a")); }
  }
}

// snow-covered top plateau behind the rim (high ground): snow with bare rock shelves
function qDrawPlateau(p, kit) {
  const { snowDrift } = kit;
  for (let x = QX0; x <= QX1; x++) {
    const yt = Math.round(qTop(x)), yr = Math.round(qRim(x));
    const depth = yr - yt;
    for (let y = yt; y < yr; y++) {
      const rel = depth <= 1 ? 0.85 : (y - yt) / depth;
      let col = rel < 0.5 ? SNOW.lit : SNOW.mid;
      const wave = Math.sin(x * 0.13 + 0.8) + Math.sin(x * 0.31 + 1.9);
      if ((wave > 0.7 && rel > 0.2) || (hash2(x >> 2, y >> 1, 3) > 0.8 && rel > 0.35)) {
        col = rel < 0.5 ? "#cbd8e1" : "#a9b9c7";
        if (rel > 0.86) col = "#8fa1b4";
      } else {
        const h = hash2(x >> 1, y, 9);
        if (h > 0.9) col = SNOW.shade;
        else if (h < 0.06) col = SNOW.mid;
      }
      if (rel > 0.82) col = SNOW.hi;
      if (y >= yr - 1) col = SNOW.hi;
      p.set(x, y, C(col));
    }
  }
  // small snow drifts at the back edge (kept tight so the cap does not spill over the wall)
  snowDrift(p, 62, Math.round(qTop(62)) + 2, 11, 3, 0.75);
  snowDrift(p, 118, Math.round(qTop(118)) + 2, 13, 3, 0.75);
  snowDrift(p, 164, Math.round(qTop(164)) + 2, 10, 2.6, 0.7);
  // rock noses poking through the snow on the plateau
  rawRock(p, 52, Math.round(qRim(52)) - 1, 16, 9, 301, { snow: 0.6, shadow: false });
  rawRock(p, 61, Math.round(qRim(61)) - 1, 9, 6, 305, { snow: 0.45, shadow: false });
  rawRock(p, 153, Math.round(qRim(153)) - 1, 18, 9, 303, { snow: 0.6, shadow: false });
  // a few grass tufts at the back edge
  for (const [tx, ty] of [[50, 0], [84, 0], [108, 0], [133, 0], [176, 0], [190, 0]]) {
    const y = Math.round(qTop(tx));
    p.set(tx, y - 1, C("#8aa37a")); p.set(tx + 1, y, C("#6d8a5a")); p.set(tx - 1, y, C("#a3bf95"));
    if (ty) p.set(tx + 2, y - 1, C("#7f9a6a"));
  }
}

// one rock face of the quarry (tier 1 = upper wall, tier 2 = lower wall)
// faceted blocks with leaning joints, lit top edge, strata ledges, cracks and snow-shadowed top
function qDrawFace(p, o) {
  const rng = mulberry32(o.seed);
  const joints = [];
  let jx = QX0;
  while (true) {
    jx += 7 + Math.floor(rng() * 7);
    if (jx > QX1 - 7) break;
    const side = clamp((jx - 116) / 80, -1, 1);
    joints.push({ x: jx, lean: side * (0.9 + rng() * 1.3) });
  }
  const blocks = [];
  let px = QX0, pl = 0;
  for (let k = 0; k <= joints.length; k++) {
    const j = joints[k];
    const xR = j ? j.x : QX1, lR = j ? j.lean : 0;
    blocks.push({ xL: px, lL: pl, xR, lR, tone: [-1, 0, 0, 1, 0, 0, -1, 1, 0][Math.floor(rng() * 9)], ledge: 0.28 + rng() * 0.34, crack: rng(), crackX: 0.25 + rng() * 0.5, mark: rng(), _l: 0, _r: 0 });
    px = xR; pl = lR;
  }
  const yMin = 126, yMax = 202;
  for (let y = yMin; y <= yMax; y++) {
    for (let x = QX0; x <= QX1; x++) {
      const yr = o.tier === 2 ? qB2(x) : qRim(x);
      const fh = o.tier === 2 ? qD2(x) : qD1(x);
      if (fh < 0.9) continue;
      const fy = Math.round(yr), fbh = Math.round(yr + fh);
      if (y < fy || y >= fbh) continue;
      const v = clamp((y - yr) / fh, 0, 1);
      let B = null;
      for (const bb of blocks) {
        const l = Math.round(bb.xL + bb.lL * v), r = Math.round(bb.xR + bb.lR * v);
        if (x >= l && x < r) { B = bb; bb._l = l; bb._r = r; break; }
      }
      if (!B) { p.set(x, y, C(ROCK_INK)); continue; }
      const sideRaw = clamp((x - 116) / 84, -1, 1);
      const side = Math.sign(sideRaw) * Math.pow(Math.abs(sideRaw), 1.6);
      const u = (x - B._l) / Math.max(1, B._r - B._l);
      let level = o.base - side * o.orientAmt + B.tone * o.toneAmt + v * o.vAmt;
      if (u < 0.1) level -= 0.75; else if (u > 0.88) level += 0.85;
      if (y === fy) level += 0.95 - side * 0.55;
      if (o.shadowRows && y <= fy + o.shadowRows) level += 1.15;
      const ci = Math.round(clamp(level, 0, 5));
      let col = ROCK[ci];
      let changed = false;
      if (B.mark > 0.22 && Math.abs(v - B.ledge) < 0.055 && u > 0.14 && u < 0.82) {
        col = ROCK[clamp(ci - 1, 0, 5)]; changed = true;
      } else if (B.mark > 0.22 && v - B.ledge >= 0.055 && v - B.ledge < 0.13 && u > 0.18 && u < 0.86) {
        col = ROCK[clamp(ci + 1, 0, 5)]; changed = true;
      }
      if (!changed && B.crack > 0.5) {
        const cv = 0.16 + B.crack * 0.18;
        const cu = B.crackX + Math.sin(v * 26 + B.crack * 9) * 0.07;
        if (v > cv && v < cv + 0.44 && Math.abs(u - cu) < 0.05) { col = ROCK[clamp(ci + 2, 0, 5)]; changed = true; }
      }
      if (!changed) {
        const h = hash2(x, y, o.seed);
        if (h > 0.945) col = ROCK[clamp(ci - 1, 0, 5)];
        else if (h < 0.035) col = ROCK[clamp(ci + 1, 0, 5)];
      }
      p.set(x, y, C(col));
    }
  }
}

// middle bench: flat rock shelf between the two faces (light top plane, snow patches, front lip)
function qDrawBench(p) {
  for (let x = QX0; x <= QX1; x++) {
    const y1 = Math.round(qB1(x)), y2 = Math.round(qB2(x));
    const depth = y2 - y1;
    if (depth < 1) continue;
    for (let y = y1; y < y2; y++) {
      const rel = (y - y1) / depth;
      let col = rel < 0.26 ? "#dfe8ec" : rel < 0.62 ? "#c6d3db" : rel < 0.84 ? "#b0c0cd" : "#e8eff3";
      const wave = Math.sin(x * 0.17 + 1.4) + Math.sin(x * 0.43 + 0.3);
      const sn = wave + (0.5 - rel) * 0.7;
      if (sn > 0.78) {
        if (rel < 0.3) col = SNOW.hi;
        else if (rel < 0.76) col = SNOW.lit;
        else col = sn < 0.64 ? SNOW.shade : SNOW.mid;
      } else {
        if (hash2(x >> 1, y, 5) > 0.88) col = "#c2cfd9";
        if (Math.abs(rel - 0.52) < 0.09 && ((x + 3) % 11) < 7) col = "#8fa1b4";
        if (rel > 0.84) col = "#eef4f6";
      }
      p.set(x, y, C(col));
    }
  }
}

function quarryLadder(p, x, yBottom, yTop) {
  const h = yBottom - yTop;
  for (let t = 0; t <= h; t++) {
    const yy = yBottom - t;
    const xx = Math.round(x + (4 * t) / h);
    p.set(xx, yy, C(WOOD.light)); p.set(xx + 1, yy, C(WOOD.dark));
    p.set(xx + 3, yy, C(WOOD.base)); p.set(xx + 4, yy, C(WOOD.deep));
  }
  for (let t = 3; t < h; t += 4) {
    const yy = yBottom - t;
    const xx = Math.round(x + (4 * t) / h);
    p.rect(xx, yy, 5, 1, C(WOOD.base));
    p.set(xx + 1, yy, C(WOOD.hi));
  }
  p.set(x + 4, yTop - 1, C(SNOW.hi)); p.set(x + 5, yTop - 1, C(SNOW.mid));
}

function quarryPuddle(p, cx, cy) {
  p.ellipse(cx + 1, cy + 0.6, 13, 4.6, C("#1c2838", 84));
  p.ellipse(cx, cy, 12.5, 4.3, C("#3d516b"));
  p.ellipse(cx, cy, 11.5, 3.7, C(ICE.dark));
  p.ellipse(cx - 1, cy - 0.2, 9.8, 2.9, C(ICE.base));
  p.ellipse(cx - 2, cy - 0.6, 7.6, 2.1, C(ICE.light));
  p.ellipse(cx - 3.5, cy - 1.0, 4.4, 1.2, C(ICE.hi));
  p.line(cx - 6, cy + 0.4, cx - 1, cy + 1.0, C(ICE.dark), 1);
  p.line(cx + 2, cy - 1.2, cx + 6, cy - 0.2, C("#8fd6dc"), 1);
  p.ellipse(cx - 9, cy + 1.6, 3.6, 1.2, C(SNOW.lit));
  p.ellipse(cx + 8, cy + 1.2, 3.0, 1.1, C(SNOW.mid));
  p.set(cx - 10, cy + 1, C(SNOW.hi));
}

// timber shear-leg crane on the plateau with a hanging dressed block over the bench
function quarryCrane(p) {
  const ax = 181, ay = 101;
  const lx = 170, ly = 143, rx = 189, ry = 160;
  p.ellipse(lx + 2, ly + 1, 6, 1.8, C("#1c2838", 74));
  p.ellipse(rx + 2, ry + 1, 6, 1.8, C("#1c2838", 74));
  const beam = (x0, y0, x1, y1, th = 3) => {
    p.line(x0 + 1, y0 + 1, x1 + 1, y1 + 1, C(WOOD.deep), th);
    p.line(x0 + 1, y0, x1 + 1, y1, C(WOOD.dark), th);
    p.line(x0, y0, x1, y1, C(WOOD.base), th);
    p.line(x0, y0, x1, y1, C(WOOD.light), 1);
  };
  // back stay, legs, cross braces
  beam(rx, ry, ax, ay + 1, 3);
  beam(lx, ly, ax, ay + 2, 3);
  p.line(ax - 1, ay + 3, rx - 2, ry - 14, C(WOOD.mid), 2);
  p.line(lx + 5, ly - 13, rx - 4, ry - 17, C(WOOD.dark), 3);
  p.line(lx + 5, ly - 14, rx - 4, ry - 18, C(WOOD.base), 2);
  p.line(lx + 5, ly - 15, rx - 4, ry - 19, C(WOOD.light), 1);
  // jib arm reaching left over the bench, with a short strut underneath
  beam(ax, ay + 2, 158, 111, 4);
  p.line(ax - 7, ay + 14, ax - 14, 115, C(WOOD.dark), 2);
  p.line(ax - 7, ay + 13, ax - 14, 114, C(WOOD.mid), 1);
  // snow on the jib and the apex
  for (let x = 163; x <= 179; x++) {
    const yy = Math.round(102 + ((181 - x) * 9) / 23);
    const sn = Math.sin(x * 0.8 + 0.5);
    if (sn > -0.35) p.set(x, yy - 3, C(SNOW.hi));
    if (sn > 0.55) p.set(x, yy - 4, C(SNOW.hi));
  }
  p.rect(ax - 4, ay - 3, 8, 2, C(SNOW.hi));
  p.set(ax - 1, ay - 4, C(SNOW.hi)); p.set(ax + 3, ay - 2, C(SNOW.shade));
  // winch drum with crank on the plateau
  p.rect(ax - 6, 139, 12, 8, C(WOOD.mid));
  p.rect(ax - 6, 139, 12, 2, C(WOOD.light));
  p.rect(ax - 6, 145, 12, 2, C(WOOD.deep));
  p.rect(ax - 5, 141, 2, 4, C(WOOD.dark)); p.rect(ax + 3, 141, 2, 4, C(WOOD.dark));
  p.line(ax + 6, 141, ax + 10, 138, C(WOOD.base), 2);
  p.set(ax + 10, 137, C(WOOD.hi));
  // big pulley wheel at the jib tip
  p.ellipse(158, 113, 4.8, 4.8, C("#3a2a1e"));
  p.ellipse(158, 113, 3.5, 3.5, C(WOOD.base));
  p.ellipse(158, 113, 2.0, 2.0, C("#3a2a1e"));
  p.set(156, 111, C(WOOD.hi)); p.set(158, 113, C(WOOD.dark)); p.set(159, 113, C(WOOD.light));
  // double rope down to the hanging dressed block, with its cast shadow on the bench below
  p.line(157, 117, 157, 147, C("#8a7455"), 1);
  p.line(158, 117, 158, 147, C("#c9b082"), 1);
  p.ellipse(161, 166.5, 8, 2.4, C("#1c2838", 80));
  p.line(158, 148, 152, 152, C("#8a7455"), 1);
  p.line(158, 148, 164, 152, C("#8a7455"), 1);
  ashlar(p, 158, 159, 15, 12, 31, { snow: true, shadow: false });
}

// detailed quarry scene (called after the paths, before the ore area)
export function drawQuarryScene(p, kit) {
  const { snowDrift, signPost, pineCluster } = kit;
  qDrawPlateau(p, kit);
  qDrawFace(p, { tier: 1, seed: 0x1001, base: 2.05, orientAmt: 1.4, toneAmt: 0.72, vAmt: 2.7, shadowRows: 0 });
  qDrawBench(p);
  qDrawFace(p, { tier: 2, seed: 0x2002, base: 2.5, orientAmt: 1.1, toneAmt: 0.62, vAmt: 2.05, shadowRows: 2 });
  // snow pines on the high plateau
  pineCluster(p, 74, 144, 28, 61);
  pineCluster(p, 101, 137, 22, 63);
  // foot contact shadow and scree along the cliff base
  for (let x = QX0 + 4; x <= QX1 - 4; x++) {
    if (qFloor(x) - qB2(x) < 1) continue;
    const fy = Math.round(qFloor(x));
    p.set(x, fy, C("#33445c", 120));
    p.set(x + 1, fy, C("#33445c", 92));
    p.set(x + 2, fy + 1, C("#33445c", 64));
  }
  const sr = mulberry32(0x57c);
  for (let i = 0; i < 18; i++) {
    const x = QX0 + 8 + sr() * (QX1 - QX0 - 16);
    if (x > 96 && x < 150) continue; // keep the foot open where the animals work
    const fy = Math.round(qFloor(x)) + 1.5 + sr() * 3;
    rawRock(p, x, fy, 3.4 + sr() * 3.4, 2.6 + sr() * 2.2, 400 + i, { snow: sr() < 0.35 ? 0.5 : 0, shadow: false });
  }
  // bench furniture: dressed blocks and a ladder up from the floor
  ashlar(p, 128, 164, 15, 12, 5, { snow: true });
  ashlar(p, 144, 165, 11, 9, 9, {});
  quarryCrane(p);
  quarryLadder(p, 88, 191, 174);
  // working faces (animals hit at 152,212 and 188,238)
  rawRock(p, 163, 220, 36, 20, 17, { snow: 0.6, fresh: true });
  p.ellipse(156, 220.3, 8.5, 1.9, C("#dfe8ec", 190));
  p.ellipse(153, 219.6, 4.6, 1.3, C("#f4f9fc", 215));
  rawRock(p, 207, 235, 19, 12, 29, { snow: 0.6 });
  rawRock(p, 197, 247, 36, 20, 23, { snow: 0.6, fresh: true });
  p.ellipse(190, 247.3, 10.5, 2.1, C("#dfe8ec", 190));
  p.ellipse(187, 246.6, 5.6, 1.3, C("#f4f9fc", 215));
  // frozen puddle (ice accent)
  quarryPuddle(p, 134, 271);
  // cut blocks stacked on a timber pallet
  p.rect(73, 292, 30, 2, C(WOOD.mid)); p.rect(73, 292, 30, 1, C(WOOD.light));
  p.rect(76, 294, 4, 2, C(WOOD.dark)); p.rect(96, 294, 4, 2, C(WOOD.dark));
  p.ellipse(88, 297, 18, 2.6, C("#1c2838", 70));
  ashlar(p, 81, 292, 14, 11, 41, { snow: false });
  ashlar(p, 96, 292, 12, 10, 43, { snow: true });
  ashlar(p, 88, 282, 12, 9, 45, { snow: true, marks: true });
  // loose chippings and dust on the floor (keep slots, impacts, stones, holes and paths clear)
  const blocked = (x, y) => {
    const pts = [[130, 220, 11], [166, 246, 11], [152, 212, 13], [188, 238, 13], [58, 262, 15], [36, 244, 15], [104, 268, 15], [196, 264, 15], [196, 274, 7], [68, 276, 7], [128, 286, 7], [236, 284, 7], [134, 271, 13], [88, 287, 18], [154, 208, 13], [28, 250, 12]];
    for (const [px, py, r] of pts) if ((x - px) * (x - px) + (y - py) * (y - py) * 1.6 < r * r) return true;
    return false;
  };
  const cr = mulberry32(0xc41);
  for (let i = 0; i < 130; i++) {
    const a = cr() * Math.PI * 2, rad = Math.sqrt(cr());
    const x = Math.round(124 + Math.cos(a) * rad * 76);
    const y = Math.round(244 + Math.sin(a) * rad * 36);
    if (y < Math.round(qFloor(clamp(x, QX0, QX1))) + 3 || blocked(x, y)) continue;
    const pick = cr();
    if (pick < 0.3) p.set(x, y, C("#c8d3da"));
    else if (pick < 0.52) p.set(x, y, C("#e2eaee"));
    else if (pick < 0.7) { p.set(x, y, C("#d9e3e8")); p.set(x + 1, y, C("#8fa0b2")); p.set(x, y + 1, C("#7386a0")); }
    else if (pick < 0.86) { p.set(x, y, C("#92a3b5")); p.set(x + 1, y, C("#c2ced8")); }
    else p.set(x, y, C("#62748c"));
  }
  // snow drifts on the floor edges and along the foot
  snowDrift(p, 70, 204, 12, 3.2, 0.75);
  snowDrift(p, 172, 198, 10, 3, 0.7);
  snowDrift(p, 176, 284, 13, 4, 0.85);
  snowDrift(p, 222, 292, 12, 4, 0.85);
  // sign post of the existing style
  signPost(p, 28, 265, "stein", 26);
  // small foreground rock group right of the lower-left bush from section 12
  rawRock(p, 62, 303, 18, 13, 31, { snow: 0.5 });
  rawRock(p, 76, 306, 11, 8, 33, { snow: 0.4 });
  snowDrift(p, 66, 306, 21, 4.6, 0.9);
}

/* ============================================================
   HOLZFÄLLERLAGER – Sägewerk in 3/4-Schrägsicht (Kavalierprojektion)
   Tiefe d = (+12, -10): Frontwand, rechte Giebelwand im Schatten,
   vordere Dachfläche mit Schneelast, Schornstein, Vordach links.
   ============================================================ */
const MILL = { x0: 328, x1: 404, base: 206, wallTop: 173, eave: 172, ridge: 126, dx: 12, dy: 10, apexX: 410 };

// dirt clearing, work yard and sawdust (drawn before the paths)
export function drawLumberGround(p, kit) {
  const { groundPatch } = kit;
  groundPatch(p, 346, 231, 95, 34, [[1.0, ["#3f3226", 92]], [0.96, "#6b5238"], [0.9, "#84684a"], [0.8, "#9b7c59"], [0.64, "#b29168"]], 23);
  groundPatch(p, 364, 204, 64, 19, [[1.0, ["#46372a", 86]], [0.95, "#75593e"], [0.87, "#8f7150"], [0.74, "#a88760"]], 31);
  groundPatch(p, 282, 228, 30, 17, [[0.98, ["#46372a", 82]], [0.9, "#7b5f43"], [0.76, "#977954"]], 33);
  // trodden middle and sawdust around the chopping place and the bay mouth
  groundPatch(p, 322, 232, 40, 15, [[0.92, ["#c2a278", 116]], [0.62, ["#d0b085", 146]]], 29);
  groundPatch(p, 322, 227, 24, 8, [[0.94, ["#d3b47c", 150]], [0.66, [SAWDUST.hi, 170]]], 35);
  groundPatch(p, 371, 207, 26, 8, [[0.92, ["#d3b47c", 140]], [0.6, [SAWDUST.hi, 165]]], 37);
  const rng = mulberry32(0xca3);
  for (let i = 0; i < 170; i++) {
    const a = rng() * Math.PI * 2, rad = Math.sqrt(rng());
    const x = Math.round(338 + Math.cos(a) * rad * 62);
    const y = Math.round(230 + Math.sin(a) * rad * 24);
    const pick = rng();
    if (pick < 0.32) p.set(x, y, C("#eed7a6"));
    else if (pick < 0.56) p.set(x, y, C("#c9a870"));
    else if (pick < 0.72) { p.set(x, y, C("#f6e3b4")); p.set(x + 1, y, C("#d3b47c")); }
    else if (pick < 0.88) p.set(x, y, C("#a07c50"));
    else p.set(x, y, C("#7d6040"));
  }
}

// front wall of the sawmill: old plank wall, warm window, open saw bay with frame saw, posts, lintel, footing
function drawSawmillFront(p) {
  const { x0, x1, wallTop, base } = MILL;
  // plank backing
  for (let y = wallTop; y < base; y++) {
    for (let x = x0; x <= x1; x++) {
      let c = OLD.base;
      if ((x - x0) % 5 === 0) c = OLD.dark;
      else if ((x - x0) % 5 === 2) c = "#80654b";
      if (hash2(x, y, 17) > 0.9) c = OLD.dark;
      p.set(x, y, C(c));
    }
  }
  // ---- open saw bay ----
  const bx0 = 346, bx1 = 390, by0 = 180, by1 = 202;
  for (let y = by0; y <= by1; y++) {
    for (let x = bx0; x <= bx1; x++) {
      let c = y < 184 ? "#231712" : y < 195 ? "#31221a" : "#3d2b20";
      if ((x - bx0) % 7 === 0 && y > 183 && y < 199) c = "#281b15";
      if (y === 199) c = "#2a1c15";
      if (y >= 200) c = "#4a3325";
      p.set(x, y, C(c));
    }
  }
  // gantry frame
  const gL = 357, gR = 379, gT = 186, gB = 199;
  p.rect(gL, gT, 3, gB - gT + 1, C("#6b4a30")); p.rect(gL, gT, 1, gB - gT + 1, C("#9c7145"));
  p.rect(gR, gT, 3, gB - gT + 1, C("#5a3d28")); p.rect(gR, gT, 1, gB - gT + 1, C("#85603c"));
  p.rect(gL, gT, gR - gL + 3, 3, C("#6b4a30")); p.rect(gL, gT, gR - gL + 3, 1, C("#a67a4e"));
  p.rect(gL, gB - 1, gR - gL + 3, 1, C("#4a3324"));
  // flywheel
  p.ellipse(351, 193, 5.2, 5.2, C("#2c1f18"));
  p.ellipse(351, 193, 4.2, 4.2, C("#6b4a30"));
  p.ellipse(351, 193, 3.0, 3.0, C("#2c1f18"));
  p.rect(346, 192, 10, 1, C("#c89a63")); p.rect(351, 188, 1, 10, C("#8a6544"));
  p.ellipse(351, 193, 1.3, 1.3, C("#e4c188"));
  // log carriage rail + half-sawn log
  p.rect(346, 201, 44, 2, C("#3a2a1e"));
  p.rect(346, 201, 44, 1, C("#6b4a30"));
  for (let x = 360; x <= 388; x++) {
    p.set(x, 196, C("#b08556")); p.set(x, 197, C("#8a603a")); p.set(x, 198, C("#6b4830")); p.set(x, 199, C("#4f3520"));
  }
  p.rect(371, 195, 17, 3, C("#d9b77f"));
  p.rect(371, 195, 17, 1, C("#f6e3b4"));
  p.ellipse(389, 197.6, 2.3, 3.2, C("#3a281b"));
  p.ellipse(389, 197.6, 1.6, 2.4, C("#e8cfa1"));
  p.ellipse(389, 197.6, 0.7, 1.2, C("#c49a60"));
  // vertical frame-saw blade cutting the log
  const blx = 368;
  for (let y = 189; y <= 197; y++) {
    p.set(blx - 1, y, C("#f2f7fa")); p.set(blx, y, C("#cfdbe3")); p.set(blx + 1, y, C("#93a4b2"));
    if (y % 2 === 0) p.set(blx + 2, y, C("#56636e"));
  }
  p.set(blx - 2, 190, C("#ffffff")); p.set(blx - 2, 191, C("#dbe6ec"));
  for (const [sx, sy] of [[372, 191], [373, 189], [371, 187], [365, 193], [374, 193]]) p.set(sx, sy, C("#e6c88f"));
  // warm halo of the hanging lantern
  for (const [r, a] of [[14, 16], [10, 24], [6, 40], [3.5, 66]]) p.ellipse(386, 185, r, r, C(AMBER.light, a));
  // hanging lantern
  p.line(393, 181, 389, 181, C("#2e211a"), 1);
  p.rect(383, 181, 6, 8, C("#3a2a1c"));
  p.rect(384, 182, 4, 6, C(AMBER.base));
  p.rect(385, 183, 2, 3, C(AMBER.glow));
  p.set(385, 186, C(AMBER.deep)); p.set(386, 186, C(AMBER.deep));
  p.rect(383, 180, 6, 1, C("#5a4028"));
  p.set(386, 179, C("#7a5434"));
  // ---- warm window in the left panel ----
  for (const [r, a] of [[10, 14], [6.5, 22]]) p.ellipse(340, 189, r, r, C(AMBER.light, a));
  p.rect(334, 183, 12, 12, C("#4a3222"));
  p.rect(335, 184, 10, 10, C("#e9b45c"));
  p.rect(336, 185, 8, 4, C(AMBER.light));
  p.rect(337, 186, 4, 2, C(AMBER.glow));
  p.rect(339, 184, 1, 10, C("#4a3222")); p.rect(335, 189, 10, 1, C("#4a3222"));
  p.rect(333, 195, 14, 1, C(WOOD.light)); p.rect(333, 196, 14, 1, C(WOOD.mid));
  p.set(335, 194, C(SNOW.hi)); p.set(336, 194, C(SNOW.mid)); p.set(342, 194, C(SNOW.hi));
  // ---- timber posts ----
  const post = (px, pw) => {
    for (let y = 179; y <= 202; y++) {
      for (let x = px; x < px + pw; x++) {
        let c = WOOD.base;
        if (x === px) c = WOOD.hi;
        else if (x === px + 1) c = WOOD.light;
        else if (x === px + pw - 2) c = WOOD.mid;
        else if (x === px + pw - 1) c = WOOD.dark;
        else if (hash2(x, y, px) > 0.82) c = WOOD.mid;
        if (y === 179) c = x <= px + 1 ? WOOD.hi : WOOD.light;
        p.set(x, y, C(c));
      }
    }
    p.set(px + 1, 197, C(WOOD.deep)); p.set(px + pw - 2, 187, C(WOOD.deep));
  };
  post(328, 6); post(390, 6); post(399, 6);
  // peavey hook hanging on the corner post
  p.rect(402, 185, 1, 14, C("#3a2a1c")); p.rect(401, 186, 1, 12, C("#a67a4e"));
  p.set(402, 185, C("#c9d4dc")); p.set(403, 186, C("#c9d4dc")); p.set(403, 187, C("#eef4f8"));
  // ---- lintel beam ----
  p.rect(325, 173, 83, 6, C(WOOD.mid));
  p.rect(325, 173, 83, 2, C(WOOD.light)); p.rect(325, 173, 83, 1, C(WOOD.hi));
  p.rect(325, 177, 83, 2, C(WOOD.dark)); p.rect(325, 179, 83, 1, C(WOOD.deep));
  for (const nx of [331, 345, 382, 397]) { p.set(nx, 175, C(WOOD.ink)); p.set(nx + 1, 175, C(WOOD.ink)); }
  p.rect(324, 174, 2, 5, C(WOOD.hi)); p.set(325, 176, C(WOOD.dark)); p.set(325, 178, C(WOOD.mid));
  // ---- stone footing ----
  for (let x = x0 - 1; x <= x1; x++) {
    const k = Math.floor((x - x0 + 5) / 6);
    const seam = (x - x0 + 5) % 6 === 0;
    const top = hash2(k, 2, 11) > 0.5 ? "#b3aa9b" : "#a1978a";
    p.set(x, 203, C(seam ? "#655f56" : top));
    p.set(x, 204, C(seam ? "#5c564f" : "#958c80"));
    p.set(x, 205, C(seam ? "#514c45" : "#7d766b"));
    p.set(x, 206, C("#5a544d"));
  }
  for (const mx of [332, 363, 379, 396]) { p.set(mx, 205, C("#6d8a5a")); p.set(mx + 1, 205, C("#8aa374")); }
  // sawdust spilling out of the bay over the footing
  p.ellipse(372, 205.6, 12, 2.8, C(SAWDUST.shade));
  p.ellipse(371, 204.9, 9.5, 2.2, C(SAWDUST.base));
  p.ellipse(369, 204.2, 5.5, 1.4, C(SAWDUST.hi));
  for (let i = 0; i < 18; i++) {
    const sx = 360 + Math.floor(hash2(i, 2, 3) * 25), sy = 203 + Math.floor(hash2(i, 5, 7) * 4);
    p.set(sx, sy, C(i % 3 ? "#f6e3b4" : "#c9a870"));
  }
}

// roof of the sawmill: shingle slope, snow blanket with melt patches, chimney, ridge cap, eave snow and icicles
function drawSawmillRoof(p) {
  const { x0, x1, eave, ridge, apexX } = MILL;
  const q = [[322, eave], [x1, eave], [apexX, ridge], [332, ridge]];
  // shingles
  paintPoly(p, q, (x, y) => {
    const t = (eave - y) / (eave - ridge);
    const u = x - lerp(322, 332, t);
    const row = Math.floor((y - ridge) / 5);
    const col = Math.floor((u + (row % 2) * 4) / 8);
    let c = (row + col) % 3 === 0 ? ROOF.dark : (row + col) % 3 === 1 ? ROOF.base : ROOF.deep;
    if ((y - ridge) % 5 === 0) c = ROOF.deep;
    if (u < 2) c = ROOF.dark;
    return C(c);
  });
  // snow blanket with wavy lower edge and a few bare shingle patches
  for (let y = ridge; y <= eave; y++) {
    const t = (eave - y) / (eave - ridge);
    const xl = lerp(322, 332, t), xr = lerp(x1, apexX, t);
    for (let x = 322; x <= apexX; x++) {
      if (x < xl - 0.5 || x > xr + 0.5) continue;
      const edge = eave - (9 + 5.5 * Math.sin(x * 0.31 + 0.6) + 2.6 * Math.sin(x * 0.9 + 2.2));
      // two clean melt patches (warm roof over the saw bay, a small one on the left) instead of scattered dots
      const holeR = ((x - 378) * (x - 378)) / 125 + ((y - 157) * (y - 157)) / 30 + Math.sin(x * 0.6) * 0.45 + Math.sin(y * 0.9) * 0.35 < 1;
      const holeL = ((x - 341) * (x - 341)) / 22 + ((y - 163) * (y - 163)) / 9 + Math.sin(x * 0.9) * 0.35 < 1;
      const hole = holeR || holeL;
      if (y < edge && !hole) {
        let c = t > 0.5 ? SNOW.lit : SNOW.mid;
        if (y < ridge + 4) c = SNOW.hi;
        if (hash2(x >> 1, y, 21) > 0.9) c = SNOW.shade;
        if (y >= Math.round(edge) - 2) c = SNOW.shade;
        p.set(x, y, C(c));
      } else if (y >= edge && y < edge + 2 && (x > xl + 1.5 && x < xr - 1.5)) {
        p.set(x, y, C(ROOF.deep));
      }
    }
  }
  // chimney (sits on the roof, snow banks against its base)
  const chX = 339, chW = 10, chTop = 112, chBot = 148;
  p.rect(chX, chTop, chW, chBot - chTop, C("#8b7a70"));
  p.rect(chX, chTop, 2, chBot - chTop, C("#b3a59a"));
  p.rect(chX + chW - 3, chTop, 3, chBot - chTop, C("#665750"));
  for (let y = chTop + 5; y < chBot; y += 5) {
    p.rect(chX + 1, y, chW - 3, 1, C("#75655c"));
    p.set(chX + 3 + ((y * 7) % 4), y - 2, C("#9b8c81"));
  }
  p.rect(chX - 2, chTop - 3, chW + 4, 4, C("#4b3b35"));
  p.rect(chX - 2, chTop - 3, chW + 4, 1, C("#6c564c"));
  p.rect(chX + chW + 1, chTop - 3, 1, 4, C("#332722"));
  p.rect(chX - 2, chTop - 6, chW + 4, 3, C(SNOW.lit));
  p.rect(chX - 1, chTop - 7, chW + 1, 1, C(SNOW.hi));
  p.set(chX + 1, chTop - 8, C(SNOW.hi)); p.set(chX + 5, chTop - 8, C(SNOW.hi));
  p.rect(chX - 2, chTop - 4, chW + 4, 1, C(SNOW.shade));
  p.rect(chX + 2, chTop - 2, 6, 1, C("#2a1f1c"));
  // snow collar around the chimney base
  p.rect(chX - 3, chBot - 2, chW + 6, 3, C(SNOW.lit));
  p.rect(chX - 4, chBot, chW + 7, 2, C(SNOW.mid));
  p.set(chX - 2, chBot - 2, C(SNOW.hi)); p.set(chX + 4, chBot - 1, C(SNOW.hi));
  p.rect(chX - 3, chBot + 2, chW + 6, 1, C(SNOW.shade));
  // ridge snow cap (leave a gap behind the chimney)
  for (let x = 332; x <= apexX; x++) {
    if (x > chX - 4 && x < chX + chW + 5) continue;
    const bump = Math.sin(x * 0.55 + 0.4) + Math.sin(x * 0.23 + 1.2);
    p.set(x, ridge - 1, C(SNOW.hi));
    if (bump > -0.2) p.set(x, ridge - 2, C(SNOW.hi));
    if (bump > 0.9) p.set(x, ridge - 3, C(SNOW.hi));
    p.set(x, ridge, C(SNOW.lit));
    p.set(x, ridge + 1, C(SNOW.shade));
  }
  // bargeboards: left rake, right rake, plus snow line on both
  for (let y = ridge; y <= eave; y++) {
    const t = (eave - y) / (eave - ridge);
    const xb = Math.round(lerp(332, 322, t));
    p.set(xb, y, C(ROOF.dark)); p.set(xb + 1, y, C(ROOF.deep));
    if (y > ridge + 1 && y < eave - 2) p.set(xb - 1, y, C(Math.sin(y * 0.7) > -0.3 ? SNOW.hi : SNOW.shade));
  }
  for (let y = ridge + 2; y <= eave; y++) {
    const t = (eave - y) / (eave - ridge);
    const xr = Math.round(lerp(apexX, x1, t));
    p.set(xr, y, C(ROOF.dark)); p.set(xr + 1, y, C(ROOF.deep));
    if (y < eave - 3 && Math.sin(y * 0.6 + 1) > -0.1) p.set(xr + 2, y, C(SNOW.lit));
  }
  // eave fascia, snow lumps overhanging the edge, icicles
  p.rect(322, eave + 1, x1 - 322 + 1, 1, C(ROOF.deep));
  const ir = mulberry32(0x1c1);
  for (let x = 323; x <= x1; x++) {
    const wv = Math.sin(x * 0.42 + 0.7) + Math.sin(x * 0.17 + 2);
    if (wv > 0.1 && hash2(x, 3, 41) > 0.28) {
      p.set(x, eave, C(SNOW.lit));
      if (wv > 0.85) { p.set(x, eave - 1, C(SNOW.hi)); p.set(x, eave + 1, C(SNOW.mid)); }
      if (wv > 1.4) p.set(x, eave + 2, C(SNOW.shade));
    }
    if (ir() < 0.15 && x < x1 - 3) {
      const len = 2 + Math.floor(ir() * 3);
      for (let k = 1; k <= len; k++) {
        if (p.inBounds(x, eave + 1 + k)) p.set(x, eave + 1 + k, C(k === len ? "#a9c6db" : k === 1 ? "#e6f2f8" : "#c3d7e8"));
      }
    }
  }
}

// complete sawmill: shadow, shaded gable return, front wall, roof
function drawSawmill(p) {
  const { x0, x1, base, wallTop, eave, ridge, dx, dy, apexX } = MILL;
  const backX = x1 + dx, backEaveY = eave - dy, backBaseY = base - dy;
  // ground shadow to the lower right + contact line
  p.ellipse(x0 + 46, base + 4, 62, 7, C("#2b2320", 64));
  p.ellipse(x1 + 14, backBaseY + 7, 22, 5.5, C("#2b2320", 52));
  p.rect(x0 + 2, base + 1, x1 - x0 + dx - 4, 2, C("#201915", 96));
  // ---- right gable wall (shaded side return) ----
  const gable = [[x1, base], [x1, wallTop], [apexX, ridge], [backX, backEaveY], [backX, backBaseY]];
  paintPoly(p, gable, (x, y) => {
    const u = x - x1;
    const board = Math.floor(u / 4);
    let col = u % 4 === 0 ? OLD.deep : board % 2 ? OLD.dark : "#694e3a";
    if (u <= 1) col = OLD.light;
    if (u >= dx - 2) col = "#4c372b";
    if (y >= backBaseY - 2) col = "#3a2a22";
    const e1 = x1 + 6 * ((eave - y) / (eave - ridge));
    if (y <= eave && y >= ridge && x >= e1 && x <= e1 + 4) col = "#3a2a24";
    const e2 = apexX + 6 * ((y - ridge) / (backEaveY - ridge));
    if (y >= ridge + 2 && y <= backEaveY && x <= e2 + 1 && x >= e2 - 3) col = "#3a2a24";
    return C(col);
  });
  // small hay hatch with a propped shutter in the gable
  p.rect(406, 177, 8, 11, C("#8a6749")); p.rect(407, 179, 6, 8, C("#241812")); p.rect(407, 179, 6, 1, C("#170f0c"));
  p.rect(412, 176, 2, 8, C(WOOD.mid)); p.rect(412, 176, 1, 8, C(WOOD.light));
  p.set(406, 178, C(SNOW.hi)); p.set(414, 176, C(SNOW.hi));
  // diagonally braced plank across the gable
  p.line(405, 192, 415, 181, C("#3f2d23"), 2); p.line(405, 191, 415, 180, C("#6f5038"), 1);
  // round saw blade emblem mounted on the gable
  p.ellipse(410, 165, 4.4, 4.4, C("#2c1f18"));
  p.ellipse(410, 165, 3.5, 3.5, C("#c9d4dc"));
  p.ellipse(410, 165, 2.2, 2.2, C("#93a4b2"));
  p.set(408, 163, C("#eef4f8")); p.set(410, 165, C("#3a2a22"));
  // side footing along the receding base line
  for (let t = 0; t <= dx; t++) {
    const xx = x1 + t, yy = Math.round(base - 2 - (t * dy) / dx);
    p.set(xx, yy, C(t % 4 === 2 ? "#655f56" : "#a1978a"));
    p.set(xx, yy + 1, C(t % 4 === 2 ? "#544f48" : "#7f786d"));
    p.set(xx, yy + 2, C("#5a544d"));
  }
  // front wall and roof
  drawSawmillFront(p);
  drawSawmillRoof(p);
}

// raised log landing in front-left of the saw bay, with a long snow-topped log ready for the mill
function drawLogDeck(p) {
  p.ellipse(318, 211.8, 22, 4.2, C("#2b2320", 64));
  const leg = (x, yTop, yBot) => {
    p.rect(x, yTop, 3, yBot - yTop, C(WOOD.dark));
    p.rect(x, yTop, 1, yBot - yTop, C(WOOD.light));
    p.set(x + 2, yBot - 1, C(WOOD.deep));
  };
  leg(302, 201, 213); leg(317, 201, 212); leg(331, 199, 208);
  p.line(304, 210, 317, 203, C(WOOD.dark), 2);
  p.line(304, 209, 317, 202, C(WOOD.mid), 1);
  // deck front face and top plane (depth +6/-7)
  const fx0 = 299, fx1 = 334, fy = 200;
  p.rect(fx0, fy, fx1 - fx0 + 1, 3, C(WOOD.mid));
  for (let x = fx0 + 2; x <= fx1; x += 6) p.rect(x, fy, 1, 3, C(WOOD.deep));
  p.rect(fx0, fy, fx1 - fx0 + 1, 1, C(WOOD.light));
  p.rect(fx0 + 1, fy + 2, fx1 - fx0 - 1, 1, C(WOOD.dark));
  const topPts = [[fx0, fy], [fx1, fy], [fx1 + 6, fy - 7], [fx0 + 6, fy - 7]];
  paintPoly(p, topPts, (x, y) => {
    const t = (y - (fy - 7)) / 7;
    const u = x - (fx0 + (1 - t) * 6);
    let c = u % 5 === 0 ? WOOD.mid : t > 0.66 ? WOOD.base : "#c59a66";
    if (t > 0.9) c = WOOD.light;
    return C(c);
  });
  p.set(fx0 + 2, fy, C(SNOW.hi)); p.set(fx0 + 3, fy, C(SNOW.mid)); p.set(fx0 + 4, fy, C(SNOW.hi));
  // long log on the deck (cut end to the left, snow on top)
  bigLog(p, 297, 189, 37, 8, { end: "left", snow: true, shadow: false });
  p.rect(301, 197, 30, 1, C("#3a2b1c", 80));
  // stop stake at the deck head + chain across the log
  p.rect(331, 186, 3, 15, C(WOOD.base)); p.rect(331, 186, 1, 15, C(WOOD.hi)); p.rect(333, 186, 1, 15, C(WOOD.dark));
  p.rect(330, 184, 5, 2, C(SNOW.hi)); p.set(332, 183, C(SNOW.hi));
  p.line(324, 189, 327, 197, C("#8a7455"), 1); p.line(325, 189, 328, 197, C("#c9b082"), 1);
  p.set(332, 186, C(WOOD.deep)); p.set(332, 192, C(WOOD.deep));
}

// complete logging camp (called after the paths, before the ore area)
export function drawLumberScene(p, kit) {
  const { pineCluster, snowDrift, signPost, groundPatch } = kit;
  // 1. raised snowy bank at the back-left with two firs and logs waiting to be rolled down
  groundPatch(p, 284, 188, 30, 13, [[1.0, ["#3b2f24", 88]], [0.94, "#5f4a34"], [0.84, "#7a6044"], [0.62, ["#e8f2f5", 210]]], 41);
  pineCluster(p, 271, 181, 30, 71);
  pineCluster(p, 294, 173, 25, 73);
  p.ellipse(280, 195, 17, 2.8, C("#e8f2f5", 170));
  bigLog(p, 266, 193, 22, 7, { end: "right", snow: true, shadow: false });
  // 2. sawmill and log deck
  drawSawmill(p);
  drawLogDeck(p);
  // 3. old stump with an axe stuck in it, behind-left of the chopping block
  p.ellipse(278, 228.5, 11, 2.8, C("#2c281c", 66));
  p.rect(271, 219, 14, 9, C(WOOD.dark)); p.rect(271, 219, 3, 9, C("#946843")); p.rect(282, 219, 3, 9, C(WOOD.deep));
  p.set(275, 222, C("#5c3e26")); p.set(279, 224, C("#5c3e26")); p.set(274, 226, C("#8a603a"));
  p.ellipse(278, 218.8, 7.5, 3.2, C("#3f2c1c")); p.ellipse(278, 218.3, 6.6, 2.6, C("#ead2a4")); p.ellipse(278, 218.3, 3.6, 1.4, C("#c49a60")); p.ellipse(278, 218.3, 1.2, 0.6, C("#8a603a"));
  p.rect(271, 226, 4, 3, C(WOOD.dark)); p.rect(281, 226, 4, 3, C(WOOD.deep));
  p.rect(271, 216, 5, 2, C(SNOW.lit)); p.set(272, 215, C(SNOW.hi));
  p.line(280, 216, 286, 204, C(WOOD.base), 2); p.line(280, 215, 286, 203, C(WOOD.light), 1);
  p.rect(277, 212, 6, 4, C("#b9c6d0")); p.rect(277, 212, 6, 1, C("#eef4f8")); p.rect(282, 213, 1, 3, C("#6f7e8c")); p.set(279, 215, C("#8b9aa8"));
  for (const [cx2, cy2, cw] of [[266, 228, 2], [284, 229, 2], [272, 231, 1], [262, 225, 1], [288, 226, 1]]) p.rect(cx2, cy2, cw + 1, 1, C(WOOD.light));
  // 4. firewood stack at the clearing edge (cut ends toward the viewer)
  roundStack(p, 274, 253, 5, 3, 3.1, 5, { snow: true });
  // 5. fresh-cut planks stacked on two low trestles beside the mill corner
  p.ellipse(396, 214.6, 14, 2.8, C("#2b2320", 62));
  for (const tx of [389, 401]) {
    p.line(tx - 2, 214, tx + 2, 205, C(WOOD.dark), 2);
    p.line(tx + 2, 214, tx - 2, 205, C(WOOD.mid), 2);
    p.set(tx - 2, 205, C(WOOD.light)); p.set(tx + 2, 205, C(WOOD.hi));
  }
  for (let k = 0; k < 4; k++) {
    const py = 203 - k * 2, px = 388 - (k % 2);
    p.rect(px, py, 18, 2, C(k === 3 ? WOOD.hi : k % 2 ? WOOD.light : "#e4c592"));
    p.rect(px + 1, py + 1, 17, 1, C(WOOD.mid));
    p.set(px + 2, py, C(WOOD.hi)); p.set(px + 15, py + 1, C(WOOD.dark));
    if (k === 3) { p.set(px + 4, py - 1, C(SNOW.hi)); p.set(px + 5, py - 1, C(SNOW.mid)); p.set(px + 11, py - 1, C(SNOW.hi)); }
  }
  // one short plank leaning against the stack
  p.line(391, 211, 395, 198, C(WOOD.mid), 2);
  p.line(391, 210, 395, 197, C(WOOD.hi), 1);
  p.set(395, 198, C(SNOW.hi));
  // 6. two cut log rounds standing on the yard near the front
  for (const [rx2, ry2, rr] of [[354, 262, 4.4], [365, 265, 3.6]]) {
    p.ellipse(rx2 + 1.5, ry2 + 1.2, rr + 1.6, rr * 0.62 + 1, C("#2c281c", 60));
    p.rect(Math.round(rx2 - rr), Math.round(ry2 - 1), Math.round(rr * 2), 4, C(WOOD.dark));
    p.rect(Math.round(rx2 - rr), Math.round(ry2 - 1), 2, 4, C(WOOD.mid));
    p.rect(Math.round(rx2 + rr - 2), Math.round(ry2 - 1), 2, 4, C(WOOD.deep));
    p.set(Math.round(rx2), Math.round(ry2 + 1), C("#5c3e26")); p.set(Math.round(rx2 + 2), Math.round(ry2 + 2), C("#8a603a"));
    p.ellipse(rx2, ry2 - 1.6, rr, rr * 0.62, C("#4a3120"));
    p.ellipse(rx2, ry2 - 2.0, rr - 0.8, rr * 0.5, C("#ead2a4"));
    p.ellipse(rx2, ry2 - 2.0, rr * 0.55, rr * 0.28, C("#c49a60"));
    p.set(Math.round(rx2 - rr * 0.4), Math.round(ry2 - rr * 0.45), C("#f8e7c0"));
    p.set(Math.round(rx2 - rr), Math.round(ry2 - 3.2), C(SNOW.hi));
  }
  // 7. sign post of the existing style beside the trail, left of the log deck
  signPost(p, 291, 190, "holz", 24);
  // 8. wood chips, bark bits and sawdust on the open yard
  const blocked = (x, y) => {
    const rects = [[322, 420, 0, 214], [296, 344, 182, 218], [298, 347, 213, 238], [279, 305, 208, 240], [355, 381, 208, 240], [257, 291, 233, 258], [262, 293, 198, 232], [281, 305, 162, 194], [348, 376, 252, 268]];
    for (const [ax, bx, ay, by] of rects) if (x >= ax && x <= bx && y >= ay && y <= by) return true;
    const circles = [[246, 200, 25], [446, 190, 27], [238, 246, 25], [424, 244, 27], [284, 272, 7], [344, 276, 7], [396, 264, 7], [434, 284, 7], [322, 208, 12]];
    for (const [px, py, r] of circles) if ((x - px) * (x - px) + (y - py) * (y - py) * 1.5 < r * r) return true;
    return false;
  };
  const cr = mulberry32(0xc17);
  for (let i = 0; i < 150; i++) {
    const a = cr() * Math.PI * 2, rad = Math.sqrt(cr());
    const x = Math.round(336 + Math.cos(a) * rad * 62);
    const y = Math.round(236 + Math.sin(a) * rad * 24);
    if (blocked(x, y)) continue;
    const pick = cr();
    if (pick < 0.3) p.set(x, y, C("#eed7a6"));
    else if (pick < 0.54) p.set(x, y, C("#c9a870"));
    else if (pick < 0.7) { p.set(x, y, C("#f6e3b4")); p.set(x + 1, y, C("#d3b47c")); }
    else if (pick < 0.86) { p.set(x, y, C(WOOD.mid)); p.set(x + 1, y, C(WOOD.dark)); }
    else p.set(x, y, C("#7d6040"));
  }
  // 9. snow drifts and grass tufts at the clearing edges
  snowDrift(p, 256, 258, 12, 3.4, 0.9);
  snowDrift(p, 398, 256, 10, 3, 0.85);
  snowDrift(p, 300, 191, 10, 2.6, 0.7);
  snowDrift(p, 430, 262, 12, 3.2, 0.85);
  for (const [gx, gy] of [[252, 264], [290, 266], [336, 266], [386, 262], [420, 264], [302, 252]]) {
    p.set(gx, gy, C("#7f9a6a")); p.set(gx + 1, gy - 1, C("#a3bf95")); p.set(gx - 1, gy - 1, C("#8aa37a")); p.set(gx + 2, gy, C("#6d8a5a"));
  }
}

/* ============================================================
   RESSOURCEN-SPRITES (gleiche Maße und Anker wie die alten Sprites)
   ============================================================ */
const OV_TREE = { w: 44, h: 74, bot: 70 };
const OV_STONE = { w: 36, h: 26, bot: 24 };

// snow-laden fir with layered boughs: each tier has its own snow shelf, shaded underside and ragged fringe
export function makeOverhaulTreeSprite(spec, depleted) {
  const { w: W, h: H, bot: BOT } = OV_TREE;
  const p = new Px(W, H);
  const cx = W / 2;
  if (depleted) {
    // stump: snow-capped, bark ridges, roots and growth rings
    p.ellipse(cx + 3, BOT, 13, 3.2, C("#18261d", 74));
    p.ellipse(cx + 1, BOT - 1.4, 12, 2.8, C(SNOW.shade));
    p.ellipse(cx, BOT - 2.2, 10, 2.0, C(SNOW.mid));
    const sw = 16, sh = 10, sx = Math.round(cx - sw / 2), sy = BOT - sh - 2;
    p.rect(sx, sy, sw, sh, C("#7b5434"));
    p.rect(sx, sy, 3, sh, C("#9c6f48"));
    p.rect(sx + 1, sy + 2, 1, sh - 3, C("#c89a63"));
    p.rect(sx + sw - 3, sy, 3, sh, C("#583a24"));
    for (const gx of [sx + 5, sx + 9, sx + 12]) { p.rect(gx, sy + 2, 1, sh - 3, C("#5c3e26")); p.set(gx + 1, sy + 5, C("#a67a50")); }
    p.rect(sx - 2, BOT - 4, 3, 3, C("#6b4a2f")); p.rect(sx + sw - 1, BOT - 4, 3, 3, C("#4c3320"));
    p.ellipse(cx, sy + 0.4, sw / 2, 3.5, C("#4a3120"));
    p.ellipse(cx, sy - 0.2, sw / 2 - 1.1, 2.7, C("#e8cfa1"));
    p.ellipse(cx, sy - 0.2, sw / 4.5, 1.6, C("#c49a60"));
    p.ellipse(cx, sy - 0.2, 1.4, 0.9, C("#8a603a"));
    p.ellipse(cx - 1, BOT - 1.6, 11, 2.2, C(SNOW.lit));
    p.ellipse(cx - 5, BOT - 2.2, 6, 1.2, C(SNOW.hi));
    p.rect(Math.round(cx) - 8, sy - 3, 8, 2, C(SNOW.lit));
    p.set(Math.round(cx) - 7, sy - 4, C(SNOW.hi)); p.set(Math.round(cx) - 2, sy - 4, C(SNOW.mid));
    p.ellipse(cx + 7, BOT - 1.2, 4, 1.2, C(SNOW.mid));
    p.outline(C("#22372f"));
    return p;
  }
  const seed = spec.seed;
  const h = spec.h;
  const tiers = 5;
  const baseHalf = clamp(Math.round(h * 0.34), 15, 18);
  const crownBottom = BOT - 8;
  const crownH = h + 1;
  const topY = crownBottom - crownH;
  const yBase = BOT - 2;
  // contact shadow and snow mound behind the trunk
  p.ellipse(cx + 4, BOT, 14, 3.4, C("#18261d", 74));
  p.ellipse(cx + 1, BOT - 1.6, 13, 3.0, C(SNOW.shade));
  p.ellipse(cx, BOT - 2.4, 11, 2.2, C(SNOW.lit));
  // trunk with roots
  const yTrunkTop = crownBottom - 8;
  p.rect(cx - 2, yTrunkTop, 5, yBase - yTrunkTop + 1, C("#6b4a2f"));
  p.rect(cx - 2, yTrunkTop, 1, yBase - yTrunkTop + 1, C("#946843"));
  p.rect(cx + 2, yTrunkTop, 1, yBase - yTrunkTop + 1, C("#4c3320"));
  p.rect(cx - 3, yBase - 2, 2, 3, C("#6b4a2f")); p.rect(cx + 3, yBase - 2, 2, 3, C("#4c3320"));
  p.set(cx - 1, yTrunkTop + 5, C("#573b25")); p.set(cx + 1, yTrunkTop + 9, C("#8a603a"));
  // snow in front of the roots
  p.ellipse(cx - 1, BOT - 1.8, 9, 1.8, C(SNOW.hi));
  p.ellipse(cx + 6, BOT - 1.4, 4.5, 1.3, C(SNOW.mid));
  // bough tiers from bottom to top
  for (let k = tiers - 1; k >= 0; k--) {
    const yTop = Math.round(topY + (crownH * k) / tiers);
    const yBot = Math.round(topY + (crownH * (k + 1)) / tiers) - (k === tiers - 1 ? 1 : 0);
    const halfMax = 3 + (baseHalf - 3) * Math.pow((k + 1) / tiers, 0.85);
    for (let y = yTop; y <= yBot; y++) {
      const t = (y - yTop) / Math.max(1, yBot - yTop);
      const hw = Math.round(halfMax * (0.26 + 0.74 * Math.pow(t, 0.72)));
      for (let dx = -hw - 1; dx <= hw + 1; dx++) {
        const x = Math.round(cx) + dx;
        const lf = dx / Math.max(1, halfMax);
        const snowLine = 0.4 + 0.1 * Math.sin(dx * 0.85 + seed) + 0.09 * -lf + (k === tiers - 1 ? 0.05 : 0);
        const isSnow = t < snowLine;
        if (Math.abs(dx) > hw) {
          // fluffy snow overhang just outside the bough silhouette
          if (isSnow && t < snowLine - 0.06) p.set(x, y, C(lf > 0.3 ? "#dbe9f3" : SNOW.lit));
          continue;
        }
        if (y === yBot && ((x + seed) & 1) === 0) continue; // ragged fringe
        let col;
        if (isSnow) {
          if (t > snowLine - 0.08) col = "#b9d2e4";
          else if (lf < -0.12) col = t < snowLine - 0.2 ? SNOW.hi : SNOW.lit;
          else if (lf > 0.42) col = "#dbe9f3";
          else col = hash2(x >> 1, y >> 1, seed) > 0.86 ? SNOW.shade : SNOW.lit;
        } else {
          if (t < snowLine + 0.1 && t >= snowLine) col = lf < 0 ? "#2f5645" : "#27493a"; // shade under the snow shelf
          else if (y === yBot) col = lf < 0 ? "#2f5645" : "#254739";
          else col = lf < -0.35 ? "#86b491" : lf < 0.12 ? "#63966f" : lf < 0.55 ? "#4b7d5c" : "#3a644c";
          if (col >= "#4b" && hash2(x >> 1, y >> 1, seed + 5) > 0.88) col = lf < 0.1 ? "#6fa07b" : "#3f6e55";
        }
        p.set(x, y, C(col));
      }
    }
    // 1px dark underside seam so the tiers read as stacked layers
    for (let dx = -Math.round(halfMax * 0.8); dx <= Math.round(halfMax * 0.8); dx++) {
      const x = Math.round(cx) + dx;
      if (((x + seed) & 3) === 0) continue;
      if (yBot + 1 < crownBottom + 8) p.set(x, yBot + 1, C("#223f33", 150));
    }
  }
  // pointed snow tip
  p.set(Math.round(cx), topY, C(SNOW.hi));
  p.set(Math.round(cx) - 1, topY + 1, C(SNOW.hi));
  p.set(Math.round(cx) + 1, topY + 1, C(SNOW.shade));
  p.set(Math.round(cx), topY + 2, C("#3a644c"));
  p.outline(C("#22372f"));
  return p;
}

// angular quarry stones: boxy faceted boulders with snow-dusted top faces, frost and chips
export function makeOverhaulStoneSprite(spec, depleted) {
  const { w: W, h: H, bot: BOT } = OV_STONE;
  const p = new Px(W, H);
  const cx = W / 2;
  if (!depleted) {
    p.ellipse(cx + 2, BOT, 14, 3.2, C("#1c2838", 76));
    rawRock(p, cx - 5, BOT - 0.5, 22, 17, spec.seed, { snow: 0.62, shadow: false });
    rawRock(p, cx + 10, BOT - 0.5, 12, 10, spec.seed + 5, { snow: 0.5, shadow: false });
    // frost at the foot and a cold glint on the shaded side
    p.ellipse(cx - 6, BOT - 1.0, 7, 1.5, C(SNOW.lit, 205));
    p.ellipse(cx - 9, BOT - 1.6, 3.6, 1.1, C(SNOW.hi, 220));
    p.ellipse(cx + 10, BOT - 1.0, 4.6, 1.2, C(SNOW.mid, 190));
    p.set(cx - 11, BOT - 2, C("#ffffff"));
    p.set(cx + 4, BOT - 1, C("#e6fbf8"));
    // loose chips
    p.rect(cx - 15, BOT - 2, 3, 2, C(ROCK[3])); p.set(cx - 15, BOT - 2, C(ROCK[1])); p.set(cx - 14, BOT - 1, C(ROCK[5]));
    p.rect(cx + 13, BOT - 3, 2, 2, C(ROCK[4])); p.set(cx + 13, BOT - 3, C(ROCK[2]));
  } else {
    p.ellipse(cx + 1, BOT, 12, 2.6, C("#1c2838", 62));
    rawRock(p, cx - 7, BOT - 0.5, 11, 6, spec.seed + 1, { snow: 0.3, shadow: false });
    rawRock(p, cx + 1, BOT - 0.5, 10, 8, spec.seed + 3, { snow: 0.3, shadow: false });
    rawRock(p, cx + 9, BOT - 0.5, 8, 5, spec.seed + 7, { snow: 0.2, shadow: false });
    p.ellipse(cx - 4, BOT - 1.0, 7, 1.4, C(SNOW.mid, 190));
    p.ellipse(cx - 7, BOT - 1.6, 3.4, 1.0, C(SNOW.hi, 215));
    p.set(cx + 6, BOT - 1, C(ICE.light));
  }
  return p;
}

