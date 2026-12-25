import { NextResponse } from 'next/server';
import { and, asc, desc, eq, gt, inArray, isNotNull, isNull, ne, sql, type SQL } from 'drizzle-orm';
import { farmScene } from '@/components/farm/farmUi';
import { getDb, hasDatabase } from '@/db/client';
import { farmSaves, farmScores, trainerUsers } from '@/db/schema';
import { DAY, HOMES, NEW_YEAR } from '@/game/farm/catalog';
import { CITY_AWAY_DAYS, CITY_FIND, CITY_NEIGHBOURS, cityOf, type City, type CityCompany, type CityOffice } from '@/game/farm/city';
import { awardsOf, homeOf, signsOf, secondOf, levelOf, starsOf, wallOf, weekOf, type FarmState, type Merits } from '@/game/farm/engine';
import { isRude } from '@/game/farm/rude';
import { cleanName } from '@/game/farm/rating';
import { auth } from '@/lib/auth';
import { friendsOf } from '@/lib/coop';
import { clientIp, rateLimited } from '@/lib/rateLimit';
import atlas from '@/render/pixelAtlas.json';
import type { OfficeScene } from '@/render/scene';

const fail = (error: string, status: number) => NextResponse.json({ error }, { status });
const answer = (body: City | CityOffice | CityCompany[]) => NextResponse.json(body, { headers: { 'Cache-Control': 'no-store' } });

/** Only what a company looks like from the street, not its whole save. */
type Outside = Pick<FarmState, 'xp' | 'field' | 'fame' | 'home' | 'rooms' | 'second' | 'masters'> & Merits;
const outside = sql<Outside>`jsonb_build_object(
  'xp', ${farmSaves.state}->'xp', 'field', ${farmSaves.state}->'field', 'fame', ${farmSaves.state}->'fame',
  'home', ${farmSaves.state}->'home', 'rooms', ${farmSaves.state}->'rooms',
  'bigs', ${farmSaves.state}->'bigs', 'regulars', ${farmSaves.state}->'regulars',
  'stats', ${farmSaves.state}->'stats', 'diplomas', ${farmSaves.state}->'diplomas', 'pins', ${farmSaves.state}->'pins',
  'second', ${farmSaves.state}->'second', 'masters', ${farmSaves.state}->'masters')`;
const place = sql<number | null>`case when ${farmScores.points} > 0 then (
  select count(*) + 1 from farm_scores f join trainer_users u on u.id = f.user_id
  where f.week = ${farmScores.week} and f.league = ${farmScores.league} and f.points > ${farmScores.points}
    and u.company_name is not null)::int end`;

const companyOf = (
  name: string,
  raw: Outside,
  n: number | null,
  league: number | null,
): CityCompany => {
  // What the save does not have comes from the database as null.
  const s = Object.fromEntries(Object.entries(raw).filter(([, v]) => v !== null)) as Outside;
  return {
  name,
  level: levelOf(s),
  field: s.field ?? null,
  stars: starsOf(s as FarmState),
  second: secondOf(s as FarmState),
  awards: awardsOf(s),
  wall: wallOf(s),
  pins: signsOf(s),
  home: homeOf(s as FarmState),
  place: n && league ? { n, league } : null,
  };
};

/** The office as a guest sees it. Ids and names are replaced: an imported save may hold any text there. */
function guestScene(s: FarmState, now: number): OfficeScene {
  const { home, rooms, people } = farmScene(s, now);
  const seat = new Map(people.map((p, i) => [p.id, `p${i}`]));
  return {
    home,
    rooms: rooms.map((r, i) => ({
      id: `room-${i + 1}`,
      grid: r.grid,
      wall: r.wall,
      desks: r.desks.map((id) => seat.get(id ?? '') ?? null),
      spots: r.spots,
      ...(r.team && {
        team: {
          gone: r.team.gone,
          seats: r.team.seats.map((d) => ({ id: seat.get(d.id)!, gx: d.gx, gy: d.gy })),
          ...(r.team.sign && { sign: r.team.sign }),
        },
      }),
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
  const scores = userId
    ? await db
        .select({ league: farmScores.league, points: farmScores.points })
        .from(farmScores)
        .where(and(eq(farmScores.userId, userId), eq(farmScores.week, weekOf(now))))
        .limit(1)
    : [];
  const mine = scores[0];
  const others = and(
    shown,
    userId ? ne(farmSaves.userId, userId) : undefined,
    gt(farmSaves.updatedAt, new Date(now - CITY_AWAY_DAYS * DAY)),
  );
  const ids = (most: number, order: SQL[], where?: SQL) =>
    db
      .select({ id: farmSaves.userId })
      .from(farmSaves)
      .innerJoin(trainerUsers, eq(trainerUsers.id, farmSaves.userId))
      .leftJoin(farmScores, scored)
      .where(and(others, where))
      .orderBy(...order, asc(farmSaves.userId))
      .limit(most)
      .then((list) => list.map((r) => r.id));
  const born = userId ? sql`(select created_at from farm_saves where user_id = ${userId})` : null;
  const none = Promise.resolve<string[]>([]);
  const [friends, near, rivals, leaders, guests] = await Promise.all([
    // The table of friends must not take the city down with it.
    userId ? friendsOf(userId).catch(() => []) : none,
    ids(CITY_NEIGHBOURS, born ? [sql`abs(extract(epoch from ${farmSaves.createdAt} - ${born})) nulls last`] : [desc(farmSaves.updatedAt)]),
    mine?.league
      ? ids(CITY_NEIGHBOURS, [sql`abs(${farmScores.points} - ${mine.points})`], and(eq(farmScores.league, mine.league), gt(farmScores.points, 0)))
      : none,
    ids(CITY_NEIGHBOURS, [desc(farmScores.points)], gt(farmScores.points, 0)),
    ids(CITY_NEIGHBOURS, [sql`md5(${farmSaves.userId}::text || ${String(Math.floor(now / DAY))})`]),
  ]);
  const chosen = cityOf({ friends, near, rivals, leaders, guests });
  const found = chosen.length
    ? await db
        .select({ id: farmSaves.userId, since: farmSaves.createdAt, name: trainerUsers.companyName, state: outside, place, league: farmScores.league })
        .from(farmSaves)
        .innerJoin(trainerUsers, eq(trainerUsers.id, farmSaves.userId))
        .leftJoin(farmScores, scored)
        // A friend may have hidden the company.
        .where(and(shown, inArray(farmSaves.userId, chosen)))
    : [];
  const rows = chosen.flatMap((id) => found.find((r) => r.id === id) ?? []);
  // A guest has no neighbours of their own: the oldest come first, so that houses rarely move.
  if (!userId) rows.sort((a, b) => a.since.getTime() - b.since.getTime());

  return answer({
    companies: rows
      .filter((r) => !isRude(r.name!))
      .map((r) => ({ ...companyOf(r.name!, r.state, r.place, r.league), ...(friends.includes(r.id) && { friend: true }) })),
    me: me ? { name: me.name && !isRude(me.name) ? me.name : null, hidden: !!me.hiddenAt } : null,
  });
}
