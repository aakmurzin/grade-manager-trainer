'use client';

import { useEffect, useState } from 'react';
import { BadgeList } from '@/components/farm/Badges';
import { AWARDS, DIPLOMAS, DIPLOMA_KINDS, PINS, STYLES, STYLE_FOR, frameOf, type Diploma, type Pin } from '@/game/farm/catalog';
import { awardsOf, bigsOf, hasStyle, meritOf, meritsOf, pinsOf, signOf, stepOf, wallOf, type FarmAction, type FarmState } from '@/game/farm/engine';
import { useLocale } from '@/i18n/LocaleProvider';
import { pxUrl } from '@/render/pixelArt';

/* eslint-disable @next/next/no-img-element -- tiny pixel sprites, no optimizer needed */

const dateOf = (at: number, locale: string) =>
  new Date(at).toLocaleDateString(locale === 'ua' ? 'uk' : locale, { day: 'numeric', month: 'long', year: 'numeric' });

export function DiplomaPicture({ kind, step }: { kind: Diploma; step: number }) {
  return <img className="px diploma" src={pxUrl(`awards/diploma_${kind}_${frameOf(kind, step)}`)} alt="" />;
}

/** Everything the company has earned and what is next. Diplomas change nothing in the game itself. */
export function AwardsDialog({ state, act, onClose }: { state: FarmState; act: (action: FarmAction) => void; onClose: () => void }) {
  const { t, locale } = useLocale();
  const say = (key: string, params?: Record<string, string | number>) => t(`farm.diplomas.${key}`, params);
  const bigs = bigsOf(state);
  const merits = meritsOf(state);
  const pins = pinsOf(state);
  const nameOf = (pin: Pin) => (pin in AWARDS ? t(`farm.awards.${pin}`) : say(`kinds.${pin}`));
  return (
    <div className="overlay" role="dialog" aria-modal="true" aria-label={say('title')} onClick={onClose}>
      <div className="dialog small" onClick={(e) => e.stopPropagation()}>
        <h2>{say('title')}</h2>
        <p className="meta">{say('hint')}</p>
        <ul className="plain badge-list">
          {DIPLOMA_KINDS.map((kind) => {
            const step = stepOf(state, kind);
            const have = meritOf(state, kind);
            const next = DIPLOMAS[kind][step];
            const at = state.diplomas?.[kind]?.[step - 1];
            return (
              <li key={kind} className={step ? undefined : 'is-off'}>
                <DiplomaPicture kind={kind} step={Math.max(1, step)} />
                <div className="diploma-text">
                  <b>{say(`kinds.${kind}`)}</b>
                  <span className={next ? 'meta' : 'fit'}>{next ? say('next', { have, need: next }) : say('gold', { have })}</span>
                  {next && (
                    <div className="work-progress" aria-hidden>
                      <i style={{ width: `${Math.min(100, (have / next) * 100)}%` }} />
                    </div>
                  )}
                  {!!at && <span className="meta">{say('since', { date: dateOf(at, locale) })}</span>}
                </div>
              </li>
            );
          })}
        </ul>

        <h3>{say('pins')}</h3>
        <p className="meta">{merits.length ? say('pinsHint', { n: PINS }) : say('none')}</p>
        {merits.length > 0 && (
          <div className="pin-choice">
            {merits.map((pin) => {
              const on = pins.includes(pin);
              return (
                <button
                  key={pin}
                  type="button"
                  className={`look${on ? ' is-active' : ''}`}
                  aria-pressed={on}
                  aria-label={nameOf(pin)}
                  title={nameOf(pin)}
                  disabled={!on && pins.length >= PINS}
                  onClick={() => act({ type: 'SET_PINS', pins: on ? pins.filter((p) => p !== pin) : [...pins, pin] })}
                >
                  <img className="px" src={pxUrl(`awards/pin_${signOf(state, pin)}`)} alt="" />
                </button>
              );
            })}
          </div>
        )}

        <BadgeList got={awardsOf(state)} have={{ done: bigs.done, great: bigs.great, fields: bigs.fields.length }} />
        <button type="button" className="btn block" onClick={onClose}>
          {t('common.ok')}
        </button>
      </div>
    </div>
  );
}

type Hung = { kind: Diploma; step: number };
const SEEN_KEY = 'grade.farm.wall';

/** Diplomas this browser has not shown yet: also those earned while the game was closed. */
export function useNewDiplomas(state: FarmState): [Hung[], () => void] {
  const wall = wallOf(state);
  const key = JSON.stringify(wall);
  const [fresh, setFresh] = useState<Hung[]>([]);
  useEffect(() => {
    try {
      const seen = JSON.parse(localStorage.getItem(SEEN_KEY) ?? '[]') as Hung[];
      const now = JSON.parse(key) as Hung[];
      const news = now.filter((d) => d.step > (seen.find((x) => x.kind === d.kind)?.step ?? 0));
      setFresh(news);
      // A company started over earns everything again.
      if (!news.length) localStorage.setItem(SEEN_KEY, key);
    } catch {
      /* without a memory the window would come back every time */
    }
  }, [key]);
  const close = () => {
    setFresh([]);
    try {
      localStorage.setItem(SEEN_KEY, key);
    } catch {
      /* shown again next time */
    }
  };
  return [fresh, close];
}

export function NewDiplomaDialog({ state, fresh, onAll, onClose }: { state: FarmState; fresh: Hung[]; onAll: () => void; onClose: () => void }) {
  const { t } = useLocale();
  const styles = STYLES.filter((s) => {
    const need = STYLE_FOR[s];
    return need && need !== 'week' && fresh.some((d) => d.kind === need.diploma && d.step >= need.step) && hasStyle(state, s);
  });
  const title = t(`farm.diplomas.${fresh.length > 1 ? 'news' : 'new'}`);
  return (
    <div className="overlay" role="dialog" aria-modal="true" aria-label={title}>
      <div className="dialog small">
        <h2>{title}</h2>
        <ul className="plain badge-list">
          {fresh.map((d) => (
            <li key={d.kind}>
              <DiplomaPicture {...d} />
              <div className="diploma-text">
                <b>{t(`farm.diplomas.kinds.${d.kind}`)}</b>
                <span className="fit">{DIPLOMAS[d.kind][d.step - 1]!.toLocaleString('en-US').replace(',', ' ')}</span>
              </div>
            </li>
          ))}
        </ul>
        <p>{t('farm.diplomas.hung')}</p>
        {styles.length > 0 && <p className="fit">{t('farm.look.opened', { names: styles.map((s) => t(`farm.look.styles.${s}`)).join(', ') })}</p>}
        <div className="look-actions">
          <button type="button" className="btn block" onClick={onClose}>
            {t('farm.level.ok')}
          </button>
          <button type="button" className="btn-ghost block" onClick={onAll}>
            {t('farm.diplomas.all')}
          </button>
        </div>
      </div>
    </div>
  );
}
