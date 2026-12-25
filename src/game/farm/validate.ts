import { COMPANY_NAME, cleanName } from '@/game/farm/rating';
import { isRude } from '@/game/farm/rude';
import { z } from 'zod';
import {
  BARISTA,
  FUND,
  BIG,
  BIG_SIZES,
  BILLS,
  CANDIDATES,
  CLIENTS,
  DECOR_KINDS,
  DESKS_PER_ROOM,
  EVENTS,
  FARM_DOMAINS,
  HOMES,
  KITCHEN,
  MERCH,
  ORDERS,
  PROJECTS,
  RAISE_MAX,
  RATED_PER_DAY,
  PROJECT_KINDS,
  ROLE_LEVEL,
  STREAK,
  STYLES,
  TIER,
  TOOLS,
  LEAD_GEN,
  AWARD_KINDS,
  DIPLOMAS,
  FRAMES,
  PINS,
  PRODUCT,
  AIM,
  AIM_KINDS,
  FIT_KINDS,
  FOCUSES,
  PIN_KINDS,
  FREE_STARS,
  TREAT_KINDS,
  STARS,
  PARTNER,
  ASK_KINDS,
  demandPrice,
  type Ask,
  type NeedTier,
  TOP_BIG,
  TOP_LOAD,
  TOP_HIT,
  TOP_PERKS,
  TOP_PRICE,
  TWISTS,
  LEAVE,
} from '@/game/farm/catalog';
import { COSTS, INCOME, LEAVE_ANSWERS, NO_NEWS, weekOf, type FarmState } from '@/game/farm/engine';
import type { TimedAction } from '@/game/farm/sync';

/** What the server accepts. Kept out of sync.ts so the game does not download the validator. */

const id = z.string().min(1).max(24);
const cell = z.number().int().min(0).max(100);
const at = z.number().finite();
const deskSpot = z.object({ gx: cell, gy: cell, turn: z.boolean().optional() });
const keysOf = <K extends string>(o: Record<K, unknown>) => Object.keys(o) as [K, ...K[]];
const decorKind = z.enum(DECOR_KINDS);
const kitchenItem = z.enum(keysOf(KITCHEN));
const sign = z.string().max(20);
const productName = z.string().trim().min(1).max(20);

const byId = (type: 'LET_GO' | 'PROMISE' | 'HIRE' | 'COFFEE' | 'REST' | 'TRAIN' | 'SELL_DECOR') => z.object({ type: z.literal(type), at, id });
const bare = (type: 'TICK' | 'REFRESH_CANDIDATES' | 'BUY_DESK' | 'BUY_ROOM' | 'START_WORKS' | 'CLAIM_GOAL' | 'TAKE_TREE' | 'SEEN_NEWS' | 'SEEN_HOME' | 'COLLECT_PRODUCT' | 'RESTORE_PRODUCT' | 'LAUNCH_PRODUCT' | 'CLOSE_PRODUCT') =>
  z.object({ type: z.literal(type), at });

export const actionSchema = z.discriminatedUnion('type', [
  bare('TICK'),
  z.object({ type: z.literal('SET_PERK'), at, perk: z.enum(['food', 'tools', 'tax']), value: z.number().int().min(0).max(9) }),
  z.object({ type: z.literal('PICK_FIELD'), at, field: z.enum(FARM_DOMAINS) }),
  bare('REFRESH_CANDIDATES'),
  bare('TAKE_TREE'),
  bare('BUY_DESK'),
  bare('BUY_ROOM'),
  bare('START_WORKS'),
  z.object({ type: z.literal('MOVE'), at, movers: z.boolean() }),
  bare('CLAIM_GOAL'),
  bare('SEEN_NEWS'),
  bare('SEEN_HOME'),
  z.object({ type: z.literal('SEEN_WEEK'), at, week: z.number().int().min(0).max(1e6), aim: z.enum(AIM_KINDS).optional() }),
  z.object({ type: z.literal('SET_PINS'), at, pins: z.array(z.enum(PIN_KINDS)).max(PINS) }),
  z.object({ type: z.literal('SET_LOOK'), at, style: z.enum(STYLES).nullable(), merch: z.enum(MERCH).nullable(), sign }),
  z.object({ type: z.literal('CLAIM_DAY'), at, offset: z.number().int().min(-14 * 60).max(14 * 60) }),
  z.object({ type: z.literal('LEAVE'), at, id, choice: z.enum(LEAVE_ANSWERS) }),
  z.object({ type: z.literal('ANSWER'), at, id, choice: z.number().int().min(0).max(9) }),
  z.object({ type: z.literal('ANSWER_BIG'), at, id, choice: z.number().int().min(0).max(9) }),
  byId('LET_GO'),
  byId('HIRE'),
  byId('COFFEE'),
  byId('REST'),
  z.object({ type: z.literal('BUY_KITCHEN'), at, item: kitchenItem }),
  z.object({ type: z.literal('SET_KITCHEN'), at, item: kitchenItem, on: z.boolean() }),
  byId('TRAIN'),
  byId('SELL_DECOR'),
  z.object({ type: z.literal('PICK_SECOND'), at, field: z.enum(FARM_DOMAINS) }),
  z.object({ type: z.literal('PARTNER'), at, projectId: id, to: z.uuid().optional() }),
  z.object({
    type: z.literal('JOINT_START'),
    at,
    joint: z.object({
      id: z.uuid(),
      partner: z.string().max(24),
      kind: z.enum(PROJECT_KINDS),
      domain: z.enum(FARM_DOMAINS),
      load: z.number().min(1).max(TOP_LOAD),
      dueAt: z.number().finite(),
    }),
  }),
  z.object({ type: z.literal('TAKE_TREAT'), at, id: z.uuid(), treat: z.enum([...TREAT_KINDS, 'welcome']) }),
  z.object({ type: z.literal('SEND_TREAT'), at, to: z.string().min(1).max(24), treat: z.enum(TREAT_KINDS) }),
  z.object({ type: z.literal('FUND'), at, price: z.number().int().min(0).max(FUND.top) }),
  z.object({ type: z.literal('BARISTA'), at, served: z.number().int().min(0).max(BARISTA.guests) }),
  z.object({ type: z.literal('JOINT_END'), at, id: z.uuid(), both: z.boolean() }),
  z.object({
    type: z.literal('TAKE_GIFT'),
    at,
    id: z.uuid(),
    project: z.object({ kind: z.enum(PROJECT_KINDS), domain: z.enum(FARM_DOMAINS), price: z.number().int().min(0).max(1e6), need: z.enum(['middle', 'senior']).optional(), ask: z.enum(ASK_KINDS).optional() }),
  }),
  z.object({ type: z.literal('SELL'), at, leadId: id, by: id.optional() }),
  z.object({ type: z.literal('DECLINE_LEAD'), at, leadId: id }),
  z.object({ type: z.literal('START'), at, projectId: id, crew: z.array(id).max(BIG.crew).optional() }),
  z.object({ type: z.literal('FIX_BUG'), at, projectId: id }),
  z.object({ type: z.literal('RELEASE'), at, projectId: id }),
  z.object({ type: z.literal('TEST_IDEA'), at, field: z.enum(FARM_DOMAINS) }),
  z.object({ type: z.literal('START_PRODUCT'), at, name: productName, field: z.enum(FARM_DOMAINS), crew: z.array(id).max(PRODUCT.team), bet: z.enum(FIT_KINDS) }),
  z.object({ type: z.literal('SET_FOCUS'), at, focus: z.enum(FOCUSES) }),
  z.object({ type: z.literal('JOIN_PRODUCT'), at, id }),
  z.object({ type: z.literal('LEAVE_PRODUCT'), at, id }),
  byId('PROMISE'),
  bare('LAUNCH_PRODUCT'),
  bare('CLOSE_PRODUCT'),
  bare('COLLECT_PRODUCT'),
  bare('RESTORE_PRODUCT'),
  z.object({ type: z.literal('COLLECT'), at, invoiceId: id }),
  z.object({ type: z.literal('DELIVER'), at, slot: cell }),
  z.object({ type: z.literal('SKIP_ORDER'), at, slot: cell }),
  z.object({ type: z.literal('PLACE_DECOR'), at, kind: decorKind, roomId: id, gx: cell, gy: cell, turn: z.boolean().optional() }),
  z.object({ type: z.literal('MOVE_DECOR'), at, id, roomId: id, gx: cell, gy: cell, turn: z.boolean().optional() }),
  z.object({ type: z.literal('MOVE_DESK'), at, roomId: id, desk: z.number().int().min(0).max(DESKS_PER_ROOM - 1), gx: cell, gy: cell, turn: z.boolean().optional() }),
]) satisfies z.ZodType<TimedAction>;

const MAX_ROOMS = HOMES.at(-1)!.rooms;

const DAY = 24 * 60 * 60 * 1000;
const count = z.number().int().min(0).max(1e7);
/** Hours of a whole team in a week, in milliseconds. */
const ms = z.number().min(0).max(1e12);
const much = z.number().int().min(0).max(1e12);
const bugWeek = z.object({
  jobs: count,
  dirty: count,
  found: count,
  cut: much,
  time: much,
  trained: much,
  matched: much,
  by: z.record(id, much).refine((r) => Object.keys(r).length <= 1000),
  gaps: z.record(
    z.string().refine((k) => {
      const [field, role, ...rest] = k.split(':');
      return !rest.length && (FARM_DOMAINS as string[]).includes(field!) && Object.hasOwn(ROLE_LEVEL, role!);
    }),
    much,
  ),
});
const sum = z.number().finite().min(-1e10).max(1e10);

/**
 * A company that grew in the browser before its owner signed up. It is taken on trust, but its shape
 * and dates are checked: the server is going to run the engine on it.
 */
export function importSchema(now: number) {
  const time = z.number().min(now - 800 * DAY).max(now + 60 * DAY);
  const owed = z.number().min(0).max(1e8);
  const goods = z.object({ design: count, code: count });
  const kind = z.enum(PROJECT_KINDS);
  const domain = z.enum(FARM_DOMAINS);
  const person = {
    id,
    name: z.string().min(1).max(24),
    role: z.enum(keysOf(ROLE_LEVEL)),
    tier: z.enum(keysOf(TIER)),
    domain,
  };
  const span = { from: time, to: time };
  const task = z
    .discriminatedUnion('kind', [
      z.object({ kind: z.literal('deal'), leadId: id, round: z.number().int().min(1).max(9), ...span }),
      z.object({ kind: z.literal('project'), projectId: id, ...span }),
      z.object({ kind: z.literal('training'), ...span }),
      z.object({ kind: z.literal('away'), rest: z.boolean().optional(), leave: z.enum(['holiday', 'sick']).optional(), ...span }),
    ])
    .refine((t) => t.to >= t.from);
  const lead = { id, kind, domain, price: count, back: z.boolean().optional(), hot: z.boolean().optional(), need: z.enum(['middle', 'senior']).optional(), ask: z.enum(ASK_KINDS).optional(), big: z.boolean().optional(), work: z.number().min(1).max(3).optional(), load: z.number().min(1).max(TOP_LOAD).optional(), also: domain.optional(), fund: z.boolean().optional() };
  // Prices the game itself could have made: leads go up to 116%, a marketer adds 15%, food and software 12%, a hit on top. Invoices do not say whether the client was hot or demanding.
  const possible = (factor: number) => (p: { kind: keyof typeof PROJECTS; price?: number; amount?: number; big?: boolean; hot?: boolean; need?: NeedTier; ask?: Ask; fund?: boolean }) =>
    Math.max(p.price ?? 0, p.amount ?? 0) <= PROJECTS[p.kind].price * factor * (p.big ? TOP_BIG : 1) * (p.hot ? LEAD_GEN.price : 1) * (p.need ? demandPrice(p.need, p.ask) : 1) * (p.fund ? FUND.top / 100 : 1) + 10;
  const flows = Object.fromEntries([...INCOME, ...COSTS].map((k) => [k, k === 'surprise' || k === 'product' || k === 'launch' || k === 'desks' || k === 'leave' || (BILLS as string[]).includes(k) ? sum.default(0) : sum])) as Record<
    (typeof INCOME)[number] | (typeof COSTS)[number],
    typeof sum
  >;

  const bills = z.object({ rent: owed, utilities: owed, food: owed, tools: owed, tax: owed.default(0) });

  const home = z.number().int().min(0).max(HOMES.length - 1);

  return z.object({
    v: z.literal(1),
    now: time.max(now + 60_000),
    rngState: z.number().int().min(0).max(0xffffffff),
    seq: count,
    field: domain.optional(),
    billing: z
      .object({
        // A bill far away would mean no costs at all.
        billAt: time.max(now + 2 * DAY),
        billFrom: time.max(now + 60_000),
        activeAt: time.max(now + 60_000),
        sums: bills,
        owed: bills,
        food: z.number().int().min(0).max(2),
        tools: z.number().int().min(0).max(TOOLS.length - 1),
        foodTo: at.max(now + 2 * DAY),
        toolsTo: at.max(now + 2 * DAY),
        tax: z.number().int().min(0).max(1).optional(),
        taxTo: at.max(now + 2 * DAY).optional(),
        saved: owed.optional(),
        earned: owed.optional(),
        daily: owed.optional(),
      })
      .optional(),
    event: z
      .object({
        id,
        kind: z.enum(keysOf(EVENTS)),
        askedAt: time.max(now + 60_000),
        unit: owed,
        fine: owed.optional(),
        staffId: id.optional(),
        invoiceId: id.optional(),
      })
      .optional(),
    eventAt: at.max(now + 3 * DAY).optional(),
    eventNext: z.enum(keysOf(EVENTS)).optional(),
    big: z
      .object({
        id,
        who: z.string().min(1).max(24),
        client: domain,
        also: domain.optional(),
        size: z.number().int().min(0).max(BIG_SIZES.length - 1),
        ask: z.enum(ASK_KINDS).optional(),
        status: z.enum(['offer', 'work', 'twist', 'done', 'lost']),
        stage: z.number().int().min(0).max(BIG.stages),
        price: count,
        work: z.number().min(1).max(3),
        mood: z.number().int().min(0).max(BIG.top),
        askedAt: time.max(now + DAY),
        dueAt: time.max(now + 7 * DAY).optional(),
        twists: z.array(z.enum(keysOf(TWISTS))).max(BIG.stages),
        outcome: z.enum(['great', 'good', 'poor']).optional(),
        awards: z.array(z.enum(AWARD_KINDS)).max(AWARD_KINDS.length).optional(),
      })
      .refine((b) => b.price <= PROJECTS[BIG_SIZES[b.size]?.kind ?? 'card'].price * TOP_PRICE * TOP_BIG + 10)
      // Whatever is under way has a deadline, and a question is always about something.
      .refine((b) => (b.status === 'offer' || b.dueAt != null) && (b.status !== 'twist' || b.twists.length > 0) && (b.status !== 'done' || !!b.outcome))
      .optional(),
    bigAt: at.max(now + 8 * DAY).optional(),
    bigs: z.object({ done: count, great: count, fields: z.array(domain).max(FARM_DOMAINS.length) }).refine((b) => b.great <= b.done && new Set(b.fields).size === b.fields.length).optional(),
    regulars: z.partialRecord(domain, z.number().int().min(0).max(BIG.regularMax)).optional(),
    slowTo: at.max(now + DAY).optional(),
    home: home.optional(),
    works: z.object({ home, from: time, readyAt: time, ready: z.boolean().optional() }).optional(),
    moving: z.object(span).optional(),
    newHome: z.literal(true).optional(),
    look: z.object({ style: z.enum(STYLES).optional(), merch: z.enum(MERCH).optional(), sign: sign.optional() }).optional(),
    wardrobe: z.array(z.enum(MERCH)).max(MERCH.length).optional(),
    // A day may already have begun where the player is.
    streak: z.object({ day: z.number().int().min(0).max(Math.floor(now / DAY) + 1), count: z.number().int().min(1).max(STREAK.length) }).optional(),
    kitchen: z.partialRecord(kitchenItem, z.boolean()).optional(),
    fame: count.optional(),
    second: z.object({ field: domain, fame: count }).optional(),
    masters: z.partialRecord(domain, z.number().int().min(0).max(STARS.length - FREE_STARS)).optional(),
    partner: z.object({ day: count, n: z.number().int().min(0).max(PARTNER.perDay) }).optional(),
    barista: z.object({ day: count, stars: z.number().int().min(1).max(BARISTA.stars.length) }).optional(),
    fund: z.object({ day: count, trust: z.number().int().min(0).max(BIG.top), back: count.optional() }).optional(),
    repicked: z.boolean().optional(),
    product: z
      .object({
        name: productName,
        domain,
        users: count,
        feature: z.number().int().min(0).max(400),
        design: z.number().int().min(0).max(400),
        bugs: z.number().min(0).max(PRODUCT.bugs),
        bank: z.number().min(0).max(1e7),
        team: z.number().min(0).max(1e7),
        since: time.max(now + 60_000),
        focus: z.enum(FOCUSES),
        done: z.number().min(0).max(1),
        built: z.boolean().optional(),
        stepAt: time.max(now + DAY),
        launchedAt: time.max(now + 60_000).optional(),
        updatedAt: time.max(now + 60_000),
        downTo: time.max(now + DAY).optional(),
        luck: z.number().min(0).max(1),
        tested: z.boolean().optional(),
        fit: z.enum(FIT_KINDS).optional(),
        told: z.boolean().optional(),
        bet: z.enum(FIT_KINDS),
        spent: count,
        earned: z.number().min(0).max(1e10),
        wages: count.optional(),
      })
      // How it took off is decided at the launch.
      .refine((p) => (p.launchedAt != null) === (p.fit != null) && (p.launchedAt == null || !!p.built))
      .optional(),
    idea: z.object({ field: domain, readyAt: time.max(now + PRODUCT.idea.ms + 60_000), luck: z.number().min(0).max(1), good: z.boolean() }).optional(),
    wishAt: time.max(now + 60_000).optional(),
    leaveAt: time.max(now + 30 * DAY).optional(),
    aim: z.object({ week: count.max(weekOf(now)), kind: z.enum(AIM_KINDS), goal: z.number().min(0).max(1e9), reward: z.number().int().min(0).max(AIM.max) }).optional(),
    money: sum.min(0),
    xp: count,
    goods,
    rooms: z.array(z.object({ id, desks: z.number().int().min(1).max(DESKS_PER_ROOM), spots: z.array(deskSpot).max(DESKS_PER_ROOM).optional() })).min(1).max(MAX_ROOMS),
    staff: z
      .array(
        z.object({
          ...person,
          roomId: id,
          desk: z.number().int().min(0).max(DESKS_PER_ROOM - 1),
          energy: z.number().min(0).max(100),
          energyAt: time,
          mood: z.number().min(0).max(100).optional(),
          moodAt: time.max(now + 60_000).optional(),
          coffeeAt: at.max(now + DAY),
          tasks: count,
          task: task.nullable(),
          raise: z.number().min(0).max(RAISE_MAX).optional(),
          joinedAt: time.max(now + 60_000).optional(),
          wish: z.object({ readyAt: time.max(now + 30 * DAY), promised: z.boolean().optional(), warned: z.boolean().optional() }).optional(),
          leave: z.object({ at: time.max(now + 30 * DAY), ok: z.boolean().optional(), moved: z.boolean().optional(), gone: z.boolean().optional() }).optional(),
          refused: z.number().int().min(0).max(9).optional(),
          offAt: time.max(now + 60_000).optional(),
          freshTo: time.max(now + 8 * DAY).optional(),
          illTo: time.max(now + 2 * DAY).optional(),
          sickFor: z.number().min(0).max(24).optional(),
          pay: z.record(z.string().regex(/^\d{1,6}$/), z.number().min(0).max(1e8)).refine((r) => Object.keys(r).length <= LEAVE.days).optional(),
          wage: count.optional(),
        }),
      )
      .min(1)
      .max(DESKS_PER_ROOM * MAX_ROOMS),
    leads: z.array(z.object(lead).refine(possible(1.16 * TOP_PRICE))).max(50),
    nextLeadAt: time.nullable(),
    meetAt: time.optional(),
    projects: z
      .array(
        z.object({
          ...lead,
          status: z.enum(['ready', 'doing', 'done']),
          crew: z.array(id).max(BIG.crew),
          commission: z.number().min(0).max(1),
          soldBy: id.optional(),
          bugs: z.number().int().min(0).max(9),
          fixing: z.boolean().optional(),
          cut: count.optional(),
          dueAt: time.max(now + 7 * DAY).optional(),
        }).refine(possible(1.16 * TOP_PRICE)),
      )
      .max(3000),
    invoices: z
      .array(z.object({ id, staffId: id, kind, price: count.optional(), amount: count, dueAt: time, luck: z.enum(['hit', 'flop']).optional(), big: z.boolean().optional() }).refine(possible(1.34 * TOP_PRICE * TOP_HIT * TOP_PERKS * (1 + TIER.senior.rate) * LEAD_GEN.price * demandPrice('senior', 'all'))))
      .max(1000),
    candidates: z.array(z.object(person)).max(CANDIDATES.count),
    candidatesAt: time,
    orders: z
      .array(
        z.object({
          order: z.object({ id, client: z.enum(CLIENTS), need: goods, money: count, xp: count })
            .refine((o) => o.money <= (o.need.design + o.need.code) * ORDERS.unit.design + 10 && o.xp <= (o.need.design + o.need.code) * ORDERS.xpPerUnit)
            .nullable(),
          readyAt: time,
        }),
      )
      .length(ORDERS.slots),
    decor: z.array(z.object({ id, kind: decorKind, roomId: id, gx: cell, gy: cell, turn: z.boolean().optional() })).max(400),
    goalsClaimed: count,
    ledger: z.array(
      z.object({
        week: count,
        ...flows,
        level: count.optional(),
        counted: count.optional(),
        best: z.object({ day: count, paid: z.array(count).max(RATED_PER_DAY) }).optional(),
        bugs: bugWeek.optional(),
        deals: z.object({ won: count, lost: count, sum: count }).optional(),
        busy: z.object({ sales: ms.optional(), designer: ms.optional(), dev: ms.optional() }).optional(),
        idle: z.object({ sales: ms.optional(), designer: ms.optional(), dev: ms.optional() }).optional(),
      }),
    ).max(200),
    stats: z.object({ won: count, released: count, collected: count, orders: count, trained: count, apps: count, joint: count.optional(), seniors: count.optional(), product: count.optional() }),
    diplomas: z.partialRecord(z.enum(keysOf(DIPLOMAS)), z.array(at.min(0).max(now + 60_000)).max(FRAMES)).optional(),
    pins: z.array(z.enum(PIN_KINDS)).max(PINS).optional(),
    reportSeen: count.max(weekOf(now)).optional(),
    news: z.any().transform(() => ({ ...NO_NEWS })),
    seenAt: at.max(now + 60_000),
    note: z.any().transform(() => null),
  })
    // One building at a time, and nobody moves into one that is not there.
    .refine((s) => s.staff.filter((p) => p.joinedAt).length <= (s.product ? PRODUCT.team : 0))
    .refine((s) => !s.second || (!!s.field && s.second.field !== s.field))
    .refine((s) => (!s.works || s.works.home === (s.home ?? -1) + 1) && (!s.moving || !!s.works?.ready))
    .refine((s) => s.home == null || s.rooms.length <= (HOMES[s.home]?.rooms ?? 0)) satisfies z.ZodType<FarmState>;
}

/** The same rules at sign-up and when renaming. The database keeps names unique, whatever the case. */
export const companyNameField = z.string().max(60).transform(cleanName).pipe(z.string().regex(COMPANY_NAME).refine((name) => !isRude(name)));
