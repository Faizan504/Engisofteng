import fs from 'node:fs';
import path from 'node:path';

/** Production domain used in canonical URLs, Open Graph, JSON-LD and the sitemap. */
export const SITE_URL = 'https://engisoftengineering.com';

/**
 * Staging switch: set SITE_NOINDEX=1 on a preview/staging server and every page is served with
 * "noindex", robots.txt blocks all crawlers. Leave it unset on the live domain.
 */
export const NOINDEX = process.env.SITE_NOINDEX === '1';

/**
 * The content files were exported from WordPress, so some JSON-LD/Open Graph image URLs still point
 * at /wp-content/... paths that do not exist on this Next.js site. Map them to /assets/... at load time
 * (keeps `npm run extract` output untouched).
 */
export function fixLegacyUrls(text: string): string {
  return text
    .replace(/\/wp-content\/themes\/engisoft\/assets\//g, '/assets/')
    .replace(/\/wp-content\/uploads\/engisoft-media\//g, '/assets/')
    .replace(/\/wp-content\/uploads\//g, '/assets/uploads/');
}

/* Intrinsic size of a local JPEG/PNG (read from the file header), cached. Used to give <img> tags
 * width/height so browsers reserve their space before they load (no layout shift, better Core Web Vitals). */
const sizeCache = new Map<string, { w: number; h: number } | null>();
function imageSize(src: string): { w: number; h: number } | null {
  if (sizeCache.has(src)) return sizeCache.get(src)!;
  let out: { w: number; h: number } | null = null;
  try {
    const b = fs.readFileSync(path.join(process.cwd(), 'public', decodeURI(src.split('?')[0])));
    if (b[0] === 0x89 && b.toString('ascii', 1, 4) === 'PNG') out = { w: b.readUInt32BE(16), h: b.readUInt32BE(20) };
    else if (b[0] === 0xff && b[1] === 0xd8) {
      for (let i = 2; i < b.length - 9; ) {
        if (b[i] !== 0xff) { i++; continue; }
        const m = b[i + 1];
        if (m >= 0xc0 && m <= 0xcf && m !== 0xc4 && m !== 0xc8 && m !== 0xcc) { out = { h: b.readUInt16BE(i + 5), w: b.readUInt16BE(i + 7) }; break; }
        i += 2 + b.readUInt16BE(i + 2);
      }
    }
  } catch {
    out = null;
  }
  sizeCache.set(src, out);
  return out;
}

/** Add width/height to local <img> tags that have none. */
export function sizeImages(html: string): string {
  return html.replace(/<img\b(?![^>]*\swidth=)[^>]*>/g, (tag) => {
    const src = tag.match(/\ssrc="(\/assets\/[^"]+\.(?:jpe?g|png))"/i)?.[1];
    const size = src && imageSize(src);
    return size ? tag.replace(/^<img\b/, `<img width="${size.w}" height="${size.h}"`) : tag;
  });
}

export type Page = {
  route: string;
  title: string;
  description: string;
  robots: string;
  canonical: string;
  og: { type?: string; title?: string; description?: string; url?: string; image?: string; siteName?: string; locale?: string };
  twitter: string;
  jsonld: unknown[];
  caseStudy: boolean;
  main: string;
  cta: string;
};
export type MenuItem = { label: string; href: string; columns?: { heading: string; links: { label: string; href: string }[] }[] };
export type Site = {
  menu: MenuItem[];
  sprite: string;
  footGrid: string;
  legal: string;
  ctaButtons: string;
  eswp: Record<string, string>;
  notFound: { title: string; main: string; cta: string };
  redirects: { source: string; destination: string; permanent: boolean }[];
};

const DIR = path.join(process.cwd(), 'content');
const read = <T,>(f: string): T => JSON.parse(fs.readFileSync(path.join(DIR, f), 'utf8')) as T;

export const site = read<Site>('site.json');
export const routes = read<{ route: string; lastmod: string }[]>('routes.json');

/** Date a route was last changed (from routes.json), or undefined. */
export const lastmodOf = (route: string) => routes.find((r) => r.route === route)?.lastmod;

/** Content of one page by its URL ("/", "/bim-staffing/onsite/"), or null. */
export function getPage(route: string): Page | null {
  const rel = route === '/' ? 'index' : route.replace(/^\/|\/$/g, '');
  const file = path.join(DIR, 'pages', rel + '.json');
  if (!fs.existsSync(file)) return null;
  const page = JSON.parse(fixLegacyUrls(fs.readFileSync(file, 'utf8'))) as Page;
  return { ...page, main: sizeImages(page.main), cta: sizeImages(page.cta) };
}

/** Last URL segment of every page directly under a prefix ("/locations/" -> ["uae", "dubai", ...]). */
export function childSlugs(prefix: string): string[] {
  return routes
    .map((r) => r.route)
    .filter((r) => r.startsWith(prefix) && r !== prefix && r.slice(prefix.length).split('/').filter(Boolean).length === 1)
    .map((r) => r.slice(prefix.length).replace(/\/$/, ''));
}

/** Section folders that have their own route folder in app/. */
export const SECTIONS = ['bim-staffing', 'engineering-staffing', 'bim-services', 'case-studies', 'industries', 'locations', 'talent-pool', 'verified-talent', 'digital-engineering', 'insights'];