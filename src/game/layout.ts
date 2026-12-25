/** Office floor plan shared by the engine (placement rules) and the renderer. */

export const DESK_COLS = 3;
/** Largest wing (balance: OFFICE_TIER_DESKS) — decor never blocks a future desk. */
const MAX_DESK_SLOTS = 12;

export function roomGridSize(deskCount: number): number {
  return 8 + Math.min(4, Math.floor(deskCount / 3));
}

/** The farm: a garage grows with its desks, every later building has full-size rooms from the first day. */
export const FULL_ROOM = 12;
export const officeGrid = (home: number, desks: number) => (home > 0 ? FULL_ROOM : Math.min(10, roomGridSize(desks)));

/**
 * Left tile of a desk. Desks are benches of three, two tiles wide each; the chair stands on the
 * tile row behind. Column 0, everything right of the bench and the aisles stay free for decor.
 */
export function deskSlot(index: number): { gx: number; gy: number } {
  return { gx: 1 + (index % DESK_COLS) * 2, gy: 2 + Math.floor(index / DESK_COLS) * 3 };
}

/**
 * Left tiles of the desks for a team that sits apart: across the aisle from the benches, two in a row.
 * A full room has eight of them, a garage has less space.
 */
export function teamSlots(grid: number): { gx: number; gy: number }[] {
  const slots = [];
  for (let gy = 2; gy < grid; gy += 3) for (let gx = 8; gx + 1 < grid; gx += 2) slots.push({ gx, gy });
  return slots;
}

/** Where a desk stands on the farm: the back corner of 2x2 tiles with the chair. `turn`: along the other wall. */
export type DeskSpot = { gx: number; gy: number; turn?: boolean };
export const DESK_SIZE = 2;
/** The place a desk gets by itself. */
export function deskSpot(index: number): DeskSpot {
  const { gx, gy } = deskSlot(index);
  return { gx, gy: gy - 1 };
}
/** Back tiles of the desk and of the chair. */
export const deskTiles = ({ gx, gy, turn }: DeskSpot) => ({ desk: turn ? { gx: gx + 1, gy } : { gx, gy: gy + 1 }, chair: { gx, gy } });

const RESERVED = new Set<string>();
for (let i = 0; i < MAX_DESK_SLOTS; i++) {
  const { gx, gy } = deskSlot(i);
  for (const x of [gx, gx + 1]) for (const y of [gy - 1, gy]) RESERVED.add(`${x}:${y}`);
}

/** Tiles kept clear for desks and chairs, including desks not bought yet. */
export function isDeskTile(gx: number, gy: number): boolean {
  return RESERVED.has(`${gx}:${gy}`);
}
