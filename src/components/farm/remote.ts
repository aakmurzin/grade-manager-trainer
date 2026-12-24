import type { City, CityCompany, CityOffice } from '@/game/farm/city';
import type { Coop, CoopError, CoopInvite, CoopRequest } from '@/game/farm/coop';
import type { FarmState } from '@/game/farm/engine';
import type { Rating } from '@/game/farm/rating';
import type { RemoteSave, TimedAction } from '@/game/farm/sync';

const URL = '/api/farm';

async function call(method: string, body?: unknown, keepalive = false, url = URL) {
  const res = await fetch(url, {
    method,
    keepalive,
    cache: 'no-store',
    signal: AbortSignal.timeout(15_000),
    ...(body !== undefined && {
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    }),
  });
  return { status: res.status, data: await res.json().catch(() => ({})) };
}

/** `off`: no account to save to (signed out, or accounts are down for good). Throws when it may work later. */
export async function fetchSave(): Promise<{ off: true } | { off: false; now: number; save: RemoteSave | null }> {
  const { status, data } = await call('GET');
  if (status === 401 || status === 503) return { off: true };
  if (status !== 200) throw new Error(`Save not loaded: ${status}`);
  return { off: false, now: data.now, save: data.save };
}

/**
 * Puts a company into the account: `state`, or a new one. `replace` names the revision it takes over.
 * Null when the server finds the company broken.
 */
export async function putCompany(state: FarmState | null, replace: number | null) {
  const { status, data } = await call('POST', { state, replace });
  if (status === 409 && data.save) return { save: data.save as RemoteSave, taken: true };
  if (status === 400) return null;
  if (status !== 200 && status !== 201) throw new Error(`Company not saved: ${status}`);
  return { save: data.save as RemoteSave, taken: false };
}

/** Sends what the player did. `state` comes back only when the server got a different result. */
export async function pushActions(rev: number, actions: TimedAction[], check: string | undefined, keepalive: boolean) {
  const { status, data } = await call('PUT', { rev, actions, check }, keepalive);
  if (status === 409 && data.save) return { conflict: data.save as RemoteSave };
  if (status !== 200) throw new Error(`Actions not saved: ${status}`);
  return { rev: data.rev as number, state: data.state as FarmState | undefined };
}

/** `league`: a number, `all`, or empty for the player's own. */
export async function fetchRating(week: 'this' | 'last', league: string): Promise<Rating> {
  const { status, data } = await call('GET', undefined, false, `${URL}/rating?week=${week}&league=${league}`);
  if (status !== 200) throw new Error(`Rating not loaded: ${status}`);
  return data as Rating;
}

export async function fetchCity(): Promise<City> {
  const { status, data } = await call('GET', undefined, false, `${URL}/city`);
  if (status !== 200) throw new Error(`City not loaded: ${status}`);
  return data as City;
}

export async function findCompanies(text: string): Promise<CityCompany[]> {
  const { status, data } = await call('GET', undefined, false, `${URL}/city?find=${encodeURIComponent(text)}`);
  if (status !== 200) throw new Error(`Search failed: ${status}`);
  return data as CityCompany[];
}

/** Null when the company has moved out: renamed, hidden or deleted. */
export async function fetchOffice(name: string): Promise<CityOffice | null> {
  const { status, data } = await call('GET', undefined, false, `${URL}/city?name=${encodeURIComponent(name)}`);
  if (status === 404) return null;
  if (status !== 200) throw new Error(`Office not loaded: ${status}`);
  return data as CityOffice;
}

export async function nameCompany(name: string): Promise<'ok' | 'taken' | 'invalid' | 'failed'> {
  const { status } = await call('PUT', { name }, false, `${URL}/rating`);
  return status === 200 ? 'ok' : status === 409 ? 'taken' : status === 400 ? 'invalid' : 'failed';
}

/** Null without a company in the account. */
export async function fetchCoop(): Promise<Coop | null> {
  const { status, data } = await call('GET', undefined, false, `${URL}/coop`);
  if (status === 401 || status === 404) return null;
  if (status !== 200) throw new Error(`Joint work not loaded: ${status}`);
  return data as Coop;
}

/** Who sent the link; null when it does not work any more. */
export async function fetchInvite(code: string): Promise<CoopInvite | null> {
  const { status, data } = await call('GET', undefined, false, `${URL}/coop?code=${encodeURIComponent(code)}`);
  if (status === 404) return null;
  if (status !== 200) throw new Error(`Invite not loaded: ${status}`);
  return data as CoopInvite;
}

export async function sendCoop(request: CoopRequest): Promise<Coop | CoopError> {
  const { status, data } = await call('POST', request, false, `${URL}/coop`);
  if (status === 200) return data as Coop;
  return status === 409 ? (data.error as CoopError) : 'failed';
}
