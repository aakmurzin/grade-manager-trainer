/**
 * The session secret signs who is logged in, so a value anyone can read in the repository would let
 * anyone sign in as anyone. Without a real one, login is off in production.
 */
const fromEnv = process.env.AUTH_SECRET ?? process.env.NEXTAUTH_SECRET ?? '';
const real = fromEnv.length >= 32;
const isDev = process.env.NODE_ENV === 'development';

export const loginEnabled = real || isDev;

/** The button shows up only once both keys from the Google console are set. */
export const googleEnabled = loginEnabled && !!process.env.AUTH_GOOGLE_ID && !!process.env.AUTH_GOOGLE_SECRET;

// The random stand-in keeps session probes answering "signed out" instead of failing.
export const authSecret = real ? fromEnv : isDev ? 'dev-only-auth-secret' : crypto.randomUUID() + crypto.randomUUID();

if (!loginEnabled) {
  console.error('[auth] AUTH_SECRET is missing or shorter than 32 characters: login and sign-up are disabled.');
}
