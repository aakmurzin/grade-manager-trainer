import { crewFor, type FarmState, type Need, type Project, type Staff } from '@/game/farm/engine';

export type Plan = { crew: Staff[]; missing: Need[] };
export type Row = { p: Project; plan: Plan | null };

const special = (p: Project) => Number(!!p.big || !!p.coop || !!p.fund);

/**
 * What the player can act on goes first: finished projects, then the ones with people free to take them,
 * then the ones that wait for people. Work in progress is apart, the soonest to finish first.
 */
export function projectRows(s: FarmState, now: number): { active: Row[]; doing: Row[] } {
  const rows = s.projects.map((p) => ({ p, plan: p.status === 'ready' ? crewFor(s, p, now) : null }));
  const rank = ({ plan }: Row) => (!plan ? 0 : plan.missing.length ? 2 : 1);
  const endsAt = ({ p }: Row) => s.staff.find((x) => p.crew.includes(x.id))?.task?.to ?? 0;
  return {
    active: rows
      .filter(({ p }) => p.status !== 'doing')
      .sort((a, b) => rank(a) - rank(b) || special(b.p) - special(a.p) || Number(!!b.p.need) - Number(!!a.p.need)),
    doing: rows.filter(({ p }) => p.status === 'doing').sort((a, b) => endsAt(a) - endsAt(b)),
  };
}
