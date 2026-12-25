'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { NameForm } from '@/components/farm/RatingReport';
import { Needs } from '@/components/farm/Needs';
import { useFarmText } from '@/components/farm/farmPanels';
import { fetchInvite } from '@/components/farm/remote';
import type { CoopDesk } from '@/components/farm/useCoop';
import { COOP, COOP_SIZES, GIFT, TREATS, WELCOME, projectLevel, type Present } from '@/game/farm/catalog';
import type { CoopError, CoopInvite, CoopRequest } from '@/game/farm/coop';
import {
  canEnjoy,
  crewFor,
  giftPrice,
  giftsLeft,
  invitedHalf,
  jointBonus,
  jointOffers,
  jointPrice,
  levelOf,
  ownField,
  partnerLeft,
  partnerPays,
  type FarmAction,
  type FarmState,
  type JointOffer,
  type Project,
} from '@/game/farm/engine';
import { pxUrl } from '@/render/pixelArt';

/* eslint-disable @next/next/no-img-element -- tiny pixel sprites, no optimizer needed */

type Props = { state: FarmState; now: number; act: (action: FarmAction) => void; desk: CoopDesk };

const useSay = () => {
  const { t } = useFarmText();
  return (key: string, params?: Record<string, string | number>) => t(`farm.coop.${key}`, params);
};

/** Sends a request and keeps the reason when the answer is no. */
function useAsk(desk: CoopDesk) {
  const [error, setError] = useState<CoopError | null>(null);
  const [pending, setPending] = useState(false);
  const ask = async (request: CoopRequest) => {
    setPending(true);
    const reason = await desk.send(request);
    setPending(false);
    setError(reason);
    return !reason;
  };
  return { ask, error, pending, clear: () => setError(null) };
}

/** Why it did not work. A company without a name gets one right here. */
export function CoopProblem({ error, onNamed }: { error: CoopError | null; onNamed: () => void }) {
  const say = useSay();
  const { t } = useFarmText();
  if (!error) return null;
  return (
    <>
      <p role="alert" className="need">
        {say(`errors.${error}`, { level: COOP.level })}
      </p>
      {error === 'name' && <NameForm name="" button={t('farm.naming.save')} onDone={onNamed} />}
    </>
  );
}

/** Above the projects: the contract for two, invitations and projects from friends. */
export function CoopCards({ state, now, act, desk, account, onOpen, onCrew }: Props & { account: boolean; onOpen: () => void; onCrew: (projectId: string) => void }) {
  const say = useSay();
  const { t, fmt, time } = useFarmText();
  const { ask, error, pending, clear } = useAsk(desk);
  const { coop } = desk;
  const gifts = coop?.gifts
        .filter((g) => g.until > now && !state.gifts?.includes(g.id))
        .map((g) => (
          <div key={g.id} className="card">
            <div className="card-head">
              <img className="px project-icon" src={pxUrl(`ui/project_${g.project.kind}`)} alt="" />
              <div>
                <strong>{t(`farm.projects.${g.project.kind}`)}</strong>
                <span className="meta">{t(`farm.field.names.${g.project.domain}`)}</span>
                <span className="fit">{say('gift', { name: g.from })}</span>
              </div>
              <span className="money">{fmt(giftPrice(state, g.project))}</span>
            </div>
            <span className="meta">{giftsLeft(state, now) > 0 ? say('giftLeft', { time: time(g.until - now) }) : say('giftFull', { n: GIFT.perDay })}</span>
            <div className="row tight">
              <button
                type="button"
                className="btn grow"
                disabled={!!state.moving || giftsLeft(state, now) < 1}
                onClick={() => act({ type: 'TAKE_GIFT', id: g.id, project: g.project })}
              >
                {say('takeGift')}
              </button>
              <button type="button" className="btn-ghost" disabled={pending} onClick={() => void ask({ do: 'decline', id: g.id })}>
                {say('decline')}
              </button>
            </div>
          </div>
        ));
  if (levelOf(state) < COOP.level) {
    // Friends can already send projects, and those without friends learn how to find one.
    return <FriendCard state={state} desk={desk} account={account} onOpen={onOpen}>{gifts}</FriendCard>;
  }
  const { joint } = state;
  const known = joint && coop?.joint?.terms.id === joint.id ? coop.joint : null;
  const mineDone = !!joint?.released;
  const left = (joint?.dueAt ?? 0) - now;
  /** The own half, while nobody works on it yet. */
  const half = state.projects.find((p) => p.coop && p.status === 'ready');
  const free = !joint && !coop?.invite && !(coop?.freeAt && coop.freeAt > now);
  const best = free && account ? jointOffers(state)[0] : null;
  return (
    <div className="cards">
      {coop?.incoming.map((x) => (
        <div key={x.id} className="card coop-card">
          <strong>{say('from', { name: x.from })}</strong>
          <Who level={x.level} field={x.field} />
          {x.offer && <OfferLines state={state} offer={x.offer} from={x.from} />}
          <div className="row tight">
            <button type="button" className="btn grow" disabled={pending} onClick={() => void ask({ do: 'accept', id: x.id })}>
              {say('accept')}
            </button>
            <button type="button" className="btn-ghost" disabled={pending} onClick={() => void ask({ do: 'decline', id: x.id })}>
              {say('decline')}
            </button>
          </div>
        </div>
      ))}
      {joint ? (
        <div className="card coop-card">
          <div className="card-head">
            <img className="px project-icon" src={pxUrl(`ui/project_${joint.kind}`)} alt="" />
            <div>
              <strong>{t(`farm.projects.${joint.kind}`)}</strong>
              <span className="fit">{say('title')}</span>
              <span className="meta">{say('with', { name: joint.partner })}</span>
            </div>
            <span className="money">{fmt(joint.price)}</span>
          </div>
          <span className={mineDone ? 'fit' : joint.lost ? 'need' : 'meta'}>
            {say(mineDone ? 'mineDone' : joint.lost ? 'mineLost' : half ? 'mineReady' : 'mineWork', { field: t(`farm.field.names.${joint.domain}`) })}
          </span>
          {known && (
            <span className={known.theirsDone ? 'fit' : 'meta'}>
              {say(known.theirsDone ? 'theirsDone' : known.both === false ? 'theirsLost' : 'theirsWork', {
                name: joint.partner,
                field: t(`farm.field.names.${known.theirs}`),
              })}
            </span>
          )}
          {half && !state.moving && !crewFor(state, half, now).missing.length && (
            <button type="button" className="btn block" onClick={() => onCrew(half.id)}>
              {t('farm.crew.pick')}
            </button>
          )}
          {!joint.lost && known?.both == null && <span className="meta">{say('bonus', { sum: fmt(jointBonus(joint)) })}</span>}
          {known?.both != null && (mineDone || joint.lost) ? (
            <button
              type="button"
              className={`btn block${known.both ? ' btn-reward' : ''}`}
              onClick={() => act({ type: 'JOINT_END', id: joint.id, both: known.both! })}
            >
              {known.both ? say('take', { sum: fmt(jointBonus(joint)) }) : say('close')}
            </button>
          ) : (
            <span className={left < 0 ? 'need' : 'meta'}>{left < 0 ? say('late') : say('left', { time: time(left) })}</span>
          )}
        </div>
      ) : (
        <div className="card coop-card">
          <strong>{say('title')}</strong>
          {coop?.invite?.offer && <OfferLines state={state} offer={coop.invite.offer} />}
          <span className="meta">
            {!account
              ? say('guest')
              : coop?.invite
                ? coop.invite.to
                  ? say('waiting', { name: coop.invite.to })
                  : say('waitingLink')
                : coop?.freeAt && coop.freeAt > now
                  ? say('next', { time: time(coop.freeAt - now) })
                  : say('pitch', { pct: Math.round(COOP.bonus * 100) })}
          </span>
          {coop?.invite && <span className="meta">{say('waitNext')}</span>}
          {best && <span className="fit">{say('best', { name: t(`farm.projects.${best.kind}`), sum: fmt(best.price) })}</span>}
          {account ? (
            <button type="button" className="btn-ghost block" disabled={!coop} onClick={onOpen}>
              {say(coop?.invite ? 'open' : 'choose')}
            </button>
          ) : (
            <Link className="btn-ghost block" href="/signup?next=free">
              {t('farm.account.save')}
            </Link>
          )}
        </div>
      )}
      <CoopProblem error={error} onNamed={clear} />
      {gifts}
    </div>
  );
}

function Who({ level, field }: Pick<CoopInvite, 'level' | 'field'>) {
  const { t } = useFarmText();
  return (
    <span className="meta">
      {t('farm.rating.levels', { levels: level })}
      {field && ` · ${t(`farm.field.names.${field}`)}`}
    </span>
  );
}

/** Presents from other companies, above the team. */
export function TreatCards({ state, now, act, desk }: Props) {
  const say = useSay();
  const { fmt } = useFarmText();
  const waiting = desk.coop?.treats.filter((x) => !state.gifts?.includes(x.id)) ?? [];
  if (!waiting.length) return null;
  return (
    <div className="cards">
      {waiting.map((x) => (
        <div key={x.id} className="card">
          <div className="card-head">
            <img className="px project-icon" src={pxUrl(`ui/treat_${x.treat === 'welcome' ? 'card' : x.treat}`)} alt="" />
            <div>
              <strong>{say(`treats.${x.treat}`)}</strong>
              <span className="meta">{say('treatFrom', { name: x.from })}</span>
              {x.treat !== 'welcome' && <span className="fit">{effectOf(say, x.treat)}</span>}
            </div>
          </div>
          <button
            type="button"
            className="btn block"
            disabled={(x.treat !== 'welcome' && !canEnjoy(state, now)) || !!state.moving}
            onClick={() => act({ type: 'TAKE_TREAT', id: x.id, treat: x.treat })}
          >
            {x.treat === 'welcome' ? say('friend.take', { sum: fmt(WELCOME.money) }) : say(canEnjoy(state, now) ? 'enjoy' : 'tomorrow')}
          </button>
        </div>
      ))}
    </div>
  );
}

export const effectOf = (say: ReturnType<typeof useSay>, treat: Exclude<Present, 'welcome'>) =>
  TREATS[treat].energy ? say('energy', { n: TREATS[treat].energy }) : say('mood', { n: TREATS[treat].mood });

function ShareLink({ code, text }: { code: string; text: string }) {
  const say = useSay();
  const [copied, setCopied] = useState(false);
  const link = `${window.location.origin}/play?mode=free&join=${code}`;
  const share = async () => {
    if (navigator.share && matchMedia('(pointer: coarse)').matches) {
      await navigator.share({ text, url: link }).catch(() => {});
      return;
    }
    await navigator.clipboard.writeText(link).then(() => setCopied(true), () => {});
  };
  return (
    <>
      <input className="input" readOnly value={link} aria-label={say('link')} onFocus={(e) => e.currentTarget.select()} />
      <button type="button" className="btn block" onClick={() => void share()}>
        {say(copied ? 'copied' : 'share')}
      </button>
    </>
  );
}

/** Before joint projects open: a word about friends, until there is one. */
function FriendCard({ state, desk, account, onOpen, children }: Pick<Props, 'state' | 'desk'> & { account: boolean; onOpen: () => void; children: React.ReactNode }) {
  const say = useSay();
  const { fmt } = useFarmText();
  // The first project comes first.
  const show = state.stats.released > 0 && (account ? desk.coop?.friends.length === 0 : true);
  return (
    <div className="cards">
      {children}
      {show && (
        <div className="card coop-card">
          <strong>{say('friend.title')}</strong>
          <span className="meta">{say('friend.pitch', { sum: fmt(WELCOME.money) })}</span>
          <button type="button" className="btn-ghost block" onClick={onOpen}>
            {say('friend.open')}
          </button>
        </div>
      )}
    </div>
  );
}

/** The link for friends of any level, and the friends themselves. */
export function FriendDialog({ desk, account, onClose }: { desk: CoopDesk; account: boolean; onClose: () => void }) {
  const say = useSay();
  const { t, fmt } = useFarmText();
  const { ask, error, pending, clear } = useAsk(desk);
  const { coop } = desk;
  const sum = fmt(WELCOME.money);
  return (
    <div className="overlay" role="dialog" aria-modal="true" aria-label={say('friend.open')} onClick={onClose}>
      <div className="dialog small coop-dialog" onClick={(e) => e.stopPropagation()}>
        <h2>{say('friend.title')}</h2>
        <p>{say('friend.rules', { sum, n: WELCOME.friends })}</p>
        {!account ? (
          <>
            <p>{say('friend.guest')}</p>
            <Link className="btn block" href="/signup?next=free">
              {t('farm.account.save')}
            </Link>
          </>
        ) : coop?.link ? (
          <ShareLink code={coop.link} text={say('friend.shareText')} />
        ) : (
          <button type="button" className="btn block" disabled={pending || !coop} onClick={() => void ask({ do: 'link' })}>
            {say('friend.make')}
          </button>
        )}
        <CoopProblem error={error} onNamed={clear} />
        {!!coop?.friends.length && (
          <>
            <h3>{say('friend.list')}</h3>
            <ul className="plain">
              {coop.friends.map((f) => (
                <li key={f.to}>
                  {f.name} · {t('farm.rating.levels', { levels: f.level })}
                </li>
              ))}
            </ul>
          </>
        )}
        <button type="button" className="btn-ghost block" onClick={onClose}>
          {t('farm.city.close')}
        </button>
      </div>
    </div>
  );
}

/** First the project, then the partner. `to`: a company from the city that is already chosen. */
export function CoopDialog({
  state,
  desk,
  to,
  picked,
  onPicked,
  onCity,
  onClose,
}: {
  state: FarmState;
  desk: CoopDesk;
  to?: { name: string; level: number };
  picked: JointOffer | null;
  onPicked: (offer: JointOffer) => void;
  onCity: () => void;
  onClose: () => void;
}) {
  const say = useSay();
  const { t, fmt } = useFarmText();
  const { ask, error, pending, clear } = useAsk(desk);
  const invite = desk.coop?.invite;
  const offers = jointOffers(state, to?.level);
  const chosen = offers.find((o) => o.size === picked?.size && o.field === picked.field) ?? offers[0]!;
  const offer = { size: chosen.size, field: chosen.field };
  const friends = desk.coop?.friends.filter((f) => f.level >= COOP.level) ?? [];
  return (
    <div className="overlay" role="dialog" aria-modal="true" aria-label={say('title')} onClick={onClose}>
      <div className="dialog small coop-dialog" onClick={(e) => e.stopPropagation()}>
        <h2>{say('title')}</h2>
        {invite ? (
          <>
            {invite.offer && <OfferLines state={state} offer={invite.offer} />}
            <p>{invite.to ? say('waiting', { name: invite.to }) : say('linkHint', { days: COOP.inviteDays, level: COOP.level })}</p>
            <p>{say('waitNext')}</p>
            {invite.code && <ShareLink code={invite.code} text={say('shareText')} />}
            <button type="button" className="btn-ghost block" disabled={pending} onClick={() => void ask({ do: 'cancel', id: invite.id })}>
              {say('cancel')}
            </button>
          </>
        ) : (
          <>
            <p>{say('intro')}</p>
            <h3>{say('step1')}</h3>
            {offers.map((o) => (
              <button
                key={`${o.size}-${o.field}`}
                type="button"
                aria-pressed={o === chosen}
                className={`field-card${o === chosen ? ' is-active' : ''}`}
                onClick={() => onPicked({ size: o.size, field: o.field })}
              >
                <img className="px" src={pxUrl(`ui/project_${o.kind}`)} alt="" />
                <span>
                  <b>{t(`farm.projects.${o.kind}`)}</b>
                  <span className="meta">
                    {say('yourHalf', { field: t(`farm.field.names.${o.field}`) })}
                  </span>
<Needs project={o} />
                  <span className="fit">{say('pays', { sum: fmt(o.price), bonus: fmt(jointBonus(o)) })}</span>
                </span>
              </button>
            ))}
            <h3>{say('step2')}</h3>
            {to ? (
              <button type="button" className="btn block" disabled={pending} onClick={() => void ask({ do: 'invite', name: to.name, offer })}>
                {say('again', { name: to.name })}
              </button>
            ) : (
              <>
                {friends.map((f) => {
                  const low = COOP_SIZES[offer.size]!.level > f.level;
                  return (
                    <button key={f.to} type="button" className="btn-ghost block" disabled={pending || low} onClick={() => void ask({ do: 'invite', friend: f.to, offer })}>
                      {say('again', { name: f.name })}
                      {low && <span className="meta">{say('low', { level: COOP_SIZES[offer.size]!.level })}</span>}
                    </button>
                  );
                })}
                <button type="button" className="btn block" disabled={pending} onClick={() => void ask({ do: 'invite', offer })}>
                  {say('makeLink')}
                </button>
                <button type="button" className="btn-ghost block" onClick={onCity}>
                  {say('city')}
                </button>
              </>
            )}
            <h3>{say('after')}</h3>
            <ul className="plain">
              {['start', 'time', 'studio'].map((k) => (
                <li key={k}>{say(`rules.${k}`, { pct: Math.round(COOP.bonus * 100), days: COOP.days })}</li>
              ))}
            </ul>
          </>
        )}
        <CoopProblem error={error} onNamed={clear} />
        <button type="button" className="btn-ghost block" onClick={onClose}>
          {t('farm.city.close')}
        </button>
      </div>
    </div>
  );
}

/** What the project is and who does what. `from`: the company that invites; without it, the own invitation. */
function OfferLines({ state, offer, from }: { state: FarmState; offer: JointOffer; from?: string }) {
  const say = useSay();
  const { t, fmt } = useFarmText();
  const { kind, load } = COOP_SIZES[offer.size]!;
  const half = from ? invitedHalf(state, offer) : { kind, field: offer.field, price: jointPrice(state, { kind, load, domain: offer.field }) };
  return (
    <div className="card-head">
      <img className="px project-icon" src={pxUrl(`ui/project_${half.kind}`)} alt="" />
      <div>
        <strong>{t(`farm.projects.${half.kind}`)}</strong>
        <span className="meta">
          {say('yourHalf', { field: t(`farm.field.names.${half.field}`) })}
        </span>
<Needs project={half} />
        <span className="meta">
          {from ? say('theirHalf', { name: from, field: t(`farm.field.names.${offer.field}`) }) : say('anyHalf')}
        </span>
        <span className="fit">{say('pays', { sum: fmt(half.price), bonus: fmt(jointBonus(half)) })}</span>
      </div>
    </div>
  );
}

/** Who gets a project nobody is free for. */
export function GiveDialog({
  state,
  project,
  now,
  act,
  desk,
  account,
  onInvite,
  onClose,
}: Props & { project: Project; account: boolean; onInvite: () => void; onClose: () => void }) {
  const say = useSay();
  const { t, fmt } = useFarmText();
  const give = (to?: string) => {
    act({ type: 'PARTNER', projectId: project.id, ...(to && { to }) });
    onClose();
  };
  const sum = fmt(partnerPays(project));
  // Strong companies do not pull beginners up: a project waits until the friend could get one like it.
  const level = projectLevel(project);
  const all = desk.coop?.friends ?? [];
  const friends = all.filter((f) => f.level >= level);
  return (
    <div className="overlay" role="dialog" aria-modal="true" aria-label={say('giveTitle')} onClick={onClose}>
      <div className="dialog small coop-dialog" onClick={(e) => e.stopPropagation()}>
        <h2>{say('giveTitle')}</h2>
        <p>{say(ownField(state, project) ? 'giveFame' : 'give', { sum, share: Math.round(GIFT.share * 100) })}</p>
        <p className="meta">{t('farm.partner.left', { n: partnerLeft(state, now) })}</p>
        {!friends.length && <p>{say(!account ? 'friend.guest' : all.length ? 'giveLevel' : 'giveHint', { level })}</p>}
        {!friends.length &&
          (account ? (
            <button type="button" className="btn block" onClick={onInvite}>
              {say('giveInvite')}
            </button>
          ) : (
            <Link className="btn block" href="/signup?next=free">
              {t('farm.account.save')}
            </Link>
          ))}
        {friends.map((f) => (
          <button key={f.to} type="button" className="btn block" onClick={() => give(f.to)}>
            {f.name}
          </button>
        ))}
        {friends.length > 0 && friends.length < all.length && <p className="meta">{say('giveSome', { level })}</p>}
        <button type="button" className="btn-ghost block" onClick={() => give()}>
          {say('studio')}
        </button>
        <button type="button" className="btn-ghost block" onClick={onClose}>
          {t('farm.effect.later')}
        </button>
      </div>
    </div>
  );
}

const JOIN_KEY = 'grade.farm.join';

/** The code of an invite link. It waits in the browser while the player signs up. */
export function useInviteCode() {
  const [code, setCode] = useState<string | null>(null);
  useEffect(() => {
    const url = new URL(window.location.href);
    const fresh = url.searchParams.get('join');
    try {
      if (fresh) localStorage.setItem(JOIN_KEY, fresh.slice(0, 40));
      setCode(localStorage.getItem(JOIN_KEY));
    } catch {
      setCode(fresh);
    }
    if (!fresh) return;
    url.searchParams.delete('join');
    window.history.replaceState(window.history.state, '', url);
  }, []);
  const forget = () => {
    setCode(null);
    try {
      localStorage.removeItem(JOIN_KEY);
    } catch {
      /* it was not stored either */
    }
  };
  /** Asked again on the next visit. */
  return { code, forget, later: () => setCode(null) };
}

/** Opened by an invite link. */
export function JoinDialog({
  code,
  state,
  account,
  desk,
  onForget,
  onLater,
}: {
  code: string;
  state: FarmState;
  account: boolean;
  desk: CoopDesk;
  onForget: () => void;
  onLater: () => void;
}) {
  const say = useSay();
  const { t, fmt } = useFarmText();
  const { ask, error, pending, clear } = useAsk(desk);
  const [invite, setInvite] = useState<CoopInvite | 'gone' | null>(null);
  useEffect(() => {
    let stale = false;
    fetchInvite(code)
      .then((x) => !stale && setInvite(x ?? 'gone'))
      // No connection: asked again on the next visit.
      .catch(() => !stale && onLater());
    return () => {
      stale = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once per code
  }, [code]);
  if (!invite) return null;
  const friend = invite !== 'gone' && invite.kind === 'friend';
  const small = !friend && levelOf(state) < COOP.level;
  return (
    <div className="overlay" role="dialog" aria-modal="true" aria-label={say('title')}>
      <div className="dialog small coop-dialog">
        {invite === 'gone' ? (
          <>
            <h2>{say('title')}</h2>
            <p>{say('errors.gone')}</p>
            <button type="button" className="btn block" onClick={onForget}>
              {t('common.ok')}
            </button>
          </>
        ) : (
          <>
            <h2>{say(friend ? 'friend.from' : 'from', { name: invite.from })}</h2>
            <Who level={invite.level} field={invite.field} />
            {friend ? (
              <p>{say('friend.join', { sum: fmt(WELCOME.money) })}</p>
            ) : (
              <>
                {invite.offer && <OfferLines state={state} offer={invite.offer} from={invite.from} />}
                <ul className="plain">
                  {['halves', 'time'].map((k) => (
                    <li key={k}>{say(`rules.${k}`, { pct: Math.round(COOP.bonus * 100), days: COOP.days })}</li>
                  ))}
                </ul>
              </>
            )}
            {!account ? (
              <>
                <p>{say(friend ? 'friend.first' : small ? 'joinSmall' : 'joinGuest', { level: COOP.level })}</p>
                {friend && (
                  <button type="button" className="btn block" onClick={onLater}>
                    {say('friend.play')}
                  </button>
                )}
                <Link className={`${friend ? 'btn-ghost' : 'btn'} block`} href="/signup?next=free">
                  {t('farm.account.save')}
                </Link>
              </>
            ) : small ? (
              <p>{say('joinSmall', { level: COOP.level })}</p>
            ) : (
              <button
                type="button"
                className="btn block"
                disabled={pending}
                onClick={() => void ask({ do: 'accept', id: invite.id }).then((ok) => ok && onForget())}
              >
                {say('accept')}
              </button>
            )}
            <CoopProblem error={error} onNamed={clear} />
            {!(friend && !account) && (
              <button type="button" className="btn-ghost block" onClick={onLater}>
                {t('farm.account.later')}
              </button>
            )}
            <button type="button" className="btn-ghost block" onClick={onForget}>
              {say('decline')}
            </button>
          </>
        )}
      </div>
    </div>
  );
}
