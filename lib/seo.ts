import type { Metadata } from 'next';
import { NOINDEX, SITE_URL, site, routes, lastmodOf, getPage, childSlugs, type Page } from './content';
import { shortTitle, decode } from './llms';

const BRAND = 'ENGISOFT Engineering';
const DEFAULT_OG = { url: `${SITE_URL}/assets/img/og-default.jpg`, width: 1200, height: 630, alt: BRAND };
const LOGO = { '@type': 'ImageObject', url: `${SITE_URL}/assets/img/icon-512.png`, width: 512, height: 512 };

/**
 * Head office facts used in the Organization / LocalBusiness markup. Fill in GEO and OPENING_HOURS
 * from your Google Business Profile when you have them (left empty rather than guessed).
 */
const ADDRESS = {
  '@type': 'PostalAddress',
  streetAddress: 'Office 608, Apricot Tower, Dubai Silicon Oasis',
  addressLocality: 'Dubai',
  addressRegion: 'Dubai',
  addressCountry: 'AE',
};
const GEO: { latitude: number; longitude: number } | null = null; // e.g. { latitude: 25.12, longitude: 55.38 }
const OPENING_HOURS: string[] = []; // e.g. ['Mo-Fr 09:00-18:00']

/** On-page SEO from the content file: title, description, canonical, robots, Open Graph, Twitter. */
export function pageMetadata(page: Page): Metadata {
  const noindex = NOINDEX || /noindex/.test(page.robots);
  const title = page.og.title || page.title;
  const description = page.og.description || page.description;
  const image = page.og.image && page.og.image !== DEFAULT_OG.url ? { url: page.og.image, alt: title } : DEFAULT_OG;
  return {
    title: { absolute: page.title },
    description: page.description,
    alternates: page.canonical
      ? { canonical: page.canonical, languages: { 'en': page.canonical, 'x-default': page.canonical } }
      : undefined,
    robots: noindex
      ? { index: false, follow: !NOINDEX, googleBot: { index: false, follow: !NOINDEX } }
      : {
          index: true,
          follow: true,
          googleBot: { index: true, follow: true, 'max-image-preview': 'large', 'max-snippet': -1, 'max-video-preview': -1 },
        },
    openGraph: {
      type: (page.og.type as 'website' | 'article') || 'website',
      title,
      description,
      url: page.og.url || page.canonical,
      siteName: page.og.siteName || BRAND,
      locale: page.og.locale || 'en_US',
      images: [image],
    },
    twitter: { card: 'summary_large_image', site: '@ENGISOFTDUBAI', title, description, images: [image.url] },
  };
}

/* ------------------------------------------------------------------------------------------------
 * Structured data (JSON-LD). The content files already carry Organization, WebSite, Service, FAQ,
 * Breadcrumb and Article markup. These helpers add the entity facts that search engines and AI
 * answer engines (ChatGPT, Perplexity, Google AI Overviews, Copilot, Claude) use to understand who
 * the company is, what it does and where: a full Organization profile, a WebPage node on every page
 * linking page -> site -> organization, and a dateModified for freshness.
 * ---------------------------------------------------------------------------------------------- */

type Node = Record<string, unknown>;
const ORG_ID = `${SITE_URL}/#organization`;
const WEBSITE_ID = `${SITE_URL}/#website`;
const PAGE_TYPES = ['WebPage', 'AboutPage', 'ContactPage', 'CollectionPage', 'FAQPage', 'ItemPage', 'ProfilePage'];

/** Service names from the main menu ("BIM Coordination", "Scan to BIM" ...) = what the company knows about. */
const knowsAbout = (() => {
  const names = new Set<string>(['Building Information Modeling (BIM)', 'BIM staffing', 'Engineering staffing', 'ISO 19650', 'Revit', 'Navisworks', 'Digital engineering']);
  const topical = /^\/(bim-services|digital-engineering|bim-staffing|engineering-staffing)\/[^/]+\/$/;
  for (const item of site.menu) for (const col of item.columns || []) for (const l of col.links) if (topical.test(l.href)) names.add(l.label);
  return [...names];
})();

/** One-sentence company summary (home page meta description). */
const orgDescription = getPage('/')?.description || '';

function enrichOrganization(n: Node): Node {
  const served = new Set<unknown>([...((n.areaServed as unknown[]) || []), 'GB', 'US', 'AU', 'SG']);
  return {
    ...n,
    alternateName: n.alternateName || ['ENGISOFT', 'Engisoft Engineering Dubai'],
    description: n.description || orgDescription,
    logo: LOGO,
    image: n.image || DEFAULT_OG.url,
    address: ADDRESS,
    hasMap: `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent('Apricot Tower, Dubai Silicon Oasis, Dubai')}`,
    ...(GEO ? { geo: { '@type': 'GeoCoordinates', ...GEO } } : {}),
    ...(OPENING_HOURS.length ? { openingHours: OPENING_HOURS } : {}),
    slogan: 'Beyond BIM staffing. Verified talent. Assured performance.',
    areaServed: [...served, { '@type': 'Place', name: 'Europe' }],
    knowsAbout,
    contactPoint: n.contactPoint || [
      {
        '@type': 'ContactPoint',
        contactType: 'sales',
        telephone: n.telephone,
        email: n.email,
        areaServed: [...served],
        availableLanguage: ['English'],
      },
    ],
  };
}

/** Graph nodes of a page's JSON-LD, flattened. */
function nodesOf(jsonld: unknown[]): Node[] {
  return jsonld.flatMap((b) => {
    const block = b as Node;
    return Array.isArray(block['@graph']) ? (block['@graph'] as Node[]) : [block];
  });
}

const typesOf = (n: Node) => ([] as unknown[]).concat(n['@type'] || []).map(String);

const HOME_CRUMB = { '@type': 'ListItem', position: 1, name: 'Home', item: `${SITE_URL}/` };
const PRIMARY_TYPES = ['Service', 'Article', 'BlogPosting', 'NewsArticle'];

/** Breadcrumb trails must start at the home page; many exported ones start at the section. */
function fixBreadcrumb(n: Node, url: string): Node {
  const items = ((n.itemListElement as Node[]) || []).filter((i) => i.item !== `${SITE_URL}/`);
  return {
    ...n,
    '@id': n['@id'] || `${url}#breadcrumb`,
    itemListElement: [HOME_CRUMB, ...items.map((i, k) => ({ ...i, position: k + 2 }))],
  };
}

/** Child pages of a hub page (/bim-services/ -> every /bim-services/x/), as an ItemList. */
function childList(route: string): Node | null {
  const kids = childSlugs(route)
    .map((slug) => ({ route: `${route}${slug}/`, page: getPage(`${route}${slug}/`) }))
    .filter((k) => k.page && !/noindex/.test(k.page.robots));
  if (!kids.length) return null;
  return {
    '@type': 'ItemList',
    numberOfItems: kids.length,
    itemListElement: kids.map((k, i) => ({ '@type': 'ListItem', position: i + 1, url: SITE_URL + k.route, name: shortTitle(k.page!.title) })),
  };
}

/** JSON-LD for a page: the exported markup plus the entity enrichment above, as one @graph. */
export function enhancedJsonLd(page: Page, route: string): unknown[] {
  const url = page.canonical || SITE_URL + route;
  const modified = lastmodOf(route);
  const image = page.og.image || DEFAULT_OG.url;
  let primaryId: string | undefined;

  const nodes: Node[] = nodesOf(page.jsonld || []).map((n) => {
    const { ['@context']: _ctx, ...node } = n;
    void _ctx;
    const types = typesOf(node);
    if (node['@id'] === ORG_ID) return enrichOrganization(node);
    if (node['@id'] === WEBSITE_ID) return { ...node, description: node.description || orgDescription, inLanguage: 'en' };
    if (types.includes('BreadcrumbList')) return fixBreadcrumb(node, url);

    // The page's main entity (a Service, an Article / case study, a blog post): give it an @id and dates.
    if (types.some((t) => PRIMARY_TYPES.includes(t)) && !primaryId) {
      const isArticle = !types.includes('Service');
      primaryId = (node['@id'] as string) || `${url}#${isArticle ? 'article' : 'service'}`;
      const out: Node = { ...node, '@id': primaryId };
      if (isArticle) {
        out.mainEntityOfPage = { '@id': `${url}#webpage` };
        out.datePublished = node.datePublished || modified;
        out.dateModified = node.dateModified || modified;
        out.image = node.image || image;
        if (typeof node.locationCreated === 'string') out.locationCreated = { '@type': 'Place', name: node.locationCreated };
        out.inLanguage = node.inLanguage || 'en';
      } else {
        out.image = node.image || image;
      }
      return out;
    }

    if (types.some((t) => PAGE_TYPES.includes(t)) && !types.includes('FAQPage')) {
      const out: Node = {
        ...node,
        '@id': node['@id'] || `${url}#webpage`,
        url: node.url || url,
        isPartOf: node.isPartOf || { '@id': WEBSITE_ID },
        inLanguage: node.inLanguage || 'en',
        ...(modified && !node.dateModified ? { dateModified: modified } : {}),
      };
      if (types.includes('CollectionPage') && !node.mainEntity) {
        const list = childList(route);
        if (list) out.mainEntity = list;
      }
      return out;
    }
    return node;
  });

  // Every page gets a WebPage node (unless it already declares one) tying page -> website -> organization.
  const hasPage = nodes.some((n) => typesOf(n).some((t) => PAGE_TYPES.includes(t) && t !== 'FAQPage'));
  const crumb = nodes.find((n) => typesOf(n).includes('BreadcrumbList'));
  if (!hasPage) {
    nodes.push({
      '@type': 'WebPage',
      '@id': `${url}#webpage`,
      url,
      name: decode(page.title),
      description: decode(page.description),
      isPartOf: { '@id': WEBSITE_ID },
      about: { '@id': ORG_ID },
      publisher: { '@id': ORG_ID },
      inLanguage: 'en',
      primaryImageOfPage: { '@type': 'ImageObject', url: image },
      ...(modified ? { dateModified: modified } : {}),
      ...(crumb ? { breadcrumb: { '@id': crumb['@id'] } } : {}),
      ...(primaryId ? { mainEntity: { '@id': primaryId } } : {}),
    });
  }
  return [{ '@context': 'https://schema.org', '@graph': nodes }];
}

/** Every indexable route with its share image (for the image entries in the sitemap). */
export const imageOf = (route: string) => getPage(route)?.og.image || DEFAULT_OG.url;
export const indexableRoutes = () => routes.filter((r) => !/noindex/.test(getPage(r.route)?.robots || ''));
