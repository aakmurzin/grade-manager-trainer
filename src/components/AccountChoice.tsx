'use client';

import { useState } from 'react';
import { useLocale } from '@/i18n/LocaleProvider';

/** A yes or no kept in the account, saved at once. */
export function AccountChoice({
  name,
  label,
  initial,
  onSaved,
}: {
  name: 'marketing' | 'inCity';
  label: string;
  initial: boolean;
  onSaved?: (on: boolean) => void;
}) {
  const { t } = useLocale();
  const [on, setOn] = useState(initial);
  const [pending, setPending] = useState(false);
  const [failed, setFailed] = useState(false);

  async function change(next: boolean) {
    setPending(true);
    const res = await fetch('/api/me', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ [name]: next }),
    }).catch(() => null);
    setPending(false);
    setFailed(!res?.ok);
    if (!res?.ok) return;
    setOn(next);
    onSaved?.(next);
  }

  return (
    <>
      <label className="consent">
        <input type="checkbox" checked={on} disabled={pending} onChange={(e) => void change(e.target.checked)} />
        <span>{label}</span>
      </label>
      {failed && (
        <p role="alert" style={{ color: 'var(--red)', fontSize: 14, margin: 0 }}>
          {t('auth.errors.network')}
        </p>
      )}
    </>
  );
}
