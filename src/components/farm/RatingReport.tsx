'use client';

import { FormEvent, useEffect, useState } from 'react';
import Link from 'next/link';
import { duration } from '@/components/farm/farmUi';
import { fetchRating, nameCompany } from '@/components/farm/remote';
import { money } from '@/components/play/format';
import type { Rating, RatingRow } from '@/game/farm/rating';
import { useLocale } from '@/i18n/LocaleProvider';

type Week = 'this' | 'last';

export function RatingReport() {
  const { t, locale } = useLocale();
  const [week, setWeek] = useState<Week>('this');
  const [rating, setRating] = useState<Rating | null>(null);
  const [failed, setFailed] = useState(false);
  const [version, setVersion] = useState(0);
  const [renaming, setRenaming] = useState(false);

  useEffect(() => {
    let stale = false;
    setFailed(false);
    fetchRating(week)
      .then((r) => !stale && setRating(r))
      .catch(() => !stale && setFailed(true));
    return () => {
      stale = true;
    };
  }, [week, version]);

  const me = rating?.me;
  const row = (r: RatingRow) => (
    <tr key={`${r.place}-${r.name}`} className={r.me ? 'mine' : undefined}>
      <td>{r.place}</td>
      <th scope="row">{r.name}</th>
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
            {t('farm.rating.rule')}
            {week === 'this' && ` ${t('farm.rating.ends', { time: duration(t, rating.endsAt - Date.now()) })}`}
          </p>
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
          {week === 'this' && me?.rated && me.name && !me.place && (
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

function NameForm({ name, onDone }: { name: string; onDone: () => void }) {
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
        {t('farm.rating.enter')}
      </button>
    </form>
  );
}
