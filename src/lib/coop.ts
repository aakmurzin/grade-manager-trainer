import { and, desc, eq, inArray, isNull, or, sql } from 'drizzle-orm';
import { alias } from 'drizzle-orm/pg-core';
import { getDb } from '@/db/client';
import { farmCoop, farmSaves, trainerUsers } from '@/db/schema';
import { COOP, COOP_SIZES, FARM_DOMAINS, GIFT, PROJECTS, TREAT, WELCOME, type FarmField } from '@/game/farm/catalog';
import type { Coop, CoopError, CoopInvite } from '@/game/farm/coop';
import { fieldsOf, jointSize, levelOf, otherHalf, type FarmState, type JointOffer, type JointTerms } from '@/game/farm/engine';
import { isRude } from '@/game/farm/rude';
import type { TimedAction } from '@/game/farm/sync';

/**
 * Work of two companies together. Each player's game still runs alone; what one side needs to know about
 * the other is only in `farm_coop`, and whatever the browser says about it is replaced with what is there.
 */

const HOUR = 3_600_000;
/** A partner's browser may tell about a half finished in time a little later. */
const LATE_NEWS = HOUR;
const MAX_GIFTS = 10;
const MAX_FRIENDS = 12;

const host = alias(trainerUsers, 'host');
const guest = alias(trainerUsers, 'guest');
type Row = typeof farmCoop.$inferSelect;
type Named = Row & { hostName: string | null; guestName: string | null };
type Outside = Pick<FarmState, 'xp' | 'field' | 'fame' | 'second' | 'masters' | 'joint' | 'sent' | 'gifts' | 'treats'>;

const mine = (me: string) => or(eq(farmCoop.hostId, me), eq(farmCoop.guestId, me));
const select = () =>
  getDb()
    .select({ row: farmCoop, hostName: host.companyName, guestName: guest.companyName })
    .from(farmCoop)
    .leftJoin(host, eq(host.id, farmCoop.hostId))
    .leftJoin(guest, eq(guest.id, farmCoop.guestId));
const flat = (rows: { row: Row; hostName: string | null; guestName: string | null }[]): Named[] =>
  rows.map(({ row, ...names }) => ({ ...row, ...names }));

const time = (d: Date | null) => d?.getTime() ?? null;
const nameOf = (name: string | null) => (name && !isRude(name) ? name : '…');
/** The other side of a row, as seen by `me`. */
const other = (r: Named, me: string) =>
  r.hostId === me ? { id: r.guestId, name: nameOf(r.guestName) } : { id: r.hostId, name: nameOf(r.hostName) };

const WAITS = { gift: GIFT.wait, treat: TREAT.wait, joint: COOP.inviteDays * 24 * HOUR };
const waitOf = (r: Row) => (r.kind === 'friend' ? Infinity : r.treat === 'welcome' ? WELCOME.wait : WAITS[r.kind]);
const isOpen = (r: Row, now: number) => !r.acceptedAt && !r.declinedAt && r.createdAt.getTime() > now - waitOf(r);
/** Rows that make two players friends: one came by the link of the other, or they have shared a contract. */
const isFriendly = (r: Row) => (r.kind === 'joint' || r.kind === 'friend') && !!r.acceptedAt;

/** What the one who invites has chosen; the partner's half is known only once somebody accepts. */
const offerOf = (r: Row): JointOffer | null => (r.size != null && r.hostField ? { size: r.size, field: r.hostField } : null);

function sidesOf(r: Named, me: string) {
  const isHost = r.hostId === me;
  const size = COOP_SIZES[r.size ?? 0]!;
  const dueAt = time(r.dueAt) ?? 0;
  const mineAt = time(isHost ? r.hostDoneAt : r.guestDoneAt);
  const theirsAt = time(isHost ? r.guestDoneAt : r.hostDoneAt);
  const terms: JointTerms = {
    id: r.id,
    partner: other(r, me).name,
    kind: size.kind,
    load: size.load,
    domain: (isHost ? r.hostField : r.guestField)!,
    dueAt,
  };
  return { terms, theirs: (isHost ? r.guestField : r.hostField)!, mineAt, theirsAt };
}

/** Whether both halves were ready in time; null while that is not known yet. */
function resultOf({ terms, mineAt, theirsAt }: ReturnType<typeof sidesOf>, now: number): boolean | null {
  const late = (at: number | null) => (at ?? now - LATE_NEWS) > terms.dueAt;
  if (late(mineAt) || late(theirsAt)) return false;
  return mineAt != null && theirsAt != null ? true : null;
}

const COOP_ACTIONS = new Set(['JOINT_START', 'JOINT_END', 'TAKE_GIFT', 'TAKE_TREAT']);

/** Puts what the table says in place of what the browser says; actions it does not confirm are left out. */
export async function confirmed(me: string, state: FarmState, actions: TimedAction[]): Promise<TimedAction[]> {
  const ids = actions.flatMap((a) => (a.type === 'JOINT_START' ? [a.joint.id] : a.type === 'JOINT_END' || a.type === 'TAKE_GIFT' || a.type === 'TAKE_TREAT' ? [a.id] : []));
  if (!ids.length) return actions;
  const rows = new Map(flat(await select().where(and(inArray(farmCoop.id, ids), mine(me)))).map((r) => [r.id, r]));
  const now = Date.now();
  return actions.flatMap((a): TimedAction[] => {
    if (!COOP_ACTIONS.has(a.type)) return [a];
    const r = rows.get(a.type === 'JOINT_START' ? a.joint.id : (a as { id: string }).id);
    if (!r) return [];
    if (a.type === 'TAKE_GIFT') {
      const fits = r.kind === 'gift' && r.guestId === me && isOpen(r, now) && PROJECTS[r.project!.kind].level <= levelOf(state);
      return fits ? [{ ...a, project: r.project! }] : [];
    }
    if (a.type === 'TAKE_TREAT') return r.kind === 'treat' && r.guestId === me && isOpen(r, now) ? [{ ...a, treat: r.treat! }] : [];
    if (r.kind !== 'joint' || !r.acceptedAt) return [];
    const sides = sidesOf(r, me);
    if (a.type === 'JOINT_START') return sides.mineAt == null && now < sides.terms.dueAt ? [{ ...a, joint: sides.terms }] : [];
    const both = resultOf(sides, now);
    return both == null || a.type !== 'JOINT_END' ? [] : [{ ...a, both }];
  });
}

/** Tells the table what has just happened in the player's company. Safe to repeat. */
export async function report(me: string, state: Outside, before?: Outside) {
  const db = getDb();
  const { joint } = state;
  if (joint?.released && !before?.joint?.released) {
    const at = new Date(joint.released);
    await db
      .update(farmCoop)
      .set({
        hostDoneAt: sql`case when ${farmCoop.hostId} = ${me} then coalesce(${farmCoop.hostDoneAt}, ${at.toISOString()}::timestamptz) else ${farmCoop.hostDoneAt} end`,
        guestDoneAt: sql`case when ${farmCoop.guestId} = ${me} then coalesce(${farmCoop.guestDoneAt}, ${at.toISOString()}::timestamptz) else ${farmCoop.guestDoneAt} end`,
      })
      .where(and(eq(farmCoop.id, joint.id), mine(me)));
  }
  const sent = (state.sent ?? []).filter((x) => !before?.sent?.some((y) => y.id === x.id));
  if (sent.length) {
    const known = flat(await select().where(and(inArray(farmCoop.id, sent.map((x) => x.to)), inArray(farmCoop.kind, ['joint', 'friend']), mine(me))));
    const values = sent.flatMap((x) => {
      const r = known.find((k) => k.id === x.to && k.acceptedAt);
      const to = r && other(r, me).id;
      return to ? [{ kind: 'gift' as const, hostId: me, guestId: to, project: x.project, source: x.id }] : [];
    });
    if (values.length) await db.insert(farmCoop).values(values).onConflictDoNothing({ target: [farmCoop.hostId, farmCoop.source] });
  }
  const old = before?.treats?.day === state.treats?.day ? before?.treats?.sent : undefined;
  const treats = state.treats?.sent ?? [];
  for (const x of treats.filter((y) => !old?.some((z) => z.to === y.to && z.treat === y.treat))) {
    const them = await byName(x.to);
    if (!them || them.hidden || them.id === me) continue;
    // The first one of the day keeps the key it had when there was only one, so that it never arrives twice.
    const kind = treats.find((y) => y.to === x.to) === x ? '' : `-${x.treat}`;
    await db
      .insert(farmCoop)
      .values({ kind: 'treat', hostId: me, guestId: them.id, treat: x.treat, source: `treat-${state.treats!.day}-${them.id}${kind}` })
      .onConflictDoNothing({ target: [farmCoop.hostId, farmCoop.source] });
  }
  const taken = (state.gifts ?? []).filter((id) => !before?.gifts?.includes(id));
  if (taken.length) {
    await db
      .update(farmCoop)
      .set({ acceptedAt: new Date() })
      .where(and(inArray(farmCoop.id, taken), eq(farmCoop.guestId, me), isNull(farmCoop.acceptedAt)));
  }
}

const outside = sql<Outside | null>`case when ${farmSaves.state} is null then null else jsonb_build_object(
  'xp', ${farmSaves.state}->'xp', 'field', ${farmSaves.state}->'field', 'fame', ${farmSaves.state}->'fame',
  'second', ${farmSaves.state}->'second', 'masters', ${farmSaves.state}->'masters', 'joint', ${farmSaves.state}->'joint',
  'sent', ${farmSaves.state}->'sent', 'gifts', ${farmSaves.state}->'gifts', 'treats', ${farmSaves.state}->'treats') end`;

type Company = { id: string; name: string | null; hidden: boolean; state: Outside | null };
const company = async (where: ReturnType<typeof eq>): Promise<Company | null> => {
  const [row] = await getDb()
    .select({ id: trainerUsers.id, name: trainerUsers.companyName, hiddenAt: trainerUsers.cityHiddenAt, state: outside })
    .from(trainerUsers)
    .leftJoin(farmSaves, eq(farmSaves.userId, trainerUsers.id))
    .where(where)
    .limit(1);
  if (!row) return null;
  const { hiddenAt, name, ...rest } = row;
  return { ...rest, name: name && !isRude(name) ? name : null, hidden: !!hiddenAt };
};
const byId = (id: string) => company(eq(trainerUsers.id, id));
const byName = (name: string) => company(sql`lower(${trainerUsers.companyName}) = lower(${name})`);

const rowsOf = async (me: string) => flat(await select().where(mine(me)).orderBy(desc(farmCoop.createdAt)).limit(300));

const lastJoint = (rows: Named[]) =>
  rows.filter((r) => r.kind === 'joint' && r.acceptedAt).sort((a, b) => b.acceptedAt!.getTime() - a.acceptedAt!.getTime())[0];

/** When this company may begin another contract; null: now, Infinity: after the one it has. */
function freeAt(c: Company, rows: Named[], now: number): number | null {
  const last = lastJoint(rows);
  if (c.state?.joint) return Infinity;
  if (!last) return null;
  const { terms, mineAt } = sidesOf(last, c.id);
  if (mineAt == null && now < terms.dueAt) return Infinity;
  const next = last.acceptedAt!.getTime() + COOP.every;
  return next > now ? next : null;
}

const levelIn = (c: Pick<Company, 'state'>) => (c.state ? levelOf(c.state) : 0);

export async function coopOf(me: string): Promise<Coop | null> {
  const self = await byId(me);
  if (!self?.state) return null;
  // An earlier answer may have been cut off halfway.
  if (self.state.joint?.released || self.state.sent?.length || self.state.treats?.sent.length) await report(me, { ...self.state, gifts: [] });
  const rows = await rowsOf(me);
  const now = Date.now();
  const last = lastJoint(rows);
  const sides = last && sidesOf(last, me);
  const free = freeAt(self, rows, now);
  const open = rows.filter((r) => isOpen(r, now));
  const invited = open.find((r) => r.kind === 'joint' && r.hostId === me);
  const incoming = open.filter((r) => r.kind === 'joint' && r.guestId === me && r.hostId).slice(0, 5);
  const friends = new Map<string, { to: string; name: string }>();
  for (const r of rows) {
    const o = other(r, me);
    if (isFriendly(r) && o.id && friends.size < MAX_FRIENDS && !friends.has(o.id)) friends.set(o.id, { to: r.id, name: o.name });
  }
  const others = [...new Set([...incoming.map((r) => r.hostId!), ...friends.keys()])];
  const senders = others.length
    ? await getDb()
        .select({ id: farmSaves.userId, state: outside })
        .from(farmSaves)
        .where(inArray(farmSaves.userId, others))
    : [];
  return {
    named: !!self.name,
    freeAt: free === Infinity ? null : free,
    invite: invited ? { id: invited.id, to: invited.guestId && other(invited, me).name, code: invited.code, offer: offerOf(invited) } : null,
    incoming: incoming.map((r) => {
      const state = senders.find((x) => x.id === r.hostId)?.state ?? null;
      return { id: r.id, from: nameOf(r.hostName), level: levelIn({ state }), field: state?.field ?? null, offer: offerOf(r) };
    }),
    joint: sides
      ? { terms: sides.terms, theirs: sides.theirs, mineDone: sides.mineAt != null, theirsDone: sides.theirsAt != null, both: resultOf(sides, now) }
      : null,
    gifts: open
      .filter((r) => r.kind === 'gift' && r.guestId === me && PROJECTS[r.project!.kind].level <= levelIn(self) && !self.state!.gifts?.includes(r.id))
      .slice(0, MAX_GIFTS)
      .map((r) => ({ id: r.id, from: nameOf(r.hostName), project: r.project!, until: r.createdAt.getTime() + GIFT.wait })),
    treats: open
      .filter((r) => r.kind === 'treat' && r.guestId === me && !self.state!.gifts?.includes(r.id))
      .slice(0, MAX_GIFTS)
      .map((r) => ({ id: r.id, from: nameOf(r.hostName), treat: r.treat! })),
    friends: [...friends].map(([id, f]) => ({ ...f, level: levelIn({ state: senders.find((x) => x.id === id)?.state ?? null }) })),
    link: rows.find((r) => isLink(r, me))?.code ?? null,
  };
}

/** Who stands behind an invite link; null when it is used up, cancelled or too old. */
export async function inviteBy(code: string): Promise<CoopInvite | null> {
  const [r] = flat(await select().where(eq(farmCoop.code, code)).limit(1));
  if (!r?.hostId || !isOpen(r, Date.now())) return null;
  const from = await byId(r.hostId);
  return from?.state ? { kind: r.kind === 'friend' ? 'friend' : 'joint', id: r.id, from: nameOf(from.name), level: levelIn(from), field: from.state.field ?? null, offer: offerOf(r) } : null;
}

/** Takes back whatever this player has sent and nobody has accepted. */
const withdraw = (me: string) =>
  getDb()
    .delete(farmCoop)
    .where(and(eq(farmCoop.hostId, me), eq(farmCoop.kind, 'joint'), isNull(farmCoop.acceptedAt), isNull(farmCoop.declinedAt)));

const codeOf = () => Buffer.from(crypto.getRandomValues(new Uint8Array(9))).toString('base64url');

/** Invites a company from the city, a friend by an earlier contract, or whoever gets the link. */
export async function invite(me: string, to: { name?: string; friend?: string; offer?: JointOffer }): Promise<CoopError | null> {
  const self = await byId(me);
  if (!self?.state) return 'failed';
  if (!self.name) return 'name';
  if (levelIn(self) < COOP.level) return 'level';
  const rows = await rowsOf(me);
  if (freeAt(self, rows, Date.now()) != null) return 'busy';
  let guestId: string | null = null;
  let level = levelIn(self);
  if (to.name != null || to.friend != null) {
    const known = rows.find((r) => r.id === to.friend && isFriendly(r));
    const friendId = known && other(known, me).id;
    const them = to.name != null ? await byName(to.name) : friendId ? await byId(friendId) : null;
    if (!them?.state || (to.name != null && them.hidden)) return 'gone';
    if (them.id === me) return 'self';
    if (levelIn(them) < COOP.level) return 'gone';
    // Whoever said no is left alone for as long as an invitation lives.
    const refused = rows.some((r) => r.hostId === me && r.guestId === them.id && r.declinedAt && r.declinedAt.getTime() > Date.now() - COOP.inviteDays * 24 * HOUR);
    if (refused) return 'theyBusy';
    guestId = them.id;
    level = Math.min(level, levelIn(them));
  }
  await withdraw(me);
  await getDb().insert(farmCoop).values({
    kind: 'joint',
    hostId: me,
    guestId,
    code: guestId ? null : codeOf(),
    // Only a contract this company can take, in its own industry.
    ...(to.offer && fieldsOf(self.state).includes(to.offer.field) && { size: Math.min(to.offer.size, jointSize(level)), hostField: to.offer.field }),
  });
  return null;
}

const isLink = (r: Row, me: string) => r.kind === 'friend' && r.hostId === me && !!r.code;

/** One link for all friends of the player. It does not run out. */
export async function link(me: string): Promise<CoopError | null> {
  const self = await byId(me);
  if (!self?.state) return 'failed';
  if (!self.name) return 'name';
  await getDb()
    .insert(farmCoop)
    .values({ kind: 'friend', hostId: me, code: codeOf(), source: 'link' })
    .onConflictDoNothing({ target: [farmCoop.hostId, farmCoop.source] });
  return null;
}

/** The player came by the link of `hostId`. */
async function befriend(me: string, hostId: string): Promise<null> {
  const [own, theirs] = await Promise.all([rowsOf(me), rowsOf(hostId)]);
  const met = (r: Row) => r.kind === 'friend' && !!r.acceptedAt;
  if (own.some((r) => isFriendly(r) && (r.hostId === hostId || r.guestId === hostId))) return null;
  const welcome = (from: string, to: string) => ({ kind: 'treat' as const, hostId: from, guestId: to, treat: 'welcome' as const, source: `welcome-${to}` });
  // One statement, so friends never miss their presents; a second click adds nothing.
  await getDb()
    .insert(farmCoop)
    .values([
      { kind: 'friend', hostId, guestId: me, source: `friend-${me}`, acceptedAt: new Date() },
      ...(theirs.filter((r) => met(r) && r.hostId === hostId).length < WELCOME.friends ? [welcome(me, hostId)] : []),
      ...(own.some((r) => met(r) && r.guestId === me) ? [] : [welcome(hostId, me)]),
    ])
    .onConflictDoNothing({ target: [farmCoop.hostId, farmCoop.source] });
  return null;
}

/** Ids of the player's friends, for the city. */
export async function friendsOf(me: string): Promise<string[]> {
  const rows = await rowsOf(me);
  return [...new Set(rows.filter(isFriendly).flatMap((r) => other(r, me).id ?? []))].slice(0, MAX_FRIENDS);
}

/** Different industries where the two companies allow it, for invitations without a chosen project. */
function halves(a: Outside, b: Outside): [FarmField, FarmField] {
  for (const x of fieldsOf(a)) for (const y of fieldsOf(b)) if (x !== y) return [x, y];
  const same = a.field ?? 'ecommerce';
  return [same, FARM_DOMAINS[(FARM_DOMAINS.indexOf(same) + 1) % FARM_DOMAINS.length]!];
}

export async function accept(me: string, id: string): Promise<CoopError | null> {
  const [r] = flat(await select().where(and(eq(farmCoop.id, id), inArray(farmCoop.kind, ['joint', 'friend']))).limit(1));
  const now = Date.now();
  if (!r?.hostId || !isOpen(r, now) || (r.guestId && r.guestId !== me)) return 'gone';
  if (r.hostId === me) return 'self';
  const [self, them] = await Promise.all([byId(me), byId(r.hostId)]);
  if (!self?.state) return 'failed';
  if (!them?.state) return 'gone';
  if (!self.name) return 'name';
  if (r.kind === 'friend') return befriend(me, them.id);
  if (levelIn(self) < COOP.level) return 'level';
  const [own, theirs] = await Promise.all([rowsOf(me), rowsOf(them.id)]);
  if (freeAt(self, own, now) != null) return 'busy';
  if (freeAt(them, theirs, now) != null) return 'theyBusy';
  const level = Math.min(levelIn(self), levelIn(them));
  const [hostField, guestField] = r.hostField ? [r.hostField, otherHalf(self.state, r.hostField)] : halves(them.state, self.state);
  const [taken] = await getDb()
    .update(farmCoop)
    .set({
      guestId: me,
      acceptedAt: new Date(now),
      dueAt: new Date(now + COOP.days * 24 * HOUR),
      size: Math.min(r.size ?? Infinity, jointSize(level)),
      hostField,
      guestField,
    })
    .where(
      and(
        eq(farmCoop.id, id),
        isNull(farmCoop.acceptedAt),
        isNull(farmCoop.declinedAt),
        or(isNull(farmCoop.guestId), eq(farmCoop.guestId, me)),
      ),
    )
    .returning({ id: farmCoop.id });
  if (!taken) return 'gone';
  await withdraw(me);
  return null;
}

/** No to a contract or to a gift. */
export async function decline(me: string, id: string) {
  await getDb()
    .update(farmCoop)
    .set({ declinedAt: new Date() })
    .where(and(eq(farmCoop.id, id), eq(farmCoop.guestId, me), isNull(farmCoop.acceptedAt)));
}

export const cancel = withdraw;
