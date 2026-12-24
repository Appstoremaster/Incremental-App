import { Px, C } from "./pixel-lib.mjs";

const K = C("#2e241a");
const MODES = ["idle", "walk"];
const FRAMES = 4;

/* ---------- pose helper: idle, walk, eat, sleep and special frames ---------- */

function anim(pose, stride = 2) {
  const raw = (pose && pose.mode) || "idle";
  const mode = raw === "walk" || raw === "eat" || raw === "sleep" || raw === "special" ? raw : "idle";
  const f = ((((pose && pose.f) || 0) % FRAMES) + FRAMES) % FRAMES;
  if (mode === "walk") {
    const s = [stride, 0, -stride, 0][f];
    return {
      mode, f, walking: true,
      a: s, b: -s,
      liftA: f === 3 ? 1 : 0,
      liftB: f === 1 ? 1 : 0,
      bob: [0, -1, 0, -1][f],
      sway: [-1, 0, 1, 0][f],
      blink: false,
      ear: 0,
      hx: 0, hy: 0,
    };
  }
  if (mode === "idle") {
    return {
      mode, f, walking: false,
      a: 0, b: 0, liftA: 0, liftB: 0,
      bob: [0, 0, 1, 0][f],
      sway: [-1, 0, 1, 0][f],
      blink: f === 2,
      ear: f === 1 ? 1 : 0,
      hx: 0, hy: 0,
    };
  }
  // eat / sleep / special: steady body, closed eyes only where the pose says so
  return {
    mode, f, walking: false,
    a: 0, b: 0, liftA: 0, liftB: 0,
    bob: 0,
    sway: mode === "sleep" ? 0 : pose && pose.sway != null ? pose.sway : [-1, 0, 1, 0][f],
    blink: mode === "sleep" ? true : !!(pose && pose.blink),
    ear: 0,
    // 0 = upright, 1 = head lowered while grazing (used by the alpaca)
    graze: pose && pose.graze != null ? pose.graze : 0,
    // separate head block: hx/hy move the whole head (with ears, horns, face) as one piece
    hx: pose && pose.hx != null ? pose.hx : 0,
    hy: pose && pose.hy != null ? pose.hy : 0,
  };
}

function make(w, h, draw, outline = K, pose = { mode: "idle", f: 0 }) {
  const p = new Px(w, h);
  const A = anim(pose);
  const post = [];
  const after = (fn) => post.push(fn);
  const e = (cx, cy, rx, ry, hex, clip) => p.ellipse(cx, cy, rx, ry, C(hex), clip);
  const r = (x, y, ww, hh, hex) => p.rect(x, y, ww, hh, C(hex));
  const l = (x0, y0, x1, y1, hex, th = 1) => p.line(x0, y0, x1, y1, C(hex), th);
  const s = (x, y, hex) => p.set(x + p.ox, y + p.oy, C(hex));
  draw({ p, e, r, l, s, A, after });
  p.outline(outline);
  for (const fn of post) fn({ p, e, r, l, s });
  return p;
}

/* ---------- shared drawing helpers ---------- */

function curvePoints(pts, seg = 10) {
  const out = [];
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[Math.max(0, i - 1)];
    const p1 = pts[i];
    const p2 = pts[i + 1];
    const p3 = pts[Math.min(pts.length - 1, i + 2)];
    for (let k = 0; k < seg; k++) {
      const t = k / seg;
      const t2 = t * t;
      const t3 = t2 * t;
      const x = 0.5 * (2 * p1[0] + (-p0[0] + p2[0]) * t + (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * t2 + (-p0[0] + 3 * p1[0] - 3 * p2[0] + p3[0]) * t3);
      const y = 0.5 * (2 * p1[1] + (-p0[1] + p2[1]) * t + (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * t2 + (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * t3);
      out.push([x, y]);
    }
  }
  out.push(pts[pts.length - 1]);
  return out;
}

function thickCurve(p, pts, thick, hex) {
  const cs = curvePoints(pts, 8);
  const rr = thick / 2;
  for (const [x, y] of cs) p.ellipse(x, y, rr, rr, C(hex));
}

function pointOnCurve(pts, t) {
  const cs = curvePoints(pts, 12);
  const i = Math.min(cs.length - 1, Math.max(0, Math.round(t * (cs.length - 1))));
  return cs[i];
}

/** Straight, tidy leg from hip to foot. The top is hidden under the body. */
function leg(p, x0, y0, x1, y1, o) {
  const fx = x1 + (o.dx || 0);
  const fy = y1 - (o.lift || 0);
  const w = o.w || 4;
  const hoofH = o.hoofH ?? 2;
  const yTop = Math.round(y0);
  const yBot = Math.round(fy);
  const rows = Math.max(1, yBot - yTop);
  for (let i = 0; i <= rows; i++) {
    const y = yTop + i;
    const t = i / rows;
    const cx = x0 + (fx - x0) * t;
    const isFoot = i === rows;
    const isHoof = i > rows - hoofH;
    const rw = isFoot && o.footW ? o.footW : w;
    const left = Math.round(cx - (rw - 1) / 2);
    const col = isFoot && o.footCol ? o.footCol : isHoof ? o.hoof || o.col : o.col;
    p.rect(left, y, rw, 1, C(col));
    if (o.hl && !isHoof && i > 0) p.set(left, y, C(o.hl));
  }
}

/** Small pointed ear (cat, alpaca, cloud llama, pig). */
function earTri(p, cx, tipY, baseY, half, lean, col, inner) {
  const y0 = Math.round(tipY);
  const y1 = Math.round(baseY);
  for (let y = y0; y <= y1; y++) {
    const t = (y - y0) / Math.max(1, y1 - y0);
    const c = cx + lean * t;
    const hw = Math.max(0.5, t * half);
    p.rect(Math.round(c - hw), y, Math.round(hw * 2) + 1, 1, C(col));
  }
  if (inner) {
    const iy0 = Math.round(tipY + (baseY - tipY) * 0.42);
    const iy1 = y1 - 1;
    for (let y = iy0; y <= iy1; y++) {
      const t = (y - tipY) / Math.max(1, baseY - tipY);
      const c = cx + lean * t;
      const hw = Math.max(0.35, (t - 0.2) * half * 0.5);
      p.rect(Math.round(c - hw), y, Math.round(hw * 2) + 1, 1, C(inner));
    }
  }
}

/** Soft leaf-shaped ear: wide base that tucks under the head, rounded tip. */
function roundedEar(p, tipX, tipY, baseX, baseY, halfW, col, inner) {
  const h = Math.max(1, baseY - tipY);
  for (let y = Math.round(tipY); y <= Math.round(baseY); y++) {
    const t = Math.min(1, Math.max(0, (y - tipY) / h));
    const hw = Math.max(0.55, halfW * Math.pow(t, 0.62));
    const cx = tipX + (baseX - tipX) * Math.pow(t, 1.35);
    p.rect(Math.round(cx - hw), y, Math.round(hw * 2) + 1, 1, C(col));
  }
  if (inner) {
    const iy0 = tipY + h * 0.34;
    const iy1 = baseY - 2;
    for (let y = Math.round(iy0); y <= Math.round(iy1); y++) {
      const t = Math.min(1, Math.max(0, (y - tipY) / h));
      const hw = Math.max(0.3, halfW * 0.5 * Math.pow(t, 0.7));
      const cx = tipX + (baseX - tipX) * Math.pow(t, 1.35);
      p.rect(Math.round(cx - hw), y, Math.round(hw * 2) + 1, 1, C(inner));
    }
  }
}

function eye(p, x, y, hex, blink, hl = "#ffffff") {
  if (blink) {
    p.rect(Math.round(x), Math.round(y) + 1, 2, 1, C(hex));
    return;
  }
  p.rect(Math.round(x), Math.round(y), 2, 2, C(hex));
  p.rect(Math.round(x), Math.round(y), 1, 1, C(hl));
}

/* ============================================================
   1. Kuh – Starttier. Ruhige Beine, weicher Schwanz, Glocke.
   ============================================================ */
function cow(pose) {
  return make(62, 44, ({ p, e, r, l, s, A }) => {
    const by = A.bob;
    const white = "#f3ecdb", whiteLight = "#fffaf0", whiteShade = "#d9ceb6";
    const brown = "#9c6a3d", brownLight = "#b88455", brownDark = "#7c512e";
    const pink = "#f2b3ab", pinkShade = "#d98f89", horn = "#e7d6a6";
    const eyeC = "#2b2118";

    // tail: slim, short curve with a small tuft (Runde 17: dünner und kürzer)
    const tb = [[9.2, 18.2], [7.3, 20.0], [6.3, 22.6], [6.3, 25.2], [7.0, 27.3]];
    const tp = tb.map(([x, y], i, arr) => [x + A.sway * (i / (arr.length - 1)), y + by]);
    thickCurve(p, tp, 1.5, brownDark);
    thickCurve(p, tp.slice(0, 4).map(([x, y]) => [x - 0.2, y]), 0.7, brown);
    const tt = tp[tp.length - 1];
    e(tt[0], tt[1] + 0.9, 1.6, 2.0, brownDark);
    e(tt[0] - 0.4, tt[1] + 0.4, 0.7, 0.9, brown);

    // far legs (group A = far back, group B = far front)
    leg(p, 12.5, 26 + by, 12.5, 38, { w: 4, col: whiteShade, hoof: "#372a20", hoofH: 3, dx: A.a, lift: A.liftA });
    leg(p, 27.5, 26 + by, 27.5, 38, { w: 4, col: whiteShade, hoof: "#372a20", hoofH: 3, dx: A.b, lift: A.liftB });
    // near legs (B = near back, A = near front)
    leg(p, 17, 26.5 + by, 17, 39, { w: 5, col: white, hl: whiteLight, hoof: "#4a382b", hoofH: 3, dx: A.b, lift: A.liftB });
    leg(p, 32.5, 26 + by, 32.5, 39, { w: 5, col: white, hl: whiteLight, hoof: "#4a382b", hoofH: 3, dx: A.a, lift: A.liftA });

    // body
    const m = p.ellipseMask(23, 22 + by, 16.5, 10.5);
    e(23, 22 + by, 16.5, 10.5, white);
    e(23, 28.5 + by, 14.5, 5.6, whiteShade, m);
    e(20, 15.5 + by, 10, 3.2, whiteLight, m);
    e(14.5, 20 + by, 5.8, 4.3, brown, m);
    e(13.4, 18.8 + by, 2.8, 1.8, brownLight, m);
    e(30.5, 19 + by, 4.4, 3.8, brown, m);
    e(29.6, 18 + by, 1.9, 1.5, brownLight, m);
    e(26, 28 + by, 4.2, 2.5, brownDark, m);
    e(9.5, 24 + by, 2.2, 1.8, brownDark, m);

    // collar + bell below the neck
    l(38, 27.6 + by, 38.6, 29.2 + by, "#6b4a2c", 1);
    e(39.4, 31.1 + by, 2.5, 2.5, "#e8b64c");
    s(38.5, 30.1 + by, "#f8e08f");
    s(39.8, 32.2 + by, "#8a5f23");
    s(39.4, 33.3 + by, "#8a5f23");

    // neck connector: stays on the chest and follows the head when it dips
    const hx = A.hx || 0, hy = A.hy || 0;
    if (hy > 0.5 || hx > 0.5) {
      thickCurve(p, [[36.4, 24.0 + by], [38.6 + hx * 0.45, 24.2 + by + hy * 0.45], [41.2 + hx * 0.8, 23.0 + by + hy * 0.8]], 9.4, white);
      thickCurve(p, [[36.0, 26.4 + by], [38.4 + hx * 0.45, 26.2 + by + hy * 0.45], [41.0 + hx * 0.8, 25.2 + by + hy * 0.8]], 2.0, whiteShade);
      e(35.4, 20.6 + by, 4.6, 3.8, brown);
    }
    p.ox += hx; p.oy += hy;

    // horns + ears behind the head
    e(42.5, 12.2 + by, 1.8, 2.7, horn);
    s(42.3, 10.2 + by, "#f6eac2");
    e(49.8, 11.8 + by, 1.8, 2.7, horn);
    s(49.6, 9.8 + by, "#f6eac2");
    e(38.2, 18.6 + by, 3.3, 2.3, white);
    e(38.2, 18.6 + by, 1.6, 1.1, pink);
    e(54.2, 18.4 + by, 2.7, 2.0, brown);
    e(54.2, 18.4 + by, 1.2, 0.9, pink);

    // head
    const hm = p.ellipseMask(45, 21.5 + by, 8.6, 8.1);
    e(45, 21.5 + by, 8.6, 8.1, white);
    e(45, 27.6 + by, 7.1, 3.8, whiteShade, hm);
    e(41.4, 18.2 + by, 4.2, 3.8, brown, hm);
    e(40.4, 17.3 + by, 1.8, 1.4, brownLight, hm);
    e(44.8, 14.6 + by, 2.8, 1.8, whiteLight, hm);

    // snout: soft nostrils and a small smile, no odd dots
    const sm = p.ellipseMask(48.6, 27 + by, 5.3, 3.4);
    e(48.6, 27 + by, 5.3, 3.4, pink);
    e(48.6, 29.1 + by, 4.0, 1.4, pinkShade, sm);
    s(46.9, 26.5 + by, "#c47f79");
    s(50.3, 26.5 + by, "#c47f79");
    s(47.8, 29.4 + by, "#b06f6a");
    s(48.4, 30.0 + by, "#b06f6a");
    s(49.4, 30.0 + by, "#b06f6a");
    s(50.0, 29.4 + by, "#b06f6a");

    // rosy cheeks + friendly eyes
    s(39.6, 23.8 + by, "#f6c9c2");
    s(40.2, 24.4 + by, "#f6c9c2");
    s(40.8, 24.2 + by, "#f6c9c2");
    s(53.0, 23.0 + by, "#f6c9c2");
    s(53.0, 23.8 + by, "#f6c9c2");
    eye(p, 42.2, 20.0 + by, eyeC, A.blink);
    eye(p, 49.6, 20.0 + by, eyeC, A.blink);
    p.ox -= hx; p.oy -= hy;
  }, K, pose);
}

/* ============================================================
   2. Katze – kleine orangegetigerte Hofkatze mit geschwungenem Schwanz.
   ============================================================ */
function cat(pose) {
  return make(40, 36, ({ p, e, r, l, s, A, after }) => {
    const by = A.bob;
    const black = "#3a3b47", blackLight = "#5a5c70", blackShade = "#2a2b34";
    const white = "#f7f2e6", whiteLight = "#fffaf0", whiteShade = "#ddd6c5";
    const cream = "#f8e8c9", pink = "#f0a3a6", eyeC = "#26201c";
    const collar = "#c7584b", gold = "#ecc25c";

    // tail: smooth S-curve, black with a clean white tip
    const tb = [[7.5, 21], [5, 20], [3.9, 17.4], [4.0, 14], [5.2, 11.4], [7.2, 10.4]];
    const tp = tb.map(([x, y], i, arr) => [x + A.sway * 1.3 * (i / (arr.length - 1)), y + by]);
    thickCurve(p, tp, 3.4, black);
    thickCurve(p, tp.slice(3), 3.4, white);
    thickCurve(p, tp.slice(1, 4).map(([x, y]) => [x + 0.7, y - 0.3]), 1.0, blackLight);
    const tc = tp[tp.length - 1];
    e(tc[0], tc[1], 1.8, 1.7, whiteLight);

    // legs: back legs black with white socks, front legs white
    leg(p, 7.5, 23.5 + by, 7.5, 29, { w: 3, col: blackShade, hoof: whiteShade, hoofH: 2, dx: A.a, lift: A.liftA });
    leg(p, 17, 23.5 + by, 17, 29, { w: 3, col: blackShade, hoof: whiteShade, hoofH: 2, dx: A.b, lift: A.liftB });
    leg(p, 10.5, 23.5 + by, 10.5, 30, { w: 3, col: black, hl: blackLight, hoof: white, hoofH: 2, dx: A.b, lift: A.liftB });
    leg(p, 20, 23.5 + by, 20, 30, { w: 3, col: white, hoof: whiteLight, hoofH: 2, dx: A.a, lift: A.liftA });

    // body: rear half black, front half white
    const bm = p.ellipseMask(15, 20.5 + by, 9, 6.4);
    p.paintMask(bm, (x, y) => {
      const yy = y - by;
      if (x <= 15) {
        if (yy >= 23.8) return C(blackShade);
        if (yy <= 17.2 && x >= 7.6) return C(blackLight);
        return C(black);
      }
      if (yy >= 24.0) return C(whiteShade);
      if (yy <= 17.4) return C(whiteLight);
      return C(white);
    });
    e(20.6, 22.6 + by, 3.0, 2.6, whiteLight, bm);

    // neck connector: follows the head when it dips
    const hx = A.hx || 0, hy = A.hy || 0;
    if (hy > 0.5 || hx > 0.5) {
      thickCurve(p, [[19.6, 21.6 + by], [21.6 + hx * 0.45, 22.4 + by + hy * 0.45], [23.4 + hx * 0.8, 20.6 + by + hy * 0.8]], 7.6, white);
      e(22.6 + hx * 0.45, 23.0 + by + hy * 0.45, 2.6, 2.0, whiteShade);
    }
    p.ox += hx; p.oy += hy;

    // ears: soft and wide, tucked under the head so they really grow out of it
    roundedEar(p, 19.4, 4.2 + by, 20.8, 13.8 + by, 3.4, black, pink);
    roundedEar(p, 30.8, 4.0 + by, 29.4, 13.8 + by, 3.2, white, pink);

    // head: white with a small black patch on the left side
    const hm = p.ellipseMask(25.2, 15.4 + by, 6.8, 6.0);
    e(25.2, 15.4 + by, 6.8, 6.0, white);
    e(25.2, 18.8 + by, 5.4, 2.8, whiteShade, hm);
    e(19.8, 11.8 + by, 2.4, 2.8, black, hm);
    e(20.0, 11.0 + by, 1.2, 1.4, blackLight, hm);
    e(26.0, 18.2 + by, 3.6, 2.3, cream, hm);

    // cute face: big eyes, pink nose, small smile, blush
    s(20.6, 16.6 + by, "#f6c9c6");
    s(21.4, 17.0 + by, "#f6c9c6");
    s(29.8, 16.6 + by, "#f6c9c6");
    s(30.6, 17.0 + by, "#f6c9c6");
    eye(p, 21.8, 13.6 + by, eyeC, A.blink);
    eye(p, 28.0, 13.6 + by, eyeC, A.blink);
    r(25.4, 16.8 + by, 2, 1, "#e58f96");
    s(25.2, 18.2 + by, "#7a5a44");
    s(25.8, 18.8 + by, "#7a5a44");
    s(26.4, 18.2 + by, "#7a5a44");
    p.ox -= hx; p.oy -= hy;

    // collar + bell
    thickCurve(p, [[20.4, 22.6 + by], [23.6, 23.4 + by], [26.6, 22.2 + by]], 2.2, collar);
    e(24.0, 25.6 + by, 1.7, 1.7, gold);
    s(23.4, 25.0 + by, "#f8e08f");
    s(24.2, 26.4 + by, "#8a672c");

    // whiskers after the outline so they stay fine
    after(({ l: L }) => {
      L(20.4 + hx, 18.2 + by + hy, 16.8 + hx, 17.2 + by + hy, "#fff3dc", 1);
      L(20.4 + hx, 19.4 + by + hy, 17.0 + hx, 20.2 + by + hy, "#fff3dc", 1);
      L(31.4 + hx, 18.2 + by + hy, 35.0 + hx, 17.2 + by + hy, "#fff3dc", 1);
      L(31.4 + hx, 19.4 + by + hy, 34.8 + hx, 20.4 + by + hy, "#fff3dc", 1);
    });
  }, K, pose);
}

/* ============================================================
   3. Hund – shaggy Hofhund mit weicher Rute und Schlappohren.
   ============================================================ */
function dog(pose) {
  return make(46, 38, ({ p, e, r, l, s, A }) => {
    const by = A.bob;
    // Australian-Shepherd-Mix: copper coat, dark floppy ears, white chest, blaze, paws and tail tip
    const tan = "#c98f55", tanLight = "#e2b67e", tanShade = "#a67644", tanDeep = "#8b5f36";
    const ear = "#7d4f2d", earShade = "#633d22", cream = "#f6ead0", white = "#fff6e2", pawFar = "#ecd9b8";
    const nose = "#3a2a22", collar = "#4e8d95", tag = "#ecc25c", tongue = "#e88f8a", eyeC = "#2b2118";

    // tail: smooth upward plume
    const tb = [[6.8, 19.0], [4.4, 17.3], [3.0, 14.6], [3.0, 11.8], [4.6, 10.2]];
    const tp = tb.map(([x, y], i, arr) => [x + A.sway * 1.2 * (i / (arr.length - 1)), y + by]);
    thickCurve(p, tp, 4.4, tan);
    thickCurve(p, tp.slice(1).map(([x, y]) => [x - 0.3, y - 0.2]), 1.9, tanLight);
    const tc = tp[tp.length - 1];
    e(tc[0] + 0.4, tc[1] + 0.2, 1.7, 2.0, white);
    s(tc[0], tc[1] + 1.4, "#e6d5b6");

    // legs
    leg(p, 8, 24 + by, 8, 32, { w: 4, col: tanShade, hoof: pawFar, hoofH: 2, dx: A.a, lift: A.liftA });
    leg(p, 20, 24 + by, 20, 32, { w: 4, col: tanShade, hoof: pawFar, hoofH: 2, dx: A.b, lift: A.liftB });
    leg(p, 11.5, 24.5 + by, 11.5, 33, { w: 4, col: tan, hl: tanLight, hoof: cream, hoofH: 2, dx: A.b, lift: A.liftB });
    leg(p, 23.5, 24 + by, 23.5, 33, { w: 4, col: tan, hl: tanLight, hoof: cream, hoofH: 2, dx: A.a, lift: A.liftA });

    // body
    const bm = p.ellipseMask(17, 21.5 + by, 11.5, 7.5);
    e(17, 21.5 + by, 11.5, 7.5, tan);
    e(17, 26.2 + by, 9.6, 3.2, tanShade, bm);
    e(21.8, 23.8 + by, 5.4, 4.2, white, bm);
    e(22.8, 22.6 + by, 3.2, 2.6, cream, bm);
    e(13.8, 17.4 + by, 4.4, 2.4, tanShade, bm);
    e(19, 16 + by, 5, 1.8, tanLight, bm);
    s(9, 19.8 + by, tanDeep);
    s(10, 20.8 + by, tanDeep);
    s(22, 19.6 + by, tanShade);

    // neck connector: follows the head when it dips
    const hx = A.hx || 0, hy = A.hy || 0;
    if (hy > 0.5 || hx > 0.5) {
      thickCurve(p, [[26.2, 22.6 + by], [28.4 + hx * 0.45, 22.4 + by + hy * 0.45], [30.0 + hx * 0.8, 20.2 + by + hy * 0.8]], 8.0, tan);
      thickCurve(p, [[27.4, 25.0 + by], [29.2 + hx * 0.45, 24.6 + by + hy * 0.45], [31.0 + hx * 0.8, 22.6 + by + hy * 0.8]], 2.0, white);
    }
    p.ox += hx; p.oy += hy;

    // head
    const hm = p.ellipseMask(31, 16.5 + by, 7, 6.4);
    e(31, 16.5 + by, 7, 6.4, tan);
    e(31, 20.8 + by, 5.6, 3.0, tanLight, hm);
    e(28.2, 12.0 + by, 3.2, 1.7, tanLight, hm);
    // White blaze down the forehead between the eyes
    e(31, 13.2 + by, 1.6, 3.0, white, hm);
    e(31, 11.6 + by, 1.0, 1.5, white, hm);
    s(30, 12.2 + by, "#efe0c6");

    // floppy ears
    const eb = A.ear * 0.4;
    e(24.6, 16.6 + by - eb, 3.2, 4.8, ear);
    e(24.6, 17.8 + by - eb, 1.5, 2.6, earShade);
    e(38.8, 16.0 + by - eb, 2.7, 4.3, ear);
    e(39.0, 17.1 + by - eb, 1.2, 2.2, earShade);

    // muzzle + nose + tongue (white muzzle like a herding dog)
    e(35, 20 + by, 4.0, 3.1, white, hm);
    e(36.2, 20.2 + by, 2.4, 2.2, white);
    e(35.6, 21.4 + by, 1.8, 1.4, cream, hm);
    e(37.7, 19.4 + by, 2.0, 1.6, nose);
    s(37.2, 19.0 + by, "#6b5144");
    e(36.0, 23.2 + by, 1.4, 1.6, tongue);
    s(35.6, 22.8 + by, "#f7b3ae");

    // eyes + brows
    eye(p, 28.8, 14.2 + by, eyeC, A.blink);
    eye(p, 34.8, 14.2 + by, eyeC, A.blink);
    s(28.0, 12.4 + by, tanLight);
    s(34.4, 12.4 + by, tanLight);
    s(27.0, 16.4 + by, "#3b2c22");
    s(36.6, 16.4 + by, "#3b2c22");
    p.ox -= hx; p.oy -= hy;

    // collar + tag
    thickCurve(p, [[24.5, 23.0 + by], [28, 24.2 + by], [31.5, 22.8 + by]], 2.4, collar);
    s(29.8, 23.4 + by, "#7ab3ba");
    e(28.6, 25.8 + by, 1.7, 1.7, tag);
    s(28.0, 25.2 + by, "#f8e08f");
    s(28.8, 26.4 + by, "#8a672c");
  }, K, pose);
}

/* ============================================================
   4. Huhn – weißes Hofhuhn. Gute Beine bleiben, Kopf pickt im Idle.
   ============================================================ */
function chicken(pose) {
  return make(34, 30, ({ p, e, r, l, s, A }) => {
    const by = A.bob;
    const f = A.f;
    const peck = A.mode === "idle" ? [0, 0, 1, 0][f] : 0; // little head dip in normal idle
    const look = !A.walking ? [0, 0.5, 1, 0.5][f] : 0;
    const hd = peck * 1.6 + (A.mode === "walk" ? [0, 0, 1, 0][f] : 0) + (A.hy || 0); // head vertical offset
    const hx = look * 0.8 + (A.hx || 0);
    const white = "#f8f2e2", light = "#fffaf0", shade = "#d9ceb6", deep = "#c7baa0";
    const red = "#d4523e", redDark = "#a93a2c", beak = "#e8ad4a", beakShade = "#c58c32";
    const legC = "#e0a246", legFar = "#b97f32", eyeC = "#2c2219", pink = "#e69a97";

    // tail: three soft, rounded feathers fanned up – clean shape, no frayed ends
    const sw = A.sway * 0.8;
    thickCurve(p, [[8.6, 14.6 + by], [6.5, 15.8 + by], [5.0 + sw, 16.9 + by]], 3.2, white);
    e(4.8 + sw, 17.0 + by, 1.8, 1.6, white);
    thickCurve(p, [[8.8, 13.4 + by], [6.3, 12.7 + by], [4.3 + sw, 12.2 + by]], 3.8, light);
    e(4.0 + sw, 12.1 + by, 2.0, 1.8, light);
    thickCurve(p, [[8.6, 12.4 + by], [6.6, 10.0 + by], [4.9 + sw, 7.9 + by]], 3.4, shade);
    e(4.6 + sw, 7.7 + by, 1.9, 1.7, shade);
    thickCurve(p, [[7.7, 12.4 + by], [6.1, 11.9 + by]], 1.0, "#fffaf0");

    // legs (two toes groups, clearly under the body)
    leg(p, 11.2, 20.2 + by, 11.2, 25, { w: 2, col: legFar, hoof: legFar, hoofH: 1, footW: 5, footCol: legFar, dx: A.b, lift: A.liftB });
    leg(p, 15.2, 20.2 + by, 15.2, 26, { w: 2, col: legC, hoof: legC, hoofH: 1, footW: 5, footCol: legC, dx: A.a, lift: A.liftA });
    s(11.2, 22.6 + by, "#a56f2c");
    s(15.2, 23.0 + by, "#c58a34");

    // body
    const bm = p.ellipseMask(13, 16.2 + by, 7.3, 5.8);
    e(13, 16.2 + by, 7.3, 5.8, white);
    e(13, 20.2 + by, 6.2, 2.3, shade, bm);
    e(10.2, 16.8 + by, 4.3, 3.0, "#ebe1ca", bm);
    thickCurve(p, [[8.4, 15.4 + by], [9.6, 17.0 + by], [11.6, 17.6 + by]], 1.0, deep);
    e(15.6, 17.8 + by, 2.3, 1.5, light, bm);

    // neck filler + head
    e(18.4 + hx * 0.5, 14.0 + by + hd * 0.5, 2.8, 3.0, white);
    const hc = [20.4, 11.0 + by + hd];
    const hm = p.ellipseMask(hc[0] + hx, hc[1], 4.2, 4.0);
    e(hc[0] + hx, hc[1], 4.2, 4.0, white);
    e(hc[0] + hx, hc[1] + 2.4, 3.0, 1.6, shade, hm);

    // comb + wattle
    e(hc[0] - 2.4 + hx, hc[1] - 4.6, 1.6, 1.6, red);
    e(hc[0] + hx, hc[1] - 5.3, 1.8, 1.9, red);
    e(hc[0] + 2.5 + hx, hc[1] - 4.4, 1.5, 1.5, red);
    s(hc[0] - 0.4 + hx, hc[1] - 6.1, "#e87864");
    s(hc[0] - 2.4 + hx, hc[1] - 5.2, "#e87864");
    e(hc[0] + 3.0 + hx, hc[1] + 4.2, 1.5, 2.0, red);
    s(hc[0] + 3.2 + hx, hc[1] + 5.2, redDark);

    // beak
    r(hc[0] + 4.6 + hx, hc[1] - 0.8, 2, 2, beak);
    s(hc[0] + 6.6 + hx, hc[1] - 0.8, beakShade);
    s(hc[0] + 6.6 + hx, hc[1] + 0.2, beak);
    s(hc[0] + 5.6 + hx, hc[1] + 0.2, beakShade);
    s(hc[0] + 5.6 + hx, hc[1] - 1.8, beak);

    // eye + cheek
    eye(p, hc[0] - 0.6 + hx, hc[1] - 2.2, eyeC, A.blink);
    s(hc[0] - 3.2 + hx, hc[1] + 1.2, pink);
  }, K, pose);
}

/* ============================================================
   5. Schaf – flauschig, gleiche Beinlängen, runder Puschelschwanz.
   ============================================================ */
function sheep(pose) {
  return make(45, 36, ({ p, e, r, l, s, A }) => {
    const by = A.bob;
    // Suffolk: white fleece, clean dark face and dark legs (no wool cap on the head)
    const wool = "#f6f0e2", light = "#fffaf0", shade = "#d8cfba", deep = "#c2b8a2";
    const face = "#3a2b23", faceLight = "#5a4132", earC = "#32241d", pink = "#c98f89";
    const legC = "#3a2b23", legFar = "#2a1e18", hoof = "#1f1612", hoofFar = "#18110d";
    const eyeWhite = "#f6f1e4", eyeC = "#211a14";

    // tail puff (behind wool, peeks out at the back)
    const tx = A.sway * 0.9;
    e(4.4 + tx, 19.6 + by, 2.8, 2.9, wool);
    e(3.5 + tx, 21.0 + by, 1.9, 1.9, shade);
    e(4.0 + tx, 18.4 + by, 1.3, 1.4, light);

    // legs: equal tops and equal reach, slight 1px stagger only
    leg(p, 9.5, 26 + by, 9.5, 31, { w: 4, col: legFar, hoof: hoofFar, hoofH: 2, dx: A.a, lift: A.liftA });
    leg(p, 22, 26 + by, 22, 31, { w: 4, col: legFar, hoof: hoofFar, hoofH: 2, dx: A.b, lift: A.liftB });
    leg(p, 12.5, 26 + by, 12.5, 32, { w: 4, col: legC, hl: "#77583f", hoof, hoofH: 2, dx: A.b, lift: A.liftB });
    leg(p, 25.5, 26 + by, 25.5, 32, { w: 4, col: legC, hl: "#77583f", hoof, hoofH: 2, dx: A.a, lift: A.liftA });

    // wool body: one smooth, round cloud
    const m = p.unionMask([
      [18.6, 18.8 + by, 10.8, 7.6],
      [13.4, 13.6 + by, 3.6, 3.2],
      [18.8, 12.4 + by, 4.0, 3.4],
      [24.2, 13.8 + by, 3.5, 3.1],
      [7.8, 19.2 + by, 3.2, 3.8],
      [29.4, 19.8 + by, 3.0, 3.6],
      [13.2, 24.2 + by, 3.6, 3.0],
      [19.0, 24.9 + by, 3.9, 3.1],
      [24.6, 24.2 + by, 3.4, 2.8],
    ]);
    p.paintMask(m, (x, y) => {
      const yy = y - by;
      if (yy >= 25.2) return C(deep);
      if (yy >= 22.0) return C(shade);
      if (yy <= 13.0) return C(light);
      return C(wool);
    });
    // soft curls
    for (const [cx, cy] of [[12.6, 17.4], [18.4, 15.6], [24.0, 17.8], [15.2, 21.6], [21.6, 22.0]]) {
      s(cx, cy + by, shade);
      s(cx + 1, cy + 1 + by, shade);
      s(cx + 2, cy + by, shade);
    }
    for (const [cx, cy] of [[14.6, 12.8], [20.4, 11.8]]) {
      s(cx, cy + by, light);
      s(cx + 1, cy + by, light);
    }

    // neck connector: follows the head when it dips or lifts
    const hx = A.hx || 0, hy = A.hy || 0;
    if (hy !== 0 || hx !== 0) {
      thickCurve(p, [[25.8, 20.0 + by], [27.6 + hx * 0.45, 20.2 + by + hy * 0.45], [29.0 + hx * 0.8, 19.0 + by + hy * 0.8]], 8.0, face);
    }
    p.ox += hx; p.oy += hy;

    // ears behind head
    e(25.6, 16.4 + by, 3.0, 2.0, earC);
    e(25.6, 16.4 + by, 1.3, 0.9, pink);
    e(36.4, 15.9 + by, 2.5, 1.9, earC);
    e(36.4, 15.9 + by, 1.0, 0.8, pink);

    // head: clean dark Suffolk face, slightly longer with a pale muzzle bridge
    const hm = p.ellipseMask(30.6, 18 + by, 4.7, 6.1);
    e(30.6, 18 + by, 4.7, 6.1, face);
    e(31.6, 21.4 + by, 3.1, 2.6, faceLight, hm);
    e(31.2, 15.2 + by, 1.2, 1.9, "#4b362b", hm);
    s(30.2, 14.2 + by, "#4b362b");
    s(32.2, 14.2 + by, "#4b362b");

    // eyes (white + pupil), blink as a line
    if (A.blink) {
      r(27.2, 17.4 + by, 2, 1, eyeC);
      r(32.4, 17.4 + by, 2, 1, eyeC);
    } else {
      r(27.2, 16.6 + by, 2, 2, eyeWhite);
      s(28.2, 17.6 + by, eyeC);
      r(32.4, 16.6 + by, 2, 2, eyeWhite);
      s(33.4, 17.6 + by, eyeC);
    }

    // nose + mouth
    s(30, 21.4 + by, face);
    s(32, 21.4 + by, face);
    s(30.4, 23.2 + by, face);
    s(31.2, 23.2 + by, face);
    s(32, 23.2 + by, face);
    p.ox -= hx; p.oy -= hy;
  }, K, pose);
}

/* ============================================================
   6. Schwein – Ringelschwanz aus einer weichen Kurve, gleiche Beine.
   ============================================================ */
function pig(pose) {
  return make(47, 34, ({ p, e, r, l, s, A }) => {
    const by = A.bob;
    // Runde 15: schlanker Körper, klare Beine mit Hufen, weiche Schlappohren, kleine Ringelung am Schwanz.
    const pink = "#f4b8b4", light = "#fbd7d1", shade = "#e2a09c", deep = "#cd8a8d";
    const farPink = "#d99695", farShade = "#c48386";
    const hoof = "#6d4a3f", hoofDark = "#4a3029", hoofFar = "#593d34";
    const mud = "#cf9f7d", mudDark = "#b2835f";
    const eyeC = "#2c2219";

    // curly tail: one small, open loop with a single highlight
    const tb = [[7.8, 13.4], [5.9, 13.2], [4.3, 12.1], [4.2, 10.5], [5.3, 9.7], [6.4, 10.3], [6.4, 11.7], [5.5, 12.3]];
    const tp = tb.map(([x, y], i, arr) => [x + A.sway * 0.5 * (i / (arr.length - 1)), y + by]);
    thickCurve(p, tp, 1.7, pink);
    s(4.6, 11.4 + by, light);
    s(5.0, 10.4 + by, light);

    // legs: far pair first (darker), then near pair; 4 → 3 px wide, dark cloven hooves
    const drawLeg = (x, dx, lift, col, hl, hcol, hdark) => {
      const yTop = 20 + by, yBot = 30 - lift;
      for (let y = yTop; y <= yBot; y++) {
        const t = (y - yTop) / Math.max(1, yBot - yTop);
        const sw = dx * Math.min(1, Math.max(0, (y - yTop - 2) / 6));
        const cx = x + sw;
        const ww = t < 0.58 ? 4 : 3;
        const isHoof = y >= yBot - 1;
        const left = Math.round(cx - (ww - 1) / 2);
        p.rect(left, y, ww, 1, C(isHoof ? hcol : col));
        if (isHoof) p.set(left + 1, y, C(hdark)); // cloven slit
        if (hl && !isHoof && t > 0.25 && y < yBot - 3) p.set(left, y, C(hl));
      }
    };
    drawLeg(13.6, A.a, A.liftA, farPink, null, hoofFar, hoofDark);
    drawLeg(29.2, A.b, A.liftB, farPink, null, hoofFar, hoofDark);
    drawLeg(10.2, A.a, A.liftA, pink, light, hoof, hoofDark);
    drawLeg(26.4, A.b, A.liftB, pink, light, hoof, hoofDark);

    // body: slim barrel with a light back, shaded belly and a soft fold before the head
    const bodyMask = p.unionMask([
      [18.0, 16.6 + by, 11.2, 6.2],
      [24.6, 16.4 + by, 5.0, 5.7],
      [10.6, 16.8 + by, 5.6, 5.8],
    ]);
    p.paintMask(bodyMask, (x, y) => {
      const yy = y - by;
      if (x >= 27.2 && yy >= 16.4) return C(shade);
      if (yy >= 21.0) return C(deep);
      if (yy >= 19.2) return C(shade);
      if (yy <= 11.6 && x >= 9 && x <= 27) return C(light);
      if (yy <= 13.4 && x >= 11 && x <= 25) return C(light);
      if (yy <= 15.0 && x >= 14 && x <= 22) return C(light);
      return C(pink);
    });
    // a little dried mud low on the belly and the hind leg – small, not blobby
    e(12.8, 20.6 + by, 2.2, 1.2, mud, bodyMask);
    s(12.2, 21.0 + by, mudDark);
    s(13.6, 20.2 + by, mudDark);
    r(9, 24 + by, 2, 1, mud);
    s(9, 25 + by, mudDark);

    // neck connector: follows the head when it dips
    const hx = A.hx || 0, hy = A.hy || 0;
    if (hy > 0.5 || hx > 0.5) {
      thickCurve(p, [[25.8, 17.0 + by], [28.6 + hx * 0.45, 17.4 + by + hy * 0.45], [30.8 + hx * 0.8, 16.4 + by + hy * 0.8]], 8.6, pink);
      thickCurve(p, [[26.4, 20.2 + by], [28.8 + hx * 0.45, 20.2 + by + hy * 0.45], [31.0 + hx * 0.8, 19.2 + by + hy * 0.8]], 2.4, shade);
    }
    p.ox += hx; p.oy += hy;

    // head: round cheek, short forehead, clear jowl – sits in front of the shoulder
    const headMask = p.unionMask([
      [33.6, 16.2 + by, 5.9, 5.2],
      [32.2, 18.8 + by, 4.8, 3.0],
      [34.0, 12.6 + by, 4.4, 2.6],
    ]);
    p.paintMask(headMask, (x, y) => {
      const yy = y - by;
      if (x <= 28.6 && yy >= 17.6) return C(shade);
      if (yy >= 20.2) return C(shade);
      if (yy <= 12.6) return C(light);
      if (yy <= 14.0 && x <= 36) return C(light);
      return C(pink);
    });
    // soft blush on the cheek
    e(31.8, 18.6 + by, 1.8, 1.2, "#ee9c9b", headMask);

    // snout: short wedge and a flat round disc with two nostrils
    e(38.2, 17.6 + by, 3.0, 2.3, "#f0aaa7");
    e(39.0, 16.4 + by, 2.2, 1.0, "#f8c4bc");
    const disc = p.ellipseMask(40.6, 17.6 + by, 1.85, 2.7);
    e(40.6, 17.6 + by, 1.85, 2.7, "#f7c3bd");
    e(40.2, 16.5 + by, 0.9, 0.9, "#fbdad4", disc);
    s(40.8, 16.8 + by, "#8f4f55");
    s(40.8, 18.4 + by, "#8f4f55");
    // small mouth line under the snout
    s(38.4, 20.8 + by, deep);
    s(37.4, 21.2 + by, deep);

    // floppy ear: one clear leaf that rises from the head top and folds forward (side view: far ear hidden)
    const earCol = "#ee9e9f", earIn = "#d98c8e", earEdge = "#b97277";
    for (const [y, x0, x1] of [[8, 32, 34], [9, 31, 35], [10, 30, 36], [11, 31, 37], [12, 33, 37], [13, 35, 37], [14, 36, 37]]) r(x0, y + by, x1 - x0 + 1, 1, earCol);
    // soft inner fold running with the leaf, and a shaded tip so it reads as folded over
    for (const [x, y] of [[32, 10], [33, 10], [34, 11], [35, 11], [35, 12], [36, 12], [36, 13]]) r(x, y + by, 1, 1, earIn);
    r(36, 14 + by, 2, 1, earEdge);

    // eye: small dark eye with one pale glint
    eye(p, 34.2, 15.6 + by, eyeC, A.blink, "#fff3ea");
    p.ox -= hx; p.oy -= hy;
  }, K, pose);
}

/* ============================================================
   7. Alpaka – rarer Langhals mit weichem Vlies und blauem Band.
   ============================================================ */
function alpaca(pose) {
  return make(38, 46, ({ p, e, r, l, s, A }) => {
    const by = A.bob;
    const wool = "#f3e6ca", light = "#fff7e3", shade = "#dccba8", deepWool = "#c7b48f";
    const face = "#ead7b3", faceShade = "#d4bd93", muzzle = "#f7ecd6", eyeC = "#3a2a1f";
    const pink = "#e7b0ac", ribbon = "#72add1", ribbonDark = "#4c86aa";
    const hoof = "#5d4636", hoofFar = "#4b382b";

    // (the hanging tail is drawn last, so its dark edge stays visible)

    // legs (clean, same length)
    leg(p, 12.5, 33.5 + by, 12.5, 39, { w: 3, col: shade, hoof: hoofFar, hoofH: 2, dx: A.a, lift: A.liftA });
    leg(p, 22.5, 33.5 + by, 22.5, 39, { w: 3, col: shade, hoof: hoofFar, hoofH: 2, dx: A.b, lift: A.liftB });
    leg(p, 15.5, 34 + by, 15.5, 40, { w: 3, col: wool, hoof, hoofH: 2, dx: A.b, lift: A.liftB });
    leg(p, 25.5, 34 + by, 25.5, 40, { w: 3, col: wool, hoof, hoofH: 2, dx: A.a, lift: A.liftA });

    // fluffy body
    const m = p.unionMask([
      [17.8, 29.4 + by, 9.4, 6.6],
      [9.6, 25.8 + by, 3.5, 3.5],
      [10.0, 32.0 + by, 3.3, 3.1],
      [24.8, 25.4 + by, 3.4, 3.4],
      [25.2, 32.0 + by, 3.2, 3.0],
      [17.8, 23.6 + by, 5.5, 3.5],
      [12.8, 23.8 + by, 3.0, 3.0],
      [22.2, 23.2 + by, 3.0, 3.0],
    ]);
    p.paintMask(m, (x, y) => {
      const yy = y - by;
      if (yy >= 33.6) return C(deepWool);
      if (yy >= 31.6) return C(shade);
      if (yy <= 26) return C(light);
      return C(wool);
    });
    for (const [cx, cy] of [[11.4, 27.6], [16.8, 26.2], [21.6, 28.4], [13.2, 31.2], [18.8, 31.8], [23.4, 30.2]]) {
      s(cx, cy + by, shade);
      s(cx + 1, cy + by, shade);
      s(cx, cy + 1 + by, shade);
    }

    // grazing: the neck bends forward and the head sinks while chest and body stay put
    const g = A.graze || 0;
    const gx = g * 3.0;
    const gy = g * 11.0;

    // smooth neck (base stays on the chest, the top follows the lowered head)
    const neck = [
      [20, 27.5 + by],
      [21.6 + gx * 0.25, 22.5 + by + gy * 0.25],
      [23.2 + gx * 0.65, 17.5 + by + gy * 0.65],
      [24.4 + gx, 14.2 + by + gy],
    ];
    // Runde 17: schlanker, anatomisch stimmigerer Hals (vorher 9,2 px dick)
    thickCurve(p, neck, 6.0, wool);
    thickCurve(p, neck.map(([x, y]) => [x - 1.2, y]), 1.8, shade);
    thickCurve(p, neck.slice(1).map(([x, y]) => [x + 1.1, y]), 1.2, light);
    e(19.6 + gx * 0.1, 20.4 + by + gy * 0.1, 1.7, 2.0, wool);
    e(19.2 + gx * 0.1, 24.6 + by + gy * 0.1, 1.6, 1.6, wool);
    e(26.1 + gx * 0.8, 18.0 + by + gy * 0.8, 1.5, 1.8, wool);
    e(25.2 + gx * 0.8, 22.0 + by + gy * 0.8, 1.4, 1.6, shade);

    // ribbon around the neck: slides halfway down with the neck
    const rx = gx * 0.5, ry = gy * 0.5;
    thickCurve(p, [[17.9 + rx, 21.9 + by + ry], [21.6 + rx, 21.4 + by + ry], [25.8 + rx, 20.8 + by + ry]], 2.4, ribbon);
    thickCurve(p, [[18.1 + rx, 23.0 + by + ry], [21.6 + rx, 22.5 + by + ry], [25.6 + rx, 21.9 + by + ry]], 0.9, ribbonDark);
    e(26.8 + rx, 20.8 + by + ry, 1.5, 1.5, ribbonDark);
    s(26.3 + Math.round(rx), 20.3 + by + Math.round(ry), "#b3d8ec");
    thickCurve(p, [[26.8 + rx, 22.0 + by + ry], [27.4 + rx, 24.8 + by + ry], [26.6 + rx, 26.6 + by + ry]], 1.3, ribbon);
    thickCurve(p, [[25.8 + rx, 22.2 + by + ry], [25.2 + rx, 24.6 + by + ry], [25.5 + rx, 26.4 + by + ry]], 1.2, ribbonDark);

    // ears behind the wool cap
    earTri(p, 21.2 + gx, 4.2 + by + gy, 9.8 + by + gy, 2.0, -1.2, wool, pink);
    earTri(p, 28.6 + gx, 4.2 + by + gy, 9.8 + by + gy, 2.0, 1.2, wool, pink);

    // head
    const hm = p.ellipseMask(24.8 + gx, 11.8 + by + gy, 5.6, 4.8);
    e(24.8 + gx, 11.8 + by + gy, 5.6, 4.8, face);
    e(24.8 + gx, 14.8 + by + gy, 4.4, 2.2, faceShade, hm);
    e(26.6 + gx, 14.2 + by + gy, 2.8, 2.0, muzzle, hm);

    // wool cap
    e(20.8 + gx, 7.8 + by + gy, 2.8, 2.4, wool);
    e(24.2 + gx, 6.6 + by + gy, 3.0, 2.4, wool);
    e(27.8 + gx, 7.8 + by + gy, 2.4, 2.0, wool);
    s(22.6 + Math.round(gx), 6.2 + by + Math.round(gy), light);
    s(25.8 + Math.round(gx), 7.2 + by + Math.round(gy), shade);

    // face
    eye(p, 21.4 + gx, 10.8 + by + gy, eyeC, A.blink);
    eye(p, 26.8 + gx, 10.8 + by + gy, eyeC, A.blink);
    s(25.8 + Math.round(gx), 13.4 + by + Math.round(gy), "#6b4e39");
    s(26.6 + Math.round(gx), 13.4 + by + Math.round(gy), "#6b4e39");
    s(25.8 + Math.round(gx), 15.2 + by + Math.round(gy), "#6b4e39");
    s(26.6 + Math.round(gx), 15.2 + by + Math.round(gy), "#6b4e39");
    s(19.6 + Math.round(gx), 12.6 + by + Math.round(gy), pink);

    // Runde 17: kleiner rosa Puschelschwanz statt des klobigen Hänge-Wulstes
    const tw = Math.round(A.sway * 0.8);
    const tx = 7.8 + tw, ty = 27.2 + by;
    e(tx, ty, 2.9, 2.9, "#f3a9b4");
    e(tx - 0.7, ty - 0.8, 1.7, 1.6, "#ffd9dc");
    e(tx + 0.9, ty + 0.9, 1.5, 1.4, "#de8595");
    s(Math.round(tx + 1.5), Math.round(ty - 0.8), "#f9c4cb");
    s(Math.round(tx - 2.6), Math.round(ty + 1.4), wool);
    s(Math.round(tx - 1.6), Math.round(ty + 2.4), shade);
  }, K, pose);
}

/* ============================================================
   8. Pfau – schaut zur Seite (nach rechts), langer Schleppenfächer
      mit Pfauenaugen. Idle öffnet den Fächer langsam.
   ============================================================ */
function peacock(pose) {
  return make(56, 48, ({ p, e, r, l, s, A }) => {
    const by = A.bob;
    const f = A.f;
    const fanOpen = A.mode === "idle" ? [0.15, 0.55, 1, 0.55][f] : A.mode === "walk" ? [0.08, 0.2, 0.34, 0.2][f] : 0.1;
    const fanDark = "#2c6173", fanMid = "#3b8589", fanGreen = "#59a987", fanLight = "#8bcbb4";
    const gold = "#e6bb58", eyeBlue = "#7fd1d6";
    const bodyBlue = "#34789d", bodyLight = "#62abc4", bodyDark = "#245a7b", bodyGreen = "#4c9b8a";
    const beak = "#e8ad4a", beakShade = "#c58c32", legC = "#c79555", legFar = "#a67a42";
    const eyeC = "#201a1d";

    // ---- train: five smooth feathers trailing to the left ----
    const origin = [28.5, 29.5 + by];
    const feathers = [
      { base: [21, 38.5], open: [21, 36.6], col: fanGreen, shade: fanMid },
      { base: [14.5, 39.4], open: [14.5, 36.4], col: fanMid, shade: fanDark },
      { base: [9.4, 36.6], open: [9.4, 33.2], col: fanDark, shade: fanMid },
      { base: [7.4, 32.6], open: [7.0, 28.8], col: fanMid, shade: fanGreen },
      { base: [8.2, 28.0], open: [7.0, 22.8], col: fanGreen, shade: fanMid },
    ];
    feathers.forEach((ft, i) => {
      const open = Math.max(0, Math.min(1, fanOpen + (i % 2 ? 0.12 : -0.08)));
      const tip = [
        ft.base[0] + (ft.open[0] - ft.base[0]) * open + A.sway * 0.9,
        ft.base[1] + (ft.open[1] - ft.base[1]) * open + by,
      ];
      const mid = [origin[0] + (tip[0] - origin[0]) * 0.52, origin[1] + (tip[1] - origin[1]) * 0.52 - 1.2];
      thickCurve(p, [origin, mid, tip], 4.2, ft.col);
      // thin light edge along the feather
      thickCurve(p, [mid, tip].map(([x, y], k) => [x + (k ? 0.3 : 0.8), y - 1.3]), 1.0, fanLight);
      // eye spot near the tip
      const ex = origin[0] + (tip[0] - origin[0]) * 0.8;
      const ey = origin[1] + (tip[1] - origin[1]) * 0.8 - 0.6;
      e(ex, ey, 2.6, 2.9, ft.shade);
      e(ex, ey, 1.9, 2.2, ft.col === fanGreen ? fanMid : fanGreen);
      e(ex, ey, 1.2, 1.5, gold);
      e(ex, ey, 0.6, 0.8, eyeBlue);
      s(Math.round(ex - 1), Math.round(ey - 1), fanLight);
    });

    // ---- legs ----
    leg(p, 26, 34.5 + by, 26, 40, { w: 2, col: legFar, hoof: legFar, hoofH: 1, footW: 5, footCol: legFar, dx: A.b, lift: A.liftB });
    leg(p, 30, 34.5 + by, 30, 41, { w: 2, col: legC, hoof: legC, hoofH: 1, footW: 6, footCol: legC, dx: A.a, lift: A.liftA });
    s(26, 37.0 + by, "#8a6536");
    s(30, 37.6 + by, "#a67a42");

    // ---- body ----
    const bm = p.ellipseMask(31, 29, 6.8, 6.0);
    e(31, 29 + by, 6.8, 6.0, bodyBlue);
    e(31, 33.2 + by, 5.2, 2.4, bodyDark, bm);
    e(29.2, 26.2 + by, 3.0, 3.4, bodyLight, bm);
    // wing
    e(28.6, 29.6 + by, 2.9, 4.0, bodyGreen, bm);
    s(27.6, 27.6 + by, "#6dbba3");
    s(27.6, 30.2 + by, bodyDark);
    s(28.2, 32.0 + by, bodyDark);

    // ---- neck: follows the head as it dips ----
    const hdx = A.hx || 0, hdy = A.hy || 0;
    const neck = [[33.4, 26.4 + by], [35.0, 22.0 + by], [37.2 + hdx * 0.5, 18.6 + by + hdy * 0.5], [39.2 + hdx * 0.85, 15.8 + by + hdy * 0.85]];
    thickCurve(p, neck, 4.6, bodyBlue);
    thickCurve(p, neck.map(([x, y]) => [x - 0.9, y]), 1.4, bodyLight);
    thickCurve(p, neck.slice(1).map(([x, y]) => [x + 1.1, y]), 1.0, bodyDark);

    p.ox += hdx; p.oy += hdy;
    // ---- crest (behind head) ----
    const crest = [[36.4, 7.4], [39.6, 5.4], [43.0, 6.4]];
    const crSrc = [39.6, 11.4 + by];
    crest.forEach(([gx, gy], i) => {
      const y = gy + by;
      l(crSrc[0], crSrc[1], gx, y - 0.8, fanDark, 1);
      e(gx, y, 1.5, 1.7, i === 1 ? gold : "#d9ad4c");
      s(Math.round(gx - 0.6), Math.round(y - 0.6), "#fff1bd");
    });

    // ---- head + beak (side view, looking right) ----
    const hc = [40.4, 14.0 + by];
    e(hc[0], hc[1], 3.7, 3.3, bodyBlue);
    e(hc[0] - 1.0, hc[1] - 1.2, 1.7, 1.1, bodyLight);
    // white cheek patch + eye
    e(hc[0] + 0.6, hc[1] + 0.8, 1.7, 1.4, "#e9f4f6");
    eye(p, hc[0] + 0.2, hc[1] - 0.2, eyeC, A.blink);
    // beak
    r(hc[0] + 3.0, hc[1] - 0.6, 4, 1, beak);
    r(hc[0] + 3.0, hc[1] + 0.4, 3, 1, beakShade);
    s(hc[0] + 7.0, hc[1] + 0.4, beak);
    p.ox -= hdx; p.oy -= hdy;
  }, C("#1f2a2c"), pose);
}

/* ============================================================
   9. Moosrind – episch. Waldrind mit Moos, Pilzen, Klee und Geweih.
   ============================================================ */
function mosscow(pose) {
  return make(70, 50, ({ p, e, r, l, s, A }) => {
    const by = A.bob;
    const moss = "#617b46", mossDark = "#475f35", mossLight = "#86a35a", mossHi = "#b2cd72";
    const underfur = "#6f5d3f", bark = "#d8c193", barkDark = "#a98a5d", hooves = "#3b3428", hoovesFar = "#2c271e";
    const muzzle = "#d6c5a4", muzzleShade = "#b8a483", eyeC = "#33261a", pinkBrown = "#b98b6f";
    const glow = "#a8e6c4", petal = "#f2d24e", petalLight = "#fff0a8", petalDark = "#c99a2e", blush = "#cf9a86";

    // tail
    const tb = [[10.5, 19.5], [7.8, 22], [6.4, 26], [6.8, 31], [8.2, 35]];
    const tp = tb.map(([x, y], i, arr) => [x + A.sway * 1.1 * (i / (arr.length - 1)), y + by]);
    thickCurve(p, tp, 3.4, mossDark);
    thickCurve(p, tp.slice(0, 3).map(([x, y]) => [x - 0.3, y]), 1.2, moss);
    const tt = tp[tp.length - 1];
    e(tt[0], tt[1] + 1.3, 3.0, 3.4, mossDark);
    e(tt[0] - 0.7, tt[1] + 0.4, 1.4, 1.6, moss);
    s(Math.round(tt[0] - 0.7), Math.round(tt[1]), mossLight);

    // legs
    leg(p, 15, 29 + by, 15, 40, { w: 5, col: mossDark, hoof: hoovesFar, hoofH: 3, dx: A.a, lift: A.liftA });
    leg(p, 32, 29 + by, 32, 40, { w: 5, col: mossDark, hoof: hoovesFar, hoofH: 3, dx: A.b, lift: A.liftB });
    leg(p, 20.5, 29.5 + by, 20.5, 42, { w: 6, col: moss, hl: mossLight, hoof: hooves, hoofH: 3, dx: A.b, lift: A.liftB });
    leg(p, 37, 29 + by, 37, 42, { w: 6, col: moss, hl: mossLight, hoof: hooves, hoofH: 3, dx: A.a, lift: A.liftA });

    // body
    const bm = p.ellipseMask(26, 24.5 + by, 17.8, 11.2);
    e(26, 24.5 + by, 17.8, 11.2, moss);
    e(26, 31.4 + by, 15.2, 5.4, mossDark, bm);
    e(23.4, 18.6 + by, 9.6, 3.2, mossLight, bm);
    e(15.5, 23.4 + by, 5.2, 3.4, mossLight, bm);
    e(32, 28.6 + by, 5, 2.8, mossLight, bm);

    // rounded moss clumps on the back (no mushrooms, no lines)
    const clumps = [
      [17.6, 15.6, 3.4, 2.4, mossLight],
      [27.2, 14.2, 3.8, 2.5, mossLight],
      [13.2, 21.4, 2.6, 1.8, mossLight],
    ];
    for (const [cx, cy, rx, ry, col] of clumps) {
      e(cx, cy + by, rx, ry, col);
      e(cx - rx * 0.25, cy - ry * 0.3 + by, rx * 0.55, ry * 0.5, mossHi);
      s(Math.round(cx + rx * 0.4), Math.round(cy + ry * 0.5 + by), moss);
    }
    s(18.6, 16.6 + by, moss);
    s(19.4, 16.9 + by, moss);
    s(28.4, 15.4 + by, moss);
    s(26.0, 14.8 + by, mossHi);

    // underfur fringe along the belly
    for (const [fx, fy] of [[12, 34.6], [17.4, 35.8], [28, 35.8], [34, 35.2]]) {
      e(fx, fy + by, 2.2, 2.0, underfur, bm);
    }
    // glowing spores
    s(38, 23.8 + by, glow);
    s(39, 24.8 + by, glow);
    s(39, 23.8 + by, glow);
    s(10, 25 + by, glow);

    // three yellow blossoms
    for (const [cx, cy] of [[14.6, 19.8], [24.6, 17.4], [32.8, 27.0]]) {
      s(cx, cy - 1 + by, petal);
      s(cx - 1, cy + by, petal);
      s(cx + 1, cy + by, petal);
      s(cx, cy + 1 + by, petal);
      s(cx, cy + by, petalLight);
      s(cx + 1, cy + 1 + by, petalDark);
    }

    // neck connector: follows the head when it dips
    const hdx = A.hx || 0, hdy = A.hy || 0;
    if (hdy > 0.5 || hdx > 0.5) {
      thickCurve(p, [[42.8, 29.0 + by], [45.8 + hdx * 0.45, 28.6 + by + hdy * 0.45], [48.4 + hdx * 0.8, 27.0 + by + hdy * 0.8]], 11.0, moss);
      thickCurve(p, [[43.0, 34.0 + by], [45.8 + hdx * 0.45, 33.4 + by + hdy * 0.45], [48.8 + hdx * 0.8, 31.6 + by + hdy * 0.8]], 2.6, mossDark);
    }
    p.ox += hdx; p.oy += hdy;

    // antlers: exactly mirrored left and right (axis x = 50)
    const mirror = (pts) => pts.map(([x0, y0, x1, y1]) => [100 - x0, y0, 100 - x1, y1]);
    const antlerHalf = [
      [44.0, 21.0, 41.8, 15.2],
      [41.8, 15.2, 38.8, 10.8],
      [41.8, 15.2, 42.4, 9.2],
      [38.8, 10.8, 35.8, 12.4],
      [38.8, 10.8, 37.6, 6.8],
    ];
    const ant = (pts) => pts.forEach(([x0, y0, x1, y1], i) => l(x0, y0 + by, x1, y1 + by, i === 1 || i === 3 ? barkDark : bark, 2));
    ant(antlerHalf);
    ant(mirror(antlerHalf));
    s(43.4, 14.4 + by, barkDark);
    s(56.6, 14.4 + by, barkDark);
    s(38.0, 6.8 + by, "#f3e5c4");
    s(62.0, 6.8 + by, "#f3e5c4");

    // ears
    e(40.4, 24.4 + by, 3.6, 2.5, moss);
    e(40.4, 24.4 + by, 1.7, 1.2, pinkBrown);
    e(59.0, 24.6 + by, 3.0, 2.2, moss);
    e(59.0, 24.6 + by, 1.3, 1.0, pinkBrown);

    // head
    const hm = p.ellipseMask(50, 28, 9.2, 8.8);
    e(50, 28 + by, 9.2, 8.8, moss);
    e(50, 34.4 + by, 7.6, 4.0, mossDark, hm);
    e(47.2, 22.2 + by, 4.6, 2.6, mossLight, hm);
    e(49.0, 21.2 + by, 3.2, 2.2, mossLight, hm);
    e(47.8, 19.8 + by, 2.0, 1.6, mossHi);
    s(50.4, 19.4 + by, mossHi);
    s(46.6, 20.6 + by, moss);

    // muzzle: soft nostrils and a happy smile
    const mm = p.ellipseMask(53, 33.4, 5.6, 3.4);
    e(53, 33.4 + by, 5.6, 3.4, muzzle);
    e(53, 35.3 + by, 4.2, 1.5, muzzleShade, mm);
    s(50.8, 32.6 + by, "#8a7a63");
    s(54.6, 32.6 + by, "#8a7a63");
    s(52.2, 36.0 + by, "#8d7c64");
    s(53.0, 36.6 + by, "#8d7c64");
    s(53.8, 36.6 + by, "#8d7c64");
    s(54.6, 36.0 + by, "#8d7c64");

    // rosy cheeks
    s(43.6, 31.0 + by, blush);
    s(44.4, 31.4 + by, blush);
    s(58.2, 30.8 + by, blush);
    s(58.4, 31.2 + by, blush);

    // friendly, bright eyes (no dark sockets, no zombie look)
    if (A.blink) {
      r(45.6, 28.0 + by, 2, 1, eyeC);
      r(55.4, 28.0 + by, 2, 1, eyeC);
    } else {
      r(45.6, 26.6 + by, 2, 3, eyeC);
      s(46.6, 26.6 + by, "#ffffff");
      s(45.6, 28.6 + by, "#6b4e34");
      r(55.4, 26.6 + by, 2, 3, eyeC);
      s(56.4, 26.6 + by, "#ffffff");
      s(55.4, 28.6 + by, "#6b4e34");
    }
    p.ox -= hdx; p.oy -= hdy;
  }, C("#22281c"), pose);
}

/* ============================================================
   10. Ziege – gewöhnliches Haustier (Runde 24: ersetzt das Wolkenkamel).
       Weiß-cremefarbene Bergziege mit braunen Flecken, Hörnern,
       Ziegenbart, Schlappohren und einem Glöckchen am Hals.
   ============================================================ */
function goat(pose) {
  return make(54, 38, ({ p, e, r, l, s, A }) => {
    const by = A.bob;
    const coat = "#ece1cc", coatLight = "#fbf6e8", coatShade = "#d2c2a5", coatDeep = "#b7a586";
    const patch = "#a57c55", patchDark = "#86603e", patchLight = "#c39a70";
    const face = "#f4ebd8", faceShade = "#dccdb0", muzzle = "#fbf4e6";
    const horn = "#c7b089", hornDark = "#98805c", hornHi = "#e6d5ae";
    const hoof = "#4c3a2b", hoofFar = "#3a2c20";
    const earIn = "#e3b7ae", eyeC = "#2a1e15", nose = "#c98d86", noseDark = "#9c6a64";
    const beard = "#e6d9c0", blush = "#ecc0b4", bell = "#e8c25c";

    // short upright tail at the back
    const tailPts = [[9.4, 16.6], [7.4, 15.4], [6.4, 13.4], [6.6, 11.6]].map(
      ([x, y], i, arr) => [x + A.sway * 0.7 * (i / (arr.length - 1)), y + by]
    );
    thickCurve(p, tailPts, 3.4, coat);
    thickCurve(p, tailPts.slice(1).map(([x, y]) => [x + 0.5, y - 0.4]), 1.1, coatLight);
    e(tailPts[3][0], tailPts[3][1] - 0.4, 2.0, 2.0, coatLight);
    s(Math.round(tailPts[3][0]) - 1, Math.round(tailPts[3][1]) - 2, "#ffffff");

    // four slim goat legs with dark hooves
    leg(p, 13.8, 25.5 + by, 13.8, 34, { w: 3, col: coatShade, hoof: hoofFar, hoofH: 3, dx: A.a, lift: A.liftA });
    leg(p, 28.6, 25.5 + by, 28.6, 34, { w: 3, col: coatShade, hoof: hoofFar, hoofH: 3, dx: A.b, lift: A.liftB });
    leg(p, 17.4, 26 + by, 17.4, 35, { w: 3, col: coat, hl: coatLight, hoof, hoofH: 3, dx: A.b, lift: A.liftB });
    leg(p, 32.2, 26 + by, 32.2, 35, { w: 3, col: coat, hl: coatLight, hoof, hoofH: 3, dx: A.a, lift: A.liftA });

    // shaggy body with a lighter back and darker belly fur
    const bm = p.unionMask([
      [22.6, 19.8 + by, 11.8, 7.5],
      [31.8, 21.0 + by, 5.6, 5.8],
      [16.2, 21.8 + by, 5.8, 6.2],
    ]);
    p.paintMask(bm, (x, y) => {
      const yy = y - by;
      if (yy >= 24.4) return C(coatDeep);
      if (yy >= 23.0) return C(coatShade);
      if (yy <= 14.2 && x >= 16 && x <= 31) return C(coatLight);
      return C(coat);
    });
    for (const [fx, fy] of [[14.6, 26.2], [19.6, 27.0], [24.8, 26.6], [29.8, 26.8], [34.0, 25.8]]) {
      e(fx, fy + by, 2.1, 1.8, coatShade, bm);
    }
    // brown saddle patch and a spot on the rump
    e(20.2, 17.0 + by, 5.0, 3.2, patch, bm);
    e(18.8, 16.1 + by, 2.4, 1.4, patchLight, bm);
    e(11.8, 21.2 + by, 2.4, 2.4, patch, bm);
    s(17.6, 16.0 + by, patchDark);
    s(22.0, 17.4 + by, patchDark);

    // neck: follows the head as it dips to eat
    const hdx = A.hx || 0, hdy = A.hy || 0;
    const neck = [[33.4, 22.4 + by], [35.8 + hdx * 0.3, 18.0 + by + hdy * 0.3], [37.6 + hdx * 0.65, 14.4 + by + hdy * 0.65], [38.6 + hdx * 0.95, 11.8 + by + hdy * 0.95]];
    thickCurve(p, neck, 7.8, coat);
    thickCurve(p, neck.map(([x, y]) => [x - 1.4, y + 0.4]), 2.0, coatShade);
    thickCurve(p, neck.slice(1).map(([x, y]) => [x + 1.1, y]), 1.5, coatLight);
    e(32.2, 22.5 + by, 3.4, 3.8, coat);
    e(33.6, 25.0 + by, 2.6, 2.2, coatShade);
    e(36.2 + hdx * 0.55, 17.0 + by + hdy * 0.55, 2.0, 2.3, coatLight);

    p.ox += hdx; p.oy += hdy;
    // two curved horns sweeping back from the top of the head
    const h1 = [[39.6, 8.8], [39.4, 5.8], [37.6, 3.8], [35.0, 3.2]].map(([x, y]) => [x, y + by]);
    thickCurve(p, h1, 2.8, hornDark);
    thickCurve(p, h1, 2.0, horn);
    thickCurve(p, h1.slice(0, 3), 0.8, hornHi);
    const h2 = [[41.6, 8.6], [41.8, 5.6], [40.4, 3.4], [38.0, 2.4]].map(([x, y]) => [x, y + by]);
    thickCurve(p, h2, 2.6, hornDark);
    thickCurve(p, h2, 1.8, horn);
    thickCurve(p, h2.slice(0, 3), 0.7, hornHi);
    // flat leaf ears sticking out sideways behind the head
    const ear1 = [[37.6, 9.8 + by], [35.2, 10.2 + by], [32.2, 12.0 + by]];
    thickCurve(p, ear1, 3.8, coatShade);
    thickCurve(p, ear1, 2.8, coat);
    thickCurve(p, [[36.8, 10.2 + by], [34.8, 10.6 + by], [33.2, 11.6 + by]], 1.2, earIn);
    const ear2 = [[41.2, 9.4 + by], [43.4, 9.8 + by], [45.8, 11.4 + by]];
    thickCurve(p, ear2, 3.2, coatShade);
    thickCurve(p, ear2, 2.2, coat);
    thickCurve(p, [[42.0, 9.8 + by], [43.6, 10.2 + by], [44.8, 11.0 + by]], 0.9, earIn);

    // head: broad cheek, slimmer nose bridge, pale muzzle
    const hm = p.unionMask([
      [38.6, 12.8 + by, 5.2, 5.2],
      [41.8, 14.6 + by, 3.8, 3.2],
      [35.2, 13.4 + by, 2.2, 3.4],
      [39.2, 16.4 + by, 4.0, 3.2],
    ]);
    p.paintMask(hm, (x, y) => {
      const yy = y - by;
      if (yy >= 16.6) return C(faceShade);
      if (yy <= 10.2 && x >= 37 && x <= 43) return C(coatLight);
      if (x >= 42.6) return C(muzzle);
      return C(face);
    });
    e(39.4, 11.0 + by, 2.6, 2.4, coatLight, hm);
    e(35.6, 14.2 + by, 2.0, 2.4, coatLight, hm);
    const mm = p.ellipseMask(44.0, 16.2 + by, 2.8, 2.4);
    e(44.0, 16.2 + by, 2.8, 2.4, muzzle);
    e(44.0, 17.6 + by, 2.2, 1.1, faceShade, mm);
    s(45.4, 15.4 + by, nose);
    s(45.4, 16.0 + by, noseDark);
    s(44.6, 17.6 + by, noseDark);
    s(43.8, 17.8 + by, noseDark);
    s(42.9, 17.4 + by, faceShade);
    // white forelock between the horns
    e(38.0, 8.5 + by, 2.4, 1.7, coatLight);
    e(40.4, 8.0 + by, 2.6, 1.8, coatLight);
    s(38.8, 8.0 + by, "#ffffff");
    s(41.2, 7.6 + by, "#ffffff");
    e(42.6, 9.1 + by, 1.6, 1.4, coat);

    // friendly eye with a pale glint and a horizontal goat pupil
    if (A.blink) {
      r(41.2, 12.5 + by, 2, 1, eyeC);
    } else {
      r(41.2, 11.6 + by, 2, 2, eyeC);
      s(41.2, 11.0 + by, "#ffffff");
      s(42.2, 12.6 + by, "#e8c268");
    }
    s(37.8, 14.6 + by, blush);
    s(38.6, 15.2 + by, blush);

    // beard hanging from the chin (moves with the head)
    e(40.2, 18.8 + by, 2.0, 2.2, beard);
    e(39.8, 20.8 + by, 1.4, 2.2, beard);
    e(39.6, 22.4 + by, 0.9, 1.4, coatShade);
    s(39.2, 21.6 + by, coatShade);
    p.ox -= hdx; p.oy -= hdy;

    // red collar and a little golden bell on the chest
    thickCurve(p, [[32.8, 21.0 + by], [35.2, 22.6 + by], [37.8, 22.2 + by]], 2.2, "#b0493a");
    thickCurve(p, [[33.2, 20.7 + by], [35.2, 22.0 + by], [37.2, 21.7 + by]], 0.8, "#d96a58");
    e(35.6, 24.0 + by, 2.1, 2.1, "#8a6a2c");
    e(35.6, 24.0 + by, 1.7, 1.7, bell);
    s(35.0, 23.4 + by, "#fff0b0");
    s(35.6, 25.8 + by, "#6b4f1c");
    s(35.6, 26.6 + by, "#6b4f1c");
  }, C("#3a2b20"), pose);
}

/* ============================================================
   11. Pferd – schwarzes Pferd mit glänzendem Fell, wallender
       Mähne und weichem Schweif. Schnellster Läufer im Hof.
   ============================================================ */
function horse(pose) {
  return make(74, 52, ({ p, e, r, l, s, A }) => {
    const by = A.bob;
    const coat = "#33333f", coatLight = "#4d4d63", sheen = "#62627a", coatShade = "#24242e", coatDeep = "#18181f";
    const mane = "#17171f", maneLight = "#44445a";
    const muzzleC = "#42424f", muzzleShade = "#30303b";
    const eyeC = "#0f0e14", hoof = "#1c1b22", hoofFar = "#151419";

    // tail: long, soft and flowing
    const tb = [[14.4, 23.8], [10.6, 25.4], [7.8, 29.8], [7.0, 35.4], [8.2, 40.2]];
    const tp = tb.map(([x, y], i, arr) => [x + A.sway * 1.3 * (i / (arr.length - 1)), y + by]);
    thickCurve(p, tp, 5.4, mane);
    thickCurve(p, tp.slice(1, 4).map(([x, y]) => [x + 1.2, y - 0.3]), 1.5, maneLight);
    thickCurve(p, tp.slice(0, 3).map(([x, y]) => [x + 1.6, y + 0.8]), 1.1, coatLight);
    const tt = tp[tp.length - 1];
    e(tt[0] + 0.2, tt[1] + 1.4, 2.3, 2.5, mane);
    e(tt[0] - 0.4, tt[1] + 0.6, 1.0, 1.2, maneLight);

    // legs (long, straight, equal length)
    leg(p, 15.8, 33 + by, 15.8, 45, { w: 4, col: coatShade, hoof: hoofFar, hoofH: 2, dx: A.a, lift: A.liftA });
    leg(p, 33.8, 33 + by, 33.8, 45, { w: 4, col: coatShade, hoof: hoofFar, hoofH: 2, dx: A.b, lift: A.liftB });
    leg(p, 19.6, 33 + by, 19.6, 46, { w: 4, col: coat, hl: coatLight, hoof, hoofH: 2, dx: A.b, lift: A.liftB });
    leg(p, 37.6, 33 + by, 37.6, 46, { w: 4, col: coat, hl: coatLight, hoof, hoofH: 2, dx: A.a, lift: A.liftA });

    // body
    const bm = p.ellipseMask(29, 27 + by, 16.4, 9.0);
    e(29, 27 + by, 16.4, 9.0, coat);
    e(29, 33.4 + by, 14.0, 4.4, coatShade, bm);
    e(25.6, 22.4 + by, 9.6, 2.4, coatLight, bm);
    e(21.4, 24.0 + by, 4.6, 2.2, sheen, bm);
    e(35.6, 25.4 + by, 4.0, 2.4, coatLight, bm);
    e(18.0, 30.6 + by, 4.2, 2.2, coatDeep, bm);

    // neck: bends with the head as it dips
    const hdx = A.hx || 0, hdy = A.hy || 0;
    const neck = [[41.4, 25.2 + by], [45.6 + hdx * 0.3, 19.6 + by + hdy * 0.3], [49.2 + hdx * 0.65, 15.0 + by + hdy * 0.65], [51.4 + hdx * 0.9, 12.2 + by + hdy * 0.9]];
    thickCurve(p, neck, 9.0, coat);
    thickCurve(p, neck.map(([x, y]) => [x - 1.5, y - 0.9]), 2.0, coatLight);
    thickCurve(p, neck.slice(0, 3).map(([x, y]) => [x + 1.8, y + 1.4]), 2.0, coatShade);

    // flowing mane along the top of the neck
    const manePts = [[39.8, 20.4], [42.2, 15.6], [45.8, 10.2], [50.2, 6.6]];
    const mp = manePts.map(([x, y], i, arr) => [x + A.sway * 0.5 + hdx * 0.75 * (i / (arr.length - 1)), y + by + hdy * 0.75 * (i / (arr.length - 1))]);
    thickCurve(p, mp, 3.8, mane);
    thickCurve(p, mp.map(([x, y]) => [x + 0.6, y - 1.1]), 1.2, maneLight);
    thickCurve(p, [[42.4 + hdx * 0.2, 15.4 + by + hdy * 0.2], [40.6 + hdx * 0.15, 17.6 + by + hdy * 0.15], [39.8, 20.2 + by]], 2.0, mane);
    thickCurve(p, [[45.6 + hdx * 0.55, 10.8 + by + hdy * 0.55], [43.8 + hdx * 0.3, 13.0 + by + hdy * 0.3], [43.0 + hdx * 0.2, 15.4 + by + hdy * 0.2]], 1.8, mane);

    p.ox += hdx; p.oy += hdy;
    // ears behind the head
    roundedEar(p, 52.0, 3.2 + by, 53.2, 8.6 + by, 2.0, coat, "#5a4a5c");
    roundedEar(p, 57.6, 3.4 + by, 56.6, 9.0 + by, 2.0, coat, "#5a4a5c");

    // head + long horse face
    const hm = p.ellipseMask(55.6, 12.4 + by, 5.6, 5.0);
    e(55.6, 12.4 + by, 5.6, 5.0, coat);
    e(54.4, 9.6 + by, 3.0, 1.4, coatLight, hm);
    e(55.0, 15.6 + by, 4.2, 2.6, coatShade, hm);
    const fm = p.ellipseMask(59.6, 15.6 + by, 4.2, 3.9);
    e(59.6, 15.6 + by, 4.2, 3.9, coat);
    e(59.2, 13.4 + by, 2.6, 1.3, coatLight, fm);
    e(61.8, 17.6 + by, 2.6, 2.2, muzzleC, fm);
    e(62.4, 19.0 + by, 1.8, 1.0, muzzleShade, fm);
    s(63.6, 17.2 + by, eyeC);
    s(63.2, 16.2 + by, sheen);
    s(61.2, 19.6 + by, eyeC);

    // forelock
    thickCurve(p, [[52.6, 7.8 + by], [55.4, 7.0 + by], [57.6, 8.8 + by]], 2.6, mane);
    s(55.0, 7.0 + by, maneLight);

    // eye: dark with a bright glint and a soft lower lid
    if (A.blink) {
      r(56.0, 12.8 + by, 2, 1, "#7d7d98");
    } else {
      r(56.0, 11.8 + by, 2, 3, eyeC);
      s(56.0, 11.8 + by, "#ffffff");
      s(57.0, 13.8 + by, "#6d6d88");
    }
    s(55.4, 11.0 + by, sheen);
    p.ox -= hdx; p.oy -= hdy;
  }, C("#14131a"), pose);
}

/* ============================================================
   12. Tiger – legendäres Tier. Orangefarbenes Fell mit schwarzen
   Streifen, weißem Bauch und weißer Schnauze, langer Ringelschwanz.
   ============================================================ */
function tiger(pose) {
  return make(68, 46, ({ p, e, r, l, s, A, after }) => {
    const by = A.bob;
    // Runde 15: Tigermerkmale statt Katzengesicht – langer tiefer Körper, massive Schulter,
    // runder Kopf mit kurzer Schnauze, runde Ohren mit hellem Fleck, weiße Backenbart-Beule,
    // dicker geringelter Schwanz mit schwarzer Spitze und keilförmige Streifen (keine 1-px-Striche).
    const hi = "#ffbe55", light = "#f59a3c", coat = "#e57a24", coatShade = "#c25b20";
    const farCoat = "#b5521f", farShade = "#96421c";
    const cream = "#fff1d0", creamMid = "#f4e0bc", creamShade = "#d9bc90";
    const dark = "#2b1a16", darkSoft = "#41251b";
    const pink = "#d9766f", pinkHi = "#f2a49c", eyeC = "#231510", amber = "#ffd24a";

    // ---------- tail: thick, ringed, black tip, sweeping up behind the rump ----------
    const tb = [[13.4, 20.8], [9.6, 24.2], [5.6, 23.6], [3.1, 19.6], [2.9, 14.2], [5.2, 9.4], [8.6, 6.4]];
    const tp = tb.map(([x, y], i, arr) => [x + A.sway * 1.7 * (i / (arr.length - 1)), y + by]);
    const cs = curvePoints(tp, 8);
    const N = cs.length;
    const ringAt = (f) => (f > 0.155 && f < 0.205) || (f > 0.30 && f < 0.35) || (f > 0.445 && f < 0.495) || (f > 0.59 && f < 0.64) || (f > 0.735 && f < 0.785) || f > 0.875;
    for (let i = 0; i < N; i++) {
      const f = i / (N - 1);
      const rr = 2.2 - 0.55 * f;
      p.ellipse(cs[i][0], cs[i][1], rr, rr, C(ringAt(f) ? dark : coat));
    }
    // light along the upper (outer) side of the tail, skipping the rings
    for (let i = 0; i < N; i++) {
      const f = i / (N - 1);
      if (ringAt(f) || f < 0.07) continue;
      const [cx, cy] = cs[i];
      p.ellipse(cx - 0.8, cy - 1.0, 0.9, 0.9, C(f < 0.42 ? light : coatShade));
    }

    // ---------- legs ----------
    const drawFront = (x, dx, lift, o) => {
      const yTop = 26 + by, yBot = 44 - lift;
      const thick = o.thick ? 1 : 0;
      for (let y = yTop; y <= yBot; y++) {
        const t = (y - yTop) / Math.max(1, yBot - yTop);
        const sw = dx * Math.min(1, Math.max(0, (y - yTop - 3) / 10));
        const cx = x + sw;
        const ww = (t < 0.48 ? 5 : 4) + (o.thick ? 1 : 0);
        const paw = y >= yBot - (o.thick ? 2 : 1);
        const left = Math.round(cx - (ww - 1) / 2) - (paw ? thick : 0) + (paw ? 1 : 0) - (paw && thick ? 1 : 0);
        const pw = ww + (paw ? (o.thick ? 3 : 1) : 0);
        p.rect(left, y, pw, 1, C(paw ? o.paw : o.col));
        if (paw && o.toe) {
          p.set(left + pw - 1, y, C(o.toe)); // helle Zehen vorn, runde dicke Pfote
          if (o.thick) p.set(left + pw - 2, y, C(o.toe));
        }
        if (o.hl && !paw && t > 0.3 && y < yBot - 4) p.set(left, y, C(o.hl));
      }
      if (o.band != null) {
        const yy = Math.round(yTop + (yBot - yTop) * o.band);
        const sw = dx * Math.min(1, Math.max(0, (yy - yTop - 3) / 10));
        const ww = ((yy - yTop) / Math.max(1, yBot - yTop) < 0.48 ? 5 : 4) + (o.thick ? 1 : 0);
        p.rect(Math.round(x + sw - (ww - 1) / 2 - 0.4), yy, 3, 1, C(dark));
      }
    };
    const drawHind = (x, dx, lift, o) => {
      // Runde 24: kräftige Keule, Hinterpfote weiter hinten und deutlich dicker
      const trx = o.thick ? 7.4 : 6.2, try_ = o.thick ? 7.0 : 6.0;
      e(x - 0.8, 26.8 + by, trx, try_, o.thigh);
      if (o.thighHl) e(x - 3.0, 24.8 + by, trx * 0.46, 3.4, o.thighHl);
      const yTop = 27 + by, yBot = 44 - lift;
      const thick = o.thick ? 1 : 0;
      // the hock bends back, the paw plants itself firmly further behind the rump
      const bendAt = (t) => (t < 0.42 ? -Math.sin((t / 0.42) * Math.PI * 0.5) * 2.4 : -2.4 + Math.sin(((t - 0.42) / 0.58) * Math.PI * 0.5) * 3.0);
      for (let y = yTop; y <= yBot; y++) {
        const t = (y - yTop) / Math.max(1, yBot - yTop);
        const sw = dx * Math.min(1, Math.max(0, (y - yTop - 4) / 10));
        const cx = x + sw + bendAt(t);
        const ww = (t < 0.36 ? 5 : 4) + (o.thick ? 1 : 0);
        const paw = y >= yBot - (o.thick ? 2 : 1);
        const left = Math.round(cx - (ww - 1) / 2) - (paw ? thick : 0);
        const pw = ww + (paw ? (o.thick ? 3 : 1) : 0);
        p.rect(left, y, pw, 1, C(paw ? o.paw : o.col));
        if (paw && o.toe) {
          p.set(left + pw - 1, y, C(o.toe));
          if (o.thick) p.set(left + pw - 2, y, C(o.toe));
        }
        if (o.hl && !paw && t > 0.52 && y < yBot - 3) p.set(left, y, C(o.hl));
      }
      for (const f of o.bands || []) {
        const yy = Math.round(yTop + (yBot - yTop) * f);
        const sw = dx * Math.min(1, Math.max(0, (yy - yTop - 4) / 10));
        p.rect(Math.round(x + sw + bendAt(f) - 1.8), yy, 3, 1, C(dark));
      }
    };

    // far legs first: one step darker and a little narrower
    drawHind(19.4, A.a, A.liftA, { thigh: farShade, col: farShade, paw: farShade });
    drawFront(36.0, A.b, A.liftB, { col: farCoat, paw: farCoat });
    // near legs: orange with small pale toe tips, thick mighty paws, hind paw further back
    drawHind(12.8, A.a, A.liftA, { thigh: coatShade, thighHl: light, col: coatShade, hl: light, paw: coat, toe: creamMid, bands: [0.56, 0.74], thick: true });
    drawFront(40.8, A.b, A.liftB, { col: coat, hl: light, paw: coat, toe: creamMid, band: 0.42, thick: true });

    // ---------- body: deep chest, level back, rump slightly lower, cream belly ----------
    const bodyMask = p.unionMask([
      [37.4, 23.0 + by, 8.4, 9.2], // chest / shoulder
      [27.4, 24.0 + by, 11.0, 8.4], // barrel
      [16.9, 23.4 + by, 7.8, 8.0], // rump
      [42.8, 21.0 + by, 6.2, 7.6], // neck base
      [45.8, 18.8 + by, 5.2, 6.4], // neck
    ]);
    // 8 body stripes: shoulder, ribs and haunch; different lengths, some with a hook at the tip
    const stripes = [
      { x0: 46.2, y0: 15.8, x1: 44.6, y1: 24.0, w: 1.45, hook: 0 },
      { x0: 42.1, y0: 15.0, x1: 40.9, y1: 26.6, w: 1.6, hook: -0.8 },
      { x0: 37.0, y0: 15.7, x1: 37.8, y1: 27.8, w: 1.45, hook: 1.0 },
      { x0: 32.4, y0: 15.9, x1: 33.0, y1: 22.4, w: 1.2, hook: 0 },
      { x0: 27.4, y0: 15.9, x1: 28.6, y1: 28.4, w: 1.65, hook: 1.2 },
      { x0: 22.8, y0: 15.9, x1: 23.4, y1: 23.2, w: 1.2, hook: 0 },
      { x0: 17.6, y0: 16.1, x1: 16.4, y1: 26.8, w: 1.55, hook: -1.0 },
      { x0: 12.6, y0: 17.6, x1: 11.6, y1: 23.8, w: 1.25, hook: 0 },
    ];
    p.paintMask(bodyMask, (x, y) => {
      const yy = y - by;
      // white underside: a 3 px belly band, rising into the chest bib at the front
      const belly = x >= 41 ? 27.6 - Math.max(0, x - 41) * 0.9 : 29.0 - Math.max(0, 16 - x) * 0.2;
      if (yy >= belly) {
        if (x >= 50 || yy >= belly + 2.8) return C(creamShade);
        if (x >= 38 && x < 49 && yy <= belly + 1.1) return C(cream);
        return C(creamMid);
      }
      for (const st of stripes) {
        if (yy < st.y0 || yy > st.y1) continue;
        const t = (yy - st.y0) / (st.y1 - st.y0);
        const cx = st.x0 + (st.x1 - st.x0) * t + (t > 0.78 ? st.hook * ((t - 0.78) / 0.22) : 0);
        const hw = st.w * (1 - 0.52 * t);
        if (Math.abs(x - cx) <= hw) return C(dark);
      }
      if (yy >= belly - 1.8) return C(coatShade);
      if (yy <= 17.6 && x >= 17 && x <= 44) return C(hi);
      if (yy <= 20.2) return C(light);
      return C(coat);
    });

    // ---------- neck connector: follows the head when it dips ----------
    const hdx = A.hx || 0, hdy = A.hy || 0;
    if (hdy > 0.5 || hdx > 0.5) {
      thickCurve(p, [[43.6, 25.6 + by], [46.4 + hdx * 0.45, 23.8 + by + hdy * 0.45], [48.6 + hdx * 0.8, 22.0 + by + hdy * 0.8]], 9.0, coat);
      thickCurve(p, [[45.0, 28.6 + by], [47.4 + hdx * 0.45, 26.6 + by + hdy * 0.45], [49.6 + hdx * 0.8, 24.6 + by + hdy * 0.8]], 2.4, creamMid);
      thickCurve(p, [[44.2, 23.0 + by], [46.6 + hdx * 0.45, 22.2 + by + hdy * 0.45], [48.8 + hdx * 0.8, 20.6 + by + hdy * 0.8]], 1.4, light);
    }
    p.ox += hdx; p.oy += hdy;

    // ---------- head (Runde 24: breiteres Tigergesicht wie eine Tigerdame) ----------
    const hx = 51.2, hy = 18.2 + by;
    // ears: round, dark with a pale central spot (not cat triangles), set a bit wider
    e(46.6, 9.8 + by, 3.0, 3.1, dark);
    e(46.9, 10.2 + by, 1.5, 1.5, creamMid);
    e(55.8, 9.4 + by, 2.6, 2.8, darkSoft);
    e(55.9, 9.7 + by, 1.1, 1.2, creamShade);

    const headMask = p.unionMask([
      [hx, hy, 7.8, 6.2],
      [hx - 4.4, hy + 1.4, 5.0, 4.2],
      [hx + 4.6, hy + 2.7, 4.4, 3.6],
      [hx - 1.0, hy - 3.7, 6.0, 3.0],
    ]);
    p.paintMask(headMask, (x, y) => {
      const yy = y - by;
      if (yy <= 13.8) return C(hi);
      if (yy <= 16.2) return C(light);
      if (x < 46.8 && yy > 20.5) return C(coatShade);
      if (yy >= 23.2) return C(creamMid);
      return C(coat);
    });
    // white muzzle, wide-set white brow patches and short forehead bars, all inside the head
    for (let y = 8; y <= 29; y++) {
      for (let x = 38; x <= 63; x++) {
        if (!p.maskHas(headMask, x, y)) continue;
        const yy = y - by;
        const mx = (x - (hx + 5.0)) / 4.3, my = (yy - (hy + 3.4)) / 2.8;
        if (mx * mx + my * my <= 1) {
          s(x, y, mx + my < -0.55 ? cream : mx + my > 0.55 ? creamShade : creamMid);
          continue;
        }
        const bx = (x - (hx - 1.0)) / 1.9, byy = (yy - (hy - 2.7)) / 0.75;
        const bx2 = (x - (hx + 4.4)) / 1.7, byy2 = (yy - (hy - 2.8)) / 0.7;
        if (bx * bx + byy * byy <= 1 || bx2 * bx2 + byy2 * byy2 <= 1) s(x, y, cream);
      }
    }
    const headStripe = (xTop, yTop, len, drift, w) => {
      for (let k = 0; k < len; k++) {
        const ww = k < len * 0.5 ? w : Math.max(1, w - 1);
        for (let dx = 0; dx < ww; dx++) {
          const px = Math.round(hx + xTop + drift * k + dx), py = Math.round(hy + yTop + k);
          if (p.maskHas(headMask, px, py)) s(px, py, dark);
        }
      }
    };
    headStripe(-6.4, -6.2, 3, 0.3, 2);
    headStripe(-2.8, -6.5, 3, 0.0, 2);
    headStripe(1.2, -6.3, 3, -0.2, 2);
    // dark cheek mark running back from the eye
    for (const [dx, dy, col] of [[-1.7, 1.4, dark], [-2.5, 1.0, dark], [-3.3, 0.8, dark], [-4.1, 0.9, dark], [-2.1, 3.4, dark], [-2.9, 3.2, dark], [-3.7, 3.3, dark]]) {
      const px = Math.round(hx + dx), py = Math.round(hy + dy + by);
      if (p.maskHas(headMask, px, py)) s(px, py, col);
    }
    // broad white cheek ruff sweeping back from the jaw, crossed by dark bars (Tigress cheeks)
    e(hx - 6.2, hy + 2.4 + by, 3.2, 2.8, cream);
    e(hx - 7.1, hy + 4.4 + by, 2.7, 2.3, creamMid);
    e(hx - 5.0, hy + 5.6 + by, 3.3, 2.2, creamMid);
    e(hx - 4.2, hy + 6.4 + by, 2.8, 1.6, creamShade);
    // right cheek fluff under the ear, gives the face a wide, strong jaw
    e(hx + 7.3, hy + 4.8 + by, 2.4, 2.1, creamMid);
    e(hx + 6.4, hy + 6.2 + by, 2.6, 1.7, creamShade);
    for (const [ax, ay] of [[-8.6, 2.7], [-7.6, 2.6], [-6.6, 2.4], [-8.3, 5.0], [-7.3, 4.8], [-6.3, 4.6], [7.8, 4.8], [7.0, 5.0]]) {
      const px = Math.round(hx + ax), py = Math.round(hy + ay + by);
      if (p.maskHas(headMask, px, py) || ax < -5) s(px, py, dark);
    }
    // eyes: wider set, dark block with one amber pixel, fierce and tiger-like
    if (A.blink) {
      r(Math.round(hx - 1.2), Math.round(hy - 1.0), 2, 1, eyeC);
      r(Math.round(hx + 4.2), Math.round(hy - 1.0), 2, 1, eyeC);
    } else {
      // 2×2 dark eye with one amber pixel at the front (looking ahead), not a big white glint
      r(Math.round(hx - 1.2), Math.round(hy - 1.9), 2, 2, eyeC);
      s(Math.round(hx - 0.2), Math.round(hy - 1.9), amber);
      r(Math.round(hx + 4.2), Math.round(hy - 1.9), 2, 2, eyeC);
      s(Math.round(hx + 5.2), Math.round(hy - 1.9), amber);
    }
    // nose pad and short mouth line
    r(Math.round(hx + 6.2), Math.round(hy + 1.5), 2, 2, pink);
    s(Math.round(hx + 6.2), Math.round(hy + 1.5), pinkHi);
    s(Math.round(hx + 6.4), Math.round(hy + 4.6), dark);
    s(Math.round(hx + 5.5), Math.round(hy + 5.0), dark);
    s(Math.round(hx + 4.6), Math.round(hy + 5.1), darkSoft);
    p.ox -= hdx; p.oy -= hdy;

    // whiskers after the outline so they stay fine (follow the head offset)
    after(({ l: L }) => {
      L(hx + 7.4 + hdx, hy + 3.7 + by + hdy, 62.6 + hdx, hy + 3.0 + by + hdy, "#fff3dc", 1);
      L(hx + 7.4 + hdx, hy + 4.4 + by + hdy, 62.6 + hdx, hy + 5.0 + by + hdy, "#fff3dc", 1);
      L(hx - 8.2 + hdx, hy + 5.8 + by + hdy, 41.4 + hdx, hy + 6.3 + by + hdy, "#fff3dc", 1);
    });
  }, C("#2a1c12"), pose);
}

/* ============================================================
   13. Fuchs – schlanker Waldjäger mit buschigem Ringelschwanz.
   ============================================================ */
function fox(pose) {
  return make(52, 40, ({ p, e, r, l, s, A, after }) => {
    const by = A.bob;
    const coat = "#e07b34", light = "#f39a4c", hi = "#ffbe74", shade = "#bf5f28", deep = "#9c4a22";
    const cream = "#fff1d8", creamShade = "#e3c9a4", dark = "#3a251c", darkSoft = "#56382a";
    const eyeC = "#2b1a13", amber = "#ffc24a";

    // bushy tail: sweeps up behind the rump, white tip, sways with the walk
    const tb = [[11.6, 22.4], [7.8, 24.2], [4.5, 22.0], [3.2, 17.6], [4.8, 13.2], [8.0, 10.4]];
    const tp = tb.map(([x, y], i, arr) => [x + A.sway * 1.3 * (i / (arr.length - 1)), y + by]);
    const cs = curvePoints(tp, 8);
    const N = cs.length;
    for (let i = 0; i < N; i++) {
      const f = i / (N - 1);
      const rr = 2.5 + Math.sin(Math.min(1, f * 1.2) * Math.PI) * 1.7 - (f > 0.72 ? (f - 0.72) * 2.4 : 0);
      p.ellipse(cs[i][0], cs[i][1], rr, rr, C(f > 0.72 ? cream : coat));
    }
    for (let i = 0; i < N; i++) {
      const f = i / (N - 1);
      const [cx, cy] = cs[i];
      if (f > 0.72) {
        if (f < 0.88) p.ellipse(cx + 0.5, cy + 1.0, 1.1, 1.0, C(creamShade));
        if (f > 0.8) p.ellipse(cx - 0.5, cy - 0.8, 0.9, 0.8, C("#ffffff"));
        continue;
      }
      if (f > 0.08) p.ellipse(cx + 0.4, cy + 1.4, 1.2, 1.0, C(shade));
      if (f > 0.06 && f < 0.62) p.ellipse(cx - 0.7, cy - 1.0, 0.9, 0.8, C(f < 0.34 ? hi : light));
    }

    // far legs: darker, a little set back
    leg(p, 13.2, 26 + by, 13.2, 34, { w: 3, col: deep, hoof: dark, hoofH: 2, dx: A.a, lift: A.liftA });
    leg(p, 25.6, 26 + by, 25.6, 34, { w: 3, col: deep, hoof: dark, hoofH: 2, dx: A.b, lift: A.liftB });

    // body: slim, deep chest, bright flank
    const bm = p.ellipseMask(21.4, 22.6 + by, 11.8, 7.4);
    e(21.4, 22.6 + by, 11.8, 7.4, coat);
    e(21.4, 26.6 + by, 10.6, 4.2, shade, bm);
    e(19.4, 17.8 + by, 8.0, 2.6, light, bm);
    e(15.8, 19.2 + by, 4.4, 2.1, hi, bm);
    // pale throat bib between chest and chin
    e(29.2, 24.2 + by, 4.4, 5.2, cream, bm);
    e(30.6, 26.6 + by, 3.0, 2.6, creamShade, bm);

    // near legs: orange with dark socks
    leg(p, 16.4, 26.5 + by, 16.4, 35, { w: 3, col: coat, hl: light, hoof: dark, hoofH: 2, dx: A.b, lift: A.liftB });
    leg(p, 28.4, 26.2 + by, 28.4, 35, { w: 3, col: coat, hl: light, hoof: dark, hoofH: 2, dx: A.a, lift: A.liftA });

    // neck connector follows the head when it dips
    const hx = A.hx || 0, hy = A.hy || 0;
    if (hy > 0.5 || hx > 0.5) {
      thickCurve(p, [[28.0, 21.8 + by], [30.8 + hx * 0.45, 22.0 + by + hy * 0.45], [33.0 + hx * 0.8, 19.4 + by + hy * 0.8]], 8.4, coat);
      e(31.8 + hx * 0.45, 23.4 + by + hy * 0.45, 3.0, 2.2, cream);
    }
    p.ox += hx; p.oy += hy;

    // ears: tall and pointed, dark tips, cream inside
    earTri(p, 35.2, 3.0 + by, 11.4 + by, 3.2, 0.9, coat, cream);
    earTri(p, 42.0, 2.4 + by, 11.2 + by, 3.2, 0.6, light, cream);
    for (const [ex, ey, col] of [[35.6, 3.0, dark], [35.9, 4.0, dark], [36.2, 5.0, dark], [42.4, 2.4, dark], [42.7, 3.4, dark], [43.0, 4.4, dark], [35.2, 6.0, darkSoft], [42.2, 5.6, darkSoft]]) s(ex, ey + by, col);

    // head: broad cheeks, white muzzle, dark nose
    const hm = p.ellipseMask(38.4, 14.8 + by, 6.9, 5.9);
    e(38.4, 14.8 + by, 6.9, 5.9, coat);
    e(38.8, 11.6 + by, 5.2, 2.2, light, hm);
    e(36.2, 12.0 + by, 3.0, 1.7, hi, hm);
    e(38.0, 19.2 + by, 6.2, 2.0, shade, hm);
    // white cheek ruff
    e(33.6, 17.6 + by, 3.0, 2.8, cream, hm);
    e(32.8, 19.8 + by, 2.5, 1.8, cream);
    e(32.4, 21.2 + by, 1.8, 1.3, creamShade);
    e(43.4, 17.4 + by, 3.4, 3.0, cream);
    // muzzle
    const mm = p.ellipseMask(44.6, 18.0 + by, 4.2, 3.0);
    e(44.6, 18.0 + by, 4.2, 3.0, cream);
    e(44.8, 20.2 + by, 3.6, 1.3, creamShade, mm);
    // nose pad and smile
    r(46.8, 15.6 + by, 3, 2, dark);
    s(47.0, 15.6 + by, "#6b5142");
    s(45.8, 19.0 + by, dark); s(46.8, 19.6 + by, darkSoft); s(45.0, 19.6 + by, darkSoft);
    // eyes: dark with an amber pixel, alert and clever
    if (A.blink) {
      r(35.6, 13.8 + by, 2, 1, eyeC);
      r(41.6, 13.6 + by, 2, 1, eyeC);
    } else {
      r(35.6, 12.8 + by, 2, 2, eyeC); s(36.6, 12.8 + by, amber);
      r(41.6, 12.6 + by, 2, 2, eyeC); s(42.6, 12.6 + by, amber);
    }
    // soft blush on the cheeks
    s(34.4, 16.4 + by, "#f6a98a"); s(34.4, 17.0 + by, "#f6a98a");
    p.ox -= hx; p.oy -= hy;

    // fine whiskers after the outline
    after(({ l: L }) => {
      L(45.2 + hx, 18.2 + by + hy, 50.2 + hx, 17.2 + by + hy, "#fff6e6", 1);
      L(45.2 + hx, 19.2 + by + hy, 50.0 + hx, 20.2 + by + hy, "#fff6e6", 1);
    });
  }, C("#2a1c12"), pose);
}

/* ============================================================
   14. Wolf – grauer Rudeljäger mit buschigem Schweif und hellem Brustkragen.
   ============================================================ */
function wolf(pose) {
  return make(64, 46, ({ p, e, r, l, s, A }) => {
    const by = A.bob;
    const coat = "#7c8598", light = "#a3acbd", hi = "#c2cad8", shade = "#5d667a", deep = "#4a5266";
    const cream = "#ece7d8", creamShade = "#cfc7b2", dark = "#2f3545", darkSoft = "#454c5e";
    const eyeC = "#1f232e", amber = "#f5b742", pink = "#d98f8f";

    // bushy tail hanging low behind the rump, dark tip
    const tb = [[13.6, 24.2], [9.6, 25.4], [6.6, 27.8], [5.2, 30.8], [6.0, 33.6]];
    const tp = tb.map(([x, y], i, arr) => [x + A.sway * 1.5 * (i / (arr.length - 1)), y + by]);
    const cs = curvePoints(tp, 8);
    const N = cs.length;
    for (let i = 0; i < N; i++) {
      const f = i / (N - 1);
      const rr = 3.6 - 0.8 * f + Math.sin(Math.min(1, f * 1.5) * Math.PI) * 0.9;
      p.ellipse(cs[i][0], cs[i][1], rr, rr, C(f > 0.8 ? dark : coat));
    }
    for (let i = 0; i < N; i++) {
      const f = i / (N - 1);
      const [cx, cy] = cs[i];
      if (f > 0.8) continue;
      if (f > 0.06) p.ellipse(cx + 1.0, cy + 0.6, 1.2, 1.4, C(shade));
      if (f > 0.08 && f < 0.66) p.ellipse(cx - 0.9, cy - 1.1, 0.9, 0.9, C(f < 0.36 ? light : coat));
    }

    // far legs
    leg(p, 16.2, 28 + by, 16.2, 41, { w: 4, col: deep, hoof: creamShade, hoofH: 2, dx: A.a, lift: A.liftA });
    leg(p, 36.8, 28 + by, 36.8, 41, { w: 4, col: deep, hoof: creamShade, hoofH: 2, dx: A.b, lift: A.liftB });

    // body: broad chest, grey saddle, lighter flank
    const bm = p.ellipseMask(27.5, 24.2 + by, 15.4, 9.0);
    e(27.5, 24.2 + by, 15.4, 9.0, coat);
    e(27.5, 29.4 + by, 14.2, 4.6, shade, bm);
    e(26.0, 18.2 + by, 11.8, 3.0, shade, bm);
    e(24.6, 17.4 + by, 8.0, 1.8, darkSoft, bm);
    e(20.6, 20.4 + by, 6.4, 2.6, light, bm);
    // pale chest ruff with fur tips
    e(40.2, 26.8 + by, 5.2, 5.6, cream);
    e(42.6, 29.8 + by, 2.6, 2.6, cream);
    e(38.6, 31.2 + by, 2.8, 2.2, creamShade);
    e(43.4, 26.8 + by, 2.0, 2.8, "#f6f2e6");

    // near legs with light socks
    leg(p, 20.4, 28.5 + by, 20.4, 42, { w: 4, col: coat, hl: light, hoof: cream, hoofH: 2, dx: A.b, lift: A.liftB });
    leg(p, 41.0, 28.5 + by, 41.0, 42, { w: 4, col: coat, hl: light, hoof: cream, hoofH: 2, dx: A.a, lift: A.liftA });

    // neck connector
    const hx = A.hx || 0, hy = A.hy || 0;
    if (hy > 0.5 || hx > 0.5) {
      thickCurve(p, [[38.6, 20.6 + by], [41.6 + hx * 0.45, 20.4 + by + hy * 0.45], [43.6 + hx * 0.8, 17.8 + by + hy * 0.8]], 11.0, coat);
      e(41.4 + hx * 0.45, 24.2 + by + hy * 0.45, 4.2, 3.0, cream);
    }
    p.ox += hx; p.oy += hy;

    // ears: pointed, wide at the base, dark inside
    earTri(p, 44.0, 4.6 + by, 12.6 + by, 3.9, 0.8, coat, darkSoft);
    earTri(p, 51.2, 4.0 + by, 12.4 + by, 3.8, 0.6, light, darkSoft);
    s(44.6, 5.0 + by, darkSoft); s(51.6, 4.4 + by, darkSoft);

    // head
    const hm = p.ellipseMask(47.6, 15.4 + by, 7.4, 6.3);
    e(47.6, 15.4 + by, 7.4, 6.3, coat);
    e(47.4, 12.0 + by, 5.6, 2.4, light, hm);
    e(45.0, 12.4 + by, 3.2, 1.6, hi, hm);
    e(47.4, 19.6 + by, 6.4, 2.0, shade, hm);
    // cheek ruff and white muzzle
    e(42.8, 18.2 + by, 3.0, 3.0, light);
    e(42.2, 20.6 + by, 2.6, 2.0, cream);
    e(53.6, 17.0 + by, 3.6, 3.2, cream);
    const mm = p.ellipseMask(54.2, 20.0 + by, 4.8, 3.5);
    e(54.2, 20.0 + by, 4.8, 3.5, cream);
    e(54.4, 22.6 + by, 4.0, 1.5, creamShade, mm);
    // nose and firm mouth
    r(57.4, 17.4 + by, 3, 2, dark);
    s(57.6, 17.4 + by, "#5f6678");
    s(56.2, 21.4 + by, dark); s(57.4, 21.8 + by, darkSoft); s(55.2, 22.0 + by, darkSoft);
    // eyes: amber pixel in a dark block, strong brow
    if (A.blink) {
      r(44.8, 14.6 + by, 2, 1, eyeC);
      r(50.8, 14.4 + by, 2, 1, eyeC);
    } else {
      r(44.8, 13.6 + by, 2, 2, eyeC); s(45.8, 13.6 + by, amber);
      r(50.8, 13.4 + by, 2, 2, eyeC); s(51.8, 13.4 + by, amber);
      s(44.6, 12.4 + by, darkSoft); s(45.6, 12.6 + by, darkSoft);
      s(50.8, 12.2 + by, darkSoft); s(51.8, 12.4 + by, darkSoft);
    }
    // small scar on the cheek
    s(49.6, 17.6 + by, "#c2cad8"); s(50.2, 18.4 + by, "#c2cad8");
    p.ox -= hx; p.oy -= hy;
  }, C("#1c2029"), pose);
}

/* ============================================================
   15. Eule – rundes Federknäuel mit Federohren, großen Bernsteinaugen und Schleier.
   ============================================================ */
function owl(pose) {
  return make(42, 40, ({ p, e, r, l, s, A }) => {
    const by = A.bob;
    const brown = "#8c6a47", light = "#b38c5e", hi = "#d4b07e", shade = "#674b32", dark = "#43301f";
    const cream = "#f6e7c6", creamShade = "#dcc498", amber = "#ffc247", amberHi = "#ffe08a", eyeC = "#231810";
    const beak = "#eda23a", beakShade = "#c07a26", talon = "#d9a23e", talonDark = "#a6742a";

    // feet: small talons, step with the walk
    leg(p, 15.8, 33.4 + by, 15.8, 35.6, { w: 3, col: talon, hoof: talonDark, hoofH: 1, footW: 4, dx: A.a, lift: A.liftA });
    leg(p, 23.8, 33.4 + by, 23.8, 35.6, { w: 3, col: talon, hoof: talonDark, hoofH: 1, footW: 4, dx: A.b, lift: A.liftB });

    // tail feathers peeking out behind
    e(8.4, 31.2 + by, 3.0, 3.8, dark);
    e(9.4, 31.8 + by, 1.2, 2.4, shade);

    // body: round egg with brown back and feather rows
    const bm = p.ellipseMask(19.8, 24.4 + by, 10.8, 10.8);
    e(19.8, 24.4 + by, 10.8, 10.8, brown);
    e(19.8, 30.6 + by, 9.8, 4.8, shade, bm);
    e(16.8, 18.8 + by, 7.2, 3.2, light, bm);
    // pale belly with scalloped feather rows
    const belly = p.ellipseMask(22.0, 26.8 + by, 7.0, 6.8);
    const bm2 = p.ellipseMask(22.0, 26.8 + by, 7.0, 6.8);
    p.paintMask(bm2, (x, y) => {
      const yy = y - by;
      if (yy >= 30.4) return C(creamShade);
      return C(cream);
    });
    for (const [fx, fy] of [[17.8, 24.6], [22.0, 24.4], [26.2, 24.6], [15.4, 27.8], [19.8, 27.8], [24.2, 27.8], [28.0, 27.8], [17.4, 31.0], [22.0, 31.0], [26.4, 31.0]]) {
      const px = Math.round(fx), py = Math.round(fy + by);
      if (p.maskHas(bm2, px, py)) s(fx - 1, fy + by, creamShade), s(fx + 1, fy + by, creamShade), s(fx, fy + 1 + by, creamShade);
    }
    // folded wing on the near side with layered feathers
    e(12.8, 25.8 + by, 4.2, 8.4, "#77583b", bm);
    for (const [wx, wy] of [[10.6, 25.0], [12.4, 24.4], [14.4, 25.0], [10.8, 28.2], [12.8, 27.6], [14.8, 28.2], [11.6, 31.2], [13.6, 30.8]]) s(wx, wy + by, light);
    e(11.8, 33.2 + by, 2.2, 1.8, dark, bm);

    // head block follows pose.hx/hy so it dips as one piece
    const hx = A.hx || 0, hy = A.hy || 0;
    p.ox += hx; p.oy += hy;

    // feather tufts (twitch with A.ear)
    const tuft = A.ear ? 1 : 0;
    earTri(p, 12.4, 2.2 + by - tuft, 9.0 + by, 2.8, -0.7, shade, dark);
    earTri(p, 28.0, 2.0 + by - tuft, 9.0 + by, 2.8, 0.7, shade, dark);
    s(11.4, 4.0 + by - tuft, dark); s(28.6, 3.8 + by - tuft, dark);

    // round head
    const hm = p.ellipseMask(20.2, 13.6 + by, 9.2, 8.2);
    e(20.2, 13.6 + by, 9.2, 8.2, brown);
    e(20.2, 8.2 + by, 6.8, 2.4, light, hm);
    e(18.6, 7.8 + by, 3.8, 1.3, hi, hm);
    e(20.2, 19.8 + by, 7.4, 2.4, shade, hm);

    // facial discs: pale heart-shaped veil around the eyes
    e(15.2, 13.8 + by, 5.6, 5.8, creamShade);
    e(25.2, 13.8 + by, 5.6, 5.8, creamShade);
    e(15.2, 14.0 + by, 5.0, 5.2, cream);
    e(25.2, 14.0 + by, 5.0, 5.2, cream);
    e(20.2, 9.6 + by, 4.6, 1.8, brown);
    // brows
    l(12.4, 9.6 + by, 18.2, 11.0 + by, dark, 1);
    l(22.2, 11.0 + by, 28.0, 9.6 + by, dark, 1);
    // big amber eyes
    for (const cx of [15.2, 25.2]) {
      if (A.blink) {
        r(Math.round(cx - 1.6), Math.round(13.8 + by), 3, 1, eyeC);
      } else {
        e(cx, 13.8 + by, 2.7, 2.9, amber);
        e(cx - 0.4, 13.2 + by, 1.5, 1.6, amberHi);
        r(Math.round(cx - 0.8), Math.round(13.2 + by), 2, 2, eyeC);
        s(cx - 0.6, 12.8 + by, "#ffffff");
        s(cx + 1.0, 15.0 + by, beakShade);
      }
    }
    // beak: small hooked wedge between the discs
    r(19, 15.4 + by, 3, 1, beak);
    r(20, 16.4 + by, 2, 1, beak);
    s(20, 17.4 + by, beakShade);
    s(19, 15.4 + by, "#ffd27a");
    p.ox -= hx; p.oy -= hy;
  }, C("#221710"), pose);
}

/* ============================================================
   16. Otter – langer, schlanker Schwimmer mit hellem Bauch und Schnurrhaaren.
   ============================================================ */
function otter(pose) {
  return make(56, 34, ({ p, e, r, l, s, A, after }) => {
    const by = A.bob;
    const coat = "#7a5a40", light = "#987554", hi = "#b5906c", shade = "#5c4330", dark = "#3a2a1e";
    const belly = "#f0dfc2", bellyShade = "#d6bf9d", eyeC = "#2a1c14", pink = "#c98a7a";

    // long tapered tail trailing behind
    const tb = [[10.0, 21.4], [6.6, 23.6], [3.8, 24.2], [1.8, 22.6]];
    const tp = tb.map(([x, y], i, arr) => [x + A.sway * 1.0 * (i / (arr.length - 1)), y + by]);
    const cs = curvePoints(tp, 8);
    const N = cs.length;
    for (let i = 0; i < N; i++) {
      const f = i / (N - 1);
      const rr = 2.9 - 1.5 * f;
      p.ellipse(cs[i][0], cs[i][1], rr, rr, C(f > 0.86 ? dark : coat));
    }
    for (let i = 0; i < N; i++) {
      const f = i / (N - 1);
      if (f > 0.72) continue;
      p.ellipse(cs[i][0] - 0.4, cs[i][1] - 0.9, 0.8, 0.7, C(f < 0.4 ? light : coat));
    }

    // far legs: short and dark
    leg(p, 12.8, 24.5 + by, 12.8, 29, { w: 3, col: shade, hoof: dark, hoofH: 2, dx: A.a, lift: A.liftA });
    leg(p, 30.6, 24.5 + by, 30.6, 29, { w: 3, col: shade, hoof: dark, hoofH: 2, dx: A.b, lift: A.liftB });

    // low, long body: brown back, pale belly
    const bm = p.ellipseMask(22.6, 20.4 + by, 14.8, 7.1);
    e(22.6, 20.4 + by, 14.8, 7.1, coat);
    e(22.6, 25.8 + by, 13.4, 3.6, shade, bm);
    e(20.0, 15.6 + by, 9.4, 2.4, light, bm);
    e(15.8, 16.6 + by, 4.8, 1.8, hi, bm);
    e(24.6, 24.0 + by, 12.0, 4.2, belly, bm);
    e(24.6, 26.6 + by, 10.4, 2.0, bellyShade, bm);
    // throat patch flowing into the chin
    e(36.2, 17.6 + by, 4.4, 4.8, belly);

    // near legs: brown with dark paws
    leg(p, 16.8, 25.2 + by, 16.8, 30, { w: 3, col: coat, hl: light, hoof: dark, hoofH: 2, dx: A.b, lift: A.liftB });
    leg(p, 34.4, 24.6 + by, 34.4, 30, { w: 3, col: coat, hl: light, hoof: dark, hoofH: 2, dx: A.a, lift: A.liftA });

    // neck connector follows the head
    const hx = A.hx || 0, hy = A.hy || 0;
    if (hy > 0.5 || hx > 0.5) {
      thickCurve(p, [[33.8, 17.6 + by], [36.4 + hx * 0.45, 17.2 + by + hy * 0.45], [38.4 + hx * 0.8, 15.0 + by + hy * 0.8]], 9.4, coat);
      e(35.6 + hx * 0.45, 18.4 + by + hy * 0.45, 3.2, 2.6, belly);
    }
    p.ox += hx; p.oy += hy;

    // small round ears
    e(37.2, 8.8 + by, 2.3, 2.0, coat);
    e(37.2, 8.9 + by, 1.1, 0.9, shade);
    e(45.6, 8.2 + by, 2.1, 1.8, coat);
    e(45.6, 8.3 + by, 1.0, 0.8, shade);

    // round head
    const hm = p.ellipseMask(41.6, 14.0 + by, 7.0, 6.0);
    e(41.6, 14.0 + by, 7.0, 6.0, coat);
    e(40.4, 10.6 + by, 5.0, 2.3, light, hm);
    e(39.0, 10.8 + by, 2.8, 1.4, hi, hm);
    e(41.6, 18.6 + by, 5.8, 2.0, shade, hm);
    e(38.0, 17.4 + by, 3.4, 2.8, belly, hm);
    // muzzle: wide, pale, with a dark nose
    const mm = p.ellipseMask(46.4, 16.6 + by, 4.3, 3.1);
    e(46.4, 16.6 + by, 4.3, 3.1, belly);
    e(46.6, 18.8 + by, 3.7, 1.4, bellyShade, mm);
    r(49.4, 14.2 + by, 2, 2, dark);
    s(49.4, 14.2 + by, "#6b5a4a");
    s(48.8, 17.6 + by, dark); s(48.0, 18.2 + by, shade);
    // dark friendly eyes
    eye(p, 38.4, 12.8 + by, eyeC, A.blink);
    eye(p, 44.2, 12.6 + by, eyeC, A.blink);
    s(37.6, 15.4 + by, pink); s(38.4, 15.8 + by, pink);
    p.ox -= hx; p.oy -= hy;

    // whiskers after the outline
    after(({ l: L }) => {
      L(48.6 + hx, 16.2 + by + hy, 53.6 + hx, 15.2 + by + hy, "#fff6e2", 1);
      L(48.6 + hx, 17.2 + by + hy, 53.4 + hx, 18.2 + by + hy, "#fff6e2", 1);
      L(43.6 + hx, 17.0 + by + hy, 38.2 + hx, 16.2 + by + hy, "#fff6e2", 1);
      L(43.6 + hx, 18.0 + by + hy, 38.4 + hx, 19.2 + by + hy, "#fff6e2", 1);
    });
  }, C("#241911"), pose);
}

/* ============================================================
   17. Schildkröte – grüner Panzer mit Schildplatten, kurze Beine, gemütlicher Kopf.
   ============================================================ */
function turtle(pose) {
  return make(48, 32, ({ p, e, r, l, s, A }) => {
    const by = A.bob;
    const shell = "#6f9a4f", shellLight = "#92bd68", shellHi = "#b5d98a", shellShade = "#4f7439", scute = "#446634";
    const rim = "#d9c27a", rimShade = "#b39655";
    const skin = "#a8bd70", skinLight = "#c2d68a", skinShade = "#829a52", skinDark = "#5f7440";
    const plastron = "#e3cf96", plastronShade = "#c4ac72";
    const eyeC = "#2b2519", pink = "#e9a07a";

    // little tail
    e(3.8, 22.4 + by, 2.2, 1.3, skinShade);

    // far legs
    leg(p, 10.8, 23.0 + by, 10.8, 27, { w: 4, col: skinDark, hoof: skinDark, hoofH: 1, dx: A.a, lift: A.liftA });
    leg(p, 27.4, 23.0 + by, 27.4, 27, { w: 4, col: skinDark, hoof: skinDark, hoofH: 1, dx: A.b, lift: A.liftB });

    // belly plate under the shell
    e(18.8, 23.8 + by, 12.2, 3.0, plastron);
    e(18.8, 25.4 + by, 10.6, 1.5, plastronShade);

    // near legs: stubby with cream claws
    leg(p, 15.0, 23.6 + by, 15.0, 28, { w: 4, col: skin, hl: skinLight, hoof: skinShade, hoofH: 2, dx: A.b, lift: A.liftB });
    leg(p, 30.6, 23.6 + by, 30.6, 28, { w: 4, col: skin, hl: skinLight, hoof: skinShade, hoofH: 2, dx: A.a, lift: A.liftA });
    s(14.6, 28 + by - A.liftB, "#f2e6bc"); s(31.4, 28 + by - A.liftA, "#f2e6bc");

    // domed shell
    const sm = p.ellipseMask(18.6, 16.4 + by, 14.4, 10.4);
    e(18.6, 16.4 + by, 14.4, 10.4, shell);
    e(18.6, 23.4 + by, 13.0, 4.4, shellShade, sm);
    e(16.0, 11.4 + by, 9.4, 3.6, shellLight, sm);
    e(13.4, 9.8 + by, 4.8, 1.7, shellHi, sm);
    // scute plates: brick-like pattern drawn inside the shell mask
    const scuteLine = (x0, y0, x1, y1) => {
      const steps = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)) * 2;
      for (let i = 0; i <= steps; i++) {
        const t = i / Math.max(1, steps);
        const px = Math.round(x0 + (x1 - x0) * t), py = Math.round(y0 + by + (y1 - y0) * t);
        if (p.maskHas(sm, px, py)) p.set(px, py, C(scute));
      }
    };
    scuteLine(8.0, 16.2, 29.4, 16.0);
    scuteLine(5.0, 20.2, 32.2, 19.8);
    for (const [x0, y0, x1, y1] of [[12.8, 11.4, 12.8, 16.2], [19.0, 9.8, 19.0, 16.2], [25.0, 11.4, 25.0, 16.2], [9.8, 16.2, 9.8, 20.0], [15.8, 16.2, 15.8, 20.0], [22.0, 16.2, 22.0, 20.0], [28.0, 16.2, 28.0, 19.8], [13.0, 20.0, 13.0, 23.6], [19.2, 20.0, 19.2, 24.4], [25.2, 20.0, 25.2, 23.6]]) scuteLine(x0, y0, x1, y1);
    // soft glint on the upper plates
    s(11.6, 12.4 + by, shellHi); s(17.8, 11.2 + by, shellHi); s(23.6, 12.6 + by, shellLight);

    // pale rim along the bottom edge of the shell
    thickCurve(p, [[5.0, 20.0 + by], [7.8, 23.4 + by], [13.2, 26.2 + by], [18.6, 26.8 + by], [24.0, 26.2 + by], [29.4, 23.4 + by], [32.2, 20.0 + by]], 2.2, rim);
    thickCurve(p, [[7.0, 23.6 + by], [12.6, 26.6 + by], [18.6, 27.2 + by], [24.6, 26.6 + by], [30.2, 23.6 + by]], 1.1, rimShade);

    // head block (pulls in for the shell special)
    const hx = A.hx || 0, hy = A.hy || 0;
    if (hy > 0.5 || hx < -0.5) {
      thickCurve(p, [[29.2, 20.6 + by], [32.2 + hx * 0.4, 19.2 + by + hy * 0.4], [34.2 + hx * 0.8, 17.4 + by + hy * 0.8]], 6.2, skin);
    }
    p.ox += hx; p.oy += hy;
    const hm = p.ellipseMask(37.2, 15.8 + by, 6.0, 4.7);
    e(37.2, 15.8 + by, 6.0, 4.7, skin);
    e(36.4, 12.8 + by, 4.0, 1.6, skinLight, hm);
    e(37.4, 19.0 + by, 4.8, 1.5, skinShade, hm);
    e(41.0, 17.2 + by, 2.8, 2.2, skinLight);
    e(41.6, 18.6 + by, 2.2, 1.0, skinShade);
    s(42.6, 16.2 + by, skinDark);
    s(41.8, 18.8 + by, skinDark); s(40.8, 19.2 + by, skinDark); s(42.8, 18.8 + by, skinDark);
    s(37.2, 17.4 + by, pink); s(38.0, 17.8 + by, pink);
    if (A.blink) r(39, 15 + by, 2, 1, eyeC);
    else { r(39, 14 + by, 2, 2, eyeC); s(40, 14 + by, "#fff8e8"); }
    p.ox -= hx; p.oy -= hy;
  }, C("#1f2a18"), pose);
}

/* ============================================================
   18. Fledermaus – kleine Nachtschwärmerin mit großen Ohren und Lederschwingen.
   ============================================================ */
function bat(pose) {
  return make(46, 40, ({ p, e, r, l, s, A, after }) => {
    const coat = "#6d5a8c", light = "#917db3", hi = "#b29ad4", shade = "#4f416c", dark = "#352b4c";
    const membrane = "#665388", membraneDark = "#4a3c6a", rib = "#3a2f52", pink = "#e3a0b5";
    const eyeC = "#1c1428", amber = "#ffd257", fang = "#fff6e6";
    const lift = A.mode === "walk" ? [0, -1, 0, -1][A.f] : 0;
    const oy = A.bob + lift;
    const armLift = (A.mode === "walk" ? [3.4, 0, 3.4, 0] : [0.4, 1.2, 2.0, 1.2])[A.f] + (A.mode === "special" ? 2.4 : 0) - lift;

    // wings: two scalloped membranes spread left and right behind the body
    for (const side of [-1, 1]) {
      const x0 = 23 + side * 3, x1 = 23 + side * 20;
      for (let xi = Math.min(x0, x1); xi <= Math.max(x0, x1); xi++) {
        const t = Math.abs(xi - 23 - side * 3) / 17;
        // leading arm: shoulder -> wrist -> tip
        let yT;
        if (t < 0.5) yT = 14.8 + (8.6 - 14.8) * (t / 0.5);
        else yT = 8.6 + (6.0 - 8.6) * ((t - 0.5) / 0.5);
        yT = yT + oy - armLift * (0.55 + 0.6 * t);
        // trailing edge with four finger points and three scallops between
        const fp = [[0.0, 22.8], [0.35, 19.4], [0.68, 15.2], [1.0, 6.0]];
        let yB = fp[fp.length - 1][1];
        for (let k = 0; k < fp.length - 1; k++) {
          const a0 = fp[k], a1 = fp[k + 1];
          if (t >= a0[0] && t <= a1[0]) {
            const u = (t - a0[0]) / (a1[0] - a0[0]);
            yB = a0[1] + (a1[1] - a0[1]) * u - Math.sin(u * Math.PI) * 1.6;
            break;
          }
        }
        yB = yB + oy - armLift * Math.pow(t, 1.15);
        for (let y = Math.round(yT); y <= Math.round(yB); y++) {
          let col = membrane;
          if (y <= Math.round(yT) + 1) col = rib;
          else if (y >= Math.round(yB) - 1) col = membraneDark;
          else if (y <= Math.round(yT) + 3 && t > 0.12 && t < 0.5) col = membraneDark;
          p.set(xi, y, C(col));
        }
      }
      // light stripe along the wrist bone
      p.line(23 + side * 4, 14.4 + oy - armLift * 0.62, 23 + side * 11.6, 8.9 + oy - armLift * 0.86, C(shade), 1);
    }

    // dangling little feet
    e(20.8, 27.0 + oy, 1.6, 1.6, dark);
    e(25.2, 27.0 + oy, 1.6, 1.6, dark);
    s(20.2, 28.2 + oy, rib); s(25.8, 28.2 + oy, rib);

    // body: small, fluffy, paler belly
    const bm = p.ellipseMask(23, 19.8 + oy, 4.9, 7.2);
    e(23, 19.8 + oy, 4.9, 7.2, coat);
    e(23.4, 22.0 + oy, 3.2, 4.6, light, bm);
    e(23.0, 25.6 + oy, 4.0, 1.8, shade, bm);
    e(21.6, 15.6 + oy, 2.4, 2.0, hi, bm);

    // head block
    const hx = A.hx || 0, hy = A.hy || 0;
    p.ox += hx; p.oy += hy;
    // big pointed ears with pink inside
    earTri(p, 18.8, 0.8 + oy, 9.6 + oy, 2.8, -0.6, coat, pink);
    earTri(p, 27.2, 0.6 + oy, 9.6 + oy, 2.8, 0.6, light, pink);
    s(18.4, 2.2 + oy, dark); s(27.6, 2.0 + oy, dark);

    // round head
    const hm = p.ellipseMask(23, 11.8 + oy, 6.2, 5.2);
    e(23, 11.8 + oy, 6.2, 5.2, coat);
    e(22.4, 8.8 + oy, 4.2, 1.9, light, hm);
    e(21.4, 9.0 + oy, 2.2, 1.2, hi, hm);
    e(23, 15.6 + oy, 5.0, 1.8, shade, hm);
    // glowing amber eyes
    for (const [cx, cy] of [[20.0, 11.0], [25.8, 10.8]]) {
      if (A.blink || A.mode === "special") {
        r(Math.round(cx), Math.round(cy + 1), 2, 1, eyeC);
      } else {
        r(Math.round(cx), Math.round(cy), 2, 2, eyeC);
        s(cx + 1, cy, amber);
        s(cx + 1, cy + 1, "#c98a1e");
      }
    }
    // tiny nose and two little fangs
    r(22, 13.8 + oy, 2, 1, pink);
    s(21.2, 14.8 + oy, fang); s(21.2, 15.8 + oy, fang);
    s(24.8, 14.6 + oy, fang); s(24.8, 15.6 + oy, fang);
    p.ox -= hx; p.oy -= hy;
  }, C("#1a1326"), pose);
}

/* ============================================================
   Metadata
   ============================================================ */

export const ANIMALS = [
  { id: "cow", name: "Kuh", rarity: "common", rarityLabel: "Häufig", role: "Starttier", note: "Das erste Tier auf dem Hof. Gemütlich, groß und immer hungrig.", breed: "Mooswinkler Bergkuh", origin: "Elternhof, hinter dem Wald", since: "Tag 1 – von Anfang an dabei", fit: "Ruhen, Vorrat und ein ruhiger Start", lore: "Die alte Bergkuh stand schon auf der Wiese, als der Hof noch aus einem einzigen Zaunpfahl bestand. Sie kennt jeden Stein beim Namen und teilt ihr Futter nur ungern. Wer sie zweimal am Tag grüßt, hat für den Rest des Tages Glück.", stats: { attack: 5, defense: 4, health: 95, speed: 3, stamina: 7 }, defaultJob: "rest", make: cow },
  { id: "cat", name: "Katze", rarity: "common", rarityLabel: "Häufig", role: "Fundstücke", note: "Halb schwarz, halb weiß. Schleicht um die Basis und entdeckt kleine Dinge im Gras.", breed: "Glückskatze, schwarz-weiß", origin: "Zugelaufen am Waldrand", since: "Tag 4 – kam von selbst", fit: "Mini-Läufe und Fundstücke", lore: "Niemand hat die Katze hereingeholt. Sie saß eines Morgens auf dem Zaun, halb schwarz, halb weiß, und tat so, als wäre der Hof schon immer ihrer. Sie schläft in der Sonne, verschwindet für ganze Nachmittage und bringt manchmal Dinge mit, die niemand vermisst hat.", stats: { attack: 8, defense: 2, health: 34, speed: 9, stamina: 5 }, defaultJob: "run", make: cat },
  { id: "dog", name: "Hund", rarity: "common", rarityLabel: "Häufig", role: "Hofwächter", note: "Läuft am Zaun entlang und passt auf, dass alle Tiere beisammen bleiben.", breed: "Australian-Shepherd-Mix", origin: "Vom Nachbarhof", since: "Tag 2 – als Erster eingezogen", fit: "Arbeiten, Hofwache und lange Tage", lore: "Der Hund lief am ersten Morgen dreimal um den ganzen Zaun, bevor er sich setzte. Seitdem ist er nie weiter als ein paar Schritte vom Tor entfernt. Er bellt nur, wenn es etwas zu melden gibt, und schaut dann sofort zu dir, als würde er auf eine Bestätigung warten.", stats: { attack: 6, defense: 3, health: 52, speed: 7, stamina: 8 }, defaultJob: "work", make: dog },
  { id: "chicken", name: "Huhn", rarity: "common", rarityLabel: "Häufig", role: "Sammlerin", note: "Pickt im Gras und scharrt nach Samen und Kleinigkeiten.", breed: "Zwerg-Leghorn, weiß", origin: "Aus dem Dorfladen", since: "Tag 5 – mit einem Sack Futter geliefert", fit: "Arbeiten und Samen sammeln", lore: "Das Huhn kam in einer Kiste mit Futter und hat die Kiste sofort für sich beansprucht. Es pickt den ganzen Tag im Gras herum und findet dabei mehr, als man erwarten würde. Abends sitzt es immer auf demselben Pfosten und schaut über den Hof.", stats: { attack: 2, defense: 1, health: 22, speed: 5, stamina: 3 }, defaultJob: "work", make: chicken },
  { id: "sheep", name: "Schaf", rarity: "common", rarityLabel: "Häufig", role: "Wolle", note: "Drängt sich gern in Gruppen und schläft im Schatten der Basis.", breed: "Suffolk-Schaf", origin: "Von der Weide hinter dem Hügel", since: "Tag 6 – mit der Herde gekommen", fit: "Ruhen, Wolle und gemütliche Runden", lore: "Das Schaf hält sich gern in der Nähe der anderen auf. Wenn es unsicher wird, drängt es sich einfach mitten in die Gruppe. Sein dichtes Vlies hält Regen und Schnee ab, und wer es einmal gestreichelt hat, riecht danach den ganzen Tag nach Wiese.", stats: { attack: 3, defense: 4, health: 62, speed: 2, stamina: 6 }, defaultJob: "rest", make: sheep },
  { id: "pig", name: "Schwein", rarity: "common", rarityLabel: "Häufig", role: "Wühler", note: "Wühlt im Boden. Manchmal findet es etwas Glänzendes.", breed: "Mooswinkler Glücksschwein", origin: "Aus dem Nachbardorf", since: "Tag 7 – gegen einen Apfel eingetauscht", fit: "Arbeiten und Wühlen nach Fundstücken", lore: "Das Schwein gräbt gern. Meistens findet es nur Wurzeln, aber manchmal auch etwas Glänzendes, das es stolz im Maul herumträgt. Es ist leicht zufriedenzustellen: ein bisschen Futter, ein schattiger Fleck und jemand, der ihm den Rücken kratzt.", stats: { attack: 4, defense: 4, health: 58, speed: 4, stamina: 6 }, defaultJob: "work", make: pig },
  { id: "alpaca", name: "Alpaka", rarity: "rare", rarityLabel: "Selten", role: "Stolzierer", note: "Spaziert über die Wiese und schaut neugierig über den Zaun. Sein kleiner rosa Puschelschwanz wippt hinten.", breed: "Wolkenwoll-Alpaka", origin: "Von einer Wanderherde", since: "Tag 9 – blieb einfach da", fit: "Ruhen, Spaziergänge und gutes Zuschauen", lore: "Das Alpaka kam mit einer Wanderherde vorbei und blieb am Zaun stehen. Es schaut gern über den Hof, als würde es alles genau prüfen. Sein kleiner rosa Puschelschwanz wippt bei jedem Schritt. Vor lauter Neugier steckt es manchmal die Nase dort hinein, wo sie nicht hingehört.", stats: { attack: 3, defense: 2, health: 46, speed: 6, stamina: 5 }, defaultJob: "rest", make: alpaca },
  { id: "peacock", name: "Pfau", rarity: "rare", rarityLabel: "Selten", role: "Prachtstück", note: "Schaut zur Seite wie alle anderen. Im Idle öffnet sich sein Schleppenfächer.", breed: "Blau-grüner Schleierpfau", origin: "Aus dem Klostergarten", since: "Tag 10 – als Geschenk gebracht", fit: "Ruhen und den Hof schmücken", lore: "Der Pfau weiß genau, dass er schön ist. Im Idle öffnet sich sein Schleppenfächer, und dann bleibt er so stehen, bis alle hinschauen. Sonst ist er ein ruhiger Zeitgenosse, der gern auf erhöhten Plätzen sitzt und das Treiben beobachtet.", stats: { attack: 4, defense: 2, health: 38, speed: 5, stamina: 4 }, defaultJob: "rest", make: peacock },
  { id: "horse", name: "Pferd", rarity: "rare", rarityLabel: "Selten", role: "Schnellläufer", note: "Ein schwarzes Pferd mit glänzendem Fell. Es galoppiert gern über die Wiese.", breed: "Mooswinkler Rappen", origin: "Von der großen Koppel im Tal", since: "Tag 12 – mit Handschlag geholt", fit: "Mini-Läufe und weite Strecken", lore: "Das schwarze Pferd ist der schnellste Läufer auf dem Hof. Seine Mähne weht bei jedem Galopp, und über die Wiese zu laufen scheint es nie müde zu werden. Es ist geduldig, aber es läuft am liebsten, wenn der Wind von vorn kommt.", stats: { attack: 7, defense: 5, health: 78, speed: 10, stamina: 9 }, defaultJob: "run", make: horse },
  { id: "mosscow", name: "Moosrind", rarity: "epic", rarityLabel: "Episch", role: "Waldriese", note: "Uraltes Waldrind mit Moosrücken und drei gelben Blüten. Sein Geweih ist symmetrisch.", breed: "Uraltes Moosrind", origin: "Aus dem tiefen Wald", since: "Tag 14 – zwischen den Bäumen gefunden", fit: "Ruhen, Vorrat und stilles Aushalten", lore: "Das Moosrind ist uralt und wirkt, als wäre es aus dem Wald selbst entstanden. Moos wächst auf seinem Rücken, drei gelbe Blüten leuchten darauf, und sein Geweih steht vollkommen gleichmäßig. Es bewegt sich langsam, aber nichts bringt es so leicht aus der Ruhe.", stats: { attack: 8, defense: 9, health: 100, speed: 2, stamina: 8 }, defaultJob: "rest", make: mosscow },
  { id: "tiger", name: "Tiger", rarity: "legendary", rarityLabel: "Legendär", role: "Jäger", note: "Legendäres Tier mit orangefarbenem Fell, schwarzen Streifen und weißem Bauch. Sein Ringelschwanz wiegt im Takt.", breed: "Mooswinkler Goldtiger", origin: "Aus den alten Dschungelruinen", since: "Tag 30 – als legendäres Tier eingezogen", fit: "Arena, Kämpfe und starke Aufgaben", lore: "Der Goldtiger taucht nur selten auf einem Hof auf, und wer ihn einmal gesehen hat, vergisst ihn nicht wieder. Sein Fell leuchtet wie Feuer im Schnee, die schwarzen Streifen laufen wie Wellen über den Rücken. Er ist stark, schnell und stolz – und er wählt selbst, neben wem er liegt.", stats: { attack: 10, defense: 7, health: 84, speed: 9, stamina: 8 }, defaultJob: "work", make: tiger },
  { id: "goat", name: "Ziege", rarity: "common", rarityLabel: "Häufig", role: "Kletterin", note: "Gewöhnliche Hofziege mit Hörnern, Ziegenbart und Glöckchen. Sie klettert gern auf alles und knabbert an allem, was grün ist.", breed: "Mooswinkler Bergziege", origin: "Vom Nachbarhof", since: "Tag 16 – vom Nachbarhof zugelaufen", fit: "Ruhen, Milch und geduldige Aufgaben", lore: "Die Ziege ist ein ganz gewöhnliches Hoftier – und weiß das auch. Sie klettert auf jeden Stein, prüft jedes Zaunbrett und frisst am liebsten das Gras, das ihr gerade am besten schmeckt. Ihr Glöckchen verrät sie schon von Weitem, und wer sie einmal mit einem Stück Brot bestochen hat, hat eine Freundin fürs Leben.", stats: { attack: 4, defense: 4, health: 56, speed: 6, stamina: 6 }, defaultJob: "rest", make: goat },
  // ---------- Runde 55: neue Tierarten, entdeckt durch Gameplay ----------
  { id: "fox", name: "Fuchs", rarity: "rare", rarityLabel: "Selten", role: "Späher", note: "Schlauer Waldjäger mit buschigem Ringelschwanz. Erspäht jede Beute im Voraus.", breed: "Rotfuchs aus dem Wildpfad", origin: "Wildpfad, am Rand des Hains", since: "Entdeckt bei einem Wildpfad-Run", fit: "Runs, Beute und schnelle Ausflüge", lore: "Der Fuchs taucht auf, wenn ein Wildpfad-Run zu Ende geht. Er sitzt am Waldrand, den weißen Schwanzzipfel hochgestellt, und mustert jeden Schritt. Wer ihn einmal gesehen hat, erkennt ihn an den dunklen Stiefeln und dem weißen Latz sofort wieder. Er gilt als Glücksbringer für alle, die gern ein bisschen mehr finden möchten.", stats: { attack: 7, defense: 3, health: 44, speed: 9, stamina: 6 }, defaultJob: "run", make: fox,
    discovery: { area: "Wildpfad", how: "Schließe einen Wildpfad-Run ab – egal ob Sieg oder Rückzug." },
    passive: { name: "Spürnase", text: "+10 % Chance auf +1 Rohstoff beim Arbeiten." }, specialtyName: "Spürsinn" },
  { id: "wolf", name: "Wolf", rarity: "epic", rarityLabel: "Episch", role: "Rudelführer", note: "Grauer Jäger mit hellem Brustkragen. Kämpft vorn und teilt kräftig aus.", breed: "Mooswinkler Grauwolf", origin: "Tiefe des Dungeons unter Moosstadt", since: "Entdeckt nach dem ersten Dungeon-Sieg", fit: "Kämpfe, Dungeon und starke Runs", lore: "Der Wolf erscheint, wenn der erste Dungeon-Boss gefallen ist. Sein Fell ist grau wie der Stein der Gewölbe, sein Brustkragen hell wie Mondlicht. Er heult gern, wenn der Kampf vorbei ist, und duldet niemanden zwischen sich und seinem Rudel. Mit ihm an der Seite schlagen alle kräftiger zu.", stats: { attack: 9, defense: 5, health: 78, speed: 8, stamina: 9 }, defaultJob: "work", make: wolf,
    discovery: { area: "Dungeon", how: "Besiege deinen ersten Dungeon-Boss in Moosstadt." },
    passive: { name: "Rudelstärke", text: "+8 % Schaden in allen Wildpfad-Runs." }, specialtyName: "Jägerinstinkt" },
  { id: "owl", name: "Eule", rarity: "rare", rarityLabel: "Selten", role: "Gelehrte", note: "Weise Eule mit Federohren. Sie passt auf, lernt mit und bringt allen mehr bei.", breed: "Schleiereule des Rathausgiebels", origin: "Dachgiebel des Moosstädter Rathauses", since: "Entdeckt nach drei Gesprächen beim Bürgermeister", fit: "Ruhen und Tier-XP sammeln", lore: "Die Eule nistet im Giebel des Rathauses und hört jedes Wort mit. Wer dreimal beim Bürgermeister vorbeischaut, findet sie eines Tages auf dem Geländer sitzen. Ihre großen Bernsteinaugen verpassen nichts, und wer sie auf dem Hof hat, lernt schneller – im Wildpfad wächst jede Erfahrung ein Stück weiter.", stats: { attack: 4, defense: 4, health: 48, speed: 6, stamina: 7 }, defaultJob: "rest", make: owl,
    discovery: { area: "NPC", how: "Sprich beim Rathaus dreimal mit dem Bürgermeister." },
    passive: { name: "Weitblick", text: "+10 % Tier-XP in allen Wildpfad-Runs." }, specialtyName: "Nachtschlau" },
  { id: "otter", name: "Otter", rarity: "rare", rarityLabel: "Selten", role: "Fischerin", note: "Verspielte Schwimmerin mit hellem Bauch. Sie kennt jeden Fisch im Brunnen.", breed: "Brunnenwiesen-Otter", origin: "Brunnen auf der Brunnenwiese", since: "Entdeckt beim ersten Fischfang", fit: "Arbeiten und Angeln", lore: "Der Otter zeigt sich zum ersten Mal, wenn am Brunnen der erste Fisch an die Angel geht. Er platscht vergnügt im Wasser, taucht unter die Seerosen und kommt mit einem Fisch im Maul wieder hoch. Wer ihn auf dem Hof hat, holt beim Angeln immer ein Stück mehr aus dem Brunnen.", stats: { attack: 5, defense: 3, health: 46, speed: 8, stamina: 6 }, defaultJob: "work", make: otter,
    discovery: { area: "Angeln", how: "Fange deinen ersten Fisch am Brunnen auf der Brunnenwiese." },
    passive: { name: "Fischerglück", text: "Jeder Fang am Brunnen bringt +1 Ware." }, specialtyName: "Flinke Pfote" },
  { id: "turtle", name: "Schildkröte", rarity: "rare", rarityLabel: "Selten", role: "Schutzschild", note: "Gemütliche Schildkröte mit gemustertem Panzer. Sie hält jedem Treffer stand.", breed: "Mooswinkler Panzerschildkröte", origin: "Tiefer Brunnen der Brunnenwiese", since: "Entdeckt nach fünf Fischfängen", fit: "Ruhen, Verteidigung und lange Kämpfe", lore: "Die Schildkröte steigt erst aus den Tiefen des Brunnens, wenn man dort schon fünf Fische gefangen hat. Sie hat es nie eilig. Ihr grüner Panzer trägt ein Muster wie ein altes Mosaik, und ihr gelber Rand schimmert in der Sonne. Im Wildpfad nimmt sie allen im Team ein Stück des Schlags ab.", stats: { attack: 3, defense: 9, health: 96, speed: 2, stamina: 8 }, defaultJob: "rest", make: turtle,
    discovery: { area: "Angeln", how: "Fange fünf Fische am Brunnen auf der Brunnenwiese." },
    passive: { name: "Panzer", text: "−10 % erlittener Schaden in allen Wildpfad-Runs." }, specialtyName: "Panzerhaut" },
  { id: "bat", name: "Fledermaus", rarity: "epic", rarityLabel: "Episch", role: "Schattenflügel", note: "Kleine Fledermaus mit großen Ohren. Sie tanzt um jeden Angriff herum.", breed: "Dungeon-Fledermaus", origin: "Gewölbe unter Moosstadt", since: "Entdeckt nach drei Dungeon-Siegen", fit: "Runs, Ausweichen und schnelle Ausfälle", lore: "Die Fledermaus flattert aus den Gewölben hervor, sobald drei Dungeon-Bosse besiegt sind. Ihre Ohren sind größer als ihr Kopf, und mit ihrem Echo findet sie jede Lücke im Angriff des Gegners. Sie hängt sich gern an den Türrahmen und beobachtet den Hof von oben.", stats: { attack: 6, defense: 2, health: 36, speed: 10, stamina: 5 }, defaultJob: "run", make: bat,
    discovery: { area: "Dungeon", how: "Besiege insgesamt drei Dungeon-Bosse." },
    passive: { name: "Nachtflug", text: "+5 % Ausweichen in allen Wildpfad-Runs." }, specialtyName: "Echoortung" },
];

/* ============================================================
   Extra idle actions: eating, sleeping and little tricks.
   The poses come from the finished idle sprite, column by column:
   - eat:  the front of the body dips down toward the ground
   - sleep: the animal sinks by its leg height and rests on the ground
   - special: cat grooms, dog licks its paw, pig wallows, sheep bleats
   ============================================================ */

// Runde 17: Beim Fressen senkt sich der ganze Kopf als ein Stück (peak = px nach unten, dx = px nach vorn).
const ACTIONS = {
  cow: { eat: { peak: 8, dx: 2 }, sleep: 8 },
  cat: { eat: { peak: 4, dx: 1 }, sleep: 4, special: { type: "groom" } },
  dog: { eat: { peak: 4, dx: 2 }, sleep: 5, special: { type: "lick" } },
  chicken: { eat: { peak: 7, dx: 3, waves: [0.45, 1, 0.3, 0.9], ms: 200 }, sleep: 5 },
  sheep: { eat: { peak: 7, dx: 2 }, sleep: 5, special: { type: "bleat" } },
  pig: { eat: { peak: 5, dx: 2 }, sleep: 4, special: { type: "wallow" } },
  alpaca: { eat: { graze: true }, sleep: 8 },
  peacock: { eat: { peak: 10, dx: 4, waves: [0.45, 0.95, 1, 0.7], ms: 230 }, sleep: 6 },
  horse: { eat: { peak: 12, dx: 5 }, sleep: 9 },
  mosscow: { eat: { peak: 5, dx: 3 }, sleep: 9 },
  goat: { eat: { peak: 7, dx: 3 }, sleep: 7 },
  tiger: { eat: { peak: 10, dx: 3 }, sleep: 8 },
  fox: { eat: { peak: 5, dx: 2 }, sleep: 5, special: { type: "pounce" } },
  wolf: { eat: { peak: 6, dx: 3 }, sleep: 7, special: { type: "howl", ms: 360 } },
  owl: { eat: { peak: 4, dx: 2 }, sleep: 5, special: { type: "hoot", ms: 340 } },
  otter: { eat: { peak: 5, dx: 2 }, sleep: 5, special: { type: "fish", ms: 320 } },
  turtle: { eat: { peak: 3, dx: 2 }, sleep: 4, special: { type: "shell", ms: 380 } },
  bat: { eat: { peak: 3, dx: 1, waves: [0.5, 1, 0.6, 0.9] }, sleep: 4, special: { type: "echo", ms: 320 } },
};
const EAT_WAVES = [0.5, 0.85, 1, 0.85];

function maxOpaqueRow(px) {
  let r = 0;
  for (let y = 0; y < px.h; y++) for (let x = 0; x < px.w; x++) if (px.opaque(x, y)) r = y;
  return r;
}

/** Moves every column down by shiftFn(x) (and sideways by dxFn); pixels below baseRow are cut off. */
function warpPixels(px, baseRow, shiftFn, dxFn = null) {
  const out = new Px(px.w, px.h);
  const src = px.d;
  for (let y = 0; y < px.h; y++) {
    for (let x = 0; x < px.w; x++) {
      const i = (y * px.w + x) * 4;
      if (src[i + 3] === 0) continue;
      const nx = x + (dxFn ? dxFn(x) : 0);
      const ny = y + shiftFn(x);
      if (nx < 0 || nx >= px.w || ny < 0 || ny > baseRow) continue;
      const j = (ny * out.w + nx) * 4;
      out.d[j] = src[i];
      out.d[j + 1] = src[i + 1];
      out.d[j + 2] = src[i + 2];
      out.d[j + 3] = src[i + 3];
    }
  }
  return out;
}

function shiftAt(x0, headX, peak, x) {
  if (x <= x0) return 0;
  const t = Math.min(1, (x - x0) / (headX - x0));
  return Math.round(peak * t);
}

function shearShift(x0, headX, peak) {
  return (x) => shiftAt(x0, headX, peak, x);
}

function makeSpecial(a, sp, f, baseRow) {
  if (sp.type === "groom") {
    // cat: eyes closed, whole head dipped as one piece, one paw raised and a quick lick
    const hy = [2, 3, 2, 3][f];
    const out = a.make({ mode: "special", f, blink: true, hy });
    const py = 23.0 + (f === 1 || f === 3 ? -0.4 : 0);
    out.ellipse(24.0, py, 2.5, 2.9, K);
    out.ellipse(24.0, py, 2.0, 2.4, C("#f7f2e6"));
    out.ellipse(23.6, py + 0.5, 1.0, 1.1, C("#e7dcc6"));
    out.rect(23, Math.round(py + 0.6), 2, 1, C("#f0a3a6"));
    if (f === 1 || f === 2 || f === 3) {
      const my = 19.2 + hy;
      const len = f === 2 ? 2.6 : f === 1 ? 1.8 : 1.4;
      out.line(25.6, my, 25.6 - len * 0.35, my + len, C("#c96a70"), 1.6);
      out.line(25.5, my, 25.5 - len * 0.35, my + len - 0.4, C("#f08f95"), 1.0);
    }
    return out;
  }
  if (sp.type === "lick") {
    // dog: whole head down to the lifted front paw as one piece, tongue out
    const hy = [3, 4, 3, 4][f];
    const out = a.make({ mode: "special", f, blink: f === 2, hy });
    const px = 35.6, py = 28.8 + (f === 2 ? -0.4 : 0);
    out.ellipse(px - 1.6, py - 0.6, 3.4, 2.0, K);
    out.ellipse(px - 1.6, py - 0.6, 2.8, 1.4, C("#cb9a60"));
    out.ellipse(px, py, 2.9, 2.4, K);
    out.ellipse(px, py, 2.3, 1.8, C("#f4e4c5"));
    out.rect(35, Math.round(py - 0.2), 2, 1, C("#e0cfae"));
    const ty = 23.0 + hy;
    const len = [1.2, 2.6, 1.8, 2.8][f];
    out.line(35.8, ty, 35.8, ty + len, C("#c96a70"), 2.0);
    out.line(35.8, ty, 35.8, ty + len - 0.4, C("#f08f95"), 1.2);
    return out;
  }
  if (sp.type === "wallow") {
    // pig: sinks into the puddle, tips its snout in and rocks side to side
    const x0 = 27, hx = 36, pk = [1, 2, 1, 2][f];
    const wig = [-1, 0, 1, 0][f];
    return warpPixels(a.make({ mode: "special", f }), baseRow, (x) => 4 + shiftAt(x0, hx, pk, x), () => wig);
  }
  if (sp.type === "bleat") {
    // sheep: lifts its whole head and opens its mouth ("mäh")
    const lift = [2, 3, 2, 3][f];
    const out = a.make({ mode: "special", f, blink: false, hy: -lift });
    const my = 22.4 - lift;
    out.rect(30, my, 3, 1, C("#2e1f18"));
    if (f === 1 || f === 3) {
      out.rect(30, my, 3, 1, C("#3a241c"));
      out.rect(31, my + 1, 2, 1, C("#e08a86"));
      out.set(31, my + 1, C("#3a241c"));
      out.set(32, my + 1, C("#f0a3a6"));
    }
    return out;
  }
  if (sp.type === "pounce") {
    // fox: crouches down, then hops up with its head lifted and ears perked
    const hop = [0, -3, -2, 0][f];
    const hy = [2, 0, -1, 1][f];
    return warpPixels(a.make({ mode: "special", f, hy, blink: f === 2 }), baseRow, () => hop);
  }
  if (sp.type === "howl") {
    // wolf: lifts its head to the sky and opens its muzzle
    const hy = [-1, -2, -2, -1][f];
    const out = a.make({ mode: "special", f, hy, blink: f !== 0 });
    const mx = 56.6, my = 21.4 + hy;
    out.ellipse(mx, my, 3.0, 2.2, C("#2f3545"));
    out.ellipse(mx - 0.2, my + 0.6, 2.2, 1.4, C("#5a2f3a"));
    out.ellipse(mx - 0.4, my + 1.2, 1.4, 0.9, C("#d98f8f"));
    out.rect(54, my - 0.6, 2, 1, C("#ece7d8"));
    out.rect(56, my - 0.4, 1, 1, C("#ece7d8"));
    // howl arcs after the outline
    const cols = ["#fff3c4", "#f6e1a0", "#d9c07e"];
    for (let k = 0; k < 3; k++) {
      const r = 1.6 + k * 1.5;
      for (let a = -0.8; a <= 0.8; a += 0.14) {
        const px = Math.round(59.6 + Math.cos(a) * r * 0.72);
        const py = Math.round(12.0 + hy + Math.sin(a) * r);
        if (px >= 0 && px < out.w && py >= 0 && py < out.h) out.set(px, py, C(cols[k]));
      }
    }
    return out;
  }
  if (sp.type === "hoot") {
    // owl: bobs its head, opens its beak and hoots two soft notes
    const hy = [0, 1, 0, 1][f];
    const hx = [0, 0, 1, 0][f];
    const out = a.make({ mode: "special", f, hy, hx });
    out.rect(20, 17 + hy, 2, 2, C("#6b3b20"));
    out.rect(20, 19 + hy, 2, 1, C("#eda23a"));
    const note = (x, y, col) => {
      out.ellipse(x, y + 4, 1.2, 1.0, C(col));
      out.line(x + 1, y + 4, x + 1, y, C(col), 1);
      out.line(x + 1, y, x + 3, y + 1.2, C(col), 1);
    };
    note(32.4 + hx, 5.6 + hy, "#ffe9a8");
    if (f === 1 || f === 2 || f === 3) note(36.0 + hx, 2.6 + hy, "#fff6d0");
    return out;
  }
  if (sp.type === "fish") {
    // otter: lifts a paw and juggles a little fish beside its snout, eyes closed with joy
    const out = a.make({ mode: "special", f, blink: f === 1 || f === 3, hy: [0, -1, 0, -1][f] });
    const fx = 47.4 + [0, 0.6, 0.6, 0][f], fy = 6.4 + [0, -2, 1, -1][f];
    // raised paw and arm reaching up from the chest
    thickCurve(out, [[39.4, 21.6], [42.6, 16.4], [45.4, 11.0 + [0, -1, 0, -1][f] * 0.6]], 3.0, "#7a5a40");
    thickCurve(out, [[40.2, 20.6], [42.8, 16.0], [45.0, 11.6]], 1.0, "#987554");
    // fish: plump body, tail fin, pale belly, tiny eye
    out.ellipse(fx, fy, 4.0, 2.5, C("#2f5870"));
    out.ellipse(fx, fy, 3.4, 1.9, C("#6fb4d8"));
    out.ellipse(fx + 0.4, fy + 0.7, 2.4, 0.9, C("#cfeaf5"));
    out.ellipse(fx - 4.2, fy - 0.9, 1.7, 1.4, C("#3f6f8c"));
    out.ellipse(fx - 4.2, fy - 0.6, 1.1, 1.0, C("#4a8ab4"));
    out.ellipse(fx + 0.6, fy - 1.6, 1.3, 0.8, C("#4a8ab4"));
    out.set(Math.round(fx + 2.0), Math.round(fy - 0.4), C("#1c2733"));
    // paw holding the fish
    out.ellipse(fx - 0.4, fy + 2.4, 1.8, 1.4, C("#4a382a"));
    return out;
  }
  if (sp.type === "shell") {
    // turtle: pulls its head in and the shell glints
    const tuck = [1, 3, 4, 2][f];
    const out = a.make({ mode: "special", f, hx: -tuck, hy: [0, 1, 1, 0][f], blink: true });
    const glint = (x, y, col) => {
      out.set(x, y, C("#fff6c4"));
      out.set(x - 1, y, C(col)); out.set(x + 1, y, C(col));
      out.set(x, y - 1, C(col)); out.set(x, y + 1, C(col));
    };
    if (f >= 1) glint(11, 10, "#ffe08a");
    if (f >= 2) glint(24, 12, "#fff0b0");
    if (f >= 3) glint(17, 8, "#ffe08a");
    return out;
  }
  if (sp.type === "echo") {
    // bat: closes its eyes and sends out fine echo rings ahead of its face
    const out = a.make({ mode: "special", f, blink: true });
    const rings = Math.min(3, f + 1);
    for (let k = 0; k < rings; k++) {
      const rad = 5.0 + k * 2.6;
      const col = ["#fff2b8", "#ffe49a", "#e6c97e"][k];
      for (let a = -0.6; a <= 0.6; a += 0.06) {
        const px = Math.round(30.8 + Math.cos(a) * rad);
        const py = Math.round(10.6 + Math.sin(a) * rad);
        if (px >= 0 && px < out.w && py >= 0 && py < out.h) out.set(px, py, C(col));
      }
    }
    return out;
  }
  return a.make({ mode: "special", f });
}

export const CLIP_INFO = {
  idle: { count: FRAMES, ms: 600 },
  walk: { count: FRAMES, ms: 360 },
  eat: { count: FRAMES, ms: 300 },
  sleep: { count: FRAMES, ms: 880 },
  special: { count: FRAMES, ms: 290 },
  mine: { count: 6, ms: 165 },
  chop: { count: 6, ms: 165 },
  place: { count: 6, ms: 170 },
};

/* ============================================================
   Work animations: pickaxe (quarry + ore), axe (wood) and placing a log.
   Every animal gets the same six-frame rhythm, with a paw at the tool.
   Hand positions are in sprite pixels; every sprite looks to the right.
   ============================================================ */

const WORK_HANDS = {
  cow: { hand: [37, 25], len: 15, arm: "#f3ecdb", armHi: "#fffaf0" },
  cat: { hand: [22, 16], len: 10, arm: "#f7f2e6", armHi: "#fffaf0" },
  dog: { hand: [25, 19], len: 11, arm: "#c98f55", armHi: "#e2b67e" },
  chicken: { hand: [20, 12], len: 8, arm: "#f8f2e2", armHi: "#fffaf0" },
  sheep: { hand: [27, 18], len: 11, arm: "#3a2b23", armHi: "#77583f" },
  pig: { hand: [28, 17], len: 11, arm: "#f3b6b2", armHi: "#fbd4d0" },
  alpaca: { hand: [27, 26], len: 11, arm: "#f3e6ca", armHi: "#fff7e3" },
  peacock: { hand: [35, 27], len: 11, arm: "#34789d", armHi: "#62abc4" },
  horse: { hand: [44, 32], len: 16, arm: "#33333f", armHi: "#4d4d63" },
  mosscow: { hand: [42, 28], len: 15, arm: "#617b46", armHi: "#86a35a" },
  goat: { hand: [35, 26], len: 12, arm: "#ece1cc", armHi: "#fbf6e8" },
  tiger: { hand: [40, 27], len: 14, arm: "#e57a24", armHi: "#f59a3c" },
  owl: { hand: [26, 25], len: 9, arm: "#8c6a47", armHi: "#b38c5e" },
  otter: { hand: [37, 20], len: 10, arm: "#7a5a40", armHi: "#987554" },
  turtle: { hand: [35, 18], len: 8, arm: "#a8bd70", armHi: "#c2d68a" },
  bat: { hand: [33, 21], len: 8, arm: "#6d5a8c", armHi: "#917db3" },
};

// swing angles in degrees: wind-up, high, fast down-swing, impact and recover
const WORK_ANGLES = {
  mine: [-28, -72, -112, -48, 38, 4],
  chop: [-35, -82, -112, -52, -14, -8],
};

/* ============================================================
   Runde 37: Vierbeiner halten Spitzhacke und Axt im Maul und
   schlagen mit dem Kopf zu. Beim Holz-Ablegen tragen sie einen
   kleinen Stamm im Maul und legen ihn auf dem Hackklotz ab.
   Alle Werte in Sprite-Pixeln, Blickrichtung rechts.
   mouth = Maulpunkt [x, y], x0 = wo sich der Vorderkörper biegt,
   up = erlaubtes Anheben nach oben (Platz bis zum Bildrand),
   dip = Absenken beim Schlag, lip/lipHi/dark = Maulfarben für den Griff.
   ============================================================ */
const WORK_MOUTH = {
  cow:     { mouth: [50.0, 27.8], x0: 20, up: 2, dip: 3, len: 8.6, pickK: 4.0, axeW: 3.4, lip: "#f2b3ab", lipHi: "#fbd7d1", dark: "#8a4f4a", log: 12 },
  cat:     { mouth: [27.4, 18.4], x0: 11, up: 1, dip: 3, len: 7.0, pickK: 3.3, axeW: 3.0, lip: "#f8e8c9", lipHi: "#fffaf0", dark: "#7a5a44", log: 10 },
  dog:     { mouth: [36.2, 20.6], x0: 15, up: 2, dip: 3, len: 7.0, pickK: 3.4, axeW: 3.1, lip: "#fff6e2", lipHi: "#ffffff", dark: "#3a2a22", log: 10.4 },
  sheep:   { mouth: [31.2, 21.6], x0: 13, up: 2, dip: 3, len: 7.2, pickK: 3.4, axeW: 3.1, lip: "#5a4132", lipHi: "#77583f", dark: "#1f1612", log: 12 },
  pig:     { mouth: [39.4, 19.4], x0: 17, up: 2, dip: 3, len: 4.6, pickK: 2.4, axeW: 2.1, lip: "#f7c3bd", lipHi: "#fbdad4", dark: "#8f4f55", log: 7.6 },
  alpaca:  { mouth: [26.4, 14.6], x0: 14, up: 1, dip: 3, len: 7.8, pickK: 3.6, axeW: 3.2, lip: "#f7ecd6", lipHi: "#ffffff", dark: "#6b4e39", log: 10 },
  horse:   { mouth: [62.0, 18.8], x0: 28, up: 1, dip: 3, len: 8.0, pickK: 3.7, axeW: 3.4, lip: "#42424f", lipHi: "#6d6d88", dark: "#14131a", log: 13 },
  mosscow: { mouth: [53.4, 34.6], x0: 22, up: 2, dip: 3, len: 8.0, pickK: 3.9, axeW: 3.4, lip: "#d6c5a4", lipHi: "#f0e4c8", dark: "#8d7c64", log: 13 },
  tiger:   { mouth: [57.0, 22.6], x0: 24, up: 2, dip: 3, len: 7.4, pickK: 3.6, axeW: 3.3, lip: "#fff1d0", lipHi: "#ffffff", dark: "#2b1a16", log: 11.4 },
  goat:    { mouth: [43.8, 17.0], x0: 19, up: 0, dip: 3, len: 6.4, pickK: 3.2, axeW: 3.0, lip: "#fbf4e6", lipHi: "#ffffff", dark: "#9c6a64", log: 10 },
  fox:     { mouth: [47.2, 19.2], x0: 18, up: 2, dip: 3, len: 6.4, pickK: 3.2, axeW: 3.0, lip: "#fff1d8", lipHi: "#ffffff", dark: "#3a251c", log: 9.6 },
  wolf:    { mouth: [56.8, 20.8], x0: 24, up: 2, dip: 3, len: 7.2, pickK: 3.5, axeW: 3.2, lip: "#ece7d8", lipHi: "#ffffff", dark: "#2f3545", log: 11.0 },
};

// Maul-Werkzeug: Winkel in Grad (0 = nach rechts, negativ = hoch, positiv = runter)
// Frame 3 ist der schnelle Abschwung, Frame 4 der Treffer, Frame 5 die Erholung.
// Der Ausholwinkel bleibt bewusst vor dem Gesicht, damit die Augen sichtbar bleiben.
const MOUTH_ANGLES = {
  mine: [-24, -34, -42, -10, 64, 16],
  chop: [-26, -36, -44, -12, 60, 12],
};
// Wie stark sich der Vorderkörper zum Kopf hin nach oben (-) oder unten (+) biegt
const MOUTH_PEAKS = {
  mine: [-1, -2, -2, 1, 3, 1],
  chop: [-1, -2, -2, 1, 3, 1],
  place: [0, -1, 0, 2, 3, 1],
};
// Stamm im Maul: leicht nach oben/unten gekippt, wird in Frame 4/5 abgelegt
const LOG_ANGLES = [-8, -14, -4, 6, 16, 10];

function drawArmPaw(px, cfg, hx, hy) {
  const sx = cfg.hand[0] - 5;
  const sy = cfg.hand[1];
  px.line(sx, sy, hx, hy, C("#2e241a"), 5);
  px.line(sx, sy, hx, hy, C(cfg.arm), 3);
  px.line(sx, sy - 1, hx, hy - 1, C(cfg.armHi), 1);
  px.ellipse(hx, hy, 2.7, 2.4, C("#2e241a"));
  px.ellipse(hx, hy, 2.1, 1.8, C(cfg.arm));
  px.ellipse(hx - 0.4, hy - 0.5, 1.0, 0.8, C(cfg.armHi));
}

function drawWorkTool(px, cfg, kind, f) {
  const hx = cfg.hand[0];
  const hy = cfg.hand[1];
  const len = cfg.len;
  const ang = (WORK_ANGLES[kind][f] * Math.PI) / 180;
  const dx = Math.cos(ang);
  const dy = Math.sin(ang);
  const tx = hx + dx * len;
  const ty = hy + dy * len;
  const nx = -dy;
  const ny = dx;
  // wooden handle with a dark rim so it stays readable on every coat
  px.line(hx, hy, tx, ty, C("#2e241a"), 5);
  px.line(hx, hy, tx, ty, C("#8b6a4d"), 3);
  px.line(hx - dy * 1.0, hy + dx * 1.0, tx - dy * 1.0, ty + dx * 1.0, C("#c7a479"), 1);
  if (kind === "mine") {
    // pickaxe: steel head across the end of the handle, pointed on both sides
    const k = 5.0;
    px.line(tx - nx * k, ty - ny * k, tx + nx * k, ty + ny * k, C("#2e241a"), 6);
    px.line(tx - nx * k, ty - ny * k, tx + nx * k, ty + ny * k, C("#7f8f9a"), 4);
    px.line(tx - nx * (k - 0.8), ty - ny * (k - 0.8), tx + nx * (k - 0.8), ty + ny * (k - 0.8), C("#dce8ee"), 2);
    px.line(tx - nx * k, ty - ny * k, tx - nx * (k + 1.6) - dx * 1.5, ty - ny * (k + 1.6) - dy * 1.5, C("#2e241a"), 3);
    px.line(tx + nx * k, ty + ny * k, tx + nx * (k + 1.6) - dx * 1.5, ty + ny * (k + 1.6) - dy * 1.5, C("#2e241a"), 3);
    px.line(tx - nx * (k - 0.4) - dx * 0.7, ty - ny * (k - 0.4) - dy * 0.7, tx + nx * (k - 0.4) - dx * 0.7, ty + ny * (k - 0.4) - dy * 0.7, C("#b3c4cf"), 1);
  } else {
    // axe: broad wedge blade at the end of the handle, cutting edge forward
    const bx = tx + nx * 4.2 + dx * 2.2;
    const by = ty + ny * 4.2 + dy * 2.2;
    px.line(tx - nx * 1.4, ty - ny * 1.4, bx, by, C("#2e241a"), 7);
    px.line(tx - nx * 0.6, ty - ny * 0.6, bx, by, C("#95a6b2"), 5);
    px.line(tx + dx * 1.2 - nx * 0.3, ty + dy * 1.2 - ny * 0.3, bx + nx * 0.9 + dx * 0.9, by + ny * 0.9 + dy * 0.9, C("#eef6fa"), 2);
    px.line(tx - nx * 1.2, ty - ny * 1.2, tx + dx * 0.8 - nx * 1.2, ty + dy * 0.8 - ny * 1.2, C("#c9d6dd"), 1);
  }
  // paw gripping the handle
  px.ellipse(hx, hy, 3.2, 2.8, C("#2e241a"));
  px.ellipse(hx, hy, 2.5, 2.1, C(cfg.arm));
  px.ellipse(hx - 0.5, hy - 0.6, 1.2, 0.9, C(cfg.armHi));
}

// Runde 37: Maul-Griff – Schnauzenfarbe über dem Stiel und eine dunkle Maulnaht,
// damit man sieht, dass das Tier das Werkzeug festhält.
function drawMouthGrip(px, cfg, mx, my) {
  px.ellipse(mx, my + 0.2, 2.6, 1.7, C(cfg.lip));
  px.line(mx - 2.0, my + 0.3, mx + 2.0, my + 0.3, C(cfg.dark), 1);
  px.set(Math.round(mx) - 1, Math.round(my) - 1.4, C(cfg.lipHi));
  px.set(Math.round(mx) + 1, Math.round(my) + 0.4, C("#fffaf0"));
}

// Runde 37: Werkzeug, dessen Stiel im Maul steckt und um den Maulpunkt schwingt.
function drawMouthTool(px, cfg, kind, f, mx, my) {
  const ang = (MOUTH_ANGLES[kind][f] * Math.PI) / 180;
  const dx = Math.cos(ang);
  const dy = Math.sin(ang);
  // Die Axt hat einen etwas kürzeren Stiel als die Spitzhacke, damit das Blatt vorn Platz hat
  const len = kind === "chop" ? Math.max(2.6, cfg.len - 1.6) : cfg.len;
  // Stiel beginnt leicht hinter dem Maulpunkt, damit er wirklich im Maul steckt
  const sx = mx - dx * 1.6;
  const sy = my - dy * 1.6;
  const tx = mx + dx * len;
  const ty = my + dy * len;
  const nx = -dy;
  const ny = dx;
  // dunkler Rand + Holzstiel mit heller Kante
  px.line(sx, sy, tx, ty, C("#2e241a"), 4);
  px.line(sx, sy, tx, ty, C("#8b6a4d"), 2);
  px.line(sx - dy * 0.6, sy + dx * 0.6, tx - dy * 0.6, ty + dx * 0.6, C("#c7a479"), 1);
  if (kind === "mine") {
    // Spitzhacke: Stahlkopf quer über dem Stielende, vorn und hinten angespitzt
    const k = cfg.pickK;
    px.line(tx - nx * k, ty - ny * k, tx + nx * k, ty + ny * k, C("#2e241a"), 5);
    px.line(tx - nx * k, ty - ny * k, tx + nx * k, ty + ny * k, C("#7f8f9a"), 3);
    px.line(tx - nx * (k - 0.7), ty - ny * (k - 0.7), tx + nx * (k - 0.7), ty + ny * (k - 0.7), C("#dce8ee"), 1);
    // angespitzte Enden
    px.line(tx - nx * k, ty - ny * k, tx - nx * (k + 1.3) - dx * 1.2, ty - ny * (k + 1.3) - dy * 1.2, C("#2e241a"), 2);
    px.line(tx + nx * k, ty + ny * k, tx + nx * (k + 1.3) - dx * 1.2, ty + ny * (k + 1.3) - dy * 1.2, C("#2e241a"), 2);
  } else {
    // Axt: breites Blatt am Stielende, Schneide zeigt nach vorn/unten
    const side = ny >= 0 ? 1 : -1;
    const bx = tx + nx * side * cfg.axeW + dx * 1.0;
    const by = ty + ny * side * cfg.axeW + dy * 1.0;
    px.line(tx - nx * side * 1.2, ty - ny * side * 1.2, bx, by, C("#2e241a"), 5);
    px.line(tx - nx * side * 0.6, ty - ny * side * 0.6, bx, by, C("#95a6b2"), 3);
    px.line(tx - nx * side * 1.1, ty - ny * side * 1.1, tx + dx * 1.2 - nx * side * 1.1, ty + dy * 1.2 - ny * side * 1.1, C("#eef6fa"), 1);
  }
  drawMouthGrip(px, cfg, mx, my);
}

// Runde 37: kleiner Stamm, den das Tier im Maul trägt und auf dem Hackklotz ablegt.
function drawMouthLog(px, cfg, mx, my, f) {
  const ang = (LOG_ANGLES[f] * Math.PI) / 180;
  const dx = Math.cos(ang);
  const dy = Math.sin(ang);
  const len = cfg.log;
  const cx = mx + dx * (len * 0.25);
  const cy = my + dy * (len * 0.25);
  const half = len / 2 - 2;
  const hx = cx + dx * half;
  const hy = cy + dy * half;
  const bx = cx - dx * half;
  const by = cy - dy * half;
  // Stamm: dunkler Rand, Rinde, helle Oberkante
  px.line(bx, by, hx, hy, C("#2e241a"), 6);
  px.line(bx, by, hx, hy, C("#8b6a4d"), 4);
  px.line(bx - dy * 1.1, by + dx * 1.1, hx - dy * 1.1, hy + dx * 1.1, C("#c7a479"), 1);
  // Schnittfläche vorn (helles Holz mit Jahresring) und dunkles Ende hinten
  px.ellipse(hx, hy, 2.3, 2.5, C("#2e241a"));
  px.ellipse(hx, hy, 1.6, 1.8, C("#e8cf9c"));
  px.set(Math.round(hx), Math.round(hy), C("#b08a58"));
  px.ellipse(bx, by, 2.0, 2.3, C("#2e241a"));
  px.ellipse(bx, by, 1.3, 1.5, C("#6f5138"));
  drawMouthGrip(px, cfg, mx, my);
}

// Runde 37: kompletter Arbeits-Frame für Vierbeiner (Werkzeug im Maul).
function makeMouthWorkFrame(a, kind, f, baseRow, idleBase) {
  const cfg = WORK_MOUTH[a.id];
  if (!cfg) return idleBase;
  const pose = a.make({ mode: "special", f: f % 4 });
  const peaks = MOUTH_PEAKS[kind];
  let peak = peaks[f];
  if (peak < 0) peak = -Math.min(-peak, cfg.up);
  else peak = Math.min(peak, cfg.dip);
  const mouthX = cfg.mouth[0];
  // Wenn am Maulpunkt nichts mehr steht (z. B. Kopf hoch), trotzdem sauber scheren
  const x0 = Math.min(cfg.x0, mouthX - 4);
  const out = warpPixels(pose, baseRow, shearShift(x0, mouthX, peak));
  const mx = mouthX;
  const my = cfg.mouth[1] + peak;
  if (kind === "place") {
    // Stamm im Maul tragen und auf dem Klotz ablegen: in Frame 5 ist das Maul leer
    if (f <= 4) drawMouthLog(out, cfg, mx, my, f);
  } else {
    drawMouthTool(out, cfg, kind, f, mx, my);
  }
  return out;
}

function makeWorkFrame(a, kind, f, baseRow, idleBase) {
  if (WORK_MOUTH[a.id]) return makeMouthWorkFrame(a, kind, f, baseRow, idleBase);
  const cfg = WORK_HANDS[a.id];
  if (!cfg) return idleBase;
  const pose = a.make({ mode: "special", f: f % 4 });
  const handX = Math.round(cfg.hand[0]);
  const x0 = Math.max(2, handX - 15);
  if (kind === "place") {
    const peak = [0, 1, 2, 3, 2, 1][f];
    const reach = [0, 1, 2, 3, 2, 1][f];
    const out = warpPixels(pose, baseRow, shearShift(x0, handX, peak));
    if (cfg) drawArmPaw(out, cfg, cfg.hand[0] + reach, cfg.hand[1] + Math.min(3, Math.round(peak * 0.8)));
    return out;
  }
  const peak = [0, 0, 0, 1, 2, 1][f];
  const out = warpPixels(pose, baseRow, shearShift(x0, handX, peak));
  drawWorkTool(out, cfg, kind, f);
  return out;
}

/** Per animal: where each clip starts in the sheet, how many frames it has and how fast it plays. */
export const CLIP_LAYOUT = {};

/** Builds all animation frames per animal: idle, walk, eat, sleep and (for some) special. */
export function buildAnimations() {
  const out = {};
  for (const a of ANIMALS) {
    const act = ACTIONS[a.id] || {};
    const frames = [];
    const clips = {};
    const add = (name, list, ms) => {
      clips[name] = { start: frames.length, count: list.length, ms: ms || CLIP_INFO[name].ms };
      frames.push(...list);
    };
    add("idle", [0, 1, 2, 3].map((f) => a.make({ mode: "idle", f })));
    add("walk", [0, 1, 2, 3].map((f) => a.make({ mode: "walk", f })));
    const base = a.make({ mode: "idle", f: 0 });
    const baseRow = maxOpaqueRow(base);
    const idleBase = a.make({ mode: "special", f: 0 });
    const eatCfg = act.eat || { x0: Math.round(base.w * 0.5), headX: base.w - 12, peak: 5 };
    add(
      "eat",
      [0, 1, 2, 3].map((f) => {
        const wave = (eatCfg.waves || EAT_WAVES)[f];
        // alpaca: a real head dip from the posed sprite instead of bending the whole front
        if (eatCfg.graze) return a.make({ mode: "eat", f, graze: wave });
        // Runde 17: every animal lowers its whole head as one piece (ears, horn, face stay together)
        const peak = Math.round(eatCfg.peak * wave);
        return a.make({ mode: "eat", f, hx: Math.round((eatCfg.dx || 0) * wave), hy: peak });
      }),
      eatCfg.ms
    );
    const drop = act.sleep != null ? act.sleep : 5;
    add(
      "sleep",
      [0, 1, 2, 3].map((f) => {
        const d = drop - (f === 2 ? 1 : 0);
        return warpPixels(a.make({ mode: "sleep", f }), baseRow, () => d);
      })
    );
    if (act.special) {
      const sp = act.special;
      add("special", [0, 1, 2, 3].map((f) => makeSpecial(a, sp, f, baseRow)), sp.ms);
    }
    // work clips for the outside stations: pickaxe, axe and placing a log
    add("mine", [0, 1, 2, 3, 4, 5].map((f) => makeWorkFrame(a, "mine", f, baseRow, idleBase)));
    add("chop", [0, 1, 2, 3, 4, 5].map((f) => makeWorkFrame(a, "chop", f, baseRow, idleBase)));
    add("place", [0, 1, 2, 3, 4, 5].map((f) => makeWorkFrame(a, "place", f, baseRow, idleBase)));
    out[a.id] = frames;
    CLIP_LAYOUT[a.id] = clips;
  }
  return out;
}

/** Single idle frame per animal (for quick sheet fallbacks). */
export function buildSprites() {
  const out = {};
  for (const a of ANIMALS) out[a.id] = a.make({ mode: "idle", f: 0 });
  return out;
}
