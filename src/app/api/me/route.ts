import { NextResponse } from 'next/server';
import { eq, inArray } from 'drizzle-orm';
import { compare } from 'bcryptjs';
import { auth } from '@/lib/auth';
import { getDb, hasDatabase } from '@/db/client';
import { decisionLog, managerReports, sessions, trainerUsers } from '@/db/schema';
import { rateLimited } from '@/lib/rateLimit';
import { readJson } from '@/lib/readJson';

export async function GET() {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  if (!hasDatabase()) {
    return NextResponse.json({
      id: session.user.id,
      email: session.user.email,
      managerLevel: 'trainee',
      gradeLinked: false,
    });
  }

  const db = getDb();
  const [user] = await db
    .select()
    .from(trainerUsers)
    .where(eq(trainerUsers.id, session.user.id))
    .limit(1);

  // Deleted from another device while this one was still signed in.
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  return NextResponse.json({
    id: user.id,
    email: user.email,
    companyName: user.companyName,
    managerLevel: user.managerLevel,
    gradeLinked: Boolean(user.gradeUserId),
  });
}

/** Deletes the account and everything it holds. Asks for the password: an open laptop is not consent. */
export async function DELETE(req: Request) {
  const session = await auth();
  const userId = session?.user?.id;
  if (!userId) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  if (!hasDatabase()) return NextResponse.json({ error: 'Accounts are not available right now.' }, { status: 503 });
  if (await rateLimited('delete', userId, 10, 900)) {
    return NextResponse.json({ error: 'Too many attempts. Try again later.' }, { status: 429 });
  }

  const body = (await readJson(req, 1_000)) as { password?: unknown } | null;
  const db = getDb();
  const [user] = await db
    .select({ passwordHash: trainerUsers.passwordHash })
    .from(trainerUsers)
    .where(eq(trainerUsers.id, userId))
    .limit(1);
  if (typeof body?.password !== 'string' || !user?.passwordHash || !(await compare(body.password, user.passwordHash))) {
    return NextResponse.json({ error: 'Wrong password' }, { status: 403 });
  }

  const own = db.select({ id: sessions.id }).from(sessions).where(eq(sessions.userId, userId));
  // One transaction; the free-play company goes with the user row.
  await db.batch([
    db.delete(managerReports).where(inArray(managerReports.sessionId, own)),
    db.delete(decisionLog).where(inArray(decisionLog.sessionId, own)),
    db.delete(sessions).where(eq(sessions.userId, userId)),
    db.delete(trainerUsers).where(eq(trainerUsers.id, userId)),
  ]);
  return NextResponse.json({ ok: true });
}
