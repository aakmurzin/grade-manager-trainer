'use client';

import Link from 'next/link';
import { BrandLogo } from '@/components/BrandLogo';
import { LocaleSelect } from '@/components/LocaleSelect';
import { ModePicker } from '@/components/play/ModePicker';
import { useLocale } from '@/i18n/LocaleProvider';

export default function HomePage() {
  const { t } = useLocale();

  return (
    <main
      style={{
        minHeight: '100dvh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 14,
      }}
    >
      <div className="home-card">
        <BrandLogo size="md" alt={t('home.brand')} />
        <h1 className="heading" style={{ fontSize: 24, color: 'var(--blue)', margin: '10px 0 0' }}>
          {t('home.title')}
        </h1>
        <p style={{ color: 'var(--muted)', fontSize: 14, lineHeight: 1.6, margin: '12px 0 20px' }}>
          {t('home.blurb')}
        </p>
        <ModePicker />
        <div className="row" style={{ justifyContent: 'center', marginTop: 18 }}>
          <Link className="btn" href="/login" style={{ textDecoration: 'none' }}>
            {t('home.logIn')}
          </Link>
          <Link className="btn-ghost" href="/signup" style={{ textDecoration: 'none' }}>
            {t('home.signUp')}
          </Link>
        </div>
        <div style={{ marginTop: 20 }}>
          <LocaleSelect variant="inline" />
        </div>
        <p style={{ margin: '16px 0 0', fontSize: 14 }}>
          <Link href="/history">{t('home.history')}</Link>
          {' · '}
          <Link href="/profile">{t('home.profile')}</Link>
        </p>
      </div>
    </main>
  );
}
