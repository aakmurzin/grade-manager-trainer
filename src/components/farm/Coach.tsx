'use client';

import { COACHED, type CoachStep } from '@/components/farm/coachStep';
import { duration } from '@/components/farm/farmUi';
import { useLocale } from '@/i18n/LocaleProvider';
import { pxUrl } from '@/render/pixelArt';

/** What to do now, in one line. Shown over the office and, on phones, on top of every list. */
export function CoachBar({ step, reward, onGo, onClaim }: { step: CoachStep; reward: string; onGo: () => void; onClaim: () => void }) {
  const { t } = useLocale();
  const text = t(`farm.coach.${step.key}`, { name: step.name ?? '', time: duration(t, Math.max(0, step.ms ?? 0)) });
  const body = (
    <>
      <small>{t('farm.coach.title', { n: step.n, of: COACHED })}</small>
      <b>{text}</b>
    </>
  );
  return (
    <div className="goal is-coach" role="status">
      {step.tab ? (
        <button type="button" className="goal-text" onClick={onGo}>
          {body}
        </button>
      ) : (
        <div>{body}</div>
      )}
      {step.key === 'claim' && (
        <button type="button" className="btn btn-reward is-next" onClick={onClaim}>
          {t('farm.goal.claim', { amount: reward })}
        </button>
      )}
    </div>
  );
}

/* eslint-disable @next/next/no-img-element -- tiny pixel sprites, no optimizer needed */
/** The whole game in three steps. */
export function ThreeSteps() {
  const { t } = useLocale();
  return (
    <ol className="three-steps">
      {(['nav_sales', 'nav_tasks', 'bubble_money'] as const).map((icon, i) => (
        <li key={icon}>
          <img className="px" src={pxUrl(`ui/${icon}`)} alt="" />
          <span>
            <b>{t(`farm.coach.round.s${i + 1}`)}</b>
            <span className="meta">{t(`farm.coach.round.t${i + 1}`)}</span>
          </span>
        </li>
      ))}
    </ol>
  );
}

export function WelcomeDialog({ onClose }: { onClose: () => void }) {
  const { t } = useLocale();
  return (
    <div className="overlay" role="dialog" aria-modal="true" aria-labelledby="welcome-title">
      <div className="dialog small">
        <h2 id="welcome-title">{t('farm.coach.welcome')}</h2>
        <p style={{ lineHeight: 1.5 }}>{t('farm.coach.intro')}</p>
        <ThreeSteps />
        <button type="button" className="btn block" onClick={onClose}>
          {t('farm.coach.begin')}
        </button>
      </div>
    </div>
  );
}
