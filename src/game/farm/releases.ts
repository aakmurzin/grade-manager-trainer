/**
 * What changed in the game, the newest first. Players who already have a company see each release once.
 * Add an entry with every update players will notice: three to five short items, texts in `farm.release.items`.
 */
export type Release = {
  /** The day it came out, which is also the order; a second one that day gets a letter: 2026-12-25b. */
  id: string;
  items: { key: string; icon: string; /** Where to try it. */ go?: 'city' }[];
};

export const RELEASES: Release[] = [
  {
    id: '2026-12-25k',
    items: [{ key: 'coffeeAtWork', icon: 'ui/treat_coffee' }],
  },
  {
    id: '2026-12-25j',
    items: [{ key: 'firstSteps', icon: 'ui/nav_sales' }],
  },
  {
    id: '2026-12-25i',
    items: [
      { key: 'tryOn', icon: 'decor/sofa' },
      { key: 'inOrder', icon: 'ui/project_shop' },
      { key: 'askFirst', icon: 'ui/bubble_money', go: 'city' },
    ],
  },
  {
    id: '2026-12-25h',
    items: [
      { key: 'desksMove', icon: 'ui/nav_office' },
      { key: 'turn', icon: 'decor/sofa_turn' },
      { key: 'fairGifts', icon: 'ui/nav_team' },
      { key: 'software', icon: 'ui/project_app' },
    ],
  },
  {
    id: '2026-12-25g',
    items: [
      { key: 'leave', icon: 'ui/stress' },
      { key: 'pay', icon: 'ui/bubble_money' },
      { key: 'idle', icon: 'ui/nav_team' },
      { key: 'desks', icon: 'ui/nav_office' },
    ],
  },
  {
    id: '2026-12-25f',
    items: [
      { key: 'fields', icon: 'ui/bubble_money' },
      { key: 'appIcon', icon: 'ui/project_app' },
      { key: 'appStart', icon: 'ui/nav_office' },
      { key: 'invite', icon: 'ui/nav_recruit' },
    ],
  },
  {
    id: '2026-12-25e',
    items: [
      { key: 'install', icon: 'ui/project_app' },
      { key: 'icons', icon: 'ui/good_design' },
    ],
  },
  {
    id: '2026-12-25c',
    items: [{ key: 'zoom', icon: 'ui/project_app' }],
  },
  {
    id: '2026-12-25b',
    items: [
      { key: 'fund', icon: 'ui/bubble_money', go: 'city' },
      { key: 'needs', icon: 'ui/nav_team' },
    ],
  },
  {
    id: '2026-12-25',
    items: [
      { key: 'cafe', icon: 'ui/treat_coffee', go: 'city' },
      { key: 'joint', icon: 'ui/nav_team' },
      { key: 'phone', icon: 'ui/project_app' },
      { key: 'pnl', icon: 'ui/bubble_money' },
    ],
  },
];

/** Releases since `seen`. Without it only the last one: the rest is old news for everybody. */
export const releasesAfter = (seen: string | null, all = RELEASES) => (seen ? all.filter((r) => r.id > seen).slice(0, 3) : all.slice(0, 1));
