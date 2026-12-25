// The icon on the home screen: somebody looks over an old computer with the Grade mark on it.
import { gradeMark, hex } from './lib.mjs';
const K = '#2b2146', HAIR = '#8a4b2a', SKIN = '#ffd2a8', SHADE = '#f0b088';

/** `n` pixels a side; the picture is 64 wide and stays in the middle, so a bigger `n` leaves room for round masks. */
export function appIcon(n) {
  const c = new Array(n * n).fill(null), o = Math.floor((n - 64) / 2);
  const p = (x, y, k) => { x += o; y += o; if (x >= 0 && y >= 0 && x < n && y < n) c[y * n + x] = hex(k); };
  const r = (x, y, w, h, k) => { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) p(x + i, y + j, k); };
  const box = (x, y, w, h, k) => { r(x + 1, y, w - 2, h, K); r(x, y + 1, w, h - 2, K); r(x + 1, y + 1, w - 2, h - 2, k); };
  const cloud = (x, y) => { r(x + 3, y, 6, 2, '#ffffff'); r(x + 1, y + 2, 11, 2, '#ffffff'); r(x, y + 4, 14, 2, '#ffffff'); r(x, y + 6, 14, 1, '#d5efff'); };
  // Sky and desk
  for (let y = -o; y < n; y++) for (let x = -o; x < n; x++) p(x, y, (x + 2 * y + 256) % 32 < 16 ? '#8fd0f7' : '#a3dafa');
  cloud(-1, 16); cloud(51, 8);
  r(-o, 53, n, 1, K); r(-o, 54, n, 2, '#f0b070'); r(-o, 56, n, 5, '#d98a4a'); r(-o, 61, n, n, '#b8733c');
  // Head: ears, face, hair, eyes
  box(19, 13, 4, 6, SHADE); box(41, 13, 4, 6, SHADE); box(21, 5, 22, 20, SKIN);
  r(23, 3, 18, 1, K); r(21, 4, 22, 1, K); r(20, 5, 1, 8, K); r(43, 5, 1, 8, K);
  r(23, 4, 18, 2, HAIR); r(21, 5, 22, 5, HAIR); r(21, 10, 2, 3, HAIR); r(41, 10, 2, 3, HAIR); r(23, 10, 6, 1, HAIR); r(34, 10, 7, 1, HAIR); r(25, 5, 9, 1, '#b86a3c'); r(24, 6, 3, 1, '#b86a3c');
  for (const x of [26, 36]) { r(x, 13, 3, 4, K); r(x, 13, 1, 2, '#ffffff'); }
  r(23, 17, 3, 1, '#ff9f8a'); r(39, 17, 3, 1, '#ff9f8a');
  // Computer
  box(12, 19, 40, 31, '#efe3c8'); r(13, 20, 38, 2, '#fff8e6'); r(49, 21, 2, 28, '#d3c3a0'); r(13, 47, 38, 2, '#d3c3a0');
  box(16, 23, 32, 22, '#ffffff'); r(17, 24, 30, 1, '#dbeaff'); r(44, 46, 3, 1, '#2fb765');
  for (let j = 0; j < 19; j++) for (let i = 0; i < 22; i++) if (gradeMark((i + .5) / 22, (j + .5) / 19)) p(21 + i, 25 + j, '#0351ff');
  box(21, 50, 22, 5, '#d3c3a0'); r(22, 51, 20, 1, '#efe3c8'); r(25, 50, 14, 1, '#a8956c');
  // Hands
  for (const x of [15, 43]) { box(x, 17, 6, 5, SKIN); r(x + 2, 19, 1, 2, SHADE); r(x + 4, 19, 1, 2, SHADE); }
  return c;
}
