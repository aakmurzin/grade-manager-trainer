import { NextResponse } from 'next/server';
import { hash } from 'bcryptjs';
import { z } from 'zod';
import { getDb, hasDatabase } from '@/db/client';
import { trainerUsers } from '@/db/schema';
import { loginEnabled } from '@/lib/auth/secret';
import { clientIp, rateLimited } from '@/lib/rateLimit';

const bodySchema = z.object({
  email: z.string().trim().toLowerCase().max(254).email(),
  // bcrypt ignores everything past 72 bytes.
  password: z.string().min(8).refine((p) => Buffer.byteLength(p) <= 72),
});

export async function POST(req: Request) {
  if (!loginEnabled || !hasDatabase()) {
    return NextResponse.json({ error: 'Accounts are not available right now.', code: 'unavailable' }, { status: 503 });
  }
  if (await rateLimited('signup', clientIp(req), 10, 3600)) {
    return NextResponse.json({ error: 'Too many attempts. Try again later.', code: 'tooMany' }, { status: 429 });
  }

  const parsed = bodySchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: 'Invalid email or password (8 to 72 characters).', code: 'invalid' }, { status: 400 });
  }

  const email = parsed.data.email;
  const db = getDb();
  const passwordHash = await hash(parsed.data.password, 10);
  const [user] = await db
    .insert(trainerUsers)
    .values({
      email,
      passwordHash,
      managerLevel: 'trainee',
    })
    .onConflictDoNothing({ target: trainerUsers.email })
    .returning({ id: trainerUsers.id, email: trainerUsers.email });

  if (!user) {
    return NextResponse.json({ error: 'Email already registered.', code: 'taken' }, { status: 409 });
  }
  return NextResponse.json({ id: user.id, email: user.email }, { status: 201 });
}
