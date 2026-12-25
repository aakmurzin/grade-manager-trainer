import { sizeOf, type DecorKind } from '@/game/farm/catalog';
import { canPlaceDecor, canPlaceDesk, deskSpots, homeOf, type FarmAction, type FarmState } from '@/game/farm/engine';
import { DESK_SIZE, officeGrid } from '@/game/layout';

type Place = { roomId: string; gx: number; gy: number };
/** What the player is finding a place for. It stands at `at` only on the picture until they confirm. */
export type Held = { turn?: boolean; at?: Place } & ({ kind: DecorKind; movingId?: string } | { desk: { roomId: string; n: number } });

/** Stands for a piece that is not bought yet. */
export const GHOST = 'ghost';

export const heldSize = (x: Held) => ('desk' in x ? { w: DESK_SIZE, h: DESK_SIZE } : sizeOf(x.kind, x.turn));

const fits = (s: FarmState, x: Held, { roomId, gx, gy }: Place) =>
  'desk' in x ? roomId === x.desk.roomId && canPlaceDesk(s, roomId, x.desk.n, gx, gy) : canPlaceDecor(s, x.kind, roomId, gx, gy, x.movingId, x.turn);

function placesIn(s: FarmState, x: Held, roomId: string): Place[] {
  const room = s.rooms.find((r) => r.id === roomId);
  if (!room) return [];
  const grid = officeGrid(homeOf(s), room.desks);
  return Array.from({ length: grid * grid }, (_, i) => ({ roomId, gx: i % grid, gy: Math.floor(i / grid) })).filter((at) => fits(s, x, at));
}

/** The free place closest to where the piece is now, or to the middle of the room. None: it does not fit anywhere there. */
export function settle(s: FarmState, x: Held, roomId: string): Held {
  const room = s.rooms.find((r) => r.id === roomId);
  const middle = room ? officeGrid(homeOf(s), room.desks) / 2 : 0;
  const near = x.at?.roomId === roomId ? x.at : { gx: middle, gy: middle };
  const far = (p: Place) => Math.hypot(p.gx - near.gx, p.gy - near.gy);
  const at = placesIn(s, x, roomId).reduce<Place | undefined>((best, p) => (best && far(best) <= far(p) ? best : p), undefined);
  return { ...x, at };
}

/** Puts the piece on the tapped tile, whichever part of it lands there. Stays when nothing fits. */
export function moveTo(s: FarmState, x: Held, roomId: string, gx: number, gy: number): Held {
  const { w, h } = heldSize(x);
  for (let dy = 0; dy < h; dy++) {
    for (let dx = 0; dx < w; dx++) {
      const at = { roomId, gx: gx - dx, gy: gy - dy };
      if (fits(s, x, at)) return { ...x, at };
    }
  }
  return x;
}

/** Tiles a piece can cover. Counted once per room, on first use. */
export function coverage(s: FarmState, x: Held) {
  const { w, h } = heldSize(x);
  const rooms = new Map<string, Set<string>>();
  return (roomId: string, gx: number, gy: number) => {
    let tiles = rooms.get(roomId);
    if (!tiles) {
      tiles = new Set(placesIn(s, x, roomId).flatMap((p) => Array.from({ length: w * h }, (_, i) => `${p.gx + (i % w)}:${p.gy + Math.floor(i / w)}`)));
      rooms.set(roomId, tiles);
    }
    return tiles.has(`${gx}:${gy}`);
  };
}

/** The company with the piece where the player is trying it. Only for the picture. */
export function preview(s: FarmState, x: Held): FarmState {
  const { at, turn } = x;
  if (!at) return s;
  if ('desk' in x) {
    const spot = { gx: at.gx, gy: at.gy, turn };
    return { ...s, rooms: s.rooms.map((r) => (r.id === at.roomId ? { ...r, spots: deskSpots(r).map((d, i) => (i === x.desk.n ? spot : d)) } : r)) };
  }
  const piece = { id: x.movingId ?? GHOST, kind: x.kind, turn, ...at };
  return { ...s, decor: [...s.decor.filter((d) => d.id !== piece.id), piece] };
}

/** What confirming does. */
export function placeAction(x: Held): FarmAction | null {
  const { at, turn } = x;
  if (!at) return null;
  if ('desk' in x) return { type: 'MOVE_DESK', desk: x.desk.n, turn, ...at };
  return x.movingId ? { type: 'MOVE_DECOR', id: x.movingId, turn, ...at } : { type: 'PLACE_DECOR', kind: x.kind, turn, ...at };
}
