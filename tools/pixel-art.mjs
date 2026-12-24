import { writeFileSync, mkdirSync } from "node:fs";
import { resolve } from "node:path";
import { Px, C, mulberry32 } from "./pixel-lib.mjs";
import { makeHouse, HOUSE_LEVELS, grassBlades, flower, flowerPatch, cloverPatch, butterfly } from "./scene-kit.mjs";
import { ANIMALS, CLIP_INFO, CLIP_LAYOUT, buildAnimations } from "./pixel-animals.mjs";
import { makeCityBackground, makeTruck, makeCityIcons, makeFoeIcons, buildBirdSheet, TRUCK_EXHAUST, CITY_SCENE, CITY_OUTLINES } from "./pixel-city.mjs";
import { PEN, makePenBack, makePenFront } from "./pixel-barn.mjs";
import { GRASS, makeGrassSheet, DECOS, makeDeco, makeDecoCrate, PRODUCTS, makeProductIcon, makeStorageSprite, makeIncubatorSprite, makeIncubatorGlass, INCUBATOR_META, makeLagerIcon, makeSnowPatch, makeMailbox } from "./pixel-deco.mjs";
import { buildRunArt } from "./pixel-run.mjs";
import { buildSignTablets } from "./pixel-signs.mjs";
import { buildOutsideBackground, outsideAssetFiles, OUTSIDE_RESOURCES, OUTSIDE_FAUNA } from "./pixel-outside.mjs";
import { EQUIPMENT_ITEMS, buildEquipmentSprites, makePlusSlotIcon } from "./pixel-equipment.mjs";
import { makeUiIcons } from "./pixel-ui-icons.mjs";
import { HEAD_CROPS, makePortrait } from "./pixel-portraits.mjs";

const root = resolve(import.meta.dir, "..");
const W = 640;
const H = 360;
const OUTLINE = C("#3a2a1c");

/* ============================================================
   Snow trees + bushes (winter variant on the summer meadow)
   ============================================================ */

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
  // sparse leaf texture on the green parts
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
  // snow caps on all upward facing edges
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      if (!isSnow(x, y)) continue;
      const bottom = !isSnow(x, y + 1);
      const top = !isSnow(x, y - 1);
      p.set(x, y, C(bottom ? "#c3d7e8" : top ? "#ffffff" : "#e6f1f8"));
    }
  }
  // cool rim under the snow for depth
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
  // snow mound at the foot of the trunk
  p.ellipse(tx, h - 5, r * 0.42 + 1, 3.0, C("#b9cfe0"));
  p.ellipse(tx, h - 5.6, r * 0.42, 2.2, C("#eef6fb"));
  p.ellipse(tx - 1.5, h - 6.2, r * 0.22, 1.0, C("#ffffff"));
  p.outline(C("#25372f"));
  return p;
}

function makeSnowBush(radius, seed) {
  const r = radius;
  const rng = mulberry32(seed);
  const w = Math.ceil(r * 2 + 14);
  const h = Math.round(4 + 1.68 * r + 3);
  const p = new Px(w, h);
  paintSnowCanopy(p, w / 2, 4 + r * 0.9, r, seed, rng);
  p.outline(C("#25372f"));
  return p;
}

/* ============================================================
   Runde 32: more tree and bush shapes for the layout workshop
   (4 tree forms x 3 sizes = 12 trees, 10 different bushes)
   ============================================================ */

// snow canopy from arbitrary blobs and a colour palette
// pal = [high, mid, low, deep, leafDark, leafLight, leafDark2, leafLight2]
function paintSnowCanopyBlobs(p, blobs, cx, cy, r, seed, rng, pal) {
  const w = p.w, h = p.h;
  const mask = p.unionMask(blobs);
  p.paintMask(mask, (x, y) => {
    const dx = (x - cx) / r;
    const dy = (y - cy) / r;
    const lv = -dx * 0.62 - dy * 0.95;
    return C(lv > 0.55 ? pal[0] : lv > 0.15 ? pal[1] : lv > -0.35 ? pal[2] : pal[3]);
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
    p.set(x, y, C(dark ? pal[4] : pal[5]));
    if (rng() < 0.45) p.set(x + 1, y, C(dark ? pal[6] : pal[7]));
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
  return mask;
}

// Birke: schlanker weißer Stamm mit dunklen Rindenstrichen, luftige helle Krone
function makeBirchTree(h, seed) {
  const rng = mulberry32(seed);
  const w = Math.ceil(h * 0.74) + 10;
  const cx = Math.round(w / 2);
  const p = new Px(w, h);
  const topY = Math.round(h * 0.24);
  const botY = h - 4;
  const tw = Math.max(3, Math.round(h * 0.065));
  const tl = cx - Math.floor(tw / 2);
  // white trunk with dark bark dashes
  p.rect(tl, topY, tw, botY - topY + 1, C("#e8e2d4"));
  p.rect(tl, topY, 1, botY - topY + 1, C("#fbf8ef"));
  p.rect(tl + tw - 1, topY, 1, botY - topY + 1, C("#c4bca9"));
  for (let y = topY + 3; y < botY - 2; y += 4 + Math.floor(rng() * 4)) {
    const len = 1 + Math.floor(rng() * (tw - 1));
    const ox = Math.floor(rng() * (tw - len + 1));
    p.rect(tl + ox, y, len, 1, C("#3e3a33"));
    if (rng() < 0.5) p.set(tl + ox, y + 1, C("#6a6458"));
  }
  p.set(tl - 1, botY, C("#e8e2d4"));
  p.set(tl + tw, botY, C("#c4bca9"));
  p.set(tl - 1, botY - 1, C("#c4bca9"));
  // thin dark branches reaching up into the crown
  const by1 = Math.round(h * 0.36), by2 = Math.round(h * 0.46);
  p.line(cx, by1, Math.round(cx - w * 0.24), Math.round(h * 0.24), C("#4a4238"), 1);
  p.line(cx, by2, Math.round(cx + w * 0.25), Math.round(h * 0.28), C("#4a4238"), 1);
  p.line(cx, by1 - 2, Math.round(cx + w * 0.16), Math.round(h * 0.12), C("#4a4238"), 1);
  p.line(cx, by2 - 3, Math.round(cx - w * 0.14), Math.round(h * 0.14), C("#4a4238"), 1);
  // airy, light-green crown made of small overlapping snow clusters
  const pal = ["#a3b98e", "#8da57b", "#76906b", "#617c5d", "#678259", "#93aa81", "#5f7854", "#8da67b"];
  const ccy = Math.round(h * 0.27);
  const rr = Math.max(5, h * 0.2);
  const blobs = [
    [cx, ccy, rr * 1.25, rr * 1.05],
    [cx - w * 0.2, ccy + rr * 0.55, rr * 0.95, rr * 0.8],
    [cx + w * 0.2, ccy + rr * 0.45, rr * 1.0, rr * 0.82],
    [cx - w * 0.06, ccy + rr * 1.1, rr * 0.95, rr * 0.72],
    [cx + w * 0.12, ccy + rr * 1.25, rr * 0.75, rr * 0.62],
  ];
  paintSnowCanopyBlobs(p, blobs, cx, ccy + rr * 0.5, rr * 1.6, seed + 3, rng, pal);
  // snow mound at the foot of the trunk
  p.ellipse(cx, h - 5, Math.max(5, h * 0.14), 2.4, C("#b9cfe0"));
  p.ellipse(cx, h - 5.6, Math.max(4, h * 0.12), 1.7, C("#eef6fb"));
  p.ellipse(cx - 1.5, h - 6.2, Math.max(2, h * 0.06), 0.8, C("#ffffff"));
  p.outline(C("#25372f"));
  return p;
}

// Eiche: dicker knorriger Stamm, breite knubbelige Krone, dunkleres Grün
function makeOakTree(radius, seed) {
  const r = radius;
  const rng = mulberry32(seed);
  const w = Math.ceil(r * 2.45) + 10;
  const cx = Math.round(w / 2);
  const cy = 4 + r * 0.95;
  const p = new Px(w, Math.round(4 + r * 1.75 + r * 0.55 + 8));
  const h = p.h;
  const trunkTop = Math.round(cy + r * 0.18);
  const trunkBot = h - 5;
  const tw = Math.max(5, Math.round(r * 0.42));
  const tl = cx - Math.floor(tw / 2);
  // thick gnarled trunk with roots
  p.rect(tl, trunkTop, tw, trunkBot - trunkTop + 1, C("#6b4a2f"));
  p.rect(tl, trunkTop, Math.max(2, Math.round(tw * 0.3)), trunkBot - trunkTop + 1, C("#8a6544"));
  p.rect(tl + tw - 2, trunkTop, 2, trunkBot - trunkTop + 1, C("#4c3320"));
  p.rect(tl - 2, trunkBot - 2, 3, 4, C("#5d4029"));
  p.rect(tl + tw - 1, trunkBot - 2, 3, 4, C("#4c3320"));
  p.set(tl + Math.round(tw / 2), trunkTop + 5, C("#4c3320"));
  p.set(tl + Math.round(tw / 2) + 2, trunkTop + 10, C("#9b7650"));
  p.set(tl + 1, trunkTop + 15, C("#5a3d27"));
  // two stout branches going up into the crown
  const bw = Math.max(2, Math.round(tw * 0.45));
  p.line(cx, trunkTop + 3, Math.round(cx - r * 0.5), Math.round(cy - r * 0.15), C("#624329"), bw);
  p.line(cx, trunkTop + 6, Math.round(cx + r * 0.52), Math.round(cy - r * 0.1), C("#543921"), bw);
  // broad, knobby crown
  const pal = ["#849c74", "#6f8a64", "#5a7555", "#4a634a", "#567150", "#7f986f", "#4f6a4b", "#78916a"];
  const blobs = [
    [cx - r * 0.62, cy - r * 0.2, r * 0.56, r * 0.5],
    [cx + r * 0.62, cy - r * 0.16, r * 0.58, r * 0.52],
    [cx, cy - r * 0.5, r * 0.62, r * 0.56],
    [cx - r * 0.28, cy + r * 0.28, r * 0.52, r * 0.45],
    [cx + r * 0.3, cy + r * 0.26, r * 0.54, r * 0.46],
    [cx, cy - r * 0.02, r * 0.68, r * 0.56],
  ];
  paintSnowCanopyBlobs(p, blobs, cx, cy, r * 1.15, seed + 7, rng, pal);
  // snow mound at the foot
  p.ellipse(cx, h - 5, r * 0.56 + 1, 3.2, C("#b9cfe0"));
  p.ellipse(cx, h - 5.6, r * 0.54, 2.4, C("#eef6fb"));
  p.ellipse(cx - 1.5, h - 6.2, r * 0.3, 1.1, C("#ffffff"));
  p.outline(C("#25372f"));
  return p;
}

// Beerenbusch: Schneebusch mit roten Beeren zwischen den Zweigen
function makeBerryBush(radius, seed) {
  const r = radius;
  const rng = mulberry32(seed);
  const w = Math.ceil(r * 2 + 14);
  const h = Math.round(4 + 1.68 * r + 3);
  const p = new Px(w, h);
  const cx = w / 2, cy = 4 + r * 0.9;
  paintSnowCanopy(p, cx, cy, r, seed, rng);
  const isSnowPx = (x, y) => {
    const i = (y * w + x) * 4;
    return p.d[i] > 190 && p.d[i + 1] > 190 && p.d[i + 2] > 200;
  };
  const berrySpots = [];
  for (let k = 0; k < Math.max(3, Math.round(r * 0.9)) * 4; k++) {
    const a = rng() * Math.PI * 2;
    const rad = Math.sqrt(rng()) * r * 0.68;
    const bx = Math.round(cx + Math.cos(a) * rad * 1.04);
    const by = Math.round(cy + Math.sin(a) * rad * 0.74 + r * 0.12);
    if (bx < 2 || by < 2 || bx >= w - 3 || by >= h - 3) continue;
    const i = (by * w + bx) * 4;
    if (p.d[i + 3] < 200 || isSnowPx(bx, by)) continue;
    if (berrySpots.some(([qx, qy]) => Math.abs(qx - bx) < 3 && Math.abs(qy - by) < 3)) continue;
    berrySpots.push([bx, by]);
    if (berrySpots.length >= Math.max(3, Math.round(r * 0.8))) break;
  }
  for (const [bx, by] of berrySpots) {
    p.set(bx, by, C("#c7453f"));
    p.set(bx + 1, by, C("#e26359"));
    p.set(bx, by + 1, C("#9d2f33"));
    p.set(bx + 1, by + 1, C("#b53a3a"));
    p.set(bx, by - 1, C("#f39a86"));
  }
  p.outline(C("#25372f"));
  return p;
}

// Ilexbusch: kompakter dunkler Busch mit stacheligen Blättern und roten Beeren
function makeHollyBush(radius, seed) {
  const r = radius;
  const rng = mulberry32(seed);
  const w = Math.ceil(r * 2 + 16);
  const h = Math.round(4 + 1.66 * r + 5);
  const p = new Px(w, h);
  const cx = w / 2, cy = 4 + r * 0.9;
  const mask = p.unionMask([
    [cx, cy - r * 0.22, r * 0.68, r * 0.6],
    [cx - r * 0.45, cy + r * 0.14, r * 0.54, r * 0.52],
    [cx + r * 0.45, cy + r * 0.12, r * 0.55, r * 0.5],
  ]);
  p.paintMask(mask, (x, y) => {
    const dx = (x - cx) / r, dy = (y - cy) / r;
    const lv = -dx * 0.62 - dy * 0.95;
    return C(lv > 0.55 ? "#557a5e" : lv > 0.12 ? "#42664f" : lv > -0.35 ? "#355742" : "#2b4938");
  });
  const isIn = (x, y) => x >= 0 && y >= 0 && x < w && y < h && mask[y * w + x] === 1;
  // stachelige Blattspitzen links und rechts
  const rowL = [], rowR = [];
  for (let y = 0; y < h; y++) {
    let l = -1, rgt = -1;
    for (let x = 0; x < w; x++) if (mask[y * w + x]) { if (l < 0) l = x; rgt = x; }
    rowL[y] = l; rowR[y] = rgt;
  }
  for (let y = 9; y < h - 9; y += 4) {
    const off = ((y + seed) % 8) < 4 ? 1 : 2;
    if (rowL[y] >= 2 && rowL[y] - 2 >= 0) {
      p.set(rowL[y] - 1, y + 1, C("#31523f"));
      p.set(rowL[y] - 2, y + off, C("#263f33"));
    }
    if (rowR[y] >= 0 && rowR[y] + 2 < w) {
      p.set(rowR[y] + 1, y + 1, C("#31523f"));
      p.set(rowR[y] + 2, y + off, C("#263f33"));
    }
  }
  // Schneehauben auf der Oberseite
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      if (!isIn(x, y)) continue;
      const snow = !isIn(x, y - 2) || (!isIn(x, y - 3) && (x + seed) % 3 !== 0);
      if (snow) p.set(x, y, C(!isIn(x, y - 1) ? "#ffffff" : "#e6f1f8"));
    }
  }
  // rote Beeren
  const noSnow = (x, y) => {
    const i = (y * w + x) * 4;
    return p.d[i + 3] > 200 && !(p.d[i] > 180 && p.d[i + 1] > 180 && p.d[i + 2] > 185);
  };
  let placed = 0;
  const want = Math.max(4, Math.round(r * 0.75));
  for (let k = 0; k < 80 && placed < want; k++) {
    const bx = Math.round(cx + (rng() * 2 - 1) * r * 0.7);
    const by = Math.round(cy + (rng() * 2 - 1) * r * 0.4 + r * 0.18);
    if (bx < 1 || by < 1 || bx + 1 >= w - 1 || by + 1 >= h - 1) continue;
    if (!isIn(bx, by) || !isIn(bx + 1, by + 1)) continue;
    if (!noSnow(bx, by) || !noSnow(bx + 1, by) || !noSnow(bx, by + 1) || !noSnow(bx + 1, by + 1)) continue;
    p.set(bx, by, C("#d24a42"));
    p.set(bx + 1, by, C("#ec6a5c"));
    p.set(bx, by + 1, C("#a53134"));
    p.set(bx + 1, by + 1, C("#c13c3b"));
    placed++;
  }
  p.outline(C("#1f2f28"));
  return p;
}

// Heidebusch: niedriger, breiter Strauch aus vielen dünnen Zweigen mit Schneehauben
function makeHeathBush(radius, seed) {
  const r = radius;
  const rng = mulberry32(seed);
  const w = Math.ceil(r * 2.5 + 14);
  const h = Math.round(4 + 1.15 * r + 5);
  const p = new Px(w, h);
  const cx = Math.round(w / 2);
  const base = h - 4;
  const twigs = ["#6d5842", "#846b51", "#574433", "#997c5c"];
  const n = Math.round(r * 2.6);
  for (let k = 0; k < n; k++) {
    const a = -Math.PI * (0.12 + 0.76 * (k / Math.max(1, n - 1))) + (rng() - 0.5) * 0.18;
    const len = r * (0.72 + rng() * 0.55);
    const ex = Math.round(cx + Math.cos(a) * len * 1.15);
    const ey = Math.round(base - Math.abs(Math.sin(a)) * len);
    p.line(cx + Math.round((rng() - 0.5) * r * 0.35), base, ex, ey, C(twigs[(rng() * twigs.length) | 0]), 1);
    if (rng() < 0.55) {
      const mx = Math.round((cx + ex) / 2), my = Math.round((base + ey) / 2);
      p.line(mx, my, Math.round(mx + (rng() - 0.5) * r * 0.6), Math.round(my - r * (0.2 + rng() * 0.25)), C(twigs[1]), 1);
    }
  }
  // Heidekraut: kleine warme Knospen in Rost- und Ockertönen
  for (let k = 0; k < Math.round(r * 2.2); k++) {
    const a = -Math.PI * (0.16 + 0.68 * rng());
    const len = r * (0.45 + rng() * 0.6);
    const x = Math.round(cx + Math.cos(a) * len * 1.12);
    const y = Math.round(base - Math.abs(Math.sin(a)) * len) - 1;
    p.set(x, y, C(rng() < 0.5 ? "#b6885e" : "#9c6f52"));
    if (rng() < 0.4) p.set(x + 1, y, C("#d3a77a"));
  }
  // kleine, getrennte Schneehauben auf einigen oberen Zweigspitzen (nicht zu einer Kuppe verschmolzen)
  const caps = 3;
  for (let k = 0; k < caps; k++) {
    const a = -Math.PI * (0.2 + 0.6 * (k / (caps - 1)));
    const rad = r * (0.78 + (k % 2) * 0.16);
    const sx = Math.round(cx + Math.cos(a) * rad * 1.12);
    const sy = Math.round(base - Math.abs(Math.sin(a)) * rad * 0.9) - 2;
    p.ellipse(sx, sy, Math.max(1.9, r * 0.2), Math.max(1.1, r * 0.1), C("#c3d7e8"));
    p.ellipse(sx, sy - 0.5, Math.max(1.5, r * 0.16), Math.max(0.8, r * 0.07), C("#eef6fb"));
    p.set(sx - 1, sy - 1, C("#ffffff"));
  }
  // kleiner Schneehügel am Fuß
  p.ellipse(cx, h - 4, r * 0.42, 1.5, C("#cfe0eb"));
  p.ellipse(cx, h - 4.5, r * 0.3, 0.9, C("#eef6fb"));
  p.outline(C("#3a2f26"));
  return p;
}

/* ============================================================
   Small shed + feed trough (replace the old crate/sign prop)
   ============================================================ */

function makeShed() {
  const p = new Px(74, 64);
  const r = (x, y, w, h, hex, a = 255) => p.rect(x, y, w, h, C(hex, a));
  const s = (x, y, hex, a = 255) => p.set(x, y, C(hex, a));
  const e = (cx, cy, rx, ry, hex, a = 255) => p.ellipse(cx, cy, rx, ry, C(hex, a));
  const l = (x0, y0, x1, y1, hex, th = 1) => p.line(x0, y0, x1, y1, C(hex), th);
  const cx = 37;
  const SNOW = "#f6f1e6", SNOW_S = "#d6e0ea";
  const CREAM = "#e3d5bd", CREAM_D = "#b9aa92";

  // Runde 31: klassische rote Gambrel-Scheune mit Schnee auf dem Dach
  const halfAt = (y) => (y <= 19 ? (y - 6) * (31 / 13) : 31 + (y - 19) * (6 / 19));
  for (let y = 6; y <= 39; y++) {
    const half = halfAt(y);
    const xa = Math.round(cx - half), xb = Math.round(cx + half);
    for (let x = xa; x <= xb; x++) {
      const isLeft = x < cx;
      let col = isLeft ? "#8a4538" : "#6e332c";
      if ((y - 6) % 5 === 0) col = isLeft ? "#652d27" : "#55231f";
      const edge = half - Math.abs(x - cx);
      const noise = Math.sin(x * 0.41 + y * 0.37) + Math.sin(x * 0.17 - y * 0.21 + 0.9);
      const snow = edge <= 1.6 || (edge <= 5.5 && noise > 0.95) || (y <= 10 && noise > 0.05);
      if (snow) col = edge <= 0.7 || y <= 7 ? SNOW : SNOW_S;
      s(x, y, col);
    }
  }
  // snow lumps along the ridge and the gambrel break
  for (let x = 28; x <= 46; x++) {
    const wv = Math.sin(x * 0.62) + Math.sin(x * 0.23 + 1.1);
    if (wv > -0.1) s(x, 5, SNOW);
    if (wv > 0.7) s(x, 4, SNOW);
  }
  for (let x = 9; x <= 20; x++) if (Math.sin(x * 0.8 + 0.5) > 0.1) s(x, 20, SNOW);
  for (let x = 54; x <= 65; x++) if (Math.sin(x * 0.8 + 2.0) > 0.1) s(x, 20, SNOW_S);

  // little hood over the hayloft door
  r(33, 11, 8, 2, "#55241f");
  r(27, 13, 20, 2, "#55241f");
  for (let x = 28; x <= 46; x++) if (Math.sin(x * 0.7) > -0.2) s(x, 12, SNOW);
  r(34, 10, 6, 1, SNOW);
  s(31, 12, SNOW); s(43, 12, SNOW);

  // hayloft: cream frame, dark opening, golden hay
  r(29, 15, 16, 14, CREAM);
  r(29, 15, 16, 1, "#f2e8d4");
  r(31, 17, 12, 10, "#3a251f");
  r(31, 22, 12, 5, "#d9a54e");
  r(31, 22, 12, 1, "#f0cb7c");
  for (const [hx, hy] of [[32, 24], [34, 25], [35, 23], [37, 24], [39, 25], [40, 23], [41, 24]]) s(hx, hy, "#b8833a");
  for (const [hx, hy] of [[33, 23], [36, 24], [38, 23], [40, 24]]) s(hx, hy, "#f4d996");
  r(31, 26, 12, 1, "#b8833a");
  s(33, 27, "#d9a54e"); s(38, 27, "#c9953f");
  // small hoist beam and rope above the hayloft
  r(35, 12, 4, 1, "#3a251f");
  s(40, 13, "#c9b590"); s(40, 14, "#c9b590"); s(40, 15, "#c9b590");
  r(24, 29, 26, 2, CREAM);
  r(24, 31, 26, 1, CREAM_D);

  // cream top trim
  r(7, 38, 60, 4, CREAM);
  r(7, 38, 60, 1, "#f2e8d4");
  r(7, 41, 60, 1, CREAM_D);

  // barn-red front wall with plank lines and cream corner boards
  r(8, 42, 58, 18, "#7c3a33");
  for (let x = 13; x < 63; x += 5) {
    for (let y = 42; y < 59; y++) if ((x + y) % 3 === 0) s(x, y, "#652f2a");
    s(x + 1, 43, "#93463a");
    s(x + 1, 52, "#8a4338");
  }
  for (const [tx, ty] of [[15, 46], [61, 49], [60, 56], [52, 44]]) s(tx, ty, "#6b322b");
  r(8, 42, 3, 18, CREAM);
  r(8, 42, 1, 18, "#f2e8d4");
  r(10, 42, 1, 18, CREAM_D);
  r(63, 42, 3, 18, CREAM);
  r(63, 42, 1, 18, "#f2e8d4");
  r(65, 42, 1, 18, CREAM_D);

  // big double doors with cream X braces
  r(17, 40, 34, 21, CREAM);
  r(17, 40, 34, 1, "#f2e8d4");
  r(16, 58, 36, 2, CREAM_D);
  r(19, 42, 14, 17, "#96493b");
  r(35, 42, 14, 17, "#8a4034");
  r(19, 42, 14, 1, "#b05a49");
  r(35, 42, 14, 1, "#a55244");
  r(33, 42, 2, 17, "#4a2420");
  for (const dx of [22, 25, 28, 38, 41, 44, 47]) r(dx, 43, 1, 15, "#74342c");
  l(20, 44, 31, 56, CREAM, 1);
  l(32, 44, 21, 56, CREAM, 1);
  l(36, 44, 47, 56, CREAM, 1);
  l(48, 44, 37, 56, CREAM, 1);
  for (const hy of [46, 54]) {
    r(19, hy, 3, 1, "#3a2a22");
    r(48, hy, 3, 1, "#3a2a22");
  }
  s(32, 50, "#e8c268"); s(31, 51, "#e8c268");
  s(36, 50, "#e8c268"); s(37, 51, "#e8c268");
  // slanted little door canopy with snow
  r(15, 38, 38, 2, "#55241f");
  for (let x = 17; x <= 50; x++) if (Math.sin(x * 0.55 + 0.4) > -0.1) s(x, 37, SNOW);

  // warm little window right of the doors
  e(58, 49, 8, 7, "#ffcf8a", 24);
  r(53, 43, 10, 11, CREAM);
  r(53, 43, 10, 1, "#f2e8d4");
  r(54, 44, 8, 9, "#4a362d");
  r(55, 45, 6, 7, "#f3c472");
  r(56, 46, 3, 2, "#ffe0a0");
  r(57, 45, 1, 7, "#4a362d");
  r(55, 48, 6, 1, "#4a362d");
  r(52, 53, 12, 2, CREAM);
  r(52, 55, 12, 1, CREAM_D);

  // stone plinth
  r(6, 59, 62, 3, "#8f8679");
  r(6, 59, 62, 1, "#b3aa9c");
  for (let x = 12; x < 68; x += 11) s(x, 60, "#6d655b");
  r(6, 61, 62, 1, "#665f56");

  // warm light pooling in front of the doors
  e(34, 62, 19, 2.2, "#ffcf8a", 48);

  // grass and snow tufts at the foot of the walls
  for (const [tx, ty] of [[7, 62], [12, 63], [22, 62], [47, 62], [55, 62], [61, 63], [67, 62]]) {
    s(tx, ty, "#5f7c63");
    s(tx, ty - 1, "#8aa387");
    s(tx + 1, ty - 1, "#6c8a5f");
  }
  e(8, 62, 4.4, 1.4, "#e9eef2");
  e(67, 62, 4.6, 1.4, "#e9eef2");
  s(7, 62, "#ffffff");
  s(65, 62, "#ffffff");

  p.outline(OUTLINE);
  return p;
}

// Runde 43: klassischer Holztrog (42×20) nach Echtwelt-Vorbild – Trapezquerschnitt, Kufen, Fugen, Nägel,
// Heu mit 1-px-Halmen, Körner, Schnee auf dem Rand. Kontaktschatten kommt vom Boden (Runtime).
function makeTrough() {
  const p = new Px(42, 20);
  const r = (x, y, w, h, hex, a = 255) => p.rect(x, y, w, h, C(hex, a));
  const s = (x, y, hex, a = 255) => p.set(x, y, C(hex, a));
  const e = (cx, cy, rx, ry, hex, a = 255) => p.ellipse(cx, cy, rx, ry, C(hex, a));
  const WOOD = "#9a6b43", HI = "#cfa073", HI2 = "#e2b688", LO = "#6b4a2c", DEEP = "#43301f";
  const SNOW = "#f4f9fc", SNOW_HI = "#ffffff", SNOW_SH = "#d5e5f0";

  // zwei Kufen (2×4) mit dunklem Schatten darunter
  for (const kx of [4, 28]) {
    r(kx, 15, 10, 3, LO); r(kx, 15, 10, 1, WOOD); r(kx, 15, 10, 1, "#a97b52");
    r(kx, 17, 10, 1, "#33251b"); s(kx, 16, DEEP); s(kx + 9, 16, DEEP);
    r(kx + 1, 18, 8, 1, "#2c1f17", 130);
  }

  // Rückwand / dunkler Innenraum
  r(3, 5, 36, 6, "#3d2a1d");
  r(4, 5, 34, 2, "#4f3726");

  // Endbretter (Trapez: oben breiter)
  for (const [ex, dir] of [[1, 1], [40, -1]]) {
    for (let y = 5; y <= 14; y++) {
      const inset = Math.max(0, y - 9);
      const x0 = dir > 0 ? ex : ex - 5 + inset;
      r(x0, y, 6, 1, y <= 5 ? HI2 : y <= 9 ? HI : y <= 13 ? WOOD : LO);
      if (y >= 6 && y <= 13) {
        s(dir > 0 ? x0 + 1 : x0 + 4, y, "#b98a5e");
        s(dir > 0 ? x0 + 5 : x0, y, LO);
      }
    }
    s(dir > 0 ? 2 : 39, 11, DEEP); s(dir > 0 ? 2 : 39, 12, DEEP);
  }

  // vorderes Längsbrett mit Fugen, Lichtkante und Nägeln
  r(6, 10, 30, 5, WOOD);
  r(6, 10, 30, 1, HI2); r(7, 11, 28, 1, HI);
  r(6, 14, 30, 1, LO); r(7, 15, 28, 1, DEEP);
  for (const px of [13, 21, 29]) { r(px, 11, 1, 4, LO); s(px + 1, 11, HI); }
  for (const [nx, ny] of [[8, 11], [33, 11], [8, 13], [33, 13]]) { s(nx, ny, "#2b1d15"); s(nx + 1, ny - 1, "#e8c9a0"); }
  // abgestoßene Ecke + Körner auf dem Rand
  s(6, 10, LO); s(35, 10, LO);
  for (const [gx, gy] of [[12, 10], [19, 10], [24, 10], [30, 10]]) s(gx, gy, "#d8b463");

  // Heuhaufen im Trog: 1-px-Halme, die über den Rand schauen
  e(21, 6.2, 13.8, 3.5, "#8d6a34");
  e(21, 5.6, 12.6, 3.0, "#c9a04a");
  e(20.6, 5.0, 11.0, 2.4, "#e6c25a");
  e(18.6, 4.4, 5.4, 1.3, "#f7df8c");
  for (const [hx, hy, len, dx, dy, col] of [
    [9, 5, 4, -1, -1, "#e6c25a"], [11, 4, 4, -1, -1, "#f7df8c"], [14, 3, 3, -1, -1, "#e6c25a"],
    [17, 3, 2, 0, -1, "#f7df8c"], [22, 3, 3, 1, -1, "#e6c25a"], [26, 4, 4, 1, -1, "#f7df8c"],
    [30, 5, 4, 1, -1, "#e6c25a"], [33, 6, 4, 1, -1, "#c99a3e"], [19, 5, 4, 1, 0, "#b98a3e"],
    [24, 6, 4, 1, 0, "#b98a3e"], [15, 6, 4, 1, 0, "#c99a3e"], [28, 6, 3, -1, 0, "#b98a3e"],
  ]) {
    for (let k = 0; k < len; k++) s(hx + dx * k, hy + dy * k, k === 0 && col === "#f7df8c" ? "#fff0b8" : col);
  }
  // einzelne Körner im Heu
  for (const [gx, gy] of [[13, 4], [16, 5], [20, 4], [23, 5], [27, 5], [31, 6], [18, 6], [25, 4]]) s(gx, gy, (gx + gy) % 2 ? "#d8b463" : "#b98f3a");

  // Schnee auf den Trogrändern (links/rechts und Ecken)
  for (let x = 1; x <= 7; x++) { if ((x + 1) % 3 !== 0) s(x, 4, x < 3 ? SNOW_HI : SNOW); if (x > 2 && x < 6) s(x, 3, SNOW_SH); }
  for (let x = 35; x <= 40; x++) { if (x % 4 !== 0) s(x, 4, x > 38 ? SNOW_HI : SNOW); if (x > 36 && x < 40) s(x, 3, SNOW); }
  s(5, 9, SNOW); s(36, 9, SNOW); s(8, 10, SNOW_SH); s(33, 10, SNOW); s(34, 10, SNOW_HI);
  s(10, 5, SNOW_HI); s(31, 5, SNOW_SH);

  // verschüttetes Futter auf dem Boden
  for (const [gx, gy, c] of [[9, 16, "#d8b463"], [11, 17, "#b98f3a"], [23, 17, "#d8b463"], [26, 16, "#e6c25a"], [33, 17, "#b98f3a"], [16, 16, "#d8b463"]]) s(gx, gy, c);

  p.outline(OUTLINE);
  return p;
}

/* ============================================================
   Standing path lanterns (warm light sources), clouds, shadows, light sprites
   ============================================================ */

function makeLantern() {
  const p = new Px(22, 48);
  const r = (x, y, w, h, hex) => p.rect(x, y, w, h, C(hex));
  const s = (x, y, hex) => p.set(x, y, C(hex));
  const e = (cx, cy, rx, ry, hex) => p.ellipse(cx, cy, rx, ry, C(hex));

  // stone plinth
  r(7, 44, 9, 3, "#b8ad9b");
  r(7, 44, 9, 1, "#ded5c4");
  r(8, 47, 8, 1, "#7f7566");
  s(8, 46, "#9a9080");
  s(14, 45, "#9a9080");

  // weathered wooden post in the fence colours
  r(9, 17, 4, 28, "#816148");
  r(9, 17, 1, 28, "#a78663");
  r(11, 17, 2, 28, "#6b4f3b");
  r(12, 17, 1, 28, "#594231");
  for (const [gx, gy] of [[10, 22], [11, 27], [10, 33], [11, 38], [10, 41]]) s(gx, gy, "#43312a");
  s(10, 24, "#bb9a77");
  s(10, 36, "#bb9a77");
  r(7, 45, 8, 2, "#594231");
  r(8, 15, 6, 2, "#3f3329");
  r(8, 15, 6, 1, "#665544");

  // glass body: dark metal frame, warm yellow glass with a bright core
  r(7, 7, 8, 9, "#3f3329");
  r(8, 8, 6, 7, "#f7d980");
  r(8, 8, 6, 1, "#ffe9a8");
  r(9, 9, 4, 4, "#fff6cf");
  r(10, 9, 2, 3, "#fffdf0");
  r(8, 13, 6, 2, "#f0c55a");
  s(8, 12, "#f3cf6a");
  s(13, 12, "#f3cf6a");
  r(7, 10, 1, 6, "#3f3329");
  r(14, 10, 1, 6, "#3f3329");
  r(6, 15, 10, 2, "#3f3329");
  r(6, 16, 10, 1, "#665544");

  // pitched metal cap with a little finial and a touch of snow
  r(4, 7, 14, 1, "#3a2f26");
  r(6, 6, 10, 1, "#4a3a2c");
  r(6, 6, 10, 1, "#5a4735");
  r(8, 5, 6, 1, "#6b5540");
  r(10, 3, 2, 2, "#3a2f26");
  r(5, 6, 4, 1, "#eef6fb");
  s(6, 5, "#ffffff");
  s(7, 5, "#e6f1f8");
  s(8, 4, "#eef6fb");
  r(15, 6, 3, 1, "#3a2f26");

  p.outline(OUTLINE);
  return p;
}

// soft pixel cloud sprites, laid out in one horizontal sheet
function buildCloudSheet() {
  const defs = [
    { w: 66, h: 22, seed: 11 },
    { w: 48, h: 18, seed: 23 },
    { w: 80, h: 26, seed: 37 },
  ];
  const pad = 4;
  const sheetW = defs.reduce((s, d) => s + d.w, 0) + pad * (defs.length + 1);
  const sheetH = 30;
  const sheet = new Px(sheetW, sheetH);
  const frames = [];
  let ox = pad;
  for (const d of defs) {
    const w = d.w, h = d.h;
    const p = new Px(w, h);
    const cx = w / 2, cy = h / 2;
    const rng = mulberry32(d.seed);
    // layered puffs with a cool underside
    p.ellipse(cx, cy + h * 0.16, w * 0.46, h * 0.26, C("#d3e2ec", 150));
    p.ellipse(cx - w * 0.26, cy + h * 0.12, w * 0.26, h * 0.26, C("#dbe8f0", 165));
    p.ellipse(cx + w * 0.27, cy + h * 0.1, w * 0.3, h * 0.27, C("#dbe8f0", 160));
    p.ellipse(cx, cy - h * 0.08, w * 0.4, h * 0.34, C("#f4f9fc", 225));
    p.ellipse(cx - w * 0.24, cy + h * 0.02, w * 0.26, h * 0.27, C("#f4f9fc", 220));
    p.ellipse(cx + w * 0.25, cy, w * 0.28, h * 0.28, C("#f4f9fc", 215));
    p.ellipse(cx - w * 0.06, cy - h * 0.14, w * 0.24, h * 0.24, C("#ffffff", 235));
    p.ellipse(cx - w * 0.22, cy - h * 0.02, w * 0.16, h * 0.17, C("#ffffff", 215));
    p.ellipse(cx + w * 0.16, cy - h * 0.06, w * 0.16, h * 0.16, C("#ffffff", 200));
    // tiny wisps at the edges
    for (let i = 0; i < 5; i++) {
      const px = Math.round(rng() * (w - 10) + 5);
      const py = Math.round(cy + (rng() - 0.5) * h * 0.5);
      p.ellipse(px, py, 3 + rng() * 4, 1.4 + rng() * 1.2, C("#ffffff", 90));
    }
    sheet.blit(p, ox, Math.round((sheetH - h) / 2));
    frames.push({ x: ox, y: Math.round((sheetH - h) / 2), w, h });
    ox += w + pad;
  }
  return { px: sheet, frames };
}

// soft dark blobs for the cloud shadows that drift over the yard
function buildCloudShadowSheet() {
  const defs = [
    { w: 150, h: 62, seed: 5 },
    { w: 112, h: 48, seed: 9 },
    { w: 190, h: 72, seed: 17 },
  ];
  const pad = 4;
  const sheetW = defs.reduce((s, d) => s + d.w, 0) + pad * (defs.length + 1);
  const sheetH = 76;
  const sheet = new Px(sheetW, sheetH);
  const frames = [];
  let ox = pad;
  for (const d of defs) {
    const w = d.w, h = d.h;
    const p = new Px(w, h);
    const cx = w / 2, cy = h / 2;
    const col = C("#13221b", 15);
    p.ellipse(cx, cy, w * 0.46, h * 0.38, col);
    p.ellipse(cx - w * 0.24, cy + h * 0.05, w * 0.28, h * 0.25, col);
    p.ellipse(cx + w * 0.25, cy - h * 0.03, w * 0.3, h * 0.27, col);
    p.ellipse(cx - w * 0.06, cy - h * 0.08, w * 0.26, h * 0.22, col);
    const inner = C("#13221b", 13);
    p.ellipse(cx, cy, w * 0.33, h * 0.28, inner);
    p.ellipse(cx - w * 0.14, cy + h * 0.02, w * 0.2, h * 0.19, inner);
    p.ellipse(cx + w * 0.15, cy - h * 0.02, w * 0.21, h * 0.2, inner);
    sheet.blit(p, ox, Math.round((sheetH - h) / 2));
    frames.push({ x: ox, y: Math.round((sheetH - h) / 2), w, h });
    ox += w + pad;
  }
  return { px: sheet, frames };
}

// warm pool on the ground and soft halo around the lantern head
function buildLightPool() {
  const p = new Px(132, 74);
  const cx = 66, cy = 37;
  p.ellipse(cx, cy, 64, 35, C("#ffe2a2", 26));
  p.ellipse(cx, cy, 52, 28, C("#ffe5aa", 24));
  p.ellipse(cx, cy, 39, 20, C("#ffe9b6", 26));
  p.ellipse(cx, cy, 25, 12.5, C("#fff0c8", 30));
  p.ellipse(cx, cy, 13, 6.5, C("#fff6dc", 34));
  return p;
}

function buildLightHalo() {
  const p = new Px(54, 54);
  const c = 27;
  p.ellipse(c, c, 25, 25, C("#ffe4a8", 15));
  p.ellipse(c, c, 17, 17, C("#ffecbc", 18));
  p.ellipse(c, c, 10, 10, C("#fff3d2", 22));
  p.ellipse(c, c, 5, 5, C("#fff9e6", 30));
  return p;
}

/* ============================================================
   Connected fence: one closed rectangle with corners that meet
   ============================================================ */

// Runde 32: Der Zaun sitzt jetzt ganz außen an den Bildrändern (links x 1..17, rechts x 622..638,
// unten Latten y 344/351, Pfosten bis y 357), damit kein leerer Rand übrig bleibt.
const POST_XS = Array.from({ length: 18 }, (_, i) => Math.round(9 + i * (622 / 17)));
// hand-built look: posts are not on a perfect grid, heights vary a little, rails sag slightly
const POST_JITTER = [0, 2, -1, 1, -2, 2, 0, 1, -1, 2, -2, 1, 0, 2, -1, 1, 0, 1];
const FENCE_POSTS = POST_XS.map((x, i) => x + POST_JITTER[i]);
const POST_TOP_OFF = [0, -1, 1, 0, 2, -1, 0, 1, -2, 0, 1, -1, 2, 0, -1, 1, 0, -1];
const railSag = (x, y) => (Math.sin(x * 0.065 + y * 0.37 + 1.3) > 0.72 ? 1 : 0);

function drawFenceLayer(kind) {
  const lay = new Px(W, H);
  const rr = mulberry32(kind === "back" ? 9173 : 5521);
  const r = (x, y, w, h, hex) => lay.rect(x, y, w, h, C(hex));
  const s = (x, y, hex) => lay.set(x, y, C(hex));
  const l = (x0, y0, x1, y1, hex, th = 1) => lay.line(x0, y0, x1, y1, C(hex), th);
  // weathered wood: muted warm browns with grain instead of bright plastic colours
  const rail = "#8b6a4d", railHi = "#ab8966", railMid = "#7c5d43", railLo = "#5b4431", railDeep = "#483527", railFleck = "#bb9a77";
  const post = "#816148", postHi = "#a78663", postMid = "#8f6f52", postLo = "#594231", postDeep = "#43312a";
  const snow = "#eef6fb", snowHi = "#ffffff", snowLo = "#cddfe9";

  // horizontal rail with 4 rows, wood grain and a slight natural sag
  const railH = (x0, x1, y) => {
    for (let x = x0; x <= x1; x++) {
      const yy = y + railSag(x, y);
      s(x, yy, railHi);
      s(x, yy + 1, rail);
      s(x, yy + 2, rail);
      s(x, yy + 3, railLo);
    }
    for (const row of [1, 2]) {
      let x = x0 + 5 + Math.floor(rr() * 9);
      while (x < x1 - 6) {
        const len = 3 + Math.floor(rr() * 7);
        if (x + len > x1 - 4) break;
        const colr = rr() < 0.5 ? railMid : rr() < 0.65 ? railLo : railHi;
        for (let k = 0; k < len; k++) s(x + k, y + railSag(x + k, y) + row, colr);
        x += len + 8 + Math.floor(rr() * 17);
      }
    }
    for (let x = x0 + 4; x < x1 - 3; x += 11 + Math.floor(rr() * 16)) s(x, y + railSag(x, y), railFleck);
    for (let x = x0 + 7; x < x1 - 4; x += 26 + Math.floor(rr() * 26)) {
      s(x, y + railSag(x, y) + 1, railDeep);
      s(x + 1, y + railSag(x + 1, y) + 1, railDeep);
    }
  };
  // vertical rail (side fences): 4 columns with wood grain
  const railV = (x, y0, y1) => {
    const h = y1 - y0 + 1;
    r(x, y0, 1, h, railHi);
    r(x + 1, y0, 2, h, rail);
    r(x + 3, y0, 1, h, railLo);
    for (const ci of [1, 2]) {
      let y = y0 + 6 + Math.floor(rr() * 9);
      while (y < y1 - 7) {
        const len = 4 + Math.floor(rr() * 8);
        if (y + len > y1 - 4) break;
        const colr = rr() < 0.5 ? railMid : rr() < 0.65 ? railLo : railHi;
        for (let k = 0; k < len; k++) s(x + ci, y + k, colr);
        y += len + 9 + Math.floor(rr() * 19);
      }
    }
    for (let y = y0 + 5; y < y1 - 4; y += 13 + Math.floor(rr() * 17)) s(x, y, railFleck);
    for (let y = y0 + 9; y < y1 - 5; y += 31 + Math.floor(rr() * 27)) {
      s(x + 1, y, railDeep);
      s(x + 1, y + 1, railDeep);
    }
  };
  // wooden post with bevel, grain, knot and a rounded top
  const postBlock = (px, py, pw, ph, cap = true) => {
    r(px, py, pw, ph, post);
    r(px, py, pw, 2, postHi);
    r(px, py + ph - 2, pw, 2, postLo);
    r(px, py + ph - 1, pw, 1, postDeep);
    r(px + pw - 2, py + 2, 2, ph - 4, postLo);
    r(px, py + 2, 1, ph - 5, postMid);
    // Runde 43: helle Windkante oben links, feuchter Fuß
    s(px + 1, py + 2, postHi); s(px + 1, py + 3, postHi); s(px + 2, py + 2, postHi);
    s(px + 1, py + ph - 3, postLo); s(px + 2, py + ph - 3, postLo);
    const grains = Math.max(1, Math.round(ph / 9));
    for (let k = 0; k < grains; k++) {
      const gx = px + 2 + Math.floor(rr() * Math.max(1, pw - 4));
      const gy = py + 4 + Math.floor(rr() * Math.max(1, ph - 10));
      const len = 2 + Math.floor(rr() * 4);
      const colr = rr() < 0.55 ? postMid : postLo;
      for (let q = 0; q < len && gy + q < py + ph - 3; q++) s(gx, gy + q, colr);
    }
    if (ph >= 14) {
      const kx = px + 2 + Math.floor(rr() * Math.max(1, pw - 5));
      const ky = py + 5 + Math.floor(rr() * Math.max(1, ph - 12));
      s(kx, ky, postDeep);
      s(kx + 1, ky, postLo);
      s(kx, ky + 1, postLo);
      s(kx + 1, ky + 1, postMid);
    }
    if (cap) {
      const n = pw >= 10 ? 4 : 3;
      const start = px + Math.floor((pw - n) / 2);
      for (let k = 0; k < n; k++) s(start + k, py - 1, postHi);
      s(start, py - 1, postMid);
    }
  };
  // snow dusting on a post top
  const capSnow = (px, py, pw, chance = 0.75) => {
    if (rr() > chance) return;
    const n = Math.max(2, Math.round(pw * 0.45));
    const start = px + Math.floor((pw - n) / 2) + (rr() < 0.5 ? -1 : 0);
    for (let k = 0; k < n; k++) {
      s(start + k, py - 2, k === Math.floor(n / 2) ? snowHi : snow);
      if (k === 1) s(start + k, py - 1, snowLo);
    }
  };
  // snow caught on the top edge of a horizontal rail (broken, subtle)
  const railSnow = (x0, x1, y, density = 0.5) => {
    let x = x0 + 3 + Math.floor(rr() * 10);
    while (x < x1 - 8) {
      const len = 5 + Math.floor(rr() * 14);
      if (rr() < density) {
        for (let k = 0; k < len && x + k < x1 - 3; k++) {
          if (k === 1) continue;
          const yy = y + railSag(x + k, y);
          s(x + k, yy - 1, k % 5 === 2 ? snowHi : snow);
          if (k > 1 && k < len - 2 && rr() < 0.55) s(x + k, yy, snowLo);
        }
      }
      x += len + 12 + Math.floor(rr() * 26);
    }
  };
  // Runde 43: Nägel an den Lattenkreuzungen (dunkler Kopf mit Lichtpunkt) und Kopfhölzer (diagonale Streben)
  const nailAt = (nx, ny) => { s(nx, ny, "#2a1c14"); s(nx + 1, ny - 1, "#6b5542"); };
  const brace = (x0, y0, x1, y1) => {
    l(x0, y0, x1, y1, rail, 2);
    l(x0, y0 - 1, x1, y1 - 1, railHi, 1);
    l(x0, y0 + 1, x1, y1 + 1, railDeep, 1);
    s(x0, y0 + 1, postDeep); s(x1, y1 + 1, postDeep);
  };

  if (kind === "back") {
    // back rails (run into the corner posts)
    for (const ry of [66, 73]) railH(2, 634, ry);
    // side rails (from top corner to front corner); the left side has the opening for the town gate
    for (const rx of [4, 11]) {
      railV(rx, 66, 200);
      railV(rx, 240, 357);
    }
    // Runde 44: Die rechte Zaunseite hat eine deutlich größere Öffnung für den Weg zum Wildpfad
    // (y 196..244 frei, Torpfosten liegen oberhalb und unterhalb).
    for (const rx of [625, 632]) {
      railV(rx, 66, 158);
      railV(rx, 282, 357);
    }
    // back posts – skip the three in the middle (they sit behind the house)
    POST_XS.forEach((bx, bi) => {
      const x = FENCE_POSTS[bi];
      if (bx > 270 && bx < 385) return;
      const py = 59 + POST_TOP_OFF[bi];
      postBlock(x - 3, py, 7, 22 - POST_TOP_OFF[bi]);
      capSnow(x - 3, py, 7, 0.9);
      nailAt(x - 2, 67); nailAt(x + 2, 67); nailAt(x - 2, 74); nailAt(x + 2, 74);
    });
    // side posts (cover both rails of their side); the left side leaves room for the gate posts
    for (const y of [100, 130, 160, 190, 220, 250, 280, 310]) {
      if (y !== 190 && y !== 220 && y !== 250) {
        postBlock(2, y - 4, 13, 9);
        if (rr() < 0.5) capSnow(2, y - 4, 13, 0.6);
      }
      if (y !== 190 && y !== 220 && y !== 250) {
        postBlock(624, y - 4, 13, 9);
        if (rr() < 0.5) capSnow(624, y - 4, 13, 0.6);
      }
    }
    // Runde 13: two solid gate posts (same weathered wood) flank the opening in the left fence
    for (const gy of [172, 234]) {
      postBlock(0, gy, 17, 34);
      capSnow(0, gy, 17, 1);
    }
    // Runde 44: rechte Zaunöffnung – Tor zum Wildpfad, weit offen (Pfosten 160..196 und 244..280)
    for (const gy of [160, 244]) {
      postBlock(623, gy, 13, 36);
      capSnow(623, gy, 13, 1);
    }
    // open gate leaf swung inward against the upper post (signals "way out")
    {
      for (let k = 0; k < 4; k++) {
        l(620 - k * 5, 199 + k * 2, 606, 211 + k * 2, k === 1 ? railHi : k === 3 ? railLo : rail, 2);
      }
      s(606, 209, railFleck); s(612, 205, railFleck);
      r(610, 210, 3, 3, railMid); s(611, 211, railHi);
    }
    // top corner posts clamp back and side rails together
    for (const x0 of [1, 622]) {
      postBlock(x0, 55, 17, 19);
      capSnow(x0, 55, 17, 1);
    }
    // Runde 43: Kopfhölzer an den Eckpfosten (diagonal von der Ecke zur Latte)
    brace(16, 59, 29, 65);
    brace(623, 59, 610, 65);
    // subtle snow on the upper back rail
    railSnow(40, 270, 66, 0.62);
    railSnow(386, 598, 66, 0.62);
  } else {
    // front rails, left and right of the gate
    for (const [xa, xb] of [[2, 264], [374, 635]]) {
      for (const ry of [344, 351]) railH(xa, xb - 1, ry);
    }
    // front posts (same spacing as the back fence, a little uneven)
    POST_XS.forEach((bx, bi) => {
      const x = FENCE_POSTS[bi];
      if (bx > 250 && bx < 390) return;
      const off = POST_TOP_OFF[(bi + 5) % POST_TOP_OFF.length];
      postBlock(x - 4, 337 + off, 8, 20 - off);
      capSnow(x - 4, 337 + off, 8, 0.8);
      nailAt(x - 2, 345); nailAt(x + 2, 345); nailAt(x - 2, 352); nailAt(x + 2, 352);
    });
    // front corner posts
    for (const x0 of [1, 622]) {
      postBlock(x0, 337, 17, 21);
      capSnow(x0, 337, 17, 1);
    }
    // gate posts with caps and snow (the lanterns now stand along the path)
    for (const gx of [262, 378]) {
      postBlock(gx - 6, 331, 12, 27);
      r(gx - 5, 328, 10, 3, "#8f6c4c");
      r(gx - 5, 328, 10, 1, "#b8916c");
      r(gx - 5, 330, 10, 1, "#5b4331");
      // snow on the gate post cap
      s(gx - 5, 327, snowHi);
      s(gx - 4, 327, snow);
      s(gx - 4, 326, snow);
      s(gx + 3, 327, snow);
      s(gx + 4, 327, snowLo);
      s(gx + 1, 327, snow);
      s(gx, 327, snowHi);
    }
    // Runde 43: Kopfhölzer an den Torpfosten + Nägel, leicht verstärkter Schnee
    brace(256, 336, 243, 343);
    brace(384, 336, 397, 343);
    for (const gx of [262, 378]) { nailAt(gx - 4, 341); nailAt(gx + 2, 341); nailAt(gx - 4, 349); nailAt(gx + 2, 349); }
    // open gate leaves swung inward, same weathered wood
    l(269, 353, 291, 338, rail, 5);
    l(269, 351, 291, 336, railHi, 1);
    l(267, 350, 270, 357, railLo, 2);
    r(278, 340, 3, 5, railMid);
    s(278, 341, railHi);
    r(285, 336, 3, 5, railMid);
    s(285, 337, railHi);
    l(371, 353, 349, 338, rail, 5);
    l(371, 351, 349, 336, railHi, 1);
    l(373, 350, 370, 357, railLo, 2);
    r(359, 340, 3, 5, railMid);
    s(359, 341, railHi);
    r(352, 336, 3, 5, railMid);
    s(352, 337, railHi);
    // light snow on the front top rails (broken, subtle)
    railSnow(8, 258, 344, 0.56);
    railSnow(380, 630, 344, 0.56);
  }
  lay.outline(OUTLINE);
  return lay;
}

/* ============================================================
   Paths (main path to the moved hub + branch to shed/trough)
   ============================================================ */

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
    p.ellipse(x, y, wo, wo * 0.6, C("#876846"));
  }
  for (let i = 0; i <= 200; i++) {
    const [x, y] = pos(i / 200);
    p.ellipse(x, y, wi, wi * 0.58, C("#b28b5d"));
  }
  for (let i = 0; i <= 200; i++) {
    const [x, y] = pos(i / 200);
    p.ellipse(x + 1, y, wc, wc * 0.56, C("#bd9769"));
  }
  // worn lighter tracks
  for (let i = 0; i <= 110; i++) {
    const [x, y] = pos(i / 110);
    const off = wc * 0.55;
    for (const o of [-off, off - 1]) p.ellipse(x + o, y, 2.4, 1.6, C("#c8a577", 80));
  }
  // grass clumps biting into the edges
  for (let i = 0; i < 70; i++) {
    const t = rng();
    const [x, y] = pos(t);
    const side = rng() < 0.5 ? -1 : 1;
    const ox = side * (wi + rng() * 2.5);
    const oy = (rng() - 0.5) * wi * 0.6;
    p.ellipse(x + ox, y + oy, 2 + rng() * 2.1, 1.5 + rng() * 1.3, C(rng() < 0.5 ? "#6f9a4d" : "#7aa455"));
    if (rng() < 0.55) {
      p.set(x + side * (wi - 0.5), y + oy, C("#93ba68"));
      p.set(x + side * (wi + 0.5), y + oy - 1, C("#a6ca79"));
    }
  }
  // pebbles and specks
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

function drawPaths(p, rng) {
  const main = [
    [322, 366], [318, 342], [314, 322], [316, 304], [322, 286], [325, 268],
    [324, 248], [322, 228], [321, 208], [322, 188], [322, 168], [322, 158],
  ];
  stampPath(p, main, [17, 14.5, 9], rng, 150);
  const branch = [[327, 240], [344, 227], [366, 214], [390, 200], [414, 187], [434, 180]];
  stampPath(p, branch, [9.5, 7.5, 4.6], rng, 36);
  // Runde 13: footpath from the left town gate across the yard to the main path
  const gateTrail = [[60, 222], [116, 232], [176, 244], [236, 258], [282, 276], [310, 292]];
  stampPath(p, gateTrail, [9, 7.2, 4.6], rng, 60);
}

/* ============================================================
   Scene layers
   ============================================================ */

// x, baseY (where the trunk stands), radius – uneven on purpose, like a wild tree line
const TREES = [
  [24, 60, 17], [58, 56, 10.5], [88, 61, 19], [124, 57, 11], [152, 62, 17],
  [186, 58, 12.5], [212, 55, 9], [238, 61, 16],
  [398, 57, 11], [420, 61, 17.5], [452, 57, 11.5], [480, 62, 19],
  [514, 56, 10], [538, 60, 16], [570, 57, 11], [598, 61, 17.5], [622, 58, 10],
];
// x, baseY, radius – bushes tucked between trees, along the fence and in the corners
const BUSHES = [
  [40, 62, 7.5], [72, 59, 6], [106, 62, 9], [140, 58, 6.5], [170, 62, 8],
  [198, 60, 6], [226, 63, 8.5], [252, 59, 6],
  [390, 61, 6.5], [410, 63, 9], [440, 60, 7], [466, 63, 8], [498, 60, 7],
  [522, 62, 9.5], [554, 58, 6.5], [582, 62, 8.5], [610, 61, 8],
  [12, 65, 9], [632, 64, 8],
  [50, 92, 7.5], [594, 93, 8], [92, 84, 5.5], [560, 86, 5.5], [196, 86, 5], [462, 84, 5.5],
];

// soft silhouette shadow for buildings (projected by the sun, not an ellipse)
function paintSilhouetteShadow(dst, sprite, baseX, baseY, dx, dy, allow, alpha, color = "#15230f") {
  for (let y = 0; y < sprite.h; y++) {
    for (let x = 0; x < sprite.w; x++) {
      if (sprite.d[(y * sprite.w + x) * 4 + 3] < 128) continue;
      const tx = baseX + dx + x;
      const ty = baseY + dy + y;
      if (!allow(tx, ty)) continue;
      dst.set(tx, ty, C(color, alpha));
    }
  }
}

// two small muddy puddles on the yard – the pig likes to wallow in them
const PUDDLES = [
  { x: 284, y: 266 },
  { x: 494, y: 280 },
];
// two standing lanterns along the path: one at the junction, one near the gate entrance
const LANTERNS = [
  { id: "lantern-junction", x: 296, y: 244, r: 64 },
  { id: "lantern-gate", x: 352, y: 314, r: 58 },
];
let skyMaskPx = null;

function makePuddle() {
  // Runde 26: unregelmäßige Schlammpfütze mit nassem Rand, Wasserreflexen und feinen Wellen
  const p = new Px(38, 15);
  // nasser, dunkler Rand aus überlappenden Lappen
  p.ellipse(19, 7.6, 16.6, 5.2, C("#493729"));
  p.ellipse(9.8, 8.5, 5.2, 2.7, C("#493729"));
  p.ellipse(29.2, 7.4, 5.6, 2.8, C("#493729"));
  p.ellipse(18.5, 9.9, 8.2, 2.0, C("#493729"));
  p.ellipse(24.5, 5.5, 4.2, 1.9, C("#493729"));
  // Schlammrand
  p.ellipse(19, 7.4, 15.7, 4.6, C("#5a4634"));
  p.ellipse(9.8, 8.3, 4.4, 2.1, C("#5a4634"));
  p.ellipse(29, 7.2, 4.8, 2.2, C("#5a4634"));
  p.ellipse(18.5, 9.6, 7.4, 1.6, C("#5a4634"));
  p.ellipse(24.5, 5.7, 3.4, 1.4, C("#5a4634"));
  // innere Schlammstufe
  p.ellipse(19, 7.6, 14.2, 3.7, C("#6d543c"));
  p.ellipse(10, 8.2, 3.4, 1.5, C("#6d543c"));
  p.ellipse(28.5, 7.4, 3.6, 1.6, C("#6d543c"));
  p.ellipse(18.5, 9.4, 6.6, 1.2, C("#6d543c"));
  // heller Schlammrand oben links
  p.ellipse(13.4, 4.9, 5.2, 0.9, C("#8a6e4d"));
  p.ellipse(8.2, 6.3, 2.6, 0.8, C("#8a6e4d"));
  p.ellipse(20.5, 4.3, 4.0, 0.8, C("#8a6e4d"));
  for (const [x, y] of [[8,5],[9,5],[12,4],[13,4],[19,4],[20,4]]) p.set(x, y, C("#aa8d66"));
  // Wasser: dunkler Rand unten/rechts, hellere Fläche oben/links
  p.ellipse(18.8, 7.6, 12.9, 3.4, C("#3e5557"));
  p.ellipse(10.4, 8.0, 4.2, 1.9, C("#3e5557"));
  p.ellipse(26.9, 7.5, 4.5, 2.0, C("#3e5557"));
  p.ellipse(18.3, 7.0, 12.0, 2.8, C("#4f6c6e"));
  p.ellipse(10.0, 7.4, 3.5, 1.4, C("#4f6c6e"));
  p.ellipse(26.2, 7.0, 3.8, 1.5, C("#4f6c6e"));
  p.ellipse(15.4, 6.5, 7.0, 1.4, C("#668586"));
  p.ellipse(9.6, 7.2, 2.2, 0.7, C("#668586"));
  // Himmelsreflexe
  for (const [x, y] of [[7,6],[8,6],[9,6],[10,6],[11,6],[13,5],[14,5],[15,5],[20,6],[21,6],[23,7],[24,7]]) p.set(x, y, C("#b3c9c3"));
  for (const [x, y] of [[10,5],[11,5],[20,5]]) p.set(x, y, C("#dcebe4"));
  for (const [x, y] of [[12,7],[16,6],[22,7],[25,8]]) p.set(x, y, C("#3e5557"));
  // feine Wellen
  for (const [x, y] of [[23,8],[24,8],[25,8],[26,7]]) p.set(x, y, C("#8ea7a8"));
  for (const [x, y] of [[24,9],[25,9]]) p.set(x, y, C("#3e5557"));
  for (const [x, y] of [[12,9],[13,9]]) p.set(x, y, C("#8ea7a8"));
  p.set(13, 10, C("#3e5557"));
  // kleines treibendes Blatt
  p.set(28, 7, C("#6f9c55")); p.set(29, 7, C("#4f7a40")); p.set(28, 8, C("#3e5557"));
  // Schlammklümpchen am unteren Rand
  p.set(6, 10, C("#5a4634")); p.set(7, 10, C("#3f2f22"));
  p.set(16, 11, C("#5a4634")); p.set(17, 11, C("#3f2f22"));
  p.set(30, 10, C("#5a4634")); p.set(33, 8, C("#8a6e4d"));
  // Grasbüschel am Rand
  p.set(2, 5, C("#4f7a40")); p.set(2, 4, C("#6f9c55")); p.set(3, 4, C("#8fbe6e"));
  p.set(35, 11, C("#4f7a40")); p.set(36, 10, C("#6f9c55"));
  p.set(10, 3, C("#4f7a40")); p.set(11, 2, C("#6f9c55"));
  return p;
}

export function buildBackground() {
  const rng = mulberry32(20261222);
  const p = new Px(W, H);

  /* 1. winter sky, gentle curved hills and meadow */
  p.rect(0, 0, W, H, C("#6c8a62"));
  // pale winter sky, fading softly toward the horizon
  // (the clouds are not painted here: they drift live over the sky at runtime)
  const skyStops = [
    [0, "#7fa1c0"], [10, "#8dafcb"], [20, "#a3bfd5"], [30, "#bccfdd"],
    [39, "#d5dce0"], [47, "#ead8cb"], [54, "#f2e3d1"],
  ];
  const skyCols = [];
  for (let y = 0; y < 58; y++) {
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
    skyCols.push(col);
  }

  // far gentle hills (soft blue haze)
  const hill1 = (x) => 50 - (9.2 + Math.sin(x / 78 + 0.7) * 5.6 + Math.sin(x / 33 + 2.1) * 2.6);
  for (let x = 0; x < W; x++) {
    const top = Math.round(hill1(x));
    for (let y = top; y < 60; y++) {
      const d = y - top;
      let col = "#9bb4bd";
      if (d <= 1) col = "#c6d8dc";
      else if (d <= 3) col = "#b3c9cf";
      else if (d > 8) col = "#8eaab1";
      p.set(x, y, C(col));
    }
  }
  for (let x = 2; x < W - 2; x += 2) {
    const top = Math.round(hill1(x));
    const s = Math.sin(x * 0.31) + Math.sin(x * 0.13 + 2.0);
    if (s > 0.85) {
      p.set(x, top, C("#f2f8fb"));
      p.set(x + 1, top, C("#e5f1f7"));
    }
  }
  // near gentle hills (sage green close to the meadow tones)
  const hill2 = (x) => 60 - (7.4 + Math.sin(x / 104 + 3.1) * 5.0 + Math.sin(x / 46 + 0.4) * 2.2);
  for (let x = 0; x < W; x++) {
    const top = Math.round(hill2(x));
    for (let y = top; y < 66; y++) {
      const d = y - top;
      let col = "#839e7e";
      if (d <= 1) col = "#a6bfa0";
      else if (d <= 3) col = "#93ad8f";
      else if (d > 5) col = "#7c9a79";
      p.set(x, y, C(col));
    }
  }
  for (let x = 1; x < W - 2; x += 2) {
    const top = Math.round(hill2(x));
    const s = Math.sin(x * 0.23 + 0.8) + Math.sin(x * 0.11 + 1.7);
    if (s > 0.9) {
      p.set(x, top, C("#f4f9fc"));
      if (s > 1.25) p.set(x + 1, top, C("#e6f1f7"));
    }
  }
  // small distant pines on the near hill line
  for (const [px, size] of [[66, 5], [112, 4], [172, 6], [214, 4], [292, 5], [352, 4], [412, 6], [456, 4], [520, 5], [566, 4], [614, 5]]) {
    const base = Math.round(hill2(px)) + 1;
    for (let dy = 0; dy < size * 2; dy++) {
      const half = Math.floor(dy / 2);
      for (let dx = -half; dx <= half; dx++) p.set(px + dx, base - size + dy, C(dy % 4 === 0 ? "#6b8572" : "#7b9480"));
    }
    p.set(px, base - size, C("#eef6fb"));
    p.set(px - 1, base - size + 1, C("#e2eef5"));
    p.set(px, base - size + 1, C("#f7fbfd"));
  }

  // meadow (kept as it was)
  const patchCols = ["#76956a", "#61805a", "#82a078", "#5a7754", "#729068", "#8aa37f"];
  for (let i = 0; i < 95; i++) {
    const x = rng() * W;
    const y = 58 + rng() * (H - 58);
    const rx = 22 + rng() * 52;
    const ry = 9 + rng() * 22;
    p.ellipse(x, y, rx, ry, C(patchCols[(rng() * patchCols.length) | 0], 46));
  }
  for (let y = 64; y < 150; y += 5) {
    p.rect(0, y, W, 5, C("#dbe3b0", Math.max(0, Math.round(12 - (y - 64) / 6))));
  }
  grassBlades(p, rng, 10200, 0, 62, W, H); // Runde 25: mehr kleine Grashalme auf der ganzen Wiese
  for (let i = 0; i < 240; i++) {
    const x = Math.round(rng() * W);
    const y = Math.round(66 + rng() * (H - 86));
    if (rng() < 0.55) {
      p.set(x, y, C("#5c7a54"));
      p.set(x + 1, y, C("#7c9a6c"));
      p.set(x, y - 1, C("#9bb38a"));
    } else {
      p.set(x, y, C(rng() < 0.5 ? "#b3c79a" : "#4f6d49"));
    }
  }
  // the grass blends softly into the hills at the horizon
  for (let x = 0; x < W; x++) {
    p.set(x, 60, C("#7f9977", 110));
    p.set(x, 61, C("#7c9774", 70));
    p.set(x, 62, C("#799469", 45));
  }

  /* 2. trees + bushes (snow) – uneven, wild tree line */
  p.rect(0, 66, 18, H - 66, C("#5c7757", 70));
  p.rect(622, 66, 18, H - 66, C("#5c7757", 70));
  const sortedTrees = TREES.slice().sort((a, b) => a[1] - b[1]);
  for (const [cx, baseY, rad] of sortedTrees) {
    const spr = makeSnowTree(rad, cx * 31 + Math.round(rad * 10));
    p.ellipse(cx + 4, baseY - 3, rad * 0.8, 3.0, C("#1f321d", 58));
    p.blit(spr, cx - Math.round(spr.w / 2), baseY - spr.h);
  }
  const sortedBushes = BUSHES.slice().sort((a, b) => a[1] - b[1]);
  for (const [cx, baseY, rad] of sortedBushes) {
    const spr = makeSnowBush(rad, cx * 17 + 5);
    p.ellipse(cx + 3, baseY - 2, rad * 0.85, 2.2, C("#1f321d", 55));
    p.blit(spr, cx - Math.round(spr.w / 2), baseY - spr.h + 1);
  }
  // soft snow remnants at the tree and bush feet and along the horizon
  for (const [sx, sy, srx, sry] of [
    [54, 63, 9, 2.2], [118, 64, 7, 2], [176, 63, 10, 2.2], [244, 64, 7, 1.8],
    [344, 63, 9, 2], [424, 64, 8, 2], [488, 64, 10, 2.2], [556, 63, 7, 2], [604, 64, 8, 2],
    [30, 70, 8, 2.2], [612, 71, 7, 2], [82, 90, 6, 1.8], [566, 90, 6, 1.8],
  ]) {
    p.ellipse(sx, sy, srx, sry, C("#c9dce8", 150));
    p.ellipse(sx - 1, sy - 0.6, srx * 0.72, sry * 0.62, C("#eef5f9", 210));
    p.ellipse(sx - srx * 0.25, sy - 0.8, srx * 0.34, sry * 0.34, C("#ffffff", 225));
  }

  // soft cold mist along the tree line blends the trees into the hills and meadow
  for (let x = 0; x < W; x++) {
    for (let y = 53; y <= 68; y++) {
      const k = Math.sin(((y - 53) / 15) * Math.PI);
      const a = Math.round(k * 20);
      if (a > 0) p.set(x, y, C("#e9f2f5", a));
    }
  }

  /* 3. back + side fences and their soft ground shadow */
  p.rect(26, 81, 590, 4, C("#26391f", 45));
  p.rect(40, 70, 4, 274, C("#26391f", 35));
  p.rect(596, 70, 4, 274, C("#26391f", 35));
  /* 3a. Runde 13/16: Die Zaunlücke am linken Tor bleibt; der Erdweg davor und dahinter wird
     seit Runde 16 zur Laufzeit gezeichnet und wandert mit dem Hofweg. */
  p.blit(drawFenceLayer("back"), 0, 0);

  /* 4. Runde 16: Wege, Hof- und Schuppenfläche, Schatten und Kontaktflächen werden
     zur Laufzeit gezeichnet (pixel-preview.js), damit sie mit den Gebäuden wandern.
     Die Wiese bleibt hier frei von festen Wegen und festen Gebäudeflecken. */

  /* 7. flowers, clover, stones, mushrooms */
  const mixA = ["#efe6d2", "#e6c76a", "#d79bb5", "#efe6d2", "#e6c76a"];
  const mixB = ["#cc6e58", "#e6c76a", "#efe6d2", "#cc6e58", "#d79bb5", "#9d8cc4"];
  const mixC = ["#e6c76a", "#efe6d2", "#8fa9cf", "#e6c76a", "#d79bb5"];
  flowerPatch(p, 78, 150, 24, 15, 12, mixC, rng);
  flowerPatch(p, 152, 170, 22, 9, 10, mixB, rng);
  flowerPatch(p, 206, 100, 20, 9, 9, mixA, rng);
  flowerPatch(p, 62, 112, 18, 9, 8, mixB, rng);
  flowerPatch(p, 528, 106, 28, 10, 12, mixC, rng);
  flowerPatch(p, 578, 148, 12, 12, 8, mixA, rng);
  flowerPatch(p, 514, 166, 18, 8, 7, mixB, rng);
  flowerPatch(p, 66, 300, 26, 14, 14, mixA, rng);
  flowerPatch(p, 146, 328, 28, 9, 12, mixC, rng);
  flowerPatch(p, 585, 290, 17, 24, 12, mixB, rng);
  flowerPatch(p, 538, 334, 30, 7, 10, mixA, rng);
  flowerPatch(p, 202, 270, 14, 9, 6, mixB, rng);
  flowerPatch(p, 266, 334, 20, 7, 7, mixC, rng);
  flowerPatch(p, 470, 318, 26, 9, 10, mixC, rng);
  flowerPatch(p, 408, 296, 13, 8, 6, mixA, rng);
  flowerPatch(p, 344, 252, 11, 8, 5, mixB, rng);
  flowerPatch(p, 76, 216, 18, 9, 8, mixC, rng);
  flowerPatch(p, 176, 214, 18, 8, 8, mixA, rng);
  flowerPatch(p, 566, 224, 15, 10, 8, mixA, rng);
  for (const [x, y, c] of [
    [250, 208, "#e2694f"], [392, 234, "#f2cf5b"], [54, 182, "#e79ec1"], [588, 184, "#8fb4e6"],
    [468, 266, "#f6f0e2"], [130, 240, "#f2cf5b"], [510, 246, "#e79ec1"], [352, 302, "#f6f0e2"],
  ]) {
    flower(p, x, y, c, rng, true);
  }
  cloverPatch(p, 110, 196, 24, 9, 12, rng);
  cloverPatch(p, 236, 246, 22, 9, 11, rng);
  cloverPatch(p, 430, 256, 24, 9, 11, rng);
  cloverPatch(p, 556, 262, 20, 10, 10, rng);
  cloverPatch(p, 498, 132, 18, 8, 8, rng);
  cloverPatch(p, 150, 130, 20, 8, 9, rng);
  for (const [x, y, big] of [
    [244, 214, 1], [132, 284, 0], [496, 208, 1], [374, 272, 0],
    [82, 268, 0], [566, 302, 0], [212, 184, 0], [462, 238, 0],
  ]) {
    if (big) {
      p.ellipse(x, y, 3.4, 2.2, C("#a8a090"));
      p.ellipse(x - 0.6, y - 0.6, 2.2, 1.2, C("#c4bcab"));
      p.set(x + 1, y + 2, C("#6f695c"));
    } else {
      p.ellipse(x, y, 2.4, 1.6, C("#9b9585"));
      p.set(x - 1, y - 1, C("#bdb6a6"));
      p.set(x, y + 1, C("#666153"));
    }
  }
  for (const [x, y] of [[60, 234], [586, 162], [446, 308]]) {
    p.rect(x, y, 1, 2, C("#efe4cd"));
    p.rect(x - 2, y - 2, 5, 2, C("#c9705a"));
    p.rect(x - 1, y - 3, 3, 1, C("#d98a70"));
    p.set(x - 1, y - 2, C("#f7e9d2"));
    p.set(x + 1, y - 2, C("#f7e9d2"));
  }

  /* 7b. Runde 15: die zwei Schlammpfützen werden live gezeichnet (puddle.png), damit sie ab und zu wandern */

  /* 7c. Runde 20: Laternen sind verschiebbare Props – keine festen abgelaufenen Stellen mehr im Hintergrund */

  /* 8. butterflies */
  butterfly(p, 150, 100, "#fff7e0", "#f2cf5b");
  butterfly(p, 552, 126, "#a8d4f2", "#e3f1fb");
  butterfly(p, 100, 250, "#fff7e0", "#e79ec1");
  butterfly(p, 300, 318, "#f6d98a", "#e8a04f");
  butterfly(p, 506, 286, "#fff7e0", "#b7a3e0");
      butterfly(p, 592, 206, "#fff7e0", "#f2cf5b");

  // sky mask: only untouched sky pixels, so moving clouds stay behind hills, trees and fence
  const skyMask = new Px(W, H);
  for (let y = 0; y < 58; y++) {
    const sc = skyCols[y];
    for (let x = 0; x < W; x++) {
      const i = (y * W + x) * 4;
      if (p.d[i + 3] === 255 && p.d[i] === sc[0] && p.d[i + 1] === sc[1] && p.d[i + 2] === sc[2]) skyMask.set(x, y, C("#ffffff", 255));
    }
  }
  skyMaskPx = skyMask;
  return p;
}

export function buildFrontLayer(bg) {
  const rng = mulberry32(77123);
  const p = new Px(W, H);
  // Runde 32: Schattenstreifen ganz unten hinter dem Zaun (der Zaun steht jetzt direkt am Bildrand)
  p.rect(2, 356, 634, 4, C("#1f301a", 46));
  p.blit(drawFenceLayer("front"), 0, 0);
  // Runde 32: Das alte Pfeil-Schild „STADT“ ist entfernt – die Schilder „Zur Stadt“ / „Zur Mine“
  // erscheinen nur beim Drüberfahren über die Ausgänge (pixel-preview.js).
  // foreground grass (nur noch der schmale Streifen unter dem Zaun)
  grassBlades(p, rng, 420, 0, 356, W, H, (x, y) => x > 290 && x < 350);
  for (let i = 0; i < 20; i++) {
    const x = 14 + rng() * (W - 28);
    if (x > 290 && x < 350) continue;
    const y = 357 + rng() * 2;
    p.set(x, y, C("#93ba68"));
    p.set(x, y - 2, C("#a6ca79"));
    p.set(x + 1, y - 1, C("#6f9a4d"));
    p.set(x + 2, y - 3, C("#86b05c"));
  }
  for (const [x, y] of [[292, 358], [348, 359]]) {
    p.ellipse(x, y, 3, 1.6, C("#9b9585"));
    p.set(x - 1, y - 1, C("#c4bcab"));
    p.set(x + 1, y + 1, C("#6f695c"));
  }
  return p;
}

function makeShadowSprite() {
  const p = new Px(112, 34);
  p.ellipse(56, 17, 54, 14, C("#12200d", 46));
  p.ellipse(56, 17, 43, 10.5, C("#12200d", 64));
  p.ellipse(56, 17, 30, 7.2, C("#12200d", 58));
  return p;
}

/* ============================================================
   Runde 9: Außenstellen – Steinbruch, Erzsteinbruch, Holzfällerlager
   ============================================================ */

const RES_ICON = 14;

function makeResIcon(kind) {
  const p = new Px(RES_ICON, RES_ICON);
  const s = (x, y, hex) => p.set(x, y, C(hex));
  const e = (cx, cy, rx, ry, hex) => p.ellipse(cx, cy, rx, ry, C(hex));
  const r = (x, y, w, h, hex) => p.rect(x, y, w, h, C(hex));
  if (kind === "stein") {
    // grey boulder with a light top and a cold shadow side
    e(7, 9.0, 5.6, 4.0, "#3b3f45");
    e(7, 8.8, 5.2, 3.6, "#8a9198");
    e(5.8, 7.5, 3.4, 2.2, "#aeb5bb");
    e(5.0, 6.8, 1.8, 1.1, "#d3d9dd");
    e(9.3, 10.2, 2.6, 1.5, "#6d747b");
    s(4.4, 6.2, "#f0f5f7");
    s(8.2, 8.4, "#7a8188");
    s(6.0, 9.8, "#5f666d");
    s(10.6, 8.0, "#99a0a6");
    s(7.0, 5.4, "#e4eaee");
  } else if (kind === "holz") {
    // two stacked logs with rings on the cut ends
    const log = (x, y, len, th) => {
      r(x, y, len, th, "#7a5434");
      r(x, y, len, 1, "#a67a4e");
      r(x, y + th - 1, len, 1, "#593a22");
      e(x + len - 0.5, y + th / 2 - 0.5, 2.4, th / 2, "#4f3520");
      e(x + len - 0.6, y + th / 2 - 0.5, 1.8, th / 2 - 0.6, "#e2c188");
      e(x + len - 0.6, y + th / 2 - 0.5, 0.9, th / 4 - 0.2, "#c49a60");
      s(x + 2, y + 2, "#8f6740");
      s(x + 5, y + 2, "#8f6740");
    };
    log(2, 7, 10, 5);
    log(3, 2, 10, 5);
    // snow dust on the top log
    s(4, 1, "#ffffff");
    s(5, 1, "#eef6fb");
    s(6, 1, "#eef6fb");
    s(8, 1, "#ffffff");
  } else {
    // Runde 13: dark ore rock with metallic grains – gold, silver and a copper fleck
    e(7, 9.0, 5.6, 4.0, "#24212b");
    e(7, 8.8, 5.2, 3.6, "#5d5669");
    e(6.0, 7.6, 3.0, 2.0, "#7c748c");
    e(9.4, 10.2, 2.4, 1.4, "#484254");
    const blob = (cx, cy, rx, ry, hi, mid, dark) => {
      e(cx, cy, rx, ry, dark);
      e(cx - 0.3, cy - 0.3, rx - 0.6, ry - 0.6, mid);
      s(Math.round(cx - rx * 0.35), Math.round(cy - ry * 0.35), hi);
    };
    blob(5.6, 8.6, 2.6, 2.2, "#fff0b0", "#f0c14a", "#8f5c1c");
    blob(9.0, 7.4, 2.0, 1.7, "#ffffff", "#c3d1de", "#5f7388");
    blob(8.6, 10.8, 1.7, 1.4, "#ffd2a4", "#dd8f55", "#7a3f1c");
    s(4.0, 7.0, "#ffffff");
    s(8.4, 6.2, "#ffffff");
  }
  p.outline(C("#2a1e15"));
  return p;
}

/* ============================================================
   Runde 10: Edelsteine & zwei kleine Hasen (Random Encounter)
   ============================================================ */

const GEMS = [
  { id: "rubin", name: "Rubin", main: "#e0574d", light: "#f48a80", dark: "#9e2f38", hi: "#ffe1dc" },
  { id: "saphir", name: "Saphir", main: "#4f86d9", light: "#86b4f2", dark: "#2c4f9c", hi: "#e2efff" },
  { id: "smaragd", name: "Smaragd", main: "#3fb26b", light: "#7ddb9b", dark: "#1f7048", hi: "#e0fbea" },
  { id: "bernstein", name: "Bernstein", main: "#f0a72e", light: "#ffd070", dark: "#a8651a", hi: "#fff4d6" },
  { id: "amethyst", name: "Amethyst", main: "#996fd8", light: "#c5a5f2", dark: "#5e3d9c", hi: "#f1e6ff" },
  { id: "diamant", name: "Diamant", main: "#8fdfe8", light: "#c9f6fa", dark: "#4f9fb0", hi: "#ffffff" },
];

function makeGemIcon(g) {
  const p = new Px(14, 14);
  // faceted gem: wide crown on top, pointed pavilion at the bottom
  const rows = [
    [4, 9], [3, 10], [2, 11], [1, 12], [1, 12], [2, 11], [3, 10], [4, 9], [5, 8], [6, 7],
  ];
  rows.forEach(([a, b], r) => {
    const y = r + 2;
    const w = b - a + 1;
    for (let x = a; x <= b; x++) {
      const rel = (x - a) / Math.max(1, w - 1);
      let col = rel < 0.34 ? g.light : rel > 0.7 ? g.dark : g.main;
      if (r === 0) col = g.light;
      else if (r === 1) col = rel < 0.5 ? g.hi : rel < 0.8 ? g.light : g.main;
      else if (r === 2) col = rel < 0.22 ? g.hi : col;
      else if (r >= 7) col = rel < 0.35 ? g.main : g.dark;
      if (r === 9) col = g.dark;
      p.set(x, y, C(col));
    }
  });
  // bright table line and a little sparkle
  p.rect(4, 5, 5, 1, C(g.hi));
  p.set(5, 4, C("#ffffff"));
  p.set(6, 4, C("#ffffff"));
  for (let r = 4; r <= 8; r++) {
    const [a, b] = rows[r];
    p.set(Math.round(a + (b - a) * 0.62), r + 2, C(r > 6 ? g.dark : g.main));
  }
  p.outline(C("#2a1e15"));
  return p;
}

// two little visiting hares, drawn right (16 x 16): 0 sit, 1 ear twitch, 2 crouch, 3 leap
function makeHare(colorIdx, frame) {
  const p = new Px(16, 16);
  const pal = colorIdx === 0
    ? { fur: "#b9855c", light: "#dcae82", belly: "#f6ead6", inner: "#e8a7a3", tail: "#fff8ee" }
    : { fur: "#9aa2b0", light: "#c6ccd7", belly: "#f3f5f8", inner: "#ecb4b6", tail: "#ffffff" };
  const dark = "#2a2028";
  const e = (cx, cy, rx, ry, hex) => p.ellipse(cx, cy, rx, ry, C(hex));
  const l = (x0, y0, x1, y1, hex, th = 1.6) => p.line(x0, y0, x1, y1, C(hex), th);
  const s = (x, y, hex) => p.set(x, y, C(hex));
  if (frame === 3) {
    // leap: body stretched out, ears swept back, legs reaching
    e(7.0, 8.2, 4.3, 2.2, pal.fur);
    e(4.5, 8.7, 2.1, 2.0, pal.fur);
    e(8.2, 9.0, 2.0, 1.4, pal.belly);
    e(2.3, 7.0, 1.4, 1.3, pal.tail);
    l(3.4, 9.0, 1.2, 11.0, pal.fur, 1.7);
    l(9.8, 8.9, 12.8, 10.2, pal.fur, 1.7);
    l(9.2, 9.4, 11.6, 11.0, pal.light, 1.4);
    e(11.0, 6.8, 2.4, 2.1, pal.fur);
    e(12.2, 7.4, 1.3, 1.0, pal.light);
    l(10.4, 5.4, 7.9, 2.0, pal.fur, 1.6);
    l(11.5, 5.7, 9.4, 2.6, pal.fur, 1.6);
    l(10.3, 4.6, 8.6, 2.4, pal.inner, 0.8);
    s(11.2, 6.4, dark);
  } else if (frame === 2) {
    // crouch: ready to jump or just landing
    e(6.9, 10.2, 3.9, 2.3, pal.fur);
    e(5.0, 10.8, 2.3, 1.8, pal.fur);
    e(9.0, 10.7, 2.0, 1.3, pal.belly);
    e(2.4, 9.8, 1.4, 1.3, pal.tail);
    e(10.2, 8.0, 2.3, 2.0, pal.fur);
    e(11.4, 8.6, 1.3, 1.0, pal.light);
    l(9.6, 6.6, 7.6, 2.6, pal.fur, 1.6);
    l(11.0, 6.8, 9.6, 3.0, pal.fur, 1.6);
    l(9.7, 5.8, 8.4, 3.2, pal.inner, 0.8);
    e(11.2, 11.0, 1.3, 1.4, pal.light);
    s(10.4, 7.6, dark);
  } else {
    // sitting (frame 0) or ear twitch (frame 1)
    e(6.4, 8.8, 3.4, 3.1, pal.fur);
    e(5.1, 10.3, 2.4, 2.2, pal.fur);
    e(4.7, 10.9, 1.6, 1.4, pal.light);
    e(8.7, 9.9, 2.0, 1.9, pal.belly);
    e(9.6, 11.7, 1.2, 1.8, pal.fur);
    e(9.4, 5.9, 2.4, 2.2, pal.fur);
    e(10.6, 6.8, 1.4, 1.1, pal.light);
    e(2.6, 9.0, 1.4, 1.3, pal.tail);
    if (frame === 1) {
      l(8.5, 4.6, 8.2, 0.9, pal.fur, 1.6);
      l(8.4, 3.6, 8.3, 1.5, pal.inner, 0.8);
      l(10.0, 4.6, 11.1, 1.7, pal.fur, 1.6);
      l(10.3, 3.8, 10.8, 2.2, pal.inner, 0.8);
    } else {
      l(8.4, 4.6, 7.8, 0.8, pal.fur, 1.6);
      l(8.3, 3.6, 8.0, 1.4, pal.inner, 0.8);
      l(10.0, 4.6, 10.4, 1.3, pal.fur, 1.6);
      l(10.2, 3.6, 10.3, 2.0, pal.inner, 0.8);
    }
    s(9.6, 5.5, dark);
    e(11.6, 6.9, 0.6, 0.5, pal.inner);
  }
  p.outline(C("#2e241a"));
  return p;
}

function buildHareSheet() {
  const frames = [];
  for (let c = 0; c < 2; c++) for (let f = 0; f < 4; f++) frames.push(makeHare(c, f));
  const sheet = new Px(16 * frames.length, 16);
  frames.forEach((fr, i) => sheet.blit(fr, i * 16, 0));
  return sheet;
}

function makeChoppingBlock() {
  const p = new Px(42, 18);
  const r = (x, y, w, h, hex) => p.rect(x, y, w, h, C(hex));
  const s = (x, y, hex) => p.set(x, y, C(hex));
  const e = (cx, cy, rx, ry, hex) => p.ellipse(cx, cy, rx, ry, C(hex));
  // bark body with grooves, wider at the roots
  r(3, 6, 36, 9, "#7b5434");
  r(3, 6, 36, 2, "#946843");
  r(3, 13, 36, 2, "#5c3e26");
  for (const gx of [7, 12, 17, 23, 28, 33, 37]) {
    r(gx, 7, 1, 7, "#68462c");
    s(gx + 1, 10, "#a67a50");
  }
  e(5, 15, 4, 2.2, "#5c3e26");
  e(37, 15, 4, 2.2, "#5c3e26");
  e(21, 15.4, 14, 1.6, "#4f3520");
  // cut top with rings
  e(21, 5.4, 19, 3.8, "#3f2c1c");
  e(21, 5.2, 18.2, 3.1, "#d8b888");
  e(21, 5.2, 13.4, 2.3, "#e8cfa1");
  e(21, 5.2, 8.6, 1.5, "#d8b888");
  e(21, 5.2, 4.4, 0.8, "#e8cfa1");
  s(21, 5, "#b98f5f");
  s(11, 4, "#f2dfb8");
  s(12, 4, "#f2dfb8");
  // snow dusting on the left rim
  s(4, 4, "#eef6fb");
  s(5, 3, "#ffffff");
  s(6, 3, "#eef6fb");
  s(7, 4, "#eef6fb");
  p.outline(OUTLINE);
  return p;
}

function makeWorkLog() {
  const p = new Px(28, 10);
  const r = (x, y, w, h, hex) => p.rect(x, y, w, h, C(hex));
  const s = (x, y, hex) => p.set(x, y, C(hex));
  const e = (cx, cy, rx, ry, hex) => p.ellipse(cx, cy, rx, ry, C(hex));
  // bark body
  r(2, 2, 22, 6, "#8a603a");
  r(2, 2, 22, 1, "#b08556");
  r(2, 7, 22, 1, "#5f4128");
  for (const gx of [5, 9, 14, 18]) {
    r(gx, 3, 2, 1, "#6d4a2c");
    s(gx + 1, 5, "#9c7044");
  }
  // branch stub
  s(11, 1, "#6d4a2c");
  s(12, 1, "#8a603a");
  // cut end with rings
  e(24, 5, 2.8, 3.4, "#4f3520");
  e(24, 4.8, 2.2, 2.7, "#e2c188");
  e(24, 4.8, 1.2, 1.5, "#c49a60");
  s(23, 4, "#f2dfb8");
  // light snow line on top
  s(4, 2, "#eef6fb");
  s(5, 1, "#ffffff");
  s(6, 1, "#eef6fb");
  s(15, 1, "#eef6fb");
  s(16, 1, "#ffffff");
  p.outline(OUTLINE);
  return p;
}

// Runde 13: snowy fir with a real pointed tip (top tier starts as a single pixel, tiers widen downward)
function makePineSnow(h, seed) {
  const rng = mulberry32(seed);
  const w = Math.round(h * 0.70) + 8;
  const trunkH = Math.max(3, Math.round(h * 0.16));
  const p = new Px(w, h + trunkH + 2);
  const cx = Math.floor(w / 2);
  // trunk below the lowest tier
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
      // top tier grows from a point; lower tiers start tucked under the tier above (fir skirt)
      const half = k === 0 ? Math.round(maxHalf * tt) : Math.round(maxHalf * (0.42 + 0.58 * tt));
      for (let dx = -half; dx <= half; dx++) {
        let col = dx < -half * 0.3 ? "#6f9d7c" : dx > half * 0.4 ? "#3f6a4f" : "#558569";
        if (tt < 0.5 && dx <= half * 0.6) col = dx < -half * 0.05 ? "#ffffff" : tt < 0.26 ? "#eef6fb" : "#cfe1ec";
        if (rng() < 0.05 && tt > 0.5) col = "#3a6349";
        p.set(cx + dx, y, C(col));
      }
    }
  }
  // crisp snow tip
  p.set(cx, 0, C("#ffffff"));
  p.set(cx, 1, C("#ffffff"));
  p.outline(C("#25372f"));
  return p;
}

// ore palettes: gold (pyrite), silver (galena / iron) and copper grains in dark rock
const ORE_GOLD = { hi: "#fff0b0", light: "#f8d87a", main: "#f0c14a", dark: "#a86f22", deep: "#6b4517" };
const ORE_SILVER = { hi: "#ffffff", light: "#e2ebf2", main: "#c3d1de", dark: "#6f8499", deep: "#3f5063" };
const ORE_COPPER = { hi: "#ffd2a4", light: "#f0b07c", main: "#dd8f55", dark: "#8d4b22", deep: "#5a2e14" };

// chunky metallic ore grain embedded in a rock face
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

// ore vein: dark fissure with chunky metallic grains along it, from (x0, y0) to (x1, y1)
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
        // dither the outermost pixels so the edge is not a hard line
        if (Math.abs(y - cy) > half - 1 && ((x * 7 + y * 13 + seed) & 3) === 0) continue;
        p.set(x, y, Array.isArray(col) ? C(col[0], col[1]) : C(col));
      }
    }
  }
}

// angular rock in 2.5D pixel style: quantised facets lit from upper left, seams, snow cap, optional ore grains
function drawBoulder(p, cx, cy, rx, ry, pal, opt = {}) {
  const ore = opt.ore === true;
  const snow = opt.snow !== false;
  const seed = opt.seed || 1;
  const rng = mulberry32(seed * 7919 + 13);
  // contact shadow on the ground
  p.ellipse(cx + rx * 0.12, cy + ry - 0.6, rx + 3.2, Math.max(2.4, ry * 0.28), C("#1e2a1d", 78));
  const inside = (x, y) => {
    const nx = (x - cx) / rx, ny = (y - cy) / ry;
    if (Math.abs(nx) >= 1 || Math.abs(ny) >= 1) return false;
    // block with rounded corners, a wide crown and different left/right slopes so no two rocks look alike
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
      // flat facets: lit top plane, front face and a shadowed right side plane (light from upper left)
      const topLine = -0.24 + 0.36 * nx + 0.1 * Math.sin(seed * 1.7 + nx * 2.2);
      const sideLine = 0.3 + 0.26 * ny + 0.06 * Math.sin(seed + ny * 3);
      let col;
      if (ny < topLine) {
        col = nx < -0.1 + 0.12 * Math.sin(seed) ? pal.hi : pal.light;
      } else if (nx > sideLine) {
        col = ny > 0.2 ? pal.dark : pal.mid;
      } else {
        col = ny > 0.44 ? pal.mid : pal.base;
        // chiselled horizontal step in the front face
        if (ny > 0.02 && ny < 0.12 && nx < 0.05) col = pal.light;
      }
      if (ny > 0.8) col = ny > 0.9 ? pal.deep : pal.dark;
      p.set(x, y, C(col));
    }
  }
  // crisp facet borders: top edge of the front face and the corner to the shadow side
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
  // a crack and a few pits
  p.line(Math.round(cx - rx * 0.34), Math.round(cy + ry * 0.06), Math.round(cx + rx * 0.12), Math.round(cy + ry * 0.46), C(pal.deep, 170), 1);
  p.line(Math.round(cx - rx * 0.42), Math.round(cy + ry * 0.36), Math.round(cx - rx * 0.2), Math.round(cy + ry * 0.52), C(pal.dark), 1);
  for (let i = 0; i < 5; i++) {
    const px = Math.round(cx + (rng() - 0.6) * rx * 0.9);
    const py = Math.round(cy + (rng() - 0.25) * ry * 0.8);
    if (inside(px, py) && !edge(px, py)) p.set(px, py, C(i % 2 ? pal.dark : pal.mid));
  }
  if (snow) {
    // snow cap resting on the crown
    const cap = opt.cap === undefined ? 0.36 : opt.cap;
    for (let x = Math.floor(cx - rx); x <= Math.ceil(cx + rx); x++) {
      const nn = (x - cx) / rx;
      const line = cy - ry * (cap + 0.09 * Math.sin(x * 0.7 + seed) - 0.14 * nn * nn);
      for (let y = Math.floor(cy - ry); y <= Math.ceil(line); y++) {
        if (!inside(x, y) || edge(x, y)) continue;
        p.set(x, y, C(y <= line - 1.2 ? "#ffffff" : "#e9f3f9"));
      }
    }
  }
  if (ore) {
    const pals = [ORE_GOLD, ORE_GOLD, ORE_SILVER, ORE_COPPER];
    const spots = 5 + Math.floor(rng() * 2);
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


/* ============================================================
   Frame measure, manifest, sheet, static scene
   ============================================================ */

const AXIS_OVERRIDE = {
  peacock: { axisX: 28, shadowW: 28 },
  horse: { axisX: 29, shadowW: 34 },
  bat: { axisX: 23, shadowW: 16 },
};
// footprint radius (scene pixels) for soft separation between animals
const RADII = {
  cow: 15, cat: 10, dog: 12, chicken: 7, sheep: 12, pig: 13,
  alpaca: 10, peacock: 12, horse: 16, mosscow: 16, goat: 11, tiger: 17,
  fox: 11, wolf: 15, owl: 9, otter: 11, turtle: 12, bat: 8,
};
// Runde 12: Tiere, die im Gehege starten (der Hof ist auf zehn Tiere begrenzt)
const PEN_START = []; // Runde 39: Start ohne Tiere – jedes Tier wird im Tierladen gekauft

function measureFrames(frames, baseFrames = frames) {
  let footY = 0;
  for (const fr of frames) {
    for (let y = 0; y < fr.h; y++) {
      for (let x = 0; x < fr.w; x++) if (fr.opaque(x, y)) footY = Math.max(footY, y);
    }
  }
  let x0 = 1e9, x1 = -1e9;
  for (const fr of baseFrames) {
    for (let y = Math.max(0, footY - 1); y <= footY; y++) {
      for (let x = 0; x < fr.w; x++) {
        if (fr.opaque(x, y)) {
          x0 = Math.min(x0, x);
          x1 = Math.max(x1, x);
        }
      }
    }
  }
  return { footY, axisX: (x0 + x1 + 1) / 2, shadowW: Math.max(14, x1 - x0 + 6) };
}

// how far the opaque pixels of a sprite reach left and right of its ground axis
function measureExtents(frames, axisX) {
  let minX = 1e9, maxX = -1e9;
  for (const fr of frames) {
    for (let y = 0; y < fr.h; y++) {
      for (let x = 0; x < fr.w; x++) {
        if (!fr.opaque(x, y)) continue;
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
      }
    }
  }
  return { left: Math.max(4, Math.round(axisX - minX)), right: Math.max(4, Math.round(maxX + 1 - axisX)) };
}

const START = {
  cow: { x: 146, y: 300, dir: 1, mode: "walk", speed: 16 },
  cat: { x: 196, y: 192, dir: -1, mode: "walk", speed: 24 },
  dog: { x: 446, y: 244, dir: -1, mode: "walk", speed: 26 },
  chicken: { x: 394, y: 184, dir: 1, mode: "idle", speed: 22 },
  sheep: { x: 118, y: 240, dir: 1, mode: "idle", speed: 14 },
  pig: { x: 534, y: 300, dir: -1, mode: "walk", speed: 17 },
  alpaca: { x: 506, y: 204, dir: -1, mode: "idle", speed: 20 },
  peacock: { x: 444, y: 318, dir: 1, mode: "idle", speed: 18 },
  mosscow: { x: 218, y: 318, dir: 1, mode: "walk", speed: 13 },
  goat: { x: 560, y: 264, dir: -1, mode: "idle", speed: 18 },
  horse: { x: 336, y: 262, dir: -1, mode: "walk", speed: 30 },
  tiger: { x: 398, y: 226, dir: -1, mode: "idle", speed: 22 },
  fox: { x: 248, y: 276, dir: 1, mode: "walk", speed: 26 },
  wolf: { x: 322, y: 306, dir: -1, mode: "idle", speed: 22 },
  owl: { x: 288, y: 206, dir: 1, mode: "idle", speed: 18 },
  otter: { x: 430, y: 286, dir: 1, mode: "walk", speed: 24 },
  turtle: { x: 470, y: 322, dir: -1, mode: "idle", speed: 10 },
  bat: { x: 360, y: 198, dir: 1, mode: "idle", speed: 20 },
};
// which frame the static picture uses (index inside the 8-frame strip)
const STATIC_FRAME = { peacock: 2 }; // peacock opens its fan on idle frame 2
const DEFAULT_STATIC_FRAME = 4; // walk frame 0

function drawSoftShadow(p, x, y, w) {
  const sh = Math.max(6, Math.round(w * 0.3));
  p.ellipse(x, y, w / 2, sh / 2, C("#1c2c17", 58));
  p.ellipse(x, y, w * 0.32, sh * 0.3, C("#1c2c17", 54));
}

function buildStatic(bg, front, anims, metas) {
  const p = new Px(W, H);
  p.blit(bg, 0, 0);
  // Pfützen und der Briefkasten gehören ins feste Vorschaubild (Runde 24: Wanted-Schild entfernt)
  PUDDLES.forEach((pd, i) => p.blit(makePuddle(), pd.x - 19, pd.y - 7, i === 1));
  p.blit(makeMailbox(), 367, 260);
  const house = makeHouse(2), shed = makeShed(), trough = makeTrough(), lantern = makeLantern();
  // Runde 25: dünne, helle Schatten fürs feste Bild – passend zu den Tierschatten
  paintSilhouetteShadow(p, house, 247, 44, 9, -3, () => true, 18, "#12200d");
  paintSilhouetteShadow(p, house, 247, 44, 16, -6, () => true, 28, "#12200d");
  p.ellipse(322, 164.5, 56, 3.4, C("#12200d", 40));
  p.ellipse(322, 164.5, 36, 2.0, C("#12200d", 52));
  paintSilhouetteShadow(p, shed, 414, 100, 7, -2, () => true, 18, "#12200d");
  paintSilhouetteShadow(p, shed, 414, 100, 12, -4, () => true, 26, "#12200d");
  p.ellipse(448, 163, 31, 3.0, C("#12200d", 40));
  p.ellipse(448, 163, 20, 1.8, C("#12200d", 52));
  p.ellipse(438, 180, 17, 2.0, C("#12200d", 40));
  p.ellipse(438, 180, 11, 1.3, C("#12200d", 50));
  // Runde 43: dezenter Kontaktschatten unter dem Gehege (wie Haus/Scheune)
  p.ellipse(549, 179.5, 40, 3.2, C("#12200d", 38));
  p.ellipse(549, 179.5, 28, 2.0, C("#12200d", 46));
  const order = Object.keys(START).filter((id) => !PEN_START.includes(id)).map((id) => ({ id, ...START[id] }));
  const items = order.map((o) => ({ y: o.y, o }));
  for (const pr of [
    { img: house, x: 247, y: 44, baseY: 166 },
    { img: shed, x: 413, y: 100, baseY: 164 },
    { img: trough, x: 416, y: 161, baseY: 181 },
    { img: makePenBack(), x: PEN.x, y: PEN.y, baseY: PEN.backY },
    { img: makePenFront(), x: PEN.x, y: PEN.y, baseY: PEN.baseY - 0.01 },
    ...LANTERNS.map((L) => ({ img: lantern, x: L.x - 11, y: L.y - 48, baseY: L.y })),
  ]) {
    items.push({ y: pr.baseY - 0.01, pr });
  }
  items.sort((a, b) => a.y - b.y);
  for (const it of items) {
    if (it.pr) {
      p.blit(it.pr.img, it.pr.x, it.pr.y);
      continue;
    }
    const o = it.o;
    const meta = metas[o.id];
    const fr = anims[o.id][STATIC_FRAME[o.id] ?? DEFAULT_STATIC_FRAME];
    drawSoftShadow(p, Math.round(o.x) + 2, Math.round(o.y) - 2, meta.shadowW);
    p.blit(fr, Math.round(o.x - meta.axisX), Math.round(o.y - meta.footY), o.dir < 0);
  }
  p.blit(front, 0, 0);
  return p;
}

function buildSheet(anims) {
  const pad = 8;
  const gap = 8;
  const rowGap = 8;
  const rows = ANIMALS.map((a) => anims[a.id]);
  const rowWidths = rows.map((frames) => frames.reduce((s, fr) => s + fr.w + gap, pad) + gap);
  const sheetW = Math.max(...rowWidths) + pad;
  const rowH = Math.max(...rows.map((fr) => fr[0].h)) + rowGap;
  const sheetH = ANIMALS.length * rowH + pad;
  const sheet = new Px(sheetW, sheetH);
  sheet.rect(0, 0, sheetW, sheetH, C("#f3ecd9"));
  rows.forEach((frames, ri) => {
    const y0 = pad + ri * rowH;
    sheet.rect(4, y0 - 3, sheetW - 8, (frames[0].h + 6), C(ri % 2 ? "#f8f2e4" : "#fdf9ee"));
    let x = pad;
    frames.forEach((fr, fi) => {
      if (fi === 4) x += 8; // gap between idle and walk
      sheet.ellipse(x + fr.w / 2, y0 + fr.h - 4, Math.min(fr.w * 0.42, 26), 2.6, C("#1f301a", 52));
      sheet.blit(fr, x, y0 + (frames[0].h - fr.h));
      x += fr.w + gap;
    });
  });
  return sheet.scaled(2);
}

/* ============================================================
   Preview HTML
   ============================================================ */

/* ============================================================
   Runde 11: Stadt Moosstadt – Hotspots, Katalog, Icons
   ============================================================ */

// Runde 42: Stadt-Hotspots aus der Szenen-Geometrie (tools/pixel-city.mjs).
// Kurze Namen nur beim Hover, keine Untertitel, kein Tauschstand mehr.
const CITY_HOTSPOT_NAMES = [
  ["townhall", "Rathaus"],
  ["arena", "Arena"],
  ["shop", "Laden"],
  ["saddler", "Ausstatter"],
  ["eggs", "Eierladen"],
  ["tiere", "Tierladen"],
  ["dungeon", "Dungeon"],
];
const CITY_HOTSPOTS = CITY_HOTSPOT_NAMES.map(([id, name]) => ({
  id, name, x: CITY_SCENE.hotspots[id].x, y: CITY_SCENE.hotspots[id].y, w: CITY_SCENE.hotspots[id].w, h: CITY_SCENE.hotspots[id].h,
}));
const CITY_SKINS = [
  { id: "silberpfote", animal: "cat", name: "Silberpfote", desc: "Eisig silbernes Fell für die Katze.", price: 1, tint: "#a8d8ff", alpha: 0.42 },
  { id: "goldpfote", animal: "dog", name: "Goldpfote", desc: "Goldenes Fell für den Hund.", price: 1, tint: "#ffc94a", alpha: 0.48 },
  { id: "nordlicht", animal: "horse", name: "Nordlicht", desc: "Türkis schimmerndes Fell für das Pferd.", price: 1, tint: "#4fd6d0", alpha: 0.5 },
  // Runde 39: neue Skins – nur mit Edelsteinen kaufbar
  { id: "moosfell", animal: "cow", name: "Moosfell", desc: "Waldgrünes Fell für die Bergkuh.", price: 2, tint: "#7fb069", alpha: 0.45 },
  { id: "schneehuhn", animal: "chicken", name: "Schneehuhn", desc: "Winterweißes Gefieder für das Huhn.", price: 2, tint: "#e8f4ff", alpha: 0.55 },
  { id: "abendrot", animal: "sheep", name: "Abendrot", desc: "Warmes Rot für das Schaf.", price: 2, tint: "#ff9d7a", alpha: 0.45 },
  { id: "gluecksschwein", animal: "pig", name: "Glücksschwein", desc: "Rosa Glitzerfell für das Schwein.", price: 2, tint: "#ffb6d9", alpha: 0.45 },
  { id: "regenbogen", animal: "alpaca", name: "Regenbogen", desc: "Violett schimmernde Wolle für das Alpaka.", price: 3, tint: "#b28dff", alpha: 0.5 },
  { id: "schneetiger", animal: "tiger", name: "Schneetiger", desc: "Eisblaues Fell für den Goldtiger.", price: 3, tint: "#bfe8ff", alpha: 0.5 },
  { id: "goldpfau", animal: "peacock", name: "Goldpfau", desc: "Goldenes Gefieder für den Pfau.", price: 3, tint: "#ffd76a", alpha: 0.45 },
  { id: "kupferziege", animal: "goat", name: "Kupferziege", desc: "Kupferfarbenes Fell für die Ziege.", price: 2, tint: "#e0a060", alpha: 0.45 },
  { id: "nachtmoos", animal: "mosscow", name: "Nachtmoos", desc: "Dunkelblaues Fell für das Moosrind.", price: 3, tint: "#6a7fb8", alpha: 0.5 },
];
// Runde 37: Universelle Ausstattung beim Ausstatter (Vorbild: Pokémon-Musical).
// Jedes Tier kann jeden Artikel tragen, höchstens vier gleichzeitig, frei platziert.
// Jeder Artikel hat Vor- und Nachteile: { id, name, desc, style, home, price, fx } + Sprite-Lage.
const EQUIP_SPRITES = buildEquipmentSprites();
const CITY_GEAR = EQUIPMENT_ITEMS.map((item) => {
  const spr = EQUIP_SPRITES[item.id];
  return { ...item, sx: 0, sy: 0, w: spr.w, h: spr.h, icon: `equip-${item.id}.png` };
});
const EQUIP_SHEET = (() => {
  const pad = 1, maxW = 160;
  let x = pad, y = pad, rowH = 0;
  for (const item of CITY_GEAR) {
    if (x + item.w + pad > maxW) { x = pad; y += rowH + pad; rowH = 0; }
    item.sx = x; item.sy = y;
    x += item.w + pad;
    rowH = Math.max(rowH, item.h);
  }
  const sheet = new Px(maxW, y + rowH + pad);
  for (const item of CITY_GEAR) sheet.blit(EQUIP_SPRITES[item.id], item.sx, item.sy);
  return sheet;
})();


const CITY_EGGS = [
  { id: "winter", name: "Winter-Ei", desc: "Eisblau gesprenkelt – ein Frost-Ei für deinen Korb.", price: 1, base: "#e6f3fa", light: "#ffffff", shade: "#b9d8ea", spot: "#8fc4e6", icon: "icon-egg-winter.png" },
  { id: "glueck", name: "Glücks-Ei", desc: "Goldgelb gesprenkelt – soll Glück bringen.", price: 1, base: "#ffe6a2", light: "#fff6d6", shade: "#e6bd62", spot: "#d98f2e", icon: "icon-egg-glueck.png" },
  { id: "wunder", name: "Wunder-Ei", desc: "Violett schimmernd – das teuerste Ei im Laden.", price: 2, base: "#f0d4ee", light: "#fdf0fb", shade: "#cfa6cd", spot: "#a96fd0", icon: "icon-egg-wunder.png" },
];

function makeEggIcon(e) {
  const p = new Px(16, 16);
  const cx = 8, cy = 9;
  const mask = p.ellipseMask(cx, cy, 4.9, 6.4);
  const rng = mulberry32(e.id.length * 977 + e.price * 31);
  for (let y = 0; y < 16; y++) {
    for (let x = 0; x < 16; x++) {
      if (!mask[y * 16 + x]) continue;
      let col = e.base;
      if (x < cx - 1 && y < cy + 1) col = e.light;
      if (x > cx + 1 && y > cy - 1) col = e.shade;
      p.set(x, y, C(col));
    }
  }
  for (const [sx, sy] of [[6, 6], [9, 8], [7, 11], [10, 5], [5, 9]]) {
    if (mask[sy * 16 + sx] && rng() < 0.85) p.set(sx, sy, C(e.spot));
  }
  p.set(6, 5, C("#ffffff"));
  p.outline(C("#3a2a1c"));
  return p;
}

// Runde 31: einfaches Hasensymbol fürs HUD – ein kleiner Hase, ohne Herz und Sanduhr
function makeHareHintIcon() {
  const p = new Px(24, 16);
  const fur = "#d9b98a", furLo = "#b08a5c", furHi = "#f4e2bf", rim = "#3a2a1c", pink = "#e8a3ad";
  // two long ears
  p.ellipse(8.5, 5.0, 1.7, 4.4, C(fur));
  p.ellipse(8.5, 5.3, 0.7, 2.6, C(pink));
  p.ellipse(13.2, 4.8, 1.7, 4.4, C(fur));
  p.ellipse(13.2, 5.1, 0.7, 2.6, C(pink));
  // head and cheeks
  p.ellipse(11.0, 10.6, 6.0, 4.8, C(fur));
  p.ellipse(9.2, 8.9, 3.0, 1.7, C(furHi));
  p.ellipse(13.8, 12.5, 2.6, 1.8, C(furLo));
  // eyes, nose and little paws
  p.set(8, 9, C(rim)); p.set(8, 10, C(rim));
  p.set(14, 9, C(rim)); p.set(14, 10, C(rim));
  p.set(10, 12, C("#d9737f")); p.set(11, 12, C("#d9737f")); p.set(11, 13, C(rim));
  p.rect(6, 14, 4, 1, C(furLo));
  p.rect(13, 14, 4, 1, C(furLo));
  p.outline(C(rim));
  return p;
}


function makePurseIcon() {
  const p = new Px(16, 16);
  // gem peeking out of the pouch
  p.rect(6, 2, 5, 4, C("#7fd3ff"));
  p.rect(7, 2, 2, 2, C("#e8f8ff"));
  p.set(10, 4, C("#3f8fd0"));
  // pouch body
  p.ellipse(8, 10, 5.2, 4.4, C("#8a5a38"));
  p.ellipse(7, 9, 3.4, 2.6, C("#b07a4e"));
  p.rect(4, 12, 8, 2, C("#6b452c"));
  // neck + golden tie
  p.rect(5, 5, 6, 2, C("#a56f45"));
  p.rect(4, 6, 8, 2, C("#e8c268"));
  p.set(4, 7, C("#b8903e")); p.set(11, 7, C("#b8903e"));
  p.outline(C("#3a2a1c"));
  return p;
}

function buildPreviewHtml() {
  return `<!doctype html>
<html lang="de">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
  <meta name="theme-color" content="#2f4a2e">
  <meta name="description" content="Mooswinkel – animierte Pixel-Art-Vorschau mit Ranch, zwölf Tieren, Lager, Brutkasten, Vögeln und Edelsteinen.">
  <title>Mooswinkel · Animierte Pixel-Art Vorschau</title>
  <link rel="stylesheet" href="pixel-preview.css">
  <script src="pixel-music.js" defer></script>
  <script src="pixel-progression.js" defer></script>
  <script src="pixel-preview.js" defer></script>
</head>
<body>
  <div class="rotate-gate" id="rotate-gate" role="status" aria-live="polite">
    <div class="rotate-gate__phone" aria-hidden="true"></div>
    <p class="rotate-gate__title">Bitte Handy quer halten</p>
    <p class="rotate-gate__text">Mooswinkel wird im Querformat gespielt. Dreh dein Handy, dann geht es weiter.</p>
  </div>
  <main class="page">
    <header class="hero">
      <p class="kicker">Animierte Pixel-Art Vorschau</p>
      <h1>Mooswinkel · Ranch-Hub</h1>
      <p class="lead">Hinter dem Hof liegen Himmel und sanfte Hügel, Schnee fällt dicht. Oben links siehst du, wie viel Platz im Lager noch frei ist, und darunter die Edelsteine. Neben den Edelsteinen zeigt ein kleiner Hase nur dann, wenn die Hasen gerade nicht auf dem Feld sind – ohne Zeitangabe. Durch das Tor unten kommst du zu den Rohstoffgebieten: Steinbruch, Holzfällerlager und Erzgrube; der Weg führt oben wieder zum Hof hinaus. Die zwei kleinen Hasen kommen aus einem Loch in der Wiese: Antippen lässt einen Edelstein zur Leiste fliegen, +1 pro Hase, zusammen +2. Beim Neuladen sind sie sofort da; danach gilt ein 15-Minuten-Takt mit zwei kurzen Test-Besuchen nach je einer Minute. Auf dem Hof leben höchstens zehn Tiere; die übrigen wohnen im geschlossenen Stallgehege rechts neben dem Schuppen. Das neueste Tier ist der Tiger – ein legendäres Tier; das Wolkenkamel ist durch eine gewöhnliche Ziege ersetzt. Am Weg steht ein kleiner Briefkasten, den du anklicken und mit Fahne und Post öffnen kannst. Links im Zaun steht ein zweites Tor: Ein Klick und der rote Truck fährt mit dir in die Stadt Moosstadt – mit Rathaus, Arena, Laden, Ausstatter und Eierladen. Bezahlt wird mit Gold vom Goldkonto (Stadtbank), das nur durch Wildpfad-Runs gefüllt wird. Edelsteine sind knapp: +1 pro Hase, ein paar von Run-Bossen (mehr durch Forschung und Pfad) und mit Pfau-Spezialität; du brauchst sie für Skins, Deko und die Abkürzung der Lager-Bauzeit. Im Rathaus erforschst du Beutekunde, Münzkunde und Glücksblick; im Haus-Menü baust du das Lager in Stufen bis 10 aus. Dazu kommen Tierladen und die Dungeon-Luke; der Tauschstand ist vorerst entfernt. Die Stadt ist neu gestaltet: Rathaus mit einer wehenden Fahne, Arena als offenes Kolosseum, Läden mit Tiefe, sichtbare Dungeon-Luke, weiße Hover-Umrandung und kurze Namen nur beim Drüberfahren, drei ansprechbare Stadtfiguren mit kleinem Dialog, ziehende Wolken und Hund, Katze und Maus mit wechselnden Streifzügen rund um den Gullydeckel. Rechts am Hof führt ein Tor auf einen Erdweg: Er bringt dich zur Brunnenwiese. Eine lange, flache Hauptstraße läuft an Bänken und Brunnen vorbei; oben rechts stürzt ein Bergbach vom Felsberg in den Brunnen, und nach einer Weile zeigen sich Fische (Angeln ist im Bau, ein Schild steht am Brunnen). Wegweiser im Skyrim-Stil nennen ihr Ziel nur beim Drüberfahren, links geht es zurück zum Hof. Frösche springen aus dem Brunnen und flüchten bei Klick zurück ins Wasser; Eichhörnchen klettern, Vögel picken, Blätter segeln vom großen Baum, Wolken ziehen. Oben und unten sind Wege noch gesperrt; rechts geht es weiter zur Wildfahrtlichtung. Dort führt ein flacher Weg von links durch die Abendlichtung: In der Mitte steht das Anschlagbrett (Klick öffnet das Menü „Tier wählen“), direkt rechts daneben das Schild „Run starten“, links am Weganfang geht es zurück zur Brunnenwiese. Die Tannen tragen Schneekappen, und am Lagerfeuer wartet genau ein Tier: dein Lieblingstier, das du im Rathaus einstellst. Alles als 2,5D-Szene wie Hof und Stadt. Der Wildpfad-Run besteht aus endlosen Wellen: Jede Welle hat fünf Kämpfe und endet mit einem Boss (jeder 5. Kampf ist ein Bosskampf); nach jedem Boss steigt das Gegner-Level. Vor dem Start wählst du einen Pfad (Dämmerpfad, Reifpfad, Dämmerglut, Frostnacht), den du mit jedem Boss-Sieg freischaltest. Nicht jeder Schlag trifft: Genauigkeit und Ausweichen entscheiden, und jedes Tier hat eigene Werte und eine passive Spezialität, die ab Tier-Level 3 und 6 stärker wird. Dein Tier sammelt Tier-XP bis Level 10; Ausrüstung, Forschung und der Pfad erhöhen die knappe Beute. In jedem Gebiet findest du eigene Kristalle (Beeren-, Erz-, Moos- und Eiskristall). Die Kämpfe laufen wie bei Shakes & Fidget ab: Das Tier greift vorn links an, der Gegner steht rechts, beide haben eine Lebensleiste, und jeder einzelne Schlag ist als Animation mit Schadenszahl zu sehen. Du startest mit Katze und Huhn, 0 Gold, 0 Edelsteinen und einem kleinen Lager (40 Plätze); der Brutkasten wird im Eierladen gekauft, und ein Huhn auf dem Hof beschleunigt ihn. Auf dem Hof lassen sich Haus, Scheune und Gehege frei verschieben – die Wege wandern mit. Gras wächst verstreut auf der Wiese und wird von den Tieren abgefressen, der Knopf „Futter geben“ hilft nach. Im Laden gibt es Deko, die in der Geschenkkiste unten links liegt. Jedes Tier sammelt bei der Arbeit einen eigenen Rohstoff; ein paar Kisten auf dem Hof sind das Lager. Im Eierladen gibt es den Brutkasten und Seiten zum Rüberblättern. Und ab und zu ziehen Vögel über den Himmel.</p>
      <p class="warn">Vorschau – noch nicht im Spiel eingebaut</p>
    </header>

    <section class="panel" aria-labelledby="hub-title">
      <div class="panel-head">
        <h2 id="hub-title">Der Hof – animiert</h2>
        <p>12 Tiere · höchstens 10 auf dem Hof, 2 im Stallgehege · Gebäude verschieben mit wandernden Wegen · Gras wächst &amp; wird abgefressen · Futter geben · Ausstatter mit 50 Artikeln für alle Tiere (Regenschirm, Sonnenbrille, Telefon, Rose, Umhänge, Hüte …), höchstens 4 pro Tier, frei platziert · Deko, Kiste &amp; Einlagern in der Scheune · Stadt Moosstadt mit Pflasterstraßen, Schnee-Frosting &amp; großer Skyline · Musik &amp; Atmosphäre (Marktplatz-Thema in 6 Varianten: 3 Hof, 3 Stadt, an/aus) · Wildpfad-Run (Endlos-Wellen, Boss als jeder 5. Kampf, Pfade mit Boss-Unlocks, Trefferchance, Tier-Level &amp; Spezialitäten, Kristalle, knappe Beute) · Forschung im Rathaus · Lagerstufen 1–10 im Haus-Menü · Brutkasten-Fenster mit Huhn-Bonus · Vögel (auch sitzend und als V-Schwarm) · Lager mit Tier-Produkten (1 pro Minute, 40–400 Plätze je Lagerstufe) · Rohstofflager für Stein, Holz &amp; Erz (bis 999.999, Vorrat 300 mit Regeneration) · Laden-Seiten &amp; Brutkasten · Deko bis an den Zaun · Layout-Werkstatt (Grafiken aufstellen, Stadt verschieben, Wege bauen, Layout speichern) · Einstellungen (Musik, Soundeffekte lauter/leiser, Hilfe &amp; Tipps zu Rohstoffgewinnung, Hof, Tieren, Stadt & Wildpfad) · scharfe Auflösung passend zum Gerät · Vollbild für 1920 × 1080</p>
      </div>
      <div class="stage" id="stage">
        <div class="stage__view" id="stage-view">
          <canvas id="ranch-canvas" width="1280" height="720" aria-label="Animierte Pixel-Art: Ranch-Hub mit zwölf Tieren – zehn auf dem Hof, zwei im geschlossenen Stallgehege –, Ressourcen, Edelsteinen und Hasensymbol oben links, einem Tor unten zu den Rohstoffgebieten (Steinbruch, Holzfällerlager, Erzgrube), einem linken Tor in die Stadt Moosstadt, Vögeln am Himmel, einem Briefkasten am Weg sowie zwei kleinen Hasen, die zu Besuch kommen. Tiere lassen sich mit Maus oder Finger verschieben."></canvas>
          <div class="hud" id="ranch-hud" role="group" aria-label="Stein, Holz, Erz, Kiste, Edelsteine und Hasen-Hinweis">
            <div class="hud__row hud__row--raw" id="hud-raw">
              <div class="hud__item hud__item--raw" data-res="stein" id="hud-stein" title="Stein: 0 · aktuell +0 pro Minute (kein Tier eingeteilt) · heute 0/300"><img src="assets/pixel/icon-stein.png" alt="" width="20" height="20"><b id="res-stein">0</b></div>
              <div class="hud__item hud__item--raw" data-res="holz" id="hud-holz" title="Holz: 0 · aktuell +0 pro Minute (kein Tier eingeteilt) · heute 0/300"><img src="assets/pixel/icon-holz.png" alt="" width="20" height="20"><b id="res-holz">0</b></div>
              <div class="hud__item hud__item--raw" data-res="erz" id="hud-erz" title="Erz: 0 · aktuell +0 pro Minute (kein Tier eingeteilt) · heute 0/300"><img src="assets/pixel/icon-erz.png" alt="" width="20" height="20"><b id="res-erz">0</b></div>
              <div class="hud__item hud__item--storage" data-res="lager" id="hud-storage" title="Lager (Tier-Produkte): 0 von 1440 belegt – 1440 frei"><img src="assets/pixel/icon-lager.png" alt="" width="20" height="20"><b id="res-lager">0/1440</b></div>
            </div>
            <div class="hud__row hud__row--gems">
              <div class="hud__item hud__item--gems" data-res="gems" id="hud-gems" title="Edelsteine: 0 – Sorten in der Sammlung: 0 von 6" aria-label="Edelsteine: 0"><img src="assets/pixel/icon-gem-rubin.png" alt="" width="20" height="20"><b id="res-gems">0</b></div>
              <div class="hud__item hud__item--gold" data-res="gold" id="hud-gold" title="Goldkonto (Stadtbank): 0 · Stufe 1" aria-label="Goldkonto: 0"><img src="assets/pixel/icon-gold.png" alt="" width="20" height="20"><b id="res-gold">0</b></div>
              <div class="hud__item hud__item--level" id="hud-level" title="Spielerstufe 1 – 0 XP" aria-label="Spielerstufe 1"><img class="hud__lv-ico" src="assets/pixel/ui-star.png" alt="" width="24" height="24"><b id="res-level">1</b></div>
              <div class="hud__hares" id="hud-hares" hidden title="Die Hasen sind gerade auf Cooldown – sie kommen bald wieder." aria-label="Die Hasen sind gerade auf Cooldown – sie kommen bald wieder."><img src="assets/pixel/icon-hares-hint.png" alt="" width="24" height="16"></div>
            </div>
          </div>
          <div class="area-ui" id="area-ui" hidden>
            <button class="site area-site area-exit" id="area-exit" type="button" style="--x:50%;--w:18%;--y:0%;--h:16%" aria-label="Zurück zum Hof – Weg nach oben">
              <span class="site__tag"><span class="site__title"><img class="ui-ico ui-ico--sm" src="assets/pixel/ui-house.png" alt="" width="24" height="24">Zurück zum Hof</span><span class="site__sub">Weg nach oben</span></span>
            </button>
            <button class="site area-site" id="site-quarry" data-site="quarry" type="button" style="--x:3.75%;--w:29.7%;--y:31.1%;--h:46.1%" aria-label="Steinbruch – Steine abbauen, Tiere zuweisen">
              <span class="site__tag"><span class="site__title"><img src="assets/pixel/icon-stein.png" alt="" width="20" height="20">Steinbruch</span><span class="site__sub" id="site-sub-quarry">Stein · 0/2 Tiere · Vorrat 300/300</span></span>
            </button>
            <button class="site area-site" id="site-wood" data-site="wood" type="button" style="--x:37.2%;--w:35%;--y:33.9%;--h:37.8%" aria-label="Holzfällerlager – Holz hacken, Tiere zuweisen">
              <span class="site__tag"><span class="site__title"><img src="assets/pixel/icon-holz.png" alt="" width="20" height="20">Holzfällerlager</span><span class="site__sub" id="site-sub-wood">Holz · 0/2 Tiere · Vorrat 300/300</span></span>
            </button>
            <button class="site area-site" id="site-ore" data-site="ore" type="button" style="--x:69.1%;--w:29.7%;--y:31.1%;--h:47.8%" aria-label="Erzgrube – Erz abbauen, Tiere zuweisen">
              <span class="site__tag"><span class="site__title"><img src="assets/pixel/icon-erz.png" alt="" width="20" height="20">Erzgrube</span><span class="site__sub" id="site-sub-ore">Erz · 0/2 Tiere · Vorrat 300/300</span></span>
            </button>
          </div>
          <div class="city-ui" id="city-ui" hidden>
            <button class="city-home" id="city-home" type="button" aria-label="Zurück zum Hof – mit dem Truck">
              <span class="site__tag"><span class="site__title"><img class="ui-ico ui-ico--sm" src="assets/pixel/ui-house.png" alt="" width="24" height="24">Zurück zum Hof</span></span>
            </button>
            ${CITY_HOTSPOTS.map((h) => `<button class="site city-site" id="city-${h.id}" data-city="${h.id}" type="button" style="--x:${((h.x / 640) * 100).toFixed(2)}%;--w:${((h.w / 640) * 100).toFixed(2)}%;--y:${((h.y / 360) * 100).toFixed(2)}%;--h:${((h.h / 360) * 100).toFixed(2)}%" aria-label="${h.name}">
              <span class="site__tag"><span class="site__title">${h.name}</span></span>
            </button>`).join("\n            ")}
          </div>
          <div id="npc-dialog" class="npc-dialog" hidden>
            <canvas id="npc-dialog-portrait" width="96" height="96" aria-hidden="true"></canvas>
            <div class="npc-dialog__body">
              <div class="npc-dialog__role" id="npc-dialog-role"></div>
              <div class="npc-dialog__name" id="npc-dialog-name"></div>
              <p class="npc-dialog__text" id="npc-dialog-text"></p>
              <div class="npc-dialog__quest" id="npc-dialog-quest" hidden></div>
              <button type="button" id="npc-dialog-ok" class="npc-dialog__ok">Bis später</button>
            </div>
            <button type="button" id="npc-dialog-close" class="npc-dialog__close" aria-label="Dialog schließen">×</button>
          </div>
          <div class="wild-ui meadow-ui" id="meadow-ui" hidden>
            <div class="wild-chips" aria-label="Brunnenwiese">
              <div class="wild-chip"><span>Brunnen</span><b id="meadow-fish">still</b></div>
              <div class="wild-chip"><span>Weg</span><b>Hauptstraße</b></div>
            </div>
            <button class="site wild-site" id="meadow-north" type="button" style="--x:31%;--w:12%;--y:28%;--h:24%" aria-label="Weg nach oben – Wegweiser, noch gesperrt, das Gebiet kommt später">
              <span class="site__tag"><span class="site__title">Weg nach oben</span><span class="site__sub">noch gesperrt · kommt später</span></span>
            </button>
            <button class="site wild-site" id="meadow-south" type="button" style="--x:42%;--w:10%;--y:77%;--h:23%" aria-label="Weg nach unten – Wegweiser, noch gesperrt, das Gebiet kommt später">
              <span class="site__tag"><span class="site__title">Weg nach unten</span><span class="site__sub">noch gesperrt · kommt später</span></span>
            </button>
            <button class="site wild-site" id="meadow-west" type="button" style="--x:0%;--w:19%;--y:66%;--h:27%" aria-label="Zum Hof – Wegweiser links, zurück zum Hof">
              <span class="site__tag"><span class="site__title">Zum Hof</span><span class="site__sub">Wegweiser links</span></span>
            </button>
            <button class="site wild-site" id="meadow-east" type="button" style="--x:80%;--w:20%;--y:63%;--h:28%" aria-label="Zur Wildfahrtlichtung – Wegweiser rechts">
              <span class="site__tag"><span class="site__title">Zur Wildfahrtlichtung</span><span class="site__sub">Wegweiser rechts</span></span>
            </button>
            <p class="wild-tip" id="meadow-tip" role="status"></p>
            <div class="wild-petbar" id="meadow-info">
              <b>Brunnenwiese</b><span>Hauptstraße · links zurück zum Hof, rechts zur Wildfahrtlichtung · oben und unten entstehen später neue Gebiete. Der Text der Wegweiser erscheint beim Drüberfahren.</span>
              <span class="wild-petbar__special" id="meadow-fish-note">Nach einer Weile zeigen sich Fische im Brunnen. Setz dich ans Wasser und angle.</span>
            </div>
            <button class="meadow-fish-btn" id="meadow-fish-btn" type="button" title="Am Brunnen angeln" aria-label="Am Brunnen angeln">
              <img class="ui-ico ui-ico--sm" src="assets/pixel/ui-paw.png" alt="" width="24" height="24">
              <span id="meadow-fish-label">Angeln</span>
            </button>
          </div>
          <div class="wild-ui" id="wild-ui" hidden>
            <div class="wild-chips" aria-label="Wildfahrtlichtung-Rekorde">
              <div class="wild-chip"><img class="ui-ico ui-ico--sm" src="assets/pixel/ui-star.png" alt="" width="24" height="24"><span>Ruhm</span><b id="wild-renown">0</b></div>
              <div class="wild-chip"><img class="ui-ico ui-ico--sm" src="assets/pixel/ui-run.png" alt="" width="24" height="24"><span>Beste Welle</span><b id="wild-round">–</b></div>
              <div class="wild-chip"><img class="ui-ico ui-ico--sm" src="assets/pixel/ui-skull.png" alt="" width="24" height="24"><span>Bosse</span><b id="wild-wins">0</b></div>
              <div class="wild-chip"><img class="ui-ico ui-ico--sm" src="assets/pixel/ui-compass.png" alt="" width="24" height="24"><span>Touren</span><b id="wild-tours">0</b></div>
              <div class="wild-chip"><img class="ui-ico ui-ico--sm" src="assets/pixel/ui-crystal.png" alt="" width="24" height="24"><span>Kristalle</span><b id="wild-crystals">0</b></div>
            </div>
            <button class="site wild-site" id="wild-pick" type="button" style="--x:36%;--w:21%;--y:58%;--h:28%" aria-label="Tier wählen – öffnet die Run-Vorbereitung mit deinen Tieren">
              <span class="site__tag"><span class="site__title"><img src="assets/pixel/icon-city-tiere.png" alt="" width="20" height="20">Tier wählen</span><span class="site__sub" id="wild-pick-sub">kein Tier frei</span></span>
            </button>
            <button class="site wild-site" id="wild-start" type="button" style="--x:58.5%;--w:15%;--y:64%;--h:25%" aria-label="Run vorbereiten – Pfad und Tier wählen, dann in die Wildnis">
              <span class="site__tag"><span class="site__title"><img src="assets/pixel/icon-city-arena.png" alt="" width="20" height="20">Run starten</span><span class="site__sub" id="wild-start-sub">Eintritt frei</span></span>
            </button>
            <button class="site wild-site" id="wild-home" type="button" style="--x:0%;--w:17%;--y:66%;--h:29%" aria-label="Zur Brunnenwiese – zurück auf dem Weg nach links">
              <span class="site__tag"><span class="site__title">Zur Brunnenwiese</span><span class="site__sub">Weg links</span></span>
            </button>
            <p class="wild-tip" id="wild-tip" role="status"></p>
            <div class="wild-petbar" id="wild-petbar"></div>
            <div class="wild-picker wild-picker--prep" id="wild-picker" hidden>
              <div class="wild-picker__head">
                <div><b>Run vorbereiten</b><span id="prep-note">Wähle Pfad und Tier.</span></div>
                <button type="button" class="wild-picker__close" id="prep-close" aria-label="Run-Vorbereitung schließen">×</button>
              </div>
              <div class="prep-sec">
                <h4 class="prep-h"><img class="ui-ico ui-ico--sm" src="assets/pixel/ui-compass.png" alt="" width="24" height="24">1 · Pfad wählen <small>Schwierigkeitsgrad – weitere Pfade schaltest du mit Boss-Siegen frei</small></h4>
                <div class="prep-paths" id="prep-paths"></div>
              </div>
              <div class="prep-sec">
                <h4 class="prep-h"><img class="ui-ico ui-ico--sm" src="assets/pixel/ui-paw.png" alt="" width="24" height="24">2 · Tier wählen <small>eigene Tiere, die nicht in einem Rohstoffgebiet arbeiten</small></h4>
                <div class="prep-animals" id="prep-animals"></div>
              </div>
              <div class="prep-sec">
                <h4 class="prep-h"><img class="ui-ico ui-ico--sm" src="assets/pixel/ui-skull.png" alt="" width="24" height="24">3 · Nächster Boss</h4>
                <div class="prep-boss" id="prep-boss"></div>
              </div>
              <div class="prep-foot">
                <span class="prep-foot__hint">Jeder 5. Kampf ist ein Boss. Nach jedem Boss steigt die Gegnerstufe. Eintritt frei – das Tier bleibt unverletzt.</span>
                <button type="button" class="run-btn run-btn--go prep-start" id="prep-start">Run starten</button>
              </div>
            </div>
          </div>
          <div class="travel" id="travel" hidden aria-live="polite">
            <p class="travel__kicker">Mit dem Truck</p>
            <p class="travel__title" id="travel-title">Unterwegs nach Moosstadt …</p>
          </div>
          <div class="run-ui" id="run-ui" hidden>
            <div class="run-top">
              <div class="run-chip run-chip--time" title="Abendglocke"><img class="ui-ico ui-ico--sm" src="assets/pixel/ui-clock.png" alt="" width="24" height="24"><b id="run-time">4:00</b><span class="sr-only">Abendglocke</span></div>
              <div class="run-chip run-chip--area" title="Gebiet und Welle"><img class="ui-ico ui-ico--sm" src="assets/pixel/ui-compass.png" alt="" width="24" height="24"><span id="run-area">Welle 1 · Brombeerhain</span><b id="run-progress">Kampf 1/5</b></div>
              <div class="run-chip run-chip--bag" id="run-bag-chip" title="Beutel"><b id="run-bag">Beutel 0 · 0 Gold</b></div>
              <div class="run-chip run-chip--wish" title="Wunsch"><span class="sr-only">Wunsch</span><canvas id="run-wish" width="22" height="22" aria-hidden="true"></canvas></div>
              <button class="run-quit" id="run-quit" type="button" title="Run aufgeben – die Beute im Beutel wird gesichert"><img class="ui-ico ui-ico--sm" src="assets/pixel/ui-run.png" alt="" width="24" height="24"><span>Aufgeben</span></button>
            </div>
            <div class="run-turn" id="run-turn" hidden aria-live="polite"></div>
            <div class="run-hud-left" id="run-player">
              <div class="run-name-row"><b id="run-pet-name"></b><span id="run-pet-job"></span><span id="run-pet-level"></span></div>
              <p class="run-hud-line" id="run-pet-aim"></p>
              <div class="run-bar-row"><img class="ui-ico ui-ico--sm" src="assets/pixel/ui-health.png" alt="Leben" title="Leben" width="24" height="24"><div class="run-bar run-bar--hp"><i id="run-hp-fill"></i><span id="run-hp-text"></span></div></div>
              <div class="run-status-row"><img class="ui-ico ui-ico--sm" src="assets/pixel/ui-stamina.png" alt="Ausdauer" title="Ausdauer" width="24" height="24"><span id="run-stamina"></span><img class="ui-ico ui-ico--sm" src="assets/pixel/ui-ration.png" alt="Rationen" title="Rationen" width="24" height="24"><b id="run-rations">0</b></div>
              <div class="run-buttons"><button id="run-special" type="button" title="Spezialangriff"><img class="ui-ico ui-ico--sm" src="assets/pixel/ui-special.png" alt="" width="24" height="24"><span>Spezial</span></button><button id="run-ration" type="button" title="Eine Ration füttern"><img class="ui-ico ui-ico--sm" src="assets/pixel/ui-ration.png" alt="" width="24" height="24"><span>Füttern</span></button></div>
            </div>
            <div class="run-hud-right" id="run-enemy" hidden>
              <div class="run-enemy-name"><b id="run-enemy-name"></b><span id="run-enemy-level"></span><span id="run-enemy-tag"></span></div>
              <div class="run-bar-row"><img class="ui-ico ui-ico--sm" src="assets/pixel/ui-skull.png" alt="Gegner" title="Gegner" width="24" height="24"><div class="run-bar run-bar--enemy"><i id="run-enemy-fill"></i><span id="run-enemy-text"></span></div></div>
              <p class="run-hud-line run-hud-line--enemy" id="run-enemy-aim"></p>
              <p class="run-enemy-note" id="run-enemy-note"></p>
            </div>
            <div class="run-announce" id="run-announce" hidden aria-live="polite"><b id="run-announce-title"></b><span id="run-announce-sub"></span></div>
            <div class="run-toast" id="run-toast" role="status"></div>
            <div class="run-cards" id="run-cards" hidden>
              <div class="run-cards__head"><b>Begegnung am Wegesrand</b><span id="run-event-hint"></span></div>
              <div class="run-cards__row" id="run-cards-row"></div>
            </div>
            <div class="run-result" id="run-result" hidden>
              <div class="run-result__card">
                <p class="run-result__kicker">Wildpfad beendet</p>
                <h3 id="run-result-title"></h3>
                <p class="run-result__sub" id="run-result-sub"></p>
                <div class="run-result__grid" id="run-result-grid"></div>
                <div class="run-result__loot" id="run-result-loot"></div>
                <p class="run-result__record" id="run-result-record"></p>
                <div class="run-result__btns">
                  <button type="button" class="run-btn run-btn--go" id="run-again">Neuen Run vorbereiten</button>
                  <button type="button" class="run-btn" id="run-leave">Zurück zum Wildpfad</button>
                </div>
              </div>
            </div>
          </div>
        </div>
        <button class="stage__fs icon-btn" id="stage-fs" type="button" aria-label="Vollbild öffnen" aria-pressed="false" title="Vollbild"><img class="ui-ico" src="assets/pixel/ui-fullscreen.png" alt="" width="24" height="24" draggable="false"><span class="icon-btn__label stage__fs-label">Vollbild</span></button>
        <button class="stage__fs stage__feed icon-btn" id="feed-btn" type="button" aria-label="Futter geben – frisches Gras wächst und die Tiere kommen zum Fressen" title="Futter geben"><img class="ui-ico" src="assets/pixel/ui-feed.png" alt="" width="24" height="24" draggable="false"><span class="icon-btn__label">Futter</span></button>
        <button class="stage__fs stage__layout-btn icon-btn" id="layout-open" type="button" aria-label="Layout-Werkstatt öffnen – Grafik auswählen und aufstellen" title="Layout-Werkstatt"><img class="ui-ico" src="assets/pixel/ui-layout.png" alt="" width="24" height="24" draggable="false"><span class="icon-btn__label">Layout</span></button>
        <button class="stage__fs stage__settings-btn icon-btn" id="settings-open" type="button" aria-label="Einstellungen öffnen" aria-haspopup="dialog" aria-expanded="false" title="Einstellungen"><img class="ui-ico" src="assets/pixel/ui-settings.png" alt="" width="24" height="24" draggable="false"><span class="icon-btn__label">Einstellungen</span></button>
        <div class="layout-panel" id="layout-panel" hidden aria-label="Layout-Werkstatt">
          <div class="layout-panel__head">
            <div class="layout-panel__title"><b><img class="ui-ico ui-ico--sm" src="assets/pixel/ui-layout.png" alt="" width="24" height="24">Layout-Werkstatt</b><span class="tentative">provisorisch</span></div>
            <button class="layout-panel__close" id="layout-close" type="button" aria-label="Layout-Werkstatt schließen">×</button>
          </div>
          <div class="layout-tabs" role="tablist">
            <button class="layout-tab is-active" id="layout-tab-farm" type="button" data-layout-tab="farm"><img class="ui-ico ui-ico--sm" src="assets/pixel/ui-house.png" alt="" width="24" height="24">Hof</button>
            <button class="layout-tab" id="layout-tab-city" type="button" data-layout-tab="city"><img class="pix-ico" src="assets/pixel/icon-city-townhall.png" alt="" width="14" height="14">Stadt</button>
          </div>
          <div class="layout-panel__body">
            <div id="layout-farm-pane">
              <p class="layout-hint" id="layout-hint">Wähle eine Grafik aus der Liste und ziehe sie auf den Hof – oder klicke sie an und dann in den Hof.</p>
              <div class="layout-pick" id="layout-pick">
                <button class="layout-pick__btn" id="layout-pick-btn" type="button" aria-haspopup="listbox" aria-expanded="false"><img id="layout-pick-thumb" alt="" width="22" height="22" hidden><span id="layout-pick-label">Grafik oder Weg wählen …</span><span class="layout-pick__arrow" aria-hidden="true">▾</span></button>
                <div class="layout-pick__list" id="layout-pick-list" role="listbox" hidden></div>
              </div>
              <div class="layout-inline" id="layout-path-tools" hidden>
                <button class="layout-btn layout-btn--go" id="layout-path-done" type="button">Weg fertig</button>
                <button class="layout-btn" id="layout-path-cancel" type="button">Weg verwerfen</button>
              </div>
              <div class="layout-inline" id="layout-custom-tools" hidden>
                <span class="layout-count" id="layout-custom-count"></span>
                <button class="layout-btn" id="layout-path-del" type="button">Letzten Weg löschen</button>
              </div>
            </div>
            <div id="layout-city-pane" hidden>
              <p class="layout-hint" id="layout-city-hint">Ziehe die Stadt mit der Maus oder mit dem Regler nach links und rechts.</p>
              <div class="layout-shift">
                <button class="layout-btn" id="layout-city-left" type="button" aria-label="Stadt nach links schieben">◀</button>
                <input type="range" id="layout-city-range" min="-90" max="90" step="1" value="0" aria-label="Stadt verschieben">
                <button class="layout-btn" id="layout-city-right" type="button" aria-label="Stadt nach rechts schieben">▶</button>
              </div>
              <p class="layout-shift__val" id="layout-city-val">Verschiebung: 0</p>
              <div class="layout-inline">
                <button class="layout-btn" id="layout-city-go" type="button">Stadt öffnen</button>
                <button class="layout-btn" id="layout-city-reset" type="button">Stadt zurücksetzen</button>
              </div>
            </div>
            <div class="layout-sep"></div>
            <div class="layout-inline">
              <button class="layout-btn layout-btn--go" id="layout-save" type="button">Speichern</button>
              <button class="layout-btn" id="layout-reset" type="button">Alles zurücksetzen</button>
              <span class="layout-saved" id="layout-saved" role="status"></span>
            </div>
            <details class="layout-export" id="layout-export">
              <summary>Zum Weitergeben (JSON)</summary>
              <p class="layout-hint">Drücke „Kopieren“ und schicke den Text oder die Datei in den Chat. Dann baue ich dein Layout in die nächste Version fest ein.</p>
              <textarea id="layout-json" rows="4" readonly spellcheck="false" aria-label="Layout als JSON"></textarea>
              <div class="layout-inline">
                <button class="layout-btn" id="layout-copy" type="button">Kopieren</button>
                <button class="layout-btn" id="layout-download" type="button">Als Datei herunterladen</button>
                <button class="layout-btn" id="layout-import-btn" type="button">Datei laden</button>
                <input type="file" id="layout-import" accept=".json,application/json" hidden>
              </div>
            </details>
            <p class="layout-hint layout-hint--small">Alles wird automatisch in diesem Browser gespeichert. „Alles zurücksetzen“ stellt den Ausgangszustand wieder her.</p>
          </div>
        </div>
        <div class="settings-panel" id="settings-panel" hidden role="dialog" aria-label="Einstellungen">
          <div class="layout-panel__head">
            <div class="layout-panel__title"><img class="ui-ico ui-ico--sm" src="assets/pixel/ui-settings.png" alt="" width="24" height="24"><b id="settings-title">Einstellungen</b></div>
            <button class="layout-panel__close" id="settings-close" type="button" aria-label="Einstellungen schließen">×</button>
          </div>
          <div class="settings-tabs" role="tablist" aria-label="Einstellungen und Hilfe">
            <button class="settings-tab is-active" id="settings-tab-options" type="button" role="tab" aria-selected="true" aria-controls="settings-pane-options"><img class="ui-ico ui-ico--sm" src="assets/pixel/ui-settings.png" alt="" width="24" height="24">Einstellungen</button>
            <button class="settings-tab" id="settings-tab-help" type="button" role="tab" aria-selected="false" aria-controls="settings-pane-help"><img class="ui-ico ui-ico--sm" src="assets/pixel/ui-help.png" alt="" width="24" height="24">Hilfe &amp; Tipps</button>
          </div>
          <div class="layout-panel__body settings-panel__body" id="settings-pane-options" role="tabpanel" aria-labelledby="settings-tab-options">
            <label class="settings-slider">
              <span class="settings-slider__top"><b><img class="ui-ico ui-ico--sm" src="assets/pixel/ui-music.png" alt="" width="24" height="24">Musik</b><span id="settings-music-val">80 %</span></span>
              <input id="settings-music" type="range" min="0" max="100" step="1" value="80" aria-label="Musik-Lautstärke">
            </label>
            <label class="settings-slider">
              <span class="settings-slider__top"><b><img class="ui-ico ui-ico--sm" src="assets/pixel/ui-sound.png" alt="" width="24" height="24">Soundeffekte</b><span id="settings-sfx-val">80 %</span></span>
              <input id="settings-sfx" type="range" min="0" max="100" step="1" value="80" aria-label="Lautstärke der Soundeffekte">
            </label>
            <p class="layout-hint layout-hint--small">Wird in diesem Browser gespeichert. „Musik an/aus“ unter der Szene schaltet nur die Musik stumm. Tipps zum Spiel findest du im Reiter „Hilfe &amp; Tipps“.</p>
          </div>
          <div class="layout-panel__body settings-panel__body settings-help" id="settings-pane-help" role="tabpanel" aria-labelledby="settings-tab-help" hidden>
            <p class="layout-hint layout-hint--small">Kurze Tipps zu den wichtigsten Bereichen. Tippe auf einen Punkt, um mehr zu lesen.</p>
            <details class="help-topic" open>
              <summary>Rohstoffgewinnung</summary>
              <div class="help-topic__body">
                <p>Durch das Tor unten auf dem Hof kommst du zu den <b>Rohstoffgebieten</b>: <b>Steinbruch</b>, <b>Holzfällerlager</b> und <b>Erzgrube</b>. An jedem Ort arbeiten höchstens <b>zwei Tiere</b>.</p>
                <p>Ein Tier liefert 1 Rohstoff pro 20 Arbeitssekunden. Der passende Wert macht es schneller (0,6× bis 1,5×). Der Stern ★ markiert Tiere, deren bester Wert zum Ort passt. Die Ausbeute pro Minute steht bei jedem Platz im Arbeitsfenster.</p>
                <p>Jeder Ort hat einen <b>Vorrat von 300</b>: Bei 75, 150, 225 und 300 verbrauchten Einheiten verschwinden Bäume (bleiben als Stumpf), Steine oder Erzklumpen. Danach baut sich der Vorrat in 25-%-Schritten wieder auf – ein Schritt alle 3 Stunden, 12 Stunden bis voll.</p>
                <p>Stein, Holz und Erz liegen getrennt von den Tier-Produkten und können bis 999.999 wachsen. Du brauchst sie für Hausstufen, Lagerstufen und zum Bauen im Haus-Menü.</p>
                <details class="help-sub">
                  <summary>Steinbruch</summary>
                  <div class="help-topic__body"><p>Rohstoff: <b>Stein</b>. Wichtig ist die <b>Ausdauer</b>: Je höher sie ist, desto schneller schlagen die Tiere Steine aus dem Fels. Bei jedem Treffer fliegen Brocken.</p></div>
                </details>
                <details class="help-sub">
                  <summary>Holzfällerlager</summary>
                  <div class="help-topic__body"><p>Rohstoff: <b>Holz</b>. Wichtig ist <b>Angriff</b> (Kraft): Je höher der Wert, desto schneller wird der Stamm auf dem Hackklotz zerkleinert. Mit zwei Tieren legt eines den Stamm auf und das andere spaltet.</p></div>
                </details>
                <details class="help-sub">
                  <summary>Erzgrube</summary>
                  <div class="help-topic__body"><p>Rohstoff: <b>Erz</b>. Wichtig ist die <b>Geschwindigkeit</b>: Je höher sie ist, desto schneller werden die eckigen Erzbrocken aus dem Fels geschlagen.</p></div>
                </details>
              </div>
            </details>
            <details class="help-topic">
              <summary>Hof &amp; Haus</summary>
              <div class="help-topic__body">
                <p>Haus, Scheune und Gehege lassen sich verschieben – die Wege passen sich automatisch an.</p>
                <p>Im Haus-Menü (Klick aufs Haus) wechselst du die <b>Hausstufe</b>: schlichte Hütte, Mooswinkel-Haus oder vornehmes Landhaus (Stufe 3 mit Holz, Stein und Erz). Unter <b>Holen &amp; Bauen</b> baust du Futtertrog, Brutkasten und eine dritte Laterne. Gebautes verschwindet aus der Liste.</p>
                <p>Dort steht auch die <b>Lagerstufe</b> (1–10): Jede Stufe bringt 40 Plätze (bis 400). Der Ausbau kostet nur Holz, Stein und Erz, läuft in Echtzeit weiter – auch bei geschlossenem Spiel – und lässt sich mit Edelsteinen abkürzen (1 ◆ je angefangene 10 Minuten).</p>
                <p>Der <b>Brutkasten</b> hat ein eigenes Fenster: Klick auf den Kasten am Hof. Jedes geschlüpfte Ei bringt Erfahrung und eine kleine Ware (Feder, Ei oder Moos). Ein <b>Huhn auf dem Hof</b> (nicht an einer Rohstoffstation und nicht als Run-Tier unterwegs) verkürzt die Brutzeit – ab Tier-Level 3 und 6 stärker.</p>
              </div>
            </details>
            <details class="help-topic">
              <summary>Tiere &amp; Zuneigung</summary>
              <div class="help-topic__body">
                <p>Jedes Tier hat <b>Zuneigung in 10 Stufen</b>. Sie steigt nur durch Streicheln oder Füttern am Futtertrog – einmal alle 12 Stunden gibt es +1. Mehrmals streicheln macht glücklich, bringt aber keine Punkte. Nach 28 Einheiten (2 Wochen mit 2× täglich) ist die Maximalstufe erreicht.</p>
                <p>Jedes Tier sammelt im Wildpfad <b>Tier-XP</b> bis Level 10. Jede Stufe bringt bessere Werte (+Leben, Schaden, Genauigkeit, Ausweichen). Ab <b>Level 3 und 6</b> wird die passive <b>Spezialität</b> des Tieres stärker, z. B. Luchtaugen bei der Katze (präzise), Bruthenne beim Huhn (schnellerer Brutkasten), Mooshemd beim Moosrind (harte Treffer) oder Rüstungsbruch bei der Ziege. Im Tier-Fenster siehst du Level, XP-Balken und Spezialität.</p>
                <p>Im Brutkasten siehst du das brütende Ei hinter der Glaswand und im eigenen Brutkasten-Fenster. Im Stallgehege wohnen höchstens zwei Tiere.</p>
              </div>
            </details>
            <details class="help-topic">
              <summary>Stadt &amp; Wildpfad</summary>
              <div class="help-topic__body">
                <p>Gold für die Stadt gibt es nur in den Wildpfad-Runs. Edelsteine sind knapp: +1 pro Hase, ein paar von Run-Bossen (mehr durch Forschung und den Pfad) und mit Pfau-Spezialität. Du brauchst sie für Skins, Deko und die Abkürzung der Lager-Bauzeit.</p>
                <p>Im <b>Rathaus</b> (Fortschritt) erforschst du drei Linien: Beutekunde (+Chance auf +1 Beutestück), Münzkunde (+Gold aus Runs) und Glücksblick (+Boss-Edelsteine). Bezahlt wird mit Gold und Waren aus dem Lager.</p>
                <p>Links im Zaun fährt der Truck nach Moosstadt. Rechts führt der Weg zur Brunnenwiese und weiter zur Wildfahrtlichtung, wo du Tiere wählst und Runs startest.</p>
                <p>Auf der <b>Brunnenwiese</b> führt die lange Hauptstraße links zurück zum Hof und rechts zur Wildfahrtlichtung. Der Text der Wegweiser erscheint nur beim Drüberfahren oder Antippen. Am Brunnen hängt ein Schild: <b>Angeln ist im Bau</b>. Ein Klick auf einen Frosch erschreckt ihn – dann springt er zurück ins Wasser. Die Wege nach oben und unten sind noch gesperrt.</p>
                <p>Auf der <b>Wildfahrtlichtung</b> kommst du auf dem Weg von links an; der linke Pfosten führt zurück zur Brunnenwiese. In der Mitte steht das Anschlagbrett: Ein Klick öffnet das Menü <b>Tier wählen</b>. Direkt rechts daneben steht das Schild <b>Run starten</b>. Am Lagerfeuer wartet genau ein Tier – dein <b>Lieblingstier</b>, das du im Rathaus im Abschnitt „Lieblingstier“ einstellst. Ohne Auswahl kommt das Tier mit, das für den Run gewählt ist.</p>
                <p>Der <b>Wildpfad-Run</b> ist endlos: Eine Welle besteht aus 5 Kämpfen und endet mit einem <b>Boss</b> (jeder 5. Kampf ist ein Bosskampf). Nach jedem Boss steigt das Gegner-Level, und die nächste Welle beginnt in einem anderen Gebiet (Brombeerhain, Steinbruch-Klamm, Moosforst, Frostlichtung). Vor dem Start wählst du im Vorbereitungs-Fenster einen <b>Pfad</b>: <i>Dämmerpfad</i> (frei), <i>Reifpfad</i> (ab 1 Boss), <i>Dämmerglut</i> (ab 3 Bossen), <i>Frostnacht</i> (ab 6 Bossen) – höhere Pfade starten später im Gebiet, mit stärkeren Gegnern, mehr Gold, Beute und Edelsteinen.</p>
                <p><b>Trefferchance:</b> Nicht jeder Schlag trifft. Genauigkeit und Ausweichen von Tier und Gegner entscheiden; das Tempo beeinflusst die Genauigkeit (die Katze trifft präzise, ein Huhn ungenauer, ein Moosrind selten, aber hart). Vor jedem Kampf siehst du Trefferchance und Ausweichen. Jedes Tier hat eine passive <b>Spezialität</b> (drei Stufen ab Tier-Level 1, 3 und 6; Tier-XP gibt es in Kämpfen, Eliten und Bossen) und wird mit Ausrüstung und Forschung stärker.</p>
                <p><b>Beute:</b> Jedes Gebiet liefert nur seine eigenen Waren (Hain: Stock und Wolle; Klamm: Milch, Ziegenmilch, Fundstück; Forst: Feder, Moos, Feinwolle; Frost: Trüffel, Mähnenhaar, Goldhaar). Gold kommt vor allem aus Kämpfen und Bossen, Edelsteine nur von Bossen (plus Pfau-Spezialität). Was nicht ins Lager passt, verfällt. In jedem Gebiet findest du eigene <b>Kristalle</b> (Beeren-, Erz-, Moos- und Eiskristall). Kristalle, Bosse und die beste Welle stehen im Rathaus und an der Wildfahrtlichtung.</p>
              </div>
            </details>
          </div>
        </div>
      </div>
      <p class="stage-error" id="stage-error" hidden>Die Vorschau konnte nicht geladen werden. Bitte die Seite neu laden.</p>
      <div class="music-picker" id="music-picker" role="group" aria-label="Musik und Atmosphäre">
        <span class="music-picker__title"><img class="ui-ico ui-ico--sm" src="assets/pixel/ui-music.png" alt="" width="24" height="24">Musik</span>
        <div class="music-picker__group" data-area="farm"><span class="music-picker__area"><img class="ui-ico ui-ico--sm" src="assets/pixel/ui-house.png" alt="" width="24" height="24">Hof</span><span class="music-picker__tracks" id="music-tracks-farm"></span></div>
        <div class="music-picker__group" data-area="city"><span class="music-picker__area"><img class="pix-ico" src="assets/pixel/icon-city-townhall.png" alt="" width="14" height="14">Stadt</span><span class="music-picker__tracks" id="music-tracks-city"></span></div>
        <button class="music-picker__toggle" id="music-toggle" type="button" aria-pressed="true" title="Musik stumm schalten"><img class="ui-ico ui-ico--sm" src="assets/pixel/ui-music.png" alt="" width="24" height="24"><span class="music-picker__toggle-label">Musik an</span></button>
      </div>
      <ul class="legend" aria-label="Hinweise zur Vorschau">
        <li>12 Tiere – jedes einmal, davon ein legendärer Tiger</li>
        <li>Höchstens 10 Tiere auf dem Hof – der Rest wohnt im Stallgehege</li>
        <li>Stallgehege anklicken: Tiere zwischen Hof und Gehege tauschen – im Gehege laufen höchstens 2 Tiere (die stärksten, oder selbst auswählen)</li>
        <li>Gebäude verschieben: Haus, Scheune oder Gehege anklicken, ziehen, loslassen – die Wege wandern mit; ein Klick ohne Ziehen aufs Haus öffnet das Haus-Menü. Lager, Brutkasten, Briefkasten und die zwei Laternen lassen sich genauso verschieben</li>
        <li>Futter geben (Knopf oben rechts): frisches Gras wächst, bis zu 4 Tiere laufen hin und fressen es ab</li>
        <li>Mehr Gras: bis zu 22 Büschel, gleichmäßig über die ganze Wiese verteilt, wächst nach, wird abgefressen und wächst woanders neu</li>
        <li>Hasensymbol neben den Edelsteinen: ein kleiner Hase, der nur zu sehen ist, solange die Hasen nicht auf dem Feld sind – ohne Zeitangabe</li>
        <li>Schlammpfützen: unregelmäßiger Schlammrand, Wasserreflexe und feine Wellen; sie verschwinden nach 20–30 Sekunden sanft und tauchen woanders wieder auf – mindestens eine ist immer da</li>
        <li>Briefkasten am Weg: frei verschiebbar wie das Lager – anklicken öffnet den alten Kasten mit großer Zeitschrift, Fähnchen und lesbarer Post, ziehen stellt ihn woanders hin</li>
        <li>Himmel, Wolken und sanfte Hügel</li>
        <li>Schnee auf Dächern, Bäumen und Zaun</li>
        <li>Schatten fallen nach Nordosten; Haus und Scheune werfen dünne, weiche Schatten wie die Tiere</li>
        <li>Hover: einheitliche weiße Umrandung mit Schein um Tiere, Scheune, Haus, Lager, Brutkasten, Briefkasten und Gehege; beim Gehege wandert sie mit den Tieren mit, die über den Rand schauen</li>
        <li>Klick aufs Tier: Tier-Fenster mit Werten, Job und vier Ausrüstungsplätzen – Artikel aus dem Inventar aufs Tier ziehen (Platz selbst bestimmen), anlegen oder ablegen per Klick; höchstens 4 Artikel pro Tier, leere Felder zeigen ein graues Plus; gleiche Artikel dürfen auf mehreren Tieren liegen</li>
        <li>Ziehen: Tier gedrückt halten, verschieben &amp; loslassen – in der Luft hängt es, zappelt langsamer mit den Beinen und schaut erschrocken mit großen Augen; beim Loslassen fällt es sanft mit einem kleinen Hüpfer zu Boden, statt zu springen, und sobald es gelandet ist, schwebt eine halbe Sekunde lang ein kleines Herzchen nach oben</li>
        <li>Tier über dem Stallgehege loslassen: es wohnt jetzt im Stallgehege</li>
        <li>Deko-Kiste unten links: anklicken &amp; aufstellen; Deko auf dem Hof ziehen, über der Scheune loslassen = einlagern</li>
        <li>Deko ist fest: Tiere laufen um Schneemann, Heuballen, Vogelscheuche, Bank, Tannenkasten und Schlitten herum; Deko lässt sich nicht auf Tiere oder Layout-Bäume stellen</li>
        <li>Einstellungen (Knopf oben rechts oder im Haus): Musik und Soundeffekte getrennt lauter und leiser stellen (0–100 %); die Werte bleiben in diesem Browser gespeichert</li>
        <li>Klick auf die Scheune: Tier-Buch</li>
        <li>Klick aufs Haupthaus: Haus-Menü mit Spielername, Einstellungen, Platzhalter für den eigenen Charakter und Inventar der Tier-Ausrüstung</li>
        <li>Ruhe: Tiere verteilen sich, laufen weniger umher und schlafen länger mit ZZZ; wer im Schlaf angestupst wird, wacht auf</li>
        <li>Tiere finden ihren Weg um Haus, Scheune, Gehege, Laternen und Bäume herum</li>
        <li>Tier-Buch mit Seiten, Suche &amp; Steckbriefen</li>
        <li>Vollbild: Knopf oben rechts in der Szene</li>
        <li>Handy: Querformat, im Hochformat erscheint ein Dreh-Hinweis</li>
        <li>Laternen am Weg: Kreuzung &amp; Eingang leuchten warm</li>
        <li>Wolken ziehen über den Himmel &amp; werfen Schatten</li>
        <li>Kollision: Haus, Scheune, Trog, Gehege &amp; Laternen blockieren dort, wo sie gerade stehen</li>
        <li>Ressourcen oben links: Stein, Holz und Erz (drüberfahren zeigt den aktuellen Ertrag pro Minute), daneben die Kiste mit den belegten Plätzen im Lager für Tier-Produkte („Lager voll“, sobald sie voll ist) und darunter die Edelsteine; das Hasensymbol daneben zeigt beim Drüberfahren, dass die Hasen gerade auf Cooldown sind</li>
        <li>Lager (Kisten auf dem Hof): anklicken zeigt die Tier-Produkte (Milch, Wolle, Fundstücke …); Stein, Holz und Erz werden in den Rohstoffgebieten separat gelagert (je bis 999.999; Vorrat 300, der sich in 25-%-Schritten alle 3 Stunden regeneriert)</li>
        <li>Tiere sammeln beim Arbeiten ihr Produkt: Kuh Milch, Schwein Trüffel, Katze Fundstück, Hund Stock, Huhn Eier, Schaf Wolle, Alpaka Feinwolle, Pfau Feder, Pferd Mähnenhaar, Moosrind Moos, Tiger Goldhaar, Ziege Ziegenmilch – jetzt 1 pro Minute pro Tier; das Lager fasst je nach Lagerstufe 40 bis 400 Plätze (Ausbau im Haus-Menü, Stufe 1–10)</li>
        <li><strong>Runde 39 – Langzeitspielwert:</strong> Spielerstufe mit XP, Arena-Kämpfe mit Freischaltung nach Stufe (nur Ruhm, kein Gold, keine Edelsteine), Ruhm-Umtausch im Rathaus, Gold am Marktstand (freier Verkauf + Kundenaufträge, Eier als Ersatzware für ein Fünftel), Tierladen mit festen Goldpreisen für alle 12 Tiere, Dungeon-Luke mit 4 Bossen und 6 starken Beute-Items, 10 besondere Items insgesamt (4 im Laden ab Stufe, 6 nur im Dungeon), 12 Skins und 6 Deko-Stücke nur für Edelsteine, Hasen lassen ab Stufe 10 Dungeonschlüssel fallen (spätestens nach 20 Edelstein-Abgaben), Wildpfad-Run für 200 Gold, Start ohne Tiere mit 999.000 von allem, Debug-Knöpfe für Stufe und Schlüssel</li>
        <li><strong>Runde 40 – Gold nur aus Runs, Tauschstand ohne Gold:</strong> Der Marktstand ist jetzt ein Tauschstand: Tier-Produkte werden nur gegen andere Waren getauscht (Kundenaufträge und feste Tauschbörse), Ersatzware gibt ein Fünftel, Gold gibt es dort nicht. Auch Ruhm-Umtausch im Rathaus und Dungeon-Wiederholungssiege geben Waren statt Gold. Goldmünzen findest du nur in den Roguelite-Runs (Kämpfe, Elite, Boss, Ereignisse); der Eintritt ist frei. Die Münzen werden am Run-Ende auf das Goldkonto (Stadtbank) eingezahlt; Kontostand, alle Einzahlungen aus Runs und die letzten Einzahlungen stehen im Rathaus.</li>
        <li><strong>Runde 55 – Tier-Entdeckungen, neue Arten &amp; Kopfporträts:</strong> Sechs neue Tierarten erweitern den Hof auf 18 Tiere: Fuchs (erster abgeschlossener Wildpfad-Run), Wolf (erster Dungeon-Sieg), Eule (drei Gespräche beim Bürgermeister), Otter (erster Fang am Brunnen), Schildkröte (fünf Fänge am Brunnen) und Fledermaus (drei Dungeon-Siege). Jede Art hat eigene Werte, Rarity, eine Spezialattacke im Run, eine Spezialität (Stufe 1–3) und ein echtes Hof-Passiv für alle Runs: Fuchs +10 % Chance auf +1 Rohstoff beim Arbeiten, Wolf +8 % Schaden, Eule +10 % Tier-XP, Otter +1 Ware beim Angeln, Schildkröte −10 % erlittener Schaden, Fledermaus +5 % Ausweichen. Unentdeckte Arten sind im normalen Spiel unsichtbar (Tierladen, Tier-Buch, Pflege, Arbeit, Vorbereitung) – im Tier-Buch erscheinen sie als Schloss-Schatten, bis sie entdeckt sind. Neu ist das Angeln am Brunnen auf der Brunnenwiese: Angeln werfen, 2,4 s warten, Ware einsammeln (mit Otter-Bonus). Das Debug-Menü hat jetzt einen Playtest-Bereich: alle Tiere freischalten, jedes Tier einzeln ansehen, Playtest oder echte Funde zurücksetzen – getrennt vom Spielstand. Jedes der 18 Tiere hat ein eigenes 48×48-Kopfporträt (aus dem Idle-Bild pixelgenau vergrößert), sichtbar in Tier-Fenster, Tier-Buch-Übersicht, Steckbrief, Arbeit, Gehege, Futter und Playtest-Liste.
        </li>
        <li><strong>Runde 54 – Icon-First-Oberfläche:</strong> Die ganze Spiel-Oberfläche spricht jetzt über Symbole statt über lange Texte. Dafür gibt es eine eigene Symbolfamilie aus 28 gravierten Steinplatten (24×24, gemeinsame Kontur, Lichtkante oben links, Schattenkante unten rechts, warme Sandsteinfläche, dieselben Farbfamilien und dieselbe Lichtrichtung): Werte (Schwert = Angriff, Schild = Verteidigung, Herz = Leben, Flügelstiefel = Geschwindigkeit, Blitz = Ausdauer), Tätigkeiten (Hammer = Arbeiten, Mondsichel = Ruhen, Fahne = Mini-Lauf), Pfote, Ration, Funke, Grasbüschel (Futter), Vier Pfeile (Layout), Zahnrad, Vollbild-Ecken, Note, Lautsprecher, Buch (Hilfe), Haus, Tasche, Stern, Uhr, Lupe, Schloss, Info, Kompass, Schädel und Kristall. Werte in Tier-Fenster, Tier-Buch und Arbeitsfenster zeigen je Wert das eigene Symbol mit Balken und Zahl (Tooltip und Vorlesetext nennen den Namen); Ausrüstungs-Werte im Ausstatter stehen als Symbol mit +/−Zahl. Die HUD-Zeile oben links zeigt nur noch Symbole und Zahlen (Stein, Holz, Erz, Kiste als „0/1440“, Edelsteine, Gold, Stern mit Stufe); Namen und Erträge stehen im Tooltip. Die Knöpfe oben rechts in der Szene (Futter, Layout, Einstellungen, Vollbild) sind reine Symbolknöpfe mit Tooltip; auf Touch-Geräten erscheint zusätzlich das kurze Wort. Städte-Fenster tragen das Symbol ihres Ortes im Titel, Preise zeigen nur Münze/Edelstein und Zahl, die Stadtkasse zeigt Symbol-Chips. Im Haus-Menü werden Materialstand und Kosten als Rohstoff-Chips (Holz, Stein, Erz) dargestellt, Abschnitte tragen Symbole. Im Run zeigen Abendglocke (Uhr), Gebiet (Kompass), Beutel, Herz für Leben, Blitz für Ausdauer, Apfel für Rationen, Funke für Spezial und Fahne für Aufgeben ihre Symbole; die Vorbereitung führt mit Kompass, Pfote und Schädel durch die drei Schritte. Einstellungen, Layout-Werkstatt, Musik-Leiste, Tier-Buch (Lupe im Suchfeld), Wildpfad-Rekorde und Job-Knöpfe nutzen dieselbe Familie. Alle Tooltips, Beschriftungen für Vorleseprogramme und Funktionen bleiben erhalten.
        </li>
        <li><strong>Runde 53 – Stadt Moosstadt auf Hof-Niveau:</strong> Die Stadt ist optisch auf das Niveau des Hofs gehoben und das Straßennetz neu geordnet; Farben, Gebäude, Perspektive und Anordnung bleiben unverändert. Der Marktplatz ist jetzt ein zusammenhängender Platz mit Bogenpflaster und Graniteinfassung, vor der Arena liegt ein Klinkervorplatz (der Arena-Kämpfer steht darauf), die Sandsteinterrasse vor dem Rathaus hat diagonales Rautenpflaster mit Randsteinen, davor liegen Kopfsteinpflaster für Ross und Reiter und der Ausstatter-Hof. Die Ladengasse vor Arena und Laden ist eine klar begrenzte Klinkerstraße mit eigener Kante zum Platz, Straßenecke mit Bank und Laterne und einer Gasse zum Eierladen (mit Türschwelle); die Hauptstraße ist Kopfsteinpflaster mit Bürgersteig, Pollern, Gullydeckel und sauber eingefasster Parkbucht. Bordsteine, Schneepolster und Schneewehen liegen an den Straßenrändern, an Gebäudesockeln nur eine dunkle Fugenlinie. Die Wiese hat dichtes Gras mit Halmen, Klee, Blüten und Schneeflecken, die Schneefläche weiche Wehen mit feinem Glitzer; Laternen, Bänke, Poller, Pflanzkästen und das P-Schild sind feiner gezeichnet, die Parkbucht ist bis unter den Truck gepflastert. Alle Wege, Figuren, Tiere und Klickpunkte liegen unverändert auf Pflaster. Die alte Malweise bleibt im Code umschaltbar (OVERHAUL_CITY in tools/pixel-city-overhaul.mjs).</li>
        <li><strong>Runde 52 – Wildpfad (Brunnenwiese &amp; Wildfahrtlichtung) auf Hof-Niveau:</strong> Beide Wildpfad-Szenen sind optisch überarbeitet; Perspektive, Wege, Schilder, Brunnen, Bachlauf und alle Stellplätze bleiben unverändert. Der Berg oben rechts ist jetzt ein schneebedeckter Gipfel mit Felsrippen, Klüften, Schneezungen, Geröll und dunkler Kontur; das Quellwasser tritt aus einer Felsgrotte aus. Der Bach ist neu gezeichnet: tiefes Wasserbett, helle Strömungsbahn, Himmelsreflex, zwei kleine Wasserfälle mit Gischt an den Becken, Wellenlinien und Riffel, Kiesel und Schneereste am Ufer, Steine mit Wasserlinie und eine Kiesbank an der Mündung. Die Bäume haben Kontur, geschichtete Kronen, Blattsprenkel und Schneehauben; die Wiese ist dichter texturiert (Halme, Klee, Blütenhorste), die Wege haben Randkiesel und Grasüberhang, die Schneeflächen sind unregelmäßig. Die Wildfahrtlichtung hat gestaffelte Abendhügel mit Sonnenkante, Tannen-Silhouetten mit Gegenlicht, dichteres Abendgras, feinere Schneeflächen, einen neu gezeichneten Steinkreis mit Scheiten und Glut sowie Sitzklotz, Scheitstapel und Schneebüsche im Hof-Stil. Die alte Malweise bleibt im Code umschaltbar (OVERHAUL_WILD in tools/pixel-wild-overhaul.mjs).</li>
        <li><strong>Runde 51 – Steinbruch &amp; Holzfällerlager neu gestaltet (2,5D):</strong> Beide Rohstoffgebiete sind komplett neu komponiert, mit eigener Farbpalette (kühles Felsblau für den Steinbruch, warme Hölzer für das Lager) und durchgehendem Licht von oben links. Der Steinbruch ist jetzt ein Terrassenbruch: verschneite Hochfläche mit Tannen, große geklüftete Felswand mit Schneebändern, Felsbank mit losen Blöcken, untere Wandstufe und ein Kiesboden, der bis an den Wandfuß reicht – dazu ein hölzerner Hebekran mit Seil und schwebendem Quader, eine Leiter an der Wand, ein Kieselteich und ein Schild. Das Holzfällerlager hat ein Sägewerk in Schrägsicht: Vorderwand mit Fenster, offene Sägehalle mit Sägeblatt und Laterne, Giebelseite mit Säge-Emblem, verschneites Dach mit Schornstein und Eiszapfen, Stammstapel auf der Rampe, Hackklotz mit Axt, Scheithaufen, Bretterstapel auf Böcken und Stämme am Waldrand. Die Steine, Tannen und Felsböden der Rohstoffgebiete sind neu gezeichnet. Die alte Fassung bleibt im Code umschaltbar erhalten.</li>
        <li><strong>Runde 49 – Stadt Moosstadt aufgeräumt:</strong> Der Steinweg zum See ist weg, die Wiese dahinter ist wieder frei. Auf dem Eis läuft niemand mehr: Die Schlittschuhläufer sind entfernt, auf den Bänken sitzen jetzt vier Erwachsene. Zwei Kinder laufen auf dem Platz vor der Arena umher und lassen sich anklicken – dann rutschen sie aus, fallen hin, sehen Sternchen und stehen kurz darauf wieder auf. Das Pflaster ist neu: Bogenpflaster auf dem Marktplatz, große Sandsteinplatten vor dem Rathaus, Klinker vor Arena und Laden, Kopfsteinpflaster in den Gassen und eine Parkbucht aus kühlem Stein, die bis unter den Truck reicht und mit weißen Linien und dem P-Schild markiert ist. Häuser und Bäume sind neu geordnet: Das Rathaus steht frei, die kleinen Viertel stehen nur noch am linken und rechten Bildrand und tragen warme Ziegeldächer statt Schiefer wie das Rathaus; am See stehen vier Tannen, links eine Birke, rechts ein Schneebaum, alle mit Bodenschatten.</li>
        <li><strong>Runde 48 – Wildpfad-Run tiefgreifend umgebaut:</strong> Der Run besteht jetzt aus <b>endlosen Wellen</b>: Jede Welle hat 5 Kämpfe (Kampf, Kampf, Ereignis, Kampf, Boss) und endet mit einem <b>Boss als jedem 5. Kampf</b>. Bosse sind zäh und schwer; nach jedem Boss steigt das Gegner-Level, und die nächste Welle beginnt im nächsten Gebiet. Vor dem Start öffnet sich ein <b>Vorbereitungs-Fenster</b>: 4 Pfade mit Schwierigkeitsgrad und Boss-Unlocks (Dämmerpfad frei, Reifpfad ab 1 Boss, Dämmerglut ab 3 Bossen, Frostnacht ab 6 Bossen), Tierwahl mit Level und Spezialität sowie Boss-Vorschau mit Tipp. <b>Trefferchance:</b> Nicht jeder Schlag trifft – Genauigkeit und Ausweichen von Tier und Gegner entscheiden, das Tempo beeinflusst die Genauigkeit (Katze präzise, Huhn ungenau, Moosrind langsam aber hart). Jedes Tier sammelt persistent <b>Tier-XP</b> bis Level 10 und hat eine passive <b>Spezialität</b> in drei Stufen (ab Level 1, 3 und 6), z. B. Bruthenne (Huhn: schnellerer Brutkasten, ab Level 6 +1 Feder pro Ei). <b>Knappe Beute:</b> Jedes Gebiet liefert nur seine Waren (Hain: Stock/Wolle; Klamm: Milch/Ziegenmilch/Fundstück; Forst: Feder/Moos/Feinwolle; Frost: Trüffel/Mähnenhaar/Goldhaar), Gold nur 1–3 pro Kampf, Edelsteine nur von Bossen (erster Boss 2, mehr mit Pfad, Forschung und Pfau); Lager-Überlauf verfällt. Mehr Belohnung gibt es über <b>Forschung</b> im Rathaus (Beutekunde, Münzkunde, Glücksblick – je 3 Stufen, bezahlt mit Gold und Lagerwaren) und Ausrüstung. Im Bauernhaus gibt es die <b>Lagerstufe 1–10</b> (40–400 Plätze, Ausbau mit Holz/Stein/Erz, Bauzeit läuft offline weiter, Abkürzung mit Edelsteinen). Der <b>Brutkasten</b> öffnet per Klick ein eigenes Fenster; ein Huhn auf dem Hof beschleunigt ihn, und jedes geschlüpfte Ei bringt Erfahrung plus eine kleine Ware. Neues Spiel startet mit <b>Katze und Huhn</b>, 0 Gold, 0 Edelsteinen und kleinem Lager; Hasen-Edelsteine sind 1 wert. Testvorrat nur noch im Debug-Menü.</li>
        <li><strong>Runde 47 – Wildpfad-Run neu gestaltet &amp; endlos:</strong> Alle vier Run-Gebiete sind neu im Stil des Hofs gezeichnet: Brombeerhain als Frühwinter-Dämmerung mit echtem Brombeer-Rankbogen, vereistem Bach, Eiche mit Wurzeln und Beerenkristallen; Steinbruch-Klamm in der Blaustunde mit blockigen Felswänden, Schneekappen, Stollen, Lore mit goldenem Erz und Erzkristallen; Moosforst als Winternacht mit bereiften Riesenstämmen, Schrein, warmen Pilzen und Mooskristallen; Frostlichtung als Nachtmarkt mit weichem Polarlicht, Schneetannen mit echten Kappen, Buden, Schlitten, Schneemann, Marktbogen und Eiskristallen. Die acht Gegner sind neu gezeichnet (Kieselkrabben mit goldenen Scheren, Nebel- und Frostkrähen, Dornenwächter, Frostriese mit Laternenherz). Neu: Der Run ist endlos – nach dem Frostriesen geht es in Runde 2 (Reifpfad), 3 (Dämmerglut), 4 (Frostnacht), danach „Tiefe n“; Gegner werden pro Runde stärker (Leben, Angriff, Tempo, Rüstung), Belohnungen steigen, jeder Boss gibt +75 s Abendglocke (Deckel 4:00); Gegner erscheinen als Reif-, Dämmer- oder Nacht-Variante. In jedem Gebiet gibt es eigene Kristalle als Deko und Beute (erster Sieg garantiert, Eliten und Bosse bringen extra); sie werden gesammelt und im Ergebnis, Rathaus und an der Wildfahrtlichtung angezeigt. Rekorde: beste Runde, Bosse, Kristalle. Mechaniken wie Skills oder Kristall-Verwendung folgen später.</li>
        <li><strong>Runde 46 – Wildfahrtlichtung &amp; Lieblingstier:</strong> Die Wildfahrtlichtung ist neu aufgebaut, Himmel, Abendsonne und Perspektive bleiben. Die Tannen haben jetzt echte Schneekappen auf den Zweig-Etagen (keine weißen Streifen mehr), sichtbare Stämme mit Wurzeln und Schatten nach unten rechts. Der Weg kommt als eine flache Straße von links, führt am Lagerfeuer und an den Schildern vorbei und läuft rechts in den Wald aus; Tor und Luftwege sind weg. Links am Weganfang steht ein Rückweg-Pfosten zur Brunnenwiese. In der Mitte steht das Anschlagbrett (Tier wählen, Klick öffnet das Menü), direkt rechts daneben das Schild „Run starten“; Texte erscheinen nur beim Drüberfahren. Am Lagerfeuer wartet genau ein Tier: das Lieblingstier, das du im Rathaus einstellst (gilt auch, wenn es gerade arbeitet; ohne Auswahl das Run-Tier). Dazu mehr Details: Scheitstapel, Laterne, Felssteine, Schneebüsche, Fußspuren im Schnee.</li>
        <li><strong>Runde 45 – Steintafeln &amp; Brunnenwiese aufgefrischt:</strong> Die drei Ausgänge auf dem Hof (Stadt, Rohstoffgebiete, Wildpfad) zeigen jetzt beim Drüberfahren eine gravierte Steinplatte, die kurz aufploppt: eingemeißelte Schrift mit Lichtkante, Pfeil und kleinem Symbol, Schneehaube, Moos und Schatten. Die Brunnenwiese ist neu aufgebaut: gedeckter Winterhimmel, Wiese in Hof-Farben mit Blumen und Schneeflecken, eine lange flache Hauptstraße quer durchs Bild, ein Felsberg oben rechts als Bachquelle mit Kaskaden, Kiesbänken und Einlauf in den Brunnen. Die Bänke stehen schräg und schauen zum Brunnen. Wegweiser im Skyrim-Stil zeigen die Richtung nur beim Drüberfahren; links geht es zurück zum Hof. Am Brunnen steht ein Angel-Schild (Angeln im Bau). Drei Frösche springen öfter aus dem Brunnen, bleiben in seiner Nähe und flüchten bei Klick zurück ins Wasser. Eichhörnchen klettern auf den Bäumen, Wintervögel picken am Weg, trockene Blätter segeln vom großen Baum, Wolken ziehen über Brunnenwiese und Wildfahrtlichtung. Bäume haben Wurzeln und Schatten, die Wildfahrtlichtung ist in Hof-Farben nachgezogen.</li>
        <li><strong>Runde 44 – Rohstoffgebiete:</strong> „Außenstellen“ heißen jetzt <b>Rohstoffgebiete</b>; der Erzsteinbruch ist die fachlich korrekte <b>Erzgrube</b>, das Holzfällerlager bleibt. Die Szene ist neu angeordnet: Der Weg zum Hof führt oben hinaus (Button „Zurück zum Hof“ am Weg), unten links und rechts bleibt Platz frei. Der Steinbruch steht schräg oben links, die Erzgrube schräg oben rechts (je etwa 45° zur Mitte gedreht), das Holzfällerlager in der Mitte mit Gattersäge, Sägeschuppen, Stammstapel und Spänen nach Skyrim-Vorbild. Tiere bekommen einen Stern ★, wenn ihr bester Wert zum Ort passt (Steinbruch: Ausdauer, Holzfällerlager: Angriff, Erzgrube: Geschwindigkeit); nach diesem Wert richtet sich die Ausbeute, die im Arbeitsfenster pro Platz und Minute steht. Jeder Ort hat einen Vorrat von 300: Bei 75/150/225/300 verschwinden Bäume (bleiben als Stumpf), Steine oder Erzbrocken; danach regeneriert sich der Vorrat in 25-%-Schritten alle 3 Stunden. Erzbrocken sind jetzt eckig und facettiert. Im Holzfällerlager klettern Eichhörnchen an Bäumen und vergraben Nüsse, Maulwürfe schauen aus Erdlöchern, wackeln mit den Pfoten, schnüffeln und finden manchmal einen Wurm. Das Arbeitsfenster ist auf das Nötigste reduziert; alle Erklärungen stehen in den Einstellungen unter „Hilfe &amp; Tipps“ (Rohstoffgewinnung mit Steinbruch, Holzfällerlager und Erzgrube). Der Zaun rechts ist deutlich geöffnet, der Weg führt durch das Tor hinaus.</li>
        <li><strong>Runde 43 – Farm-Überarbeitung:</strong> Die Hofwege sind jetzt ein verzweigtes Wegenetz: Ein Hauptweg führt vom Tor zur Haustür, alle anderen Wege (Stadtweg, Wildpfad, Scheune, Gehege) gabeln sich als Y-Zweige davon ab, überkreuzen sich nicht mehr und werden beim Verschieben von Gebäuden automatisch neu berechnet – auch wenn das Haus nach links wandert. Alle Hofwege sind etwas dünner. Das Haus hat drei Ausbaustufen mit eigenem Skin (schlichte Hütte, Mooswinkel-Haus, vornehmes Landhaus), ist detailreicher in 2,5D gezeichnet und lässt sich im Haus-Menü ausbauen und wechseln (Stufe 3 mit gesammelten Rohstoffen). Dort gibt es auch „Holen &amp; Bauen“: Futtertrog, Brutkasten und eine dritte Laterne werden mit Holz, Stein und Erz gebaut und verschwinden danach aus der Liste; Scheune, Gehege, Briefkasten und Lager gelten als gebaut. Der Zaun und das Gehege sind neu texturiert (Stroh, Heuraufe, Eimer, Scharniere, Schnee), das Lager aufgewertet, der Briefkasten schlanker. Der Brutkasten ist ein Holzkasten mit Glasfenster, hinter dem das brütende Ei sichtbar ist. Am Futtertrog können Tiere gefüttert werden; jedes Tier hat jetzt Zuneigung in 10 Stufen (Start 0, +1 alle 12 Stunden durch Streicheln oder Füttern, Maximalstufe nach 28 Einheiten = 2 Wochen bei 2× täglich; öfter streicheln macht glücklich, bringt aber keine Punkte). Pfützen sind stationär und dauerhaft sichtbar, lassen sich aber per Ziehen versetzen. Hasen springen etwa 25 % häufiger. Laternenlicht wird von davorstehenden Gebäuden abgefangen. Alle Hof-Objekte und Tiere sind um 12,5 % kleiner (23,4 % weniger Grundfläche), Hasen bleiben das kleinste Tier. Dazu dezente Kontaktschatten für Lager, Kiste, Gehege, Brutkasten, Briefkasten, Trog und Laternen.</li>
        <li><strong>Runde 42 – Stadt Moosstadt neu gestaltet:</strong> Das Rathaus ist neu texturiert (Sandstein, Arkaden, Schieferdach, Uhrturm mit Zifferblatt) und trägt nur noch eine Fahne, die animiert im Wind weht. Die Arena ist ein offenes Rund-Kolosseum im Corrida-Stil von Dressrosa (Creme-Stein, Terrakotta, Gold, Banner, Rundbögen); ihr Fallgitter öffnet sich nicht mehr wie eine Tür, sondern der Bogen ist beim Drüberfahren frei. Laden und Ausstatter haben mehr Tiefe und Textur, der Eierladen steht unverändert in der rechten Ecke, und der Tierladen ist jetzt ein sichtbares Haus. Der Tauschstand ist entfernt; die Dungeon-Luke ist als eiserne Falltür auf dem Pflaster zu sehen. Statt Plaketten und gestrichelter Kästen gibt es eine weiße, pulsierende Umrandung um das ganze Gebäude und kurze Namen (Rathaus, Arena, Laden …) nur beim Hover. Türen öffnen mit demselben Blatt, das nach innen klappt; der Eierladen hat keinen rosa Rahmen mehr. Der rote Truck steht auf einer Parkbucht weiter rechts. Die Eislaufbahn ist weiter nach hinten gerückt, mit Steinweg und nur Tannen und Büschen am Ufer; links und rechts liegen Wohnviertel mit Gassen (links Birken, rechts Schneebäume), die Bäume sind größer als Menschen. Wolken ziehen über den Himmel. Die drei Hauptfiguren (Bürgermeister, Ausstatterin, Arena-Kämpfer) und das Pferd sind feiner gezeichnet, anklickbar und öffnen ein kleines Dialogfenster. Hund, Katze und Maus streifen frei umher: Die Maus kommt aus dem Gullydeckel, die Katze jagt sie bis dorthin und sucht sich danach etwas anderes. Dazu neue Kinder-, Hunde- und Katzengeräusche, leiser abgemischt.</li>
        <li><strong>Runde 41 – Brunnenwiese aufgeräumt:</strong> Die vier Wegarme der Kreuzung sind jetzt eine zusammenhängende Wegefläche statt übereinanderliegender Bänder. Bänke, Wegweiser, Bäume und Büsche stehen frei und überlappen weder Wege noch Bach oder Apfelbaum; die Beschriftungen der Ausgänge liegen neben den Wegen.</li>
        <li><strong>Runde 41 – Brunnenwiese, Wildfahrtlichtung und Schlag-für-Schlag-Kämpfe:</strong> Rechts am Hof ist der Zaun geöffnet: Ein Erdweg mit Holztor und Schild („Zum Wildpfad“) führt zur <strong>Brunnenwiese</strong>, einer großen Y-Kreuzung. In der Mitte liegt ein großer Brunnen mit Steinkreis, Bänken, Schilf und Seerosen; ein kleiner Bach fließt von rechts oben hinein. Ein Apfelbaum trägt gerade keine Früchte. Drei Frösche hüpfen umher, und nach etwa 20 Sekunden zeigen sich Fische im Brunnen (Angeln ist hier später geplant). Die Wege nach oben und unten bleiben gesperrt und offen für künftige Gebiete; der Weg nach rechts führt zur <strong>Wildfahrtlichtung</strong> als eigener 2,5D-Szene: Anschlagbrett (Tier wählen mit allen 12 Tieren), Tor in die Wildnis (Run starten), Lagerfeuer mit dem gewählten Tier (in voller Größe, mit Ausrüstung), Ruhm/Touren/Siege/Bestzeit als Anzeigen und der Weg zurück zur Brunnenwiese. Die Arena in der Stadt zeigt nur noch die Arena-Kämpfe. Die Kämpfe im Wildpfad laufen jetzt wie bei Shakes &amp; Fidget: Das Tier greift von links an, der Gegner steht rechts, beide haben eine Lebensleiste, und jeder Schlag läuft als eigene Animation mit Ausholen, Zuschlagen, Treffer, Schadenszahl und Lebensleisten-Verlust nacheinander ab. Dungeons bleiben vorerst beim alten Ablauf.</li>
        <li><strong>Runde 41 – Wildpfad-Lager als 2,5D-Welt:</strong> Das Run-Menü ist jetzt eine eigene 2,5D-Szene am Waldrand („Wildpfad-Lager“). Rechts am Hof ist der Zaun geöffnet: Ein Erdweg führt durch ein Holztor mit Schild hinaus; beim Drüberfahren erscheint „Zum Wildpfad“, ein Klick bringt dich zur Lichtung. Dort stehen ein Anschlagbrett (Tier wählen mit allen 12 Tieren), das Tor in die Wildnis (Run starten), ein Lagerfeuer mit dem gewählten Tier (in voller Größe, mit Ausrüstung) und der Weg zurück zum Hof. Ruhm, Touren, Siege und Bestzeit stehen als kleine Anzeigen oben rechts. Die Arena in der Stadt zeigt nur noch die Arena-Kämpfe; nach einem Run kehrst du ins Wildpfad-Lager zurück.</li>
        <li>Debug-Menü: „Tiere entfernen“ nimmt Tiere aus der Farm, „Zurückholen“ setzt sie wieder ein</li>
        <li>Eierladen: Seiten „Eier kaufen“ und „Brutkasten“ zum Rüberblättern; der Brutkasten wird einmalig gekauft und steht dann auf dem Hof</li>
        <li>Vögel: mehr Arten (Meise, Spatz, Zeisig, Krähe, Taube, Rotkehlchen), manchmal sitzen sie auf Haus- oder Scheunendach, weit hinten zieht ein schwarzer Schwarm in V-Form</li>
        <li>Deko darf fast überall stehen – auch direkt an der Zaunlinie, nur nicht auf dem Zaun, auf Tieren oder auf Bäumen und Büschen</li>
        <li>Layout-Werkstatt (Knopf „Layout“ oben rechts): Grafik aus der Liste ziehen oder anklicken und setzen – 12 Bäume in vier Formen mit je drei Größen (Schneebaum, Tanne, Birke, Eiche), 10 verschiedene Büsche (Schneebusch, Beerenbusch, Ilexbusch, Heidebusch), Schneefleck, neuer Weg; Häuser, Laternen, Lager, Brutkasten und Briefkasten verschieben; im Reiter „Stadt“ die Stadt hin und her schieben</li>
        <li>Layout speichern: bleibt automatisch in diesem Browser; unter „Zum Weitergeben (JSON)“ kopieren oder als Datei herunterladen und in den Chat schicken</li>
        <li>Klick auf das Tor unten: Rohstoffgebiete (Steinbruch, Holzfällerlager, Erzgrube)</li>
        <li>Steinbruch, Holzfällerlager &amp; Erzgrube – Steinbruch als verschneiter Terrassenbruch mit Felswand, Felsbank, Kran, Leiter und Kieselteich; Holzfällerlager mit 2,5D-Sägewerk (Giebelseite, verschneites Dach, Schornstein, Sägehalle), Stammstapel, Hackklotz, Scheithaufen und Bretterstapel; Erzgrube mit schrägen Felswänden; oberer Ausgangsweg, freie Ecken unten</li>
        <li>Station anklicken: Tiere zuweisen (max. 2 pro Station)</li>
        <li>Arbeit: Spitzhacke oder Axt; die Vierbeiner halten das Werkzeug im Maul und schlagen damit zu, Huhn und Pfau arbeiten mit Flügeln und Füßen; bei jedem Treffer fliegen Brocken, etwa alle 20 Arbeitssekunden pro Tier gibt es +1 Rohstoff. Der passende Wert macht schneller (Steinbruch: Ausdauer, Holzfällerlager: Angriff, Erzgrube: Geschwindigkeit; 0,6× bis 1,5×), ★ markiert passende Tiere. Jedes Rohstoffgebiet hat einen Vorrat von 300: Bei 75/150/225/300 verschwinden Bäume (bleiben als Stumpf), Steine oder Erz; danach regeneriert er sich in 25-%-Schritten alle 3 Stunden</li>
        <li>Debug: Werte im Browser bearbeiten</li>
        <li>Starker Schneefall im Wind (provisorisch)</li>
        <li>Hasen: nach dem Neuladen sofort da, danach 15-Minuten-Takt; zum Spieltest die ersten zwei Besuche nach je 1 Minute, der dritte erst nach ca. 40 Minuten (15 + 15 Minuten Summe)</li>
        <li>Laterne anfassen und ziehen: Sie lässt sich wie ein Gebäude verschieben und leuchtet dann an der neuen Stelle; ein grüner oder roter Rahmen zeigt, ob der Platz gültig ist</li>
        <li>Wege bleiben verbunden: Hoftor → Haustür, Stichweg zur Scheune und Stadtweg am linken Tor hängen immer zusammen; steht ein Gebäude im Weg, macht der Weg einen Bogen darum</li>
        <li>Hasen kommen aus einem kleinen Loch: Es wölbt sich zufällig auf der Wiese auf (nicht auf Wegen, nicht bei Tieren oder Gras), die Hasen klettern heraus und hüpfen über die Farm; jedes Loch schließt sich sofort, sobald sein Hase herausgeklettert ist; Hasen laufen durch andere Tiere hindurch und schieben sie nicht</li>
        <li>Hase antippen: Der Edelstein ploppt nur als Sprite auf (kein Kasten), fliegt mit Schwung zur Leiste oben links und bringt dort +1 – erst bei Ankunft wird gezählt; beide Hasen zusammen bringen +2</li>
        <li>Beide Hasen antippen: Herzen &amp; Abgang durchs Tor; sobald beide Edelsteine in der Leiste angekommen sind, beginnt der Cooldown für den nächsten Besuch (nicht erst beim Verlassen)</li>
        <li>Edelsteine oben links: eigene Zeile unter Stein, Holz und Erz – Symbol und Anzahl</li>
        <li>Rohstoffgebiete: oben links Steinbruch, in der Mitte das Holzfällerlager mit Sägewerk, oben rechts die Erzgrube; der Ausgangsweg zum Hof führt oben hinaus, unten links und rechts bleibt Platz frei</li>
        <li>Ausgänge: über den linken Ausgang fahren zeigt „Zur Stadt“, über das untere Tor „Zu den Rohstoffgebieten“ – das Schild verschwindet sofort, wenn die Maus weg ist; ein Klick führt dorthin (links Truck nach Moosstadt, unten die Rohstoffgebiete)</li>
        <li>Stadt Moosstadt: Rathaus (Fortschritt), Arena (Rangliste &amp; Wildpfad-Run), Laden (Skins &amp; Deko), Ausstatter (50 Artikel für alle Tiere), Eierladen (Eier)</li>
        <li>Wildpfad-Run (Wildfahrtlichtung): Eintritt frei, Abendglocke 4:00 (Bosse bringen +Zeit); endlose Wellen aus 5 Kämpfen (Kampf, Kampf, Ereignis, Kampf, Boss) mit Boss als jedem 5. Kampf. Nach jedem Boss steigt das Gegner-Level und die nächste Welle beginnt im nächsten Gebiet. Vor dem Start wählst du einen von 4 Pfaden (Dämmerpfad, Reifpfad ab 1 Boss, Dämmerglut ab 3 Bossen, Frostnacht ab 6 Bossen). Nicht jeder Schlag trifft: Genauigkeit und Ausweichen entscheiden. Tier-XP bringt Level 1–10 und Spezialitäten in 3 Stufen (ab Level 1, 3, 6); Ausrüstung und Forschung erhöhen die knappe Beute. Jedes Gebiet liefert nur seine eigenen Waren und eigene Kristalle; Edelsteine gibt es von Bossen (und Eliten mit Pfau-Spezialität). Alles, was in den Beutel kommt, wird am Ende – auch bei Tod oder Zeitablauf – gebucht; Überlauf verfällt. Ruhm und Rekorde bleiben im Browser gespeichert.</li>
        <li>Türen in der Stadt: Mit der Maus über eine Tür fahren – sie geht auf, dahinter ist es dunkel</li>
        <li>Eierladen betreten: Es klönt wie eine Kuhglocke – zwei weiche, tiefe Schläge statt einer hohen Praxis-Klingel</li>
        <li>Zugefrorener See im Hintergrund mit zwei Bänken und vier Zuschauern; zwei Kinder laufen auf dem Platz vor der Arena umher – ein Klick lässt sie ausrutschen und hinfallen</li>
        <li>Stadtboden: grüne Wiesen mit Schnee wie Zuckerguss, altdeutsches Pflaster aus Bogensteinen, Sandsteinplatten, Klinkern und Kopfstein, Laternen an den Straßenrändern</li>
        <li>Rathausuhr: zeigt die aktuelle Uhrzeit, Stunden-, Minuten- und Sekundenzeiger laufen mit</li>
        <li>Musik: unter der Szene drei Hof- und drei Stadt-Varianten des Marktplatz-Themas wählen, dazu „Musik an/aus“ – leise im Hintergrund, Stadt mit seltenen Geräuschen (Kinderlachen, fernes Auto, Tür), Hof mit Vögeln und einzelner Kuhglocke; Lautstärke für Musik und Soundeffekte im Einstellungsmenü, „Musik aus“ schaltet nur die Musik stumm</li>
        <li>Stadtleben: Ausstatter bei der Arbeit, Rede am Rathaus, Schwertübung an der Arena, zwei Kinder auf dem Platz (anklicken: sie rutschen aus und fallen hin), dazu Hund, Katze und Maus – die drei laufen auf Straßen und Gassen um Bänke, Laternen und Häuser herum und verschwinden hinter ihnen, statt davor zu laufen</li>
        <li>Roter Ford F-150: Der Truck hat einen echten Auspuff hinten unten, aus dem beim Fahren die Abgaswolken steigen; auf der Ladefläche stehen Pakete, für jeden Einkauf (Skins, Ausrüstung, Deko, Eier, Brutkasten) eines – zu sehen in der Stadt und auf der Fahrt</li>
        <li>Fahrt mit Ton: Auf dem Weg zwischen Hof und Stadt brummt der Motor (lauter über den Soundeffekt-Regler), und die Musik des Zielorts läuft ohne Aussetzer weiter</li>
        <li>Stadtvögel: Sie sitzen auf Dachfirsten, Laternen und dem Arena-Rand und verschwinden beim Fliegen hinter Häusern und Bäumen</li>
        <li>Zurück zum Hof: Klick auf den roten Truck unten am Eingang der Stadt</li>
        <li>Bezahlen mit Edelsteinen: die Zahl oben links zeigt, wie viele du gerade hast</li>
        <li>Gekaufte Skins und Ausrüstung (Regenschirm, Sonnenbrille, Hüte, Umhänge, Rose, Telefon …) sieht man auf dem Hof an genau der Stelle, an die du den Artikel im Tier-Fenster gezogen hast</li>
        <li>Ausstatter: 50 universelle Artikel (Vorbild: Pokémon-Musical) – jedes Tier kann alles tragen, höchstens 4 Stück, der Platz ist frei wählbar; jedes Teil verbessert bestimmte Werte und verschlechtert andere; angelegte Artikel lassen sich im Tier-Fenster auf dem Tier verschieben</li>
        <li>Vögel ziehen ab und zu in kleinen Gruppen über den Himmel; beim Losfahren in die Stadt fliegen sie nicht mit</li>
      </ul>
      <p class="stage-tip">Tipp: Die Szene wird für deinen Bildschirm in scharfer Auflösung gezeichnet. Mit „Vollbild“ oben rechts in der Szene füllt sie den ganzen Monitor (bei 1920 × 1080 exakt 1920 × 1080 Pixel). Auf dem Handy wird im Querformat gespielt. Die Tiere bleiben zwischendurch stehen, fressen, schlafen oder zeigen, was sie können: Das Huhn pickt, die Katze putzt sich, der Hund leckt sich die Pfote, das Schwein sucht eine Pfütze und suhlt sich (die Pfützen verschwinden ab und zu sanft und tauchen woanders wieder auf), das Schaf ruft „mäh“; gefressen wird an echtem Gras, das verstreut auf der Wiese wächst und nach dem Abfressen woanders neu wächst. Tiere, Deko, Scheune, Haus, Lager, Brutkasten, Briefkasten und Gehege leuchten beim Drüberfahren mit derselben weißen Umrandung auf; beim Gehege folgt sie nur den Teilen der Gehegetiere, die über den Rand schauen. Ein Klick auf ein Tier öffnet sein Tier-Fenster. Ein Tier lässt sich auch gedrückt halten und mit Maus oder Finger quer über den Hof ziehen; beim Loslassen bleibt es an der neuen Stelle stehen und macht dann normal weiter; lässt du es über dem Stallgehege los, wohnt es ab jetzt im Stallgehege; in der Luft hängt es dabei, zappelt langsamer mit den Beinen und schaut erschrocken mit großen Augen; beim Loslassen fällt es sanft mit einem kleinen Hüpfer zu Boden, statt einfach dorthin zu springen, und sobald es gelandet ist, schwebt eine halbe Sekunde lang ein kleines Herzchen über ihm nach oben. Zwei Laternen am Weg – an der Weggabelung und am Eingang – leuchten warm auf den Hof; Wolken ziehen über den Himmel und werfen ihre Schatten auf die Wiese. Haus, Scheune und Stallgehege lassen sich mit Maus oder Finger anfassen und an einen anderen Platz schieben – die Wege und Hofflächen wandern mit, und die Tiere weichen ihnen aus. Die Wege bleiben dabei immer verbunden: vom unteren Tor zur Haustür, der Stichweg zur Scheune und der Weg vom Stadttor; steht ein Gebäude im Weg, macht der Weg einen Bogen darum. Sie bleiben dabei immer sichtbar im Hof, versperren keine Eingänge, Tore oder Schilder und dürfen sich nicht überlappen; ein ungültiger Platz wird rot angezeigt und springt zurück. Die zwei Laternen, das Lager, der Brutkasten und der Briefkasten lassen sich genauso anfassen und verschieben; der Briefkasten öffnet sich weiter per Klick. Zäune und der Trog bleiben fest: Tiere laufen nicht durch sie hindurch. Ein Klick auf die Scheune öffnet das Tier-Buch mit Seiten zum Umblättern, Suche und Steckbriefen. Oben links in der Szene zeigt eine kleine Leiste die freien Plätze im Lager für Tier-Produkte und deine Edelsteine. Ein Klick auf die Öffnung des Zauns unten führt zu den Außenstellen: Steinbruch, Holzfällerlager und Erzsteinbruch. Ein Klick auf eine Station öffnet ein Fenster, in dem du bis zu zwei Tiere zuweist und dabei ihre Werte siehst. Zugewiesene Tiere verlassen den Hof und arbeiten draußen: im Steinbruch und im Erzsteinbruch mit der Spitzhacke, im Holzfällerlager mit der Axt am Hackklotz. Bei jedem Treffer fliegen Brocken; etwa alle 20 Arbeitssekunden pro Tier steigt eine Zahl „+1“ auf, höchstens 300 Rohstoffe pro Tag und Außenstelle. Ab und zu tut sich zufällig auf der Wiese ein kleines Loch auf – nicht auf einem Weg und nicht bei Tieren oder Gras. Ein Erdhügel wächst, das Loch öffnet sich, die Hasen klettern heraus, hüpfen über die Farm und bleiben, bis du sie antippst; nach ihrem Abgang schließen sich die Löcher wieder. Jeder Hase lässt einen Edelstein aufploppen – Rubin, Saphir, Smaragd, Bernstein, Amethyst und Diamant, der Reihe nach, bei jedem Besuch aufs Neue und ohne Obergrenze. Der Edelstein fliegt als reines Sprite zur Leiste oben links und bringt dort +3; gezählt wird erst, wenn er ankommt. Sobald beide Edelsteine angekommen sind, beginnt der Cooldown für den nächsten Besuch. Wenn du beide antippst, suchen sie sich, Herzen steigen auf und gemeinsam hüpfen sie durch das Tor davon. Oben links in der zweiten Zeile zeigt ein Edelstein-Symbol die Zahl aller Edelsteine, auch für Dungeons und andere Belohnungen später. Auf dem Hof leben höchstens zehn Tiere; weitere wohnen im geschlossenen Stallgehege rechts neben dem Schuppen. Ein Klick auf das Gehege öffnet die Liste aller Tiere, und du tauschst sie zwischen Hof und Gehege. Im Gehege laufen höchstens zwei Tiere herum – automatisch die mit dem höchsten Level; mit „Anzeigen“ wählst du selbst aus, welche zwei du siehst. Solange die Hasen nicht da sind, zeigt ein kleiner Hase oben neben den Edelsteinen, dass sie bald wiederkommen – ohne Zeitangabe; sobald sie auf dem Feld sind, verschwindet das Symbol. Der Tiger ist ein legendäres Tier und steht in der Arena ganz oben. Das Alpaka senkt beim Fressen den Kopf. Die dauerhaften Job-Symbole über den Tieren sind weg; nur beim Schlafen erscheint noch „ZZZ“. Im linken Zaun gibt es ein zweites Tor mit einem Schild „STADT“ und einem Pfeil nach links. Ein Klick darauf startet den roten Truck: Er fährt über den Hof, vorbei an verschneiten Hügeln, Wiesen und Bäumen, bis die Stadt Moosstadt auftaucht. Dort sind fünf Orte anklickbar: das Rathaus zeigt deinen ganzen Fortschritt, die Arena eine Rangliste deiner Tiere, der Laden verkauft Skins für Katze, Hund und Pferd, der Ausstatter 50 universelle Artikel für alle Tiere (Regenschirm, Sonnenbrille, Telefon, Rose, Umhänge, Hüte …) und im Eierladen gibt es Eier. Alles wird mit Edelsteinen bezahlt, die du bei den Hasen findest; die Edelstein-Zahl oben links sinkt beim Kauf. Gekaufte Skins färben das Tier auf dem Hof; Ausrüstung liegt höchstens vier Mal pro Tier an frei gewählter Stelle und ist am Tier auf dem Hof, im Tier-Fenster, an den Außenstellen, auf den Vorschaukarten und im Wildpfad-Run zu sehen. Ein Klick auf den roten Truck unten am Eingang der Stadt bringt dich zurück zum Hof. Vögel ziehen außerdem ab und zu in kleinen Gruppen über den Himmel – auf dem Hof, bei den Außenstellen und in der Stadt. <button class="link-btn" id="open-book-link" type="button" aria-haspopup="dialog" aria-controls="animal-modal">Tier-Buch direkt öffnen</button> Beim Ausstatter gibt es 50 universelle Artikel für jedes Tier (höchstens vier gleichzeitig, frei platzierbar); jedes Teil verbessert bestimmte Werte und verschlechtert andere, angelegte Teile sind direkt am Tier und im Tier-Fenster zu sehen – auch am Arbeitsplatz draußen. Im Laden kaufst du zusätzlich Deko für den Hof; sie liegt in der Geschenkkiste unten links. Deko kannst du aufstellen und wie Tiere über den Hof ziehen – über der Scheune losgelassen wandert sie zurück in die Kiste. Mit „Futter geben“ oben rechts wachsen bis zu vier frische Grasbüschel, und bis zu vier Tiere laufen hin und fressen sie ab. Jedes Tier sammelt bei der Arbeit einen eigenen Rohstoff: Kuh Milch, Katze Fundstück, Hund Stock, Huhn Samen, Schaf Wolle, Schwein Trüffel, Alpaka Feinwolle, Pfau Feder, Pferd Mähnenhaar, Moosrind Moos, Tiger Goldhaar, Ziege Ziegenmilch – im Test 1 Stück pro Sekunde. Die Rohstoffe landen im Lager, ein paar Kisten mit Fass und Sack auf dem Hof. Ein Klick auf die Kisten zeigt alles, was gelagert ist; Ziehen verschiebt das Lager. Oben links steht nur, wie viel Lagerkapazität noch frei ist. Im Debug-Menü kannst du Tiere entfernen und zurückholen. Im Eierladen blätterst du zwischen „Eier kaufen“ und „Brutkasten“; gekauft steht der Brutkasten auf dem Hof und zeigt, welches Ei gerade ausbrütet. Vögel setzen sich manchmal aufs Dach, und weit hinten zieht ein schwarzer Schwarm in V-Form; fährst du in die Stadt, fliegen die Vögel nicht mit. Deko darf bis direkt an den Zaun, nur nicht auf den Zaun. Der Knopf „Layout“ oben rechts öffnet die Layout-Werkstatt: In der Liste wählst du Schneebaum, Tanne, Schneebusch, Schneefleck oder „Neuer Weg“ und ziehst die Grafik auf den Hof – oder klickst sie an und dann in den Hof. Häuser, Laternen, Lager und Brutkasten kannst du ebenso verschieben. Im Reiter „Stadt“ schiebst du die Stadt nach links und rechts. Dein Layout wird automatisch in diesem Browser gespeichert; mit „Kopieren“ oder „Als Datei herunterladen“ gibst du es mir weiter, damit ich es in die nächste Version einbaue. Seit Runde 37 ist die Ausrüstung universell: Beim Ausstatter in Moosstadt kaufst du bis zu 50 Artikel – vom Regenschirm über Sonnenbrille, Telefon, Rose und Umhänge bis zu Hüten und Flügeln. Im Tier-Fenster ist jedes Tier mit jedem Artikel kombinierbar, höchstens vier gleichzeitig: Zieh einen Artikel aus dem Inventar auf das Tier, dann landet er genau dort, wo du ihn loslässt (zum Beispiel der Regenschirm auf dem Kopf des Tigers) – auf dem Hof sitzt er an derselben Stelle. Angelegte Artikel kannst du auf der Vorschau mit Maus oder Finger verschieben, ein Klick auf ein Feld legt ihn wieder ab. Leere Felder zeigen ein dickes graues Plus. Jeder Artikel ändert die Werte mit Vor- und Nachteilen. Die Außenstellen sind neu gestaltet, und die vierbeinigen Tiere halten Spitzhacke, Axt oder Holz im Maul und arbeiten damit.</p>
      <div class="debug-bar">
        <button class="debug-open" id="debug-open" type="button">Debug: Werte bearbeiten</button>
        <span>Nur Vorschau – hier kannst du die Werte der Tiere im Browser anpassen.</span>
      </div>
    </section>

    <section class="panel" aria-labelledby="new-title">
      <div class="panel-head">
        <h2 id="new-title">Was sich geändert hat</h2>
        <p>Runde 37: Ausrüstung komplett neu (50 universelle Artikel für alle Tiere, höchstens 4, frei per Ziehen platziert, graue Plus-Felder), Außenstellen neu gestaltet, Vierbeiner arbeiten mit Werkzeug im Maul · Runde 36: Sanftes Herunterfallen beim Ablegen (kleiner Hüpfer, Staubwölkchen) · Runde 35: Erschrockene Tiere beim Hochheben (größere Augen, langsamere Beine), kleines Absetz-Herzchen · Runde 34: Roter Ford F-150 mit Paketen &amp; Auspuff, Motorgeräusch &amp; nahtlose Musik auf der Fahrt, Stadtleben mit Tiefenverdeckung (Tiere, Vögel) · Runde 33: HUD oben links mit Stein, Holz, Erz, Kiste (Lager) &amp; Hasen-Tooltip · Runde 32: Zaun ganz außen, 12 Bäume &amp; 10 Büsche, Briefkasten frei, einheitlicher Hover, Ausgangs-Schilder, Schornsteinrauch · Runde 31: Ruhigeres Lager, schlankes Hasensymbol, neue Haus- &amp; Scheunen-Grafiken, gemütlichere Farben, Haus-Menü, vier Ausrüstungsplätze &amp; Inventar · Runde 30: Wildpfad-Run mit 4 Gebieten, 6 Gegnern + Boss, Beute und Ruhm · Runde 29: Marktplatz-Thema als Themesong in allen 6 Stücken, weiche Fahrstuhl-Klänge · Runde 28: Einstellungen mit Lautstärkereglern (Sprechblasen in Runde 31 entfernt) · Runde 27: Deko blockiert Tiere, Kollisionsprüfung · Runde 26: ruhigere Tiere, Wegfindung, Einlagern im Stallgehege, zappelnde Beine, neue Pfützen · Runde 25: Hasenlöcher sofort zu, mehr Gras, dünnere Schatten · Runde 24: Wanted-Schild weg, Hasensymbol &amp; neuer Hasen-Takt, Briefkasten, Ziege statt Wolkenkamel, Tiger, Wege &amp; Pfützen · Runde 23: Start mit 1000 Edelsteinen · Runde 22: Layout-Werkstatt · Runde 21: Lager &amp; Tier-Rohstoffe, Brutkasten, Vögel · Runde 20: Laternen verschiebbar</p>
      </div>
      <ul class="changes">
        <li><strong>Runde 37 – Ausrüstung, Außenstellen &amp; Mund-Werkzeuge:</strong> Die Ausrüstung ist komplett neu gebaut, nach dem Vorbild des Pokémon-Musicals aus der 5. Generation (dort gibt es 100 Accessoires für Kopf, Gesicht, Ohren, Arme, Körper und Taille). Beim Ausstatter in Moosstadt (früher Sattler) gibt es jetzt 50 universelle Artikel für alle Tiere: Regenschirm, Sonnenbrille, Telefon, Rose, Blumenstrauß, Umhänge in Rot/Schwarz/Weiß, Zylinder, Strohhut, Cowboyhut, Hexenhut, Krone, Kochmütze, Narrenkappe, Zipfelmütze, Helm, Wikingerhelm, Barett, Diadem, Piratenhut, Flügel, Hula-Rock, Fliege, Krawatte, Schal, Latz, Schürze, Gürtel, Laterne, Mikrofon, E-Gitarre, Buch, Bratpfanne, Handtasche, Spazierstock, Hammer, Luftballon, Zauberstab, Brillen, Monokel, Schnurrbart, Clownsnase, Masken und mehr. Sättel, Pferdegeschirre und Hufschuhe gibt es nicht mehr. Jedes Teil hat Werte mit Vor- und Nachteilen (Angriff, Verteidigung, Leben, Geschwindigkeit, Ausdauer) und einen Stil (Cool, Drollig, Schick, Speziell). Jedes Tier kann jeden Artikel tragen, aber höchstens vier gleichzeitig; derselbe Artikel darf auf mehreren Tieren liegen. Die vier Ausrüstungsfelder im Tier-Fenster sind jetzt leer mit einem dicken grauen Plus gezeichnet; ein Klick legt einen Artikel an oder ab. Ziehst du einen Artikel aus dem Inventar auf das Tier, landet er genau an der Stelle, wo du ihn loslässt – zum Beispiel der Regenschirm auf dem Kopf des Tigers – und sitzt dort auch auf dem Hof, beim Tragen und Fallen, in Vorschaukarten, im Tier-Buch und im Wildpfad-Run. Angelegte Artikel kannst du auf der Vorschau mit Maus oder Finger verschieben. Die Außenstellen sind neu gestaltet: Winterhimmel und Berge wie auf der Farm, Steinbruch in kühlem Blaugrau, Holzfällerlager in warmem Braun/Grün, Erzsteinbruch in dunklem Violettgrau mit Gold-, Silber- und Kupferadern, dazu Schilder, Laternen, Lore, Schienen, Schneewehen und klar abgegrenzte Wege; alle Arbeitsplätze bleiben an derselben Stelle. Die zehn vierbeinigen Tiere halten Spitzhacke, Axt oder Holz jetzt im Maul und arbeiten damit: sechs Frames mit Ausholen, Abschwung, Treffer und Erholung, der Kopf geht mit; Huhn und Pfau arbeiten weiter mit Flügeln und Füßen. Feinschliff nach Prüfung: Werte werden aus allen vier Teilen zusammen gerechnet (Reihenfolge egal), Ausrüstung erscheint auch an den Außenstellen und auf allen Vorschaukarten, Artikel bleiben in der Tier-Vorschau immer sichtbar und greifbar, hohe Teile lassen sich auf dem Hof anklicken, und das Holz liegt erst auf dem Hackklotz, wenn es nicht mehr im Maul ist.<span class="tentative">provisorisch</span></li>
        <li><strong>Runde 36 – Sanftes Herunterfallen:</strong> Wenn du ein Tier loslässt, springt es nicht mehr sofort auf den Boden. Es fällt erst sanft aus der Handhöhe herunter (0,4 s), die Beine baumeln dabei langsamer weiter und das erschrockene Gesicht bleibt, bis es aufkommt. Beim Aufsetzen gibt es ein kleines Staubwölkchen und einen kurzen Hüpfer von zwei Pixeln. Sobald das Tier gelandet ist, schwebt eine halbe Sekunde lang ein kleines Herzchen über ihm nach oben. Über dem Stallgehege losgelassen wird das Tier wie bisher sofort eingelagert.<span class="tentative">provisorisch</span></li>
        <li><strong>Runde 35 – Erschrockene Tiere &amp; Absetz-Herzchen:</strong> Beim Hochheben baumeln die Beine langsamer (130 ms pro Frame statt 65 ms) und der Körper wiegt sich ruhiger. Alle zwölf Tiere schauen dabei erschrocken: zwei große weiße Augen mit winzigen, zuckenden Pupillen, sorgenvoll hochgezogene Brauen, ein kleiner offener Mund und ein Schweißtropfen – das darf ruhig etwas komisch aussehen. Sobald du das Tier sanft ablegst, schwebt eine halbe Sekunde lang ein kleines Herzchen über seinem Kopf nach oben und verblasst.<span class="tentative">provisorisch</span></li>
        <li><strong>Runde 34 – Truck, Motor, Musik &amp; Stadtleben:</strong> Der Truck ist jetzt ein roter Ford F-150 (92 × 48 Pixel) mit Crew-Cab, Chromgrill mit blauem Oval, eckigen Radläufen und Sechs-Speichen-Rädern. Der Auspuff ist ein echtes Rohr hinten unten; beim Fahren steigen die Abgaswolken aus dieser Spitze auf und ziehen nach hinten weg. Auf der Ladefläche stehen Pakete: Jeder Einkauf (Skins, Ausrüstung, Deko, Eier oder Brutkasten) legt eines dazu, höchstens fünf – der Truck zeigt sie in der Stadt und auf der Fahrt. Auf der Fahrt läuft die Musik des Zielorts nahtlos weiter (kein Aussetzer, kein Neustart bei Ankunft), und ein Motorbrummen liegt darüber; es folgt dem Soundeffekt-Regler. In der Stadt laufen Hund, Katze und Maus nicht mehr gerade über den unteren Bildrand, sondern auf Wegpunkten durch die Straßen und Gassen und hinter dem Truck hervor bzw. wieder dahinter zurück; mit einer Tiefenkarte verschwinden sie hinter Parkbänken, Ladenecken, Stufen, Laternen und Bäumen, statt davor zu laufen. Ein Hund schaut hinter der Parkbank nur mit dem Kopf hervor, eine Katze huscht hinter der Eierladen-Stufe durch. Vögel sitzen jetzt auch in der Stadt auf Dachfirsten, Laternen und dem Arena-Rand und fliegen hinter Häusern und Bäumen vorbei.<span class="tentative">provisorisch</span></li>
        <li><strong>Runde 33 – HUD oben links:</strong> In der ersten Reihe stehen jetzt Stein, Holz und Erz mit ihrer Menge; fährt man mit der Maus darüber, zeigt der Hinweis den aktuellen Ertrag pro Minute (pro arbeitendem Tier +3, mit zwei Tieren +6; +0, wenn kein Tier eingeteilt ist oder das Tageslimit bzw. Maximum erreicht ist). Daneben sitzt die Kiste für die Tier-Produkte und zeigt die belegten Plätze („Kiste 0 von 1440“); ist das Lager voll, steht dort zusätzlich „Lager voll“, und die Kiste leuchtet rot. Darunter folgen wie bisher die Edelsteine und das Hasensymbol: Es erscheint nur, solange die Hasen weg sind, und zeigt beim Drüberfahren „Die Hasen sind gerade auf Cooldown – sie kommen bald wieder.“ (ohne Zeitangabe).<span class="tentative">provisorisch</span></li>
        <li><strong>Runde 32 – Hofränder, Bäume &amp; Hover:</strong> Der Zaun steht jetzt ganz außen an den Bildrändern – links, rechts und unten –, sodass der Hof die ganze Fläche ausfüllt; Tiere, Gras, Hasen, Deko und Wege nutzen den neuen Platz. In der Layout-Werkstatt gibt es 12 Bäume in vier Formen mit je drei Größen (Schneebaum, Tanne, Birke, Eiche) und 10 verschiedene Büsche (Schneebusch, Beerenbusch, Ilexbusch, Heidebusch, teils in mehreren Größen); Kollisionen richten sich nach der Größe. Der Briefkasten lässt sich wie das Lager mit Maus oder Finger verschieben (auch in der Layout-Werkstatt und im gespeicherten Layout) und öffnet per Klick weiter die Post. Hover ist einheitlich: Tiere, Scheune, Haus, Lager, Brutkasten, Briefkasten und Gehege tragen dieselbe weiße Umrandung mit Schein; beim Gehege ist sie dynamisch und folgt nur den Teilen der Gehegetiere, die über den Gehegerand schauen – die alten Ellipsen sind weg. Das feste Stadtschild ist entfernt; fährt man über den linken Ausgang, erscheint kurz ein Schild „Zur Stadt“, über dem unteren Tor „Zur Mine“, und beides verschwindet sofort beim Wegfahren. Aus dem Schornstein des Hauses steigt bewegter Rauch, der mit demselben Wind wie die Schneeflocken mal nach links, mal nach rechts zieht.<span class="tentative">provisorisch</span></li>
        <li><strong>Runde 31 – Hof, Lager &amp; Ausrüstung:</strong> Das Hasensymbol neben den Edelsteinen ist jetzt ein schlichter kleiner Hase ohne Sanduhr und ohne Zeitangabe im Tooltip; es verschwindet, sobald die Hasen auf dem Feld sind, und ist nur da, solange sie weg sind. Die zufälligen Sprechblasen über den Tieren (Runde 28) sind komplett entfernt. Das Lager für Tier-Produkte fasst jetzt 1440 Teile, und jedes arbeitende Tier liefert nur noch 1 Produkt pro Minute (statt pro Sekunde) – mit zwei Tieren reicht das für 12 Stunden, mit zehn Tieren ist es nach rund 2,5 Stunden voll. Stein, Holz und Erz liegen separat an den Außenstellen (je bis 999.999, kein Ausbau); jede Station sammelt höchstens 300 Rohstoffe pro Tag, ein Rohstoff kommt etwa alle 20 Arbeitssekunden pro Tier, und oben links steht kein „Lager voll“ mehr. Alle Fress-Animationen sind überarbeitet: Gesichter, Augen, Nasen und Münder wandern jetzt als Ganzes mit dem Kopf mit, nichts bleibt mehr hängen oder wird abgeschnitten (Tiger, Schaf, Schwein, Kuh, Hund, Ziege, Moosrind, Pfau, Pferd, Katze, Huhn). Haupthaus und Scheune sind neu gezeichnet (gemütliches Wohnhaus mit warmen Fenstern und Schornstein, rote Gambrel-Scheune mit großen Toren und Heuluke), die Hoftöne sind weicher und winterlicher. Ein Klick aufs Haupthaus öffnet das Haus-Menü: Spielername ändern, Einstellungen öffnen, Platzhalter für den eigenen Charakter und das Inventar aller Tier-Ausrüstung. Im Tier-Fenster sitzen unter der Idle-Animation vier Ausrüstungsplätze nebeneinander (Kopf/Hut, Rücken/Sattelgeschirr, Körper/Gürtel, Füße/Schuhe) mit grauen Platzhalter-Symbolen; Ausrüstung lässt sich hineinziehen oder antippen, darunter steht das scrollbare Inventar für dieses Tier. Der Sattler hat jetzt 55 Teile: 12 Hüte, 11 neue Rückenstücke, die bisherigen Geschirre als Gürtel und Schuhe für alle.<span class="tentative">provisorisch</span></li>
        <li><strong>Wildpfad-Run (Runde 30):</strong> In der Arena in Moosstadt startet der erste Run: Wähle eines deiner Tiere und zahle 6 Edelsteine Eintritt. Dann erkundest du in höchstens 4 Minuten vier Gebiete – Brombeerhain, Steinbruch-Klamm, Moosforst und Frostlichtung – mit 8 Kämpfen gegen 6 Gegnertypen (darunter zwei Elite-Gegner) und dem Boss Frostriese. Die fünf Tierwerte treiben alles an: Leben wird zu Lebenspunkten, Angriff zu Schaden, Verteidigung zu Schutz, Geschwindigkeit zu Angriffstempo und Reisezeit, Ausdauer zu Spezialangriffen. Job, Ausrüstung, Skins und eine Spezialfähigkeit pro Tier (mit kleinen Passiven) wirken mit. Nach Kämpfen gibt es Beute: Rohstoffe, Tier-Produkte und Edelsteine; Ereigniskarten und die Wunsch-Blase nutzen sechs Symbole (Futter, Schlaf, Arbeit, Geschenk, Herz, Spielen). Der Beutel wird bei Sieg, Tod, Zeitablauf oder Aufgabe immer gesichert: Stein, Holz und Erz wandern ins separate Außenlager, Tier-Produkte ins Lager (Überlauf wird zu Edelsteinen), übrige Rationen zu Edelsteinen. Ruhm, Touren, Siege und Bestzeit bleiben im Browser gespeichert; das Tier selbst bleibt unverletzt und Ausrüstung geht nicht verloren.<span class="tentative">provisorisch</span></li>
        <li><strong>Marktplatz-Thema als Themesong:</strong> Alle sechs Musikstücke sind jetzt Variationen desselben Marktplatz-Themas: ein achttaktiges, singbares Motiv in D-Dur mit der Akkordfolge I6/9–vi–IV–V | I6/9–vi–ii–V und weichen Jazz-Akkorden (6/9, maj7, m9, 13). Jedes Gebiet hat seinen eigenen Klang: Morgenwiese (C-Dur, 80 BPM, Nylon-Gitarre), Stalllaterne (G-Dur, 78 BPM, Rhodes), Abendrot (F-Dur, 68 BPM, Musikdose), Marktplatz (D-Dur, 102 BPM, Bossa mit Vibrafon), Glockenstraße (A-Dur, 110 BPM, Swing mit Flöte) und Wintermarkt (Bb-Dur, 92 BPM, Glockenspiel). Die Marktplatz-Musik wurde neu instrumentiert: statt Akkordeon und Holzblock nun Rhodes, Vibrafon, Nylon-Gitarre, Kontrabass, weiche Bürsten und Shaker. Alles wird weiterhin ohne Dateien direkt im Browser erzeugt; die Auswahl unter der Szene bleibt gleich.<span class="tentative">provisorisch</span></li>
        <li><strong>Einstellungen (Runde 28, Sprechblasen in Runde 31 entfernt):</strong> Der Knopf „Einstellungen“ oben rechts öffnet ein kleines Menü: Dort lässt sich die Lautstärke von Musik und Soundeffekten getrennt regeln (0–100 %). Die Einstellungen bleiben in diesem Browser gespeichert. „Musik an/aus“ schaltet nur die Musik stumm; Umgebungsgeräusche und die Kuhglocke am Eierladen folgen dem Soundeffekt-Regler.<span class="tentative">provisorisch</span></li>
        <li><strong>Deko blockiert Tiere:</strong> Aufgestellte Deko ist jetzt fest. Tiere laufen nicht mehr durch Schneemann, Heuballen, Vogelscheuche, Bank, Tannenkasten oder Schlitten, sondern umrunden sie mit der Wegfindung. Deko lässt sich nicht mehr auf ein Tier stellen oder dorthin ziehen; auch Gebäude, Laternen und der Brutkasten dürfen nicht auf Deko geschoben werden. Gras unter Deko verschwindet, und laufende Tiere suchen sich sofort einen neuen Weg. Die Tiere bleiben gleich groß, denn der Hof hat auch mit Deko genug Platz.<span class="tentative">provisorisch</span></li>
        <li><strong>Ruhigere Tiere, Wegfindung &amp; neue Pfützen:</strong> Die Tiere verteilen sich besser, laufen kürzer und seltener umher und schlafen länger (9–15 Sekunden). Wer im Schlaf von einem anderen Tier angestupst wird, wacht auf. Mit einer kleinen Raster-Wegsuche laufen Tiere um Haus, Scheune, Gehege, Laternen und Bäume herum. Hasen laufen ohne Kollision durch die anderen Tiere. Tiere lassen sich jetzt über dem Stallgehege einlagern (nicht mehr über der Scheune) und zappeln beim Ziehen mit den Beinen in der Luft. Die Schlammpfützen haben einen unregelmäßigen Rand, Reflexe und feine Wellen; die zweite ist gespiegelt.<span class="tentative">provisorisch</span></li>
        <li><strong>Hasenlöcher, mehr Gras &amp; dünnere Schatten:</strong> Jedes Hasenloch schließt sich sofort, sobald sein Hase herausgeklettert ist – nicht erst beim Abgang. Auf der Wiese wachsen jetzt bis zu 22 Grasbüschel, gleichmäßig über alle Bereiche verteilt, dazu mehr kleine Grashalme im Hintergrund. Die Schatten von Wohnhaus und Scheune sind deutlich dünner, heller und in derselben Farbe wie die Tierschatten; die dicken dunklen Ränder sind weg.<span class="tentative">provisorisch</span></li>
        <li><strong>Wanted-Schild entfernt, Hasensymbol neu:</strong> Das Wanted-Schild am Zaun ist komplett weg. Oben links neben den Edelsteinen sitzt jetzt ein kleines Hasensymbol: zwei Hasengesichter nebeneinander, ein Herz und eine Sanduhr. Fährt man mit der Maus darüber, zeigt der Hinweis an, wann die Hasen wiederkommen (Runde 31: ersetzt durch einen schlichten Hasen ohne Zeitangabe, der nur sichtbar ist, solange die Hasen weg sind).<span class="tentative">provisorisch</span></li>
        <li><strong>Hasen-Takt &amp; 6 Edelsteine:</strong> Nach jedem Neuladen sind die Hasen sofort da. Jeder Hase bringt 3 Edelsteine, beide zusammen 6. Nach der Abgabe startet der 15-Minuten-Takt; für den Spieltest kommen die nächsten beiden Besuche schon nach je 1 Minute, danach ist der dritte Besuch erst nach ca. 40 Minuten fällig (die 15 + 15 Minuten summieren sich).<span class="tentative">provisorisch</span></li>
        <li><strong>Briefkasten mit Post:</strong> Am Weg steht ein kleiner Briefkasten mit Pfosten, Schnee und rotem Fähnchen. Ein Klick öffnet ihn: Oben steckt eine große Zeitschrift im Einwurf, das Fähnchen lässt sich hoch- und herunterklappen, und die Nachrichten (darunter das „Mooswinkel Magazin“) sind auf dem Leseblatt lesbar.<span class="tentative">provisorisch</span></li>
        <li><strong>Ziege statt Wolkenkamel:</strong> Das seltene Wolkenkamel ist durch eine gewöhnliche Ziege ersetzt: cremefarbenes Fell mit braunen Flecken, Hörner, Schlappohren, Ziegenbart, rotes Halsband mit Glöckchen und gelbe waagerechte Pupillen. Sie ist häufig, bringt Ziegenmilch und trägt Ziegengeschirr oder Ziegenhufe; Werte, Tier-Buch, Arena und Rathaus sind angepasst.<span class="tentative">provisorisch</span></li>
        <li><strong>Tiger, Wege &amp; Pfützen:</strong> Der Tiger hat ein breiteres Gesicht, weiter hinten stehende, unterschiedliche Hinterpfoten und dickere Pfoten. Die Wege im Hof sind jetzt eine durchgehende, fließende Textur ohne übereinanderliegende Stücke – auch beim Verschieben der Häuser. Die Pfützen laufen nicht mehr umher: Sie verschwinden nach 20–30 Sekunden sanft, tauchen woanders wieder auf, es gibt höchstens zwei und immer mindestens eine.<span class="tentative">provisorisch</span></li>
        <li><strong>1000 Edelsteine zum Start:</strong> Du beginnst jede Sitzung mit 1000 Edelsteinen in der Leiste oben links. Damit kannst du dir im Laden Skins und Deko, beim Sattler Ausrüstung und im Eierladen Eier und den Brutkasten sofort kaufen. Die Anzeige im Rathaus unter „Edelsteine“ zählt Startguthaben und Ausgaben mit.<span class="tentative">provisorisch</span></li>
        <li><strong>Layout-Werkstatt:</strong> Oben rechts in der Szene gibt es jetzt den Knopf „Layout“ (auch im Debug-Menü). Er öffnet ein kleines Menü über der Szene. Dort ist eine Liste (Dropdown) mit allen Grafiken: Schneebaum, Tanne, Schneebusch und Schneefleck kannst du herausziehen oder anklicken und beliebig oft auf dem Hof platzieren; ein Klick auf „Neuer Weg“ baut mit jedem Klick in den Hof einen eigenen Weg. Wohnhaus, Scheune, Stallgehege, beide Laternen, das Lager und der Brutkasten lassen sich aus der Liste ziehen oder direkt im Bild verschieben (die bekannten Regeln bleiben: nichts überlappen, Wege bleiben verbunden). Im Reiter „Stadt“ schiebst du die ganze Stadt mit der Maus oder dem Regler nach links und rechts.<span class="tentative">provisorisch</span></li>
        <li><strong>Layout speichern &amp; weitergeben:</strong> Jede Änderung wird automatisch in diesem Browser gespeichert und ist nach dem Neuladen wieder da. Unter „Zum Weitergeben (JSON)“ stehen „Kopieren“ und „Als Datei herunterladen“: Schickst du mir den Text oder die Datei, baue ich dein Layout in der nächsten Runde fest ein. Mit „Datei laden“ holst du ein gespeichertes Layout zurück, mit „Alles zurücksetzen“ gilt wieder der Ausgangszustand.<span class="tentative">provisorisch</span></li>
        <li><strong>Lager &amp; Tier-Rohstoffe:</strong> Jedes der zwölf Tiere sammelt beim Arbeiten (draußen an einer Station oder mit Job „Arbeiten“ auf dem Hof) einen eigenen Rohstoff – Kuh Milch, Katze Fundstück, Hund Stock, Huhn Samen, Schaf Wolle, Schwein Trüffel, Alpaka Feinwolle, Pfau Feder, Pferd Mähnenhaar, Moosrind Moos, Tiger Goldhaar, Ziege Ziegenmilch. Im Test läuft das mit 1 Stück pro Sekunde. Auf dem Hof steht jetzt ein kleines Lager aus ein paar Kisten mit Fass und Sack: Ein Klick öffnet es und zeigt alle Rohstoffe, Ziehen verschiebt die Kisten wie eine Laterne. Oben links steht nur noch, wie viel Lagerkapazität frei ist (60 Plätze); ist das Lager voll, kommt nichts mehr rein. Auch Stein, Holz und Erz aus den Außenstellen landen im Lager.<span class="tentative">provisorisch</span></li>
        <li><strong>Tiere entfernen (nur für dich):</strong> Im Debug-Menü gibt es unten die Liste „Tiere entfernen“: Mit einem Klick verschwindet ein Tier aus der Farm (auch aus Arbeit und Gehege), mit „Zurückholen“ oder „Alle Tiere zurückholen“ ist es wieder da. Die Auswahl bleibt in diesem Browser gespeichert.<span class="tentative">provisorisch</span></li>
        <li><strong>Brutkasten &amp; Laden-Seiten:</strong> Im Laden blätterst du jetzt mit ‹ › zwischen Seiten um: „Skins“ und „Deko“. Der Eierladen hat die Seiten „Eier kaufen“ und „Brutkasten“. Dort kaufst du einmalig den Brutkasten; danach steht er auf dem Hof, und gekaufte Eier wandern in den Brutkasten, brüten nacheinander aus (ca. 25 Sekunden) und werden als „Geschlüpft“ geführt. Auf dem Hof siehst du am Kasten das Ei im Glasfenster, das Fortschrittsbalken und Glühen zeigen, welches Ei gerade dran ist.<span class="tentative">provisorisch</span></li>
        <li><strong>Vögel:</strong> Es gibt jetzt sechs Arten (Meise, Spatz, Zeisig, Krähe, Taube, Rotkehlchen), manchmal gemischt. Ab und zu setzt sich ein Vogel für ein paar Sekunden auf das Haus- oder Scheunendach und fliegt dann weiter. Weit hinten in der Ferne ziehen schwarze Schwärme in V-Form über den Himmel und verschwinden hinter Bäumen. Klickst du auf die Stadt, lösen sich alle Vögel auf und fliegen nicht mit dem Truck mit.<span class="tentative">provisorisch</span></li>
        <li><strong>Deko überall:</strong> Die Hitboxen der Deko sind neu: Bank, Schneemann und Co. lassen sich bis direkt an den Zaun stellen – hinten, links, rechts und an den vorderen Zaun –, aber nie auf den Zaun. Auch neben Haus, Scheune, Trog, Laternen und Kisten ist mehr Platz, weil nur noch der echte Standplatz zählt.<span class="tentative">provisorisch</span></li>
        <li><strong>Laternen verschieben:</strong> Die zwei Laternen am Weg sind jetzt echte, bewegliche Gegenstände. Du kannst sie mit Maus oder Finger anfassen und wie Haus, Scheune und Gehege an eine andere Stelle ziehen – eine Vorschau zeigt grün (gültig) oder rot (ungültig). Gültig ist es überall auf der Wiese außer auf den Wegen, in Toren und Schildern, in Gebäuden, Eingängen oder zu nah an der anderen Laterne. Am neuen Platz leuchten Lichtkreis und Halo, Tiere laufen nicht durch den Pfosten, und Pfützen, Gras und Hasenlöcher meiden ihn. Die alten abgelaufenen Stellen im Hintergrund gibt es nicht mehr.<span class="tentative">provisorisch</span></li>
        <li><strong>Wege immer verbunden:</strong> Der Hauptweg (unteres Hoftor → Haustür), der Stichweg zur Scheune und der Stadtweg vom linken Tor enden jetzt immer exakt auf dem Hauptweg – es gibt keine Lücke mehr. Steht ein Gebäude, der Trog oder ein Tor im Weg, sucht sich der Weg einen Bogen um das Hindernis herum, statt quer durch zu laufen. Ein Gebäude darf auch nicht mehr auf eine Laterne geschoben werden.<span class="tentative">provisorisch</span></li>
        <li><strong>Hasen aus dem Loch:</strong> Die Hasen erscheinen nicht mehr aus dem Nichts. Dort, wo sie auftauchen, wölbt sich erst ein kleiner Erdhügel auf, Erde fliegt in Krümeln, das Loch öffnet sich und die Hasen klettern nacheinander heraus – der Erdbrand liegt dabei vor ihrem Körper, sodass sie wirklich aus dem Loch steigen. Die zwei Löcher entstehen an zufälligen Plätzen auf der Wiese, mit Abstand zueinander und nicht auf den Wegen, nicht bei Tieren, Gras, Pfützen oder Deko.<span class="tentative">provisorisch</span></li>
        <li><strong>Hasen streunen umher:</strong> Nach dem Herausklettern bleiben die Hasen nicht mehr am Loch sitzen, sondern hüpfen in weiten Sätzen über die ganze Wiese, bis du sie antippst (sie meiden Gebäude, Gehege, Tore und den Zaun). Ist ein Hase angetippt, wartet er an Ort und Stelle auf den zweiten; danach suchen sie sich wie gehabt, feiern ihre Romanze und hüpfen durchs Tor. Sind sie weg, schließen sich die Löcher wieder.<span class="tentative">provisorisch</span></li>
        <li><strong>Hasen-Edelsteine:</strong> Beim Antippen eines Hasen erscheint der Edelstein nicht mehr in einem dunklen Kasten, sondern ploppt kurz als reines Sprite über dem Hasen auf – klein, nie größer als der Hase. Danach fliegt er mit Schwung auf einer Kurve nach oben links zur Edelstein-Leiste, mit kleinen Funkelspuren im Rücken. Erst wenn er dort ankommt, verschwindet er, die Zahl springt um +3 (jeder Hasen-Edelstein ist 3 wert), ein kleines „+3“ blinkt auf und das Leisten-Feld pulsiert.<span class="tentative">provisorisch</span></li>
        <li><strong>Cooldown ab Abgabe:</strong> Sobald beide Hasen angetippt sind und beide Edelsteine in der Leiste angekommen sind, läuft der 15-Minuten-Cooldown für den nächsten Besuch los – nicht erst, wenn die Hasen ihre Romanze gefeiert haben und durchs Tor hinausgehoppelt sind. Die Hasen machen ihre Verabschiedung trotzdem zu Ende, und der nächste Besuch kommt, sobald die Zeit um ist und du auf dem Hof bist.<span class="tentative">provisorisch</span></li>
        <li><strong>Musik &amp; Atmosphäre (Grundlage):</strong> Für den Hof und die Stadt gibt es je drei Stücke, die komplett im Browser erzeugt werden (keine Dateien, kein Netz). Seit Runde 29 sind alle sechs Varianten desselben Marktplatz-Themas. Der Hof klingt ruhig und warm (Nylon-Gitarre, Musikdose, sanfte Akkorde), die Stadt etwas lebhafter (Vibrafon, Rhodes, Flöte, Glockenspiel, leichte Percussion). Unter der Szene wählst du je Gebiet eines von drei Stücken und schaltest die Musik an oder aus. Ganz leise im Hintergrund: in der Stadt ab und zu Kinderlachen, ein fernes Auto oder eine Tür, auf dem Hof Vogelzwitschern und eine einzelne Kuhglocke.<span class="tentative">provisorisch</span></li>
        <li><strong>Stadtboden neu:</strong> Statt der aschegrauen Fläche gibt es grüne Wiesen, auf denen der Schnee wie Zuckerguss liegt (dicke weiße Kappe mit Tropfen an der Oberkante). Straßen und Plätze sind echte Pflastersteine in Reihen, mit Fugen, Licht- und Schattenkanten und Schneeresten am Rand.<span class="tentative">provisorisch</span></li>
        <li><strong>Laternen, Gewächse, Skyline:</strong> Die Laternen stehen jetzt an den Straßenrändern statt mitten auf dem Platz und leuchten warm. Auf den Wiesen wachsen mehr Büsche, Bäume, Tannen, Blumen und Gras. Hinter der Stadt steht eine dichte Reihe Häuser mit Giebeln, Schornsteinen, Fenstern und zwei Türmen – Moosstadt wirkt wie eine große Stadt.<span class="tentative">provisorisch</span></li>
        <li><strong>Eislaufbahn:</strong> Der zugefrorene See liegt weiter hinten im Bild, die Größe bleibt gleich; Läufer, Bänke und Zuschauer sind mitgewandert.<span class="tentative">provisorisch</span></li>
        <li><strong>Kuh &amp; Alpaka:</strong> Der Schwanz der Kuh ist dünner und kürzer. Das Alpaka hat einen schlankeren Hals und statt des klobigen Hänge-Schwanzes einen kleinen rosa Puschelschwanz.<span class="tentative">provisorisch</span></li>
        <li><strong>Köpfe bewegen sich als Ganzes:</strong> Beim Fressen senkt jetzt jedes Tier den ganzen Kopf als ein Stück – Ohren, Hörner, Mähne und Gesicht bleiben zusammen, der Hals beugt sich mit. Auch Katzewaschen, Hundepfote lecken und Schaf-Mähen bewegen den Kopf separat statt das Gesicht zu verbiegen.<span class="tentative">provisorisch</span></li>
        <li><strong>Kuhglocke am Eierladen:</strong> Statt der hohen Klingel ertönt eine weiche, tiefe Kuhglocke mit zwei Schlägen und langem Nachschwingen.<span class="tentative">provisorisch</span></li>
        <li><strong>Rathausuhr:</strong> Die Uhr zeigt die aktuelle Uhrzeit aus deinem Gerät. Stunden-, Minuten- und ein roter Sekundenzeiger laufen sichtbar mit.<span class="tentative">provisorisch</span></li>
        <li><strong>Gebäude verschieben:</strong> Haus, Scheune und Stallgehege lassen sich wie Tiere anklicken, festhalten und an einen anderen Ort auf dem Hof ziehen. Beim Ziehen erscheint ein halbtransparentes Vorschaubild mit grünem oder rotem Rahmen; ein roter Platz springt beim Loslassen zurück. Die Wege hängen an den Gebäuden: Der Hofweg führt vom unteren Tor zur Haustür, ein Stichweg zum Schuppen und der Fußweg vom linken Stadttor zum Hofweg – alle Wege werden in einem Zug neu gezeichnet, erst Ränder, dann Flächen, dann Kern, sodass kein Weg über dem anderen hängt. Hof- und Schuppenfläche, Schatten und Kontaktflächen wandern mit. Tiere weichen dem Gebäude an seinem neuen Platz aus; vor Eingänge, Tore, Schilder und die Deko-Kiste darf kein Gebäude, und es muss ganz im Hof sichtbar bleiben.<span class="tentative">provisorisch</span></li>
        <li><strong>Gehege zeigt höchstens 2 Tiere:</strong> Egal wie viele Tiere im Stallgehege wohnen – herum laufen nur zwei. Automatisch sind das die mit dem höchsten Level (Kampfwert). Im Gehege-Fenster kannst du mit „Anzeigen“ selbst zwei Tiere auswählen; „Automatisch“ stellt die Top 2 wieder her. Die übrigen warten unsichtbar im Stall.<span class="tentative">provisorisch</span></li>
        <li><strong>Gras wächst und wird abgefressen:</strong> Statt grüner Funken beim Fressen wachsen jetzt echte Grasbüschel auf der Wiese – in drei Sorten und vier Wachstumsstufen, im Stil der Bäume. Sie tauchen zufällig auf, gern in den Ecken, wandern ab und zu woandershin und lassen sich nicht auf feste Plätze festnageln. Hungernde Tiere suchen sich ein reifes Büschel, laufen hin und fressen es Bissen für Bissen ab; ist es kahl, verschwindet es und wächst anderswo neu.<span class="tentative">provisorisch</span></li>
        <li><strong>Futter geben:</strong> Der Knopf „Futter geben“ oben rechts in der Szene lässt bis zu vier frische Grasbüschel wachsen und schickt bis zu vier freie Tiere zum Fressen hin.<span class="tentative">provisorisch</span></li>
        <li><strong>Sattler erweitert:</strong> Statt drei Sätteln gibt es jetzt 32 Teile: Sättel (nur fürs Pferd), Geschirr (für die meisten Tiere) und Schuhe (für alle). Jedes Teil hat Vor- und Nachteile – zum Beispiel „+2 Tempo, −1 Verteidigung“ – und wird direkt am Tier gezeichnet: der Sattel sitzt auf dem Rücken, das Geschirr liegt als Band mit Brustriemen und Schnalle an, die Schuhe sitzen an den Füßen. Pro Platz ist ein Teil angelegt; gekaufte Teile lassen sich im Sattler anlegen und ablegen.<span class="tentative">provisorisch</span></li>
        <li><strong>Laden mit Deko:</strong> Im Laden in Moosstadt gibt es zusätzlich Deko für den Hof: Schneemann, Heuhaufen, Vogelscheuche, Bank, Pflanzkasten und Schlitten (je 1 Edelstein, auch mehrfach). Gekaufte Deko liegt in der Geschenkkiste unten links auf dem Hof.<span class="tentative">provisorisch</span></li>
        <li><strong>Deko-Kiste, Ziehen &amp; Einlagern:</strong> Die Geschenkkiste unten links zeigt, wie viel Deko noch drin ist. Ein Klick öffnet die Kiste; „Aufstellen“ setzt ein Stück auf einen freien Platz im Hof. Aufgestellte Deko lässt sich wie Tiere anfassen und verschieben. Lässt man Deko über der Scheune los, wandert sie zurück in die Kiste; die Scheune leuchtet auf und der Hinweis „In der Scheune lagern“ erscheint. Tiere werden seit Runde 26 über dem Stallgehege eingelagert: Das Gehege leuchtet auf und der Hinweis „Im Stallgehege lagern“ erscheint.<span class="tentative">provisorisch</span></li>
        <li><strong>Tiger neu gezeichnet:</strong> Der Tiger hat jetzt einen langen, tiefen Körper mit schwerer Schulter, runden Kopf mit kurzer Schnauze, runde dunkle Ohren mit hellem Fleck, weiße Backenbart-Beule mit dunklen Balken, kräftige Beine mit Pfoten und einen dicken, geringelten Schwanz mit schwarzer Spitze. Die Streifen sind keine dünnen Striche mehr, sondern keilförmige Balken, die zur Bauchseite schmaler werden – an Rücken, Schulter, Keule, Bein, Kopf und Schwanz. Dazu weiße Unterseite, gelbe Lichter oben und rotbraune Schatten unten.<span class="tentative">provisorisch</span></li>
        <li><strong>Schwein schlanker:</strong> Das Schwein ist deutlich schmaler und hat klare Beine mit gespaltenen Hufen, einen runden Rüssel mit Scheibe und Nüstern, ein kleines Auge und ein weiches, nach vorn geklapptes Schlappohr statt der spitzen Ohren. Die Schlammflecken sind nur noch kleine Tupfer.<span class="tentative">provisorisch</span></li>
        <li><strong>Kleineres Stallgehege:</strong> Das Gehege rechts neben dem Schuppen ist von 110 × 64 auf 86 × 50 Pixel geschrumpft. Zaun, Tor, Heuraufe und Wassertrog sind mitgeschrumpft, die Tiere im Gehege laufen weiter sicher darin umher. Rechts ist damit mehr Luft zwischen Schuppen, Gehege und Zaun.<span class="tentative">provisorisch</span></li>
        <li><strong>Wandernde Schlammpfützen:</strong> Die zwei Pfützen auf der Wiese kleben nicht mehr fest. Alle 15 bis 33 Sekunden sucht sich eine einen neuen freien Platz auf der Wiese und schlittert mit einem kleinen Wackeln dorthin. Ist das Schwein gerade auf dem Weg zu einer Pfütze oder suhlt sich darin, wartet sie, bis es fertig ist.<span class="tentative">provisorisch</span></li>
        <li><strong>Fahrtrichtung:</strong> Der Truck fährt jetzt nach links in die Stadt – dorthin, wo Moosstadt liegt. Der Rückweg nimmt die bisherige Fahrt und fährt nach rechts zum Hof zurück.</li>
        <li><strong>Zurück zum Hof:</strong> Der Knopf oben in der Stadt ist weg. Stattdessen steht der rote Truck unten am Eingang der Stadt, wo der Weg beginnt. Ein Klick auf den Truck (oder auf das Schild „Zurück zum Hof“ darüber) startet die Heimfahrt.<span class="tentative">provisorisch</span></li>
        <li><strong>Dächer richtig herum:</strong> Rathaus, Glockenturm, Laden, Sattler und die Häuser im Hintergrund hatten die Dächer falsch herum: breit oben, schmal unten. Jetzt liegt der First schmal oben und die Traufe breit unten – wie bei echten Dächern.</li>
        <li><strong>Eierladen ist ein Ei:</strong> Der Eierladen ist jetzt ein großes, weißes Riesenei mit rosa-roten Sprenkeln, warm beleuchteten Fenstern, einer runden Luke oben und einer Tür mit Herz-Ausschnitt. Schnee liegt auf der Eispitze, Korb und Huhn stehen daneben.<span class="tentative">provisorisch</span></li>
        <li><strong>Tür geht auf beim Drüberfahren:</strong> Fährt man mit der Maus über eine Haustür (Rathaus, Arena, Laden, Sattler, Eierladen), schwingt die Tür auf und man schaut in ein dunkles Inneres. Beim Wegbewegen geht sie wieder zu.<span class="tentative">provisorisch</span></li>
        <li><strong>Plaketten auf Dachhöhe:</strong> Die Namensschilder der fünf Gebäude sitzen jetzt oben am Dach, nicht mehr unten. So bleiben die Türen frei sichtbar und anklickbar.</li>
        <li><strong>Klingel am Eierladen:</strong> Beim Betreten des Eierladens läutet eine Ladenglocke: „klingeling“. Der Ton wird direkt im Browser erzeugt, ohne Datei.<span class="tentative">provisorisch</span></li>
        <li><strong>Menschen in der Stadt:</strong> Beim Sattler steht jemand und sattelt ein Pferd. Vor dem Rathaus hält jemand am Rednerpult eine Rede. An der Arena hebt jemand sein Schwert hoch, fuchtelt damit und prüft die Klinge. Beim Laden und beim Eierladen steht niemand.<span class="tentative">provisorisch</span></li>
        <li><strong>Eislaufbahn im Hintergrund:</strong> Zwischen Rathaus und Arena liegt ein zugefrorener See. Sechs Leute – Große und Kinder – laufen hin und her Schlittschuh. Links und rechts stehen Bänke mit Zuschauern, drumherum sind Tannen, runde Bäume und Büsche. Dazu stromern ab und zu ein Hund, eine Katze und eine Maus über den Platz.<span class="tentative">provisorisch</span></li>
        <li><strong>Stadtschild mit Pfeil:</strong> Das Schild „STADT“ am linken Tor ist jetzt ein Pfeil-Schild mit abgerundeten Ecken. Die Spitze zeigt nach links – dorthin, wo die Stadt liegt. Schnee liegt auf der Kante, eine kleine Eiszapfe hängt darunter.<span class="tentative">provisorisch</span></li>
        <li><strong>Linkes Tor neu:</strong> Der Erdweg liegt jetzt unter dem Zaun statt darüber, und die Zaunlatten haben eine saubere Lücke. Zwei kräftige Torpfosten im selben Holz wie der Zaun rahmen die Öffnung. Vom Tor führt ein eigener Pfad über den Hof bis zum Hauptweg.</li>
        <li><strong>Edelsteine in eigener Zeile:</strong> Die Edelstein-Sammlung mit sechs Symbolen und der „Beutel“ sind weg. Unter Stein, Holz und Erz steht jetzt eine eigene Zeile: ein Edelstein-Symbol und daneben die Zahl, wie viele Edelsteine du gerade hast. Die Zahl pulst kurz, wenn ein Hase einen bringt.<span class="tentative">provisorisch</span></li>
        <li><strong>Außenstellen neu gezeichnet:</strong> Links liegt der Steinbruch mit gemeißelten Felsblöcken, Geröllplatz und einem Stapel behauener Quadersteine. In der Mitte steht jetzt das Holzfällerlager mit spitzen Tannen, Holzstapel, Hackplatz, Stümpfen und einer Axt im Stumpf. Rechts liegt der Erzsteinbruch: dunkler Fels mit goldenen, silbernen und kupfernen Erzadern und Erzkörnern, ein Stollen mit Holzrahmen und eine Lore voller Erz. Alles im 2,5D-Pixel-Stil mit Licht von links oben, Schnee und Schatten.<span class="tentative">provisorisch</span></li>
        <li><strong>Holzfällerlager und Erzsteinbruch getauscht:</strong> Das Holzfällerlager ist von rechts in die Mitte gezogen, der Erzsteinbruch von der Mitte nach rechts. Wege, Schilder und Arbeitsplätze sind angepasst.</li>
        <li><strong>Tannen mit Spitze:</strong> Alle Tannen – am Horizont und hinter dem Holzfällerlager – laufen oben wieder spitz zu und tragen eine Schneespitze. Keine ist mehr abgesägt.</li>
        <li><strong>Tiger (legendär):</strong> Ein neues legendäres Tier lebt auf dem Hof: orangefarbenes Fell mit schwarzen Streifen, weiße Schnauze und Brust, Ringelschwanz und runde Ohren. Er läuft, frisst, schläft, arbeitet mit Spitzhacke und Axt – und steht in der Arena mit dem höchsten Kampfwert ganz oben. Im Tier-Buch hat er eine eigene Doppelseite mit dem Abzeichen „Legendär“.<span class="tentative">provisorisch</span></li>
        <li><strong>Höchstens 10 Tiere auf dem Hof:</strong> Es gibt jetzt zwölf Tiere, aber nur zehn dürfen gleichzeitig auf dem Hof leben (dazu zählen auch Tiere, die draußen arbeiten). Die anderen wohnen im geschlossenen Stallgehege.</li>
        <li><strong>Stallgehege:</strong> Rechts neben dem Schuppen steht ein neues, rundum geschlossenes Gehege aus Holzzaun mit Tor, Riegel, Heuraufe, Wassertrog und Schnee auf den Pfosten. Ein Klick auf das Gehege öffnet die Liste aller Tiere: „Ins Gehege“ schickt ein Tier hinein, „Auf den Hof holen“ holt es zurück, solange der Hof weniger als zehn Tiere hat. Im Gehege laufen die Tiere nur innerhalb des Zauns umher und lassen sich nicht auf den Hof ziehen. Eine zugewiesene Arbeit endet beim Umzug ins Gehege; im Arbeits-Fenster steht bei Gehegetieren „Im Gehege“.<span class="tentative">provisorisch</span></li>
        <li><strong>Edelsteine ohne Limit:</strong> Es gibt keine Obergrenze von sechs Edelsteinen mehr. Die Edelstein-Anzeige startet bei 0 und jeder antippbare Hase bringt einen Edelstein – so oft du willst, auch weit über sechs hinaus. Die sechs Sorten (Rubin, Saphir, Smaragd, Bernstein, Amethyst, Diamant) werden weiter als Sammlung geführt: Jede Sorte zählt beim ersten Fund, danach wächst nur noch die Zahl. Hasen kommen jetzt immer wieder zu Besuch. Auch Dungeons und andere Belohnungen können später einfach Edelsteine bringen.</li>
        <li><strong>Kein HUD-Blinken mehr:</strong> Wenn Stein, Holz oder Erz dazukommen, zuckt die Anzeige oben links nicht mehr auf. Nur die Zahl steigt. Die Edelstein-Zahl pulst beim Fund weiterhin kurz.</li>
        <li><strong>Rathaus, Arena &amp; Buch aktualisiert:</strong> Rathaus und Arena zählen jetzt zwölf Tiere; das Rathaus zeigt zusätzlich, wie viele Tiere auf dem Hof und im Gehege sind. Die Arena listet den Tiger auf Platz 1. Das Tier-Buch hat eine Tiger-Seite und das neue Abzeichen „Legendär“.</li>
        <li><strong>Linkes Tor in die Stadt:</strong> Im linken Zaun ist jetzt eine schmale Öffnung mit Erdweg, zwei schneebedeckten Pfosten und einem Holzschild „STADT“ mit Pfeil. Beim Drüberfahren leuchtet die Öffnung auf; ein Klick startet die Fahrt.<span class="tentative">provisorisch</span></li>
        <li><strong>Truck-Fahrt:</strong> Ein roter Pickup mit Tanne auf der Ladefläche fährt über den Hof und durch eine winters verschneite Landschaft: Hügel, Wiesen, Bäume und eine Straße mit Mittellinie ziehen vorbei, Schnee weht, der Truck wippt leicht. Nach ein paar Sekunden blendet die Szene weich in die Stadt über. Ein Klick in die Fahrt überspringt sie. Der Rückweg fährt mit derselben Fahrt nach rechts zurück zum Hof (seit Runde 14: Hinfahrt nach links, Rückfahrt nach rechts).</li>
        <li><strong>Stadt Moosstadt:</strong> Ein neuer Schauplatz im selben Pixel-Stil: links das Rathaus mit Glockenturm und Uhr, rechts daneben die runde Arena mit Bogen, Fahnen und Eingang, schräg davor der Gem-Laden mit blauem Schieferdach und Edelstein-Schaufenster, links vorn der Sattler mit Huf-Schmied und rechts vorn der Eierladen mit gelbem Dach und Huhn. Laternen, geschmückte Tannen, Bänke, Poller und Schneewehen stehen auf dem Platz. Die fünf Gebäude sind als ganze Fläche anklickbar und leuchten beim Drüberfahren auf.</li>
        <li><strong>Rathaus – dein Fortschritt:</strong> Hier siehst du alle Stats auf einen Blick: wie viele Tiere du hast, deine Ressourcen, gefundene und verfügbare Edelsteine, Hasen-Besuche, Streicheleinheiten, wie viele Tiere bei der Arbeit sind und was du in der Stadt schon gekauft hast.</li>
        <li><strong>Arena:</strong> Eine Rangliste aller zwölf Tiere nach Kampfwert (Angriff, Verteidigung, Leben, Tempo, Ausdauer) mit den drei Besten auf dem Treppchen. Kämpfe und Turniere sind noch nicht eingebaut – die Arena ist dafür vorbereitet.<span class="tentative">provisorisch</span></li>
        <li><strong>Laden – Skins für Edelsteine:</strong> Drei Fellfarben zum Kaufen: „Silberpfote“ für die Katze, „Goldpfote“ für den Hund und „Nordlicht“ fürs Pferd. Jeder Skin kostet 1 Edelstein und färbt das Tier sofort auf dem Hof und im Tier-Fenster.</li>
        <li><strong>Sattler – besondere Sättel:</strong> „Samt-Sattel“ fürs Pferd, „Woll-Sattel“ fürs Alpaka und „Moos-Sattel“ fürs Moosrind, je 1 Edelstein. Ein gekaufter Sattel liegt sichtbar auf dem Rücken des Tieres.</li>
        <li><strong>Eierladen – Eier für Edelsteine:</strong> „Winter-Ei“ und „Glücks-Ei“ für je 1 Edelstein, das „Wunder-Ei“ für 2. Gekaufte Eier sammelt dein Korb; er erscheint im Laden und im Rathaus.</li>
        <li><strong>Bezahlen mit Edelsteinen:</strong> Die Edelstein-Anzeige oben links zeigt, wie viele Edelsteine du ausgeben kannst. Jeder gefundene Hase bringt einen Edelstein; jeder Kauf zieht einen ab. Reicht es nicht, sagt der Laden Bescheid. (Seit Runde 12 ohne Obergrenze, seit Runde 13 als eigene Zeile unter den Ressourcen.)</li>
        <li><strong>Vögel:</strong> Ab und zu zieht eine kleine Gruppe Vögel über den Himmel – blaugraue Meisen, braune Spatzen oder gelbe Zeisige – mit schlagenden Flügeln im leichten Wellenflug. Sie erscheinen auf dem Hof, bei den Außenstellen, während der Fahrt und über der Stadt, mal von links, mal von rechts. Im Debug-Menü gibt es den Knopf „Vögel rufen“.</li>
        <li><strong>Debug erweitert:</strong> „Stadt öffnen“ springt direkt nach Moosstadt, „+1 Edelstein“ legt einen Edelstein dazu – praktisch zum Ausprobieren der Läden.</li>
        <li><strong>Zwei kleine Hasen zu Besuch:</strong> Ab und zu kommen zwei kleine Hasen auf den Hof – einer sandbraun, einer schneegrau. Sie sind keine spielbaren Tiere, sondern eine zufällige Begegnung. Sie bleiben, bis du sie antippst, und verschwinden nicht von selbst. Der erste Besuch kommt nach etwa 25 Sekunden zum Anschauen, danach alle 15 Minuten. Im Debug-Menü gibt es den Knopf „Hasen rufen“.</li>
        <li><strong>Edelsteine:</strong> Jeder Hase bringt beim Antippen einen Edelstein: Rubin, Saphir, Smaragd, Bernstein, Amethyst und Diamant – sechs Sorten in sechs Farben, der Reihe nach. Die Sammlung mit sechs Sorten zeigt das Rathaus in Moosstadt. Ist die Sammlung voll, kommen trotzdem weiter Hasen und jeder bringt einen weiteren Edelstein. (Seit Runde 12 ohne Obergrenze, seit Runde 13 als eigene Edelstein-Zeile oben links.)</li>
        <li><strong>Kleine Romanze:</strong> Tippst du in einem Besuch beide Hasen an, hüpfen sie aufeinander zu, kleine Herzen steigen über ihren Köpfen auf, und gemeinsam hüpfen sie zum Tor unten und verschwinden zusammen durch die Öffnung.</li>
        <li><strong>Alpaka senkt den Kopf:</strong> Beim Fressen beugt das Alpaka jetzt den Hals und senkt den Kopf, statt den ganzen Brustkorb nach unten zu drücken. Der Körper bleibt dabei ruhig stehen.</li>
        <li><strong>Keine Dauer-Symbole mehr:</strong> Die roten Fahnen, gelben Stroh-Bündel und kleinen „z z“ über den Tieren waren dauerhafte Job-Symbole und haben nie aufgehört. Sie sind jetzt weg. Das große „ZZZ“ erscheint nur noch, solange ein Tier wirklich schläft, und verschwindet beim Aufwachen. Ein Job-Symbol blitzt nur kurz auf, wenn du das Tier-Fenster schließt.</li>
        <li><strong>Stärkerer Schneefall:</strong> Es fallen jetzt deutlich mehr Flocken, größere und hellere zwischen kleinen, schneller und weiter im Wind. Der Schnee ist auch auf den Außenstellen unterwegs.</li>
        <li><strong>Ressourcen-Leiste oben links:</strong> Eine kleine Holzleiste über den Bäumen zeigt Stein, Holz und Erz mit Symbol und Zahl. Sie bleibt in jedem Gebiet sichtbar und zählt die Ressourcen mit; die Zahl steigt, ohne zu blinken (seit Runde 12).</li>
        <li><strong>Tor zu den Außenstellen:</strong> Die Öffnung im Zaun unten ist jetzt ein Eingang. Beim Drüberfahren leuchtet der Weg am Tor leicht auf, ein Klick führt zur rausgezoomten Gesamtansicht mit drei Zielen: Steinbruch, Holzfällerlager und Erzsteinbruch. „Zurück zum Hof“ oben in der Mitte bringt dich wieder auf die Ranch.</li>
        <li><strong>Außenstellen:</strong> Der Steinbruch liegt links mit Felsblöcken, Geröllplatz und Quaderstapel, in der Mitte das Holzfällerlager mit Holzstapel, spitzen Tannen und Hackklotz, rechts der Erzsteinbruch mit dunklem Fels, Erzadern, Stollen und Lore. (Seit Runde 13 neu gezeichnet und in dieser Reihenfolge.) Jede Station ist als ganze Fläche anklickbar und zeigt unten ihren Namen sowie die Zahl der zugewiesenen Tiere.</li>
        <li><strong>Tiere zuweisen:</strong> Ein Klick auf eine Station öffnet ein Fenster mit zwei Arbeitsplätzen und einer Liste aller Tiere. Dort stehen die Werte Angriff, Verteidigung, Leben, Geschwindigkeit und Ausdauer direkt neben dem Tier, dazu sein Name und seine Rasse. Pro Station arbeiten höchstens zwei Tiere; ein Tier kann nur an einer Station sein. Mit „Entfernen“ kommt es auf den Hof zurück.</li>
        <li><strong>Spitzhacke in Steinbruch &amp; Erzsteinbruch:</strong> Alle zwölf Tiere haben neue Arbeits-Animationen mit einer Spitzhacke. Bei jedem Aufprall (jede sechste Frame-Folge) fliegen kleine Steinbrocken oder Erzsplitter, und über der Trefferstelle steigt „+1 STEIN“ oder „+1 ERZ“ auf. Die Ressource wird sofort gutgeschrieben.</li>
        <li><strong>Axt im Holzfällerlager:</strong> Mit der Axt wird auf einem dicken Hackklotz Holz gespalten. Sind zwei Tiere zugewiesen, legt das linke Tier einen Stamm auf den Klotz und das rechte Tier spaltet ihn. Ein einzelnes Tier macht beides nacheinander. Bei jedem Hieb fliegen Holzscheite und „+1 HOLZ“ steigt auf.</li>
        <li><strong>Arbeit läuft weiter:</strong> Zugewiesene Tiere arbeiten auch weiter, während du auf dem Hof bist; die Ressourcen laufen dort ebenfalls weiter.</li>
        <li><strong>Kollision &amp; Ebenen:</strong> Haus, Schuppen, Trog, Laternen und die Zäune sind jetzt echte Gegenstände. Tiere können nicht mehr durch Häuser oder über Dächer laufen: Rund um Haus und Schuppen gilt eine feste Sperrzone, Laternenpfosten und Trog blockieren ebenfalls, und an den Seiten halten die Tiere Abstand zum Zaun, passend zu ihrer Körperlänge. Häuser, Schuppen, Trog und Laternen stehen nicht mehr flach im Hintergrund, sondern in derselben Tiefenebene wie die Tiere: Tiere laufen davor oder dahinter, je nach Standlinie, und werden richtig verdeckt. Blumen, Gras und Pfützen sind flach und bleiben begehbar; die Bäume stehen hinter dem Zaun außerhalb des Laufbereichs.</li>
        <li><strong>Laternen &amp; Licht:</strong> Die kleinen Laternen auf den Torpfosten sind weg. Stattdessen stehen zwei Laternen am Weg: eine an der Weggabelung und eine nahe am Eingang. Beide leuchten mit einem warmen Lichtkreis auf den Boden und die Umgebung – der Hof bleibt dabei taghell, nur die Stellen um die Laternen werden sichtbar heller.</li>
        <li><strong>Wolken &amp; Schatten:</strong> Über dem Himmel ziehen jetzt Wolken, die hinter Bäumen, Hügeln und Zaun auftauchen und wieder verschwinden. Ihre weichen Schatten wandern über den Hof und verdunkeln die Wiese, Tiere und Häuser für einen Moment leicht – die Laternen bleiben darin warm und hell.</li>
        <li><strong>Zaun natürlicher:</strong> Die Pfosten stehen nicht mehr exakt im Raster, sind unterschiedlich hoch und die Latten hängen an manchen Stellen leicht durch. Die Torpfosten haben Schnee auf der Kappe, aber keine Lampen mehr.</li>
        <li><strong>Tiere überarbeitet (Non-destructive):</strong> Das Schaf ist jetzt klar ein Suffolk-Schaf: weißes Vlies, sauberes dunkles Gesicht und dunkle Beine, ohne Wollmütze auf dem Kopf. Der Hund ist als Australian-Shepherd-Mix erkennbar: kupferfarbenes Fell, dunkle Schlappohren, weiße Brust, weißer Stirnstrich, weiße Pfoten und weiße Rutenspitze. Das Huhn heißt jetzt passend zum weißen Gefieder Zwerg-Leghorn. Die Katze bleibt unverändert. Außerdem liegen unter Haus, Schuppen, Trog und Laternen Kontaktschatten, Grasbüschel und Schneereste, damit alles im Boden verwurzelt wirkt.</li>
        <li><strong>Tiere ziehen und ablegen:</strong> Ein Tier mit der Maus oder dem Finger gedrückt halten, quer über den Hof ziehen und wieder loslassen. Sobald du es ziehst, hört es auf zu laufen, zu fressen oder zu schlafen, folgt dem Zeiger und bleibt beim Loslassen an der neuen Stelle stehen. Danach macht es dort normal weiter. Es bleibt dabei immer auf der Wiese und lässt sich nicht in die Scheune oder den Hüttenbereich ziehen.</li>
        <li><strong>Klick bleibt Klick:</strong> Kurz drücken und ohne Ziehen loslassen öffnet weiterhin das Tier-Fenster; erst ab ein paar Pixeln Bewegung wird daraus ein Ziehen. Auf dem Handy funktioniert das Ziehen mit dem Finger, ohne dass die Seite mitscrollt.</li>
        <li><strong>Auflösung passt sich an:</strong> Die Szene wird nicht mehr starr in 1280 × 720 gezeichnet, sondern in der Auflösung, die zum Gerät passt. Jedes Pixel der 640 × 360-Szene wird auf ganze Bildschirmpixel abgebildet – am PC mit 1920 × 1080 sind das im Vollbild exakt 3 × 3 Pixel (1920 × 1080), im Seitenlayout 2 × 2 Pixel (1280 × 720). Auf Handys mit hoher Pixeldichte wird entsprechend höher aufgelöst.</li>
        <li><strong>Vollbild:</strong> Oben rechts in der Szene gibt es einen „Vollbild“-Knopf. Damit füllt die Ranch den ganzen Bildschirm, die Seite drumherum verschwindet. Mit Esc oder einem Klick auf „Vollbild beenden“ geht es zurück.</li>
        <li><strong>Handy im Querformat:</strong> Auf dem Handy ist die Szene im Querformat im ganzen Bildschirm, alle Bedienelemente der Seite sind dann ausgeblendet. Hält man das Handy hoch, erscheint ein Dreh-Hinweis statt eines verrutschten Layouts. Tier-Buch, Tier-Fenster und Debug-Menü sind für flache Querformat-Bildschirme kompakt gesetzt und lassen sich scrollen; die Blätter-Knöpfe im Buch bleiben dabei unten sichtbar.</li>
        <li><strong>Touch:</strong> Tippen auf Tiere und Scheune funktioniert wie Klicken; Doppeltipp-Zoom und Textauswahl auf der Szene sind abgeschaltet.</li>
        <li><strong>Fressen:</strong> Zwischendurch bleiben die Tiere stehen und fressen. Grasfresser (Kuh, Schaf, Pferd, Alpaka, Moosrind) senken den Kopf zum Gras – das Alpaka beugt jetzt den Hals und senkt nur den Kopf, ohne den Brustkorb einzudrücken, das Huhn und der Pfau picken Körner, das Schwein gräbt im Boden und die Ziege zupft Gras.</li>
        <li><strong>Schlafen mit ZZZ:</strong> Ab und zu legen sich die Tiere hin, schließen die Augen und über ihrem Kopf erscheinen „ZZZ“, die langsam verblassen und wieder auftauchen.</li>
        <li><strong>Kleine Kunststücke:</strong> Die Katze putzt sich mit geschlossenen Augen die Pfote, der Hund leckt sich die Pfote, das Schwein trottet zu einer der beiden Pfützen auf der Wiese und suhlt sich darin (mit Spritzern), und das Schaf hebt den Kopf, ruft „mäh“ und frisst danach ein bisschen Gras.</li>
        <li><strong>Tier-Buch an der Scheune:</strong> Das schwebende Banner „Tiere anschauen“ ist weg. Ein Klick auf die Scheune (oder auf den Futtertrog) öffnet das Tier-Buch. Beim Drüberfahren leuchtet die Scheune weiß auf, genau wie die Tiere.</li>
        <li><strong>Tier-Buch als Buch:</strong> Das Buch hat jetzt einen Einband, zwei Seiten und ein Inhaltsverzeichnis. Mit „Zurückblättern“ und „Vorblättern“ (oder den Pfeiltasten) werden die Seiten wirklich umgeblättert. Jedes Tier hat eine Doppelseite mit Animationen, Rasse, Herkunft, „Dabei seit“, Eignung, Stärke, Schwäche, Werten und einer kleinen Geschichte.</li>
        <li><strong>Suche im Buch:</strong> Oben rechts im Buch gibt es eine Suchleiste. Eingaben wie „Hund“, „Kuh“, eine Rasse oder der selbst vergebene Name zeigen passende Tiere. Ein Klick auf einen Treffer blättert direkt zur Seite.</li>
        <li><strong>Himmel &amp; Hügel:</strong> Statt des dunkelgrünen Streifens oben gibt es jetzt einen Winterhimmel mit weichen Wolken und zwei sanften Hügelketten – fern in Blau, nah in Salbeigrün wie die Wiese.</li>
        <li><strong>Bäume &amp; Büsche:</strong> Der Baumgürtel ist unregelmäßig: große und kleine Bäume, dazwischen Büsche, an der Hecke und in den Ecken. Nichts steht mehr auf einer Linie.</li>
        <li><strong>Schnee überall:</strong> Dünne Schneelinien auf dem First, weiche Flecken auf Hausdach, Gaube und Schuppen, Schnee auf Pfosten, Latten und an den Baumfüßen.</li>
        <li><strong>Zaun:</strong> Verwittertes Holz mit Maserung, Kerben, Knoten und Highlights statt Lego-Farben. Form und Aufbau bleiben wie sie waren.</li>
        <li><strong>Hausdach:</strong> Der goldene Knopf auf dem First ist weg. Schuppen und Haupthaus tragen leichten Schnee, der Schornstein eine Schneekappe.</li>
        <li><strong>Haus-Schatten:</strong> Die Sonne kommt jetzt aus Südwesten. Der Schatten hat die Form des Hauses und fällt nach Nordosten hinter das Haus, nicht mehr als Ellipse davor.</li>
        <li><strong>Hover &amp; Tier-Fenster:</strong> Fahre über ein Tier: Es bekommt eine weiße, leicht glühende Linie. Ein Klick öffnet das Tier-Fenster mit Idle-Animation, Umbenennen, Werten und Job-Auswahl. Das Tier-Buch bleibt über „Tiere anschauen“.</li>
        <li><strong>Provisorisch:</strong> Job-Auswahl im Tier-Fenster, Streicheln mit Herzen, Schneeflocken im Wind, Hasen, Debug-Menü. Alles ist leicht wieder entfernbar.</li>
        <li><strong>Neue Werte:</strong> Jedes Tier hat jetzt feste Werte für Angriff, Verteidigung, Leben, Geschwindigkeit und Ausdauer – passend zu seiner Art. Die Kuh hat viel Leben und soliden Angriff, die Katze ist schnell und angriffslustig, aber fast wehrlos. Der Hund ist etwas zäher, langsamer und ausdauernder. Das Pferd ist der schnellste Läufer mit viel Leben.</li>
        <li><strong>Debug-Menü (provisorisch):</strong> Über „Debug: Werte bearbeiten“ unter der Szene lassen sich alle Werte im Browser ändern. Das Tier-Fenster zeigt die neuen Werte sofort. Die Änderungen bleiben nur lokal in diesem Browser.</li>
      </ul>
    </section>

    <div class="modal" id="animal-modal" hidden>
      <div class="modal__backdrop" data-close></div>
      <div class="modal__dialog modal__dialog--book" role="dialog" aria-modal="true" aria-labelledby="modal-title">
        <div class="modal__head modal__head--book">
          <div class="book-heading">
            <p class="kicker">Tier-Buch</p>
            <h2 id="modal-title">Mooswinkler Tier-Buch</h2>
          </div>
          <div class="book-search">
            <label class="sr-only" for="book-search">Tier suchen</label>
            <img class="ui-ico ui-ico--sm book-search__ico" src="assets/pixel/ui-search.png" alt="" width="24" height="24">
            <input id="book-search" class="book-search__input" type="search" placeholder="Suchen: Hund, Kuh, Name …" autocomplete="off" spellcheck="false" role="combobox" aria-expanded="false" aria-controls="book-suggest" aria-autocomplete="list">
            <ul class="book-suggest" id="book-suggest" role="listbox" aria-label="Suchergebnisse" hidden></ul>
          </div>
          <button class="modal__close" type="button" data-close aria-label="Tier-Buch schließen">×</button>
        </div>
        <div class="book" id="book">
          <div class="book__spread" id="book-spread">
            <section class="bpage bpage--left" id="book-left" aria-live="polite"></section>
            <div class="book__spine" aria-hidden="true"></div>
            <section class="bpage bpage--right" id="book-right"></section>
            <div class="book__leaf" id="book-leaf" aria-hidden="true"></div>
          </div>
        </div>
        <div class="book-nav">
          <button class="book-nav__btn" id="book-prev" type="button">‹ Zurückblättern</button>
          <span class="book-nav__info" id="book-info" aria-live="polite">Seite 1 von 12</span>
          <button class="book-nav__btn" id="book-next" type="button">Vorblättern ›</button>
        </div>
      </div>
    </div>

    <div class="modal" id="pet-modal" hidden>
      <div class="modal__backdrop" data-close-pet></div>
      <div class="modal__dialog modal__dialog--pet" role="dialog" aria-modal="true" aria-labelledby="pet-title">
        <div class="modal__head">
          <div class="pet-head">
            <img class="pet-face" id="pet-face" width="48" height="48" alt="">
            <div>
              <p class="kicker">Tier-Fenster <span class="tentative">provisorisch</span></p>
              <h2 id="pet-title">Tier</h2>
            </div>
          </div>
          <button class="modal__close" type="button" data-close-pet aria-label="Tier-Fenster schließen">×</button>
        </div>
        <div class="pet">
          <div class="pet__left">
            <div class="pet__stage" id="pet-stage">
              <canvas id="pet-canvas" width="300" height="200" aria-label="Idle-Animation"></canvas>
              <p class="pet__caption">Idle-Animation</p>
            </div>
            <div class="pet__gear" id="pet-gear">
              <h3 class="pet__sub"><img class="ui-ico ui-ico--sm" src="assets/pixel/ui-bag.png" alt="" width="24" height="24">Ausrüstung <span class="pet__gear-hint">Artikel aufs Tier ziehen · antippen legt an</span></h3>
              <div class="gear-slots" id="pet-gear-slots" aria-label="Vier Ausrüstungsplätze – Artikel aufs Tier ziehen"></div>
              <h3 class="pet__sub"><img class="ui-ico ui-ico--sm" src="assets/pixel/ui-bag.png" alt="" width="24" height="24">Inventar <span class="pet__gear-count" id="pet-gear-count"></span></h3>
              <div class="gear-inv" id="pet-gear-inv" aria-label="Inventar aller Ausrüstungsartikel"></div>
            </div>
          </div>
          <div class="pet__info">
            <p class="pet__meta"><span class="badge badge--common" id="pet-badge">Häufig</span> <span id="pet-role">Rolle</span></p>
            <p class="pet__note" id="pet-note"></p>
            <p class="pet__passive" id="pet-passive" hidden></p>
            <div class="pet-level" id="pet-level">
              <h3 class="pet__sub"><img class="ui-ico ui-ico--sm" src="assets/pixel/ui-star.png" alt="" width="24" height="24">Tier-Level &amp; Spezialität</h3>
              <p class="pet-level__meta" id="pet-level-meta"></p>
              <div class="pet-level__bar" role="progressbar" aria-label="Tier-XP"><span id="pet-level-fill"></span></div>
              <p class="pet-level__text" id="pet-level-spec"></p>
              <p class="pet-level__next" id="pet-level-next"></p>
            </div>
            <div class="field">
              <label for="pet-name">Name</label>
              <input id="pet-name" type="text" maxlength="18" autocomplete="off" spellcheck="false" placeholder="Eigener Name">
            </div>
            <h3 class="pet__sub"><img class="ui-ico ui-ico--sm" src="assets/pixel/ui-paw.png" alt="" width="24" height="24">Zuneigung</h3>
            <div class="pet-affection" id="pet-affection">
              <div class="pet-affection__bar" role="progressbar" aria-label="Zuneigung"><span id="pet-affection-fill"></span></div>
              <p class="pet-affection__meta" id="pet-affection-meta"></p>
              <p class="pet-affection__hint" id="pet-affection-hint"></p>
            </div>
            <h3 class="pet__sub"><img class="ui-ico ui-ico--sm" src="assets/pixel/ui-attack.png" alt="" width="24" height="24">Werte</h3>
            <ul class="stats" id="pet-stats" aria-label="Werte"></ul>
            <h3 class="pet__sub"><img class="ui-ico ui-ico--sm" src="assets/pixel/ui-work.png" alt="" width="24" height="24">Job</h3>
            <div class="jobs" id="pet-jobs" role="radiogroup" aria-label="Job auswählen"></div>
            <p class="pet__hint" id="pet-jobhint"></p>
            <div class="pet__actions">
              <button class="pet-btn" id="pet-heart" type="button"><img class="ui-ico ui-ico--sm" src="assets/pixel/ui-paw.png" alt="" width="24" height="24">Streicheln</button>
              <p class="pet__pets" id="pet-pets"></p>
            </div>
          </div>
        </div>
      </div>
    </div>

    <div class="modal" id="work-modal" hidden>
      <div class="modal__backdrop" data-close-work></div>
      <div class="modal__dialog modal__dialog--work" role="dialog" aria-modal="true" aria-labelledby="work-title">
        <div class="modal__head">
          <div>
            <p class="kicker">Rohstoffgebiet <span class="tentative">provisorisch</span></p>
            <h2 id="work-title">Steinbruch</h2>
          </div>
          <button class="modal__close" type="button" data-close-work aria-label="Rohstoffgebiet schließen">×</button>
        </div>
        <div class="work-slots" id="work-slots" aria-label="Arbeitsplätze"></div>
        <p class="work-total" id="work-total" role="status"></p>
        <div class="work-list-head">
          <h3><img class="ui-ico ui-ico--sm" src="assets/pixel/ui-paw.png" alt="" width="24" height="24">Tiere zuweisen</h3>
          <span class="work-list-head__meta"><span class="work-star-legend" title="Ein Stern markiert Tiere, deren bester Wert zu diesem Ort passt."><img class="ui-ico ui-ico--sm" src="assets/pixel/ui-star.png" alt="" width="24" height="24">passt gut</span><span id="work-count"></span></span>
        </div>
        <div class="work-list" id="work-list"></div>
      </div>
    </div>

    <div class="modal" id="pen-modal" hidden>
      <div class="modal__backdrop" data-close-pen></div>
      <div class="modal__dialog modal__dialog--work modal__dialog--pen" role="dialog" aria-modal="true" aria-labelledby="pen-title">
        <div class="modal__head">
          <div>
            <p class="kicker">Stallgehege <span class="tentative">provisorisch</span></p>
            <h2 id="pen-title">Stallgehege</h2>
          </div>
          <button class="modal__close" type="button" data-close-pen aria-label="Gehege schließen">×</button>
        </div>
        <p class="modal__hint" id="pen-hint"></p>
        <div class="work-list-head">
          <h3><img class="ui-ico ui-ico--sm" src="assets/pixel/ui-paw.png" alt="" width="24" height="24">Alle Tiere</h3>
          <span id="pen-count"></span>
        </div>
        <div class="work-list" id="pen-list"></div>
      </div>
    </div>

    <div class="modal" id="deco-modal" hidden>
      <div class="modal__backdrop" data-close-deco></div>
      <div class="modal__dialog modal__dialog--work modal__dialog--deco" role="dialog" aria-modal="true" aria-labelledby="deco-title">
        <div class="modal__head">
          <div>
            <p class="kicker">Deko-Kiste <span class="tentative">provisorisch</span></p>
            <h2 id="deco-title">Dekorationen</h2>
          </div>
          <button class="modal__close" type="button" data-close-deco aria-label="Deko-Kiste schließen">×</button>
        </div>
        <p class="modal__hint" id="deco-hint"></p>
        <div class="work-list" id="deco-list"></div>
      </div>
    </div>

    <div class="modal" id="house-modal" hidden>
      <div class="modal__backdrop" data-close-house></div>
      <div class="modal__dialog modal__dialog--house" role="dialog" aria-modal="true" aria-labelledby="house-title">
        <div class="modal__head">
          <div>
            <p class="kicker">Zuhause <span class="tentative">provisorisch</span></p>
            <h2 id="house-title">Unser Haus</h2>
          </div>
          <button class="modal__close" type="button" data-close-house aria-label="Haus-Menü schließen">×</button>
        </div>
        <div class="house-grid">
          <section class="house-card house-card--build">
            <h3 class="house-sec"><img class="ui-ico ui-ico--sm" src="assets/pixel/ui-house.png" alt="" width="24" height="24">Haus &amp; Hof <span class="house-count" id="house-mats"></span></h3>
            <h4 class="house-sub"><img class="ui-ico ui-ico--sm" src="assets/pixel/ui-house.png" alt="" width="24" height="24">Hausstufe &amp; Aussehen</h4>
            <p class="house-note" id="house-level-note"></p>
            <div class="house-levels" id="house-levels"></div>
            <h4 class="house-sub"><img class="pix-ico" src="assets/pixel/icon-lager.png" alt="" width="16" height="16">Lagerstufe (Level 1–10)</h4>
            <p class="house-note" id="house-storage-note"></p>
            <div class="house-storage" id="house-storage"></div>
            <h4 class="house-sub"><img class="ui-ico ui-ico--sm" src="assets/pixel/ui-work.png" alt="" width="24" height="24">Holen &amp; Bauen</h4>
            <p class="house-note" id="house-build-note"></p>
            <div class="house-build" id="house-build"></div>
          </section>
          <section class="house-card">
            <h3 class="house-sec">Spielername</h3>
            <div class="house-name-row">
              <label class="sr-only" for="house-player-name">Spielername</label>
              <input id="house-player-name" type="text" maxlength="20" autocomplete="off" spellcheck="false" placeholder="Dein Name">
              <button id="house-name-save" type="button">Speichern</button>
            </div>
            <p class="house-note" id="house-name-note" role="status"></p>
            <h3 class="house-sec">Eigener Charakter</h3>
            <p class="house-note">Deine Figur gestalten – das kommt in einer späteren Runde.</p>
            <button class="house-btn" id="house-character-btn" type="button" disabled>Charakter gestalten (bald)</button>
            <h3 class="house-sec"><img class="ui-ico ui-ico--sm" src="assets/pixel/ui-settings.png" alt="" width="24" height="24">Einstellungen</h3>
            <p class="house-note">Musik und Soundeffekte lauter oder leiser stellen.</p>
            <button class="house-btn" id="house-open-settings" type="button">Einstellungen öffnen</button>
          </section>
          <section class="house-card house-card--inv">
            <h3 class="house-sec"><img class="ui-ico ui-ico--sm" src="assets/pixel/ui-bag.png" alt="" width="24" height="24">Inventar <span class="house-count" id="house-inv-count"></span></h3>
            <p class="house-note">Ausrüstung für deine Tiere: 50 Artikel für alle Tiere – vom Regenschirm über Sonnenbrille und Rose bis zu Hüten, Umhängen und Flügeln. Anlegen und frei platzieren kannst du sie im Tier-Fenster.</p>
            <div class="house-inv" id="house-inventory" aria-label="Inventar der Tier-Ausrüstung"></div>
          </section>
        </div>
      </div>
    </div>

    <div class="modal" id="feed-modal" hidden>
      <div class="modal__backdrop" data-close-feed></div>
      <div class="modal__dialog modal__dialog--work modal__dialog--feed" role="dialog" aria-modal="true" aria-labelledby="feed-title">
        <div class="modal__head">
          <div>
            <p class="kicker">Futtertrog <span class="tentative">provisorisch</span></p>
            <h2 id="feed-title">Tiere füttern</h2>
          </div>
          <button class="modal__close" type="button" data-close-feed aria-label="Futtertrog schließen">×</button>
        </div>
        <p class="modal__hint" id="feed-hint"></p>
        <div class="work-list" id="feed-list"></div>
      </div>
    </div>

    <div class="modal" id="storage-modal" hidden>
      <div class="modal__backdrop" data-close-storage></div>
      <div class="modal__dialog modal__dialog--work modal__dialog--storage" role="dialog" aria-modal="true" aria-labelledby="storage-title">
        <div class="modal__head">
          <div>
            <p class="kicker">Lager <span class="tentative">provisorisch</span></p>
            <h2 id="storage-title">Lager</h2>
          </div>
          <button class="modal__close" type="button" data-close-storage aria-label="Lager schließen">×</button>
        </div>
        <p class="modal__hint" id="storage-hint"></p>
        <div class="storage-meter" id="storage-meter"></div>
        <div class="work-list" id="storage-list"></div>
      </div>
    </div>

    <div class="modal" id="incubator-modal" hidden>
      <div class="modal__backdrop" data-close-incubator></div>
      <div class="modal__dialog modal__dialog--work modal__dialog--incubator" role="dialog" aria-modal="true" aria-labelledby="incubator-title">
        <div class="modal__head">
          <div>
            <p class="kicker">Brutkasten</p>
            <h2 id="incubator-title">Brutkasten</h2>
          </div>
          <button class="modal__close" type="button" data-close-incubator aria-label="Brutkasten schließen">×</button>
        </div>
        <p class="modal__hint" id="incubator-hint"></p>
        <div class="incubator-body" id="incubator-body"></div>
        <div class="incubator-actions">
          <button class="house-btn" id="incubator-shop-btn" type="button">Zum Eierladen</button>
        </div>
      </div>
    </div>

    <div class="modal" id="mail-modal" hidden>
      <div class="modal__backdrop" data-close-mail></div>
      <div class="modal__dialog modal__dialog--mail" role="dialog" aria-modal="true" aria-labelledby="mail-title">
        <div class="modal__head mail-head">
          <div>
            <p class="kicker">Briefkasten <span class="tentative">provisorisch</span></p>
            <h2 id="mail-title">Post für dich</h2>
          </div>
          <button class="modal__close" type="button" data-close-mail aria-label="Briefkasten schließen">×</button>
        </div>
        <div class="mailbox-ui">
          <div class="mailbox-ui__metal">
            <button class="mailbox-ui__flag is-up" id="mail-flag" type="button" aria-pressed="true" aria-label="Fähnchen hochgeklappt – anklicken zum Herunterklappen"><span class="mailbox-ui__flag-pole"></span><span class="mailbox-ui__flag-cloth"></span></button>
            <div class="mailbox-ui__slot" id="mail-slot">
              <div class="mailbox-ui__mag" id="mail-mag" aria-hidden="true">
                <span class="mag__kicker">Mooswinkel</span>
                <strong class="mag__title">Magazin</strong>
                <span class="mag__sub">Winter · Ausgabe 24</span>
                <span class="mag__lines"></span>
              </div>
              <p class="mailbox-ui__slot-label">Einwurf · Zeitschriften &amp; Briefe</p>
            </div>
            <p class="mailbox-ui__hint" id="mail-hint">Fähnchen oben: Neue Post im Kasten.</p>
            <div class="mailbox-ui__tabs" id="mail-tabs" role="tablist" aria-label="Post im Kasten"></div>
          </div>
          <article class="mailbox-ui__paper" id="mail-sheet" aria-live="polite"></article>
        </div>
      </div>
    </div>

    <div class="modal" id="city-modal" hidden>
      <div class="modal__backdrop" data-close-city></div>
      <div class="modal__dialog modal__dialog--city" role="dialog" aria-modal="true" aria-labelledby="city-title">
        <div class="modal__head">
          <div>
            <p class="kicker">Moosstadt <span class="tentative">provisorisch</span></p>
            <div class="modal__title-row"><img class="modal__place-ico" id="city-place-ico" src="assets/pixel/icon-city-townhall.png" alt="" width="28" height="28"><h2 id="city-title">Rathaus</h2></div>
          </div>
          <button class="modal__close" type="button" data-close-city aria-label="Fenster schließen">×</button>
        </div>
        <p class="modal__hint" id="city-hint"></p>
        <div class="shop-tabs" id="shop-tabs" hidden></div>
        <div class="city-body" id="city-body"></div>
        <div class="city-foot">
          <span class="city-purse" id="city-purse">Edelsteine: 0</span>
          <span class="city-note" id="city-note" role="status"></span>
        </div>
      </div>
    </div>

    <div class="modal" id="debug-modal" hidden>
      <div class="modal__backdrop" data-close-debug></div>
      <div class="modal__dialog modal__dialog--debug" role="dialog" aria-modal="true" aria-labelledby="debug-title">
        <div class="modal__head">
          <div>
            <p class="kicker">Debug <span class="tentative">provisorisch</span></p>
            <h2 id="debug-title">Werte bearbeiten</h2>
          </div>
          <button class="modal__close" type="button" data-close-debug aria-label="Debug-Menü schließen">×</button>
        </div>
        <p class="modal__hint">Ändere die Werte direkt hier. Das Tier-Fenster zeigt die neuen Werte sofort. Die Änderungen gelten nur in diesem Browser und bleiben nach dem Neuladen erhalten. Mit „Auf Standard zurücksetzen“ sind die Startwerte wieder da.</p>
        <div class="debug-scroll">
          <div class="debug-table" id="debug-table"></div>
          <h3 class="debug-sub">Tiere entfernen <span class="tentative">nur für dich</span></h3>
          <p class="debug-subhint">Entferne ein Tier mit einem Klick aus deiner Farm. Mit „Zurückholen“ ist es wieder da. Die Auswahl bleibt in diesem Browser gespeichert.</p>
          <div class="debug-remove" id="debug-remove"></div>
          <h3 class="debug-sub">Playtest: Tiere &amp; Funde <span class="tentative">nur Testversion</span></h3>
          <p class="debug-subhint">Schaltet alle Tiere nur für diese Testversion frei – der normale Spielstand (echte Funde, Gold, Rekorde) bleibt unberührt. Playtest-Freischaltungen werden getrennt gespeichert und nie in den Spielstand geschrieben. „Ansehen“ öffnet das Tier-Fenster mit Animation, Werten und Passiv; „Playtest an/aus“ schaltet einzelne Tiere frei oder sperrt sie wieder.</p>
          <div class="playtest-actions">
            <button class="debug-btn" id="playtest-unlock-all" type="button">Alle Tiere freischalten</button>
            <button class="debug-btn debug-btn--ghost" id="playtest-reset" type="button">Playtest zurücksetzen</button>
            <button class="debug-btn debug-btn--ghost" id="playtest-reset-finds" type="button">Echte Funde zurücksetzen</button>
          </div>
          <div class="playtest-grid" id="playtest-animals"></div>
        </div>
        <div class="debug-actions">
          <button class="debug-btn" id="debug-copy" type="button">Werte als JSON kopieren</button>
          <button class="debug-btn debug-btn--ghost" id="debug-reset" type="button">Auf Standard zurücksetzen</button>
          <button class="debug-btn debug-btn--ghost" id="debug-hares" type="button">Hasen rufen</button>
          <button class="debug-btn debug-btn--ghost" id="debug-read" type="button">Vögel rufen</button>
          <button class="debug-btn debug-btn--ghost" id="debug-city" type="button">Stadt öffnen</button>
          <button class="debug-btn debug-btn--ghost" id="debug-gem" type="button">+3 Edelsteine</button>
          <button class="debug-btn debug-btn--ghost" id="debug-level" type="button">Stufe +1 (Test)</button>
          <button class="debug-btn debug-btn--ghost" id="debug-key" type="button">+1 Dungeonschlüssel</button>
          <button class="debug-btn debug-btn--ghost" id="debug-restore" type="button">Alle Tiere zurückholen</button>
          <button class="debug-btn debug-btn--ghost" id="debug-layout" type="button">Layout-Werkstatt öffnen</button>
          <span class="debug-status" id="debug-status" role="status"></span>
        </div>
        <textarea class="debug-json" id="debug-json" readonly hidden spellcheck="false" aria-label="Werte als JSON"></textarea>
      </div>
    </div>

    <footer class="note">
      <p><strong>Nächster Schritt:</strong> Wenn Szene, Tiere, Tier-Buch und Tier-Fenster passen, baue ich alles in das Spiel ein. Die provisorischen Funktionen sind über wenige Schalter wieder entfernbar.</p>
    </footer>
  </main>
</body>
</html>
`;
}

/* ============================================================
   Main
   ============================================================ */

mkdirSync(resolve(root, "assets/pixel/animals"), { recursive: true });
const anims = buildAnimations();

const metas = [];
const manifestAnimals = [];
const images = {};
for (const a of ANIMALS) {
  const frames = anims[a.id];
  const fw = frames[0].w;
  const fh = frames[0].h;
  const strip = new Px(fw * frames.length, fh);
  frames.forEach((fr, i) => strip.blit(fr, i * fw, 0));
  writeFileSync(resolve(root, `assets/pixel/animals/${a.id}.png`), strip.toPNG());
  // Runde 55: Kopfporträt (48×48) aus dem Idle-Frame 0, pixelgenau vergrößert
  writeFileSync(resolve(root, `assets/pixel/portrait-${a.id}.png`), makePortrait(frames[0], HEAD_CROPS[a.id]).toPNG());
  // axis and shadow come from the standing frames; extra poses rest on the same ground line
  const m = measureFrames(frames, frames.slice(0, CLIP_INFO.idle.count + CLIP_INFO.walk.count));
  const ov = AXIS_OVERRIDE[a.id] || {};
  const lay = CLIP_LAYOUT[a.id] || {};
  const axisX = ov.axisX ?? m.axisX;
  const meta = {
    id: a.id,
    name: a.name,
    rarity: a.rarity,
    rarityLabel: a.rarityLabel,
    role: a.role,
    note: a.note,
    breed: a.breed || "",
    origin: a.origin || "",
    since: a.since || "",
    fit: a.fit || "",
    lore: a.lore || "",
    stats: a.stats || null,
    defaultJob: a.defaultJob || "rest",
    ...(a.discovery ? { discovery: a.discovery } : {}),
    ...(a.passive ? { passive: a.passive } : {}),
    ...(a.specialtyName ? { specialtyName: a.specialtyName } : {}),
    sheet: `animals/${a.id}.png`,
    portrait: `portrait-${a.id}.png`,
    frameW: fw,
    frameH: fh,
    idle: { start: 0, count: CLIP_INFO.idle.count, ms: CLIP_INFO.idle.ms },
    walk: { start: CLIP_INFO.idle.count, count: CLIP_INFO.walk.count, ms: CLIP_INFO.walk.ms },
    eat: lay.eat || null,
    sleep: lay.sleep || null,
    special: lay.special || null,
    mine: lay.mine || null,
    chop: lay.chop || null,
    place: lay.place || null,
    axisX,
    footY: ov.footY ?? m.footY,
    shadowW: ov.shadowW ?? m.shadowW,
    // work clips carry tools and reach further out, so the roam limits stay based on the normal poses
    ext: measureExtents(frames.slice(0, Math.max(0, frames.length - 18)), axisX),
    radius: RADII[a.id] || 12,
    start: START[a.id],
  };
  metas.push(meta);
  manifestAnimals.push(meta);
  images[a.id] = frames;
}
const metaById = Object.fromEntries(metas.map((m) => [m.id, m]));

const bg = buildBackground();
const front = buildFrontLayer();
const shadow = makeShadowSprite();
const staticScene = buildStatic(bg, front, anims, metaById);

writeFileSync(resolve(root, "assets/pixel/ranch-bg.png"), bg.scaled(2).toPNG());
writeFileSync(resolve(root, "assets/pixel/ranch-front.png"), front.scaled(2).toPNG());
writeFileSync(resolve(root, "assets/pixel/ranch-hub.png"), staticScene.scaled(2).toPNG());
writeFileSync(resolve(root, "assets/pixel/shadow.png"), shadow.toPNG());
writeFileSync(resolve(root, "assets/pixel/house.png"), makeHouse(2).toPNG());
// Runde 43: drei Hausstufen als eigene Sprites (Stufe 2 = bisheriges Haus in 2,5D)
for (const hv of HOUSE_LEVELS) writeFileSync(resolve(root, `assets/pixel/${hv.src}`), makeHouse(hv.id).toPNG());
writeFileSync(resolve(root, "assets/pixel/shed.png"), makeShed().toPNG());
writeFileSync(resolve(root, "assets/pixel/trough.png"), makeTrough().toPNG());
writeFileSync(resolve(root, "assets/pixel/lantern.png"), makeLantern().toPNG());
writeFileSync(resolve(root, "assets/pixel/animals-sheet.png"), buildSheet(anims).toPNG());

const cloudSheet = buildCloudSheet();
const cloudShadowSheet = buildCloudShadowSheet();
writeFileSync(resolve(root, "assets/pixel/clouds.png"), cloudSheet.px.toPNG());
writeFileSync(resolve(root, "assets/pixel/cloud-shadows.png"), cloudShadowSheet.px.toPNG());
writeFileSync(resolve(root, "assets/pixel/light-pool.png"), buildLightPool().toPNG());
writeFileSync(resolve(root, "assets/pixel/light-halo.png"), buildLightHalo().toPNG());
writeFileSync(resolve(root, "assets/pixel/sky-mask.png"), skyMaskPx.toPNG());
writeFileSync(resolve(root, "assets/pixel/outside-bg.png"), buildOutsideBackground().scaled(2).toPNG());
// Runde 44: Ressourcengruppen (voll + abgeerntet), Eichhörnchen- und Maulwurf-Sheet
for (const [name, spr] of Object.entries(outsideAssetFiles())) writeFileSync(resolve(root, `assets/pixel/${name}`), spr.toPNG());
writeFileSync(resolve(root, "assets/pixel/chopping-block.png"), makeChoppingBlock().toPNG());
writeFileSync(resolve(root, "assets/pixel/work-log.png"), makeWorkLog().toPNG());
for (const kind of ["stein", "holz", "erz"]) {
  writeFileSync(resolve(root, `assets/pixel/icon-${kind}.png`), makeResIcon(kind).toPNG());
}
writeFileSync(resolve(root, "assets/pixel/hares.png"), buildHareSheet().toPNG());
// Runde 34: Tiefenkarte der Stadt als PNG (Wert 16 Bit in R/G, 0 = Hintergrund)
function depthToPng(depth, w, h) {
  const p = new Px(w, h);
  for (let i = 0; i < w * h; i++) {
    const d = depth ? depth[i] : 0;
    p.d[i * 4] = (d >> 8) & 255;
    p.d[i * 4 + 1] = d & 255;
    p.d[i * 4 + 2] = 0;
    p.d[i * 4 + 3] = 255;
  }
  return p.toPNG();
}
// Runde 11: Stadt Moosstadt, Truck, Vögel, Schilder-Icons
// Runde 34: Stadt zusätzlich mit Tiefenkarte (Verdeckung für Tiere und Vögel)
const cityBgPx = makeCityBackground();
writeFileSync(resolve(root, "assets/pixel/city-bg.png"), cityBgPx.scaled(2).toPNG());
writeFileSync(resolve(root, "assets/pixel/city-depth.png"), depthToPng(cityBgPx.depth, cityBgPx.w, cityBgPx.h));
// Runde 42: weiße Hover-Umrandungen für die Stadt-Gebäude
const cityOutlineMeta = [];
for (const [id, o] of Object.entries(CITY_OUTLINES)) {
  writeFileSync(resolve(root, `assets/pixel/city-outline-${id}.png`), o.px.toPNG());
  cityOutlineMeta.push({ id, src: `city-outline-${id}.png`, x: o.x, y: o.y, w: o.px.w, h: o.px.h });
}
const truckImg = makeTruck();
writeFileSync(resolve(root, "assets/pixel/city-truck.png"), truckImg.toPNG());
writeFileSync(resolve(root, "assets/pixel/birds.png"), buildBirdSheet().toPNG());
const cityIcons = makeCityIcons();
for (const [id, ic] of Object.entries(cityIcons)) {
  writeFileSync(resolve(root, `assets/pixel/icon-city-${id}.png`), ic.toPNG());
}
// Runde 39: Gegner-Gesichter für Arena und Dungeon
const foeIcons = makeFoeIcons();
for (const [id, ic] of Object.entries(foeIcons)) {
  writeFileSync(resolve(root, `assets/pixel/icon-foe-${id}.png`), ic.toPNG());
}
// Runde 54: Icon-First – eigene Steinplatten-Symbolfamilie für die ganze Oberfläche
for (const [id, ic] of Object.entries(makeUiIcons())) {
  writeFileSync(resolve(root, `assets/pixel/ui-${id}.png`), ic.toPNG());
}
writeFileSync(resolve(root, "assets/pixel/icon-gem-purse.png"), makePurseIcon().toPNG());
if (cityIcons.gold) writeFileSync(resolve(root, "assets/pixel/icon-gold.png"), cityIcons.gold.toPNG());
// Runde 12: Stallgehege · Runde 24: Wanted-Schild entfernt, Briefkasten und Hasensymbol neu
writeFileSync(resolve(root, "assets/pixel/pen-back.png"), makePenBack().toPNG());
writeFileSync(resolve(root, "assets/pixel/pen-front.png"), makePenFront().toPNG());
writeFileSync(resolve(root, "assets/pixel/mailbox.png"), makeMailbox().toPNG());
writeFileSync(resolve(root, "assets/pixel/icon-hares-hint.png"), makeHareHintIcon().toPNG());
// Runde 37: Ausrüstungs-Sheet, Artikel-Icons (2x) und graues Plus für leere Felder
writeFileSync(resolve(root, "assets/pixel/equipment.png"), EQUIP_SHEET.toPNG());
for (const item of CITY_GEAR) {
  writeFileSync(resolve(root, `assets/pixel/equip-${item.id}.png`), EQUIP_SPRITES[item.id].scaled(2).toPNG());
}
writeFileSync(resolve(root, "assets/pixel/icon-gear-plus.png"), makePlusSlotIcon().toPNG());
writeFileSync(resolve(root, "assets/pixel/puddle.png"), makePuddle().toPNG());
// Runde 16: Gras, Deko-Kiste und Farm-Dekorationen
writeFileSync(resolve(root, "assets/pixel/grass.png"), makeGrassSheet().toPNG());
writeFileSync(resolve(root, "assets/pixel/deco-crate.png"), makeDecoCrate().toPNG());
for (const d of DECOS) {
  writeFileSync(resolve(root, `assets/pixel/deco-${d.id}.png`), makeDeco(d.id).toPNG());
}
// Runde 21: Tier-Produkte, Lager-Kisten, Brutkasten
for (const pr of PRODUCTS) {
  writeFileSync(resolve(root, `assets/pixel/icon-prod-${pr.id}.png`), makeProductIcon(pr).toPNG());
}
writeFileSync(resolve(root, "assets/pixel/icon-lager.png"), makeLagerIcon().toPNG());
writeFileSync(resolve(root, "assets/pixel/storage.png"), makeStorageSprite().toPNG());
writeFileSync(resolve(root, "assets/pixel/incubator.png"), makeIncubatorSprite().toPNG());
writeFileSync(resolve(root, "assets/pixel/incubator-glass.png"), makeIncubatorGlass().toPNG());
// Runde 22: einzelne Szene-Grafiken fuer die Layout-Werkstatt (Baum, Tanne, Busch, Schneefleck)
const sceneTreePx = makeSnowTree(16, 21);
const scenePinePx = makePineSnow(54, 9);
const sceneBushPx = makeSnowBush(10, 7);
const sceneSnowPx = makeSnowPatch();
writeFileSync(resolve(root, "assets/pixel/scene-tree.png"), sceneTreePx.toPNG());
writeFileSync(resolve(root, "assets/pixel/scene-pine.png"), scenePinePx.toPNG());
writeFileSync(resolve(root, "assets/pixel/scene-bush.png"), sceneBushPx.toPNG());
writeFileSync(resolve(root, "assets/pixel/scene-snow.png"), sceneSnowPx.toPNG());
// Runde 32: 12 Baeume (4 Formen x 3 Groessen) und 10 Buesche fuer die Layout-Werkstatt
const sceneTreeS = makeSnowTree(10, 31);
const sceneTreeL = makeSnowTree(22, 43);
const scenePineS = makePineSnow(35, 4);
const scenePineL = makePineSnow(70, 14);
const sceneBirchS = makeBirchTree(42, 11);
const sceneBirchM = makeBirchTree(56, 17);
const sceneBirchL = makeBirchTree(72, 23);
const sceneOakS = makeOakTree(12, 5);
const sceneOakM = makeOakTree(17, 9);
const sceneOakL = makeOakTree(23, 13);
const sceneBushS = makeSnowBush(7, 11);
const sceneBushL = makeSnowBush(13, 15);
const sceneBerryS = makeBerryBush(7, 21);
const sceneBerryM = makeBerryBush(10, 27);
const sceneBerryL = makeBerryBush(13, 33);
const sceneHollyS = makeHollyBush(8, 41);
const sceneHollyL = makeHollyBush(11, 47);
const sceneHeathS = makeHeathBush(8, 51);
const sceneHeathL = makeHeathBush(11, 57);
for (const [name, px] of [
  ["scene-tree-s.png", sceneTreeS], ["scene-tree-l.png", sceneTreeL],
  ["scene-pine-s.png", scenePineS], ["scene-pine-l.png", scenePineL],
  ["scene-birch-s.png", sceneBirchS], ["scene-birch.png", sceneBirchM], ["scene-birch-l.png", sceneBirchL],
  ["scene-oak-s.png", sceneOakS], ["scene-oak.png", sceneOakM], ["scene-oak-l.png", sceneOakL],
  ["scene-bush-s.png", sceneBushS], ["scene-bush-l.png", sceneBushL],
  ["scene-berry-s.png", sceneBerryS], ["scene-berry.png", sceneBerryM], ["scene-berry-l.png", sceneBerryL],
  ["scene-holly-s.png", sceneHollyS], ["scene-holly-l.png", sceneHollyL],
  ["scene-heath-s.png", sceneHeathS], ["scene-heath-l.png", sceneHeathL],
]) writeFileSync(resolve(root, "assets/pixel", name), px.toPNG());
for (const e of CITY_EGGS) {
  writeFileSync(resolve(root, `assets/pixel/${e.icon}`), makeEggIcon(e).toPNG());
}
for (const g of GEMS) {
  writeFileSync(resolve(root, `assets/pixel/icon-gem-${g.id}.png`), makeGemIcon(g).toPNG());
}

// depth-sorted props: they share the ground line with the animals, so animals pass in front / behind correctly
const props = [
  { id: "house", kind: "house", src: "house.png", x: 247, y: 44, w: 150, h: 124, baseY: 166 },
  { id: "shed", kind: "shed", src: "shed.png", x: 413, y: 100, w: 74, h: 64, baseY: 164 },
  { id: "trough", kind: "trough", src: "trough.png", x: 416, y: 161, w: 42, h: 20, baseY: 181 },
  // Runde 21: Lager (Kisten) und Brutkasten (wird erst nach dem Kauf sichtbar)
  { id: "storage", kind: "storage", src: "storage.png", x: 73, y: 108, w: 54, h: 42, baseY: 148 },
  { id: "incubator", kind: "incubator", src: "incubator.png", x: 190, y: 149, w: 44, h: 40, baseY: 186, hidden: true },
  ...LANTERNS.map((L) => ({
    id: L.id,
    kind: "lantern",
    src: "lantern.png",
    x: L.x - 11,
    y: L.y - 48,
    w: 22,
    h: 48,
    baseY: L.y,
    light: { x: L.x, y: L.y - 37, r: L.r },
  })),
];

const manifest = {
  scene: {
    w: W, h: H, bg: "ranch-bg.png", front: "ranch-front.png", static: "ranch-hub.png", shadow: "shadow.png",
    shed: { src: "shed.png", x: 413, y: 100, w: 74, h: 64 },
    // Runde 43: drei Hausstufen (Stufe 2 = bisheriges Design in 2,5D). Maße in Sprite-Pixeln (unskaliert).
    house: { src: "house.png", w: 150, h: 124, levels: HOUSE_LEVELS },
    trough: { src: "trough.png", w: 42, h: 20 },
    props,
    skyMask: "sky-mask.png",
    clouds: { src: "clouds.png", frames: cloudSheet.frames },
    cloudShadows: { src: "cloud-shadows.png", frames: cloudShadowSheet.frames },
    lightPool: "light-pool.png",
    lightHalo: "light-halo.png",
    outside: {
      bg: "outside-bg.png",
      block: { src: "chopping-block.png", x: 301, y: 216, w: 42, h: 18, baseY: 234 },
      log: { src: "work-log.png", w: 28, h: 10 },
      // Runde 44: Ressourcengruppen, die mit dem Vorrat weniger werden (Index 0 = zuerst weg)
      resources: OUTSIDE_RESOURCES,
      // Runde 44: Eichhörnchen (klettern an Bäumen) und Maulwürfe (wechseln die Erdlöcher)
      fauna: OUTSIDE_FAUNA,
    },
    equipment: { sheet: "equipment.png" },
    work: {
      maxPerStation: 2,
      stations: [
        {
          id: "quarry", name: "Steinbruch", res: "stein", resName: "Stein", kind: "mine", clip: "mine", keyStat: "stamina",
          hotspot: { x: 24, y: 112, w: 190, h: 166 },
          slots: [
            { x: 130, y: 220, dir: 1, impact: { x: 152, y: 212 } },
            { x: 166, y: 246, dir: 1, impact: { x: 188, y: 238 } },
          ],
        },
        {
          id: "wood", name: "Holzfällerlager", res: "holz", resName: "Holz", kind: "wood", clip: "chop", keyStat: "attack",
          hotspot: { x: 238, y: 122, w: 224, h: 136 },
          blockImpact: { x: 322, y: 214 },
          slots: [
            { x: 292, y: 236, dir: 1 },
            { x: 368, y: 236, dir: -1 },
          ],
        },
        {
          id: "ore", name: "Erzgrube", res: "erz", resName: "Erz", kind: "mine", clip: "mine", keyStat: "speed",
          hotspot: { x: 442, y: 112, w: 190, h: 172 },
          slots: [
            { x: 500, y: 216, dir: 1, impact: { x: 522, y: 208 } },
            { x: 536, y: 242, dir: 1, impact: { x: 558, y: 234 } },
          ],
        },
      ],
    },
    hares: {
      src: "hares.png",
      frameW: 16,
      frameH: 16,
      footY: 14,
      axisX: 8,
      colors: 2,
      framesPerColor: 4,
    },
    gems: GEMS.map((g) => ({ id: g.id, name: g.name, main: g.main, light: g.light, dark: g.dark, hi: g.hi, icon: `icon-gem-${g.id}.png` })),
    roster: { max: 10, penStart: PEN_START, penShow: 2 },
    pen: { back: "pen-back.png", front: "pen-front.png", x: PEN.x, y: PEN.y, w: PEN.w, h: PEN.h, baseY: PEN.baseY, backY: PEN.backY, inner: PEN.inner },
    grass: { src: "grass.png", fw: GRASS.fw, fh: GRASS.fh, variants: GRASS.variants, stages: GRASS.stages },
    decos: DECOS.map((d) => ({ ...d, src: `deco-${d.id}.png` })),
    crate: { src: "deco-crate.png", w: 46, h: 42, x: 22, y: 296 },
    // Runde 31: Tiere sammeln Tier-Produkte (1 pro Minute, Lager fasst 1440). Stein, Holz und Erz liegen separat an den Außenstellen.
    products: PRODUCTS.map((pr) => ({ ...pr, icon: `icon-prod-${pr.id}.png` })),
    storage: { src: "storage.png", w: 54, h: 42, baseY: 40, capacity: 1440, rate: 1 / 60, x: 100, y: 148 },
    // Runde 43: Brutkasten mit Glasfront – incubator.png (Kasten mit dunklem Innenraum), Ei wird in window
    // gezeichnet, danach incubator-glass.png (Glasebene) darüber. window in Sprite-Pixeln (unskaliert).
    incubator: { src: "incubator.png", glassSrc: "incubator-glass.png", w: INCUBATOR_META.w, h: INCUBATOR_META.h, baseY: INCUBATOR_META.baseY, window: INCUBATOR_META.window, x: 212, y: 186, price: 2, hatchSec: 25 },
    puddle: { src: "puddle.png", w: 38, h: 15 },
    // Runde 24: kleiner Briefkasten am Hof (fest, anklickbar) – ersetzt das Wanted-Schild
    mailbox: { src: "mailbox.png", x: 367, y: 260, w: 30, h: 42, baseX: 382, baseY: 302 },
    // Runde 22/32: frei aufstellbare Szene-Grafiken (Layout-Werkstatt): 12 Baeume, 10 Buesche, Schneefleck
    sceneDecos: [
      { id: "tree-s", name: "Schneebaum klein", src: "scene-tree-s.png", w: sceneTreeS.w, h: sceneTreeS.h, baseY: sceneTreeS.h - 4 },
      { id: "tree", name: "Schneebaum", src: "scene-tree.png", w: sceneTreePx.w, h: sceneTreePx.h, baseY: sceneTreePx.h - 4 },
      { id: "tree-l", name: "Schneebaum groß", src: "scene-tree-l.png", w: sceneTreeL.w, h: sceneTreeL.h, baseY: sceneTreeL.h - 4 },
      { id: "pine-s", name: "Tanne klein", src: "scene-pine-s.png", w: scenePineS.w, h: scenePineS.h, baseY: scenePineS.h - 2 },
      { id: "pine", name: "Tanne", src: "scene-pine.png", w: scenePinePx.w, h: scenePinePx.h, baseY: scenePinePx.h - 2 },
      { id: "pine-l", name: "Tanne groß", src: "scene-pine-l.png", w: scenePineL.w, h: scenePineL.h, baseY: scenePineL.h - 2 },
      { id: "birch-s", name: "Birke klein", src: "scene-birch-s.png", w: sceneBirchS.w, h: sceneBirchS.h, baseY: sceneBirchS.h - 4 },
      { id: "birch", name: "Birke", src: "scene-birch.png", w: sceneBirchM.w, h: sceneBirchM.h, baseY: sceneBirchM.h - 4 },
      { id: "birch-l", name: "Birke groß", src: "scene-birch-l.png", w: sceneBirchL.w, h: sceneBirchL.h, baseY: sceneBirchL.h - 4 },
      { id: "oak-s", name: "Eiche klein", src: "scene-oak-s.png", w: sceneOakS.w, h: sceneOakS.h, baseY: sceneOakS.h - 4 },
      { id: "oak", name: "Eiche", src: "scene-oak.png", w: sceneOakM.w, h: sceneOakM.h, baseY: sceneOakM.h - 4 },
      { id: "oak-l", name: "Eiche groß", src: "scene-oak-l.png", w: sceneOakL.w, h: sceneOakL.h, baseY: sceneOakL.h - 4 },
      { id: "bush-s", name: "Schneebusch klein", src: "scene-bush-s.png", w: sceneBushS.w, h: sceneBushS.h, baseY: sceneBushS.h - 1 },
      { id: "bush", name: "Schneebusch", src: "scene-bush.png", w: sceneBushPx.w, h: sceneBushPx.h, baseY: sceneBushPx.h - 1 },
      { id: "bush-l", name: "Schneebusch groß", src: "scene-bush-l.png", w: sceneBushL.w, h: sceneBushL.h, baseY: sceneBushL.h - 1 },
      { id: "berry-s", name: "Beerenbusch klein", src: "scene-berry-s.png", w: sceneBerryS.w, h: sceneBerryS.h, baseY: sceneBerryS.h - 1 },
      { id: "berry", name: "Beerenbusch", src: "scene-berry.png", w: sceneBerryM.w, h: sceneBerryM.h, baseY: sceneBerryM.h - 1 },
      { id: "berry-l", name: "Beerenbusch groß", src: "scene-berry-l.png", w: sceneBerryL.w, h: sceneBerryL.h, baseY: sceneBerryL.h - 1 },
      { id: "holly-s", name: "Ilexbusch klein", src: "scene-holly-s.png", w: sceneHollyS.w, h: sceneHollyS.h, baseY: sceneHollyS.h - 1 },
      { id: "holly-l", name: "Ilexbusch groß", src: "scene-holly-l.png", w: sceneHollyL.w, h: sceneHollyL.h, baseY: sceneHollyL.h - 1 },
      { id: "heath-s", name: "Heidebusch klein", src: "scene-heath-s.png", w: sceneHeathS.w, h: sceneHeathS.h, baseY: sceneHeathS.h - 2 },
      { id: "heath-l", name: "Heidebusch groß", src: "scene-heath-l.png", w: sceneHeathL.w, h: sceneHeathL.h, baseY: sceneHeathL.h - 2 },
      { id: "snow", name: "Schneefleck", src: "scene-snow.png", w: sceneSnowPx.w, h: sceneSnowPx.h, baseY: sceneSnowPx.h - 5, flat: true },
    ],
    city: {
      bg: "city-bg.png",
      depth: "city-depth.png",
      truck: { src: "city-truck.png", w: truckImg.w, h: truckImg.h, exhaust: { x: TRUCK_EXHAUST.x, y: TRUCK_EXHAUST.y } },
      hotspots: CITY_HOTSPOTS,
      scene: CITY_SCENE,
      outlines: cityOutlineMeta,
      skins: CITY_SKINS,
      gear: CITY_GEAR,
      decos: DECOS.map((d) => ({ ...d, src: `deco-${d.id}.png` })),
      eggs: CITY_EGGS,
      birds: { src: "birds.png", frameW: 16, frameH: 12, kinds: 6, framesPerKind: 4 },
      incubator: { price: 2, hatchSec: 25 },
    },
  },
  puddles: PUDDLES,
  roam: {
    // Runde 32: Der Zaun steht direkt am Bildrand, darum duerfen die Tiere viel weiter nach aussen laufen.
    xMin: 26, xMax: 614, yMin: 88, yMax: 342,
    fenceLeft: 16, fenceRight: 624,
    blocked: [
      // house: whole visible footprint incl. roof overhang and porch steps
      { x0: 250, y0: 88, x1: 394, y1: 166 },
      // shed + trough together
      { x0: 410, y0: 96, x1: 490, y1: 182 },
      // pen: closed paddock on the right of the shed (incl. gate and fence), Runde 15 kleiner
      { x0: 502, y0: 126, x1: 596, y1: 183 },
      // Runde 20: Laternenpfosten sind nicht mehr fest – sie blockieren dynamisch dort, wo die Laterne gerade steht
      // Runde 32: Briefkasten ist frei verschiebbar und blockiert dynamisch an seinem neuen Platz
    ],
  },
  animals: manifestAnimals,
};
manifest.scene.meadow = { bg: "meadow-bg.png", meta: "meadow-meta.json" };
manifest.scene.wild = { bg: "wild-bg.png", meta: "wild-meta.json" };
// Runde 30: Wildpfad-Run – vier Gebiete und acht Gegnertypen als Pixel-Grafiken
const runArt = buildRunArt();
for (const [name, px] of Object.entries(runArt.backgrounds)) {
  writeFileSync(resolve(root, "assets/pixel", name), px.toPNG());
}
writeFileSync(resolve(root, "assets/pixel/run-enemies.png"), runArt.sheet.toPNG());
manifest.scene.run = { sheet: runArt.meta.sheet, cellW: runArt.meta.cellW, cellH: runArt.meta.cellH, areas: runArt.meta.areas, enemies: runArt.meta.enemies };
writeFileSync(resolve(root, "assets/pixel/run.json"), JSON.stringify(runArt.meta, null, 2));
// Runde 45: gravierte Steintafeln für die drei Hof-Ausgänge
const signArt = buildSignTablets();
for (const [name, px] of Object.entries(signArt.dateien)) {
  writeFileSync(resolve(root, "assets/pixel", name), px.toPNG());
}
writeFileSync(resolve(root, "assets/pixel/sign-tablets.json"), JSON.stringify(signArt.meta, null, 2));
writeFileSync(resolve(root, "assets/pixel/animals.json"), JSON.stringify(manifest, null, 2));
writeFileSync(resolve(root, "pixel-preview.html"), buildPreviewHtml());

console.log("pixel art written:");
console.log("  assets/pixel/ranch-bg.png, ranch-front.png, ranch-hub.png", W * 2 + "x" + H * 2);
console.log("  assets/pixel/shadow.png", shadow.w + "x" + shadow.h);
console.log("  assets/pixel/animals-sheet.png", "frame overview");
for (const m of manifestAnimals) {
  console.log(`  animals/${m.id}.png  ${anims[m.id].length} frames à ${m.frameW}x${m.frameH}  axisX=${m.axisX} footY=${m.footY} shadowW=${m.shadowW}`);
}
console.log("  assets/pixel/outside-bg.png (Rohstoffgebiete), outside-tree/stone/ore-*.png (Runde 44), squirrel.png, mole.png, chopping-block.png, work-log.png, icon-*.png");
console.log("  assets/pixel/hares.png (2 Hasen à 4 Frames), icon-gem-*.png (6 Edelsteine)");
console.log("  assets/pixel/city-bg.png (Stadt Moosstadt), city-depth.png (Tiefenkarte), city-truck.png, birds.png, icon-city-*.png, icon-egg-*.png, icon-gem-purse.png");
console.log("  assets/pixel/pen-back.png, pen-front.png (Stallgehege), mailbox.png (Briefkasten), icon-hares-hint.png (Hasensymbol), puddle.png (Schlammpfütze)");
console.log("  assets/pixel/house-1.png, house-2.png, house-3.png (Hausstufen), house.png (Stufe 2), incubator.png, incubator-glass.png, trough.png, storage.png, mailbox.png (Runde 43)");
console.log("  assets/pixel/grass.png (3×4 Grasstufen), deco-crate.png (Deko-Kiste), " + DECOS.map((d) => "deco-" + d.id + ".png").join(", "));
console.log("  assets/pixel/run-hain.png, run-klamm.png, run-forst.png, run-frost.png, meadow-bg.png (Brunnenwiese), wild-bg.png (Wildfahrtlichtung), run-enemies.png (8 Gegner × 8 Frames), run.json");
console.log("  assets/pixel/animals.json, pixel-preview.html");
