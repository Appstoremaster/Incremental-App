import { Px, C, mulberry32 } from "./pixel-lib.mjs";

/* ============================================================
   Runde 42: Stadtbäume in Tier-Qualität (Umriss, Schattierung,
   Schnee, Textur). Werden nur vom Stadt-Generator benutzt.
   ============================================================ */

// Tanne mit gestuften Zweigen, Schnee auf jeder Etage, Rinde am Stamm.
export function makeCityPine(h, seed = 1) {
  const rng = mulberry32(seed * 97 + 13);
  const trunkH = Math.max(4, Math.round(h * 0.13));
  const canopyH = h - trunkH;
  const w = Math.round(h * 0.66) + 10;
  const p = new Px(w, h + 2);
  const cx = Math.floor(w / 2);
  const tiers = h >= 60 ? 6 : h >= 40 ? 5 : 4;
  const maxHalf = Math.min(cx - 1, Math.round(h * 0.33));

  // Stamm zuerst (wird von den unteren Zweigen überdeckt)
  const ty = canopyH - 3;
  const tw = h >= 56 ? 3 : 2;
  p.rect(cx - tw, ty, tw * 2 + 1, trunkH + 4, C("#6b4a2f"));
  p.rect(cx - tw, ty, tw, trunkH + 4, C("#8c6642"));
  p.rect(cx + tw - 1, ty, 2, trunkH + 4, C("#4a3220"));
  for (let i = 0; i < 4; i++) p.set(cx - tw + Math.floor(rng() * 2), ty + 2 + i * 2, C("#3a281c"));

  // Zweigetagen von oben nach unten
  for (let k = 0; k < tiers; k++) {
    const y0 = Math.round((canopyH * k) / tiers * 0.94);
    const y1 = Math.round((canopyH * (k + 1)) / tiers * 1.0) - (k === tiers - 1 ? 0 : 1);
    const tierH = Math.max(1, y1 - y0 + 1);
    const baseHalf = Math.max(3, Math.round(maxHalf * (0.24 + (0.76 * (k + 1)) / tiers)));
    for (let y = y0; y <= y1; y++) {
      const tt = (y - y0) / Math.max(1, tierH - 1);
      let half = k === 0 ? Math.round(baseHalf * (0.34 + 0.66 * tt)) : Math.round(baseHalf * (0.42 + 0.58 * tt));
      const tip = Math.sin((y1 - y) * 1.9 + k) * 1.4;
      half = Math.max(1, Math.round(half + (tt > 0.55 ? tip : 0)));
      for (let dx = -half; dx <= half; dx++) {
        const rel = dx / Math.max(1, half);
        let col;
        if (rel < -0.32) col = "#5d9073";
        else if (rel < 0.18) col = "#457660";
        else if (rel < 0.55) col = "#365f4d";
        else col = "#2a4c3d";
        if (y === y1) col = rel > 0.15 ? "#1f3b30" : "#2c5142";
        if (y === y0 && k > 0) col = rel < 0 ? "#6c9c7c" : "#3f6b57";
        // Runde 49: etwas weniger Schnee, Schnee mit klaren Licht- und Schattenstufen (wirkt dichter, nicht grell)
        const snowLine = tierH * 0.42;
        const snow = tt * tierH < snowLine - Math.abs(rel + 0.15) * 2.4 + 0.4;
        if (snow) {
          if (rel < -0.05) col = rel < -0.45 ? "#f8fbfd" : "#ecf5fa";
          else if (rel < 0.48) col = "#d6e8f1";
          else col = "#b6d0df";
        }
        if (!snow && rng() < 0.07) col = rel > 0.2 ? "#254436" : "#6a9c78";
        p.set(cx + dx, y, C(col));
      }
    }
  }
  p.set(cx, 0, C("#ffffff"));
  p.rect(cx - 1, 1, 2, 2, C("#f4fafd"));
  p.outline(C("#22332b"));
  return p;
}

// Birke: weiße Rinde mit schwarzen Querstreifen, klare Äste, goldene
// Winterlaub-Tupfer und Schnee auf den Zweigen.
export function makeCityBirch(h, seed = 1) {
  const rng = mulberry32(seed * 131 + 7);
  const w = Math.round(h * 0.72) + 16;
  const p = new Px(w, h + 2);
  const cx = Math.floor(w / 2);
  const baseY = h;
  const topY = Math.round(h * 0.16);
  const lean = Math.round((rng() * 2 - 1) * 2.4);

  const trunkX = (y) => {
    const t = Math.max(0, Math.min(1, (baseY - y) / Math.max(1, baseY - topY)));
    return cx + Math.round(lean * t * t + Math.sin(t * 2.6 + seed) * 0.9);
  };
  const trunkW = (y) => {
    const t = Math.max(0, Math.min(1, (baseY - y) / Math.max(1, baseY - topY)));
    return t < 0.16 ? 5 : t < 0.42 ? 4 : t < 0.72 ? 3 : 2;
  };

  // --- 1. Stamm (weiß, schwarze Lentizellen, Schattenseite rechts)
  for (let y = topY; y <= baseY; y++) {
    const tx = trunkX(y);
    const tw = trunkW(y);
    const halfL = Math.floor((tw - 1) / 2);
    for (let dx = -(tw - 1 - halfL); dx <= halfL; dx++) {
      const rel = dx / Math.max(1, halfL);
      let col = rel < -0.25 ? "#ffffff" : rel < 0.45 ? "#eceae1" : "#c6c7bf";
      // dunkle Querstreifen (unregelmäßig, gelegentlich länger)
      const hsh = Math.sin(y * 2.3 + seed * 5.1) * 0.5 + Math.sin(y * 0.7 + dx + seed) * 0.5;
      const bandY = y % 6;
      if ((bandY === 1 && hsh > 0.1) || (bandY === 4 && hsh > 0.55)) col = rel > 0.3 ? "#2f2b27" : "#3c3731";
      if (y % 11 === 5 && dx > 0) col = "#2f2b27";
      if (y > baseY - 4) col = rel > 0 ? "#6b665e" : "#8f8a80";
      p.set(tx + dx, y, C(col));
    }
  }

  // --- 2. Äste: Liste mit Startpunkt, Richtung, Länge, Bogen
  const branches = [];
  const addBranch = (t, side, lenFrac, riseFrac) => {
    const by = Math.round(baseY - t * (baseY - topY));
    const len = Math.round(h * lenFrac);
    branches.push({ bx: trunkX(by), by, side, len, rise: Math.round(len * riseFrac) });
  };
  addBranch(0.42, -1, 0.3, 0.62);
  addBranch(0.47, 1, 0.3, 0.58);
  addBranch(0.56, -1, 0.26, 0.7);
  addBranch(0.6, 1, 0.26, 0.66);
  addBranch(0.72, -1, 0.2, 0.85);
  addBranch(0.75, 1, 0.19, 0.8);

  // Astlinie + Zweige (werden vor dem Umriss gezeichnet)
  const twigTips = [];
  const drawLimb = (br, outlinePass) => {
    const steps = Math.max(4, br.len);
    let ex = br.bx, ey = br.by;
    const pts = [];
    for (let i = 0; i <= steps; i++) {
      const f = i / steps;
      const x = Math.round(br.bx + br.side * br.len * f);
      const y = Math.round(br.by - br.rise * Math.pow(f, 1.35));
      pts.push([x, y]);
      if (!outlinePass) {
        const th = f < 0.3 ? 2 : 1;
        for (let oy = 0; oy < th; oy++) for (let ox = 0; ox < th; ox++) p.set(x + ox - (th > 1 ? 1 : 0), y + oy, C(f < 0.25 ? "#5a4a3c" : "#4a3e34"));
        if (f < 0.2 && i % 2 === 0) p.set(x + (br.side < 0 ? 1 : -1), y, C("#e6e4da"));
      }
      ex = x; ey = y;
    }
    if (outlinePass) return;
    // feine Zweige am Ende und auf den letzten 40 % des Astes
    for (let k = 0; k < 3; k++) {
      const f = 0.58 + 0.2 * k + rng() * 0.08;
      const base = pts[Math.min(pts.length - 1, Math.round(f * steps))];
      const ang = -0.55 - rng() * 0.5; // nach oben gerichtet
      const tl = 4 + Math.floor(rng() * 4);
      const dirX = (rng() < 0.68 ? br.side : -br.side * 0.4);
      const tx = Math.round(base[0] + dirX * Math.cos(ang) * tl);
      const ty = Math.round(base[1] - Math.sin(-ang) * tl * 0.9 - 1);
      p.line(base[0], base[1], tx, ty, C("#4a3e34"), 1);
      twigTips.push([tx, ty, br.side, k]);
    }
  };
  branches.forEach((br) => drawLimb(br, false));
  // Spitzentrieb
  const topX = trunkX(topY);
  const topTip = [topX + 1, Math.max(2, topY - 8)];
  p.line(topX, topY + 2, topTip[0], topTip[1], C("#4a3e34"), 1);
  twigTips.push([topTip[0], topTip[1], 1, 0], [topTip[0] - 3, topTip[1] + 3, -1, 1]);
  p.line(topX, topY + 5, topTip[0] - 3, topTip[1] + 3, C("#4a3e34"), 1);

  // --- 3. Umriss für Stamm & Äste
  p.outline(C("#26332e"));

  // --- 4. Laub & Schnee (ohne harten Umriss, dafür mit Schattenpixel)
  const leafCols = ["#d9b24a", "#c99a3a", "#e8cc6a", "#b38f3f", "#d4a94a"];
  const leafHi = ["#f4e08a", "#ffe9a8"];
  const snowCols = ["#ffffff", "#f2f9fc", "#d6e7f1"];
  const leafCluster = (tx, ty, big) => {
    const n = big ? 4 : 3;
    // dunkler Schatten unten links
    for (let i = 0; i < n; i++) {
      const ox = Math.round((rng() * 2 - 1) * (big ? 5 : 4));
      const oy = Math.round((rng() * 2 - 1) * (big ? 3.6 : 2.8)) - 1;
      const px = tx + ox, py = ty + oy;
      p.rect(px - 1, py, 3, 2, C(leafCols[Math.floor(rng() * leafCols.length)]));
      p.set(px - 1, py + 2, C("#5a4c2c"));
      p.set(px, py + 2, C("#6b532f"));
      if (rng() < 0.7) { p.set(px - 1, py - 1, C(leafHi[Math.floor(rng() * leafHi.length)])); p.set(px + 1, py, C(leafCols[Math.floor(rng() * leafCols.length)])); }
    }
  };
  const snowClump = (sx, sy, sw) => {
    p.ellipse(sx, sy, sw, 1.5, C(snowCols[0]));
    p.ellipse(sx - 0.6, sy - 0.8, sw * 0.72, 1.1, C("#ffffff"));
    p.ellipse(sx + 0.8, sy + 1.0, sw * 0.8, 1.1, C(snowCols[2]));
  };
  // Schnee auf den Ästen (Mitte bis außen)
  for (const br of branches) {
    const f = 0.45 + rng() * 0.25;
    const sx = Math.round(br.bx + br.side * br.len * f);
    const sy = Math.round(br.by - br.rise * Math.pow(f, 1.35)) - 2;
    snowClump(sx, sy, 3 + rng() * 1.8);
  }
  // Laub an den Zweigspitzen (leicht versetzt, luftig)
  for (const [tx, ty, side, k] of twigTips) {
    leafCluster(tx + side * 1, ty - 1, k === 0);
  }
  // ein paar zusätzliche Laubtupfer entlang der äußeren Äste
  for (const br of branches) {
    for (let j = 0; j < 2; j++) {
      const f = 0.72 + j * 0.14;
      const sx = Math.round(br.bx + br.side * br.len * f) + Math.round(br.side * 2);
      const sy = Math.round(br.by - br.rise * Math.pow(f, 1.35)) - 4 - j;
      if (rng() < 0.75) leafCluster(sx, sy, false);
    }
  }
  // Schneehaube auf dem Spitzentrieb
  snowClump(topTip[0], topTip[1] - 1, 2.6);
  return p;
}

// Runder Schneebaum: sattes grünes Laub mit dicker Schneehaube oben
// (Farbfamilie wie die Hofbäume, aber größer und plastischer).
export function makeCitySnowTree(h, seed = 1) {
  const rng = mulberry32(seed * 173 + 5);
  const w = Math.round(h * 0.86) + 8;
  const p = new Px(w, h + 2);
  const cx = Math.floor(w / 2);
  const baseY = h;
  const trunkH = Math.max(5, Math.round(h * 0.25));
  const r = Math.round(h * 0.37);
  const cy = Math.round(5 + r * 0.95);
  const rx = Math.min(cx - 1, Math.round(h * 0.41));

  // Stamm mit Wurzelansatz
  p.rect(cx - 2, cy + r * 0.3, 5, baseY - Math.round(cy + r * 0.3) + 2, C("#5a4030"));
  p.rect(cx - 2, cy + r * 0.3, 3, baseY - Math.round(cy + r * 0.3) + 2, C("#7c5a3e"));
  p.rect(cx - 2, cy + r * 0.3, 1, baseY - Math.round(cy + r * 0.3) + 2, C("#9a7350"));
  p.rect(cx + 1, cy + r * 0.3, 2, baseY - Math.round(cy + r * 0.3) + 2, C("#3d2c1e"));
  for (let i = 0; i < 5; i++) p.set(cx - 1 + Math.floor(rng() * 3), Math.round(cy + r * 0.5) + i * 3, C("#3d2c1e"));
  p.line(cx - 1, baseY - 2, cx - 5, baseY, C("#5a4030"), 1);
  p.line(cx + 1, baseY - 2, cx + 5, baseY, C("#4a3222"), 1);

  // Baumkrone aus mehreren Ballen
  const blobs = [
    [cx, cy, rx * 0.82, r],
    [cx - rx * 0.5, cy + r * 0.34, rx * 0.56, r * 0.62],
    [cx + rx * 0.5, cy + r * 0.32, rx * 0.56, r * 0.6],
    [cx - rx * 0.06, cy - r * 0.3, rx * 0.68, r * 0.66],
  ];
  const mask = p.unionMask(blobs);
  for (let y = 0; y < p.h; y++) {
    for (let x = 0; x < w; x++) {
      if (!mask[y * w + x]) continue;
      const dx = (x - cx) / rx;
      const dy = (y - cy) / r;
      // Schneegrenze: oberes Fünftel, leicht gewellt (Laub bleibt gut sichtbar)
      // Runde 49: Schneehaube etwas flacher, mit weicher Schattierungskante statt großer weißer Fläche
      const edge = -0.62 + Math.sin(x * 0.46 + seed) * 0.09 + Math.sin(x * 0.19 + seed * 2.1) * 0.06;
      if (dy < edge) {
        let col = "#eef6fb";
        if (dy > edge - 0.16) col = "#c9dfeb";        // Schattenkante unten
        else if (dy < edge - 0.4) col = "#ffffff";
        if (dx > 0.2 && dy > edge - 0.34) col = "#d2e6f0";
        if (dy < edge - 0.62 && dx < 0.2) col = "#ffffff";
        p.set(x, y, C(col));
      } else {
        const relShade = dx * 0.85 + (dy - edge) * 0.35;
        let col = "#4a7a45";
        if (relShade < -0.35) col = "#6b9e5b";        // Licht oben links
        else if (relShade < -0.05) col = "#558a4c";
        else if (relShade > 0.5) col = "#335b38";      // Schatten rechts unten
        else if (relShade > 0.18) col = "#3e6a3d";
        else col = "#4a7a45";
        if (dy > 0.62) col = "#2f5635";
        const sp = rng();
        if (sp < 0.1) col = relShade < 0.1 ? "#7eb169" : "#3f6e42";
        else if (sp < 0.16) col = "#2c5033";
        p.set(x, y, C(col));
      }
    }
  }
  // Schneeklumpen, die in die Krone hineinragen, + Schnee auf der Krone
  for (const [sx, sw] of [[cx - rx * 0.62, rx * 0.2], [cx - rx * 0.05, rx * 0.24], [cx + rx * 0.55, rx * 0.18]]) {
    const sy = Math.round(cy - r * 0.54 + Math.abs(sx - cx) * 0.12) + 2;
    p.ellipse(sx, sy, sw, 2.4, C("#eef6fb"));
    p.ellipse(sx - 1, sy - 1, sw * 0.66, 1.6, C("#ffffff"));
    p.ellipse(sx + 1, sy + 1.6, sw * 0.8, 1.1, C("#bcd6e5"));
  }
  p.ellipse(cx - rx * 0.18, cy - r * 0.52, rx * 0.44, 2.2, C("#ffffff"));
  p.ellipse(cx + rx * 0.22, cy - r * 0.4, rx * 0.32, 1.8, C("#f4fafd"));
  // feine Blattlichter
  for (let i = 0; i < 18; i++) {
    const a = rng() * Math.PI * 2, d = 0.35 + rng() * 0.55;
    const x = Math.round(cx + Math.cos(a) * rx * d);
    const y = Math.round(cy + Math.sin(a) * r * d);
    if (x < 0 || y < 0 || x >= w || y >= p.h || !mask[y * w + x]) continue;
    p.set(x, y, C(i % 3 === 0 ? "#8cbc74" : i % 3 === 1 ? "#35603a" : "#f4fafd"));
  }
  p.outline(C("#22332b"));
  return p;
}

// Kantiger, geschnittener Busch / Buchsbaum mit Schneehaube.
export function makeCityBush(w, seed = 1) {
  const h = Math.max(8, Math.round(w * 0.56));
  const p = new Px(w + 2, h + 2);
  const cx = Math.floor((w + 2) / 2);
  const half = Math.floor(w / 2);
  const top = 1, bot = h;
  const cut = Math.max(2, Math.round(w * 0.16));
  const inShape = (x, y) => {
    if (y < top || y > bot) return false;
    const dyTop = y - top;
    const dyBot = bot - y;
    const inset = Math.max(0, cut - dyTop * 0.9) + Math.max(0, Math.round((cut - dyBot * 1.2) * 0.7));
    return Math.abs(x - cx) <= half - Math.max(0, Math.round(cut - dyTop)) - Math.max(0, Math.round((cut * 0.5 - dyBot)));
  };
  for (let y = top; y <= bot; y++) {
    for (let x = 0; x < w + 2; x++) {
      if (!inShape(x, y)) continue;
      const rel = (x - cx) / half;
      const v = (y - top) / Math.max(1, bot - top);
      let col = "#3f6b44";
      if (rel < -0.35) col = "#5b8c55";
      else if (rel < 0.25) col = "#4a7a4c";
      else col = "#35593b";
      if (v > 0.74) col = rel > 0.1 ? "#294631" : "#33563a";
      const n = Math.sin(x * 1.7 + y * 2.3 + seed) * 43758.5;
      if (n - Math.floor(n) < 0.18) col = rel < 0 ? "#6b9c60" : "#3d6542";
      const snowDepth = Math.max(1.4, h * 0.32 + Math.sin(x * 0.9 + seed) * 1.1);
      if (y - top < snowDepth) {
        col = rel > 0.35 ? "#dbeaf3" : "#f7fbfd";
        if (y - top < snowDepth * 0.3) col = "#ffffff";
      }
      p.set(x, y, C(col));
    }
  }
  p.rect(cx - Math.round(half * 0.5), top, Math.round(half * 0.9), 1, C("#ffffff"));
  p.outline(C("#22332b"));
  return p;
}
