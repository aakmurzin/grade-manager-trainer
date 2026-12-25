import type { T } from '@/components/play/format';
import {
  BIG,
  BILLS,
  BILL_LEVEL,
  CANDIDATES,
  COOP,
  DECOR,
  EVENT_LEVEL,
  HOMES,
  PRODUCT,
  PROJECTS,
  PROJECT_KINDS,
  ROLE_LEVEL,
  ROOM,
  isKitchen,
  type FarmRole,
  type KitchenItem,
  type KitchenKind,
} from '@/game/farm/catalog';
import { heldBy, homeOf, isBurnt, isTired, kitchenOf, teamZone, wallOf, type FarmState } from '@/game/farm/engine';
import { roleLabel } from '@/components/play/format';
import type { AppLocale } from '@/i18n/archetypes';
import { moneyLocale } from '@/i18n/uiCatalog';
import { officeGrid } from '@/game/layout';
import type { Wear } from '@/render/pixelArt';
import { GRADE_MARK, initialOf } from '@/render/pixelFont';
import type { OfficeScene } from '@/render/scene';

/** 45 s · 4:32 · 1 h 20 m · 4 d 5 h */
export function duration(t: T, ms: number): string {
  const s = Math.max(0, Math.ceil(ms / 1000));
  if (s < 60) return `${s} ${t('farm.time.s')}`;
  if (s < 3600) return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
  const m = Math.ceil(s / 60);
  if (m >= 48 * 60) {
    const h = Math.floor(m / 60);
    return `${Math.floor(h / 24)} ${t('farm.time.d')}${h % 24 ? ` ${h % 24} ${t('farm.time.h')}` : ''}`;
  }
  const rest = m % 60;
  return `${Math.floor(m / 60)} ${t('farm.time.h')}${rest ? ` ${rest} ${t('farm.time.m')}` : ''}`;
}

/** A moment in the next days, on the player's clock. */
export const dayTime = (locale: AppLocale, at: number) =>
  new Intl.DateTimeFormat(moneyLocale(locale), { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }).format(at);

/** What the team wears, when the company has merch. */
export const wearOf = (look: FarmState['look']): Wear | undefined =>
  look?.merch && { color: look.merch, letter: look.merch === 'grade' ? GRADE_MARK : initialOf(look.sign) };

/** Kitchen sections, one per tile. What is not bought yet is an empty counter. */
function kitchenSprites(kind: KitchenKind, has: NonNullable<FarmState['kitchen']>): string[] {
  const one = (k: KitchenItem) => (k in has ? `decor/k_${k}` : 'decor/k_empty');
  const first = 'kettle' in has && 'cookies' in has ? 'decor/k_both' : 'cookies' in has ? 'decor/k_cookies' : one('kettle');
  return [first, one('coffee'), one('fruit'), one('fridge'), one('lunch'), one('bar')].slice(0, DECOR[kind].w);
}

export function farmScene(s: FarmState, now: number): OfficeScene {
  const home = homeOf(s);
  const zone = teamZone(s);
  /** Their desks went with them. */
  const apart = (roomId: string) => {
    const gone = s.staff.filter((p) => p.roomId === roomId && zone?.seats.some((d) => d.id === p.id)).map((p) => p.desk);
    const seats = zone?.roomId === roomId ? zone.seats : [];
    if (!gone.length && !seats.length) return null;
    const at = seats[0] && { gx: seats[0].gx - 1, gy: seats[0].gy - 1 };
    const free = at && !s.decor.some((d) => d.roomId === roomId && at.gx >= d.gx && at.gx < d.gx + DECOR[d.kind].w && at.gy >= d.gy && at.gy < d.gy + DECOR[d.kind].h);
    return { team: { gone, seats, ...(free && { sign: at }) } };
  };
  return {
    home,
    rooms: s.rooms.map((r, i) => ({
      id: r.id,
      grid: officeGrid(home, r.desks),
      ...(i === 0 && { wall: wallOf(s) }),
      desks: Array.from({ length: r.desks }, (_, i) => {
        const id = s.staff.find((p) => p.roomId === r.id && p.desk === i)?.id;
        return id && !zone?.seats.some((d) => d.id === id) ? id : null;
      }),
      ...apart(r.id),
      decor: s.decor
        .filter((d) => d.roomId === r.id)
        .map((d) => (isKitchen(d.kind) ? { ...d, sprites: kitchenSprites(d.kind, kitchenOf(s)) } : d)),
    })),
    people: s.staff.map((p) => {
      const held = heldBy(s, p.id);
      const owed = s.invoices.some((i) => i.staffId === p.id && i.dueAt <= now);
      return {
        id: p.id,
        role: p.role,
        name: p.name,
        busy: !!p.task || !!held || !!p.joinedAt,
        tired: isTired(s, p, now) || isBurnt(s, p, now),
        call: p.task?.kind === 'deal',
        progress: p.task,
        bubble:
          held?.crew[0] === p.id ? (held.bugs > 0 ? 'bug' : 'release') : owed ? 'money' : null,
      };
    }),
  };
}

/** What a new level opens, as short lines. */
export function unlocksAt(t: T, level: number): string[] {
  return [
    ...PROJECT_KINDS.filter((k) => PROJECTS[k].level === level).map((k) =>
      t('farm.level.project', { name: t(`farm.projects.${k}`) }),
    ),
    ...(Object.keys(ROLE_LEVEL) as FarmRole[])
      .filter((r) => ROLE_LEVEL[r] === level)
      .map((r) => t('farm.level.role', { name: roleLabel(t, r), what: t(`farm.support.${r}`) })),
    ...(level === CANDIDATES.middleLevel ? [t('farm.level.middle')] : []),
    ...(level === CANDIDATES.seniorLevel ? [t('farm.level.senior')] : []),
    ...BILLS.filter((k) => BILL_LEVEL[k] === level).map((k) => t(`farm.level.${k}`)),
    ...(level === BIG.level ? [t('farm.level.big')] : []),
    ...(level === COOP.level ? [t('farm.level.coop')] : []),
    ...(level === PRODUCT.level ? [t('farm.level.product')] : []),
    ...(level === EVENT_LEVEL ? [t('farm.level.events')] : []),
    ...HOMES.flatMap((h, i) => (i && h.level === level ? [t('farm.level.home', { name: t(`farm.home.names.n${i}`) })] : [])),
    ...(ROOM.level.indexOf(level) > 0 && !HOMES.some((h) => h.level === level) ? [t('farm.level.room')] : []),
    t('farm.level.desk'),
  ];
}
