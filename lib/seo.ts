import type { Metadata } from 'next';
import { NOINDEX, SITE_URL, site, lastmodOf, getPage, type Page } from './content';

const BRAND = 'ENGISOFT Engineering';
const DEFAULT_OG = { url: `${SITE_URL}/assets/img/og-default.jpg`, width: 1200, height: 630, alt: BRAND };

/** On-page SEO from the content file: title, description, canonical, robots, Open Graph, Twitter. */
export function pageMetadata(page: Page): Metadata {
  const noindex = NOINDEX || /noindex/.test(page.robots);
  const title = page.og.title || page.title;
  const description = page.og.description || page.description;
  const image = page.og.image && page.og.image !== DEFAULT_OG.url ? { url: page.og.image, alt: title } : DEFAULT_OG;
  return {
    title: { absolute: page.title },
    description: page.description,
    alternates: { canonical: page.canonical || undefined },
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
    logo: { '@type': 'ImageObject', url: `${SITE_URL}/assets/img/favicon.svg` },
    image: n.image || DEFAULT_OG.url,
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

/** JSON-LD for a page: the exported markup plus the entity enrichment above, as one @graph. */
export function enhancedJsonLd(page: Page, route: string): unknown[] {
  const url = page.canonical || SITE_URL + route;
  const modified = lastmodOf(route);
  const nodes: Node[] = nodesOf(page.jsonld || []).map((n) => {
    const { ['@context']: _ctx, ...node } = n;
    void _ctx;
    if (node['@id'] === ORG_ID) return enrichOrganization(node);
    if (node['@id'] === WEBSITE_ID) return { ...node, description: node.description || orgDescription, inLanguage: 'en' };
    if (typesOf(node).some((t) => PAGE_TYPES.includes(t)) && !typesOf(node).includes('FAQPage')) {
      return { ...node, isPartOf: node.isPartOf || { '@id': WEBSITE_ID }, inLanguage: node.inLanguage || 'en' };
    }
    return node;
  });

  // Every page gets a WebPage node (unless it already declares one) tying page -> website -> organization.
  const hasPage = nodes.some((n) => typesOf(n).some((t) => PAGE_TYPES.includes(t) && t !== 'FAQPage'));
  const crumb = nodes.find((n) => typesOf(n).includes('BreadcrumbList'));
  if (crumb && !crumb['@id']) crumb['@id'] = `${url}#breadcrumb`;
  if (!hasPage) {
    nodes.push({
      '@type': 'WebPage',
      '@id': `${url}#webpage`,
      url,
      name: page.title,
      description: page.description,
      isPartOf: { '@id': WEBSITE_ID },
      about: { '@id': ORG_ID },
      publisher: { '@id': ORG_ID },
      inLanguage: 'en',
      primaryImageOfPage: { '@type': 'ImageObject', url: page.og.image || DEFAULT_OG.url },
      ...(modified ? { dateModified: modified } : {}),
      ...(crumb ? { breadcrumb: { '@id': crumb['@id'] } } : {}),
    });
  }
  return [{ '@context': 'https://schema.org', '@graph': nodes }];
}
