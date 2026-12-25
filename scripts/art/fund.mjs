import { hash } from './lib.mjs'; import { canvas } from './cafe.mjs';
// The meeting room of the venture fund, for the mini-game: high above the city, with the partner behind the table.
const W = 240;
const room = () => { const H = 104, s = canvas(W, H), gold = '#ffc83d';
  s.box(0, 0, W, H, (x, y) => (y > 78 ? (x % 16 === 0 ? '#5a4a86' : '#6b5a9a') : y > 74 ? '#8a5a44' : x % 20 === 0 ? '#3b3570' : '#4a4486'), false);
  // The city below, behind one long window.
  s.box(66, 8, 168, 60, '#fffdf2'); s.box(69, 11, 162, 54, (x, y) => { if (x % 54 === 53 || x % 54 === 0) return '#fffdf2'; const far = 34 - Math.floor(hash((x / 7) | 0, 3) * 18), near = 48 - Math.floor(hash((x / 13) | 0, 8) * 20); if (y > near) return x % 13 === 0 ? '#3f5f9a' : x % 3 === 1 && y % 5 < 2 ? '#fff0b0' : '#5b7fc0'; if (y > far) return x % 3 === 1 && y % 6 < 2 ? '#fff8d8' : '#a9b8e6'; return (x - 128) ** 2 + (y - 10) ** 2 < 36 ? '#fff3b8' : y > 24 ? '#ffd9b0' : y > 12 ? '#ffc8b8' : '#f3b0c8'; });
  // The board of the portfolio: everything goes up, sooner or later.
  s.box(8, 10, 50, 40, '#fff8ea'); for (let i = 0; i < 40; i++) { const y = 42 - Math.floor(i * .5 + Math.sin(i / 3) * 4); for (let k = 0; k < 2; k++) s.px(13 + i, y + k, '#e8453c'); } for (let i = 0; i < 40; i++) s.px(13 + i, 45, '#8f86ad'); for (let j = 0; j < 30; j++) s.px(13, 16 + j, '#8f86ad');
  s.box(18, 15, 14, 3, gold, false);
  // A small rocket on a stand, the same as on the roof.
  s.box(20, 70, 26, 8, '#8a5a44'); s.box(31, 66, 4, 4, '#8f86ad'); for (let j = 0; j < 18; j++) { const w = j < 11 ? 4 : Math.round(4 * Math.sqrt(Math.max(0, 1 - ((j - 11) / 7) ** 2))); for (let i = -w - 1; i <= w + 1; i++) s.px(33 + i, 65 - j, Math.abs(i) > w ? '#2b2146' : j > 12 ? '#e8453c' : i > 1 ? '#d3def5' : '#ffffff'); } for (const i of [-7, -6, 6, 7]) for (let j = 0; j < 5; j++) s.px(33 + i, 66 - j, '#e8453c'); s.box(32, 54, 3, 3, '#6fb4e0', false);
  return s; };
const table = () => { const s = canvas(W, 30); s.box(0, 0, W, 30, (x, y) => (y === 0 ? '#2b2146' : y < 5 ? '#c98f63' : y < 8 ? '#9a5f3a' : y === 8 ? '#2b2146' : x % 40 === 0 ? '#4f2f24' : '#6d4433'), false);
  // Papers, a pen and a glass of water.
  s.box(28, 1, 22, 5, '#ffffff', false); for (let i = 0; i < 14; i++) s.px(31 + i, 3, '#8f86ad'); s.box(54, 3, 12, 1, '#0351ff', false); s.box(190, 1, 8, 6, '#d9f4ff'); return s; };
export const FUND_ART = { room, table };
