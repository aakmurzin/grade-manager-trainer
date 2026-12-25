'use client';

import { useState } from 'react';
import { useFarmText } from '@/components/farm/farmPanels';
import { wearOf } from '@/components/farm/farmUi';
import { LeaveSoon } from '@/components/farm/LeaveDialog';
import { Needs } from '@/components/farm/Needs';
import { Face, TierTag } from '@/components/play/Face';
import { roleLabel } from '@/components/play/format';
import { BIG } from '@/game/farm/catalog';
import {
  crewFor,
  energyOf,
  gapsOf,
  isFree,
  isMaker,
  moodOf,
  projectMs,
  stageCrew,
  workClock,
  type FarmAction,
  type FarmState,
  type Project,
} from '@/game/farm/engine';

/** Who goes to a stage of the big contract: more people finish sooner, but take nothing else meanwhile. */
export function CrewDialog({
  state,
  project,
  now,
  act,
  onClose,
}: {
  state: FarmState;
  project: Project;
  now: number;
  act: (action: FarmAction) => void;
  onClose: () => void;
}) {
  const { t, time } = useFarmText();
  const least = crewFor(state, project, now).crew.map((p) => p.id);
  const [chosen, setChosen] = useState(least);
  const makers = state.staff.filter((p) => isMaker(p.role));
  const free = makers.filter((p) => isFree(state, p));
  // Somebody may have been sent elsewhere while the window was open.
  const ids = chosen.filter((id) => free.some((p) => p.id === id));
  const plan = stageCrew(state, project, ids);
  const everyone = [...new Set([...least, ...free.map((p) => p.id)])].slice(0, BIG.crew);
  const gaps = gapsOf(project, plan?.crew ?? []);
  const say = (key: string, params?: Record<string, string | number>) => t(`farm.crew.${key}`, params);
  const toggle = (id: string) => setChosen(ids.includes(id) ? ids.filter((x) => x !== id) : [...ids, id]);
  const ready = !!plan && !!ids.length && !plan.missing.length;
  const left = ((project.coop ? state.joint?.dueAt : state.big?.dueAt) ?? 0) - now;

  return (
    <div className="overlay" role="dialog" aria-modal="true" aria-label={say('title')} onClick={onClose}>
      <div className="dialog small crew-dialog" onClick={(e) => e.stopPropagation()}>
        <h2>{say(project.coop ? 'titleCoop' : 'title')}</h2>
        <p>{say('hint')}</p>
        {project.also && [project.domain, project.also].map(
          (d) =>
            d && (
              <span key={d} className={gaps.includes(d) ? 'need' : 'fit'}>
                {gaps.includes(d)
                  ? say('gap', { field: t(`farm.field.names.${d}`), pct: Math.round(BIG.gap * 100) })
                  : say('fit', { field: t(`farm.field.names.${d}`) })}
              </span>
            ),
        )}
        <div className="row tight">
          <button type="button" className="btn-ghost grow" onClick={() => setChosen(least)}>
            {say('least')}
          </button>
          <button type="button" className="btn-ghost grow" onClick={() => setChosen(everyone)}>
            {say('all')}
          </button>
        </div>
        <div className="crew-list">
          {makers.map((p) => {
            const on = ids.includes(p.id);
            const busy = !isFree(state, p);
            return (
              <label key={p.id} className={`field-card${on ? ' is-active' : ''}${busy ? ' is-busy' : ''}`}>
                <input
                  type="checkbox"
                  checked={on}
                  disabled={busy || (!on && ids.length >= BIG.crew)}
                  onChange={() => toggle(p.id)}
                />
                <Face role={p.role} name={p.name} wear={wearOf(state.look)} />
                <span>
                  <b>
                    {p.name} · {roleLabel(t, p.role)}
                  </b>
                  <span className="meta">
                    <TierTag tier={p.tier} /> {t(`farm.field.names.${p.domain}`)}
                  </span>
                  <span className="meta">
                    {!busy
                      ? say('state', {
                          energy: Math.round(energyOf(state, p, now)),
                          mood: Math.round(moodOf(state, p, now)),
                        })
                      : p.task
                        ? say('busy', { time: time(p.task.to - (p.task.kind === 'away' ? now : workClock(state, now))) })
                        : t('farm.team.holding')}
                  </span>
                  <LeaveSoon p={p} now={now} />
                </span>
              </label>
            );
          })}
        </div>
        <div className="crew-go">
          <Needs project={project} crew={plan?.crew ?? []} />
          {left > 0 && <p className="meta">{say(project.coop ? 'leftCoop' : 'left', { time: time(left) })}</p>}
          <button
            type="button"
            className="btn block"
            disabled={!ready}
            onClick={() => {
              act({ type: 'START', projectId: project.id, crew: ids });
              onClose();
            }}
          >
            {ready ? say('start', { n: ids.length, time: time(projectMs(state, project, plan.crew, now)) }) : say('pick')}
          </button>
          <button type="button" className="btn-ghost block" onClick={onClose}>
            {t('farm.effect.later')}
          </button>
        </div>
      </div>
    </div>
  );
}
