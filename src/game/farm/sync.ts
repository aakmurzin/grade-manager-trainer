import { farmReducer, type FarmAction, type FarmState } from '@/game/farm/engine';

/**
 * Accounts do not send results: the browser sends what the player did, the server replays it with
 * the same engine and keeps its own state. Used by both sides.
 */

export type TimedAction = FarmAction & { at: number };
export type RemoteSave = { rev: number; state: FarmState };

export const MAX_BATCH = 500;
/** How far a clock may run ahead of the server. */
export const CLOCK_SLACK = 2_000;

export const replayAll = (state: FarmState, actions: TimedAction[]) => actions.reduce(farmReducer, state);

/** Differs as soon as two replays part ways: every random roll and every new id moves it. */
export const fingerprint = (s: FarmState) => [s.now, s.rngState, s.seq, s.money, s.xp].join(':');
