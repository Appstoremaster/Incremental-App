import { Px, C, mulberry32 } from "./pixel-lib.mjs";

const OUTLINE = C("#3a2a1c");

/* ============================================================
   Runde 43: Landhaus in drei Ausbaustufen (2,5D)
   Stufe 1: kleine, abgewohnte Hütte (122×104)
   Stufe 2: aktuelles Mooswinkel-Haus, mit 2,5D-Tiefe (150×124)
   Stufe 3: großes, vornehmes Landhaus (184×150)
   ============================================================ */

// Metadaten für Manifest/Runtime (Pixelmaße, Tür unten mittig, Schornsteine für Rauch)
const HOUSE_LEVELS = [
  {
    id: 1, name: "Schlichte Hütte", src: "house-1.png",
    w: 122, h: 104, topH: 102, doorX: 61,
    chimneys: [{ x: 86, y: 11 }],
  },
  {
    id: 2, name: "Mooswinkel-Haus", src: "house-2.png",
    w: 150, h: 124, topH: 122, doorX: 75,
    chimneys: [{ x: 108, y: 8 }],
  },
  {
    id: 3, name: "Vornehmes Landhaus", src: "house-3.png",
    w: 184, h: 150, topH: 148, doorX: 92,
    chimneys: [{ x: 40, y: 11 }, { x: 140, y: 7 }],
  },
];

// Sonnige Schneekante für Dächer (dieselbe Familie wie Stufe 2)
const H_SNOW = "#f6f1e6", H_SNOW_S = "#d6e0ea";

/* ---------- Stufe 1: kleine, abgewohnte Hütte (122×104) ---------- */

function makeHouseLevel1() {
  const p = new Px(122, 104);
  const r = (x, y, w, h, hex, alpha = 255) => p.rect(x, y, w, h, C(hex, alpha));
  const s = (x, y, hex, alpha = 255) => p.set(x, y, C(hex, alpha));
  const e = (cx, cy, rx, ry, hex, alpha = 255) => p.ellipse(cx, cy, rx, ry, C(hex, alpha));
  const l = (x0, y0, x1, y1, hex, th = 1) => p.line(x0, y0, x1, y1, C(hex), th);
  const dc = 61;
  const PL = "#a6957e", PL_L = "#bba98f", PL_D = "#8b7b67";      // verwitterter Putz
  const TIM = "#4a382e", TIM_L = "#6c523f", TIM_D = "#33261f";    // Gebälk
  const SNOW = H_SNOW, SNOW_S = H_SNOW_S;
  const RAW = "#c9a97a", RAW_D = "#9c7f58";                       // frisches Reparaturholz
  const TEALW = "#5a766c", TEALW_L = "#738f83", TEALW_D = "#415a52"; // verwaschenes Grün

  const outerHalf = (y) => Math.max(0, (y - 5) * 0.96);
  const innerHalf = (y) => (y < 15 ? 0 : Math.min(41, (y - 15) * 1.28));
  const inGable = (x, y) => y >= 15 && Math.abs(x - dc) <= innerHalf(y);

  // --- Schornstein zuerst: das Dach verdeckt später seinen Fuß ---
  for (let y = 15; y <= 42; y++) {
    const off = y < 26 ? 2 : 0;
    const x0 = 80 + off, w = 9;
    r(x0, y, w, 1, "#8b8276");
    r(x0, y, 2, 1, "#a89f92");
    r(x0 + w - 3, y, 3, 1, "#6c645a");
    if (y % 4 === 0) r(x0, y, w, 1, "#777066");
  }
  r(81, 14, 12, 3, "#5c544b"); r(81, 14, 12, 1, "#7c7468");
  r(80, 11, 14, 3, SNOW); r(80, 13, 14, 1, SNOW_S);
  s(83, 10, SNOW); s(88, 10, SNOW); s(84, 10, SNOW); s(86, 10, SNOW_S);

  // --- steiles, flickiges Schindeldach ---
  for (let y = 5; y <= 50; y++) {
    const oh = outerHalf(y), ih = innerHalf(y);
    const xa = Math.round(dc - oh), xb = Math.round(dc + oh);
    for (let x = xa; x <= xb; x++) {
      const d = Math.abs(x - dc), edge = oh - d;
      if (y >= 15 && d <= ih) {
        s(x, y, x < dc - 8 ? PL_L : x > dc + 8 ? PL_D : PL);
      } else if (edge <= 2.2) {
        const left = x < dc;
        if (edge <= 1.05) s(x, y, SNOW);
        else s(x, y, left ? (edge <= 1.6 ? "#8a6f55" : "#6a5241") : (edge <= 1.6 ? "#5e4838" : "#48352a"));
      } else {
        const row = Math.floor((y - 5) / 5);
        const left = x < dc;
        let col = left ? (row % 2 ? "#75695c" : "#7e7264") : (row % 2 ? "#655a4f" : "#6d6257");
        if ((y - 5) % 5 === 0) col = left ? "#55493f" : "#483d35";
        s(x, y, col);
      }
    }
  }
  // Ersatzschindeln, Fehlstellen und Moos (nur auf Dachfläche)
  const roofPatch = (x0, y0, w, h, col, hi) => {
    for (let yy = y0; yy < y0 + h; yy++) for (let xx = x0; xx < x0 + w; xx++) {
      if (inGable(xx, yy)) continue;
      const edge = outerHalf(yy) - Math.abs(xx - dc);
      if (edge <= 2.3) continue;
      if (xx < Math.round(dc - outerHalf(yy)) || xx > Math.round(dc + outerHalf(yy))) continue;
      s(xx, yy, hi && xx === x0 ? hi : col);
    }
  };
  roofPatch(45, 34, 4, 3, "#a39482", "#b8a996");
  roofPatch(73, 30, 4, 3, "#b0a18f", "#c4b5a1");
  roofPatch(38, 40, 3, 2, "#a39482", "#b8a996");
  roofPatch(86, 42, 4, 3, "#a39482", "#b8a996");
  roofPatch(63, 21, 3, 2, "#3a332e", "#3a332e"); // dunkle Fehlstelle
  roofPatch(54, 43, 3, 2, "#3a332e", "#3a332e");
  roofPatch(30, 45, 4, 3, "#6d7f58", "#87996c"); // Moos am Traufrand
  roofPatch(85, 45, 5, 3, "#6d7f58", "#87996c");
  // Schnee: dünner als beim großen Haus, mit Lücken
  for (let y = 5; y <= 50; y++) {
    const oh = outerHalf(y), ih = innerHalf(y);
    const xa = Math.round(dc - oh), xb = Math.round(dc + oh);
    for (let x = xa; x <= xb; x++) {
      const d = Math.abs(x - dc), edge = oh - d;
      if (y >= 15 && d <= ih) continue;
      if (edge <= 1.05) continue;
      if (edge <= 2.2 && y > 9) continue;
      const noise = Math.sin(x * 0.31 + y * 0.43) + Math.sin(x * 0.14 - y * 0.25 + 1.4);
      if (edge > 2.3 && edge <= 5.8 && noise > 0.2) s(x, y, noise > 1.05 ? SNOW : SNOW_S);
      else if (y <= 10 && noise > 0.1) s(x, y, SNOW);
      else if (edge > 2.3 && noise > 1.45) s(x, y, SNOW_S);
    }
  }
  // Schneewulst am First (leicht unregelmäßig)
  for (let x = 55; x <= 67; x++) if (Math.sin(x * 0.7) + Math.sin(x * 0.23) > -0.6) { s(x, 5, SNOW); s(x + 1, 6, SNOW_S); if (Math.sin(x * 0.9) > 0.4) s(x, 6, SNOW); }
  // Reparaturbrett am rechten Dachrand
  l(86, 38, 95, 28, RAW, 2);
  l(86, 39, 95, 29, RAW_D, 1);

  // --- Giebel: graue Bretter, Flickstelle, zugemauertes/vernageltes Fenster ---
  for (let y = 16; y <= 49; y++) {
    const ih = innerHalf(y);
    const xl = Math.round(dc - ih), xr = Math.round(dc + ih);
    if (xr - xl < 8) continue;
    for (let x = xl + 2; x <= xr - 2; x++) {
      if ((x - dc) % 4 === 0) s(x, y, PL_D);
      else if ((x - dc) % 4 === 1) s(x, y, PL_L);
    }
    s(xl, y, TIM); s(xl + 1, y, TIM_L); s(xr, y, TIM); s(xr - 1, y, TIM_D);
  }
  // helle Putzflickstelle im Giebel
  for (let y = 34; y <= 42; y++) for (let x = 50; x <= 60; x++) {
    if (!inGable(x, y)) continue;
    const j = Math.sin(x * 1.9 + y * 2.1);
    if (j > -0.45) s(x, y, j > 0.8 ? "#cdbb9f" : "#bfae92");
  }
  // Giebelfenster, mit Brett vernagelt
  r(54, 22, 15, 15, TIM); r(54, 22, 15, 1, TIM_L); r(54, 36, 15, 1, TIM_D);
  r(56, 24, 11, 11, "#46565e");
  r(57, 25, 9, 2, "#5d707a");
  l(55, 33, 69, 25, RAW, 2);
  l(55, 35, 69, 27, RAW_D, 1);
  s(57, 30, "#2f2a26"); s(65, 27, "#2f2a26");
  // Schnee auf dem Fenstersims
  r(52, 37, 19, 2, RAW_D); r(52, 37, 19, 1, SNOW); s(55, 36, SNOW); s(62, 36, SNOW_S);

  // --- Traufbalken, leicht durchhängend, mit Schnee ---
  for (let x = 7; x <= 114; x++) {
    const sag = Math.round(Math.sin((x - 7) * 0.034) * 1.15);
    r(x, 50 + sag, 1, 4, TIM);
    s(x, 50 + sag, TIM_L);
    s(x, 53 + sag, TIM_D);
    const sn = Math.sin(x * 0.47) + Math.sin(x * 0.19 + 0.8);
    if (sn > 0.25) s(x, 49 + sag, SNOW);
    if (sn > 1.0) { s(x, 48 + sag, SNOW); s(x + 1, 49 + sag, SNOW_S); }
  }

  // --- Wand: graubraune Bretter/Putz, Traufschatten ---
  for (let y = 54; y <= 88; y++) {
    for (let x = 16; x <= 105; x++) s(x, y, x < 28 ? PL_L : x > 93 ? PL_D : PL);
  }
  r(16, 54, 90, 3, "#3a2a1c", 50);
  // senkrechte Brettfugen mit Lücken
  for (let x = 22; x <= 101; x += 5) {
    for (let y = 57; y <= 88; y++) {
      if (Math.sin(x * 0.7 + y * 0.11) > -0.55) s(x, y, PL_D);
      if (Math.sin(x * 0.3 + y * 0.4 + 1.7) > 0.72) s(x + 1, y, PL_L);
    }
  }
  // Putzflickstellen
  for (let y = 79; y <= 86; y++) for (let x = 83; x <= 97; x++) {
    if (y < 79 + Math.round(Math.sin(x * 0.9) * 1.2 + 1.2)) continue;
    const j = Math.sin(x * 1.7 + y * 2.3);
    if (j > -0.4) s(x, y, j > 0.9 ? "#d2c3a8" : "#c4b498");
  }
  for (let y = 57; y <= 62; y++) for (let x = 36; x <= 45; x++) {
    if (y < 57 + Math.round(Math.cos(x * 0.8) * 1.1 + 1.1)) continue;
    const j = Math.sin(x * 1.5 + y * 1.9 + 2);
    if (j > -0.3) s(x, y, j > 0.8 ? "#cdbb9f" : "#bfae92");
  }
  // Fachwerk: Eckpfosten, leicht schief, Kopfbänder
  r(16, 54, 5, 34, TIM); r(16, 54, 1, 34, TIM_L); r(20, 54, 1, 34, TIM_D);
  for (let y = 54; y <= 88; y++) {
    const off = y > 72 ? 1 : 0;
    s(101 + off, y, TIM); s(102 + off, y, TIM_L); s(104 + off, y, TIM_D); s(105 + off, y, TIM_D);
  }
  r(16, 54, 90, 2, "#2c1f17", 110);

  // --- rechte Giebelseite (2,5D) ---
  for (let i = 0; i <= 8; i++) {
    const t = i / 8;
    const yt = Math.round(53 - 4 * t), yb = Math.round(92 - 4 * t);
    const col = i >= 6 ? (i === 6 ? TIM : TIM_D) : (i === 0 ? "#7d6c5a" : t > 0.5 ? "#83725f" : "#94826c");
    r(106 + i, yt, 1, yb - yt + 1, col);
  }
  r(106, 53, 6, 4, "#2f221b", 80);
  r(106, 86, 9, 4, "#6e675d"); r(106, 86, 9, 1, "#8d8679");
  r(106, 88, 9, 2, "#5c564e");
  s(110, 60, "#6f5f4f"); s(111, 66, "#6f5f4f"); s(109, 74, "#6f5f4f");

  // --- Feldsteinsockel ---
  r(15, 88, 92, 4, "#8c8579");
  r(15, 88, 92, 1, "#b0a99c");
  for (let x = 15, k = 0; x < 107; k++) {
    const w = [7, 10, 6, 9, 8, 11, 7, 9][k % 8];
    r(x, 88, 1, 4, "#6a6359");
    s(x + 2, 90, "#736c61"); s(x + Math.floor(w / 2), 91, "#6a6359");
    x += w;
  }
  r(15, 91, 92, 1, "#5e584f");
  // Moos am Sockel
  for (const [mx, my] of [[19, 91], [20, 90], [21, 91], [33, 91], [34, 90], [65, 91], [66, 91], [97, 91], [98, 90]]) s(mx, my, (mx + my) % 2 ? "#6d8a5a" : "#8aa374");

  // --- Fenster links: warm, ein Laden hängt schief ---
  r(25, 62, 8, 17, "#ffcf8a", 20);
  // schiefer linker Laden
  for (let y = 64; y <= 79; y++) { const off = y > 71 ? 1 : 0; r(23 + off, y, 5, 1, TEALW); s(23 + off, y, TEALW_L); s(27 + off, y, TEALW_D); }
  for (let y = 67; y <= 76; y += 3) r(25 + (y > 71 ? 1 : 0), y, 3, 1, TEALW_D);
  // Rahmen
  r(29, 63, 16, 17, TIM); r(29, 63, 16, 1, TIM_L); r(29, 63, 1, 17, TIM_L);
  r(31, 65, 12, 13, "#e3b064");
  r(32, 66, 11, 4, "#f6d288");
  r(33, 67, 7, 2, "#ffe9b0");
  r(31, 65, 2, 13, "#c9954f", 160);
  r(36, 65, 2, 13, TIM); r(31, 70, 12, 2, TIM);
  // rechter Laden (gerade)
  r(45, 64, 5, 15, TEALW); r(45, 64, 5, 1, TEALW_L); r(49, 64, 1, 15, TEALW_D);
  for (let y = 67; y <= 77; y += 3) r(46, y, 3, 1, TEALW_D);
  s(46, 63, SNOW); s(47, 63, SNOW); s(48, 63, SNOW_S);
  // Sims mit Schnee
  r(27, 80, 20, 2, "#5b4335"); r(27, 80, 20, 1, "#7a5c48");
  s(30, 79, SNOW); s(31, 79, SNOW); s(38, 79, SNOW); s(39, 79, SNOW_S); s(40, 79, SNOW);

  // --- Fenster rechts: kalt, ein Laden fehlt, Brett vernagelt ---
  r(79, 63, 16, 17, TIM); r(79, 63, 16, 1, TIM_L); r(79, 63, 1, 17, TIM_L);
  r(81, 65, 12, 13, "#4e616c");
  r(82, 66, 10, 3, "#6f8794");
  s(83, 67, "#93aab6"); s(84, 68, "#93aab6"); l(83, 75, 90, 67, "#7d9aa8");
  r(86, 65, 2, 13, TIM); r(81, 70, 12, 2, TIM);
  // linker Laden (verwittert)
  r(73, 64, 5, 15, TEALW); r(73, 64, 5, 1, TEALW_L); r(77, 64, 1, 15, TEALW_D);
  for (let y = 67; y <= 77; y += 3) r(74, y, 3, 1, TEALW_D);
  s(74, 63, SNOW_S); s(75, 63, SNOW);
  // Reparaturbrett schräg über das Fenster
  l(77, 77, 96, 66, RAW, 2);
  l(77, 79, 96, 68, RAW_D, 1);
  s(79, 76, "#4a382e"); s(93, 68, "#4a382e");
  // Sims
  r(77, 80, 20, 2, "#5b4335"); r(77, 80, 20, 1, "#7a5c48");
  s(80, 79, SNOW); s(81, 79, SNOW); s(89, 79, SNOW_S); s(90, 79, SNOW);

  // --- Eingang: schiefes Vordach, Pfosten, Tür mit Reparaturbrett ---
  // Vordach (kleines Schindeldach)
  for (let y = 60; y <= 68; y++) {
    const half = Math.round((y - 59) * 1.55);
    const xa = Math.round(dc - half), xb = Math.round(dc + half);
    for (let x = xa; x <= xb; x++) {
      const left = x < dc;
      let col = left ? "#7b6c5c" : "#66594c";
      if ((y - 60) % 3 === 0) col = left ? "#5c4f43" : "#4e4238";
      const edge = half - Math.abs(x - dc);
      if (edge <= 1.1) col = left ? "#6a5241" : "#4a372b";
      s(x, y, col);
    }
  }
  for (let x = 49; x <= 73; x++) {
    const yTop = 60 + Math.round(Math.abs(x - dc) * 0.0);
    if (Math.sin(x * 0.55 + 0.3) + Math.sin(x * 0.21) > -0.25) s(x, yTop + (Math.abs(x - dc) > 8 ? 2 : 0), SNOW);
  }
  for (let x = 55; x <= 67; x++) if (Math.sin(x * 0.8) > -0.1) s(x, 59, SNOW);
  // Traufbrett + Pfosten (rechter Pfosten gelehnt, frisches Holz)
  r(47, 68, 29, 2, TIM); r(47, 68, 29, 1, TIM_L);
  r(49, 70, 2, 18, TIM); r(49, 70, 1, 18, TIM_L);
  for (let y = 70; y <= 88; y++) {
    const off = Math.round((y - 70) * 0.12);
    s(72 + off, y, RAW); s(73 + off, y, RAW_D); s(74 + off, y, RAW_D);
  }
  // warme Laterne am linken Pfosten
  e(52, 75, 7, 7, "#ffd88f", 36);
  r(47, 73, 3, 1, "#2f2620");
  r(46, 74, 5, 6, "#3a2e26");
  r(47, 75, 3, 4, "#ffe08a"); s(48, 76, "#fff6cf"); s(48, 77, "#ffd05a");
  // Türrahmen, leicht schief
  l(52, 69, 70, 68, TIM, 2); l(52, 68, 70, 67, TIM_L, 1);
  r(53, 70, 3, 18, TIM); r(53, 70, 1, 18, TIM_L);
  for (let y = 69; y <= 88; y++) { const off = y > 79 ? 1 : 0; r(67 + off, y, 3, 1, TIM); s(67 + off, y, TIM_L); s(69 + off, y, TIM_D); }
  // Türblatt (verwaschenes Grün), zwei Felder
  r(56, 70, 11, 18, TEALW);
  r(56, 70, 11, 1, TEALW_L);
  for (let x = 59; x < 67; x += 3) r(x, 71, 1, 17, TEALW_D);
  r(58, 72, 7, 5, TEALW_D); r(58, 72, 7, 1, TEALW); s(59, 73, TEALW_L);
  r(58, 80, 7, 6, TEALW_D); r(58, 80, 7, 1, TEALW); s(59, 81, TEALW_L);
  s(65, 79, "#e8c268"); s(65, 80, "#8f6a2a");
  // schräg genageltes Reparaturbrett
  l(55, 85, 68, 77, RAW, 2);
  l(55, 87, 68, 79, RAW_D, 1);
  s(57, 83, "#4a382e"); s(66, 79, "#4a382e");
  // Schwelle + Schnee am Fuß
  r(52, 87, 20, 1, "#2f2620");
  e(53, 89, 5, 1.6, SNOW); e(69, 89, 4, 1.4, SNOW_S);

  // --- Stufen ---
  r(50, 88, 22, 3, "#b8ad9b"); r(50, 88, 22, 1, "#d0c7b8");
  r(50, 90, 22, 1, "#8f8576");
  r(46, 91, 30, 3, "#a19687"); r(46, 91, 30, 1, "#c1b8a8"); r(46, 93, 30, 1, "#7f7668");
  s(58, 89, "#7f7668"); s(58, 90, "#8f8576"); s(64, 92, "#7f7668"); s(70, 92, "#7f7668");
  e(47, 92, 4, 1.6, SNOW); e(76, 92, 4, 1.6, SNOW); s(45, 92, "#ffffff"); s(78, 92, SNOW_S);
  e(61, 94, 18, 2.0, "#ffcf8a", 40);

  // --- Gras, Schneereste, Unkraut ---
  e(13, 91, 6, 2.2, "#e9eef2"); e(111, 89, 5, 1.8, "#e9eef2");
  e(22, 93, 5, 1.6, "#e9eef2"); e(98, 93, 6, 1.8, "#e9eef2");
  s(12, 90, "#ffffff"); s(14, 90, "#ffffff"); s(110, 88, "#ffffff"); s(112, 89, "#ffffff");
  for (const [tx, ty] of [[9, 92], [15, 93], [35, 93], [42, 92], [80, 93], [103, 92], [108, 93], [114, 91], [117, 90]]) {
    s(tx, ty, "#5f7c63"); s(tx, ty - 1, "#8aa387"); s(tx + 1, ty - 1, "#6c8a5f");
  }
  // kleines Unkraut am Sockel
  s(24, 90, "#7f9a6a"); s(23, 89, "#9ab584"); s(84, 90, "#6d8a5a"); s(83, 89, "#8aa374");

  p.outline(OUTLINE);
  return p;
}

/* ---------- Stufe 2: das bekannte Haus, 2,5D aufgewertet (150×124) ---------- */

function makeHouseLevel2() {
  const p = new Px(150, 124);
  const r = (x, y, w, h, hex, alpha = 255) => p.rect(x, y, w, h, C(hex, alpha));
  const s = (x, y, hex, alpha = 255) => p.set(x, y, C(hex, alpha));
  const e = (cx, cy, rx, ry, hex, alpha = 255) => p.ellipse(cx, cy, rx, ry, C(hex, alpha));
  const l = (x0, y0, x1, y1, hex, th = 1) => p.line(x0, y0, x1, y1, C(hex), th);

  // Runde 31: gemütliches Landhaus mit Giebelfront, warmen Fenstern, Schornstein und Schnee
  const PL = "#cdb38e", PL_L = "#dcc5a0", PL_D = "#af967b";      // Putz
  const TIM = "#4a362d", TIM_L = "#6a5040", TIM_D = "#33251f";    // Gebälk
  const SNOW = "#f6f1e6", SNOW_S = "#d6e0ea";
  const TEAL = "#3e6b69", TEAL_L = "#548683", TEAL_D = "#2d504e"; // Fensterläden
  const dc = 75;

  // --- Schornstein zuerst (das Dach verdeckt seinen Fuß), mit dunkler Seitenfläche ---
  r(102, 12, 10, 26, "#8b776c");
  r(102, 12, 2, 26, "#a48f82");
  r(110, 12, 4, 26, "#6b584e");
  r(109, 12, 1, 26, "#5c4a41");
  for (const by of [17, 22, 27, 32]) r(103, by, 6, 1, "#75635a");
  s(106, 19, "#75635a"); s(107, 25, "#75635a"); s(105, 30, "#75635a");
  r(99, 11, 17, 4, "#4b3b35");
  r(99, 11, 17, 1, "#6c564c");
  r(114, 11, 4, 4, "#332722");
  r(98, 8, 20, 3, SNOW);
  r(98, 11, 20, 1, SNOW_S);
  s(101, 7, SNOW); s(108, 7, SNOW); s(114, 7, SNOW); s(117, 9, SNOW_S);

  // --- Dachschrägen mit Bargeboard und Giebelwand ---
  const outerHalf = (y) => Math.max(0, (y - 4) / 0.754);
  const innerHalf = (y) => (y < 15 ? 0 : Math.min(53, (y - 15) * 1.282));
  for (let y = 4; y <= 56; y++) {
    const oh = outerHalf(y);
    const ih = innerHalf(y);
    const xa = Math.round(dc - oh), xb = Math.round(dc + oh);
    for (let x = xa; x <= xb; x++) {
      const d = Math.abs(x - dc);
      const edge = oh - d;
      if (y >= 15 && d <= ih) {
        s(x, y, x < dc - 10 ? PL_L : x > dc + 12 ? PL_D : PL);
      } else if (edge <= 2.3) {
        // 2,5D: dunkles Bargeboard mit heller Kante an den Dachschrägen
        const left = x < dc;
        if (edge <= 1.05) s(x, y, edge < 0.5 && y > 8 ? SNOW_S : SNOW);
        else s(x, y, left ? (edge <= 1.6 ? "#8a6b52" : "#684e3e") : (edge <= 1.6 ? "#5e4638" : "#463327"));
      } else {
        const left = x < dc;
        const band = Math.floor((y - 4) / 6) % 2;
        let col = left ? (band ? "#5d6a77" : "#64727f") : (band ? "#4a5561" : "#505c68");
        if ((y - 4) % 6 === 0) col = left ? "#3f4a55" : "#353f49";
        s(x, y, col);
      }
    }
  }
  // Schnee auf dem Dach: dicke Kante an den Schrägen und weiche Flecken
  for (let y = 4; y <= 56; y++) {
    const oh = outerHalf(y);
    const ih = innerHalf(y);
    const xa = Math.round(dc - oh), xb = Math.round(dc + oh);
    for (let x = xa; x <= xb; x++) {
      const d = Math.abs(x - dc);
      if (y >= 15 && d <= ih) continue;
      const edge = oh - d;
      if (edge <= 2.3) {
        // Schneeauflage auf dem Bargeboard: unregelmäßige Wulst
        const wv = Math.sin(x * 0.41 + y * 0.33) + Math.sin(x * 0.17 + 0.6);
        if (edge <= 1.05 && (wv > -0.5 || y < 10)) s(x, y, wv > 0.8 ? SNOW : SNOW_S);
        else if (edge <= 1.05) s(x, y, "#6f5848");
        continue;
      }
      const noise = Math.sin(x * 0.29 + y * 0.41) + Math.sin(x * 0.13 - y * 0.23 + 1.1);
      if (edge <= 6.5 && noise > 0.85) s(x, y, noise > 1.35 ? SNOW : SNOW_S);
      else if (y <= 11 && noise > -0.1) s(x, y, edge <= 5.2 && y <= 7 ? SNOW : SNOW_S);
    }
  }
  for (const [sx, sy] of [[64, 11], [72, 9], [82, 10], [90, 14], [61, 48], [96, 37], [32, 44], [48, 24]]) {
    s(sx, sy, SNOW); s(sx + 1, sy, SNOW); if (sy < 20) s(sx, sy + 1, SNOW_S);
  }

  // --- Giebelschmuck: Gebälk, Pfosten, Querbalken, Giebelfenster ---
  for (let y = 16; y <= 56; y++) {
    const ih = innerHalf(y);
    const xl = Math.round(dc - ih), xr = Math.round(dc + ih);
    s(xl, y, TIM); s(xl + 1, y, TIM_L); s(xl + 2, y, PL_D);
    s(xr, y, TIM); s(xr - 1, y, TIM_D); s(xr - 2, y, PL_D);
  }
  r(74, 18, 3, 38, TIM);
  r(74, 18, 1, 38, TIM_L);
  s(74, 17, "#f2e8d4"); s(75, 16, "#f2e8d4"); s(76, 17, "#d9c9b0");
  r(49, 44, 52, 3, TIM);
  r(49, 44, 52, 1, TIM_L);
  r(49, 46, 52, 1, TIM_D);
  for (const [bx, by] of [[53, 48], [97, 48], [75, 50]]) s(bx, by, TIM);
  s(52, 48, TIM); s(98, 48, TIM);
  // Kopfbänder am Giebelfuß
  l(50, 44, 56, 40, TIM, 2);
  l(100, 44, 94, 40, TIM, 2);
  // Giebelfenster
  r(64, 25, 22, 20, "#ffcf8a", 22);
  r(67, 26, 16, 17, TIM);
  r(67, 26, 16, 1, TIM_L);
  r(69, 28, 12, 13, "#f3c472");
  r(70, 29, 10, 4, "#ffe2a3");
  r(71, 30, 6, 2, "#fff0c4");
  r(74, 28, 2, 13, TIM); r(69, 34, 12, 2, TIM);
  for (const [sx, sy] of [[63, 28], [82, 28]]) {
    r(sx, sy, 4, 13, TEAL);
    r(sx, sy, 4, 1, TEAL_L);
    for (let yy = sy + 3; yy < sy + 12; yy += 3) r(sx + 1, yy, 2, 1, TEAL_D);
  }
  r(66, 43, 18, 2, "#5b4335");
  r(66, 43, 18, 1, "#7a5c48");
  r(64, 44, 22, 1, "#3a2a1c", 90);

  // --- Eave / Dachkante mit Schneelast (Fascia mit Lichtkante) ---
  r(5, 56, 140, 4, TIM);
  r(5, 56, 140, 1, TIM_L);
  r(5, 59, 140, 1, TIM_D);
  r(5, 60, 140, 1, "#2c1f17", 90);
  for (let x = 5; x <= 144; x++) {
    const wv = Math.sin(x * 0.33) + Math.sin(x * 0.14 + 1.3);
    if (wv > 0.15) s(x, 55, SNOW);
    if (wv > 0.75) { s(x, 54, SNOW); s(x + 1, 55, SNOW_S); }
  }

  // --- rechte Giebelseite (2,5D): schattige Putzfläche mit Fachwerk ---
  for (let i = 0; i <= 9; i++) {
    const t = i / 9;
    const yt = Math.round(60 - 5 * t), yb = Math.round(112 - 5 * t);
    let col = i === 0 ? "#8b7560" : (t > 0.55 ? "#a28b73" : "#b29a80");
    if (i >= 7) col = i === 7 ? TIM : TIM_D;
    r(130 + i, yt, 1, yb - yt + 1, col);
  }
  // Traufschatten + Querbalken + kleines Seitenfenster + Sockel auf der Seite
  for (let i = 0; i <= 9; i++) {
    const t = i / 9;
    const yt = Math.round(60 - 5 * t);
    r(130 + i, yt, 1, 3, "#2c1f17", 95);
  }
  for (let i = 0; i <= 6; i++) {
    const t = i / 9;
    const yb = Math.round(81 - 3 * t);
    r(130 + i, yb, 1, 2, i === 0 ? TIM : "#5e4638");
    r(130 + i, Math.round(yb + 0.1), 1, 1, TIM_L);
  }
  // kleines dunkles Fenster auf der Seite
  r(132, 70, 5, 9, TIM); r(133, 71, 3, 7, "#6f8794"); r(134, 71, 2, 2, "#8fa8b4");
  r(131, 79, 6, 1, TIM_D);
  // Steinsockel der Seite
  for (let i = 0; i <= 9; i++) {
    const t = i / 9;
    const yb = Math.round(112 - 5 * t);
    r(130 + i, yb - 4, 1, 4, i >= 7 ? "#6a645a" : i === 0 ? "#9a9183" : "#847c6f");
    s(130 + i, yb - 4, "#b3aa9c");
    s(130 + i, yb - 1, "#5f594f");
  }

  // --- Putzwand ---
  for (let y = 60; y < 108; y++) {
    for (let x = 20; x <= 129; x++) {
      s(x, y, x < 36 ? PL_L : x > 112 ? PL_D : PL);
    }
  }
  for (const [tx, ty] of [[30, 68], [44, 78], [36, 98], [112, 70], [120, 92], [98, 78], [60, 72], [90, 98], [26, 84], [124, 66], [88, 66]]) {
    s(tx, ty, PL_L); s(tx + 1, ty, PL_L); s(tx, ty + 1, PL_D);
  }
  r(20, 60, 110, 3, "#3a2a1c", 60);
  // Fachwerk: Ecksäulen, Stockbalken
  r(20, 60, 5, 48, TIM); r(20, 60, 1, 48, TIM_L); r(24, 60, 1, 48, TIM_D);
  r(125, 60, 5, 48, TIM); r(125, 60, 1, 48, TIM_L); r(129, 60, 1, 48, TIM_D);
  r(20, 81, 110, 4, TIM);
  r(20, 81, 110, 1, TIM_L);
  r(20, 84, 110, 1, TIM_D);
  for (const [bx, by] of [[30, 82], [50, 82], [60, 82], [90, 82], [100, 82], [118, 82]]) s(bx, by, TIM_D);
  for (const px of [26, 123]) for (let y = 62; y < 80; y += 6) s(px, y, TIM_D);
  // Steinsockel
  r(18, 108, 114, 4, "#8f8679");
  r(18, 108, 114, 1, "#b3aa9c");
  for (let bx = 24; bx < 132; bx += 11) s(bx, 109, "#6d655b");
  for (let bx = 29; bx < 132; bx += 11) s(bx - 1, 110, "#6d655b");
  r(18, 111, 114, 1, "#665f56");
  for (const [mx, my] of [[21, 111], [22, 110], [104, 111], [128, 111], [127, 110]]) s(mx, my, (mx + my) % 2 ? "#6d8a5a" : "#8aa374");

  // --- Fenster mit Läden und Blumenkästen ---
  const pane = (wx, wy, w, h, lit, shut, box) => {
    if (lit) r(wx - 5, wy - 5, w + 10, h + 10, "#ffcf8a", 22);
    if (shut) {
      for (const sx of [wx - 6, wx + w + 1]) {
        r(sx, wy, 5, h, TEAL);
        r(sx, wy, 5, 1, TEAL_L);
        r(sx + 4, wy, 1, h, TEAL_D);
        for (let yy = wy + 3; yy < wy + h - 1; yy += 3) r(sx + 1, yy, 3, 1, TEAL_D);
        for (let k = 0; k < 5; k++) if ((k + sx) % 3 !== 0) s(sx + k, wy - 1, k === 1 ? SNOW : SNOW_S);
      }
      r(wx - 5, wy - 2, 5, 1, TIM_D); r(wx + w + 1, wy - 2, 5, 1, TIM_D);
    }
    r(wx - 2, wy - 2, w + 4, h + 4, TIM);
    r(wx - 2, wy - 2, w + 4, 1, TIM_L);
    r(wx - 2, wy - 2, 1, h + 4, TIM_L);
    r(wx - 2, wy + h + 1, w + 4, 1, TIM_D);
    if (lit) {
      r(wx, wy, w, h, "#f3c472");
      r(wx + 1, wy + 1, w - 2, 3, "#ffe0a0");
      r(wx + 2, wy + 2, Math.max(2, w - 8), 2, "#fff0c4");
      r(wx, wy, 2, h, "#e8b06a", 165);
      r(wx + w - 2, wy, 2, h, "#e8b06a", 165);
      s(wx + 3, wy + h - 3, "#ffe9b8"); s(wx + w - 4, wy + h - 4, "#ffe9b8");
    } else {
      r(wx, wy, w, h, "#8aa9b8");
      r(wx + 1, wy + 1, w - 2, 3, "#a9c4d0");
      s(wx + 2, wy + 2, "#d7e7ee"); s(wx + 3, wy + 3, "#c4dae4");
      l(wx + 2, wy + h - 4, wx + w - 4, wy + 2, "#c4dae4");
    }
    r(wx + Math.floor(w / 2) - 1, wy, 2, h, TIM);
    r(wx, wy + Math.floor(h / 2) - 1, w, 2, TIM);
    r(wx - 4, wy + h + 2, w + 8, 2, "#5b4335");
    r(wx - 4, wy + h + 2, w + 8, 1, "#7a5c48");
    for (let k = 2; k < w + 4; k += 5) s(wx - 2 + k, wy + h + 1, SNOW);
    if (box) {
      r(wx - 4, wy + h + 4, w + 8, 4, "#6b4a33");
      r(wx - 4, wy + h + 4, w + 8, 1, "#8a6347");
      r(wx - 4, wy + h + 7, w + 8, 1, "#4a3222");
      for (let fx = wx - 3; fx < wx + w + 1; fx += 4) {
        s(fx, wy + h + 3, "#6d8f5c"); s(fx + 1, wy + h + 3, "#87a878");
        s(fx, wy + h + 1, fx % 8 === 0 ? "#c76a5a" : "#e8d9b8");
        s(fx + 1, wy + h + 1, "#d9a84a");
        s(fx + 2, wy + h + 2, "#87a878");
      }
      s(wx + 1, wy + h, SNOW); s(wx + w - 2, wy + h, SNOW_S);
    }
  };
  pane(39, 65, 16, 15, true, true, false);
  pane(95, 65, 16, 15, true, true, false);
  pane(31, 89, 16, 14, true, true, true);
  pane(103, 89, 16, 14, true, true, true);

  // --- Eingang: Vordach, Pfosten, Tür, Stufen ---
  for (let y = 73; y <= 84; y++) {
    const half = (y - 73) * 1.72;
    const xa = Math.round(dc - half), xb = Math.round(dc + half);
    for (let x = xa; x <= xb; x++) {
      const isLeft = x < dc;
      let col = isLeft ? "#62707d" : "#4a5561";
      if ((y - 73) % 4 === 0) col = isLeft ? "#3f4a55" : "#353f49";
      const edge = half - Math.abs(x - dc);
      if (edge <= 1.6 || (y <= 76 && ((x + y) % 5 < 2))) col = edge < 0.6 ? SNOW : SNOW_S;
      s(x, y, col);
    }
  }
  // Vordach-Fascia mit Lichtkante + Schneewulst
  r(56, 84, 38, 3, TIM);
  r(56, 84, 38, 1, TIM_L);
  r(56, 86, 38, 1, TIM_D);
  for (let x = 60; x <= 90; x++) if (Math.sin(x * 0.6) + Math.sin(x * 0.23) > 0.3) s(x, 83, SNOW);
  r(59, 87, 3, 21, TIM); r(59, 87, 1, 21, TIM_L); r(61, 87, 1, 21, TIM_D);
  r(88, 87, 3, 21, TIM); r(88, 87, 1, 21, TIM_L); r(90, 87, 1, 21, TIM_D);
  // warme Laterne am linken Pfosten
  e(60, 92, 6, 6, "#ffd88f", 38);
  r(59, 90, 3, 4, "#ffd88f");
  s(60, 91, "#fff0c4");
  r(59, 89, 3, 1, "#3a2a22"); r(59, 94, 3, 1, "#3a2a22");
  // Türrahmen und Tür (leicht eingetieft)
  r(66, 86, 18, 22, TIM);
  r(66, 86, 18, 1, TIM_L);
  r(68, 88, 14, 20, TEAL);
  r(68, 88, 14, 1, "#2d4b49");
  r(68, 88, 1, 20, "#2d4b49");
  r(68, 88, 14, 3, "#ffd88f");
  s(69, 89, "#fff0c4"); s(70, 89, "#fff0c4");
  r(74, 88, 2, 3, TIM);
  r(68, 91, 14, 1, TIM_D);
  for (const [px, py, pw, ph] of [[70, 94, 4, 6], [76, 94, 4, 6], [70, 102, 4, 4], [76, 102, 4, 4]]) {
    r(px, py, pw, ph, TEAL_D);
    r(px, py, pw, 1, TEAL_L);
    r(px, py + ph - 1, pw, 1, "#23423f");
  }
  s(80, 99, "#e8c268"); s(80, 100, "#8f6a2a");
  // Türkranz
  for (const [wx, wy] of [[72, 93], [73, 92], [74, 92], [75, 93], [75, 94], [74, 95], [73, 95], [72, 94]]) s(wx, wy, (wx + wy) % 2 ? "#5b7a50" : "#7a9a6a");
  s(73, 93, "#c76a5a"); s(74, 94, "#e8d9b8");
  // Stufen (mit Fuge und Schnee an den Seiten)
  r(62, 108, 26, 3, "#b2a898");
  r(62, 108, 26, 1, "#d0c7b8");
  r(62, 110, 26, 1, "#7f7668");
  r(59, 111, 32, 4, "#9a9183");
  r(59, 111, 32, 1, "#c1b8a8");
  r(59, 114, 32, 1, "#756d60");
  for (const sx of [65, 73, 81, 87]) s(sx, 113, "#756d60");
  e(58, 113, 3.4, 1.4, SNOW); e(92, 113, 3.4, 1.4, SNOW);
  e(75, 114, 22, 2.2, "#ffcf8a", 42);

  // --- Gras und Schneereste am Fuß ---
  e(23, 110, 8, 2.2, "#e9eef2");
  e(127, 110, 8, 2.2, "#e9eef2");
  e(12, 111, 6, 1.8, "#e9eef2");
  e(139, 112, 6, 1.8, "#e9eef2");
  s(22, 109, "#ffffff"); s(126, 110, "#ffffff"); s(11, 110, "#ffffff");
  for (const [tx, ty] of [[14, 112], [20, 112], [29, 112], [50, 111], [54, 113], [96, 111], [100, 113], [121, 112], [133, 112], [137, 113]]) {
    s(tx, ty, "#5f7c63"); s(tx, ty - 1, "#8aa387"); s(tx + 1, ty - 1, "#6c8a5f");
  }

  p.outline(OUTLINE);
  return p;
}

/* ---------- Stufe 3: großes, vornehmes Landhaus (184×150) ---------- */

function makeHouseLevel3() {
  const p = new Px(184, 150);
  const r = (x, y, w, h, hex, alpha = 255) => p.rect(x, y, w, h, C(hex, alpha));
  const s = (x, y, hex, alpha = 255) => p.set(x, y, C(hex, alpha));
  const e = (cx, cy, rx, ry, hex, alpha = 255) => p.ellipse(cx, cy, rx, ry, C(hex, alpha));
  const l = (x0, y0, x1, y1, hex, th = 1) => p.line(x0, y0, x1, y1, C(hex), th);
  const dc = 92;
  const PL = "#e6dcc8", PL_L = "#f4ecdb", PL_D = "#cbbda6";
  const TIM = "#4a362d", TIM_L = "#6d5340", TIM_D = "#33251f";
  const SNOW = "#f7f3e9", SNOW_S = "#d4dfea";
  const TEAL = "#3e6b69", TEAL_L = "#558784", TEAL_D = "#2c4f4d";
  const STONE = "#9a9489", STONE_L = "#bcb6a9", STONE_D = "#736e64";
  const GLOW = "#f3c472";

  // --- zwei Schornsteine zuerst (Dach verdeckt den Fuß) ---
  const chimney = (x0, yTop, yBot, snowY) => {
    r(x0, yTop, 12, yBot - yTop, "#8b776c");
    r(x0, yTop, 2, yBot - yTop, "#a59083");
    r(x0 + 9, yTop, 3, yBot - yTop, "#6c5a50");
    for (let by = yTop + 5; by < yBot; by += 5) { r(x0 + 2, by, 7, 1, "#73615a"); s(x0 + 5, by - 2, "#73615a"); }
    r(x0 - 3, yTop - 2, 19, 4, "#493a33"); r(x0 - 3, yTop - 2, 19, 1, "#6e584d");
    r(x0 + 16, yTop - 2, 3, 4, "#332722");
    r(x0 - 4, snowY, 21, 4, SNOW); r(x0 - 4, snowY + 3, 21, 1, SNOW_S);
    s(x0 - 1, snowY - 1, SNOW); s(x0 + 5, snowY - 1, SNOW); s(x0 + 11, snowY - 1, SNOW); s(x0 + 16, snowY + 1, SNOW_S);
  };
  chimney(32, 16, 48, 12);
  chimney(130, 12, 50, 8);

  // --- großes Schieferdach mit Bargeboard ---
  const outerHalf = (y) => Math.max(0, (y - 5) * 1.4386);
  const innerHalf = (y) => (y < 15 ? 0 : Math.min(74, (y - 15) * 1.63));
  for (let y = 5; y <= 62; y++) {
    const oh = outerHalf(y), ih = innerHalf(y);
    const xa = Math.round(dc - oh), xb = Math.round(dc + oh);
    for (let x = xa; x <= xb; x++) {
      const d = Math.abs(x - dc), edge = oh - d;
      if (y >= 15 && d <= ih) {
        s(x, y, x < dc - 22 ? PL_L : x > dc + 24 ? PL_D : PL);
      } else if (edge <= 2.4) {
        const left = x < dc;
        if (edge <= 1.05) s(x, y, edge < 0.5 && y > 9 ? SNOW_S : SNOW);
        else s(x, y, left ? (edge <= 1.7 ? "#8a6b52" : "#63493a") : (edge <= 1.7 ? "#5e4638" : "#423026"));
      } else {
        const left = x < dc;
        const band = Math.floor((y - 5) / 6) % 2;
        let col = left ? (band ? "#5d6a77" : "#667480") : (band ? "#4a5561" : "#525f6b");
        if ((y - 5) % 6 === 0) col = left ? "#3f4a55" : "#343e48";
        s(x, y, col);
      }
    }
  }
  // Schnee: Trauflippe + Flecken, hinter den Schornsteinen etwas mehr
  for (let y = 5; y <= 62; y++) {
    const oh = outerHalf(y), ih = innerHalf(y);
    const xa = Math.round(dc - oh), xb = Math.round(dc + oh);
    for (let x = xa; x <= xb; x++) {
      const d = Math.abs(x - dc);
      if (y >= 15 && d <= ih) continue;
      const edge = oh - d;
      if (edge <= 2.4) {
        const wv = Math.sin(x * 0.37 + y * 0.31) + Math.sin(x * 0.15 + 0.5);
        if (edge <= 1.05 && (wv > -0.6 || y < 12)) s(x, y, wv > 0.75 ? SNOW : SNOW_S);
        else if (edge <= 1.05) s(x, y, "#6f5848");
        continue;
      }
      const noise = Math.sin(x * 0.27 + y * 0.39) + Math.sin(x * 0.12 - y * 0.21 + 1.2);
      const nearCh = (Math.abs(x - 126) < 14 || Math.abs(x - 38) < 12) && y < 40;
      if (edge <= 6.8 && (noise > 0.8 || (nearCh && noise > 0.25))) s(x, y, noise > 1.35 ? SNOW : SNOW_S);
      else if (y <= 12 && noise > -0.2) s(x, y, edge <= 6 && y <= 8 ? SNOW : SNOW_S);
    }
  }
  for (const [sx, sy] of [[78, 14], [88, 11], [100, 13], [110, 19], [66, 26], [120, 28], [50, 40], [134, 42], [40, 50], [146, 52]]) {
    s(sx, sy, SNOW); s(sx + 1, sy, SNOW); if (sy < 30) s(sx, sy + 1, SNOW_S);
  }

  // --- Wetterfahne auf dem First ---
  r(92, 0, 1, 6, "#3a2f28");
  s(92, 0, "#d9b25a"); s(92, 1, "#c9a25a");
  r(86, 2, 6, 1, "#3a2f28"); r(88, 1, 4, 1, "#3a2f28"); r(86, 2, 2, 3, "#3a2f28");
  s(87, 3, "#d9b25a"); s(92, 3, "#d9b25a"); r(89, 4, 6, 1, "#3a2f28");

  // --- Giebel: Fachwerk, Kopf-/Fußbänder, großes Zwillingsfenster ---
  for (let y = 16; y <= 62; y++) {
    const ih = innerHalf(y);
    const xl = Math.round(dc - ih), xr = Math.round(dc + ih);
    s(xl, y, TIM); s(xl + 1, y, TIM_L); s(xl + 2, y, PL_D);
    s(xr, y, TIM); s(xr - 1, y, TIM_D); s(xr - 2, y, PL_D);
  }
  // Giebelpfosten + geschnitzte Bogenbretter
  r(91, 17, 3, 8, TIM); r(91, 17, 1, 8, TIM_L);
  r(82, 52, 21, 3, TIM); r(82, 52, 21, 1, TIM_L); r(82, 54, 21, 1, TIM_D);
  for (const [ax, ay] of [[85, 50], [89, 51], [93, 50], [97, 51], [101, 50]]) s(ax, ay, TIM_D);
  // Giebel-Zwillingsfenster (warm, geteilt, mit Rundbogen)
  r(74, 21, 37, 33, "#ffcf8a", 20);
  const archF = [5, 8, 11, 13, 14, 15];
  for (let y = 24; y <= 49; y++) {
    const hw = y < 30 ? archF[y - 24] : 15;
    r(dc - hw, y, hw * 2 + 1, 1, "#4a362d");
  }
  for (let y = 25; y <= 48; y++) {
    const hw = y < 30 ? archF[y - 24] : 15;
    s(dc - hw, y, TIM_L); s(dc + hw, y, TIM_D);
  }
  // Glasfläche
  const archG = [3, 6, 9, 11, 12, 13];
  for (let y = 26; y <= 47; y++) {
    const hw = y < 30 ? archG[y - 26] : 13;
    r(dc - hw, y, hw * 2 + 1, 1, GLOW);
  }
  for (let y = 26; y <= 29; y++) { const hw = archG[y - 26]; r(dc - hw, y, hw * 2 + 1, 1, "#e8b45e"); }
  r(84, 31, 8, 3, "#ffe0a0"); r(93, 31, 8, 3, "#ffe0a0");
  r(85, 32, 5, 2, "#fff0c4"); r(94, 32, 5, 2, "#fff0c4");
  r(79, 30, 2, 17, "#e8b06a", 160); r(104, 30, 2, 17, "#e8b06a", 160);
  s(83, 44, "#ffe9b8"); s(88, 41, "#ffe9b8"); s(96, 44, "#ffe9b8"); s(101, 40, "#ffe9b8");
  // Sprossen
  r(91, 26, 2, 22, TIM); r(79, 37, 27, 2, TIM); r(85, 28, 1, 3, TIM); r(99, 28, 1, 3, TIM);
  // Läden
  for (const sx of [70, 108]) {
    r(sx, 29, 6, 21, TEAL); r(sx, 29, 6, 1, TEAL_L); r(sx + 5, 29, 1, 21, TEAL_D);
    for (let yy = 33; yy < 49; yy += 3) r(sx + 1, yy, 4, 1, TEAL_D);
    for (let k = 0; k < 6; k++) if (k !== 2) s(sx + k, 28, k === 1 ? SNOW : SNOW_S);
  }
  r(68, 50, 48, 3, "#5b4335"); r(68, 50, 48, 1, "#7a5c48"); r(68, 52, 48, 1, "#3a2a1c", 120);
  for (let k = 3; k < 46; k += 6) s(68 + k, 49, SNOW);
  r(78, 55, 28, 2, TIM); r(78, 55, 28, 1, TIM_L);
  s(91, 57, TIM); s(92, 57, TIM_L);
  // kleine geschnitzte Konsolen links/rechts unter dem Sims
  r(72, 53, 4, 2, TIM); s(73, 52, TIM_L); r(108, 53, 4, 2, TIM); s(109, 52, TIM_L);

  // --- Traufe: Fascia mit Schneewulst und Traufschatten ---
  r(4, 62, 176, 4, TIM); r(4, 62, 176, 1, TIM_L); r(4, 65, 176, 1, TIM_D); r(4, 66, 176, 1, "#2c1f17", 90);
  for (let x = 4; x <= 179; x++) {
    const wv = Math.sin(x * 0.3) + Math.sin(x * 0.13 + 1.1);
    if (wv > 0.1) s(x, 61, SNOW);
    if (wv > 0.7) { s(x, 60, SNOW); s(x + 1, 61, SNOW_S); }
  }

  // --- rechte Giebelseite (2,5D) ---
  for (let i = 0; i <= 10; i++) {
    const t = i / 10;
    const yt = Math.round(66 - 6 * t), yb = Math.round(134 - 6 * t);
    let col = i === 0 ? "#a8927b" : (t > 0.55 ? "#bfb099" : "#cdbfa8");
    if (i >= 8) col = i === 8 ? TIM : TIM_D;
    r(171 + i, yt, 1, yb - yt + 1, col);
    if (i < 8) r(171 + i, yt, 1, 3, "#2c1f17", 95);
  }
  for (let i = 0; i <= 7; i++) {
    const t = i / 10;
    for (const yy of [100 - 4 * t, 132 - 4 * t]) r(171 + i, Math.round(yy), 1, 2, "#5e4638");
    s(171 + i, Math.round(100 - 4 * t), TIM_L);
  }
  // kleines dunkles Seitenfenster
  r(173, 78, 5, 10, TIM); r(174, 79, 3, 8, "#6f8794"); r(175, 79, 2, 2, "#8fa8b4"); r(172, 88, 6, 1, TIM_D);
  // Steinsockel der Seite
  for (let i = 0; i <= 9; i++) {
    const t = i / 10;
    const yb = Math.round(134 - 6 * t);
    r(171 + i, yb - 6, 1, 6, i >= 8 ? "#6a645a" : i === 0 ? STONE : "#857f74");
    s(171 + i, yb - 6, STONE_L); s(171 + i, yb - 1, STONE_D); s(171 + i, yb - 4, STONE_D);
  }

  // --- Obergeschoss (2. Stock) ---
  for (let y = 66; y <= 104; y++) for (let x = 14; x <= 170; x++) s(x, y, x < 40 ? PL_L : x > 148 ? PL_D : PL);
  r(14, 66, 157, 3, "#3a2a1c", 58);
  // Fachwerk
  r(14, 66, 5, 38, TIM); r(14, 66, 1, 38, TIM_L); r(18, 66, 1, 38, TIM_D);
  r(166, 66, 5, 38, TIM); r(166, 66, 1, 38, TIM_L); r(170, 66, 1, 38, TIM_D);
  for (const px of [47, 76, 107, 136]) { r(px, 66, 3, 34, TIM); r(px, 66, 1, 34, TIM_L); r(px + 2, 66, 1, 34, TIM_D); }
  l(19, 99, 29, 86, TIM, 2); l(165, 99, 155, 86, TIM, 2);
  l(30, 86, 36, 92, TIM_D, 1); l(154, 86, 148, 92, TIM_D, 1);
  r(14, 96, 157, 4, TIM); r(14, 96, 157, 1, TIM_L); r(14, 99, 157, 1, TIM_D);

  const pane = (wx, wy, w, h, lit, shut, box) => {
    if (lit) r(wx - 4, wy - 4, w + 8, h + 8, "#ffcf8a", 24);
    if (shut) {
      for (const sx of [wx - 6, wx + w + 1]) {
        r(sx, wy - 1, 5, h + 2, TEAL);
        r(sx, wy - 1, 5, 1, TEAL_L);
        r(sx + 4, wy - 1, 1, h + 2, TEAL_D);
        for (let yy = wy + 3; yy < wy + h - 1; yy += 3) r(sx + 1, yy, 3, 1, TEAL_D);
        for (let k = 0; k < 5; k++) if ((k + sx) % 3 !== 0) s(sx + k, wy - 2, k === 1 ? SNOW : SNOW_S);
      }
      r(wx - 5, wy - 3, 5, 1, TIM_D); r(wx + w + 1, wy - 3, 5, 1, TIM_D);
    }
    r(wx - 2, wy - 2, w + 4, h + 4, TIM);
    r(wx - 2, wy - 2, w + 4, 1, TIM_L);
    r(wx - 2, wy - 2, 1, h + 4, TIM_L);
    r(wx - 2, wy + h + 1, w + 4, 1, TIM_D);
    if (lit) {
      r(wx, wy, w, h, GLOW);
      r(wx + 1, wy + 1, w - 2, 3, "#ffe0a0");
      r(wx + 2, wy + 2, Math.max(2, w - 8), 2, "#fff0c4");
      r(wx, wy, 2, h, "#e8b06a", 160);
      r(wx + w - 2, wy, 2, h, "#e8b06a", 160);
      s(wx + 3, wy + h - 3, "#ffe9b8"); s(wx + w - 4, wy + h - 4, "#ffe9b8");
    } else {
      r(wx, wy, w, h, "#7f9cab");
      r(wx + 1, wy + 1, w - 2, 3, "#a2bdc9");
      s(wx + 2, wy + 2, "#d7e7ee"); s(wx + 3, wy + 3, "#c4dae4");
      l(wx + 2, wy + h - 4, wx + w - 4, wy + 2, "#b9d2dd");
    }
    r(wx + Math.floor(w / 2) - 1, wy, 2, h, TIM);
    r(wx, wy + Math.floor(h / 2) - 1, w, 2, TIM);
    r(wx - 4, wy + h + 2, w + 8, 2, "#5b4335");
    r(wx - 4, wy + h + 2, w + 8, 1, "#7a5c48");
    for (let k = 2; k < w + 4; k += 5) s(wx - 2 + k, wy + h + 1, SNOW);
    if (box) {
      r(wx - 4, wy + h + 4, w + 8, 4, "#6b4a33");
      r(wx - 4, wy + h + 4, w + 8, 1, "#8a6347");
      r(wx - 4, wy + h + 7, w + 8, 1, "#4a3222");
      for (let fx = wx - 3; fx < wx + w + 1; fx += 4) {
        s(fx, wy + h + 3, "#6d8f5c"); s(fx + 1, wy + h + 3, "#87a878");
        s(fx, wy + h + 1, fx % 8 === 0 ? "#c76a5a" : "#e8d9b8");
        s(fx + 1, wy + h + 1, "#d9a84a");
        s(fx + 2, wy + h + 2, "#87a878");
      }
    }
  };
  pane(26, 75, 14, 15, true, true, true);
  pane(56, 75, 13, 15, false, true, false);
  pane(115, 75, 13, 15, false, true, false);
  pane(144, 75, 14, 15, true, true, true);

  // Mittelfenster (doppelt, warm, mit Zierbalken) – etwas höher, damit das Vordach frei bleibt
  r(79, 68, 26, 25, "#ffcf8a", 24);
  r(80, 71, 4, 21, TIM); r(105, 71, 4, 21, TIM);
  r(84, 74, 7, 14, GLOW); r(96, 74, 7, 14, GLOW);
  r(85, 75, 5, 3, "#ffe2a3"); r(97, 75, 5, 3, "#ffe2a3");
  r(86, 76, 3, 2, "#fff0c4"); r(98, 76, 3, 2, "#fff0c4");
  r(87, 82, 1, 6, "#e8b06a"); r(99, 82, 1, 6, "#e8b06a");
  r(92, 71, 2, 21, TIM); r(84, 81, 20, 2, TIM); r(84, 74, 2, 14, TIM_L); r(101, 74, 1, 14, TIM_D);
  r(82, 72, 23, 2, TIM_L); r(82, 70, 23, 1, TIM);
  for (let x = 84; x <= 102; x += 4) s(x, 69, SNOW);
  r(82, 92, 22, 2, "#5b4335"); r(82, 92, 22, 1, "#7a5c48");
  r(78, 91, 30, 1, "#3a2a1c", 90);

  // --- Gurtgesims mit Zahnschnitt ---
  r(14, 100, 157, 4, TIM); r(14, 100, 157, 1, TIM_L); r(14, 102, 157, 2, TIM_D);
  for (let x = 22; x < 166; x += 7) { r(x, 101, 3, 2, "#5a4234"); r(x, 101, 3, 1, TIM_L); }

  // --- Erdgeschoss ---
  for (let y = 104; y <= 134; y++) for (let x = 14; x <= 170; x++) s(x, y, x < 40 ? PL_L : x > 148 ? PL_D : PL);
  r(14, 104, 157, 2, "#3a2a1c", 55);
  // Eckpfosten + Fußbänder
  r(14, 104, 5, 30, TIM); r(14, 104, 1, 30, TIM_L); r(18, 104, 1, 30, TIM_D);
  r(166, 104, 5, 30, TIM); r(166, 104, 1, 30, TIM_L); r(170, 104, 1, 30, TIM_D);
  l(19, 110, 27, 119, TIM, 2); l(165, 110, 158, 119, TIM, 2);
  // Steinsockel
  r(13, 128, 159, 6, STONE); r(13, 128, 159, 1, STONE_L); r(13, 133, 159, 1, STONE_D);
  for (let x = 13, k = 0; x < 171; k++) {
    const w = [12, 15, 10, 13, 11, 14][k % 6];
    r(x, 128, 1, 6, STONE_D);
    s(x + 2, 128, STONE_L); s(x + Math.floor(w / 2), 131, "#827c71");
    x += w;
  }
  for (const [mx, my] of [[16, 133], [17, 132], [64, 133], [65, 132], [122, 133], [160, 133], [161, 132]]) s(mx, my, (mx + my) % 2 ? "#6d8a5a" : "#8aa374");

  // Erdgeschoss-Fenster
  pane(27, 108, 14, 16, true, true, true);
  pane(56, 108, 13, 16, false, true, false);
  pane(115, 108, 13, 16, false, true, false);
  pane(144, 108, 14, 16, true, true, true);

  // --- Eingang: Ziergiebel-Vordach, Portal, Doppeltür mit Oberlicht, Laternen ---
  // Vordach (kleines Schieferdach mit Bargeboard + Schnee)
  for (let y = 94; y <= 106; y++) {
    const half = Math.round((y - 93) * 2.15);
    const xa = Math.round(dc - half), xb = Math.round(dc + half);
    for (let x = xa; x <= xb; x++) {
      const left = x < dc;
      let col = left ? "#5d6a77" : "#4a5561";
      if ((y - 94) % 4 === 0) col = left ? "#3f4a55" : "#353f49";
      const edge = half - Math.abs(x - dc);
      if (edge <= 1.4) col = left ? "#8a6b52" : "#4c392c";
      s(x, y, col);
    }
  }
  for (let x = 69; x <= 115; x++) {
    const dy = Math.round(Math.abs(x - dc) * 0.47);
    const wv = Math.sin(x * 0.5 + 0.4);
    if (wv > -0.3) s(x, 94 + dy, SNOW);
    if (wv > 0.7) s(x, 93 + dy, SNOW);
  }
  r(68, 106, 49, 3, TIM); r(68, 106, 49, 1, TIM_L); r(68, 108, 49, 1, TIM_D);
  s(92, 92, "#d9b25a"); r(92, 90, 1, 3, "#3a2f28");
  // Portal: schwere Pfosten mit Kapitälen und Sockeln
  r(79, 108, 4, 26, TIM); r(79, 108, 1, 26, TIM_L); r(82, 108, 1, 26, TIM_D);
  r(101, 108, 4, 26, TIM); r(101, 108, 1, 26, TIM_L); r(104, 108, 1, 26, TIM_D);
  r(77, 108, 7, 2, "#5a4334"); r(100, 108, 7, 2, "#5a4334");
  r(77, 131, 7, 3, "#6a5443"); r(100, 131, 7, 3, "#6a5443");
  r(83, 106, 18, 2, TIM); r(83, 106, 18, 1, TIM_L);
  // Oberlicht (warm)
  for (let y = 109; y <= 113; y++) {
    const h = y === 109 ? 5 : y === 110 ? 7 : 8;
    r(dc - h, y, h * 2, 1, "#3a2a22");
    r(dc - h + 1, y, h * 2 - 2, 1, y <= 110 ? "#fff0c4" : "#ffd88f");
  }
  r(90, 109, 1, 5, TIM); r(94, 109, 1, 5, TIM); r(92, 109, 1, 5, TIM);
  r(83, 114, 18, 2, TIM); r(83, 114, 18, 1, TIM_L);
  // Doppeltür
  r(84, 116, 16, 19, TEAL);
  r(84, 116, 16, 1, "#2d4b49");
  r(84, 116, 8, 19, TEAL);
  r(92, 116, 8, 19, "#386361");
  r(91, 116, 1, 19, "#223f3e"); r(92, 116, 1, 19, TEAL_L);
  r(84, 116, 1, 19, TEAL_D); r(99, 116, 1, 19, TEAL_D);
  for (const [px, py, pw, ph] of [[86, 119, 4, 6], [94, 119, 4, 6], [86, 127, 4, 5], [94, 127, 4, 5]]) {
    r(px, py, pw, ph, TEAL_D); r(px, py, pw, 1, TEAL_L); r(px, py + ph - 1, pw, 1, "#23423f");
  }
  s(89, 125, "#e8c268"); s(89, 126, "#8f6a2a"); s(94, 125, "#e8c268"); s(94, 126, "#8f6a2a");
  // warme Portal-Laternen
  for (const lx of [74, 108]) {
    e(lx + 1.5, 117, 8, 8, "#ffd88f", 38);
    r(lx, 113, 4, 1, "#2f2620");
    r(lx - 1, 114, 6, 7, "#3a2e26");
    r(lx, 115, 4, 5, "#ffe08a"); s(lx + 1, 116, "#fff6cf"); s(lx + 2, 116, "#fff6cf"); s(lx + 1, 117, "#ffd05a");
    r(lx - 1, 121, 6, 1, "#2f2620");
  }
  // Stufen
  r(76, 134, 32, 3, "#c3bcae"); r(76, 134, 32, 1, "#ddd6c8"); r(76, 136, 32, 1, "#8f887b");
  r(71, 137, 42, 4, "#b0a99b"); r(71, 137, 42, 1, "#d3ccbe"); r(71, 140, 42, 1, "#837c70");
  for (const sx of [80, 88, 96, 104, 110]) s(sx, 139, "#837c70");
  e(70, 138, 4, 1.5, SNOW); e(113, 138, 4, 1.5, SNOW); s(68, 138, "#ffffff"); s(115, 138, SNOW_S);
  e(92, 141, 26, 2.4, "#ffcf8a", 46);

  // --- Gras und Schneereste am Fuß ---
  e(17, 137, 8, 2.2, "#e9eef2"); e(160, 137, 8, 2.2, "#e9eef2");
  e(8, 138, 6, 1.8, "#e9eef2"); e(170, 139, 6, 1.8, "#e9eef2");
  s(16, 136, "#ffffff"); s(159, 136, "#ffffff"); s(7, 137, "#ffffff"); s(172, 138, "#ffffff");
  for (const [tx, ty] of [[9, 139], [15, 140], [24, 138], [33, 139], [52, 140], [57, 139], [64, 139], [126, 139], [131, 140], [158, 139], [164, 140], [176, 138], [180, 139]]) {
    s(tx, ty, "#5f7c63"); s(tx, ty - 1, "#8aa387"); s(tx + 1, ty - 1, "#6c8a5f");
  }

  p.outline(OUTLINE);
  return p;
}

// Runde 43: Stufe 2 ist das bisherige Haus (Kompatibilität: makeHouse() = Stufe 2)
function makeHouse(level = 2) {
  if (level === 1) return makeHouseLevel1();
  if (level === 3) return makeHouseLevel3();
  return makeHouseLevel2();
}

/* ---------- ground details ---------- */

function grassBlades(p, rng, n, x0, y0, x1, y1, avoid = null) {
  const cols = ["#82a06f", "#789663", "#5c7a55", "#8fa87c", "#6c8a5f", "#7c9a69"];
  for (let i = 0; i < n; i++) {
    const x = Math.round(x0 + rng() * (x1 - x0));
    const y = Math.round(y0 + rng() * (y1 - y0));
    if (avoid && avoid(x, y)) continue;
    const c = C(cols[(rng() * cols.length) | 0]);
    p.set(x, y, c);
    if (rng() < 0.5) p.set(x, y - 1, c);
    if (rng() < 0.24) p.set(x + 1, y - 1, C(cols[(rng() * cols.length) | 0]));
    if (rng() < 0.08) p.set(x - 1, y, C("#a3bb92"));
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

export { makeHouse, HOUSE_LEVELS, grassBlades, flower, flowerPatch, cloverPatch, butterfly, OUTLINE };
