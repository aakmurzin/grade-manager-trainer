'use client';

import { useState } from 'react';
import { useLocale } from '@/i18n/LocaleProvider';

/** Asks once about marketing emails, when a whole week of play shows the game is liked. */
export function NewsDialog({ email, onClose }: { email: string; onClose: () => void }) {
  const { t } = useLocale();
  const [pending, setPending] = useState(false);
  const [failed, setFailed] = useState(false);

  async function answer(marketing: boolean) {
    setPending(true);
    const res = await fetch('/api/me', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ marketing }),
    }).catch(() => null);
    // A yes that did not arrive must not look like one; a no can simply be asked another day.
    if (res?.ok || !marketing) return onClose();
    setPending(false);
    setFailed(true);
  }

  return (
    <div className="overlay" role="dialog" aria-modal="true">
      <div className="dialog small">
        <h2>{t('farm.news.title')}</h2>
        <p style={{ lineHeight: 1.5 }}>{t('farm.news.body')}</p>
        <p className="meta" style={{ overflowWrap: 'anywhere' }}>
          {t('farm.news.where', { email })}
        </p>
        {failed && (
          <p role="alert" style={{ color: 'var(--red)', fontSize: 14 }}>
            {t('auth.errors.network')}
          </p>
        )}
        <button type="button" className="btn block" disabled={pending} onClick={() => void answer(true)}>
          {t('farm.news.yes')}
        </button>
        <button
          type="button"
          className="btn-ghost block"
          style={{ marginTop: 14 }}
          disabled={pending}
          onClick={() => void answer(false)}
        >
          {t('farm.news.no')}
        </button>
      </div>
    </div>
  );
}
