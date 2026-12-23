'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { signIn } from 'next-auth/react';
import { FormEvent, use, useState } from 'react';
import { BrandLogo } from '@/components/BrandLogo';
import { LocaleSelect } from '@/components/LocaleSelect';
import { useLocale } from '@/i18n/LocaleProvider';
import { NEWS_COOKIE } from '@/lib/auth/news';

export type AuthPageProps = { searchParams: Promise<{ next?: string; error?: string }> };

const SIGNUP_ERRORS: Record<string, string> = {
  taken: 'auth.errors.taken',
  tooMany: 'auth.errors.tooMany',
  invalid: 'auth.errors.invalid',
  unavailable: 'auth.errors.unavailable',
  nameTaken: 'farm.rating.nameError.taken',
  nameInvalid: 'farm.rating.nameError.invalid',
};

export function AuthForm({
  mode,
  google,
  searchParams,
}: AuthPageProps & { mode: 'login' | 'signup'; google: boolean }) {
  const router = useRouter();
  const { t } = useLocale();
  // Only a known word, never an address: the page must not send people to other sites.
  const params = use(searchParams);
  const free = params.next === 'free';
  const home = free ? '/play?mode=free' : '/';
  const suffix = free ? '?next=free' : '';
  const [error, setError] = useState<string | null>(params.error ? 'auth.googleFailed' : null);
  const [pending, setPending] = useState(false);
  // Starts empty: agreeing to marketing has to be the player's own step.
  const [marketing, setMarketing] = useState(false);
  const signup = mode === 'signup';

  async function submit(email: string, password: string, company: string): Promise<string | null> {
    if (signup) {
      const res = await fetch('/api/auth/signup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password, company, marketing }),
      });
      if (!res.ok) {
        const { code } = await res.json().catch(() => ({ code: null }));
        return SIGNUP_ERRORS[code] ?? 'auth.signupFailed';
      }
    }
    const login = await signIn('credentials', { email, password, redirect: false });
    if (login?.error) return signup ? 'auth.accountCreated' : 'auth.loginError';
    router.push(home);
    router.refresh();
    return null;
  }

  async function withGoogle() {
    setError(null);
    setPending(true);
    // Always written, so a choice from an earlier visit does not slip through.
    document.cookie = `${NEWS_COOKIE}=${signup && marketing ? 1 : 0}; path=/; max-age=600; samesite=lax`;
    try {
      await signIn('google', { redirectTo: home });
    } catch {
      setError('auth.errors.network');
      setPending(false);
    }
  }

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    setError(null);
    setPending(true);
    setError(
      await submit(
        String(fd.get('email') ?? ''),
        String(fd.get('password') ?? ''),
        String(fd.get('company') ?? ''),
      ).catch(() => 'auth.errors.network'),
    );
    setPending(false);
  }

  return (
    <main style={{ maxWidth: 420, margin: '0 auto', padding: 24 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12 }}>
        <Link href="/" style={{ fontSize: 12, color: 'var(--muted)' }}>
          {t('common.backHome')}
        </Link>
        <LocaleSelect variant="inline" />
      </div>
      <div style={{ marginTop: 20 }}>
        <BrandLogo size="sm" alt={t('home.brand')} />
      </div>
      <h1 className="heading" style={{ fontSize: 24, color: 'var(--blue)', marginTop: 16 }}>
        {t(signup ? 'auth.signUp' : 'auth.logIn')}
      </h1>
      <p style={{ color: 'var(--muted)', fontSize: 14, lineHeight: 1.5 }}>
        {t(signup ? 'auth.signupHint' : 'auth.loginHint')}
      </p>
      {signup && (
        <label className="consent">
          <input type="checkbox" checked={marketing} onChange={(e) => setMarketing(e.target.checked)} />
          <span>{t('auth.marketing')}</span>
        </label>
      )}
      {google && (
        <div className="auth-google">
          <button type="button" className="btn-ghost" disabled={pending} onClick={() => void withGoogle()}>
            <GoogleMark />
            {t('auth.google')}
          </button>
          <span>{t('auth.or')}</span>
        </div>
      )}
      <form
        className="panel"
        style={{ marginTop: google ? 0 : 20, display: 'flex', flexDirection: 'column', gap: 12 }}
        onSubmit={onSubmit}
      >
        {signup && (
          <label>
            <span className="label">{t('auth.company')}</span>
            <input
              className="input"
              name="company"
              required
              minLength={2}
              maxLength={20}
              autoComplete="organization"
            />
            <span className="meta">{t('farm.rating.nameHint')}</span>
          </label>
        )}
        <label>
          <span className="label">{t('auth.email')}</span>
          <input className="input" type="email" name="email" required maxLength={254} autoComplete="email" />
        </label>
        <label>
          <span className="label">{t('auth.password')}</span>
          <input
            className="input"
            type="password"
            name="password"
            required
            minLength={signup ? 8 : undefined}
            maxLength={72}
            autoComplete={signup ? 'new-password' : 'current-password'}
          />
          {signup && <span className="meta">{t('auth.passwordHint')}</span>}
        </label>
        {error && (
          <p role="alert" style={{ color: 'var(--red)', fontSize: 14, margin: 0 }}>
            {t(error)}
            {google && error === 'auth.loginError' && ` ${t('auth.googleOnly')}`}
          </p>
        )}
        <button type="submit" className="btn" disabled={pending}>
          {pending ? '…' : t(signup ? 'auth.createAccount' : 'auth.logIn')}
        </button>
      </form>
      <p className="meta legal-note">
        {t('auth.agree')} <Link href="/terms">{t('legal.terms')}</Link> · <Link href="/privacy">{t('legal.privacy')}</Link>
      </p>
      <p className="auth-links">
        {signup ? (
          <Link href={`/login${suffix}`}>{t('auth.haveAccount')}</Link>
        ) : (
          <Link href={`/signup${suffix}`}>
            {t('auth.noAccount')} {t('auth.signUpLink')}
          </Link>
        )}
        <Link href={home}>{t('auth.devPlay')}</Link>
      </p>
    </main>
  );
}

/** Google asks for its own mark, unchanged, on the button. */
function GoogleMark() {
  return (
    <svg width="20" height="20" viewBox="0 0 48 48" aria-hidden>
      <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z" />
      <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z" />
      <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z" />
      <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z" />
    </svg>
  );
}
