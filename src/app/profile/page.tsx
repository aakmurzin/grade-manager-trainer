'use client';

import Link from 'next/link';
import { FormEvent, useEffect, useState } from 'react';
import { signOut, useSession } from 'next-auth/react';
import { LocaleSelect } from '@/components/LocaleSelect';
import { BrandLogo } from '@/components/BrandLogo';
import { GradeLink } from '@/components/GradeLink';
import { accountKey } from '@/game/farm/save';
import { useLocale } from '@/i18n/LocaleProvider';

export default function ProfilePage() {
  const { data: auth, status } = useSession();
  const { t } = useLocale();
  const [me, setMe] = useState<{
    email?: string;
    companyName?: string | null;
    managerLevel?: string;
    hasPassword?: boolean;
    marketing?: boolean;
  } | null>(null);

  useEffect(() => {
    if (status !== 'authenticated') return;
    void fetch('/api/me')
      .then((r) => (r.ok ? r.json() : null))
      .then(setMe)
      .catch(() => setMe(null));
  }, [status]);

  const levelKey = me?.managerLevel ?? 'trainee';

  return (
    <main style={{ maxWidth: 520, margin: '40px auto', padding: 24 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12 }}>
        <Link href="/" style={{ fontSize: 12, color: 'var(--muted)' }}>
          {t('common.backHome')}
        </Link>
        <LocaleSelect variant="inline" />
      </div>
      <div style={{ marginTop: 16 }}>
        <BrandLogo size="sm" alt={t('home.brand')} />
      </div>
      <h1 className="heading" style={{ fontSize: 24, color: 'var(--blue)', marginTop: 16 }}>
        {t('profile.title')}
      </h1>
      <div className="panel" style={{ marginTop: 20 }}>
        {me?.companyName && (
          <>
            <div className="label">{t('auth.company')}</div>
            <div style={{ fontSize: 18, fontWeight: 600, marginBottom: 16, overflowWrap: 'anywhere' }}>{me.companyName}</div>
          </>
        )}
        <div className="label">{t('profile.managerLevel')}</div>
        <div style={{ fontSize: 18, fontWeight: 600, marginBottom: 16 }}>
          {t(`levels.${levelKey}`)}
        </div>
        <div className="label">{t('profile.email')}</div>
        <div style={{ color: 'var(--muted)', marginBottom: 20 }}>
          {me?.email ?? auth?.user?.email ?? '—'}
        </div>
        {me?.marketing != null && <Marketing initial={me.marketing} />}
        {status === 'authenticated' ? (
          <button
            type="button"
            className="btn"
            style={{ marginTop: 20 }}
            onClick={() => void signOut({ callbackUrl: '/' })}
          >
            {t('profile.logOut')}
          </button>
        ) : (
          <p style={{ marginTop: 16 }}>
            <Link href="/login">{t('profile.logIn')}</Link>
          </p>
        )}
        <GradeLink game="trainer" place="profile" compact />
      </div>
      {status === 'authenticated' && <DeleteAccount userId={auth?.user?.id} hasPassword={me?.hasPassword ?? true} />}
      <p className="auth-links">
        <Link href="/privacy">{t('legal.privacy')}</Link>
        <Link href="/terms">{t('legal.terms')}</Link>
      </p>
    </main>
  );
}

function Marketing({ initial }: { initial: boolean }) {
  const { t } = useLocale();
  const [on, setOn] = useState(initial);
  const [pending, setPending] = useState(false);
  const [failed, setFailed] = useState(false);

  async function change(marketing: boolean) {
    setPending(true);
    const res = await fetch('/api/me', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ marketing }),
    }).catch(() => null);
    setPending(false);
    setFailed(!res?.ok);
    if (res?.ok) setOn(marketing);
  }

  return (
    <>
      <label className="consent">
        <input type="checkbox" checked={on} disabled={pending} onChange={(e) => void change(e.target.checked)} />
        <span>{t('auth.marketing')}</span>
      </label>
      {failed && (
        <p role="alert" style={{ color: 'var(--red)', fontSize: 14, margin: 0 }}>
          {t('auth.errors.network')}
        </p>
      )}
    </>
  );
}

function DeleteAccount({ userId, hasPassword }: { userId: string | undefined; hasPassword: boolean }) {
  const { t } = useLocale();
  const [open, setOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const proof = String(new FormData(e.currentTarget).get('proof') ?? '');
    setPending(true);
    setError(null);
    const res = await fetch('/api/me', {
      method: 'DELETE',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(hasPassword ? { password: proof } : { email: proof }),
    }).catch(() => null);
    if (res?.ok) {
      if (userId) localStorage.removeItem(accountKey(userId));
      await signOut({ callbackUrl: '/' });
      return;
    }
    setPending(false);
    setError(
      res?.status === 403 ? (hasPassword ? 'profile.wrongPassword' : 'profile.wrongEmail') : res?.status === 429 ? 'auth.errors.tooMany' : 'auth.errors.network',
    );
  }

  if (!open) {
    return (
      <button type="button" className="btn-ghost danger" style={{ marginTop: 20 }} onClick={() => setOpen(true)}>
        {t('profile.delete')}
      </button>
    );
  }
  return (
    <form
      className="panel"
      style={{ marginTop: 20, display: 'flex', flexDirection: 'column', gap: 12 }}
      onSubmit={onSubmit}
    >
      <p style={{ margin: 0, lineHeight: 1.5 }}>{t(hasPassword ? 'profile.deleteHint' : 'profile.deleteHintEmail')}</p>
      <label>
        <span className="label">{t(hasPassword ? 'auth.password' : 'auth.email')}</span>
        <input
          className="input"
          type={hasPassword ? 'password' : 'email'}
          name="proof"
          required
          autoComplete={hasPassword ? 'current-password' : 'off'}
        />
      </label>
      {error && (
        <p role="alert" style={{ color: 'var(--red)', fontSize: 14, margin: 0 }}>
          {t(error)}
        </p>
      )}
      <button type="submit" className="btn-ghost danger" disabled={pending}>
        {t('profile.deleteForever')}
      </button>
      <button type="button" className="btn-ghost" disabled={pending} onClick={() => setOpen(false)}>
        {t('profile.cancel')}
      </button>
    </form>
  );
}
