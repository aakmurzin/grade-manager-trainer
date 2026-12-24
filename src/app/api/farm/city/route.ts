import { NextResponse } from 'next/server';
import { and, asc, desc, eq, inArray, isNotNull, isNull, ne, sql } from 'drizzle-orm';
import { farmScene } from '@/components/farm/farmUi';
import { getDb, hasDatabase } from '@/db/client';
import { farmSaves, farmScores, trainerUsers } from '@/db/schema';
import { HOMES, NEW_YEAR } from '@/game/farm/catalog';
import { CITY_FIND, CITY_NEIGHBOURS, type City, type CityCompany, type CityOffice } from '@/game/farm/city';
import { awardsOf, homeOf, secondOf, levelOf, starsOf, weekOf, type FarmState } from '@/game/farm/engine';
import { isRude } from '@/game/farm/rude';
import { cleanName } from '@/game/farm/rating';
import { auth } from '@/lib/auth';
import { clientIp, rateLimited } from '@/lib/rateLimit';
import atlas from '@/render/pixelAtlas.json';
import type { OfficeScene } from '@/render/scene';

const fail = (error: string, status: number) => NextResponse.json({ error }, { status });
const answer = (body: City | CityOffice | CityCompany[]) => NextResponse.json(body, { headers: { 'Cache-Control': 'no-store' } });

/** Only what a company looks like from the street, not its whole save. */
const outside = sql<Pick<FarmState, 'xp' | 'field' | 'fame' | 'home' | 'rooms' | 'bigs' | 'regulars' | 'second' | 'masters'>>`jsonb_build_object(
  'xp', ${farmSaves.state}->'xp', 'field', ${farmSaves.state}->'field', 'fame', ${farmSaves.state}->'fame',
  'home', ${farmSaves.state}->'home', 'rooms', ${farmSaves.state}->'rooms',
  'bigs', ${farmSaves.state}->'bigs', 'regulars', ${farmSaves.state}->'regulars',
  'second', ${farmSaves.state}->'second', 'masters', ${farmSaves.state}->'masters')`;
const place = sql<number | null>`case when ${farmScores.points} > 0 then (
  select count(*) + 1 from farm_scores f join trainer_users u on u.id = f.user_id
  where f.week = ${farmScores.week} and f.league = ${farmScores.league} and f.points > ${farmScores.points}
    and u.company_name is not null)::int end`;

const companyOf = (
  name: string,
  s: Pick<FarmState, 'xp' | 'field' | 'fame' | 'home' | 'rooms' | 'bigs' | 'regulars' | 'second' | 'masters'>,
  n: number | null,
  league: number | null,
): CityCompany => ({
  name,
  level: levelOf(s),
  field: s.field ?? null,
  stars: starsOf(s as FarmState),
  second: secondOf(s as FarmState),
  awards: awardsOf(s),
  home: homeOf(s as FarmState),
  place: n && league ? { n, league } : null,
});

/** The office as a guest sees it. Ids and names are replaced: an imported save may hold any text there. */
function guestScene(s: FarmState, now: number): OfficeScene {
  const { rooms, people } = farmScene(s, now);
  const seat = new Map(people.map((p, i) => [p.id, `p${i}`]));
  return {
    rooms: rooms.map((r, i) => ({
      id: `room-${i + 1}`,
      desks: r.desks.map((id) => seat.get(id ?? '') ?? null),
      decor: r.decor
        // Nobody has opened this company since the holidays.
        .filter((d) => d.kind !== 'xmas' || now < NEW_YEAR.to)
        .map((d, k) => ({ id: `d${k}`, kind: d.kind, gx: d.gx, gy: d.gy, ...(d.sprites && { sprites: d.sprites }) })),
    })),
    people: people.map((p, i) => ({
      id: `p${i}`,
      role: p.role,
      name: atlas.names.includes(p.name) ? p.name : atlas.names[i % atlas.names.length]!,
      busy: p.busy,
      tired: false,
      progress: null,
      bubble: null,
    })),
  };
}

/**
 * The neighbours of the player, the office of one company with `?name=`, or a search through all of them with `?find=`.
 * Open to everyone; companies without a name and those whose owners hid them are not here.
 */
export async function GET(req: Request) {
  if (!hasDatabase()) return fail('The city is not available right now.', 503);
  const userId = (await auth())?.user?.id;
  if (await rateLimited('city', userId ?? clientIp(req), 200, 600)) return fail('Too many requests', 429);

  const db = getDb();
  const now = Date.now();
  const scored = and(eq(farmScores.userId, farmSaves.userId), eq(farmScores.week, weekOf(now)));
  const shown = and(isNotNull(trainerUsers.companyName), isNull(trainerUsers.cityHiddenAt));

  const asked = new URL(req.url).searchParams.get('name');
  if (asked != null) {
    const [row] = await db
      .select({ name: trainerUsers.companyName, state: farmSaves.state, place, league: farmScores.league })
      .from(farmSaves)
      .innerJoin(trainerUsers, eq(trainerUsers.id, farmSaves.userId))
      .leftJoin(farmScores, scored)
      .where(and(shown, sql`lower(${trainerUsers.companyName}) = lower(${cleanName(asked.slice(0, 60))})`))
      .limit(1);
    if (!row || isRude(row.name!)) return fail('No such company', 404);
    const company = companyOf(row.name!, row.state, row.place, row.league);
    return answer({
      ...company,
      scene: guestScene(row.state, now),
      tier: HOMES[company.home]!.look,
      style: row.state.look?.style ?? null,
      merch: row.state.look?.merch ?? null,
    });
  }

  const find = new URL(req.url).searchParams.get('find');
  if (find != null) {
    const text = cleanName(find.slice(0, 60));
    if (text.length < CITY_FIND.min) return answer([]);
    // Not LIKE: % and _ are ordinary letters here.
    const at = sql`strpos(lower(${trainerUsers.companyName}), lower(${text}::text))`;
    const found = await db
      .select({ name: trainerUsers.companyName, state: outside, place, league: farmScores.league })
      .from(farmSaves)
      .innerJoin(trainerUsers, eq(trainerUsers.id, farmSaves.userId))
      .leftJoin(farmScores, scored)
      .where(and(shown, sql`${at} > 0`, userId ? ne(farmSaves.userId, userId) : undefined))
      // The closest names first: those that begin with the text, the shorter the better.
      .orderBy(sql`${at} > 1`, sql`length(${trainerUsers.companyName})`, desc(farmSaves.updatedAt))
      .limit(CITY_FIND.max);
    return answer(found.filter((r) => !isRude(r.name!)).map((r) => companyOf(r.name!, r.state, r.place, r.league)));
  }

  const [me] = userId
    ? await db
        .select({ name: trainerUsers.companyName, hiddenAt: trainerUsers.cityHiddenAt })
        .from(trainerUsers)
        .where(eq(trainerUsers.id, userId))
        .limit(1)
    : [];
  // Whoever played last lives next door; within the city the oldest go first, so that houses rarely move.
  const recent = db
    .select({ id: farmSaves.userId })
    .from(farmSaves)
    .innerJoin(trainerUsers, eq(trainerUsers.id, farmSaves.userId))
    .where(and(shown, userId ? ne(farmSaves.userId, userId) : undefined))
    .orderBy(desc(farmSaves.updatedAt))
    .limit(CITY_NEIGHBOURS);
  const rows = await db
    .select({ name: trainerUsers.companyName, state: outside, place, league: farmScores.league })
    .from(farmSaves)
    .innerJoin(trainerUsers, eq(trainerUsers.id, farmSaves.userId))
    .leftJoin(farmScores, scored)
    .where(inArray(farmSaves.userId, recent))
    .orderBy(asc(farmSaves.createdAt), asc(farmSaves.userId));

  return answer({
    companies: rows.filter((r) => !isRude(r.name!)).map((r) => companyOf(r.name!, r.state, r.place, r.league)),
    me: me ? { name: me.name && !isRude(me.name) ? me.name : null, hidden: !!me.hiddenAt } : null,
  });
}
