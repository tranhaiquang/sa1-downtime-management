import type { Metadata, Viewport } from 'next';
import { Be_Vietnam_Pro } from 'next/font/google';
import { AppShell } from '@/components/AppShell';
import { getServerData } from '@/lib/data';
import { Analytics } from '@vercel/analytics/next';
import './globals.css';

export const dynamic = 'force-dynamic';

const beVietnamPro = Be_Vietnam_Pro({
  subsets: ['latin', 'vietnamese'],
  weight: ['400', '500', '600', '700', '800'],
  variable: '--font-be-vietnam-pro',
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'SA1 Downtime Management',
  manifest: '/manifest.webmanifest',
  icons: {
    icon: '/favicon.ico',
    apple: '/apple-touch-icon.png',
  },
  appleWebApp: {
    capable: true,
    title: 'SA1 DT',
    statusBarStyle: 'black',
  },
};

export const viewport: Viewport = {
  themeColor: '#0d274f',
  viewportFit: 'cover',
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const initialData = await getServerData();

  return (
    <html lang="vi" className={beVietnamPro.variable}>
      <body className="text-[#18181b] antialiased">
        <AppShell initialData={initialData} demo={process.env.TURSO_DATABASE_URL?.endsWith('/sa1-demo.db') ?? false}>{children}</AppShell>
        {process.env.VERCEL && <Analytics />}
      </body>
    </html>
  );
}
