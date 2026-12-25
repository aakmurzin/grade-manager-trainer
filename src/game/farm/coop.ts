import type { FarmField, Present } from '@/game/farm/catalog';
import type { GiftProject, JointOffer, JointTerms } from '@/game/farm/engine';

/** What the player sees of joint work with others. Nobody's email or id is here. */
export type Coop = {
  /** False until the company has a name: the other player sees who invites. */
  named: boolean;
  /** When the next contract may begin; null: now. */
  freeAt: number | null;
  /** The own invitation nobody has answered yet: to a company, or to whoever opens the link. */
  invite: { id: string; to: string | null; code: string | null; offer: JointOffer | null } | null;
  /** `offer` is null in invitations from before the project was chosen first. */
  incoming: { id: string; from: string; level: number; field: FarmField | null; offer: JointOffer | null }[];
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
  treats: { id: string; from: string; treat: Present }[];
  /** Came by a link or shared a contract; `to` is the row that says so. */
  friends: { to: string; name: string; level: number }[];
  /** Of the link for friends; null until the player asks for one. */
  link: string | null;
};

/** What an invite link shows before it is accepted. */
export type CoopInvite = { kind: 'joint' | 'friend'; id: string; from: string; level: number; field: FarmField | null; offer: JointOffer | null };

export type CoopRequest =
  | { do: 'invite'; name?: string; friend?: string; offer?: JointOffer }
  | { do: 'link' }
  | { do: 'accept' | 'decline' | 'cancel'; id: string };
/** Reasons an answer is no; the texts are in `farm.coop.errors`. */
export type CoopError = 'name' | 'level' | 'busy' | 'theyBusy' | 'gone' | 'self' | 'failed';
