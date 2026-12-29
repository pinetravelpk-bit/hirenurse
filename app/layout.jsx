import './globals.css';
import { site } from '../lib/site.mjs';

const verification = Object.fromEntries(Object.entries(site.verification).filter(([, v]) => v));

export const metadata = {
  metadataBase: new URL(site.url),
  title: { default: 'HireNurse.pk | Hire Qualified Nurses in Pakistan', template: '%s | HireNurse.pk' },
  description: site.description,
  applicationName: site.name,
  authors: [{ name: site.name, url: site.url }],
  creator: site.name,
  publisher: site.name,
  category: 'Healthcare staffing',
  formatDetection: { telephone: true, email: true, address: true },
  robots: { index: true, follow: true, googleBot: { index: true, follow: true, 'max-image-preview': 'large', 'max-snippet': -1, 'max-video-preview': -1 } },
  icons: { icon: [{ url: '/favicon.ico?v=2', sizes: 'any' }, { url: '/favicon-96.png?v=2', type: 'image/png', sizes: '96x96' }], apple: '/apple-touch-icon.png?v=2' },
  manifest: '/manifest.webmanifest',
  appleWebApp: { capable: true, title: 'HireNurse', statusBarStyle: 'default' },
  verification: { google: verification.google, other: { ...(verification.bing ? { 'msvalidate.01': verification.bing } : {}), ...(verification.yandex ? { 'yandex-verification': verification.yandex } : {}) } },
  other: { 'geo.region': 'PK', 'geo.placename': 'Pakistan', 'content-language': site.language },
};
export const viewport = { colorScheme: 'only light', themeColor: '#073e59', width: 'device-width', initialScale: 1, viewportFit: 'cover' };

export default function RootLayout({ children }) {
  return (
    <html lang="en-PK">
      <head>
        <link rel="alternate" type="text/plain" href="/llms.txt" title="LLM-friendly site summary" />
        <link rel="preload" as="image" href="/images/hero.webp" fetchPriority="high" />
      </head>
      <body>{children}</body>
    </html>
  );
}
