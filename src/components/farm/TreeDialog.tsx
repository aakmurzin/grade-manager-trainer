'use client';

import { NEW_YEAR } from '@/game/farm/catalog';
import { useLocale } from '@/i18n/LocaleProvider';
import { pxUrl, spriteBox } from '@/render/pixelArt';

/** The New Year present: a tree for the office. */
export function TreeDialog({ onTake }: { onTake: () => void }) {
  const { t } = useLocale();
  const { w, h } = spriteBox('decor/xmas');
  return (
    <div className="overlay" role="dialog" aria-modal="true" aria-label={t('farm.tree.title')}>
      <div className="dialog small tree-gift">
        <h2>{t('farm.tree.title')}</h2>
        {/* eslint-disable-next-line @next/next/no-img-element -- tiny pixel sprite */}
        <img className="px" src={pxUrl('decor/xmas')} width={w * 2} height={h * 2} alt="" />
        <p>{t('farm.tree.text', { n: NEW_YEAR.mood })}</p>
        <button type="button" className="btn block" onClick={onTake}>
          {t('farm.tree.take')}
        </button>
      </div>
    </div>
  );
}
