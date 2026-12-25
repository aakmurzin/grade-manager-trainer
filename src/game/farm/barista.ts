import { BARISTA } from '@/game/farm/catalog';

/** One shift behind the counter of the café: who comes, what they want and how long they wait. No clock of its own. */
export const INGREDIENTS = ['coffee', 'milk', 'choco', 'ice'] as const;
export type Ingredient = (typeof INGREDIENTS)[number];

const RECIPES: Ingredient[][] = [
  ['coffee'],
  ['coffee', 'milk'],
  ['choco', 'milk'],
  ['coffee', 'ice'],
  ['coffee', 'milk', 'choco'],
  ['milk', 'choco', 'ice'],
];
export const CUP = 3;
export const PLACES = 3;
/** Seconds a guest waits. The one in a hurry often comes last and has to be served first. */
const WAIT = { hurry: 8.5, usual: 17, calm: 27 } as const;
export type Temper = keyof typeof WAIT;
const LINE: Temper[] = ['usual', 'calm', 'usual', 'hurry', 'calm', 'usual', 'hurry', 'calm', 'usual', 'hurry'];
/** Seconds before each of them comes, and how long a place stays taken after they are served or have left. */
const GAP: Record<Temper, number> = { calm: 3.2, usual: 1.6, hurry: 1.6 };
const LEAVES = 0.8;
/** What a wrong drink costs, seconds of patience. */
const WRONG = 3;

export type Guest = { n: number; temper: Temper; order: Ingredient[]; wait: number; left: number; mood: 'waits' | 'happy' | 'gone'; stays: number };
export type Shift = {
  /** Guests that have not come yet. */
  line: Guest[];
  places: (Guest | null)[];
  cup: Ingredient[];
  next: number;
  served: number;
  lost: number;
};

export function openShift(random: () => number = Math.random): Shift {
  let last = -1;
  const line = LINE.map((temper, n): Guest => {
    // The first drink is the simplest one, and no drink comes twice in a row.
    let r = n ? Math.floor(random() * RECIPES.length) : 0;
    if (r === last) r = (r + 1) % RECIPES.length;
    last = r;
    return { n, temper, order: RECIPES[r]!, wait: WAIT[temper], left: WAIT[temper], mood: 'waits', stays: LEAVES };
  });
  return { line, places: Array.from({ length: PLACES }, () => null), cup: [], next: 0.6, served: 0, lost: 0 };
}

export const isOver = (s: Shift) => s.served + s.lost >= LINE.length && s.places.every((g) => !g);

export function pass(s: Shift, seconds: number): Shift {
  let { next, lost } = s;
  const line = [...s.line];
  const places = s.places.map((g) => {
    if (!g) return null;
    if (g.mood !== 'waits') return g.stays > seconds ? { ...g, stays: g.stays - seconds } : null;
    if (g.left > seconds) return { ...g, left: g.left - seconds };
    lost++;
    return { ...g, left: 0, mood: 'gone' as const };
  });
  next -= seconds;
  // With nobody at the counter there is nothing to wait for.
  if (line.length && (next <= 0 || (places.every((g) => !g) && s.served + lost > 0))) {
    const free = places.indexOf(null);
    if (free >= 0) {
      places[free] = line.shift()!;
      next = line.length ? GAP[line[0]!.temper] : 0;
    }
  }
  return { ...s, line, places, next, lost };
}

export const pour = (s: Shift, what: Ingredient): Shift =>
  s.cup.length < CUP && !s.cup.includes(what) ? { ...s, cup: [...s.cup, what] } : s;
export const empty = (s: Shift): Shift => ({ ...s, cup: [] });

/** Whether the cup is what the guest wants; the order of pouring does not matter. */
export const fits = (s: Shift, g: Guest) => g.order.length === s.cup.length && g.order.every((x) => s.cup.includes(x));

export function serve(s: Shift, place: number): Shift {
  const g = s.places[place];
  if (!g || g.mood !== 'waits' || !s.cup.length) return s;
  const right = fits(s, g);
  const places = [...s.places];
  places[place] = right ? { ...g, mood: 'happy' } : { ...g, left: Math.max(0.1, g.left - WRONG) };
  return { ...s, places, ...(right && { cup: [], served: s.served + 1 }) };
}

/** Stars for a shift, 0–3. */
export const starsFor = (served: number) => BARISTA.stars.filter((n) => served >= n).length;
