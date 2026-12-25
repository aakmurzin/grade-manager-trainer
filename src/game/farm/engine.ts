import type { DomainId, SkillTier } from '@/game/decisionLog/types';
import { starsFor } from '@/game/farm/barista';
import { rngFloat, rngInt, rngPick, initRngState } from '@/game/engine/rng';
import { DESK_SIZE, deskSpot, officeGrid, teamSlots, type DeskSpot } from '@/game/layout';
import {
  BARISTA,
  FUND,
  BILLS,
  BILL_LEVEL,
  BILL_PAUSE,
  BIG,
  BIG_SIZES,
  CANDIDATES,
  CLIENTS,
  COFFEE,
  DAY,
  DEAL,
  DECOR,
  DECOR_REFUND,
  DESKS_PER_ROOM,
  canTurn,
  sizeOf,
  ENERGY,
  FIX,
  EVENTS,
  EVENT_EVERY,
  EVENT_LEVEL,
  EVENT_WAIT,
  FARM_DOMAINS,
  FIELDS,
  GOALS,
  HIRE_COST,
  HOMES,
  HOUR,
  INVOICE,
  KITCHEN,
  KITCHEN_ITEMS,
  KITCHEN_KINDS,
  NEW_YEAR,
  SHOP_DECOR,
  COMFORT,
  isGiven,
  isKitchen,
  type Comfort,
  AWARDS,
  COOP,
  COOP_SIZES,
  GIFT,
  TREAT,
  TREATS,
  WELCOME,
  FREE_STARS,
  PARTNER,
  SECOND,
  AWARD_KINDS,
  DIPLOMAS,
  DIPLOMA_KINDS,
  PINS,
  PIN_KINDS,
  STYLE_FOR,
  STYLE_HOME,
  frameOf,
  AWARD_PRICE,
  ASKS,
  ASK_KINDS,
  DEMAND,
  demandPrice,
  projectLevel,
  DEMAND_HINT,
  LEADS,
  LEAVE,
  ILL,
  IDLE_WORK,
  LEAD_GEN,
  LUCKY_START,
  MATCH_BUGS_FACTOR,
  MATCH_CLOSE_BONUS,
  MOOD,
  MOVERS,
  ORDERS,
  OWN_FIELD,
  PRODUCT,
  PRODUCT_FIELDS,
  PRODUCT_NEEDS,
  PRODUCT_ROLES,
  PRODUCT_TEAM,
  WISH,
  FITS,
  ODDS,
  MORALE,
  AIM,
  AIM_KINDS,
  type AimKind,
  type Fit,
  type Focus,
  PROJECTS,
  RAISE_MAX,
  RATED_PER_DAY,
  PROJECT_KINDS,
  REPICK_LEVEL,
  ROLE_LEVEL,
  SENIOR_HIRE,
  STREAK,
  ROOM,
  STARS,
  STAR_PRICE,
  START_MONEY,
  SUPPORT,
  SLOW,
  SUPPORT_PAY,
  TAX,
  TIER,
  TOOLS,
  TRAINING,
  TWISTS,
  VARIETY,
  UTILITIES,
  WEEK,
  deskCap,
  deskCost,
  levelReward,
  officeTier,
  xpFor,
  type Award,
  type Diploma,
  type Pin,
  type Bill,
  type ClientId,
  type DecorKind,
  type Effect,
  type EventKind,
  type EventOption,
  type FarmField,
  type FarmRole,
  type Goods,
  type GoalMetric,
  type KitchenItem,
  type MerchColor,
  type Ask,
  type NeedTier,
  type OfficeStyle,
  type ProjectKind,
  type Present,
  type Treat,
  type TwistKind,
  type TwistOption,
} from '@/game/farm/catalog';

/**
 * The farm runs on wall-clock time. Nothing ticks: every job stores when it ends, and `advance`
 * replays whatever ended up to `now` in order. A second online and a night offline take the same
 * path, so closing the game never changes the outcome.
 */

export type Task =
  | { kind: 'deal'; leadId: string; round: number; from: number; to: number }
  | { kind: 'project'; projectId: string; from: number; to: number }
  | { kind: 'training'; from: number; to: number }
  /** Ill, without a computer or, with `rest`, on a day off. */
  | { kind: 'away'; from: number; to: number; rest?: boolean; leave?: 'holiday' | 'sick' };

export interface Person {
  id: string;
  name: string;
  role: FarmRole;
  tier: SkillTier;
  domain: DomainId;
}

export interface Staff extends Person {
  roomId: string;
  desk: number;
  /** Energy at `energyAt`; it refills from that moment while the person is free. */
  energy: number;
  energyAt: number;
  /** Mood at `moodAt`; it comes back all the time. Missing in saves from before it. */
  mood?: number;
  moodAt?: number;
  coffeeAt: number;
  tasks: number;
  task: Task | null;
  /** Extra share of projects the person asked for. */
  raise?: number;
  /** Works on the company's product since then and takes no orders. */
  joinedAt?: number;
  /** Wants the next grade; `readyAt` is when the patience ends. */
  wish?: { readyAt: number; promised?: boolean; warned?: boolean };
  /** Wants a day off from `at`; `ok` once agreed. `gone`: was refused too often and leaves the company. */
  leave?: { at: number; ok?: boolean; moved?: boolean; gone?: boolean };
  /** Refusals in a row, and when the last day off (or the hiring) was. */
  refused?: number;
  offAt?: number;
  /** Rested and quicker until then. */
  freshTo?: number;
  /** Works while ill until then. */
  illTo?: number;
  /** Goes home ill for so many hours once the current task is over. */
  sickFor?: number;
  /** Earned by day, for the last LEAVE.days days. */
  pay?: Record<string, number>;
  /** Paid per day while building the product. */
  wage?: number;
}

export interface Lead {
  id: string;
  kind: ProjectKind;
  domain: DomainId;
  price: number;
  /** A client who liked the last project: the deal closes for sure. */
  back?: boolean;
  /** Found by the Lead Gen: pays more. */
  hot?: boolean;
  /** The client wants people of this tier or above; `ask` says who exactly. */
  need?: NeedTier;
  ask?: Ask;
  /** A stage of the big contract, for a Middle or above. `work` stretches its time. */
  big?: boolean;
  work?: number;
  /** Of a stage: how many ordinary projects it is worth, and the second industry it touches. */
  load?: number;
  also?: DomainId;
  /** The player's half of a contract for two. */
  coop?: boolean;
  /** Came from a friend: does not count in the rating and cannot be passed on. */
  gift?: boolean;
  /** Agreed on in the venture fund. */
  fund?: boolean;
}

/** What the server knows about a contract for two; both sides have agreed to it. */
export type JointTerms = { id: string; partner: string; kind: ProjectKind; domain: FarmField; load: number; dueAt: number };
export interface Joint extends JointTerms {
  /** Of the own half. */
  price: number;
  /** When the own half was released. */
  released?: number;
  /** The own half was not ready in time, and the partner studio took it. */
  lost?: boolean;
}
export type GiftProject = Pick<Lead, 'kind' | 'price' | 'need' | 'ask'> & { domain: FarmField };

export type Bigs = { done: number; great: number; fields: FarmField[] };

export interface Project extends Lead {
  /** ready → doing → done (crew waits for the release tap) */
  status: 'ready' | 'doing' | 'done';
  crew: string[];
  commission: number;
  /** The Sales who has closed it. */
  soldBy?: string;
  bugs: number;
  /** What the client has already taken off the price for the bugs. */
  cut?: number;
  /** Of the venture fund's projects: when it has to be released. */
  dueAt?: number;
  /** `doing` for the second time: the crew is fixing the bugs. */
  fixing?: boolean;
}

export interface Invoice {
  id: string;
  staffId: string;
  kind: ProjectKind;
  /** What the client pays; the team gets the rest. Missing in saves made before support was paid. */
  price?: number;
  amount: number;
  dueAt: number;
  /** A game that took off or failed. */
  luck?: 'hit' | 'flop';
  big?: boolean;
  coop?: boolean;
  gift?: boolean;
}

export type Order = { id: string; client: ClientId; need: Goods; money: number; xp: number };
export type OrderSlot = { order: Order | null; readyAt: number };

export interface DecorItem {
  id: string;
  kind: DecorKind;
  roomId: string;
  gx: number;
  gy: number;
  turn?: boolean;
}

export type News = { won: number; lost: number; done: number; trained: number; leads: number; bills?: number; met?: number; left?: number };

/** Where money comes from and where it goes. */
export const INCOME = ['clients', 'orders', 'product', 'bonus'] as const;
export const COSTS = ['team', 'leave', 'hiring', 'training', 'desks', 'office', 'launch', 'rent', 'utilities', 'food', 'tools', 'tax', 'surprise'] as const;
export type Flow = (typeof INCOME)[number] | (typeof COSTS)[number];
export type Flows = Record<Flow, number>;
/** What bugs cost: finished projects, those with bugs, how many bugs, what clients took off and the crews' time on fixes. */
export interface BugWeek {
  jobs: number;
  dirty: number;
  found: number;
  cut: number;
  time: number;
  /** How much less would be lost on average if the crews were one grade higher, and if they were from the client's industry. */
  trained: number;
  matched: number;
  /** The loss by person, by their share of the risk. Kept for two weeks. */
  by: Record<string, number>;
  /** Where people from the industry were missing: `industry:role`. */
  gaps: Record<string, number>;
}
/** One week of the P&L; weeks without money moving are skipped. */
export type LedgerWeek = Flows & {
  week: number;
  /** For the rating; weeks from before it existed have none of these. Level the week began with. */
  level?: number;
  /** Best payments of each day, summed up, after the team's share. */
  counted?: number;
  /** The payments counted on the latest day. */
  best?: { day: number; paid: number[] };
  /** Missing until a project is finished that week, and in weeks from before bugs were counted. */
  bugs?: BugWeek;
  /** Deals of the week and what the lost ones were worth. */
  deals?: { won: number; lost: number; sum: number };
  /** How long people of each role were at work, all together. */
  busy?: Partial<Record<'sales' | 'designer' | 'dev', number>>;
  /** How long they had nothing to do although they were not tired. */
  idle?: Partial<Record<'sales' | 'designer' | 'dev', number>>;
};

export interface Billing {
  /** When the next bill comes, and up to when `sums` are counted. */
  billAt: number;
  billFrom: number;
  /** Last time the player did something: a day later costs stop adding up. */
  activeAt: number;
  sums: Record<Bill, number>;
  /** Billed but not paid yet. Until it is zero there is no food and no paid software. */
  owed: Record<Bill, number>;
  /** `food` is from before the kitchen: 1 for coffee, 2 for lunch too. `tools` is an index in TOOLS. */
  food: number;
  tools: number;
  /** Paid at least for a day, or one could switch it on just to release a project. */
  foodTo: number;
  toolsTo: number;
  /** 1: the accountant lowers the tax with tricks. Missing in saves from before the tax. */
  tax?: number;
  taxTo?: number;
  /** What the tricks saved lately; half of it is forgotten every day. */
  saved?: number;
  /** Earned since the last bill, and on an average day. */
  earned?: number;
  daily?: number;
}

export interface Surprise {
  id: string;
  kind: EventKind;
  askedAt: number;
  /** An average day's earnings when it happened. */
  unit: number;
  fine?: number;
  staffId?: string;
  invoiceId?: string;
}

export interface BigDeal {
  /** Changes with every question, so a late tap cannot answer the next one. */
  id: string;
  /** Who speaks for the client. */
  who: string;
  client: FarmField;
  /** The second industry; missing in contracts from before crews were picked by the player. */
  also?: FarmField;
  /** An index in BIG_SIZES. */
  size: number;
  /** Who has to be a Middle or above; missing in older contracts: everybody. */
  ask?: Ask;
  status: 'offer' | 'work' | 'twist' | 'done' | 'lost';
  /** Stages behind. */
  stage: number;
  /** Of one stage. */
  price: number;
  work: number;
  mood: number;
  askedAt: number;
  dueAt?: number;
  /** What the client came up with, the latest last. */
  twists: TwistKind[];
  outcome?: 'great' | 'good' | 'poor';
  /** Badges this contract has just brought. */
  awards?: Award[];
}

export interface Product {
  name: string;
  domain: FarmField;
  users: number;
  /** Updates of the two kinds so far. */
  feature: number;
  design: number;
  /** Grows little by little; whole ones count. */
  bugs: number;
  /** Earned but not collected, without the team's share, and that share. */
  bank: number;
  team: number;
  /** When the player last collected. */
  since: number;
  /** What the team does now and how much of it is ready, from 0 to 1. Before `built` it builds the product. */
  focus: Focus;
  done: number;
  built?: boolean;
  /** When the next hour is counted. */
  stepAt: number;
  launchedAt?: number;
  updatedAt: number;
  /** Down until then. */
  downTo?: number;
  /** How good the idea is, from 0 to 1. The player only sees what the test said. */
  luck: number;
  tested?: boolean;
  fit?: Fit;
  /** The player has been told how it took off. */
  told?: boolean;
  /** The player's own forecast, and what the start cost and has brought back so far. */
  bet: Fit;
  spent: number;
  earned: number;
  /** Paid to the team for building it. Missing in products from before it was paid. */
  wages?: number;
}

/** An idea being tested before the start; `good` is what the test says once it is over. */
export interface Idea {
  field: FarmField;
  readyAt: number;
  luck: number;
  good: boolean;
}

/** What the player has decided to do better this week. */
export interface Aim {
  week: number;
  kind: AimKind;
  goal: number;
  reward: number;
}

export interface FarmState {
  v: 1;
  /** Moment the state is replayed up to. */
  now: number;
  rngState: number;
  seq: number;
  /** What the company specializes in. Missing until the player picks; then nothing below applies. */
  field?: FarmField;
  /** The second field and the experience in it. */
  second?: { field: FarmField; fame: number };
  /** The most Seniors from each own field so far, see FREE_STARS. */
  masters?: Partial<Record<FarmField, number>>;
  /** Projects given to the studio next door today. */
  partner?: { day: number; n: number };
  joint?: Joint;
  product?: Product;
  idea?: Idea;
  /** When somebody last asked for a grade. */
  wishAt?: number;
  /** When somebody asks for a day off next. */
  leaveAt?: number;
  aim?: Aim;
  /** Projects given to friends lately, until the server passes them on. `to` is a contract both had. */
  sent?: { id: string; to: string; project: GiftProject }[];
  /** Presents sent today, by company name, and how many were enjoyed today. */
  treats?: { day: number; sent: { to: string; treat: Treat }[]; got: number };
  /** The best shift in the café today, in stars. */
  barista?: { day: number; stars: number };
  /** The day of the last talk in the venture fund, its trust, and the day it opens again after losing all of it. */
  fund?: { day: number; trust: number; back?: number };
  /** The last projects and presents taken from others, so that none comes twice. */
  gifts?: string[];
  /** Projects taken from friends today. */
  given?: { day: number; n: number };
  /** Experience from projects in this field, see STARS. */
  fame?: number;
  /** The free change of mind is used up. */
  repicked?: boolean;
  /** Running costs; missing in saves from before they existed, until the first action. */
  billing?: Billing;
  event?: Surprise;
  /** No surprises before this moment. */
  eventAt?: number;
  /** What a surprise left behind for the next time. */
  eventNext?: EventKind;
  big?: BigDeal;
  /** No big clients before this moment. */
  bigAt?: number;
  /** Contracts that ended great, by client. */
  regulars?: Partial<Record<FarmField, number>>;
  /** Big contracts brought to the end: all, those with great trust, and the industries they covered. */
  bigs?: Bigs;
  /** New projects take longer until then. */
  slowTo?: number;
  /** The building, an index in HOMES. Missing in saves from before buildings: see `homeOf`. */
  home?: number;
  /** The next building being fitted out, or ready and waiting for the move. */
  works?: { home: number; from: number; readyAt: number; ready?: boolean };
  /** On the move: all work is on hold and its times are already put off to after `to`. */
  moving?: { from: number; to: number };
  /** Just moved in: the housewarming window has not been seen yet. */
  newHome?: true;
  /** How the company looks. Whatever is missing keeps the usual look. */
  look?: { style?: OfficeStyle; merch?: MerchColor; sign?: string };
  /** Merch the company owns and may put on. */
  wardrobe?: MerchColor[];
  /** Days in a row: the last one the bonus was taken on (by the player's calendar) and its place in the week. */
  streak?: { day: number; count: number };
  /** What the kitchen has; false while nobody buys supplies for it. */
  kitchen?: Partial<Record<KitchenItem, boolean>>;
  money: number;
  xp: number;
  goods: Goods;
  /** `spots`: where the desks stand once the player has moved one. */
  rooms: { id: string; desks: number; spots?: DeskSpot[] }[];
  staff: Staff[];
  leads: Lead[];
  /** null while the queue is full. */
  nextLeadAt: number | null;
  /** When the Lead Gen sets up the next meeting; missing without one. */
  meetAt?: number;
  projects: Project[];
  invoices: Invoice[];
  candidates: Person[];
  candidatesAt: number;
  orders: OrderSlot[];
  decor: DecorItem[];
  goalsClaimed: number;
  /** Oldest week first. Counted when money moves, so profit always equals the change in `money`. */
  ledger: LedgerWeek[];
  /** `joint`: contracts for two that both finished; `seniors`: people trained to Senior here. Missing in older saves. */
  stats: { won: number; released: number; collected: number; orders: number; trained: number; apps: number; joint?: number; seniors?: number; product?: number };
  /** When each step of a diploma was reached; 0 for what was done before there were diplomas. */
  diplomas?: Partial<Record<Diploma, number[]>>;
  /** Badges and diplomas shown next to the name. Missing until the player picks: then the best ones are. */
  pins?: Pin[];
  /** The latest week whose summary the player has closed. */
  reportSeen?: number;
  /** What happened since the player last looked, and when that was. */
  news: News;
  seenAt: number;
  /** Latest thing worth a toast. */
  note: { id: number; key: string; params: Record<string, string | number> } | null;
}

/** People every company can meet: the first Sales, then who comes as the second Sales, the first Dev and the first QA. */
const FOUNDER = 'Den';
const GUESTS: { role: FarmRole; name: string; after: number }[] = [
  { role: 'sales', name: 'Nastya', after: 1 },
  { role: 'dev', name: 'Igor', after: 0 },
  { role: 'qa', name: 'Alina', after: 0 },
];
const NAMES = ['Alex', 'Denis', 'Ivan', 'Kate', 'Tomas', 'Maria', 'Jakub', 'Olga', 'Petr', 'Nina', 'Sam'];
export const NO_NEWS: News = { won: 0, lost: 0, done: 0, trained: 0, leads: 0, bills: 0, met: 0, left: 0 };
const clamp = (n: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, n));

export const isMaker = (role: FarmRole): role is 'dev' | 'designer' => role === 'dev' || role === 'designer';

/* ---------- Reading the state ---------- */

export function levelOf(s: Pick<FarmState, 'xp'>): number {
  let level = 1;
  while (s.xp >= xpFor(level + 1)) level++;
  return level;
}

/** The rules of the company's own field; null for clients from any other. */
export const ownField = (s: Fielded, x: { domain: DomainId }) =>
  isOwn(s, x.domain) ? FIELDS[x.domain] : null;

/** Reputation in the own field, 1 to 5. */
export function starsOf(s: Fielded, field = s.field): number {
  const earned = STARS.filter((from) => fameOf(s, field) >= from).length;
  // Companies from before the rule keep what they have.
  return s.masters ? Math.min(earned, FREE_STARS + ((field && s.masters[field]) || 0)) : earned;
}
/** What is known of a company's fields, also from the street. */
export type Fielded = Pick<FarmState, 'field' | 'fame' | 'second' | 'masters'>;
export const fieldsOf = (s: Fielded): FarmField[] => [s.field, s.second?.field].filter((f) => !!f) as FarmField[];
const isOwn = (s: Fielded, d: DomainId): d is FarmField => fieldsOf(s).includes(d as FarmField);
export const fameOf = (s: Fielded, field = s.field) => (field && field === s.second?.field ? s.second.fame : s.fame) ?? 0;

/** The second field as others see it. */
export const secondOf = (s: Fielded) => (s.second ? { field: s.second.field, stars: starsOf(s, s.second.field) } : null);

const fromField = (s: FarmState, field: FarmField) => s.staff.filter((p) => p.domain === field && !SUPPORT[p.role]);
const seniorsOf = (s: FarmState, field: FarmField) => fromField(s, field).filter((p) => p.tier === 'senior').length;
/** Whether experience is enough for the next star and only a Senior from the field is missing. */
export const starWaits = (s: FarmState, field: FarmField) => STARS.filter((from) => fameOf(s, field) >= from).length > starsOf(s, field);

/** How ready the team is for a second field; `ready` opens it. */
export function secondReady(s: FarmState, field: FarmField) {
  const people = fromField(s, field).length;
  const senior = seniorsOf(s, field) > 0;
  return { people, senior, ready: canPickSecond(s) && field !== s.field && people >= SECOND.people && senior };
}
export const canPickSecond = (s: FarmState) => !!s.field && !s.second && levelOf(s) >= SECOND.level;

/** The most Seniors each field has ever had: a star once earned does not leave with a person. */
function settleMasters(s: FarmState) {
  if (!s.field) return;
  const before = fieldsOf(s).map((f) => starsOf(s, f));
  s.masters ??= { [s.field]: Math.max(0, starsOf(s) - FREE_STARS) };
  for (const f of fieldsOf(s)) s.masters[f] = Math.max(s.masters[f] ?? 0, Math.min(seniorsOf(s, f), STARS.length - FREE_STARS));
  fieldsOf(s).forEach((f, i) => starsOf(s, f) > before[i]! && note(s, 'star', { stars: starsOf(s, f) }));
}

/** Projects the studio next door still takes today. */
export const partnerLeft = (s: FarmState, now: number) => PARTNER.perDay - (s.partner?.day === dayOf(now) ? s.partner.n : 0);
export const partnerPays = (project: Lead) => Math.round(project.price * PARTNER.share);
export const partnerTakes = (s: FarmState, project: Project, now: number) => project.status === 'ready' && !project.big && !project.coop && !project.gift && !project.fund && partnerLeft(s, now) > 0;

export const canPickField = (s: FarmState) => !s.field || (!s.repicked && levelOf(s) < REPICK_LEVEL);

export const debtOf = (s: FarmState) => (s.billing ? BILLS.reduce((n, k) => n + (s.billing!.owed[k] ?? 0), 0) : 0);

/** Companies from before the kitchen keep the coffee; those with lunches get what their building can hold. */
export function kitchenOf(s: FarmState): NonNullable<FarmState['kitchen']> {
  if (s.kitchen) return s.kitchen;
  const food = s.billing?.food ?? 0;
  if (!food) return {};
  if (food === 1) return { coffee: true };
  const home = homeOf(s);
  if (home >= KITCHEN.lunch.home) return { coffee: true, lunch: true };
  return { coffee: true, cookies: true, ...(home >= KITCHEN.fruit.home && { fruit: true }) };
}

/** What supplies for one thing in the kitchen cost a day. */
export const supplyCost = (s: FarmState, k: KitchenItem) =>
  s.staff.length * KITCHEN[k].cost[officeTier(levelOf(s)) - 1]!;

/** The food and software people really get: none while the company is in debt. */
export function perksOf(s: FarmState) {
  const on = !!s.billing && !debtOf(s);
  const kitchen = on ? kitchenOf(s) : {};
  const all = (key: 'mood' | 'rest' | 'price') =>
    KITCHEN_ITEMS.reduce((n, k) => n + (kitchen[k] ? KITCHEN[k][key] : 0), 0);
  return { food: { mood: all('mood'), rest: all('rest'), price: all('price') }, tools: TOOLS[on ? s.billing!.tools : 0]! };
}

/** Older companies get the building that fits what they already have and how their office looks. */
export const homeOf = (s: FarmState) =>
  s.home ??
  Math.max(
    s.rooms.length > 2 ? 3 : s.rooms.length > 1 ? 2 : s.rooms[0]!.desks > HOMES[0]!.desks ? 1 : 0,
    officeTier(levelOf(s)) - 1,
  );

/** The next building; null in the last one. */
export function homeOffer(s: FarmState) {
  const home = homeOf(s) + 1;
  const next = HOMES[home];
  return next ? { ...next, home, needLevel: levelOf(s) < next.level ? next.level : null } : null;
}
export const moveMs = (home: number, movers: boolean) => HOMES[home]!.move * (movers ? MOVERS : 1);

/** Time as work sees it: on the move everything stands still. */
export const workClock = (s: FarmState, now: number) => s.moving?.to ?? now;

/** Until when a paid option cannot be given up. */
export type Perk = 'food' | 'tools' | 'tax';
export const perkLock = (s: FarmState, perk: Perk) => s.billing?.[`${perk}To`] ?? 0;

/** The best accountant's tier. */
const accountantOf = (s: FarmState) =>
  (['senior', 'middle', 'junior'] as const).find((t) => s.staff.some((p) => p.role === 'accountant' && p.tier === t));

/** Share of earnings that goes to tax, and the chance of an inspection each time something may happen. */
export function taxOf(s: FarmState) {
  const by = accountantOf(s);
  const full = levelOf(s) >= BILL_LEVEL.tax ? TAX[by ?? 'alone'].rate : 0;
  const trick = !!by && s.billing?.tax === 1;
  return { full, trick, rate: trick ? full * (1 - TAX.trick) : full, audit: full ? TAX[by ?? 'alone'].audit : 0 };
}

/** What a day costs right now. The tax is not here: it depends on earnings. */
export function dailyCosts(s: FarmState): Record<Bill, number> {
  const level = levelOf(s);
  const i = officeTier(level) - 1;
  const { tools } = perksOf(s);
  const kitchen = debtOf(s) ? {} : kitchenOf(s);
  const from = (k: Bill, cost: number) => (level >= BILL_LEVEL[k] ? cost : 0);
  return {
    rent: from('rent', s.rooms.length * HOMES[homeOf(s)]!.rent + (s.works ? HOMES[s.works.home]!.rent : 0)),
    utilities: from('utilities', deskCount(s) * UTILITIES[i]!),
    food: from('food', KITCHEN_ITEMS.reduce((n, k) => n + (kitchen[k] ? supplyCost(s, k) : 0), 0)),
    tools: from('tools', s.staff.filter((p) => isMaker(p.role)).length * tools.cost[i]!),
    tax: 0,
  };
}

const NO_BILLS: Record<Bill, number> = { rent: 0, utilities: 0, food: 0, tools: 0, tax: 0 };

/** The bill so far, the part of the day that has already passed included. */
export function nextBill(s: FarmState, now: number): Record<Bill, number> {
  const b = s.billing;
  if (!b) return NO_BILLS;
  const days = Math.max(0, Math.min(now, b.activeAt + BILL_PAUSE) - b.billFrom) / DAY;
  const daily = dailyCosts(s);
  return Object.fromEntries(BILLS.map((k) => [k, (b.sums[k] ?? 0) + daily[k] * days])) as Record<Bill, number>;
}

/** What furniture of one kind adds, as a share. */
export function comfortBonus(s: FarmState, kind: Comfort) {
  const points = s.decor.reduce((n, d) => n + (DECOR[d.kind].for === kind ? DECOR[d.kind].comfort : 0), 0);
  return Math.min(COMFORT[kind].max, points * COMFORT[kind].point);
}
export const comfortOf = (s: FarmState) => s.decor.reduce((n, d) => n + DECOR[d.kind].comfort, 0);
export const deskCount = (s: FarmState) => s.rooms.reduce((n, r) => n + r.desks, 0);

const strongest = (list: Staff[], role: FarmRole) => Math.max(0, ...list.filter((p) => p.role === role).map((p) => SUPPORT[role]?.[p.tier] ?? 0));
/** Who works on orders. The product's team is not there for them. */
const onOrders = (s: FarmState) => s.staff.filter((p) => !p.joinedAt);
export const supportOf = (s: FarmState, role: FarmRole): number => strongest(onOrders(s), role);

export const energyRate = (s: FarmState) =>
  ENERGY.perHour * (1 + comfortBonus(s, 'rest') + supportOf(s, 'hr') + perksOf(s).food.rest);

export const energyOf = (s: FarmState, p: Staff, now: number) =>
  clamp(p.energy + (Math.max(0, now - p.energyAt) / HOUR) * energyRate(s), 0, 100);

/** Somebody at work gets it too: the energy stays with them for after the task. Only those out of the office do not. */
export const canCoffee = (s: FarmState, p: Staff, now: number) =>
  p.task?.kind !== 'away' && now >= p.coffeeAt && energyOf(s, p, now) < 100 && s.money >= COFFEE.cost;

export const isTired = (s: FarmState, p: Staff, now: number) => energyOf(s, p, now) < ENERGY.tiredBelow;

const treeOf = (s: FarmState) => s.decor.find((d) => d.kind === 'xmas');
/** The New Year present is waiting. On the move there is nowhere to put it. */
export const treeWaits = (s: FarmState, now: number) =>
  now >= NEW_YEAR.from && now < NEW_YEAR.giftTo && !s.moving && !treeOf(s);

/** Mood that comes back in a day. */
export const moodRate = (s: FarmState) =>
  MOOD.day * (1 + supportOf(s, 'hr') / 2 + comfortBonus(s, 'mood')) + perksOf(s).food.mood + (treeOf(s) ? NEW_YEAR.mood : 0);

export const moodOf = (s: FarmState, p: Staff, now: number) =>
  clamp((p.mood ?? MOOD.start) + (Math.max(0, now - (p.moodAt ?? now)) / DAY) * moodRate(s), 0, 100);

export const isBurnt = (s: FarmState, p: Staff, now: number) => moodOf(s, p, now) < MOOD.burnt;

export const canRest = (s: FarmState, p: Staff, now: number) => moodOf(s, p, now) < MOOD.restBelow && isIdle(s, p);

export const isIll = (p: Staff) => p.illTo != null;

const moodFactor = (mood: number) => (mood < MOOD.burnt ? MOOD.slow : mood >= MOOD.happy ? MOOD.quick : 1);

export const leadCap = (s: FarmState) =>
  Math.round(Math.min(LEADS.max, Math.floor(LEADS.base + (levelOf(s) - 1) * LEADS.perLevel)) * fieldWide(s, 'queue'));

/** The finished project this person is waiting with. */
export const heldBy = (s: FarmState, id: string) =>
  s.projects.find((p) => p.status === 'done' && p.crew.includes(id));
export const dealOf = (s: FarmState, leadId: string) =>
  s.staff.find((p) => p.task?.kind === 'deal' && p.task.leadId === leadId);
/** Not in the middle of a task. The product's team can still learn or take a day off. */
export const isIdle = (s: FarmState, p: Staff) => !p.task && !heldBy(s, p.id);
/** Can take an order. */
export const isFree = (s: FarmState, p: Staff) => isIdle(s, p) && !p.joinedAt;

const timeFactor = (s: FarmState, p: Staff, now: number) =>
  TIER[p.tier].time * (isTired(s, p, now) ? ENERGY.tiredTime : 1) * moodFactor(moodOf(s, p, now)) * ((p.freshTo ?? 0) > now ? LEAVE.fresh.time : 1) * (isIll(p) ? ILL.time : 1);

export const closeChance = (s: FarmState, p: Person, lead: Lead) =>
  s.stats.won < LUCKY_START || lead.back
    ? 1
    : Math.min(
        1,
        TIER[p.tier].close + (p.domain === lead.domain ? MATCH_CLOSE_BONUS : 0) + (ownField(s, lead)?.close ?? 0),
      );

export const dealMs = (s: FarmState, p: Staff, lead: Lead, now: number) =>
  Math.round(clamp(PROJECTS[lead.kind].ms * DEAL.share, DEAL.min, DEAL.max) * timeFactor(s, p, now));

const TIERS: SkillTier[] = ['junior', 'middle', 'senior'];
const reaches = (tier: SkillTier, need: SkillTier) => TIERS.indexOf(tier) >= TIERS.indexOf(need);

/** One place in a crew. Without a role: one of those already in it has to be this good. */
export type Need = { role?: FarmRole; tier: SkillTier };
type Asked = Pick<Lead, 'kind' | 'need' | 'ask' | 'big'>;
/** Projects from before clients could ask for different things: a developer, and everybody in a big contract. */
const askOf = ({ need, ask, big }: Omit<Asked, 'kind'>) =>
  big ? { tier: 'middle' as const, ask: ask ?? 'all' } : need && { tier: need, ask: ask ?? 'dev' };

/** Whom a project takes, the most demanding places first. */
export function needsOf(project: Asked): Need[] {
  const { tier = 'junior', ask } = askOf(project) || {};
  let one = ask === 'dev' || ask === 'designer';
  const needs: Need[] = PROJECTS[project.kind].crew.map((role) => {
    const strong = ask === 'all' || (one && role === ask);
    if (strong && ask !== 'all') one = false;
    return { role, tier: strong ? tier : 'junior' };
  });
  const sorted = [...needs.filter((n) => n.tier !== 'junior'), ...needs.filter((n) => n.tier === 'junior')];
  return ask === 'any' ? [...sorted, { tier }] : sorted;
}

/** The places nobody in the list can take. */
export function lacking(project: Asked, list: Person[]): Need[] {
  const roles: FarmRole[] = PROJECTS[project.kind].crew;
  const pool = [...list].sort((a, b) => TIERS.indexOf(a.tier) - TIERS.indexOf(b.tier));
  return needsOf(project).filter(({ role, tier }) => {
    if (!role) return !list.some((p) => roles.includes(p.role) && reaches(p.tier, tier));
    const i = pool.findIndex((p) => p.role === role && reaches(p.tier, tier));
    if (i >= 0) pool.splice(i, 1);
    return i < 0;
  });
}

/** Whether this person is one of those a demanding client asks for. */
function asked(p: Person, project: Asked): boolean {
  const a = askOf(project);
  return !!a && reaches(p.tier, a.tier) && PROJECTS[project.kind].crew.some((r) => r === p.role) && (a.ask === 'any' || a.ask === 'all' || a.ask === p.role);
}

/** Experienced people this client wants and the team does not have, busy or not. */
export const growFor = (s: FarmState, lead: Asked): Need[] => lacking(lead, onOrders(s)).filter((n) => n.tier !== 'junior');
export const canTake = (s: FarmState, lead: Asked) => !growFor(s, lead).length;

/** Free Sales for a lead, best first: likely to close, then rested. */
export function salesFor(s: FarmState, lead: Lead, now: number): Staff[] {
  if (!canTake(s, lead)) return [];
  return s.staff
    .filter((p) => p.role === 'sales' && isFree(s, p))
    .sort((a, b) => closeChance(s, b, lead) - closeChance(s, a, lead) || energyOf(s, b, now) - energyOf(s, a, now));
}

/**
 * Free people a waiting stage of the big contract needs. They take nothing else, or a crew would never
 * come together. When the company has too few of them, nobody waits.
 */
export function savedForBig(s: FarmState, now: number): Staff[] {
  if (!s.big || bigTeam(s, s.big).missing.length) return [];
  const saved: Staff[] = [];
  for (const p of s.projects) {
    if (p.big && p.status === 'ready') saved.push(...crewFor(s, p, now, saved).crew);
  }
  return saved;
}

/** Best free crew for a project; `missing` lists roles nobody can fill right now. */
/** What the company keeps from an hour of this person's work here: speed, bugs, what clients add for the tier and the share paid. */
function worth(s: FarmState, project: Lead, p: Staff, now: number): number {
  const loss = bugChance(s, project, [p]) * 2 * (FIX.cut + (ownField(s, project)?.fine ?? 0) + FIX.share);
  return ((1 + TIER[p.tier].rate) * (1 - payShare(p)) * (1 - loss)) / timeFactor(s, p, now);
}

export function crewFor(s: FarmState, project: Lead, now: number, taken?: Staff[]): { crew: Staff[]; missing: Need[] } {
  const saved = taken ?? (project.big ? [] : savedForBig(s, now));
  // While a demanding client waits, those who can take that project go to the others last.
  const waits = project.need ? [] : s.projects.filter((p) => p.need && p.status === 'ready');
  const wanted = (p: Staff) => Number(waits.some((w) => asked(p, w)));
  const free = s.staff
    .filter((p) => isMaker(p.role) && isFree(s, p) && !saved.includes(p))
    .sort(
      (a, b) =>
        wanted(a) - wanted(b) ||
        (project.load ? 0 : worth(s, project, b, now) - worth(s, project, a, now)) ||
        Number(b.domain === project.domain) - Number(a.domain === project.domain) ||
        timeFactor(s, a, now) - timeFactor(s, b, now) ||
        energyOf(s, b, now) - energyOf(s, a, now),
    );
  const crew: Staff[] = [];
  const missing: Need[] = [];
  for (const need of needsOf(project)) {
    const rest = free.filter((f) => !crew.includes(f) && reaches(f.tier, need.tier));
    if (need.role) {
      const p = rest.find((f) => f.role === need.role);
      if (p) crew.push(p);
      else missing.push(need);
    } else if (!crew.some((c) => reaches(c.tier, need.tier))) {
      // Any one will do, so somebody good enough takes the place of a colleague with the same role.
      const p = rest.find((f) => crew.some((c) => c.role === f.role));
      if (p) crew[crew.findIndex((c) => c.role === p.role)] = p;
      else missing.push(need);
    }
  }
  return { crew, missing };
}

const mean = (list: number[]) => list.reduce((a, b) => a + b, 0) / Math.max(1, list.length);

/** Design and code the team keeps after a project. */
export const givesOf = ({ kind, load = 1 }: Lead) => ({
  design: PROJECTS[kind].gives.design * load,
  code: PROJECTS[kind].gives.code * load,
});

/** Industries of a stage nobody in the crew comes from. */
export const gapsOf = (project: Lead, crew: Person[]) =>
  project.also ? [project.domain, project.also].filter((d) => !crew.some((p) => p.domain === d)) : [];

/** Ordinary work goes at the pace of the average person; in a big stage every pair of hands shortens it. */
function paceOf(s: FarmState, project: Lead, crew: Staff[], now: number): number {
  const factors = crew.map((p) => timeFactor(s, p, now));
  if (!project.load) return mean(factors);
  const least = PROJECTS[project.kind].crew.length;
  const hands = factors.reduce((n, f) => n + 1 / f, 0);
  return (
    ((project.load * least) / Math.max(hands, 0.01)) *
    (1 + BIG.crowd * Math.max(0, crew.length - least)) *
    (1 + BIG.gap * gapsOf(project, crew).length)
  );
}

/** Who the player wants on a stage. `missing`: places nobody of them can take; null: these people cannot go. */
export function stageCrew(s: FarmState, project: Lead, ids: string[]): { crew: Staff[]; missing: Need[] } | null {
  const crew = s.staff.filter((p) => ids.includes(p.id));
  if (crew.length !== ids.length || crew.length > BIG.crew || crew.some((p) => !isMaker(p.role) || !isFree(s, p))) return null;
  return { crew, missing: lacking(project, crew) };
}

/** Free makers the player can send to an ordinary project, the default crew first. */
export function makersFor(s: FarmState, project: Lead, now: number): Staff[] {
  const saved = savedForBig(s, now);
  const { crew } = crewFor(s, project, now);
  const roles: FarmRole[] = PROJECTS[project.kind].crew;
  const rest = s.staff.filter((p) => roles.includes(p.role) && isFree(s, p) && !saved.includes(p) && !crew.includes(p));
  return [...crew, ...rest];
}

/** The player's own choice for an ordinary project: exactly the roles it needs. */
export function handPicked(s: FarmState, project: Lead, ids: string[], now: number): { crew: Staff[]; missing: Need[] } | null {
  const crew = makersFor(s, project, now).filter((p) => ids.includes(p.id));
  const need = PROJECTS[project.kind].crew;
  if (crew.length !== ids.length || crew.length !== need.length) return null;
  if (need.some((r) => crew.filter((p) => p.role === r).length !== need.filter((x) => x === r).length)) return null;
  return { crew, missing: lacking(project, crew) };
}

const atHome = (project: Lead, p: Person) => p.domain === project.domain || p.domain === project.also;
const riskOf = (tier: SkillTier, home: boolean) => TIER[tier].bugs * (home ? MATCH_BUGS_FACTOR : 1);

/** The usual chance of bugs in the main industry with everybody's grade as it is, without and with paid software. */
export function softwareRisk(s: FarmState): { from: number; to: number } {
  const makers = s.staff.filter((p) => isMaker(p.role));
  const own = s.field && ownField(s, { domain: s.field });
  const from = Math.min(1, mean(makers.map((p) => riskOf(p.tier, p.domain === s.field))) * ((own && own.bugs) ?? 1) * (1 - supportOf(s, 'qa')));
  return { from, to: from * TOOLS[1]!.bugs };
}

/** The chance that the client finds bugs after this crew. */
export function bugChance(s: FarmState, project: Lead, crew: Staff[]): number {
  if (s.stats.released < LUCKY_START) return 0;
  const risk = mean(crew.map((x) => riskOf(x.tier, atHome(project, x)) * (isIll(x) ? ILL.bugs : 1)));
  return Math.min(1, risk * (ownField(s, project)?.bugs ?? 1) * perksOf(s).tools.bugs * (1 - supportOf(s, 'qa')));
}

export const projectMs = (s: FarmState, project: Lead, crew: Staff[], now: number) =>
  Math.round(
    PROJECTS[project.kind].ms *
      (ownField(s, project)?.time ?? 1) *
      paceOf(s, project, crew, now) *
      (1 - supportOf(s, 'team_lead')) *
      (1 - comfortBonus(s, 'work')) *
      (project.work ?? 1) *
      ((s.slowTo ?? 0) > now ? SLOW : 1),
  );

/** Seniors also fix faster. */
export const fixMs = (s: FarmState, project: Project, crew: Staff[], now: number) =>
  Math.max(FIX.min, Math.round(projectMs(s, project, crew, now) * FIX.share * project.bugs));

/** Share of a project this person is paid. In a bigger crew the makers split theirs. */
export const payShare = (p: Person & { raise?: number }) =>
  (SUPPORT[p.role] ? SUPPORT_PAY[p.tier] : p.role === 'sales' ? TIER[p.tier].commission : TIER[p.tier].share) + (p.raise ?? 0);

/** Nobody is paid by the hour: everyone lives off finished projects, and days off go by what those have brought, see `dailyPay`. */
export function payoutOf(s: FarmState, project: Project): { price: number; amount: number } {
  const crew = s.staff.filter((p) => project.crew.includes(p.id));
  const support = onOrders(s).filter((p) => SUPPORT[p.role]).reduce((n, p) => n + payShare(p), 0);
  const share = mean(crew.map(payShare)) + project.commission + support;
  const { food, tools } = perksOf(s);
  const price = project.price * (1 + mean(crew.map((p) => TIER[p.tier].rate))) * (1 + supportOf(s, 'marketer')) * (1 + food.price + tools.price);
  return { price: Math.round(price), amount: Math.round(price * (1 - share)) };
}

/** Writes down what somebody has earned today; only the days that count stay. */
function credit(s: FarmState, p: Staff, amount: number) {
  if (amount <= 0) return;
  const today = dayOf(s.now);
  const pay: Record<string, number> = {};
  for (const [day, n] of Object.entries(p.pay ?? {})) if (Number(day) > today - LEAVE.days) pay[day] = n;
  pay[today] = round((pay[today] ?? 0) + amount, 100);
  p.pay = pay;
}
/** The same shares as in `payoutOf`, by person. */
function creditProject(s: FarmState, project: Project, price: number) {
  const crew = s.staff.filter((p) => project.crew.includes(p.id));
  for (const p of crew) credit(s, p, (price * payShare(p)) / crew.length);
  for (const p of onOrders(s)) if (SUPPORT[p.role]) credit(s, p, price * payShare(p));
  const seller = s.staff.find((p) => p.id === project.soldBy);
  if (seller) credit(s, seller, price * project.commission);
}
/** What the person has earned on an average day of the last week. */
export function averagePay(p: Staff, now: number): number {
  const today = dayOf(now);
  const all = Object.entries(p.pay ?? {}).reduce((n, [day, sum]) => n + (Number(day) > today - LEAVE.days ? sum : 0), 0);
  return Math.round(all / LEAVE.days);
}
const dailyPay = (p: Staff, now: number) => Math.max(averagePay(p, now), p.wage ?? 0);
/** What `ms` off cost the company. */
export const leaveCost = (p: Staff, now: number, ms: number = LEAVE.time, part: number = LEAVE.paid) => Math.round((dailyPay(p, now) * part * ms) / DAY);

export const hireCost = (s: FarmState, p: Person) =>
  Math.round(HIRE_COST[p.role] * TIER[p.tier].hire * (p.tier === 'senior' && !SUPPORT[p.role] ? SENIOR_HIRE : 1) * (1 - supportOf(s, 'recruiter')));

export const candidateRefreshCost = (s: FarmState) => CANDIDATES.refreshCost * levelOf(s);

export function trainingFor(p: Staff) {
  const step = TRAINING[p.tier];
  // Support roles never take projects, so they learn without practice.
  return step ? { ...step, ready: p.tasks >= step.tasks || !!SUPPORT[p.role] } : null;
}

export function freeDesk(s: FarmState): { roomId: string; desk: number } | null {
  for (const room of s.rooms) {
    for (let desk = 0; desk < room.desks; desk++) {
      if (!s.staff.some((p) => p.roomId === room.id && p.desk === desk)) return { roomId: room.id, desk };
    }
  }
  return null;
}

/** The company always keeps one Sales and one maker, or it could never earn again. */
export function isLast(s: FarmState, p: Staff): boolean {
  const last = (same: (r: FarmRole) => boolean) =>
    same(p.role) && s.staff.filter((x) => same(x.role)).length < 2;
  return last((r) => r === 'sales') || last(isMaker);
}
export const canLetGo = (s: FarmState, p: Staff) => isFree(s, p) && !isLast(s, p);

/** Why the next desk or room cannot be bought; null when it can. */
export function deskOffer(s: FarmState) {
  const owned = deskCount(s);
  const cost = deskCost(owned);
  const cap = deskCap(levelOf(s));
  const full = s.rooms.every((r) => r.desks >= HOMES[homeOf(s)]!.desks);
  return { cost, needLevel: owned >= cap ? owned - 2 : null, full };
}
export function roomOffer(s: FarmState) {
  const n = s.rooms.length;
  if (n >= HOMES[homeOf(s)]!.rooms) return null;
  return { cost: ROOM.cost[n]!, needLevel: levelOf(s) < ROOM.level[n]! ? ROOM.level[n]! : null };
}

type Area = { gx: number; gy: number; w: number; h: number };
const overlap = (a: Area, b: Area) => a.gx < b.gx + b.w && b.gx < a.gx + a.w && a.gy < b.gy + b.h && b.gy < a.gy + a.h;
const decorArea = (d: Pick<DecorItem, 'kind' | 'gx' | 'gy' | 'turn'>): Area => ({ gx: d.gx, gy: d.gy, ...sizeOf(d.kind, d.turn) });
const deskArea = ({ gx, gy }: DeskSpot): Area => ({ gx, gy, w: DESK_SIZE, h: DESK_SIZE });
type Room = FarmState['rooms'][number];

export const deskSpots = (room: Room): DeskSpot[] => Array.from({ length: room.desks }, (_, i) => room.spots?.[i] ?? deskSpot(i));

/** What stands in a room, without the thing in the player's hands. */
const standing = (s: FarmState, room: Room, skip: { decor?: string; desk?: number } = {}): Area[] => [
  ...s.decor.filter((d) => d.roomId === room.id && d.id !== skip.decor).map(decorArea),
  ...deskSpots(room).filter((_, i) => i !== skip.desk).map(deskArea),
];

export function isFloorFree(s: FarmState, roomId: string, gx: number, gy: number): boolean {
  const room = s.rooms.find((r) => r.id === roomId);
  return !!room && !standing(s, room).some((o) => overlap(o, { gx, gy, w: 1, h: 1 }));
}

/** Places for the desks the room can still get, or null when they do not all fit. */
function freeSpots(s: FarmState, room: Room, taken: Area[]): DeskSpot[] | null {
  const grid = officeGrid(homeOf(s), room.desks);
  const left = HOMES[homeOf(s)]!.desks - room.desks;
  const busy = new Set(taken.flatMap((a) => Array.from({ length: a.w * a.h }, (_, i) => (a.gy + Math.floor(i / a.w)) * grid + a.gx + (i % a.w))));
  const spots: DeskSpot[] = [];
  const take = ({ gx, gy }: DeskSpot) => {
    const tiles = [gy * grid + gx, gy * grid + gx + 1, (gy + 1) * grid + gx, (gy + 1) * grid + gx + 1];
    if (gx + DESK_SIZE > grid || gy + DESK_SIZE > grid || tiles.some((x) => busy.has(x))) return;
    for (const x of tiles) busy.add(x);
    spots.push({ gx, gy });
  };
  for (let i = 0; i < DESKS_PER_ROOM && spots.length < left; i++) take(deskSpot(i));
  for (let gy = 0; gy < grid && spots.length < left; gy++) for (let gx = 0; gx < grid && spots.length < left; gx++) take({ gx, gy });
  return spots.length < left ? null : spots;
}
/** Where the next desks of a room will stand. */
export const nextSpots = (s: FarmState, room: Room) => freeSpots(s, room, standing(s, room)) ?? [];

function fits(s: FarmState, room: Room, area: Area, skip?: { decor?: string; desk?: number }): boolean {
  const { gx, gy, w, h } = area;
  const grid = officeGrid(homeOf(s), room.desks);
  if (gx < 0 || gy < 0 || gx + w > grid || gy + h > grid) return false;
  const others = standing(s, room, skip);
  if (others.some((o) => overlap(o, area))) return false;
  const zone = teamZone(s);
  if (zone?.roomId === room.id && zone.seats.some((d) => overlap(deskArea({ gx: d.gx, gy: d.gy - 1 }), area))) return false;
  // Whatever stands here, the desks that are not bought yet still need a place.
  return !!freeSpots(s, room, [...others, area]);
}

/**
 * Where the product team sits: the first room with space for all of it, or else the one with the most.
 * Furniture stays where the player put it, so some of the team may have to keep their old desks.
 */
export function teamZone(s: FarmState): { roomId: string; seats: { id: string; gx: number; gy: number }[] } | null {
  const team = s.product ? teamOf(s) : [];
  if (!team.length) return null;
  const rooms = s.rooms.map((r) => {
    const here = standing(s, r);
    // A desk with the chair behind it.
    const slots = teamSlots(officeGrid(homeOf(s), r.desks)).filter(({ gx, gy }) => !here.some((d) => overlap(d, deskArea({ gx, gy: gy - 1 }))));
    return { roomId: r.id, slots };
  });
  const most = Math.max(...rooms.map((r) => r.slots.length));
  const { roomId, slots } = rooms.find((r) => r.slots.length >= Math.min(team.length, most))!;
  return slots.length ? { roomId, seats: slots.slice(0, team.length).map((at, i) => ({ id: team[i]!.id, ...at })) } : null;
}

export function canPlaceDecor(s: FarmState, kind: DecorKind, roomId: string, gx: number, gy: number, ignoreId?: string, turn?: boolean): boolean {
  const room = s.rooms.find((r) => r.id === roomId);
  return !!room && fits(s, room, decorArea({ kind, gx, gy, turn }), { decor: ignoreId });
}
export function canPlaceDesk(s: FarmState, roomId: string, desk: number, gx: number, gy: number): boolean {
  const room = s.rooms.find((r) => r.id === roomId);
  return !!room && desk < room.desks && fits(s, room, deskArea({ gx, gy }), { desk });
}
export const decorRefund = (kind: DecorKind) => Math.round(DECOR[kind].cost * DECOR_REFUND);

function goalValue(s: FarmState, metric: GoalMetric): number {
  switch (metric) {
    case 'won':
    case 'released':
    case 'collected':
    case 'orders':
    case 'trained':
    case 'apps':
      return s.stats[metric];
    case 'devs':
      return s.staff.filter((p) => p.role === 'dev').length;
    case 'desks':
      return deskCount(s);
    case 'decor':
      // The present is not a purchase, and it goes away.
      return s.decor.filter((d) => d.kind !== 'xmas').length;
    case 'level':
      return levelOf(s);
    case 'team':
      return s.staff.length;
    case 'comfort':
      return comfortOf(s);
    case 'rooms':
      return s.rooms.length;
    case 'home':
      return homeOf(s) + 1;
  }
}
export function currentGoal(s: FarmState) {
  const goal = GOALS[s.goalsClaimed];
  if (!goal) return null;
  const value = Math.min(goal.target, goalValue(s, goal.metric));
  return { ...goal, value, done: value >= goal.target };
}

/* ---------- P&L ---------- */

const NO_FLOWS: Flows = { clients: 0, orders: 0, product: 0, bonus: 0, team: 0, hiring: 0, training: 0, desks: 0, office: 0, launch: 0, surprise: 0, leave: 0, ...NO_BILLS };
const FIRST_MONDAY = 4 * 24 * HOUR;

/** Weeks start on Monday, UTC, so they are the same for every player. */
export const weekOf = (at: number) => Math.floor((at - FIRST_MONDAY) / WEEK);
export const weekStart = (week: number) => FIRST_MONDAY + week * WEEK;

const sum = (f: Flows, keys: readonly Flow[]) => keys.reduce((n, k) => n + (f[k] ?? 0), 0);

export function profitOf(f: Flows) {
  const income = sum(f, INCOME);
  const costs = sum(f, COSTS);
  return { income, costs, profit: income - costs };
}

/** The same numbers the way Grade shows them. Buying desks, rooms and furniture is an investment, not a running cost. */
export const DIRECT = ['team', 'leave'] as const;
export const OVERHEADS = ['hiring', 'training', 'rent', 'utilities', 'food', 'tools', 'surprise'] as const;
export function reportOf(f: Flows) {
  const { income, profit } = profitOf(f);
  const direct = sum(f, DIRECT);
  const overheads = sum(f, OVERHEADS);
  const gross = income - direct;
  return {
    income,
    direct,
    gross,
    overheads,
    running: direct + overheads,
    ebitda: gross - overheads,
    invested: (f.desks ?? 0) + (f.office ?? 0) + (f.launch ?? 0),
    tax: f.tax ?? 0,
    profit,
  };
}

export function totalFlows(ledger: LedgerWeek[]): Flows {
  const total = { ...NO_FLOWS };
  for (const w of ledger) for (const k of [...INCOME, ...COSTS]) total[k] += w[k] ?? 0;
  return total;
}

/** The last `count` weeks up to now, idle ones included, but none from before the first entry. */
export function recentWeeks(s: FarmState, now: number, count: number): LedgerWeek[] {
  const last = weekOf(now);
  const first = Math.max(last - count + 1, Math.min(last, s.ledger[0]?.week ?? last));
  return Array.from({ length: last - first + 1 }, (_, i) => {
    const week = first + i;
    // Weeks written before a new kind of income or cost do not have it.
    return { ...NO_FLOWS, week, ...s.ledger.find((w) => w.week === week) };
  });
}

const dayOf = (at: number) => Math.floor(at / (24 * HOUR));

function thisWeek(s: FarmState): LedgerWeek {
  const week = weekOf(s.now);
  const last = s.ledger.at(-1);
  if (last?.week === week) return last;
  const entry: LedgerWeek = { ...NO_FLOWS, week, level: levelOf(s), counted: 0 };
  s.ledger.push(entry);
  return entry;
}

function bugWeek(s: FarmState): BugWeek {
  const week = thisWeek(s);
  if (!week.bugs) {
    week.bugs = { jobs: 0, dirty: 0, found: 0, cut: 0, time: 0, trained: 0, matched: 0, by: {}, gaps: {} };
    // Names matter only while the week is fresh; the save must not grow for ever.
    for (const w of s.ledger) if (w.bugs && w.week < week.week - 1) w.bugs.by = {};
  }
  return week.bugs;
}

/** Writes down what the bugs of a project cost and what would have made them less likely. */
function countBugs(s: FarmState, project: Project, crew: Staff[]) {
  const w = bugWeek(s);
  w.dirty += 1;
  w.found += project.bugs;
  const cut = project.cut ?? 0;
  w.cut += cut;
  const risks = crew.map((p) => riskOf(p.tier, atHome(project, p)));
  const total = risks.reduce((n, r) => n + r, 0);
  crew.forEach((p, i) => {
    const home = atHome(project, p);
    const part = (risk: number) => Math.round((cut * risk) / total);
    w.by[p.id] = (w.by[p.id] ?? 0) + part(risks[i]!);
    w.trained += part(risks[i]! - riskOf(TRAINING[p.tier]?.to ?? p.tier, home));
    if (home) return;
    const less = part(risks[i]! - riskOf(p.tier, true));
    w.matched += less;
    const key = `${project.domain}:${p.role}`;
    w.gaps[key] = (w.gaps[key] ?? 0) + less;
  });
}

const more = (a: Record<string, number>, b: Record<string, number>) => {
  const sum = { ...a };
  for (const [k, n] of Object.entries(b)) sum[k] = (sum[k] ?? 0) + n;
  return sum;
};
/** Bugs of several weeks together; null when no project was finished. */
export const bugsIn = (weeks: LedgerWeek[]) =>
  weeks.reduce<BugWeek | null>(
    (a, { bugs: b }) =>
      a && b
        ? {
            jobs: a.jobs + b.jobs,
            dirty: a.dirty + b.dirty,
            found: a.found + b.found,
            cut: a.cut + b.cut,
            time: a.time + b.time,
            trained: a.trained + b.trained,
            matched: a.matched + b.matched,
            by: more(a.by, b.by),
            gaps: more(a.gaps, b.gaps),
          }
        : (a ?? b ?? null),
    null,
  );

const top = (list: Record<string, number>) => Object.entries(list).sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1));

/** Who to train first, and which industry lacks people for its projects. Judged by the team as it is now. */
export function bugTips(s: FarmState, w: BugWeek): { train: Staff | null; gap: { field: FarmField; role: FarmRole; own: Staff[] } | null } {
  const train = top(w.by).flatMap(([id, n]) => s.staff.filter((p) => p.id === id && n > 0 && TRAINING[p.tier] && p.task?.kind !== 'training'))[0] ?? null;
  const [key, lost] = top(w.gaps)[0] ?? [];
  if (!key || !lost) return { train, gap: null };
  const [field, role] = key.split(':') as [FarmField, FarmRole];
  return { train, gap: { field, role, own: s.staff.filter((p) => p.role === role && p.domain === field) } };
}

/** The last finished week, until the player has seen its summary. */
export function weekToShow(s: FarmState, now: number): LedgerWeek | null {
  const last = s.ledger.filter((w) => w.week < weekOf(now)).at(-1);
  return last && last.week > (s.reportSeen ?? 0) && (last.bugs || profitOf(last).income > 0) ? last : null;
}

const dealsOf = (s: FarmState) => (thisWeek(s).deals ??= { won: 0, lost: 0, sum: 0 });

/** What a goal is measured by in one week; null when the week says too little. */
export function aimValue(w: LedgerWeek | undefined, kind: AimKind): number | null {
  if (!w) return null;
  if (kind === 'profit') return profitOf(w).profit;
  if (kind === 'bugs') return w.bugs && w.bugs.jobs >= AIM.least ? w.bugs.dirty / w.bugs.jobs : null;
  const all = (w.deals?.won ?? 0) + (w.deals?.lost ?? 0);
  return all >= AIM.least ? w.deals!.won / all : null;
}
const round = (n: number, by: number) => Math.round(n * by) / by;

/** Goals for the next week that make sense after this one. */
export function aimsAfter(w: LedgerWeek): Omit<Aim, 'week'>[] {
  const { profit } = profitOf(w);
  const reward = Math.round(clamp(profit * AIM.reward, AIM.min, AIM.max) / 10) * 10;
  return AIM_KINDS.flatMap((kind) => {
    const from = aimValue(w, kind);
    // Nothing to improve in a clean week, and a loss is no measure.
    if (from == null || (kind === 'bugs' ? from <= 0 : kind === 'profit' ? from <= 0 : from >= 1)) return [];
    const goal = kind === 'bugs' ? round(from * AIM.bugs, 100) : kind === 'deals' ? round(Math.min(1, from + AIM.deals), 100) : Math.round(from * AIM.profit);
    return [{ kind, goal, reward }];
  });
}
/** How the goal of a finished week went; null while there is nothing to tell. */
export function aimResult(s: FarmState, now: number) {
  if (!s.aim || s.aim.week >= weekOf(now)) return null;
  const value = aimValue(s.ledger.find((w) => w.week === s.aim!.week), s.aim.kind);
  return { ...s.aim, value, done: value != null && (s.aim.kind === 'bugs' ? value <= s.aim.goal : value >= s.aim.goal) };
}

/** Where the week lost the most: lost deals count for what the company would have kept, about four fifths. */
export function leakOf(w: LedgerWeek): { kind: 'bugs' | 'deals'; sum: number } | null {
  const bugs = w.bugs?.cut ?? 0;
  const deals = Math.round((w.deals?.sum ?? 0) * 0.8);
  if (!bugs && !deals) return null;
  return bugs >= deals ? { kind: 'bugs', sum: bugs } : { kind: 'deals', sum: deals };
}

/** The role everyone waits for: its people work much longer than the others. Hours are per person. */
export function jamOf(s: FarmState, w: LedgerWeek): { most: FarmRole; least: FarmRole; hours: number; other: number } | null {
  const roles = (['sales', 'designer', 'dev'] as const).flatMap((role) => {
    const people = onOrders(s).filter((p) => p.role === role).length;
    return people ? [{ role, hours: (w.busy?.[role] ?? 0) / HOUR / people }] : [];
  });
  roles.sort((a, b) => b.hours - a.hours);
  const [most, least] = [roles[0], roles.at(-1)];
  return most && least && most.hours >= 3 && most.hours > least.hours * 1.6 ? { most: most.role, least: least.role, hours: most.hours, other: least.hours } : null;
}

/** For how many days the money lasts if nothing comes in; null while there are no bills. */
export function runwayOf(s: FarmState, money = s.money): number | null {
  const day = BILLS.reduce((n, k) => n + dailyCosts(s)[k], 0);
  return day > 0 ? Math.max(0, money - debtOf(s)) / day : null;
}

function book(s: FarmState, flow: Flow, amount: number) {
  const week = thisWeek(s);
  week[flow] = (week[flow] ?? 0) + amount;
}

/** Keeps the best payments of the day for the rating; a bigger one pushes out the smallest. */
function count(s: FarmState, amount: number) {
  const week = thisWeek(s);
  const day = dayOf(s.now);
  week.counted ??= week.clients - week.team;
  if (week.best?.day !== day) week.best = { day, paid: [] };
  const { paid } = week.best;
  if (paid.length >= RATED_PER_DAY) {
    const least = Math.min(...paid);
    if (amount <= least) return;
    paid.splice(paid.indexOf(least), 1);
    week.counted -= least;
  }
  paid.push(amount);
  week.counted += amount;
}

/** How many payments have counted today. */
export function ratedToday(s: FarmState, now: number): number {
  const best = s.ledger.at(-1)?.best;
  return best?.day === dayOf(now) ? best.paid.length : 0;
}

function earn(s: FarmState, flow: (typeof INCOME)[number], amount: number) {
  s.money += amount;
  book(s, flow, amount);
}

/* ---------- Time ---------- */

const nextId = (s: FarmState, prefix: string) => `${prefix}${++s.seq}`;

function note(s: FarmState, key: string, params: Record<string, string | number> = {}) {
  s.note = { id: ++s.seq, key, params };
}

function addXp(s: FarmState, xp: number) {
  const before = levelOf(s);
  s.xp += xp;
  const after = levelOf(s);
  for (let l = before + 1; l <= after; l++) earn(s, 'bonus', levelReward(l));
}

const leadEvery = (s: FarmState) =>
  LEADS.every * (1 - supportOf(s, 'lead_gen')) * fieldWide(s, 'leads');
/** What concerns clients from every industry; with two fields it is between them, closer to the main one. */
function fieldWide(s: FarmState, key: 'leads' | 'queue'): number {
  if (!s.field) return 1;
  if (!s.second) return FIELDS[s.field][key];
  return (FIELDS[s.field][key] * SECOND.main + FIELDS[s.second.field][key] * SECOND.own) / (SECOND.main + SECOND.own);
}

function pickDomain(s: FarmState): DomainId {
  if (s.field && s.second) {
    const roll = rngFloat(s);
    if (roll < SECOND.main) return s.field;
    if (roll < SECOND.main + SECOND.own) return s.second.field;
  } else if (s.field && rngFloat(s) < OWN_FIELD) return s.field;
  return otherField(s);
}
const otherField = (s: FarmState) => rngPick(s, FARM_DOMAINS.filter((d) => !isOwn(s, d)));

/** Whether the clients waiting are almost all from the own field, so the next one comes from another. */
const lacksOthers = (s: FarmState) =>
  !!s.field && s.leads.length >= VARIETY.from && s.leads.filter((l) => !isOwn(s, l.domain)).length < (s.second ? VARIETY.two : VARIETY.one);

/** The strongest one; the others add nothing. */
const leadGenOf = (s: FarmState) =>
  s.staff.filter((p) => p.role === 'lead_gen').sort((a, b) => LEAD_GEN.every[a.tier] - LEAD_GEN.every[b.tier])[0];

/** Starts the Lead Gen's clock after hiring, and stops it when the last one leaves. */
function settleMeetings(s: FarmState) {
  const gen = leadGenOf(s);
  if (!gen) delete s.meetAt;
  else s.meetAt ??= s.now + LEAD_GEN.every[gen.tier];
}

/** The most expensive client nobody talks to yet. Enough work waiting for the crews means no meeting. */
function meet(s: FarmState) {
  const gen = leadGenOf(s);
  if (!gen) return void delete s.meetAt;
  s.meetAt = s.now + LEAD_GEN.every[gen.tier];
  const makers = s.staff.filter((p) => p.role === 'dev' || p.role === 'designer').length;
  if (s.projects.filter((p) => p.status === 'ready').length >= makers) return;
  const lead = s.leads.filter((l) => !dealOf(s, l.id) && canTake(s, l)).sort((a, b) => b.price - a.price)[0];
  const seller = lead && salesFor(s, lead, s.now)[0];
  if (!seller) return;
  sell(s, seller, lead);
  s.news.met = (s.news.met ?? 0) + 1;
  note(s, 'meeting', { name: seller.name });
}

function sell(s: FarmState, p: Staff, lead: Lead) {
  occupy(s, p, { kind: 'deal', leadId: lead.id, round: 1, from: s.now, to: s.now + dealMs(s, p, lead, s.now) }, DEAL.energy);
}

function makeLead(s: FarmState, kind?: ProjectKind): Lead {
  const level = levelOf(s);
  const makers = new Set(s.staff.map((p) => p.role));
  const open = PROJECT_KINDS.filter((k) => PROJECTS[k].level <= level);
  // Clients mostly ask for what the team can do; a stray one hints whom to hire next.
  const doable = open.filter((k) => PROJECTS[k].crew.every((r) => makers.has(r)));
  const pool = doable.length && rngFloat(s) < 0.85 ? doable : open;
  let k = kind ?? rngPick(s, pool);
  const roll = rngInt(s, 88, 116);
  const domain = lacksOthers(s) ? otherField(s) : pickDomain(s);
  const own = ownField(s, { domain });
  if (own?.size && !kind && rngFloat(s) < Math.abs(own.size)) {
    const other = rngPick(s, pool);
    if ((PROJECTS[other].ms - PROJECTS[k].ms) * own.size > 0) k = other;
  }
  const gen = leadGenOf(s);
  const hot = !!gen && !kind && rngFloat(s) < LEAD_GEN.hot[gen.tier];
  const want = kind ? undefined : demandOf(s, k, level);
  const price = Math.round(priceOf(s, k, domain, roll) * (hot ? LEAD_GEN.price : 1) * (want ? demandPrice(want.need, want.ask) : 1));
  return { id: nextId(s, 'l'), kind: k, domain, price, ...(hot && { hot }), ...want };
}

function demandOf(s: FarmState, kind: ProjectKind, level: number): Required<Pick<Lead, 'need' | 'ask'>> | undefined {
  const { crew } = PROJECTS[kind];
  for (const need of ['senior', 'middle'] as const) {
    const d = DEMAND[need];
    if (level < d.level || !d.kinds.includes(kind)) continue;
    // Whoever works alone has to be good enough themselves.
    const ask = crew.length > 1 ? rngPick(s, ASK_KINDS) : (crew[0] as 'dev' | 'designer');
    if (rngFloat(s) < d.share * (canTake(s, { kind, need, ask }) ? 1 : DEMAND_HINT)) return { need, ask };
  }
  return undefined;
}

function priceOf(s: FarmState, kind: ProjectKind, domain: DomainId, roll: number) {
  const own = ownField(s, { domain });
  const factor = own ? own.price * (1 + STAR_PRICE * (starsOf(s, domain as FarmField) - 1)) : 1;
  return Math.round((PROJECTS[kind].price * factor * roll) / 1000) * 10;
}

/** The player's half of a contract for two at the prices of this company. */
export const jointPrice = (s: FarmState, x: Pick<JointTerms, 'kind' | 'domain' | 'load'>) =>
  Math.round((priceOf(s, x.kind, x.domain, 100) * x.load * COOP.pay) / 10) * 10;
/** What two companies are going to do: the size of the contract and the industry of the half of whoever invites. */
export type JointOffer = { size: number; field: FarmField };
/** The biggest contract for two a company of this level can take: an index in COOP_SIZES. */
export const jointSize = (level: number) => COOP_SIZES.filter((x) => x.level <= level).length - 1;
/** The industry of the partner's half: their own, if it is not the one already taken. */
export const otherHalf = (partner: Fielded, taken: FarmField): FarmField =>
  fieldsOf(partner).find((f) => f !== taken) ?? FARM_DOMAINS[(FARM_DOMAINS.indexOf(taken) + 1) % FARM_DOMAINS.length]!;
/** Contracts for two to choose from, the best paid first; `partnerLevel` when it is known who joins. */
export function jointOffers(s: FarmState, partnerLevel = Infinity) {
  const size = jointSize(Math.min(levelOf(s), partnerLevel));
  return COOP_SIZES.slice(0, size + 1)
    .flatMap(({ kind, load }, i) => fieldsOf(s).map((field) => ({ size: i, field, kind, price: jointPrice(s, { kind, load, domain: field }) })))
    .sort((a, b) => b.price - a.price)
    .slice(0, 3);
}
/** The same contract from the side of the company that is invited. */
export function invitedHalf(s: FarmState, offer: JointOffer) {
  const { kind, load } = COOP_SIZES[Math.max(0, Math.min(offer.size, jointSize(levelOf(s))))]!;
  const field = otherHalf(s, offer.field);
  return { kind, field, price: jointPrice(s, { kind, load, domain: field }) };
}
export const jointBonus = (j: Pick<Joint, 'price'>) => Math.round(j.price * COOP.bonus);
/** A friend's client pays no more than the same client would pay this company: a famous studio cannot make a small one rich. */
export function giftPrice(s: FarmState, p: GiftProject) {
  const own = priceOf(s, p.kind, p.domain, 100) * (p.need ? demandPrice(p.need, p.ask) : 1);
  return Math.round(Math.min(p.price, own) * GIFT.share);
}
export const giftsLeft = (s: FarmState, now: number) => GIFT.perDay - (s.given?.day === dayOf(now) ? s.given.n : 0);

/** Today's presents; yesterday's are forgotten. */
export const treatsOf = (s: FarmState, now: number) => (s.treats?.day === dayOf(now) ? s.treats : { day: dayOf(now), sent: [], got: 0 });
export const canTreat = (s: FarmState, to: string, treat: Treat, now: number) => {
  const { sent } = treatsOf(s, now);
  return sent.length < TREAT.perDay && !sent.some((x) => x.to === to && x.treat === treat) && s.money >= TREATS[treat].cost;
};
/** Stars earned in the café today. */
export const fundTrust = (s: FarmState) => s.fund?.trust ?? FUND.trust;
/** One talk a day, and none for a while after the fund has lost all its trust. */
export const fundOpen = (s: FarmState, now: number) => !s.fund || (s.fund.day !== dayOf(now) && dayOf(now) >= (s.fund.back ?? 0));
/** Days until the fund that lost its trust opens again. */
export const fundWait = (s: FarmState, now: number) => Math.max(0, (s.fund?.back ?? 0) - dayOf(now));
export const fundTime = (kind: ProjectKind) => FUND.time + 2 * PROJECTS[kind].ms;
function trustFund(s: FarmState, by: number) {
  const trust = clamp(fundTrust(s) + by, 0, BIG.top);
  s.fund = { day: s.fund?.day ?? 0, trust, ...(!trust && { back: dayOf(s.now) + FUND.closed + 1 }) };
}
/** The fund has waited long enough. */
function loseFund(s: FarmState, id: string) {
  drop(s, s.projects.filter((p) => p.id === id));
  trustFund(s, -2);
  note(s, 'fundLost');
}
/** The work the fund has today: the biggest this team can do, every other day in the company's own industry. */
export function fundWork(s: FarmState, now: number): { kind: ProjectKind; domain: FarmField } {
  const day = dayOf(now);
  const roles = new Set(s.staff.map((p) => p.role));
  const kinds = PROJECT_KINDS.filter((k) => PROJECTS[k].level <= levelOf(s) && PROJECTS[k].crew.every((r) => roles.has(r)));
  return { kind: kinds.at(-1) ?? 'landing', domain: s.field && day % 2 ? s.field : FARM_DOMAINS[day % FARM_DOMAINS.length]! };
}
export function fundPrice(s: FarmState, now: number, price: number): number {
  const { kind, domain } = fundWork(s, now);
  return Math.round((priceOf(s, kind, domain, 100) * price) / 100);
}

export const baristaToday = (s: FarmState, now: number) => (s.barista?.day === dayOf(now) ? s.barista.stars : 0);
export const canEnjoy = (s: FarmState, now: number) => treatsOf(s, now).got < TREAT.perDay;

/** The partner studio takes over the player's half. */
function loseHalf(s: FarmState) {
  drop(s, s.projects.filter((p) => p.coop));
  s.joint!.lost = true;
  note(s, 'jointLost');
}

/** Reputation in one of the company's fields. */
function learn(s: FarmState, field: FarmField, xp: number) {
  const before = starsOf(s, field);
  if (field === s.second?.field) s.second.fame += xp;
  else s.fame = (s.fame ?? 0) + xp;
  if (starsOf(s, field) > before) note(s, 'star', { stars: starsOf(s, field) });
}

/** After a release: the client may come back with the same kind of work. */
function comeBack(s: FarmState, project: Project) {
  const own = ownField(s, project);
  if (!own?.back || rngFloat(s) >= own.back || s.leads.length >= leadCap(s)) return;
  const { kind, domain } = project;
  s.leads.unshift({ id: nextId(s, 'l'), kind, domain, price: priceOf(s, kind, domain, rngInt(s, 88, 116)), back: true });
  if (s.leads.length >= leadCap(s)) s.nextLeadAt = null;
  note(s, 'back');
}

function luckOf(s: FarmState, project: Project): Invoice['luck'] {
  const own = ownField(s, project);
  if (!own?.hit || !own.flop) return undefined;
  const roll = rngFloat(s);
  if (roll < own.hit.chance) return 'hit';
  return roll < own.hit.chance + own.flop.chance ? 'flop' : undefined;
}

function takeLead(s: FarmState, id: string): Lead | undefined {
  const lead = s.leads.find((l) => l.id === id);
  s.leads = s.leads.filter((l) => l.id !== id);
  if (s.nextLeadAt == null && s.leads.length < leadCap(s)) s.nextLeadAt = s.now + leadEvery(s);
  return lead;
}

function makeCandidates(s: FarmState): Person[] {
  const level = levelOf(s);
  const roles: FarmRole[] = ['sales', 'designer', 'dev'];
  const support = (Object.keys(ROLE_LEVEL) as FarmRole[]).filter(
    (r) => ROLE_LEVEL[r] > 1 && ROLE_LEVEL[r] <= level && !s.staff.some((p) => p.role === r) && (!!s.product || !PRODUCT_ROLES.includes(r)),
  );
  roles.push(support.length ? rngPick(s, support) : rngPick(s, ['dev', 'designer'] as const));
  const used = new Set(s.staff.map((p) => p.name));
  return roles.slice(0, CANDIDATES.count).map((role) => {
    const roll = rngFloat(s);
    const tier: SkillTier = level >= CANDIDATES.seniorLevel && roll < 0.12 ? 'senior' : level >= CANDIDATES.middleLevel && roll < 0.4 ? 'middle' : 'junior';
    const fresh = NAMES.filter((n) => !used.has(n));
    const guest = GUESTS.find((g) => g.role === role && !used.has(g.name) && s.staff.filter((p) => p.role === role).length === g.after);
    const name = guest?.name ?? rngPick(s, fresh.length ? fresh : NAMES);
    used.add(name);
    const domain = pickDomain(s);
    // They always come from the company's own industry.
    return { id: nextId(s, 'p'), name, role, tier, domain: guest && s.field ? s.field : domain };
  });
}

function makeOrder(s: FarmState): Order {
  const units = 3 + levelOf(s) * 2 + rngInt(s, 0, 3);
  const hasDev = s.staff.some((p) => p.role === 'dev');
  const design = hasDev ? Math.round(units * (0.2 + rngFloat(s) * 0.5)) : units;
  const need = { design, code: units - design };
  const money = Math.round((need.design * ORDERS.unit.design + need.code * ORDERS.unit.code) / 10) * 10;
  return { id: nextId(s, 'o'), client: rngPick(s, CLIENTS), need, money, xp: units * ORDERS.xpPerUnit };
}

function finishTask(s: FarmState, p: Staff, task: Task) {
  p.task = null;
  if (task.kind === 'away') {
    p.energy = 100;
    if (task.rest) {
      p.mood = 100;
      p.moodAt = s.now;
      if (task.leave) p.freshTo = s.now + LEAVE.fresh.ms;
      note(s, task.leave ? 'leaveBack' : 'rested', { name: p.name });
    }
    return;
  }
  if (task.kind === 'training') {
    settleEnergy(s);
    settleDiplomas(s);
    p.tier = TRAINING[p.tier]?.to ?? p.tier;
    delete p.wish;
    p.tasks = 0;
    s.stats.trained += 1;
    if (p.tier === 'senior') s.stats.seniors! += 1;
    settleDiplomas(s);
    cheer(s, (x) => (x === p ? 0 : MORALE.grown));
    s.news.trained += 1;
    note(s, 'trained', { name: p.name });
    settleMasters(s);
    return;
  }
  if (task.kind === 'project') {
    const project = s.projects.find((x) => x.id === task.projectId);
    if (project?.fixing) {
      // The client has seen the bugs already: nothing new turns up.
      delete project.fixing;
      project.bugs = 0;
      project.status = 'done';
    }
    p.tasks += 1;
    askGrade(s, p);
    // The whole crew ends at the same moment; the first one closes the project.
    if (!project || project.status !== 'doing') return;
    project.status = 'done';
    s.news.done += 1;
    const crew = s.staff.filter((x) => project.crew.includes(x.id));
    const own = ownField(s, project);
    bugWeek(s).jobs += 1;
    if (s.stats.released >= LUCKY_START && rngFloat(s) < bugChance(s, project, crew)) {
      project.bugs = rngInt(s, 1, 3);
      project.cut = Math.round(project.price * (FIX.cut + (own?.fine ?? 0)) * project.bugs);
      project.price -= project.cut;
      countBugs(s, project, crew);
    }
    return;
  }
  const open = s.leads.find((l) => l.id === task.leadId);
  if (!open) return;
  const won = rngFloat(s) < closeChance(s, p, open);
  if (!won && task.round < DEAL.rounds) {
    const to = task.to + (task.to - task.from);
    p.task = { ...task, round: task.round + 1, from: task.to, to };
    p.energyAt = to;
    note(s, 'thinking', { name: p.name });
    return;
  }
  p.tasks += 1;
  askGrade(s, p);
  const lead = takeLead(s, task.leadId)!;
  if (won) {
    s.projects.push({ ...lead, status: 'ready', crew: [], commission: payShare(p), soldBy: p.id, bugs: 0 });
    s.stats.won += 1;
    dealsOf(s).won += 1;
    s.news.won += 1;
    note(s, 'won', { name: p.name });
  } else {
    s.news.lost += 1;
    dealsOf(s).lost += 1;
    dealsOf(s).sum += lead.price;
    note(s, 'lost', { name: p.name });
  }
}

/** Merch picked in the days when it was free stays with the company. */
function settleWardrobe(s: FarmState) {
  const worn = s.look?.merch;
  if (worn && !s.wardrobe?.includes(worn)) s.wardrobe = [...(s.wardrobe ?? []), worn];
}

/** What used to be a choice of food becomes a kitchen. */
function settleKitchen(s: FarmState) {
  if (s.kitchen) return;
  s.kitchen = kitchenOf(s);
  s.billing!.food = 0;
  placeKitchen(s);
}

/** Puts the largest kitchen the building allows, where it stands now or where there is space. */
function placeKitchen(s: FarmState) {
  if (!Object.keys(s.kitchen!).length) return;
  const old = s.decor.find((d) => isKitchen(d.kind));
  for (let size = homeOf(s); size >= 0; size--) {
    const kind = KITCHEN_KINDS[size]!;
    if (old && DECOR[old.kind].w >= DECOR[kind].w) return;
    const at = spotFor(s, kind, old);
    if (!at) continue;
    if (old) Object.assign(old, at, { kind });
    else s.decor.push({ id: nextId(s, 'd'), kind, ...at });
    return;
  }
}

/** Along the window wall first, from the far end: nothing stands in front of it there. */
function spotFor(s: FarmState, kind: DecorKind, old?: FarmState['decor'][number]) {
  if (old && canPlaceDecor(s, kind, old.roomId, old.gx, old.gy, old.id, old.turn)) return { roomId: old.roomId, gx: old.gx, gy: old.gy, turn: old.turn };
  for (const room of s.rooms) {
    const grid = officeGrid(homeOf(s), room.desks);
    const kept = nextSpots(s, room).map(deskArea);
    for (let gy = 0; gy < grid; gy++) {
      for (let gx = grid - DECOR[kind].w; gx >= 0; gx--) {
        const area = decorArea({ kind, gx, gy });
        if (!kept.some((k) => overlap(k, area)) && fits(s, room, area, { decor: old?.id })) return { roomId: room.id, gx, gy, turn: undefined };
      }
    }
  }
  return null;
}

/** By the wall with the sign, from the near end: the window wall is for the kitchen. */
function placeTree(s: FarmState) {
  let at = { roomId: s.rooms[0]!.id, gx: 0, gy: officeGrid(homeOf(s), s.rooms[0]!.desks) - 1 };
  search: for (const room of s.rooms) {
    const { id: roomId } = room;
    const grid = officeGrid(homeOf(s), room.desks);
    const kept = nextSpots(s, room).map(deskArea);
    for (let gx = 0; gx < grid; gx++) {
      for (let gy = grid - 1; gy >= 0; gy--) {
        const area = decorArea({ kind: 'xmas', gx, gy });
        if (kept.some((k) => overlap(k, area)) || !fits(s, room, area)) continue;
        at = { roomId, gx, gy };
        break search;
      }
    }
  }
  s.decor.push({ id: nextId(s, 'd'), kind: 'xmas', ...at });
}

/** Saves from before buildings: from now on the building is a fact, not a guess. */
function settleHome(s: FarmState) {
  if (s.home != null) return;
  s.home = homeOf(s);
  if (levelOf(s) >= HOMES[1]!.level) note(s, 'homes');
}

function startBilling(s: FarmState) {
  if (s.billing) {
    // Saves from before the tax.
    if (s.billing.tax == null) {
      s.billing.tax = 0;
      s.billing.sums.tax ??= 0;
      if (levelOf(s) >= BILL_LEVEL.tax) note(s, 'taxes');
    }
    return;
  }
  s.ledger = s.ledger.map((w) => ({ ...NO_FLOWS, ...w }));
  s.billing = {
    billAt: s.now + DAY,
    billFrom: s.now,
    activeAt: s.now,
    sums: { ...NO_BILLS },
    owed: { ...NO_BILLS },
    food: 0,
    tools: 0,
    foodTo: 0,
    toolsTo: 0,
    tax: 0,
  };
  // Companies from before running costs hear about them a day ahead.
  if (levelOf(s) >= BILL_LEVEL.rent) note(s, 'costs');
}

/** Counts the costs up to now at the current prices. Call it before anything that changes them. */
function countCosts(s: FarmState) {
  s.billing!.sums = nextBill(s, s.now);
  s.billing!.billFrom = s.now;
}

function sendBill(s: FarmState) {
  const b = s.billing!;
  countCosts(s);
  // Falling into debt slows down the rest.
  settleEnergy(s);
  let total = 0;
  for (const k of BILLS) {
    const sum = Math.round(b.sums[k]);
    b.owed[k] = (b.owed[k] ?? 0) + sum;
    total += sum;
  }
  b.sums = { ...NO_BILLS };
  b.billAt += DAY;
  b.saved = (b.saved ?? 0) / 2;
  // Days without playing say nothing about how much the company makes.
  if (b.earned) b.daily = Math.round(b.daily ? b.daily * 0.7 + b.earned * 0.3 : b.earned);
  b.earned = 0;
  if (!total) return;
  s.news.bills = (s.news.bills ?? 0) + total;
  payDebt(s);
  if (debtOf(s)) cheer(s, () => MORALE.debt);
  note(s, debtOf(s) ? 'debt' : 'billed', { amount: total });
}

/** Whatever is owed is taken as soon as there is money, so nobody can get stuck. */
function payDebt(s: FarmState) {
  for (const k of BILLS) {
    const part = Math.min(s.money, s.billing!.owed[k] ?? 0);
    if (part <= 0) continue;
    s.money -= part;
    s.billing!.owed[k] -= part;
    book(s, k, part);
  }
}

/** Everything earned with work: counts for the tax and for how much surprises cost. */
function earned(s: FarmState, amount: number) {
  const b = s.billing!;
  const { full, rate } = taxOf(s);
  b.sums.tax += amount * rate;
  b.saved = (b.saved ?? 0) + amount * (full - rate);
  b.earned = (b.earned ?? 0) + amount;
}

/* ---------- Surprises ---------- */

/** Where the player is in the week of daily bonuses. Once the hoodies are won, the bonuses are over. */
export function streakOf(s: FarmState, now: number, offset: number) {
  const today = Math.floor((now + offset * 60_000) / DAY);
  const last = s.streak;
  const alive = !!last && today <= last.day + 1;
  return {
    today,
    /** The first deal comes first: a newcomer has enough to look at. */
    ready: s.stats.won > 0 && !s.wardrobe?.includes('grade') && (!last || today > last.day),
    /** Days in a row so far. */
    count: alive ? last.count : 0,
    /** The day of the week the next bonus is for. */
    next: alive ? Math.min(last.count + 1, STREAK.length) : 1,
    missed: !!last && !alive,
  };
}

export const streakReward = (s: FarmState, day: number) =>
  Math.max(STREAK.min[day - 1]!, Math.round((STREAK.share[day - 1]! * dayEarnings(s)) / 10) * 10);

/** What an average day brings: the bigger of the usual and today's, never tiny. */
export const dayEarnings = (s: FarmState) => Math.max(100, s.billing?.daily ?? 0, s.billing?.daily ? 0 : (s.billing?.earned ?? 0));

/** Losing this person for a while must not stop the company. */
const canSpare = (s: FarmState, p: Staff) =>
  isFree(s, p) && (!!SUPPORT[p.role] || s.staff.filter((x) => x.role === p.role && x.task?.kind !== 'away').length > 1);

/** Whom or what this would be about; null when it cannot happen now. */
function subjectOf(s: FarmState, kind: EventKind): Pick<Surprise, 'staffId' | 'invoiceId'> | null {
  const one = (list: Staff[]) => (list.length ? { staffId: rngPick(s, list).id } : null);
  switch (kind) {
    case 'laptop':
      return one(s.staff.filter((p) => isMaker(p.role) && canSpare(s, p)));
    case 'sick':
      {
        // Tired and unhappy people fall ill first.
        const worn = s.staff.filter((p) => canSpare(s, p) && isWorn(s, p));
        const well = s.staff.filter((p) => canSpare(s, p) && !isWorn(s, p));
        return one([...well, ...worn, ...worn, ...worn].filter((p) => !isIll(p) && !p.sickFor));
      }
    case 'raise':
      return one(s.staff.filter((p) => p.tier !== 'junior' && (p.raise ?? 0) < RAISE_MAX));
    case 'latePay': {
      const late = s.invoices.filter((i) => i.dueAt > s.now).sort((a, b) => b.amount - a.amount)[0];
      return late ? { invoiceId: late.id } : null;
    }
    case 'rework':
      return s.stats.released > LUCKY_START && rngFloat(s) >= supportOf(s, 'qa') ? {} : null;
    case 'reviews':
    case 'check':
    case 'leak':
    case 'rush':
      return fieldsOf(s).includes(EVENTS[kind].field!) ? {} : null;
    default:
      return {};
  }
}

const isWorn = (s: FarmState, p: Staff) => isTired(s, p, s.now) || moodOf(s, p, s.now) < MOOD.restBelow;
/** A worn out team is ill up to five times as often as a rested one, and HR takes care of it. */
function weightOf(s: FarmState, k: EventKind): number {
  if (k !== 'sick') return EVENTS[k].weight;
  const worn = s.staff.filter((p) => isWorn(s, p)).length / s.staff.length;
  return EVENTS[k].weight * (0.5 + 2 * worn) * (supportOf(s, 'hr') ? ILL.hr : 1);
}

/** Called when a payment is collected, so it always finds the player in the office. */
function maybeSurprise(s: FarmState) {
  if (s.event) {
    if (s.now >= s.event.askedAt + EVENT_WAIT) answer(s, s.event.kind === 'sick' ? 1 : EVENTS[s.event.kind].options.length - 1);
    return;
  }
  if (s.moving || levelOf(s) < EVENT_LEVEL || s.now < (s.eventAt ?? 0)) return;
  s.eventAt = s.now + EVENT_EVERY.min + Math.round(rngFloat(s) * (EVENT_EVERY.max - EVENT_EVERY.min));
  const { audit, trick } = taxOf(s);
  const unit = dayEarnings(s);
  const saved = s.billing!.saved ?? 0;
  const fine = Math.round(trick || saved > 1 ? saved * TAX.fine : unit * 0.06);
  let kind = s.eventNext;
  delete s.eventNext;
  if (!kind && fine > 0 && rngFloat(s) < (trick || saved > 1 || !accountantOf(s) ? audit : 0)) kind = 'audit';
  let about: ReturnType<typeof subjectOf> = {};
  if (!kind) {
    const pool = (Object.keys(EVENTS) as EventKind[]).filter((k) => EVENTS[k].weight > 0);
    while (pool.length) {
      let roll = rngFloat(s) * pool.reduce((n, k) => n + weightOf(s, k), 0);
      const i = Math.max(0, pool.findIndex((k) => (roll -= weightOf(s, k)) < 0));
      about = subjectOf(s, pool[i]!);
      if (about) {
        kind = pool[i];
        break;
      }
      pool.splice(i, 1);
    }
  }
  if (!kind) return;
  s.event = { id: nextId(s, 'e'), kind, askedAt: s.now, unit, ...(kind === 'audit' && { fine }), ...about };
}

export const priceOfEffect = (e: Surprise, effect: Effect) => Math.round(((effect.cost ?? 0) * e.unit) / 10) * 10;
export const gainOfEffect = (e: Surprise, effect: Effect) => Math.round(((effect.gain ?? 0) * e.unit) / 10) * 10;

/** Why an option cannot be picked; null when it can. */
export function optionBlock(s: FarmState, e: Surprise, o: EventOption): 'role' | 'money' | null {
  if (o.needs && !s.staff.some((p) => p.role === o.needs)) return 'role';
  return s.money < priceOfEffect(e, o) ? 'money' : null;
}

function answer(s: FarmState, choice: number) {
  const e = s.event;
  const option = e && EVENTS[e.kind].options[choice];
  if (!e || !option || optionBlock(s, e, option)) return;
  delete s.event;
  carryOut(s, e, option);
  const { risk } = option;
  if (!risk) return;
  if (rngFloat(s) >= risk.chance) {
    if (typeof risk.then !== 'string') note(s, 'lucky');
  } else if (typeof risk.then === 'string') s.eventNext = risk.then;
  else carryOut(s, e, risk.then, true);
}

function carryOut(s: FarmState, e: Surprise, x: Effect, bad = false) {
  const p = s.staff.find((q) => q.id === e.staffId);
  const invoice = s.invoices.find((i) => i.id === e.invoiceId);
  const cost = priceOfEffect(e, x);
  if (cost) {
    // A loss nobody agreed to takes what there is, but never makes a debt.
    pay(s, 'surprise', Math.min(cost, s.money));
    if (bad) note(s, 'fined', { amount: cost });
  }
  if (x.gain) earn(s, 'bonus', gainOfEffect(e, x));
  if (x.fine) {
    const fine = Math.round((e.fine ?? 0) * x.fine);
    s.billing!.owed.tax = (s.billing!.owed.tax ?? 0) + fine;
    s.billing!.saved = 0;
    payDebt(s);
    note(s, 'fined', { amount: fine });
  }
  if (x.team) for (const q of s.staff) if (!q.task) q.energy = clamp(q.energy + x.team, 0, 100);
  if (p && x.energy != null && !p.task) p.energy = x.energy;
  if (p && x.away) {
    if (x.paid) {
      if (isIdle(s, p)) goSick(s, p, x.away);
      else p.sickFor = x.away;
    } else if (isFree(s, p)) occupy(s, p, { kind: 'away', from: s.now, to: s.now + x.away * HOUR }, 0);
    else p.energy = 0;
  }
  if (p && x.ill) p.illTo = s.now + x.ill * HOUR;
  if (p && x.raise) p.raise = Math.min(RAISE_MAX, (p.raise ?? 0) + x.raise);
  if (p && x.quit) {
    if (canLetGo(s, p)) {
      s.staff = s.staff.filter((q) => q !== p);
      note(s, 'quit', { name: p.name });
    } else note(s, 'stays', { name: p.name });
  }
  if (x.slow) s.slowTo = s.now + x.slow * HOUR;
  if (invoice && x.cut) {
    invoice.price = Math.round((invoice.price ?? invoice.amount) * (1 - x.cut));
    invoice.amount = Math.round(invoice.amount * (1 - x.cut));
  }
  if (invoice && x.due != null) invoice.dueAt = s.now + x.due * HOUR;
  if (x.fame) s.fame = Math.max(0, Math.round((s.fame ?? 0) * (1 + x.fame)));
  sendLeads(s, x.sure ?? 0, x.leads ?? 0);
}

/* ---------- Days off and illness ---------- */

/** The player has not been here for a day: nothing is decided without them. */
const isAlone = (s: FarmState) => s.now > (s.billing?.activeAt ?? s.now) + BILL_PAUSE;
const awayCap = (s: FarmState) => Math.max(1, Math.floor(s.staff.length / LEAVE.share));
const leaveEvery = (s: FarmState) => Math.round(Math.max(DAY, LEAVE.every / s.staff.length) * (0.7 + 0.6 * rngFloat(s)));
/** What others have planned must not empty the office. */
function freeDay(s: FarmState, at: number): number {
  const busy = (t: number) => s.staff.filter((p) => p.leave && Math.abs(p.leave.at - t) < LEAVE.time).length >= awayCap(s);
  while (busy(at)) at += DAY;
  return at;
}

/** Whoever has been without a day off the longest asks for one; those refused come first. */
function askLeave(s: FarmState) {
  s.leaveAt = s.now + leaveEvery(s);
  if (isAlone(s) || s.moving || levelOf(s) < LEAVE.level) return void (s.leaveAt = s.now + DAY);
  if (s.staff.some((p) => p.leave && !p.leave.ok)) return void (s.leaveAt = s.now + DAY);
  const ready = s.staff.filter((p) => !p.leave && !p.illTo && !p.sickFor && (p.refused || (p.offAt ?? 0) + LEAVE.least <= s.now));
  if (!ready.length) return;
  const rank = (p: Staff) => (p.refused ? -1 : (p.offAt ?? 0));
  const first = Math.min(...ready.map(rank));
  const p = rngPick(s, ready.filter((x) => rank(x) === first));
  const { min, max } = LEAVE.ahead;
  p.leave = { at: freeDay(s, s.now + min + Math.round(rngFloat(s) * (max - min))) };
  note(s, 'leaveAsk', { name: p.name });
}

/** One more refusal and this person leaves. */
export const isFedUp = (p: Staff) => (p.refused ?? 0) >= LEAVE.patience;
/** How many wait for an answer. */
export const leaveAsks = (s: FarmState) => s.staff.filter((p) => p.leave && !p.leave.ok);
/** Everyone who is or will be away soon, the nearest first. */
export function absences(s: FarmState, now: number): { p: Staff; from: number; to: number; kind: 'holiday' | 'sick' | 'other' }[] {
  return s.staff
    .flatMap((p) => {
      const { task, leave } = p;
      return [
        ...(task?.kind === 'away' ? [{ p, from: task.from, to: task.to, kind: task.leave ?? ('other' as const) }] : []),
        ...(leave && !leave.gone && leave.at < now + LEAVE.plan ? [{ p, from: leave.at, to: leave.at + LEAVE.time, kind: 'holiday' as const }] : []),
      ];
    })
    .sort((a, b) => a.from - b.from);
}

function answerLeave(s: FarmState, p: Staff, choice: LeaveAnswer) {
  const { leave } = p;
  if (!leave || leave.ok || (choice === 'later' && leave.moved)) return;
  if (choice === 'yes') return void (leave.ok = true);
  const upset = (by: number) => cheer(s, (x) => (x === p ? by : 0));
  if (choice === 'later') {
    // Its own old day must not count as taken.
    delete p.leave;
    p.leave = { at: freeDay(s, leave.at + LEAVE.later), ok: true, moved: true };
    return upset(LEAVE.mood.later);
  }
  const last = isFedUp(p);
  delete p.leave;
  p.refused = (p.refused ?? 0) + 1;
  upset(LEAVE.mood.no);
  s.leaveAt = Math.min(s.leaveAt ?? Infinity, s.now + LEAVE.again);
  // The last Sales or maker stays whatever happens.
  if (last && !isLast(s, p)) p.leave = { at: s.now, ok: true, gone: true };
  else if (isFedUp(p)) note(s, 'leaveWarn', { name: p.name });
}

function payLeave(s: FarmState, cost: number) {
  // Never makes a debt.
  pay(s, 'leave', Math.min(cost, s.money));
}
/** The day has come and the current task is over. Without an answer the person just goes. */
function startLeave(s: FarmState, p: Staff) {
  const leave = p.leave!;
  if (leave.gone) {
    delete p.leave;
    if (!isLast(s, p)) quit(s, p, 'leaveLeft');
    return;
  }
  if (!leave.ok && isAlone(s)) return void (leave.at = s.now + DAY);
  settleEnergy(s);
  delete p.leave;
  delete p.refused;
  p.offAt = s.now;
  payLeave(s, leaveCost(p, s.now));
  occupy(s, p, { kind: 'away', from: s.now, to: s.now + LEAVE.time, rest: true, leave: 'holiday' }, 0);
}
function goSick(s: FarmState, p: Staff, hours: number) {
  settleEnergy(s);
  delete p.sickFor;
  delete p.illTo;
  payLeave(s, leaveCost(p, s.now, hours * HOUR, LEAVE.sick));
  occupy(s, p, { kind: 'away', from: s.now, to: s.now + hours * HOUR, leave: 'sick' }, 0);
}
/** A day at the desk with a fever is over: it may pass, get worse or spread. */
function endIllness(s: FarmState, p: Staff) {
  delete p.illTo;
  const roll = rngFloat(s);
  if (isAlone(s)) return;
  const send = (x: Staff, hours: number, key: string) => {
    x.sickFor = hours;
    note(s, key, { name: x.name });
  };
  if (roll < ILL.worse) return send(p, ILL.worseHours, 'illWorse');
  if (roll >= ILL.worse + ILL.spread) return;
  const away = s.staff.filter((x) => x.sickFor || x.task?.kind === 'away').length;
  const near = s.staff.filter((x) => x !== p && x.roomId === p.roomId && !x.sickFor && !isIll(x) && x.task?.kind !== 'away' && !isLast(s, x));
  if (near.length && away < awayCap(s)) send(rngPick(s, near), ILL.spreadHours, 'illSpread');
}

/** They may come on top of a full queue: it is a gift. */
function sendLeads(s: FarmState, sure: number, others = 0) {
  for (let i = 0; i < sure + others; i++) {
    s.leads.unshift({ ...makeLead(s), ...(i < sure && { back: true }) });
  }
  if (s.leads.length >= leadCap(s)) s.nextLeadAt = null;
}

/* ---------- Big clients ---------- */

const bestSales = (s: FarmState, list = s.staff) =>
  list.filter((p) => p.role === 'sales').sort((a, b) => TIER[b.tier].close - TIER[a.tier].close)[0];

/** The chance to talk the client into paying more. */
export const talkChance = (s: FarmState) => BIG.talk[bestSales(s)?.tier ?? 'junior'];
export const twistOf = (b: BigDeal) => (b.status === 'twist' ? b.twists.at(-1) : undefined);
export const twistCost = (s: FarmState, o: TwistOption) =>
  o.cost ? Math.max(50, Math.round((o.cost * dayEarnings(s)) / 10) * 10) : 0;
/** When the client stops waiting. */
export const bigEnd = (b: BigDeal) => (b.status === 'offer' ? b.askedAt + BIG.offer : (b.dueAt ?? 0) + BIG.grace);

/** How many of the people one stage needs are already good enough. */
export function bigTeam(s: FarmState, b: BigDeal) {
  const stage = { kind: BIG_SIZES[b.size]!.kind, big: true, ask: b.ask };
  return { stage, missing: lacking(stage, onOrders(s)) };
}

export function twistBlock(s: FarmState, o: TwistOption): 'role' | 'money' | 'sales' | null {
  if (o.needs && !s.staff.some((p) => p.role === o.needs)) return 'role';
  if (o.away && !s.staff.some((p) => p.role === 'sales' && canSpare(s, p))) return 'sales';
  return s.money < twistCost(s, o) ? 'money' : null;
}

/** Called when a payment is collected, like surprises. True when a client came. */
function maybeBig(s: FarmState): boolean {
  if (s.big || s.event || s.moving || levelOf(s) < BIG.level || s.now < (s.bigAt ?? 0)) return false;
  const size = BIG_SIZES.filter((x) => x.level <= levelOf(s)).length - 1;
  const known = FARM_DOMAINS.filter((d) => s.regulars?.[d]);
  const client = known.length && rngFloat(s) < 0.5 ? rngPick(s, known) : (pickDomain(s) as FarmField);
  const { kind, load } = BIG_SIZES[size]!;
  // One of the two industries is always the company's own.
  const also = s.field && client !== s.field ? s.field : rngPick(s, FARM_DOMAINS.filter((d) => d !== client));
  const ask = rngPick(s, ASK_KINDS);
  const loyal = 1 + BIG.regular * (s.regulars?.[client] ?? 0);
  const strangers = NAMES.filter((n) => !s.staff.some((p) => p.name === n));
  s.big = {
    id: nextId(s, 'b'),
    who: rngPick(s, strangers.length ? strangers : NAMES),
    client,
    also,
    size,
    ask,
    status: 'offer',
    stage: 0,
    price: Math.round((priceOf(s, kind, client, 100) * load * BIG.pay * ASKS[ask].big * loyal * (1 + AWARD_PRICE * awardsOf(s).length)) / 10) * 10,
    work: 1,
    mood: BIG.mood,
    askedAt: s.now,
    twists: [],
  };
  return true;
}

const trust = (b: BigDeal, by: number) => void (b.mood = clamp(b.mood + by, 0, BIG.top));

/** Asks for `factor` times the price. */
function talk(s: FarmState, b: BigDeal, factor: number) {
  const yes = rngFloat(s) < talkChance(s);
  if (yes) b.price = Math.round((b.price * factor) / 10) * 10;
  else trust(b, -1);
  note(s, yes ? 'talkYes' : 'talkNo', { name: b.who });
}

function startStage(s: FarmState, b: BigDeal) {
  const { kind, load } = BIG_SIZES[b.size]!;
  const seller = bestSales(s);
  b.status = 'work';
  b.id = nextId(s, 'b');
  s.projects.push({
    id: nextId(s, 'l'),
    kind,
    domain: b.client,
    price: b.price,
    big: true,
    ...(b.ask && { ask: b.ask }),
    ...(b.also && { also: b.also, load }),
    ...(b.work > 1 && { work: b.work }),
    status: 'ready',
    crew: [],
    commission: seller ? payShare(seller) : 0,
    bugs: 0,
  });
}

function answerBig(s: FarmState, choice: number) {
  const b = s.big!;
  if (b.status === 'done' || b.status === 'lost') {
    delete s.big;
    return;
  }
  if (b.status === 'offer') {
    if (choice > 1) {
      delete s.big;
      s.bigAt = s.now + BIG.next.declined * DAY;
      return;
    }
    if (choice === 1) talk(s, b, BIG.haggle);
    b.dueAt = s.now + BIG_SIZES[b.size]!.days * DAY;
    startStage(s, b);
    return;
  }
  const twist = twistOf(b);
  const o = twist && TWISTS[twist][choice];
  if (!o || twistBlock(s, o)) return;
  if (o.cost) pay(s, 'surprise', twistCost(s, o));
  if (o.away) {
    const p = bestSales(s, s.staff.filter((x) => canSpare(s, x)))!;
    occupy(s, p, { kind: 'away', from: s.now, to: s.now + o.away * HOUR }, 0);
  }
  if (o.talk) talk(s, b, o.price ?? 1);
  else if (o.price) b.price = Math.round((b.price * o.price) / 10) * 10;
  if (o.work) b.work = Math.round(b.work * o.work * 100) / 100;
  if (o.hours) b.dueAt! += o.hours * HOUR;
  if (o.mood) trust(b, o.mood);
  startStage(s, b);
}

/** Before the count existed only the great endings left a trace. */
export function bigsOf(s: Pick<FarmState, 'bigs' | 'regulars'>): Bigs {
  if (s.bigs) return s.bigs;
  const fields = FARM_DOMAINS.filter((d) => s.regulars?.[d]);
  const done = fields.reduce((n, d) => n + s.regulars![d]!, 0);
  return { done, great: done, fields };
}
const reached = (b: Bigs, { of, need }: (typeof AWARDS)[Award]) => (of === 'fields' ? b.fields.length : b[of]) >= need;
export const awardsOf = (s: Pick<FarmState, 'bigs' | 'regulars'>): Award[] => AWARD_KINDS.filter((k) => reached(bigsOf(s), AWARDS[k]));

/** The achievement a style is given for, if it needs one. */
export function earnedStyle(s: FarmState, style: OfficeStyle) {
  const need = STYLE_FOR[style];
  // The Grade hoodies are given for seven days in a row and stay forever.
  return !need || (need === 'week' ? !!s.wardrobe?.includes('grade') : stepOf(s, need.diploma) >= need.step);
}
/** Whoever picked a style before these rules may keep it. */
export const hasStyle = (s: FarmState, style: OfficeStyle) =>
  s.look?.style === style || (homeOf(s) >= STYLE_HOME[style] && earnedStyle(s, style));

/** The part of a save that tells what is on the wall. */
export type Merits = Pick<FarmState, 'bigs' | 'regulars' | 'stats' | 'diplomas' | 'pins'> & { staff?: FarmState['staff'] };
/** Nobody counted them before. Whoever trained people and has Seniors has most likely grown them. */
const grownOf = (s: Merits) => s.stats.seniors ?? Math.min(Math.floor(s.stats.trained / 2), s.staff?.filter((p) => p.tier === 'senior').length ?? 0);
export const meritOf = (s: Merits, kind: Diploma): number =>
  kind === 'big' ? bigsOf(s).done : kind === 'seniors' ? grownOf(s) : Math.floor(s.stats[kind] ?? 0);
/** Steps of the diploma the company has; once earned it stays. */
export const stepOf = (s: Merits, kind: Diploma): number =>
  Math.max(s.diplomas?.[kind]?.length ?? 0, DIPLOMAS[kind].filter((n) => meritOf(s, kind) >= n).length);
/** What hangs on the wall. */
export const wallOf = (s: Merits) => DIPLOMA_KINDS.map((kind) => ({ kind, step: stepOf(s, kind) })).filter((d) => d.step > 0);
/** Everything the company may show next to its name, the best first. */
export function meritsOf(s: Merits): Pin[] {
  const badges: Pin[] = awardsOf(s);
  const rank = (p: Pin) => (p in DIPLOMAS ? frameOf(p as Diploma, stepOf(s, p as Diploma)) : 2.5);
  return PIN_KINDS.filter((p) => (p in DIPLOMAS ? stepOf(s, p as Diploma) > 0 : badges.includes(p))).sort((a, b) => rank(b) - rank(a));
}
export const pinsOf = (s: Merits): Pin[] => {
  const have = meritsOf(s);
  return (s.pins ? s.pins.filter((p) => have.includes(p)) : have).slice(0, PINS);
};
/** The same as names of small pictures: a diploma's frame depends on its step. */
export const signOf = (s: Merits, pin: Pin) => (pin in DIPLOMAS ? `${pin}_${frameOf(pin as Diploma, stepOf(s, pin as Diploma))}` : pin);
export const signsOf = (s: Merits) => pinsOf(s).map((p) => signOf(s, p));
function settleDiplomas(s: FarmState) {
  const when = s.diplomas ? s.now : 0;
  s.stats.seniors ??= grownOf(s);
  s.diplomas ??= {};
  for (const kind of DIPLOMA_KINDS) {
    const had = s.diplomas[kind] ?? [];
    const step = stepOf(s, kind);
    if (step > had.length) s.diplomas[kind] = [...had, ...Array<number>(step - had.length).fill(when)];
  }
}

/** All projects of the stage are released. */
function endStage(s: FarmState, b: BigDeal) {
  b.stage += 1;
  b.id = nextId(s, 'b');
  if (b.stage < BIG.stages) {
    const fresh = (Object.keys(TWISTS) as TwistKind[]).filter((k) => !b.twists.includes(k));
    b.twists.push(rngPick(s, fresh));
    b.status = 'twist';
    return;
  }
  if (s.now > b.dueAt!) trust(b, -BIG.lateMood);
  const outcome = b.mood >= BIG.great ? 'great' : b.mood >= BIG.good ? 'good' : 'poor';
  b.status = 'done';
  b.outcome = outcome;
  s.bigAt = s.now + BIG.next[outcome] * DAY;
  const had = awardsOf(s);
  const { done, great, fields } = bigsOf(s);
  s.bigs = {
    done: done + 1,
    great: great + Number(outcome === 'great'),
    fields: FARM_DOMAINS.filter((d) => fields.includes(d) || d === b.client || d === b.also),
  };
  const won = awardsOf(s).filter((k) => !had.includes(k));
  if (won.length) b.awards = won;
  if (outcome === 'great') befriend(s, b.client, 1);
  if (outcome === 'poor') befriend(s, b.client, -1);
  sendLeads(s, BIG.sure[outcome]);
}

function befriend(s: FarmState, client: FarmField, by: number) {
  s.regulars = { ...s.regulars, [client]: clamp((s.regulars?.[client] ?? 0) + by, 0, BIG.regularMax) };
}

/** Takes projects away; whoever was busy with them is free. */
function drop(s: FarmState, gone: Project[]) {
  s.projects = s.projects.filter((p) => !gone.includes(p));
  for (const p of s.staff) {
    const { task } = p;
    if (task?.kind !== 'project' || !gone.some((x) => x.id === task.projectId)) continue;
    p.task = null;
    p.energyAt = s.now;
  }
}

/** Nobody waited any longer. What was released stays paid. */
function endWaiting(s: FarmState) {
  const b = s.big!;
  if (b.status === 'offer') {
    delete s.big;
    s.bigAt = s.now + BIG.next.declined * DAY;
    return;
  }
  drop(s, s.projects.filter((p) => p.big));
  b.status = 'lost';
  b.id = nextId(s, 'b');
  befriend(s, b.client, -1);
  cheer(s, () => MORALE.bigLost);
  s.bigAt = s.now + BIG.next.lost * DAY;
}

/** Changes everyone's mood at once, by `by` points for each. */
function cheer(s: FarmState, by: (p: Staff) => number) {
  for (const p of s.staff) {
    p.mood = clamp(moodOf(s, p, s.now) + by(p), 0, 100);
    p.moodAt = s.now;
  }
}
/** After enough practice a person comes to ask for the next grade. */
function askGrade(s: FarmState, p: Staff) {
  const step = trainingFor(p);
  if (!step || SUPPORT[p.role] || p.wish || p.tasks < step.tasks + WISH.patience || levelOf(s) < WISH.level) return;
  if (s.staff.filter((x) => x.wish).length >= WISH.open || s.now < (s.wishAt ?? 0) + WISH.every) return;
  p.wish = { readyAt: s.now + WISH.wait };
  s.wishAt = s.now;
  note(s, 'wish', { name: p.name });
}

/** The patience is over: first a warning, then the person leaves. */
function loseHope(s: FarmState, p: Staff) {
  const wish = p.wish!;
  // Nobody is offended while the player is away, and the last Sales or maker stays whatever happens.
  if (s.now > (s.billing?.activeAt ?? s.now) + BILL_PAUSE) return void (wish.readyAt = s.now + DAY);
  if (!wish.warned) {
    Object.assign(wish, { warned: true, readyAt: s.now + WISH.notice });
    cheer(s, (x) => (x === p ? MORALE.ignored * (wish.promised ? 1.5 : 1) : 0));
    note(s, 'wishWarn', { name: p.name });
    return;
  }
  if (isLast(s, p) || !isIdle(s, p)) return void (wish.readyAt = s.now + 6 * HOUR);
  quit(s, p, 'wishLeft');
}
function quit(s: FarmState, p: Staff, key: string) {
  s.staff = s.staff.filter((x) => x !== p);
  cheer(s, (x) => (isNear(x, p) ? MORALE.quitNear : MORALE.quit));
  s.news.left = (s.news.left ?? 0) + 1;
  note(s, key, { name: p.name });
}

/** Who takes it hardest when this person is let go: the same role in the same room, and the product team sits together. */
export const isNear = (a: Staff, b: Staff) =>
  a.role === b.role && (a.joinedAt || b.joinedAt ? !!a.joinedAt && !!b.joinedAt : a.roomId === b.roomId);

/* ---------- The company's own product ---------- */

/** The pay of an average day stays the same while the product is being built. */
function join(s: FarmState, p: Staff) {
  p.joinedAt = s.now;
  p.wage = averagePay(p, s.now);
}
function part(p: Staff) {
  delete p.joinedAt;
  delete p.wage;
}
/** What these people would get for a day of building. */
export const wagesOf = (s: FarmState, ids: string[], now: number) => s.staff.reduce((n, p) => n + (ids.includes(p.id) ? averagePay(p, now) : 0), 0);

export const canStartProduct = (s: FarmState) => !s.product && levelOf(s) >= PRODUCT.level;
export const isLive = (p: Product) => p.launchedAt != null;
export const isDown = (p: Product, now: number) => (p.downTo ?? 0) > now;
/** Money stops piling up until the player comes for it. */
export const isFull = (p: Product, now: number) => now >= p.since + PRODUCT.hold;
export const ratingOf = (p: Product) => clamp(5 - Math.floor(p.bugs) * PRODUCT.star, 1, 5);
/** The team, and those of it who are at work now and not finishing an order or learning. */
export const teamOf = (s: FarmState) => s.staff.filter((p) => p.joinedAt);
const atWork = (s: FarmState) => teamOf(s).filter((p) => isIdle(s, p));

/** Why these people cannot start the product. */
export function crewBlock(s: FarmState, ids: string[]): 'team' | 'orders' | 'many' | null {
  const crew = s.staff.filter((p) => ids.includes(p.id));
  if (crew.length !== ids.length || crew.length > PRODUCT.team || crew.some((p) => !PRODUCT_TEAM.includes(p.role))) return 'many';
  if (PRODUCT_NEEDS.some((r) => !crew.some((p) => p.role === r))) return 'team';
  return keepsOrders(onOrders(s).filter((p) => !ids.includes(p.id))) ? null : 'orders';
}
/** Orders need at least one Sales and one maker, or the company could run out of money for good. */
const keepsOrders = (left: Staff[]) => left.some((p) => p.role === 'sales') && left.some((p) => isMaker(p.role));
export function joinBlock(s: FarmState, p: Staff): 'full' | 'orders' | 'role' | null {
  if (!s.product || p.joinedAt || !PRODUCT_TEAM.includes(p.role)) return 'role';
  if (teamOf(s).length >= PRODUCT.team) return 'full';
  return SUPPORT[p.role] || keepsOrders(onOrders(s).filter((x) => x !== p)) ? null : 'orders';
}

/** All updates of one kind together: every next one adds a little less. */
export const updateBonus = (kind: 'feature' | 'design', n: number) => (PRODUCT[kind] * n * PRODUCT.half) / (PRODUCT.half + n);

const speedOf = (s: FarmState, list: Staff[], role: FarmRole, now: number) =>
  list.filter((p) => p.role === role).reduce((n, p) => n + 1 / (TIER[p.tier].time * moodFactor(moodOf(s, p, now))), 0);

/** How the product lives now, per day. `income` is what the company keeps, `paid` is the team's share. */
export function pulseOf(s: FarmState, p: Product, now: number, crew = atWork(s)) {
  const field = PRODUCT_FIELDS[p.domain];
  const lost = 5 - ratingOf(p);
  const stale = Math.max(0, Math.floor((now - p.updatedAt - PRODUCT.fresh) / DAY) + 1);
  const fresh = Math.max(PRODUCT.fadeMin, 1 - PRODUCT.fade * stale);
  const makers = (speedOf(s, crew, 'dev', now) + speedOf(s, crew, 'designer', now)) / 2;
  const hands = Math.max(PRODUCT.alone, makers ** PRODUCT.crowd);
  const sales = Math.min(3, crew.filter((x) => x.role === 'sales').length);
  const gain =
    PRODUCT.gain * levelOf(s) * field.gain * FITS[p.fit ?? 'normal'] * hands * (1 + updateBonus('feature', p.feature)) *
    (1 + PRODUCT.marketer * strongest(crew, 'marketer')) * (1 - PRODUCT.starGain * lost) * fresh;
  const churn = PRODUCT.churn * field.churn * (1 + PRODUCT.starChurn * lost) * (1 - strongest(crew, 'support'));
  const pays = PRODUCT.pay * field.pay * (1 + updateBonus('design', p.design)) * (sales ? 1 + PRODUCT.sales * (sales - 1) : PRODUCT.noSales);
  // The same shares as from orders.
  const shares = (test: (x: Staff) => boolean) => crew.filter(test).map(payShare);
  const share = Math.min(0.7, mean(shares((x) => isMaker(x.role))) + mean(shares((x) => x.role === 'sales')) + shares((x) => !!SUPPORT[x.role]).reduce((a, b) => a + b, 0));
  const all = p.users * pays * PRODUCT.fee;
  return { gain, churn, pays, fresh, income: all * (1 - share), paid: all * share };
}

/** What part of the current work an hour finishes; 0 when somebody is missing for it. */
export function paceOfTeam(s: FarmState, p: Product, now: number, crew = atWork(s)): number {
  const dev = speedOf(s, crew, 'dev', now);
  const designer = speedOf(s, crew, 'designer', now);
  if (!p.built) return dev && designer ? ((dev + designer) / 2) ** PRODUCT.crowd / PRODUCT.build : 0;
  if (p.focus === 'design') return designer ** PRODUCT.crowd / PRODUCT.work.design;
  // Fixing goes on while a finished product waits for its launch.
  if (p.focus === 'fix') return p.bugs >= 1 ? dev ** PRODUCT.crowd / PRODUCT.work.fix : 0;
  return isLive(p) ? dev ** PRODUCT.crowd / PRODUCT.work.feature : 0;
}

/** The chance that finished work brings bugs. */
const slipOf = (s: FarmState, p: Product, crew: Staff[]) =>
  mean(crew.filter((x) => isMaker(x.role)).map((x) => riskOf(x.tier, x.domain === p.domain))) * perksOf(s).tools.bugs * (1 - strongest(crew, 'qa'));

/**
 * How likely each outcome is. `tested`: what the test of the idea said; a good result was the likelier,
 * the better the idea, so it moves the chances but never makes them certain.
 */
export function oddsOf(s: Fielded, field: FarmField, crew: Person[], bugs = 0, tested?: boolean): Record<Fit, number> {
  const help = helpOf(s, field, crew, bugs);
  const { test } = ODDS;
  const slope = 1 - 2 * test;
  const below = (u: number) => (tested == null ? u : tested ? 2 * test * u + slope * u * u : 2 * (1 - test) * u - slope * u * u);
  const weak = below(clamp(ODDS.weak - help, 0, 1));
  const hit = 1 - below(clamp(1 - ODDS.hit - help, 0, 1));
  return { weak, normal: 1 - weak - hit, hit };
}
function helpOf(s: Fielded, field: FarmField, crew: Person[], bugs: number) {
  const makers = crew.filter((p) => isMaker(p.role));
  return (isOwn(s, field) ? ODDS.own : 0) + mean(makers.map((p) => ODDS.tier[p.tier])) - ODDS.bug * Math.floor(bugs);
}

/** What the orders bring in a day now, after the team's share. */
function dayNow(s: FarmState): number {
  // A growing company earns more now than on its average day.
  const week = s.ledger.at(-1);
  const recent = week && week.week === weekOf(s.now) ? (week.clients - week.team - (week.product ?? 0)) / Math.max(1, (s.now - weekStart(week.week)) / DAY) : 0;
  return Math.max(dayEarnings(s), recent);
}

/**
 * What one more person costs together with the desk, and in how many days that comes back: `to` if an average
 * colleague goes on earning what they do now, `from` if the company keeps growing (in tests it was in between).
 * null while there is a free desk, or before the first full day of work says anything about earnings.
 */
export function deskPayback(s: FarmState): { cost: number; from: number; to: number } | null {
  if (!s.billing?.daily || freeDesk(s)) return null;
  const hires = s.candidates.filter((c) => !SUPPORT[c.role]).map((c) => hireCost(s, c));
  const cost = deskOffer(s).cost + (hires.length ? Math.min(...hires) : HIRE_COST.dev);
  // Everyone counts: accountants and the like earn nothing, but a growing team needs them too.
  const days = (cost * Math.max(1, s.staff.length)) / Math.max(dayNow(s), s.billing.earned ?? 0);
  return { cost, from: Math.ceil(days / 2), to: Math.ceil(days) };
}

/** What the crew costs the orders in a day: its share of what everyone earns. The others take over some, but the company also grows. */
export function missedOf(s: FarmState, crew: Staff[]): number {
  const earns = (p: Staff) => !SUPPORT[p.role];
  const all = s.staff.filter((p) => earns(p) && (!p.joinedAt || crew.includes(p))).length;
  return (dayNow(s) * crew.filter(earns).length) / Math.max(1, all);
}

/**
 * What to expect from a product before paying for it. For each outcome: income a day three weeks after the
 * launch, and in how many days it returns its price and what the orders lost; null: not in two months.
 */
export function forecastOf(s: FarmState, field: FarmField, ids: string[], now: number) {
  const crew = s.staff.filter((p) => ids.includes(p.id));
  const missed = missedOf(s, crew);
  const idea = s.idea?.field === field && s.idea.readyAt <= now ? s.idea : undefined;
  const draft: Product = {
    name: '', domain: field, users: 0, feature: 0, design: 0, bugs: 2, bank: 0, team: 0, since: now, focus: 'feature', done: 0,
    stepAt: now, updatedAt: now, luck: 0, bet: 'normal', spent: PRODUCT.price, earned: 0,
  };
  const pace = paceOfTeam(s, draft, now, crew);
  const build = pace ? Math.ceil(1 / pace / 24) : Infinity;
  // They are paid for building as much as they have earned lately.
  const wages = wagesOf(s, ids, now);
  const outcome = (fit: Fit) => {
    const p: Product = { ...draft, fit };
    let sum = -PRODUCT.price;
    let back: number | null = null;
    let daily = 0;
    for (let day = 1; day <= 60; day++) {
      sum -= missed;
      if (day <= build) sum -= wages;
      if (day > build) {
        const { gain, churn, income } = pulseOf(s, p, now, crew);
        if (day === build + 1) p.users = gain * PRODUCT.launch;
        p.users += gain - p.users * churn;
        sum += income;
        // The team goes on with new features and design by turns.
        p.feature += (pace * 24) / 2;
        p.design += (pace * 24) / 2;
        if (day === build + 21) daily = income;
      }
      if (sum < 0) back = null;
      else back ??= day;
    }
    return { daily: Math.round(daily), back };
  };
  const left = s.money - PRODUCT.price;
  return {
    left,
    runway: runwayOf(s, left),
    missed: Math.round(missed),
    build,
    wages,
    tested: idea?.good,
    odds: oddsOf(s, field, crew, 0, idea?.good),
    outcomes: { weak: outcome('weak'), normal: outcome('normal'), hit: outcome('hit') } satisfies Record<Fit, unknown>,
  };
}

/** People for a start: from the industry of the product and good at it, but none the orders cannot do without. */
export function starters(s: FarmState, field: FarmField): string[] {
  return PRODUCT_NEEDS.flatMap((role) => {
    const list = onOrders(s).filter((p) => p.role === role);
    list.sort((a, b) => Number(b.domain === field) - Number(a.domain === field) || TIER[a.tier].time - TIER[b.tier].time);
    return list.length ? [list[0]!.id] : [];
  });
}

/** One hour of its life. */
function liveOn(s: FarmState) {
  const p = s.product!;
  const share = PRODUCT.step / DAY;
  p.stepAt += PRODUCT.step;
  const crew = s.moving ? [] : atWork(s);
  if (isLive(p)) {
    const { gain, churn, income, paid } = pulseOf(s, p, s.now, crew);
    const down = isDown(p, s.now);
    p.users = Math.max(0, Math.round(p.users + ((down ? 0 : gain) - p.users * churn) * share));
    if (!down && !isFull(p, s.now)) {
      p.bank = round(p.bank + income * share, 100);
      p.team = round(p.team + paid * share, 100);
      p.earned = round(p.earned + income * share, 100);
      const parts = crew.map((x) => payShare(x) / (SUPPORT[x.role] ? 1 : crew.filter((y) => (y.role === 'sales') === (x.role === 'sales') && !SUPPORT[y.role]).length));
      const all = parts.reduce((a, b) => a + b, 0);
      crew.forEach((x, i) => credit(s, x, (paid * share * parts[i]!) / all));
    }
    p.bugs = Math.min(PRODUCT.bugs, round(p.bugs + (PRODUCT.step / PRODUCT.wear) * (1 - strongest(crew, 'qa')), 1000));
    const risk = 1 - strongest(crew, 'devops');
    if (!down && rngFloat(s) < (PRODUCT.step / PRODUCT.crash) * risk && s.now >= p.launchedAt! + PRODUCT.safe) {
      p.downTo = s.now + Math.round(PRODUCT.down * risk);
      note(s, 'productDown', { name: p.name });
    }
    if (!p.told && s.now >= p.launchedAt! + PRODUCT.known) {
      p.told = true;
      if (p.fit === 'hit') cheer(s, () => MORALE.hit);
      if (p.fit === 'weak') cheer(s, (x) => (x.joinedAt ? MORALE.weak : 0));
      note(s, `product_${p.fit}`, { name: p.name });
    }
    countUsers(s);
  } else if (!p.built && p.wages != null) {
    // It brings nothing yet, so the team gets what it used to earn.
    for (const x of crew) {
      const sum = Math.min(s.money, Math.round((x.wage ?? 0) * share));
      if (!sum) continue;
      pay(s, 'team', sum);
      credit(s, x, sum);
      p.wages += sum;
      p.spent += sum;
    }
  }
  p.done = round(p.done + paceOfTeam(s, p, s.now, crew), 1e6);
  if (p.done >= 1) finishWork(s, p, crew);
}

function finishWork(s: FarmState, p: Product, crew: Staff[]) {
  p.done = 0;
  const slip = p.focus !== 'fix' && rngFloat(s) < slipOf(s, p, crew);
  if (!p.built) {
    p.built = true;
    p.bugs = slip ? rngInt(s, 1, 4) : 0;
    // While the player thinks about the launch, the team fixes what it has found.
    if (p.bugs) p.focus = 'fix';
    addXp(s, PROJECTS.app.xp * 6);
    note(s, 'productReady', { name: p.name });
    return;
  }
  addXp(s, PROJECTS.app.xp);
  if (p.focus === 'fix') {
    p.bugs = 0;
    p.focus = 'feature';
  } else {
    p[p.focus] += 1;
    p.updatedAt = s.now;
    if (slip) p.bugs = Math.min(PRODUCT.bugs, p.bugs + rngInt(s, 1, 2));
  }
  if (isLive(p)) note(s, 'productUpdate', { name: p.name });
}

function launch(s: FarmState, p: Product) {
  // The market decides here: the idea, the industry, the people and the bugs all count.
  const score = p.luck + helpOf(s, p.domain, teamOf(s), p.bugs);
  p.fit = score < ODDS.weak ? 'weak' : score >= 1 - ODDS.hit ? 'hit' : 'normal';
  // Bugs stay with whoever launches early; so does the work on them.
  Object.assign(p, { launchedAt: s.now, since: s.now, updatedAt: s.now, stepAt: s.now + PRODUCT.step, ...(p.bugs < 1 && { focus: 'feature', done: 0 }) });
  p.users = Math.round(pulseOf(s, p, s.now, teamOf(s)).gain * PRODUCT.launch);
  countUsers(s);
  note(s, 'productLive', { name: p.name });
}

function countUsers(s: FarmState) {
  const p = s.product!;
  if (p.users <= (s.stats.product ?? 0)) return;
  s.stats.product = p.users;
  settleDiplomas(s);
}

function collectProduct(s: FarmState) {
  const p = s.product;
  const amount = Math.floor(p?.bank ?? 0);
  if (!p || amount < 1) return;
  const team = Math.floor(p.team);
  Object.assign(p, { bank: 0, team: 0, since: s.now });
  // Not counted in the rating: a newcomer could never catch up.
  earn(s, 'product', amount + team);
  s.money -= team;
  book(s, 'team', team);
  earned(s, amount);
}

type Event = { at: number; run: (s: FarmState) => void };

/** The earliest thing that is going to happen. Handlers look things up again: `s` may be a clone. */
function nextEvent(s: FarmState): Event | null {
  let next: Event | null = null;
  const consider = (at: number, run: Event['run']) => {
    if (!next || at < next.at) next = { at, run };
  };
  s.staff.forEach((p, i) => {
    if (p.wish) consider(p.wish.readyAt, (x) => loseHope(x, x.staff[i]!));
    if (p.illTo != null) consider(p.illTo, (x) => endIllness(x, x.staff[i]!));
    if ((p.leave || p.sickFor) && isIdle(s, p)) {
      if (p.sickFor) consider(s.now, (x) => goSick(x, x.staff[i]!, x.staff[i]!.sickFor!));
      else consider(p.leave!.at, (x) => startLeave(x, x.staff[i]!));
    }
    if (p.task) consider(p.task.to, (x) => finishTask(x, x.staff[i]!, x.staff[i]!.task!));
  });
  if (s.nextLeadAt != null) {
    consider(s.nextLeadAt, (x) => {
      x.leads.push(makeLead(x));
      x.news.leads += 1;
      x.nextLeadAt = x.leads.length < leadCap(x) ? x.now + leadEvery(x) : null;
    });
  }
  if (s.meetAt != null) consider(s.meetAt, meet);
  if (s.leaveAt != null) consider(s.leaveAt, askLeave);
  s.orders.forEach((slot, i) => {
    if (!slot.order) consider(slot.readyAt, (x) => void (x.orders[i]!.order = makeOrder(x)));
  });
  if (s.billing) consider(s.billing.billAt, sendBill);
  if (s.works && !s.works.ready) {
    consider(s.works.readyAt, (x) => {
      x.works!.ready = true;
      note(x, 'homeReady');
    });
  }
  if (s.moving) consider(s.moving.to, moveIn);
  if (s.big && s.big.status !== 'done' && s.big.status !== 'lost') consider(bigEnd(s.big), endWaiting);
  if (treeOf(s)) {
    consider(NEW_YEAR.to, (x) => {
      // Bank the mood it has brought first.
      settleEnergy(x);
      x.decor = x.decor.filter((d) => d.kind !== 'xmas');
      note(x, 'treeGone');
    });
  }
  if (s.product) consider(s.product.stepAt, liveOn);
  if (s.joint && !s.joint.released && !s.joint.lost) consider(s.joint.dueAt + COOP.grace, loseHalf);
  for (const p of s.projects) if (p.dueAt != null) consider(p.dueAt + FUND.grace, (x) => loseFund(x, p.id));
  consider(s.candidatesAt, (x) => {
    x.candidates = makeCandidates(x);
    x.candidatesAt += CANDIDATES.every;
  });
  return next;
}

/** Puts off everything people are busy with, the next client and the big one's deadline. Payments and bills go on, and so does being ill. */
function moveOut(s: FarmState, ms: number) {
  for (const p of s.staff) {
    if (!p.task || p.task.kind === 'away') continue;
    p.task.from += ms;
    p.task.to += ms;
    p.energyAt += ms;
  }
  if (s.nextLeadAt != null) s.nextLeadAt += ms;
  if (s.meetAt != null) s.meetAt += ms;
  if (s.big) {
    s.big.askedAt += ms;
    if (s.big.dueAt != null) s.big.dueAt += ms;
  }
  for (const p of s.projects) if (p.dueAt != null) p.dueAt += ms;
  s.moving = { from: s.now, to: s.now + ms };
}

function moveIn(s: FarmState) {
  // Nobody could work during the move, so it does not count as idle time.
  settleEnergy(s);
  // The rent changes here.
  countCosts(s);
  s.home = s.works!.home;
  delete s.works;
  delete s.moving;
  if (s.home > 1 && s.rooms.length < HOMES[s.home]!.rooms) addRoom(s);
  placeKitchen(s);
  s.newHome = true;
}

const addRoom = (s: FarmState) => void s.rooms.push({ id: `room-${s.rooms.length + 1}`, desks: ROOM.desks });

/** Replays everything that ended before `now`, in order. Mutates `s`. */
function replay(s: FarmState, now: number) {
  for (let e = nextEvent(s); e && e.at <= now; e = nextEvent(s)) {
    s.now = Math.max(s.now, e.at);
    e.run(s);
  }
  s.now = Math.max(s.now, now);
}

/* ---------- Actions ---------- */

export const LEAVE_ANSWERS = ['yes', 'later', 'no'] as const;
export type LeaveAnswer = (typeof LEAVE_ANSWERS)[number];

export type FarmAction =
  | { type: 'TICK' }
  | { type: 'PICK_FIELD'; field: FarmField }
  | { type: 'PICK_SECOND'; field: FarmField }
  /** `to`: a contract with the friend who gets it instead of the studio. */
  | { type: 'PARTNER'; projectId: string; to?: string }
  /** These three are checked by the server against what both players did, see lib/coop.ts. */
  | { type: 'JOINT_START'; joint: JointTerms }
  | { type: 'JOINT_END'; id: string; both: boolean }
  | { type: 'TAKE_GIFT'; id: string; project: GiftProject }
  | { type: 'TAKE_TREAT'; id: string; treat: Present }
  /** `to`: the name of a company in the city. */
  | { type: 'SEND_TREAT'; to: string; treat: Treat }
  /** `served`: guests of the café who got their drink in one shift. */
  | { type: 'BARISTA'; served: number }
  /** How the talk in the venture fund ended: the price in per cent of the usual one, 0 without a deal. */
  | { type: 'FUND'; price: number }
  | { type: 'SELL'; leadId: string; by?: string }
  | { type: 'DECLINE_LEAD'; leadId: string }
  /** `crew`: whom the player has picked for a stage of the big contract. */
  | { type: 'START'; projectId: string; crew?: string[] }
  | { type: 'FIX_BUG'; projectId: string }
  | { type: 'RELEASE'; projectId: string }
  | { type: 'TEST_IDEA'; field: FarmField }
  | { type: 'START_PRODUCT'; name: string; field: FarmField; crew: string[]; bet: Fit }
  | { type: 'LAUNCH_PRODUCT' }
  | { type: 'CLOSE_PRODUCT' }
  | { type: 'SET_FOCUS'; focus: Focus }
  | { type: 'JOIN_PRODUCT'; id: string }
  | { type: 'LEAVE_PRODUCT'; id: string }
  | { type: 'COLLECT_PRODUCT' }
  | { type: 'RESTORE_PRODUCT' }
  | { type: 'COLLECT'; invoiceId: string }
  | { type: 'DELIVER'; slot: number }
  | { type: 'SKIP_ORDER'; slot: number }
  | { type: 'HIRE'; id: string }
  | { type: 'REFRESH_CANDIDATES' }
  | { type: 'LET_GO'; id: string }
  /** Asks somebody who wants a grade to wait a little more. */
  | { type: 'PROMISE'; id: string }
  | { type: 'LEAVE'; id: string; choice: LeaveAnswer }
  | { type: 'COFFEE'; id: string }
  | { type: 'REST'; id: string }
  | { type: 'BUY_KITCHEN'; item: KitchenItem }
  | { type: 'SET_KITCHEN'; item: KitchenItem; on: boolean }
  | { type: 'TRAIN'; id: string }
  | { type: 'BUY_DESK' }
  | { type: 'BUY_ROOM' }
  | { type: 'START_WORKS' }
  | { type: 'MOVE'; movers: boolean }
  | { type: 'PLACE_DECOR'; kind: DecorKind; roomId: string; gx: number; gy: number; turn?: boolean }
  | { type: 'MOVE_DECOR'; id: string; roomId: string; gx: number; gy: number; turn?: boolean }
  | { type: 'MOVE_DESK'; roomId: string; desk: number; gx: number; gy: number; turn?: boolean }
  | { type: 'SELL_DECOR'; id: string }
  | { type: 'CLAIM_GOAL' }
  | { type: 'SET_PERK'; perk: Perk; value: number }
  | { type: 'ANSWER'; id: string; choice: number }
  | { type: 'ANSWER_BIG'; id: string; choice: number }
  | { type: 'SET_PINS'; pins: Pin[] }
  | { type: 'SET_LOOK'; style: OfficeStyle | null; merch: MerchColor | null; sign: string }
  /** `offset`: minutes between UTC and the player's clock. */
  | { type: 'CLAIM_DAY'; offset: number }
  | { type: 'TAKE_TREE' }
  | { type: 'SEEN_NEWS' }
  | { type: 'SEEN_HOME' }
  /** `aim`: what the player will do better this week. */
  | { type: 'SEEN_WEEK'; week: number; aim?: AimKind };

/** Comfort, HR and the kitchen change the refill rates, so bank what everyone regained at the old ones first. */
function settleEnergy(s: FarmState) {
  for (const p of s.staff) {
    p.mood = moodOf(s, p, s.now);
    p.moodAt = s.now;
    if (p.energyAt >= s.now) continue;
    countIdle(s, p);
    p.energy = energyOf(s, p, s.now);
    p.energyAt = s.now;
  }
}

const isJob = (role: FarmRole): role is 'sales' | 'designer' | 'dev' => role === 'sales' || role === 'designer' || role === 'dev';
/** Since when somebody has been free and strong enough to work, not counting what is already written down. */
function idleSpan(s: FarmState, p: Staff, now: number): { from: number; to: number } | null {
  if (s.moving || !isJob(p.role) || !isFree(s, p)) return null;
  const from = p.energyAt + (Math.max(0, ENERGY.tiredBelow - p.energy) / energyRate(s)) * HOUR;
  // Like the bills, it stops a day after the player has left.
  const to = Math.min(now, (s.billing?.activeAt ?? now) + BILL_PAUSE);
  return to > from ? { from: Math.round(from), to } : null;
}
function countIdle(s: FarmState, p: Staff) {
  const span = idleSpan(s, p, s.now);
  if (!span) return;
  for (let week = weekOf(span.from); week <= weekOf(span.to); week++) {
    const entry = week === weekOf(s.now) ? thisWeek(s) : s.ledger.find((w) => w.week === week);
    const ms = Math.min(span.to, weekStart(week + 1)) - Math.max(span.from, weekStart(week));
    if (!entry || ms <= 0) continue;
    const idle = (entry.idle ??= {});
    idle[p.role as 'dev'] = (idle[p.role as 'dev'] ?? 0) + ms;
  }
}

/**
 * How long people had nothing to do and what it could have brought at the pace of the same weeks. Growth is
 * limited by whoever was least idle: free Sales alone finish no projects. `sum` is null when there is nothing to judge by.
 */
export function idleIn(s: FarmState, weeks: LedgerWeek[], now: number): { ms: number; most: { role: FarmRole; ms: number }; sum: number | null; short: FarmRole | null } | null {
  const JOBS = ['sales', 'designer', 'dev'] as const;
  const live = weeks.some((w) => w.week === weekOf(now));
  const all = JOBS.map((role) => {
    const open = live ? s.staff.reduce((n, p) => {
      const span = p.role === role ? idleSpan(s, p, now) : null;
      return n + (span ? Math.max(0, span.to - Math.max(span.from, weekStart(weekOf(now)))) : 0);
    }, 0) : 0;
    return { role, idle: weeks.reduce((n, w) => n + (w.idle?.[role] ?? 0), open), busy: weeks.reduce((n, w) => n + (w.idle || w.week === weekOf(now) ? (w.busy?.[role] ?? 0) : 0), 0) };
  });
  const ms = all.reduce((n, r) => n + r.idle, 0);
  if (ms < HOUR) return null;
  const most = [...all].sort((a, b) => b.idle - a.idle)[0]!;
  const worked = all.filter((r) => r.busy > 0);
  const kept = weeks.reduce((n, w) => n + (w.idle || w.week === weekOf(now) ? w.clients - w.team : 0), 0);
  const grow = (r: { idle: number; busy: number }) => (r.idle * IDLE_WORK) / r.busy;
  const least = worked.sort((a, b) => grow(a) - grow(b))[0];
  const growth = least && worked.some((r) => r.role !== 'sales') ? grow(least) : 0;
  return {
    // Everybody else could do more, but these are at work almost all the time.
    short: least && growth > 0 && growth < 0.1 && least.role !== most.role ? least.role : null,
    ms, most: { role: most.role, ms: most.idle }, sum: kept > 0 && worked.length ? Math.round((kept * growth) / 10) * 10 : null };
}

function occupy(s: FarmState, p: Staff, task: Task, energy: number) {
  if (task.kind === 'project' || task.kind === 'deal') {
    const role = p.role as 'sales' | 'designer' | 'dev';
    const busy = (thisWeek(s).busy ??= {});
    busy[role] = (busy[role] ?? 0) + task.to - task.from;
    const before = moodOf(s, p, s.now);
    const loss = ((task.to - task.from) / HOUR) * MOOD.hour * (isTired(s, p, s.now) ? MOOD.tired : 1);
    p.mood = Math.max(0, before - loss);
    p.moodAt = s.now;
    if (before >= MOOD.burnt && p.mood < MOOD.burnt) note(s, 'burnt', { name: p.name });
  }
  p.energy = Math.max(0, energyOf(s, p, s.now) - energy);
  p.energyAt = task.to;
  p.task = task;
}

function pay(s: FarmState, flow: (typeof COSTS)[number], cost: number): boolean {
  if (s.money < cost) return false;
  s.money -= cost;
  book(s, flow, cost);
  return true;
}

/** What does not wait for the end of the move. */
const ON_THE_MOVE = new Set<FarmAction['type']>(['JOINT_START', 'JOINT_END', 'PICK_FIELD', 'COLLECT', 'COLLECT_PRODUCT', 'RESTORE_PRODUCT', 'CLAIM_GOAL', 'SET_PERK', 'SET_KITCHEN', 'SET_LOOK', 'SET_PINS', 'CLAIM_DAY', 'ANSWER', 'SEEN_NEWS', 'SEEN_WEEK', 'BARISTA', 'FUND', 'LEAVE']);

function apply(s: FarmState, a: FarmAction): void {
  const now = s.now;
  if (s.moving && !ON_THE_MOVE.has(a.type)) return;
  switch (a.type) {
    case 'TICK':
      return;
    case 'PICK_FIELD': {
      if (!canPickField(s) || s.field === a.field) return;
      if (s.field) s.repicked = true;
      s.field = a.field;
      s.fame = 0;
      // Nothing has happened yet: the founders, the first clients and the first people to hire are from this field too.
      if (!s.stats.won && !s.staff.some((p) => p.task)) {
        for (const p of s.staff) p.domain = a.field;
        for (const l of s.leads) l.domain = a.field;
        for (const c of s.candidates) c.domain = a.field;
      }
      return;
    }
    case 'PICK_SECOND':
      if (!secondReady(s, a.field).ready) return;
      s.second = { field: a.field, fame: 0 };
      note(s, 'second');
      return;
    case 'PARTNER': {
      const project = s.projects.find((p) => p.id === a.projectId);
      if (!project || !partnerTakes(s, project, now)) return;
      s.projects = s.projects.filter((p) => p !== project);
      s.partner = { day: dayOf(now), n: PARTNER.perDay - partnerLeft(s, now) + 1 };
      const pays = partnerPays(project);
      // What friends give each other stays out of the rating.
      if (a.to) {
        const { kind, domain, price, need, ask } = project;
        const gift = { kind, domain: domain as FarmField, price, ...(need && { need }), ...(ask && { ask }) };
        s.sent = [...(s.sent ?? []), { id: `${project.id}-${now}`, to: a.to, project: gift }].slice(-PARTNER.perDay);
      } else count(s, pays);
      earn(s, 'clients', pays);
      earned(s, pays);
      for (const f of fieldsOf(s)) if (f === project.domain) learn(s, f, PROJECTS[project.kind].xp);
      return;
    }
    case 'JOINT_START': {
      const { joint } = a;
      if (s.joint || now >= joint.dueAt) return;
      const price = jointPrice(s, joint);
      s.joint = { ...joint, price };
      const { kind, domain, load } = joint;
      s.projects.push({ id: nextId(s, 'l'), kind, domain, price, load, coop: true, status: 'ready', crew: [], commission: 0, bugs: 0 });
      note(s, 'jointStart', { name: joint.partner });
      return;
    }
    case 'JOINT_END': {
      const { joint } = s;
      if (joint?.id !== a.id || (!joint.released && !joint.lost)) return;
      delete s.joint;
      if (!a.both || !joint.released) return;
      s.stats.joint = (s.stats.joint ?? 0) + 1;
      const bonus = jointBonus(joint);
      earn(s, 'bonus', bonus);
      note(s, 'jointBonus', { amount: bonus });
      return;
    }
    case 'TAKE_GIFT': {
      if (s.gifts?.includes(a.id) || projectLevel(a.project) > levelOf(s) || giftsLeft(s, now) < 1) return;
      s.gifts = [...(s.gifts ?? []), a.id].slice(-50);
      s.given = { day: dayOf(now), n: GIFT.perDay - giftsLeft(s, now) + 1 };
      const { kind, domain, need, ask } = a.project;
      s.projects.push({ id: nextId(s, 'l'), kind, domain, price: giftPrice(s, a.project), ...(need && { need }), ...(ask && { ask }), gift: true, status: 'ready', crew: [], commission: 0, bugs: 0 });
      return;
    }
    case 'SEND_TREAT': {
      if (!canTreat(s, a.to, a.treat, now)) return;
      const { cost } = TREATS[a.treat];
      // A present is not a running cost, so it does not pull the rating down.
      if (cost && !pay(s, 'surprise', cost)) return;
      const today = treatsOf(s, now);
      s.treats = { ...today, sent: [...today.sent, { to: a.to, treat: a.treat }] };
      return;
    }
    case 'TAKE_TREAT': {
      if (s.gifts?.includes(a.id)) return;
      if (a.treat === 'welcome') {
        s.gifts = [...(s.gifts ?? []), a.id].slice(-50);
        earn(s, 'bonus', WELCOME.money);
        return;
      }
      if (!canEnjoy(s, now)) return;
      s.gifts = [...(s.gifts ?? []), a.id].slice(-50);
      const today = treatsOf(s, now);
      s.treats = { ...today, got: today.got + 1 };
      const { energy, mood } = TREATS[a.treat];
      for (const p of s.staff) {
        // Of somebody at work, `energy` is what will be left after it.
        p.energy = Math.min(100, (p.energyAt > now ? p.energy : energyOf(s, p, now)) + energy);
        p.energyAt = Math.max(p.energyAt, now);
        p.mood = Math.min(100, moodOf(s, p, now) + mood);
        p.moodAt = now;
      }
      // Moves the counter, so that the server and the browser notice when they disagree.
      nextId(s, 'g');
      return;
    }
    case 'BARISTA': {
      const stars = starsFor(a.served);
      const before = baristaToday(s, now);
      if (stars <= before) return;
      // A better shift the same day adds only the difference.
      const mood = BARISTA.mood[stars]! - BARISTA.mood[before]!;
      s.barista = { day: dayOf(now), stars };
      cheer(s, () => mood);
      // Moves the counter, so that the server and the browser notice when they disagree.
      nextId(s, 'g');
      return;
    }
    case 'FUND': {
      if (!fundOpen(s, now)) return;
      // The first talk after a break starts with a little trust again.
      s.fund = { day: dayOf(now), trust: Math.max(1, fundTrust(s)) };
      if (a.price) {
        const { kind, domain } = fundWork(s, now);
        s.projects.push({ id: nextId(s, 'l'), kind, domain, price: fundPrice(s, now, a.price), fund: true, dueAt: now + fundTime(kind), status: 'ready', crew: [], commission: 0, bugs: 0 });
      } else {
        trustFund(s, -1);
        nextId(s, 'g');
      }
      return;
    }
    case 'SELL': {
      const lead = s.leads.find((l) => l.id === a.leadId);
      const p = lead && salesFor(s, lead, now).find((x) => !a.by || x.id === a.by);
      if (!p || dealOf(s, a.leadId)) return;
      sell(s, p, lead);
      return;
    }
    case 'DECLINE_LEAD':
      if (!dealOf(s, a.leadId)) takeLead(s, a.leadId);
      return;
    case 'START': {
      const project = s.projects.find((p) => p.id === a.projectId && p.status === 'ready');
      if (!project) return;
      const plan = !a.crew ? crewFor(s, project, now) : project.load ? stageCrew(s, project, a.crew) : handPicked(s, project, a.crew, now);
      if (!plan || plan.missing.length) return;
      const { crew } = plan;
      const to = now + projectMs(s, project, crew, now);
      project.status = 'doing';
      project.crew = crew.map((p) => p.id);
      for (const p of crew) {
        occupy(s, p, { kind: 'project', projectId: project.id, from: now, to }, PROJECTS[project.kind].energy);
      }
      return;
    }
    case 'FIX_BUG': {
      const project = s.projects.find((p) => p.id === a.projectId);
      if (!project || project.status !== 'done' || project.bugs <= 0) return;
      const crew = s.staff.filter((p) => project.crew.includes(p.id));
      // Whoever has made it may have left since.
      if (!crew.length) {
        project.bugs = 0;
        return;
      }
      const to = now + fixMs(s, project, crew, now);
      project.status = 'doing';
      project.fixing = true;
      bugWeek(s).time += (to - now) * crew.length;
      for (const p of crew) occupy(s, p, { kind: 'project', projectId: project.id, from: now, to }, 0);
      return;
    }
    case 'RELEASE': {
      const project = s.projects.find((p) => p.id === a.projectId && p.status === 'done');
      if (!project || project.bugs > 0) return;
      const spec = PROJECTS[project.kind];
      const { design, code } = givesOf(project);
      const xp = spec.xp * (project.load ?? 1);
      const wait = clamp(spec.ms * INVOICE.share, INVOICE.min, INVOICE.max) * (1 - supportOf(s, 'accountant')) * (ownField(s, project)?.pay ?? 1);
      const big = project.big ? s.big : undefined;
      const luck = big || project.coop || project.fund ? undefined : luckOf(s, project);
      const late = big ? now > big.dueAt! : now > ((project.coop ? s.joint?.dueAt : project.dueAt) ?? Infinity);
      const factor = luck ? ownField(s, project)![luck]!.price : late ? BIG.late : 1;
      const payout = payoutOf(s, { ...project, price: project.price * factor });
      creditProject(s, project, payout.price);
      s.projects = s.projects.filter((p) => p !== project);
      s.goods.design += design;
      s.goods.code += code;
      s.invoices.push({
        id: nextId(s, 'i'),
        staffId: project.crew[0]!,
        kind: project.kind,
        ...payout,
        dueAt: now + Math.round(wait),
        ...(luck && { luck }),
        ...(big && { big: true }),
        ...(project.coop && { coop: true }),
        ...(project.gift && { gift: true }),
      });
      if (project.coop && s.joint) s.joint.released = now;
      if (project.fund) {
        trustFund(s, late ? -1 : 1);
        note(s, late ? 'fundLate' : 'fundOk');
      }
      if (luck) note(s, luck);
      s.stats.released += 1;
      if (project.kind === 'app') s.stats.apps += 1;
      for (const f of fieldsOf(s)) if (f === project.domain || f === project.also) learn(s, f, xp);
      if (!big && !project.coop) comeBack(s, project);
      addXp(s, xp);
      if (big && !s.projects.some((p) => p.big)) endStage(s, big);
      return;
    }
    case 'COLLECT': {
      const invoice = s.invoices.find((i) => i.id === a.invoiceId && i.dueAt <= now);
      if (!invoice) return;
      s.invoices = s.invoices.filter((i) => i !== invoice);
      const price = invoice.price ?? invoice.amount;
      if (!invoice.gift) count(s, invoice.amount);
      earn(s, 'clients', price);
      s.money -= price - invoice.amount;
      book(s, 'team', price - invoice.amount);
      s.stats.collected += 1;
      earned(s, invoice.amount);
      if (s.event?.invoiceId === invoice.id) delete s.event;
      if (!maybeBig(s)) maybeSurprise(s);
      return;
    }
    case 'TEST_IDEA': {
      if (!canStartProduct(s) || (s.idea && s.idea.readyAt > now) || !pay(s, 'launch', PRODUCT.idea.price)) return;
      const luck = rngFloat(s);
      s.idea = { field: a.field, readyAt: now + PRODUCT.idea.ms, luck, good: rngFloat(s) < ODDS.test + (1 - 2 * ODDS.test) * luck };
      return;
    }
    case 'START_PRODUCT': {
      if (!canStartProduct(s) || crewBlock(s, a.crew) || !pay(s, 'launch', PRODUCT.price)) return;
      const idea = s.idea?.field === a.field ? s.idea : undefined;
      delete s.idea;
      for (const p of s.staff) if (a.crew.includes(p.id)) join(s, p);
      s.product = {
        name: a.name,
        domain: a.field,
        users: 0,
        feature: 0,
        design: 0,
        bugs: 0,
        bank: 0,
        team: 0,
        since: now,
        focus: 'feature',
        done: 0,
        stepAt: now + PRODUCT.step,
        updatedAt: now,
        luck: idea?.luck ?? rngFloat(s),
        ...(idea && idea.readyAt <= now && { tested: idea.good }),
        bet: a.bet,
        spent: PRODUCT.price,
        earned: 0,
        wages: 0,
      };
      return;
    }
    case 'LAUNCH_PRODUCT':
      if (s.product?.built && !isLive(s.product)) launch(s, s.product);
      return;
    case 'SET_FOCUS':
      if (!s.product || !isLive(s.product) || s.product.focus === a.focus || (a.focus === 'fix' && s.product.bugs < 1)) return;
      Object.assign(s.product, { focus: a.focus, done: 0 });
      return;
    case 'JOIN_PRODUCT': {
      const p = s.staff.find((x) => x.id === a.id);
      if (p && !joinBlock(s, p)) join(s, p);
      return;
    }
    case 'LEAVE_PRODUCT': {
      const p = s.staff.find((x) => x.id === a.id);
      if (p?.joinedAt && now >= p.joinedAt + PRODUCT.stay) part(p);
      return;
    }
    case 'CLOSE_PRODUCT':
      if (!s.product) return;
      collectProduct(s);
      cheer(s, (p) => (p.joinedAt ? MORALE.closed : MORALE.closedOthers));
      s.staff.forEach(part);
      delete s.product;
      return;
    case 'COLLECT_PRODUCT':
      collectProduct(s);
      return;
    case 'RESTORE_PRODUCT':
      if (s.product && isDown(s.product, now)) delete s.product.downTo;
      return;
    case 'DELIVER': {
      const slot = s.orders[a.slot];
      const o = slot?.order;
      if (!slot || !o || s.goods.design < o.need.design || s.goods.code < o.need.code) return;
      s.goods.design -= o.need.design;
      s.goods.code -= o.need.code;
      earn(s, 'orders', o.money);
      earned(s, o.money);
      s.stats.orders += 1;
      slot.order = null;
      slot.readyAt = now + ORDERS.refill;
      addXp(s, o.xp);
      return;
    }
    case 'SKIP_ORDER': {
      const slot = s.orders[a.slot];
      if (!slot?.order) return;
      slot.order = null;
      slot.readyAt = now + ORDERS.refill;
      return;
    }
    case 'HIRE': {
      const c = s.candidates.find((p) => p.id === a.id);
      const seat = freeDesk(s);
      if (!c || !seat || !pay(s, 'hiring', hireCost(s, c))) return;
      s.candidates = s.candidates.filter((p) => p !== c);
      s.staff.push({ ...c, ...seat, energy: 100, energyAt: now, coffeeAt: 0, tasks: 0, task: null, offAt: now });
      if (s.product && PRODUCT_ROLES.includes(c.role) && teamOf(s).length < PRODUCT.team) join(s, s.staff.at(-1)!);
      return;
    }
    case 'REFRESH_CANDIDATES':
      if (!pay(s, 'hiring', candidateRefreshCost(s))) return;
      s.candidates = makeCandidates(s);
      s.candidatesAt = now + CANDIDATES.every;
      return;
    case 'LET_GO': {
      const p = s.staff.find((x) => x.id === a.id);
      if (!p || !canLetGo(s, p)) return;
      s.staff = s.staff.filter((x) => x !== p);
      cheer(s, (x) => (isNear(x, p) ? MORALE.firedNear : MORALE.fired));
      return;
    }
    case 'LEAVE': {
      const p = s.staff.find((x) => x.id === a.id);
      if (p) answerLeave(s, p, a.choice);
      return;
    }
    case 'PROMISE': {
      const p = s.staff.find((x) => x.id === a.id);
      if (!p?.wish || p.wish.promised || p.wish.warned) return;
      p.wish.promised = true;
      p.wish.readyAt = now + Math.max(0, p.wish.readyAt - now) + WISH.promise;
      cheer(s, (x) => (x === p ? MORALE.promised : 0));
      return;
    }
    case 'COFFEE': {
      const p = s.staff.find((x) => x.id === a.id);
      if (!p || !canCoffee(s, p, now) || !pay(s, 'training', COFFEE.cost)) return;
      p.energy = Math.min(100, energyOf(s, p, now) + COFFEE.energy);
      // At work `energyAt` is the end of the task.
      p.energyAt = Math.max(p.energyAt, now);
      p.coffeeAt = now + COFFEE.every;
      return;
    }
    case 'REST': {
      const p = s.staff.find((x) => x.id === a.id);
      if (p && canRest(s, p, now)) occupy(s, p, { kind: 'away', from: now, to: now + MOOD.rest, rest: true }, 0);
      return;
    }
    case 'BUY_KITCHEN': {
      const spec = KITCHEN[a.item];
      if (a.item in s.kitchen! || levelOf(s) < BILL_LEVEL.food || homeOf(s) < spec.home || !pay(s, 'office', spec.buy)) return;
      s.kitchen![a.item] = true;
      s.billing!.foodTo = now + DAY;
      placeKitchen(s);
      return;
    }
    case 'SET_KITCHEN': {
      const old = s.kitchen![a.item];
      if (old == null || old === a.on || (!a.on && perkLock(s, 'food') > now)) return;
      if (a.on) s.billing!.foodTo = now + DAY;
      s.kitchen![a.item] = a.on;
      return;
    }
    case 'TRAIN': {
      const p = s.staff.find((x) => x.id === a.id);
      const step = p && trainingFor(p);
      if (!p || !step?.ready || !isIdle(s, p) || !pay(s, 'training', step.cost)) return;
      occupy(s, p, { kind: 'training', from: now, to: now + step.ms }, 0);
      delete p.wish;
      return;
    }
    case 'BUY_DESK': {
      const offer = deskOffer(s);
      const room = s.rooms.find((r) => r.desks < HOMES[homeOf(s)]!.desks);
      if (!room || offer.needLevel || !pay(s, 'desks', offer.cost)) return;
      const [next] = nextSpots(s, room);
      const own = deskSpot(room.desks);
      // Its usual place may be taken by now.
      if (next && (room.spots || next.gx !== own.gx || next.gy !== own.gy)) room.spots = [...deskSpots(room), next];
      room.desks += 1;
      return;
    }
    case 'BUY_ROOM': {
      const offer = roomOffer(s);
      if (!offer || offer.needLevel || !pay(s, 'office', offer.cost)) return;
      addRoom(s);
      placeKitchen(s);
      return;
    }
    case 'START_WORKS': {
      const offer = homeOffer(s);
      if (!offer || offer.needLevel || s.works || !pay(s, 'office', offer.cost)) return;
      s.works = { home: offer.home, from: now, readyAt: now + offer.works };
      return;
    }
    case 'MOVE': {
      if (!s.works?.ready) return;
      const { self, movers } = HOMES[s.works.home]!;
      if (!pay(s, 'office', a.movers ? movers : self)) return;
      moveOut(s, moveMs(s.works.home, a.movers));
      return;
    }
    case 'PLACE_DECOR':
      if (!SHOP_DECOR.includes(a.kind) || !canPlaceDecor(s, a.kind, a.roomId, a.gx, a.gy, undefined, a.turn) || !pay(s, 'office', DECOR[a.kind].cost)) return;
      s.decor.push({ id: nextId(s, 'd'), kind: a.kind, roomId: a.roomId, gx: a.gx, gy: a.gy, ...(a.turn && canTurn(a.kind) && { turn: true }) });
      return;
    case 'MOVE_DESK': {
      const room = s.rooms.find((r) => r.id === a.roomId);
      if (!room || !canPlaceDesk(s, a.roomId, a.desk, a.gx, a.gy)) return;
      room.spots = deskSpots(room).map((d, i) => (i === a.desk ? { gx: a.gx, gy: a.gy, ...(a.turn && { turn: true }) } : d));
      return;
    }
    case 'MOVE_DECOR': {
      const d = s.decor.find((x) => x.id === a.id);
      if (!d || !canPlaceDecor(s, d.kind, a.roomId, a.gx, a.gy, d.id, a.turn)) return;
      Object.assign(d, { roomId: a.roomId, gx: a.gx, gy: a.gy });
      if (a.turn && canTurn(d.kind)) d.turn = true;
      else delete d.turn;
      placeKitchen(s);
      return;
    }
    case 'SELL_DECOR': {
      const d = s.decor.find((x) => x.id === a.id);
      if (!d || isGiven(d.kind)) return;
      s.decor = s.decor.filter((x) => x !== d);
      s.money += decorRefund(d.kind);
      placeKitchen(s);
      // Money back for furniture is a smaller office bill, not income.
      book(s, 'office', -decorRefund(d.kind));
      return;
    }
    case 'CLAIM_GOAL': {
      const goal = currentGoal(s);
      if (!goal?.done) return;
      earn(s, 'bonus', goal.reward);
      s.goalsClaimed += 1;
      return;
    }
    case 'SET_PERK': {
      // Food moved to the kitchen; a page opened before that may still send it.
      const options = { food: [], tools: TOOLS, tax: [0, 1] }[a.perk];
      if (options[a.value] == null || levelOf(s) < BILL_LEVEL[a.perk]) return;
      if (a.perk === 'tax' && !accountantOf(s)) return;
      const b = s.billing!;
      const old = b[a.perk] ?? 0;
      if (a.value === old || (a.value < old && perkLock(s, a.perk) > now)) return;
      if (a.value > old) b[`${a.perk}To`] = now + DAY;
      b[a.perk] = a.value;
      return;
    }
    case 'SET_PINS':
      s.pins = meritsOf(s).filter((p) => a.pins.includes(p)).slice(0, PINS);
      return;
    case 'SET_LOOK':
      s.look = {
        ...(a.style && hasStyle(s, a.style) && { style: a.style }),
        ...(a.merch && s.wardrobe?.includes(a.merch) && { merch: a.merch }),
        ...(a.sign && { sign: a.sign }),
      };
      return;
    case 'CLAIM_DAY': {
      const { ready, today, next } = streakOf(s, now, a.offset);
      if (!ready) return;
      const reward = streakReward(s, next);
      s.streak = { day: today, count: next };
      earn(s, 'bonus', reward);
      note(s, 'streak', { day: next, amount: reward });
      if (next === STREAK.length) {
        s.wardrobe = [...(s.wardrobe ?? []), 'grade'];
        // Whoever already wears something of their own keeps it on.
        s.look = { merch: 'grade', ...s.look };
      }
      return;
    }
    case 'ANSWER':
      if (s.event?.id === a.id) answer(s, a.choice);
      return;
    case 'ANSWER_BIG':
      if (s.big?.id === a.id) answerBig(s, a.choice);
      return;
    case 'TAKE_TREE':
      if (treeWaits(s, now)) placeTree(s);
      return;
    case 'SEEN_HOME':
      delete s.newHome;
      return;
    case 'SEEN_WEEK': {
      if (a.week >= weekOf(now) || a.week <= (s.reportSeen ?? 0)) return;
      s.reportSeen = a.week;
      const result = aimResult(s, now);
      if (result) {
        delete s.aim;
        if (result.done) earn(s, 'bonus', result.reward);
      }
      const seen = s.ledger.find((w) => w.week === a.week);
      const aim = seen && aimsAfter(seen).find((x) => x.kind === a.aim);
      if (aim && !s.aim) s.aim = { ...aim, week: weekOf(now) };
      return;
    }
    case 'SEEN_NEWS':
      s.news = { ...NO_NEWS };
      s.seenAt = now;
      return;
  }
}

export function farmReducer(state: FarmState, action: FarmAction & { at: number }): FarmState {
  if (action.type === 'TICK' && (nextEvent(state)?.at ?? Infinity) > action.at) return state;
  const s = structuredClone(state);
  replay(s, action.at);
  if (action.type === 'TICK') return s;
  startBilling(s);
  settleHome(s);
  settleWardrobe(s);
  settleEnergy(s);
  countCosts(s);
  settleKitchen(s);
  // Back after a break: there is at least a day to answer those who asked.
  if (s.now > s.billing!.activeAt + BILL_PAUSE) for (const p of s.staff) if (p.wish) p.wish.readyAt = Math.max(p.wish.readyAt, s.now + DAY);
  s.billing!.activeAt = s.now;
  settleMasters(s);
  settleDiplomas(s);
  apply(s, action);
  settleDiplomas(s);
  settleMasters(s);
  settleMeetings(s);
  if (levelOf(s) >= LEAVE.level) s.leaveAt ??= s.now + leaveEvery(s);
  if (debtOf(s)) {
    payDebt(s);
    if (!debtOf(s)) note(s, 'debtPaid');
  }
  return s;
}

export function createFarm(now: number, seed = Math.floor(Math.random() * 0x7fffffff)): FarmState {
  const s: FarmState = {
    v: 1,
    now,
    rngState: initRngState(seed),
    seq: 0,
    home: 0,
    money: START_MONEY,
    xp: 0,
    goods: { design: 0, code: 0 },
    rooms: [{ id: 'room-1', desks: 3 }],
    staff: [],
    leads: [],
    nextLeadAt: now + LEADS.every / 4,
    projects: [],
    invoices: [],
    candidates: [],
    candidatesAt: now + CANDIDATES.every,
    orders: Array.from({ length: ORDERS.slots }, () => ({ order: null, readyAt: now })),
    decor: [{ id: 'd0', kind: 'plant', roomId: 'room-1', gx: 0, gy: 0 }],
    goalsClaimed: 0,
    ledger: [],
    stats: { won: 0, released: 0, collected: 0, orders: 0, trained: 0, apps: 0 },
    news: { ...NO_NEWS },
    seenAt: now,
    note: null,
  };
  const founder = (name: string, role: FarmRole, desk: number): Staff => ({
    id: nextId(s, 'p'),
    name,
    role,
    tier: 'junior',
    domain: 'ecommerce',
    roomId: 'room-1',
    desk,
    energy: 100,
    energyAt: now,
    coffeeAt: 0,
    tasks: 0,
    task: null,
  });
  startBilling(s);
  s.staff = [founder(FOUNDER, 'sales', 0), founder('Alex', 'designer', 1)];
  s.leads = [makeLead(s, 'card'), makeLead(s, 'card')];
  s.candidates = makeCandidates(s);
  replay(s, now);
  return s;
}
