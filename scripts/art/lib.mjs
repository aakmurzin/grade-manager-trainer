import zlib from 'node:zlib'; import fs from 'node:fs';
export const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const mix = (a, b, t) => a.map((v, i) => Math.round(v + (b[i] - v) * t));
// Hue-shifted ramp: light goes warm, dark goes to indigo — never plain black/white.
export const lite = (c, t = 0.28) => mix(c, [255, 246, 208], t);
export const dark = (c, t = 0.26) => mix(c, [46, 30, 84], t);
export const ink = (c) => mix(c, [30, 20, 52], 0.72);
export const U = 12; // iso units per tile; 1 unit = 2px across, 1px down. One tile = 48x24, same as TILE_W/TILE_H.
export const hash = (x, y) => { let n = (x * 374761393 + y * 668265263) | 0; n = Math.imul(n ^ (n >>> 13), 1274126177); return ((n ^ (n >>> 16)) >>> 0) / 4294967296; };

/** The official Grade mark: is the point (0..1 across, 0..1 down) blue? Traced from public/assets/ui/grade_logo_sm.png. */
export const gradeMark = (x, y) => { const d = Math.abs(x - .5); if (x < 0 || x > 1 || y < 0 || y > 1 || d > .1 + .4 * y) return false; if (y > .79 && d < .186 * (y - .79) / .21) return true; return !(y > .29 && d < .25 * (y - .29) / .71); };

export class Scene {
  constructor(w, h, cx, cy) { Object.assign(this, { w, h, cx, cy, id: 1 }); const n = w * h; this.c = new Array(n).fill(null); this.d = new Float32Array(n).fill(-1e9); this.g = new Int32Array(n); this.f = new Uint8Array(n); this.noInk = new Set(); }
  group(ink = true) { this.id++; if (!ink) this.noInk.add(this.id); return this.id; }
  put(x, y, c, d, face = 0) { if (x < 0 || y < 0 || x >= this.w || y >= this.h || !c) return; const i = y * this.w + x; if (d < this.d[i]) return; this.d[i] = d; this.c[i] = c; this.g[i] = this.id; this.f[i] = face; }
  P(a, b, z = 0) { return [Math.round(this.cx + 2 * (a - b)), Math.round(this.cy + a + b - z)]; }
  // tex(face, u, v) -> colour | undefined(base) | null(hole). faces: t(a,b) l(a,z) r(b,z)
  box(a0, b0, z0, a1, b1, z1, col, tex) {
    const base = typeof col === 'string' ? hex(col) : col, T = lite(base), L = base, R = dark(base);
    const x0 = Math.floor(this.cx + 2 * (a0 - b1)), x1 = Math.ceil(this.cx + 2 * (a1 - b0)), y0 = Math.floor(this.cy + a0 + b0 - z1), y1 = Math.ceil(this.cy + a1 + b1 - z0);
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
      const dx = Math.floor((x - this.cx) / 2) + 0.5, yy = y - this.cy + 0.5;
      const ta = (yy + z1 + dx) / 2, tb = (yy + z1 - dx) / 2;
      let face, u, v, d, c;
      if (ta >= a0 && ta < a1 && tb >= b0 && tb < b1) { face = 't'; u = ta - a0; v = tb - b0; d = ta + tb + z1; c = T; }
      else {
        const la = dx + b1, lz = la + b1 - yy;
        if (la >= a0 && la < a1 && lz >= z0 && lz <= z1) { face = 'l'; u = la - a0; v = Math.min(lz, z1 - .5) - z0; d = la + b1 + lz; c = L; }
        else { const rb = a1 - dx, rz = a1 + rb - yy; if (rb >= b0 && rb < b1 && rz >= z0 && rz <= z1) { face = 'r'; u = rb - b0; v = Math.min(rz, z1 - .5) - z0; d = a1 + rb + rz; c = R; } else continue; }
      }
      if (tex) { const k = tex(face, Math.floor(u), Math.floor(v), T, L, R); if (k === null) continue; if (k !== undefined) c = typeof k === 'string' ? hex(k) : k; }
      this.put(x, y, c, d, face === 't' ? 1 : face === 'l' ? 2 : 3);
    }
  }
  // billboard from rows of palette keys, feet at (a,b,z); anchor = bottom centre
  sprite(rows, pal, a, b, z = 0, { flip = false, dx = 0, bias = 0 } = {}) {
    const [px, py] = this.P(a, b, z), h = rows.length, w = Math.max(...rows.map((r) => r.length));
    rows.forEach((r, j) => { for (let i = 0; i < w; i++) { const k = r[flip ? w - 1 - i : i]; const c = pal[k]; if (c) this.put(px - (w >> 1) + i + dx, py - h + 1 + j, typeof c === 'string' ? hex(c) : c, a + b + z + (h - 1 - j) + bias); } });
  }
  // shaded blob in 4 flat tones, lit from top-left
  blob(a, b, z, ox, oy, rx, ry, col, bias = 0) {
    const c = hex(col), [px, py] = this.P(a, b, z), ramp = [lite(c, .42), lite(c, .18), c, dark(c, .3)];
    for (let y = -ry; y <= ry; y++) for (let x = -rx; x <= rx; x++) { const q = (x / (rx + .3)) ** 2 + (y / (ry + .3)) ** 2; if (q > 1) continue; const l = (x / rx) * .55 + (y / ry) * .85 + ((x + y) & 1 ? .07 : -.07); this.put(px + ox + x, py + oy + y, ramp[l < -.62 ? 0 : l < -.12 ? 1 : l < .5 ? 2 : 3], a + b + z - oy - y + bias); }
  }
  finish() {
    const { w, h } = this, out = this.c.slice();
    const at = (x, y) => (x < 0 || y < 0 || x >= w || y >= h ? -1 : y * w + x);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const i = y * w + x, c = this.c[i]; if (!c) continue; const g = this.g[i];
      let line = false;
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const j = at(x + dx, y + dy); if (j < 0) continue; if (!this.c[j]) line = true; else if (this.g[j] !== g && this.d[i] > this.d[j] + .01 && !(this.noInk.has(g))) line = true; }
      if (line && !this.noInk.has(g)) { out[i] = ink(c); continue; }
      const up = at(x, y - 1);
      if (up >= 0 && this.g[up] === g && this.f[up] === 1 && this.f[i] > 1) out[i] = lite(c, .38); // lit rim under every top face
    }
    this.c = out; return this;
  }
  // translucent floor shadow under everything already drawn; rects are in iso units
  shadow(rects) {
    for (let y = 0; y < this.h; y++) for (let x = 0; x < this.w; x++) {
      const i = y * this.w + x; if (this.c[i]) continue;
      const dx = Math.floor((x - this.cx) / 2) + .5, yy = y - this.cy + .5, a = (yy + dx) / 2, b = (yy - dx) / 2;
      if (rects.some(([a0, b0, a1, b1]) => a >= a0 && a < a1 && b >= b0 && b < b1)) this.c[i] = [46, 30, 84, 88];
    }
    return this;
  }
  // crop to content; returns origin (iso 0,0,0) inside the cropped image
  crop() {
    let x0 = this.w, y0 = this.h, x1 = 0, y1 = 0;
    this.c.forEach((k, i) => { if (!k) return; const x = i % this.w, y = (i / this.w) | 0; x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); });
    const w = x1 - x0 + 1, h = y1 - y0 + 1, c = [];
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) c.push(this.c[y * this.w + x]);
    return { w, h, c, ox: this.cx - x0, oy: this.cy - y0 };
  }
}
/** The same drawing seen along the other wall: a and b change places, while the light still comes from the left. */
export class TurnedScene extends Scene {
  P(a, b, z = 0) { return super.P(b, a, z); }
  box(a0, b0, z0, a1, b1, z1, col, tex) {
    super.box(b0, a0, z0, b1, a1, z1, col, tex && ((f, u, v, ...tones) => (f === 't' ? tex(f, v, u, ...tones) : tex(f === 'l' ? 'r' : 'l', u, v, ...tones))));
  }
  blob(a, b, z, ox, ...rest) { super.blob(a, b, z, -ox, ...rest); }
  shadow(rects) { return super.shadow(rects.map(([a0, b0, a1, b1]) => [b0, a0, b1, a1])); }
}
export function png(file, w, h, c, scale, bg) {
  const W = w * scale, H = h * scale, raw = Buffer.alloc(H * (W * 4 + 1));
  for (let y = 0; y < H; y++) { let o = y * (W * 4 + 1) + 1; for (let x = 0; x < W; x++) { const k = c[((y / scale) | 0) * w + ((x / scale) | 0)] ?? (bg ? bg((x / scale) | 0, (y / scale) | 0) : null); if (k) { raw[o] = k[0]; raw[o + 1] = k[1]; raw[o + 2] = k[2]; raw[o + 3] = k[3] ?? 255; } o += 4; } }
  const crcT = Array.from({ length: 256 }, (_, n) => { for (let k = 0; k < 8; k++) n = n & 1 ? 0xedb88320 ^ (n >>> 1) : n >>> 1; return n >>> 0; });
  const chunk = (t, d) => { const b = Buffer.concat([Buffer.from(t), d]); let r = ~0; for (const v of b) r = crcT[(r ^ v) & 255] ^ (r >>> 8); const e = Buffer.alloc(8 + d.length + 4); e.writeUInt32BE(d.length); b.copy(e, 4); e.writeUInt32BE(~r >>> 0, 8 + d.length); return e; };
  const ih = Buffer.alloc(13); ih.writeUInt32BE(W); ih.writeUInt32BE(H, 4); ih[8] = 8; ih[9] = 6;
  fs.writeFileSync(file, Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ih), chunk('IDAT', zlib.deflateSync(raw)), chunk('IEND', Buffer.alloc(0))]));
}
