'use client';

import { useFarmText } from '@/components/farm/farmPanels';
import { roleLabel } from '@/components/play/format';
import { TRAINING } from '@/game/farm/catalog';
import { bugTips, type BugWeek, type FarmState } from '@/game/farm/engine';

/** What bugs cost and what would help. The amounts in the tips are averages, not promises. */
export function BugReport({ state, bugs }: { state: FarmState; bugs: BugWeek }) {
  const { t, fmt, time } = useFarmText();
  if (!bugs.dirty) return <p className="bug-clean">{t('farm.bugs.clean', { n: bugs.jobs })}</p>;
  const { train, gap } = bugTips(state, bugs);
  const field = gap && t(`farm.field.names.${gap.field}`);
  const names = gap?.own.slice(0, 3).map((p) => p.name).join(', ');
  return (
    <>
      <table>
        <tbody>
          <tr className="sum">
            <th scope="row">{t('farm.bugs.cut')}</th>
            <td className="loss">{fmt(0 - bugs.cut)}</td>
          </tr>
          <tr>
            <th scope="row">{t('farm.bugs.projects')}</th>
            <td>{t('farm.bugs.of', { n: bugs.dirty, all: bugs.jobs })}</td>
          </tr>
          {bugs.time > 0 && (
            <tr>
              <th scope="row">{t('farm.bugs.time')}</th>
              <td>{time(bugs.time)}</td>
            </tr>
          )}
        </tbody>
      </table>
      {((train && bugs.trained > 0) || gap) && (
        <div className="bug-tips">
          <b>{t('farm.bugs.tips')}</b>
          <ul className="plain">
            {train && bugs.trained > 0 && (
              <li>
                {t('farm.bugs.train', { amount: fmt(bugs.trained) })}{' '}
                {t('farm.bugs.first', {
                  name: train.name,
                  role: roleLabel(t, train.role),
                  tier: t(`tiers.${TRAINING[train.tier]!.to}`),
                })}
              </li>
            )}
            {gap && (
              <li>
                {t('farm.bugs.match', { amount: fmt(bugs.matched) })}{' '}
                {names
                  ? t('farm.bugs.own', { field: field!, names })
                  : t('farm.bugs.hire', { field: field!, role: roleLabel(t, gap.role) })}
              </li>
            )}
          </ul>
        </div>
      )}
    </>
  );
}
