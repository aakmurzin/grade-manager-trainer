import { hex, lite, dark } from './lib.mjs'; import { personFrame, CELL } from './people.mjs';
const K = '#2b2146';
const map = (txt, pal) => { const r = txt.slice(1).split('\n'), w = Math.max(...r.map((l) => l.length)); return { w, h: r.length, c: r.flatMap((l) => [...l.padEnd(w, '.')].map((k) => (pal[k] ? hex(pal[k]) : null))) }; };
const heart = (c) => map(`
..kkk...kkk..
.krrrk.krrrk.
krwwrrkrrrrrk
krwrrrrrrrrdk
krrrrrrrrrrdk
krrrrrrrrrrdk
.krrrrrrrrdk.
..krrrrrrdk..
...krrrrdk...
....krrdk....
.....kdk.....
......k......`, { k: K, r: c[0], d: c[1], w: '#ffffff' });
const faces = (list, W, H) => { const c = new Array(W * H).fill(null); for (const [role, name, X, Y] of list) { const s = personFrame(role, name, 'idle'); for (let y = 0; y < CELL.h; y++) for (let x = 0; x < CELL.w; x++) { const k = s.c[y * CELL.w + x], i = X + x, j = Y + y; if (k && i >= 0 && j >= 0 && i < W && j < H) c[j * W + i] = k; } } return { w: W, h: H, c }; };
const over = (a, b, X, Y) => { b.c.forEach((k, i) => { if (k) a.c[(Y + ((i / b.w) | 0)) * a.w + X + (i % b.w)] = k; }); return a; };
const plus = map(`
.kkkk.
.kggk.
kkggkk
kggggk
kggggk
kkggkk
.kggk.
.kkkk.`, { k: K, g: '#4ade80' });
const cloud = (w) => { const h = Math.round(w * .42), c = []; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const hit = [[.5, .5, .3], [.25, .7, .2], [.76, .68, .22]].some(([cx, cy, r]) => ((x - cx * w) ** 2 + ((y - cy * h) * 1.1) ** 2) < (r * w) ** 2) && y < h - 1; c.push(hit ? hex(y > h - 5 ? '#cdeafd' : '#ffffff') : null); } return { w, h, c }; };
/** Flat shapes with an automatic ink outline: [x, y, w, h, colour] in drawing order. */
export const draw = (w, h, rects) => { const c = new Array(w * h).fill(null); for (const [x, y, rw, rh, col] of rects) for (let j = y; j < y + rh; j++) for (let i = x; i < x + rw; i++) c[j * w + i] = col ? hex(col) : null; const ink = hex(K); return { w, h, c: c.map((k, n) => { if (k) return k; const x = n % w, y = (n / w) | 0; return [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => x + a >= 0 && x + a < w && y + b >= 0 && y + b < h && c[(y + b) * w + x + a]) ? ink : null; }) }; };
/** Speech bubble 24x26 over a worker, icon in the middle. */
const bubble = (bg, icon) => over(draw(24, 26, [[2, 1, 20, 19, bg], [1, 2, 22, 17, bg], [9, 20, 6, 1, bg], [10, 21, 4, 1, bg], [11, 22, 2, 1, bg], [3, 2, 18, 1, '#ffffff']]), icon, (24 - icon.w) >> 1, 2 + ((17 - icon.h) >> 1));
const coin = map(`
...kkkkk...
..kyyyyyk..
.kywykyydk.
kywykkkyydk
kyyykyyyydk
kyyykkkyydk
kyyyyykyydk
kyyykkkyydk
.kyyykyydk.
..kydddyk..
...kkkkk...`, { k: K, y: '#ffc83d', w: '#fff3b8', d: '#d8942a' });
const bug = map(`
..k.....k..
...k...k...
...krrrk...
k.krrkrrk.k
.kkrrkrrkk.
..krrkrrk..
kkkrkkkrkkk
..krrkrrk..
.kkrrkrrkk.
k.krrkrrk.k
...kkkkk...`, { k: K, r: '#ff5d73' });
const rocket = map(`
.....kkk...
....kwwwk..
...kwwbwwk.
...kwbbbwk.
...kwwbwwk.
..kkwwwwwkk
.krkwwwwwkr
.krkwwwwwkr
.kk.kwwwk.k
.....yoy...
......y....`, { k: K, w: '#fffaf0', b: '#0351ff', r: '#e8453c', y: '#ffc83d', o: '#ff8a3d' });
const PROJECT_ICONS = {
  card: draw(28, 28, [[4, 5, 18, 12, '#ffc83d'], [6, 9, 20, 14, '#fffdf6'], [9, 12, 5, 5, '#0351ff'], [16, 12, 7, 2, '#5d5f66'], [16, 15, 5, 1, '#a99db3'], [9, 19, 14, 1, '#a99db3']]),
  landing: draw(28, 28, [[2, 4, 24, 20, '#ffffff'], [2, 4, 24, 4, '#6fc1ff'], [4, 5, 2, 2, '#ff5d73'], [7, 5, 2, 2, '#ffc83d'], [10, 5, 2, 2, '#4ade80'], [5, 10, 18, 6, '#ffe3b3'], [5, 18, 8, 1, '#a99db3'], [5, 20, 6, 1, '#a99db3'], [16, 18, 7, 4, '#0351ff']]),
  bot: draw(28, 28, [[13, 1, 2, 3, '#ff5d73'], [5, 5, 18, 14, '#c9d4ff'], [2, 9, 2, 6, '#8fa0d8'], [24, 9, 2, 6, '#8fa0d8'], [8, 8, 12, 8, '#2b2146'], [10, 10, 2, 3, '#4ade80'], [16, 10, 2, 3, '#4ade80'], [9, 20, 10, 6, '#8fa0d8'], [12, 22, 4, 2, '#ffc83d']]),
  brand: draw(28, 28, [[7, 3, 14, 3, '#ff8fb8'], [4, 6, 20, 14, '#ff8fb8'], [7, 20, 10, 4, '#ff8fb8'], [7, 8, 4, 4, '#ffc83d'], [13, 6, 4, 4, '#ffffff'], [18, 10, 4, 4, '#0351ff'], [7, 15, 4, 4, '#4ade80'], [14, 14, 5, 5, '#fffaf0']]),
  shop: draw(28, 28, [[3, 9, 22, 16, '#fff6df'], [2, 3, 6, 7, '#ff5d73'], [8, 3, 6, 7, '#ffffff'], [14, 3, 6, 7, '#ff5d73'], [20, 3, 6, 7, '#ffffff'], [6, 13, 8, 8, '#6fc1ff'], [17, 13, 6, 12, '#b0604a'], [18, 19, 1, 1, '#ffc83d']]),
  app: draw(28, 28, [[7, 1, 14, 26, '#3b3560'], [9, 4, 10, 18, '#8fd3f4'], [10, 6, 3, 3, '#ff5d73'], [15, 6, 3, 3, '#ffc83d'], [10, 11, 3, 3, '#4ade80'], [15, 11, 3, 3, '#ffffff'], [10, 16, 8, 4, '#0351ff'], [13, 24, 2, 1, '#c9d4ff']]),
};
/** A round medal on a ribbon, 24x28. The colour and the sign tell which badge it is. */
const medal = (ribbon, face, sign) => { const r = draw(24, 28, [[4, 1, 6, 6, ribbon], [6, 7, 6, 4, ribbon], [14, 1, 6, 6, ribbon], [12, 7, 6, 4, ribbon], [8, 9, 8, 18, face], [6, 10, 12, 16, face], [4, 12, 16, 12, face], [5, 11, 14, 14, face], [8, 11, 8, 1, '#fff6d8'], [6, 14, 1, 7, '#fff6d8']]); return over(r, draw(10, 10, sign), 7, 13); };
const W = '#fffdf2', B = '#0351ff';
const BADGES = {
  first: medal('#e8453c', '#e2a06a', [[4, 1, 3, 8, W], [2, 2, 2, 2, W], [3, 8, 5, 1, W]]),
  three: medal('#3f8cff', '#c9d4ee', [[1, 1, 2, 8, B], [4, 1, 2, 8, B], [7, 1, 2, 8, B]]),
  ten: medal('#7a4bd0', '#ffc83d', [[1, 1, 2, 8, B], [5, 1, 4, 8, B], [6, 3, 2, 4, '#ffc83d']]),
  trust: medal('#2a9a58', '#ffd9e2', [[1, 2, 3, 3, '#ff5d73'], [6, 2, 3, 3, '#ff5d73'], [1, 3, 8, 3, '#ff5d73'], [2, 6, 6, 1, '#ff5d73'], [3, 7, 4, 1, '#ff5d73'], [4, 8, 2, 1, '#ff5d73']]),
  fields: medal('#ffc83d', '#8fe3c0', [[1, 1, 4, 4, '#ff5d73'], [5, 1, 4, 4, B], [1, 5, 4, 4, '#ffc83d'], [5, 5, 4, 4, '#7a4bd0']]),
};
const TREATS = {
  coffee: draw(28, 28, [[9, 2, 2, 5, '#c9d4ee'], [14, 1, 2, 6, '#c9d4ee'], [4, 9, 17, 14, '#fffdf2'], [21, 11, 4, 2, '#fffdf2'], [23, 13, 2, 5, '#fffdf2'], [21, 17, 4, 2, '#fffdf2'], [6, 10, 13, 3, '#8a5230'], [4, 21, 17, 2, '#d8cfe0'], [10, 15, 5, 4, '#0351ff'], [2, 24, 21, 2, '#a99db3']]),
  pizza: draw(28, 28, [[3, 4, 22, 4, '#d98a4a'], [4, 8, 20, 3, '#ffc83d'], [6, 11, 16, 3, '#ffc83d'], [8, 14, 12, 3, '#ffc83d'], [10, 17, 8, 3, '#ffc83d'], [12, 20, 4, 4, '#ffc83d'], [7, 8, 4, 3, '#e8453c'], [16, 9, 4, 4, '#e8453c'], [11, 14, 4, 3, '#e8453c'], [13, 10, 2, 2, '#4ade80'], [3, 4, 22, 1, '#f0b070']]),
  card: draw(28, 28, [[2, 6, 24, 17, '#fffdf2'], [2, 6, 24, 2, '#ffd9e2'], [2, 21, 24, 2, '#d8cfe0'], [8, 11, 4, 3, '#ff5d73'], [15, 11, 4, 3, '#ff5d73'], [8, 13, 11, 3, '#ff5d73'], [10, 16, 7, 1, '#ff5d73'], [11, 17, 5, 1, '#ff5d73'], [13, 18, 1, 1, '#ff5d73'], [21, 9, 3, 4, '#0351ff']]),
};
export const UI_ART = {
  ...Object.fromEntries(Object.entries(TREATS).map(([k, v]) => [`treat_${k}`, v])),
  ...Object.fromEntries(Object.entries(BADGES).map(([k, v]) => [`badge_${k}`, v])),
  ...Object.fromEntries(Object.entries(PROJECT_ICONS).map(([k, v]) => [`project_${k}`, v])),
  bubble_money: bubble('#e6ffe9', coin), bubble_bug: bubble('#ffe3e6', bug), bubble_release: bubble('#dfeaff', rocket),
  good_design: draw(16, 16, [[2, 11, 4, 3, '#ff5d8f'], [4, 9, 4, 3, '#ff5d8f'], [7, 6, 3, 4, '#d98a4a'], [9, 4, 3, 3, '#ffc83d'], [11, 2, 3, 3, '#ffc83d']]),
  good_code: draw(18, 16, [[1, 2, 16, 12, '#3b3560'], [3, 7, 1, 2, '#6fe0ff'], [4, 6, 1, 1, '#6fe0ff'], [5, 5, 1, 1, '#6fe0ff'], [4, 9, 1, 1, '#6fe0ff'], [5, 10, 1, 1, '#6fe0ff'], [8, 9, 1, 2, '#ffc83d'], [9, 5, 1, 4, '#ffc83d'], [12, 5, 1, 1, '#6fe0ff'], [13, 6, 1, 1, '#6fe0ff'], [14, 7, 1, 2, '#6fe0ff'], [13, 9, 1, 1, '#6fe0ff'], [12, 10, 1, 1, '#6fe0ff']]),
  nav_orders: draw(26, 24, [[2, 7, 22, 15, '#d98a4a'], [2, 7, 22, 2, '#f0b070'], [4, 3, 18, 4, '#f0b070'], [11, 3, 4, 10, '#fff3b8'], [15, 16, 6, 3, '#fffaf0']]),
  heart_green: heart(['#4ade80', '#2a9a58']), heart_yellow: heart(['#ffd24a', '#d59a1c']), heart_red: heart(['#ff5d73', '#c22f4c']),
  nav_recruit: over(faces([['hr', 'Kate', -2, -6]], 26, 24), plus, 19, 15),
  nav_team: faces([['dev', 'Tomas', -4, -5], ['sales', 'Alex', 6, -3]], 28, 24),
  nav_sales: map(`
........kkkkkk........
......kkyyyyyykk......
.....kyyywwyyyyyk.....
....kyywwkkkkyyydk....
....kyywkyyyykyydk....
...kyywykyyyyyyyydk...
...kyyyyykkkkyyyydk...
...kyyyyyyyyykyyydk...
...kyyyykyyyykyyydk...
....kyyyykkkkyyydk....
....kyyyyyyyyyyddk....
.....kdyyyyyyyddk.....
..kkkkkkddddddkkkkkk..
.kyyyyyykkkkkkyyyyyyk.
.kwyyyyyyddyyyyyyyydk.
.kkddddddddddddddddkk.
.kykkkkkkkkkkkkkkkkyk.
.kwyyyyyyyyyyyyyyyydk.
.kyddddddddddddddddyk.
..kkkkkkkkkkkkkkkkkk..`, { k: K, y: '#ffc83d', w: '#fff3b8', d: '#d8942a' }),
  nav_tasks: map(`
.......kkkkkk.......
..kkkkkkmmmmkkkkkk..
.kbbbbkmmmmmmkbbbbk.
.kbwwwkkkkkkkkwwwbk.
.kbwwwwwwwwwwwwwwbk.
.kbwwwwwwwwwwwggwbk.
.kbwwkkkkkkwwggwwbk.
.kbwwwwwwwggggwwwbk.
.kbwwwwwwwwggwwwwbk.
.kbwwwwwwwwwwwggwbk.
.kbwwkkkkkkwwggwwbk.
.kbwwwwwwwggggwwwbk.
.kbwwwwwwwwggwwwwbk.
.kbwwwwwwwwwwwwwwbk.
.kbwwkkkkkkwwrrrwbk.
.kbwwwwwwwwwwrrrwbk.
.kbwwwwwwwwwwwwwwbk.
.kbbbbbbbbbbbbbbbbk.
..kkkkkkkkkkkkkkkk..`, { k: K, b: '#c8793f', w: '#fff9ea', m: '#a9b3cf', g: '#2fb765', r: '#ff8a3d' }),
  nav_build: map(`
...........kkkk.......
.........kkmmmmkk.....
.......kkmmwwmmmmk....
......kmmwwmmmmmddk...
......kmmmmmmmdddkk...
.......kmmmmddddkk....
........kmmddkkbbk....
.........kkkkbbbdk....
..........kkbbbdk.....
.........kbbbbdk......
........kbbbbdk.......
.......kbbbbdk........
......kbbbbdk.........
.....kbbbbdk..........
....kbbbbdk...........
...kbbbbdk............
..kbbbbdk.............
..kbbbdk..............
..kkkkk...............`, { k: K, m: '#b9c3dd', w: '#ffffff', d: '#7f8ab0', b: '#d98a4a' }),
  cloud_a: cloud(52), cloud_b: cloud(36),
  stress: map(`
..k..k..k..
.k..k..k...
..k..k..k..
...k..k..k.
..k..k..k..`, { k: '#5a4a78' }),
};
