'use client';

import { useState } from 'react';
import { useFarmText } from '@/components/farm/farmPanels';
import { dayTime, wearOf } from '@/components/farm/farmUi';
import { Face } from '@/components/play/Face';
import { DAY, LEAVE } from '@/game/farm/catalog';
import { absences, isFedUp, isLast, leaveCost, type FarmAction, type FarmState, type LeaveAnswer, type Staff } from '@/game/farm/engine';
import { useLocale } from '@/i18n/LocaleProvider';

const signed = (n: number) => `${n > 0 ? '+' : '−'}${Math.abs(n)}`;

/** Somebody wants a day off. What each answer leads to is said before it is given. */
export function LeaveDialog({
  state,
  p,
  now,
  act,
  onClose,
}: {
  state: FarmState;
  p: Staff;
  now: number;
  act: (action: FarmAction) => void;
  onClose: () => void;
}) {
  const { t, fmt, time } = useFarmText();
  const { locale } = useLocale();
  const say = (key: string, params?: Record<string, string | number>) => t(`farm.leave.${key}`, params);
  const { name } = p;
  const last = isFedUp(p) && !isLast(state, p);
  const options: [LeaveAnswer, string][] = [
    ['yes', say('yesText', { amount: fmt(leaveCost(p, now)), pct: Math.round((1 / LEAVE.fresh.time - 1) * 100) })],
    ['later', say('laterText', { n: LEAVE.later / DAY, mood: signed(LEAVE.mood.later) })],
    ['no', [say('noText', { mood: signed(LEAVE.mood.no) }), ...(last ? [say('noLast')] : [])].join(' · ')],
  ];
  return (
    <div className="overlay" role="dialog" aria-modal="true" aria-label={say('title', { name })} onClick={onClose}>
      <div className="dialog small surprise" onClick={(e) => e.stopPropagation()}>
        <div className="surprise-head">
          <Face role={p.role} name={name} wear={wearOf(state.look)} />
          <h2>{say('title', { name })}</h2>
        </div>
        <p>{say('text', { when: dayTime(locale, p.leave?.at ?? now), time: time(LEAVE.time) })}</p>
        {!!p.refused && <p className="need">{last ? say('fedUp', { n: p.refused, name }) : say('refused')}</p>}
        {options.map(([choice, text]) => (
          <button
            key={choice}
            type="button"
            className="field-card"
            onClick={() => {
              act({ type: 'LEAVE', id: p.id, choice });
              onClose();
            }}
          >
            <span>
              <b>{say(choice)}</b>
              <span className="meta">{text}</span>
            </span>
          </button>
        ))}
        <p className="meta">
          {say('payHint', { name })} {say('silent', { name })}
        </p>
        <button type="button" className="btn-ghost block" onClick={onClose}>
          {t('farm.effect.later')}
        </button>
      </div>
    </div>
  );
}

/** On a person's card: the request with a way to answer it, or the day already agreed on. */
export function LeaveAsk({ p, state, now, act }: { p: Staff; state: FarmState; now: number; act: (action: FarmAction) => void }) {
  const { t, time } = useFarmText();
  const { locale } = useLocale();
  const [open, setOpen] = useState(false);
  if (!p.leave || p.leave.ok) return <LeaveSoon p={p} now={now} />;
  return (
    <div className="wait wish">
      <b>{t('farm.leave.title', { name: p.name })}</b>
      <p>{t('farm.leave.text', { when: dayTime(locale, p.leave.at), time: time(LEAVE.time) })}</p>
      <button type="button" className="btn-ghost block" onClick={() => setOpen(true)}>
        {t('farm.leave.open')}
      </button>
      {open && <LeaveDialog state={state} p={p} now={now} act={act} onClose={() => setOpen(false)} />}
    </div>
  );
}

/** Who is away and who will be in the next days. */
export function AwayPlan({ state, now }: { state: FarmState; now: number }) {
  const { t, time } = useFarmText();
  const { locale } = useLocale();
  const list = absences(state, now);
  if (!list.length) return null;
  return (
    <div className="wait away-plan">
      <b>{t('farm.leave.plan')}</b>
      <ul className="plain">
        {list.map(({ p, from, to, kind }) => (
          <li key={`${p.id}-${from}`}>
            <span>{p.name}</span>
            <span>
              {from > now
                ? `${t('farm.leave.soon', { when: dayTime(locale, from) })}${p.leave?.ok ? '' : ` · ${t('farm.leave.ask')}`}`
                : `${t(`farm.leave.${kind}`)} · ${t('farm.leave.left', { time: time(Math.max(0, to - now)) })}`}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** A line under a person's name while the player picks people. */
export function LeaveSoon({ p, now }: { p: Staff; now: number }) {
  const { t } = useFarmText();
  const { locale } = useLocale();
  if (!p.leave || p.leave.gone || p.leave.at > now + LEAVE.plan) return null;
  return <span className="need">{t('farm.leave.soon', { when: dayTime(locale, Math.max(now, p.leave.at)) })}</span>;
}
