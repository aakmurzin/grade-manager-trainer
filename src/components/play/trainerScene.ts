import { useEffect, useMemo, useRef, useState } from 'react';
import { isDeliveryRole, type GameState } from '@/game';
import type { DecorKind } from '@/game/farm/catalog';
import { roomGridSize } from '@/game/layout';
import type { Earned, OfficeScene } from '@/render/scene';

/** Same threshold as the red heart on the team card. */
const BURNOUT = 30;

/** Trainer offices come furnished; it is pure scenery and never touches the rules. */
function sceneryFor(roomIndex: number, grid: number): [DecorKind, number, number][] {
  return roomIndex === 0
    ? [
        ['plant', 0, 0],
        ['sofa', 7, 0],
        ['coffee', 0, 3],
        ['conference', 7, 4],
        ['server', 0, 6],
        ['plant', grid - 1, grid - 1],
      ]
    : [
        ['tree', 0, 0],
        ['bookshelf', 2, 0],
        ['cooler', 7, 0],
        ['sofa', 7, 3],
        ['plant', grid - 1, grid - 1],
      ];
}

export function useTrainerScene(state: GameState): OfficeScene {
  return useMemo(
    () => ({
      rooms: state.rooms.map((room, i) => ({
        id: room.id,
        desks: room.desks.map((d) => d.employeeId ?? null),
        decor: sceneryFor(i, roomGridSize(room.desks.length)).map(([kind, gx, gy], n) => ({
          id: `${i}-${n}`,
          kind,
          gx,
          gy,
        })),
      })),
      people: state.employees.map((e) => {
        const work =
          e.status === 'working'
            ? (state.leads.find((l) => l.id === e.workId) ??
              state.projects.find((p) => p.id === e.workId))
            : undefined;
        return {
          id: e.id,
          role: e.role,
          name: e.name,
          busy: e.status === 'working',
          tired: e.satisfaction < BURNOUT,
          progress: work ? work.progress : null,
        };
      }),
    }),
    [state],
  );
}

/** Earned money floats up from whoever just shipped the work. */
export function useTrainerEarned(state: GameState): Earned | null {
  const [earned, setEarned] = useState<Earned | null>(null);
  const prevRef = useRef({ revenue: state.totalRevenue, employees: state.employees });
  useEffect(() => {
    const prev = prevRef.current;
    prevRef.current = { revenue: state.totalRevenue, employees: state.employees };
    const amount = state.totalRevenue - prev.revenue;
    if (amount <= 0) return;
    const before = new Map(prev.employees.map((e) => [e.id, e.workId]));
    const by = state.employees.find(
      (e) => isDeliveryRole(e.role) && before.get(e.id) != null && before.get(e.id) !== e.workId,
    );
    setEarned({ id: state.totalRevenue, by: by?.id, amount });
  }, [state.totalRevenue, state.employees]);
  return earned;
}
