'use client';

import { AWARD_KINDS, AWARD_PRICE, AWARDS, type Award } from '@/game/farm/catalog';
import { useLocale } from '@/i18n/LocaleProvider';
import { pxUrl } from '@/render/pixelArt';

/* eslint-disable @next/next/no-img-element -- tiny pixel sprites, no optimizer needed */
/** Badges a company has earned, in one row: on its card in the city. */
export function BadgeRow({ got }: { got: readonly Award[] }) {
  const { t } = useLocale();
  if (!got.length) return null;
  return (
    <p className="badge-row">
      {got.map((k) => (
        <img key={k} className="px" src={pxUrl(`ui/badge_${k}`)} alt={t(`farm.awards.${k}`)} title={t(`farm.awards.${k}`)} />
      ))}
    </p>
  );
}

/** What a company has picked to show next to its name. */
export function PinRow({ pins, tiny }: { pins?: readonly string[]; tiny?: boolean }) {
  if (!pins?.length) return null;
  return (
    <span className={`pins${tiny ? ' is-tiny' : ''}`} aria-hidden>
      {pins.map((p) => (
        <img key={p} className="px" src={pxUrl(`awards/pin_${p}`)} alt="" draggable={false} />
      ))}
    </span>
  );
}

/** All badges, those still to earn in grey with what is left. */
export function BadgeList({ got, have }: { got: readonly Award[]; have: Record<(typeof AWARDS)[Award]['of'], number> }) {
  const { t } = useLocale();
  return (
    <>
      <h3>{t('farm.awards.title')}</h3>
      <p className="meta">{t('farm.awards.bonus', { pct: Math.round(AWARD_PRICE * 100) })}</p>
      <ul className="plain badge-list">
        {AWARD_KINDS.map((k) => {
          const { of, need } = AWARDS[k];
          const on = got.includes(k);
          return (
            <li key={k} className={on ? undefined : 'is-off'}>
              <img className="px" src={pxUrl(`ui/badge_${k}`)} alt="" />
              <span>{t(`farm.awards.${k}`)}</span>
              <span className={on ? 'fit' : 'meta'}>{on ? '✓' : `${have[of]}/${need}`}</span>
            </li>
          );
        })}
      </ul>
    </>
  );
}
