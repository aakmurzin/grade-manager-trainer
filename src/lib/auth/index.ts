import NextAuth from 'next-auth';
import Credentials from 'next-auth/providers/credentials';
import Google from 'next-auth/providers/google';
import { compare } from 'bcryptjs';
import { eq, sql } from 'drizzle-orm';
import { cookies } from 'next/headers';
import { getDb, hasDatabase } from '@/db/client';
import { trainerUsers } from '@/db/schema';
import { NEWS_COOKIE } from '@/lib/auth/news';
import { authSecret, googleEnabled, loginEnabled } from '@/lib/auth/secret';
import { clientIp, rateLimited } from '@/lib/rateLimit';

/** Compared against when the email is unknown, so timing does not reveal who has an account. */
const NO_USER_HASH = '$2b$10$'.padEnd(60, 'a');

/**
 * The account behind an email Google has confirmed, made on the first visit.
 * Sign-up does not check that an email belongs to whoever typed it, so a password set before is
 * dropped: otherwise a stranger could register someone's email and share the account later.
 */
async function googleAccount(email: string, news: boolean): Promise<string> {
  const [row] = await getDb()
    .insert(trainerUsers)
    .values({ email, managerLevel: 'trainee', marketingConsentAt: news ? new Date() : null })
    .onConflictDoUpdate({
      target: trainerUsers.email,
      set: {
        passwordHash: null,
        // An empty box at sign-in is not a refusal of what was agreed to earlier.
        marketingConsentAt: sql`coalesce(${trainerUsers.marketingConsentAt}, excluded.marketing_consent_at)`,
      },
    })
    .returning({ id: trainerUsers.id });
  return row.id;
}

export const { handlers, auth, signIn, signOut } = NextAuth({
  trustHost: true,
  secret: authSecret,
  providers: [
    ...(googleEnabled ? [Google] : []),
    Credentials({
      name: 'Email',
      credentials: {
        email: { label: 'Email', type: 'email' },
        password: { label: 'Password', type: 'password' },
      },
      async authorize(credentials, req) {
        if (!loginEnabled || !hasDatabase()) return null;
        const email = String(credentials?.email ?? '')
          .trim()
          .toLowerCase();
        const password = String(credentials?.password ?? '');
        if (!email || !password || email.length > 254 || password.length > 128) return null;
        // Per address stops guessing one password on many accounts, per email the other way round.
        const blocked = await Promise.all([
          rateLimited('login-ip', clientIp(req), 30, 900),
          rateLimited('login-email', email, 10, 900),
        ]);
        if (blocked.some(Boolean)) return null;

        const db = getDb();
        const [user] = await db
          .select()
          .from(trainerUsers)
          .where(eq(trainerUsers.email, email))
          .limit(1);
        const ok = await compare(password, user?.passwordHash ?? NO_USER_HASH);
        if (!ok || !user?.passwordHash) return null;
        return {
          id: user.id,
          email: user.email,
          name: user.email,
        };
      },
    }),
  ],
  session: { strategy: 'jwt', maxAge: 30 * 24 * 60 * 60 },
  pages: {
    signIn: '/login',
    error: '/login',
  },
  callbacks: {
    async signIn({ user, account, profile }) {
      if (account?.provider !== 'google') return true;
      const email = profile?.email?.trim().toLowerCase();
      if (!hasDatabase() || !email || profile?.email_verified !== true) return false;
      // The same object goes on to the jwt callback below.
      const news = (await cookies()).get(NEWS_COOKIE)?.value === '1';
      user.id = await googleAccount(email, news);
      user.email = email;
      // The privacy policy promises not to keep these, not even in the session cookie.
      user.name = null;
      user.image = null;
      return true;
    },
    async jwt({ token, user }) {
      if (user) {
        token.sub = user.id;
        token.email = user.email;
      }
      return token;
    },
    async session({ session, token }) {
      if (session.user && token.sub) {
        session.user.id = token.sub;
        session.user.email = token.email as string;
      }
      return session;
    },
  },
});
