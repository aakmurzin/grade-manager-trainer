import { NextResponse } from 'next/server';
import { and, asc, count, desc, eq, gt, isNotNull, sql } from 'drizzle-orm';
import { z } from 'zod';
import { getDb, hasDatabase } from '@/db/client';
import { errorCode } from '@/db/errorCode';
import { farmSaves, farmScores, trainerUsers } from '@/db/schema';
import { LEAGUES } from '@/game/farm/catalog';
import { levelOf, signsOf, weekOf, weekStart, type Merits } from '@/game/farm/engine';
import { leagueOf, type Rating } from '@/game/farm/rating';
import { isRude } from '@/game/farm/rude';
import { companyNameField } from '@/game/farm/validate';
import { auth } from '@/lib/auth';
import { clientIp, rateLimited } from '@/lib/rateLimit';
import { readJson } from '@/lib/readJson';

const TOP = 10;
const merits = sql<Merits | null>`case when ${farmSaves.state} is not null then jsonb_strip_nulls(jsonb_build_object(
  'bigs', ${farmSaves.state}->'bigs', 'regulars', ${farmSaves.state}->'regulars', 'stats', ${farmSaves.state}->'stats',
  'diplomas', ${farmSaves.state}->'diplomas', 'pins', ${farmSaves.state}->'pins')) end`;
const fail = (error: string, status: number) => NextResponse.json({ error }, { status });

/**
 * The table of this week, or `?week=last`. `league` is a number or `all`; without it, the player's own.
 * Open to everyone; it shows only names players chose.
 */
export async function GET(req: Request) {
  if (!hasDatabase()) return fail('Rating is not available right now.', 503);
  const userId = (await auth())?.user?.id;
  if (await rateLimited('rating', userId ?? clientIp(req), 200, 600)) return fail('Too many requests', 429);

  const query = new URL(req.url).searchParams;
  const week = weekOf(Date.now()) - (query.get('week') === 'last' ? 1 : 0);
  const db = getDb();
  const [mine] = userId
    ? await db
        .select({
          name: trainerUsers.companyName,
          points: farmScores.points,
          league: farmScores.league,
          rated: farmSaves.rated,
          xp: sql<string | null>`${farmSaves.state}->>'xp'`,
        })
        .from(trainerUsers)
        .leftJoin(farmSaves, eq(farmSaves.userId, trainerUsers.id))
        .leftJoin(farmScores, and(eq(farmScores.userId, trainerUsers.id), eq(farmScores.week, week)))
        .where(eq(trainerUsers.id, userId))
        .limit(1)
    : [];
  const myLeague = mine ? (mine.league ?? leagueOf(levelOf({ xp: Number(mine.xp ?? 0) }))) : null;
  const asked = query.get('league');
  const league = LEAGUES.some((_, i) => asked === String(i + 1)) ? Number(asked) : asked === 'all' ? null : myLeague;

  const listed = and(
    eq(farmScores.week, week),
    gt(farmScores.points, 0),
    isNotNull(trainerUsers.companyName),
    league == null ? undefined : eq(farmScores.league, league),
  );
  const ahead = async (points: number) => {
    const [row] = await db
      .select({ n: count() })
      .from(farmScores)
      .innerJoin(trainerUsers, eq(trainerUsers.id, farmScores.userId))
      .where(and(listed, gt(farmScores.points, points)));
    return row!.n;
  };

  const rows = await db
    .select({ userId: farmScores.userId, name: trainerUsers.companyName, points: farmScores.points, merits })
    .from(farmScores)
    .innerJoin(trainerUsers, eq(trainerUsers.id, farmScores.userId))
    .leftJoin(farmSaves, eq(farmSaves.userId, farmScores.userId))
    .where(listed)
    .orderBy(desc(farmScores.points), asc(farmScores.updatedAt))
    .limit(TOP);

  if (mine?.name && isRude(mine.name)) mine.name = null;
  const points = mine?.points ?? 0;
  const rating: Rating = {
    endsAt: weekStart(week + 1),
    league,
    // Equal points share a place.
    top: rows.filter((r) => !isRude(r.name!)).map((r) => ({
      place: rows.findIndex((x) => x.points === r.points) + 1,
      name: r.name!,
      points: r.points,
      me: r.userId === userId,
      pins: r.merits ? signsOf(r.merits) : [],
    })),
    me: mine
      ? {
          name: mine.name,
          points,
          league: myLeague!,
          place: mine.name && points > 0 && (league == null || league === mine.league) ? (await ahead(points)) + 1 : null,
          rated: mine.rated !== false,
        }
      : null,
  };
  return NextResponse.json(rating, { headers: { 'Cache-Control': 'no-store' } });
}

const nameSchema = z.object({ name: companyNameField });

/** Names the company; only named companies appear in the table. */
export async function PUT(req: Request) {
  const userId = (await auth())?.user?.id;
  if (!userId) return fail('Unauthorized', 401);
  if (!hasDatabase()) return fail('Rating is not available right now.', 503);
  if (await rateLimited('company-name', userId, 20, 3600)) return fail('Too many requests', 429);
  const parsed = nameSchema.safeParse(await readJson(req, 1_000));
  if (!parsed.success) return fail('Invalid name', 400);
  try {
    await getDb().update(trainerUsers).set({ companyName: parsed.data.name }).where(eq(trainerUsers.id, userId));
  } catch (err) {
    if (errorCode(err) === '23505') return fail('Name taken', 409);
    throw err;
  }
  return NextResponse.json({ name: parsed.data.name });
}
