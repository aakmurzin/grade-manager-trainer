import { useEffect, useState } from "react";
import type { SkillTier } from "@/game";
import type { FarmRole } from "@/game/farm/catalog";
import { useLocale } from "@/i18n/LocaleProvider";
import { drawMerch, merchUrl, personStyle, type Wear } from "@/render/pixelArt";

/** `wear`: the team's merch; without it people dress by role. */
export function Face({
  role,
  name,
  wear,
}: {
  role: FarmRole;
  name: string;
  wear?: Wear;
}) {
  const [, redraw] = useState("");
  const { color, letter } = wear ?? {};
  useEffect(() => {
    if (!color || !letter) return;
    let stale = false;
    drawMerch(role, { color, letter })
      .then((url) => !stale && redraw(url))
      .catch(() => console.error("Missing merch", role));
    return () => {
      stale = true;
    };
  }, [role, color, letter]);
  return (
    <span className="face" aria-hidden>
      <i
        className="px"
        style={personStyle(role, name, 2, wear && merchUrl(role, wear))}
      />
    </span>
  );
}

export function TierTag({ tier }: { tier: SkillTier }) {
  const { t } = useLocale();
  return <span className={`tag ${tier}`}>{t(`tiers.${tier}`)}</span>;
}
