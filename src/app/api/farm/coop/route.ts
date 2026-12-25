import { NextResponse } from 'next/server';
import { z } from 'zod';
import { hasDatabase } from '@/db/client';
import { COOP_SIZES, FARM_DOMAINS } from '@/game/farm/catalog';
import { cleanName } from '@/game/farm/rating';
import { auth } from '@/lib/auth';
import { accept, cancel, coopOf, decline, invite, inviteBy, link } from '@/lib/coop';
import { clientIp, rateLimited } from '@/lib/rateLimit';
import { readJson } from '@/lib/readJson';

const answer = (body: unknown, status = 200) => NextResponse.json(body, { status, headers: { 'Cache-Control': 'no-store' } });
const fail = (error: string, status: number) => answer({ error }, status);

/** Joint work of the player, or with `?code=` who is behind an invite link; that one is open to everyone. */
export async function GET(req: Request) {
  if (!hasDatabase()) return fail('Not available right now.', 503);
  const userId = (await auth())?.user?.id;
  if (await rateLimited('coop', userId ?? clientIp(req), 300, 600)) return fail('Too many requests', 429);
  const code = new URL(req.url).searchParams.get('code');
  if (code != null) {
    const found = code.length <= 40 ? await inviteBy(code) : null;
    return found ? answer(found) : fail('gone', 404);
  }
  if (!userId) return fail('Unauthorized', 401);
  const coop = await coopOf(userId);
  return coop ? answer(coop) : fail('No company', 404);
}

const request = z.discriminatedUnion('do', [
  z.object({ do: z.literal('invite'), name: z.string().max(60).transform(cleanName).optional(), friend: z.uuid().optional(), offer: z.object({ size: z.number().int().min(0).max(COOP_SIZES.length - 1), field: z.enum(FARM_DOMAINS) }).optional() }),
  z.object({ do: z.literal('link') }),
  z.object({ do: z.literal('accept'), id: z.uuid() }),
  z.object({ do: z.literal('decline'), id: z.uuid() }),
  z.object({ do: z.literal('cancel'), id: z.uuid() }),
]);

/** Answers with the fresh picture, or with a reason from `CoopError`. */
export async function POST(req: Request) {
  const userId = (await auth())?.user?.id;
  if (!userId) return fail('Unauthorized', 401);
  if (!hasDatabase()) return fail('Not available right now.', 503);
  if (await rateLimited('coop-write', userId, 60, 600)) return fail('Too many requests', 429);
  const parsed = request.safeParse(await readJson(req, 1_000));
  if (!parsed.success) return fail('Invalid request', 400);
  const a = parsed.data;
  const error =
    a.do === 'invite'
      ? await invite(userId, a)
      : a.do === 'accept'
        ? await accept(userId, a.id)
        : a.do === 'decline'
          ? await decline(userId, a.id)
          : a.do === 'link'
            ? await link(userId)
            : await cancel(userId);
  if (typeof error === 'string') return fail(error, 409);
  return answer(await coopOf(userId));
}
