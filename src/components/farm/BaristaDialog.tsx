'use client';

import { useEffect, useState } from 'react';
import { INGREDIENTS, empty, isOver, openShift, pass, pour, serve, starsFor, type Guest, type Ingredient, type Shift } from '@/game/farm/barista';
import { BARISTA, type FarmRole } from '@/game/farm/catalog';
import { baristaToday, type FarmAction, type FarmState } from '@/game/farm/engine';
import { useLocale } from '@/i18n/LocaleProvider';
import { personStyle, pxUrl } from '@/render/pixelArt';

/* eslint-disable @next/next/no-img-element -- tiny pixel sprites, no optimizer needed */

/** People of the town. A name is a face, a role is clothes. */
const TOWN: [string, FarmRole][] = [
  ['Den', 'dev'], ['Olga', 'hr'], ['Petr', 'sales'], ['Nastya', 'designer'], ['Sam', 'support'], ['Alina', 'marketer'],
  ['Ivan', 'devops'], ['Nina', 'accountant'], ['Igor', 'team_lead'], ['Maria', 'qa'], ['Jakub', 'recruiter'], ['Kate', 'lead_gen'],
];
const STEP = 100;
/** Seconds left that fill the whole bar, so bars of different guests can be compared. */
const FULL = 17;
const SOON = 5;
const LATER = 10;

type Result = { served: number; stars: number; gain: number };

/** The mini-game of the café: a short shift behind the counter brings the whole team coffee, once a day. */
export function BaristaDialog({ state, now, act, onClose }: { state: FarmState; now: number; act: (action: FarmAction) => void; onClose: () => void }) {
  const { t } = useLocale();
  const say = (key: string, params?: Record<string, string | number>) => t(`farm.barista.${key}`, params);
  const [shift, setShift] = useState<Shift | null>(null);
  const [first, setFirst] = useState(0);
  const [result, setResult] = useState<Result | null>(null);
  const today = baristaToday(state, now);
  const playing = !!shift && !result;

  useEffect(() => {
    if (!playing) return;
    let last = performance.now();
    const timer = window.setInterval(() => {
      const at = performance.now();
      // A hidden tab ticks rarely, so the café waits for the player there.
      const seconds = Math.min(at - last, 2 * STEP) / 1000;
      last = at;
      setShift((s) => s && pass(s, seconds));
    }, STEP);
    return () => window.clearInterval(timer);
  }, [playing]);

  const over = playing && isOver(shift);
  useEffect(() => {
    if (!over || !shift) return;
    const stars = starsFor(shift.served);
    setResult({ served: shift.served, stars, gain: Math.max(0, BARISTA.mood[stars]! - BARISTA.mood[today]!) });
    if (stars > today) act({ type: 'BARISTA', served: shift.served });
  }, [over, shift, today, act]);

  const start = () => {
    setResult(null);
    setFirst(Math.floor(Math.random() * TOWN.length));
    setShift(openShift());
  };

  return (
    <div className="overlay" role="dialog" aria-modal="true" aria-label={say('title')}>
      <div className="dialog small barista">
        <header>
          <h2>{say('title')}</h2>
          {playing && <strong>{say('score', { n: shift.served, all: BARISTA.guests })}</strong>}
        </header>
        <div className="cafe" style={{ backgroundImage: `url(${pxUrl('cafe/room')})` }}>
          {playing && shift.places.map((g, i) => <Place key={g ? g.n : `free${i}`} guest={g} first={first} place={i} ready={!!shift.cup.length} onServe={() => setShift((s) => s && serve(s, i))} />)}
          <div className="cafe-counter" style={{ backgroundImage: `url(${pxUrl('cafe/counter')})` }} />
        </div>
        {playing ? (
          <div className="cafe-bar">
            <div className="cafe-cup">
              <Cup what={shift.cup} />
              <button type="button" className="btn-ghost" disabled={!shift.cup.length} onClick={() => setShift((s) => s && empty(s))}>
                {say('empty')}
              </button>
            </div>
            <div className="cafe-taps">
              {INGREDIENTS.map((k) => (
                <button key={k} type="button" className="btn-ghost" disabled={shift.cup.includes(k)} onClick={() => setShift((s) => s && pour(s, k))}>
                  <img className="px" src={pxUrl(`cafe/${k}`)} alt="" />
                  {say(k)}
                </button>
              ))}
            </div>
          </div>
        ) : result ? (
          <div className="cafe-text" role="status">
            <span className="stars" role="img" aria-label={`${result.stars}/${BARISTA.stars.length}`}>
              {BARISTA.stars.map((n, i) => (
                <span key={n} className={i < result.stars ? 'on' : undefined}>
                  ★
                </span>
              ))}
            </span>
            <p>
              <b>{say('score', { n: result.served, all: BARISTA.guests })}</b>
            </p>
            <p className={result.gain ? 'fit' : undefined}>{result.gain ? say('gain', { n: result.gain }) : say(result.stars ? 'same' : 'none')}</p>
            <p className="meta">{say('tip')}</p>
          </div>
        ) : (
          <div className="cafe-text">
            <p>{say('intro')}</p>
            <ol>
              {['how1', 'how2', 'how3'].map((k) => (
                <li key={k}>{say(k)}</li>
              ))}
            </ol>
            <ul>
              {BARISTA.stars.map((n, i) => (
                <li key={n}>{say('prize', { n, mood: BARISTA.mood[i + 1]! })}</li>
              ))}
            </ul>
          </div>
        )}
        {!playing && (
          <>
            {today > 0 && !result && <p className="meta">{today < BARISTA.stars.length ? say('today', { n: today, all: BARISTA.stars.length }) : say('done')}</p>}
            <button type="button" className="btn block" onClick={start}>
              {say(result ? 'again' : 'start')}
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

function Place({ guest, first, place, ready, onServe }: { guest: Guest | null; first: number; place: number; ready: boolean; onServe: () => void }) {
  const { t } = useLocale();
  const [shakes, setShakes] = useState(0);
  if (!guest) return null;
  const [name, role] = TOWN[(first + guest.n) % TOWN.length]!;
  const { left, mood, order } = guest;
  const hurry = left < SOON ? 'soon' : left < LATER ? 'later' : 'calm';
  const wants = order.map((k) => t(`farm.barista.${k}`)).join(' + ');
  return (
    <button
      type="button"
      className={`cafe-guest is-${mood}`}
      style={{ left: `${(place * 100) / 3}%` }}
      aria-label={t('farm.barista.guest', { wants, n: Math.ceil(left) })}
      disabled={mood !== 'waits'}
      onClick={() => {
        // A right drink sends the guest away, so only a wrong one is seen to shake.
        if (ready) setShakes((n) => n + 1);
        onServe();
      }}
    >
      <span className="cafe-order">
        {mood === 'waits' ? order.map((k) => <img key={k} className="px" src={pxUrl(`cafe/${k}`)} alt="" />) : <img className="px" src={pxUrl(mood === 'happy' ? 'ui/heart_green' : 'ui/stress')} alt="" />}
      </span>
      {mood === 'waits' && (
        <span className={`cafe-wait is-${hurry}`}>
          <i style={{ width: `${Math.min(100, (left / FULL) * 100)}%` }} />
        </span>
      )}
      <i key={shakes} className={`px cafe-person ${shakes && mood === 'waits' ? 'is-wrong' : ''}`} style={personStyle(role, name, 2)} />
    </button>
  );
}

function Cup({ what }: { what: Ingredient[] }) {
  const { t } = useLocale();
  return (
    <span className="cup" role="img" aria-label={what.map((k) => t(`farm.barista.${k}`)).join(' + ') || t('farm.barista.cup')}>
      {what.map((k) => (
        <i key={k} className={`is-${k}`} />
      ))}
      <img className="px" src={pxUrl('cafe/cup')} alt="" />
    </span>
  );
}
