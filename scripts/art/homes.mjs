import { Scene, gradeMark, hex, lite, dark, hash } from './lib.mjs'; import { FONT } from './rooms.mjs';
// Buildings of the farm, one per step of growth. Same iso units as the rooms; the sign carries the Grade logo.
const grade = (u, v) => { const i = Math.floor(u / 5); return u >= 0 && v >= 0 && FONT['GRADE'[i]]?.[4 - (v >> 1)]?.[u % 5] === '#'; };
const glass = (u, v, w, h, id, lit = .3) => (hash(id * 7 + 3, id * 13 + 5) < lit ? (v > h * .55 ? '#fff0b0' : '#ffdf86') : (u + v) % 9 < 2 ? '#d9f4ff' : v > h * .6 ? '#8fd3f4' : '#6fb4e0');
const ground = (s, w, d, col = '#d5cfe0') => { s.group(); s.box(-10, -10, -6, w + 14, d + 14, 0, '#6cbf6a', (f, u, v) => { if (f !== 't') return v > 3 ? undefined : v > 2 ? '#4f9a55' : '#9a6a48'; const a = u - 10, b = v - 10; if (a > w + 1 && a < w + 9 || b > d + 1 && b < d + 9) return (a > w + 1 && a < w + 9 ? b : a) % 8 === 0 ? dark(hex(col), .16) : col; return hash(u >> 1, v >> 1) > .82 ? '#5fb05f' : undefined; }); };
const bush = (s, a, b, r = 5) => { s.group(); s.blob(a, b, 0, 0, -r, r + 2, r, '#3fa562', 6); };
const tree = (s, a, b) => { s.group(); s.box(a - 1, b - 1, 0, a + 1, b + 1, 12, '#9a5f3a'); for (const [x, y, r, c] of [[-5, -17, 7, '#2f8f58'], [6, -17, 7, '#3fa562'], [0, -25, 8, '#58c070']]) { s.group(); s.blob(a, b, 0, x, y, r, r, c, 12); } };
const lamp = (s, a, b) => { s.group(); s.box(a, b, 0, a + 1, b + 1, 24, '#4a4668'); s.box(a - 1, b - 1, 24, a + 2, b + 2, 28, '#ffe9a0'); };
/** n floors of windows on both visible faces */
const tower = (s, a0, b0, z0, a1, b1, n, fh, o) => { for (let k = 0; k < n; k++) { const z = z0 + k * fh, hot = o.hot === k;
  s.group(o.lines !== false || hot);
  s.box(a0, b0, z, a1, b1, z + fh, o.wall, (f, u, v, T, L, R) => { if (f === 't') return k === n - 1 ? (o.roof ?? undefined) : undefined; const side = f === 'r', W = side ? b1 - b0 : a1 - a0, p = o.pitch, m = (W % p) >> 1, x = u - m, i = Math.floor(x / p), q = ((x % p) + p) % p; if (v < o.sill || v >= fh - o.top) return v === o.sill - 1 && o.ledge ? (side ? dark(hex(o.ledge), .14) : o.ledge) : undefined; if (x < 0 || i >= Math.floor(W / p) || q < o.gap || q >= p) return undefined; let c = hex(glass(q, v - o.sill, p, fh - o.sill - o.top, i + k * 17 + (side ? 90 : 0) + (o.seed ?? 0), hot ? 1 : o.lit ?? .3)); if (v === fh - o.top - 1 && !o.flat) c = lite(c, .3); return side ? dark(c, .16) : c; }); } };
const cap = (s, a0, b0, z, a1, b1, c, roof) => { s.group(); s.box(a0 - 1, b0 - 1, z, a1 + 1, b1 + 1, z + 3, c); s.group(false); s.box(a0 + 1, b0 + 1, z + 3, a1 - 1, b1 - 1, z + 3.2, roof); };
const ac = (s, a, b, z) => { s.group(); s.box(a, b, z, a + 7, b + 6, z + 6, '#dfe4f0', (f, u, v) => (f === 'l' && v > 0 && v < 5 && u > 0 && u < 6 ? (v % 2 ? '#9aa3bf' : undefined) : f === 't' && (u - 3) ** 2 + (v - 2.5) ** 2 < 6 ? '#9aa3bf' : undefined)); };
const door = (s, a, b, w, h, c = '#2b4a78') => { s.group(); s.box(a, b, 0, a + w, b + 1, h, c, (f, u, v) => (f === 'l' ? (u === 0 || u === w - 1 || v >= h - 1 || u === w >> 1 ? '#fff4da' : (u + v) % 7 < 2 ? '#d9f4ff' : '#7cc0ea') : undefined)); };
const awning = (s, a, b, w, z, c) => { s.group(); s.box(a - 2, b, z, a + w + 2, b + 7, z + 3, c, (f, u) => (f !== 'r' && (u >> 2) % 2 ? '#fff8ea' : undefined)); };
const sign = (s, a, b, z) => { s.signs = [{ a, b: b + 1, z, w: 35, v: 2, bg: '#ffffff', fg: '#5d5f66' }]; s.group(); s.box(a, b, z, a + 35, b + 1, z + 14, '#ffffff', (f, u, v) => (f !== 'l' ? undefined : gradeMark((u - 1.5) / 7, (12.5 - v) / 11) ? '#0351ff' : v >= 2 && v < 12 && grade(u - 10, v - 2) ? '#5d5f66' : undefined)); };
/** Where the name goes, so the game can write the company's own over the logo: x, y is the scene's origin in the sprite. */
const placed = (s, out) => ({ ...out, signs: (s.signs ?? []).map((o) => ({ x: out.ox, y: out.oy, ...o })) });
const make = (w, d, h, draw) => { const s = new Scene(400, 520, 190, 340); ground(s, w, d); draw(s); return placed(s, s.finish().crop()); };

const garage = () => make(40, 34, 30, (s) => { const c = '#e08a5c';
  s.group(); s.box(0, 0, 0, 40, 34, 26, c, (f, u, v) => (f !== 't' ? (v < 3 ? '#8d7a86' : v % 4 === 0 || (u + (v >> 2) % 2 * 4) % 8 === 0 ? dark(hex(c), f === 'l' ? .14 : .36) : undefined) : undefined));
  s.group(); s.box(4, 34, 0, 25, 35, 19, '#f4ead6', (f, u, v) => (f === 'l' ? (v % 4 === 0 ? '#c9b99a' : v > 12 && v < 16 && u % 5 > 0 && u > 0 && u < 20 ? '#7cc0ea' : undefined) : undefined));
  door(s, 29, 34, 8, 17, '#3f66a8');
  s.group(); s.box(40, 9, 8, 41, 24, 19, '#fff4da', (f, u, v) => (f === 'r' && u > 0 && u < 14 && v > 0 && v < 10 && u !== 7 ? (hash(u >> 3, 1) > .4 ? '#ffe49a' : '#7cc0ea') : undefined));
  cap(s, 0, 0, 26, 40, 34, '#8a4b3c', '#6d5a78'); s.group(); s.box(6, 8, 29, 12, 13, 40, '#b0604a', (f, u, v) => (v === 9 ? '#fff4da' : v % 4 === 0 ? '#8d4a3a' : undefined)); sign(s, 2, 35, 20); ac(s, 25, 12, 29);
  bush(s, 46, -2); tree(s, -4, 42); s.group(); s.box(46, 27, 0, 51, 32, 9, '#3f8f7a', (f, u, v) => (v === 7 ? '#2c6457' : undefined)); });
const business = () => make(46, 38, 60, (s) => {
  tower(s, 0, 0, 0, 46, 38, 1, 19, { wall: '#c98f63', pitch: 11, gap: 2, sill: 4, top: 4, lit: .5 });
  tower(s, 0, 0, 19, 46, 38, 2, 17, { wall: '#f6dfb4', pitch: 9, gap: 3, sill: 5, top: 3, ledge: '#fffdf2', seed: 4 });
  door(s, 17, 38, 12, 14); awning(s, 17, 38, 12, 15, '#3fa79b'); cap(s, 0, 0, 53, 46, 38, '#fff6df', '#a5919f'); ac(s, 8, 9, 56); ac(s, 26, 14, 56); sign(s, 6, 39, 39);
  tree(s, 55, 6); tree(s, -4, 46); bush(s, 4, 46, 4); bush(s, 42, 46, 4); lamp(s, 58, 46); });
const floor_ = () => make(48, 42, 110, (s) => {
  tower(s, 0, 0, 0, 48, 42, 1, 18, { wall: '#4f6f9a', pitch: 8, gap: 1, sill: 2, top: 4, lit: .4 });
  tower(s, 2, 2, 18, 46, 40, 6, 15, { wall: '#e4ecf6', pitch: 6, gap: 1, sill: 4, top: 1, ledge: '#ffffff', lit: .16, seed: 9, hot: 3 });
  door(s, 18, 42, 12, 13); awning(s, 18, 42, 12, 14, '#3f7be8'); cap(s, 2, 2, 108, 46, 40, '#ffffff', '#8f9bb8'); ac(s, 9, 9, 111); ac(s, 28, 14, 111); s.group(); s.box(20, 26, 111, 32, 34, 120, '#c4cee2');
  sign(s, 7, 40, 63.5);
  tree(s, 57, 8); tree(s, 57, 26); bush(s, 6, 50, 4); bush(s, 42, 50, 4); lamp(s, -4, 53); });
const own = () => make(64, 50, 90, (s) => {
  tower(s, 0, 0, 0, 64, 50, 1, 20, { wall: '#2c756f', pitch: 12, gap: 2, sill: 3, top: 4, lit: .7 });
  tower(s, 0, 0, 20, 64, 50, 3, 16, { wall: '#d8f0e2', pitch: 9, gap: 2, sill: 5, top: 2, ledge: '#ffffff', lit: .5, seed: 2 });
  tower(s, 0, 0, 68, 38, 50, 2, 16, { wall: '#3fa79b', pitch: 8, gap: 2, sill: 4, top: 2, ledge: '#c9f0e4', lit: .6, seed: 21 });
  cap(s, 38, 0, 68, 64, 50, '#fffdf2', '#7fc48a'); cap(s, 0, 0, 100, 38, 50, '#fffdf2', '#8aa6a4');
  for (const [a, b] of [[44, 8], [56, 10], [45, 28], [56, 40]]) { s.group(); s.blob(a, b, 71, 0, -5, 6, 5, '#3fa562', 5); } s.group(); s.box(48, 20, 71, 57, 25, 75, '#e8a02e'); 
  sign(s, 2, 44, 103); ac(s, 20, 10, 103); s.group(); s.box(4, 4, 103, 5, 5, 134, '#d5dcec'); s.box(5, 4, 122, 17, 5, 131, '#e8453c', (f, u, v) => (f === 'l' && v > 2 && v < 6 && u > 3 && u < 9 ? '#ffffff' : undefined));
  door(s, 24, 50, 16, 16); awning(s, 24, 50, 16, 17, '#e8453c'); tree(s, 73, 8); tree(s, 73, 28); tree(s, -4, 59); bush(s, 12, 58, 5); bush(s, 52, 58, 5); lamp(s, 76, 60); });
const sky = () => make(58, 52, 260, (s) => {
  tower(s, 0, 0, 0, 58, 52, 1, 22, { wall: '#232a5e', pitch: 8, gap: 1, sill: 2, top: 4, lit: .8 });
  const g = { pitch: 7, gap: 1, sill: 3, top: 0, lines: false, flat: 1 };
  s.group(); tower(s, 2, 2, 22, 56, 50, 8, 12, { ...g, wall: '#3a4b96', lit: .34, seed: 3 }); cap(s, 2, 2, 118, 56, 50, '#ffd24a', '#5868b0');
  for (const [a, b] of [[50, 10], [52, 30], [50, 44], [30, 46], [12, 47]]) { s.group(); s.blob(a, b, 121, 0, -3, 4, 3, '#3fa562', 4); }
  tower(s, 8, 8, 121, 46, 41, 7, 12, { ...g, wall: '#4659ab', lit: .4, seed: 40 }); cap(s, 8, 8, 205, 46, 41, '#ffd24a', '#6a7ac4');
  tower(s, 15, 14, 208, 38, 34, 3, 12, { ...g, wall: '#5a6fc4', lit: .5, seed: 71 }); cap(s, 15, 14, 244, 38, 34, '#ffd24a', '#7f90d8');
  s.group(); s.box(24, 22, 247, 29, 27, 256, '#c9d4ff'); s.box(26, 24, 256, 27, 25, 288, '#e8ecff', (f, u, v) => ((v >> 2) % 2 ? '#e8453c' : undefined));
  sign(s, 10, 42, 190); door(s, 20, 52, 18, 16); awning(s, 20, 52, 18, 17, '#ffd24a');
  tree(s, 67, 6); tree(s, 67, 24); tree(s, 67, 42); tree(s, -4, 61); bush(s, 8, 60, 5); bush(s, 50, 60, 5); lamp(s, 70, 62); });
/** Business centre during the fit-out: scaffolding, nets, a crane and materials */
const works = () => make(46, 38, 90, (s) => {
  tower(s, 0, 0, 0, 46, 38, 1, 19, { wall: '#b9a08c', pitch: 11, gap: 2, sill: 4, top: 4, lit: 0 });
  tower(s, 0, 0, 19, 46, 38, 1, 17, { wall: '#e8d8bc', pitch: 9, gap: 3, sill: 5, top: 3, ledge: '#fffdf2', lit: 0 });
  s.group(); for (let a = 0; a <= 44; a += 11) for (const b of [0, 36]) s.box(a, b, 36, a + 2, b + 2, 53, '#c98f63'); for (const b of [12, 24]) s.box(44, b, 36, 46, b + 2, 53, '#c98f63'); s.box(0, 36, 51, 46, 38, 53, '#d9a070'); s.box(44, 0, 51, 46, 38, 53, '#d9a070');
  for (const z of [17, 34]) { s.group(); s.box(-1, 41, z, 47, 45, z + 2, '#e8b060', (f, u) => (u % 8 === 0 ? '#a8743a' : undefined)); }
  s.group(); for (let a = -1; a < 48; a += 12) s.box(a, 44, 0, a + 1, 45, 48, '#e8a02e'); s.box(-1, 44, 26, 47, 45, 27, '#e8a02e'); s.box(-1, 44, 42, 47, 45, 43, '#e8a02e');
  s.group(); s.box(23, 45, 19, 35, 45.6, 33, '#3fa562', (f, u, v) => (f === 'l' && (u + v) % 3 === 0 ? '#2f8f58' : undefined));
  s.group(); s.box(8, 8, 36, 12, 12, 100, '#ffc83d', (f, u, v) => (f === 't' || u === 0 || u === 3 || v % 6 === 0 || u === (v % 6) - 1 ? undefined : '#8a5f1c')); s.box(-8, 9, 100, 54, 11, 104, '#ffc83d', (f, u, v) => (f !== 't' && u % 5 === v ? '#b87f14' : undefined)); s.group(); s.box(-8, 8, 94, -1, 12, 100, '#7a6c8e'); s.group(); s.box(7, 11, 92, 13, 15, 100, '#e8453c', (f, u, v) => (f === 'l' && u > 0 && u < 5 && v > 2 && v < 7 ? '#d9f4ff' : undefined)); s.group(); s.box(44, 10, 74, 45, 11, 100, '#4a4668'); s.group(); s.box(39, 7, 66, 50, 14, 74, '#c98f63');
  s.group(); s.box(53, 6, 0, 60, 16, 6, '#c8573f', (f, u, v) => (f !== 't' && (v % 3 === 0 || u % 4 === 0) ? '#e59a80' : undefined)); s.group(); s.box(53, 20, 0, 59, 27, 5, '#e9dcc0'); s.box(54, 21, 5, 58, 26, 8, '#dccba8');
  for (const [a, b] of [[-4, 48], [57, 34], [57, 46]]) { s.group(); s.box(a, b, 0, a + 4, b + 4, 1, '#4a4668'); s.box(a + 1, b + 1, 1, a + 3, b + 3, 8, '#ff8a3d', (f, u, v) => (v > 2 && v < 5 ? '#ffffff' : undefined)); } });
const wheel = (s, a, b) => { s.group(); s.box(a, b, 0, a + 6, b + 1, 6, '#2b2146', (f, u, v) => (f !== 'l' ? undefined : (u - 2.5) ** 2 + (v - 2.5) ** 2 > 11 ? null : (u - 2.5) ** 2 + (v - 2.5) ** 2 < 2 ? '#d5dcec' : undefined)); };
const truck = () => { const s = new Scene(260, 180, 130, 90); s.group(); s.box(0, 1, 3, 47, 18, 5, '#4a4668'); s.group(); s.box(0, 0, 5, 33, 19, 32, '#fff8ea', (f, u, v) => (f === 'l' ? (v < 3 ? '#e8453c' : v >= 12 && grade(u - 4, v - 12) ? '#0351ff' : v === 8 ? '#ffc83d' : undefined) : undefined)); s.group(); s.box(34, 1, 5, 47, 18, 15, '#e8453c', (f, u, v) => (f === 'r' ? (v > 1 && v < 4 && (u < 4 || u > 12) ? '#ffe9a0' : v > 4 && v < 8 && u > 4 && u < 12 ? '#8f2438' : undefined) : undefined)); s.box(34, 1, 15, 45, 18, 25, '#e8453c', (f, u, v) => (f === 'r' && u > 0 && u < 16 && v < 8 ? ((u + v) % 8 < 2 ? '#d9f4ff' : '#7cc0ea') : f === 'l' && u > 2 && u < 9 && v < 8 ? ((u + v) % 8 < 2 ? '#d9f4ff' : '#7cc0ea') : undefined)); wheel(s, 5, 19); wheel(s, 36, 19); s.signs = [{ a: 0, b: 19, z: 5, w: 33, v: 12, bg: '#fff8ea', fg: '#0351ff' }]; return placed(s, s.finish().shadow([[-1, 0, 50, 22]]).crop()); };
const boxes = () => { const s = new Scene(160, 140, 80, 70), b = (a, c, z, w, h, col = '#d99a5b') => { s.group(); s.box(a, c, z, a + w, c + w, z + h, col, (f, u, v) => (u === w >> 1 ? '#f3d9a6' : f === 'l' && v > 1 && v < 4 && u > w - 4 && u < w - 1 ? '#fff8ea' : undefined)); }; b(0, 0, 0, 11, 9); b(1, 1, 9, 9, 8, '#c98848'); b(13, 2, 0, 9, 7, '#e0a868'); b(3, 13, 0, 10, 8, '#c98848'); return s.finish().shadow([[-1, 0, 24, 25]]).crop(); };

/** Truck and boxes in front of the new building. */
const moving = (home) => { const layers = [[home, 44, 0], [boxes(), 0, home.h - 48], [truck(), 84, home.h - 40]], w = home.w + 44, h = home.h + 64, c = new Array(w * h).fill(null); for (const [s, x0, y0] of layers) for (let y = 0; y < s.h; y++) for (let x = 0; x < s.w; x++) { const k = s.c[y * s.w + x], X = x + x0, Y = y + y0; if (k && X >= 0 && Y >= 0 && X < w && Y < h && !(k[3] && c[Y * w + X])) c[Y * w + X] = k; } return { w, h, c, ox: 0, oy: 0, signs: layers.flatMap(([s, x, y]) => (s.signs ?? []).map((o) => ({ ...o, x: o.x + x, y: o.y + y }))) }; };
export const HOME_ART = {}; [garage, business, floor_, own, sky].forEach((f, i) => { const s = f(); HOME_ART[`home${i}`] = s; if (i) HOME_ART[`move${i}`] = moving(s); }); HOME_ART.works = works();
