'use client';

import { useEffect, useMemo, useState } from 'react';
import type { RoleId } from '@/game';
import type { DecorKind } from '@/game/farm/catalog';
import { OfficeCanvas } from '@/render/OfficeCanvas';
import type { Earned, OfficeScene } from '@/render/scene';

const PEOPLE: [RoleId, string][] = [
  ['sales', 'Alex'],
  ['designer', 'Kate'],
  ['dev', 'Tomas'],
  ['dev', 'Nastya'],
  ['hr', 'Maria'],
  ['team_lead', 'Jakub'],
  ['marketer', 'Olga'],
  ['accountant', 'Petr'],
];
const DECOR: [DecorKind, number, number][] = [
  ['plant', 0, 0],
  ['sofa', 7, 0],
  ['coffee', 0, 3],
  ['conference', 7, 4],
  ['server', 0, 6],
  ['arcade', 7, 8],
  ['tree', 10, 0],
  ['tree', 10, 10],
];
const DESKS = 9;
const JOB_MS = 9000;

/** A busy company for the title screen. Pure scenery: no game runs here. */
export default function TitleOffice() {
  const [job, setJob] = useState(0);
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const timer = setInterval(() => setJob((n) => n + 1), JOB_MS / 3);
    return () => clearInterval(timer);
  }, []);

  /** Three people work at a time; whoever started first ships when the next one starts. */
  const scene = useMemo<OfficeScene>(() => {
    const now = Date.now();
    return {
      rooms: [
        {
          id: 'title',
          desks: Array.from({ length: DESKS }, (_, i) => PEOPLE[i]?.[1] ?? null),
          decor: DECOR.map(([kind, gx, gy], i) => ({ id: String(i), kind, gx, gy })),
        },
      ],
      people: PEOPLE.map(([role, name], i) => {
        const age = (((job - i * 3) % PEOPLE.length) + PEOPLE.length) % PEOPLE.length;
        const from = now - (age * JOB_MS) / 3;
        return {
          id: name,
          role,
          name,
          busy: age < 3,
          tired: false,
          progress: age < 3 ? { from, to: from + JOB_MS } : null,
        };
      }),
    };
  }, [job]);

  const earned = useMemo<Earned | null>(() => {
    if (!job) return null;
    const by = PEOPLE.findIndex((_, i) => (((job - i * 3) % 8) + 8) % 8 === 3);
    return { id: job, by: PEOPLE[by]?.[1], amount: 600 + ((job * 370) % 1900) };
  }, [job]);

  return <OfficeCanvas scene={scene} focusRoom={0} tier={3} earned={earned} still />;
}
