export const TILE_W = 48;
export const TILE_H = 24;
/** Drawing units per tile, same as `U` in scripts/art/lib.mjs. */
const UNITS = 12;

export type Point = { x: number; y: number };

/** Centre of a tile. */
export function isoToScreen(gx: number, gy: number): Point {
  return {
    x: (gx - gy) * (TILE_W / 2),
    y: (gx + gy) * (TILE_H / 2),
  };
}

export function screenToIso(x: number, y: number): { gx: number; gy: number } {
  const a = x / (TILE_W / 2);
  const b = y / (TILE_H / 2);
  return { gx: (a + b) / 2, gy: (b - a) / 2 };
}

/** Back corner of a tile (where sprites have their origin), shifted by drawing units. */
export function tileCorner(gx: number, gy: number, a = 0, b = 0, z = 0): Point {
  const p = isoToScreen(gx - 0.5 + a / UNITS, gy - 0.5 + b / UNITS);
  return { x: p.x, y: p.y - z };
}

/** Shortest walk over free tiles, without the starting one. Empty when there is no way. */
export function findPath(
  grid: number,
  blocked: ReadonlySet<string>,
  from: [number, number],
  to: [number, number],
): [number, number][] {
  const id = (x: number, y: number) => `${x}:${y}`;
  const prev = new Map<string, [number, number] | null>([[id(...from), null]]);
  const queue = [from];
  for (let i = 0; i < queue.length; i++) {
    const [x, y] = queue[i]!;
    if (x === to[0] && y === to[1]) {
      const path: [number, number][] = [];
      for (let at: [number, number] | null = [x, y]; at; at = prev.get(id(...at)) ?? null) {
        path.unshift(at);
      }
      return path.slice(1);
    }
    for (const [dx, dy] of [[1, 0], [0, 1], [-1, 0], [0, -1]] as const) {
      const next: [number, number] = [x + dx, y + dy];
      const key = id(...next);
      if (next[0] < 0 || next[1] < 0 || next[0] >= grid || next[1] >= grid) continue;
      if (prev.has(key) || blocked.has(key)) continue;
      prev.set(key, [x, y]);
      queue.push(next);
    }
  }
  return [];
}
