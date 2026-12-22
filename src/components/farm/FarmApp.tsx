'use client';

import { useCallback, useEffect, useReducer, useRef, useState } from 'react';
import { BrandLogo } from '@/components/BrandLogo';
import { FarmShell } from '@/components/farm/FarmShell';
import { AWAY_MS } from '@/game/farm/catalog';
import { createFarm, farmReducer, type FarmAction, type FarmState, type News } from '@/game/farm/engine';
import { FARM_KEY, loadFarm, parseFarm, resumeFarm, saveFarm } from '@/game/farm/save';

type Loaded = { type: 'LOAD'; state: FarmState };
export type Away = { ms: number; news: News };

function reducer(state: FarmState | null, action: (FarmAction & { at: number }) | Loaded) {
  if (action.type === 'LOAD') return action.state;
  return state && farmReducer(state, action);
}

/** Owns the clock and the save of the farm. */
export function FarmApp() {
  const [state, dispatch] = useReducer(reducer, null);
  const [now, setNow] = useState(0);
  const [away, setAway] = useState<Away | null>(null);
  const latest = useRef(state);
  latest.current = state;
  /** State that came from another tab, which has already saved it. */
  const foreign = useRef<FarmState | null>(null);

  const act = useCallback((action: FarmAction) => {
    const at = Date.now();
    setNow(at);
    dispatch({ ...action, at });
  }, []);

  const comeBack = useCallback((saved: FarmState) => {
    const at = Date.now();
    const { state: next, awayMs } = resumeFarm(saved, at);
    setNow(at);
    dispatch({ type: 'LOAD', state: next });
    if (awayMs > AWAY_MS && Object.values(next.news).some((n) => n > 0)) {
      setAway({ ms: awayMs, news: next.news });
    }
    dispatch({ type: 'SEEN_NEWS', at });
  }, []);

  // localStorage exists only in the browser.
  useEffect(() => {
    const at = Date.now();
    comeBack(loadFarm(at) ?? createFarm(at));
  }, [comeBack]);

  useEffect(() => {
    const id = window.setInterval(() => act({ type: 'TICK' }), 1000);
    const save = () => {
      if (latest.current) saveFarm(latest.current, true, Date.now());
    };
    const onVisibility = () => {
      if (document.visibilityState === 'hidden') {
        save();
        act({ type: 'SEEN_NEWS' });
      } else if (latest.current) {
        comeBack(latest.current);
      }
    };
    const onPageHide = () => {
      if (document.visibilityState === 'visible') save();
    };
    const onStorage = (e: StorageEvent) => {
      if (e.key !== FARM_KEY) return;
      const other = parseFarm(e.newValue, Date.now());
      if (!other) return;
      foreign.current = other;
      dispatch({ type: 'LOAD', state: other });
    };
    document.addEventListener('visibilitychange', onVisibility);
    window.addEventListener('pagehide', onPageHide);
    window.addEventListener('storage', onStorage);
    return () => {
      window.clearInterval(id);
      document.removeEventListener('visibilitychange', onVisibility);
      window.removeEventListener('pagehide', onPageHide);
      window.removeEventListener('storage', onStorage);
      onPageHide();
    };
  }, [act, comeBack]);

  useEffect(() => {
    if (!state || state === foreign.current) return;
    const id = window.setTimeout(
      () => saveFarm(state, document.visibilityState === 'visible', Date.now()),
      300,
    );
    return () => window.clearTimeout(id);
  }, [state]);

  if (!state) {
    return (
      <main className="splash">
        <BrandLogo size="md" />
      </main>
    );
  }
  return (
    <FarmShell
      state={state}
      now={Math.max(now, state.now)}
      act={act}
      away={away}
      onAwayClose={() => setAway(null)}
      onRestart={() => dispatch({ type: 'LOAD', state: createFarm(Date.now()) })}
    />
  );
}
