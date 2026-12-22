import type { Metadata, Viewport } from 'next';
import { Analytics } from '@vercel/analytics/next';
import { Providers } from '@/components/Providers';
import './globals.css';

export const metadata: Metadata = {
  title: 'Grade Business Trainer',
  description:
    'Management flight simulator for agencies and IT teams — hire, deliver, read your P&L and Manager Report.',
  appleWebApp: { capable: true, title: 'Grade Trainer', statusBarStyle: 'default' },
  icons: { apple: '/assets/ui/grade_logo_sm.png' },
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
  themeColor: '#8fd0f7',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <Providers>{children}</Providers>
        <Analytics />
      </body>
    </html>
  );
}
