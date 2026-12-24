// Runde 54: Icon-First UI – eigene Symbolfamilie im Stil der Oberfläche.
// Jedes Symbol sitzt auf derselben kleinen Steinplatte (24×24): dunkle Kontur,
// helle Lichtkante oben/links, Schattenkante unten/rechts, warme Sandsteinfläche.
// Das Motiv ist mit dunkler Kontur eingraviert und nutzt für alle Symbole
// dieselben Farbfamilien und dieselbe Lichtrichtung von oben links.
import { Px, C } from "./pixel-lib.mjs";

const INK = C("#2e2116");
const T = {
  rimLight: C("#fff3d8"),
  rimLight2: C("#f7ebcd"),
  rimMid: C("#c9b68e"),
  rimShade: C("#9c8762"),
  rimShade2: C("#8b7754"),
  fillTop: C("#dccca8"),
  fillMid: C("#d4c29b"),
  fillLow: C("#c8b58e"),
  speckL: C("#e2d2b0"),
  speckD: C("#c0ac84"),
};

const {
  steelL: SL, steel: ST, steelD: SD, steelDD: SDD,
  goldL: GL, gold: GO, goldD: GD,
  redL: RL, red: RE, redD: RD,
  greenL: GrL, green: Gr, greenD: GrD,
  blueL: BL, blue: BU, blueD: BD,
  brownL: BrL, brown: BR, brownD: BRD,
  amberL: AL, amber: AM, amberD: AD,
  cyanL: CL, cyan: CY, cyanD: CD,
  white: WH, cream: CR,
} = {
  steelL: C("#eef2f0"), steel: C("#c3ccce"), steelD: C("#7f8b8f"), steelDD: C("#566165"),
  goldL: C("#ffe9a8"), gold: C("#f0c05a"), goldD: C("#b07f2e"),
  redL: C("#f28a70"), red: C("#d24a37"), redD: C("#97301f"),
  greenL: C("#c2e08f"), green: C("#82b257"), greenD: C("#4f7c39"),
  blueL: C("#b6dcee"), blue: C("#6ea8c9"), blueD: C("#3f7192"),
  brownL: C("#dba76c"), brown: C("#a97644"), brownD: C("#754c26"),
  amberL: C("#ffe08a"), amber: C("#f3b23c"), amberD: C("#bf7a1d"),
  cyanL: C("#d2f4f6"), cyan: C("#8ad6de"), cyanD: C("#4994a3"),
  white: C("#fff7e6"), cream: C("#f6e7c4"),
};

export const UI_ICON_IDS = [
  "attack", "defense", "health", "speed", "stamina",
  "work", "rest", "run", "paw", "ration", "special",
  "feed", "layout", "settings", "fullscreen", "music", "sound",
  "help", "house", "bag", "star", "clock", "search", "lock",
  "info", "compass", "skull", "crystal",
];

/* ---------- Zeichenhilfen ---------- */

function inPoly(x, y, pts) {
  let inside = false;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
    const xi = pts[i][0], yi = pts[i][1], xj = pts[j][0], yj = pts[j][1];
    if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}

function poly(g, pts, col) {
  const xs = pts.map((q) => q[0]), ys = pts.map((q) => q[1]);
  const x0 = Math.max(0, Math.floor(Math.min(...xs)));
  const x1 = Math.min(g.w - 1, Math.ceil(Math.max(...xs)));
  const y0 = Math.max(0, Math.floor(Math.min(...ys)));
  const y1 = Math.min(g.h - 1, Math.ceil(Math.max(...ys)));
  for (let y = y0; y <= y1; y++) {
    for (let x = x0; x <= x1; x++) {
      if (!inPoly(x + 0.5, y + 0.5, pts)) continue;
      const c = typeof col === "function" ? col(x, y) : col;
      if (c) g.set(x, y, c);
    }
  }
}

// Stern-/Sparkel-Polygon mit n Zacken
function starPts(cx, cy, n, R, r, rot = -Math.PI / 2) {
  const pts = [];
  for (let i = 0; i < n * 2; i++) {
    const a = rot + (i * Math.PI) / n;
    const rr = i % 2 === 0 ? R : r;
    pts.push([cx + Math.cos(a) * rr, cy + Math.sin(a) * rr]);
  }
  return pts;
}

/* ---------- Steinplatte ---------- */

function makeTile() {
  const t = new Px(24, 24);
  const specks = new Map([
    ["5,17", T.speckD], ["16,18", T.speckD], ["18,6", T.speckL], ["6,8", T.speckL],
    ["19,15", T.speckD], ["4,12", T.speckL], ["12,21", T.speckD], ["9,4", T.speckL],
  ]);
  for (let y = 0; y < 24; y++) {
    for (let x = 0; x < 24; x++) {
      const L = x - 2, R = 21 - x, Tp = y - 2, B = 21 - y;
      if (L < 0 || R < 0 || Tp < 0 || B < 0) continue;
      // abgerundete Ecken (3 Pixel Diagonalschnitt)
      if ((L < 3 && Tp < 3 && L + Tp < 2) || (R < 3 && Tp < 3 && R + Tp < 2) ||
          (L < 3 && B < 3 && L + B < 2) || (R < 3 && B < 3 && R + B < 2)) continue;
      const e = Math.min(L, R, Tp, B);
      let col;
      if (e === 0) col = INK;
      else if (e === 1) {
        if (Tp === 1 && L === 1) col = T.rimLight;
        else if (Tp === 1 && R === 1) col = T.rimMid;
        else if (B === 1 && L === 1) col = T.rimMid;
        else if (B === 1 && R === 1) col = T.rimShade2;
        else if (Tp === 1 || L === 1) col = T.rimLight2;
        else col = T.rimShade;
      } else {
        const sp = specks.get(x + "," + y);
        if (sp) col = sp;
        else if (e === 2) col = T.fillMid; // feine eingesenkte Innenkante
        else col = y < 9 ? T.fillTop : y > 16 ? T.fillLow : T.fillMid;
      }
      t.set(x, y, col);
    }
  }
  return t;
}

function renderGlyph(draw) {
  const g = new Px(24, 24);
  draw(g);
  g.outline(INK, true);
  const tile = makeTile();
  tile.blit(g, 0, 0);
  return tile;
}

/* ---------- Motive ---------- */

const GLYPHS = {
  // Angriff: Schwert (Stahlklinge, goldene Parierstange)
  attack(g) {
    g.line(5, 19, 8, 16, BR, 2);
    g.set(6, 18, BrL);
    poly(g, [[7.6, 13.4], [19.3, 4.2], [10.9, 16.4]], ST);
    poly(g, [[8.4, 13.4], [17.8, 5.0], [16.8, 6.4], [9.6, 14.6]], SL);
    poly(g, [[10.6, 15.8], [18.0, 8.4], [18.8, 7.2], [11.4, 15.0]], SD);
    g.line(6, 12, 12, 18, GO, 2);
    g.line(6, 12, 9, 15, GL, 1);
    g.line(10, 16, 12, 18, GD, 1);
    g.ellipse(5, 19, 1.9, 1.9, GO);
    g.set(4, 18, GL);
    g.set(5, 20, GD);
  },

  // Verteidigung: Schild (Stahlrand, blaues Feld, goldener Buckel)
  defense(g) {
    const outer = [[6.5, 4.5], [17.5, 4.5], [17.5, 11], [15.8, 15.2], [12, 19.6], [8.2, 15.2], [6.5, 11]];
    poly(g, outer, SD);
    poly(g, [[7.2, 5.2], [16.8, 5.2], [16.8, 10.8], [15.4, 14.4], [12, 18.2], [8.6, 14.4], [7.2, 10.8]], (x, y) => {
      if (x <= 9 && y <= 11) return BL;
      if (x >= 14 && y >= 11) return BD;
      return BU;
    });
    g.line(7, 5, 13, 5, SL, 1);
    g.line(7, 15, 9, 16, SDD, 1);
    g.ellipse(12, 10, 2.3, 2.3, GO);
    g.set(11, 9, GL);
    g.set(13, 11, GD);
    g.set(12, 14, GD);
    g.set(12, 15, GO);
  },

  // Leben: Herz
  health(g) {
    g.ellipse(9, 10, 3.4, 3.4, RE);
    g.ellipse(15, 10, 3.4, 3.4, RE);
    g.rect(6, 9, 12, 4, RE);
    poly(g, [[6.6, 12.2], [17.4, 12.2], [12, 19.6]], RE);
    g.ellipse(8.6, 9, 1.5, 1.2, RL);
    g.set(7, 8, RL);
    g.set(14, 7, RL);
    g.line(15, 11, 13, 15, RD, 1);
    g.line(16, 10, 14, 14, RD, 1);
    g.set(12, 18, RD);
  },

  // Geschwindigkeit: Flügelstiefel
  speed(g) {
    // Stulpe
    g.rect(8, 5, 7, 2, GO);
    g.rect(8, 5, 4, 1, GL);
    // Schaft
    g.rect(9, 7, 5, 6, BR);
    g.rect(9, 7, 1, 5, BrL);
    g.rect(13, 8, 1, 5, BRD);
    // Fuß
    g.rect(9, 12, 8, 4, BR);
    g.ellipse(17, 14, 2.2, 2.2, BR);
    g.rect(9, 12, 6, 1, BrL);
    // Sohle
    g.rect(7, 16, 13, 2, BRD);
    g.set(18, 16, BRD);
    // Flügel
    poly(g, [[9, 8.5], [4, 5], [5.5, 8.8]], WH);
    poly(g, [[9, 11.5], [4.6, 9.2], [6, 12.8]], WH);
    g.set(5, 6, CL);
    g.set(6, 10, CL);
  },

  // Ausdauer: Blitz
  stamina(g) {
    const pts = [[14.2, 4], [8.2, 13], [11.6, 13], [9.6, 20], [17, 10.4], [13.4, 10.4], [15.6, 4]];
    poly(g, pts, (x, y) => {
      if (x <= 10 && y >= 11) return AL;
      if (x >= 15 && y <= 9) return AD;
      return AM;
    });
    g.set(14, 5, AL);
    g.set(13, 6, AL);
    g.set(10, 12, AL);
    g.set(12, 12, AL);
  },

  // Arbeiten: Hammer
  work(g) {
    g.line(6, 19, 12, 11, BR, 2);
    g.line(6, 18, 7, 17, BrL, 1);
    g.line(9, 15, 13, 10, BRD, 1);
    const head = [[8.6, 7.0], [11.2, 3.6], [18.4, 8.8], [15.8, 12.4]];
    poly(g, head, (x, y) => (y <= 8 ? SL : x >= 15 ? SD : ST));
    g.line(11, 5, 16, 8, SL, 1);
    g.line(14, 11, 17, 9, SDD, 1);
    g.line(9, 8, 12, 6, ST, 1);
  },

  // Ruhen: Mondsichel mit Sternen
  rest(g) {
    for (let y = 4; y <= 20; y++) {
      for (let x = 4; x <= 19; x++) {
        const px = x + 0.5, py = y + 0.5;
        const d1 = (px - 11.2) ** 2 + (py - 12.2) ** 2 <= 6.8 ** 2;
        const d2 = (px - 15.2) ** 2 + (py - 9.2) ** 2 <= 5.4 ** 2;
        if (d1 && !d2) {
          const t = (px - 11.2) * 0.55 + (py - 12.2);
          g.set(x, y, t < -2.4 ? GL : t > 2.6 ? GD : GO);
        }
      }
    }
    g.set(17, 5, WH); g.set(16, 5, WH); g.set(17, 6, WH);
    g.set(17, 15, WH); g.set(16, 16, WH); g.set(17, 17, WH); g.set(18, 16, WH);
  },

  // Mini-Lauf: Wimpel-Fahne
  run(g) {
    g.rect(7, 4, 2, 15, BR);
    g.rect(7, 4, 1, 13, BrL);
    poly(g, [[9.4, 5], [19.2, 8.2], [9.4, 12.2]], RE);
    g.line(10, 6, 16, 7.8, RL, 1);
    g.line(10, 11, 15, 9.6, RD, 1);
    g.ellipse(8, 19.6, 3.2, 1.4, GO);
    g.set(7, 19, GL);
    g.ellipse(12.6, 8.4, 1.1, 1.1, GO);
  },

  // Pfote (Streicheln, Tiere)
  paw(g) {
    g.ellipse(12, 16.4, 4.0, 3.0, RE);
    g.ellipse(12.6, 17.6, 2.8, 1.5, RD);
    g.ellipse(10.4, 15.2, 1.6, 1.1, RL);
    for (const [x, y, rx, ry] of [[5.6, 11.4, 1.7, 2.1], [9.4, 6.6, 1.9, 2.3], [14.6, 6.6, 1.9, 2.3], [18.4, 11.4, 1.7, 2.1]]) {
      g.ellipse(x, y, rx, ry, RE);
      g.set(Math.round(x - 1), Math.round(y - 1), RL);
      g.set(Math.round(x + 0.4), Math.round(y + 0.6), RD);
    }
  },

  // Ration: Apfel
  ration(g) {
    g.ellipse(10.2, 13.4, 3.9, 4.1, RE);
    g.ellipse(13.8, 13.4, 3.9, 4.1, RE);
    g.rect(10, 10, 4, 6, RE);
    g.ellipse(12, 16.2, 4.2, 2.4, RE);
    g.ellipse(8.9, 11.2, 1.4, 1.7, RL);
    g.set(8, 10, RL);
    g.ellipse(15.4, 6.8, 2.3, 1.2, Gr);
    g.set(16, 6, GrL);
    g.set(15, 7, GrD);
    g.line(12, 7, 12, 9, BR, 1);
    g.set(11, 7, BRD);
    g.line(15, 12, 14, 15, RD, 1);
    g.line(15, 14, 14, 17, RD, 1);
  },

  // Spezial: Funke
  special(g) {
    poly(g, starPts(11.4, 12.6, 4, 8.0, 2.2), (x, y) => ((x - 11.4) + (y - 12.6) < -2 ? GL : (x - 11.4) + (y - 12.6) > 2 ? AD : AM));
    poly(g, starPts(11.4, 12.6, 4, 4.4, 1.3), GL);
    g.rect(11, 12, 1, 1, WH);
    poly(g, starPts(17.6, 6.6, 4, 2.6, 0.9), GL);
    poly(g, starPts(5.4, 17.6, 4, 2.4, 0.8), GL);
    g.set(17, 6, WH);
  },

  // Futter geben: Grasbüschel mit Ähre
  feed(g) {
    g.line(11, 18, 6, 9, GrD, 2);
    g.line(12, 18, 18, 9, Gr, 2);
    g.line(11, 18, 5, 13, Gr, 2);
    g.line(12, 18, 19, 13, GrD, 2);
    g.line(12, 18, 12, 8, Gr, 2);
    g.set(11, 10, GrL);
    g.set(5, 9, GrD);
    g.set(17, 9, GrL);
    g.ellipse(12, 5.6, 1.8, 2.3, AM);
    g.set(11, 4, AL);
    g.set(12, 4, AL);
    g.set(13, 6, AD);
    g.set(12, 7, AD);
  },

  // Layout: Vier Pfeile (verschieben/anordnen)
  layout(g) {
    g.rect(11, 8, 2, 8, ST);
    g.rect(8, 11, 8, 2, ST);
    g.rect(11, 8, 1, 7, SL);
    g.rect(8, 11, 7, 1, SL);
    poly(g, [[12, 3.6], [15.6, 8.4], [8.4, 8.4]], (x, y) => (x < 12 ? GL : GO));
    poly(g, [[12, 20.4], [8.4, 15.6], [15.6, 15.6]], (x, y) => (x < 12 ? GO : GD));
    poly(g, [[3.6, 12], [8.4, 8.4], [8.4, 15.6]], (x, y) => (y < 12 ? GL : GO));
    poly(g, [[20.4,12], [15.6, 8.4], [15.6, 15.6]], (x, y) => (y < 12 ? GO : GD));
    g.ellipse(12, 12, 1.7, 1.7, GD);
    g.set(11, 11, GL);
  },

  // Einstellungen: Zahnrad
  settings(g) {
    for (let y = 3; y <= 21; y++) {
      for (let x = 3; x <= 21; x++) {
        const dx = x + 0.5 - 12, dy = y + 0.5 - 12;
        const r = Math.hypot(dx, dy);
        if (r < 2.5) continue; // dunkles Mittelloch (Kontur füllt es)
        const a = Math.atan2(dy, dx);
        const sector = Math.abs(((a / (Math.PI / 4)) % 1 + 1) % 1 - 0.5) * (Math.PI / 4);
        const tooth = r <= 7.9 && sector < 0.19;
        if (r > 5.7 && !tooth) continue;
        const t = dx * 0.6 + dy;
        let col = r > 4.3 ? ST : SD;
        if (r > 4.3 && t < -3.2) col = SL;
        else if (r > 4.3 && t > 3.4) col = SDD;
        g.set(x, y, col);
      }
    }
  },

  // Vollbild: vier Ecken
  fullscreen(g) {
    // vier Ecken mit klarer Lücke, dazu kleine Pfeile nach außen
    for (const [x, y, sx, sy] of [[5, 5, 1, 1], [18, 5, -1, 1], [5, 18, 1, -1], [18, 18, -1, -1]]) {
      g.rect(sx > 0 ? x : x - 4, y, 5, 2, WH);
      g.rect(x, sy > 0 ? y : y - 4, 2, 5, WH);
      g.set(x, y, GO);
      g.set(x + sx, y, GL);
      g.set(x, y + sy, GL);
    }
    // Pfeilspitzen zur Mitte (auseinanderziehen)
    poly(g, [[9.4, 10.2], [12.6, 10.2], [10.2, 12.6]], GO);
    poly(g, [[14.6, 13.8], [11.4, 13.8], [13.8, 11.4]], GO);
    g.set(10, 11, GL);
    g.set(13, 13, GL);
  },

  // Musik: Note
  music(g) {
    g.ellipse(8, 17, 2.5, 1.9, GO);
    g.ellipse(15.6, 16, 2.5, 1.9, GO);
    g.rect(9, 7, 2, 10, GO);
    g.rect(16, 6, 2, 10, GO);
    poly(g, [[9, 6.2], [18, 4], [18, 7.4], [9, 9.6]], GO);
    g.rect(9, 7, 1, 8, GL);
    g.rect(16, 6, 1, 8, GL);
    g.set(9, 6, GL); g.set(10, 6, GL);
    g.set(8, 16, GL); g.set(15, 15, GL);
    g.set(9, 18, GD); g.set(16, 17, GD);
  },

  // Sound: Lautsprecher mit Wellen
  sound(g) {
    g.rect(5, 10, 4, 5, ST);
    g.rect(5, 10, 4, 1, SL);
    g.rect(5, 14, 4, 1, SD);
    poly(g, [[9.5, 10], [14, 5.5], [14, 18.5], [9.5, 14]], (x, y) => (y <= 9 ? SL : x >= 13 ? SD : ST));
    for (const [x, y] of [[15, 9], [16, 10], [16, 13], [15, 14], [17, 7], [18, 8], [19, 10], [19, 11], [19, 12], [19, 13], [18, 15], [17, 16]]) g.set(x, y, GO);
    for (const [x, y] of [[16, 10], [18, 8], [19, 11], [17, 16]]) g.set(x, y, GL);
  },

  // Hilfe: aufgeschlagenes Buch
  help(g) {
    poly(g, [[4, 7], [12, 8.3], [20, 7], [20, 18], [12, 19.6], [4, 18]], BR);
    poly(g, [[5.2, 7.4], [11.4, 8.7], [11.4, 17.6], [5.2, 16.3]], CR);
    poly(g, [[12.6, 8.7], [18.8, 7.4], [18.8, 16.3], [12.6, 17.6]], CR);
    g.line(6, 8, 6, 15, WH, 1);
    g.line(18, 8, 18, 15, WH, 1);
    g.line(12, 9, 12, 18, BRD, 1);
    g.rect(7, 10, 4, 1, BRD);
    g.rect(7, 12, 4, 1, BRD);
    g.rect(7, 14, 3, 1, BR);
    g.rect(14, 10, 4, 1, BRD);
    g.rect(14, 12, 4, 1, BRD);
    g.rect(14, 14, 3, 1, BR);
    g.rect(14, 6, 2, 4, RE);
    g.set(14, 6, RL);
  },

  // Haus (Zuhause)
  house(g) {
    g.rect(16, 5, 2, 4, SD);
    g.set(16, 5, SL);
    poly(g, [[12, 4.2], [20.4, 12], [3.6, 12]], (x, y) => (x < 11 ? RL : RE));
    g.line(12, 6, 7, 11, RL, 1);
    g.line(14, 7, 18, 11, RD, 1);
    g.rect(6, 12, 12, 7, CR);
    g.rect(6, 12, 2, 7, BR);
    g.rect(16, 12, 2, 7, BRD);
    g.rect(6, 18, 12, 1, BRD);
    g.rect(10, 14, 4, 5, BRD);
    g.rect(10, 14, 1, 4, BR);
    g.set(13, 16, GO);
    g.rect(13, 14, 1, 1, CY);
    g.rect(8, 14, 1, 2, CD);
  },

  // Inventar: Tasche
  bag(g) {
    // Henkel
    for (let y = 4; y <= 9; y++) {
      for (let x = 8; x <= 16; x++) {
        const r = Math.hypot(x + 0.5 - 12, y + 0.5 - 9.5);
        if (y + 0.5 <= 9.5 && r > 2.5 && r <= 3.8) g.set(x, y, BRD);
      }
    }
    poly(g, [[6.5, 9], [17.5, 9], [19, 11], [19, 17], [17, 18.6], [7, 18.6], [5, 17], [5, 11]], BR);
    g.line(6, 11, 6, 15, BrL, 1);
    g.line(17, 12, 17, 16, BRD, 1);
    g.line(8, 17, 16, 17, BRD, 1);
    // Klappe
    poly(g, [[5.2, 10.2], [18.8, 10.2], [16.8, 14.2], [7.2, 14.2]], BrL);
    g.line(7, 14, 16, 14, BRD, 1);
    g.rect(11, 11, 3, 4, GD);
    g.rect(11, 12, 3, 2, GO);
    g.set(11, 12, GL);
    g.set(12, 13, BRD);
  },

  // Stern (Stufe, passt gut)
  star(g) {
    const pts = starPts(12, 12.6, 5, 8.3, 3.7);
    poly(g, pts, (x, y) => {
      const t = (x + 0.5 - 12) * 0.6 + (y + 0.5 - 12.6);
      return t < -2.2 ? GL : t > 2.6 ? GD : GO;
    });
    g.set(10, 9, WH);
    g.set(9, 10, WH);
  },

  // Uhr (Abendglocke, Zeit)
  clock(g) {
    g.rect(10, 4, 4, 2, GO);
    g.set(10, 4, GL);
    g.rect(11, 6, 2, 1, GD);
    g.ellipse(12, 13, 7.2, 7.2, GD);
    g.ellipse(12, 13, 6.0, 6.0, GO);
    g.ellipse(12, 13, 4.7, 4.7, CR);
    for (const [x, y] of [[12, 9], [16, 13], [12, 17], [8, 13]]) g.rect(x, y, 1, 1, BR);
    g.line(12, 13, 12, 10, BRD, 1);
    g.line(12, 13, 14, 14, BRD, 1);
    g.set(12, 13, RE);
    g.set(8, 9, GL); g.set(7, 10, GL); g.set(7, 11, GL);
    g.set(9, 8, GL);
  },

  // Lupe (Suche)
  search(g) {
    for (let y = 4; y <= 16; y++) {
      for (let x = 4; x <= 16; x++) {
        const r = Math.hypot(x + 0.5 - 10, y + 0.5 - 10);
        if (r <= 5.5 && r > 3.7) g.set(x, y, r > 4.8 && x + y < 16 ? SL : x + y > 22 ? SD : ST);
        else if (r <= 3.7) g.set(x, y, x + y < 16 ? CL : CY);
      }
    }
    g.set(8, 8, WH); g.set(9, 7, WH);
    g.line(13.5, 13.5, 18.5, 18.5, BR, 3);
    g.line(13, 14, 17, 18, BrL, 1);
    g.rect(13, 13, 2, 2, GO);
    g.set(13, 13, GL);
    g.set(19, 19, BRD);
  },

  // Schloss (gesperrt)
  lock(g) {
    for (let y = 4; y <= 11; y++) {
      for (let x = 7; x <= 17; x++) {
        const r = Math.hypot(x + 0.5 - 12, y + 0.5 - 10.5);
        if (y + 0.5 <= 10.5 && r <= 4.4 && r > 2.5) g.set(x, y, x + 0.5 - 12 < -1.5 ? SL : x + 0.5 - 12 > 1.6 ? SD : ST);
      }
    }
    poly(g, [[6, 10], [18, 10], [18, 18], [17, 19], [7, 19], [6, 18]], (x, y) => {
      if (y <= 11 || x === 6) return GO;
      if (x >= 16) return GD;
      if (y >= 18) return GD;
      return GO;
    });
    g.rect(7, 10, 5, 1, GL);
    g.ellipse(12, 13.8, 1.7, 1.7, INK);
    g.rect(11, 14, 2, 3, INK);
    g.set(11, 13, INK);
  },

  // Info
  info(g) {
    g.ellipse(12, 12, 7.3, 7.3, BD);
    g.ellipse(12, 12, 6.0, 6.0, BU);
    g.ellipse(9.2, 8.8, 2.0, 1.4, BL);
    g.rect(11, 7, 2, 2, CR);
    g.rect(11, 10, 2, 6, CR);
    g.rect(11, 10, 1, 6, WH);
    g.set(12, 16, BL);
  },

  // Kompass (Erkundung, Wildpfad, Touren)
  compass(g) {
    g.rect(11, 3, 2, 2, GO);
    g.set(11, 3, GL);
    g.ellipse(12, 12.8, 7.2, 7.2, GD);
    g.ellipse(12, 12.8, 6.0, 6.0, GO);
    g.ellipse(12, 12.8, 4.8, 4.8, CR);
    for (const [x, y] of [[12, 8], [16, 12], [12, 17], [8, 12], [11, 8], [12, 9]]) g.set(x, y, BR);
    poly(g, [[12, 8.6], [14.0, 13], [10.0, 13]], RE);
    poly(g, [[12, 17.2], [14.0, 13], [10.0, 13]], SD);
    g.set(12, 12, GO);
    g.set(11, 11, GL);
    g.set(7, 9, GL); g.set(8, 8, GL);
  },

  // Schädel (Bosse, Gefahr)
  skull(g) {
    g.ellipse(12, 10.2, 5.4, 4.9, CR);
    g.rect(9, 12, 6, 4, CR);
    g.ellipse(12, 16.2, 3.2, 1.7, CR);
    g.ellipse(14.8, 9, 1.6, 2.6, T.fillLow); // Schattenseite
    g.ellipse(9.6, 10.2, 1.6, 1.6, INK);
    g.ellipse(14.4, 10.2, 1.6, 1.6, INK);
    g.set(12, 12, INK); g.set(11, 13, INK); g.set(12, 13, INK);
    g.rect(10, 15, 1, 2, INK);
    g.rect(12, 15, 1, 2, INK);
    g.rect(14, 15, 1, 2, INK);
    g.set(8, 7, WH); g.set(9, 6, WH);
  },

  // Kristall (Wildpfad-Kristalle)
  crystal(g) {
    poly(g, [[9, 5], [15, 5], [19, 9], [12, 20], [5, 9]], (x, y) => {
      const px = x + 0.5, py = y + 0.5;
      if (inPoly(px, py, [[9, 5], [15, 5], [12, 9]])) return CL;
      if (inPoly(px, py, [[9, 5], [12, 9], [12, 20], [5, 9]])) return CY;
      return CD;
    });
    g.line(8, 8, 9, 7, WH, 1);
    g.set(12, 8, CL);
    g.set(11, 9, CD);
  },
};

export function makeUiIcons() {
  const out = {};
  for (const id of UI_ICON_IDS) out[id] = renderGlyph(GLYPHS[id]);
  return out;
}
