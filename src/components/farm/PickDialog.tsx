'use client';

import { useState } from 'react';
import { useFarmText } from '@/components/farm/farmPanels';
import { wearOf } from '@/components/farm/farmUi';
import { LeaveSoon } from '@/components/farm/LeaveDialog';
import { needLines, Needs } from '@/components/farm/Needs';
import { Face, TierTag } from '@/components/play/Face';
import { roleLabel } from '@/components/play/format';
import { PROJECTS } from '@/game/farm/catalog';
import {
  bugChance,
  closeChance,
  dealMs,
  energyOf,
  handPicked,
  makersFor,
  projectMs,
  salesFor,
  type FarmAction,
  type FarmState,
  type Lead,
  type Project,
  type Staff,
} from '@/game/farm/engine';

type Props = { state: FarmState; now: number; act: (action: FarmAction) => void; onClose: () => void };
type Line = { p: Staff; on: boolean; best: boolean; chance: string; ms: number };

const percent = (n: number) => Math.round(n * 100);

function Pick({
  state,
  now,
  title,
  hint,
  lines,
  onPick,
  needs,
  go,
  onClose,
}: Omit<Props, 'act'> & {
  title: string;
  hint: string;
  lines: Line[];
  onPick: (p: Staff) => void;
  needs?: React.ReactNode;
  go: { label: string; run?: () => void };
}) {
  const { t, time } = useFarmText();
  return (
    <div className="overlay" role="dialog" aria-modal="true" aria-label={title} onClick={onClose}>
      <div className="dialog small crew-dialog" onClick={(e) => e.stopPropagation()}>
        <h2>{title}</h2>
        <p>{hint}</p>
        <div className="crew-list">
          {lines.map(({ p, on, best, chance, ms }) => (
            <button
              key={p.id}
              type="button"
              aria-pressed={on}
              className={`field-card${on ? ' is-active' : ''}`}
              onClick={() => onPick(p)}
            >
              <Face role={p.role} name={p.name} wear={wearOf(state.look)} />
              <span>
                <b>
                  {p.name} · {roleLabel(t, p.role)}
                </b>
                <span className="meta">
                  <TierTag tier={p.tier} /> {t(`farm.field.names.${p.domain}`)}
                </span>
                <span className="pick-odds">
                  {chance} · {time(ms)}
                </span>
                <span className="meta">
                  {t('farm.pick.energy', { n: Math.round(energyOf(state, p, now)) })}
                  {best && <span className="fit">{t('farm.pick.best')}</span>}
                </span>
                <LeaveSoon p={p} now={now} />
              </span>
            </button>
          ))}
        </div>
        <div className="crew-go">
          {needs}
          <button
            type="button"
            className="btn block"
            disabled={!go.run}
            onClick={() => {
              go.run?.();
              onClose();
            }}
          >
            {go.label}
          </button>
          <button type="button" className="btn-ghost block" onClick={onClose}>
            {t('farm.effect.later')}
          </button>
        </div>
      </div>
    </div>
  );
}

/** Which of the free Sales talks to the client. */
export function SellerDialog({ state, lead, now, act, onClose }: Props & { lead: Lead }) {
  const { t, time } = useFarmText();
  const free = salesFor(state, lead, now);
  const [id, setId] = useState(free[0]?.id);
  const seller = free.find((p) => p.id === id) ?? free[0];
  const chance = (p: Staff) => t('farm.pick.close', { pct: percent(closeChance(state, p, lead)) });
  return (
    <Pick
      state={state}
      now={now}
      title={t('farm.pick.seller')}
      hint={t('farm.pick.sellerHint')}
      lines={free.map((p, i) => ({ p, on: p === seller, best: i === 0, chance: chance(p), ms: dealMs(state, p, lead, now) }))}
      onPick={(p) => setId(p.id)}
      go={
        seller
          ? {
              label: `${t('farm.pick.send', { name: seller.name })} · ${time(dealMs(state, seller, lead, now))}`,
              run: () => act({ type: 'SELL', leadId: lead.id, by: seller.id }),
            }
          : { label: t('farm.leads.busy') }
      }
      onClose={onClose}
    />
  );
}

/** Who makes an ordinary project. A tap puts a person in the place of a colleague with the same role. */
export function MakerDialog({ state, project, now, act, onClose }: Props & { project: Project }) {
  const { t, time } = useFarmText();
  const free = makersFor(state, project, now);
  const size = PROJECTS[project.kind].crew.length;
  const best = free.slice(0, size).map((p) => p.id);
  const [chosen, setChosen] = useState(best);
  // Somebody may have been sent elsewhere while the window was open.
  const kept = chosen.filter((id) => free.some((p) => p.id === id));
  const ids = kept.length === size ? kept : best;
  const crewOf = (list: string[]) => free.filter((p) => list.includes(p.id));
  /** The crew with this person in it, instead of whoever was chosen first among the same role. */
  const withThem = (p: Staff) => {
    if (ids.includes(p.id)) return ids;
    const out = ids.find((id) => free.find((x) => x.id === id)?.role === p.role);
    return [...ids.filter((id) => id !== out), p.id];
  };
  const clean = (crew: Staff[]) => t('farm.pick.clean', { pct: percent(1 - bugChance(state, project, crew)) });
  const plan = handPicked(state, project, ids, now);
  return (
    <Pick
      state={state}
      now={now}
      title={t('farm.pick.maker')}
      hint={t(size > 1 ? 'farm.pick.crewHint' : 'farm.pick.makerHint')}
      lines={free.map((p) => {
        const crew = crewOf(withThem(p));
        return { p, on: ids.includes(p.id), best: best.includes(p.id), chance: clean(crew), ms: projectMs(state, project, crew, now) };
      })}
      onPick={(p) => setChosen(withThem(p))}
      needs={project.need && <Needs project={project} crew={crewOf(ids)} />}
      go={
        plan && !plan.missing.length
          ? {
              label: `${t('farm.pick.start')} · ${clean(plan.crew)} · ${time(projectMs(state, project, plan.crew, now))}`,
              run: () => act({ type: 'START', projectId: project.id, crew: ids }),
            }
          : { label: t(project.need ? 'farm.work.missing' : 'farm.pick.start', { crew: needLines(t, plan?.missing ?? []).join(', ') }) }
      }
      onClose={onClose}
    />
  );
}
