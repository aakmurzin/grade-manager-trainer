'use client';

import { useEffect, useState } from 'react';
import {
  deliveryRoleFor,
  leadAssignOptions,
  projectAssignOptions,
  type GameState,
} from '@/game';
import { roleLabel } from '@/components/play/format';
import { useLocale } from '@/i18n/LocaleProvider';

const DONE_KEY = 'grade.trainer.steps';
const STEPS = 4;

export type StepTab = 'recruit' | 'sales' | 'tasks' | 'build';
type Step = { done: number; text: string; tab: StepTab | null; role: string };

/** What to do next in the first game: hire Sales, hire a maker, send one to a client, give the other the work. */
export function nextStep(state: GameState): Step | null {
  const maker = deliveryRoleFor(state.companyType);
  const did = (type: string) => state.decisionLog.some((e) => e.eventType === type);
  const has = (role: string) => state.employees.some((e) => e.role === role);
  const sales = has('sales');
  const makes = has(maker);
  const sold = did('assign_lead');
  const given = did('assign_project');
  const done = [sales, makes, sold, given].filter(Boolean).length;
  if (done === STEPS) return null;
  if (!sales || !makes) {
    const desk = state.rooms.some((r) => r.desks.some((d) => d.employeeId == null));
    const role = sales ? maker : 'sales';
    if (!desk) return { done, text: 'desk', tab: 'build', role };
    // The right person comes with the next candidates.
    if (!state.candidates.some((c) => c.role === role)) return { done, text: 'reroll', tab: 'recruit', role };
    return { done, text: sales ? 'maker' : 'sales', tab: 'recruit', role };
  }
  if (state.projects.some((p) => p.status === 'queued' && projectAssignOptions(state, p.id).canAssign) && !given) {
    return { done, text: 'project', tab: 'tasks', role: maker };
  }
  // Not every deal works out, so the next client counts as well.
  if (!given && state.leads.some((l) => l.status === 'queued' && leadAssignOptions(state, l.id).canAssign)) {
    return { done, text: 'lead', tab: 'sales', role: maker };
  }
  if (!sold) return { done, text: 'waitLead', tab: null, role: maker };
  return { done, text: 'waitProject', tab: null, role: maker };
}

/** The next step until the first project is under way; never again after that, or once it is closed. */
export function useFirstSteps(state: GameState): { step: Step | null; close: () => void } {
  const [hidden, setHidden] = useState(true);
  useEffect(() => {
    try {
      setHidden(localStorage.getItem(DONE_KEY) === '1');
    } catch {
      setHidden(false);
    }
  }, []);
  const step = nextStep(state);
  const finished = !step;
  const close = () => {
    setHidden(true);
    try {
      localStorage.setItem(DONE_KEY, '1');
    } catch {
      /* asked again next time */
    }
  };
  useEffect(() => {
    if (finished) close();
  }, [finished]);
  return { step: hidden ? null : step, close };
}

export function FirstSteps({ steps: { step, close }, onOpen }: { steps: ReturnType<typeof useFirstSteps>; onOpen: (tab: StepTab) => void }) {
  const { t } = useLocale();
  if (!step) return null;
  const { tab } = step;
  const text = (
    <>
      <small>{t('steps.title', { n: step.done + 1, all: STEPS })}</small>
      <b>{t(`steps.${step.text}`, { role: roleLabel(t, step.role) })}</b>
      <div className="work-progress" aria-hidden>
        <i style={{ width: `${(step.done / STEPS) * 100}%` }} />
      </div>
    </>
  );
  return (
    <div className="goal" role="status">
      {tab ? (
        <button type="button" className="goal-text" onClick={() => onOpen(tab)}>
          {text}
        </button>
      ) : (
        <div>{text}</div>
      )}
      <button type="button" className="btn-ghost" aria-label={t('steps.close')} onClick={close}>
        ✕
      </button>
    </div>
  );
}
