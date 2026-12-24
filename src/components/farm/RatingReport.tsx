'use client';

import { FormEvent, useEffect, useState } from 'react';
import Link from 'next/link';
import { PinRow } from '@/components/farm/Badges';
import { duration } from '@/components/farm/farmUi';
import { fetchRating, nameCompany } from '@/components/farm/remote';
import { money } from '@/components/play/format';
import { LEAGUES, RATED_PER_DAY } from '@/game/farm/catalog';
import { ratedToday, signsOf, type FarmState } from '@/game/farm/engine';
import type { Rating, RatingRow } from '@/game/farm/rating';
import { useLocale } from '@/i18n/LocaleProvider';

type Week = 'this' | 'last';

export function RatingReport({ state, now }: { state: FarmState; now: number }) {
  const { t, locale } = useLocale();
  const [week, setWeek] = useState<Week>('this');
  /** Empty: the player's own. */
  const [league, setLeague] = useState('');
  const [rating, setRating] = useState<Rating | null>(null);
  const [failed, setFailed] = useState(false);
  const [version, setVersion] = useState(0);
  const [renaming, setRenaming] = useState(false);

  useEffect(() => {
    let stale = false;
    setFailed(false);
    fetchRating(week, league)
      .then((r) => !stale && setRating(r))
      .catch(() => !stale && setFailed(true));
    return () => {
      stale = true;
    };
  }, [week, league, version]);

  const me = rating?.me;
  const row = (r: RatingRow) => (
    <tr key={`${r.place}-${r.name}`} className={`rank-${r.place}${r.me ? ' mine' : ''}`}>
      <td>{r.place}</td>
      <th scope="row">
        {r.name} <PinRow pins={r.me ? signsOf(state) : r.pins} />
      </th>
      <td>{money(r.points, locale)}</td>
    </tr>
  );

  return (
    <div className="rating">
      <div className="row tight segments">
        {(['this', 'last'] as const).map((w) => (
          <button
            key={w}
            type="button"
            className={`chip grow${week === w ? ' is-active' : ''}`}
            aria-pressed={week === w}
            onClick={() => {
              setWeek(w);
              setRating(null);
            }}
          >
            {t(`farm.rating.${w}`)}
          </button>
        ))}
      </div>
      {failed ? (
        <>
          <p>{t('farm.rating.failed')}</p>
          <button type="button" className="btn-ghost block" onClick={() => setVersion((v) => v + 1)}>
            {t('farm.account.retry')}
          </button>
        </>
      ) : !rating ? (
        <p className="meta">…</p>
      ) : (
        <>
          <p className="meta">
            {t('farm.rating.rule', { count: RATED_PER_DAY })}
            {week === 'this' && ` ${t('farm.rating.ends', { time: duration(t, rating.endsAt - Date.now()) })}`}
          </p>
          <label className="rating-league">
            <span className="label">{t('farm.rating.league')}</span>
            <select
              className="input"
              value={rating.league ?? 'all'}
              onChange={(e) => {
                setLeague(e.target.value);
                setRating(null);
              }}
            >
              {LEAGUES.map((from, i) => (
                <option key={from} value={i + 1}>
                  {t(`farm.rating.leagues.${i + 1}`)} ·{' '}
                  {t('farm.rating.levels', { levels: LEAGUES[i + 1] ? `${from}–${LEAGUES[i + 1]! - 1}` : `${from}+` })}
                  {me?.league === i + 1 ? ` · ${t('farm.rating.mine')}` : ''}
                </option>
              ))}
              <option value="all">{t('farm.rating.leagues.all')}</option>
            </select>
          </label>
          {me?.rated && week === 'this' && (
            <p className="meta">
              {t('farm.rating.today', { done: ratedToday(state, now), count: RATED_PER_DAY })}
            </p>
          )}
          {me === null && (
            <Link className="btn block" href="/signup?next=free">
              {t('farm.rating.join')}
            </Link>
          )}
          {me && !me.rated && <p className="hint">{t('farm.rating.unrated')}</p>}
          {me?.rated && (!me.name || renaming) && (
            <NameForm
              name={me.name ?? ''}
              onDone={() => {
                setRenaming(false);
                setVersion((v) => v + 1);
              }}
            />
          )}
          {week === 'this' && me?.rated && me.name && me.points <= 0 && (
            <p className="hint">
              {t('farm.rating.notYet', { name: me.name, points: money(me.points, locale) })}
            </p>
          )}
          {rating.top.length ? (
            <table>
              <tbody>
                {rating.top.map(row)}
                {me?.name && me.place && !rating.top.some((r) => r.me) && (
                  <>
                    <tr aria-hidden>
                      <td colSpan={3}>…</td>
                    </tr>
                    {row({ place: me.place, name: me.name, points: me.points, me: true })}
                  </>
                )}
              </tbody>
            </table>
          ) : (
            <p>{t(`farm.rating.empty.${week}`)}</p>
          )}
          {me?.rated && me.name && !renaming && (
            <button type="button" className="btn-ghost block" onClick={() => setRenaming(true)}>
              {t('farm.rating.rename')}
            </button>
          )}
        </>
      )}
    </div>
  );
}

export function NameForm({ name, button, onDone }: { name: string; button?: string; onDone: () => void }) {
  const { t } = useLocale();
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const next = String(new FormData(e.currentTarget).get('company') ?? '');
    setPending(true);
    const res = await nameCompany(next).catch(() => 'failed' as const);
    setPending(false);
    if (res === 'ok') onDone();
    else setError(res);
  }
  return (
    <form className="rating-name" onSubmit={onSubmit}>
      <label>
        <span className="label">{t('farm.rating.name')}</span>
        <input
          className="input"
          name="company"
          defaultValue={name}
          required
          minLength={2}
          maxLength={20}
          autoComplete="off"
        />
      </label>
      <span className="meta">{t('farm.rating.nameHint')}</span>
      {error && (
        <p role="alert" className="loss">
          {t(`farm.rating.nameError.${error}`)}
        </p>
      )}
      <button type="submit" className="btn block" disabled={pending}>
        {button ?? t('farm.rating.enter')}
      </button>
    </form>
  );
}
