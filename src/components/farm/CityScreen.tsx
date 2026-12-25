'use client';

import Link from 'next/link';
import { memo, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { AccountChoice } from '@/components/AccountChoice';
import { Stars } from '@/components/farm/FieldDialog';
import { DiplomaPicture } from '@/components/farm/AwardsDialog';
import { BaristaDialog } from '@/components/farm/BaristaDialog';
import { FundDialog } from '@/components/farm/FundDialog';
import { BadgeRow, PinRow } from '@/components/farm/Badges';
import { HomePicture } from '@/components/farm/HomeDialog';
import { NameForm } from '@/components/farm/RatingReport';
import { fetchCity, fetchOffice, findCompanies } from '@/components/farm/remote';
import { gradeUrl } from '@/components/GradeLink';
import { RoomChips } from '@/components/play/RoomChips';
import { BARISTA, CLIENTS, COOP, TREAT, TREATS, TREAT_KINDS, type ClientId, type Treat } from '@/game/farm/catalog';
import { FriendDialog, effectOf } from '@/components/farm/CoopDialog';
import { useFarmText } from '@/components/farm/farmPanels';
import type { CoopDesk } from '@/components/farm/useCoop';
import { CITY_FIND, type City, type CityCompany, type CityOffice } from '@/game/farm/city';
import { awardsOf, baristaToday, canTreat, fundOpen, homeOf, levelOf, secondOf, signsOf, starsOf, treatsOf, wallOf, type FarmAction, type FarmState } from '@/game/farm/engine';
import { useLocale } from '@/i18n/LocaleProvider';
import { OfficeCanvas } from '@/render/OfficeCanvas';
import {
  CITY_SIZE,
  GRADE,
  CAFE,
  FUND_LOT,
  GRADE_HOME,
  GROUND_TOP,
  LOTS,
  MINE,
  PARK,
  ROWS,
  carsAfter,
  homeAt,
  lotAt,
  plateAt,
  settle,
  type Lot,
} from '@/render/city';
import { pxUrl, spriteBox } from '@/render/pixelArt';
import { GRADE_MARK, initialOf } from '@/render/pixelFont';

/* eslint-disable @next/next/no-img-element -- pixel sprites, no optimizer needed */

/** The clients of spare work live here too, while there are few players around. */
const CLIENT_HOME: Record<ClientId, number> = { cafe: 0, studio: 1, hosting: 2, university: 3, fund: 1 };

/** Clients with a building of their own and a game inside. */
type Play = 'cafe' | 'fund';

type House =
  | { kind: 'mine'; lot: Lot; home: number; name: string; pins?: string[] }
  | { kind: 'grade'; lot: Lot; home: number; name: string }
  | { kind: 'client'; lot: Lot; home: number; name: string; play?: Play }
  | { kind: 'company'; lot: Lot; home: number; name: string; company: CityCompany };

/** The city around the office: real companies next door, to look at from the street and from inside. */
export function CityScreen({
  state,
  account,
  now,
  act,
  desk,
  search = false,
  onInvite,
  onClose,
}: {
  state: FarmState;
  account: boolean;
  now: number;
  act: (action: FarmAction) => void;
  desk: CoopDesk;
  /** A company next door is invited to a joint project: the project is chosen in the dialog. */
  onInvite: (to: { name: string; level: number }) => void;
  /** Opens with the search for a player. */
  search?: boolean;
  onClose: () => void;
}) {
  const { t } = useLocale();
  const [city, setCity] = useState<City | null>(null);
  const [failed, setFailed] = useState(false);
  const [version, setVersion] = useState(0);
  const [picked, setPicked] = useState<House | null>(null);
  const [visiting, setVisiting] = useState<string | null>(null);
  const [whole, setWhole] = useState(false);
  const [playing, setPlaying] = useState<Play | null>(null);
  const stopPlaying = useCallback(() => setPlaying(null), []);
  const [finding, setFinding] = useState(search);
  const [inviting, setInviting] = useState(false);

  useEffect(() => {
    let stale = false;
    setFailed(false);
    fetchCity()
      .then((c) => !stale && setCity(c))
      .catch(() => !stale && setFailed(true));
    return () => {
      stale = true;
    };
  }, [version]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      if (playing) setPlaying(null);
      else if (visiting) setVisiting(null);
      else if (picked) setPicked(null);
      else if (inviting) setInviting(false);
      else if (finding) setFinding(false);
      else onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [playing, visiting, picked, inviting, finding, onClose]);

  const me = account ? city?.me : null;
  const home = homeOf(state);
  // Neighbours see the name of the account, so that is what the player sees too.
  const myName = me?.name || state.look?.sign || '';
  const signs = signsOf(state).join(',');
  const houses = useMemo<House[]>(() => {
    const companies = (city?.companies ?? []).slice(0, LOTS.length);
    // Clients take what players leave, so nobody but them moves in before the players are known.
    const clients = city || failed ? CLIENTS.filter((c) => c !== 'cafe' && c !== 'fund').slice(0, LOTS.length - companies.length) : [];
    const lots = settle([...companies.map((c) => c.home), ...clients.map((c) => CLIENT_HOME[c])]);
    return [
      { kind: 'mine', lot: MINE, home, name: myName, pins: signs ? signs.split(',') : [] },
      { kind: 'grade', lot: GRADE, home: 4, name: 'Grade' },
      { kind: 'client', lot: CAFE, home: CLIENT_HOME.cafe, name: t('farm.clients.cafe'), play: 'cafe' },
      { kind: 'client', lot: FUND_LOT, home: CLIENT_HOME.fund, name: t('farm.clients.fund'), play: 'fund' },
      ...companies.map((company, i) => ({
        kind: 'company' as const,
        lot: lots[i]!,
        home: company.home,
        name: company.name,
        company,
      })),
      ...clients.map((c, i) => ({
        kind: 'client' as const,
        lot: lots[companies.length + i]!,
        home: CLIENT_HOME[c],
        name: t(`farm.clients.${c}`),
      })),
    ];
  }, [city, failed, home, myName, signs, t]);

  return (
    <div className="city" role="dialog" aria-modal="true" aria-label={t('farm.city.title')}>
      <header className="city-top">
        <button type="button" className="btn" onClick={onClose}>
          {t('farm.city.back')}
        </button>
        <button type="button" className="btn-ghost" onClick={() => setFinding(true)}>
          {t('farm.city.find')}
        </button>
        <button type="button" className="btn-ghost" aria-pressed={whole} onClick={() => setWhole(!whole)}>
          {t(whole ? 'farm.city.closer' : 'farm.city.whole')}
        </button>
      </header>
      <CityMap houses={houses} whole={whole} coffee={baristaToday(state, now) < BARISTA.stars.length} talks={fundOpen(state, now)} onPick={setPicked} />
      <footer className="city-bottom">
        {failed ? (
          <div className="popup">
            <span>{t('farm.city.failed')}</span>
            <button type="button" className="btn" onClick={() => setVersion((v) => v + 1)}>
              {t('farm.account.retry')}
            </button>
          </div>
        ) : !city ? (
          <div className="popup" role="status">
            {t('farm.city.loading')}
          </div>
        ) : !me ? (
          <div className="popup">
            <span>{t('farm.city.guest')}</span>
            <Link className="btn" href="/signup?next=free">
              {t('farm.city.join')}
            </Link>
          </div>
        ) : !me.name || me.hidden ? (
          <div className="popup">
            <span>{t(me.name ? 'farm.city.hidden' : 'farm.city.noName')}</span>
            <button type="button" className="btn" onClick={() => setPicked(houses[0]!)}>
              {t('farm.city.fix')}
            </button>
          </div>
        ) : null}
      </footer>

      {finding && (
        <FindPlayer
          onPick={(company) => {
            setFinding(false);
            // Only the card is shown, so any lot will do.
            setPicked({ kind: 'company', lot: MINE, home: company.home, name: company.name, company });
          }}
          onLink={() => {
            setFinding(false);
            setInviting(true);
          }}
          onClose={() => setFinding(false)}
        />
      )}
      {inviting && <FriendDialog desk={desk} account={account} onClose={() => setInviting(false)} />}
      {picked && (
        <div className="overlay" role="dialog" aria-modal="true" aria-label={picked.name} onClick={() => setPicked(null)}>
          <div className="dialog small city-card" onClick={(e) => e.stopPropagation()}>
            <h2>{picked.name || t('farm.city.mine')}</h2>
            <HomePicture name={pictureOf(picked)} sign={signOf(picked)} />
            {picked.kind === 'company' && (
              <>
                <Facts company={picked.company} />
                <Wall wall={picked.company.wall} />
                <BadgeRow got={picked.company.awards ?? []} />
                <button
                  type="button"
                  className="btn block"
                  onClick={() => {
                    setVisiting(picked.name);
                    setPicked(null);
                  }}
                >
                  {t('farm.city.visit')}
                </button>
                {me?.name && <Neighbour key={picked.name} company={picked.company} state={state} now={now} act={act} desk={desk} onInvite={onInvite} />}
              </>
            )}
            {picked.kind === 'mine' && (
              <>
                <Facts
                  company={{ level: levelOf(state), field: state.field ?? null, stars: starsOf(state), second: secondOf(state), home, place: null }}
                />
                <Wall wall={wallOf(state)} />
                <BadgeRow got={awardsOf(state)} />
                {me && !me.name ? (
                  <NameForm
                    name=""
                    onDone={() => {
                      setPicked(null);
                      setVersion((v) => v + 1);
                    }}
                  />
                ) : me ? (
                  <AccountChoice
                    name="inCity"
                    label={t('farm.city.show')}
                    initial={!me.hidden}
                    onSaved={(on) => setCity((c) => c?.me ? { ...c, me: { ...c.me, hidden: !on } } : c)}
                  />
                ) : (
                  <p>{t('farm.city.guest')}</p>
                )}
              </>
            )}
            {picked.kind === 'client' && <p>{t('farm.city.client')}</p>}
            {playOf(picked) && (
              <button
                type="button"
                className="btn block"
                onClick={() => {
                  setPicked(null);
                  setPlaying(playOf(picked)!);
                }}
              >
                {t(playOf(picked) === 'cafe' ? 'farm.barista.open' : 'farm.fund.open')}
              </button>
            )}
            {picked.kind === 'grade' && (
              <>
                <p>{t('farm.city.grade')}</p>
                <a className="btn block" href={gradeUrl('free-play', 'city')} target="_blank" rel="noopener">
                  {t('grade.open')}
                </a>
              </>
            )}
            <button type="button" className="btn-ghost block" onClick={() => setPicked(null)}>
              {t('farm.city.close')}
            </button>
          </div>
        </div>
      )}
      {playing === 'cafe' && <BaristaDialog state={state} now={now} act={act} onClose={stopPlaying} />}
      {playing === 'fund' && <FundDialog state={state} now={now} act={act} onClose={stopPlaying} />}
      {/* Over the map, which stays where it was. */}
      {visiting && <Visit name={visiting} onClose={() => setVisiting(null)} />}
    </div>
  );
}

/** Any company by its name, also one that lives too far to be on the map. A friend who is not here gets a link. */
function FindPlayer({
  onPick,
  onLink,
  onClose,
}: {
  onPick: (company: CityCompany) => void;
  onLink: () => void;
  onClose: () => void;
}) {
  const { t } = useLocale();
  const [text, setText] = useState('');
  const [found, setFound] = useState<CityCompany[] | 'failed' | null>(null);
  const query = text.trim();
  useEffect(() => {
    setFound(null);
    if (query.length < CITY_FIND.min) return;
    let stale = false;
    const id = window.setTimeout(() => {
      findCompanies(query)
        .then((list) => !stale && setFound(list))
        .catch(() => !stale && setFound('failed'));
    }, 300);
    return () => {
      stale = true;
      window.clearTimeout(id);
    };
  }, [query]);
  return (
    <div className="overlay" role="dialog" aria-modal="true" aria-label={t('farm.city.find')} onClick={onClose}>
      <div className="dialog small city-card" onClick={(e) => e.stopPropagation()}>
        <h2>{t('farm.city.find')}</h2>
        <input
          className="input"
          type="search"
          autoFocus
          autoComplete="off"
          maxLength={60}
          value={text}
          placeholder={t('farm.city.findHint')}
          aria-label={t('farm.city.findHint')}
          onChange={(e) => setText(e.target.value)}
        />
        <div className="city-found" role="status">
          {query.length < CITY_FIND.min ? null : found === 'failed' ? (
            <p className="need">{t('farm.city.findFailed')}</p>
          ) : !found ? (
            <p className="meta">{t('farm.city.finding')}</p>
          ) : !found.length ? (
            <p>{t('farm.city.notFound')}</p>
          ) : (
            found.map((c) => (
              <button key={c.name} type="button" className="btn-ghost block" onClick={() => onPick(c)}>
                <b>{c.name}</b>
                <span className="meta">
                  {t('farm.rating.levels', { levels: c.level })}
                  {c.field && ` · ${t(`farm.field.names.${c.field}`)}`}
                </span>
              </button>
            ))
          )}
        </div>
        <p>{t('farm.city.linkHint')}</p>
        <button type="button" className="btn block" onClick={onLink}>
          {t('farm.coop.friend.open')}
        </button>
        <button type="button" className="btn-ghost block" onClick={onClose}>
          {t('farm.city.close')}
        </button>
      </div>
    </div>
  );
}

/** What the player can do for a company next door: invite it to a contract for two, treat its team. */
function Neighbour({
  company: { name, level },
  state,
  now,
  act,
  desk,
  onInvite,
}: {
  company: CityCompany;
  state: FarmState;
  now: number;
  act: (action: FarmAction) => void;
  desk: CoopDesk;
  onInvite: (to: { name: string; level: number }) => void;
}) {
  const { t, fmt } = useFarmText();
  const say = (key: string, params?: Record<string, string | number>) => t(`farm.coop.${key}`, params);
  const today = treatsOf(state, now).sent;
  const sent = (k: Treat) => today.some((x) => x.to === name && x.treat === k);
  const together = !!desk.coop && Math.min(level, levelOf(state)) >= COOP.level;
  return (
    <>
      {together &&
        (desk.coop?.invite?.to === name ? (
          <p className="fit">{say('waiting', { name })}</p>
        ) : (
          <button
            type="button"
            className="btn-ghost block"
            disabled={!!state.joint}
            onClick={() => onInvite({ name, level })}
          >
            {say('inviteHere')}
          </button>
        ))}
      <h3>{say('treat')}</h3>
      <div className="treats">
        {TREAT_KINDS.map((k) => (
          <button key={k} type="button" className="btn-ghost" disabled={!canTreat(state, name, k, now) || !!state.moving} onClick={() => act({ type: 'SEND_TREAT', to: name, treat: k })}>
            <img className="px" src={pxUrl(`ui/treat_${k}`)} alt="" />
            <b>{say(`treats.${k}`)}</b>
            <span className="meta">{effectOf(say, k)}</span>
            {sent(k) ? (
              <span className="money" role="img" aria-label={say('treatSent')} title={say('treatSent')}>
                ✓
              </span>
            ) : (
              <span className="money">{TREATS[k].cost ? fmt(TREATS[k].cost) : say('free')}</span>
            )}
          </button>
        ))}
      </div>
      {today.length >= TREAT.perDay && <p className="meta">{say('treatLimit', { n: TREAT.perDay })}</p>}
    </>
  );
}

/** Diplomas from the office wall. */
function Wall({ wall }: { wall?: CityCompany['wall'] }) {
  const { t } = useLocale();
  if (!wall?.length) return null;
  return (
    <p className="badge-row">
      {wall.map((d) => (
        <span key={d.kind} role="img" aria-label={t(`farm.diplomas.kinds.${d.kind}`)} title={t(`farm.diplomas.kinds.${d.kind}`)}>
          <DiplomaPicture {...d} />
        </span>
      ))}
    </p>
  );
}

function Facts({ company }: { company: Omit<CityCompany, 'name'> }) {
  const { t } = useLocale();
  const { level, field, stars, second, home, place } = company;
  return (
    <dl className="home-facts">
      <div>
        <dt>{t('farm.city.level')}</dt>
        <dd>{level}</dd>
      </div>
      {field && (
        <div>
          <dt>{t(`farm.field.names.${field}`)}</dt>
          <dd>
            <Stars count={stars} />
          </dd>
        </div>
      )}
      {second && (
        <div>
          <dt>{t(`farm.field.names.${second.field}`)}</dt>
          <dd>
            <Stars count={second.stars} />
          </dd>
        </div>
      )}
      <div>
        <dt>{t('farm.city.building')}</dt>
        <dd>{t(`farm.home.names.n${home}`)}</dd>
      </div>
      {place && (
        <div>
          <dt>{t('farm.city.place', { league: t(`farm.rating.leagues.${place.league}`) })}</dt>
          <dd>{place.n}</dd>
        </div>
      )}
    </dl>
  );
}

/** The café and the fund are known by what stands on the roof, a cup and a rocket, and need no name there. */
const playOf = (house: House) => (house.kind === 'client' ? house.play : undefined);
const signOf = (house: House) => (house.kind === 'grade' || playOf(house) ? '' : house.name);
const pictureOf = (house: House) => (house.kind === 'grade' ? GRADE_HOME : (playOf(house) ?? `home${house.home}`));
const sameLot = (x: Lot, y: Lot) => x.i === y.i && x.j === y.j;

/** Drawn far to near, row by row, so whatever is closer covers what is behind it. */
const CityMap = memo(function CityMap({
  houses,
  whole,
  coffee,
  talks,
  onPick,
}: {
  houses: House[];
  whole: boolean;
  /** The café still has something for the team today. */
  coffee: boolean;
  talks: boolean;
  onPick: (house: House) => void;
}) {
  const { t } = useLocale();
  const ref = useRef<HTMLDivElement>(null);
  const zoom = whole ? 0.5 : 1;

  // The player's own office is in the middle of the screen at first and after every change of scale.
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const p = plateAt(MINE);
    el.scrollTo({ left: p.x * zoom - el.clientWidth / 2, top: (p.y - 90) * zoom - el.clientHeight / 2 });
  }, [zoom]);

  // Fingers scroll by themselves; a mouse drags the map.
  const drag = useRef<{ x: number; y: number; left: number; top: number; moved: boolean } | null>(null);
  const release = useCallback(() => {
    // The click comes right after; it must still know that this was a drag.
    window.setTimeout(() => (drag.current = null));
  }, []);

  const vacant = LOTS.filter((l) => !houses.some((h) => sameLot(h.lot, l)));
  return (
    <div
      ref={ref}
      className="city-map"
      onPointerDown={(e) => {
        if (e.pointerType !== 'mouse' || e.button) return;
        const el = e.currentTarget;
        drag.current = { x: e.clientX, y: e.clientY, left: el.scrollLeft, top: el.scrollTop, moved: false };
      }}
      onPointerMove={(e) => {
        const d = drag.current;
        if (!d || !e.buttons) return;
        if (Math.hypot(e.clientX - d.x, e.clientY - d.y) > 5) d.moved = true;
        if (d.moved) e.currentTarget.scrollTo(d.left - e.clientX + d.x, d.top - e.clientY + d.y);
      }}
      onPointerUp={release}
      onPointerLeave={release}
      onClickCapture={(e) => {
        if (!drag.current?.moved) return;
        e.preventDefault();
        e.stopPropagation();
      }}
    >
      <div className="city-size" style={{ width: CITY_SIZE.w * zoom, height: CITY_SIZE.h * zoom }}>
        <div className="city-ground" style={{ width: CITY_SIZE.w, height: CITY_SIZE.h, transform: `scale(${zoom})` }}>
          <img className="px" src={pxUrl('city/streets')} style={{ left: 0, top: GROUND_TOP }} alt="" draggable={false} />
          {ROWS.map((row) => (
            <div key={row}>
              {[...houses.map((h) => h.lot), ...vacant, PARK]
                .filter((l) => l.j === row)
                .sort((x, y) => x.i - y.i)
                .map((lot) => {
                  const house = houses.find((h) => sameLot(h.lot, lot));
                  if (!house) {
                    const key = sameLot(lot, PARK) ? 'city/park' : `city/lot${(lot.i + lot.j) % 2}`;
                    return <img key={lot.i} className="px" src={pxUrl(key)} style={lotAt(lot, key)} alt="" draggable={false} />;
                  }
                  const { w, h } = spriteBox(`homes/${pictureOf(house)}`);
                  return (
                    <div key={lot.i} className="city-house" style={{ ...homeAt(lot, house.home, pictureOf(house)), width: w, height: h }}>
                      <HomePicture name={pictureOf(house)} sign={signOf(house)} />
                      <button
                        type="button"
                        aria-label={house.kind === 'mine' ? t('farm.city.mine') : house.name}
                        onClick={() => onPick(house)}
                      />
                    </div>
                  );
                })}
              {carsAfter(row).map((c) => (
                <img
                  key={c.key}
                  className="px city-car"
                  src={pxUrl(c.key)}
                  style={
                    {
                      left: c.left,
                      top: c.top,
                      '--dx': `${c.dx}px`,
                      '--dy': `${c.dy}px`,
                      animationDuration: `${c.seconds}s`,
                      animationDelay: `${c.delay}s`,
                    } as React.CSSProperties
                  }
                  alt=""
                  draggable={false}
                />
              ))}
            </div>
          ))}
        </div>
        {houses.map((h) => {
          const p = plateAt(h.lot);
          return (
            <span
              key={`${h.lot.i}-${h.lot.j}`}
              className={`city-plate is-${h.kind === 'company' && h.company.friend ? 'friend' : h.kind} ${playOf(h) ? 'is-cafe' : ''}`}
              style={{ left: p.x * zoom, top: (p.y - 18) * zoom }}
              aria-hidden
            >
              {h.kind === 'mine' ? t('farm.city.mine') : h.name}
              {!whole && (h.kind === 'mine' || h.kind === 'company') && <PinRow tiny pins={h.kind === 'mine' ? h.pins : h.company.pins} />}
              {coffee && !whole && playOf(h) === 'cafe' && <small>{t('farm.barista.plate')}</small>}
              {talks && !whole && playOf(h) === 'fund' && <small>{t('farm.fund.plate')}</small>}
              {h.kind === 'company' && !whole && <small>{t('farm.rating.levels', { levels: h.company.level })}</small>}
            </span>
          );
        })}
      </div>
    </div>
  );
});

/** Inside a neighbour's office. Nothing here can be touched. */
function Visit({ name, onClose }: { name: string; onClose: () => void }) {
  const { t } = useLocale();
  const [office, setOffice] = useState<CityOffice | 'gone' | 'failed' | null>(null);
  const [room, setRoom] = useState<number | null>(0);
  const [version, setVersion] = useState(0);
  const topRef = useRef<HTMLDivElement>(null);
  const [topInset, setTopInset] = useState(0);
  useEffect(() => {
    let stale = false;
    setOffice(null);
    fetchOffice(name)
      .then((o) => !stale && setOffice(o ?? 'gone'))
      .catch(() => !stale && setOffice('failed'));
    return () => {
      stale = true;
    };
  }, [name, version]);
  const open = office && typeof office === 'object' ? office : null;
  useLayoutEffect(() => {
    const el = topRef.current;
    if (el) setTopInset(el.offsetTop + el.offsetHeight);
  }, [open]);
  const wear = open?.merch
    ? { color: open.merch, letter: open.merch === 'grade' ? GRADE_MARK : initialOf(open.name) }
    : undefined;
  return (
    <div className="city" role="dialog" aria-modal="true" aria-label={name}>
      <section className={`scene city-visit tier${open?.tier ?? 1}`}>
        {(['c1', 'c2', 'c3'] as const).map((c) => (
          <div key={c} className={`cloud ${c}`} aria-hidden />
        ))}
        {open && (
          <OfficeCanvas
            scene={open.scene}
            focusRoom={open.scene.rooms.length > 1 ? room : null}
            tier={open.tier}
            style={open.style ?? undefined}
            wear={wear}
            topInset={topInset}
          />
        )}
        <div className="scene-top" ref={topRef}>
          <button type="button" className="btn" onClick={onClose}>
            {t('farm.city.toStreet')}
          </button>
          <div className="popup city-sign">
            <b>{open?.name ?? name}</b>
            {open && (
              <span className="meta">
                {t('farm.rating.levels', { levels: open.level })}
                {open.field && ` · ${t(`farm.field.names.${open.field}`)}`}
              </span>
            )}
          </div>
          {open && <RoomChips count={open.scene.rooms.length} value={room} onPick={setRoom} />}
        </div>
        {!open && (
          <div className="scene-bottom">
            <div className="popup" role="status">
              <span>{t(office === 'gone' ? 'farm.city.gone' : office === 'failed' ? 'farm.city.failed' : 'farm.city.loading')}</span>
              {office === 'failed' && (
                <button type="button" className="btn" onClick={() => setVersion((v) => v + 1)}>
                  {t('farm.account.retry')}
                </button>
              )}
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
