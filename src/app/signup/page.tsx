'use client';

import { AuthForm, type AuthPageProps } from '@/components/AuthForm';

export default function SignupPage(props: AuthPageProps) {
  return <AuthForm mode="signup" {...props} />;
}
