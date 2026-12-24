'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { NameForm } from '@/components/farm/RatingReport';
import { useFarmText } from '@/components/farm/farmPanels';
import { fetchInvite } from '@/components/farm/remote';
import type { CoopDesk } from '@/components/farm/useCoop';
import { COOP, GIFT, TREATS } from '@/game/farm/catalog';
import type { CoopError, CoopInvite, CoopRequest } from '@/game/farm/coop';
import {
  canEnjoy,
  giftPrice,
  jointBonus,
  levelOf,
  ownField,
  partnerLeft,
  partnerPays,
  type FarmAction,
  type FarmState,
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
export function CoopCards({ state, now, act, desk, account, onOpen }: Props & { account: boolean; onOpen: () => void }) {
  const say = useSay();
  const { t, fmt, time } = useFarmText();
  const { ask, error, pending, clear } = useAsk(desk);
  const { coop } = desk;
  if (levelOf(state) < COOP.level) return null;
  const { joint } = state;
  const known = joint && coop?.joint?.terms.id === joint.id ? coop.joint : null;
  const mineDone = !!joint?.released;
  const left = (joint?.dueAt ?? 0) - now;
  return (
    <div className="cards">
      {coop?.incoming.map((x) => (
        <div key={x.id} className="card coop-card">
          <strong>{say('from', { name: x.from })}</strong>
          <Who level={x.level} field={x.field} />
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
            <div>
              <strong>{say('title')}</strong>
              <span className="meta">{say('with', { name: joint.partner })}</span>
            </div>
          </div>
          <span className={mineDone ? 'fit' : joint.lost ? 'need' : 'meta'}>
            {say(mineDone ? 'mineDone' : joint.lost ? 'mineLost' : 'mineWork', { field: t(`farm.field.names.${joint.domain}`) })}
          </span>
          {known && (
            <span className={known.theirsDone ? 'fit' : 'meta'}>
              {say(known.theirsDone ? 'theirsDone' : known.both === false ? 'theirsLost' : 'theirsWork', {
                name: joint.partner,
                field: t(`farm.field.names.${known.theirs}`),
              })}
            </span>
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
          {account ? (
            <button type="button" className="btn-ghost block" disabled={!coop} onClick={onOpen}>
              {say(coop?.invite ? 'open' : 'invite')}
            </button>
          ) : (
            <Link className="btn-ghost block" href="/signup?next=free">
              {t('farm.account.save')}
            </Link>
          )}
        </div>
      )}
      <CoopProblem error={error} onNamed={clear} />
      {coop?.gifts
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
              <span className="money">{fmt(giftPrice(g.project))}</span>
            </div>
            <span className="meta">{say('giftLeft', { time: time(g.until - now) })}</span>
            <div className="row tight">
              <button
                type="button"
                className="btn grow"
                disabled={!!state.moving}
                onClick={() => act({ type: 'TAKE_GIFT', id: g.id, project: g.project })}
              >
                {say('takeGift')}
              </button>
              <button type="button" className="btn-ghost" disabled={pending} onClick={() => void ask({ do: 'decline', id: g.id })}>
                {say('decline')}
              </button>
            </div>
          </div>
        ))}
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
  const waiting = desk.coop?.treats.filter((x) => !state.gifts?.includes(x.id)) ?? [];
  if (!waiting.length) return null;
  return (
    <div className="cards">
      {waiting.map((x) => (
        <div key={x.id} className="card">
          <div className="card-head">
            <img className="px project-icon" src={pxUrl(`ui/treat_${x.treat}`)} alt="" />
            <div>
              <strong>{say(`treats.${x.treat}`)}</strong>
              <span className="meta">{say('treatFrom', { name: x.from })}</span>
              <span className="fit">{effectOf(say, x.treat)}</span>
            </div>
          </div>
          <button
            type="button"
            className="btn block"
            disabled={!canEnjoy(state, now) || !!state.moving}
            onClick={() => act({ type: 'TAKE_TREAT', id: x.id, treat: x.treat })}
          >
            {say(canEnjoy(state, now) ? 'enjoy' : 'tomorrow')}
          </button>
        </div>
      ))}
    </div>
  );
}

export const effectOf = (say: ReturnType<typeof useSay>, treat: keyof typeof TREATS) =>
  TREATS[treat].energy ? say('energy', { n: TREATS[treat].energy }) : say('mood', { n: TREATS[treat].mood });

/** How to find a partner: a link, a friend from before, or a company in the city. */
export function CoopDialog({ desk, onCity, onClose }: { desk: CoopDesk; onCity: () => void; onClose: () => void }) {
  const say = useSay();
  const { t } = useFarmText();
  const { ask, error, pending, clear } = useAsk(desk);
  const [copied, setCopied] = useState(false);
  const invite = desk.coop?.invite;
  const link = invite?.code ? `${window.location.origin}/play?mode=free&join=${invite.code}` : null;
  const share = async () => {
    if (!link) return;
    if (navigator.share && matchMedia('(pointer: coarse)').matches) {
      await navigator.share({ text: say('shareText'), url: link }).catch(() => {});
      return;
    }
    await navigator.clipboard.writeText(link).then(() => setCopied(true), () => {});
  };
  return (
    <div className="overlay" role="dialog" aria-modal="true" aria-label={say('title')} onClick={onClose}>
      <div className="dialog small coop-dialog" onClick={(e) => e.stopPropagation()}>
        <h2>{say('title')}</h2>
        <ul className="plain">
          {['halves', 'time', 'studio'].map((k) => (
            <li key={k}>{say(`rules.${k}`, { pct: Math.round(COOP.bonus * 100), days: COOP.days })}</li>
          ))}
        </ul>
        {invite ? (
          <>
            <p>{invite.to ? say('waiting', { name: invite.to }) : say('linkHint', { days: COOP.inviteDays, level: COOP.level })}</p>
            {link && (
              <>
                <input className="input" readOnly value={link} aria-label={say('link')} onFocus={(e) => e.currentTarget.select()} />
                <button type="button" className="btn block" onClick={() => void share()}>
                  {say(copied ? 'copied' : 'share')}
                </button>
              </>
            )}
            <button type="button" className="btn-ghost block" disabled={pending} onClick={() => void ask({ do: 'cancel', id: invite.id })}>
              {say('cancel')}
            </button>
          </>
        ) : (
          <>
            <button type="button" className="btn block" disabled={pending} onClick={() => void ask({ do: 'invite' })}>
              {say('makeLink')}
            </button>
            {desk.coop?.friends.map((f) => (
              <button key={f.to} type="button" className="btn-ghost block" disabled={pending} onClick={() => void ask({ do: 'invite', friend: f.to })}>
                {say('again', { name: f.name })}
              </button>
            ))}
            <button type="button" className="btn-ghost block" onClick={onCity}>
              {say('city')}
            </button>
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
  const friends = desk.coop?.friends ?? [];
  return (
    <div className="overlay" role="dialog" aria-modal="true" aria-label={say('giveTitle')} onClick={onClose}>
      <div className="dialog small coop-dialog" onClick={(e) => e.stopPropagation()}>
        <h2>{say('giveTitle')}</h2>
        <p>{say(ownField(state, project) ? 'giveFame' : 'give', { sum, share: Math.round(GIFT.share * 100) })}</p>
        <p className="meta">{t('farm.partner.left', { n: partnerLeft(state, now) })}</p>
        {!friends.length && <p>{say(account ? 'giveHint' : 'guest')}</p>}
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
  const { t } = useFarmText();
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
  const small = levelOf(state) < COOP.level;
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
            <h2>{say('from', { name: invite.from })}</h2>
            <Who level={invite.level} field={invite.field} />
            <p>{say('rules.halves')}</p>
            {!account ? (
              <>
                <p>{say(small ? 'joinSmall' : 'joinGuest', { level: COOP.level })}</p>
                <Link className="btn block" href="/signup?next=free">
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
            <button type="button" className="btn-ghost block" onClick={onLater}>
              {t('farm.account.later')}
            </button>
            <button type="button" className="btn-ghost block" onClick={onForget}>
              {say('decline')}
            </button>
          </>
        )}
      </div>
    </div>
  );
}
