'use client';

import dynamic from 'next/dynamic';
import Link from 'next/link';
import { useSession } from 'next-auth/react';
import { gradeUrl } from '@/components/GradeLink';
import { InstallApp, StartLastMode } from '@/components/InstallApp';
import { LocaleSelect } from '@/components/LocaleSelect';
import { useLocale } from '@/i18n/LocaleProvider';
import { pxUrl } from '@/render/pixelArt';

const TitleOffice = dynamic(() => import('@/components/play/TitleOffice'), { ssr: false });

const MODES = [
  { id: 'trainer', href: '/play', icon: 'ui/mode_trainer' },
  { id: 'free', href: '/play?mode=free', icon: 'ui/mode_free' },
] as const;

export default function HomePage() {
  const { t } = useLocale();
  const { status } = useSession();
  const signedIn = status === 'authenticated';

  return (
    <main className="title-screen">
      <StartLastMode />
      <header className="title-bar">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/assets/ui/grade_logo_sm.png?v=2" alt={t('home.brand')} width={60} height={60} />
        <LocaleSelect variant="bare" />
        <Link className="btn-ghost" href={signedIn ? '/profile' : '/login'}>
          {t(signedIn ? 'home.profile' : 'home.logIn')}
        </Link>
      </header>
      <div className="title-copy">
        <h1 className="game-title">{t('home.title')}</h1>
        <p>{t('home.blurb')}</p>
      </div>
      <div className="title-office" aria-hidden>
        {['c1', 'c2', 'c3'].map((c) => (
          <div key={c} className={`cloud ${c}`} />
        ))}
        <TitleOffice />
      </div>
      <nav className="title-modes">
        {MODES.map(({ id, href, icon }) => (
          <Link key={id} className={`title-mode ${id}`} href={href}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img className="px" src={pxUrl(icon)} alt="" />
            <strong>{t(`mode.${id}`)}</strong>
            <span>{t(`mode.${id}Hint`)}</span>
          </Link>
        ))}
        <InstallApp className="btn-ghost title-install" />
      </nav>
      <footer className="title-foot">
        <Link href="/history">{t('home.history')}</Link>
        <Link href="/profile">{t('home.profile')}</Link>
        <Link href="/privacy">{t('legal.privacy')}</Link>
        <Link href="/terms">{t('legal.terms')}</Link>
        <a href={gradeUrl('trainer', 'title')} target="_blank" rel="noopener">
          grade.app
        </a>
      </footer>
    </main>
  );
}
