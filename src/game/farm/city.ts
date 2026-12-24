import type { Award, FarmField, MerchColor, OfficeStyle } from '@/game/farm/catalog';
import type { OfficeScene, OfficeTier } from '@/render/scene';

/** What everyone sees of a company from the street. */
export type CityCompany = {
  name: string;
  level: number;
  field: FarmField | null;
  stars: number;
  second?: { field: FarmField; stars: number } | null;
  /** Badges for big contracts. */
  awards?: Award[];
  /** The building, an index in HOMES. */
  home: number;
  /** In the league this week; null without points. */
  place: { n: number; league: number } | null;
};

export type City = {
  /** Oldest companies first. The player's own is not here. */
  companies: CityCompany[];
  /** Null without an account. A company without a name or hidden by its owner stays off the map. */
  me: { name: string | null; hidden: boolean } | null;
};

/** What a guest sees inside: furniture and people, nothing about money, clients or work. */
export type CityOffice = CityCompany & {
  scene: OfficeScene;
  tier: OfficeTier;
  style: OfficeStyle | null;
  merch: MerchColor | null;
};

/** Letters needed to look for a company by name, and how many are shown. */
export const CITY_FIND = { min: 2, max: 8 };

/** 25 lots without the player's own, Grade and the park. */
export const CITY_NEIGHBOURS = 22;
