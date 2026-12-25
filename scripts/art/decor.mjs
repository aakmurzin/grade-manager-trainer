import { Scene, TurnedScene, hex, lite, dark, hash } from './lib.mjs';
// Furniture. Every item is drawn from its tile corner (a=b=0); a runs down-right, b down-left, 12 units per tile.
let turned = false;
/** Draws an item turned to the other wall. */
export const turn = (art) => { turned = true; try { return art(); } finally { turned = false; } };
/** What looks the same from both walls stays out. */
export const TURNING = ['cooler', 'coffee', 'bookshelf', 'sofa', 'server', 'arcade', 'conference'];
const make = (shade, draw) => { const s = new (turned ? TurnedScene : Scene)(320, 260, 160, 150); draw(s); return s.finish().shadow([shade]).crop(); };
const pot = (s, a, b, r, h, c) => { s.group(); s.box(a - r, b - r, 0, a + r, b + r, h, c, (f, u, v) => (f === 't' ? (u > 0 && v > 0 && u < 2 * r - 1 && v < 2 * r - 1 ? '#5b3630' : undefined) : v > h - 3 ? lite(hex(c), .15) : undefined)); };
const leaves = (s, a, b, list) => list.forEach(([x, y, rx, ry, c]) => { s.group(); s.blob(a, b, 0, x, y, rx, ry, c, 8); });
const chairAt = (s, a, b, c, dir) => { s.group(); s.box(a + 1, b + 1, 0, a + 7, b + 7, 8, dark(hex(c), .3), (f, u) => (f !== 't' && u > 0 && u < 5 ? null : undefined)); s.box(a, b, 8, a + 8, b + 8, 11, c); if (dir === 'n') s.box(a, b, 11, a + 8, b + 2, 23, c); if (dir === 'w') s.box(a, b, 11, a + 2, b + 8, 23, c); };

/** The Grade mark on the back of every monitor. */
const MARK = ['.#.', '.#.', '###', '#.#', '#.#'];
export const DECOR_ART = {
  flowers: () => make([2, 2, 13, 11], (s) => { pot(s, 6, 6, 4, 7, '#3f8cff'); leaves(s, 6, 6, [[-5, -11, 5, 4, '#3fa562'], [5, -11, 5, 4, '#3fa562'], [0, -14, 6, 5, '#4db868']]); [[-7, -15, '#ff5d8f'], [0, -20, '#ffd24a'], [7, -15, '#ff5d8f'], [-3, -12, '#ffffff'], [4, -11, '#ffd24a']].forEach(([x, y, c]) => { s.group(); s.blob(6, 6, 0, x, y, 2, 2, c, 20); }); }),
  plant: () => make([2, 2, 14, 11], (s) => { pot(s, 6, 6, 4, 11, '#e07848'); leaves(s, 6, 6, [[-9, -20, 6, 8, '#2f8f58'], [10, -19, 6, 8, '#2f8f58'], [0, -32, 7, 9, '#4db868'], [-6, -27, 6, 7, '#3fa562'], [7, -28, 6, 7, '#3fa562'], [1, -20, 7, 7, '#4db868']]); }),
  xmas: () => make([0, 0, 16, 13], (s) => { pot(s, 6, 6, 3, 6, '#e8453c');
    // Four skirts of branches, the lower ones wider and in front, with lights along each edge.
    const [px, py] = s.P(6, 6, 0), greens = ['#58c070', '#3fa562', '#2f8f58', '#23714a'], lights = ['#ffd24a', '#ff5d8f', '#6ff0ff', '#ffffff', '#ff9a3d'];
    [[16, 20, 16], [28, 18, 13], [39, 16, 10], [49, 14, 7]].forEach(([z, h, w], k) => { s.group(); for (let y = 0; y < h; y++) { const half = Math.round(w * (h - y) / h) + (y % 4 < 2 ? 0 : 1); for (let x = -half; x <= half; x++) { if (y === 0 && (x + 40) % 4 > 1) continue; const l = x / (half + 1), g = greens[l < -.45 ? 0 : l < .1 ? 1 : l < .6 ? 2 : 3]; s.put(px + x, py - z - y + 8, hex(y < 2 ? dark(hex(g), .25).reduce((q, c) => q + c.toString(16).padStart(2, '0'), '#') : g), 40 + k); } } });
    [[16, 16], [28, 13], [39, 10], [49, 7]].forEach(([z, w], k) => { for (let i = 0; i < 4 - (k > 2); i++) { const x = Math.round(-w * .62 + i * w * .42), y = 5 + (i % 2) * 3 - k; s.group(k < 3 && i % 2 === 0); s.blob(6, 6, 0, x, -z - y + 8, k < 3 && i % 2 === 0 ? 2 : 1, k < 3 && i % 2 === 0 ? 2 : 1, lights[(i + k * 2) % 5], 60); } });
    s.group(); ['.....#.....', '.....#.....', '....###....', '....###....', '###########', '.#########.', '..#######..', '...#####...', '..#######..', '..###.###..', '.##.....##.'].forEach((r, j) => [...r].forEach((c, i) => { if (c === '#') s.put(px - 5 + i, py - 65 + j, hex(i < 5 ? '#fff0a0' : '#ffc83d'), 200); }));
    s.group(); s.box(9, 7, 0, 14, 12, 6, '#3f8cff', (f, u) => (u === 2 ? '#ffd24a' : undefined)); s.group(); s.box(3, 10, 0, 7, 13, 4, '#ffd24a', (f, u) => (u === 2 ? '#e8453c' : undefined)); }),
  tree: () => make([1, 1, 16, 12], (s) => { pot(s, 6, 6, 5, 10, '#f3ead8'); s.group(); s.box(5, 5, 8, 7, 7, 36, '#9a5f3a'); leaves(s, 6, 6, [[-10, -44, 9, 8, '#2f8f58'], [11, -43, 9, 8, '#2f8f58'], [0, -56, 10, 9, '#58c070'], [-6, -50, 9, 8, '#3fa562'], [8, -50, 9, 8, '#4db868'], [1, -42, 10, 7, '#3fa562']]); [[-9, -46], [6, -54], [9, -42], [-1, -44]].forEach(([x, y]) => { s.group(); s.blob(6, 6, 0, x, y, 2, 2, '#ff9a3d', 30); }); }),
  cooler: () => make([2, 2, 14, 11], (s) => { s.group(); s.box(2, 2, 0, 10, 10, 23, '#eef2fb', (f, u, v) => (f === 'l' && v > 12 && v < 20 && u > 1 && u < 6 ? (v === 16 ? (u < 4 ? '#e8453c' : '#3f8cff') : '#a9b3cf') : undefined)); s.group(); s.box(3, 3, 23, 9, 9, 37, '#6cc4f5', (f, u, v) => (f !== 't' && (v === 4 || v === 9) ? '#4a9fdb' : f === 'l' && u === 1 && v < 12 ? '#d6f3ff' : undefined)); }),
  coffee: () => make([0, 1, 16, 12], (s) => { s.group(); s.box(0, 1, 0, 12, 11, 20, '#3aa39a', (f, u, v) => (f === 'l' ? (u === 6 ? '#22665f' : v === 15 && u % 6 > 1 && u % 6 < 5 ? '#ffe9a0' : v < 2 ? '#22504f' : undefined) : undefined)); s.box(0, 0, 20, 12, 12, 22, '#f7ecd6'); s.group(); s.box(1, 2, 22, 9, 9, 38, '#c8374a', (f, u, v) => (f === 'l' ? (v < 8 && u > 1 && u < 7 ? (v < 1 ? '#8f93b8' : v < 5 && u > 2 && u < 6 ? '#fff6df' : '#3a2145') : v > 10 && v < 13 && u > 1 && u < 5 ? '#6ff0ff' : v === 11 && u === 6 ? '#4ade80' : undefined) : undefined)); s.group(); s.box(9.5, 8, 22, 12, 11, 26, '#ffd24a'); }),
  bookshelf: () => make([0, 1, 16, 8], (s) => { s.group(); const C = ['#e8453c', '#3f8cff', '#ffd24a', '#48b07a', '#c9468f', '#f7ecd6']; s.box(0, 1, 0, 12, 7, 48, '#b4683e', (f, u, v) => { if (f !== 'l' || u < 1 || u > 10 || v < 3 || v > 45) return; const k = v % 11; if (k === 2) return '#8a4b30'; const shelf = Math.floor(v / 11), top = 9 - Math.floor(hash(u, shelf) * 3); if (k > 2 && k <= top) { const c = hex(C[Math.floor(hash(u + 5, shelf + 3) * 6)]); return k === 5 ? lite(c, .35) : c; } return '#54303a'; }); s.group(); s.box(3, 2, 48, 7, 6, 51, '#ffd24a'); s.box(4, 3, 51, 6, 5, 57, '#ffe37a'); }),
  sofa: () => make([0, 1, 28, 14], (s) => { const c = '#e8a02e', k = lite(hex(c), .14); s.group(); s.box(0, 0, 2, 24, 4, 23, c); s.box(0, 0, 2, 4, 13, 16, c); s.box(4, 4, 2, 12, 13, 11, k); s.box(12, 4, 2, 20, 13, 11, k); s.box(20, 0, 2, 24, 13, 16, c); s.group(); s.box(5, 4, 11, 11, 7, 19, '#e8453c'); }),
  server: () => make([0, 0, 16, 12], (s) => { s.group(); s.box(0, 1, 0, 12, 12, 50, '#4b5080', (f, u, v) => { if (f === 'l') { if (u < 1 || u > 10 || v < 2 || v > 47) return; const r = v % 7; if (r === 2) return '#1e1b3c'; if (r === 5 && u > 1 && u < 9) return ['#4ade80', '#2c2a55', '#ffd84a', '#2c2a55', '#6ff0ff', '#2c2a55', '#4ade80'][(u + v) % 7]; return '#2f2f5e'; } if (f === 'r' && v > 32 && v < 44 && v % 2) return '#2b2a52'; }); }),
  arcade: () => make([1, 0, 15, 12], (s) => { s.group(); const c = '#7a45c9'; s.box(1, 0, 0, 11, 12, 20, c, (f, u, v) => (f === 'l' && v > 5 && v < 13 && u > 2 && u < 7 ? (v === 9 ? '#ffd84a' : '#3b1f70') : f === 'r' && (u + v) % 9 < 2 ? '#ff7ab8' : undefined)); s.box(1, 0, 20, 11, 7, 44, c, (f, u, v) => { if (f === 'l') { if (v > 17) return v === 18 ? '#3b1f70' : (u % 3 === 1 && v > 19 && v < 23 ? '#ffffff' : '#ff4f9a'); if (u > 0 && u < 9 && v > 3) return (u + v) % 7 === 0 ? '#ffd84a' : v > 12 && u % 2 ? '#7fe0a0' : v === 5 && u > 3 && u < 7 ? '#6ff0ff' : '#141036'; } if (f === 'r' && (u + v) % 9 < 2) return '#ff7ab8'; }); s.group(); s.box(3, 9, 20, 4, 10, 24, '#e8453c'); }),
  conference: () => make([1, 1, 26, 24], (s) => { chairAt(s, 8, 0, '#3b56c4', 'n'); chairAt(s, 0, 8, '#3b56c4', 'w'); s.group(); s.box(10, 10, 0, 15, 15, 17, '#6a4334'); s.box(4, 4, 17, 22, 22, 20, '#c98452', (f, u, v, T) => (f === 't' && v % 5 === 0 && hash(u >> 3, v) > .35 ? dark(T, .1) : undefined)); s.group(); s.box(8, 8, 20, 14, 13, 21, '#d8dced'); s.box(8, 12, 21, 14, 13, 27, '#d8dced', (f, u, v) => (f === 'l' && u === 3 && v === 3 ? '#0351ff' : undefined)); s.group(); s.box(16, 14, 20, 20, 19, 21, '#ffffff', (f, u, v) => (f === 't' && v % 2 ? '#a9a6c8' : undefined)); s.group(); s.box(16, 7, 20, 18, 9, 24, '#e8453c'); }),
};

/** Kitchen sections, one tile each: they stand in a row, and what is bought replaces an empty counter. */
const section = (draw) => () => make([0, 1, 12, 13], (s) => {
  s.group(); s.box(0, 1, 0, 12, 10, 18, '#e9dcc4', (f, u, v) => (f === 'l' ? (v < 2 ? '#7a6a5a' : u === 6 && v < 16 ? '#c9b797' : v === 14 && (u === 4 || u === 8) ? '#0351ff' : undefined) : undefined));
  s.box(0, 0.5, 18, 12, 11, 20, '#8a5a3c'); draw(s);
});
const kettle = (s) => { s.group(); s.box(1, 3, 20, 5, 7, 27, '#3f8cff', (f, u, v) => (f === 'l' && v === 4 ? '#d6f3ff' : undefined)); s.box(2, 4, 27, 4, 6, 29, '#2a2f55'); };
const cookies = (s) => { s.group(); s.box(7, 4, 20, 11, 8, 26, '#e0a85c', (f, u, v) => (f !== 't' && (u * 2 + v * 3) % 5 === 0 ? '#6b3f22' : undefined)); s.box(7, 4, 26, 11, 8, 28, '#e8453c'); };
export const KITCHEN_ART = {
  empty: section(() => {}),
  kettle: section(kettle),
  cookies: section(cookies),
  both: section((s) => { kettle(s); cookies(s); }),
  coffee: section((s) => { s.group(); s.box(2, 2, 20, 10, 9, 36, '#c8374a', (f, u, v) => (f === 'l' ? (v < 8 && u > 0 && u < 7 ? (v < 1 ? '#8f93b8' : v < 5 && u > 2 && u < 6 ? '#fff6df' : '#3a2145') : v > 10 && v < 13 && u > 0 && u < 5 ? '#6ff0ff' : v === 11 && u === 6 ? '#4ade80' : undefined) : undefined)); }),
  fruit: section((s) => { s.group(); s.box(2, 3, 20, 10, 9, 23, '#ffffff'); [[-4, -6, '#ff9a3d'], [4, -6, '#4db868'], [0, -5, '#ffd24a'], [0, -10, '#e8453c']].forEach(([x, y, c], i) => { s.group(); s.blob(6, 6, 20, x, y, 3, 3, c, 12 + i); }); }),
  fridge: () => make([0, 1, 12, 13], (s) => { s.group(); s.box(0, 1, 0, 12, 11, 46, '#dfe8f5', (f, u, v) => (f === 'l' ? (v === 28 ? '#9fb0c9' : u === 1 && ((v > 18 && v < 26) || (v > 30 && v < 37)) ? '#6f7f9c' : (u === 6 || u === 7) && (v === 38 || v === 39) ? '#e8453c' : u === 9 && v === 35 ? '#ffd24a' : u > 5 && u < 9 && v > 17 && v < 22 ? '#a9d8f7' : undefined) : undefined)); }),
  lunch: () => make([0, 1, 12, 13], (s) => {
    s.group(); s.box(0, 1, 0, 12, 11, 19, '#c3c9da', (f, u, v) => (f === 'l' ? (v < 2 ? '#5a6078' : v > 3 && v < 12 && u > 1 && u < 10 ? (v === 11 ? '#eef2fb' : (u + v) % 5 === 0 ? '#ffb347' : '#3a2145') : v === 15 && u % 3 === 1 ? '#e8453c' : undefined) : undefined));
    s.box(0, 1, 19, 12, 11, 20, '#3b3f58'); s.group(); s.box(2, 3, 20, 9, 9, 27, '#e8453c', (f, u, v) => (f === 't' ? '#ffca4a' : v === 5 ? '#ff8a7a' : undefined));
    s.group(); s.blob(6, 6, 27, -1, -9, 2, 2, '#ffffff', 12); s.blob(6, 6, 27, 2, -14, 2, 2, '#ffffff', 12);
  }),
  bar: section((s) => { s.group(); s.box(1, 2, 20, 11, 8, 33, '#e3b23c', (f, u, v) => (f === 'l' ? (v < 5 && u > 0 && u < 9 ? '#3a2145' : v === 8 && u % 3 === 1 ? '#ffffff' : v === 11 ? '#fff0b8' : undefined) : undefined)); s.group(); s.box(2, 3, 33, 5, 6, 36, '#ffffff'); s.box(7, 3, 33, 10, 6, 36, '#3f8cff'); }),
};

/** Desk variants: the same bench, different owners. Desk covers 2x1 tiles, chair stands one tile behind. */
export const DESK_ART = [
  { items: ['mug', 'pizza'] },
  { items: ['lamp'] },
  { items: ['papers', 'mug'] },
  { items: ['cactus'] },
  { items: ['cans', 'papers'] },
  { items: ['duck', 'mug'] },
].map((x) => () => make([1, 1, 27, 12], (s) => {
  const col = '#b4683e', b = 0;
  s.group(); s.box(1, b, 0, 4, 11, 18, col); s.box(14, b, 0, 23, 11, 18, col, (f, u, v) => { if (f === 'l') { if (v === 5 || v === 11 || v === 17) return dark(hex(col), .4); if (v % 6 === 2 && u > 2 && u < 6) return '#ffd98a'; } });
  s.box(.5, -.5, 18, 23.5, 11.5, 21, lite(hex(col), .16), (f, u, v, T) => (f === 't' && v % 5 === 0 && hash(u >> 3, v) > .35 ? dark(T, .1) : undefined));
  s.group(); s.box(3, 2, 21, 9, 7, 23, '#b8ac9e'); s.box(1, 2, 23, 11, 4, 33, '#f1e8d4'); s.group(); s.box(2, 4, 24, 10, 8, 31, '#d8cbb4', (f, u, v) => (f === 'l' && MARK[5 - v]?.[u - 2] === '#' ? '#0351ff' : f === 'r' && v > 2 && v < 6 && u % 2 ? '#85798a' : undefined));
  for (const it of x.items) {
    s.group();
    if (it === 'mug') s.box(12, 7, 21, 14, 9, 25, '#e8453c');
    if (it === 'papers') s.box(15, 3, 21, 21, 9, 22, '#f8f5ff', (f, u, v) => (f === 't' && v % 2 && u < 5 && u > 0 ? '#a9a6c8' : undefined));
    if (it === 'pizza') s.box(14, 2, 21, 22, 10, 23, '#e9c08a', (f, u, v) => (f === 't' ? ((u - 3.5) ** 2 + (v - 3.5) ** 2 < 10 ? (hash(u, v) > .7 ? '#c23a2e' : '#ffca4a') : '#d9a868') : undefined));
    if (it === 'lamp') { s.box(17, 4, 21, 21, 8, 22, '#4a4668'); s.box(18, 5, 22, 20, 7, 34, '#ff7ab8', (f, u, v) => ([2, 3, 7, 8, 10].includes(v) ? '#ffd0f0' : undefined)); s.box(18, 5, 34, 20, 7, 36, '#4a4668'); }
    if (it === 'cactus') { s.box(17, 4, 21, 21, 8, 25, '#d9673f'); s.blob(19, 6, 25, 0, -5, 3, 6, '#4fae58', 6); s.blob(19, 6, 25, 5, -6, 2, 3, '#4fae58', 6); }
    if (it === 'cans') { s.box(11, 6, 21, 13, 8, 26, '#3f8cff', (f, u, v) => (v === 2 ? '#ffffff' : undefined)); s.group(); s.box(11, 9, 21, 13, 11, 26, '#4fae58', (f, u, v) => (v === 2 ? '#ffffff' : undefined)); }
    if (it === 'duck') { s.blob(18, 6, 21, 0, -3, 5, 3, '#ffd24a', 5); s.group(); s.blob(18, 6, 21, 3, -8, 3, 3, '#ffd24a', 9); s.blob(18, 6, 21, 7, -7, 1, 1, '#ff8a3d', 12); }
  }
}));
/** The carpet of the product team, w by h tiles. */
export const mat = (w, h) => { const s = new Scene(520, 300, 300, 20), W = w * 12, H = h * 12;
  s.group(); s.box(1, 1, -1, W - 1, H - 1, 0, '#4a63c9', (f, u, v) => { if (f !== 't') return null; const e = Math.min(u, v, W - 3 - u, H - 3 - v); return e === 0 ? '#2f3f8f' : e === 2 || e === 3 ? '#ffd24a' : (u + v) % 6 === 0 ? '#5a74d8' : undefined; });
  return s.crop(); };
/** A board with a rocket: here sits the product team. */
const ROCKET = ['...w...', '..www..', '..wbw..', '..wbw..', '..www..', '.rwwwr.', 'rrwwwrr', 'r.www.r', '...y...', '..yoy..', '...o...'];
export const TEAM_SIGN = () => make([1, 4, 11, 8], (s) => { s.group(); s.box(1, 5, 0, 2, 7, 24, '#4a4668'); s.box(10, 5, 0, 11, 7, 24, '#4a4668');
  s.group(); s.box(0, 5, 24, 12, 7, 41, '#2f3f8f', (f, u, v) => { if (f !== 'l') return; if (u === 0 || u === 11 || v === 0 || v >= 15) return '#ffd24a'; return { w: '#ffffff', b: '#3f8cff', r: '#e8453c', y: '#ffd24a', o: '#ff8a3d' }[ROCKET[13 - v]?.[u - 2]]; }); });
export const CHAIR_ART = ['#3b56c4', '#c8374a', '#2f8398'].map((c) => () => make([8, 2, 18, 10], (s) => { s.group(); s.box(11, 5, 0, 13, 7, 10, '#4a4668'); s.box(8, 7, 0, 16, 8, 2, '#4a4668'); s.box(8, 2, 10, 16, 10, 13, c); s.box(8, 0, 13, 16, 2, 27, c); }));
