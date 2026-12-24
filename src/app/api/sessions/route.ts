import { NextResponse } from 'next/server';
import { and, desc, eq } from 'drizzle-orm';
import { z } from 'zod';
import { auth } from '@/lib/auth';
import { getDb, hasDatabase } from '@/db/client';
import { decisionLog, managerReports, sessions } from '@/db/schema';
import { computeManagerReport } from '@/game/report/computeManagerReport';
import { REACHED_WEEKS, type DecisionLogEntry } from '@/game/decisionLog/types';
import { COMPANY_PROFILES } from '@/game';
import { rateLimited } from '@/lib/rateLimit';

const startSchema = z.object({
  companyType: z.string().refine((c) => Object.hasOwn(COMPANY_PROFILES, c)),
  speedSelected: z.number().int().min(1).max(3).optional(),
});

export async function GET() {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  if (!hasDatabase()) {
    return NextResponse.json({ error: 'Database not configured' }, { status: 503 });
  }

  const db = getDb();
  const rows = await db
    .select({
      session: sessions,
      report: managerReports,
    })
    .from(sessions)
    .leftJoin(managerReports, eq(managerReports.sessionId, sessions.id))
    .where(eq(sessions.userId, session.user.id))
    .orderBy(desc(sessions.startedAt));

  return NextResponse.json({
    sessions: rows.map((r) => ({
      ...r.session,
      report: r.report
        ? {
            scores: r.report.scores,
            archetype: r.report.archetype,
            flaggedMoments: r.report.flaggedMoments,
          }
        : null,
    })),
  });
}

export async function POST(req: Request) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  if (!hasDatabase()) {
    return NextResponse.json({ error: 'Database not configured' }, { status: 503 });
  }

  if (await rateLimited('session', session.user.id, 60, 3600)) {
    return NextResponse.json({ error: 'Too many requests' }, { status: 429 });
  }

  const parsed = startSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: 'Invalid body' }, { status: 400 });
  }

  const db = getDb();
  const [row] = await db
    .insert(sessions)
    .values({
      userId: session.user.id,
      companyType: parsed.data.companyType,
      format: 'classical_4q',
      speedSelected: parsed.data.speedSelected ?? 1,
    })
    .returning();

  return NextResponse.json({ session: row }, { status: 201 });
}

const reachedSchema = z.object({ sessionId: z.string().uuid(), week: z.union(REACHED_WEEKS.map((w) => z.literal(w))) });

/** A game in progress has reached one of the marked weeks. */
export async function PATCH(req: Request) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  if (!hasDatabase()) {
    return NextResponse.json({ error: 'Database not configured' }, { status: 503 });
  }
  if (await rateLimited('session-week', session.user.id, 120, 3600)) {
    return NextResponse.json({ error: 'Too many requests' }, { status: 429 });
  }
  const parsed = reachedSchema.safeParse(parseJson((await req.text()).slice(0, 500)));
  if (!parsed.success) {
    return NextResponse.json({ error: 'Invalid body' }, { status: 400 });
  }
  const { sessionId, week } = parsed.data;
  const db = getDb();
  const [owned] = await db
    .select({ finishedAt: sessions.finishedAt })
    .from(sessions)
    .where(and(eq(sessions.id, sessionId), eq(sessions.userId, session.user.id)))
    .limit(1);
  if (!owned || owned.finishedAt) {
    return NextResponse.json({ error: 'Session not found' }, { status: 404 });
  }
  const mark = and(eq(decisionLog.sessionId, sessionId), eq(decisionLog.eventType, 'reached'), eq(decisionLog.week, week));
  const [known] = await db.select({ id: decisionLog.id }).from(decisionLog).where(mark).limit(1);
  if (!known) await db.insert(decisionLog).values({ sessionId, week, eventType: 'reached', payload: {} });
  return NextResponse.json({ ok: true });
}

/** A full game logs a few hundred events. */
const MAX_BODY = 2_000_000;
const MAX_EVENTS = 5_000;

const finishSchema = z.object({
  sessionId: z.string().uuid(),
  finalBudget: z.number().min(-1e9).max(1e9),
  bankrupt: z.boolean(),
  events: z.array(
    z.object({
      week: z.number().int().min(0).max(1_000),
      eventType: z.string().max(64),
      payload: z.record(z.string(), z.unknown()),
      createdAt: z.string().max(40).optional(),
    }),
  ).max(MAX_EVENTS),
});

function parseJson(text: string): unknown {
  try {
    return JSON.parse(text);
  } catch {
    return null;
  }
}

/** Finish session: persist decision_log + compute Manager Report server-side. */
export async function PUT(req: Request) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  if (!hasDatabase()) {
    return NextResponse.json({ error: 'Database not configured' }, { status: 503 });
  }

  const body = await req.text();
  if (body.length > MAX_BODY) {
    return NextResponse.json({ error: 'Too large' }, { status: 413 });
  }
  const parsed = finishSchema.safeParse(parseJson(body));
  if (!parsed.success) {
    return NextResponse.json({ error: 'Invalid body' }, { status: 400 });
  }

  const db = getDb();
  const [owned] = await db
    .select()
    .from(sessions)
    .where(and(eq(sessions.id, parsed.data.sessionId), eq(sessions.userId, session.user.id)))
    .limit(1);
  if (!owned) {
    return NextResponse.json({ error: 'Session not found' }, { status: 404 });
  }
  if (owned.finishedAt) {
    return NextResponse.json({ error: 'Session already finished' }, { status: 409 });
  }

  const entries = parsed.data.events.map(
    (e) =>
      ({
        id: crypto.randomUUID(),
        sessionId: parsed.data.sessionId,
        week: e.week,
        eventType: e.eventType,
        payload: e.payload,
        createdAt: e.createdAt ?? new Date().toISOString(),
      }) as unknown as DecisionLogEntry,
  );
  // The log comes from the browser: a malformed one must not leave half a session behind.
  let report: ReturnType<typeof computeManagerReport>;
  try {
    report = computeManagerReport(entries, {
      finalBudget: parsed.data.finalBudget,
      bankrupt: parsed.data.bankrupt,
    });
  } catch {
    return NextResponse.json({ error: 'Invalid log' }, { status: 400 });
  }

  if (parsed.data.events.length) {
    await db.insert(decisionLog).values(
      parsed.data.events.map((e) => ({
        sessionId: parsed.data.sessionId,
        week: e.week,
        eventType: e.eventType,
        payload: e.payload,
      })),
    );
  }

  await db
    .update(sessions)
    .set({
      finishedAt: new Date(),
      finalBudget: String(parsed.data.finalBudget),
      bankrupt: parsed.data.bankrupt,
    })
    .where(eq(sessions.id, parsed.data.sessionId));

  const [saved] = await db
    .insert(managerReports)
    .values({
      sessionId: parsed.data.sessionId,
      scores: {
        ...report.scores,
        __meta: {
          activityIndex: report.activityIndex,
          paei: report.paei,
        },
      },
      archetype: report.archetype,
      flaggedMoments: report.flaggedMoments,
    })
    .returning();

  return NextResponse.json({ report: saved });
}
