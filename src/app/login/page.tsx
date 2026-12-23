import { AuthForm, type AuthPageProps } from '@/components/AuthForm';
import { googleEnabled } from '@/lib/auth/secret';

// The Google keys are read when the page is opened, not when the site is built.
export const dynamic = 'force-dynamic';

export default function LoginPage({ searchParams }: AuthPageProps) {
  return <AuthForm mode="login" google={googleEnabled} searchParams={searchParams} />;
}
