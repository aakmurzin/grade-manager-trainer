'use client';

import Link from 'next/link';
import type { RoleId } from '@/game';
import type { DecorKind } from '@/game/farm/catalog';
import { useLocale } from '@/i18n/LocaleProvider';
import { decorKey, personStyle, pxUrl } from '@/render/pixelArt';

const MODES: { id: 'trainer' | 'free'; href: string; people: [RoleId, string][]; decor: DecorKind[] }[] = [
  {
    id: 'trainer',
    href: '/play',
    people: [['sales', 'Alex'], ['dev', 'Tomas'], ['accountant', 'Olga']],
    decor: ['server'],
  },
  {
    id: 'free',
    href: '/play?mode=free',
    people: [['designer', 'Kate'], ['team_lead', 'Jakub']],
    decor: ['arcade', 'tree'],
  },
];

/** Two games behind one door. */
export function ModePicker() {
  const { t } = useLocale();
  return (
    <div className="mode-grid">
      {MODES.map(({ id, href, people, decor }) => (
        <Link key={id} className="mode-card" href={href}>
          <div className="mode-art" aria-hidden>
            {people.map(([role, name]) => (
              <i key={role} className="px" style={personStyle(role, name, 1)} />
            ))}
            {decor.map((kind) => (
              // eslint-disable-next-line @next/next/no-img-element
              <img key={kind} className="px" src={pxUrl(decorKey(kind))} alt="" />
            ))}
          </div>
          <strong>{t(`mode.${id}`)}</strong>
          <span>{t(`mode.${id}Hint`)}</span>
        </Link>
      ))}
    </div>
  );
}
