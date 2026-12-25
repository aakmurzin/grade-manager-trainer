'use client';

import { useEffect, useRef, useState } from 'react';
/** Static browser env — avoids Pixi dynamic `import('./browserAll')` which breaks under Next webpack (`.split` on undefined chunk id). */
import 'pixi.js/browser';
import { Application, Container, Graphics, Sprite } from 'pixi.js';
import { canTurn, frameOf, sizeOf, type DecorKind, type OfficeStyle } from '@/game/farm/catalog';
import { deskSpot, deskTiles, roomGridSize, type DeskSpot } from '@/game/layout';
import type { Earned, OfficeScene, OfficeTier, ScenePerson } from '@/render/scene';
import { useLocale } from '@/i18n/LocaleProvider';
import { findPath, isoToScreen, screenToIso, tileCorner, type Point } from '@/render/iso';
import { PixelTextures, decorKey, spriteBox, type PersonFrame, type Wear } from '@/render/pixelArt';

const ROOM_GAP_X = 14;
const DESK_LOOKS = 6;
const CHAIR_LOOKS = 3;
/** Where diplomas hang on the west wall, in drawing units: from the left end of the sign, and the step between them. */
const WALL_FROM = 64;
const WALL_STEP = 14;
/** The closest look: screen pixels per drawn one. On a phone a person is then about a third of the screen high. */
const CLOSEST = 3.5;
/** How far past the edge of the office fingers can pull it. */
const EDGE = 40;
/** A finger that moved less than this still taps. */
const TAP_SLACK = 8;

/** Furniture being placed: where it may go, and the item being moved, if any. */
export type Placing = {
  movingId?: string;
  /** Or the desk being moved. */
  desk?: { roomId: string; n: number };
  turn?: boolean;
  /** Where it stands for now. */
  area?: { roomId: string; gx: number; gy: number; w: number; h: number };
  /** Whether some part of it can stand on this tile. */
  allowed: (roomId: string, gx: number, gy: number) => boolean;
};

/**
 * A guest's view of another office closes while the player's own is still on the page. Plain `true` would
 * also free what all Pixi canvases share, and the one that stays would never draw again.
 */
const OWN_ONLY = { removeView: true, releaseGlobalResources: false };

/** Where the next desks of a room will stand: marked on the floor. */
export type Spots = { roomId: string; at: DeskSpot[] };

/** The player's own look at the office: times closer than when it fits, and the drawn point in the middle. */
type Look = { zoom: number; x: number; y: number };

type View = {
  scene: OfficeScene;
  /** Room index to show, or null for the whole company. */
  focusRoom: number | null;
  tier: OfficeTier;
  /** Picked by the player; replaces the look of the tier. */
  style?: OfficeStyle;
  /** Team merch; without it people dress by role. */
  wear?: Wear;
  placing: Placing | null;
  spots: Spots | null;
  /** Pixels at the top covered by overlays (goal card, room switcher). */
  topInset: number;
  bottomInset: number;
};

const spotKey = (d: DeskSpot) => `${d.gx},${d.gy}${d.turn ? 't' : ''}`;

function sceneKey(v: View, w: number, h: number): string {
  const rooms = v.scene.rooms
    .map((r) => {
      // The kitchen stays in place but looks different with every purchase.
      const decor = r.decor.map((d) => `${d.id}:${d.gx},${d.gy}${d.turn ? 't' : ''}:${d.sprites ?? d.kind}`).join(',');
      const wall = r.wall?.map((d) => d.kind + d.step).join(',') ?? '';
      const team = r.team ? `${r.team.gone}:${r.team.seats.map((d) => `${d.id}@${d.gx},${d.gy}`)}:${!!r.team.sign}` : '';
      return `${r.id}:${r.grid}:${r.desks.map((d) => d ?? '-').join(',')}:${r.spots?.map(spotKey) ?? ''}:${team}:${decor}:${wall}`;
    })
    .join('|');
  // Allowed tiles depend on the layout above and on which item is in hand.
  const placing = v.placing ? `${v.placing.movingId ?? (v.placing.desk ? `${v.placing.desk.roomId}/${v.placing.desk.n}` : 'new')}${v.placing.turn ? 't' : ''}` : '';
  const spots = v.spots ? `${v.spots.roomId}:${v.spots.at.map(spotKey)}` : '';
  return [rooms, placing, spots, v.scene.home, v.focusRoom, v.style ?? v.tier, v.topInset, v.bottomInset, w, h].join('#');
}

export function OfficeCanvas({
  scene,
  focusRoom,
  tier,
  style,
  wear,
  placing = null,
  spots = null,
  topInset = 0,
  bottomInset = 0,
  earned,
  onTile,
  onDecor,
  onDesk,
  onPerson,
  onWall,
  onSpot,
  still = false,
}: {
  scene: OfficeScene;
  focusRoom: number | null;
  tier: OfficeTier;
  style?: OfficeStyle;
  wear?: Wear;
  placing?: Placing | null;
  spots?: Spots | null;
  topInset?: number;
  /** The same at the bottom. */
  bottomInset?: number;
  /** Changes when money comes in; floats up from whoever earned it. */
  earned?: Earned | null;
  onTile?: (roomId: string, gx: number, gy: number) => void;
  /** Tapped decor item, or null when the tap hit nothing. */
  onDecor?: (decorId: string | null) => void;
  /** Tapped a desk. */
  onDesk?: (roomId: string, desk: number) => void;
  /** Tapped somebody with a bubble. */
  onPerson?: (id: string) => void;
  /** Tapped a diploma. */
  onWall?: () => void;
  /** Tapped a free place for a desk. */
  onSpot?: () => void;
  /** Only a picture: fingers scroll the page instead of looking closer. */
  still?: boolean;
}) {
  const hostRef = useRef<HTMLDivElement>(null);
  const floatsRef = useRef<HTMLDivElement>(null);
  const worldRef = useRef<Container | null>(null);
  const { t } = useLocale();
  const lookRef = useRef<Look | null>(null);
  const [closer, setCloser] = useState(false);
  const fingers = useRef(new Map<number, Point>());
  /** The fingers have moved the office, so lifting them is not a tap. */
  const moved = useRef(false);
  const viewRef = useRef<View>({ scene, focusRoom, tier, style, wear, placing, spots, topInset, bottomInset });
  viewRef.current = { scene, focusRoom, tier, style, wear, placing, spots, topInset, bottomInset };

  const lookFrom = (look: Look | null) => {
    lookRef.current = look;
    setCloser(!!look);
    if (worldRef.current) aim(worldRef.current, look);
  };

  // Another room or building is shown whole first.
  useEffect(() => lookFrom(null), [focusRoom, scene.home, scene.rooms.length]);

  useEffect(() => {
    let destroyed = false;
    let ready = false;
    const host = hostRef.current;
    if (!host) return;

    const app = new Application();
    const textures = new PixelTextures();
    // Pixi's resizeTo only follows window resizes; the scene also changes when a sheet opens.
    const ro = new ResizeObserver(() => {
      if (ready && host.clientWidth > 0 && host.clientHeight > 0) {
        app.renderer.resize(host.clientWidth, host.clientHeight);
      }
    });

    (async () => {
      try {
        await app.init({
          backgroundAlpha: 0,
          resolution: Math.min(window.devicePixelRatio || 1, 3),
          autoDensity: true,
          width: Math.max(1, host.clientWidth),
          height: Math.max(1, host.clientHeight),
          preference: 'webgl',
          skipExtensionImports: true,
        });
      } catch (err) {
        console.error('Pixi init failed', err);
        return;
      }
      if (destroyed) {
        app.destroy(OWN_ONLY);
        return;
      }
      ready = true;
      host.replaceChildren(app.canvas);
      ro.observe(host);

      const world = new Container();
      worldRef.current = world;
      app.stage.addChild(world);
      let key = '';

      app.ticker.add((ticker) => {
        const v = viewRef.current;
        const { width, height } = app.screen;
        const nextKey = sceneKey(v, width, height);
        if (nextKey !== key) {
          key = nextKey;
          build(world, textures, v, width, height, app.renderer.resolution);
          aim(world, lookRef.current);
        }
        animate(world, textures, v.scene.people, v.wear, ticker.deltaMS || 16);
      });
    })();

    return () => {
      destroyed = true;
      ro.disconnect();
      worldRef.current = null;
      if (ready) app.destroy(OWN_ONLY, { children: true });
      textures.destroy();
    };
  }, []);

  useEffect(() => {
    const world = worldRef.current;
    const layer = floatsRef.current;
    if (!earned || !world || !layer) return;
    const at = scenes.get(world)?.chars.find((c) => c.id === earned.by);
    const el = document.createElement('div');
    el.className = 'scene-float';
    el.textContent = `+$${Math.round(earned.amount).toLocaleString('en-US')}`;
    el.style.left = `${at ? world.x + at.x * world.scale.x : layer.clientWidth / 2}px`;
    el.style.top = `${at ? world.y + (at.y - 60) * world.scale.y : layer.clientHeight / 2}px`;
    el.addEventListener('animationend', () => el.remove());
    layer.appendChild(el);
  }, [earned]);

  const onFinger = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.isPrimary) {
      fingers.current.clear();
      moved.current = false;
    }
    if (still || e.pointerType === 'mouse') return;
    fingers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
  };

  const onDrag = (e: React.PointerEvent<HTMLDivElement>) => {
    const down = fingers.current;
    const from = down.get(e.pointerId);
    const world = worldRef.current;
    const fit = world && scenes.get(world)?.fit;
    if (!from || !world || !fit) return;
    const to = { x: e.clientX, y: e.clientY };
    const other = [...down].find(([id]) => id !== e.pointerId)?.[1];
    if (!other) {
      // One finger moves the office only when it does not fit.
      if (!lookRef.current || (!moved.current && Math.hypot(to.x - from.x, to.y - from.y) < TAP_SLACK)) return;
    }
    moved.current = true;
    down.set(e.pointerId, to);
    const box = e.currentTarget.getBoundingClientRect();
    const mid = (p: Point) => (other ? { x: (p.x + other.x) / 2 - box.left, y: (p.y + other.y) / 2 - box.top } : { x: p.x - box.left, y: p.y - box.top });
    const was = mid(from);
    const now = mid(to);
    const spread = other ? Math.hypot(to.x - other.x, to.y - other.y) / Math.max(1, Math.hypot(from.x - other.x, from.y - other.y)) : 1;
    const before = world.scale.x;
    const scale = Math.max(fit.scale, Math.min(Math.max(CLOSEST, fit.scale), before * spread));
    // What was between the fingers stays between them.
    const x = (was.x - world.x) / before + (fit.midX - now.x) / scale;
    const y = (was.y - world.y) / before + (fit.midY - now.y) / scale;
    lookFrom(scale > fit.scale * 1.001 ? { zoom: scale / fit.scale, x, y } : null);
  };

  const onLift = (e: React.PointerEvent<HTMLDivElement>) => {
    fingers.current.delete(e.pointerId);
    // Almost the whole office: the player meant all of it.
    if (!fingers.current.size && lookRef.current && lookRef.current.zoom < 1.08) lookFrom(null);
  };

  const onTap = (e: React.MouseEvent<HTMLDivElement>) => {
    if (moved.current) {
      moved.current = false;
      return;
    }
    const world = worldRef.current;
    const built = world && scenes.get(world);
    if (!world || !built || (!onTile && !onDecor && !onPerson && !onWall)) return;
    const box = e.currentTarget.getBoundingClientRect();
    const x = (e.clientX - box.left - world.x) / world.scale.x;
    const y = (e.clientY - box.top - world.y) / world.scale.y;

    if (placing) {
      const { gx, gy } = screenToIso(x, y);
      for (const room of built.rooms) {
        const cx = Math.round(gx - room.ox);
        const cy = Math.round(gy);
        if (cx >= 0 && cy >= 0 && cx < room.grid && cy < room.grid) {
          onTile?.(room.id, cx, cy);
          return;
        }
      }
      return;
    }
    const caller = built.chars
      .filter((c) => c.bubble.visible && Math.abs(x - c.x) < 20 && y < c.y + 4 && y > c.bubble.y - 30)
      .sort((a, b) => b.sprite.zIndex - a.sprite.zIndex)[0];
    if (caller) {
      onPerson?.(caller.id);
      return;
    }
    // Front-most sprite under the finger, with a little slack for small items.
    const hit = built.decor
      .filter(({ box: b }) => x >= b.x - 4 && x <= b.x + b.w + 4 && y >= b.y - 4 && y <= b.y + b.h + 4)
      .sort((a, b) => b.sprite.zIndex - a.sprite.zIndex)[0];
    if (!hit && built.wall.some((b) => x >= b.x - 4 && x <= b.x + b.w + 4 && y >= b.y - 4 && y <= b.y + b.h + 4)) {
      onWall?.();
      return;
    }
    onDecor?.(hit?.id ?? null);
    if (hit) return;
    const on = (spot: DeskSpot, ox: number, up: number) => {
      // Table tops are above the floor, so the finger lands behind the tiles the desk stands on.
      const { gx, gy } = screenToIso(x, y + up);
      const cx = Math.round(gx - ox) - spot.gx;
      const cy = Math.round(gy) - spot.gy;
      return cx >= 0 && cx < 2 && cy >= 0 && cy < 2;
    };
    const desk = onDesk && built.desks.filter((d) => on(d.spot, d.ox, 14)).sort((a, b) => b.spot.gx + b.spot.gy - a.spot.gx - a.spot.gy)[0];
    if (desk) {
      onDesk(desk.roomId, desk.n);
      return;
    }
    const at = spots && built.rooms.find((r) => r.id === spots.roomId);
    if (at && spots.at.some((d) => on(d, at.ox, 0))) onSpot?.();
  };

  return (
    <>
      <div
        className={`scene-canvas${still ? '' : ' can-zoom'}`}
        onClick={onTap}
        onPointerDown={onFinger}
        onPointerMove={onDrag}
        onPointerUp={onLift}
        onPointerCancel={onLift}
      >
        <div ref={hostRef} className="scene-canvas-host" />
        <div ref={floatsRef} className="scene-floats" aria-hidden />
      </div>
      {closer && (
        <button type="button" className="chip whole-office" onClick={() => lookFrom(null)}>
          {t('office.whole')}
        </button>
      )}
    </>
  );
}

type Tile = [number, number];

type CharNode = {
  sprite: Sprite;
  bar: Graphics;
  barValue: number;
  stress: Sprite;
  bubble: Sprite;
  id: string;
  seat: Point;
  /** Sits facing the other wall. */
  turn: boolean;
  seatZ: number;
  /** Tile next to the chair where one sits down and gets up. */
  door: Tile;
  tile: Tile;
  path: Tile[];
  goal: 'seat' | 'walk';
  seated: boolean;
  x: number;
  y: number;
  walked: number;
  back: boolean;
  flip: boolean;
  nextMove: number;
  blinkAt: number;
  roomOx: number;
  grid: number;
  blocked: Set<string>;
};

type Prop = { sprite: Sprite; key: string };

type Scene = {
  chars: CharNode[];
  props: Prop[];
  decor: { id: string; sprite: Sprite; box: { x: number; y: number; w: number; h: number } }[];
  desks: { roomId: string; n: number; ox: number; spot: DeskSpot }[];
  wall: { x: number; y: number; w: number; h: number }[];
  rooms: { id: string; ox: number; grid: number }[];
  shells: { x: number; y: number; w: number; h: number }[];
  /** How the office fits: its edges, the scale, the middle and the size of the free part of the screen. */
  fit?: { x0: number; y0: number; x1: number; y1: number; scale: number; midX: number; midY: number; w: number; h: number; resolution: number };
};

const scenes = new WeakMap<Container, Scene>();

function randRange(a: number, b: number): number {
  return a + Math.random() * (b - a);
}

function buildHighlights(v: View, room: { id: string; ox: number; grid: number }): Graphics {
  const g = new Graphics();
  if (!v.placing) return g;
  const { area } = v.placing;
  for (let y = 0; y < room.grid; y++) {
    for (let x = 0; x < room.grid; x++) {
      const here = area?.roomId === room.id && x >= area.gx && x < area.gx + area.w && y >= area.gy && y < area.gy + area.h;
      if (!here && !v.placing.allowed(room.id, x, y)) continue;
      const p = isoToScreen(room.ox + x, y);
      // Drawn in pixel rows, so the marker sits on the same grid as the floor.
      for (let r = -9; r < 9; r++) {
        const w = 2 * Math.min(r + 10, 9 - r);
        g.rect(p.x - w, p.y + r, w * 2, 1);
      }
      g.fill(here ? { color: 0xffc83d, alpha: 0.9 } : { color: 0x0351ff, alpha: 0.42 });
    }
  }
  return g;
}

function build(
  world: Container,
  textures: PixelTextures,
  v: View,
  viewW: number,
  viewH: number,
  resolution: number,
) {
  const prevById = new Map((scenes.get(world)?.chars ?? []).map((c) => [c.id, c]));
  for (const child of world.removeChildren()) child.destroy({ children: true });

  const shells = new Container();
  const highlights = new Container();
  const things = new Container();
  things.sortableChildren = true;
  world.addChild(shells, highlights, things);

  const scene: Scene = { chars: [], props: [], decor: [], desks: [], wall: [], rooms: [], shells: [] };
  const now = performance.now();
  const bounds = { x0: Infinity, y0: Infinity, x1: -Infinity, y1: -Infinity };

  /** Sprite whose origin is the back corner of a tile; depth is its footprint centre. */
  const prop = (parent: Container, key: string, gx: number, gy: number, depth: number) => {
    const { ox, oy, w, h } = spriteBox(key);
    const at = tileCorner(gx, gy);
    const sprite = new Sprite();
    sprite.position.set(at.x - ox, at.y - oy);
    sprite.zIndex = at.y + depth;
    parent.addChild(sprite);
    scene.props.push({ sprite, key });
    return { sprite, box: { x: at.x - ox, y: at.y - oy, w, h } };
  };

  const visible = v.scene.rooms
    .map((room, index) => ({ room, index }))
    .filter(({ index }) => v.focusRoom == null || index === v.focusRoom);

  visible.forEach(({ room, index }, i) => {
    const ox = i * ROOM_GAP_X;
    const grid = room.grid ?? roomGridSize(room.desks.length);
    const { home } = v.scene;
    const info = { id: room.id, ox, grid };
    scene.rooms.push(info);

    // On the farm the windows are holes, and the building decides what is behind them.
    if (home != null) prop(shells, `rooms/view${home}_${grid}`, ox, 0, 0);
    const { box } = prop(shells, `rooms/${home == null ? `t${v.tier}` : (v.style ?? `own${v.tier}`)}_${grid}`, ox, 0, 0);
    scene.shells.push(box);
    bounds.x0 = Math.min(bounds.x0, box.x);
    bounds.y0 = Math.min(bounds.y0, box.y);
    bounds.x1 = Math.max(bounds.x1, box.x + box.w);
    bounds.y1 = Math.max(bounds.y1, box.y + box.h);
    room.wall?.forEach(({ kind, step }, n) => {
      const key = `awards/wall_${kind}_${frameOf(kind, step)}`;
      scene.wall.push(prop(shells, key, ox, (WALL_FROM - n * WALL_STEP) / 12, 0).box);
    });
    if (v.spots?.roomId === room.id && !v.placing) {
      v.spots.at.forEach((spot, n) => {
        const { gx, gy } = deskTiles(spot).desk;
        prop(shells, `ui/${n ? 'spot' : 'spot_next'}`, ox + gx, gy, 0);
      });
    }
    highlights.addChild(buildHighlights(v, info));

    const blocked = new Set<string>();
    const put = (kind: DecorKind, gx: number, gy: number, turn?: boolean, sprites?: string[]) => {
      const { w, h } = sizeOf(kind, turn);
      for (let x = gx; x < gx + w; x++) for (let y = gy; y < gy + h; y++) blocked.add(`${x}:${y}`);
      if (sprites) return sprites.map((key, n) => prop(things, key, ox + gx + (turn ? 0 : n), gy + (turn ? n : 0), 12));
      return [prop(things, `${decorKey(kind)}${turn && canTurn(kind) ? '_turn' : ''}`, ox + gx, gy, (w + h) * 6)];
    };
    for (const item of room.decor) {
      for (const placed of put(item.kind, item.gx, item.gy, item.turn, item.sprites)) {
        if (v.placing?.movingId === item.id) placed.sprite.alpha = 0.85;
        scene.decor.push({ id: item.id, ...placed });
      }
    }

    const seats: { id: string | null; spot: DeskSpot; look: number; held?: boolean }[] = room.desks
      .map((id, di) => ({ id, spot: room.spots?.[di] ?? deskSpot(di), look: di, held: v.placing?.desk?.roomId === room.id && v.placing.desk.n === di }))
      .filter(({ look }) => !room.team?.gone.includes(look));
    for (const { spot, look } of seats) scene.desks.push({ roomId: room.id, n: look, ox, spot });
    if (room.team?.seats.length) {
      const { seats: apart, sign } = room.team;
      const from = apart[0]!.gy - 1;
      const wide = grid - 8 >= 4 ? 4 : 2;
      prop(shells, `decor/mat${wide}_${Math.min(grid, apart.at(-1)!.gy + 2) - from}`, ox + 8, from, 0);
      if (sign) {
        blocked.add(`${sign.gx}:${sign.gy}`);
        prop(things, 'decor/team_sign', ox + sign.gx, sign.gy, 12);
      }
      apart.forEach((d, n) => seats.push({ id: d.id, spot: { gx: d.gx, gy: d.gy - 1 }, look: n + 1 }));
    }

    seats.forEach(({ spot, look: di, held }) => {
      const { desk, chair } = deskTiles(spot);
      const side = spot.turn ? '_turn' : '';
      blocked.add(`${desk.gx}:${desk.gy}`).add(spot.turn ? `${desk.gx}:${desk.gy + 1}` : `${desk.gx + 1}:${desk.gy}`);
      const parts = [
        prop(things, `decor/chair${(di + index) % CHAIR_LOOKS}${side}`, ox + chair.gx, chair.gy, 14),
        prop(things, `decor/desk${(di * 5 + index) % DESK_LOOKS}${side}`, ox + desk.gx, desk.gy, 18),
      ];
      if (held) for (const { sprite } of parts) sprite.alpha = 0.85;
    });

    seats.forEach(({ id, spot }) => {
      if (!id) return;
      const { gx, gy, turn = false } = spot;
      const seat = turn ? tileCorner(ox + gx, gy, 5, 12, 13) : tileCorner(ox + gx, gy, 12, 5, 13);
      const seen = prevById.get(id);
      // Switching rooms moves the origin — only keep positions from the same layout.
      const prev = seen?.roomOx === ox && seen.grid === grid ? seen : undefined;
      const sprite = new Sprite();
      sprite.anchor.set(0.5, 1);
      const bar = new Graphics();
      bar.zIndex = 1e6;
      const stress = new Sprite();
      stress.anchor.set(0.5, 1);
      stress.zIndex = 1e6;
      const bubble = new Sprite();
      bubble.anchor.set(0.5, 1);
      bubble.zIndex = 1e6 + 1;
      bubble.visible = false;
      things.addChild(sprite, bar, stress, bubble);
      scene.props.push({ sprite: stress, key: 'ui/stress' });
      const door: Tile = [gx, gy];
      scene.chars.push({
        sprite,
        bar,
        barValue: -1,
        stress,
        bubble,
        id,
        seat,
        turn,
        seatZ: tileCorner(ox + gx, gy).y + 17,
        door,
        tile: prev?.tile ?? door,
        path: [],
        goal: prev?.seated === false ? 'walk' : 'seat',
        seated: prev?.seated ?? true,
        x: prev && !prev.seated ? prev.x : seat.x,
        y: prev && !prev.seated ? prev.y : seat.y,
        walked: 0,
        back: prev?.back ?? false,
        flip: prev?.flip ?? false,
        nextMove: prev?.nextMove ?? now + randRange(800, 4000),
        blinkAt: now + randRange(500, 4000),
        roomOx: ox,
        grid,
        blocked,
      });
      // The desk moved: get up and walk over to it.
      if (prev?.seated && (prev.door[0] !== gx || prev.door[1] !== gy)) {
        const c = scene.chars.at(-1)!;
        const from = isoToScreen(ox + prev.door[0], prev.door[1]);
        Object.assign(c, { seated: false, goal: 'seat', tile: prev.door, x: from.x, y: from.y });
        c.path = findPath(grid, blocked, prev.door, door);
        if (!c.path.length) c.tile = door;
      }
    });
  });

  scenes.set(world, scene);

  // Fit the building into whatever space the layout gives us; snap to whole device pixels
  // per sprite pixel when that costs little size.
  const w = bounds.x1 - bounds.x0;
  const h = bounds.y1 - bounds.y0;
  const room = Math.max(1, viewH - v.topInset - v.bottomInset);
  const fit = Math.min(3, (viewW - 8) / w, (room - 12) / h) * resolution;
  const whole = Math.floor(fit);
  const scale = Math.max(0.05, whole >= 1 && whole / fit > 0.93 ? whole : fit) / resolution;
  scene.fit = { ...bounds, scale, midX: viewW / 2, midY: v.topInset + room / 2, w: viewW, h: room, resolution };
}

/** Points the camera: the whole office without `look`. Never lets the office leave the screen. */
function aim(world: Container, look: Look | null) {
  const built = scenes.get(world);
  const fit = built?.fit;
  if (!fit) return;
  const scale = look ? Math.max(fit.scale, Math.min(fit.scale * look.zoom, Math.max(CLOSEST, fit.scale))) : fit.scale;
  const keep = (at: number, from: number, to: number, size: number) => {
    const slack = (to - from) / 2 - (size / 2 - EDGE) / scale;
    const middle = (from + to) / 2;
    return slack > 0 ? Math.max(middle - slack, Math.min(middle + slack, at)) : middle;
  };
  const x = keep(look?.x ?? (fit.x0 + fit.x1) / 2, fit.x0, fit.x1, fit.w);
  let y = keep(look?.y ?? (fit.y0 + fit.y1) / 2, fit.y0, fit.y1, fit.h);
  // Rooms are diamonds, two across for one down: the middle of the screen stays over one, not over the sky at a corner.
  const near = built.shells.filter((b) => x >= b.x && x <= b.x + b.w);
  if (look && near.length) {
    const cut = (b: { x: number; w: number }) => Math.abs(x - b.x - b.w / 2) / 2;
    y = Math.max(Math.min(...near.map((b) => b.y + cut(b))), Math.min(Math.max(...near.map((b) => b.y + b.h - cut(b))), y));
  }
  if (look) Object.assign(look, { x, y });
  const snap = (n: number) => Math.round(n * fit.resolution) / fit.resolution;
  world.scale.set(scale);
  world.position.set(snap(fit.midX - x * scale), snap(fit.midY - y * scale));
}

function percent(p: ScenePerson['progress']): number {
  if (p == null) return -1;
  const value = typeof p === 'number' ? p : ((Date.now() - p.from) / (p.to - p.from)) * 100;
  return Math.max(0, Math.min(100, Math.round(value)));
}

function sendTo(c: CharNode, goal: CharNode['goal'], to: Tile) {
  if (c.seated) {
    c.seated = false;
    c.tile = c.door;
    const p = isoToScreen(c.roomOx + c.door[0], c.door[1]);
    c.x = p.x;
    c.y = p.y;
  }
  c.goal = goal;
  c.path = findPath(c.grid, c.blocked, c.tile, to);
  // Walled in by furniture: rather teleport to the chair than stand there forever.
  if (goal === 'seat' && c.path.length === 0) c.tile = to;
}

function animate(
  world: Container,
  textures: PixelTextures,
  people: ScenePerson[],
  wear: Wear | undefined,
  deltaMs: number,
) {
  const scene = scenes.get(world);
  if (!scene) return;
  const now = performance.now();
  const stepScale = Math.min(2.5, deltaMs / 16.67);

  for (const p of scene.props) {
    const tex = textures.sprite(p.key);
    if (tex && p.sprite.texture !== tex) p.sprite.texture = tex;
  }

  for (const c of scene.chars) {
    const person = people.find((p) => p.id === c.id);
    if (!person) continue;
    const { busy, tired } = person;

    if (busy) {
      if (!c.seated && c.goal !== 'seat') sendTo(c, 'seat', c.door);
    } else if (now > c.nextMove && c.path.length === 0) {
      c.nextMove = now + randRange(3500, 9000);
      if (Math.random() < 0.4) {
        if (!c.seated) sendTo(c, 'seat', c.door);
      } else {
        const free: Tile[] = [];
        for (let x = 0; x < c.grid; x++) {
          for (let y = 0; y < c.grid; y++) if (!c.blocked.has(`${x}:${y}`)) free.push([x, y]);
        }
        const to = free[Math.floor(Math.random() * free.length)];
        if (to) sendTo(c, 'walk', to);
      }
    }

    let walking = false;
    const next = c.path[0];
    if (next) {
      const to = isoToScreen(c.roomOx + next[0], next[1]);
      const dx = to.x - c.x;
      const dy = to.y - c.y;
      const dist = Math.hypot(dx, dy);
      const speed = (busy ? 1.2 : tired ? 0.35 : 0.6) * stepScale;
      if (dist <= speed) {
        c.x = to.x;
        c.y = to.y;
        c.tile = next;
        c.path.shift();
      } else {
        c.x += (dx / dist) * speed;
        c.y += (dy / dist) * speed;
        c.back = dy < -0.01;
        c.flip = dx < 0;
      }
      c.walked += speed;
      walking = true;
    } else if (!c.seated && c.goal === 'seat') {
      c.seated = true;
      c.x = c.seat.x;
      c.y = c.seat.y;
      c.back = false;
      c.flip = false;
    } else if (!c.seated) {
      c.back = false;
    }

    if (now > c.blinkAt + 140) c.blinkAt = now + randRange(1800, 5000);
    const typing = person.progress != null && c.seated ? Math.floor(now / 180) % 2 : 0;
    let frame: PersonFrame;
    if (walking) frame = `${c.back ? 'back' : 'walk'}${Math.floor(c.walked / 7) % 4}` as PersonFrame;
    // Says something, listens for a while; everyone at their own pace.
    else if (c.seated && person.call) frame = [1, 0, 1, 0, 0, 0, 1, 0][Math.floor(now / 280 + c.id.charCodeAt(c.id.length - 1) * 3) % 8] ? 'call1' : 'call0';
    else if (c.seated) frame = `${tired ? 'sitTired' : 'sit'}${typing}` as PersonFrame;
    else frame = tired ? 'tired' : now > c.blinkAt ? 'blink' : 'idle';

    const tex = textures.person(person.role, person.name, wear)?.[frame];
    if (tex && c.sprite.texture !== tex) c.sprite.texture = tex;
    c.sprite.scale.x = (c.seated ? c.turn : c.flip) ? -1 : 1;
    c.sprite.position.set(Math.round(c.x), Math.round(c.y));
    c.sprite.zIndex = c.seated ? c.seatZ : c.y;

    const top = c.sprite.y - (c.seated ? 33 : 48);
    const progress = c.seated ? percent(person.progress) : -1;
    c.bar.position.set(c.sprite.x, top - 6);
    if (progress !== c.barValue) {
      c.barValue = progress;
      c.bar.clear();
      if (progress >= 0) {
        c.bar.rect(-13, 0, 26, 6).fill({ color: 0x2b2146 });
        c.bar.rect(-12, 1, 24, 4).fill({ color: 0xfff6df });
        c.bar.rect(-12, 1, Math.max(1, Math.round(24 * (progress / 100))), 4).fill({ color: 0x0351ff });
      }
    }
    const hop = Math.floor(now / 400) % 2;
    const bubble = person.bubble && textures.sprite(`ui/bubble_${person.bubble}`);
    c.bubble.visible = !!bubble;
    if (bubble) {
      c.bubble.texture = bubble;
      c.bubble.position.set(c.sprite.x, top + 4 - hop * 2);
    }
    c.stress.visible = tired && !bubble;
    c.stress.position.set(c.sprite.x, top - (progress >= 0 ? 8 : 1) - hop);
  }
}
