import { NextResponse } from 'next/server';
import { and, asc, count, desc, eq, gt, isNotNull } from 'drizzle-orm';
import { z } from 'zod';
import { getDb, hasDatabase } from '@/db/client';
import { errorCode } from '@/db/errorCode';
import { farmSaves, farmScores, trainerUsers } from '@/db/schema';
import { weekOf, weekStart } from '@/game/farm/engine';
import { COMPANY_NAME, cleanName, type Rating } from '@/game/farm/rating';
import { auth } from '@/lib/auth';
import { clientIp, rateLimited } from '@/lib/rateLimit';
import { readJson } from '@/lib/readJson';

const TOP = 20;
const fail = (error: string, status: number) => NextResponse.json({ error }, { status });

/** The table of this week, or `?week=last`. Open to everyone; it shows only names players chose. */
export async function GET(req: Request) {
  if (!hasDatabase()) return fail('Rating is not available right now.', 503);
  const userId = (await auth())?.user?.id;
  if (await rateLimited('rating', userId ?? clientIp(req), 200, 600)) return fail('Too many requests', 429);

  const week = weekOf(Date.now()) - (new URL(req.url).searchParams.get('week') === 'last' ? 1 : 0);
  const db = getDb();
  const listed = and(eq(farmScores.week, week), gt(farmScores.points, 0), isNotNull(trainerUsers.companyName));
  const ahead = async (points: number) => {
    const [row] = await db
      .select({ n: count() })
      .from(farmScores)
      .innerJoin(trainerUsers, eq(trainerUsers.id, farmScores.userId))
      .where(and(listed, gt(farmScores.points, points)));
    return row!.n;
  };

  const [rows, [mine]] = await Promise.all([
    db
      .select({ userId: farmScores.userId, name: trainerUsers.companyName, points: farmScores.points })
      .from(farmScores)
      .innerJoin(trainerUsers, eq(trainerUsers.id, farmScores.userId))
      .where(listed)
      .orderBy(desc(farmScores.points), asc(farmScores.updatedAt))
      .limit(TOP),
    userId
      ? db
          .select({ name: trainerUsers.companyName, points: farmScores.points, rated: farmSaves.rated })
          .from(trainerUsers)
          .leftJoin(farmSaves, eq(farmSaves.userId, trainerUsers.id))
          .leftJoin(farmScores, and(eq(farmScores.userId, trainerUsers.id), eq(farmScores.week, week)))
          .where(eq(trainerUsers.id, userId))
          .limit(1)
      : [],
  ]);

  const points = mine?.points ?? 0;
  const rating: Rating = {
    endsAt: weekStart(week + 1),
    // Equal points share a place.
    top: rows.map((r) => ({
      place: rows.findIndex((x) => x.points === r.points) + 1,
      name: r.name!,
      points: r.points,
      me: r.userId === userId,
    })),
    me: mine
      ? {
          name: mine.name,
          points,
          place: mine.name && points > 0 ? (await ahead(points)) + 1 : null,
          rated: mine.rated !== false,
        }
      : null,
  };
  return NextResponse.json(rating, { headers: { 'Cache-Control': 'no-store' } });
}

const nameSchema = z.object({ name: z.string().max(60).transform(cleanName).pipe(z.string().regex(COMPANY_NAME)) });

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
