'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import type { Away } from '@/components/farm/FarmApp';
import { CoachBar, ThreeSteps, WelcomeDialog } from '@/components/farm/Coach';
import { coachStep, isFirstRound, isUntouched } from '@/components/farm/coachStep';
import { coverage, GHOST, heldSize, moveTo, placeAction, preview, settle, type Held } from '@/components/farm/placing';
import { duration, farmScene, unlocksAt, wearOf } from '@/components/farm/farmUi';
import {
  DeskPayback,
  FarmTeamPanel,
  LeadsPanel,
  OfficePanel,
  OrdersPanel,
  PausedNote,
  ProjectsPanel,
} from '@/components/farm/farmPanels';
import { CrewDialog } from '@/components/farm/CrewDialog';
import { MakerDialog, SellerDialog } from '@/components/farm/PickDialog';
import { NameForm } from '@/components/farm/RatingReport';
import { CoopCards, CoopDialog, FriendDialog, GiveDialog, JoinDialog, TreatCards, useInviteCode } from '@/components/farm/CoopDialog';
import { useCoop } from '@/components/farm/useCoop';
import { FieldDialog } from '@/components/farm/FieldDialog';
import { HomeDialog, HomePicture, HousewarmingDialog } from '@/components/farm/HomeDialog';
import { BigDialog } from '@/components/farm/BigDialog';
import { NewsDialog } from '@/components/farm/NewsDialog';
import { CityScreen } from '@/components/farm/CityScreen';
import { TreeDialog } from '@/components/farm/TreeDialog';
import { AwardsDialog, NewDiplomaDialog, useNewDiplomas } from '@/components/farm/AwardsDialog';
import { LookDialog } from '@/components/farm/LookDialog';
import { HoodiesDialog, StreakDialog, utcOffset } from '@/components/farm/StreakDialog';
import { InstallApp } from '@/components/InstallApp';
import { LeaveDialog } from '@/components/farm/LeaveDialog';
import { WeekDialog } from '@/components/farm/WeekDialog';
import { PnlDialog } from '@/components/farm/PnlDialog';
import { ProductDialog } from '@/components/farm/ProductDialog';
import { SurpriseDialog } from '@/components/farm/SurpriseDialog';
import { money } from '@/components/play/format';
import { RoomChips, useFocusRoom } from '@/components/play/RoomChips';
import { useTopInset } from '@/components/play/useTopInset';
import {
  COOP,
  DECOR,
  HOMES,
  HOUR,
  STREAK,
  WELCOME,
  levelReward,
  NEW_YEAR,
  canTurn,
  isGiven,
  isKitchen,
  xpFor,
  type DecorKind,
  type GoalMetric,
} from '@/game/farm/catalog';
import {
  canEnjoy,
  canPlaceDecor,
  deskSpots,
  nextSpots,
  type DecorItem,
  comfortOf,
  crewFor,
  currentGoal,
  dealOf,
  debtOf,
  decorRefund,
  deskCount,
  deskOffer,
  heldBy,
  homeOf,
  homeOffer,
  isDown,
  isFree,
  isLive,
  levelOf,
  salesFor,
  streakOf,
  treeWaits,
  trainingFor,
  weekToShow,
  leaveAsks,
  type FarmAction,
  type FarmState,
  type JointOffer,
} from '@/game/farm/engine';
import { ReleaseDialog, useNewReleases } from '@/components/farm/ReleaseDialog';
import { RELEASES } from '@/game/farm/releases';
import { isPhone } from '@/components/play/isPhone';
import { GradeLink } from '@/components/GradeLink';
import { useLocale } from '@/i18n/LocaleProvider';
import { OfficeCanvas } from '@/render/OfficeCanvas';
import { pxUrl } from '@/render/pixelArt';
import type { Earned } from '@/render/scene';

const TABS = ['leads', 'projects', 'orders', 'team', 'office'] as const;
type Tab = (typeof TABS)[number];
const TAB_ICON: Record<Tab, string> = {
  leads: 'nav_sales',
  projects: 'nav_tasks',
  orders: 'nav_orders',
  team: 'nav_team',
  office: 'nav_office',
};
/** From this level on the goals speak for themselves. */
const HINTS_UNTIL = 9;
/** Where the current goal gets done. */
const GOAL_TAB: Record<GoalMetric, Tab> = {
  won: 'leads',
  released: 'projects',
  collected: 'projects',
  apps: 'projects',
  level: 'projects',
  orders: 'orders',
  devs: 'team',
  team: 'team',
  trained: 'team',
  desks: 'office',
  decor: 'office',
  comfort: 'office',
  rooms: 'office',
  home: 'office',
};

/* eslint-disable @next/next/no-img-element -- tiny pixel sprites, no optimizer needed */
export function FarmShell({
  state,
  now,
  act,
  away,
  onAwayClose,
  onRestart,
  account,
  notice,
}: {
  state: FarmState;
  now: number;
  act: (action: FarmAction) => void;
  away: Away | null;
  onAwayClose: () => void;
  onRestart: () => void;
  /** The company is saved in an account, not just in this browser. */
  account: boolean;
  /** Something about saving the player should know: key in `farm.account.notice`. */
  notice: string | null;
}) {
  const { t, locale } = useLocale();
  const fmt = (n: number) => money(n, locale);
  const [tab, setTab] = useState<Tab>('leads');
  /** Phone only: whether the list covers the office. The desktop sidebar ignores it. */
  const [open, setOpen] = useState(() => !isPhone());
  const [help, setHelp] = useState(false);
  const decorName = (kind: DecorKind) => t(isKitchen(kind) ? 'farm.kitchen.title' : `decor.${kind}`);
  const [pnl, setPnl] = useState(false);
  const [field, setField] = useState(false);
  const [welcomed, setWelcomed] = useState(false);
  const [surprise, setSurprise] = useState(false);
  const [asker, setAsker] = useState<string | null>(null);
  const asking = leaveAsks(state)[0];
  const leaving = state.staff.find((p) => p.id === asker && p.leave && !p.leave.ok);
  const [home, setHome] = useState(false);
  const [big, setBig] = useState(false);
  // Opens by itself once for every question: a big client is worth a look at once.
  const deal = state.big?.status === 'work' ? undefined : state.big;
  const dealId = deal?.id;
  useEffect(() => setBig(!!dealId), [dealId]);
  /** The stage of the big contract people are being picked for. */
  const [stage, setStage] = useState<string | null>(null);
  const picking = state.projects.find((p) => p.id === stage && p.status === 'ready');
  /** The client or the project another person is being picked for. */
  const [choice, setChoice] = useState<string | null>(null);
  const client = state.leads.find((l) => l.id === choice && !dealOf(state, l.id));
  const job = state.projects.find((p) => p.id === choice && p.status === 'ready' && !p.load);
  const [product, setProduct] = useState(false);
  const [dressing, setDressing] = useState(false);
  const [city, setCity] = useState(false);
  /** The city opens with the search for a player. */
  const [searching, setSearching] = useState(false);
  const closeCity = useCallback(() => {
    setCity(false);
    setSearching(false);
  }, []);
  const [hoodies, setHoodies] = useState(false);
  const [awards, setAwards] = useState(false);
  const [diplomas, closeDiplomas] = useNewDiplomas(state);
  const [releases, closeReleases] = useNewReleases(!state.field);
  /** The list of updates opened from the help. */
  const [updates, setUpdates] = useState(false);
  /** The address to ask about marketing emails for; null when there is nothing to ask. */
  /** An account made with Google has no company name yet, and without it the company is not in the city or the rating. */
  const [nameless, setNameless] = useState(false);
  useEffect(() => {
    if (!account || askedNameLately()) return;
    let stale = false;
    fetch('/api/me')
      .then((r) => (r.ok ? r.json() : null))
      .then((me: { companyName?: string | null } | null) => !stale && me?.companyName === null && setNameless(true))
      .catch(() => {});
    return () => {
      stale = true;
    };
  }, [account]);
  const [askNews, setAskNews] = useState<string | null>(null);
  const weekDone = account && !!state.wardrobe?.includes('grade');
  useEffect(() => {
    if (!weekDone) return;
    let stale = false;
    fetch('/api/me')
      .then((r) => (r.ok ? r.json() : null))
      .then((me: { email: string; marketing?: boolean; marketingAsked?: boolean } | null) => {
        if (!stale && me?.marketing === false && me.marketingAsked === false) setAskNews(me.email);
      })
      .catch(() => {});
    return () => {
      stale = true;
    };
  }, [weekDone]);
  const mates = useCoop(account, state, now, act);
  const invited = useInviteCode();
  /** Choosing a joint project; `to` when the partner is already known. */
  const [inviting, setInviting] = useState<{ to?: { name: string; level: number } } | null>(null);
  const [picked, setPicked] = useState<JointOffer | null>(null);
  const [befriending, setBefriending] = useState(false);
  /** The project a friend or the studio may take. */
  const [giving, setGiving] = useState<string | null>(null);
  const given = state.projects.find((p) => p.id === giving && p.status === 'ready');
  const [placing, setPlacing] = useState<Held | null>(null);
  /** The desk that was tapped. */
  const [deskAt, setDeskAt] = useState<{ roomId: string; n: number } | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  /** The free place for a desk was tapped. */
  const [spot, setSpot] = useState(false);
  const [earned, setEarned] = useState<Earned | null>(null);
  const { topRef, topInset } = useTopInset();
  /** What the buttons for placing cover, so the office moves up and all of its floor can be tapped. */
  const [bottomInset, setBottomInset] = useState(0);
  const placingRef = useCallback((el: HTMLDivElement | null) => {
    if (!el) return;
    const ro = new ResizeObserver(() => setBottomInset(el.offsetHeight + 10));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  const [focusRoom, setFocusRoom] = useFocusRoom(state.rooms.length);

  const level = levelOf(state);
  const [levelUp, setLevelUp] = useState<{ from: number; to: number } | null>(null);
  const seenLevel = useRef(level);
  useEffect(() => {
    const from = seenLevel.current;
    seenLevel.current = level;
    if (level <= from) return;
    setLevelUp((l) => ({ from: l?.from ?? from, to: level }));
    // For guests that window also offers an account, so the other one waits.
    if (!account) rememberOffer();
  }, [level, account]);

  /** Guests are offered an account after a project; it has to stay below the level effect. */
  const [offer, setOffer] = useState(false);
  const { released } = state.stats;
  const seenReleased = useRef(released);
  useEffect(() => {
    const before = seenReleased.current;
    seenReleased.current = released;
    if (account || released <= before || offeredLately()) return;
    rememberOffer();
    setOffer(true);
  }, [released, account]);

  // News pops up for a few seconds; whatever is already there on load is old.
  const note = state.note;
  const [toastId, setToastId] = useState<number | null>(null);
  // Except the notice about running costs: it is written while the save opens.
  const seenNote = useRef(isNotice(note) ? undefined : note?.id);
  useEffect(() => {
    if (!note || note.id === seenNote.current) return;
    seenNote.current = note.id;
    setToastId(note.id);
    const id = window.setTimeout(() => setToastId(null), 4000);
    return () => window.clearTimeout(id);
  }, [note]);

  const { works, moving } = state;
  const look = HOMES[homeOf(state)]!.look;
  const bigger = homeOffer(state);
  // Out of desks and able to pay for a bigger building.
  const outgrown =
    !works && !!bigger && !bigger.needLevel && state.money >= bigger.cost && deskCount(state) >= HOMES[homeOf(state)]!.desks * HOMES[homeOf(state)]!.rooms;
  const goal = currentGoal(state);
  const coach = coachStep(state, now);
  const firstRound = isFirstRound(state);
  /** The same line over the office and on top of the lists. */
  const coachBar = coach && (
    <CoachBar
      step={coach}
      reward={fmt(goal?.reward ?? 0)}
      onGo={() => {
        if (coach.tab) setTab(coach.tab);
        setOpen(true);
      }}
      onClaim={() => act({ type: 'CLAIM_GOAL' })}
    />
  );
  const selected = state.decor.find((d) => d.id === selectedId);
  // New desks go to the first room with space, so that is where the floor is marked.
  const roomy = state.rooms.find((r) => r.desks < HOMES[homeOf(state)]!.desks);
  const desk = deskOffer(state);
  const badges: Partial<Record<Tab, number>> = {
    leads: state.leads.filter((l) => !dealOf(state, l.id) && salesFor(state, l, now).length).length,
    projects:
      state.invoices.filter((i) => i.dueAt <= now).length +
      state.projects.filter(
        (p) =>
          p.status === 'done' || (p.status === 'ready' && !crewFor(state, p, now).missing.length),
      ).length,
    orders: state.orders.filter(
      ({ order: o }) =>
        o && state.goods.design >= o.need.design && state.goods.code >= o.need.code,
    ).length,
    team: state.staff.filter((p) => {
      const step = trainingFor(p);
      return step?.ready && isFree(state, p) && state.money >= step.cost;
    }).length,
    office: debtOf(state) || isNotice(note) || outgrown || (works?.ready && !moving) ? 1 : 0,
  };
  const { coop } = mates;
  if (coop) {
    const fresh = (x: { id: string }) => !state.gifts?.includes(x.id);
    const over = state.joint && coop.joint?.terms.id === state.joint.id && coop.joint.both != null && (state.joint.released || state.joint.lost);
    badges.projects = (badges.projects ?? 0) + (level >= COOP.level ? coop.incoming.length : 0) + coop.gifts.filter(fresh).length + (over ? 1 : 0);
    badges.team = (badges.team ?? 0) + coop.treats.filter((x) => fresh(x) && (x.treat === 'welcome' || canEnjoy(state, now))).length;
  }
  if (deal) badges.projects = (badges.projects ?? 0) + 1;
  const { product: mine } = state;
  if (mine && ((mine.built && !isLive(mine)) || isDown(mine, now) || (mine.bank >= 1 && now >= mine.since + 24 * HOUR))) badges.projects = (badges.projects ?? 0) + 1;
  // Nobody can work on the move; only payments still come in.
  if (moving) {
    for (const k of ['leads', 'orders', 'team'] as const) badges[k] = 0;
    badges.projects = state.invoices.filter((i) => i.dueAt <= now).length;
  }

  const collect = (invoiceId: string) => {
    const invoice = state.invoices.find((i) => i.id === invoiceId);
    if (!invoice || invoice.dueAt > now) return;
    act({ type: 'COLLECT', invoiceId });
    setEarned({ id: Date.now(), by: invoice.staffId, amount: invoice.amount });
  };
  const tapPerson = (id: string) => {
    const project = heldBy(state, id);
    if (project) {
      act({ type: project.bugs > 0 ? 'FIX_BUG' : 'RELEASE', projectId: project.id });
      return;
    }
    const invoice = state.invoices.find((i) => i.staffId === id && i.dueAt <= now);
    if (invoice) collect(invoice.id);
  };
  /** The room on the screen, for a piece that is not in any yet. */
  const inRoom = state.rooms[focusRoom ?? 0]?.id ?? state.rooms[0]!.id;
  /** Starts trying a place. Nothing is bought or moved before the player confirms. */
  const tryPlace = (x: Held) => setPlacing(settle(state, x, x.at?.roomId ?? inRoom));
  const place = () => {
    const action = placing && placeAction(placing);
    if (action) act(action);
    setPlacing(null);
    // The office is worth a look with the new piece in it.
    setOpen(false);
  };
  const price = placing && !('desk' in placing) && !placing.movingId ? DECOR[placing.kind].cost : 0;

  const floor = xpFor(level);
  const next = xpFor(level + 1);
  const panel = { state, now, act };
  const lastWeek = weekToShow(state, now);
  const deskRoom = deskAt && !placing && !moving ? state.rooms.find((r) => r.id === deskAt.roomId) : undefined;
  const deskOf = deskRoom && deskSpots(deskRoom)[deskAt!.n];
  const sitter = deskAt && state.staff.find((p) => p.roomId === deskAt.roomId && p.desk === deskAt.n);
  /** Turns the piece where it stands, or lets the player look for a place when it does not fit there. */
  const turnDecor = (d: DecorItem) => {
    if (canPlaceDecor(state, d.kind, d.roomId, d.gx, d.gy, d.id, !d.turn)) {
      act({ type: 'MOVE_DECOR', id: d.id, roomId: d.roomId, gx: d.gx, gy: d.gy, turn: !d.turn });
      return;
    }
    tryPlace({ kind: d.kind, movingId: d.id, turn: !d.turn, at: { roomId: d.roomId, gx: d.gx, gy: d.gy } });
    setSelectedId(null);
  };
  const buying = spot && !!roomy && !moving && !placing && !selected;

  return (
    <div className="game farm" data-coach={placing ? undefined : coach?.key}>
      <header className="hud">
        <div className="stat level">
          <small>{t('farm.hud.level')}</small>
          <b>{level}</b>
          <div
            className="work-progress"
            title={t('farm.hud.xp', { have: state.xp - floor, need: next - floor })}
          >
            <i style={{ width: `${((state.xp - floor) / (next - floor)) * 100}%` }} />
          </div>
        </div>
        <button type="button" className="stat pnl-open" onClick={() => setPnl(true)}>
          <small>{t('farm.hud.money')}</small>
          <b>{fmt(state.money)}</b>
          <span>P&amp;L</span>
        </button>
        {(['design', 'code'] as const).map((g) => (
          <div key={g} className="stat">
            <small>{t(`farm.goods.${g}`)}</small>
            <b className="good">
              <img className="px" src={pxUrl(`ui/good_${g}`)} alt="" />
              {state.goods[g]}
            </b>
          </div>
        ))}
        <div className="stat comfort">
          <small>{t('farm.hud.comfort')}</small>
          <b>{comfortOf(state)}</b>
        </div>
        <div className="hud-controls">
          <button
            type="button"
            className="btn-ghost"
            aria-label={t('common.howToPlay')}
            onClick={() => setHelp(true)}
          >
            ?
          </button>
          <Link className="btn-ghost" href="/">
            {t('farm.menu')}
          </Link>
        </div>
      </header>

      {notice && (
        <div className="note" role="status">
          <span>{t(`farm.account.notice.${notice}`)}</span>
        </div>
      )}
      {!notice && note && toastId === note.id && (
        <div className="note" role="status">
          <span>
            {t(
              `farm.note.${note.key}`,
              'amount' in note.params ? { ...note.params, amount: fmt(Number(note.params.amount)) } : note.params,
            )}
          </span>
        </div>
      )}

      <section className={`scene tier${look}${moving ? ' is-moving' : ''}`} aria-label={t('nav.build')}>
        {(['c1', 'c2', 'c3'] as const).map((c) => (
          <div key={c} className={`cloud ${c}`} aria-hidden />
        ))}
        {moving ? (
          <div className="moving">
            <HomePicture name={`move${works!.home}`} sign={state.look?.sign} />
          </div>
        ) : (
          <OfficeCanvas
            scene={farmScene(placing ? preview(state, placing) : state, now)}
            focusRoom={state.rooms.length > 1 ? focusRoom : null}
            tier={look}
            style={state.look?.style}
            wear={wearOf(state.look)}
            placing={
              placing && {
                ...('desk' in placing ? { desk: placing.desk } : { movingId: placing.movingId ?? GHOST }),
                turn: placing.turn,
                area: placing.at && { ...placing.at, ...heldSize(placing) },
                allowed: coverage(state, placing),
              }
            }
            topInset={topInset}
            bottomInset={placing ? bottomInset : 0}
            earned={earned}
            onTile={(roomId, gx, gy) => placing && setPlacing(moveTo(state, placing, roomId, gx, gy))}
            spots={roomy ? { roomId: roomy.id, at: nextSpots(state, roomy) } : null}
            onSpot={() => setSpot(true)}
            onDecor={(id) => {
              setSelectedId(id);
              setSpot(false);
              setDeskAt(null);
            }}
            onDesk={(roomId, n) => setDeskAt({ roomId, n })}
            onPerson={tapPerson}
            onWall={() => setAwards(true)}
          />
        )}
        <div className="scene-top" ref={topRef}>
          {moving ? (
            <div className="goal">
              <div>
                <b>
                  {t('farm.home.moving', { name: t(`farm.home.names.n${works!.home}`) })} · {duration(t, moving.to - now)}
                </b>
                <div className="work-progress" aria-hidden>
                  <i style={{ width: `${Math.min(100, ((now - moving.from) / (moving.to - moving.from)) * 100)}%` }} />
                </div>
              </div>
            </div>
          ) : !placing && state.event ? (
            <div className="goal is-surprise">
              <button type="button" className="goal-text" onClick={() => setSurprise(true)}>
                <small>{t('farm.event.bar')}</small>
                <b>
                  {t(`farm.event.${state.event.kind}.title`, {
                    name: state.staff.find((p) => p.id === state.event?.staffId)?.name ?? '',
                  })}
                </b>
              </button>
              <button type="button" className="btn" onClick={() => setSurprise(true)}>
                {t('farm.event.open')}
              </button>
            </div>
          ) : !placing && asking ? (
            <div className="goal is-surprise">
              <button type="button" className="goal-text" onClick={() => setAsker(asking.id)}>
                <small>{t('farm.leave.bar')}</small>
                <b>{t('farm.leave.title', { name: asking.name })}</b>
              </button>
              <button type="button" className="btn" onClick={() => setAsker(asking.id)}>
                {t('farm.leave.open')}
              </button>
            </div>
          ) : !placing && deal ? (
            <div className="goal is-surprise">
              <button type="button" className="goal-text" onClick={() => setBig(true)}>
                <small>
                  {deal.who} · {t(`farm.big.names.${deal.client}`)}
                </small>
                <b>{t('farm.big.title')}</b>
              </button>
              <button type="button" className="btn" onClick={() => setBig(true)}>
                {t('farm.big.open')}
              </button>
            </div>
          ) : !placing && works?.ready ? (
            <div className="goal is-surprise">
              <button type="button" className="goal-text" onClick={() => setHome(true)}>
                <small>{t(`farm.home.names.n${works.home}`)}</small>
                <b>{t('farm.home.ready')}</b>
              </button>
              <button type="button" className="btn" onClick={() => setHome(true)}>
                {t('farm.home.open')}
              </button>
            </div>
          ) : !placing && coachBar ? (
            coachBar
          ) : !placing && (
            <div className="goal">
              {goal ? (
                <>
                  <button
                    type="button"
                    className="goal-text"
                    onClick={() => {
                      setTab(GOAL_TAB[goal.metric]);
                      setOpen(true);
                    }}
                  >
                    <small>{t('farm.goal.title')}</small>
                    <b>{t(`farm.goal.${goal.metric}`, { target: goal.target })}</b>
                    <div className="work-progress" aria-hidden>
                      <i style={{ width: `${(goal.value / goal.target) * 100}%` }} />
                    </div>
                  </button>
                  {goal.done ? (
                    <button
                      type="button"
                      className="btn btn-reward"
                      onClick={() => act({ type: 'CLAIM_GOAL' })}
                    >
                      {t('farm.goal.claim', { amount: fmt(goal.reward) })}
                    </button>
                  ) : (
                    <span>+{fmt(goal.reward)}</span>
                  )}
                </>
              ) : (
                <b>{t('farm.goal.allDone')}</b>
              )}
            </div>
          )}
          <RoomChips count={moving ? 0 : state.rooms.length} value={focusRoom} onPick={(n) => {
            setFocusRoom(n);
            // The piece goes along to the room on the screen; a desk stays in its own.
            const room = n != null && state.rooms[n];
            if (room && placing && !('desk' in placing) && placing.at?.roomId !== room.id) setPlacing(settle(state, placing, room.id));
          }} />
        </div>
        {!placing && !selected && !buying && !deskOf && (
          <button type="button" className="chip city-open" onClick={() => setCity(true)}>
            <img className="px" src={pxUrl('city/icon')} alt="" />
            {t('farm.city.title')}
          </button>
        )}
        {/* After the first project, so it does not get in the way of the first steps. */}
        {!placing && !selected && !buying && !deskOf && state.stats.released > 0 && (mates.coop || !account) && (
          <button type="button" className="chip city-open friend-open" onClick={() => setBefriending(true)}>
            <img className="px" src={pxUrl('ui/nav_recruit')} alt="" />
            <span>
              {t('farm.coop.friend.open')}
              {(mates.coop?.friends.length ?? 0) < WELCOME.friends && <b>+{fmt(WELCOME.money)}</b>}
            </span>
          </button>
        )}
        <div className="scene-bottom">
          {placing ? (
            <div className="popup is-placing" ref={placingRef}>
              <span>{t(placing.at ? 'build.place' : 'build.noPlace', { name: 'desk' in placing ? t('build.oneDesk') : decorName(placing.kind) })}</span>
              {('desk' in placing || canTurn(placing.kind)) && (
                <button type="button" className="btn-ghost" onClick={() => setPlacing(settle(state, { ...placing, turn: !placing.turn }, placing.at?.roomId ?? inRoom))}>
                  {t('build.turn')}
                </button>
              )}
              <button type="button" className="btn-ghost" onClick={() => setPlacing(null)}>
                {t('build.cancel')}
              </button>
              <button type="button" className="btn" disabled={!placing.at || state.money < price} onClick={place}>
                {price ? t('build.buy', { amount: fmt(price) }) : t('build.put')}
              </button>
            </div>
          ) : buying ? (
            <div className="popup">
              <span>{t('farm.home.spot')}</span>
              {!desk.needLevel && <DeskPayback state={state} />}
              <button
                type="button"
                className="btn"
                disabled={!!desk.needLevel || state.money < desk.cost}
                onClick={() => {
                  act({ type: 'BUY_DESK' });
                  setSpot(false);
                }}
              >
                {desk.needLevel ? t('farm.needLevel', { level: desk.needLevel }) : `${t('build.desk')} · ${fmt(desk.cost)}`}
              </button>
            </div>
          ) : deskOf ? (
            <div className="popup">
              <span>{sitter ? `${t('build.oneDesk')} · ${sitter.name}` : t('build.oneDesk')}</span>
              <button
                type="button"
                className="btn"
                onClick={() => {
                  tryPlace({ desk: deskAt!, turn: deskOf.turn, at: { roomId: deskAt!.roomId, gx: deskOf.gx, gy: deskOf.gy } });
                  setDeskAt(null);
                }}
              >
                {t('build.move')}
              </button>
              <button type="button" className="btn-ghost" onClick={() => act({ type: 'MOVE_DESK', roomId: deskAt!.roomId, desk: deskAt!.n, gx: deskOf.gx, gy: deskOf.gy, turn: !deskOf.turn })}>
                {t('build.turn')}
              </button>
            </div>
          ) : (
            selected && (
              <div className="popup">
                <span>
                  {decorName(selected.kind)}
                  {selected.kind === 'xmas' && ` · ${t('farm.kitchen.mood', { n: NEW_YEAR.mood })}`}
                </span>
                <button
                  type="button"
                  className="btn"
                  onClick={() => {
                    tryPlace({ kind: selected.kind, movingId: selected.id, turn: selected.turn, at: { roomId: selected.roomId, gx: selected.gx, gy: selected.gy } });
                    setSelectedId(null);
                  }}
                >
                  {t('build.move')}
                </button>
                {canTurn(selected.kind) && (
                  <button type="button" className="btn-ghost" onClick={() => turnDecor(selected)}>
                    {t('build.turn')}
                  </button>
                )}
                {!isGiven(selected.kind) && (
                <button
                  type="button"
                  className="btn-ghost"
                  onClick={() => {
                    act({ type: 'SELL_DECOR', id: selected.id });
                    setSelectedId(null);
                  }}
                >
                  {t('build.sell', { amount: fmt(decorRefund(selected.kind)) })}
                </button>
                )}
              </div>
            )
          )}
        </div>
      </section>

      <aside className={`side${open && !placing ? ' is-open' : ''}`}>
        <nav className="nav">
          {TABS.map((id) => (
            <button
              key={id}
              type="button"
              className={`${tab === id && open ? 'is-active' : ''}${coach?.tab === id ? (tab !== id ? ' is-next' : open ? '' : ' is-next-phone') : ''}` || undefined}
              aria-current={tab === id ? 'true' : undefined}
              onClick={() => {
                // Second tap on the open tab goes back to the office.
                setOpen(!(open && tab === id && isPhone()));
                setTab(id);
                setPlacing(null);
              }}
            >
              <img className="px" src={pxUrl(`ui/${TAB_ICON[id]}`)} alt="" />
              {t(`farm.tabs.${id}`)}
              {!!badges[id] && <span className="badge">{badges[id]}</span>}
            </button>
          ))}
        </nav>
        <div className="sheet" key={tab}>
          <div className="sheet-top">
            <strong>{t(`farm.tabs.${tab}`)}</strong>
            <button type="button" className="btn-ghost" onClick={() => setOpen(false)}>
              {t('farm.city.back')}
            </button>
          </div>
          {coachBar && <div className="coach-sheet">{coachBar}</div>}
          <PausedNote state={state} now={now} />
          {!coach && goal && !goal.done && level < HINTS_UNTIL && GOAL_TAB[goal.metric] === tab && t(`farm.goal.how.${goal.metric}`) !== `farm.goal.how.${goal.metric}` && (
            <p className="hint goal-how">
              <b>{t(`farm.goal.${goal.metric}`, { target: goal.target })}.</b> {t(`farm.goal.how.${goal.metric}`)}
            </p>
          )}
          {tab === 'leads' && (
            <fieldset className="hold" disabled={!!moving}>
              <LeadsPanel {...panel} onField={() => setField(true)} onPick={setChoice} />
            </fieldset>
          )}
          {tab === 'projects' && <CoopCards {...panel} desk={mates} account={account} onOpen={() => (level >= COOP.level ? setInviting({}) : setBefriending(true))} onCrew={setStage} />}
          {tab === 'team' && <TreatCards {...panel} desk={mates} />}
          {tab === 'projects' && <ProjectsPanel {...panel} onGive={mates.coop || !account ? setGiving : undefined} onCollect={collect} onBig={() => setBig(true)} onProduct={() => setProduct(true)} onCrew={setStage} onPick={setChoice} />}
          {(tab === 'orders' || tab === 'team') && (
            <fieldset className="hold" disabled={!!moving}>
              {tab === 'orders' ? <OrdersPanel {...panel} /> : <FarmTeamPanel {...panel} />}
            </fieldset>
          )}
          {tab === 'office' && (
            <OfficePanel
              {...panel}
              onHome={() => setHome(true)}
              onLook={() => setDressing(true)}
              onAwards={() => setAwards(true)}
              onCity={() => setCity(true)}
              onPickDecor={(kind) => {
                setSelectedId(null);
                tryPlace({ kind });
              }}
            />
          )}
        </div>
      </aside>

      {city && <CityScreen state={state} account={account} now={now} act={act} desk={mates} search={searching} onInvite={(to) => setInviting({ to })} onClose={closeCity} />}

      {away ? (
        <AwayDialog away={away} state={state} onClose={onAwayClose} />
      ) : levelUp ? (
        <div className="overlay" role="dialog" aria-modal="true">
          <div className="dialog small">
            <h2>{t('farm.level.title', { level: levelUp.to })}</h2>
            <p className="money">
              +
              {fmt(
                range(levelUp.from + 1, levelUp.to).reduce((sum, l) => sum + levelReward(l), 0),
              )}
            </p>
            <ul className="plain">
              {[
                ...new Set(range(levelUp.from + 1, levelUp.to).flatMap((l) => unlocksAt(t, l))),
              ].map((line) => (
                <li key={line}>{line}</li>
              ))}
            </ul>
            {!account && (
              <>
                <strong>{t('farm.account.offerTitle')}</strong>
                <p style={{ lineHeight: 1.5 }}>{t('farm.account.offer')}</p>
                <Link className="btn block" style={{ marginBottom: 14 }} href="/signup?next=free">
                  {t('farm.account.save')}
                </Link>
              </>
            )}
            <button type="button" className={`${account ? 'btn' : 'btn-ghost'} block`} onClick={() => setLevelUp(null)}>
              {t('farm.level.ok')}
            </button>
          </div>
        </div>
      ) : state.newHome && homeOf(state) > 0 && !placing ? (
        <HousewarmingDialog state={state} onClose={() => act({ type: 'SEEN_HOME' })} />
      ) : invited.code && !placing ? (
        <JoinDialog code={invited.code} state={state} account={account} desk={mates} onForget={invited.forget} onLater={invited.later} />
      ) : isUntouched(state) && !welcomed ? (
        <WelcomeDialog onClose={() => setWelcomed(true)} />
      ) : field || (!state.field && !firstRound) ? (
        <FieldDialog
          state={state}
          onPick={(f) => {
            act({ type: 'PICK_FIELD', field: f });
            setField(false);
          }}
          onSecond={(f) => act({ type: 'PICK_SECOND', field: f })}
          onClose={() => setField(false)}
        />
      ) : nameless && !placing && !firstRound ? (
        <div className="overlay" role="dialog" aria-modal="true" aria-label={t('farm.naming.title')}>
          <div className="dialog small">
            <h2>{t('farm.naming.title')}</h2>
            <p style={{ lineHeight: 1.5 }}>{t('farm.naming.text')}</p>
            <NameForm name="" button={t('farm.naming.save')} onDone={() => setNameless(false)} />
            <button
              type="button"
              className="btn-ghost block"
              style={{ marginTop: 14 }}
              onClick={() => {
                rememberTime(NAME_KEY);
                setNameless(false);
              }}
            >
              {t('farm.account.later')}
            </button>
          </div>
        </div>
      ) : offer && !account && !placing && !coach ? (
        <div className="overlay" role="dialog" aria-modal="true">
          <div className="dialog small">
            <h2>{t('farm.account.released')}</h2>
            <strong>{t('farm.account.offerTitle')}</strong>
            <p style={{ lineHeight: 1.5 }}>{t('farm.account.offer')}</p>
            <Link className="btn block" href="/signup?next=free">
              {t('farm.account.save')}
            </Link>
            <button
              type="button"
              className="btn-ghost block"
              style={{ marginTop: 14 }}
              onClick={() => setOffer(false)}
            >
              {t('farm.account.later')}
            </button>
          </div>
        </div>
      ) : diplomas.length && !placing ? (
        <NewDiplomaDialog
          state={state}
          fresh={diplomas}
          onAll={() => {
            closeDiplomas();
            setAwards(true);
          }}
          onClose={closeDiplomas}
        />
      ) : awards ? (
        <AwardsDialog state={state} act={act} onClose={() => setAwards(false)} />
      ) : surprise && state.event ? (
        <SurpriseDialog state={state} event={state.event} now={now} act={act} onClose={() => setSurprise(false)} />
      ) : leaving ? (
        <LeaveDialog state={state} p={leaving} now={now} act={act} onClose={() => setAsker(null)} />
      ) : big && deal && !moving && !placing ? (
        <BigDialog state={state} deal={deal} now={now} act={act} onClose={() => setBig(false)} />
      ) : picking && !moving && !placing ? (
        <CrewDialog key={picking.id} state={state} project={picking} now={now} act={act} onClose={() => setStage(null)} />
      ) : product && !placing ? (
        <ProductDialog state={state} now={now} act={act} onClose={() => setProduct(false)} />
      ) : client && !moving && !placing ? (
        <SellerDialog key={client.id} state={state} lead={client} now={now} act={act} onClose={() => setChoice(null)} />
      ) : job && !moving && !placing ? (
        <MakerDialog key={job.id} state={state} project={job} now={now} act={act} onClose={() => setChoice(null)} />
      ) : given && !moving && !placing ? (
        <GiveDialog
          state={state}
          project={given}
          now={now}
          act={act}
          desk={mates}
          account={account}
          onInvite={() => {
            setGiving(null);
            setBefriending(true);
          }}
          onClose={() => setGiving(null)}
        />
      ) : inviting && mates.coop ? (
        <CoopDialog
          state={state}
          desk={mates}
          to={inviting.to}
          picked={picked}
          onPicked={setPicked}
          onCity={() => {
            setInviting(null);
            setSearching(true);
            setCity(true);
          }}
          onClose={() => setInviting(null)}
        />
      ) : befriending ? (
        <FriendDialog desk={mates} account={account} onClose={() => setBefriending(false)} />
      ) : home ? (
        <HomeDialog state={state} act={act} onClose={() => setHome(false)} />
      ) : dressing ? (
        <LookDialog state={state} now={now} act={act} account={account} onClose={() => setDressing(false)} />
      ) : pnl ? (
        <PnlDialog state={state} now={now} onClose={() => setPnl(false)} />
      ) : hoodies ? (
        <HoodiesDialog state={state} onClose={() => setHoodies(false)} />
      ) : updates || (releases.length && !placing) ? (
        <ReleaseDialog
          releases={updates ? RELEASES : releases}
          onCity={() => {
            closeReleases();
            setUpdates(false);
            setCity(true);
          }}
          onClose={() => {
            closeReleases();
            setUpdates(false);
          }}
        />
      ) : !placing && !firstRound && lastWeek ? (
        <WeekDialog
          state={state}
          week={lastWeek}
          now={now}
          onPnl={() => setPnl(true)}
          onClose={(aim) => act({ type: 'SEEN_WEEK', week: lastWeek.week, ...(aim && { aim }) })}
        />
      ) : !placing && !coach && treeWaits(state, now) ? (
        <TreeDialog onTake={() => act({ type: 'TAKE_TREE' })} />
      ) : !placing && !coach && streakOf(state, now, utcOffset()).ready ? (
        <StreakDialog
          state={state}
          now={now}
          onClaim={() => {
            const { next } = streakOf(state, now, utcOffset());
            if (next === STREAK.length) setHoodies(true);
            act({ type: 'CLAIM_DAY', offset: utcOffset() });
          }}
        />
      ) : askNews && !placing && !firstRound ? (
        <NewsDialog email={askNews} onClose={() => setAskNews(null)} />
      ) : (
        help && (
          <div className="overlay" role="dialog" aria-modal="true" onClick={() => setHelp(false)}>
            <div className="dialog small" onClick={(e) => e.stopPropagation()}>
              <h2>{t('common.howToPlay')}</h2>
              <ThreeSteps />
              <ul className="plain">
                {['deals', 'meetings', 'field', 'second', 'projects', 'demand', 'partner', 'coop', 'friends', 'treats', 'bugs', 'orders', 'pay', 'office', 'costs', 'taxes', 'events', 'big', 'product', 'awards', 'streak', 'pnl', 'week', 'energy', 'morale', 'leave', 'kitchen', 'city', 'offline'].map((k) => (
                  <li key={k}>{t(`farm.help.${k}`)}</li>
                ))}
                <li>{t(account ? 'farm.account.savedHint' : 'farm.help.save')}</li>
              </ul>
              <button type="button" className="btn block" onClick={() => setHelp(false)}>
                {t('common.ok')}
              </button>
              {!account && (
                <Link className="btn-ghost block" style={{ marginTop: 14 }} href="/signup?next=free">
                  {t('farm.account.save')}
                </Link>
              )}
              <button
                type="button"
                className="btn-ghost block"
                style={{ marginTop: 14 }}
                onClick={() => {
                  setHelp(false);
                  setUpdates(true);
                }}
              >
                {t('farm.release.title')}
              </button>
              <div className="help-install">
                <InstallApp />
              </div>
              <GradeLink game="free-play" place="help" compact />
              <button
                type="button"
                className="btn-ghost danger block"
                style={{ marginTop: 14 }}
                onClick={() => {
                  if (!window.confirm(t('farm.restartConfirm'))) return;
                  seenLevel.current = 1;
                  setHelp(false);
                  setPlacing(null);
                  setTab('leads');
                  onRestart();
                }}
              >
                {t('farm.restart')}
              </button>
            </div>
          </div>
        )
      )}
    </div>
  );
}

/** New rules that older companies should notice. */
const isNotice = (note: FarmState['note']) => !!note && ['costs', 'taxes', 'homes'].includes(note.key);

/** When a guest was last offered an account; a day must pass before a project brings it up again. */
const OFFER_KEY = 'grade.farm.offered';
/** The same for the company name after signing in with Google. */
const NAME_KEY = 'grade.farm.nameAsked';
function lately(key: string) {
  try {
    return Date.now() - Number(localStorage.getItem(key)) < 24 * HOUR;
  } catch {
    return true;
  }
}
function rememberTime(key: string) {
  try {
    localStorage.setItem(key, String(Date.now()));
  } catch {
    /* asked again next time */
  }
}
const offeredLately = () => lately(OFFER_KEY);
const rememberOffer = () => rememberTime(OFFER_KEY);
const askedNameLately = () => lately(NAME_KEY);

const range = (from: number, to: number) =>
  Array.from({ length: Math.max(0, to - from + 1) }, (_, i) => from + i);

function AwayDialog({ away, state, onClose }: { away: Away; state: FarmState; onClose: () => void }) {
  const { t, locale } = useLocale();
  const owed = state.invoices.filter((i) => i.dueAt <= state.now).reduce((n, i) => n + i.amount, 0);
  return (
    <div className="overlay" role="dialog" aria-modal="true">
      <div className="dialog small">
        <h2>{t('farm.away.title')}</h2>
        <p className="meta">{t('farm.away.time', { time: duration(t, away.ms) })}</p>
        <ul className="plain">
          {(['done', 'met', 'won', 'lost', 'trained', 'left', 'leads'] as const)
            .filter((k) => (away.news[k] ?? 0) > 0)
            .map((k) => (
              <li key={k}>
                {t(`farm.away.${k}`)} <b>{away.news[k]}</b>
              </li>
            ))}
          {!!away.news.bills && (
            <li>
              {t('farm.away.bills')} <b className="loss">{money(away.news.bills, locale)}</b>
            </li>
          )}
          {(state.product?.bank ?? 0) >= 1 && (
            <li>
              {t('farm.product.away', { name: state.product!.name })} <b className="money">{money(Math.floor(state.product!.bank), locale)}</b>
            </li>
          )}
          {state.works?.ready && !state.moving && <li>{t('farm.home.ready')}</li>}
          {owed > 0 && (
            <li>
              {t('farm.away.owed')} <b className="money">{money(owed, locale)}</b>
            </li>
          )}
        </ul>
        <button type="button" className="btn block" onClick={onClose}>
          {t('farm.away.ok')}
        </button>
        <GradeLink game="free-play" place="welcome-back" compact />
      </div>
    </div>
  );
}
