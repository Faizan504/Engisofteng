import type { NextConfig } from 'next';
import fs from 'node:fs';
import path from 'node:path';

// 301 redirects from the old engisoftengineering.com URLs (same map as the WordPress theme and .htaccess)
const site = JSON.parse(fs.readFileSync(path.join(__dirname, 'content', 'site.json'), 'utf8'));

const nextConfig: NextConfig = {
  trailingSlash: true, // URLs end in "/" exactly like the WordPress site (/bim-staffing/onsite/)
  poweredByHeader: false,
  async redirects() {
    return site.redirects;
  },
  async headers() {
    return [
      { source: '/assets/:path*', headers: [{ key: 'Cache-Control', value: 'public, max-age=31536000, immutable' }] },
      {
        source: '/:path*',
        headers: [
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
          { key: 'X-Frame-Options', value: 'SAMEORIGIN' },
          { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=()' },
          { key: 'Strict-Transport-Security', value: 'max-age=31536000; includeSubDomains' },
          // staging / preview servers: SITE_NOINDEX=1 keeps every URL (pages, images, PDFs) out of search
          ...(process.env.SITE_NOINDEX === '1' ? [{ key: 'X-Robots-Tag', value: 'noindex, nofollow' }] : []),
        ],
      },
      { source: '/api/:path*', headers: [{ key: 'X-Robots-Tag', value: 'noindex' }] },
    ];
  },
};

export default nextConfig;