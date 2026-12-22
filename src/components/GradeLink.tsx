'use client';

import { useLocale } from '@/i18n/LocaleProvider';

/** Tagged, so the site's analytics shows which game and screen brought the visitor. */
export const gradeUrl = (game: 'trainer' | 'free-play', place: string) =>
  `https://grade.app/?${new URLSearchParams({
    utm_source: `grade-${game}`,
    utm_medium: 'game',
    utm_campaign: place,
  })}`;

type Props = { game: 'trainer' | 'free-play'; place: string; compact?: boolean };

/** The way from a game to the real product. */
export function GradeLink({ game, place, compact }: Props) {
  const { t } = useLocale();
  const link = (
    <a
      className={compact ? 'btn-ghost block' : 'btn'}
      href={gradeUrl(game, place)}
      target="_blank"
      rel="noopener"
    >
      {t('grade.open')}
    </a>
  );
  if (compact) {
    return (
      <div className="grade-link">
        <p className="meta">{t('grade.short')}</p>
        {link}
      </div>
    );
  }
  return (
    <div className="panel" style={{ marginTop: 16 }}>
      <h2 className="heading" style={{ fontSize: 18, margin: 0 }}>
        {t('grade.title')}
      </h2>
      <p style={{ lineHeight: 1.5 }}>{t('grade.body')}</p>
      {link}
    </div>
  );
}
