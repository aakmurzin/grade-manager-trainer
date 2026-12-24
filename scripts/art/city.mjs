import { Scene, dark, hash, hex } from './lib.mjs'; 
// The city of free play: one picture of the ground with streets, and what stands on lots without a company.
// Everything is in iso units, see lib.mjs. src/render/city.ts reads the layout from the atlas.
export const CITY = { cols: 5, rows: 5, road: 18, lotA: 82, lotB: 70 };
const { cols, rows, road, lotA, lotB } = CITY, stepA = road + lotA, stepB = road + lotB, W = cols * stepA + road, D = rows * stepB + road;
/** Lots lie this much below the lawns of the buildings, the street is a little lower still. */
const LOT = -6, STREET = -8;

const streets = () => { const s = new Scene(2 * (W + D) + 8, W + D + 40, 2 * D + 4, 12);
  s.group(); s.box(0, 0, -22, W, D, STREET, '#6a6785', (f, u, v) => {
    if (f !== 't') return v > 11 ? '#8d89a8' : v > 9 ? undefined : v > 5 ? '#9a6a48' : hash(u >> 1, v) > .8 ? '#6f4934' : '#80553c';
    const a = u % stepA, b = v % stepB, onA = b < road, onB = a < road; // onA: a street along a
    if (onA && onB) return hash(u, v) > .985 ? '#76738f' : undefined;
    // Zebra crossings at every corner, a dashed line between them.
    if (onA) { const x = a - road; if (x > 1 && x < 7 || x > lotA - 8 && x < lotA - 2) return b > 1 && b < road - 2 && b % 4 < 2 ? '#e9e6f2' : undefined; if (b === road / 2 && x > 9 && x < lotA - 10 && x % 10 < 5) return '#f2d27a'; }
    if (onB) { const y = b - road; if (y > 1 && y < 7 || y > lotB - 8 && y < lotB - 2) return a > 1 && a < road - 2 && a % 4 < 2 ? '#e9e6f2' : undefined; if (a === road / 2 && y > 9 && y < lotB - 10 && y % 10 < 5) return '#f2d27a'; }
    return hash(u, v) > .985 ? '#76738f' : undefined; });
  for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) { const a = road + i * stepA, b = road + j * stepB; s.group(); s.box(a, b, STREET, a + lotA, b + lotB, LOT, '#c9c3d6', (f, u, v) => (f !== 't' ? undefined : u < 5 || v < 5 || u >= lotA - 5 || v >= lotB - 5 ? (u % 5 === 0 || v % 5 === 0 ? '#b8b1c8' : undefined) : hash(u >> 1, v >> 1) > .84 ? '#5fb05f' : '#6cbf6a')); }
  return s.finish().crop(); };

/** A lot without a building; its origin is the corner of the lot on the level of the lawns. */
const lot = (draw) => { const s = new Scene(420, 300, 190, 90); draw(s); return s.finish().crop(); };
const G = LOT;
const treeAt = (s, a, b, r = 0) => { s.group(); s.box(a - 1, b - 1, G, a + 1, b + 1, 6, '#9a5f3a'); for (const [x, y, w, c] of [[-5, -17, 7, '#2f8f58'], [6, -17, 7, '#3fa562'], [0, -25, 8, '#58c070']]) { s.group(); s.blob(a, b, G, x, y - r, w, w, c, 12); } };
const bushAt = (s, a, b, r = 5) => { s.group(); s.blob(a, b, G, 0, -r, r + 2, r, '#3fa562', 6); };
const bench = (s, a, b) => { s.group(); s.box(a, b, G, a + 10, b + 3, G + 4, '#b8743f', (f, u, v) => (f !== 't' && v < 3 && u > 1 && u < 8 ? null : undefined)); s.box(a, b, G + 4, a + 10, b + 1, G + 9, '#c98848', (f, u, v) => (v === 2 ? '#8a5230' : undefined)); };
const flowers = (s, a, b, w, d) => { s.group(); s.box(a, b, G, a + w, b + d, G + 2, '#4f9a55', (f, u, v) => (f === 't' && (u + v) % 2 === 0 ? ['#e8453c', '#ffd24a', '#ffffff', '#ff8ab0'][Math.floor(hash(u, v) * 4)] : undefined)); };
const flat = (s, a, b, a1, b1, col, tex) => { s.group(false); s.box(a, b, G, a1, b1, G + .5, col, tex); };

const park = () => lot((s) => {
  const sand = (f, u, v) => (hash(u, v) > .9 ? '#e0cba0' : undefined);
  flat(s, 5, 31, 77, 38, '#ecdcb6', sand); flat(s, 37, 5, 45, 65, '#ecdcb6', sand); flat(s, 28, 23, 54, 46, '#ecdcb6', sand);
  s.group(); s.box(32, 27, G, 50, 42, G + 5, '#e6e2ee', (f, u, v) => (f === 't' && u > 1 && u < 16 && v > 1 && v < 13 ? ((u + v) % 6 < 1 ? '#d9f4ff' : '#6fc0ec') : undefined));
  s.group(); s.box(39, 33, G + 5, 43, 37, G + 14, '#e6e2ee'); s.group(false); s.blob(41, 35, G + 14, 0, -4, 6, 4, '#a9e0fa', 4); s.blob(41, 35, G + 14, 0, -9, 3, 4, '#d9f4ff', 5);
  treeAt(s, 14, 13); treeAt(s, 28, 9, 3); treeAt(s, 66, 11, 2); treeAt(s, 11, 57); treeAt(s, 70, 26); treeAt(s, 56, 58, 2); treeAt(s, 72, 56);
  flowers(s, 16, 20, 12, 6); flowers(s, 54, 18, 10, 6); flowers(s, 18, 48, 12, 6); bench(s, 20, 27); bench(s, 60, 27); bushAt(s, 30, 58, 4); bushAt(s, 60, 48, 4); });
const free = (k) => () => lot((s) => {
  const spots = [[[14, 14], [64, 12], [16, 54]], [[62, 16], [20, 12], [66, 52]]][k];
  spots.forEach(([a, b], i) => treeAt(s, a, b, i)); bushAt(s, 38, 12, 4); bushAt(s, k ? 14 : 68, 40, 5); bushAt(s, 48, 58, 4); flowers(s, k ? 24 : 42, 28, 12, 6);
  // A board that waits for a new company.
  s.group(); s.box(30, 46, G, 31, 47, 10, '#8a5230'); s.box(46, 46, G, 47, 47, 10, '#8a5230'); s.group(); s.box(27, 47, 4, 50, 48, 17, '#fff8ea', (f, u, v) => (f === 'l' && (u - 11) ** 2 < 2 && v > 2 && v < 10 || f === 'l' && v > 4 && v < 8 && u > 7 && u < 15 ? '#0351ff' : undefined)); });

/** `back`: drives towards a = 0, so we see its rear. */
const car = (col, back, van) => () => { const s = new Scene(120, 90, 50, 45), L = van ? 24 : 20, w = 9, win = (u, v) => ((u + v) % 7 < 2 ? '#d9f4ff' : '#7cc0ea');
  s.group(); s.box(1, 1, 0, L - 1, w, 2, '#4a4668'); s.group();
  s.box(0, 0, 2, L, w, 7, col, (f, u, v) => (f === 'r' ? (v > 1 && v < 4 && (u < 2 || u > 6) ? (back ? '#e8453c' : '#ffe9a0') : v === 0 ? dark(hex(col), .5) : undefined) : v === 0 ? dark(hex(col), .3) : undefined));
  if (van) s.box(back ? 4 : 0, 0, 7, back ? L : L - 4, w, 16, '#fff8ea', (f, u, v) => (f === 'l' && v > 2 && v < 5 ? col : f === 'r' && !back && v > 2 && v < 8 && u > 0 && u < 8 ? win(u, v) : undefined));
  else s.box(back ? 3 : 5, 1, 7, back ? 14 : 16, w - 1, 12, col, (f, u, v) => (f !== 't' && v < 4 && u > 0 && u < (f === 'l' ? 10 : 6) && !(f === 'l' && u === 5) ? win(u, v) : undefined));
  for (const a of [3, L - 7]) { s.group(); s.box(a, w, 0, a + 4, w + .6, 4, '#2b2146', (f, u, v) => (f !== 'l' ? undefined : (u === 0 || u === 3) && (v === 0 || v === 3) ? null : u > 0 && u < 3 && v > 0 && v < 3 ? '#d5dcec' : undefined)); }
  return s.finish().shadow([[-1, 0, L + 1, w + 2]]).crop(); };
export const CARS = [['#e8453c', 0], ['#3f8cff', 0], ['#ffc83d', 1], ['#3fa79b', 0]];

export const CITY_ART = { streets, park, lot0: free(0), lot1: free(1) };
CARS.forEach(([c, van], i) => { CITY_ART[`car${i}`] = car(c, false, van); CITY_ART[`car${i}_back`] = car(c, true, van); });
/** The button that opens the city. */
CITY_ART.icon = () => { const s = new Scene(80, 80, 30, 50); s.group(); s.box(0, 0, 0, 5, 5, 20, '#4659ab', (f, u, v) => (f !== 't' && v % 3 === 1 && u % 2 === 0 ? '#ffdf86' : undefined)); s.group(); s.box(6, 0, 0, 11, 5, 12, '#f6dfb4', (f, u, v) => (f !== 't' && v % 3 === 1 && u % 2 === 0 ? '#6fb4e0' : undefined)); s.group(); s.box(0, 6, 0, 5, 10, 8, '#e08a5c', (f, u, v) => (f !== 't' && v % 3 === 1 && u % 2 === 0 ? '#ffdf86' : undefined)); return s.finish().crop(); };
