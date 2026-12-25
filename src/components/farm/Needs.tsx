'use client';

import { roleLabel, type T } from '@/components/play/format';
import { TIER_NAMES } from '@/game/farm/catalog';
import { lacking, needsOf, type Need, type Person, type Project } from '@/game/farm/engine';
import { useLocale } from '@/i18n/LocaleProvider';

/** «Dev Middle+»; a place without a role is any one of the crew. */
export const needLabel = (t: T, { role, tier }: Need) =>
  `${role ? roleLabel(t, role) : t('farm.needs.one')} ${TIER_NAMES[tier]}${tier === 'senior' ? '' : '+'}`;

/** Equal places together: «2 × Dev Junior+». */
export function needLines(t: T, needs: Need[]): string[] {
  const labels = needs.map((n) => needLabel(t, n));
  return [...new Set(labels)].map((l) => {
    const n = labels.filter((x) => x === l).length;
    return n > 1 ? `${n} × ${l}` : l;
  });
}

/** Whom a project takes, one line per role. With `crew` every line also shows whether it is covered. */
export function Needs({ project, crew }: { project: Pick<Project, 'kind' | 'need' | 'ask' | 'big'>; crew?: Person[] }) {
  const { t } = useLocale();
  const needs = needsOf(project);
  const short = crew && lacking(project, crew).map((n) => needLabel(t, n));
  return (
    <span className="needs">
      {needLines(t, needs).map((line) => {
        const met = short && !short.some((s) => line.endsWith(s));
        return (
          <span key={line} className={met == null ? undefined : met ? 'met' : 'unmet'}>
            {met == null ? '' : met ? '✓ ' : '✗ '}
            {line}
          </span>
        );
      })}
    </span>
  );
}
