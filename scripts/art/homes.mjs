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
const make = (w, d, h, draw) => { const s = new Scene(400, Math.max(520, h + 260), 190, Math.max(340, h + 80)); ground(s, w, d); draw(s); return placed(s, s.finish().crop()); };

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
/** The official logo pixel by pixel, sampled from public/assets/ui/grade_logo.png: 3 is full ink, 1 and 2 are its edges. */
const LOGO = { mark: `...........................333333333333331..........................
..........................2333333333333332..........................
..........................3333333333333333..........................
.........................133333333333333331.........................
.........................233333333333333333.........................
.........................3333333333333333331........................
........................13333333333333333332........................
........................33333333333333333333........................
.......................1333333333333333333331.......................
.......................2333333333333333333332.......................
.......................33333333333333333333331......................
......................133333333333333333333332......................
......................233333333333333333333333......................
.....................13333333333333333333333331.....................
.....................23333333333333333333333332.....................
.....................33333333333333333333333333.....................
....................1333333333333333333333333332....................
....................2333333333333333333333333333....................
...................133333333333333333333333333331...................
...................233333333333333333333333333332...................
...................333333333333332233333333333333...................
..................13333333333333311333333333333331..................
..................233333333333333..333333333333333..................
..................333333333333332..1333333333333331.................
.................2333333333333331...333333333333332.................
.................333333333333333....233333333333333.................
................1333333333333331....1333333333333331................
................233333333333333......333333333333333................
................333333333333332......2333333333333331...............
...............1333333333333331.......333333333333332...............
...............333333333333333........233333333333333...............
..............1333333333333332........1333333333333331..............
..............233333333333333..........333333333333332..............
..............333333333333332..........2333333333333331.............
.............1333333333333331..........1333333333333332.............
.............233333333333333............333333333333333.............
............1333333333333332............1333333333333331............
............2333333333333331.............333333333333332............
............333333333333333..............233333333333333............
...........1333333333333332..............1333333333333331...........
...........233333333333333................333333333333333...........
...........333333333333332................2333333333333331..........
..........2333333333333331................1333333333333332..........
..........333333333333333..................233333333333333..........
.........1333333333333332..................1333333333333331.........
.........2333333333333331...................333333333333333.........
.........333333333333332....................2333333333333331........
........1333333333333331....................1333333333333332........
........333333333333333......................333333333333333........
.......1333333333333332......................1333333333333331.......
.......2333333333333331.......................333333333333332.......
.......333333333333333........................2333333333333331......
......1333333333333331........................1333333333333332......
......233333333333333..........................333333333333333......
.....1333333333333332............11............2333333333333331.....
.....2333333333333331............331............333333333333332.....
.....333333333333333............2333............233333333333333.....
....1333333333333332...........233333...........1333333333333332....
....2333333333333331..........23333332...........333333333333333....
...1333333333333332..........2333333332..........2333333333333331...
...2333333333333331.........133333333332.........1333333333333332...
...333333333333333.........13333333333331.........333333333333333...
..1333333333333332........1333333333333331........1333333333333331..
..2333333333333331........33333333333333331........333333333333333..
..333333333333333........333333333333333333........2333333333333331.
.2333333333333331.......23333333333333333333.......1333333333333332.
.333333333333333.......2333333333333333333332.......333333333333333.
1333333333333332......233333333333333333333332......2333333333333331
2333333333333331.....13333333333333333333333332......333333333333332`.split('\n'), word: `.....2233221..122222221..........1221......222222211......2222222221
...2333333331.13333333331........3332......33333333321...13333333332
..33333333331.133333333331......13333......333333333331..13333333332
.233321...121.1332...13332......233332.....3331...123331.13331111111
13331.........1332....2332.....1333333.....333......2333.1333.......
2333..........1332....2332.....23322331....333......13331133311111..
3332..........1332...13331.....333.1332....333.......33311333333331.
3332....22222.13333333333.....1332..333....333.......33311333333331.
3332...133333.1333333332......2331..2331...333.......33311333222221.
2332....33333.1333222332......333...1333...333......133311333.......
13331.....333.1332...3331....1332....2331..333......2333.1333.......
.33331....333.1332...2333....3331....1332..333....123331.1333.......
.133333333333.1332....3331..1332..22..333..333333333332..13333333333
..13333333333.1332....1333..2331.2332.2331.33333333331...13333333333
....12233221..1222.....2221.222.1222211221.222222221......2222222222`.split('\n') };
const blend = (c, k) => hex(c).map((v) => Math.round(255 + (v - 255) * (k / 3)));
/** The logo faces the viewer, not the street: along a wall it would be skewed. x, y: top left corner of the board. */
const logoBoard = (s, x, y, d) => { const w = 80, h = 98; s.group();
  for (let j = -2; j < h + 2; j++) for (let i = -2; i < w + 2; i++) { const edge = i < 0 || j < 0 || i >= w || j >= h; s.put(x + i, y + j, hex(edge ? '#0b3ea8' : '#ffffff'), d); }
  const draw = (rows, x0, y0, c) => rows.forEach((r, j) => [...r].forEach((k, i) => { if (k !== '.') s.put(x0 + i, y0 + j, blend(c, +k), d + .001); }));
  draw(LOGO.mark, x + 6, y + 5, '#0070f2'); draw(LOGO.word, x + 6, y + 79, '#5d5d5d'); };
/** Grade's own tower: narrows upwards like the mark, blue edges around light glass, the logo on the roof. */
const headquarters = () => make(58, 52, 330, (s) => { const N = 14, F = 13, BASE = 20;
  tower(s, 0, 0, 0, 58, 52, 1, BASE, { wall: '#ffffff', pitch: 8, gap: 1, sill: 2, top: 5, lit: .7 });
  cap(s, 0, 0, BASE, 58, 52, '#0070f2', '#dfe8f8'); for (const [a, b] of [[55, 8], [55, 26], [54, 46], [30, 49], [8, 49]]) { s.group(); s.blob(a, b, BASE + 3, 0, -3, 4, 3, '#3fa562', 4); }
  s.group(); for (let k = 0; k < N; k++) { const q = 3 + k * .75, z = BASE + 3 + k * F, a0 = q, b0 = q, a1 = 55 - q, b1 = 49 - q;
    s.box(a0, b0, z, a1, b1, z + F, '#0070f2', (f, u, v) => { if (f === 't') return k === N - 1 ? '#dfe8f8' : '#ffffff'; const side = f === 'r', w = Math.round(side ? b1 - b0 : a1 - a0), e = Math.min(u, w - 1 - u); if (e < 7) return e === 6 ? (side ? '#dbe6fb' : '#ffffff') : undefined;
      if (v < 2) return side ? '#d3def5' : '#ffffff'; if ((u - 7) % 6 === 0) return side ? '#a9c4ee' : '#cfe0fb'; const c = hex(glass((u - 7) % 6, v - 2, 6, F - 2, Math.floor((u - 7) / 6) + k * 17 + (side ? 90 : 0) + 5, k % 5 === 3 ? .8 : .12)); return side ? dark(c, .14) : c; }); }
  const top = BASE + 3 + N * F, q = 3 + N * .75; cap(s, q, q, top, 55 - q, 49 - q, '#ffffff', '#b9cdf0');
  const [x, y] = s.P(29, 26, top + 3); s.group(); for (const o of [-26, 24]) for (let j = -16; j < 2; j++) for (let i = 0; i < 3; i++) s.put(x + o + i, y + j, hex('#4a5c88'), 1e4); logoBoard(s, x - 40, y - 112, 2e4);
  door(s, 18, 52, 20, 16, '#0070f2'); awning(s, 18, 52, 20, 17, '#0070f2');
  tree(s, 67, 6); tree(s, 67, 24); tree(s, 67, 42); tree(s, -4, 61); bush(s, 8, 60, 5); bush(s, 50, 60, 5); lamp(s, 70, 62); });
/** A cup facing the viewer, so that it reads from any distance. x, y: the middle of its bottom. */
const bigCup = (s, x, y, d) => { const H = 28, C = hex('#fffaf0'), R = hex('#e8453c'), W = (j) => 13 + Math.round(j * 8 / H);
  s.group(); for (let j = -9; j <= 9; j++) for (let i = 0; i <= 11; i++) { const q = (i / 10.5) ** 2 + (j / 9) ** 2; if (q <= 1 && q > .34) s.put(x + 16 + i, y - 16 + j, j > 3 ? dark(C, .16) : C, d); }
  s.group(); for (let i = -24; i <= 24; i++) for (let j = -4; j <= 4; j++) if ((i / 24) ** 2 + (j / 4) ** 2 <= 1) s.put(x + i, y + j, j > 1 ? dark(C, .2) : lite(C, .2), d + .1);
  s.group(); for (let j = 0; j <= H; j++) { const w = W(j); for (let i = -w; i <= w; i++) { const dip = Math.round(4 * Math.sqrt(1 - (i / (w + .5)) ** 2)), band = j > 8 && j < 20, heart = [' ## ## ', '#######', '#######', ' ##### ', '  ###  ', '   #   '][17 - j]?.[i + 3] === '#'; const c = band ? (heart ? C : R) : C; s.put(x + i, y - j + dip - 2, i > w * .55 ? dark(c, .2) : i < -w * .7 ? lite(c, .3) : c, d + .2); } }
  s.group(); for (let i = -21; i <= 21; i++) for (let j = -5; j <= 5; j++) { const q = (i / 21.4) ** 2 + (j / 5.3) ** 2; if (q <= 1) s.put(x + i, y - H - 2 + j, q > .66 ? C : hex(j < -1 ? '#6b3f2a' : (i + 4) ** 2 / 40 + (j - 1) ** 2 / 3 < 1 ? '#e8c08a' : '#9a5f3a'), d + .3); }
  s.group(false); for (const [o, n] of [[-8, 14], [1, 19], [10, 13]]) for (let k = 0; k < n; k++) for (let i = 0; i < 3; i++) s.put(x + o + i + Math.round(Math.sin(k / 2.6 + o) * 2), y - H - 9 - k, hex(i === 2 ? '#dfe9fb' : '#ffffff'), d + .4); };
/** A round table with two stools under an umbrella, drawn to face the viewer like the cup. */
const parasol = (s, a, b, c) => { const [x, y] = s.P(a, b), d = (k) => a + b + k, disc = (cx, cy, rx, ry, col, k) => { for (let j = -ry; j <= ry; j++) for (let i = -rx; i <= rx; i++) if ((i / (rx + .3)) ** 2 + (j / (ry + .3)) ** 2 <= 1) s.put(cx + i, cy + j, col, k); }, C = hex(c), W = hex('#fff8ea');
  for (const o of [-12, 12]) { s.group(); for (let j = 0; j < 5; j++) for (let i = -2; i <= 2; i++) s.put(x + o + i, y + j - 2, hex('#a86a42'), d(3)); disc(x + o, y - 4, 4, 2, hex('#d99a5b'), d(4)); }
  s.group(); for (let j = 0; j < 9; j++) for (let i = -1; i <= 1; i++) s.put(x + i, y - j + 2, hex('#8f86ad'), d(8)); s.group(); disc(x, y - 7, 9, 3, W, d(10));
  s.group(); for (let j = 0; j < 15; j++) s.put(x, y - 8 - j, hex('#c9b99a'), d(12));
  s.group(); for (let j = 0; j <= 11; j++) { const w = Math.round(17 * Math.sqrt(1 - ((11 - j) / 12) ** 2)); for (let i = -w; i <= w; i++) { const k = Math.floor((i / (w + .5) + 1) * 3.5); if (j === 11 && (i + 40) % 5 === 0) continue; const col = k % 2 ? W : C; s.put(x + i, y - 31 + j, i > w * .5 ? dark(col, .16) : i < -w * .5 ? lite(col, .16) : col, d(20)); } } s.put(x, y - 32, W, d(20)); };
/** The café: people know it by the cup on the roof, so it needs no words. */
const cafe = () => make(40, 34, 90, (s) => { const wall = '#3fa79b', red = '#e8453c', cream = '#fff8ea';
  s.group(); s.box(0, 0, 0, 40, 34, 30, wall, (f, u, v) => (f === 't' ? undefined : v < 4 ? (f === 'l' ? '#8a5a44' : '#6d4540') : v % 5 === 0 ? dark(hex(wall), f === 'l' ? .12 : .36) : undefined));
  // Cakes on the shelf and warm light behind the glass.
  const show = (u, v, w, h) => (u === 0 || u === w - 1 || v === 0 || v === h - 1 || u % 9 === 0 ? cream : v < 4 ? ['#e8a02e', '#f3c07a', '#d9704a', '#8a4b3c'][(u >> 1) % 4] : v === 4 ? '#c98f63' : (u + v) % 11 < 2 ? '#fff8d8' : '#ffdf86');
  s.group(); s.box(2, 34, 6, 21, 35, 22, cream, (f, u, v) => (f === 'l' ? show(u, v, 19, 16) : undefined));
  s.group(); s.box(40, 3, 6, 41, 31, 22, cream, (f, u, v) => (f === 'r' ? show(u, v, 28, 16) : undefined));
  door(s, 26, 34, 10, 20, '#c8453c');
  const stripe = (k) => ((k >> 2) % 2 ? cream : undefined);
  s.group(); for (let k = 0; k < 3; k++) s.box(0, 34, 26 - k * 1.5, 40, 36 + k * 1.5, 28 - k * 1.5, red, (f, u) => (f !== 'r' ? stripe(u) : undefined));
  s.group(); for (let k = 0; k < 3; k++) s.box(40, 0, 26 - k * 1.5, 42 + k * 1.5, 34, 28 - k * 1.5, red, (f, u, v) => (f !== 'l' ? stripe(f === 't' ? v : u) : undefined));
  cap(s, 0, 0, 30, 40, 34, cream, '#b98a68');
  s.group(); s.box(2, 35, 2, 21, 37, 5, '#9a5f3a'); for (let i = 0; i < 5; i++) { s.group(); s.blob(4 + i * 4, 37, 5, 0, -2, 3, 3, i % 2 ? '#ff8fa3' : '#58c070', 4); }
  const [x, y] = s.P(20, 18, 34); bigCup(s, x, y, 1e4);
  parasol(s, 52, 6, red); parasol(s, 52, 27, '#ffc83d');
  s.group(); s.box(22, 44, 0, 29, 46, 11, '#8a5a44', (f, u, v) => (f === 'l' && u > 0 && u < 6 && v > 1 && v < 10 ? (v === 7 || v === 5 && u < 5 || v === 3 && u > 1 ? cream : '#3a3f4e') : undefined));
  tree(s, -4, 42); bush(s, 43, 45, 4); lamp(s, 12, 46); });
/** A rocket on its pad, facing the viewer. x, y: the middle of its bottom. */
const rocket = (s, x, y, d) => { const W = hex('#ffffff'), R = hex('#e8453c'), G = hex('#ffc83d'), H = 62, half = (j) => (j < 8 ? 7 + (j >> 2) : j < 38 ? 10 : Math.round(10 * Math.sqrt(Math.max(0, 1 - ((j - 38) / 25) ** 2))));
  s.group(); for (const side of [-1, 1]) for (let j = 0; j < 24; j++) { const w = j < 6 ? 9 : Math.round(9 * (1 - (j - 6) / 18)); for (let i = 0; i <= w; i++) s.put(x + side * (8 + i), y - j + (i > 5 ? 2 : 0), side > 0 ? dark(R, .22) : R, d); }
  s.group(); for (let j = -5; j < 1; j++) for (let i = -5; i <= 5; i++) s.put(x + i, y - j, hex(i > 2 ? '#5b5578' : '#8f86ad'), d + .1);
  s.group(); for (let j = 0; j <= H; j++) { const w = half(j); for (let i = -w; i <= w; i++) { const c = j > 47 ? R : j > 43 && j < 47 ? G : j > 10 && j < 14 ? R : W; s.put(x + i, y - j, i > w * .45 ? dark(c, .2) : i < -w * .6 ? lite(c, .3) : c, d + .2); } }
  s.group(); for (let j = -6; j <= 6; j++) for (let i = -6; i <= 6; i++) { const q = i * i + j * j; if (q < 42) s.put(x + i, y - 31 + j, q > 22 ? G : hex(i + j < -3 ? '#eaf8ff' : '#6fb4e0'), d + .3); }
  s.group(); for (let j = 0; j < 18; j++) for (let i = -1; i <= 1; i++) s.put(x + i, y - j + 1, i > 0 ? dark(R, .22) : R, d + .4); };
/** The venture fund: a marble temple of money with a start-up ready to take off from its roof. */
const fund = () => make(46, 38, 150, (s) => { const stone = '#f3ecdf', night = '#2f2a5c', gold = '#ffc83d';
  for (let k = 0; k < 3; k++) { s.group(); s.box(-1 + k, -1 + k, k * 3, 50 - k * 2, 43 - k * 2, k * 3 + 3, '#e2d8ca'); }
  s.group(); s.box(4, 4, 9, 40, 32, 39, night, (f, u, v) => (f === 't' ? undefined : u % 9 < 2 || v < 2 || v > 26 ? undefined : glass(u % 9, v - 2, 9, 25, ((u / 9) | 0) + (f === 'r' ? 30 : 0) + 4, .75)));
  s.group(); s.box(18, 32, 9, 27, 33, 30, gold, (f, u, v) => (f === 'l' && u !== 0 && u !== 8 && u !== 4 && v < 19 ? '#5a3d2a' : undefined));
  // Columns along both streets.
  const post = (a, b) => { s.group(); s.box(a - .5, b - .5, 9, a + 4.5, b + 4.5, 12, '#ffffff'); s.group(); s.box(a, b, 12, a + 4, b + 4, 36, stone, (f, u) => (f !== 't' && u % 2 ? dark(hex(stone), f === 'l' ? .12 : .34) : undefined)); s.group(); s.box(a - .5, b - .5, 36, a + 4.5, b + 4.5, 39, gold); };
  for (const b of [2, 13, 24]) post(41, b); for (const a of [1, 11, 31, 41]) post(a, 34);
  s.group(); s.box(-1, -1, 39, 47, 40, 48, stone, (f, u, v) => (f === 't' ? undefined : v === 0 || v === 8 ? '#ffffff' : v > 2 && v < 6 && u % 6 > 1 && u % 6 < 5 ? gold : undefined));
  cap(s, -1, -1, 48, 47, 40, '#ffffff', '#4a4486');
  // The launch pad.
  s.group(); s.box(11, 8, 51, 35, 30, 55, '#8f86ad', (f, u, v) => (f !== 't' ? ((u >> 2) % 2 ? gold : '#2b2146') : (u - 11.5) ** 2 + (v - 10.5) ** 2 < 85 && (u - 11.5) ** 2 + (v - 10.5) ** 2 > 60 ? '#ffffff' : undefined));
  s.group(); s.box(13, 25, 55, 16, 28, 100, '#e8453c', (f, u, v) => (f === 't' ? undefined : v % 7 === 0 || u === v % 3 ? undefined : '#8f2438')); s.group(); s.box(16, 25, 88, 25, 27, 91, '#e8453c'); s.group(); s.box(16, 25, 72, 25, 27, 75, '#e8453c');
  const [x, y] = s.P(24, 20, 60); rocket(s, x + 2, y + 2, 1e4);
  s.group(false); for (const [i, j, r] of [[-15, 3, 5], [16, 4, 5], [-7, 6, 5], [8, 7, 5], [0, 8, 5]]) for (let b = -r; b <= r; b++) for (let a = -r; a <= r; a++) if (a * a + b * b * 1.6 <= r * r) s.put(x + 2 + i + a, y + 1 + j + b, hex(b > 1 ? '#d3def5' : '#ffffff'), 2e4);
  bush(s, 53, 6, 4); bush(s, 53, 20, 4); bush(s, 4, 47, 4); bush(s, 40, 47, 4); lamp(s, 13, 48); lamp(s, 32, 48); });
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
export const HOME_ART = {}; [garage, business, floor_, own, sky].forEach((f, i) => { const s = f(); HOME_ART[`home${i}`] = s; if (i) HOME_ART[`move${i}`] = moving(s); }); HOME_ART.works = works(); HOME_ART.grade = headquarters(); HOME_ART.cafe = cafe(); HOME_ART.fund = fund();
