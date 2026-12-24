import type { Award, Diploma, FarmField, MerchColor, OfficeStyle } from '@/game/farm/catalog';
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
  /** Diplomas on the wall. */
  wall?: { kind: Diploma; step: number }[];
  /** Small pictures next to the name, see `signOf`. */
  pins?: string[];
  /** The building, an index in HOMES. */
  home: number;
  /** In the league this week; null without points. */
  place: { n: number; league: number } | null;
  /** Set for friends of the player who asks. */
  friend?: boolean;
};

export type City = {
  /** The nearest to the player's office first. The player's own is not here. */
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
/**
 * Who lives there: friends and permanent neighbours, who came to the game at about the same time; rivals from the
 * same league; leaders of the week; guests, others every day. Places nobody takes go to more permanent neighbours.
 */
export const CITY_PLACES = { near: 12, rivals: 4, leaders: 3, guests: 3 };
/** Whoever has not played for so long gives up the place, except to friends. */
export const CITY_AWAY_DAYS = 30;

type Groups = { friends: string[]; near: string[]; rivals: string[]; leaders: string[]; guests: string[] };
/** Everyone once, in the order they get lots: those who stay for long come first, so houses rarely move. */
export function cityOf({ friends, near, rivals, leaders, guests }: Groups): string[] {
  const all = new Set(friends);
  const add = (ids: string[], most: number) => {
    for (const id of ids) {
      if (most <= 0 || all.size >= CITY_NEIGHBOURS) return;
      if (all.has(id)) continue;
      all.add(id);
      most -= 1;
    }
  };
  const settled = [...friends, ...near.filter((id) => !friends.includes(id))].slice(0, Math.max(CITY_PLACES.near, friends.length));
  add(settled, Infinity);
  add(rivals, CITY_PLACES.rivals);
  add(leaders, CITY_PLACES.leaders);
  add(guests, CITY_PLACES.guests);
  add(near, Infinity);
  return [...all].slice(0, CITY_NEIGHBOURS);
}
