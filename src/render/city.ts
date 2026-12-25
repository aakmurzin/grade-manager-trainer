import atlas from './pixelAtlas.json';
import { spriteBox } from './pixelArt';

/** Where things stand on the city picture. The streets are drawn by scripts/art/city.mjs with the same numbers. */
const { cols, rows, road, lotA, lotB, cars } = atlas.city;
const stepA = road + lotA;
const stepB = road + lotB;
const ground = spriteBox('city/streets');
/** Sky above the far corner: the tallest building needs it. */
const SKY = 400;
/** Pavements and lawns of the buildings by home, drawing units. */
const FOOT = [[40, 34], [46, 38], [48, 42], [64, 50], [58, 52]] as const;

export const CITY_SIZE = { w: ground.w, h: ground.h + SKY };
export const GROUND_TOP = SKY;

export type Lot = { i: number; j: number };
const at = (a: number, b: number) => ({ x: ground.ox + 2 * (a - b), y: SKY + ground.oy + a + b });
const corner = ({ i, j }: Lot) => [road + i * stepA, road + j * stepB] as const;

/** Top left corner of a sprite whose origin is at `a`, `b`. */
function spriteAt(key: string, a: number, b: number) {
  const { ox, oy } = spriteBox(key);
  const p = at(a, b);
  return { left: p.x - ox, top: p.y - oy };
}

/** Grade has a building of its own, on the ground of the skyscraper. */
export const GRADE_HOME = 'grade';

export function homeAt(lot: Lot, home: number, name = `home${home}`) {
  const [a, b] = corner(lot);
  const [w, d] = FOOT[home]!;
  return spriteAt(`homes/${name}`, a + ((lotA - w - 14) >> 1) + 10, b + ((lotB - d - 14) >> 1) + 10);
}
export const lotAt = (lot: Lot, key: string) => spriteAt(key, ...corner(lot));
/** The front corner of a lot: the name plate stands there. */
export function plateAt(lot: Lot) {
  const [a, b] = corner(lot);
  return at(a + lotA, b + lotB);
}

export const MINE: Lot = { i: 2, j: 2 };
export const GRADE: Lot = { i: 1, j: 0 };
export const PARK: Lot = { i: 1, j: 2 };
/** Always next door: people play there. */
export const CAFE: Lot = { i: 3, j: 2 };
export const FUND_LOT: Lot = { i: 3, j: 1 };
const taken = [MINE, GRADE, PARK, CAFE, FUND_LOT];
/** The rest, the nearest to the player first. */
export const LOTS: Lot[] = Array.from({ length: cols * rows }, (_, n) => ({ i: n % cols, j: Math.floor(n / cols) }))
  .filter((l) => !taken.some((t) => t.i === l.i && t.j === l.j))
  .sort((x, y) => far(x) - far(y));
function far(l: Lot) {
  return Math.hypot(l.i - MINE.i, l.j - MINE.j);
}
/** A tall building here would stand between the player's office and the viewer. */
const inFront = (l: Lot) => l.i >= MINE.i && l.j >= MINE.j;
const TALL = 3;

/** A lot for each building, given by home: everyone as near as possible, but nobody hides the player's office. */
export function settle(homes: number[]): Lot[] {
  const free = [...LOTS];
  const lots: Lot[] = [];
  const take = (i: number, n: number) => (lots[i] = free.splice(Math.max(0, n), 1)[0]!);
  homes.forEach((h, i) => h >= TALL && take(i, free.findIndex((l) => !inFront(l))));
  homes.forEach((h, i) => h < TALL && take(i, 0));
  return lots;
}

export const ROWS = Array.from({ length: rows }, (_, j) => j);

/** Two cars on every street along the rows: one drives to the viewer's right, one back. */
export function carsAfter(row: number) {
  const b = (row + 1) * stepB;
  const end = cols * stepA + road - 26;
  return [
    { key: `city/car${(row + 1) % cars}_back`, from: end, to: 2, b: b + 1, seconds: 31 + ((row + 1) % 3) * 6 },
    { key: `city/car${(row + 3) % cars}`, from: 2, to: end, b: b + 9, seconds: 27 + ((row + 2) % 4) * 5 },
  ].map(({ key, from, to, b: lane, seconds }, n) => {
    const start = spriteAt(key, from, lane);
    return { key, ...start, dx: 2 * (to - from), dy: to - from, seconds, delay: -((row * 7 + n * 13) % seconds) };
  });
}
