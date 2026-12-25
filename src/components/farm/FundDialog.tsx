'use client';

import { useState } from 'react';
import { Trust } from '@/components/farm/BigDialog';
import { useFarmText } from '@/components/farm/farmPanels';
import { needLines } from '@/components/farm/Needs';
import { BIG, FUND, type FarmRole } from '@/game/farm/catalog';
import { fundOpen, fundPrice, fundTime, fundTrust, fundWait, fundWork, needsOf, type FarmAction, type FarmState } from '@/game/farm/engine';
import { argue, ask, bestOf, name as call, openTalk, FACTS, TOPICS, type Fact, type Talk } from '@/game/farm/fund';
import { personStyle, pxUrl } from '@/render/pixelArt';

const PARTNERS: [string, FarmRole][] = [['Nina', 'accountant'], ['Petr', 'sales'], ['Olga', 'hr'], ['Jakub', 'recruiter']];
const MOVES = ['ask', 'argue', 'price'] as const;

/** The mini-game of the venture fund: find out what worries the partner, answer it, then name a price. */
export function FundDialog({ state, now, act, onClose }: { state: FarmState; now: number; act: (action: FarmAction) => void; onClose: () => void }) {
  const { t, fmt, time } = useFarmText();
  const say = (key: string, params?: Record<string, string | number>) => t(`farm.fund.${key}`, params);
  const [talk, setTalk] = useState<Talk | null>(null);
  const [move, setMove] = useState<(typeof MOVES)[number]>('ask');
  const [price, setPrice] = useState(100);
  /** Whether this talk is about real work: only the first one of the day is. */
  const [real, setReal] = useState(true);
  const [who, setWho] = useState(0);
  const [partner, role] = PARTNERS[who]!;
  const open = fundOpen(state, now);
  const work = fundWork(state, now);
  const sum = (pct: number) => fmt(fundPrice(state, now, pct));
  const trust = fundTrust(state);
  const closed = !open && !trust;
  const facts: Record<Fact, string> = {
    team: say('fact.team', { crew: needLines(t, needsOf(work)).join(', ') }),
    due: say('fact.due', { time: time(fundTime(work.kind)) }),
  };
  const known = FACTS.filter((x) => talk?.asked.includes(x));
  /** Without what the partner is saying right now. */
  const noted = known.filter((x) => talk?.reply !== 'fact' || talk.topic !== x);
  const unasked = FACTS.filter((x) => !talk?.asked.includes(x));
  const playing = talk?.status === 'talk';

  const go = (next: Talk) => {
    setTalk(next);
    setPrice((p) => Math.max(p, next.offer));
    if (next.status !== 'talk' && real) act({ type: 'FUND', price: next.status === 'deal' ? next.offer : 0 });
  };
  const start = () => {
    setReal(open);
    setWho(Math.floor(Math.random() * PARTNERS.length));
    setMove('ask');
    setPrice(100);
    setTalk(openTalk(Math.random, trust));
  };

  const line = (x: Talk) => (x.reply === 'fact' ? facts[x.topic as Fact] : x.reply === 'open' ? say(`opening.${x.main}${x.line + 1}`) : x.reply === 'yes' || x.reply === 'no' ? say(`${x.reply}.${x.topic}`) : say(x.reply));
  const unsaid = talk ? [talk.main, talk.second].filter((x) => !talk.argued.includes(x)) : [];
  const more = (pct: number) => say(pct >= 100 ? 'above' : 'below', { n: Math.abs(pct - 100) });

  return (
    <div className="overlay" role="dialog" aria-modal="true" aria-label={say('title')}>
      <div className="dialog small barista fund">
        <header>
          <h2>{say('title')}</h2>
          {playing && (
            <span className="patience" role="img" aria-label={`${say('patience')}: ${talk.patience}/${FUND.patience}`}>
              {say('patience')}
              {Array.from({ length: FUND.patience }, (_, i) => (
                <i key={i} className={i < talk.patience ? 'on' : undefined} />
              ))}
            </span>
          )}
        </header>
        <div className="cafe" style={{ backgroundImage: `url(${pxUrl('fund/room')})` }}>
          {talk?.status !== 'left' && <i key={talk ? talk.patience : 'start'} className={`px cafe-person ${talk && talk.patience < FUND.patience && talk.reply !== 'yes' && talk.reply !== 'no' && playing ? 'is-wrong' : ''}`} style={personStyle(role, partner, 2)} />}
          <div className="cafe-counter" style={{ backgroundImage: `url(${pxUrl('fund/table')})` }} />
        </div>
        {playing ? (
          <>
            <p className="fund-line" role="status">
              <b>{partner}:</b> {line(talk)}
            </p>
            <p className="fund-offer">
              {say('offer')} <b>{sum(talk.offer)}</b> <span className="meta">{more(talk.offer)}</span>
            </p>
            {noted.length > 0 && <p className="meta">{noted.map((x) => facts[x]).join(' ')}</p>}
            <div className="fund-moves" role="group">
              {MOVES.map((m) => (
                <button key={m} type="button" className={`btn-ghost${m === move ? ' is-active' : ''}`} aria-pressed={m === move} onClick={() => setMove(m)}>
                  {say(`moves.${m}`)}
                </button>
              ))}
            </div>
            {move === 'price' ? (
              <div className="fund-price">
                <button type="button" className="btn-ghost" aria-label={say('less')} disabled={price <= talk.offer} onClick={() => setPrice(Math.max(talk.offer, price - FUND.step))}>
                  −
                </button>
                <span>
                  <b>{sum(price)}</b>
                  <span className="meta">{more(price)}</span>
                </span>
                <button type="button" className="btn-ghost" aria-label={say('more')} disabled={price >= FUND.top} onClick={() => setPrice(Math.min(FUND.top, price + FUND.step))}>
                  +
                </button>
                <button type="button" className="btn block" onClick={() => go(call(talk, price))}>
                  {say(price === talk.offer ? 'accept' : 'propose', { sum: sum(price) })}
                </button>
              </div>
            ) : (
              <div className="fund-topics">
                {(move === 'ask' ? [...FACTS, ...TOPICS] : TOPICS).map((x) => (
                  <button
                    key={x}
                    type="button"
                    className="btn-ghost"
                    disabled={(talk[move === 'ask' ? 'asked' : 'argued'] as string[]).includes(x)}
                    onClick={() => go(move === 'ask' ? ask(talk, x) : argue(talk, x as (typeof TOPICS)[number]))}
                  >
                    {say(`${move}.${x}`)}
                  </button>
                ))}
              </div>
            )}
            <p className={talk.patience === 1 ? 'need' : 'meta'}>{say(talk.patience === 1 ? 'last' : `cost.${move}`)}</p>
          </>
        ) : talk ? (
          <div className="cafe-text" role="status">
            <p>
              <b>{talk.status === 'deal' ? say('deal', { sum: sum(talk.offer) }) : say('left', { name: partner })}</b>
            </p>
            {talk.status === 'deal' && <p className={talk.offer >= 100 ? 'fit' : undefined}>{more(talk.offer)}</p>}
            <p>{say(talk.status === 'deal' && talk.offer === bestOf(talk) ? 'top' : 'could', { sum: sum(bestOf(talk)) })}</p>
            {unsaid.length > 0 && <p>{say('unsaid', { what: unsaid.map((x) => `«${say(`argue.${x}`)}»`).join(', ') })}</p>}
            {real && talk.status === 'deal' && unasked.length > 0 && <p className="need">{say('unasked', { what: unasked.map((x) => `«${say(`ask.${x}`)}»`).join(', ') })}</p>}
            {real && (
              <p>
                {talk.status === 'deal' ? known.map((x) => facts[x]).join(' ') : say('annoyed')} {t('farm.big.trust')} <Trust mood={trust} />
              </p>
            )}
            <p className="meta">{say(!real ? 'practice' : talk.status === 'deal' ? 'added' : closed ? 'closed' : 'tomorrow', { n: fundWait(state, now) })}</p>
          </div>
        ) : (
          <div className="cafe-text">
            <p>{say('intro')}</p>
            <ol>
              {['how1', 'how2', 'how3'].map((k) => (
                <li key={k}>{say(k)}</li>
              ))}
            </ol>
            <p>
              {say('work')} <b>{t(`farm.projects.${work.kind}`)}</b>, {t(`farm.field.names.${work.domain}`)}. {say('usual')} <b>{sum(100)}</b>.
            </p>
            <p>
              {t('farm.big.trust')} <Trust mood={trust} /> <span className="meta">{say('rule', { pct: Math.round((1 - BIG.late) * 100) })}</span>
            </p>
          </div>
        )}
        {!playing && (
          <>
            {!open && !talk && <p className="meta">{say(closed ? 'closed' : 'done', { n: fundWait(state, now) })}</p>}
            <button type="button" className={talk ? 'btn-ghost block' : 'btn block'} onClick={start}>
              {say(open ? 'start' : 'train')}
            </button>
          </>
        )}
        <button type="button" className="btn-ghost block" onClick={onClose}>
          {t('farm.city.close')}
        </button>
      </div>
    </div>
  );
}
