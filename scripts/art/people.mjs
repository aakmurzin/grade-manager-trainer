import { Scene, hex, lite, dark, ink } from './lib.mjs';
// Hand-placed pixels, 18 wide, 3/4 view looking down-right. A person = face (by name) + outfit (by role).
const FACE = `
.HsSSSSSSSSSSSSS..
.sSsSSSWKSSSSKWS..
.sssSSSWKSSSSKWS..
..ssSSSSSSSsSSSS..
..ssSSCSSSSsSSCS..
...sSSSSMMMMSSS...
....ssSSSSSSSS....
......sssSSS......`.slice(1);
const HEAD = {
  short: `
.....HHHHHHH......
...HHhhhhhhHHH....
..HHhhhhhhHHHHH...
.HHHhhhHHHHHHHHH..
.HHHHHHHHHHHHHHH..
.HHHHHHHHHSSSSHH..
.HHHHHSSSSSSSSSH..
.HHHSSSSSSSSSSSS..
.HHsSSSBBSSSSBBS..
${FACE}`,
  spiky: `
....H...H..H......
...HHH.HHHHHH.H...
..HHhhHhhHHhHHH...
.HHhhhhhhHHHHHHH..
.HHHhhHHHHHHHHHH..
.HHHHHHHHHHHHHHH..
.HHHHHSHHSHHSHSH..
.HHHSSSSSSSSSSSS..
.HHsSSSBBSSSSBBS..
${FACE}`,
  buzz: `
......HHHHH.......
....HHHhhhHHH.....
...HHhhhhhHHHH....
..HHhhhHHHHHHHH...
..HHHHHHHHHHHHH...
.HHHHHHHHSSSSSHH..
.HHHHSSSSSSSSSSS..
.HsSSSSSSSSSSSSS..
.HsSSSSBBSSSSBBS..
${FACE}`,
  bald: `
......SSSSS.......
....SSllllSSS.....
...SSlllSSSSSS....
..SSSllSSSSSSSS...
..SSSSSSSSSSSSS...
.HsSSSSSSSSSSSSS..
.HHsSSSSSSSSSSSS..
.HHsSSSSSSSSSSSS..
.HHsSSSBBSSSSBBS..
${FACE}`,
  pony: `
.....HHHHHHH......
...HHhhhhhhHHH....
..HHhhhhhhHHHHH...
.HHHhhhHHHHHHHHH..
HHHHHHHHHHHHHHHH..
HRHHHHHHHHHSSSHH..
HHHHHHHHSSSSSSSH..
HHHHSSSSSSSSSSSS..
HHHsSSSBBSSSSBBS..
HHHsSSSSSSSSSSSS..
HHSsSSSWKSSSSKWS..
HHssSSSWKSSSSKWS..
HHssSSSSSSSsSSSS..
HH.sSSCSSSSsSSCS..
H..sSSSSMMMMSSS...
....ssSSSSSSSS....
......sssSSS......`,
  bob: `
.....HHHHHHH......
...HHhhhhhhHHH....
..HHhhhhhhHHHHH...
.HHhhhHHHHHHHHHH..
HHHhhHHHHHHHHHHH..
HHHHHHHHHHHHHHHH..
HHHHHHHHHHHHHHHHH.
HHHHSSSSSSSSSSSHH.
HHHsSSSBBSSSSBBSH.
HHHsSSSSSSSSSSSSH.
HHHsSSSWKSSSSKWSH.
HHHsSSSWKSSSSKWSH.
HHHHSSSSSSSsSSSSH.
HHHHSSCSSSSsSSCSH.
.HHHHSSSMMMMSSHH..
....ssSSSSSSSS....
......sssSSS......`,
  long: `
.....HHHHHHH......
...HHhhhhhhHHH....
..HHhhhhhhhHHHH...
.HHhhhhhHHHHHHHH..
.HHHhhHHHHHHHHHH..
HHHHHHHHHHHSSHHH..
HHHHHHHHSSSSSSSH..
HHHHHSSSSSSSSSSS..
HHHHSSSBBSSSSBBS..
HHHsSSSSSSSSSSSS..
HHHsSSSWKSSSSKWS..
HHHsSSSWKSSSSKWSH.
HHHHSSSSSSSsSSSSH.
HHHHSSCSSSSsSSCSH.
HHHHHSSSSMMMSSSHH.
HHHHHsSSSSSSSSHHH.
.HHHH.sssSSS.HHH..`,
  bun: `
......HHHH........
.....HhhHHH.......
.....HHHHHH.......
....HHHHHHHH......
..HHHhhhhhHHHH....
.HHHhhhhhHHHHHH...
.HHhhhHHHHHHHHHH..
.HHHHHHHHSSSSHHH..
.HHHHHSSSSSSSSSH..
.HHHSSSSSSSSSSSS..
.HHsSSSBBSSSSBBS..
${FACE}`,
  afro: `
....HHHHHHHHH.....
..HHhhhHhhHHHHH...
.HHhhHhhhHHhHHHH..
HHhhhhHhHHHHHHHHH.
HHhHhhHHHHHhHHHHH.
HHHhHHHHHHHHHHHHH.
HHHHHHHHSSSSSHHHH.
HHHHHSSSSSSSSSSHH.
HHHHSSSSSSSSSSSSH.
.HHSSSSBBSSSSBBSH.
${FACE}`,
  cap: `
.....QQQQQQQ......
...QQqqqqqqQQQ....
..QQqqqqqqQQQQQ...
.QQQqqqQQQQQQQQQ..
.QQQQQQQQQQQQQQQ..
.QQQQQQQQQQQQQQQQ.
.HHHqqqqqqqqqqqqqq
.HHHRRRRRRRRRRRRRR
.HHsSSSSSSSSSSSS..
${FACE}`,
};
const TORSO = `
.....TTTTTTTTT....
...AATTTTTTTTaaa..
..AAATTTTTTTTTaaa.
..AAAuTTTTTTTuaaa.
..AAAuTTTTTTTuaaa.
..AAAuTTTTTTTuaaa.
..DDDuTTTTTTTuddd.
..DDDuTTTTTTtuddd.
..DDDuTTTTTttuddd.
..SSSuTTTTTttusss.
..SSs.TTTTttt.sss.`;
const SIT = [`
.....TTTTTTTTT....
...AATTTTTTTTaaa..
..AAATTTTTTTTTaaa.
..AAAuTTTTTTTuaaa.
..AAAuTTTTTTTuaaa.
..DDDuTTTTTTTuddd.
..DDDDuTTTTTuddd..
...DDDDuTTTuddd...
....DDDSSTTSSd....
.....TTTTTTTtt....`, `
.....TTTTTTTTT....
...AATTTTTTTTaaa..
..AAATTTTTTTTTaaa.
..AAAuTTTTTTTuaaa.
..AAAuTTTTTTTuaaa.
..DDDuTTTTTTTuddd.
..DDDDuTTTTTuddd..
...DDDDSSTTuddd...
....DDDuTTTSSd....
.....TTTTTTTSS....`];
/** On the phone: one hand holds it at the ear, the other types or helps to explain. */
const CALL = [`
.....TTTTTTTTT....
DDuAATTTTTTTTaaa..
DDDAATTTTTTTTTaaa.
DDDAAuTTTTTTTuaaa.
.DDAAuTTTTTTTuaaa.
..AAAuTTTTTTTuddd.
...AuTTTTTTTuddd..
.....TTTTTTuddd...
.....TTTTTTSSd....
.....TTTTTTTtt....`, `
.....TTTTTTTTT....
DDuAATTTTTTTTaa.SS
DDDAATTTTTTTTTaaSS
DDDAAuTTTTTTTuaadd
.DDAAuTTTTTTTuaadd
..AAAuTTTTTTTuaad.
...AuTTTTTTTTuaa..
.....TTTTTTTTt....
.....TTTTTTTtt....
.....TTTTTTTtt....`];
const LEGS = {
  stand: `
.....pPPPPPPpp....
.....PPPPPPPpp....
.....PPPPoPPpp....
.....PPPPoPPpp....
.....PPPPoPPpp....
.....PPPPoPPpp....
.....PPPPoPPpp....
.....PPPPoPPpp....
.....PPPpoPppp....
.....FFFfoFFff....
....FFFFFFFFFFff..
....GGGGGGGGGGGG..`,
  stride: `
.....PPPPPPPpp....
.....PPPPPoPppp...
....PPPPPo.Pppp...
....PPPPo..oPppp..
...PPPPo....Pppp..
...PPPP.....oppp..
..PPPP.......ppp..
..PPPo.......ppp..
.FFFf.......FFFf..
.FFFFf......FFFFf.
.GGGGG......GGGGG.`,
  pass: `
.....pPPPPPPpp....
.....PPPPPPPpp....
.....PPPPoPPpp....
.....PPPPoPPpp....
.....PPPPoPPpp....
......PPPPoPpp....
......PPPPoppp....
......PPPPopp.....
......PPPPFFf.....
......FFFfGGG.....
.....FFFFFf.......
.....GGGGGG.......`,
};
const rows = (s) => s.slice(1).split('\n').map((r) => [...r.padEnd(18, '.')]);

/** The game's names, new ones at the end; a name is a face, so people stay recognisable across the UI. */
export const NAMES = {
  Alex: { style: 'short', hair: '#6b4030', skin: '#ffd2a8' },
  Nastya: { style: 'long', hair: '#b98a55', skin: '#ffd9b8', falls: 1, own: { sales: { top: '#2b2838', pants: '#3b3766', shoes: '#3b2c4a', sleeves: '#ffd9b8' } } },
  Denis: { style: 'short', hair: '#33263c', skin: '#f2bd92', beard: 1 },
  Ivan: { style: 'cap', hair: '#7a5138', skin: '#ffcfa3', cap: '#e8453c' },
  Kate: { style: 'bob', hair: '#df6236', skin: '#ffd4ae' },
  Tomas: { style: 'afro', hair: '#3a2430', skin: '#a9653f', glasses: 1 },
  Maria: { style: 'bun', hair: '#2f2440', skin: '#e5a274' },
  Jakub: { style: 'spiky', hair: '#e58a34', skin: '#ffd2a8' },
  Olga: { style: 'bob', hair: '#4a3a6e', skin: '#ffd9bd', glasses: 1 },
  Petr: { style: 'bald', hair: '#d3cede', skin: '#ffcaa0', beard: 1, glasses: 1 },
  Nina: { style: 'pony', hair: '#8a4b34', skin: '#f3bb8f' },
  Sam: { style: 'buzz', hair: '#2b1f2e', skin: '#8d5236' },
  Den: { style: 'cap', hair: '#3a2824', skin: '#ffcfa3', cap: '#2c3040', badge: 1, beard: 2, own: { sales: { top: '#2b2f42', pants: '#33406b', shoes: '#f2eefa', short: 1 } } },
  Igor: { style: 'short', hair: '#c79a5a', skin: '#ffcfa3', glasses: 1 },
  Alina: { style: 'long', hair: '#5b2f26', skin: '#ffd9bd' },
};
export const ROLES = {
  sales: { top: '#33478c', pants: '#2b3870', shoes: '#7a4636' },
  dev: { top: '#3f7be8', pants: '#4b5680', shoes: '#f2eefa' },
  designer: { top: '#f7c83c', pants: '#36827a', shoes: '#ffffff' },
  hr: { top: '#2fa390', pants: '#5b4a6b', shoes: '#f0dcc8' },
  recruiter: { top: '#c9468f', pants: '#3b3766', shoes: '#3b2c4a' },
  marketer: { top: '#f0803a', pants: '#3f66a8', shoes: '#ffffff', short: 1 },
  lead_gen: { top: '#4fb45c', pants: '#574a78', shoes: '#f2eefa', short: 1 },
  team_lead: { top: '#a83e54', pants: '#3a3f66', shoes: '#6a4334' },
  accountant: { top: '#77709c', pants: '#4a4568', shoes: '#3b2c4a', sleeves: '#f7f3ff' },
  qa: { top: '#f7f3ff', pants: '#3f5f8a', shoes: '#36827a' },
  support: { top: '#35a7c9', pants: '#3f4a78', shoes: '#ffffff' },
  devops: { top: '#454b66', pants: '#6b5a48', shoes: '#f0803a' },
};
const stamp = (g, y, x, ...lines) => lines.forEach((l, j) => [...l].forEach((c, i) => { if (c !== '.' && g[y + j]?.[x + i] !== undefined) g[y + j][x + i] = c; }));
function dress(role, t, sitting) {
  if (role === 'sales') stamp(t, 0, 7, 'wwwxxw', '.wwxx.', '..wxx.', '...xx.', '...xx.', '...x..');
  if (role === 'dev') { stamp(t, 0, 6, 'uuuuuuu', '..w..w.', '..w..w.', '..w..w.'); if (!sitting) stamp(t, 7, 7, 'uuuuu', 'u...u'); }
  if (role === 'designer') { for (const y of [3, 5, 7, 9]) if (t[y]) t[y] = t[y].map((c, i) => ('TtAaDd'.includes(c) && i > 1 ? 'n' : c)); stamp(t, 0, 6, 'xxxxxxx', '..xxxx.', '....xx.'); }
  if (role === 'hr') stamp(t, 0, 8, 'wwww', 'wwww', '.www', '.www', '.www', '.www'), stamp(t, 2, 5, 'x.x', 'xxx', '.x.');
  if (role === 'recruiter') { stamp(t, 0, 7, 'wwwwww', '.wwww.', '..ww..'); if (!sitting) stamp(t, 4, 7, 'bbyybb.', 'bwwwwb.', 'bnnwwb.', 'bwwwwb.', 'bnnnwbS', 'bbbbbbS'); }
  if (role === 'marketer') stamp(t, 3, 8, '..w..', 'wwwww', '.www.', '.w.w.');
  if (role === 'lead_gen') stamp(t, 0, 7, 'wwwwww', '..ww..', '...w..');
  if (role === 'team_lead') stamp(t, 0, 7, 'x....x', '.x..x.', '..xx..', '.wwww.', '.wyyw.', '.wwww.');
  if (role === 'accountant') stamp(t, 0, 7, 'wwwwww', 'wxxwxx', '.wxxx.', '..ww..', '...y..', '......', '...y..');
  // A lab coat with a check mark.
  if (role === 'qa') { stamp(t, 0, 7, 'xxxxxx', '.xxxx.', '..xx..', '..xx..'); stamp(t, 3, 4, '...x', 'x.x.', '.x..'); }
  // A heart for those who answer users, a wrench for those who keep the servers up.
  if (role === 'support') stamp(t, 0, 7, 'wwwwww', '.wwww.'), stamp(t, 3, 5, 'x.x', 'xxx', '.x.');
  if (role === 'devops') { stamp(t, 0, 7, 'xxxxxx', '.xxxx.'); stamp(t, 3, 6, 'y.y', 'yyy', '.y.', '.y.', '.y.'); }
}
/** The two real people of the game wear their own clothes at work. */
const OWN_DRESS = {
  // A round red print on the chest and tattoos below the sleeves.
  Den: (t) => { stamp(t, 2, 11, 'xx', 'xw', 'xx'); t.forEach((r, y) => r.forEach((c, x) => { if ('Dd'.includes(c) && (x * 2 + y) % 3) r[x] = 'I'; })); },
  // Bare shoulders and a string of pearls.
  Nastya: (t) => stamp(t, 0, 6, 'wSwSwSw', '.SSSSS.'),
};
const PROP = { w: '#ffffff', x: '#d63a45', y: '#ffd24a', n: '#3a2c55', b: '#9a5f3a' };
const TIE = { sales: '#e0404a', designer: '#e0404a', hr: '#ff5d73', team_lead: '#0351ff', accountant: '#2f9e6a', qa: '#3fae7a', support: '#ff5d73', devops: '#f0803a' };

export const CELL = { w: 26, h: 48 };
export const FRAMES = ['idle', 'blink', 'tired', 'walk0', 'walk1', 'walk2', 'walk3', 'back0', 'back1', 'back2', 'back3', 'sit0', 'sit1', 'sitTired0', 'sitTired1', 'call0', 'call1'];

/** Team merch is drawn once in key colours; the game swaps them for the picked colour and puts the company's letter in. */
const KEY = '#fe10ee', LETTER = '#10fe30';
export const MERCH = { grade: '#0351ff', red: '#e8453c', black: '#2b2f4a', violet: '#7a45c9', yellow: '#ffc83d', green: '#2fa390', blue: '#3f7be8' };
const shades = (c) => { const T = hex(c), all = [T, dark(T, .22), dark(T, .4), lite(T, .22), dark(T, .35)]; return [...all, ...all.map(ink)].map((k) => k.join()); };
/** Key colours and what each merch colour puts in their place, in the same order. */
export const MERCH_ATLAS = { keys: shades(KEY), letter: hex(LETTER).join(), letterBox: [5, 5], colors: Object.fromEntries(Object.entries(MERCH).map(([k, c]) => [k, shades(c)])) };
export function personFrame(role, name, frame, merch) {
  const o = { ...NAMES[name], ...ROLES[role], ...NAMES[name].own?.[role], ...(merch && { top: KEY, cap: KEY, sleeves: undefined, short: 0 }) }, H = hex(o.hair), S = hex(o.skin), T = hex(o.top), P = hex(o.pants), F = hex(o.shoes), Q = hex(o.cap ?? '#e8453c'), A = o.sleeves ? hex(o.sleeves) : T;
  const D = o.short ? S : A;
  const pal = { ...PROP, x: TIE[role] ?? PROP.x, n: role === 'designer' ? '#3a2c55' : '#8f86ad', H, h: lite(H, .2), S, l: lite(S, .3), s: dark(S, .2), B: dark(H, .1), K: '#241a38', W: '#ffffff', C: hex('#ff8d7d').map((v, i) => Math.round(v * .45 + S[i] * .55)), M: dark(S, .5), e: dark(S, .36), T, t: dark(T, .22), u: dark(T, .4), A, a: dark(A, .22), D, d: dark(D, .22), P, p: dark(P, .24), o: dark(P, .5), F, f: dark(F, .25), G: dark(F, .5), Q, q: lite(Q, .22), R: o.style === 'pony' ? hex('#ff5d73') : dark(Q, .35), J: '#2b2340', Z: '#8fd8ff', I: '#6c7488' };
  const back = frame.startsWith('back'), call = frame.startsWith('call'), sitting = call || frame.startsWith('sit'), tired = /tired/i.test(frame), step = /\d$/.test(frame) && !sitting ? +frame.at(-1) : -1;
  const head = rows(HEAD[o.style]), n = head.length, eye = head.findIndex((r) => r.includes('K'));
  if (o.beard) for (let y = n - 5; y < n - 1; y++) head[y] = head[y].map((c, x) => ('SsC'.includes(c) && (y > n - 4 || x < 5 || (y > n - 5 && x > 13)) ? 'H' : c));
  // A beard down to the chest, and a sign on the cap.
  if (o.beard > 1) { head[n - 1] = head[n - 1].map((c, x) => ('Ss'.includes(c) || (x > 5 && x < 15) ? 'H' : c)); for (let x = 5; x < 15; x++) if (head[n - 5][x] === 'S' && (x < 6 || x > 13)) head[n - 5][x] = 'H'; }
  if (o.badge && !back) stamp(head, 3, 10, 'WW', 'WW');
  if (tired) { head[eye] = head[eye].map((c) => ('KW'.includes(c) ? 's' : c)); for (let x = 0; x < 18; x++) if ('KW'.includes(head[eye + 1][x])) head[eye + 2][x] = 'e'; stamp(head, eye - 3, 15, 'Z', 'Z'); head[n - 3] = head[n - 3].map((c, x) => (c === 'M' && x < 9 ? 'S' : c)); }
  if (frame === 'blink') { head[eye] = head[eye].map((c) => ('KW'.includes(c) ? 'S' : c)); head[eye + 1] = head[eye + 1].map((c) => ('KW'.includes(c) ? 'K' : c)); }
  if (o.glasses) { for (const y of [eye - 1, eye + 2]) for (const x of [6, 7, 8, 12, 13, 14]) head[y][x] = 'J'; for (const y of [eye, eye + 1]) for (const x of [5, 9, 11, 15]) head[y][x] = 'J'; head[eye][10] = 'J'; }
  if (back) for (let y = 0; y < n - 1; y++) head[y] = head[y].map((c, x) => (c === '.' ? c : o.style === 'bald' ? ('Hh'.includes(c) || y > n - 7 ? (y > n - 3 ? 's' : 'H') : 'Ss'.includes(c) || c === 'l' ? c : 'S') : 'QqR'.includes(c) && !(c === 'R' && o.style === 'cap') ? c : y > n - 4 && !/long|bob/.test(o.style) ? 's' : y > 1 && y < 6 && x > 3 && x < 11 - y ? 'h' : 'H'));
  if (back && o.style === 'cap') for (let y = 6; y < 8; y++) head[y] = head[y].map((c, x) => (c === '.' || x > 15 ? '.' : y === 6 ? 'R' : 'H'));
  if (role === 'support') { stamp(head, eye - 1, 1, 'xx', 'xx', 'xx', 'xx'); if (!back) stamp(head, eye + 3, 2, 'J.......', '.JJJJ...', ''); for (const [x, y] of [[1, eye - 2], [1, eye - 3], [2, eye - 5], [1, eye - 4]]) head[y][x] = 'J'; }
  if (role === 'lead_gen') { stamp(head, eye - 1, 1, 'JJ', 'JJ', 'JJ', 'JJ'); if (!back) stamp(head, eye + 3, 2, 'J.......', '.JJJJ...', ''); for (const [x, y] of [[1, eye - 2], [1, eye - 3], [2, eye - 5], [1, eye - 4]]) head[y][x] = 'J'; }
  const torso = sitting ? rows((call ? CALL : SIT)[+frame.at(-1)]) : rows(TORSO);
  if (merch) { pal['1'] = hex(LETTER); pal['2'] = hex(ROLES[role].top); stamp(torso, 0, 6, 'uuuuuuu'); if (!back) stamp(torso, 2, 6, '11111.ww', '11111.22', '11111.22', '11111', '11111'); }
  else if (!back) (o.own?.[role] ? OWN_DRESS[name](torso) : dress(role, torso, sitting));
  if (o.beard > 1 && !back) stamp(torso, 0, 7, 'HHHHHHH', '.HHHHH.', '..HHH..');
  if (o.falls) back ? stamp(torso, 0, 4, 'HHHHHHHHHH', 'HhHHHHhHHH', 'HHHHHHHHHH', '.HHhHHHHH.') : stamp(torso, 0, 1, '.HHH', 'HHHH', 'HhH.', 'HHH.', 'HhH.', '.HH.');
  if (step === 0 || step === 2) { const d = step === 0 ? 1 : -1; for (let y = 6; y < 11; y++) { const r = torso[y], L = r.slice(2, 5), X = r.slice(14, 17); if (d > 0) { r.splice(1, 3, ...L); r[4] = 'T'; r[5] = 'T'; } else { r.splice(15, 3, ...X); r[14] = 't'; } } }
  let legs = [];
  if (!sitting) { legs = rows(LEGS[step < 0 ? 'stand' : step % 2 ? 'pass' : 'stride']); if (step >= 2) legs = legs.map((r) => r.map((c) => ({ P: 'p', p: 'P', F: 'f', f: 'F' })[c] ?? c)); }
  if (call) {
    stamp(head, eye - 3, 0, '.JJJJ', 'JWWWWJ', 'JWWWWJ', 'JWnJJ', 'SSSSJ', 'SSsSJ', 'SSSSJ', 'JWnJJJ', 'JWWWWJ', '.JJJJ');
    // Talking: the mouth opens every other frame.
    if (frame === 'call1') { const m = head.findIndex((r) => r.includes('M')); if (m > 0) for (let x = 8; x < 12; x++) head[m + 1][x] = 'M'; }
  }
  const drop = tired ? (sitting ? 2 : 1) : 0;
  const s = new Scene(CELL.w, CELL.h, 13, CELL.h - 1), all = [...torso, ...legs];
  s.group(); s.sprite(all.map((r) => r.join('')), pal, 0, 0);
  s.sprite(head.map((r) => r.join('')), pal, 0, 0, all.length - drop, { bias: 60 });
  return s.finish();
}
export function personSheet(role, merch) {
  const names = Object.keys(NAMES), W = CELL.w * FRAMES.length, H = CELL.h * names.length, c = new Array(W * H).fill(null);
  names.forEach((name, j) => FRAMES.forEach((f, i) => { const s = personFrame(role, name, f, merch); for (let y = 0; y < CELL.h; y++) for (let x = 0; x < CELL.w; x++) c[(j * CELL.h + y) * W + i * CELL.w + x] = s.c[y * CELL.w + x]; }));
  return { w: W, h: H, c };
}
