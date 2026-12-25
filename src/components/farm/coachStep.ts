import { candidateRefreshCost, crewFor, currentGoal, freeDesk, hireCost, salesFor, workClock, type FarmState } from '@/game/farm/engine';

/** The first goals are walked through step by step: a deal, a project, the money, the first developer. */
export const COACHED = 4;

export type CoachStep = {
  key: 'claim' | 'collect' | 'fix' | 'release' | 'hire' | 'refresh' | 'start' | 'sell' | 'dealing' | 'working' | 'paying' | 'waiting';
  /** Where to press. Without it there is nothing to do but wait. */
  tab?: 'leads' | 'projects' | 'team';
  name?: string;
  /** How long to wait. */
  ms?: number;
  n: number;
};

/** Until the first money comes, the company has no industry and nothing else interrupts. */
export const isFirstRound = (s: FarmState) => !s.field && s.stats.collected === 0;
/** Nothing has been done yet at all. */
export const isUntouched = (s: FarmState) => isFirstRound(s) && !s.stats.won && !s.projects.length && s.staff.every((p) => !p.task);

/** The one thing a new player should do now. Null once they know the way. */
export function coachStep(s: FarmState, now: number): CoachStep | null {
  if (s.goalsClaimed >= COACHED || s.moving) return null;
  const goal = currentGoal(s);
  const step = (x: Omit<CoachStep, 'n'>): CoachStep => ({ ...x, n: s.goalsClaimed + 1 });
  if (goal?.done) return step({ key: 'claim' });
  if (s.invoices.some((i) => i.dueAt <= now)) return step({ key: 'collect', tab: 'projects' });
  const done = s.projects.find((p) => p.status === 'done');
  if (done) return step({ key: done.bugs > 0 ? 'fix' : 'release', tab: 'projects' });
  if (goal?.metric === 'devs' && freeDesk(s)) {
    const devs = s.candidates.filter((c) => c.role === 'dev');
    if (devs.some((c) => hireCost(s, c) <= s.money)) return step({ key: 'hire', tab: 'team' });
    if (!devs.length && candidateRefreshCost(s) <= s.money) return step({ key: 'refresh', tab: 'team' });
  }
  const ready = s.projects.map((p) => (p.status === 'ready' ? crewFor(s, p, now) : null)).find((plan) => plan && !plan.missing.length);
  if (ready) return step({ key: 'start', tab: 'projects', name: ready.crew[0]?.name });
  // One thing at a time: the second client waits until the first round is over.
  const busy = isFirstRound(s) && (s.projects.length > 0 || s.invoices.length > 0 || s.staff.some((p) => p.task?.kind === 'deal'));
  const seller = busy ? undefined : s.leads.map((l) => salesFor(s, l, now)[0]).find(Boolean);
  if (seller) return step({ key: 'sell', tab: 'leads', name: seller.name });
  const clock = workClock(s, now);
  const soonest = (kind: 'deal' | 'project') =>
    s.staff.filter((p) => p.task?.kind === kind).sort((a, b) => a.task!.to - b.task!.to)[0];
  const maker = soonest('project');
  if (maker) return step({ key: 'working', name: maker.name, ms: maker.task!.to - clock });
  const talker = soonest('deal');
  if (talker) return step({ key: 'dealing', name: talker.name, ms: talker.task!.to - clock });
  if (s.invoices.length) return step({ key: 'paying', ms: Math.min(...s.invoices.map((i) => i.dueAt)) - now });
  return step({ key: 'waiting', ms: s.nextLeadAt == null ? undefined : s.nextLeadAt - clock });
}
