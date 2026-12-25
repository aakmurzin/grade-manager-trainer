import { hex, dark, lite, hash } from './lib.mjs'; import { draw } from './ui.mjs';
// The café from inside, for the mini-game: flat, seen from behind the counter. Guests are the people of the office.
const W = 240;
export const canvas = (w, h) => { const c = new Array(w * h).fill(null); return { w, h, c, px(x, y, col) { if (x >= 0 && y >= 0 && x < w && y < h) c[y * w + x] = Array.isArray(col) ? col : hex(col); }, box(x, y, bw, bh, col, line = true) { for (let j = 0; j < bh; j++) for (let i = 0; i < bw; i++) this.px(x + i, y + j, line && (!i || !j || i === bw - 1 || j === bh - 1) ? '#2b2146' : typeof col === 'function' ? col(i, j) : col); } }; };
const room = () => { const H = 104, s = canvas(W, H), cream = '#fff3d9';
  s.box(0, 0, W, H, (x, y) => (y > 70 ? (y === 71 ? '#8a5a44' : x % 12 === 0 ? '#a86a42' : '#c98f63') : y % 24 === 0 || (x + (((y / 24) | 0) % 2) * 12) % 24 === 0 ? '#f3e2bd' : cream), false);
  // Street behind two windows.
  for (const x0 of [6, 166]) { s.box(x0, 12, 68, 46, '#fffdf2'); s.box(x0 + 4, 16, 60, 38, (x, y) => (x === 29 || x === 30 ? '#fffdf2' : (x + y) % 26 < 3 && y < 26 ? '#d9f4ff' : y > 30 ? '#6cbf6a' : y > 28 - Math.floor(hash((x / 9) | 0, x0) * 16) ? ((x >> 1) % 3 === 0 && y % 5 < 2 ? '#fff0b0' : '#b8a6d8') : '#8fd3f4'));
    s.box(x0 - 3, 6, 74, 11, (x) => ((x >> 3) % 2 ? '#fff8ea' : '#e8453c')); s.box(x0 - 2, 56, 72, 5, '#c98f63'); }
  // Menu board and a shelf with cups between them.
  s.box(84, 8, 72, 32, (x, y) => { const row = (y - 5) % 8, n = ((y - 5) / 8) | 0; if (x < 3 || x > 68 || y < 3 || y > 28) return '#8a5a44'; if (row >= 0 && row < 2 && n < 3) { if (x > 7 && x < 34 + hash(n, 4) * 14) return '#fff8ea'; if (x > 56 && x < 64) return '#ffc83d'; } return '#3a3f4e'; });
  s.box(84, 56, 72, 5, '#9a5f3a'); [['#e8453c', 88], ['#fff8ea', 101], ['#3fa79b', 114], ['#ffc83d', 127], ['#fff8ea', 140]].forEach(([c, x]) => { s.box(x, 47, 9, 10, (i) => (i < 3 ? lite(hex(c), .4) : c)); s.box(x + 8, 49, 4, 5, (i) => (i < 3 ? c : c)); });
  for (const x of [80, 158]) { s.box(x, 0, 2, 12, '#4a4668', false); for (let j = 0; j < 7; j++) for (let i = -2 - j; i <= 3 + j; i++) s.px(x + i, 12 + j, j === 6 ? '#fff0b0' : i > j ? '#c22f4c' : '#e8453c'); }
  return s; };
const counter = () => { const s = canvas(W, 30); s.box(0, 0, W, 30, (x, y) => (y === 0 ? '#2b2146' : y < 4 ? '#ffe9c4' : y < 7 ? '#e0a868' : y === 7 ? '#2b2146' : x % 24 === 0 ? '#2c756f' : y === 9 ? '#6fc9bd' : y > 26 ? '#2c756f' : '#3fa79b'), false); return s; };
const bean = (x, y) => [[x + 1, y, 5, 8, '#8a5230'], [x, y + 1, 7, 6, '#8a5230'], [x + 3, y + 1, 1, 6, '#4f2a18'], [x + 1, y + 1, 1, 2, '#c08552']];
export const CAFE_ART = {
  room, counter,
  coffee: () => draw(28, 28, [...bean(4, 5), ...bean(14, 3), ...bean(9, 14), ...bean(18, 15)]),
  milk: () => draw(28, 28, [[10, 2, 8, 3, '#0351ff'], [9, 5, 10, 2, '#dfe9fb'], [8, 7, 12, 2, '#ffffff'], [7, 9, 14, 17, '#ffffff'], [18, 9, 3, 17, '#d3def5'], [7, 14, 14, 7, '#6fc1ff'], [18, 14, 3, 7, '#4a9be0'], [11, 15, 3, 5, '#ffffff'], [10, 17, 5, 2, '#ffffff']]),
  choco: () => draw(28, 28, [[4, 4, 20, 20, '#8a4b2c'], ...[0, 1, 2].flatMap((i) => [0, 1].flatMap((j) => [[5 + i * 6 + i, 5 + j * 7, 5, 5, '#a8623c'], [5 + i * 6 + i, 5 + j * 7, 5, 1, '#c98858']])), [4, 18, 20, 7, '#e8453c'], [4, 18, 20, 1, '#ff8f7a'], [9, 21, 10, 2, '#fff3b8']]),
  ice: () => draw(28, 28, [[4, 11, 13, 13, '#a8e0fb'], [5, 12, 11, 2, '#ffffff'], [5, 12, 2, 8, '#ffffff'], [14, 14, 2, 9, '#6fb4e0'], [13, 3, 11, 11, '#c9f0ff'], [14, 4, 9, 2, '#ffffff'], [14, 4, 2, 6, '#ffffff'], [21, 6, 2, 7, '#7cc0ea']]),
  /** Glass 40x44; what is in it shows through the hole and is painted by the screen. */
  cup: () => { const s = canvas(46, 46); for (let y = 0; y < 44; y++) { const d = Math.floor(y / 11), x0 = 2 + d, x1 = 37 - d; for (let x = x0; x <= x1; x++) if (x === x0 || x === x1 || y === 0 || y === 43) s.px(x, y, '#2b2146'); else if (x === x0 + 1 || x === x1 - 1 || y > 39 || y === 1) s.px(x, y, '#eaf6ff'); else if (x === x0 + 4 && y > 5 && y < 34) s.px(x, y, [255, 255, 255, 170]); } for (let y = 10; y < 30; y++) for (let x = 35; x < 46; x++) { const q = ((x - 36) / 8.5) ** 2 + ((y - 19.5) / 9.5) ** 2; if (x > 36 && q <= 1 && q > .3) s.px(x, y, q > .78 || q < .42 ? '#2b2146' : '#eaf6ff'); } return s; },
};
