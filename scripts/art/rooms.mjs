import { Scene, gradeMark, hex, lite, dark, hash, U } from './lib.mjs';
export const WALL = 74, SLAB = 12, PAD = 10;
export const FONT = { G: ['.###', '#...', '#.##', '#..#', '.##.'], R: ['###.', '#..#', '###.', '#.#.', '#..#'], A: ['.##.', '#..#', '####', '#..#', '#..#'], D: ['###.', '#..#', '#..#', '#..#', '###.'], E: ['####', '#...', '###.', '#...', '####'] };
/** Three offices: warm garage start-up, mint studio with tiles, night-blue tower with marble. */
const THEME = {
  1: { wall: '#ffe3b3', panel: '#e98a68', skirt: '#b0604a', rail: '#fff4da', trim: '#fffdf2', cap: '#fff6df', slab: '#8b5a3c', win: [28, 34], floor: ['#d99a5b', '#d2914f', '#dfa468', '#cc8947'], city: 0 },
  2: { wall: '#d6efe0', panel: '#3fa79b', skirt: '#2c756f', rail: '#ffffff', trim: '#ffffff', cap: '#fff6df', slab: '#a5785c', win: [26, 36], floor: ['#fdf1dc', '#f8d3b0'], city: 8 },
  3: { wall: '#4a5aa8', panel: '#343f86', skirt: '#232a5e', rail: '#ffd24a', trim: '#c9d4ff', cap: '#ffd98a', slab: '#4b4f86', win: [8, 56], floor: ['#dfe4f6', '#ced5ee'], city: 0 },
};
/** Styles the player picks: the look replaces the building's own one. */
const brick = (a, b) => (u, z, side) => { if (z < 4 || z > 70) return; const r = z >> 2, c = hex(hash(((u + (r % 2) * 4) >> 3) + r * 31, r) > .7 ? b : a), k = z % 4 === 0 || (u + (r % 2) * 4) % 8 === 0 ? dark(c, .2) : c; return side ? dark(k, .14) : k; };
const stripes = (cols) => (u, z, side) => { const i = z > 26 && z < 44 ? Math.floor((z - 26) / 6) : -1; if (i < 0) return; const c = hex(cols[i % cols.length]); return side ? dark(c, .14) : c; };
const tubes = (u, z, side) => (z === 24 || z === 25 ? '#ff4fa8' : z === 60 || z === 61 ? '#35e6ff' : z > 21 && z < 28 ? (side ? '#5b2a78' : '#6a3088') : undefined);
/** Light and dark planks with moss between them. */
const garden = (u, z, side) => { if (z < 4 || z > 70) return; const k = Math.floor(u / 12), moss = k % 3 === 1 && z > 21; let c = moss ? hex(['#5fae55', '#4c9a48', '#7cc466'][Math.floor(hash(u >> 1, z >> 1) * 3)]) : hex(u % 4 === 0 ? '#c99a62' : '#ddb47c'); if (moss && hash(u >> 1, z) > .97) c = hex('#ffe08a'); return side ? dark(c, .14) : c; };
const cabin = (u, z, side) => { if (z < 22 || z > 70) return; const c = hex(Math.floor(u / 6) % 2 ? '#ffffff' : '#8cc7ea'); return side ? dark(c, .14) : c; };
/** Little creatures from old game machines. */
const CREATURE = ['..#..#..', '.######.', '##.##.##', '########', '.#.##.#.', '#......#'];
const creatures = (u, z, side) => { if (z < 26 || z > 66) return; const row = Math.floor((z - 26) / 10), y = 5 - ((z - 26) % 10), k = Math.floor((u + row * 6) / 12), x = (u + row * 6) % 12 - 2; if (CREATURE[y]?.[x] !== '#') return; const c = hex(['#4ade80', '#ff5d8f', '#6fe0ff', '#ffc83d'][(k + row) % 4]); return side ? dark(c, .2) : c; };
/** Paper screens in dark wooden frames. */
const screens = (u, z, side) => { if (z < 4 || z > 70) return; const c = u % 16 === 0 || z === 69 || z === 5 ? hex('#5a3a2a') : z < 20 ? hex('#a9744a') : z === 20 ? hex('#5a3a2a') : u % 16 === 8 || z % 12 === 8 ? hex('#cdb48a') : hex('#fdf5e0'); return side ? dark(c, .14) : c; };
const gilded = (u, z, side) => { if (z < 22 || z > 70) return; const x = u % 18, y = (z - 22) % 24; if (x !== 9 && Math.abs(x - 9) !== Math.floor(y / 3)) return; const c = hex('#d9a93a'); return side ? dark(c, .25) : c; };
const hull = (u, z, side) => { if (z < 4 || z > 70) return; const c = z > 26 && z < 30 ? hex('#4fd8ff') : u % 20 === 0 || z === 48 ? hex('#8c97ad') : (u % 20 === 2 || u % 20 === 18) && (z === 34 || z === 45 || z === 51 || z === 66) ? hex('#6b7690') : hex(z > 48 ? '#dfe5ef' : '#c9d2e0'); return side ? dark(c, .14) : c; };
export const STYLES = {
  eco: [1, { wall: '#ddb47c', panel: '#ddb47c', skirt: '#6b4a30', rail: '#ddb47c', trim: '#fffdf2', cap: '#8fce74', slab: '#6b4a30', win: [22, 44], floor: ['#e6c48e', '#dcb87f', '#efd0a0', '#d3ad74'], city: 2, tex: garden }],
  sea: [1, { wall: '#ffffff', panel: '#2f6fae', skirt: '#1f3f70', rail: '#ffd24a', trim: '#ffffff', cap: '#e8453c', slab: '#1f3f70', win: [30, 32], floor: ['#e9dcc4', '#dfcfb2', '#f2e7d2', '#d6c4a4'], city: 0, tex: cabin }],
  arcade: [2, { wall: '#1d1838', panel: '#2b2146', skirt: '#e8453c', rail: '#ffc83d', trim: '#ffc83d', cap: '#e8453c', slab: '#1a1430', win: [36, 26], floor: ['#3a2f63', '#c22f4c'], city: 0, tex: creatures }],
  japan: [2, { wall: '#fdf5e0', panel: '#a9744a', skirt: '#4a2f22', rail: '#5a3a2a', trim: '#5a3a2a', cap: '#c9382f', slab: '#4a2f22', win: [26, 38], floor: ['#cfd39a', '#c2c88a'], city: 3, tex: screens }],
  penthouse: [3, { wall: '#2a2340', panel: '#1c172e', skirt: '#d9a93a', rail: '#d9a93a', trim: '#d9a93a', cap: '#ffd98a', slab: '#1c172e', win: [6, 60], floor: ['#3b3354', '#2f2846'], city: 0, tex: gilded }],
  space: [3, { wall: '#c9d2e0', panel: '#8c97ad', skirt: '#4a5570', rail: '#4fd8ff', trim: '#f4f8ff', cap: '#f4f8ff', slab: '#3c4660', win: [16, 46], floor: ['#aab4c8', '#9ca7bd'], city: 0, tex: hull, stars: true }],
  loft: [1, { wall: '#c9694a', panel: '#c9694a', skirt: '#3a3040', rail: '#c9694a', trim: '#3a3040', cap: '#5a4a58', slab: '#5b4038', win: [16, 48], floor: ['#a8734a', '#9c6840', '#b27d52', '#94613c'], city: 4, tex: brick('#cf7250', '#b85c40') }],
  neon: [3, { wall: '#3a2466', panel: '#2b1a50', skirt: '#1c1138', rail: '#ff4fa8', trim: '#8f6fe0', cap: '#ff7ac0', slab: '#24183f', win: [30, 28], floor: ['#4a3a86', '#3f3076'], city: 0, tex: tubes }],
  retro: [2, { wall: '#ffe9b8', panel: '#8fcf4a', skirt: '#4f8a2c', rail: '#ffffff', trim: '#ffffff', cap: '#ff9a3d', slab: '#b86a2c', win: [44, 22], floor: ['#fff6df', '#ffb347'], city: 8, tex: stripes(['#ff8a3d', '#ffd24a', '#5fb8e8']) }],
  minimal: [2, { wall: '#f4f1fa', panel: '#e6e0f0', skirt: '#c6bcd6', rail: '#ffffff', trim: '#ffffff', cap: '#ffffff', slab: '#b9aecb', win: [14, 50], floor: ['#ffffff', '#f0ebf7'], city: 6 }],
};
function floorPix(tier, a, b, T) {
  if (tier === 1) { const row = Math.floor(b / 4), off = (row * 11) % 24, k = Math.floor((a + off) / 24); let c = hex(T.floor[Math.floor(hash(k, row) * 4)]); if (b % 4 === 0) c = dark(c, .2); else if ((a + off) % 24 === 0) c = dark(c, .26); else if (hash(a >> 2, b * 7 + k) > .86) c = dark(c, .08); return c; }
  const n = 12, i = Math.floor(a / n), j = Math.floor(b / n), x = a % n, y = b % n; let c = hex(T.floor[(i + j) % 2]);
  if (x === 0 || y === 0) return dark(c, tier === 2 ? .12 : .16);
  if (tier === 3 && (Math.abs(((a * 2 + b * 3 + Math.floor(hash(i, j) * 40)) % 37) - 18) < 1)) return dark(c, .1);
  if (x === 1 || y === 1) c = lite(c, .35);
  return c;
}
/** Marks the glass until the outlines are drawn; then it becomes a hole. */
const GLASS = '#ff00fe';
/** `cut`: windows are holes, and a picture from views.mjs shows through. Not in space, where there are stars. */
export function room(grid, tier, theme, cut = false) {
  const L = grid * U, W = 4 * L + 2 * PAD + 16, H = WALL + 2 * L + SLAB + 2 * PAD + 4, T = theme ?? THEME[tier];
  const s = new Scene(W, H, W / 2, WALL + PAD + 4);
  s.group(); s.box(0, 0, -SLAB, L, L, 0, T.slab, (f, a, b) => (f === 't' ? floorPix(tier, a, b, T) : b > SLAB - 3 ? lite(hex(T.slab), f === 'l' ? .12 : 0) : a % 24 === 0 ? dark(hex(T.slab), f === 'l' ? .3 : .5) : undefined));
  const base = (u, z, side) => { let c = hex(T.wall), p = hex(T.panel); if (side) { c = dark(c, .13); p = dark(p, .16); }
    const k = T.tex?.(u, z, side); if (k) return k;
    if (z < 4) return dark(hex(T.skirt), side ? .15 : 0);
    if (z < 20) return u % 8 === 0 ? dark(p, .16) : u % 8 === 1 ? lite(p, .16) : p;
    if (z < 22) return side ? dark(hex(T.rail), .12) : hex(T.rail);
    return z > WALL - 4 ? lite(c, .4) : u % 6 === 0 ? dark(c, .05) : c; };
  const sky = (x, z, w, h, id) => { if (x === w >> 1 || (tier < 3 && z === Math.floor(h * .62))) return hex(T.trim); if (T.stars) { const q = (x - w * .7) ** 2 + (z - h * .35) ** 2; return id === 0 && q < 26 ? (z % 3 ? '#ff9f6b' : '#ffc78f') : hash(x + id * 57, z) > .95 ? '#ffffff' : '#171c44'; } if (cut) return GLASS; const k = x + id * 31, tall = tier === 3 ? h * .55 : 22, b = 6 + T.city + Math.floor(hash(Math.floor(k / 5), 3) * tall); if (z < b) return hash(k >> 1, z >> 1) > .74 ? '#ffe9a0' : k % 5 === 0 ? '#5d86b8' : hash(Math.floor(k / 5), 9) > .5 ? '#6f9bcb' : '#7ea9d6'; if ((x + z) % 19 < 3) return '#d9f4ff'; return z > h * .75 ? '#8fd3f4' : '#aee3f8'; };
  const [wz, wh] = T.win, ww = tier === 3 ? 30 : 26, start = tier === 3 ? 4 : 30, free = L - start - 4, cnt = Math.floor((free + 6) / (ww + 6)), gap = (free - cnt * ww) / Math.max(1, cnt);
  const window_ = (u, z) => { for (let i = 0; i < cnt; i++) { const x = u - Math.round(start + gap / 2 + i * (ww + gap)), y = z - wz; if (x >= 0 && x < ww && y >= 0 && y < wh) return x < 2 || x >= ww - 2 || y < 2 || y >= wh - 2 ? (x < 1 || y >= wh - 1 ? hex(T.trim) : dark(hex(T.trim), .14)) : sky(x - 2, y - 2, ww - 4, wh - 4, i); if (x >= -1 && x <= ww && y >= -3 && y < 0) return y === -1 ? hex(T.trim) : dark(hex(T.trim), .3); } };
  s.group(); s.box(-4, -4, -SLAB, L, 0, WALL, T.wall, (f, u, v) => { // north
    if (f === 't') return T.cap; if (f === 'r') return dark(hex(T.wall), .22); u -= 4; const z = v - SLAB; if (z < 0) return dark(hex(T.slab), .3); if (u < 0) return;
    const w = window_(u, z); if (w) return w;
    if (tier < 3) { const x = u - 5, y = z - 30; if (x >= 0 && x < 20 && y >= 0 && y < 27) { if (x < 1 || x > 18 || y < 1 || y > 25) return '#a7b4cc'; for (const [nx, ny, c] of [[2, 17, '#ffd84a'], [8, 18, '#ff8fa3'], [13, 16, '#7fe0a0'], [3, 9, '#7cc7ff'], [9, 10, '#ffd84a'], [14, 8, '#ff8fa3'], [4, 3, '#7fe0a0']]) if (x >= nx && x < nx + 4 && y >= ny && y < ny + 5) return y === ny + 3 && x < nx + 3 ? dark(hex(c), .3) : c; return '#fbfdff'; } }
    return base(u, z, 0); });
  const posters = [[84, '#2f8398', '#fff6df'], [98, '#ffd24a', '#7a45c9'], [120, '#c9468f', '#ffffff']].filter(([x]) => x + 12 < L);
  s.group(); s.box(-4, -4, -SLAB, 0, L, WALL, T.wall, (f, u, v) => { // west
    if (f === 't') return T.cap; if (f === 'l') return dark(hex(T.wall), .06); u -= 4; const z = v - SLAB; if (z < 0) return dark(hex(T.slab), .45); if (u < 0) return;
    { const x = 76 - u, y = 66 - z; if (x >= 0 && x < 68 && y >= 0 && y < 30) { if (x < 1 || x > 66 || y < 1 || y > 28) return '#2b2146'; if (y > 26) return '#d5dcec'; // Grade sign
      if (gradeMark((x - 3 + .5) / 12, (y - 3 + .5) / 22)) return '#0351ff'; const i = Math.floor((x - 18) / 10), c = Math.floor(((x - 18) % 10) / 2), r = FONT['GRADE'[i]]?.[Math.floor((y - 4) / 4)]; return x >= 18 && y >= 4 && r?.[c] === '#' ? '#5d5f66' : '#ffffff'; } }
    for (const [x0, bg, fg] of posters) { const x = u - x0, y = z - 32; if (x >= 0 && x < 10 && y >= 0 && y < 24) { if (x < 1 || x > 8 || y < 1 || y > 22) return '#fff6df'; if ((x - 4.5) ** 2 + ((y - 13) / 2) ** 2 < 8) return fg; return y > 3 && y < 6 && x > 1 && x < 8 ? fg : bg; } }
    return base(u, z, 1); });
  s.finish(); const glass = String(hex(GLASS)); s.c = s.c.map((c) => (c && String(c) === glass ? null : c)); return s.crop();
}
