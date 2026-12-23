'use client';

import { wearOf } from '@/components/farm/farmUi';
import { Face } from '@/components/play/Face';
import { money } from '@/components/play/format';
import { STREAK } from '@/game/farm/catalog';
import { streakOf, streakReward, type FarmState } from '@/game/farm/engine';
import { useLocale } from '@/i18n/LocaleProvider';

/** Minutes to add to UTC: the player's own midnight starts a new day. */
export const utcOffset = () => -new Date().getTimezoneOffset();

const range = Array.from({ length: STREAK.length }, (_, i) => i + 1);

/** The bonus of the day. Seven days in a row dress the whole team in Grade hoodies. */
export function StreakDialog({
  state,
  now,
  onClaim,
}: {
  state: FarmState;
  now: number;
  onClaim: () => void;
}) {
  const { t, locale } = useLocale();
  const { next, missed } = streakOf(state, now, utcOffset());
  const owned = !!state.wardrobe?.includes('grade');
  const model = state.staff[0]!;
  return (
    <div className="overlay" role="dialog" aria-modal="true" aria-label={t('farm.streak.title')}>
      <div className="dialog small streak">
        <h2>{t('farm.streak.title')}</h2>
        {missed && <p>{t('farm.streak.missed')}</p>}
        <ol className="streak-days">
          {range.map((day) => (
            <li
              key={day}
              className={day < next ? 'is-done' : day === next ? 'is-today' : undefined}
              aria-current={day === next ? 'step' : undefined}
              aria-label={t('farm.streak.day', { day })}
            >
              {day < next ? '✓' : day}
            </li>
          ))}
        </ol>
        <div className="streak-prize">
          <Face role={model.role} name={model.name} wear={wearOf({ merch: 'grade' })} />
          <p>{t(owned ? 'farm.streak.again' : 'farm.streak.prize')}</p>
        </div>
        <button type="button" className="btn block" onClick={onClaim}>
          {t('farm.streak.claim', { amount: money(streakReward(state, next), locale) })}
        </button>
      </div>
    </div>
  );
}

/** The week is done: the team tries the hoodies on. */
export function HoodiesDialog({ state, onClose }: { state: FarmState; onClose: () => void }) {
  const { t } = useLocale();
  return (
    <div className="overlay" role="dialog" aria-modal="true" aria-label={t('farm.streak.wonTitle')}>
      <div className="dialog small streak">
        <h2>{t('farm.streak.wonTitle')}</h2>
        <div className="streak-team">
          {state.staff.slice(0, 4).map((p) => (
            <Face key={p.id} role={p.role} name={p.name} wear={wearOf({ merch: 'grade' })} />
          ))}
        </div>
        <p>{t(state.look?.merch === 'grade' ? 'farm.streak.won' : 'farm.streak.wonKept')}</p>
        <button type="button" className="btn block" onClick={onClose}>
          {t('farm.away.ok')}
        </button>
      </div>
    </div>
  );
}
