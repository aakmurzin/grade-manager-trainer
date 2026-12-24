import { NO_NEWS, farmReducer, levelOf, weekOf, type FarmState } from '@/game/farm/engine';
import type { TimedAction } from '@/game/farm/sync';

/** The company of a player without an account. */
export const FARM_KEY = 'grade.farm.v1';
/** This browser's copy of an account's company. */
export const accountKey = (userId: string) => `grade.farm.account.${userId}`;

/** What the game holds: the farm and, for an account, what the server has not heard about yet. */
export type Game = {
  farm: FarmState;
  /** Server revision `queue` builds on; null when playing without an account. */
  rev: number | null;
  queue: TimedAction[];
};

const TIMES = new Set(['now', 'seenAt', 'energyAt', 'coffeeAt', 'nextLeadAt', 'meetAt', 'candidatesAt', 'readyAt', 'dueAt', 'from', 'to', 'billAt', 'billFrom', 'activeAt', 'foodTo', 'toolsTo', 'taxTo', 'askedAt', 'eventAt', 'slowTo', 'bigAt', 'moodAt', 'since', 'stepAt', 'launchedAt', 'updatedAt', 'downTo', 'joinedAt', 'wishAt']);

function openFarm(s: FarmState, now: number): FarmState | null {
  if (s?.v !== 1 || !Array.isArray(s.staff)) return null;
  // Saves made before the P&L existed.
  s.ledger ??= [];
  const ahead = s.now - now;
  if (ahead <= 60_000) return s;
  // The device clock used to be ahead: move everything back, or the farm would stand still until then.
  const back = JSON.parse(JSON.stringify(s), (key, value: unknown) =>
    TIMES.has(key) && typeof value === 'number' ? value - ahead : value,
  ) as FarmState;
  const weeks = weekOf(s.now) - weekOf(now);
  back.ledger = s.ledger.map((w) => ({ ...w, week: w.week - weeks }));
  if (back.reportSeen) back.reportSeen -= weeks;
  return back;
}

export function parseGame(raw: string | null, now: number): Game | null {
  if (!raw) return null;
  try {
    const data = JSON.parse(raw) as FarmState | Game;
    if ('farm' in data) return data.farm?.v === 1 && Array.isArray(data.queue) ? data : null;
    const farm = openFarm(data, now);
    return farm && { farm, rev: null, queue: [] };
  } catch {
    return null;
  }
}

export function loadGame(key: string, now: number): Game | null {
  try {
    return parseGame(localStorage.getItem(key), now);
  } catch {
    return null;
  }
}

/** `watching`: the player sees the office right now, so nothing is news to them. */
export function saveGame(key: string, game: Game, watching: boolean, now: number) {
  try {
    const farm = watching ? { ...game.farm, news: NO_NEWS, seenAt: Math.max(game.farm.now, now) } : game.farm;
    localStorage.setItem(key, JSON.stringify(game.rev == null ? farm : { ...game, farm }));
  } catch {
    /* private mode or full storage: the game still works, it just will not be remembered */
  }
}

export function dropGuestFarm() {
  try {
    localStorage.removeItem(FARM_KEY);
  } catch {
    /* nothing was stored either */
  }
}

/** Worth asking about before it is replaced. */
export const isStarted = (s: FarmState) => s.stats.released > 0 || levelOf(s) > 1;

export function resumeFarm(state: FarmState, now: number) {
  const next = farmReducer(state, { type: 'TICK', at: now });
  return { state: next, awayMs: now - state.seenAt };
}
