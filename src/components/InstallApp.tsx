'use client';

import { useRouter } from 'next/navigation';
import { useSession } from 'next-auth/react';
import Link from 'next/link';
import { useEffect, useState, useSyncExternalStore } from 'react';
import { createPortal } from 'react-dom';
import { useLocale } from '@/i18n/LocaleProvider';

/* ---------- What this browser can do ---------- */

/** Chrome's own install window; only Chromium browsers offer it. */
type InstallEvent = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }> };
type Way = 'ask' | 'safari' | 'ios' | 'inApp' | 'android' | null;

let offered: InstallEvent | null = null;
let installed = false;
const listeners = new Set<() => void>();
const changed = () => listeners.forEach((f) => f());

// The browser offers it once, maybe before anything is on screen.
if (typeof window !== 'undefined') {
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    offered = e as InstallEvent;
    changed();
  });
  window.addEventListener('appinstalled', () => {
    offered = null;
    installed = true;
    changed();
  });
}

const isApp = () =>
  matchMedia('(display-mode: standalone)').matches || (navigator as Navigator & { standalone?: boolean }).standalone === true;

/** How the game can be installed here; null: it is already, or there is no way. */
function wayHere(): Way {
  if (installed || isApp()) return null;
  if (offered) return 'ask';
  const ua = navigator.userAgent;
  // iPads call themselves Macs.
  const ios = /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
  // Browsers inside messengers and social networks cannot install anything.
  if (/Telegram|Instagram|FBAN|FBAV|Line\/|TikTok|LinkedInApp|; wv\)/.test(ua) || (ios && !/Safari\//.test(ua))) return 'inApp';
  if (ios) return /CriOS|FxiOS|EdgiOS|YaBrowser|OPiOS|OPT\//.test(ua) ? 'ios' : 'safari';
  return /Android/.test(ua) ? 'android' : null;
}

const subscribe = (f: () => void) => {
  listeners.add(f);
  return () => void listeners.delete(f);
};
const useWay = () => useSyncExternalStore(subscribe, wayHere, () => null);

/* ---------- The button and the steps ---------- */

/** Offers to put the game on the home screen. Shows nothing where that is impossible or already done. */
export function InstallApp({ className = 'btn-ghost block' }: { className?: string }) {
  const { t } = useLocale();
  const way = useWay();
  const [open, setOpen] = useState(false);
  if (!way) return null;
  const start = async () => {
    if (way !== 'ask' || !offered) return setOpen(true);
    const event = offered;
    // It works only once.
    offered = null;
    await event.prompt();
    if ((await event.userChoice).outcome === 'accepted') installed = true;
    changed();
  };
  return (
    <>
      <button type="button" className={className} onClick={start}>
        {t('install.button')}
      </button>
      {open && way !== 'ask' && <Steps way={way} onClose={() => setOpen(false)} />}
    </>
  );
}

const STEPS = { safari: 3, ios: 3, inApp: 2, android: 2 } as const;

function Steps({ way, onClose }: { way: keyof typeof STEPS; onClose: () => void }) {
  const { t } = useLocale();
  const { status } = useSession();
  // Outside of whatever holds the button, or pictures of the page could end up on top.
  return createPortal(
    <div className="overlay" role="dialog" aria-modal="true" aria-label={t('install.title')} onClick={onClose}>
      <div className="dialog small install" onClick={(e) => e.stopPropagation()}>
        <div className="install-head">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/assets/ui/app_icon_192.png" alt="" width={64} height={64} />
          <h2>{t('install.title')}</h2>
        </div>
        <p>{t('install.why')}</p>
        <ol>
          {Array.from({ length: STEPS[way] }, (_, i) => (
            <li key={i}>
              <span>{t(`install.${way}.s${i + 1}`)}</span>
              {(way === 'safari' || way === 'ios') && i < 2 && <Sign d={i ? ADD : SHARE} />}
            </li>
          ))}
        </ol>
        {/* On iPhones the app does not see what Safari has saved. */}
        {way !== 'android' && (
          <div className="wait">
            {t(status === 'authenticated' ? 'install.signIn' : 'install.guest')}
            {status !== 'authenticated' && (
              <Link className="btn-ghost block" href="/signup?next=free">
                {t('farm.account.save')}
              </Link>
            )}
          </div>
        )}
        <button type="button" className="btn block" onClick={onClose}>
          {t('common.ok')}
        </button>
      </div>
    </div>,
    document.body,
  );
}

/** The signs iPhones show next to these two steps. */
const SHARE = 'M8 9H5v12h14V9h-3M12 15V3M8 7l4-4 4 4';
const ADD = 'M4 4h16v16H4zM12 8v8M8 12h8';
const Sign = ({ d }: { d: string }) => (
  <svg viewBox="0 0 24 24" width={26} height={26} fill="none" stroke="currentColor" strokeWidth={2} aria-hidden>
    <path d={d} />
  </svg>
);

/* ---------- Opening the installed game ---------- */

const MODE_KEY = 'grade.app.mode';

/** Icons added before the start page took over open the trainer itself, and iPhones never update that address. */
let oldIcon =
  typeof window !== 'undefined' && location.pathname === '/play' && !new URLSearchParams(location.search).has('mode');

/** Remembers what is being played, for the next start of the installed game. */
export function RememberMode({ mode }: { mode: 'free' | 'trainer' }) {
  const router = useRouter();
  useEffect(() => {
    // Inside the game the trainer opens without loading a page, so a page loaded here is a start from an old icon.
    if (oldIcon && mode === 'trainer' && isApp()) {
      oldIcon = false;
      router.replace('/?app=1');
      return;
    }
    oldIcon = false;
    try {
      localStorage.setItem(MODE_KEY, mode);
    } catch {
      /* the app then opens on the start page */
    }
  }, [mode, router]);
  return null;
}

/**
 * The home screen icon leads to `/?app=1`. Free play goes on by itself, so its players return straight to the office.
 * The trainer keeps no unfinished run: its players choose on the start page.
 */
export function StartLastMode() {
  const router = useRouter();
  useEffect(() => {
    if (!new URLSearchParams(location.search).has('app')) return;
    // Coming back from the game must show the start page.
    history.replaceState(history.state, '', '/');
    try {
      if (localStorage.getItem(MODE_KEY) === 'free') router.push('/play?mode=free');
    } catch {
      /* stays on the start page */
    }
  }, [router]);
  return null;
}
