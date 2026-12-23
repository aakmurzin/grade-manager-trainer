import type { Metadata } from 'next';
import { LegalPage } from '@/components/LegalPage';

export const metadata: Metadata = { title: 'Privacy Policy · Grade Business Trainer' };

export default function PrivacyPage() {
  return <LegalPage kind="privacy" />;
}
