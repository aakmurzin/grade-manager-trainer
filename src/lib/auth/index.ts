import NextAuth from 'next-auth';
import Credentials from 'next-auth/providers/credentials';
import { compare } from 'bcryptjs';
import { eq } from 'drizzle-orm';
import { getDb, hasDatabase } from '@/db/client';
import { trainerUsers } from '@/db/schema';
import { authSecret, loginEnabled } from '@/lib/auth/secret';
import { clientIp, rateLimited } from '@/lib/rateLimit';

/** Compared against when the email is unknown, so timing does not reveal who has an account. */
const NO_USER_HASH = '$2b$10$'.padEnd(60, 'a');

export const { handlers, auth, signIn, signOut } = NextAuth({
  trustHost: true,
  secret: authSecret,
  providers: [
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
  },
  callbacks: {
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
