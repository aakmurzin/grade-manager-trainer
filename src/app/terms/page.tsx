import type { Metadata } from 'next';
import { LegalPage } from '@/components/LegalPage';

export const metadata: Metadata = { title: 'Terms of Use · Grade Business Trainer' };

export default function TermsPage() {
  return <LegalPage kind="terms" />;
}
