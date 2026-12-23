import { NO_NEWS, farmReducer, weekOf, type FarmState } from '@/game/farm/engine';

export const FARM_KEY = 'grade.farm.v1';
const TIMES = new Set(['now', 'seenAt', 'energyAt', 'coffeeAt', 'nextLeadAt', 'candidatesAt', 'readyAt', 'dueAt', 'from', 'to']);

export function parseFarm(raw: string | null, now: number): FarmState | null {
  if (!raw) return null;
  try {
    const s = JSON.parse(raw) as FarmState;
    if (s?.v !== 1 || !Array.isArray(s.staff)) return null;
    // Saves made before the P&L existed.
    s.ledger ??= [];
    const ahead = s.now - now;
    if (ahead <= 60_000) return s;
    // The device clock used to be ahead: move everything back, or the farm would stand still until then.
    const back = JSON.parse(raw, (key, value: unknown) =>
      TIMES.has(key) && typeof value === 'number' ? value - ahead : value,
    ) as FarmState;
    const weeks = weekOf(s.now) - weekOf(now);
    back.ledger = s.ledger.map((w) => ({ ...w, week: w.week - weeks }));
    return back;
  } catch {
    return null;
  }
}

export function loadFarm(now: number): FarmState | null {
  try {
    return parseFarm(localStorage.getItem(FARM_KEY), now);
  } catch {
    return null;
  }
}

/** `watching`: the player sees the office right now, so nothing is news to them. */
export function saveFarm(state: FarmState, watching: boolean, now: number) {
  try {
    const s = watching ? { ...state, news: NO_NEWS, seenAt: Math.max(state.now, now) } : state;
    localStorage.setItem(FARM_KEY, JSON.stringify(s));
  } catch {
    /* private mode or full storage: the game still works, it just will not be remembered */
  }
}

export function resumeFarm(state: FarmState, now: number) {
  const next = farmReducer(state, { type: 'TICK', at: now });
  return { state: next, awayMs: now - state.seenAt };
}
