'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { fetchCoop, sendCoop } from '@/components/farm/remote';
import type { Coop, CoopError, CoopRequest } from '@/game/farm/coop';
import type { FarmAction, FarmState } from '@/game/farm/engine';

const EVERY = 60_000;
/** The game tells the server what the player did within ten seconds; a little later there may be news. */
const AFTER_SYNC = 13_000;

export type CoopDesk = {
  coop: Coop | null;
  /** Resolves to the reason when the answer is no. */
  send: (request: CoopRequest) => Promise<CoopError | null>;
  reload: () => void;
};

/** Joint work with other players. Without an account, or while the server has no answer, there is none. */
export function useCoop(account: boolean, state: FarmState, now: number, act: (action: FarmAction) => void): CoopDesk {
  const [coop, setCoop] = useState<Coop | null>(null);
  const alive = useRef(true);
  /** Only the latest answer counts. */
  const turn = useRef(0);

  const reload = useCallback(() => {
    const mine = ++turn.current;
    fetchCoop()
      .then((c) => alive.current && mine === turn.current && setCoop(c))
      .catch(() => {});
  }, []);

  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
    };
  }, []);

  useEffect(() => {
    if (!account) return setCoop(null);
    reload();
    const look = () => document.visibilityState === 'visible' && reload();
    const id = window.setInterval(look, EVERY);
    document.addEventListener('visibilitychange', look);
    return () => {
      window.clearInterval(id);
      document.removeEventListener('visibilitychange', look);
    };
  }, [account, reload]);

  // The own half is released or the contract is closed: ask again once the server knows.
  const step = `${state.joint?.id}:${state.joint?.released}:${state.joint?.lost}`;
  const seen = useRef(step);
  useEffect(() => {
    if (!account || seen.current === step) return;
    seen.current = step;
    const id = window.setTimeout(reload, AFTER_SYNC);
    return () => window.clearTimeout(id);
  }, [account, step, reload]);

  // Agreed with the partner, but not in this company yet: also when the partner accepted while the game was closed.
  const started = useRef(new Set<string>());
  const joint = coop?.joint;
  useEffect(() => {
    if (!joint || state.joint || joint.mineDone || joint.both != null || now >= joint.terms.dueAt || started.current.has(joint.terms.id)) return;
    started.current.add(joint.terms.id);
    act({ type: 'JOINT_START', joint: joint.terms });
  }, [joint, state.joint, now, act]);

  const send = useCallback(async (request: CoopRequest) => {
    const res = await sendCoop(request).catch(() => 'failed' as const);
    if (typeof res === 'string') return res;
    turn.current += 1;
    if (alive.current) setCoop(res);
    return null;
  }, []);

  return { coop, send, reload };
}
