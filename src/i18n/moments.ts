import type { AppLocale } from '@/i18n/archetypes';
import { translateUi } from '@/i18n/LocaleProvider';

/** Report moments are stored in English (also on the server), so they are matched and translated on screen. */
const MOMENTS: [key: string, pattern: RegExp, params: string[]][] = [
  ['neverAssigned', /^Hired staff but never assigned/, []],
  ['rerolls', /^Excessive candidate rerolls \((\d+)/, ['n']],
  [
    'mismatches',
    /^Avoidable mismatches: (\d+)\/(\d+) .* within (\d+)w\)$/,
    ['avoidable', 'forced', 'weeks'],
  ],
  ['noProjects', /^No projects assigned/, []],
  ['churn', /^Client churned with satisfaction (\S+) \(lost ~\$(.+)\)$/, ['satisfaction', 'value']],
  ['noBonuses', /^Team sat without bonuses/, []],
  ['quit', /^(\w+) quit \(.*\) at morale (-?\d+)$/, ['role', 'morale']],
  ['burned', /^Burned ~(\d+)% of budget/, ['pct']],
  ['nearBroke', /^Budget near bankruptcy \(\$(\S+) \/ start \$(\S+)\)$/, ['budget', 'start']],
  ['bankrupt', /^Company went bankrupt \(final budget \$(\S+)\)$/, ['budget']],
  ['noDecisions', /^No assignment decisions/, []],
  ['queueWaited', /^Queue waited .* across (\d+) weeks$/, ['weeks']],
  ['officeFull', /^Office stayed full with backlog for (\d+) weeks/, ['weeks']],
  ['noActivity', /^Session had almost no management activity/, []],
];

export function translateMoment(locale: AppLocale, description: string): string {
  if (locale === 'en') return description;
  for (const [key, pattern, names] of MOMENTS) {
    const match = description.match(pattern);
    if (!match) continue;
    const params = Object.fromEntries(names.map((name, i) => [name, match[i + 1]!]));
    if (params.role) params.role = translateUi(locale, `roles.${params.role}`);
    return translateUi(locale, `report.moments.${key}`, params);
  }
  return description;
}
