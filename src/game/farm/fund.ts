import { FUND } from '@/game/farm/catalog';

/**
 * A talk with a partner of the venture fund about work for one of their start-ups. The partner has two
 * worries, one stronger than the other, and a price they will not go above. The first line gives the
 * stronger one away, the other takes a question. Whom the work takes and when it is due nobody tells
 * unasked: whoever forgets finds out after the deal. All prices are per cent of the usual one.
 */
export const TOPICS = ['time', 'money', 'trust', 'growth'] as const;
export type Topic = (typeof TOPICS)[number];
/** What the partner tells about the work itself, only when asked. */
export const FACTS = ['team', 'due'] as const;
export type Fact = (typeof FACTS)[number];
/** What the partner has just said; the screen has a line for each. */
export type Reply = 'open' | 'yes' | 'no' | 'fact' | 'agree' | 'miss' | 'bit' | 'much';

export type Talk = {
  main: Topic;
  second: Topic;
  /** Which of the opening lines. */
  line: number;
  limit: number;
  /** What the fund offers now. */
  offer: number;
  patience: number;
  asked: (Topic | Fact)[];
  argued: Topic[];
  reply: Reply;
  topic: Topic | Fact;
  status: 'talk' | 'deal' | 'left';
};

/** `trust`: what the fund thinks of the company after the work before, 0–5. */
export function openTalk(random: () => number = Math.random, trust: number = FUND.trust): Talk {
  const pick = (n: number) => Math.min(n - 1, Math.floor(random() * n));
  const main = TOPICS[pick(TOPICS.length)]!;
  const rest = TOPICS.filter((x) => x !== main);
  const second = rest[pick(rest.length)]!;
  const limit = FUND.limit + (pick(FUND.steps) + Math.max(1, trust) - FUND.trust) * FUND.step;
  return { main, second, line: pick(FUND.lines), limit, offer: FUND.offer, patience: FUND.patience, asked: [], argued: [], reply: 'open', topic: main, status: 'talk' };
}

const tire = (t: Talk, by: number): Talk => {
  const patience = Math.max(0, t.patience - by);
  return { ...t, patience, ...(patience ? {} : { status: 'left' as const }) };
};
const isFact = (x: Topic | Fact): x is Fact => (FACTS as readonly string[]).includes(x);
const matters = (t: Talk, topic: Topic) => topic === t.main || topic === t.second;

/** A question takes a little patience. It shows whether something worries the partner, or gives a fact about the work. */
export function ask(t: Talk, topic: Topic | Fact): Talk {
  if (t.status !== 'talk' || t.asked.includes(topic)) return t;
  return tire({ ...t, asked: [...t.asked, topic], topic, reply: isFact(topic) ? 'fact' : matters(t, topic) ? 'yes' : 'no' }, 1);
}

/** A promise about what worries the partner makes the work worth more to them; any other only annoys. */
export function argue(t: Talk, topic: Topic): Talk {
  if (t.status !== 'talk' || t.argued.includes(topic)) return t;
  const next = { ...t, argued: [...t.argued, topic], topic };
  if (!matters(t, topic)) return tire({ ...next, reply: 'miss' }, 2);
  const by = topic === t.main ? FUND.main : FUND.second;
  // Half of it, more or less, goes into the offer at once.
  return { ...next, reply: 'agree', limit: t.limit + by, offer: t.offer + by - FUND.step };
}

/** The player names a price. Close to the limit the partner bargains, far above it they lose patience. */
export function name(t: Talk, price: number): Talk {
  if (t.status !== 'talk' || price < t.offer) return t;
  if (price <= t.limit) return { ...t, offer: price, status: 'deal' };
  const near = price - t.limit <= FUND.near;
  return tire({ ...t, reply: near ? 'bit' : 'much' }, near ? 1 : 2);
}

/** The most this partner could have paid: worth knowing afterwards. */
export const bestOf = (t: Talk) =>
  t.limit + (t.argued.includes(t.main) ? 0 : FUND.main) + (t.argued.includes(t.second) ? 0 : FUND.second);
