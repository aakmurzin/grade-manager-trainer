'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { signIn } from 'next-auth/react';
import { FormEvent, use, useState } from 'react';
import { BrandLogo } from '@/components/BrandLogo';
import { LocaleSelect } from '@/components/LocaleSelect';
import { useLocale } from '@/i18n/LocaleProvider';

export type AuthPageProps = { searchParams: Promise<{ next?: string }> };

const SIGNUP_ERRORS: Record<string, string> = {
  taken: 'auth.errors.taken',
  tooMany: 'auth.errors.tooMany',
  invalid: 'auth.errors.invalid',
  unavailable: 'auth.errors.unavailable',
  nameTaken: 'farm.rating.nameError.taken',
  nameInvalid: 'farm.rating.nameError.invalid',
};

export function AuthForm({ mode, searchParams }: AuthPageProps & { mode: 'login' | 'signup' }) {
  const router = useRouter();
  const { t } = useLocale();
  // Only a known word, never an address: the page must not send people to other sites.
  const free = use(searchParams).next === 'free';
  const suffix = free ? '?next=free' : '';
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const signup = mode === 'signup';

  async function submit(email: string, password: string, company: string): Promise<string | null> {
    if (signup) {
      const res = await fetch('/api/auth/signup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password, company }),
      });
      if (!res.ok) {
        const { code } = await res.json().catch(() => ({ code: null }));
        return SIGNUP_ERRORS[code] ?? 'auth.signupFailed';
      }
    }
    const login = await signIn('credentials', { email, password, redirect: false });
    if (login?.error) return signup ? 'auth.accountCreated' : 'auth.loginError';
    router.push(free ? '/play?mode=free' : '/');
    router.refresh();
    return null;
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
      <form
        className="panel"
        style={{ marginTop: 20, display: 'flex', flexDirection: 'column', gap: 12 }}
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
          </p>
        )}
        <button type="submit" className="btn" disabled={pending}>
          {pending ? '…' : t(signup ? 'auth.createAccount' : 'auth.logIn')}
        </button>
      </form>
      <p className="auth-links">
        {signup ? (
          <Link href={`/login${suffix}`}>{t('auth.haveAccount')}</Link>
        ) : (
          <Link href={`/signup${suffix}`}>
            {t('auth.noAccount')} {t('auth.signUpLink')}
          </Link>
        )}
        <Link href={free ? '/play?mode=free' : '/'}>{t('auth.devPlay')}</Link>
      </p>
    </main>
  );
}
