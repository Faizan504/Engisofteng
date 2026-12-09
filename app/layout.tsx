import type { Metadata, Viewport } from 'next';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { site, SITE_URL } from '@/lib/content';

// cache-busting stamp per file: assets are cached for a year, so a changed file gets a new URL
const v = (rel: string) => {
  try {
    return crypto.createHash('md5').update(fs.readFileSync(path.join(process.cwd(), 'public', rel))).digest('hex').slice(0, 10);
  } catch {
    return '1';
  }
};
const asset = (rel: string) => `/${rel}?v=${v(rel)}`;

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  applicationName: 'ENGISOFT Engineering',
  authors: [{ name: 'ENGISOFT Engineering', url: SITE_URL }],
  creator: 'ENGISOFT Engineering',
  publisher: 'ENGISOFT Engineering',
  category: 'Engineering services',
  formatDetection: { telephone: false, address: false, email: false },
  icons: {
    icon: [
      { url: '/assets/img/favicon.svg', type: 'image/svg+xml' },
      { url: '/assets/img/icon-48.png', type: 'image/png', sizes: '48x48' },
    ],
    apple: [{ url: '/assets/img/apple-touch-icon.png', sizes: '180x180' }],
  },
  // Local (geographic) signals: head office in Dubai, UAE (Apricot Tower, Dubai Silicon Oasis)
  other: { 'geo.region': 'AE-DU', 'geo.placename': 'Dubai', 'content-language': 'en' },
  // Paste the codes from Google Search Console / Bing Webmaster Tools into .env when going live
  verification: {
    google: process.env.GOOGLE_SITE_VERIFICATION || undefined,
    other: process.env.BING_SITE_VERIFICATION ? { 'msvalidate.01': process.env.BING_SITE_VERIFICATION } : undefined,
  },
};

export const viewport: Viewport = { width: 'device-width', initialScale: 1, themeColor: '#0B0B0C' };

// settings read by assets/js/main.js (asset paths, hero frames, the form endpoint, the email fallback)
const ESWP = { assets: '/assets/', seq: '/assets/seq/hero/', ajax: '/api/enquiry/', email: site.eswp.email || 'enquiry@engisoftengineering.com' };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en-US" suppressHydrationWarning>
      <head>
        <link rel="preload" href="/assets/fonts/Manrope-normal-300-800.woff2" as="font" type="font/woff2" crossOrigin="" />
        <link rel="preload" href="/assets/fonts/InstrumentSerif-italic-400.woff2" as="font" type="font/woff2" crossOrigin="" />
        <link rel="stylesheet" href={asset('assets/css/style.css')} />
        <link rel="alternate" type="text/plain" href="/llms.txt" title="LLM-readable site summary" />
        <script dangerouslySetInnerHTML={{ __html: "document.documentElement.classList.add('js')" }} />
      </head>
      <body suppressHydrationWarning>
        <div style={{ display: 'contents' }} dangerouslySetInnerHTML={{ __html: site.sprite }} />
        {children}
        <script dangerouslySetInnerHTML={{ __html: `var ESWP = ${JSON.stringify(ESWP)};` }} />
        <script src={asset('assets/vendor/gsap.min.js')} defer />
        <script src={asset('assets/vendor/ScrollTrigger.min.js')} defer />
        <script src={asset('assets/vendor/lenis.min.js')} defer />
        <script src={asset('assets/js/bim.js')} defer />
        <script src={asset('assets/js/main.js')} defer />
      </body>
    </html>
  );
}