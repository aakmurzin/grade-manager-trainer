import type { RoleId } from '@/game/decisionLog/types';
import type { DecorKind } from '@/game/farm/catalog';

/** What the office picture needs to know. The trainer and the farm each translate their state into it. */
export interface OfficeScene {
  rooms: {
    id: string;
    /** Who sits at each desk. */
    desks: (string | null)[];
    decor: { id: string; kind: DecorKind; gx: number; gy: number }[];
  }[];
  people: ScenePerson[];
}

export interface ScenePerson {
  id: string;
  role: RoleId;
  name: string;
  /** Stays at the desk instead of strolling around. */
  busy: boolean;
  tired: boolean;
  /** Percent, or a time span the bar follows on its own. Null hides the bar. */
  progress: number | { from: number; to: number } | null;
  /** Something to tap over the head. */
  bubble?: 'money' | 'bug' | 'release' | null;
}

export type Earned = { id: number; by?: string; amount: number };
export type OfficeTier = 1 | 2 | 3;
