'use client';

import type { ReactNode } from 'react';
import { useFarmText } from '@/components/farm/farmPanels';
import { roleLabel } from '@/components/play/format';
import { idleIn, type FarmState, type LedgerWeek } from '@/game/farm/engine';

const HOUR = 60 * 60 * 1000;

/** How long people had nothing to do, and what the company could have earned with work for them. */
export function IdleReport({ state, weeks, now, period }: { state: FarmState; weeks: LedgerWeek[]; now: number; period?: ReactNode }) {
  const { t, fmt } = useFarmText();
  const idle = idleIn(state, weeks, now);
  if (!idle) return null;
  const say = (key: string, params?: Record<string, string | number>) => t(`farm.idle.${key}`, params);
  const h = (ms: number) => Math.round(ms / HOUR);
  return (
    <>
      <h3>
        {say('title')} {period && <small>{period}</small>}
      </h3>
      <p>
        {say('hours', { h: h(idle.ms) })}. {say('most', { role: roleLabel(t, idle.most.role), h: h(idle.most.ms) })}.
      </p>
      {!!idle.sum && (
        <table>
          <tbody>
            <tr className="sum">
              <th scope="row">{say('could')}</th>
              <td className="loss">{fmt(idle.sum)}</td>
            </tr>
          </tbody>
        </table>
      )}
      <p className="meta">
        {idle.short ? say('short', { role: roleLabel(t, idle.short) }) : say('tip')} {say('note')}
      </p>
    </>
  );
}
