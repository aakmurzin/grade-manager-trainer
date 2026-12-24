'use client';

import { useEffect, useRef, useState } from 'react';
import { useFarmText } from '@/components/farm/farmPanels';
import { BILL_LEVEL, HOMES, STYLES, STYLE_FOR, STYLE_HOME } from '@/game/farm/catalog';
import {
  dealOf,
  homeOf,
  homeOffer,
  levelOf,
  moveMs,
  type FarmAction,
  type FarmState,
} from '@/game/farm/engine';
import { SIGN_WIDTH, drawHome, pxUrl, spriteBox } from '@/render/pixelArt';
import { fitText } from '@/render/pixelFont';

/* eslint-disable @next/next/no-img-element -- tiny pixel sprites, no optimizer needed */
/** `sign`: what is written on the building; the Grade logo without it. */
export function HomePicture({ name, sign = '' }: { name: string; sign?: string }) {
  const { w, h } = spriteBox(`homes/${name}`);
  const ref = useRef<HTMLCanvasElement>(null);
  const text = fitText(sign, SIGN_WIDTH);
  useEffect(() => {
    if (!text) return;
    let stale = false;
    drawHome(name, text)
      .then((drawn) => {
        const ctx = ref.current?.getContext('2d');
        if (stale || !ctx) return;
        ctx.clearRect(0, 0, drawn.width, drawn.height);
        ctx.drawImage(drawn, 0, 0);
      })
      .catch(() => console.error('Missing home', name));
    return () => {
      stale = true;
    };
  }, [name, text]);
  if (text) return <canvas ref={ref} key={name} className="px home-picture" width={w} height={h} aria-hidden />;
  return <img className="px home-picture" src={pxUrl(`homes/${name}`)} width={w} height={h} alt="" />;
}

/** The next building: what it gives and costs, or, once it is ready, how to move there. */
export function HomeDialog({
  state,
  act,
  onClose,
}: {
  state: FarmState;
  act: (action: FarmAction) => void;
  onClose: () => void;
}) {
  const { t, fmt, time } = useFarmText();
  // A countdown says 20:00, a plan says 20 min.
  const length = (ms: number) => (ms < 3_600_000 ? `${Math.round(ms / 60_000)} ${t('farm.time.m')}` : time(ms));
  const [movers, setMovers] = useState(false);
  const ready = state.works?.ready;
  const offer = homeOffer(state);
  if (!offer || (state.works && !ready) || state.moving) return null;
  const { home } = offer;
  const now = HOMES[homeOf(state)]!;
  const rents = levelOf(state) >= BILL_LEVEL.rent;
  const name = t(`farm.home.names.n${home}`);
  const done = (action: FarmAction) => {
    act(action);
    onClose();
  };
  const projects = state.projects.filter((p) => p.status === 'doing').length;
  const deals = state.leads.filter((l) => dealOf(state, l.id)).length;
  const price = movers ? offer.movers : offer.self;
  return (
    <div className="overlay" role="dialog" aria-modal="true" aria-label={name} onClick={onClose}>
      <div className="dialog small home-dialog" onClick={(e) => e.stopPropagation()}>
        <h2>{ready ? t('farm.home.when') : name}</h2>
        <HomePicture name={`home${home}`} sign={state.look?.sign} />
        {ready ? (
          <>
            {[false, true].map((x) => (
              <button
                key={String(x)}
                type="button"
                className={`field-card${movers === x ? ' is-active' : ''}`}
                aria-pressed={movers === x}
                onClick={() => setMovers(x)}
              >
                <span>
                  <b>
                    {t(x ? 'farm.home.movers' : 'farm.home.self')} · {fmt(x ? offer.movers : offer.self)}
                  </b>
                  <span className="meta">{t('farm.home.pause', { time: length(moveMs(home, x)) })}</span>
                </span>
              </button>
            ))}
            <p>{t('farm.home.hold', { projects, deals })}</p>
            <button
              type="button"
              className="btn block"
              disabled={state.money < price}
              onClick={() => done({ type: 'MOVE', movers })}
            >
              {state.money < price ? t('farm.home.short', { amount: fmt(price) }) : t('farm.home.go')}
            </button>
          </>
        ) : (
          <>
            <dl className="home-facts">
              <div>
                <dt>{t('farm.home.desks')}</dt>
                <dd>
                  {now.rooms * now.desks} → {offer.rooms * offer.desks}
                </dd>
              </div>
              <div>
                <dt>{t('farm.home.works')}</dt>
                <dd>{length(offer.works)}</dd>
              </div>
              <div>
                <dt>{t('farm.home.move')}</dt>
                <dd>{length(offer.move)}</dd>
              </div>
              <div>
                <dt>{t('farm.home.rent')}</dt>
                <dd>
                  {fmt(now.rent)} → {fmt(offer.rent)}
                </dd>
              </div>
            </dl>
            <p>
              {t('farm.look.newStyles', {
                names: STYLES.filter((s) => STYLE_HOME[s] === home)
                  .map((s) => t(`farm.look.styles.${s}`) + (STYLE_FOR[s] ? ` (${t('farm.look.earned')})` : ''))
                  .join(', '),
              })}
            </p>
            <p>{t(rents ? 'farm.home.both' : 'farm.home.later')}</p>
            <button
              type="button"
              className="btn block"
              disabled={!!offer.needLevel || state.money < offer.cost}
              onClick={() => done({ type: 'START_WORKS' })}
            >
              {offer.needLevel
                ? t('farm.needLevel', { level: offer.needLevel })
                : t('farm.home.buy', { amount: fmt(offer.cost) })}
            </button>
          </>
        )}
        <button type="button" className="btn-ghost block" onClick={onClose}>
          {t('farm.home.wait')}
        </button>
      </div>
    </div>
  );
}
