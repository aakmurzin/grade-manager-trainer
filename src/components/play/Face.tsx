import type { SkillTier } from '@/game';
import type { FarmRole } from '@/game/farm/catalog';
import { useLocale } from '@/i18n/LocaleProvider';
import { personStyle } from '@/render/pixelArt';

export function Face({ role, name }: { role: FarmRole; name: string }) {
  return (
    <span className="face" aria-hidden>
      <i className="px" style={personStyle(role, name, 2)} />
    </span>
  );
}

export function TierTag({ tier }: { tier: SkillTier }) {
  const { t } = useLocale();
  return <span className={`tag ${tier}`}>{t(`tiers.${tier}`)}</span>;
}
