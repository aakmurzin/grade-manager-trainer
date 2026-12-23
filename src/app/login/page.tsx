'use client';

import { AuthForm, type AuthPageProps } from '@/components/AuthForm';

export default function LoginPage(props: AuthPageProps) {
  return <AuthForm mode="login" {...props} />;
}
