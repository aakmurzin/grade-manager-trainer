import type { DomainId, RoleId, SkillTier } from '@/game/decisionLog/types';

/**
 * Every number of the farm (Free Play). The trainer's economy lives in catalog/balance.ts and
 * shares nothing with this file. Tuned with scratch bots, not yet with real players.
 */

export const SEC = 1000;
export const MIN = 60 * SEC;
export const HOUR = 60 * MIN;
export const DAY = 24 * HOUR;
export const WEEK = 7 * DAY;

export const START_MONEY = 400;
/** Being away longer than this earns a "while you were away" summary. */
export const AWAY_MS = 3 * MIN;

export type ProjectKind = 'card' | 'landing' | 'bot' | 'brand' | 'shop' | 'app';
export type Goods = { design: number; code: number };

export interface ProjectSpec {
  /** Who has to be free to start it, one entry per person. */
  crew: ('dev' | 'designer')[];
  ms: number;
  price: number;
  xp: number;
  gives: Goods;
  level: number;
  energy: number;
}

export const PROJECTS: Record<ProjectKind, ProjectSpec> = {
  card: { crew: ['designer'], ms: 45 * SEC, price: 60, xp: 6, gives: { design: 1, code: 0 }, level: 1, energy: 3 },
  landing: { crew: ['dev'], ms: 5 * MIN, price: 150, xp: 14, gives: { design: 0, code: 2 }, level: 1, energy: 6 },
  bot: { crew: ['dev'], ms: 30 * MIN, price: 400, xp: 34, gives: { design: 0, code: 5 }, level: 3, energy: 12 },
  brand: { crew: ['designer'], ms: 2 * HOUR, price: 900, xp: 70, gives: { design: 9, code: 0 }, level: 4, energy: 22 },
  shop: { crew: ['dev', 'designer'], ms: 4 * HOUR, price: 2_400, xp: 150, gives: { design: 7, code: 8 }, level: 6, energy: 32 },
  app: { crew: ['dev', 'dev', 'designer'], ms: 8 * HOUR, price: 5_600, xp: 300, gives: { design: 10, code: 18 }, level: 9, energy: 45 },
};
export const PROJECT_KINDS = Object.keys(PROJECTS) as ProjectKind[];

export type FarmField = Extract<DomainId, 'ecommerce' | 'fintech' | 'healthtech' | 'gaming'>;
export const FARM_DOMAINS: FarmField[] = ['ecommerce', 'fintech', 'healthtech', 'gaming'];

export interface FieldSpec {
  /** Time between leads and how many of them wait. Only these two touch clients from other industries too. */
  leads: number;
  queue: number;
  /** How often clients pick the longer of two random projects; below zero, the shorter one. */
  size: number;
  price: number;
  time: number;
  /** Added to the chance to close. */
  close: number;
  /** Chance of bugs, and what each one takes off the price on top of the usual cut. */
  bugs: number;
  fine: number;
  /** How long the client takes to pay. */
  pay: number;
  /** Chance that a client comes back after a release. That deal always closes. */
  back: number;
  /** A release can be a hit or a flop: chance and what happens to the price. */
  hit?: { chance: number; price: number };
  flop?: { chance: number; price: number };
}

/**
 * What a company specializes in: three pluses and three minuses each, see `factsOf` in FieldDialog.
 * Together they set how often it pays to look in. Stores: often, clients come fast and few can wait.
 * Fintech: seldom, many wait and projects are long. Health: a few steady visits. Games: any, luck decides.
 * Only Fintech is paid above the market; hits and flops in games cancel out. The rest earn by pace or by fewer losses.
 * Played in its own rhythm, each field should earn about the same a week, or everyone would end up in one of them.
 */
export const FIELDS: Record<FarmField, FieldSpec> = {
  ecommerce: { leads: 0.5, queue: 0.7, size: -0.35, price: 0.95, time: 0.7, close: 0, bugs: 1, fine: 0, pay: 0.3, back: 0 },
  fintech: { leads: 1, queue: 1.5, size: 0.25, price: 1.2, time: 1, close: -0.2, bugs: 1.3, fine: 0.05, pay: 1, back: 0 },
  healthtech: { leads: 1.25, queue: 1, size: 0, price: 1, time: 1.1, close: 0.2, bugs: 0.5, fine: 0, pay: 6, back: 0.7 },
  gaming: {
    leads: 0.75, queue: 1, size: 0, price: 1, time: 0.85, close: 0, bugs: 1.2, fine: 0, pay: 2, back: 0,
    hit: { chance: 0.15, price: 2 },
    flop: { chance: 0.3, price: 0.5 },
  },
};
/** Share of clients and candidates from the company's own field. */
export const OWN_FIELD = 0.6;
/** No long runs of the own field: with `from` clients waiting, at least so many are from others (fewer when there are two own fields). */
export const VARIETY = { from: 4, one: 2, two: 1 };
/** Changing your mind is free once, below this level. */
export const REPICK_LEVEL = 5;
/** Experience from projects in the own field needed for each star, and what a star adds to the price there. */
export const STARS = [0, 80, 800, 5_000, 20_000];
export const STAR_PRICE = 0.05;
/** Stars that experience alone gives. Each one above also needs one more own Senior from that field. */
export const FREE_STARS = 3;
/** A second field: from this level, with this many people from it, one of them a Senior. Shares of clients from both. */
export const SECOND = { level: 10, people: 3, main: 0.5, own: 0.3 };
/** A studio next door takes ready projects off your hands: up to `perDay`, for this share of the price. */
export const PARTNER = { perDay: 3, share: 0.3 };
/**
 * A contract for two companies: everyone does a half in their own industry. `pay` compares with ordinary
 * projects that take as much work, `bonus` comes on top when both halves are ready in time.
 */
export const COOP = {
  level: 5,
  pay: 1.2,
  bonus: 0.2,
  days: 3,
  /** An unfinished half waits this long after the deadline, then the partner studio takes it. */
  grace: DAY,
  /** One contract at a time, and the next one not sooner than this after the last one was accepted. */
  every: 2 * DAY,
  inviteDays: 7,
};
/** The last one both companies have the level for. */
export const COOP_SIZES: { level: number; kind: ProjectKind; load: number }[] = [
  { level: 5, kind: 'bot', load: 3 },
  { level: 8, kind: 'shop', load: 2 },
  { level: 12, kind: 'app', load: 2 },
];
/** Small presents for the whole team of another company. Everyone there gets the energy or the mood. */
export const TREATS = {
  coffee: { cost: 100, energy: 20, mood: 0 },
  pizza: { cost: 300, energy: 0, mood: 10 },
  card: { cost: 0, energy: 0, mood: 4 },
};
export type Treat = keyof typeof TREATS;
/** For both when a friend comes by a link: to the one who invites for the first few friends, to the newcomer once. */
export const WELCOME = { money: 300, friends: 5, wait: 60 * DAY };
export type Present = Treat | 'welcome';
export const TREAT_KINDS = Object.keys(TREATS) as Treat[];
/** How many a player can send and enjoy in a day (to the same company, each kind once a day), and how long one waits. */
export const TREAT = { perDay: 3, wait: 3 * DAY };
/** The café in the city: guests of one shift, how many to serve for each star, and the mood each result gives the team once a day. */
export const BARISTA = { guests: 10, stars: [5, 7, 9], mood: [0, 3, 6, 10] };
/**
 * Talks in the venture fund, once a day. Per cent of the usual price: what the fund offers first, the lowest
 * limit it may have and how many `step`s above it there can be, and what the right promises add.
 * Trust works as with a big client: every point away from `trust` moves the limit by a step, and at zero
 * the fund meets nobody for `closed` days. A project is due in `time` and twice the work it takes; after
 * `grace` more the fund gives it to somebody else.
 */
export const FUND = { offer: 85, limit: 95, steps: 5, step: 5, main: 15, second: 10, near: 10, patience: 6, lines: 2, top: 150, trust: 3, time: DAY, grace: DAY, closed: 3 };
/** A project from a friend: their share of the price, how long it can be taken, and how many a company takes in a day. */
export const GIFT = { share: 0.7, wait: DAY, perDay: 3 };
/** The level a company needs for a project: for its kind, and for the people the client asks for. */
export const projectLevel = (p: { kind: ProjectKind; need?: NeedTier }) => Math.max(PROJECTS[p.kind].level, p.need ? DEMAND[p.need].level : 0);
/** The most a project can cost compared with PROJECTS, before a marketer or a hit. */
export const TOP_PRICE = Math.max(...FARM_DOMAINS.map((f) => FIELDS[f].price)) * (1 + STAR_PRICE * (STARS.length - 1));
export const TOP_HIT = Math.max(...FARM_DOMAINS.map((f) => FIELDS[f].hit?.price ?? 1));

/** Per tier: how long work takes, chance to close a deal, chance of bugs, what clients add for the work of such people, share of the price they keep. */
export const TIER: Record<
  SkillTier,
  { time: number; close: number; bugs: number; rate: number; share: number; commission: number; hire: number }
> = {
  junior: { time: 1, close: 0.65, bugs: 0.35, rate: 0, share: 0.15, commission: 0.05, hire: 1 },
  middle: { time: 0.8, close: 0.82, bugs: 0.15, rate: 0.15, share: 0.2, commission: 0.07, hire: 3 },
  senior: { time: 0.65, close: 0.95, bugs: 0.05, rate: 0.3, share: 0.25, commission: 0.1, hire: 8 },
};
/** Share of every project each support person is paid, on top of the crew's and the seller's. */
export const SUPPORT_PAY: Record<SkillTier, number> = { junior: 0.01, middle: 0.02, senior: 0.03 };
/** Working in a familiar industry. */
export const MATCH_CLOSE_BONUS = 0.15;
export const MATCH_BUGS_FACTOR = 0.5;
/** Every bug takes `cut` off the price, and the crew this share of the project's time to fix, but not less than `min`. */
export const FIX = { share: 0.1, min: 5 * SEC, cut: 0.05 };
/** The first deals always close and ship clean, so nobody starts with bad luck. */
export const LUCKY_START = 3;

/** A failed round is not the end: the client thinks and the same Sales tries again, `rounds` times in all. */
export const DEAL = { share: 0.15, min: 12 * SEC, max: 45 * MIN, energy: 3, rounds: 3 };
export const INVOICE = { share: 0.1, min: 10 * SEC, max: 30 * MIN };

export const LEADS = { every: 4 * MIN, base: 3, perLevel: 0.5, max: 12 };
export const CANDIDATES = { count: 4, every: 3 * HOUR, refreshCost: 40, middleLevel: 5, seniorLevel: 10 };
export const ENERGY = { perHour: 25, tiredBelow: 20, tiredTime: 1.5 };
export const COFFEE = { cost: 25, energy: 30, every: 2 * HOUR };

export const TRAINING: Partial<Record<SkillTier, { to: SkillTier; tasks: number; cost: number; ms: number }>> = {
  junior: { to: 'middle', tasks: 6, cost: 400, ms: 2 * HOUR },
  middle: { to: 'senior', tasks: 30, cost: 3_000, ms: 8 * HOUR },
};
/** A ready Senior who sells or makes costs as much as growing one, so training is never the worse way. */
export const SENIOR_HIRE = 2;

/** Roles of the trainer and those only the farm has. */
export type FarmRole = RoleId | 'qa' | 'support' | 'devops';

export const HIRE_COST: Record<FarmRole, number> = {
  sales: 200,
  designer: 220,
  dev: 260,
  lead_gen: 400,
  hr: 800,
  marketer: 900,
  accountant: 900,
  recruiter: 1_000,
  team_lead: 1_600,
  qa: 1_800,
  support: 1_500,
  devops: 2_000,
};
export const ROLE_LEVEL: Record<FarmRole, number> = {
  sales: 1,
  designer: 1,
  dev: 1,
  lead_gen: 3,
  hr: 4,
  marketer: 5,
  accountant: 6,
  recruiter: 7,
  team_lead: 8,
  qa: 11,
  support: 10,
  devops: 10,
};
/** Of no use without a product of the company's own, so they are offered only when there is one. */
export const PRODUCT_ROLES: FarmRole[] = ['support', 'devops'];
/** Support roles help everyone from their desk; only the strongest of each role counts. */
export const SUPPORT: Partial<Record<FarmRole, Record<SkillTier, number>>> = {
  /** Leads arrive faster. */
  lead_gen: { junior: 0.2, middle: 0.35, senior: 0.5 },
  /** Energy comes back faster. */
  hr: { junior: 0.2, middle: 0.35, senior: 0.5 },
  /** Projects pay more. */
  marketer: { junior: 0.06, middle: 0.1, senior: 0.15 },
  /** Clients pay sooner. */
  accountant: { junior: 0.3, middle: 0.5, senior: 0.7 },
  /** Hiring costs less. */
  recruiter: { junior: 0.1, middle: 0.2, senior: 0.3 },
  /** Projects take less time. */
  team_lead: { junior: 0.08, middle: 0.12, senior: 0.18 },
  /** Fewer bugs, and clients find fewer after the release. */
  qa: { junior: 0.35, middle: 0.55, senior: 0.75 },
  /** Fewer users of the own product leave. */
  support: { junior: 0.12, middle: 0.2, senior: 0.3 },
  /** The product goes down less often and for a shorter time. */
  devops: { junior: 0.4, middle: 0.6, senior: 0.8 },
};

/**
 * The company's own product: a bet. The start costs about all a company of that level has, and the people who
 * work on it take no orders. With luck and a good team it brings more than they would have earned with orders.
 */
export const PRODUCT = {
  level: 10,
  price: 22_000,
  /** Testing an idea first: the forecast gets closer to what will happen. */
  idea: { price: 3_000, ms: 12 * HOUR },
  team: 8,
  /** Nobody jumps back and forth: whoever joins stays at least for this long. */
  stay: DAY,
  /** Hours of work for a Junior Dev with a Junior Designer. */
  build: 48,
  work: { feature: 48, design: 48, fix: 24 },
  step: HOUR,
  hold: 2 * DAY,
  /** How the product took off becomes clear after this. */
  known: 2 * DAY,
  /** New users a day per level of the company, and how many days of them the launch brings at once. */
  gain: 4_200,
  launch: 3,
  /** Share of users who leave in a day, share who pay, and what one of them pays a day. */
  churn: 0.12,
  pay: 0.04,
  fee: 1,
  /** A bigger team does more, but not twice as much with twice the people. Without anyone it barely lives. */
  crowd: 0.8,
  alone: 0.15,
  /** Without Sales few users become paying ones; every next Sales adds a little. */
  noSales: 0.4,
  sales: 0.12,
  /** What the first updates of the kind add to new users and to the paying share. After `half` of them the next ones give a quarter of that. */
  feature: 0.12,
  design: 0.08,
  half: 12,
  /** After so long without an update fewer new people come every day. */
  fresh: 5 * DAY,
  fade: 0.1,
  fadeMin: 0.3,
  /** A bug turns up by itself in this time. Each takes `star` off five. */
  wear: 4 * DAY,
  bugs: 8,
  star: 0.5,
  /** A star less: fewer come and more leave. */
  starGain: 0.12,
  starChurn: 0.2,
  /** How much better a marketer works for the product than for orders. */
  marketer: 2,
  /** Goes down once in `crash` on average and comes back by itself in `down`; the player can bring it back at once. */
  crash: 60 * HOUR,
  down: 10 * HOUR,
  safe: 2 * DAY,
};
/** Who can work on it, and who it cannot start without. */
export const PRODUCT_TEAM: FarmRole[] = ['dev', 'designer', 'sales', 'marketer', 'qa', 'support', 'devops'];
export const PRODUCT_NEEDS: FarmRole[] = ['dev', 'designer', 'sales'];
/** How the market took the product: what it does to the number of new users. */
export const FITS = { weak: 0.5, normal: 1, hit: 1.75 };
export type Fit = keyof typeof FITS;
export const FIT_KINDS = Object.keys(FITS) as Fit[];
/** Chances without any help, and what moves them from `weak` to `hit`. */
export const ODDS = {
  weak: 0.4,
  hit: 0.1,
  own: 0.1,
  tier: { junior: 0, middle: 0.07, senior: 0.15 } satisfies Record<SkillTier, number>,
  /** Each bug at the launch. */
  bug: 0.04,
  /** A test goes well with a chance from `test` to 1 - `test`: the better the idea, the likelier. */
  test: 0.2,
};
/** Each kind of product lives its own way but brings about the same. */
export const PRODUCT_FIELDS: Record<FarmField, { gain: number; churn: number; pay: number }> = {
  ecommerce: { gain: 1.25, churn: 1.25, pay: 1 },
  fintech: { gain: 0.75, churn: 1, pay: 1.35 },
  healthtech: { gain: 0.7, churn: 0.7, pay: 1 },
  gaming: { gain: 1.6, churn: 1.5, pay: 0.95 },
};
/** What the team can be busy with after the launch. */
export const FOCUSES = ['feature', 'design', 'fix'] as const;
export type Focus = (typeof FOCUSES)[number];

/** What hard and good days do to the mood of the others, in points. A day gives back MOOD.day. */
export const MORALE = {
  /** Somebody was let go: for everyone, and for those from the same room or of the same role. */
  fired: -5,
  firedNear: -12,
  /** The product was closed: for its team and for the rest. */
  closed: -14,
  closedOthers: -3,
  /** It turned out weak: for its team. */
  weak: -6,
  hit: 12,
  /** A big client left in the middle of the work. */
  bigLost: -7,
  /** The company could not pay a bill. */
  debt: -6,
  /** Somebody grew a grade: for the others. */
  grown: 2,
  /** Somebody left because nobody listened: for everyone, and for those nearby. */
  quit: -4,
  quitNear: -9,
  /** For the one who asked: heard, and waited in vain. */
  promised: 6,
  ignored: -20,
};

/**
 * People with enough practice ask for the next grade themselves. Nobody leaves without a warning, and
 * the days when the player is away do not count.
 */
export const WISH = {
  level: 6,
  /** Tasks beyond the practice the grade needs. */
  patience: 3,
  wait: 4 * DAY,
  /** What a promise adds, once. */
  promise: 3 * DAY,
  /** From the warning to the last day. */
  notice: 2 * DAY,
  /** So many people ask at the same time, and not more often than this. */
  open: 2,
  every: 12 * HOUR,
};

/**
 * Vacations and illness. Nobody is on a salary, so days off are paid by what the person has earned on an
 * average day lately (`days`). Everyone asks about once in `every`; a refusal is forgiven once.
 */
export const LEAVE = {
  level: 6,
  every: 21 * DAY,
  /** The company hears about it this long ahead, and a day off lasts this long. */
  ahead: { min: 2 * DAY, max: 3 * DAY },
  time: DAY,
  /** Nobody asks again sooner than this; whoever was refused does after `again`. */
  least: 14 * DAY,
  again: 3 * DAY,
  /** Put off once by this much. */
  later: 5 * DAY,
  /** One in so many may be away at the same time. */
  share: 5,
  days: 7,
  /** Parts of the average day that are paid. */
  paid: 1,
  sick: 0.6,
  /** What it does to the mood, and how many refusals in a row somebody takes. */
  mood: { later: -6, no: -25 },
  patience: 2,
  /** Rested people work faster for a while. */
  fresh: { ms: 7 * DAY, time: 0.93 },
  /** How far ahead the plan of absences looks. */
  plan: 7 * DAY,
};
/** Working while ill: slower and with more bugs. Then it either passes, gets worse or spreads to somebody in the room. */
export const ILL = { time: 1.25, bugs: 1.5, worse: 0.4, worseHours: 16, spread: 0.35, spreadHours: 8, hr: 0.6 };
/** Free time that could have been work: people need a part of it to rest. */
export const IDLE_WORK = 0.8;

/** The weekly goal the player picks in the report. */
export const AIM = {
  /** Fewer projects with bugs, more deals closed, more profit. */
  bugs: 0.8,
  deals: 0.05,
  profit: 1.1,
  /** Fewer projects or deals than this say nothing. */
  least: 5,
  /** Share of last week's profit, and its limits. */
  reward: 0.05,
  min: 100,
  max: 20_000,
};
export const AIM_KINDS = ['bugs', 'deals', 'profit'] as const;
export type AimKind = (typeof AIM_KINDS)[number];

/**
 * What else a Lead Gen does: every so often sends a free Sales to the most expensive client, player or no player,
 * and some of the new clients are `hot` and pay `price` times more.
 */
export const LEAD_GEN: { every: Record<SkillTier, number>; hot: Record<SkillTier, number>; price: number } = {
  every: { junior: 4 * HOUR, middle: 3 * HOUR, senior: 2 * HOUR },
  hot: { junior: 0.1, middle: 0.2, senior: 0.3 },
  price: 1.5,
};

/**
 * Some clients trust their project only to an experienced developer, and pay `price` times more for it.
 * `share` is of the projects in `kinds`; without such a person in the team they are rarer, only a hint to grow one.
 */
export const TIER_NAMES: Record<SkillTier, string> = { junior: 'Junior', middle: 'Middle', senior: 'Senior' };
export type NeedTier = Exclude<SkillTier, 'junior'>;
export const DEMAND: Record<NeedTier, { level: number; share: number; price: number; kinds: ProjectKind[] }> = {
  middle: { level: 5, share: 0.3, price: 1.2, kinds: ['bot', 'brand', 'shop', 'app'] },
  senior: { level: 10, share: 0.2, price: 1.45, kinds: ['shop', 'app'] },
};
export const DEMAND_HINT = 0.3;
/** Who has to be that good: any one of the crew, everybody, or somebody of this very role. */
export type Ask = 'any' | 'all' | 'dev' | 'designer';
/** `bonus`: how much of the extra price in DEMAND such a client pays. `big`: the price of a big contract. */
export const ASKS: Record<Ask, { bonus: number; big: number }> = {
  any: { bonus: 0.75, big: 0.9 },
  dev: { bonus: 1, big: 0.95 },
  designer: { bonus: 1, big: 0.95 },
  all: { bonus: 1.5, big: 1 },
};
export const ASK_KINDS = Object.keys(ASKS) as Ask[];
export const demandPrice = (need: NeedTier, ask: Ask = 'dev') => 1 + (DEMAND[need].price - 1) * ASKS[ask].bonus;

export const DESKS_PER_ROOM = 12;
export const ROOM = {
  level: [0, 10, 16, 22, 28, 32, 36, 40],
  cost: [0, 18_000, 90_000, 300_000, 1_200_000, 2_000_000, 3_000_000, 4_000_000],
  desks: 3,
};
/**
 * Buildings, in order. The next one is bought and fitted out while the company works, then the move
 * itself puts all work on hold. Movers cost more and take `MOVERS` of the time. From the third on a
 * building comes with one more room. `rent` is per room, `look` is the style of the rooms.
 */
export interface Home {
  level: number;
  cost: number;
  rooms: number;
  desks: number;
  rent: number;
  look: 1 | 2 | 3;
  works: number;
  move: number;
  self: number;
  movers: number;
}
export const HOMES: Home[] = [
  { level: 1, cost: 0, rooms: 1, desks: 6, rent: 150, look: 1, works: 0, move: 0, self: 0, movers: 0 },
  { level: 4, cost: 1_500, rooms: 1, desks: 12, rent: 500, look: 2, works: 2 * HOUR, move: 20 * MIN, self: 50, movers: 300 },
  { level: 10, cost: 18_000, rooms: 2, desks: 12, rent: 1_000, look: 3, works: 8 * HOUR, move: 2 * HOUR, self: 500, movers: 3_000 },
  { level: 16, cost: 90_000, rooms: 4, desks: 12, rent: 1_400, look: 3, works: 24 * HOUR, move: 4 * HOUR, self: 2_000, movers: 12_000 },
  { level: 28, cost: 1_200_000, rooms: 8, desks: 12, rent: 1_800, look: 3, works: 48 * HOUR, move: 6 * HOUR, self: 6_000, movers: 40_000 },
];
export const MOVERS = 0.5;
export const deskCost = (owned: number) => Math.round((250 * (owned - 2) ** 1.5 + 3 * (owned - 2) ** 3) / 10) * 10;
export const deskCap = (level: number) => 3 + level;

/** Total experience needed to reach a level. */
export const xpFor = (level: number) => Math.round(12 * (level - 1) ** 2 + 0.35 * (level - 1) ** 4);
export const levelReward = (level: number) => 50 * level;
export const officeTier = (level: number): 1 | 2 | 3 => (level >= 12 ? 3 : level >= 6 ? 2 : 1);

/**
 * Running costs, per day. They add up only while the player keeps coming back (see BILL_PAUSE), so a
 * long break costs no more than a day. The three numbers go by level, see `officeTier`.
 * Rent depends on the building, see HOMES.
 */
export type Bill = 'rent' | 'utilities' | 'food' | 'tools' | 'tax';
export const BILLS: Bill[] = ['rent', 'utilities', 'food', 'tools', 'tax'];
export const BILL_LEVEL: Record<Bill, number> = { rent: 5, utilities: 6, food: 3, tools: 8, tax: 9 };
export const BILL_PAUSE = DAY;
/** Per desk, empty ones too. */
export const UTILITIES = [10, 25, 70];
/**
 * The kitchen. The building (`home`, an index in HOMES) only opens an item; it is bought once with game
 * money and then needs supplies, per person and day. `rest` is faster energy, `price` is what better work
 * adds to the pay, `mood` is what it gives back in a day.
 */
export const KITCHEN = {
  kettle: { home: 0, buy: 60, cost: [1, 3, 8], mood: 1, rest: 0.05, price: 0 },
  cookies: { home: 0, buy: 120, cost: [2, 6, 15], mood: 2, rest: 0, price: 0 },
  coffee: { home: 0, buy: 600, cost: [6, 16, 40], mood: 3, rest: 0.2, price: 0.03 },
  fruit: { home: 1, buy: 700, cost: [4, 10, 25], mood: 3, rest: 0.05, price: 0 },
  fridge: { home: 2, buy: 3_500, cost: [5, 12, 30], mood: 3, rest: 0.05, price: 0.01 },
  lunch: { home: 3, buy: 15_000, cost: [10, 29, 70], mood: 5, rest: 0.25, price: 0.04 },
  bar: { home: 4, buy: 120_000, cost: [8, 20, 50], mood: 4, rest: 0.1, price: 0.02 },
};
/** The kitchen as furniture, by building: each next one is a tile longer. */
export const KITCHEN_KINDS = ['kitchen0', 'kitchen1', 'kitchen2', 'kitchen3', 'kitchen4'] as const;
export type KitchenKind = (typeof KITCHEN_KINDS)[number];
export const isKitchen = (kind: string): kind is KitchenKind => (KITCHEN_KINDS as readonly string[]).includes(kind);
export type KitchenItem = keyof typeof KITCHEN;
export const KITCHEN_ITEMS = Object.keys(KITCHEN) as KitchenItem[];
/**
 * Mood goes down with hours of work and slowly comes back by itself. People who work almost around the
 * clock need a kitchen or a day off, or they burn out and work slower. Nobody leaves because of it.
 */
export const MOOD = {
  start: 75,
  /** What a day gives back. */
  day: 14,
  /** What an hour of work takes; tired people lose more. */
  hour: 2.4,
  tired: 1.5,
  burnt: 25,
  slow: 1.35,
  happy: 80,
  quick: 0.95,
  /** A day off is offered below this and brings everything back. */
  restBelow: 60,
  rest: 12 * HOUR,
};
/** Free or paid software. Per Dev and Designer. */
export const TOOLS = [
  { cost: [0, 0, 0], bugs: 1, price: 0 },
  { cost: [16, 45, 110], bugs: 0.6, price: 0.05 },
];
export const TOP_PERKS = 1 + KITCHEN_ITEMS.reduce((n, k) => n + KITCHEN[k].price, 0) + Math.max(...TOOLS.map((x) => x.price));

/**
 * A share of what the company earns after team pay, added to the daily bill. An accountant lowers it
 * and can lower it further with tricks, at the risk of an inspection (see `audit`), per event.
 */
export const TAX = {
  alone: { rate: 0.08, audit: 0.1 },
  junior: { rate: 0.06, audit: 0.2 },
  middle: { rate: 0.05, audit: 0.15 },
  senior: { rate: 0.04, audit: 0.1 },
  /** Part of the tax the tricks save, and how many times that the inspection takes back. */
  trick: 0.5,
  fine: 2,
};

/**
 * Surprises: at most one a day, only while someone is playing, and always with a way out that costs
 * nothing. Money is in shares of an average day's earnings.
 */
export interface Effect {
  cost?: number;
  gain?: number;
  /** The inspection's fine, times this. */
  fine?: number;
  /** Energy for everyone, or what is left of it for the person in question. */
  team?: number;
  energy?: number;
  /** Hours: the person is out; new projects go slower; the client pays then. */
  away?: number;
  slow?: number;
  due?: number;
  /** The client pays this much less. */
  cut?: number;
  raise?: number;
  leads?: number;
  /** Clients who come with a recommendation: the deal closes for sure. */
  sure?: number;
  fame?: number;
  quit?: true;
  /** Hours at work while ill, see ILL. */
  ill?: number;
  /** The part of an average day's pay the person gets while away. */
  paid?: number;
  /** With this chance something else happens too, now or as the next surprise. */
  risk?: { chance: number; then: Effect | EventKind };
}
export type EventOption = Effect & { needs?: FarmRole };
export type EventKind =
  | 'aircon'
  | 'airconBroken'
  | 'laptop'
  | 'pipe'
  | 'sick'
  | 'raise'
  | 'party'
  | 'rework'
  | 'latePay'
  | 'audit'
  | 'tip'
  | 'press'
  | 'rush'
  | 'leak'
  | 'check'
  | 'reviews';

export const EVENT_LEVEL = 4;
export const EVENT_EVERY = { min: 20 * HOUR, max: 30 * HOUR };
/** Not answered for this long: the last option without a needed role happens by itself. */
export const EVENT_WAIT = DAY;
export const SLOW = 1.25;
export const RAISE_MAX = 0.03;

/** `weight` 0: only as a consequence or by its own rule. The last option is always free of charge. */
export const EVENTS: Record<EventKind, { weight: number; good?: true; field?: FarmField; options: EventOption[] }> = {
  aircon: { weight: 2, options: [{ cost: 0.03 }, { risk: { chance: 0.6, then: 'airconBroken' } }] },
  airconBroken: { weight: 0, options: [{ cost: 0.1 }, { team: -40, slow: 8 }] },
  laptop: { weight: 2, options: [{ cost: 0.07 }, { cost: 0.03, away: 3 }, { away: 12 }] },
  pipe: { weight: 2, options: [{ cost: 0.05 }, { slow: 12 }] },
  sick: { weight: 2, options: [{ needs: 'hr', away: 2, paid: LEAVE.sick }, { away: 8, paid: LEAVE.sick }, { ill: 24 }] },
  raise: {
    weight: 2,
    options: [
      { raise: 0.01 },
      { cost: 0.08 },
      { needs: 'hr', cost: 0.03 },
      { risk: { chance: 0.5, then: { quit: true } } },
    ],
  },
  party: { weight: 1.5, good: true, options: [{ cost: 0.02, team: 25 }, { team: 5 }] },
  rework: { weight: 2, options: [{ needs: 'qa' }, { cost: 0.06 }, { slow: 8 }, { fame: -0.1 }] },
  latePay: { weight: 2, options: [{ needs: 'accountant', due: 0 }, { cut: 0.2, due: 0 }, { due: 12 }] },
  audit: {
    weight: 0,
    options: [
      { needs: 'accountant', risk: { chance: 0.4, then: { fine: 1.6 } } },
      { fine: 1 },
    ],
  },
  tip: { weight: 2, good: true, options: [{ gain: 0.1 }, { sure: 2 }] },
  press: { weight: 1.5, good: true, options: [{ cost: 0.03, sure: 2, leads: 1 }, { leads: 1 }] },
  rush: { weight: 2, good: true, field: 'ecommerce', options: [{ cost: 0.03, sure: 3 }, { leads: 1 }] },
  leak: { weight: 2, field: 'healthtech', options: [{ cost: 0.07 }, { risk: { chance: 0.4, then: { cost: 0.3 } } }] },
  check: { weight: 2, field: 'fintech', options: [{ cost: 0.06 }, { risk: { chance: 0.35, then: { cost: 0.3 } } }] },
  reviews: { weight: 2, field: 'gaming', options: [{ slow: 8 }, { fame: -0.1 }] },
};

/**
 * Big clients: a contract for a few days, one at a time. Every stage is a large project led by Middle and
 * Senior, and the player decides how many more people join; it is paid when released. Between stages the client comes up with something, and
 * how it is answered decides whether they come back. Missing the deadline loses only what is not done yet.
 */
export const BIG = {
  level: 8,
  stages: 3,
  /** The offer stands this long; after the deadline the client waits this long and pays less. */
  offer: 2 * DAY,
  grace: DAY,
  late: 0.7,
  /** Compared with ordinary projects that take as much work. */
  pay: 1.8,
  /** The player picks who works on a stage, up to this many. Everyone after the required ones gets in the way a little. */
  crew: 8,
  crowd: 0.03,
  /** The contract covers two industries. Nobody from one of them in the crew: this much longer. */
  gap: 0.2,
  /** Trust: where it starts, its top, and what is needed for the two better endings. */
  mood: 3,
  top: 5,
  great: 4,
  good: 2,
  lateMood: 2,
  /** Every contract that ended great adds to the price of the next ones from the same client. */
  regular: 0.1,
  regularMax: 3,
  /** Asking for more: chance by the best Sales, and what it brings. A refusal costs one trust. */
  talk: { junior: 0.35, middle: 0.55, senior: 0.75 } as Record<SkillTier, number>,
  haggle: 1.2,
  /** Clients who come on the recommendation, and days until the next big one. */
  sure: { great: 3, good: 1, poor: 0 },
  next: { great: 2, good: 3, poor: 5, lost: 3, declined: 2 },
};
/** The last one the level allows is offered. `load`: how many ordinary projects of this kind a stage is worth. */
export const BIG_SIZES: { level: number; kind: ProjectKind; load: number; days: number }[] = [
  { level: 8, kind: 'shop', load: 3, days: 4 },
  { level: 12, kind: 'app', load: 2, days: 4 },
  { level: 18, kind: 'app', load: 4, days: 5 },
];
export const TOP_LOAD = Math.max(...BIG_SIZES.map((x) => x.load));
export interface TwistOption {
  needs?: FarmRole;
  mood?: number;
  /** For the stages that are left: the price and the time they take. */
  price?: number;
  work?: number;
  /** Moves the deadline. */
  hours?: number;
  /** Share of an average day's earnings. */
  cost?: number;
  /** Hours the best free Sales is out. */
  away?: number;
  /** The price goes up only if Sales talks the client into it. */
  talk?: true;
}
export type TwistKind = 'scope' | 'rush' | 'meeting' | 'boss' | 'tests';
/** The last option is always possible. */
export const TWISTS: Record<TwistKind, TwistOption[]> = {
  scope: [{ work: 1.3, mood: 1 }, { work: 1.3, price: 1.25, talk: true }, { mood: -1 }],
  rush: [{ hours: -24, price: 1.15, mood: 1 }, { mood: -1 }],
  meeting: [{ away: 3, mood: 1 }, {}],
  boss: [{ needs: 'team_lead', mood: 1 }, { cost: 0.04, mood: 1 }, { mood: -1 }],
  tests: [{ needs: 'qa', mood: 1 }, { work: 1.15, mood: 1 }, { mood: -1 }],
};
/** The most a stage can cost compared with an ordinary project. */
/** Badges for big contracts. Each one makes the next contracts dearer by AWARD_PRICE. */
export const AWARDS = {
  first: { of: 'done', need: 1 },
  three: { of: 'done', need: 3 },
  ten: { of: 'done', need: 10 },
  trust: { of: 'great', need: 3 },
  fields: { of: 'fields', need: FARM_DOMAINS.length },
} as const;
export type Award = keyof typeof AWARDS;
export const AWARD_KINDS = Object.keys(AWARDS) as Award[];
export const AWARD_PRICE = 0.03;
/** Diplomas on the office wall: one frame each, which gets better with every step. They change nothing in the game. */
export const DIPLOMAS = {
  big: [1, 3, 5, 10],
  released: [10, 50, 200, 1_000],
  joint: [1, 5, 15],
  seniors: [1, 3, 10],
  /** The most users the own product has had. */
  product: [100_000, 500_000, 2_000_000],
} as const satisfies Record<string, readonly number[]>;
export type Diploma = keyof typeof DIPLOMAS;
export const DIPLOMA_KINDS = Object.keys(DIPLOMAS) as Diploma[];
/** Wood, bronze, silver, gold. A shorter ladder starts with a better frame, so the last step is always gold. */
export const FRAMES = 4;
export const frameOf = (kind: Diploma, step: number) => FRAMES - DIPLOMAS[kind].length + step;
/** What a company shows next to its name: a few badges and diplomas of the player's choice. */
export type Pin = Award | Diploma;
export const PIN_KINDS: Pin[] = [...DIPLOMA_KINDS, ...AWARD_KINDS];
export const PINS = 3;
export const TOP_BIG = TOP_LOAD * BIG.pay * (1 + AWARD_PRICE * AWARD_KINDS.length) * (1 + BIG.regular * BIG.regularMax) * BIG.haggle * 1.25 * 1.15;

export const ORDERS = { slots: 3, refill: 15 * MIN, unit: { design: 34, code: 30 }, xpPerUnit: 2 };
/**
 * Weekly rating. Leagues go by level: it caps desks and rooms, so it is what a company can earn, while
 * spare money changes nothing. Only the best payments of a day count, or sitting in the game all day wins.
 */
export const LEAGUES = [1, 7, 12, 17];
export const RATED_PER_DAY = 10;

export const CLIENTS = ['cafe', 'university', 'hosting', 'studio', 'fund'] as const;
export type ClientId = (typeof CLIENTS)[number];

export type DecorKind =
  | 'flowers'
  | 'plant'
  | 'tree'
  | 'cooler'
  | 'coffee'
  | 'bookshelf'
  | 'sofa'
  | 'server'
  | 'arcade'
  | 'conference'
  | 'xmas'
  | KitchenKind;

/**
 * Every piece of furniture gives points of one kind. A point is this share of faster rest, of mood that
 * comes back, or of time saved on projects, up to `max`.
 */
export const COMFORTS = ['rest', 'mood', 'work'] as const;
export type Comfort = (typeof COMFORTS)[number];
export const COMFORT: Record<Comfort, { point: number; max: number }> = {
  rest: { point: 0.01, max: 0.6 },
  mood: { point: 0.01, max: 0.6 },
  work: { point: 0.0025, max: 0.15 },
};

/** Footprint is in tiles. Sprites share the kind's name. */
export const DECOR: Record<DecorKind, { cost: number; comfort: number; for?: Comfort; w: number; h: number }> = {
  flowers: { cost: 100, comfort: 1, for: 'mood', w: 1, h: 1 },
  plant: { cost: 250, comfort: 2, for: 'mood', w: 1, h: 1 },
  tree: { cost: 500, comfort: 3, for: 'mood', w: 1, h: 1 },
  cooler: { cost: 800, comfort: 4, for: 'rest', w: 1, h: 1 },
  coffee: { cost: 1_300, comfort: 6, for: 'rest', w: 1, h: 1 },
  bookshelf: { cost: 1_600, comfort: 6, for: 'work', w: 1, h: 1 },
  sofa: { cost: 2_400, comfort: 8, for: 'rest', w: 2, h: 1 },
  server: { cost: 3_000, comfort: 5, for: 'work', w: 1, h: 1 },
  arcade: { cost: 4_500, comfort: 11, for: 'mood', w: 1, h: 1 },
  conference: { cost: 6_000, comfort: 12, for: 'work', w: 2, h: 2 },
  /** A present, see NEW_YEAR. */
  xmas: { cost: 0, comfort: 0, w: 1, h: 1 },
  /** One per building. They come with the first thing bought, see KITCHEN. */
  kitchen0: { cost: 0, comfort: 0, w: 2, h: 1 },
  kitchen1: { cost: 0, comfort: 0, w: 3, h: 1 },
  kitchen2: { cost: 0, comfort: 0, w: 4, h: 1 },
  kitchen3: { cost: 0, comfort: 0, w: 5, h: 1 },
  kitchen4: { cost: 0, comfort: 0, w: 6, h: 1 },
};
/** Looks only: they change nothing in the game. */
export const STYLES = ['loft', 'retro', 'minimal', 'eco', 'neon', 'sea', 'arcade', 'japan', 'penthouse', 'space'] as const;
/** The building that opens each style, an index in HOMES: two more with every move, one at once and one for an achievement. */
export const STYLE_HOME: Record<(typeof STYLES)[number], number> = {
  loft: 0, retro: 0, minimal: 1, eco: 1, neon: 2, sea: 2, arcade: 3, japan: 3, penthouse: 4, space: 4,
};
/** What the second style of a building is given for: a step of a diploma, or seven days in a row. */
export const STYLE_FOR: Partial<Record<(typeof STYLES)[number], { diploma: Diploma; step: number } | 'week'>> = {
  retro: { diploma: 'released', step: 1 },
  eco: 'week',
  sea: { diploma: 'seniors', step: 1 },
  japan: { diploma: 'released', step: 3 },
  space: { diploma: 'big', step: 4 },
};
export type OfficeStyle = (typeof STYLES)[number];
/** Hoodies with the company's own letter. They will be sold; until then nobody new can get them. */
export const OWN_MERCH = ['red', 'black', 'violet', 'yellow', 'green', 'blue'] as const;
/** Grade hoodies cannot be bought: they are given for a week without a missed day. */
export const MERCH = ['grade', ...OWN_MERCH] as const;
export type MerchColor = (typeof MERCH)[number];

/**
 * The bonus for coming every day, until the first full week brings the hoodies. It grows with the
 * company: a share of what it earns in a day, but not less than `min`. A missed day starts the week over. Bonuses do not count in the rating.
 */
export const STREAK = {
  length: 7,
  share: [0.03, 0.04, 0.05, 0.06, 0.07, 0.08, 0.25],
  min: [30, 40, 50, 60, 80, 100, 300],
};

/**
 * Whoever opens the game before `giftTo` gets a tree for the office. It stands until `to` and brings back
 * `mood` points a day to everyone. The night ends at 06:00 UTC, so that no player loses the last day.
 */
export const NEW_YEAR = {
  from: Date.UTC(2026, 11, 24),
  giftTo: Date.UTC(2027, 0, 8, 6),
  to: Date.UTC(2027, 0, 9, 6),
  mood: 3,
};

/** What looks different along the other wall; plants do not. */
const TURNING: DecorKind[] = ['cooler', 'coffee', 'bookshelf', 'sofa', 'server', 'arcade', 'conference'];
export const canTurn = (kind: DecorKind) => isKitchen(kind) || TURNING.includes(kind);
export const sizeOf = (kind: DecorKind, turn?: boolean) => ({ w: DECOR[kind][turn ? 'h' : 'w'], h: DECOR[kind][turn ? 'w' : 'h'] });

export const DECOR_KINDS = Object.keys(DECOR) as DecorKind[];
/** The kitchen does their job now. Whoever has them keeps them. */
const RETIRED: DecorKind[] = ['cooler', 'coffee'];
/** Neither bought nor sold: the kitchen comes with its items, the New Year tree is a present. */
export const isGiven = (kind: DecorKind) => isKitchen(kind) || kind === 'xmas';
export const SHOP_DECOR = DECOR_KINDS.filter((k) => !isGiven(k) && !RETIRED.includes(k));
export const DECOR_REFUND = 0.5;

export type GoalMetric =
  | 'won'
  | 'released'
  | 'collected'
  | 'devs'
  | 'orders'
  | 'desks'
  | 'decor'
  | 'level'
  | 'trained'
  | 'team'
  | 'comfort'
  | 'apps'
  | 'rooms'
  | 'home';

/** Claimed strictly in order; the first ones double as the tutorial. */
export const GOALS: { metric: GoalMetric; target: number; reward: number }[] = [
  { metric: 'won', target: 1, reward: 30 },
  { metric: 'released', target: 1, reward: 40 },
  { metric: 'collected', target: 1, reward: 50 },
  { metric: 'devs', target: 1, reward: 150 },
  { metric: 'released', target: 5, reward: 200 },
  { metric: 'orders', target: 1, reward: 250 },
  { metric: 'desks', target: 4, reward: 200 },
  { metric: 'decor', target: 3, reward: 200 },
  { metric: 'level', target: 4, reward: 300 },
  { metric: 'trained', target: 1, reward: 400 },
  { metric: 'team', target: 6, reward: 600 },
  { metric: 'released', target: 40, reward: 800 },
  { metric: 'comfort', target: 25, reward: 1_000 },
  { metric: 'level', target: 8, reward: 1_500 },
  { metric: 'orders', target: 15, reward: 1_500 },
  { metric: 'apps', target: 1, reward: 2_500 },
  { metric: 'team', target: 12, reward: 3_000 },
  { metric: 'rooms', target: 2, reward: 5_000 },
  { metric: 'comfort', target: 70, reward: 6_000 },
  { metric: 'level', target: 15, reward: 10_000 },
  { metric: 'home', target: 4, reward: 20_000 },
  { metric: 'home', target: 5, reward: 100_000 },
];
