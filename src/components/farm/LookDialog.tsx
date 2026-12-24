'use client';

import { useEffect, useState } from 'react';
import { wearOf } from '@/components/farm/farmUi';
import { HomePicture } from '@/components/farm/HomeDialog';
import { utcOffset } from '@/components/farm/StreakDialog';
import { Face } from '@/components/play/Face';
import { DIPLOMAS, HOMES, OWN_MERCH, STREAK, STYLES, STYLE_FOR, STYLE_HOME, type MerchColor, type OfficeStyle } from '@/game/farm/catalog';
import { earnedStyle, hasStyle, homeOf, meritOf, streakOf, type FarmAction, type FarmState } from '@/game/farm/engine';
import { useLocale } from '@/i18n/LocaleProvider';
import { pxUrl } from '@/render/pixelArt';

/* eslint-disable @next/next/no-img-element -- tiny pixel sprites, no optimizer needed */

/** How the company looks: its sign, the office and what the team wears. Changes nothing in the game itself. */
export function LookDialog({
  state,
  now,
  act,
  account,
  onClose,
}: {
  state: FarmState;
  now: number;
  act: (action: FarmAction) => void;
  account: boolean;
  onClose: () => void;
}) {
  const { t } = useLocale();
  const { look } = state;
  /** Null until the player types: the name of the account may still arrive. */
  const [typed, setTyped] = useState<string | null>(look ? (look.sign ?? '') : null);
  const [known, setKnown] = useState('');
  const [style, setStyle] = useState<OfficeStyle | null>(look?.style ?? null);
  const [merch, setMerch] = useState<MerchColor | null>(look?.merch ?? null);
  const needFor = (s: OfficeStyle) => {
    const need = STYLE_FOR[s];
    if (!need) return null;
    if (need === 'week') return t('farm.look.week', { n: STREAK.length });
    const { diploma, step } = need;
    return `${t(`farm.diplomas.kinds.${diploma}`)}: ${t('farm.diplomas.next', { have: meritOf(state, diploma), need: DIPLOMAS[diploma][step - 1]! })}`;
  };
  const sign = typed ?? known;
  const home = homeOf(state);
  const model = state.staff[0]!;
  const worn = look?.merch;
  // Merch from the days when it was free is theirs, even before the save says so.
  const wardrobe = [...new Set([...(state.wardrobe ?? []), ...(worn ? [worn] : [])])];
  const forSale = OWN_MERCH.filter((m) => !wardrobe.includes(m));

  // Whoever has named the company at sign-up need not type it again.
  useEffect(() => {
    if (!account || look) return;
    let stale = false;
    fetch('/api/me')
      .then((r) => (r.ok ? r.json() : null))
      .then((me: { companyName?: string | null } | null) => !stale && setKnown(me?.companyName ?? ''))
      .catch(() => undefined);
    return () => {
      stale = true;
    };
  }, [account, look]);

  return (
    <div
      className="overlay"
      role="dialog"
      aria-modal="true"
      aria-label={t('farm.look.title')}
      onClick={onClose}
    >
      <form
        className="dialog small look-dialog"
        onClick={(e) => e.stopPropagation()}
        onSubmit={(e) => {
          e.preventDefault();
          act({ type: 'SET_LOOK', style, merch, sign: sign.trim() });
          onClose();
        }}
      >
        <h2>{t('farm.look.title')}</h2>
        <p className="meta">{t('farm.look.free')}</p>

        <HomePicture name={`home${home}`} sign={sign} />
        <label>
          <span className="label">{t('farm.look.sign')}</span>
          <input
            className="input"
            value={sign}
            maxLength={20}
            autoComplete="off"
            placeholder="Grade"
            onChange={(e) => setTyped(e.target.value)}
          />
        </label>
        <span className="meta">{t('farm.look.signHint')}</span>

        <h3>{t('farm.look.style')}</h3>
        <div className="looks">
          {[null, ...STYLES].map((s) => {
            const locked = !!s && !hasStyle(state, s);
            return (
            <button
              key={s ?? 'own'}
              type="button"
              className={`look${style === s ? ' is-active' : ''}`}
              aria-pressed={style === s}
              disabled={locked}
              onClick={() => setStyle(s)}
            >
              <img className="px" src={pxUrl(s ? `rooms/look_${s}` : `rooms/t${HOMES[home]!.look}_8`)} alt="" />
              {t(`farm.look.styles.${s ?? 'own'}`)}
              {locked && home < STYLE_HOME[s] && (
                <small>{t('farm.look.locked', { name: t(`farm.home.names.n${STYLE_HOME[s]}`) })}</small>
              )}
              {locked && !earnedStyle(state, s) && <small>{needFor(s)}</small>}
            </button>
            );
          })}
        </div>

        <h3>{t('farm.look.merch')}</h3>
        <div className="looks is-merch">
          {[null, 'grade' as const, ...wardrobe.filter((m) => m !== 'grade')].map((m) => {
            const locked = m === 'grade' && !wardrobe.includes(m);
            return (
              <button
                key={m ?? 'own'}
                type="button"
                className={`look${merch === m ? ' is-active' : ''}`}
                aria-pressed={merch === m}
                disabled={locked}
                onClick={() => setMerch(m)}
              >
                <Face role={model.role} name={model.name} wear={m ? wearOf({ merch: m, sign }) : undefined} />
                {t(`farm.look.colors.${m ?? 'own'}`)}
                {locked && (
                  <small>{t('farm.look.days', { count: streakOf(state, now, utcOffset()).count })}</small>
                )}
              </button>
            );
          })}
        </div>
        {!wardrobe.includes('grade') && <p className="meta">{t('farm.streak.prize')}</p>}

        {forSale.length > 0 && (
          <>
            <h3>{t('farm.look.ownMerch')}</h3>
            <p className="meta">{t('farm.look.soon')}</p>
            <div className="looks is-merch is-soon">
              {forSale.map((m) => (
                <div key={m} className="look">
                  <Face role={model.role} name={model.name} wear={wearOf({ merch: m, sign })} />
                  {t(`farm.look.colors.${m}`)}
                </div>
              ))}
            </div>
          </>
        )}

        <div className="look-actions">
          <button type="submit" className="btn block">
            {t('farm.look.save')}
          </button>
          <button type="button" className="btn-ghost block" onClick={onClose}>
            {t('farm.home.wait')}
          </button>
        </div>
      </form>
    </div>
  );
}
