'use client';

import { useCallback, useEffect, useState } from 'react';
import { RELEASES, releasesAfter, type Release } from '@/game/farm/releases';
import { useLocale } from '@/i18n/LocaleProvider';
import { pxUrl } from '@/render/pixelArt';

const SEEN_KEY = 'grade.farm.release';

/** Releases this player has not seen yet. `fresh`: the company is only being started, so nothing is new to them. */
export function useNewReleases(fresh: boolean): [Release[], () => void] {
  const [news, setNews] = useState<Release[]>([]);
  const remember = useCallback(() => {
    setNews([]);
    try {
      localStorage.setItem(SEEN_KEY, RELEASES[0]!.id);
    } catch {
      /* shown again next time */
    }
  }, []);
  useEffect(() => {
    if (fresh) return remember();
    try {
      setNews(releasesAfter(localStorage.getItem(SEEN_KEY)));
    } catch {
      /* without storage it would come up every time */
    }
    // Only what was so when the game opened matters.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return [news, remember];
}

/* eslint-disable @next/next/no-img-element -- tiny pixel sprites, no optimizer needed */
export function ReleaseDialog({ releases, onCity, onClose }: { releases: Release[]; onCity: () => void; onClose: () => void }) {
  const { t, locale } = useLocale();
  const date = new Intl.DateTimeFormat(locale === 'ua' ? 'uk' : locale, { day: 'numeric', month: 'long', timeZone: 'UTC' });
  return (
    <div className="overlay" role="dialog" aria-modal="true" aria-label={t('farm.release.title')}>
      <div className="dialog small release">
        <h2>{t('farm.release.title')}</h2>
        {releases.map((r) => (
          <section key={r.id}>
            <p className="meta">{date.format(new Date(r.id.slice(0, 10)))}</p>
            <ul>
              {r.items.map(({ key, icon, go }) => (
                <li key={key}>
                  <img className="px" src={pxUrl(icon)} alt="" />
                  <div>
                    <b>{t(`farm.release.items.${key}.title`)}</b>
                    <p>{t(`farm.release.items.${key}.text`)}</p>
                    {go === 'city' && (
                      <button type="button" className="btn-ghost" onClick={onCity}>
                        {t('farm.city.open')}
                      </button>
                    )}
                  </div>
                </li>
              ))}
            </ul>
          </section>
        ))}
        <button type="button" className="btn block" onClick={onClose}>
          {t('common.ok')}
        </button>
      </div>
    </div>
  );
}
