import { BILLS, LEAGUES } from '@/game/farm/catalog';
import { levelOf, weekOf, type FarmState, type LedgerWeek } from '@/game/farm/engine';

/**
 * Weekly rating points: what the company earned by working. Bonuses are left out because they are
 * one-off, buying desks and furniture because it is an investment: counting it would push down everyone who grows.
 * Surprises are luck, so they do not count either, but fines for tax tricks do.
 * Of the projects only the best ones of each day count, see RATED_PER_DAY.
 */
export const pointsOf = (w: LedgerWeek) =>
  (w.counted ?? w.clients - w.team) +
  w.orders -
  w.hiring -
  w.training -
  BILLS.reduce((n, k) => n + (w[k] ?? 0), 0);

/** 1 for the smallest companies. */
export const leagueOf = (level: number) => LEAGUES.filter((from) => level >= from).length;

/** From where a company counts: what it earned earlier in `week` was not seen by the server. */
export type RatingBase = { week: number; points: number };

const pointsIn = (s: FarmState, week: number) => {
  const flows = s.ledger.find((w) => w.week === week);
  return flows ? pointsOf(flows) : 0;
};

export const baseNow = (s: FarmState): RatingBase => ({ week: weekOf(s.now), points: pointsIn(s, weekOf(s.now)) });

/** Points of every week touched since `from` (the moment of the previous save). */
export function scoresSince(s: FarmState, from: number, base: RatingBase) {
  const first = Math.max(weekOf(from), base.week);
  return s.ledger
    .filter((w) => w.week >= first)
    .map((w) => ({
      week: w.week,
      points: pointsOf(w) - (w.week === base.week ? base.points : 0),
      league: leagueOf(w.level ?? levelOf(s)),
    }));
}

/** Work already lined up: it turns into income after sign-up. */
export const pipelineOf = (s: FarmState) =>
  s.money +
  s.invoices.reduce((n, i) => n + i.amount, 0) +
  [...s.projects, ...s.leads].reduce((n, p) => n + p.price, 0);

/**
 * A company from a browser is taken on trust and could be made up, so only a young one may compete:
 * at worst it saves its owner a few days.
 */
export const FAIR = { level: 10, team: 14, seniors: 1, pipeline: 90_000, goods: 400 };
export const isFairStart = (s: FarmState) =>
  levelOf(s) <= FAIR.level &&
  s.staff.length <= FAIR.team &&
  s.staff.filter((p) => p.tier === 'senior').length <= FAIR.seniors &&
  pipelineOf(s) <= FAIR.pipeline &&
  s.goods.design + s.goods.code <= FAIR.goods;

export const COMPANY_NAME = /^[\p{L}\p{N}][\p{L}\p{N} ._&'’-]{1,19}$/u;
export const cleanName = (name: string) => name.normalize('NFKC').replace(/\s+/g, ' ').trim();

export type RatingRow = { place: number; name: string; points: number; me: boolean; /** Small pictures next to the name. */ pins?: string[] };
export type Rating = {
  endsAt: number;
  /** The league shown; null for all of them together. */
  league: number | null;
  top: RatingRow[];
  /** null without an account. `place` is null until the company has a name, points above zero and is in this table. */
  me: { name: string | null; points: number; place: number | null; rated: boolean; league: number } | null;
};
