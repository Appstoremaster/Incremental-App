import { Px, C, mulberry32 } from "./pixel-lib.mjs";
import { grassBlades, flower } from "./scene-kit.mjs";

/* ============================================================
   Runde 37: Außenstellen – Steinbruch, Holzfällerlager, Erzsteinbruch
   Neu gestaltet im Winter-Look der Farm: abgestimmte Farben, mehr
   Details, klare Abgrenzung der drei Bereiche und der Bildebenen.
   Die Arbeitspunkte der Tiere bleiben frei und unverändert:
   - Steinbruch: Slots (128,242) & (166,278), Treffer (106,236) & (144,272)
   - Holzfällerlager: Slots (294,276) & (366,276), Hackklotz (301..343, 256..274)
   - Erzsteinbruch: Slots (520,246) & (556,282), Treffer (546,240) & (580,276)
   ============================================================ */

const W = 640;
const H = 360;

/* ---------- copied / adapted helpers from pixel-art.mjs ---------- */

function paintSnowCanopy(p, cx, cy, r, seed, rng) {
  const w = p.w;
  const h = p.h;
  const mask = p.unionMask([
    [cx, cy - r * 0.24, r * 0.7, r * 0.62],
    [cx - r * 0.44, cy + r * 0.12, r * 0.54, r * 0.5],
    [cx + r * 0.44, cy + r * 0.1, r * 0.55, r * 0.5],
    [cx, cy + r * 0.36, r * 0.54, r * 0.42],
  ]);
  p.paintMask(mask, (x, y) => {
    const dx = (x - cx) / r;
    const dy = (y - cy) / r;
    const lv = -dx * 0.62 - dy * 0.95;
    const col = lv > 0.55 ? "#8aa37a" : lv > 0.15 ? "#748f66" : lv > -0.35 ? "#5e7a58" : "#4d684c";
    return C(col);
  });
  const isCanopy = (x, y) => x >= 0 && y >= 0 && x < w && y < h && mask[y * w + x] === 1;
  const isSnow = (x, y) => {
    if (!isCanopy(x, y)) return false;
    if (!isCanopy(x, y - 2)) return true;
    if (!isCanopy(x, y - 3) && (x + seed) % 3 !== 0) return true;
    if (!isCanopy(x, y - 4) && (x * 3 + seed) % 5 < 2) return true;
    return false;
  };
  const marks = Math.round(r * 0.8);
  for (let k = 0; k < marks; k++) {
    const a = rng() * Math.PI * 2;
    const rad = Math.sqrt(rng()) * r * 0.82;
    const x = Math.round(cx + Math.cos(a) * rad);
    const y = Math.round(cy + Math.sin(a) * rad * 0.9);
    if (!isCanopy(x, y) || isSnow(x, y)) continue;
    const dark = (x - cx) * 0.5 + (y - cy) > -2;
    p.set(x, y, C(dark ? "#506b4b" : "#829c74"));
    if (rng() < 0.45) p.set(x + 1, y, C(dark ? "#4a6447" : "#7d966f"));
  }
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      if (!isSnow(x, y)) continue;
      const bottom = !isSnow(x, y + 1);
      const top = !isSnow(x, y - 1);
      p.set(x, y, C(bottom ? "#c3d7e8" : top ? "#ffffff" : "#e6f1f8"));
    }
  }
  for (let y = 0; y < h - 1; y++) {
    for (let x = 0; x < w; x++) {
      if (!isSnow(x, y) || !isCanopy(x, y + 1)) continue;
      if (isSnow(x, y + 1)) continue;
      p.set(x, y + 1, C("#3f683a"));
    }
  }
}

function makeSnowTree(radius, seed) {
  const r = radius;
  const rng = mulberry32(seed);
  const w = Math.ceil(r * 2 + 16);
  const cx = w / 2;
  const cy = 4 + r * 0.9;
  const canopyBottom = 4 + 1.68 * r;
  const trunkVisible = Math.round(r * 0.42) + 10;
  const h = Math.round(canopyBottom + trunkVisible + 5);
  const p = new Px(w, h);
  const tx = Math.round(cx);
  const tw = r >= 17 ? 7 : 6;
  const left = tx - Math.floor(tw / 2);
  const trunkTop = Math.round(cy + r * 0.26);
  const trunkBot = h - 5;
  p.rect(left, trunkTop, tw, trunkBot - trunkTop + 1, C("#6b4a2f"));
  p.rect(left, trunkTop, 2, trunkBot - trunkTop + 1, C("#8a6544"));
  p.rect(left + tw - 2, trunkTop, 2, trunkBot - trunkTop + 1, C("#4c3320"));
  p.rect(left - 1, trunkBot - 2, 2, 3, C("#6b4a2f"));
  p.rect(left + tw - 1, trunkBot - 2, 2, 3, C("#4c3320"));
  p.set(left + 1, trunkTop + 6, C("#5a3d27"));
  p.set(left + 2, trunkTop + 11, C("#9b7650"));
  p.set(left + 1, trunkTop + 14, C("#5a3d27"));
  paintSnowCanopy(p, cx, cy, r, seed, rng);
  p.ellipse(tx, h - 5, r * 0.42 + 1, 3.0, C("#b9cfe0"));
  p.ellipse(tx, h - 5.6, r * 0.42, 2.2, C("#eef6fb"));
  p.ellipse(tx - 1.5, h - 6.2, r * 0.22, 1.0, C("#ffffff"));
  p.outline(C("#25372f"));
  return p;
}

function makePineSnow(h, seed) {
  const rng = mulberry32(seed);
  const w = Math.round(h * 0.70) + 8;
  const trunkH = Math.max(3, Math.round(h * 0.16));
  const p = new Px(w, h + trunkH + 2);
  const cx = Math.floor(w / 2);
  p.rect(cx - 1, h - 1, 3, trunkH + 2, C("#6b4a2f"));
  p.rect(cx - 1, h - 1, 1, trunkH + 2, C("#8a6544"));
  p.rect(cx + 1, h - 1, 1, trunkH + 2, C("#4f3520"));
  const tiers = 4 + (h >= 58 ? 1 : 0);
  const baseHalf = Math.max(4, Math.round(h * 0.36));
  for (let k = 0; k < tiers; k++) {
    const y0 = Math.round((h * k) / tiers);
    const y1 = Math.round((h * (k + 1)) / tiers) - 1;
    const tierH = y1 - y0 + 1;
    const maxHalf = Math.max(2, Math.round(baseHalf * (0.34 + (0.66 * (k + 1)) / tiers)));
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
  p.set(cx, 1, C("#ffffff"));
  p.outline(C("#25372f"));
  return p;
}

function stampPath(p, pts, widths, rng, pebbleCount) {
  const pos = (t) => {
    const f = t * (pts.length - 1);
    const seg = Math.min(pts.length - 2, Math.floor(f));
    const lt = f - seg;
    const [x0, y0] = pts[seg];
    const [x1, y1] = pts[seg + 1];
    return [x0 + (x1 - x0) * lt, y0 + (y1 - y0) * lt];
  };
  const [wo, wi, wc] = widths;
  for (let i = 0; i <= 200; i++) {
    const [x, y] = pos(i / 200);
    p.ellipse(x, y, wo, wo * 0.6, C("#6f5b40"));
  }
  for (let i = 0; i <= 200; i++) {
    const [x, y] = pos(i / 200);
    p.ellipse(x, y, wi, wi * 0.58, C("#a17f57"));
  }
  for (let i = 0; i <= 200; i++) {
    const [x, y] = pos(i / 200);
    p.ellipse(x + 1, y, wc, wc * 0.56, C("#b28f62"));
  }
  for (let i = 0; i <= 110; i++) {
    const [x, y] = pos(i / 110);
    const off = wc * 0.55;
    for (const o of [-off, off - 1]) p.ellipse(x + o, y, 2.4, 1.6, C("#c3a071", 80));
  }
  // snow crumbs and grass clumps biting into the warm path edge
  for (let i = 0; i < 90; i++) {
    const t = rng();
    const [x, y] = pos(t);
    const side = rng() < 0.5 ? -1 : 1;
    const ox = side * (wi + rng() * 2.8);
    const oy = (rng() - 0.5) * wi * 0.65;
    if (rng() < 0.42) {
      p.ellipse(x + ox, y + oy, 2 + rng() * 2.4, 1.4 + rng() * 1.3, C("#d7e6f0", 195));
      if (rng() < 0.55) p.set(x + ox - 0.6, y + oy - 0.8, C("#ffffff"));
    } else {
      p.ellipse(x + ox, y + oy, 2 + rng() * 2.1, 1.5 + rng() * 1.3, C(rng() < 0.5 ? "#6c8a56" : "#7c9a63"));
      if (rng() < 0.55) {
        p.set(x + side * (wi - 0.5), y + oy, C("#8fae78"));
        p.set(x + side * (wi + 0.5), y + oy - 1, C("#a3c08c"));
      }
    }
  }
  for (let i = 0; i < pebbleCount; i++) {
    const t = rng();
    const [x, y] = pos(t);
    const px = Math.round(x + (rng() * 2 - 1) * wc * 1.2 - 1);
    const py = Math.round(y + (rng() - 0.5) * wc);
    const kind = rng();
    if (kind < 0.4) {
      p.set(px, py, C("#cfbd9c"));
      p.set(px + 1, py, C("#d9c9aa"));
      p.set(px, py + 1, C("#8d7351"));
    } else if (kind < 0.74) {
      p.set(px, py, C("#977852"));
      p.set(px + 1, py, C("#a88962"));
    } else {
      p.set(px, py, C("#c3a476"));
    }
  }
}

// organic ground patch (dirt, gravel, stone dust): wavy, dithered edge instead of a clean oval
function groundPatch(p, cx, cy, rx, ry, layers, seed) {
  for (let x = Math.floor(cx - rx * 1.12); x <= Math.ceil(cx + rx * 1.12); x++) {
    const t = (x - cx) / rx;
    if (Math.abs(t) >= 1.08) continue;
    const wav = 1 + 0.075 * Math.sin(x * 0.11 + seed) + 0.045 * Math.sin(x * 0.29 + seed * 1.9);
    for (let k = 0; k < layers.length; k++) {
      const [f, col] = layers[k];
      const span = 1.08 - 0.07 * k;
      const tt = t / span;
      if (Math.abs(tt) >= 1) continue;
      const half = ry * wav * f * Math.sqrt(1 - tt * tt);
      if (half <= 0.3) continue;
      for (let y = Math.round(cy - half); y <= Math.round(cy + half); y++) {
        if (Math.abs(y - cy) > half - 1 && ((x * 7 + y * 13 + seed) & 3) === 0) continue;
        p.set(x, y, Array.isArray(col) ? C(col[0], col[1]) : C(col));
      }
    }
  }
}

// ore palettes: gold (pyrite), silver (galena / iron) and copper grains in dark rock
const ORE_GOLD = { hi: "#fff3bd", light: "#f9dc82", main: "#f0c14a", dark: "#a86f22", deep: "#6b4517" };
const ORE_SILVER = { hi: "#ffffff", light: "#e6eff5", main: "#c6d5e1", dark: "#71869b", deep: "#3f5063" };
const ORE_COPPER = { hi: "#ffd8ad", light: "#f2b480", main: "#dd8f55", dark: "#8d4b22", deep: "#5a2e14" };

function oreNugget(p, x, y, size, pal) {
  if (size <= 1) {
    p.set(x, y, C(pal.main));
    p.set(x + 1, y, C(pal.light));
    p.set(x, y + 1, C(pal.dark));
    return;
  }
  for (let dy = -size; dy <= size; dy++) {
    for (let dx = -size; dx <= size; dx++) {
      if (Math.abs(dx) + Math.abs(dy) > size + 1) continue;
      const v = dx + dy;
      p.set(x + dx, y + dy, C(v < -size * 0.35 ? pal.hi : v > size * 0.5 ? pal.dark : v > 0 ? pal.main : pal.light));
    }
  }
  p.set(x - 1, y - 1, C(pal.hi));
  p.set(x + size, y + size - 1, C(pal.deep));
}

function drawOreVein(p, x0, y0, x1, y1, pal, seed) {
  const rng = mulberry32(seed);
  const len = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0));
  for (let i = 0; i <= len; i++) {
    const t = i / Math.max(1, len);
    const px = Math.round(x0 + (x1 - x0) * t + Math.sin(t * 5 + seed) * 1.0);
    const py = Math.round(y0 + (y1 - y0) * t + Math.cos(t * 4 + seed * 0.7) * 0.9);
    p.set(px, py - 1, C(pal.deep));
    p.set(px, py, C(pal.main));
    p.set(px, py + 1, C(pal.dark));
    if (rng() < 0.34) p.set(px + 1, py, C(pal.light));
    if (rng() < 0.28) p.set(px - 1, py + 1, C(pal.dark));
    const nearEnd = i < 3 || i > len - 3;
    if (!nearEnd && i % 5 === 2) oreNugget(p, px + (rng() < 0.5 ? -1 : 1), py + (rng() < 0.5 ? 1 : 0), rng() < 0.34 ? 2 : 1, pal);
  }
}

// angular rock in 2.5D pixel style: quantised facets lit from upper left, seams, snow cap, optional ore grains
function drawBoulder(p, cx, cy, rx, ry, pal, opt = {}) {
  const ore = opt.ore === true;
  const snow = opt.snow !== false;
  const seed = opt.seed || 1;
  const rng = mulberry32(seed * 7919 + 13);
  p.ellipse(cx + rx * 0.12, cy + ry - 0.6, rx + 3.2, Math.max(2.4, ry * 0.28), C("#16221a", 85));
  const inside = (x, y) => {
    const nx = (x - cx) / rx, ny = (y - cy) / ry;
    if (Math.abs(nx) >= 1 || Math.abs(ny) >= 1) return false;
    const skewL = 0.3 + 0.22 * ((seed * 3) % 3) / 2;
    const skewR = 0.16 + 0.26 * ((seed * 7) % 3) / 2;
    const nx2 = nx * (ny < 0 ? 1 + (nx < 0 ? skewL : skewR) * -ny : 1);
    const e = Math.pow(Math.abs(nx2), 4.2) + Math.pow(Math.abs(ny), 3.2);
    return e < 1.03;
  };
  const edge = (x, y) => inside(x, y) && (!inside(x - 1, y) || !inside(x + 1, y) || !inside(x, y - 1) || !inside(x, y + 1));
  for (let y = Math.floor(cy - ry - 1); y <= Math.ceil(cy + ry + 1); y++) {
    for (let x = Math.floor(cx - rx - 1); x <= Math.ceil(cx + rx + 1); x++) {
      if (!inside(x, y)) continue;
      if (edge(x, y)) {
        p.set(x, y, C(pal.deep));
        continue;
      }
      const nx = (x - cx) / rx, ny = (y - cy) / ry;
      const topLine = -0.24 + 0.36 * nx + 0.1 * Math.sin(seed * 1.7 + nx * 2.2);
      const sideLine = 0.3 + 0.26 * ny + 0.06 * Math.sin(seed + ny * 3);
      let col;
      if (ny < topLine) {
        col = nx < -0.1 + 0.12 * Math.sin(seed) ? pal.hi : pal.light;
      } else if (nx > sideLine) {
        col = ny > 0.2 ? pal.dark : pal.mid;
      } else {
        col = ny > 0.44 ? pal.mid : pal.base;
        if (ny > 0.02 && ny < 0.12 && nx < 0.05) col = pal.light;
      }
      if (ny > 0.8) col = ny > 0.9 ? pal.deep : pal.dark;
      p.set(x, y, C(col));
    }
  }
  const seam = (x, y, col) => {
    if (inside(x, y) && !edge(x, y)) p.set(x, y, col);
  };
  for (let x = Math.floor(cx - rx * 0.8); x <= Math.ceil(cx + rx * 0.7); x++) {
    const nx = (x - cx) / rx;
    const fy = Math.round(cy + ry * (-0.24 + 0.36 * nx + 0.1 * Math.sin(seed * 1.7 + nx * 2.2)));
    seam(x, fy, C(pal.hi));
    seam(x, fy + 1, C(pal.mid, 190));
  }
  for (let y = Math.floor(cy - ry * 0.35); y <= Math.ceil(cy + ry * 0.8); y++) {
    const ny = (y - cy) / ry;
    const fx = Math.round(cx + rx * (0.3 + 0.26 * ny + 0.06 * Math.sin(seed + ny * 3)));
    seam(fx, y, C(pal.deep, 185));
  }
  p.line(Math.round(cx - rx * 0.34), Math.round(cy + ry * 0.06), Math.round(cx + rx * 0.12), Math.round(cy + ry * 0.46), C(pal.deep, 170), 1);
  p.line(Math.round(cx - rx * 0.42), Math.round(cy + ry * 0.36), Math.round(cx - rx * 0.2), Math.round(cy + ry * 0.52), C(pal.dark), 1);
  for (let i = 0; i < 5; i++) {
    const px = Math.round(cx + (rng() - 0.6) * rx * 0.9);
    const py = Math.round(cy + (rng() - 0.25) * ry * 0.8);
    if (inside(px, py) && !edge(px, py)) p.set(px, py, C(i % 2 ? pal.dark : pal.mid));
  }
  if (snow) {
    const cap = opt.cap === undefined ? 0.36 : opt.cap;
    for (let x = Math.floor(cx - rx); x <= Math.ceil(cx + rx); x++) {
      const nn = (x - cx) / rx;
      const line = cy - ry * (cap + 0.09 * Math.sin(x * 0.7 + seed) - 0.14 * nn * nn);
      for (let y = Math.floor(cy - ry); y <= Math.ceil(line); y++) {
        if (!inside(x, y) || edge(x, y)) continue;
        p.set(x, y, C(y <= line - 1.2 ? "#ffffff" : "#e7f2f9"));
      }
    }
    // cool snow shadow under the white cap so it reads as depth
    for (let x = Math.floor(cx - rx * 0.85); x <= Math.ceil(cx + rx * 0.85); x++) {
      const nn = (x - cx) / rx;
      const line = cy - ry * (cap + 0.09 * Math.sin(x * 0.7 + seed) - 0.14 * nn * nn);
      const yy = Math.ceil(line) + 1;
      if (inside(x, yy) && !edge(x, yy)) p.set(x, yy, C("#c5dbea"));
    }
  }
  if (ore) {
    const pals = [ORE_GOLD, ORE_GOLD, ORE_SILVER, ORE_COPPER];
    const spots = 6 + Math.floor(rng() * 2);
    for (let i = 0; i < spots; i++) {
      const x = Math.round(cx + (rng() - 0.5) * rx * 1.05);
      const y = Math.round(cy + (rng() - 0.5) * ry * 0.95);
      if (!inside(x, y) || !inside(x + 2, y + 2) || edge(x, y) || edge(x + 2, y + 2)) continue;
      const pal2 = pals[Math.floor(rng() * pals.length)];
      oreNugget(p, x, y, rng() < 0.45 ? 2 : 1, pal2);
      if (rng() < 0.6) {
        const tx = x + (rng() < 0.5 ? -3 : 3), ty = y + (rng() < 0.5 ? 1 : -1);
        if (inside(tx, ty) && !edge(tx, ty)) {
          p.set(tx, ty, C(pal2.dark));
          p.set(tx + Math.sign(tx - x), ty, C(pal2.main));
        }
      }
    }
  }
}

/* ---------- small scene helpers ---------- */

// layered snow drift, heavier toward the edges
function snowDrift(p, cx, cy, rx, ry, boost = 1) {
  p.ellipse(cx + 0.5, cy + 0.8, rx, ry, C("#9db9cb", 75 * boost));
  p.ellipse(cx, cy, rx, ry, C("#cbdde9", 128 * boost));
  p.ellipse(cx - rx * 0.08, cy - ry * 0.16, rx * 0.82, ry * 0.76, C("#e3eef5", 170 * boost));
  p.ellipse(cx - rx * 0.16, cy - ry * 0.3, rx * 0.56, ry * 0.5, C("#f4f9fc", 195 * boost));
  p.ellipse(cx - rx * 0.22, cy - ry * 0.36, rx * 0.3, ry * 0.26, C("#ffffff", 210 * boost));
}

// small jagged snow dusting on grass / ground
function frostSpeckle(p, rng, n, x0, y0, x1, y1) {
  for (let i = 0; i < n; i++) {
    const x = Math.round(x0 + rng() * (x1 - x0));
    const y = Math.round(y0 + rng() * (y1 - y0));
    const pick = rng();
    if (pick < 0.5) p.set(x, y, C("#e9f3f9", 170));
    else if (pick < 0.8) p.set(x, y, C("#cfe1ed", 150));
    else p.set(x, y, C("#ffffff", 200));
  }
}

function pineCluster(p, cx, by, h, seed) {
  const pine = makePineSnow(h, seed);
  p.ellipse(cx + 4, by - 1.5, h * 0.24, 2.8, C("#16231a", 60));
  p.blit(pine, Math.round(cx - pine.w / 2), by - pine.h + 2);
}

function snowTreeCluster(p, cx, by, rad, seed) {
  const spr = makeSnowTree(rad, cx * 29 + 7);
  p.ellipse(cx + 3, by - 2, rad * 0.75, 2.6, C("#16231a", 56));
  p.blit(spr, cx - Math.round(spr.w / 2), by - spr.h);
}

function flowerSpot(p, x, y, petal, rng) {
  flower(p, x, y, petal, rng, false);
}

// wooden sign post with snow cap and a small icon board
function signPost(p, x, baseY, kind, h = 26) {
  // ground shadow
  p.ellipse(x + 2, baseY, 6, 2, C("#1c2a1a", 70));
  // post
  p.rect(x - 1, baseY - h, 3, h, C("#7a5434"));
  p.rect(x - 1, baseY - h, 1, h, C("#a67a4e"));
  p.rect(x + 1, baseY - h, 1, h, C("#593a22"));
  p.set(x, baseY - 5, C("#5a3d27"));
  // snow on the post top
  p.rect(x - 2, baseY - h - 2, 5, 2, C("#f4f9fc"));
  p.set(x - 2, baseY - h - 2, C("#ffffff"));
  p.set(x, baseY - h - 3, C("#ffffff"));
  // board
  const bw = 16, bh = 12, bx = x - 7, by = baseY - h + 4;
  p.rect(bx - 1, by - 1, bw + 2, bh + 2, C("#3a2a1c"));
  p.rect(bx, by, bw, bh, C("#d8bd90"));
  p.rect(bx, by, bw, 2, C("#efd9ae"));
  p.rect(bx, by + bh - 2, bw, 2, C("#b29264"));
  p.rect(bx, by, 1, bh, C("#c9ab7c"));
  if (kind === "stein") {
    p.ellipse(bx + 8, by + 7, 4.2, 3.1, C("#5b6873"));
    p.ellipse(bx + 8, by + 6.4, 3.6, 2.4, C("#93a0aa"));
    p.rect(bx + 5, by + 4, 3, 1, C("#d7e1e7"));
    p.set(bx + 6, by + 3, C("#f4f9fc"));
  } else if (kind === "holz") {
    p.rect(bx + 3, by + 6, 10, 3, C("#8a5e3a"));
    p.rect(bx + 3, by + 3, 10, 3, C("#a6764a"));
    p.ellipse(bx + 12.5, by + 4.5, 1.8, 1.8, C("#e2c188"));
    p.ellipse(bx + 12.5, by + 7.5, 1.8, 1.8, C("#e2c188"));
    p.set(bx + 12, by + 4, C("#8a603a"));
    p.set(bx + 12, by + 7, C("#8a603a"));
  } else {
    p.ellipse(bx + 8, by + 6.5, 4, 3.2, C("#4b4558"));
    p.ellipse(bx + 7.2, by + 5.8, 2.7, 2.2, C("#777083"));
    oreNugget(p, bx + 8, by + 6, 2, ORE_GOLD);
    oreNugget(p, bx + 5, by + 8, 1, ORE_SILVER);
  }
  // snow dusting on the board top
  p.rect(bx + 1, by - 1, 6, 1, C("#ffffff"));
  p.set(bx + 8, by - 1, C("#e9f3f9"));
  // nails
  p.set(bx + 2, by + 2, C("#5a4028"));
  p.set(bx + 13, by + 2, C("#5a4028"));
}

// post with a warm glowing lantern (light source for the camp / mine)
function lanternPost(p, x, baseY, h = 24) {
  p.ellipse(x + 2, baseY, 7, 2.2, C("#1c2a1a", 65));
  p.rect(x - 1, baseY - h, 3, h, C("#7a5434"));
  p.rect(x - 1, baseY - h, 1, h, C("#a67a4e"));
  p.rect(x + 1, baseY - h, 1, h, C("#593a22"));
  // cross arm
  p.rect(x - 5, baseY - h + 2, 6, 2, C("#7a5434"));
  p.rect(x - 5, baseY - h + 2, 6, 1, C("#a67a4e"));
  // warm glow halo
  const lx = x - 5, ly = baseY - h + 9;
  for (const [r, a] of [[16, 18], [11, 30], [7, 52], [4, 90]]) p.ellipse(lx, ly, r, r, C("#ffd98a", a));
  // little lamp housing hanging from the arm
  p.rect(lx - 2, ly - 4, 5, 8, C("#3a2a1c"));
  p.rect(lx - 1, ly - 3, 3, 6, C("#ffe39a"));
  p.rect(lx - 1, ly - 3, 1, 3, C("#fff7d6"));
  p.rect(lx - 2, ly - 5, 5, 2, C("#5a4028"));
  p.set(lx, ly - 6, C("#7a5434"));
  p.rect(lx - 1, ly + 3, 3, 1, C("#6b4a2f"));
  // snow cap on post
  p.rect(x - 2, baseY - h - 1, 5, 2, C("#f4f9fc"));
  p.set(x, baseY - h - 2, C("#ffffff"));
}

// small footprints along a path, alternating left/right
function footprints(p, rng, pts, count) {
  const pos = (t) => {
    const f = t * (pts.length - 1);
    const seg = Math.min(pts.length - 2, Math.floor(f));
    const lt = f - seg;
    const [x0, y0] = pts[seg];
    const [x1, y1] = pts[seg + 1];
    return [x0 + (x1 - x0) * lt, y0 + (y1 - y0) * lt];
  };
  for (let i = 0; i < count; i++) {
    const t = (i + 0.5) / count;
    const [x, y] = pos(t);
    const off = i % 2 ? 2.2 : -2;
    p.set(Math.round(x + off), Math.round(y + 1), C("#6f5a3e", 150));
    p.set(Math.round(x + off), Math.round(y + 2), C("#7d6648", 125));
  }
}

// little guidepost at the path fork: three small arrow boards (stone, wood, ore)
function guidePost(p, x, baseY) {
  p.ellipse(x + 3, baseY, 8, 2.4, C("#1c2a1a", 65));
  p.rect(x - 1, baseY - 22, 3, 22, C("#7a5434"));
  p.rect(x - 1, baseY - 24, 1, 24, C("#a67a4e"));
  p.rect(x + 1, baseY - 22, 1, 22, C("#593a22"));
  p.rect(x - 2, baseY - 25, 5, 2, C("#f4f9fc"));
  p.set(x, baseY - 26, C("#ffffff"));
  const board = (y, dir, col, icon) => {
    const len = 13;
    const x0 = dir < 0 ? x - 1 - len : x + 1;
    p.rect(x0 - 1, y - 1, len + 2, 7, C("#3a2a1c"));
    p.rect(x0, y, len, 5, C("#d8bd90"));
    p.rect(x0, y, len, 1, C("#efd9ae"));
    p.rect(x0, y + 4, len, 1, C("#b29264"));
    // arrow point
    if (dir < 0) {
      p.rect(x0 - 2, y + 1, 1, 3, C("#d8bd90"));
      p.rect(x0 - 3, y + 2, 1, 1, C("#d8bd90"));
      p.set(x0 - 4, y + 2, C("#3a2a1c"));
    } else {
      p.rect(x0 + len + 1, y + 1, 1, 3, C("#d8bd90"));
      p.rect(x0 + len + 2, y + 2, 1, 1, C("#d8bd90"));
      p.set(x0 + len + 3, y + 2, C("#3a2a1c"));
    }
    if (icon === "stein") p.ellipse(x0 + len / 2, y + 2.7, 2.2, 1.8, C("#7a8792"));
    else if (icon === "holz") p.rect(x0 + len / 2 - 3, y + 2, 6, 2, C("#8a5e3a"));
    else p.set(Math.round(x0 + len / 2), y + 3, C("#f0c14a"));
  };
  board(baseY - 22, -1, "#b29264", "stein");
  board(baseY - 15, 1, "#b29264", "holz");
  board(baseY - 8, 1, "#b29264", "erz");
}

/* ============================================================
   Main scene builder
   ============================================================ */

export function buildOutsideBackground() {
  const rng = mulberry32(20261223);
  const p = new Px(W, H);

  /* 1. winter sky: soft gradient matching the farm, pale sun glow and layered clouds */
  const skyStops = [
    [0, "#7fa9cf"], [14, "#8fb5d6"], [30, "#a6c8e1"], [48, "#c0d9ea"],
    [66, "#d7e8f2"], [82, "#e8f2f5"], [96, "#f1f5f1"], [108, "#f3f4eb"],
  ];
  for (let y = 0; y < 110; y++) {
    let col = C(skyStops[skyStops.length - 1][1]);
    for (let i = 0; i < skyStops.length - 1; i++) {
      const [y0, c0] = skyStops[i];
      const [y1, c1] = skyStops[i + 1];
      if (y >= y0 && y <= y1) {
        const t = (y - y0) / Math.max(1, y1 - y0);
        const a0 = C(c0);
        const a1 = C(c1);
        col = [Math.round(a0[0] + (a1[0] - a0[0]) * t), Math.round(a0[1] + (a1[1] - a0[1]) * t), Math.round(a0[2] + (a1[2] - a0[2]) * t), 255];
        break;
      }
    }
    p.rect(0, y, W, 1, col);
  }
  // very soft warm sun glow from upper left
  for (const [rx, ry, a] of [[120, 48, 12], [84, 34, 14], [52, 22, 18], [28, 12, 26]]) {
    p.ellipse(74, 34, rx, ry, C("#fff2cf", a));
  }
  // flat, soft clouds with a bright top and cool underside
  const cloud = (cx, cy, rx, ry) => {
    p.ellipse(cx, cy + ry * 0.42, rx, ry * 0.55, C("#c0d5e5", 130));
    p.ellipse(cx, cy, rx * 0.92, ry, C("#edf5fa", 205));
    p.ellipse(cx - rx * 0.28, cy - ry * 0.34, rx * 0.52, ry * 0.58, C("#f9fcfe", 225));
    p.ellipse(cx - rx * 0.42, cy - ry * 0.48, rx * 0.26, ry * 0.34, C("#ffffff", 230));
    p.ellipse(cx + rx * 0.34, cy + ry * 0.25, rx * 0.44, ry * 0.46, C("#d9e8f2", 120));
  };
  cloud(92, 28, 34, 8);
  cloud(212, 48, 24, 6);
  cloud(356, 24, 42, 10);
  cloud(486, 44, 28, 7);
  cloud(586, 24, 24, 6);
  cloud(24, 52, 20, 5);

  /* 2. distant snow mountains + rolling winter hills */
  const ridge = (x) => 86 - (17 + Math.sin(x / 78 + 0.7) * 8.5 + Math.sin(x / 33 + 2.1) * 3.8 + Math.sin(x / 15 + 0.4) * 1.6);
  for (let x = 0; x < W; x++) {
    const top = Math.round(ridge(x));
    const slope = Math.round(ridge(x + 2) - ridge(x - 2));
    for (let y = top; y < 108; y++) {
      const d = y - top;
      let col;
      if (d <= 2) col = "#f2f8fc";
      else if (d <= 4 && slope <= 1) col = "#dceaf4";
      else if (d <= 7 && slope < -1) col = "#c7dbea";
      else if (slope > 0) col = d > 12 ? "#7e9ab4" : "#8fa9c2";
      else col = d > 14 ? "#8aa4bd" : "#a4bcd4";
      if (d > 20) col = "#809cb6";
      p.set(x, y, C(col));
    }
  }
  // crisp bright snow ridges on the left faces of the far peaks
  for (let x = 2; x < W - 2; x += 2) {
    const top = Math.round(ridge(x));
    if (ridge(x + 2) < ridge(x) && (x % 6 < 3)) {
      p.set(x, top + 1, C("#ffffff"));
      p.set(x, top + 2, C("#d9e9f4"));
      p.set(x + 1, top + 3, C("#c1d7e8"));
    }
  }
  const hill = (x) => 102 - (8 + Math.sin(x / 98 + 2.3) * 5.2 + Math.sin(x / 44 + 0.6) * 2.4);
  for (let x = 0; x < W; x++) {
    const top = Math.round(hill(x));
    for (let y = top; y < 114; y++) {
      const d = y - top;
      let col = "#7f9c86";
      if (d <= 1) col = "#e8f2f7";
      else if (d <= 3) col = "#b9d0d0";
      else if (d <= 5) col = "#96b09d";
      else if (d > 8) col = "#75927c";
      p.set(x, y, C(col));
    }
  }
  for (let x = 0; x < W; x++) {
    const top = Math.round(hill(x));
    if (Math.sin(x * 0.21 + 1.1) + Math.sin(x * 0.1 + 0.4) > 0.75) {
      p.set(x, top, C("#ffffff"));
      p.set(x + 1, top, C("#eef6fb"));
    }
  }

  /* 3. winter meadow matching the farm: muted green, frost patches, grass and small flowers */
  p.rect(0, 110, W, H - 110, C("#86a873"));
  const patchCols = ["#7c9f68", "#70935c", "#94b37f", "#698b55", "#8aac77", "#739660"];
  for (let i = 0; i < 110; i++) {
    const x = rng() * W;
    const y = 112 + rng() * (H - 112);
    p.ellipse(x, y, 22 + rng() * 52, 8 + rng() * 18, C(patchCols[(rng() * patchCols.length) | 0], 58));
  }
  grassBlades(p, rng, 5200, 0, 112, W, H);
  // frosted grass patches to tie the meadow to the snowy farm
  for (let i = 0; i < 46; i++) {
    const x = rng() * W;
    const y = 126 + rng() * (H - 130);
    p.ellipse(x, y, 10 + rng() * 28, 3 + rng() * 8, C(rng() < 0.5 ? "#d4e5ef" : "#c3d9e7", 46));
  }
  frostSpeckle(p, rng, 260, 0, 114, W, H);

  /* 4. snow drifts at the edges and between the sites */
  snowDrift(p, 14, 154, 26, 9);
  snowDrift(p, 208, 190, 22, 7);
  snowDrift(p, 430, 186, 24, 8);
  snowDrift(p, 634, 214, 24, 12);
  snowDrift(p, 630, 306, 26, 8);
  snowDrift(p, 8, 318, 20, 7);
  snowDrift(p, 196, 330, 26, 7);
  snowDrift(p, 450, 330, 24, 7);
  snowDrift(p, 596, 334, 24, 7);
  snowDrift(p, 264, 222, 14, 5);
  snowDrift(p, 398, 226, 15, 5);

  /* 5. distant tree line behind the sites (snow trees + firs, like the farm horizon) */
  const backTrees = [[8, 142, 16], [30, 136, 11], [196, 140, 12], [218, 136, 9], [414, 142, 13], [434, 136, 9], [628, 146, 16], [608, 138, 11]];
  for (const [cx, by, rad] of backTrees) snowTreeCluster(p, cx, by, rad, 0);
  const backPines = [[48, 148, 28, 4], [64, 142, 20, 10], [184, 142, 24, 8], [232, 140, 28, 12], [398, 142, 26, 16], [426, 140, 22, 20], [582, 148, 32, 24], [606, 146, 24, 28], [636, 150, 28, 32]];
  for (const [cx, by, h, seed] of backPines) pineCluster(p, cx, by, h, seed);

  /* 6. footpaths from the bottom edge to the three sites */
  const mainPath = [[320, 366], [320, 342], [319, 326], [321, 310]];
  const leftPath = [[320, 310], [284, 303], [236, 302], [178, 299], [126, 291]];
  const midPath = [[320, 308], [322, 298], [324, 288]];
  const rightPath = [[321, 310], [356, 304], [406, 302], [462, 299], [510, 290]];
  stampPath(p, mainPath, [10, 8.6, 5.6], rng, 36);
  stampPath(p, leftPath, [8.4, 7.4, 4.8], rng, 46);
  stampPath(p, midPath, [6.8, 6, 4.2], rng, 16);
  stampPath(p, rightPath, [8.4, 7.4, 4.8], rng, 46);
  footprints(p, rng, [[322, 352], [318, 330], [320, 316]], 9);
  footprints(p, rng, [[308, 308], [268, 302], [220, 300], [166, 296]], 9);
  footprints(p, rng, [[332, 308], [382, 303], [440, 300], [492, 294]], 9);
  // small guidepost beside the fork (kept off the path and away from the work slots)
  guidePost(p, 338, 331);

  /* 7. STATION LEFT – Steinbruch (cool blue-grey stone, snow caps, gravel forecourt) */
  const rockA = { base: "#8d9aa4", light: "#b2bfc8", hi: "#d8e3e9", mid: "#76848f", dark: "#5d6b77", deep: "#3c4953" };
  groundPatch(p, 102, 277, 96, 30, [[1.0, ["#6e7c87", 128]], [0.94, "#8b99a3"], [0.87, "#a4b0b9"], [0.72, "#bcc7cd"]], 11);
  p.ellipse(118, 281, 54, 12, C("#a8b5bc", 145));
  // cool chiselled pebbles, stone dust and a few warm sand grains
  for (let i = 0; i < 185; i++) {
    const ang = rng() * Math.PI * 2;
    const rad = Math.sqrt(rng());
    const x = Math.round(102 + Math.cos(ang) * rad * 84);
    const y = Math.round(276 + Math.sin(ang) * rad * 25);
    const pick = rng();
    if (pick < 0.38) p.set(x, y, C("#7c8a94"));
    else if (pick < 0.66) {
      p.rect(x, y, 2, 1, C("#63717c"));
      p.set(x, y - 1, C("#dbe5ea"));
    } else if (pick < 0.88) p.set(x, y, C("#cbd6db"));
    else p.set(x, y, C("#c2b294"));
  }
  // stepped rock wall behind the work boulders
  drawBoulder(p, 44, 212, 38, 36, rockA, { seed: 11, cap: 0.32 });
  drawBoulder(p, 96, 200, 42, 44, rockA, { seed: 23, cap: 0.3 });
  drawBoulder(p, 152, 214, 38, 34, rockA, { seed: 37, cap: 0.32 });
  drawBoulder(p, 20, 238, 16, 16, rockA, { seed: 47, cap: 0.3 });
  // chisel traces on the big cliff face (subtle, dark strata and cut notches)
  for (const [x0, y0, x1, y1] of [[72, 196, 92, 198], [104, 208, 128, 209], [78, 222, 96, 224], [120, 192, 132, 193], [138, 228, 156, 229]]) {
    p.line(x0, y0, x1, y1, C(rockA.dark, 150), 1);
    p.line(x0 + 1, y0 + 1, x1 - 1, y0 + 2, C(rockA.hi, 130), 1);
  }
  // a carved step/ledge with snow on the cliff
  p.rect(58, 228, 34, 3, C(rockA.mid));
  p.rect(58, 228, 34, 1, C(rockA.hi));
  p.rect(60, 226, 26, 2, C("#eef6fb"));
  p.set(62, 225, C("#ffffff"));
  p.set(78, 225, C("#ffffff"));
  // stacked ashlar blocks at the left front (rounded, chiselled, snow dusted)
  const ashlar = (bx, by, bw, bh) => {
    p.ellipse(bx + bw / 2 + 2, by + bh + 1, bw * 0.55, 2.6, C("#1c2a1a", 62));
    p.rect(bx - 1, by - 1, bw + 2, bh + 2, C(rockA.deep));
    p.rect(bx, by, bw, bh, C(rockA.base));
    p.rect(bx, by, bw, 2, C(rockA.hi));
    p.rect(bx, by, 2, bh, C(rockA.light));
    p.rect(bx, by + bh - 2, bw, 2, C(rockA.dark));
    p.rect(bx + bw - 2, by, 2, bh, C(rockA.mid));
    p.rect(bx + 3, by + 3, 5, 1, C(rockA.dark));
    p.rect(bx + 6, by + 4, 4, 1, C(rockA.mid));
    p.set(bx + 3, by, C("#ffffff"));
    p.set(bx + 4, by, C("#eef6fb"));
    p.set(bx + 5, by + 1, C("#dbe9f2"));
    p.set(bx + bw - 4, by + bh - 4, C(rockA.deep, 170));
    p.set(bx + bw - 5, by + bh - 4, C(rockA.dark));
  };
  ashlar(12, 290, 23, 12);
  ashlar(36, 292, 20, 11);
  ashlar(20, 276, 22, 13);
  ashlar(43, 280, 18, 12);
  ashlar(64, 296, 16, 10);
  // snow caps on the top row of blocks
  p.rect(21, 274, 19, 2, C("#f4f9fc"));
  p.rect(44, 278, 15, 2, C("#f4f9fc"));
  p.set(23, 273, C("#ffffff"));
  p.set(48, 277, C("#ffffff"));
  // the two quarry boulders the animals hit (impacts 106,236 and 144,272)
  drawBoulder(p, 96, 241, 15, 11, rockA, { seed: 41, snow: false });
  drawBoulder(p, 134, 274, 16, 12, rockA, { seed: 43, snow: false });
  // chiselled highlight and a small fresh crack on both work boulders
  p.line(100, 235, 108, 236, C("#e4edf2", 210), 1);
  p.line(103, 238, 108, 243, C(rockA.deep, 180), 1);
  p.line(138, 269, 147, 270, C("#e4edf2", 210), 1);
  p.line(141, 272, 145, 278, C(rockA.deep, 180), 1);
  // rubble and stone chips (kept off the slots and impact spots)
  for (const [cx, cy, r] of [[78, 251, 3.2], [112, 257, 2.4], [154, 290, 3.4], [116, 294, 2.8], [158, 256, 2.4], [64, 264, 2.6], [176, 266, 2.2], [80, 283, 2.2]]) {
    p.ellipse(cx + 1, cy + r * 0.4, r, r * 0.6, C("#1c2a1a", 60));
    p.ellipse(cx, cy, r, r * 0.7, C(rockA.dark));
    p.ellipse(cx - 0.6, cy - 0.8, r * 0.6, r * 0.36, C(rockA.light));
    p.set(Math.round(cx - 1), Math.round(cy - 1), C("#eef6fb"));
  }
  // wooden quarry sign at the left edge of the zone (kept clear of the work boulder at 96,241)
  signPost(p, 42, 270, "stein", 24);

  /* boundary quarry | wood: snow-capped posts and a rope line */
  const ropePost = (x, y, h) => {
    p.ellipse(x + 1.5, y, 4.5, 1.8, C("#1c2a1a", 60));
    p.rect(x - 1, y - h, 3, h, C("#7a5434"));
    p.rect(x - 1, y - h, 1, h, C("#a67a4e"));
    p.rect(x + 1, y - h, 1, h, C("#593a22"));
    p.rect(x - 2, y - h - 1, 5, 2, C("#f4f9fc"));
    p.set(x, y - h - 2, C("#ffffff"));
  };
  ropePost(204, 250, 19);
  ropePost(212, 230, 18);
  ropePost(220, 210, 18);
  // sagging rope between the posts
  for (const [x0, y0, x1, y1] of [[204, 233, 212, 214], [212, 214, 220, 195]]) {
    const steps = Math.abs(x1 - x0) + Math.abs(y1 - y0);
    for (let i = 0; i <= steps; i++) {
      const t = i / Math.max(1, steps);
      const sag = Math.sin(t * Math.PI) * 2.2;
      p.set(Math.round(x0 + (x1 - x0) * t), Math.round(y0 + (y1 - y0) * t + sag), C("#8a6a44"));
      if (i % 3 === 0) p.set(Math.round(x0 + (x1 - x0) * t), Math.round(y0 + (y1 - y0) * t + sag) - 1, C("#c9a36a"));
    }
  }
  // snow bush beside the boundary
  const bush = makeSnowTree(8, 77);
  p.blit(bush, 226 - Math.round(bush.w / 2), 204 - bush.h + 6);
  p.ellipse(230, 204, 12, 2.4, C("#16231a", 45));

  /* 8. STATION MIDDLE – Holzfällerlager (warm wood, firs, clearing, logs) */
  pineCluster(p, 240, 198, 56, 31);
  pineCluster(p, 402, 204, 62, 35);
  pineCluster(p, 378, 176, 44, 39);
  pineCluster(p, 262, 182, 36, 33);
  // snow mound at the fir line
  p.ellipse(248, 197, 22, 4, C("#dfeef6", 150));
  p.ellipse(400, 203, 26, 4, C("#dfeef6", 150));
  // clearing with sawdust, wood chips and a soft shadow where the chopping block stands
  groundPatch(p, 322, 294, 82, 21, [[1.0, ["#6c5840", 132]], [0.94, "#8a7050"], [0.86, "#a08660"], [0.72, "#b79d73"]], 23);
  p.ellipse(324, 300, 36, 6, C("#c2a87e", 140));
  p.ellipse(322, 272, 26, 4.2, C("#2c281c", 72));
  for (let i = 0; i < 140; i++) {
    const ang = rng() * Math.PI * 2;
    const rad = Math.sqrt(rng());
    const x = Math.round(322 + Math.cos(ang) * rad * 68);
    const y = Math.round(292 + Math.sin(ang) * rad * 16);
    const col = rng() < 0.42 ? "#e3bc7f" : rng() < 0.5 ? "#c99a5e" : "#f0d5a4";
    p.rect(x, y, 1 + ((rng() * 2) | 0), 1, C(col));
  }
  // stacked logs left of the clearing (ends show growth rings), with snow on top
  const pileLog = (x, y, len, th, snow = false) => {
    p.rect(x - 1, y + th, len + 2, 2, C("#3a2b1c", 70));
    p.rect(x, y, len, th, C("#7a5434"));
    p.rect(x, y, len, 1, C("#a67a4e"));
    p.rect(x, y + th - 1, len, 1, C("#593a22"));
    p.rect(x + 2, y + 2, len - 5, 1, C("#8f6740"));
    p.ellipse(x + len - 0.6, y + th / 2 - 0.2, 2.4, th / 2, C("#4f3520"));
    p.ellipse(x + len - 0.8, y + th / 2 - 0.2, 1.7, th / 2 - 0.7, C("#e2c188"));
    p.ellipse(x + len - 0.8, y + th / 2 - 0.2, 0.8, th / 4 - 0.2, C("#c49a60"));
    p.set(x + 3, y + 2, C("#5f4128"));
    p.set(x + 7, y + 3, C("#9c7044"));
    if (snow) {
      p.rect(x + 2, y - 1, len - 4, 1, C("#f4f9fc"));
      p.set(x + 4, y - 2, C("#ffffff"));
      p.set(x + 12, y - 2, C("#ffffff"));
      p.set(x + len - 6, y - 1, C("#e9f3f9"));
    }
  };
  p.ellipse(268, 283, 30, 5, C("#2c281c", 60));
  pileLog(230, 272, 23, 8, false);
  pileLog(246, 272, 20, 8, false);
  pileLog(238, 262, 24, 8, true);
  pileLog(255, 262, 21, 8, true);
  pileLog(247, 252, 22, 8, true);
  p.rect(247, 250, 19, 2, C("#f4f9fc"));
  p.set(250, 249, C("#ffffff"));
  p.set(260, 249, C("#ffffff"));
  // neat split firewood stack right of the clearing
  pileLog(386, 278, 17, 5, false);
  pileLog(388, 273, 17, 5, false);
  pileLog(390, 268, 17, 5, true);
  p.rect(392, 266, 12, 1, C("#f4f9fc"));
  // two tree stumps with snow caps
  const stump = (sx, sy, sw, sh) => {
    p.ellipse(sx + 1, sy + sh + 1, sw * 0.62, 2.6, C("#22301f", 62));
    p.rect(sx - sw / 2, sy, sw, sh, C("#7b5434"));
    p.rect(sx - sw / 2, sy, 2, sh, C("#946843"));
    p.rect(sx + sw / 2 - 2, sy, 2, sh, C("#593a22"));
    p.ellipse(sx, sy, sw / 2, 3, C("#3f2c1c"));
    p.ellipse(sx, sy - 0.4, sw / 2 - 1.4, 2.2, C("#d8b888"));
    p.ellipse(sx, sy - 0.4, sw / 4, 1.1, C("#c49a60"));
  };
  stump(380, 298, 15, 9);
  stump(244, 306, 13, 8);
  p.rect(373, 296, 7, 1, C("#ffffff"));
  p.rect(376, 295, 4, 1, C("#eef6fb"));
  // axe stuck in the left stump
  p.line(246, 300, 252, 289, C("#a67a4e"), 2);
  p.line(247, 300, 253, 289, C("#7a5434"), 1);
  p.rect(251, 285, 6, 4, C("#aeb7bf"));
  p.rect(251, 285, 6, 1, C("#e4ecf1"));
  p.rect(256, 286, 1, 3, C("#6f7a83"));
  p.set(251, 288, C("#87919a"));
  // loose logs on the ground with a snow stripe
  pileLog(348, 304, 18, 6, true);
  pileLog(368, 310, 16, 5, false);
  // lantern post at the edge of the logging camp
  lanternPost(p, 412, 258, 21);
  // wooden sign for the camp below the lantern, right of the firewood stack (clear of the path)
  signPost(p, 414, 292, "holz", 24);

  /* boundary wood | ore: snow-covered boulder spur + small posts */
  const rockB = { base: "#6b6576", light: "#908a9b", hi: "#bcb6c7", mid: "#575066", dark: "#433d50", deep: "#2b2637" };
  drawBoulder(p, 436, 222, 17, 19, rockB, { seed: 55, cap: 0.28 });
  ropePost(424, 250, 17);
  ropePost(422, 232, 16);

  /* 9. STATION RIGHT – Erzsteinbruch (dark slate rock, glittering ore, mine entrance) */
  groundPatch(p, 538, 274, 92, 31, [[1.0, ["#4c4759", 132]], [0.93, "#696375"], [0.85, "#837c8d"], [0.72, "#9c95a3"]], 37);
  p.ellipse(552, 282, 50, 11, C("#7c7587", 155));
  for (let i = 0; i < 165; i++) {
    const ang = rng() * Math.PI * 2;
    const rad = Math.sqrt(rng());
    const x = Math.round(538 + Math.cos(ang) * rad * 82);
    const y = Math.round(272 + Math.sin(ang) * rad * 25);
    const pick = rng();
    if (pick < 0.4) p.set(x, y, C("#5b5567"));
    else if (pick < 0.64) {
      p.rect(x, y, 2, 1, C("#b1aab8"));
      p.set(x, y - 1, C("#e1dbe4"));
    } else if (pick < 0.82) p.set(x, y, C("#c4964c"));
    else if (pick < 0.93) p.set(x, y, C("#9fc2d4"));
    else p.set(x, y, C("#dd8f55"));
  }
  // dark rock wall behind with bluish snow caps
  drawBoulder(p, 476, 204, 38, 38, rockB, { seed: 51, cap: 0.27 });
  drawBoulder(p, 532, 196, 46, 45, rockB, { seed: 67, cap: 0.27 });
  drawBoulder(p, 594, 206, 40, 36, rockB, { seed: 73, cap: 0.27 });
  // ore veins across the exposed faces + loose rich grains
  drawOreVein(p, 512, 190, 548, 212, ORE_GOLD, 7);
  drawOreVein(p, 566, 194, 606, 211, ORE_SILVER, 11);
  drawOreVein(p, 586, 218, 620, 232, ORE_GOLD, 15);
  drawOreVein(p, 530, 188, 546, 205, ORE_COPPER, 19);
  drawOreVein(p, 540, 220, 560, 234, ORE_GOLD, 23);
  drawOreVein(p, 460, 210, 490, 224, ORE_SILVER, 27);
  drawOreVein(p, 478, 227, 498, 234, ORE_COPPER, 31);
  const oreGrains = (x, y, pal, n, seed) => {
    const rr = mulberry32(seed);
    for (let i = 0; i < n; i++) oreNugget(p, Math.round(x + (rr() - 0.5) * 24), Math.round(y + (rr() - 0.5) * 12), rr() < 0.4 ? 2 : 1, pal);
  };
  oreGrains(524, 194, ORE_GOLD, 4, 201);
  oreGrains(580, 200, ORE_SILVER, 4, 203);
  oreGrains(608, 220, ORE_GOLD, 3, 205);
  oreGrains(598, 198, ORE_COPPER, 2, 207);
  oreGrains(482, 202, ORE_GOLD, 2, 209);
  oreGrains(500, 212, ORE_SILVER, 2, 211);

  // timber-framed mine entrance with warm lamp glow, snow and richer beams
  const ex = 490, etop = 184, ebot = 238;
  p.ellipse(ex + 2, ebot + 1, 37, 5, C("#17131e", 70));
  // dark arch and depth
  p.ellipse(ex, etop + 11, 21, 12, C("#1b1726"));
  p.rect(ex - 21, etop + 11, 43, ebot - etop - 10, C("#1b1726"));
  p.ellipse(ex, etop + 13, 16, 9, C("#100e16"));
  p.rect(ex - 16, etop + 13, 33, ebot - etop - 12, C("#100e16"));
  p.ellipse(ex, etop + 15, 11, 6, C("#09080d"));
  p.rect(ex - 11, etop + 15, 23, ebot - etop - 14, C("#09080d"));
  // faint glint of ore deep inside the tunnel
  for (const [gx, gy, col] of [[ex - 8, ebot - 12, "#5a7f8c"], [ex - 5, ebot - 8, "#8f6f3a"], [ex + 6, ebot - 15, "#6a5a78"], [ex + 9, ebot - 7, "#7a5c30"], [ex - 1, ebot - 18, "#4f6e7d"]]) p.set(gx, gy, C(col, 165));
  for (const [gx, gy, col] of [[ex - 2, ebot - 4, "#3f4f5f"], [ex + 3, ebot - 10, "#463f58"], [ex - 7, ebot - 3, "#4a3a22"]]) p.set(gx, gy, C(col, 130));
  // inner floor ramp
  p.ellipse(ex, ebot, 16, 3.2, C("#2a2533", 220));
  // beams: two posts, a lintel and braces
  const beam = (x, y, w, h) => {
    p.rect(x, y, w, h, C("#7a5434"));
    p.rect(x, y, w, 1, C("#a67a4e"));
    p.rect(x + w - 1, y, 1, h, C("#593a22"));
    p.rect(x, y, 1, h, C("#5f4128"));
    p.set(x + 2, y + 4, C("#5f4128"));
    p.set(x + 2, y + 9, C("#8a603a"));
    p.set(x + 3, y + 14, C("#5f4128"));
    p.set(x + w - 2, y + 7, C("#4f3520"));
    p.set(x + w - 2, y + 18, C("#8a603a"));
  };
  beam(ex - 27, etop + 4, 7, ebot - etop);
  beam(ex + 20, etop + 4, 7, ebot - etop);
  beam(ex - 30, etop + 1, 61, 6);
  p.line(ex - 20, etop + 11, ex - 12, etop + 7, C("#7a5434"), 3);
  p.line(ex + 20, etop + 11, ex + 12, etop + 7, C("#7a5434"), 3);
  p.line(ex - 21, etop + 11, ex - 13, etop + 7, C("#a67a4e"), 1);
  p.line(ex + 19, etop + 11, ex + 11, etop + 7, C("#a67a4e"), 1);
  // snow blanket on the lintel and posts
  p.rect(ex - 28, etop - 1, 57, 2, C("#eef6fb"));
  for (let x = ex - 24; x < ex + 24; x += 5) p.set(x, etop - 2, C(x % 2 ? "#ffffff" : "#e6f1f8"));
  p.rect(ex - 27, etop + 3, 7, 1, C("#ffffff"));
  p.rect(ex + 20, etop + 3, 7, 1, C("#ffffff"));
  p.set(ex - 24, etop + 5, C("#e9f3f9"));
  // warm lamp hanging in the entrance
  const lampX = ex, lampY = etop + 15;
  for (const [r, a] of [[16, 20], [11, 32], [7, 52], [4, 82]]) p.ellipse(lampX, lampY, r, r, C("#ffd98a", a));
  p.rect(lampX - 2, lampY - 4, 5, 8, C("#2f2620"));
  p.rect(lampX - 1, lampY - 3, 3, 6, C("#ffe39a"));
  p.rect(lampX - 1, lampY - 3, 1, 3, C("#fff7d6"));
  p.rect(lampX - 2, lampY - 5, 5, 2, C("#4f3a26"));
  p.set(lampX, lampY - 6, C("#7a5434"));
  p.rect(lampX - 1, lampY + 3, 3, 1, C("#5a4028"));
  // short rail out of the adit and an ore cart loaded with ore
  p.rect(ex - 48, ebot + 5, 48, 2, C("#5a5360"));
  p.rect(ex - 48, ebot + 7, 48, 1, C("#39333f"));
  for (let x = ex - 46; x < ex - 8; x += 6) p.rect(x, ebot + 5, 3, 1, C("#8a7a5e"));
  for (let x = ex - 46; x < ex - 8; x += 6) p.set(x + 1, ebot + 4, C("#e9f3f9"));
  // cart shadow
  p.ellipse(ex - 26, ebot + 10, 15, 3.5, C("#15121b", 75));
  // cart body
  p.rect(ex - 42, ebot - 3, 26, 10, C("#3a4049"));
  p.rect(ex - 42, ebot - 3, 26, 2, C("#6f7a85"));
  p.rect(ex - 42, ebot - 3, 26, 1, C("#aab4bc"));
  p.rect(ex - 42, ebot + 4, 26, 2, C("#282d35"));
  p.rect(ex - 42, ebot - 3, 2, 10, C("#56606b"));
  p.rect(ex - 19, ebot - 3, 3, 10, C("#4a535d"));
  p.set(ex - 39, ebot, C("#8a949e"));
  p.set(ex - 21, ebot, C("#8a949e"));
  p.rect(ex - 39, ebot - 7, 21, 4, C("#2a2731"));
  p.ellipse(ex - 30, ebot - 6.2, 9, 2.8, C("#36303f"));
  oreNugget(p, ex - 36, ebot - 6, 2, ORE_GOLD);
  oreNugget(p, ex - 28, ebot - 6, 2, ORE_SILVER);
  oreNugget(p, ex - 22, ebot - 5, 2, ORE_GOLD);
  oreNugget(p, ex - 31, ebot - 4, 1, ORE_COPPER);
  oreNugget(p, ex - 25, ebot - 7, 1, ORE_SILVER);
  p.ellipse(ex - 37, ebot + 7, 3.6, 3.6, C("#221e2b"));
  p.ellipse(ex - 37, ebot + 7, 1.8, 1.8, C("#77717f"));
  p.set(ex - 38, ebot + 6, C("#b7b1bf"));
  p.ellipse(ex - 22, ebot + 7, 3.6, 3.6, C("#221e2b"));
  p.ellipse(ex - 22, ebot + 7, 1.8, 1.8, C("#77717f"));
  p.set(ex - 23, ebot + 6, C("#b7b1bf"));
  // snow dusting on the cart edge
  p.rect(ex - 38, ebot - 4, 8, 1, C("#eef6fb"));
  p.set(ex - 35, ebot - 5, C("#ffffff"));
  // ore crate beside the adit
  p.rect(ex - 54, ebot - 2, 10, 9, C("#6b4a30"));
  p.rect(ex - 54, ebot - 2, 10, 1, C("#a67a4e"));
  p.rect(ex - 54, ebot - 2, 1, 9, C("#8a603a"));
  p.rect(ex - 53, ebot - 5, 8, 3, C("#2e2a35"));
  oreNugget(p, ex - 50, ebot - 5, 1, ORE_GOLD);
  p.rect(ex - 53, ebot - 6, 7, 1, C("#eef6fb"));
  // the two ore boulders the animals hit (impacts 546,240 and 580,276)
  drawBoulder(p, 557, 244, 16, 12, rockB, { seed: 91, ore: true, snow: false });
  drawBoulder(p, 591, 278, 17, 12, rockB, { seed: 93, ore: true, snow: false });
  oreNugget(p, 552, 240, 2, ORE_GOLD);
  oreNugget(p, 561, 241, 1, ORE_SILVER);
  oreNugget(p, 587, 274, 2, ORE_GOLD);
  oreNugget(p, 596, 279, 1, ORE_COPPER);
  p.set(554, 238, C("#fff3bd"));
  p.set(589, 272, C("#fff3bd"));
  // rubble, some pieces carry ore grains
  for (const [cx, cy, r, rich] of [[508, 258, 3.2, true], [472, 284, 3, false], [616, 262, 3.4, true], [606, 298, 3, false], [540, 301, 3.2, true], [628, 286, 2.8, false], [488, 298, 2.4, false]]) {
    p.ellipse(cx + 1, cy + r * 0.4, r, r * 0.6, C("#15121b", 60));
    p.ellipse(cx, cy, r, r * 0.7, C(rockB.dark));
    p.ellipse(cx - 0.6, cy - 0.8, r * 0.6, r * 0.36, C(rockB.base));
    if (rich) p.set(Math.round(cx - 1), Math.round(cy - 1), C("#f0c14a"));
    else p.set(Math.round(cx - 1), Math.round(cy - 1), C("#e6f1f8"));
  }
  // wooden ore sign near the right edge (clear of the impact boulders)
  signPost(p, 620, 294, "erz", 24);

  /* 10. high, soft mist line where meadow meets hills (keeps the horizon gentle like the farm) */
  for (let x = 0; x < W; x++) {
    for (let y = 102; y <= 118; y++) {
      const a = Math.round(Math.sin(((y - 102) / 16) * Math.PI) * 26);
      if (a > 0) p.set(x, y, C("#edf4f7", a));
    }
  }

  /* 11. scattered winter flowers and frost tufts on the open meadow (farm palette) */
  const flowerSpots = [
    [176, 172, "#f4f1e4"], [200, 178, "#f2cf5b"], [256, 168, "#f4f1e4"], [288, 176, "#e8a0b8"],
    [354, 172, "#f2cf5b"], [402, 168, "#f4f1e4"], [446, 174, "#e8a0b8"], [584, 164, "#f4f1e4"],
    [602, 172, "#f2cf5b"], [74, 168, "#e8a0b8"], [52, 176, "#f4f1e4"], [186, 318, "#f2cf5b"],
    [214, 328, "#f4f1e4"], [400, 318, "#f4f1e4"], [478, 320, "#f2cf5b"], [596, 316, "#e8a0b8"],
    [620, 326, "#f4f1e4"], [60, 332, "#f2cf5b"], [248, 334, "#e8a0b8"],
  ];
  for (const [fx, fy, col] of flowerSpots) flowerSpot(p, fx, fy, col, rng);

  /* 12. foreground: snow drifts and frosty grass along the bottom edge */
  for (let i = 0; i < 150; i++) {
    const x = Math.round(rng() * W);
    const y = Math.round(332 + rng() * 26);
    if (Math.abs(x - 320) < 11 && y < 352) continue; // keep the path mouth clear
    if (rng() < 0.45) {
      p.set(x, y, C("#5f844f"));
      p.set(x + 1, y, C("#7fa36b"));
      p.set(x, y - 1, C("#a7c294"));
      if (rng() < 0.4) p.set(x, y - 2, C("#eef6fb"));
    } else {
      p.set(x, y, C(rng() < 0.5 ? "#b9d19b" : "#55794a"));
      if (rng() < 0.35) p.set(x + 1, y - 1, C("#e9f3f9", 200));
    }
  }
  snowDrift(p, 36, 354, 42, 8, 1.05);
  snowDrift(p, 190, 352, 34, 7, 1);
  snowDrift(p, 286, 359, 26, 6, 0.95);
  snowDrift(p, 358, 359, 26, 6, 0.95);
  snowDrift(p, 450, 352, 36, 7, 1);
  snowDrift(p, 606, 354, 44, 8, 1.05);
  // little snow-capped stones in the foreground corners
  drawBoulder(p, 14, 338, 12, 10, rockA, { seed: 111, cap: 0.36 });
  drawBoulder(p, 628, 340, 13, 11, rockB, { seed: 113, cap: 0.32 });

  return p;
}
