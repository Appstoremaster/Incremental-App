import { deflateSync } from "node:zlib";

const cache = new Map();

export function C(hex, alpha = 255) {
  const key = hex + ":" + alpha;
  if (cache.has(key)) return cache.get(key);
  const h = hex.replace("#", "");
  const col = [
    parseInt(h.slice(0, 2), 16),
    parseInt(h.slice(2, 4), 16),
    parseInt(h.slice(4, 6), 16),
    alpha,
  ];
  cache.set(key, col);
  return col;
}

export function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export class Px {
  constructor(w, h) {
    this.w = w;
    this.h = h;
    this.d = new Uint8ClampedArray(w * h * 4);
    // active drawing offset (used to move a sprite part, for example a head, as one block)
    this.ox = 0;
    this.oy = 0;
    // Runde 34: optionale Tiefenkarte (Stadt): Pixel bekommen die Grundlinie ihres Objekts
    this.tag = 0;
    this.depth = null;
  }

  trackDepth() {
    this.depth = new Uint16Array(this.w * this.h);
    return this;
  }

  inBounds(x, y) {
    return x >= 0 && y >= 0 && x < this.w && y < this.h;
  }

  set(x, y, col) {
    x = Math.round(x);
    y = Math.round(y);
    if (!this.inBounds(x, y)) return;
    const i = (y * this.w + x) * 4;
    const [r, g, b, a] = col;
    if (a >= 255) {
      this.d[i] = r;
      this.d[i + 1] = g;
      this.d[i + 2] = b;
      this.d[i + 3] = 255;
      if (this.depth && this.tag) this.depth[y * this.w + x] = this.tag;
      return;
    }
    if (a <= 0) return;
    const da = this.d[i + 3] / 255;
    const sa = a / 255;
    const oa = sa + da * (1 - sa);
    if (oa <= 0) return;
    this.d[i] = Math.round((r * sa + this.d[i] * da * (1 - sa)) / oa);
    this.d[i + 1] = Math.round((g * sa + this.d[i + 1] * da * (1 - sa)) / oa);
    this.d[i + 2] = Math.round((b * sa + this.d[i + 2] * da * (1 - sa)) / oa);
    this.d[i + 3] = Math.round(oa * 255);
    if (this.depth && this.tag && a >= 250) this.depth[y * this.w + x] = this.tag;
  }

  opaque(x, y) {
    x += this.ox;
    y += this.oy;
    if (!this.inBounds(x, y)) return false;
    return this.d[(y * this.w + x) * 4 + 3] > 0;
  }

  rect(x, y, w, h, col) {
    for (let yy = y + this.oy; yy < y + this.oy + h; yy++) {
      for (let xx = x + this.ox; xx < x + this.ox + w; xx++) this.set(xx, yy, col);
    }
  }

  ellipse(cx, cy, rx, ry, col, clip = null) {
    if (rx <= 0 || ry <= 0) return;
    cx += this.ox;
    cy += this.oy;
    const x0 = Math.max(0, Math.floor(cx - rx));
    const x1 = Math.min(this.w - 1, Math.ceil(cx + rx));
    const y0 = Math.max(0, Math.floor(cy - ry));
    const y1 = Math.min(this.h - 1, Math.ceil(cy + ry));
    for (let y = y0; y <= y1; y++) {
      for (let x = x0; x <= x1; x++) {
        const dx = (x - cx) / rx;
        const dy = (y - cy) / ry;
        if (dx * dx + dy * dy <= 1) {
          if (clip && !clip[y * this.w + x]) continue;
          this.set(x, y, col);
        }
      }
    }
  }

  ellipseMask(cx, cy, rx, ry) {
    cx += this.ox;
    cy += this.oy;
    const m = new Uint8Array(this.w * this.h);
    const x0 = Math.max(0, Math.floor(cx - rx));
    const x1 = Math.min(this.w - 1, Math.ceil(cx + rx));
    const y0 = Math.max(0, Math.floor(cy - ry));
    const y1 = Math.min(this.h - 1, Math.ceil(cy + ry));
    for (let y = y0; y <= y1; y++) {
      for (let x = x0; x <= x1; x++) {
        const dx = (x - cx) / rx;
        const dy = (y - cy) / ry;
        if (dx * dx + dy * dy <= 1) m[y * this.w + x] = 1;
      }
    }
    return m;
  }

  unionMask(ellipses) {
    const out = new Uint8Array(this.w * this.h);
    for (const [cx, cy, rx, ry] of ellipses) {
      const m = this.ellipseMask(cx, cy, rx, ry);
      for (let i = 0; i < m.length; i++) if (m[i]) out[i] = 1;
    }
    return out;
  }

  maskHas(mask, x, y) {
    x += this.ox;
    y += this.oy;
    return this.inBounds(x, y) && mask[y * this.w + x] === 1;
  }

  paintMask(mask, painter) {
    for (let y = 0; y < this.h; y++) {
      for (let x = 0; x < this.w; x++) {
        if (!mask[y * this.w + x]) continue;
        const col = typeof painter === "function" ? painter(x - this.ox, y - this.oy) : painter;
        if (col) this.set(x, y, col);
      }
    }
  }

  line(x0, y0, x1, y1, col, thick = 1) {
    x0 = Math.round(x0) + this.ox;
    y0 = Math.round(y0) + this.oy;
    x1 = Math.round(x1) + this.ox;
    y1 = Math.round(y1) + this.oy;
    const dx = Math.abs(x1 - x0);
    const dy = Math.abs(y1 - y0);
    const sx = x0 < x1 ? 1 : -1;
    const sy = y0 < y1 ? 1 : -1;
    let err = dx - dy;
    const off = thick <= 1 ? 0 : -(thick - 1);
    for (let guard = 0; guard < 2000; guard++) {
      for (let oy = off; oy <= 0; oy++) {
        for (let ox = off; ox <= 0; ox++) this.set(x0 + ox, y0 + oy, col);
      }
      if (x0 === x1 && y0 === y1) break;
      const e2 = 2 * err;
      if (e2 > -dy) {
        err -= dy;
        x0 += sx;
      }
      if (e2 < dx) {
        err += dx;
        y0 += sy;
      }
    }
  }

  outline(col, diagonal = true) {
    const src = new Uint8ClampedArray(this.d);
    const op = (x, y) => {
      if (x < 0 || y < 0 || x >= this.w || y >= this.h) return false;
      return src[(y * this.w + x) * 4 + 3] > 128;
    };
    const dirs = diagonal
      ? [
          [1, 0],
          [-1, 0],
          [0, 1],
          [0, -1],
          [1, 1],
          [-1, 1],
          [1, -1],
          [-1, -1],
        ]
      : [
          [1, 0],
          [-1, 0],
          [0, 1],
          [0, -1],
        ];
    for (let y = 0; y < this.h; y++) {
      for (let x = 0; x < this.w; x++) {
        const i = (y * this.w + x) * 4;
        if (src[i + 3] !== 0) continue;
        let near = false;
        for (const [dx, dy] of dirs) {
          if (op(x + dx, y + dy)) {
            near = true;
            break;
          }
        }
        if (near) this.set(x, y, col);
      }
    }
  }

  blit(sprite, ox, oy, flip = false) {
    ox += this.ox;
    oy += this.oy;
    for (let y = 0; y < sprite.h; y++) {
      for (let x = 0; x < sprite.w; x++) {
        const i = (y * sprite.w + x) * 4;
        const a = sprite.d[i + 3];
        if (a === 0) continue;
        const sx = flip ? sprite.w - 1 - x : x;
        this.set(ox + sx, oy + y, [sprite.d[i], sprite.d[i + 1], sprite.d[i + 2], a]);
      }
    }
  }

  scaled(n) {
    const out = new Px(this.w * n, this.h * n);
    for (let y = 0; y < this.h; y++) {
      for (let x = 0; x < this.w; x++) {
        const i = (y * this.w + x) * 4;
        if (this.d[i + 3] === 0) continue;
        const col = [this.d[i], this.d[i + 1], this.d[i + 2], this.d[i + 3]];
        for (let oy = 0; oy < n; oy++) {
          for (let ox = 0; ox < n; ox++) {
            const j = ((y * n + oy) * out.w + (x * n + ox)) * 4;
            out.d[j] = col[0];
            out.d[j + 1] = col[1];
            out.d[j + 2] = col[2];
            out.d[j + 3] = col[3];
          }
        }
      }
    }
    return out;
  }

  toPNG() {
    return encodePNG(this.w, this.h, this.d);
  }
}

const CRC_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    table[n] = c >>> 0;
  }
  return table;
})();

function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

function chunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const typeBuf = Buffer.from(type, "ascii");
  const crcBuf = Buffer.alloc(4);
  crcBuf.writeUInt32BE(crc32(Buffer.concat([typeBuf, data])), 0);
  return Buffer.concat([len, typeBuf, data, crcBuf]);
}

export function encodePNG(width, height, rgba) {
  const sig = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8;
  ihdr[9] = 6;
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;
  const stride = width * 4;
  const raw = Buffer.alloc((stride + 1) * height);
  for (let y = 0; y < height; y++) {
    raw[y * (stride + 1)] = 0;
    Buffer.from(rgba.buffer, rgba.byteOffset + y * stride, stride).copy(raw, y * (stride + 1) + 1);
  }
  const idat = deflateSync(raw, { level: 9 });
  return Buffer.concat([sig, chunk("IHDR", ihdr), chunk("IDAT", idat), chunk("IEND", Buffer.alloc(0))]);
}
