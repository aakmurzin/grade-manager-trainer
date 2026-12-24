// Diplomas: small ones for the office wall, large ones for the list, and tiny signs that stand next to a company's name.
import { Scene, hex, lite, dark } from './lib.mjs';
/** Wood, bronze, silver, gold; the same order as `frameOf` in the game. */
const FRAMES = ['#7a4a2e', '#dd8a4e', '#c3cfea', '#ffc62e'];
const PAPER = '#fffaf0', INK = '#2b2146';
const map = (s) => s.trim().split('\n').map((r) => r.trim());
const C = { r: '#e8453c', b: '#0351ff', y: '#ffc83d', n: '#a8683a', d: '#6b3f24', g: '#2a9a58', s: '#ffcf9f', k: INK, w: '#ffffff', l: '#8fb6ff' };
const SIGNS = {
  big: map(`
    ..kkkk..
    ..k..k..
    nnnnnnnn
    nnnnnnnn
    ddnyyndd
    nnnyynnn
    nnnnnnnn
    dddddddd`),
  released: map(`
    ...bb...
    ..blbb..
    ..blbb..
    ..bbbb..
    .rbbbbr.
    rrbbbbrr
    r.oyyo.r
    ...yy...`.replaceAll('o', 'y')),
  joint: map(`
    .nn..kk.
    .ss..ss.
    bbbbgggg
    bbbbgggg
    bbbssggg
    bbbssggg
    bbb..ggg
    kk....kk`),
  seniors: map(`
    ...kk...
    .kkkkkk.
    kkkkkkkk
    .kkkkkky
    ..kkkk.y
    ..ssss.y
    ..ssss..
    .bbbbbb.`),
  product: map(`
    .......g
    ......gg
    .g...gg.
    gggggg..
    g.ggg...
    ........
    bb.bb.bb
    bb.bb.bb`),
};
const at = (sign, x, y) => C[SIGNS[sign][y]?.[x]];
const flat = (w, h, f) => ({ w, h, c: Array.from({ length: w * h }, (_, i) => { const c = f(i % w, (i / w) | 0); return typeof c === 'string' ? hex(c) : c; }) });
const edge = (x, y, w, h) => Math.min(x, y, w - 1 - x, h - 1 - y);

/** On the west wall, right under the company sign. Its origin is the wall's corner at the floor. */
const onWall = (sign, frame) => { const s = new Scene(120, 120, 60, 80), f = hex(FRAMES[frame]);
  s.group(); s.box(0, 0, 23, 1, 12, 36, FRAMES[frame], (face, u, v) => { if (face !== 'r') return; const x = 11 - u, y = 12 - v;
    if (x < 1 || x > 10 || y < 1 || y > 11) return y < 1 ? lite(f, .3) : y > 11 ? dark(f, .25) : f; return at(sign, x - 2, y - 2) ?? PAPER; });
  s.finish(); return s.crop(); };
const large = (sign, frame) => { const f = hex(FRAMES[frame]); return flat(28, 28, (x, y) => { const e = edge(x, y, 28, 28);
  if (e === 0) return INK; if (e < 4) return e === 3 ? dark(f, .4) : y < 4 || x < 4 ? lite(f, .3) : f; return at(sign, (x - 6) >> 1, (y - 6) >> 1) ?? PAPER; }); };
const small = (sign, frame) => flat(12, 12, (x, y) => { const e = edge(x, y, 12, 12); return e === 0 ? INK : e === 1 ? FRAMES[frame] : at(sign, x - 2, y - 2) ?? PAPER; });

export const AWARD_ART = {};
for (const sign of Object.keys(SIGNS)) for (let i = 0; i < FRAMES.length; i++) {
  AWARD_ART[`wall_${sign}_${i + 1}`] = onWall(sign, i);
  AWARD_ART[`diploma_${sign}_${i + 1}`] = large(sign, i);
  AWARD_ART[`pin_${sign}_${i + 1}`] = small(sign, i);
}
/** The badges as round signs, for the same row. */
const HEART = ['.rr..rr.', 'rrrrrrrr', 'rrrrrrrr', 'rrrrrrrr', '.rrrrrr.', '..rrrr..', '...rr...', '........'];
const PINS = {
  first: ['#e2a06a', ['...ww...', '..www...', '...ww...', '...ww...', '...ww...', '...ww...', '..wwww..', '........']],
  three: ['#c9d4ee', ['........', '.b.b.b..', '.b.b.b..', '.b.b.b..', '.b.b.b..', '.b.b.b..', '.b.b.b..', '........']],
  ten: ['#ffc83d', ['........', '.b..bbb.', '.b..b.b.', '.b..b.b.', '.b..b.b.', '.b..b.b.', '.b..bbb.', '........']],
  trust: ['#ffd9e2', HEART],
  fields: ['#8fe3c0', ['........', '.rrrbbb.', '.rrrbbb.', '.rrrbbb.', '.yyyggg.', '.yyyggg.', '.yyyggg.', '........']],
};
for (const [k, [face, rows]] of Object.entries(PINS)) AWARD_ART[`pin_${k}`] = flat(12, 12, (x, y) => { const cut = edge(x, y, 12, 12), corner = Math.min(x, 11 - x) + Math.min(y, 11 - y); if (corner < 3) return null; return cut === 0 || corner === 3 ? INK : C[rows[y - 2]?.[x - 2]] ?? face; });
