import { sql } from 'drizzle-orm';
import { getDb, hasDatabase } from '@/db/client';
import { rateLimits } from '@/db/schema';
import { authSecret } from '@/lib/auth/secret';

const memory = new Map<string, { hits: number; resetAt: number }>();

async function sha256(text: string) {
  const bytes = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return Buffer.from(bytes).toString('hex');
}

/** Vercel sets x-real-ip itself, so a client cannot choose it. */
export const clientIp = (req: Request | undefined) => req?.headers?.get('x-real-ip') ?? 'local';

/** Counts one attempt; true when `who` has made more than `max` within `seconds`. Stores only hashes. */
export async function rateLimited(name: string, who: string, max: number, seconds: number): Promise<boolean> {
  const key = `${name}:${await sha256(`${authSecret}:${who}`)}`;
  const now = Date.now();
  const resetAt = now + seconds * 1000;
  if (hasDatabase()) {
    try {
      const [row] = await getDb()
        .insert(rateLimits)
        .values({ key, hits: 1, resetAt: new Date(resetAt) })
        .onConflictDoUpdate({
          target: rateLimits.key,
          set: {
            hits: sql`case when ${rateLimits.resetAt} < now() then 1 else ${rateLimits.hits} + 1 end`,
            resetAt: sql`case when ${rateLimits.resetAt} < now() then excluded.reset_at else ${rateLimits.resetAt} end`,
          },
        })
        .returning({ hits: rateLimits.hits });
      return row!.hits > max;
    } catch (err) {
      console.error('[rate-limit] falling back to memory', err);
    }
  }
  if (memory.size > 5000) memory.clear();
  const seen = memory.get(key);
  const next = seen && seen.resetAt > now ? { ...seen, hits: seen.hits + 1 } : { hits: 1, resetAt };
  memory.set(key, next);
  return next.hits > max;
}
