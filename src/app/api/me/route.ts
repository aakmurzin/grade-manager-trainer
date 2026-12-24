import { NextResponse } from 'next/server';
import { eq, inArray } from 'drizzle-orm';
import { compare } from 'bcryptjs';
import { auth } from '@/lib/auth';
import { getDb, hasDatabase } from '@/db/client';
import { decisionLog, managerReports, sessions, trainerUsers } from '@/db/schema';
import { isRude } from '@/game/farm/rude';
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
    // Names from before the filter: the game asks for another one.
    companyName: user.companyName && !isRude(user.companyName) ? user.companyName : null,
    managerLevel: user.managerLevel,
    gradeLinked: Boolean(user.gradeUserId),
    hasPassword: Boolean(user.passwordHash),
    marketing: Boolean(user.marketingConsentAt),
    marketingAsked: Boolean(user.marketingAskedAt),
    inCity: !user.cityHiddenAt,
  });
}

/** Turns one thing on or off: marketing emails, or the company on the city map. */
export async function PATCH(req: Request) {
  const session = await auth();
  const userId = session?.user?.id;
  if (!userId) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  if (!hasDatabase()) return NextResponse.json({ error: 'Accounts are not available right now.' }, { status: 503 });
  const body = (await readJson(req, 1_000)) as { marketing?: unknown; inCity?: unknown } | null;
  const { marketing, inCity } = body ?? {};
  const now = new Date();
  const set =
    typeof marketing === 'boolean' && inCity === undefined
      ? { marketingConsentAt: marketing ? now : null, marketingAskedAt: now }
      : typeof inCity === 'boolean' && marketing === undefined
        ? { cityHiddenAt: inCity ? null : now }
        : null;
  if (!set) return NextResponse.json({ error: 'Invalid choice' }, { status: 400 });
  const [row] = await getDb()
    .update(trainerUsers)
    .set(set)
    .where(eq(trainerUsers.id, userId))
    .returning({ id: trainerUsers.id });
  if (!row) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  return NextResponse.json({ marketing, inCity });
}

/**
 * Deletes the account and everything it holds. An open laptop is not consent, so it asks for the
 * password, or for the email to be typed when the account signs in with Google and has none.
 */
export async function DELETE(req: Request) {
  const session = await auth();
  const userId = session?.user?.id;
  if (!userId) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  if (!hasDatabase()) return NextResponse.json({ error: 'Accounts are not available right now.' }, { status: 503 });
  if (await rateLimited('delete', userId, 10, 900)) {
    return NextResponse.json({ error: 'Too many attempts. Try again later.' }, { status: 429 });
  }

  const body = (await readJson(req, 1_000)) as { password?: unknown; email?: unknown } | null;
  const db = getDb();
  const [user] = await db
    .select({ passwordHash: trainerUsers.passwordHash, email: trainerUsers.email })
    .from(trainerUsers)
    .where(eq(trainerUsers.id, userId))
    .limit(1);
  const confirmed = user?.passwordHash
    ? typeof body?.password === 'string' && (await compare(body.password, user.passwordHash))
    : !!user && typeof body?.email === 'string' && body.email.trim().toLowerCase() === user.email;
  if (!confirmed) {
    return NextResponse.json({ error: 'Wrong password or email' }, { status: 403 });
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
