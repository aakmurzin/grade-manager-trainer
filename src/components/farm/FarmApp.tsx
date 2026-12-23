'use client';

import { useCallback, useEffect, useReducer, useRef, useState } from 'react';
import { useSession } from 'next-auth/react';
import { BrandLogo } from '@/components/BrandLogo';
import { CompanyChoice } from '@/components/farm/CompanyChoice';
import { FarmShell } from '@/components/farm/FarmShell';
import { fetchSave, pushActions, putCompany } from '@/components/farm/remote';
import { AWAY_MS } from '@/game/farm/catalog';
import { createFarm, farmReducer, type FarmAction, type FarmState, type News } from '@/game/farm/engine';
import {
  FARM_KEY,
  accountKey,
  dropGuestFarm,
  isStarted,
  loadGame,
  parseGame,
  resumeFarm,
  saveGame,
  type Game,
} from '@/game/farm/save';
import { MAX_BATCH, fingerprint, replayAll, type RemoteSave, type TimedAction } from '@/game/farm/sync';
import { useLocale } from '@/i18n/LocaleProvider';

export type Away = { ms: number; news: News };
type Action =
  | TimedAction
  | { type: 'LOAD'; game: Game }
  /** The server took everything up to `last`; `farm` is its own result when ours differs. */
  | { type: 'SYNCED'; last: TimedAction; rev: number; farm?: FarmState };

const SYNC_MS = 10_000;
/** Send early: browsers drop requests over 64 KB when the page is closing. */
const SYNC_SOON = 300;

function reducer(game: Game | null, action: Action): Game | null {
  if (action.type === 'LOAD') return action.game;
  if (!game) return game;
  if (action.type === 'SYNCED') {
    const i = game.queue.indexOf(action.last);
    // Another tab or device has replaced the game while the answer was on its way.
    if (i < 0) return game;
    const queue = game.queue.slice(i + 1);
    return { rev: action.rev, queue, farm: action.farm ? replayAll(action.farm, queue) : game.farm };
  }
  const farm = farmReducer(game.farm, action);
  if (action.type === 'TICK' || game.rev == null) return farm === game.farm ? game : { ...game, farm };
  return { ...game, farm, queue: [...game.queue, action] };
}

/** Owns the clock and the save of the farm. */
export function FarmApp() {
  const { data: auth, status } = useSession();
  const { t } = useLocale();
  const [game, dispatch] = useReducer(reducer, null);
  const [now, setNow] = useState(0);
  const [away, setAway] = useState<Away | null>(null);
  const [choice, setChoice] = useState<{ mine: FarmState; saved: RemoteSave } | null>(null);
  const [failed, setFailed] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  /** Grows to try again: loading the save, or sending actions. */
  const [loadTry, setLoadTry] = useState(0);
  const [syncTry, setSyncTry] = useState(0);
  const latest = useRef(game);
  latest.current = game;
  /** Game that came from another tab, which has already saved it. */
  const foreign = useRef<Game | null>(null);
  /** Where this game is kept in the browser. */
  const key = useRef(FARM_KEY);
  /** Accounts live by the server's clock. */
  const skew = useRef(0);
  const syncing = useRef(false);

  const clock = useCallback(() => Date.now() + skew.current, []);
  const act = useCallback(
    (action: FarmAction) => {
      const at = clock();
      setNow(at);
      dispatch({ ...action, at });
    },
    [clock],
  );

  const comeBack = useCallback(
    (saved: Game) => {
      const at = clock();
      const { state: farm, awayMs } = resumeFarm(saved.farm, at);
      setNow(at);
      dispatch({ type: 'LOAD', game: { ...saved, farm } });
      if (awayMs > AWAY_MS && Object.values(farm.news).some((n) => n > 0)) {
        setAway({ ms: awayMs, news: farm.news });
      }
      dispatch({ type: 'SEEN_NEWS', at });
    },
    [clock],
  );

  const sync = useCallback(
    async (closing = false) => {
      const g = latest.current;
      if (!g || g.rev == null || !g.queue.length || syncing.current) return;
      // A hidden tab only mirrors the one being played.
      if (!closing && document.visibilityState === 'hidden') return;
      syncing.current = true;
      try {
        const actions = g.queue.slice(0, MAX_BATCH);
        const last = actions.at(-1)!;
        const all = actions.length === g.queue.length;
        const res = await pushActions(
          g.rev,
          // The closing tick brings the server to the same moment, so the results can be compared.
          all ? [...actions, { type: 'TICK', at: g.farm.now }] : actions,
          all ? fingerprint(g.farm) : undefined,
          closing,
        );
        if (res.conflict) {
          const { now: savedAt } = res.conflict.state;
          if (g.queue.some((a) => a.type !== 'SEEN_NEWS' && a.at > savedAt)) setNotice('elsewhere');
          comeBack({ farm: res.conflict.state, rev: res.conflict.rev, queue: [] });
        } else {
          dispatch({ type: 'SYNCED', last, rev: res.rev, farm: res.state });
        }
        setNotice((n) => (n === 'offline' ? null : n));
      } catch {
        // Nothing is lost: the queue stays in this browser until the server answers.
        setNotice('offline');
      } finally {
        syncing.current = false;
        setSyncTry((n) => n + 1);
      }
    },
    [comeBack],
  );

  // undefined: not known yet.
  const userId = status === 'loading' ? undefined : (auth?.user?.id ?? null);

  useEffect(() => {
    if (userId === undefined) return;
    let stale = false;
    const playAsGuest = () => {
      skew.current = 0;
      key.current = FARM_KEY;
      const at = Date.now();
      comeBack(loadGame(FARM_KEY, at) ?? { farm: createFarm(at), rev: null, queue: [] });
    };
    const playSaved = (save: RemoteSave) => {
      key.current = accountKey(userId!);
      const mine = loadGame(key.current, clock());
      // Something the server has not heard yet, done on top of exactly what it has.
      const ahead = mine?.rev === save.rev && mine.queue.length > 0;
      comeBack(ahead ? mine : { farm: save.state, rev: save.rev, queue: [] });
    };
    const open = async () => {
      setFailed(false);
      setChoice(null);
      if (userId === null) return playAsGuest();
      const cached = loadGame(accountKey(userId), Date.now());
      try {
        const asked = Date.now();
        const res = await fetchSave();
        if (stale) return;
        if (res.off) return playAsGuest();
        skew.current = res.now - (asked + Date.now()) / 2;
        const guest = loadGame(FARM_KEY, clock())?.farm;
        if (res.save) {
          if (guest && isStarted(guest)) setChoice({ mine: guest, saved: res.save });
          else playSaved(res.save);
          return;
        }
        const put = await putCompany(guest ?? null, null);
        if (stale) return;
        if (!put) {
          playAsGuest();
          return setNotice('refused');
        }
        // Taken by the same company: an earlier answer got lost.
        const same = !!guest && fingerprint(guest) === fingerprint(put.save.state);
        if (put.taken && guest && isStarted(guest) && !same) return setChoice({ mine: guest, saved: put.save });
        dropGuestFarm();
        playSaved(put.save);
      } catch {
        if (stale) return;
        if (!cached) return setFailed(true);
        key.current = accountKey(userId);
        comeBack(cached);
      }
    };
    void open();
    return () => {
      stale = true;
    };
  }, [userId, loadTry, comeBack, clock]);

  const choose = async (keep: 'mine' | 'saved') => {
    if (!choice || !userId) return;
    let save = choice.saved;
    if (keep === 'mine') {
      const res = await putCompany(choice.mine, save.rev);
      if (!res) throw new Error('Company refused');
      // Somebody played the account meanwhile: ask again, with the fresh numbers.
      if (res.taken) return setChoice({ ...choice, saved: res.save });
      save = res.save;
    }
    dropGuestFarm();
    key.current = accountKey(userId);
    setChoice(null);
    comeBack({ farm: save.state, rev: save.rev, queue: [] });
  };

  const restart = async () => {
    if (game?.rev == null) return dispatch({ type: 'LOAD', game: { farm: createFarm(clock()), rev: null, queue: [] } });
    try {
      const put = await putCompany(null, game.rev);
      if (put) comeBack({ farm: put.save.state, rev: put.save.rev, queue: [] });
    } catch {
      setNotice('offline');
    }
  };

  useEffect(() => {
    const id = window.setInterval(() => act({ type: 'TICK' }), 1000);
    const save = () => {
      if (latest.current) saveGame(key.current, latest.current, true, clock());
    };
    const onVisibility = () => {
      if (document.visibilityState === 'hidden') {
        save();
        act({ type: 'SEEN_NEWS' });
        void sync(true);
      } else if (latest.current) {
        comeBack(latest.current);
        // Ask right away: the company may have moved on, on another device.
        window.setTimeout(() => void sync(), 0);
      }
    };
    const onPageHide = () => {
      if (document.visibilityState === 'visible') save();
    };
    const onStorage = (e: StorageEvent) => {
      if (e.key !== key.current) return;
      const other = parseGame(e.newValue, clock());
      if (!other) return;
      foreign.current = other;
      dispatch({ type: 'LOAD', game: other });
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
      void sync(true);
    };
  }, [act, clock, comeBack, sync]);

  useEffect(() => {
    if (!game || game === foreign.current) return;
    const id = window.setTimeout(
      () => saveGame(key.current, game, document.visibilityState === 'visible', clock()),
      300,
    );
    return () => window.clearTimeout(id);
  }, [game, clock]);

  // Counts from the first unsent action, so constant tapping cannot put it off.
  const waiting = !!game?.queue.length;
  const offline = notice === 'offline';
  const crowded = (game?.queue.length ?? 0) >= SYNC_SOON;
  useEffect(() => {
    if (!waiting) return;
    const id = window.setTimeout(() => void sync(), crowded && !offline ? 1000 : SYNC_MS);
    return () => window.clearTimeout(id);
  }, [waiting, crowded, offline, syncTry, sync]);

  useEffect(() => {
    if (notice !== 'elsewhere') return;
    const id = window.setTimeout(() => setNotice(null), 6000);
    return () => window.clearTimeout(id);
  }, [notice]);

  if (choice) return <CompanyChoice mine={choice.mine} saved={choice.saved.state} onChoose={choose} />;
  if (failed || !game) {
    return (
      <main className="splash">
        <BrandLogo size="md" />
        {failed && (
          <>
            <p>{t('farm.account.loadFailed')}</p>
            <button type="button" className="btn" onClick={() => setLoadTry((n) => n + 1)}>
              {t('farm.account.retry')}
            </button>
          </>
        )}
      </main>
    );
  }
  return (
    <FarmShell
      state={game.farm}
      now={Math.max(now, game.farm.now)}
      act={act}
      away={away}
      onAwayClose={() => setAway(null)}
      onRestart={() => void restart()}
      account={game.rev != null}
      notice={notice}
    />
  );
}
