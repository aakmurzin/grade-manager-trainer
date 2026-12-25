'use client';

import { useFarmText } from '@/components/farm/farmPanels';
import { wearOf } from '@/components/farm/farmUi';
import { Face } from '@/components/play/Face';
import { roleLabel } from '@/components/play/format';
import { EVENTS, ILL, SLOW, type Effect, type EventKind } from '@/game/farm/catalog';
import {
  gainOfEffect,
  leaveCost,
  optionBlock,
  priceOfEffect,
  type FarmAction,
  type FarmState,
  type Surprise,
} from '@/game/farm/engine';
import { pxUrl } from '@/render/pixelArt';

const HOUR = 3_600_000;
const ICON: Partial<Record<EventKind, string>> = {
  party: 'ui/event_party',
  tip: 'ui/bubble_money',
  latePay: 'ui/bubble_money',
  audit: 'ui/bubble_money',
  check: 'ui/bubble_money',
  rework: 'ui/bubble_bug',
  reviews: 'ui/bubble_bug',
  leak: 'ui/bubble_bug',
  press: 'ui/event_press',
  rush: 'ui/project_shop',
};

/* eslint-disable @next/next/no-img-element -- tiny pixel sprites, no optimizer needed */
/** Something happened: what it is and what each way out costs. It can wait, so it never pops up by itself. */
export function SurpriseDialog({
  state,
  event,
  now,
  act,
  onClose,
}: {
  state: FarmState;
  event: Surprise;
  now: number;
  act: (action: FarmAction) => void;
  onClose: () => void;
}) {
  const { t, fmt, time } = useFarmText();
  const person = state.staff.find((p) => p.id === event.staffId);
  const invoice = state.invoices.find((i) => i.id === event.invoiceId);
  const name = person?.name ?? '';
  const title = t(`farm.event.${event.kind}.title`, { name });
  const say = (key: string, params?: Record<string, string | number>) => t(`farm.effect.${key}`, params);
  const signed = (n: number) => `${n > 0 ? '+' : '−'}${Math.abs(n)}`;

  const effects = (x: Effect): string[] => {
    const cost = priceOfEffect(event, x);
    const gain = gainOfEffect(event, x);
    return [
      ...(cost ? [`−${fmt(cost)}`] : []),
      ...(gain ? [`+${fmt(gain)}`] : []),
      ...(x.fine ? [say('fine', { amount: fmt(Math.round((event.fine ?? 0) * x.fine)) })] : []),
      ...(x.raise ? [say('raise', { pct: Math.round(x.raise * 100) })] : []),
      ...(x.team ? [say('team', { n: signed(x.team) })] : []),
      ...(x.energy != null ? [say('energy', { name, n: x.energy })] : []),
      ...(x.away ? [say('away', { name, time: time(x.away * HOUR) })] : []),
      ...(x.paid && person ? [say('sickPay', { amount: fmt(leaveCost(person, now, (x.away ?? 0) * HOUR, x.paid)) })] : []),
      ...(x.ill
        ? [
            say('ill', { name, pct: Math.round((ILL.time - 1) * 100), time: time(x.ill * HOUR) }),
            say('worse', { pct: Math.round(ILL.worse * 100), time: time(ILL.worseHours * HOUR) }),
            say('spread', { pct: Math.round(ILL.spread * 100) }),
          ]
        : []),
      ...(x.slow ? [say('slow', { pct: Math.round((SLOW - 1) * 100), time: time(x.slow * HOUR) })] : []),
      ...(x.cut ? [say('cut', { pct: Math.round(x.cut * 100) })] : []),
      ...(x.due === 0 ? [say('now')] : x.due ? [say('due', { time: time(x.due * HOUR) })] : []),
      ...(x.sure ? [say('sure', { n: x.sure })] : []),
      ...(x.leads ? [say('leads', { n: x.leads })] : []),
      ...(x.fame ? [say('fame', { pct: signed(Math.round(x.fame * 100)) })] : []),
      ...(x.quit ? [say('quit', { name })] : []),
      ...(x.risk
        ? [
            say('risk', {
              pct: Math.round(x.risk.chance * 100),
              what: typeof x.risk.then === 'string' ? say('breaks') : effects(x.risk.then).join(', '),
            }),
          ]
        : []),
    ];
  };

  return (
    <div className="overlay" role="dialog" aria-modal="true" aria-label={title} onClick={onClose}>
      <div className="dialog small surprise" onClick={(e) => e.stopPropagation()}>
        <div className="surprise-head">
          {person ? (
            <Face role={person.role} name={person.name} wear={wearOf(state.look)} />
          ) : (
            <img className="px" src={pxUrl(ICON[event.kind] ?? 'ui/event_repair')} alt="" />
          )}
          <h2>{title}</h2>
        </div>
        <p>{t(`farm.event.${event.kind}.text`, { name, amount: fmt(invoice?.amount ?? 0) })}</p>
        {EVENTS[event.kind].options.map((o, i) => {
          const block = optionBlock(state, event, o);
          const lines = effects(o);
          return (
            <button
              key={i}
              type="button"
              className="field-card"
              disabled={!!block}
              onClick={() => {
                act({ type: 'ANSWER', id: event.id, choice: i });
                onClose();
              }}
            >
              <span>
                <b>{t(`farm.event.${event.kind}.o${i}`)}</b>
                <span className="meta">{lines.length ? lines.join(' · ') : say('free')}</span>
                {block && (
                  <span className="need">
                    {block === 'role' ? say('needs', { role: roleLabel(t, o.needs!) }) : say('money')}
                  </span>
                )}
              </span>
            </button>
          );
        })}
        <button type="button" className="btn-ghost block" onClick={onClose}>
          {say('later')}
        </button>
      </div>
    </div>
  );
}
