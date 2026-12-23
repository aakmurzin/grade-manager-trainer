'use client';

import Link from 'next/link';
import { BrandLogo } from '@/components/BrandLogo';
import { LocaleSelect } from '@/components/LocaleSelect';
import { LEGAL, LEGAL_DATE, type LegalKind } from '@/i18n/legal';
import { useLocale } from '@/i18n/LocaleProvider';
import { moneyLocale } from '@/i18n/uiCatalog';

export function LegalPage({ kind }: { kind: LegalKind }) {
  const { t, locale } = useLocale();
  const doc = LEGAL[locale][kind];
  const other = kind === 'privacy' ? 'terms' : 'privacy';
  // UTC on both sides, or the day could differ between the server and the browser.
  const date = new Date(LEGAL_DATE).toLocaleDateString(moneyLocale(locale), { dateStyle: 'long', timeZone: 'UTC' });
  return (
    <main className="legal">
      <div className="legal-bar">
        <Link href="/">{t('common.backHome')}</Link>
        <LocaleSelect variant="inline" />
      </div>
      <BrandLogo size="sm" alt={t('home.brand')} />
      <h1 className="heading">{doc.title}</h1>
      <p className="meta">
        Grade Business Trainer · {t('legal.updated')} {date}
      </p>
      <div className="panel">
        {doc.sections.map((s) => (
          <section key={s.title}>
            <h2>{s.title}</h2>
            {s.body.map((part, i) =>
              typeof part === 'string' ? (
                <p key={i}>{part}</p>
              ) : (
                <ul key={i}>
                  {part.map((line) => (
                    <li key={line}>{line}</li>
                  ))}
                </ul>
              ),
            )}
          </section>
        ))}
      </div>
      <p className="auth-links">
        <Link href={`/${other}`}>{LEGAL[locale][other].title}</Link>
      </p>
    </main>
  );
}
