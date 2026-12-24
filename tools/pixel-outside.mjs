import { Px, C, mulberry32 } from "./pixel-lib.mjs";
import { grassBlades, flower } from "./scene-kit.mjs";
import { drawQuarryGround, drawQuarryScene, drawLumberGround, drawLumberScene, makeOverhaulTreeSprite, makeOverhaulStoneSprite } from "./pixel-outside-overhaul.mjs";

// Runde 51: 2,5D-Overhaul für Steinbruch und Holzfällerlager.
// Auf false setzen (oder buildOutsideBackground({ overhaul: false })), dann gilt wieder das alte Bild.
const OVERHAUL_ART = { ground: true, quarry: true, camp: true, sprites: true };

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
   Runde 44: Rohstoffgebiete – neue Szene, Ressourcenstufen, Tiere
   ============================================================ */

// --- rotated angular boulder (2.5D facets, optional snow cap & ore) ---
function rotBoulder(p, cx, cy, rx, ry, theta, pal, opt = {}) {
  const ore = opt.ore === true;
  const snow = opt.snow !== false;
  const seed = opt.seed || 1;
  const rng = mulberry32(seed * 7919 + 13);
  const cs = Math.cos(theta), sn = Math.sin(theta);
  const R = Math.ceil(Math.hypot(rx, ry)) + 2;
  const inside = (x, y) => {
    const dx = x - cx, dy = y - cy;
    const u = dx * cs + dy * sn;
    const v = -dx * sn + dy * cs;
    const nx = u / rx, ny = v / ry;
    if (Math.abs(nx) >= 1 || Math.abs(ny) >= 1) return false;
    const skewL = 0.3 + 0.22 * ((seed * 3) % 3) / 2;
    const skewR = 0.16 + 0.26 * ((seed * 7) % 3) / 2;
    const nx2 = nx * (ny < 0 ? 1 + (nx < 0 ? skewL : skewR) * -ny : 1);
    return Math.pow(Math.abs(nx2), 4.2) + Math.pow(Math.abs(ny), 3.2) < 1.03;
  };
  const edge = (x, y) => inside(x, y) && (!inside(x - 1, y) || !inside(x + 1, y) || !inside(x, y - 1) || !inside(x, y + 1));
  const locals = (x, y) => {
    const dx = x - cx, dy = y - cy;
    return [(dx * cs + dy * sn) / rx, (-dx * sn + dy * cs) / ry];
  };
  if (opt.shadow !== false) p.ellipse(cx + Math.max(2, rx * 0.14), cy + ry * 0.86, rx * 0.92, Math.max(2.2, ry * 0.24), C("#16221a", 78));
  for (let y = Math.floor(cy - R); y <= Math.ceil(cy + R); y++) {
    for (let x = Math.floor(cx - R); x <= Math.ceil(cx + R); x++) {
      if (!inside(x, y)) continue;
      if (edge(x, y)) { p.set(x, y, C(pal.deep)); continue; }
      const [nx, ny] = locals(x, y);
      const topLine = -0.24 + 0.36 * nx + 0.1 * Math.sin(seed * 1.7 + nx * 2.2);
      const sideLine = 0.3 + 0.26 * ny + 0.06 * Math.sin(seed + ny * 3);
      let col;
      if (ny < topLine) col = nx < -0.1 + 0.12 * Math.sin(seed) ? pal.hi : pal.light;
      else if (nx > sideLine) col = ny > 0.2 ? pal.dark : pal.mid;
      else {
        col = ny > 0.44 ? pal.mid : pal.base;
        if (ny > 0.02 && ny < 0.12 && nx < 0.05) col = pal.light;
      }
      if (ny > 0.82) col = ny > 0.92 ? pal.deep : pal.dark;
      p.set(x, y, C(col));
    }
  }
  // ridge seam along local top line + vertical crack
  const seam = (x, y, col) => { if (inside(x, y) && !edge(x, y)) p.set(x, y, col); };
  for (let x = Math.floor(cx - R); x <= Math.ceil(cx + R); x++) {
    for (let y = Math.floor(cy - R); y <= Math.ceil(cy + R); y++) {
      const [nx, ny] = locals(x, y);
      const fy = -0.24 + 0.36 * nx + 0.1 * Math.sin(seed * 1.7 + nx * 2.2);
      if (Math.abs(ny - fy) < 0.035 && inside(x, y) && !edge(x, y)) seam(x, y, C(snow ? pal.hi : pal.light, 190));
    }
  }
  if (snow) {
    const cap = opt.cap === undefined ? 0.34 : opt.cap;
    for (let y = Math.floor(cy - R); y <= Math.ceil(cy + R); y++) {
      for (let x = Math.floor(cx - R); x <= Math.ceil(cx + R); x++) {
        if (!inside(x, y) || edge(x, y)) continue;
        const [nx, ny] = locals(x, y);
        const line = -(cap + 0.08 * Math.sin(nx * 4 + seed) - 0.12 * nx * nx);
        if (ny < line) {
          const hi = ny < line - 0.08;
          p.set(x, y, C(hi ? "#ffffff" : "#e7f2f9"));
        } else if (ny < line + 0.06) p.set(x, y, C("#c5dbea"));
      }
    }
    // cool snow shadow directly under the cap
    for (let y = Math.floor(cy - R); y <= Math.ceil(cy + R); y++) {
      for (let x = Math.floor(cx - R); x <= Math.ceil(cx + R); x++) {
        if (!inside(x, y) || edge(x, y)) continue;
        const [nx, ny] = locals(x, y);
        const line = -(cap + 0.08 * Math.sin(nx * 4 + seed) - 0.12 * nx * nx);
        if (ny >= line + 0.06 && ny < line + 0.14) p.set(x, y, C("#b9d0e2", 170));
      }
    }
  }
  if (ore) {
    const pals = [ORE_GOLD, ORE_GOLD, ORE_SILVER, ORE_COPPER];
    for (let i = 0; i < 5; i++) {
      const dx = Math.round((rng() - 0.5) * rx * 1.1);
      const dy = Math.round((rng() - 0.4) * ry * 1.0);
      const x = cx + dx, y = cy + dy;
      if (!inside(x, y) || edge(x, y) || !inside(x + 2, y + 2)) continue;
      angularNugget(p, x, y, rng() < 0.5 ? 2 : 1, pals[Math.floor(rng() * pals.length)]);
    }
  }
}

// jagged angular ore nugget (diamond / shard, never a round blob)
function angularNugget(p, x, y, size, pal) {
  x = Math.round(x); y = Math.round(y);
  if (size <= 1) {
    p.set(x, y, C(pal.light));
    p.set(x + 1, y, C(pal.main));
    p.set(x, y + 1, C(pal.dark));
    p.set(x + 1, y + 1, C(pal.deep));
    return;
  }
  // 5x5 diamond with hard facets
  const rows = [
    [0, 2], [1, 4], [0, 4], [1, 4], [0, 2],
  ];
  for (let j = 0; j < 5; j++) {
    const [a, b] = rows[j];
    for (let i = a; i <= b; i++) {
      const px = x + i - 2, py = y + j - 2;
      let col = pal.main;
      if (i + j <= 2) col = pal.hi;
      else if (i - j >= 2) col = pal.dark;
      else if (i === 2 && j === 2) col = pal.light;
      else if (i + j >= 6) col = pal.deep;
      p.set(px, py, C(col));
    }
  }
  p.set(x, y - 2, C(pal.hi));
}

// big angular ore chunk for the Erzgrube / ore resource sprites
function oreChunk(p, cx, cy, rx, ry, seed, pals, opt = {}) {
  const rng = mulberry32(seed * 131 + 7);
  const n = 8;
  const pts = [];
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2 + (rng() - 0.5) * 0.28;
    const k = (i % 2 === 0 ? 0.98 : 0.64) + (rng() - 0.5) * 0.16;
    pts.push([cx + Math.cos(a) * rx * k, cy + Math.sin(a) * ry * k]);
  }
  // rotate polygon so a sharp peak sits on top
  let peak = 0;
  for (let i = 1; i < n; i++) if (pts[i][1] < pts[peak][1]) peak = i;
  const poly = [];
  for (let i = 0; i < n; i++) poly.push(pts[(peak + i) % n]);
  const inPoly = (x, y) => {
    let hit = false;
    for (let i = 0, j = n - 1; i < n; j = i++) {
      const [xi, yi] = poly[i], [xj, yj] = poly[j];
      if (((yi > y) !== (yj > y)) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) hit = !hit;
    }
    return hit;
  };
  const [px, py] = poly[0];
  const [lx, ly] = poly[n - 3]; // lower-left vertex
  const [qx, qy] = poly[3]; // right vertex
  const edge = (x, y) => inPoly(x, y) && (!inPoly(x - 1, y) || !inPoly(x + 1, y) || !inPoly(x, y - 1) || !inPoly(x, y + 1));
  const R = Math.ceil(Math.max(rx, ry)) + 2;
  const pal = { base: opt.base || "#6b6576", light: opt.light || "#8f899b", hi: opt.hi || "#b9b3c5", mid: opt.mid || "#575066", dark: opt.dark || "#433d50", deep: opt.deep || "#2b2637" };
  for (let y = Math.floor(cy - R); y <= Math.ceil(cy + R); y++) {
    for (let x = Math.floor(cx - R); x <= Math.ceil(cx + R); x++) {
      if (!inPoly(x, y)) continue;
      if (edge(x, y)) { p.set(x, y, C(pal.deep)); continue; }
      const nx = (x - cx) / rx, ny = (y - cy) / ry;
      // ridge from peak to lower middle splits a lit left facet from a dark right facet
      const ridgeX = (px - cx) * (1 - Math.min(1, (y - py) / (ry * 1.6))) + (cx - rx * 0.15) * Math.min(1, (y - py) / (ry * 1.6));
      let col;
      if (x < ridgeX - 0.5) {
        col = ny < -0.05 ? pal.hi : nx < -0.35 ? pal.light : pal.base;
      } else {
        col = ny < 0.05 ? pal.mid : pal.dark;
        if (nx > 0.4) col = pal.dark;
      }
      if (ny > 0.72) col = pal.deep;
      if (opt.snow && x < ridgeX + 2) {
        if (ny < -0.78) col = "#ffffff";
        else if (ny < -0.6) col = "#dbe9f3";
      }
      p.set(x, y, C(col));
    }
  }
  // bright ridge highlight from peak down
  for (let t = 0; t < ry * 1.1; t++) {
    const yy = Math.round(py + t);
    const tt = Math.min(1, t / (ry * 1.6));
    const xx = Math.round(px + ((cx - rx * 0.15) - px) * tt);
    if (inPoly(xx, yy) && !edge(xx, yy)) {
      p.set(xx, yy, C(pal.hi));
      if (inPoly(xx - 1, yy) && !edge(xx - 1, yy)) p.set(xx - 1, yy, C(pal.light));
      if (inPoly(xx + 1, yy) && !edge(xx + 1, yy)) p.set(xx + 1, yy, C(pal.deep, 170));
    }
  }
  // sharp dark crack lines
  for (let k = 0; k < 2; k++) {
    const [ax, ay] = poly[1 + k * 2];
    const bx = cx + (k ? rx * 0.18 : -rx * 0.25), by = cy + ry * (k ? 0.5 : 0.25);
    const steps = Math.max(Math.abs(bx - ax), Math.abs(by - ay));
    for (let i = 1; i < steps; i++) {
      const xx = Math.round(ax + ((bx - ax) * i) / steps), yy = Math.round(ay + ((by - ay) * i) / steps);
      if (inPoly(xx, yy) && !edge(xx, yy)) p.set(xx, yy, C(pal.deep, 200));
    }
  }
  // ore veins: angular nuggets along two seams
  const spots = opt.spots === undefined ? 6 : opt.spots;
  for (let i = 0; i < spots; i++) {
    const vx = Math.round(cx + (rng() - 0.55) * rx * 1.1);
    const vy = Math.round(cy + (rng() - 0.45) * ry * 1.0);
    const pal2 = pals[Math.floor(rng() * pals.length)];
    if (inPoly(vx, vy) && !edge(vx, vy) && inPoly(vx + 2, vy) && inPoly(vx, vy + 2)) {
      angularNugget(p, vx, vy, rng() < 0.55 ? 2 : 1, pal2);
      if (rng() < 0.6) {
        const tx = vx + (rng() < 0.5 ? 3 : -3), ty = vy + (rng() < 0.5 ? 2 : -2);
        if (inPoly(tx, ty) && !edge(tx, ty)) angularNugget(p, tx, ty, 1, pal2);
      }
    }
  }
}

/* ---------- climbable trees for the squirrels ---------- */
function drawClimbTree(p, x, baseY, topY, seed) {
  const rng = mulberry32(seed * 53 + 11);
  const r = 17 + (seed % 4);
  const cy = topY - r * 0.35;
  // contact shadow
  p.ellipse(x + 4, baseY - 1, 15, 3.2, C("#16231a", 64));
  // trunk (visible tall)
  const th = baseY - (cy + r * 0.15);
  const tx = x - 3;
  p.rect(tx, cy + r * 0.15, 7, th, C("#6b4a2f"));
  p.rect(tx, cy + r * 0.15, 2, th, C("#946843"));
  p.rect(tx + 5, cy + r * 0.15, 2, th, C("#4c3320"));
  for (let yy = Math.round(cy + r * 0.15) + 6; yy < baseY - 4; yy += 9) {
    p.set(tx + 1 + Math.floor(rng() * 3), yy, C("#573b25"));
    p.set(tx + 2 + Math.floor(rng() * 3), yy + 3, C("#a67a50"));
  }
  // roots
  p.rect(tx - 2, baseY - 3, 3, 3, C("#6b4a2f"));
  p.rect(tx + 6, baseY - 3, 3, 3, C("#4c3320"));
  // two branch stubs
  p.rect(tx - 6, Math.round(cy + r * 0.9), 6, 2, C("#6b4a2f"));
  p.rect(tx + 7, Math.round(cy + r * 1.25), 6, 2, C("#5a3d27"));
  // snow canopy (reuse snow tree painter)
  paintSnowCanopy(p, x, cy, r, seed, rng);
  // snow collar on trunk top
  p.ellipse(x, cy + r * 0.42, 8, 2.4, C("#b9cfe0"));
  p.ellipse(x - 1, cy + r * 0.36, 6, 1.8, C("#eef6fb"));
  p.set(x - 3, cy + r * 0.3, C("#ffffff"));
  // snow at trunk foot
  p.ellipse(x + 1, baseY - 2.5, 10, 2.6, C("#b9cfe0"));
  p.ellipse(x, baseY - 3.2, 8, 1.8, C("#eef6fb"));
}

/* ---------- Skyrim-inspired sawmill for the logging camp ---------- */
function drawSawmill(p, cx, baseY) {
  const x0 = cx - 40; // 80 wide
  const eaveY = baseY - 46;
  const ridgeY = baseY - 74;
  // shadow
  p.ellipse(cx + 4, baseY, 46, 5.4, C("#16231a", 68));
  // back wall planks
  p.rect(x0 + 8, baseY - 42, 64, 38, C("#5f4128"));
  for (let x = x0 + 10; x < x0 + 70; x += 5) p.rect(x, baseY - 41, 1, 36, C("#4f3621"));
  // dark interior
  p.rect(x0 + 12, baseY - 38, 56, 32, C("#33251a"));
  p.rect(x0 + 12, baseY - 38, 56, 2, C("#241a12"));
  // gable wall under roof
  for (let x = x0 + 6; x <= x0 + 74; x++) {
    const t = Math.abs(x - cx) / 40;
    const top = Math.round(ridgeY + (eaveY - ridgeY) * t) + 4;
    for (let y = top; y < eaveY + 4; y++) p.set(x, y, C(y < top + 3 ? "#6b4a30" : "#5a3d27"));
  }
  // timber frame posts (front)
  const post = (px, py, pw, ph) => {
    p.rect(px, py, pw, ph, C("#7a5434"));
    p.rect(px, py, 2, ph, C("#a67a4e"));
    p.rect(px + pw - 2, py, 2, ph, C("#593a22"));
    p.set(px + 3, py + 8, C("#5f4128")); p.set(px + 3, py + 18, C("#8a603a"));
  };
  post(x0 + 6, baseY - 44, 6, 44);
  post(x0 + 68, baseY - 44, 6, 44);
  // cross beam + braces
  p.rect(x0 + 4, baseY - 48, 72, 5, C("#8a603a"));
  p.rect(x0 + 4, baseY - 48, 72, 1, C("#b08556"));
  p.rect(x0 + 4, baseY - 44, 72, 1, C("#593a22"));
  p.line(x0 + 12, baseY - 43, x0 + 20, baseY - 37, C("#7a5434"), 2);
  p.line(x0 + 68, baseY - 43, x0 + 60, baseY - 37, C("#7a5434"), 2);
  // ---- gatter saw: vertical blade in a wooden frame ----
  const fx = cx - 8;
  // rail tracks on the floor (for the log carriage)
  p.rect(x0 + 6, baseY - 4, 70, 2, C("#6f7a85"));
  p.rect(x0 + 6, baseY - 4, 70, 1, C("#aab4bc"));
  p.rect(x0 + 6, baseY - 2, 70, 1, C("#3f474f"));
  // saw frame
  p.rect(fx - 11, baseY - 42, 22, 3, C("#8a603a"));
  p.rect(fx - 11, baseY - 42, 22, 1, C("#b08556"));
  p.rect(fx - 11, baseY - 14, 22, 3, C("#7a5434"));
  p.rect(fx - 11, baseY - 42, 3, 31, C("#8a603a"));
  p.rect(fx - 11, baseY - 42, 1, 31, C("#b08556"));
  p.rect(fx + 8, baseY - 42, 3, 31, C("#6b4a30"));
  p.rect(fx + 10, baseY - 42, 1, 31, C("#4f3621"));
  // blade
  p.rect(fx - 2, baseY - 40, 4, 27, C("#c9d4dc"));
  p.rect(fx - 2, baseY - 40, 1, 27, C("#eef4f8"));
  p.rect(fx + 1, baseY - 40, 1, 27, C("#8a98a3"));
  for (let y = baseY - 39; y < baseY - 14; y += 3) p.set(fx + 2, y, C("#5f6a73"));
  // flywheel on the left with handle
  p.ellipse(fx - 17, baseY - 25, 6.4, 6.4, C("#3c332c"));
  p.ellipse(fx - 17, baseY - 25, 4.6, 4.6, C("#8a6a44"));
  p.ellipse(fx - 17, baseY - 25, 1.6, 1.6, C("#3c332c"));
  p.line(fx - 21, baseY - 28, fx - 13, baseY - 22, C("#6b4a30"), 1);
  p.line(fx - 13, baseY - 28, fx - 21, baseY - 22, C("#6b4a30"), 1);
  p.set(fx - 22, baseY - 29, C("#c9d4dc"));
  // log on the carriage in front of the blade (already half sawn)
  p.rect(fx - 2, baseY - 12, 30, 8, C("#7a5434"));
  p.rect(fx - 2, baseY - 12, 30, 2, C("#a67a4e"));
  p.rect(fx - 2, baseY - 6, 30, 2, C("#593a22"));
  p.ellipse(fx + 27.5, baseY - 8, 2.6, 4, C("#4f3520"));
  p.ellipse(fx + 27.4, baseY - 8, 1.8, 3, C("#e2c188"));
  p.ellipse(fx + 27.4, baseY - 8, 0.8, 1.6, C("#c49a60"));
  for (const gx of [fx + 4, fx + 11, fx + 18]) {
    p.rect(gx, baseY - 10, 3, 1, C("#68462c"));
    p.set(gx + 1, baseY - 8, C("#9c7044"));
  }
  // carriage base + wheels
  p.rect(fx - 6, baseY - 5, 36, 2, C("#5a636d"));
  p.rect(fx - 6, baseY - 5, 36, 1, C("#8f9aa4"));
  p.ellipse(fx - 2, baseY - 3, 2.6, 2.6, C("#2a2d33"));
  p.ellipse(fx - 2, baseY - 3, 1.2, 1.2, C("#8a949e"));
  p.ellipse(fx + 26, baseY - 3, 2.6, 2.6, C("#2a2d33"));
  p.ellipse(fx + 26, baseY - 3, 1.2, 1.2, C("#8a949e"));
  // cut plank leaning out on the right
  p.line(x0 + 55, baseY - 6, x0 + 63, baseY - 20, C("#d9b987"), 3);
  p.line(x0 + 56, baseY - 6, x0 + 64, baseY - 20, C("#b99260"), 1);
  // plank stack right of the shed
  for (let k = 0; k < 3; k++) {
    p.rect(x0 + 64, baseY - 6 - k * 4, 20, 4, C(k % 2 ? "#c9a877" : "#dcbb8a"));
    p.rect(x0 + 64, baseY - 6 - k * 4, 20, 1, C("#f0d7ac"));
    p.rect(x0 + 64, baseY - 3 - k * 4, 20, 1, C("#a68152"));
    p.set(x0 + 67, baseY - 4 - k * 4, C("#7a5a34"));
    p.set(x0 + 81, baseY - 4 - k * 4, C("#7a5a34"));
  }
  p.rect(x0 + 66, baseY - 20, 15, 2, C("#f4f9fc"));
  p.set(x0 + 69, baseY - 21, C("#ffffff"));
  // sawdust pile beneath the blade
  p.ellipse(fx + 2, baseY - 3.2, 13, 3.4, C("#e3c58f", 190));
  p.ellipse(fx + 1, baseY - 4.2, 9, 2.2, C("#f0d9a8"));
  for (let i = 0; i < 26; i++) {
    const a = rngAt(i * 7 + 3, 31 + cx);
    const dx = (rngAt(i * 11 + 5, 17 + cx) - 0.5) * 46;
    const dy = rngAt(i * 13 + 9, 23 + cx) * 6;
    p.set(fx + Math.round(dx), baseY - 2 - Math.round(dy), C(a < 0.5 ? "#f3e0b4" : a < 0.8 ? "#d9b77f" : "#c29a60"));
  }
  // snow + ice on the horizontal beam top
  p.rect(x0 + 6, baseY - 50, 66, 2, C("#eef6fb"));
  for (let x = x0 + 8; x < x0 + 70; x += 6) p.set(x, baseY - 51, C(x % 12 ? "#ffffff" : "#dbe9f2"));
  p.rect(x0 + 6, baseY - 48, 6, 1, C("#f4f9fc"));
  p.rect(x0 + 68, baseY - 48, 6, 1, C("#f4f9fc"));
  // ---- gable roof with snow load ----
  const eL = x0 - 6, eR = x0 + 86;
  for (let x = eL; x <= eR; x++) {
    const dist = Math.abs(x - cx);
    const t = Math.min(1, dist / (eR - cx));
    const yTop = Math.round(ridgeY + (eaveY - ridgeY) * t);
    // roof boards
    for (let y = yTop + 5; y < yTop + 10; y++) p.set(x, y, C(y === yTop + 5 ? "#8a603a" : y === yTop + 6 ? "#7a5434" : y === yTop + 9 ? "#5f4128" : "#6b4a30"));
    // snow layer with soft blue underside
    for (let y = yTop; y < yTop + 5; y++) {
      let col = "#f4f9fc";
      if (y === yTop) col = dist < 12 ? "#ffffff" : "#e9f3f9";
      if (y === yTop + 4) col = "#c3d7e8";
      if (y === yTop + 3 && (x + seed32(x)) % 5 === 0) col = "#d6e5f0";
      p.set(x, y, C(col));
    }
  }
  // eave frost edge + a couple of short icicles
  p.rect(eL, eaveY + 9, 8, 1, C("#eef6fb"));
  p.rect(eR - 8, eaveY + 9, 8, 1, C("#eef6fb"));
  for (const ix of [eL + 4, eL + 14, eR - 6, eR - 17]) {
    const iy = Math.round(ridgeY + (eaveY - ridgeY) * Math.min(1, Math.abs(ix - cx) / (eR - cx))) + 10;
    p.set(ix, iy, C("#dcebf4"));
    p.set(ix, iy + 1, C("#b9d0e2"));
    if ((ix + cx) % 3 === 0) p.set(ix, iy + 2, C("#eef6fb"));
  }
  // little snow cap on ridge
  p.rect(cx - 7, ridgeY - 1, 14, 2, C("#ffffff"));
  p.rect(cx - 4, ridgeY - 2, 8, 1, C("#f4f9fc"));
}
function rngAt(i, salt) {
  const x = Math.sin(i * 12.9898 + salt * 78.233) * 43758.5453;
  return x - Math.floor(x);
}
function seed32(x) { return ((x * 2654435761) >>> 0) % 97; }

/* ---------- resource sprites (full + depleted, same canvas size) ---------- */
const TREE_W = 44, TREE_H = 74, TREE_BOT = 70;
const STONE_W = 36, STONE_H = 26, STONE_BOT = 24;
const ORE_W = 34, ORE_H = 28, ORE_BOT = 26;

function makeTreeSprite(spec, depleted) {
  if (OVERHAUL_ART.sprites) return makeOverhaulTreeSprite(spec, depleted);
  const p = new Px(TREE_W, TREE_H);
  const cx = TREE_W / 2;
  if (!depleted) {
    p.ellipse(cx + 4, TREE_BOT, 13, 3.2, C("#16231a", 72));
    // snow ring at foot
    p.ellipse(cx + 1, TREE_BOT - 1.5, 12, 2.8, C("#b9cfe0"));
    p.ellipse(cx, TREE_BOT - 2.2, 10, 2.0, C("#eef6fb"));
    const pine = makePineSnow(spec.h, spec.seed * 17 + 5);
    p.blit(pine, Math.round(cx - pine.w / 2), TREE_BOT - pine.h + 2);
    p.ellipse(cx - 2, TREE_BOT - 1.2, 6, 1.3, C("#ffffff"));
  } else {
    // stump with snow cap, roots and growth rings
    p.ellipse(cx + 3, TREE_BOT, 13, 3.2, C("#16231a", 72));
    const sw = 18, sh = 10, sx = cx - sw / 2, sy = TREE_BOT - sh - 2;
    p.ellipse(cx, TREE_BOT - 1.5, 11, 2.4, C("#b9cfe0"));
    p.rect(sx, sy, sw, sh, C("#7b5434"));
    p.rect(sx, sy, 3, sh, C("#946843"));
    p.rect(sx + sw - 3, sy, 3, sh, C("#593a22"));
    for (const gx of [sx + 4, sx + 9, sx + 13]) {
      p.rect(gx, sy + 2, 1, sh - 3, C("#5c3e26"));
      p.set(gx + 1, sy + 4, C("#a67a50"));
    }
    // roots
    p.rect(sx - 2, TREE_BOT - 4, 3, 3, C("#6b4a2f"));
    p.rect(sx + sw - 1, TREE_BOT - 4, 3, 3, C("#4f3520"));
    // cut top with rings
    p.ellipse(cx, sy + 0.5, sw / 2, 3.4, C("#4f3520"));
    p.ellipse(cx, sy - 0.2, sw / 2 - 1.2, 2.6, C("#d8b888"));
    p.ellipse(cx, sy - 0.2, sw / 4, 1.4, C("#c49a60"));
    p.ellipse(cx, sy - 0.2, 1.4, 0.8, C("#8a603a"));
    // snow on the rim (back half)
    p.rect(cx - 7, sy - 3, 9, 2, C("#f4f9fc"));
    p.set(cx - 5, sy - 4, C("#ffffff"));
    p.set(cx - 1, sy - 4, C("#e9f3f9"));
    p.ellipse(cx - 6, TREE_BOT - 1.8, 5, 1.2, C("#ffffff"));
  }
  return p;
}

function makeStoneSprite(spec, depleted) {
  if (OVERHAUL_ART.sprites) return makeOverhaulStoneSprite(spec, depleted);
  const p = new Px(STONE_W, STONE_H);
  const cx = STONE_W / 2, gy = STONE_BOT;
  const rockA = { base: "#8d9aa4", light: "#b2bfc8", hi: "#d8e3e9", mid: "#76848f", dark: "#5d6b77", deep: "#3c4953" };
  const rockA2 = { base: "#98a5ae", light: "#bcc8d0", hi: "#e2ebef", mid: "#7f8d98", dark: "#65737f", deep: "#44515c" };
  if (!depleted) {
    p.ellipse(cx + 2, gy, 14, 3.4, C("#16231a", 74));
    rotBoulder(p, cx - 4, gy - 9, 10, 8.2, -0.22, rockA, { seed: spec.seed, cap: 0.34, shadow: false });
    rotBoulder(p, cx + 9, gy - 6, 6.5, 5.2, 0.3, rockA2, { seed: spec.seed + 3, cap: 0.3, shadow: false });
    // frosty base
    p.ellipse(cx, gy - 1, 12, 2.4, C("#e9f3f9", 150));
    p.ellipse(cx - 5, gy - 2, 5, 1.6, C("#ffffff", 190));
  } else {
    p.ellipse(cx + 1, gy, 11, 2.6, C("#16231a", 58));
    const bits = [[-8, 0, 4.2, 3.2], [-2, -1.5, 3.4, 2.6], [4, 0.5, 3.8, 2.8], [9, 1, 2.6, 2.0]];
    for (let i = 0; i < bits.length; i++) {
      const [ox, oy, rx, ry] = bits[i];
      const pal = i % 2 ? rockA2 : rockA;
      p.ellipse(cx + ox, gy - ry + oy, rx, ry, C(pal.dark));
      p.ellipse(cx + ox - 0.4, gy - ry - 0.4 + oy, rx - 0.9, ry - 0.8, C(pal.base));
      p.ellipse(cx + ox - 1, gy - ry - 1.3 + oy, rx * 0.55, ry * 0.45, C(pal.light));
      p.set(Math.round(cx + ox - 1), Math.round(gy - ry - 1.4 + oy), C("#eef6fb"));
    }
    for (const [dx, dy] of [[-12, -1], [7, -1], [12, 0], [-4, 0]]) p.set(Math.round(cx + dx), gy - 1 + dy, C("#cbd6db"));
    p.ellipse(cx - 3, gy - 1.4, 7, 1.4, C("#ffffff", 180));
  }
  return p;
}

function makeOreSprite(spec, depleted) {
  const p = new Px(ORE_W, ORE_H);
  const cx = ORE_W / 2, gy = ORE_BOT;
  const slate = { base: "#6b6576", light: "#908a9b", hi: "#bcb6c7", mid: "#575066", dark: "#433d50", deep: "#2b2637" };
  const slate2 = { base: "#5f5a70", light: "#857f96", hi: "#b0aac2", mid: "#4d4760", dark: "#3b3549", deep: "#262133" };
  if (!depleted) {
    p.ellipse(cx + 2, gy - 0.6, 13, 3.2, C("#15121b", 78));
    oreChunk(p, cx - 5, gy - 9, 9.5, 10.5, spec.seed, [ORE_GOLD, ORE_GOLD, ORE_SILVER, ORE_COPPER], { ...slate, spots: 5 });
    oreChunk(p, cx + 9, gy - 6.5, 6.5, 7.5, spec.seed + 5, [ORE_SILVER, ORE_GOLD, ORE_COPPER], { ...slate2, spots: 3 });
    // dusting of snow at the base
    p.ellipse(cx - 7, gy - 1.2, 5.5, 1.7, C("#eef6fb", 185));
    p.ellipse(cx + 6, gy - 1, 4.5, 1.4, C("#e3eef5", 170));
    p.set(cx - 9, gy - 2, C("#ffffff"));
  } else {
    p.ellipse(cx + 1, gy - 0.6, 11, 2.5, C("#15121b", 62));
    const shards = [[-9, 3.4, 3.6, ORE_GOLD], [-3, 4.2, 4.2, ORE_SILVER], [4, 3.2, 3.4, ORE_COPPER], [9, 2.4, 2.6, ORE_GOLD]];
    for (let i = 0; i < shards.length; i++) {
      const [ox, rx, ry, pal] = shards[i];
      oreChunk(p, cx + ox, gy - ry - 0.6, rx, ry, spec.seed + i * 3, [pal], { ...(i % 2 ? slate2 : slate), spots: 2 });
    }
    p.ellipse(cx - 4, gy - 1.2, 6, 1.3, C("#eef6fb", 150));
    p.set(cx + 2, gy - 1, C("#f0c14a"));
  }
  p.outline(C("#221d2b"));
  return p;
}

/* resource group definitions (scene coordinates; index 0 is felled first) */
const TREE_SPECS = [
  { cx: 246, baseY: 200, h: 50, seed: 901 },
  { cx: 446, baseY: 190, h: 54, seed: 907 },
  { cx: 238, baseY: 246, h: 48, seed: 913 },
  { cx: 424, baseY: 244, h: 52, seed: 919 },
];
const STONE_SPECS = [
  { cx: 58, baseY: 262, seed: 921 },
  { cx: 36, baseY: 244, seed: 925 },
  { cx: 104, baseY: 268, seed: 927 },
  { cx: 196, baseY: 264, seed: 931 },
];
const ORE_SPECS = [
  { cx: 462, baseY: 242, seed: 941 },
  { cx: 608, baseY: 284, seed: 947 },
  { cx: 492, baseY: 264, seed: 953 },
  { cx: 568, baseY: 278, seed: 959 },
];

export const OUTSIDE_RESOURCES = (() => {
  const mk = (kind, specs, w, h, bot, name) => ({
    groups: specs.map((s, i) => ({
      src: `outside-${name}-${i}.png`,
      stumpSrc: `outside-${name}-${i}-stump.png`,
      x: Math.round(s.cx - w / 2),
      y: Math.round(s.baseY - bot),
      w, h, baseY: s.baseY,
    })),
  });
  return {
    wood: mk("wood", TREE_SPECS, TREE_W, TREE_H, TREE_BOT, "tree"),
    stone: mk("stone", STONE_SPECS, STONE_W, STONE_H, STONE_BOT, "stone"),
    ore: mk("ore", ORE_SPECS, ORE_W, ORE_H, ORE_BOT, "ore"),
  };
})();

/* ---------- squirrels (16x16, 12 frames) ---------- */
function makeSquirrelSheet() {
  const FW = 16, FH = 16, N = 12;
  const sheet = new Px(FW * N, FH);
  const fur = "#b5622f", hi = "#d98a4b", dk = "#8a4520", belly = "#f0dcc0", tail = "#c9743a", tailHi = "#e6a25e", tailDk = "#8f4a22", eye = "#241812", nutC = "#8a5a2e", nutHi = "#d6a765", dirt = "#5a4632";
  const outl = C("#3a2416");
  const frame = (fn) => { const p = new Px(FW, FH); fn(p); p.outline(outl); return p; };
  const frames = [];
  // 0/1 climb (vertical at trunk, seen from behind-side)
  const climb = (v) => (p) => {
    const r = (x, y, w, h, c) => p.rect(x, y, w, h, C(c));
    const s = (x, y, c) => p.set(x, y, C(c));
    // tail down-left
    p.ellipse(4.6 + v * 0.6, 11.6, 1.7, 2.2, C(tail));
    p.ellipse(4.2 + v * 0.6, 9.2, 1.6, 1.8, C(tailHi));
    if (v) { p.ellipse(5.4, 12.6, 1.4, 1.3, C(tailDk)); } else { p.ellipse(3.6, 12.6, 1.3, 1.3, C(tailDk)); }
    // body upright
    p.ellipse(8.2, 8.2, 2.3, 3.1, C(fur));
    p.ellipse(7.6, 8.4, 1.2, 2.4, C(hi));
    p.ellipse(9.4, 8.6, 1.0, 2.6, C(dk));
    // head (top)
    p.ellipse(8.6, 4.4, 2.1, 1.9, C(fur));
    s(7, 3, hi); s(7, 2, fur); s(9, 2, hi); s(10, 3, fur);
    s(10, 4, eye);
    // paws gripping trunk on the right
    s(10, 6 + v, dk); s(11, 6 + v, dk); s(10, 9 - v, dk); s(11, 9 - v, dk);
    // hind feet at bottom
    r(7 + v, 11, 2, 1, dk); r(9 - v, 11, 2, 1, dk);
  };
  frames.push(frame(climb(0)), frame(climb(1)));
  // 2/3 sit with S-tail
  const sit = (twitch) => (p) => {
    const s = (x, y, c) => p.set(x, y, C(c));
    // tail: S curve up behind the back
    p.ellipse(4.4, 10.8, 2.1, 2.6, C(tail));
    p.ellipse(3.5, 7.6, 1.9, 2.4, C(tail));
    p.ellipse(4.4 + twitch * 0.8, 5.0, 1.8 + twitch * 0.2, 1.8, C(tail));
    p.ellipse(3.2, 7.2, 0.9, 1.7, C(tailHi));
    p.ellipse(3.9 + twitch * 0.8, 4.4, 0.9, 0.9, C(tailHi));
    s(2, 12, tailDk); s(3, 13, tailDk); s(4, 12, tailDk);
    if (twitch) { s(6, 4, tailHi); s(6, 5, tail); } else { s(5, 3, tail); s(5, 4, tailHi); }
    // body
    p.ellipse(7.9, 9.7, 2.7, 3.1, C(fur));
    p.ellipse(9.6, 10.5, 1.2, 2.1, C(dk));
    p.ellipse(8.3, 10.3, 1.6, 2.2, C(belly));
    // haunch
    p.ellipse(6.4, 11.2, 1.6, 1.5, C(fur));
    // feet
    p.rect(7, 12, 4, 2, C(fur)); s(11, 12, dk); s(11, 13, dk);
    // head
    p.ellipse(10.6, 6.1, 2.3, 2.0, C(fur));
    p.ellipse(10.0, 5.3, 1.2, 0.8, C(hi));
    s(9, 3, hi); s(9, 2, fur); s(10, 3, fur);
    p.ellipse(11.9, 6.6, 1.2, 1.0, C(belly));
    s(12, 6, eye); s(11, 5, eye);
    // little paws
    s(10, 9, dk); s(11, 9, dk);
  };
  frames.push(frame(sit(0)), frame(sit(1)));
  // 4/5 hop
  frames.push(frame((p) => {
    const s = (x, y, c) => p.set(x, y, C(c));
    // tail raised behind
    p.ellipse(3.2, 6.6, 1.8, 2.4, C(tail));
    p.ellipse(2.6, 4.6, 1.4, 1.6, C(tailHi));
    s(2, 9, tailDk); s(3, 9, tailDk);
    // stretched body
    p.ellipse(7.6, 8.0, 3.4, 2.2, C(fur));
    p.ellipse(7.8, 9.2, 2.4, 1.2, C(belly));
    p.ellipse(9.6, 7.4, 1.2, 1.2, C(dk));
    // head forward
    p.ellipse(11.2, 6.2, 2.0, 1.8, C(fur));
    s(10, 4, hi); s(10, 3, fur); s(11, 4, fur);
    s(12, 6, eye); s(12, 7, belly);
    // legs stretched: front forward, hind back
    p.rect(11, 9, 3, 1, C(dk)); s(13, 10, dk);
    p.rect(3, 9, 3, 1, C(dk)); s(2, 10, dk);
  }));
  frames.push(frame((p) => {
    const s = (x, y, c) => p.set(x, y, C(c));
    // tail
    p.ellipse(3.4, 7.4, 1.8, 2.2, C(tail));
    p.ellipse(2.8, 5.4, 1.4, 1.5, C(tailHi));
    s(2, 9, tailDk); s(3, 9, tailDk);
    // tucked body
    p.ellipse(7.8, 8.6, 3.0, 2.4, C(fur));
    p.ellipse(8.6, 8.0, 1.3, 1.5, C(dk));
    p.ellipse(7.4, 9.6, 2.0, 1.0, C(belly));
    // head
    p.ellipse(10.8, 6.6, 2.0, 1.8, C(fur));
    s(10, 4, hi); s(10, 3, fur); s(11, 4, fur);
    s(12, 6, eye); s(12, 7, belly);
    // tucked feet
    p.rect(6, 10, 2, 2, C(dk)); p.rect(9, 10, 2, 2, C(dk));
  }));
  // 6/7/8 nut (sitting, holding nut)
  const nut = (stage) => (p) => {
    sit(stage === 2 ? 1 : 0)(p);
    const s = (x, y, c) => p.set(x, y, C(c));
    if (stage === 0) {
      // nut held between the front paws
      p.rect(11, 9, 2, 2, C(nutC)); s(11, 9, nutHi); s(12, 10, "#5f3d1f");
      s(11, 8, dk); s(12, 8, dk); s(10, 9, dk);
    } else if (stage === 1) {
      // nut raised to the mouth
      p.rect(12, 7, 2, 2, C(nutC)); s(12, 7, nutHi); s(13, 8, "#5f3d1f");
      s(12, 9, dk); s(13, 9, dk);
      s(11, 7, belly); s(12, 6, dk);
    } else {
      // nut turned, cheek full
      p.rect(11, 8, 2, 2, C(nutC)); s(11, 8, "#5f3d1f"); s(12, 9, nutHi);
      s(10, 6, belly); s(10, 7, belly); s(11, 8, dk); s(12, 10, dk);
    }
  };
  frames.push(frame(nut(0)), frame(nut(1)), frame(nut(2)));
  // 9/10/11 bury
  frames.push(frame((p) => {
    const s = (x, y, c) => p.set(x, y, C(c));
    // tail up behind
    p.ellipse(3.6, 6.6, 1.9, 2.6, C(tail));
    p.ellipse(3.0, 4.4, 1.5, 1.6, C(tailHi));
    s(2, 9, tailDk); s(3, 9, tailDk);
    // crouched body
    p.ellipse(6.8, 10.6, 3.2, 2.4, C(fur));
    p.ellipse(6.0, 9.8, 2.4, 1.2, C(hi));
    p.ellipse(8.4, 11.4, 1.8, 1.0, C(belly));
    // head down
    p.ellipse(10.4, 10.4, 2.2, 1.9, C(fur));
    s(9, 8, hi); s(9, 7, fur);
    s(11, 11, eye);
    // scratching paws + dirt
    s(11, 12, dk); s(12, 12, dk); s(13, 13, dirt); s(14, 12, dirt); s(12, 13, dirt);
    p.ellipse(12.4, 13.6, 1.8, 1.0, C(dirt));
  }));
  frames.push(frame((p) => {
    const s = (x, y, c) => p.set(x, y, C(c));
    p.ellipse(3.6, 6.8, 1.9, 2.6, C(tail));
    p.ellipse(3.0, 4.6, 1.5, 1.6, C(tailHi));
    s(2, 9, tailDk); s(3, 9, tailDk);
    p.ellipse(6.8, 10.8, 3.2, 2.3, C(fur));
    p.ellipse(6.0, 10.0, 2.4, 1.2, C(hi));
    // head pressed to the ground, nut at the hole
    p.ellipse(10.8, 11.2, 2.0, 1.6, C(fur));
    s(12, 12, nutC); s(12, 11, nutHi); s(13, 12, "#5f3d1f");
    s(9, 9, hi); s(9, 8, fur);
    s(11, 9, eye);
    p.ellipse(12.6, 13.4, 2.0, 1.0, C(dirt));
    s(14, 12, dirt); s(10, 13, dirt);
  }));
  frames.push(frame((p) => {
    const s = (x, y, c) => p.set(x, y, C(c));
    p.ellipse(3.6, 6.8, 1.9, 2.6, C(tail));
    p.ellipse(3.0, 4.6, 1.5, 1.6, C(tailHi));
    s(2, 9, tailDk); s(3, 9, tailDk);
    // pushing dirt back over the spot
    p.ellipse(6.8, 10.6, 3.2, 2.4, C(fur));
    p.ellipse(6.0, 9.8, 2.4, 1.2, C(hi));
    p.ellipse(10.2, 9.8, 2.2, 1.9, C(fur));
    s(9, 8, hi); s(9, 7, fur); s(11, 9, eye);
    s(12, 10, dk); s(13, 10, dk);
    // earth mound + flying crumbs
    p.ellipse(12.4, 13.6, 2.6, 1.2, C(dirt));
    s(11, 12, "#6a5540"); s(14, 11, dirt); s(10, 11, "#6a5540"); s(8, 12, dirt);
    s(13, 9, dirt);
  }));
  frames.forEach((f, i) => sheet.blit(f, i * FW, 0));
  return { sheet, meta: { src: "squirrel.png", frameW: FW, frameH: FH, footY: 14, axisX: 8, clips: {
    climb: { start: 0, count: 2, ms: 130 },
    sit: { start: 2, count: 2, ms: 520 },
    hop: { start: 4, count: 2, ms: 120 },
    nut: { start: 6, count: 3, ms: 280 },
    bury: { start: 9, count: 3, ms: 210 },
  } } };
}

/* ---------- moles (18x18, 12 frames) ---------- */
function makeMoleSheet() {
  const FW = 18, FH = 18, N = 12;
  const sheet = new Px(FW * N, FH);
  const fur = "#4a3d35", furHi = "#6b5a4c", furDk = "#352b25", belly = "#7d6b5b", pink = "#e8a8a0", pinkDk = "#c6847c", eye = "#1c1512", earth = "#4b3a2b", earthHi = "#6a5540", earthDk = "#33261c", snow = "#e9f3f9";
  const outl = C("#241b15");
  const frame = (fn) => { const p = new Px(FW, FH); fn(p); p.outline(outl); return p; };
  const mound = (p, h = 0, snowDust = true) => {
    // low dirt mound with loose clods (several small shoves, not one big heap)
    p.ellipse(9, 15.4, 6.2 + h, 2.4, C(earthDk));
    p.ellipse(9, 14.6, 5.6 + h, 2.2, C(earth));
    p.ellipse(7.6, 14.2, 3.6, 1.5, C(earthHi));
    p.ellipse(11.4, 14.8, 2.8, 1.2, C("#5a4635"));
    p.set(4, 15, C(earthDk)); p.set(14, 15, C(earthDk)); p.set(5, 13, C(earthHi)); p.set(13, 13, C(earth));
    // dark hole in the middle
    p.ellipse(9, 13.6, 2.6, 1.4, C("#1c1410"));
    if (snowDust) { p.set(3, 16, C(snow)); p.set(4, 16, C(snow)); p.set(15, 16, C(snow)); }
  };
  const frames = [];
  // 0/1 dig
  frames.push(frame((p) => {
    mound(p, 0);
    p.ellipse(9.4, 13.2, 1.6, 1.1, C(pink));
    p.set(10, 13, C(eye));
    p.set(12, 11, C(earth)); p.set(13, 10, C(earthHi)); p.set(14, 11, C(earth));
  }));
  frames.push(frame((p) => {
    mound(p, 0.6);
    p.ellipse(9.2, 13.0, 1.8, 1.2, C(pink));
    p.ellipse(9.4, 13.4, 1.0, 0.7, C(pinkDk));
    // flying clods
    p.set(14, 9, C(earth)); p.set(15, 10, C(earthHi)); p.set(13, 8, C(earth)); p.set(16, 8, C(earthDk)); p.set(12, 7, C(earthHi));
  }));
  // helper: mole head poking out, dy = vertical offset (0 = normal peek, positive = deeper)
  const head = (p, opts) => {
    const { dy = 0, paws = 0, pawShift = 0, snoutUp = 0, worm = 0, blink = 0 } = opts || {};
    const hy = 8.4 + dy; // head center
    // shoulders
    p.ellipse(9.8, hy + 4.2, 3.4, 2.2, C(furDk));
    // head: velvety grey-brown, pointed snout
    p.ellipse(9.6, hy, 3.3, 3.0, C(fur));
    p.ellipse(8.8, hy - 1.1, 2.2, 1.7, C(furHi));
    p.ellipse(10.6, hy + 1.6, 2.2, 1.4, C(belly));
    p.ellipse(9.2, hy + 2.2, 2.4, 1.1, C(furDk));
    // star-snout (pink, fleshy)
    const sy = hy + 0.4 - snoutUp;
    p.ellipse(12.4, sy, 1.5, 1.2, C(pink));
    p.set(13, sy - 1, C(pink)); p.set(13, sy + 2, C(pinkDk)); p.set(12, sy + 2, C(pinkDk)); p.set(14, sy, C(pink));
    // tiny eyes (almost blind)
    if (blink) { p.set(10, hy - 1, C(furDk)); p.set(8, hy - 1, C(furDk)); }
    else { p.set(10, hy - 1, C(eye)); p.set(8, hy - 1, C(eye)); p.set(8, hy - 2, C(furHi)); }
    // little ear bumps
    p.set(7, hy - 2, C(furDk)); p.set(11, hy - 3, C(furDk));
    if (paws) {
      // pink paws with finger tips resting on the rim
      const ly = 12.4 - paws + pawShift;
      const lx = 6 - pawShift;
      const rx = 12 + pawShift;
      const paw = (x, y, spread) => {
        p.ellipse(x, y, 1.6, 1.2, C(pink));
        p.set(x - spread, y - 1, C(pink)); p.set(x, y - 2, C(pink)); p.set(x + spread, y - 1, C(pink));
        p.set(x, y + 1, C(pinkDk));
      };
      paw(lx, ly, 1);
      paw(rx, ly, 1);
      if (pawShift) { p.set(lx - 2, ly - 1, C(pink)); p.set(rx + 2, ly - 1, C(pink)); }
    }
    if (worm) {
      // worm held in the mouth, wiggling
      const wy = 10.2 + dy;
      const off = worm === 1 ? 0 : 1;
      p.rect(13, wy + off, 2, 1, C("#e79a9c")); p.set(15, wy - 1 + off, C("#f2b4b6")); p.rect(15, wy + 1 + off, 1, 2, C("#d98084")); p.set(14, wy + 2 + off, C("#e79a9c"));
      p.set(16, wy + off, C("#c96f74"));
    }
  };
  // 2/3 peek
  frames.push(frame((p) => { mound(p, 0); head(p, {}); }));
  frames.push(frame((p) => { mound(p, 0); head(p, { dy: -0.5, blink: 1 }); }));
  // 4/5 wiggle paws
  frames.push(frame((p) => { mound(p, 0); head(p, { paws: 1.0, pawShift: 0 }); }));
  frames.push(frame((p) => { mound(p, 0); head(p, { paws: 0.2, pawShift: 1 }); }));
  // 6/7 sniff
  frames.push(frame((p) => { mound(p, 0); head(p, { snoutUp: 1, blink: 1 }); p.set(14, 6, C(pink)); p.set(15, 7, C(pink)); }));
  frames.push(frame((p) => { mound(p, 0); head(p, { snoutUp: 0, blink: 1 }); p.set(14, 8, C(pink)); p.set(15, 9, C(pink)); }));
  // 8/9 dive
  frames.push(frame((p) => { mound(p, 0.4); head(p, { dy: 2.4 }); p.ellipse(9, 13.4, 2.6, 1.4, C("#1c1410")); p.ellipse(9.6, 12.8, 1.8, 1.1, C(furDk)); }));
  frames.push(frame((p) => { mound(p, 0.8); p.ellipse(9.4, 13.2, 1.7, 1.1, C(pink)); p.set(10, 13, C(pinkDk)); p.set(12, 11, C(earth)); p.set(13, 10, C(earthHi)); p.set(6, 11, C(earth)); }));
  // 10/11 found (worm in mouth)
  frames.push(frame((p) => { mound(p, 0); head(p, { worm: 1, dy: -0.4 }); }));
  frames.push(frame((p) => { mound(p, 0); head(p, { worm: 2, dy: -0.6, snoutUp: 1 }); }));
  frames.forEach((f, i) => sheet.blit(f, i * FW, 0));
  return { sheet, meta: { src: "mole.png", frameW: FW, frameH: FH, footY: 16, axisX: 9, clips: {
    dig: { start: 0, count: 2, ms: 140 },
    peek: { start: 2, count: 2, ms: 280 },
    wiggle: { start: 4, count: 2, ms: 170 },
    sniff: { start: 6, count: 2, ms: 230 },
    dive: { start: 8, count: 2, ms: 120 },
    found: { start: 10, count: 2, ms: 260 },
  } } };
}

/* ---------- background (without depletable resources) ---------- */
function pileLog(p, x, y, len, th, snow = false) {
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
  }
}

function makeStump(p, sx, sy, sw, sh) {
  p.ellipse(sx + 1, sy + sh + 1, sw * 0.62, 2.6, C("#22301f", 62));
  p.rect(sx - sw / 2, sy, sw, sh, C("#7b5434"));
  p.rect(sx - sw / 2, sy, 2, sh, C("#946843"));
  p.rect(sx + sw / 2 - 2, sy, 2, sh, C("#593a22"));
  p.ellipse(sx, sy, sw / 2, 3, C("#3f2c1c"));
  p.ellipse(sx, sy - 0.4, sw / 2 - 1.4, 2.2, C("#d8b888"));
  p.ellipse(sx, sy - 0.4, sw / 4, 1.1, C("#c49a60"));
}


// tilted cliff band (2.5D): bottom edge A->B, top edge offset by N; faceted blocks, seams, thin snow cap
function drawSlantedCliff(p, A, B, N, pal, pal2, seed, opt = {}) {
  const dx = B[0] - A[0], dy = B[1] - A[1];
  const det = dx * N[1] - dy * N[0];
  const blocks = opt.blocks || 5;
  const jag = opt.jag === undefined ? 0.08 : opt.jag;
  const snow = opt.snow !== false;
  const topAt = (u) => 1 - jag * (0.3 + Math.abs(Math.sin(u * 13 + seed) * 0.7 + Math.sin(u * 29 + seed * 1.7) * 0.3));
  const uv = (x, y) => {
    const px = x - A[0], py = y - A[1];
    return [(px * N[1] - py * N[0]) / det, (dx * py - dy * px) / det];
  };
  const inside = (x, y) => {
    const [u, v] = uv(x, y);
    if (u < 0 || u > 1 || v < 0) return false;
    return v <= topAt(u);
  };
  const xs = [A[0], B[0], A[0] + N[0], B[0] + N[0]];
  const ys = [A[1], B[1], A[1] + N[1], B[1] + N[1]];
  const x0 = Math.floor(Math.min(...xs)) - 2, x1 = Math.ceil(Math.max(...xs)) + 2;
  const y0 = Math.floor(Math.min(...ys)) - 2, y1 = Math.ceil(Math.max(...ys)) + 2;
  const edge = (x, y) => inside(x, y) && (!inside(x - 1, y) || !inside(x + 1, y) || !inside(x, y - 1) || !inside(x, y + 1));
  for (let y = y0; y <= y1; y++) {
    for (let x = x0; x <= x1; x++) {
      if (!inside(x, y)) continue;
      if (edge(x, y)) { p.set(x, y, C(pal.deep)); continue; }
      const [u, v] = uv(x, y);
      const top = topAt(u);
      const bu = u * blocks + (v > 0.55 ? 0.5 : 0.0);
      const b = Math.floor(bu);
      const lu = bu - b;
      const palB = (b & 1) ? pal2 : pal;
      let col;
      const snowLine = top - 0.085 - 0.025 * Math.sin(u * 41 + seed);
      const mid = 0.48;
      if (snow && v > snowLine) {
        col = v > snowLine + 0.03 ? "#f7fbfd" : "#dfeaf3";
      } else {
        if (v > mid) {
          if (lu < 0.46) col = v > mid + 0.18 ? palB.hi : palB.light;
          else if (lu > 0.8) col = palB.dark;
          else col = palB.base;
        } else {
          if (lu < 0.3) col = palB.light;
          else if (lu > 0.62) col = palB.dark;
          else col = palB.mid;
        }
        if (snow && v > snowLine - 0.035) col = "#c5dbea";
        if (v < 0.07) col = palB.deep;
      }
      if (lu < 0.045 || Math.abs(v - mid) < 0.018) col = pal.deep;
      p.set(x, y, C(col));
    }
  }
  const rng = mulberry32(seed * 97 + 5);
  for (let k = 0; k < 14; k++) {
    const u = 0.06 + rng() * 0.86, v = 0.12 + rng() * 0.62;
    const x = Math.round(A[0] + dx * u + N[0] * v), y = Math.round(A[1] + dy * u + N[1] * v);
    if (!inside(x, y) || edge(x, y)) continue;
    const len = 2 + Math.floor(rng() * 3);
    for (let i = 0; i < len; i++) {
      if (inside(x + i, y - Math.round(i * 0.5))) {
        const [uu, vv] = uv(x + i, y - Math.round(i * 0.5));
        if (vv < topAt(uu) - 0.1) p.set(x + i, y - Math.round(i * 0.5), C(i === 0 ? pal.deep : pal.dark, 200));
      }
    }
  }
}

export function buildOutsideBackground(opts = {}) {
  const overhaul = opts.overhaul !== false;
  const rng = mulberry32(20261224);
  const p = new Px(W, H);
  // helpers handed to the overhaul module so both art paths share the same building blocks
  const kit = { snowDrift, rotBoulder, groundPatch, snowTreeCluster, pineCluster, makeSnowTree, makePineSnow, signPost, lanternPost, drawBoulder, drawSlantedCliff, pileLog, makeStump, drawSawmill, oreChunk, angularNugget };

  /* 1. winter sky (same palette as the farm) */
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
        const a0 = C(c0), a1 = C(c1);
        col = [Math.round(a0[0] + (a1[0] - a0[0]) * t), Math.round(a0[1] + (a1[1] - a0[1]) * t), Math.round(a0[2] + (a1[2] - a0[2]) * t), 255];
        break;
      }
    }
    p.rect(0, y, W, 1, col);
  }
  for (const [rx, ry, a] of [[120, 48, 12], [84, 34, 14], [52, 22, 18], [28, 12, 26]]) p.ellipse(84, 32, rx, ry, C("#fff2cf", a));
  const cloud = (cx, cy, rx, ry) => {
    p.ellipse(cx, cy + ry * 0.42, rx, ry * 0.55, C("#c0d5e5", 130));
    p.ellipse(cx, cy, rx * 0.92, ry, C("#edf5fa", 205));
    p.ellipse(cx - rx * 0.28, cy - ry * 0.34, rx * 0.52, ry * 0.58, C("#f9fcfe", 225));
    p.ellipse(cx - rx * 0.42, cy - ry * 0.48, rx * 0.26, ry * 0.34, C("#ffffff", 230));
    p.ellipse(cx + rx * 0.34, cy + ry * 0.25, rx * 0.44, ry * 0.46, C("#d9e8f2", 120));
  };
  cloud(92, 26, 32, 8); cloud(206, 46, 24, 6); cloud(372, 26, 38, 9); cloud(494, 42, 28, 7); cloud(586, 22, 24, 6); cloud(30, 48, 20, 5);

  /* 2. distant snow mountains + rolling hills */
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
    if (Math.sin(x * 0.21 + 1.1) + Math.sin(x * 0.1 + 0.4) > 0.75) { p.set(x, top, C("#ffffff")); p.set(x + 1, top, C("#eef6fb")); }
  }

  /* 3. winter meadow + frost */
  p.rect(0, 110, W, H - 110, C("#86a873"));
  const patchCols = ["#7c9f68", "#70935c", "#94b37f", "#698b55", "#8aac77", "#739660"];
  for (let i = 0; i < 112; i++) {
    const x = rng() * W, y = 112 + rng() * (H - 112);
    p.ellipse(x, y, 22 + rng() * 52, 8 + rng() * 18, C(patchCols[(rng() * patchCols.length) | 0], 58));
  }
  grassBlades(p, rng, 4600, 0, 112, W, H);
  for (let i = 0; i < 46; i++) {
    const x = rng() * W, y = 126 + rng() * (H - 130);
    p.ellipse(x, y, 10 + rng() * 28, 3 + rng() * 8, C(rng() < 0.5 ? "#d4e5ef" : "#c3d9e7", 46));
  }
  frostSpeckle(p, rng, 230, 0, 114, W, H);

  /* 4. snow drifts at edges */
  snowDrift(p, 12, 152, 26, 9);
  snowDrift(p, 214, 118, 20, 6);
  snowDrift(p, 438, 118, 22, 6);
  snowDrift(p, 634, 152, 24, 11);
  snowDrift(p, 632, 300, 22, 8);
  snowDrift(p, 12, 302, 22, 8);
  snowDrift(p, 404, 154, 14, 5);
  snowDrift(p, 252, 142, 12, 4);

  /* 5. distant horizon tree line (fixed) */
  const backTrees = [[12, 140, 15], [36, 134, 10], [182, 136, 12], [206, 130, 9], [442, 134, 12], [466, 130, 9], [604, 142, 14], [582, 134, 10]];
  for (const [cx, by, rad] of backTrees) snowTreeCluster(p, cx, by, rad, 0);
  const backPines = [[86, 140, 22, 4], [170, 134, 22, 8], [238, 128, 24, 12], [270, 132, 18, 44], [398, 130, 24, 16], [424, 132, 20, 20], [572, 146, 30, 24], [598, 142, 22, 28], [626, 144, 26, 32], [504, 128, 18, 40], [86, 130, 16, 48]];
  for (const [cx, by, h, seed] of backPines) pineCluster(p, cx, by, h, seed);

  /* 6. climbable trees for the squirrels (fixed, drawn before all structures) */
  drawClimbTree(p, 58, 140, 68, 43);
  drawClimbTree(p, 222, 176, 104, 31);
  drawClimbTree(p, 430, 174, 102, 37);

  /* 7. forecourts & clearing ground (before the paths so trails stay visible) */
  if (!(overhaul && OVERHAUL_ART.ground)) {
    // quarry (cool grey gravel)
    groundPatch(p, 102, 230, 66, 26, [[1.0, ["#6e7c87", 128]], [0.94, "#8b99a3"], [0.87, "#a4b0b9"], [0.72, "#bcc7cd"]], 11);
    groundPatch(p, 150, 200, 46, 22, [[0.96, ["#7c8a94", 112]], [0.86, "#9aa7b0"], [0.7, "#b4bfc6"]], 13);
    // logging camp clearing (warm dirt)
    groundPatch(p, 322, 216, 88, 26, [[1.0, ["#6c5840", 132]], [0.94, "#8a7050"], [0.86, "#a08660"], [0.72, "#b79d73"]], 23);
  } else {
    drawQuarryGround(p, kit);
    drawLumberGround(p, kit);
  }
  // ore site (dark slate gravel)
  groundPatch(p, 550, 226, 64, 25, [[1.0, ["#4c4759", 132]], [0.93, "#696375"], [0.85, "#837c8d"], [0.72, "#9c95a3"]], 37);
  groundPatch(p, 512, 198, 44, 21, [[0.96, ["#575066", 120]], [0.86, "#736d7e"], [0.7, "#8f8898"]], 39);

  /* 8. paths: exit path at the TOP edge, fork, three branches to the sites */
  const topPath = [[322, -2], [317, 18], [324, 40], [317, 64], [323, 88], [318, 104], [320, 118]];
  const leftPath = [[318, 120], [300, 130], [276, 144], [250, 156], [222, 168], [196, 182], [170, 198], [154, 208]];
  const rightPath = [[322, 120], [342, 130], [366, 144], [392, 156], [420, 168], [446, 182], [472, 198], [488, 208]];
  const midPath = [[320, 118], [321, 140], [321, 164], [322, 188], [322, 208]];
  stampPath(p, topPath, [11.2, 9.8, 6.4], rng, 40);
  stampPath(p, leftPath, [9.6, 8.4, 5.4], rng, 52);
  stampPath(p, rightPath, [9.6, 8.4, 5.4], rng, 52);
  stampPath(p, midPath, [8.2, 7.2, 4.8], rng, 20);
  footprints(p, rng, [[322, 30], [318, 58], [321, 86], [320, 106]], 11);
  footprints(p, rng, [[296, 132], [268, 146], [238, 159], [210, 172], [184, 188]], 10);
  footprints(p, rng, [[346, 132], [374, 146], [404, 159], [434, 172], [460, 188]], 10);
  // exit gate posts + arrow board at the top edge (clear sign: here you leave)
  const gatePostTop = (gx, gy, gh) => {
    p.ellipse(gx + 1.5, gy + 1, 6, 2.2, C("#1c2a1a", 60));
    p.rect(gx - 4, gy - gh, 8, gh, C("#816148"));
    p.rect(gx - 4, gy - gh, 2, gh, C("#a78663"));
    p.rect(gx + 2, gy - gh, 2, gh, C("#594231"));
    p.set(gx - 1, gy - gh + 7, C("#5c4635")); p.set(gx + 1, gy - gh + 13, C("#5c4635")); p.set(gx - 2, gy - gh + 18, C("#5c4635"));
    p.rect(gx - 5, gy - gh - 2, 10, 2, C("#eef6fb"));
    p.set(gx - 3, gy - gh - 3, C("#ffffff")); p.set(gx - 1, gy - gh - 3, C("#e9f3f9")); p.set(gx + 2, gy - gh - 3, C("#ffffff"));
  };
  gatePostTop(289, 42, 34);
  gatePostTop(351, 42, 34);
  // crossbeam with snow load – reads as the exit gateway to the farm
  p.rect(283, 8, 74, 6, C("#3a2a1c"));
  p.rect(284, 9, 72, 4, C("#8a603a"));
  p.rect(284, 9, 72, 1, C("#b08556"));
  p.rect(284, 12, 72, 1, C("#593a22"));
  p.rect(286, 5, 68, 4, C("#eef6fb"));
  p.set(290, 4, C("#ffffff")); p.set(304, 4, C("#ffffff")); p.set(322, 4, C("#ffffff")); p.set(340, 4, C("#e9f3f9")); p.set(348, 5, C("#ffffff"));
  p.rect(283, 14, 5, 2, C("#f4f9fc")); p.rect(352, 14, 5, 2, C("#f4f9fc"));
  for (const nx of [291, 323, 349]) { p.set(nx, 10, C("#5f4128")); p.set(nx + 1, 10, C("#5f4128")); }
  // small open leaves swung outward beside the posts
  for (const [lx, dir] of [[285, -1], [355, 1]]) {
    for (let k = 0; k < 3; k++) p.line(lx + dir * k * 4, 20 + k, lx + dir * (k * 4 + 5), 30 + k, C(k === 1 ? "#ab8966" : "#8b6a4d"), 2);
  }
  // arrow board to the right of the gateway
  p.rect(367, 30, 3, 24, C("#7a5434")); p.rect(367, 30, 1, 24, C("#a67a4e")); p.ellipse(368, 55, 5.5, 2, C("#1c2a1a", 60));
  p.rect(358, 37, 20, 11, C("#3a2a1c")); p.rect(359, 38, 18, 9, C("#d8bd90")); p.rect(359, 38, 18, 2, C("#efd9ae")); p.rect(359, 45, 18, 2, C("#b29264"));
  for (let k = 0; k < 4; k++) p.set(368, 40 + k, C("#5a4630"));
  p.set(366, 42, C("#5a4630")); p.set(367, 41, C("#5a4630")); p.set(369, 41, C("#5a4630")); p.set(370, 42, C("#5a4630"));
  p.rect(360, 36, 9, 1, C("#ffffff")); p.set(371, 37, C("#e9f3f9"));

  // Runde 51: Felsfarben auf Funktionsebene, damit Abschnitt 12 (untere Ecken) sie auch im Overhaul-Modus findet
  const rockA = { base: "#8d9aa4", light: "#b2bfc8", hi: "#d8e3e9", mid: "#76848f", dark: "#5d6b77", deep: "#3c4953" };
  const rockA2 = { base: "#98a5ae", light: "#bcc8d0", hi: "#e2ebef", mid: "#7f8d98", dark: "#65737f", deep: "#44515c" };

  /* 9. STEINBRUCH upper-left, tilted ~45° counter-clockwise, facing the camp */
  if (!(overhaul && OVERHAUL_ART.quarry)) {
  const rockA = { base: "#8d9aa4", light: "#b2bfc8", hi: "#d8e3e9", mid: "#76848f", dark: "#5d6b77", deep: "#3c4953" };
  const rockA2 = { base: "#98a5ae", light: "#bcc8d0", hi: "#e2ebef", mid: "#7f8d98", dark: "#65737f", deep: "#44515c" };
  const rockW = { base: "#8794a0", light: "#a6b3bd", hi: "#c4d0d8", mid: "#73818d", dark: "#5a6874", deep: "#3a4752" };
  // pebbles and chiselled dust on the forecourt
  for (let i = 0; i < 150; i++) {
    const cx0 = rng() < 0.55 ? 102 : 150, cy0 = rng() < 0.55 ? 230 : 200;
    const ang = rng() * Math.PI * 2, rad = Math.sqrt(rng());
    const x = Math.round(cx0 + Math.cos(ang) * rad * 56);
    const y = Math.round(cy0 + Math.sin(ang) * rad * 20);
    const pick = rng();
    if (pick < 0.4) p.set(x, y, C("#7c8a94"));
    else if (pick < 0.68) { p.rect(x, y, 2, 1, C("#63717c")); p.set(x, y - 1, C("#dbe5ea")); }
    else if (pick < 0.88) p.set(x, y, C("#cbd6db"));
    else p.set(x, y, C("#c2b294"));
  }
  // tilted cliff: big slanted rock band (lower-left -> upper-right), facing down-right toward the camp
  p.ellipse(112, 244, 58, 6, C("#16221a", 62));
  drawSlantedCliff(p, [46, 246], [188, 140], [-26, -36], rockA, rockA2, 11, { blocks: 5, jag: 0.09 });
  // chunky blocks breaking the crest + chisel strata on the face
  rotBoulder(p, 92, 196, 13, 11, -0.8, rockA2, { seed: 107, cap: 0.2 });
  rotBoulder(p, 142, 152, 12, 10, -0.75, rockA, { seed: 109, cap: 0.2 });
  for (const [x0, y0, x1, y1] of [[64, 226, 86, 210], [96, 204, 118, 188], [126, 184, 148, 166], [152, 166, 168, 152]]) {
    p.line(x0, y0, x1, y1, C(rockA.deep, 150), 1);
    p.line(x0 + 1, y0 + 1, x1 + 1, y1 + 1, C(rockA.hi, 130), 1);
  }
  // working boulders (animals hit them: impacts 152,212 and 188,238)
  rotBoulder(p, 164, 212, 14, 11, -0.45, rockW, { seed: 41, snow: false });
  rotBoulder(p, 201, 238, 15, 11.5, -0.45, rockW, { seed: 43, snow: false });
  p.ellipse(166, 224, 12, 2.4, C("#16221a", 60));
  p.ellipse(203, 250, 13, 2.6, C("#16221a", 60));
  p.line(156, 205, 166, 207, C("#e4edf2", 210), 1);
  p.line(159, 209, 163, 216, C(rockA.deep, 185), 1);
  p.line(194, 232, 204, 234, C("#e4edf2", 210), 1);
  p.line(196, 235, 200, 243, C(rockA.deep, 185), 1);
  // rubble & dust (clear of slots, impacts and resource stones)
  for (const [cx, cy, r] of [[94, 242, 3.0], [118, 248, 2.4], [178, 226, 2.6], [210, 250, 2.2], [84, 226, 2.4], [30, 256, 2.6]]) {
    p.ellipse(cx + 1, cy + r * 0.4, r, r * 0.6, C("#1c2a1a", 60));
    p.ellipse(cx, cy, r, r * 0.7, C(rockA.dark));
    p.ellipse(cx - 0.6, cy - 0.8, r * 0.6, r * 0.36, C(rockA.light));
    p.set(Math.round(cx - 1), Math.round(cy - 1), C("#eef6fb"));
  }
  signPost(p, 28, 264, "stein", 24);
  snowDrift(p, 172, 144, 16, 5);
  } else {
    drawQuarryScene(p, kit);
  }

  /* 10. HOLZFÄLLERLAGER (center) – sawmill, logs, chopping block place */
  if (!(overhaul && OVERHAUL_ART.camp)) {
  p.ellipse(322, 222, 40, 6, C("#c2a87e", 140));
  p.ellipse(322, 236, 28, 4.6, C("#2c281c", 74));
  for (let i = 0; i < 130; i++) {
    const ang = rng() * Math.PI * 2, rad = Math.sqrt(rng());
    const x = Math.round(322 + Math.cos(ang) * rad * 76);
    const y = Math.round(214 + Math.sin(ang) * rad * 18);
    const col = rng() < 0.42 ? "#e3bc7f" : rng() < 0.5 ? "#c99a5e" : "#f0d5a4";
    p.rect(x, y, 1 + ((rng() * 2) | 0), 1, C(col));
  }
  drawSawmill(p, 378, 198);
  // log pile left of the clearing
  p.ellipse(280, 231, 24, 4.6, C("#2c281c", 62));
  pileLog(p, 264, 220, 22, 8, false);
  pileLog(p, 279, 220, 19, 8, false);
  pileLog(p, 271, 211, 23, 8, true);
  // firewood stack beside the sawmill (left post)
  pileLog(p, 292, 204, 15, 5, false);
  pileLog(p, 294, 199, 15, 5, true);
  // stumps: one with the axe, one small
  makeStump(p, 258, 240, 14, 9);
  makeStump(p, 352, 228, 11, 7);
  p.rect(250, 238, 8, 1, C("#ffffff"));
  p.line(262, 234, 268, 223, C("#a67a4e"), 2);
  p.line(263, 234, 269, 223, C("#7a5434"), 1);
  p.rect(267, 219, 6, 4, C("#aeb7bf")); p.rect(267, 219, 6, 1, C("#e4ecf1")); p.rect(272, 220, 1, 3, C("#6f7a83")); p.set(267, 222, C("#87919a"));
  // loose log on the meadow left of the camp
  pileLog(p, 212, 252, 18, 6, true);
  // lantern + sign
  lanternPost(p, 300, 194, 21);
  signPost(p, 286, 188, "holz", 24);
  snowDrift(p, 232, 222, 14, 4);
  snowDrift(p, 430, 212, 14, 4);
  } else {
    drawLumberScene(p, kit);
  }

  /* 11. ERZGRUBE upper-right, tilted ~45° clockwise, mirrored toward the camp */
  const rockB = { base: "#6b6576", light: "#908a9b", hi: "#bcb6c7", mid: "#575066", dark: "#433d50", deep: "#2b2637" };
  const rockB2 = { base: "#5f5a70", light: "#857f96", hi: "#b0aac2", mid: "#4d4760", dark: "#3b3549", deep: "#262133" };
  for (let i = 0; i < 140; i++) {
    const cx0 = rng() < 0.55 ? 550 : 512, cy0 = rng() < 0.55 ? 226 : 198;
    const ang = rng() * Math.PI * 2, rad = Math.sqrt(rng());
    const x = Math.round(cx0 + Math.cos(ang) * rad * 56);
    const y = Math.round(cy0 + Math.sin(ang) * rad * 20);
    const pick = rng();
    if (pick < 0.42) p.set(x, y, C("#5b5567"));
    else if (pick < 0.66) { p.rect(x, y, 2, 1, C("#b1aab8")); p.set(x, y - 1, C("#e1dbe4")); }
    else if (pick < 0.82) p.set(x, y, C("#c4964c"));
    else if (pick < 0.93) p.set(x, y, C("#9fc2d4"));
    else p.set(x, y, C("#dd8f55"));
  }
  // tilted slate cliff: big slanted band mirrored (upper-left -> lower-right), facing down-left toward the camp
  p.ellipse(540, 238, 60, 6, C("#15121b", 70));
  drawSlantedCliff(p, [452, 132], [598, 236], [30, -42], rockB, rockB2, 21, { blocks: 5, jag: 0.09 });
  rotBoulder(p, 506, 150, 12, 10, 0.8, rockB2, { seed: 127, cap: 0.18 });
  rotBoulder(p, 570, 200, 12, 10, 0.75, rockB, { seed: 129, cap: 0.18 });
  // embedded angular ore chunks on the tilted faces
  const embed = (cx, cy, rx, ry, seed, palMix) => {
    const sp = new Px(Math.ceil(rx * 2 + 8), Math.ceil(ry * 2 + 8));
    oreChunk(sp, sp.w / 2, sp.h / 2, rx, ry, seed, palMix, { base: rockB2.base, light: rockB2.light, hi: rockB2.hi, mid: rockB2.mid, dark: rockB2.dark, deep: rockB.deep, spots: 4 });
    const x0 = Math.round(cx - sp.w / 2), y0 = Math.round(cy - sp.h / 2);
    for (let y = 0; y < sp.h; y++) for (let x = 0; x < sp.w; x++) {
      const i = (y * sp.w + x) * 4;
      if (sp.d[i + 3] > 200 && x > 1 && y > 1 && x < sp.w - 2 && y < sp.h - 2) p.set(x0 + x, y0 + y, [sp.d[i], sp.d[i + 1], sp.d[i + 2], 255]);
    }
  };
  embed(494, 140, 8, 8, 301, [ORE_GOLD, ORE_GOLD, ORE_SILVER]);
  embed(524, 158, 9.5, 9.5, 303, [ORE_SILVER, ORE_GOLD, ORE_COPPER]);
  embed(552, 176, 10, 9.5, 307, [ORE_GOLD, ORE_COPPER, ORE_GOLD]);
  embed(578, 196, 8.5, 8, 311, [ORE_SILVER, ORE_COPPER]);
  embed(506, 158, 6.5, 7, 313, [ORE_GOLD, ORE_SILVER]);
  embed(534, 174, 6.5, 6.5, 317, [ORE_GOLD, ORE_SILVER]);
  embed(562, 196, 6, 6, 319, [ORE_GOLD, ORE_COPPER]);
  // slanted slate strata
  for (const [x0, y0, x1, y1] of [[472, 150, 484, 158], [504, 172, 516, 180], [536, 194, 548, 202], [566, 214, 578, 222], [590, 230, 600, 236]]) {
    p.line(x0, y0, x1, y1, C(rockB.deep, 165), 1);
    p.line(x0 + 1, y0 + 1, x1 + 1, y1 + 1, C(rockB.hi, 110), 1);
  }
  // working ore boulders (impacts 522,208 and 558,234) – angular, faceted, snow dusting
  {
    const a = new Px(38, 32);
    oreChunk(a, 19, 17, 15, 13, 91, [ORE_GOLD, ORE_GOLD, ORE_SILVER, ORE_COPPER], { ...rockB, spots: 7, snow: true });
    a.outline(C("#221d2b"));
    p.ellipse(535, 216, 16, 3.4, C("#15121b", 76));
    p.blit(a, 535 - 19, 203 - 17);
    const b = new Px(40, 34);
    oreChunk(b, 20, 18, 16, 13.5, 93, [ORE_GOLD, ORE_SILVER, ORE_COPPER, ORE_GOLD], { ...rockB2, spots: 7, snow: true });
    b.outline(C("#221d2b"));
    p.ellipse(571, 242, 17, 3.4, C("#15121b", 76));
    p.blit(b, 571 - 20, 229 - 18);
  }
  // small ore cart on a short rail at the right edge of the forecourt
  {
    const cx = 608, by = 250;
    p.ellipse(cx + 1, by + 1, 16, 3.4, C("#15121b", 76));
    p.rect(cx - 20, by - 2, 34, 2, C("#5a5360")); p.rect(cx - 20, by - 2, 34, 1, C("#8a94a0"));
    for (let x = cx - 18; x < cx + 12; x += 6) p.set(x, by - 2, C("#e9f3f9"));
    p.rect(cx - 12, by - 11, 22, 9, C("#3a4049")); p.rect(cx - 12, by - 11, 22, 2, C("#6f7a85")); p.rect(cx - 12, by - 11, 22, 1, C("#aab4bc"));
    p.rect(cx - 12, by - 4, 22, 2, C("#282d35")); p.rect(cx - 12, by - 11, 2, 9, C("#56606b")); p.rect(cx + 8, by - 11, 2, 9, C("#4a535d"));
    oreChunk(p, cx - 4, by - 13, 6, 4.5, 97, [ORE_GOLD, ORE_GOLD, ORE_SILVER], { ...rockB2, spots: 3 });
    oreChunk(p, cx + 4, by - 12, 4.5, 4, 99, [ORE_SILVER, ORE_COPPER], { ...rockB, spots: 2 });
    p.rect(cx - 9, by - 9, 8, 1, C("#eef6fb")); p.set(cx - 6, by - 10, C("#ffffff"));
    p.ellipse(cx - 7, by, 3.2, 3.2, C("#221e2b")); p.ellipse(cx - 7, by, 1.6, 1.6, C("#77717f")); p.set(cx - 8, by - 1, C("#b7b1bf"));
    p.ellipse(cx + 7, by, 3.2, 3.2, C("#221e2b")); p.ellipse(cx + 7, by, 1.6, 1.6, C("#77717f")); p.set(cx + 6, by - 1, C("#b7b1bf"));
  }
  // rubble with angular ore bits (clear of slots, impacts and resource chunks)
  for (const [cx, cy, rich] of [[610, 242], [526, 262], [616, 200], [458, 248], [504, 240]]) {
    p.ellipse(cx + 1, cy + 1, 4.2, 2.4, C("#15121b", 64));
    rotBoulder(p, cx, cy, 4.4, 3.0, 0.5, rich ? rockB2 : rockB, { seed: cx, snow: false, shadow: false });
    if (rich) angularNugget(p, cx, cy - 1, 1, cx % 2 ? ORE_GOLD : ORE_SILVER);
  }
  lanternPost(p, 478, 208, 21);
  signPost(p, 446, 274, "erz", 24);
  snowDrift(p, 512, 140, 16, 5);
  snowDrift(p, 574, 246, 12, 4);

  /* 12. free bottom corners: soft snow mounds, bushes, a few stones (no stations) */
  snowDrift(p, 86, 326, 34, 7, 0.9);
  snowDrift(p, 556, 328, 36, 7, 0.9);
  const bushL = makeSnowTree(7, 201);
  p.blit(bushL, 30 - Math.round(bushL.w / 2), 300 - bushL.h + 6);
  p.ellipse(34, 300, 11, 2.2, C("#16231a", 45));
  const bushR = makeSnowTree(8, 207);
  p.blit(bushR, 614 - Math.round(bushR.w / 2), 304 - bushR.h + 6);
  p.ellipse(618, 304, 12, 2.4, C("#16231a", 45));
  drawBoulder(p, 166, 338, 9, 7, rockA2, { seed: 211, cap: 0.36 });
  drawBoulder(p, 474, 340, 9, 8, rockB2, { seed: 213, cap: 0.32 });
  drawBoulder(p, 262, 320, 7, 5.5, rockA2, { seed: 215, cap: 0.4 });
  drawBoulder(p, 274, 326, 5, 4, rockA2, { seed: 217, cap: 0.36 });
  drawBoulder(p, 398, 314, 7, 5.5, rockB2, { seed: 219, cap: 0.38 });
  snowDrift(p, 26, 354, 34, 7, 1);
  snowDrift(p, 190, 356, 30, 6, 0.95);
  snowDrift(p, 450, 356, 30, 6, 0.95);
  snowDrift(p, 614, 354, 34, 7, 1);

  /* 13. high soft mist line where meadow meets hills */
  for (let x = 0; x < W; x++) {
    for (let y = 102; y <= 118; y++) {
      const a = Math.round(Math.sin(((y - 102) / 16) * Math.PI) * 26);
      if (a > 0) p.set(x, y, C("#edf4f7", a));
    }
  }

  /* 14. scattered winter flowers and frost tufts across the meadow */
  const flowerSpots = [
    [178, 244, "#f4f1e4"], [216, 268, "#f2cf5b"], [160, 286, "#f4f1e4"], [250, 284, "#e8a0b8"],
    [406, 262, "#f2cf5b"], [452, 280, "#f4f1e4"], [434, 290, "#e8a0b8"], [496, 286, "#f4f1e4"],
    [52, 282, "#e8a0b8"], [112, 292, "#f4f1e4"], [586, 290, "#f2cf5b"], [622, 294, "#f4f1e4"],
    [140, 318, "#f2cf5b"], [268, 330, "#f4f1e4"], [384, 332, "#f4f1e4"], [506, 332, "#f2cf5b"],
    [70, 342, "#e8a0b8"], [590, 342, "#f4f1e4"], [230, 320, "#e8a0b8"], [418, 318, "#f4f1e4"],
    [296, 148, "#f4f1e4"], [344, 150, "#f2cf5b"], [286, 306, "#f4f1e4"], [356, 310, "#e8a0b8"],
  ];
  for (const [fx, fy, col] of flowerSpots) flowerSpot(p, fx, fy, col, rng);

  /* 15. foreground grass fringe at the bottom edge */
  for (let i = 0; i < 150; i++) {
    const x = Math.round(rng() * W);
    const y = Math.round(338 + rng() * 20);
    if (rng() < 0.45) {
      p.set(x, y, C("#5f844f")); p.set(x + 1, y, C("#7fa36b")); p.set(x, y - 1, C("#a7c294"));
      if (rng() < 0.4) p.set(x, y - 2, C("#eef6fb"));
    } else {
      p.set(x, y, C(rng() < 0.5 ? "#b9d19b" : "#55794a"));
      if (rng() < 0.35) p.set(x + 1, y - 1, C("#e9f3f9", 200));
    }
  }
  return p;
}

/* composite preview: bg + resource groups for a given standing count per resource */
export function buildOutsidePreview(standing = {}) {
  const bg = buildOutsideBackground();
  const drawKind = (kind) => {
    const res = OUTSIDE_RESOURCES[kind];
    const n = standing[kind] === undefined ? res.groups.length : standing[kind];
    res.groups.forEach((g, i) => {
      let spr;
      if (kind === "wood") spr = makeTreeSprite(TREE_SPECS[i], i >= n);
      else if (kind === "stone") spr = makeStoneSprite(STONE_SPECS[i], i >= n);
      else spr = makeOreSprite(ORE_SPECS[i], i >= n);
      bg.blit(spr, g.x, g.y);
    });
  };
  drawKind("wood"); drawKind("stone"); drawKind("ore");
  return bg;
}

export const OUTSIDE_FAUNA = (() => {
  const sq = makeSquirrelSheet().meta;
  const mo = makeMoleSheet().meta;
  return {
    squirrel: sq,
    mole: mo,
    squirrelTrees: [
      { x: 222, baseY: 176, topY: 104, dir: 1 },
      { x: 430, baseY: 174, topY: 102, dir: -1 },
      { x: 58, baseY: 140, topY: 68, dir: 1 },
    ],
    moleSpots: [
      { x: 196, y: 274 }, { x: 236, y: 284 }, { x: 284, y: 272 }, { x: 344, y: 276 }, { x: 396, y: 264 },
      { x: 434, y: 284 }, { x: 128, y: 286 }, { x: 68, y: 276 }, { x: 494, y: 288 },
    ],
  };
})();

/* all sprite files for pixel-art.mjs to write */
export function outsideAssetFiles() {
  const files = {};
  for (let i = 0; i < 4; i++) {
    files[`outside-tree-${i}.png`] = makeTreeSprite(TREE_SPECS[i], false);
    files[`outside-tree-${i}-stump.png`] = makeTreeSprite(TREE_SPECS[i], true);
    files[`outside-stone-${i}.png`] = makeStoneSprite(STONE_SPECS[i], false);
    files[`outside-stone-${i}-stump.png`] = makeStoneSprite(STONE_SPECS[i], true);
    files[`outside-ore-${i}.png`] = makeOreSprite(ORE_SPECS[i], false);
    files[`outside-ore-${i}-stump.png`] = makeOreSprite(ORE_SPECS[i], true);
  }
  files["squirrel.png"] = makeSquirrelSheet().sheet;
  files["mole.png"] = makeMoleSheet().sheet;
  return files;
}
