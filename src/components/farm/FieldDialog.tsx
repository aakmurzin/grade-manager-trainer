'use client';

import { BadgeList } from '@/components/farm/Badges';
import { BIG, FARM_DOMAINS, REPICK_LEVEL, STARS, STAR_PRICE, type FarmField } from '@/game/farm/catalog';
import { awardsOf, bigsOf, canPickField, levelOf, starsOf, type FarmState } from '@/game/farm/engine';
import { useLocale } from '@/i18n/LocaleProvider';
import { pxUrl } from '@/render/pixelArt';

const ICON: Record<FarmField, string> = {
  ecommerce: 'ui/project_shop',
  fintech: 'ui/bubble_money',
  healthtech: 'ui/heart_green',
  gaming: 'decor/arcade',
};

/* eslint-disable @next/next/no-img-element -- tiny pixel sprites, no optimizer needed */
export function Stars({ count }: { count: number }) {
  return (
    <span className="stars" role="img" aria-label={`${count}/${STARS.length}`}>
      {STARS.map((_, i) => (
        <span key={i} className={i < count ? 'on' : undefined}>
          ★
        </span>
      ))}
    </span>
  );
}

/** Without a field yet it cannot be closed: the choice sets the pace of the whole company. */
export function FieldDialog({
  state,
  onPick,
  onClose,
}: {
  state: FarmState;
  onPick: (field: FarmField) => void;
  onClose: () => void;
}) {
  const { t } = useLocale();
  const { field } = state;
  const choosing = canPickField(state);
  const stars = starsOf(state);
  const next = STARS[stars];
  const bigs = bigsOf(state);
  const pick = (f: FarmField) => {
    if (field && !window.confirm(t('farm.field.confirm', { name: t(`farm.field.names.${f}`) }))) return;
    onPick(f);
  };
  const about = (f: FarmField) => (
    <>
      <img className="px" src={pxUrl(ICON[f])} alt="" />
      <span>
        <b>{t(`farm.field.names.${f}`)}</b>
        <span className="meta">{t(`farm.field.rules.${f}`)}</span>
        {!field && <span className="fit">{t(`farm.field.fits.${f}`)}</span>}
      </span>
    </>
  );
  return (
    <div className="overlay" role="dialog" aria-modal="true" onClick={field ? onClose : undefined}>
      <div className="dialog small" onClick={(e) => e.stopPropagation()}>
        <h2>{t(field ? 'farm.field.mine' : 'farm.field.title')}</h2>
        {field ? (
          <>
            <div className="field-card">{about(field)}</div>
            <p className="meta">
              <Stars count={stars} />{' '}
              {next == null
                ? t('farm.field.top')
                : t('farm.field.next', { have: state.fame ?? 0, need: next })}
            </p>
            <p className="meta">{t('farm.field.stars', { pct: Math.round(STAR_PRICE * 100) })}</p>
            {levelOf(state) >= BIG.level && (
              <BadgeList got={awardsOf(state)} have={{ done: bigs.done, great: bigs.great, fields: bigs.fields.length }} />
            )}
            {choosing && <p>{t('farm.field.change', { level: REPICK_LEVEL })}</p>}
          </>
        ) : (
          <p className="meta">{t('farm.field.hint', { level: REPICK_LEVEL })}</p>
        )}
        {choosing &&
          FARM_DOMAINS.filter((f) => f !== field).map((f) => (
            <button key={f} type="button" className="field-card" onClick={() => pick(f)}>
              {about(f)}
            </button>
          ))}
        {field && (
          <button type="button" className="btn block" onClick={onClose}>
            {t('common.ok')}
          </button>
        )}
      </div>
    </div>
  );
}
