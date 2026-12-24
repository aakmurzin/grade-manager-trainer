import { NextResponse } from 'next/server';
import { and, eq, sql } from 'drizzle-orm';
import { z } from 'zod';
import { getDb, hasDatabase } from '@/db/client';
import { errorCode } from '@/db/errorCode';
import { farmSaves, farmScores } from '@/db/schema';
import { createFarm, levelOf, weekOf, type FarmState } from '@/game/farm/engine';
import { baseNow, isFairStart, leagueOf, scoresSince, type RatingBase } from '@/game/farm/rating';
import {
  CLOCK_SLACK,
  MAX_BATCH,
  fingerprint,
  replayAll,
  type RemoteSave,
} from '@/game/farm/sync';
import { actionSchema, importSchema } from '@/game/farm/validate';
import { auth } from '@/lib/auth';
import { confirmed, report } from '@/lib/coop';
import { readJson } from '@/lib/readJson';
import { rateLimited } from '@/lib/rateLimit';

/** A long game with hundreds of projects is about 100 KB. */
const MAX_BODY = 1_000_000;

const fail = (error: string, status: number) => NextResponse.json({ error }, { status });

async function player(limit: string, max: number): Promise<string | NextResponse> {
  const session = await auth();
  if (!session?.user?.id) return fail('Unauthorized', 401);
  if (!hasDatabase()) return fail('Accounts are not available right now.', 503);
  if (await rateLimited(limit, session.user.id, max, 600)) return fail('Too many requests', 429);
  return session.user.id;
}

async function load(userId: string): Promise<RemoteSave | null> {
  const [row] = await getDb()
    .select({ rev: farmSaves.rev, state: farmSaves.state })
    .from(farmSaves)
    .where(eq(farmSaves.userId, userId))
    .limit(1);
  return row ?? null;
}

/** Writes only over revision `rev`, so two devices can never overwrite each other unnoticed. */
async function store(userId: string, rev: number, state: FarmState, extra: Partial<typeof farmSaves.$inferInsert> = {}) {
  const [row] = await getDb()
    .update(farmSaves)
    .set({ rev: rev + 1, state, updatedAt: new Date(), ...extra })
    .where(and(eq(farmSaves.userId, userId), eq(farmSaves.rev, rev)))
    .returning({ rev: farmSaves.rev });
  return row?.rev ?? null;
}

/** Where a company starts in the rating; `rated: false` when it is too big to be taken on trust. */
function ratingStart(state: FarmState, imported: boolean) {
  const base = baseNow(state);
  return { rated: !imported || isFairStart(state), ratedWeek: base.week, ratedPoints: base.points };
}

async function saveScores(userId: string, state: FarmState, from: number, base: RatingBase) {
  const rows = scoresSince(state, from, base).map((r) => ({ ...r, userId }));
  if (!rows.length) return;
  await getDb()
    .insert(farmScores)
    .values(rows)
    .onConflictDoUpdate({
      target: [farmScores.userId, farmScores.week],
      set: {
        points: sql`excluded.points`,
        league: sql`coalesce(${farmScores.league}, excluded.league)`,
        updatedAt: sql`now()`,
      },
      setWhere: sql`${farmScores.points} <> excluded.points or ${farmScores.league} is null`,
    });
}

/** A company joins the league of the level it comes with, not of the one it began the week with elsewhere. */
async function joinLeague(userId: string, state: FarmState) {
  await getDb()
    .insert(farmScores)
    .values({ userId, week: weekOf(state.now), points: 0, league: leagueOf(levelOf(state)) })
    .onConflictDoNothing();
}

const conflict = async (userId: string) => NextResponse.json({ save: await load(userId) }, { status: 409 });

export async function GET() {
  const userId = await player('farm-read', 300);
  if (typeof userId !== 'string') return userId;
  return NextResponse.json(
    { now: Date.now(), save: await load(userId) },
    { headers: { 'Cache-Control': 'no-store' } },
  );
}

/** Starts the account's company: a new one, or the one that grew in this browser. */
export async function POST(req: Request) {
  const userId = await player('farm-new', 30);
  if (typeof userId !== 'string') return userId;
  const now = Date.now();
  const parsed = z
    .object({ replace: z.number().int().nullable(), state: importSchema(now).nullable() })
    .safeParse(await readJson(req, MAX_BODY));
  if (!parsed.success) return fail('Invalid company', 400);

  const { replace, state: brought } = parsed.data;
  const state = brought ?? createFarm(now);
  const imported = !!brought;
  if (replace != null) {
    const rev = await store(userId, replace, state, {
      imported,
      createdAt: new Date(now),
      ...ratingStart(state, imported),
    });
    if (rev == null) return conflict(userId);
    // One company a week: the points of the old one do not carry over.
    await getDb()
      .delete(farmScores)
      .where(and(eq(farmScores.userId, userId), eq(farmScores.week, weekOf(now))));
    await joinLeague(userId, state);
    return NextResponse.json({ save: { rev, state } });
  }
  try {
    const [row] = await getDb()
      .insert(farmSaves)
      .values({ userId, state, imported, ...ratingStart(state, imported) })
      .onConflictDoNothing({ target: farmSaves.userId })
      .returning({ rev: farmSaves.rev });
    if (!row) return conflict(userId);
    await joinLeague(userId, state);
    return NextResponse.json({ save: { rev: row.rev, state } }, { status: 201 });
  } catch (err) {
    // The account was deleted while this browser was still signed in.
    if (errorCode(err) === '23503') return fail('Unauthorized', 401);
    throw err;
  }
}

const syncSchema = z.object({
  rev: z.number().int(),
  actions: z.array(actionSchema).min(1).max(MAX_BATCH + 1),
  /** What the browser got after the same actions; a different answer sends the server's state back. */
  check: z.string().max(120).optional(),
});

/** Replays what the player did since the last revision. */
export async function PUT(req: Request) {
  const userId = await player('farm-sync', 200);
  if (typeof userId !== 'string') return userId;
  const parsed = syncSchema.safeParse(await readJson(req, MAX_BODY));
  if (!parsed.success) return fail('Invalid actions', 400);

  const { rev, actions, check } = parsed.data;
  const [save] = await getDb().select().from(farmSaves).where(eq(farmSaves.userId, userId)).limit(1);
  if (save?.rev !== rev) {
    return NextResponse.json({ save: save ? { rev: save.rev, state: save.state } : null }, { status: 409 });
  }
  const latest = Date.now() + CLOCK_SLACK;
  const known = await confirmed(userId, save.state, actions);
  const state = replayAll(save.state, known.map((a) => ({ ...a, at: Math.min(a.at, latest) })));
  // Companies saved before the rating existed join from where they are now.
  const start =
    save.rated == null
      ? ratingStart(save.state, save.imported)
      : { rated: save.rated, ratedWeek: save.ratedWeek!, ratedPoints: save.ratedPoints! };
  const next = await store(userId, rev, state, start);
  if (next == null) return conflict(userId);
  if (start.rated) {
    await saveScores(userId, state, save.state.now, { week: start.ratedWeek, points: start.ratedPoints });
  }
  // The save is what counts; if this fails, the next look at joint work repeats it.
  await report(userId, state, save.state).catch((err) => console.error('[coop] not reported', err));
  const same = check === undefined || check === fingerprint(state);
  return NextResponse.json({ rev: next, state: same ? undefined : state });
}
