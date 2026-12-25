import type { FarmRole } from '@/game/farm/catalog';
import type { DecorKind, Diploma } from '@/game/farm/catalog';
import type { DeskSpot } from '@/game/layout';

/** What the office picture needs to know. The trainer and the farm each translate their state into it. */
export interface OfficeScene {
  /** The building, an index in HOMES: decides what is outside the windows. The trainer has none. */
  home?: number;
  rooms: {
    id: string;
    /** Tiles along a wall; by the number of desks without it. */
    grid?: number;
    /** Who sits at each desk. */
    desks: (string | null)[];
    /** Where each desk stands; in rows without it. */
    spots?: DeskSpot[];
    /** Desks of the product team: they stand apart, and `gone` tells which places on the benches they left. */
    team?: { gone: number[]; seats: { id: string; gx: number; gy: number }[]; sign?: { gx: number; gy: number } };
    /** `sprites`: one per tile, for furniture made of sections. */
    decor: { id: string; kind: DecorKind; gx: number; gy: number; turn?: boolean; sprites?: string[] }[];
    /** Diplomas under the company sign, from left to right. */
    wall?: { kind: Diploma; step: number }[];
  }[];
  people: ScenePerson[];
}

export interface ScenePerson {
  id: string;
  role: FarmRole;
  name: string;
  /** Stays at the desk instead of strolling around. */
  busy: boolean;
  tired: boolean;
  /** Talks to a client on the phone. */
  call?: boolean;
  /** Percent, or a time span the bar follows on its own. Null hides the bar. */
  progress: number | { from: number; to: number } | null;
  /** Something to tap over the head. */
  bubble?: 'money' | 'bug' | 'release' | null;
}

export type Earned = { id: number; by?: string; amount: number };
export type OfficeTier = 1 | 2 | 3;
