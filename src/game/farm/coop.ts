import type { FarmField, Treat } from '@/game/farm/catalog';
import type { GiftProject, JointTerms } from '@/game/farm/engine';

/** What the player sees of joint work with others. Nobody's email or id is here. */
export type Coop = {
  /** False until the company has a name: the other player sees who invites. */
  named: boolean;
  /** When the next contract may begin; null: now. */
  freeAt: number | null;
  /** The own invitation nobody has answered yet: to a company, or to whoever opens the link. */
  invite: { id: string; to: string | null; code: string | null } | null;
  incoming: { id: string; from: string; level: number; field: FarmField | null }[];
  /** The latest contract, until both know how it ended. */
  joint: {
    terms: JointTerms;
    /** The industry of the other half. */
    theirs: FarmField;
    mineDone: boolean;
    theirsDone: boolean;
    /** Both halves in time, or not; null while it is open. */
    both: boolean | null;
  } | null;
  gifts: { id: string; from: string; project: GiftProject; until: number }[];
  treats: { id: string; from: string; treat: Treat }[];
  /** Whom a project can be given to: `to` is a contract with them. */
  friends: { to: string; name: string }[];
};

/** What an invite link shows before it is accepted. */
export type CoopInvite = { id: string; from: string; level: number; field: FarmField | null };

export type CoopRequest =
  | { do: 'invite'; name?: string; friend?: string }
  | { do: 'accept' | 'decline' | 'cancel'; id: string };
/** Reasons an answer is no; the texts are in `farm.coop.errors`. */
export type CoopError = 'name' | 'level' | 'busy' | 'theyBusy' | 'gone' | 'self' | 'failed';
