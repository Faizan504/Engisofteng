import { routes, getPage, site, SITE_URL } from './content';

/**
 * llms.txt (https://llmstxt.org): a plain-Markdown map of the site for AI assistants and answer
 * engines. /llms.txt lists every page with a one-line summary; /llms-full.txt adds each page's text.
 */

const SECTIONS: [string, string][] = [
  ['/bim-staffing/', 'BIM staffing models'],
  ['/engineering-staffing/', 'Engineering staffing by discipline'],
  ['/talent-pool/', 'Talent pool'],
  ['/verified-talent/', 'Verified talent'],
  ['/bim-services/', 'BIM services'],
  ['/digital-engineering/', 'Digital engineering'],
  ['/industries/', 'Industries'],
  ['/locations/', 'Locations'],
  ['/case-studies/', 'Case studies'],
  ['/insights/', 'Insights (articles)'],
];

const ENTITIES: Record<string, string> = { amp: '&', lt: '<', gt: '>', quot: '"', '#39': "'", apos: "'", nbsp: ' ', mdash: '—', ndash: '–', rsquo: '’', lsquo: '‘', rdquo: '”', ldquo: '“', hellip: '…', middot: '·', times: '×' };
export const decode = (s: string) =>
  s.replace(/&(#x[0-9a-f]+|#\d+|[a-z0-9]+);/gi, (m, e: string) =>
    e[0] === '#' ? String.fromCodePoint(parseInt(e[1].toLowerCase() === 'x' ? e.slice(2) : e.slice(1), e[1].toLowerCase() === 'x' ? 16 : 10)) : (ENTITIES[e.toLowerCase()] ?? m),
  );

export const shortTitle = (t: string) => decode(t).replace(/\s*\|\s*ENGISOFT.*$/i, '').trim();

/** Readable Markdown-ish text of a page body: headings, paragraphs, list items; no scripts or SVG. */
export function htmlToText(html: string): string {
  return decode(
    html
      .replace(/<(script|style|svg|video|noscript|form)\b[\s\S]*?<\/\1>/gi, ' ')
      .replace(/<h([1-4])\b[^>]*>/gi, (_m, n: string) => `\n\n${'#'.repeat(Number(n) + 1)} `)
      .replace(/<\/h[1-6]>/gi, '\n')
      .replace(/<li\b[^>]*>/gi, '\n- ')
      .replace(/<(p|div|section|article|br|tr|dd|dt|blockquote|figcaption)\b[^>]*>/gi, '\n')
      .replace(/<[^>]+>/g, ' '),
  )
    .replace(/[ \t ]+/g, ' ')
    .replace(/ *\n */g, '\n')
    .replace(/\n- (?=\n|$)/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

function header(): string {
  const home = getPage('/');
  const e = site.eswp || {};
  return [
    '# ENGISOFT Engineering',
    '',
    `> ${home ? decode(home.description) : 'BIM staffing, BIM services and engineering talent from Dubai.'}`,
    '',
    'ENGISOFT Engineering is a Dubai-based BIM (Building Information Modeling) staffing and BIM services company.',
    'It supplies onsite and remote BIM engineers, modelers, coordinators and managers, delivers BIM modeling,',
    'coordination, Scan-to-BIM and digital engineering, and serves AEC clients in the UAE, Saudi Arabia, Qatar,',
    'Bahrain, Kuwait, Oman, the UK, Europe, the US, Australia and Singapore.',
    '',
    '- Head office: Office 608, Apricot Tower, Dubai Silicon Oasis, Dubai, United Arab Emirates',
    `- Email: ${e.email || 'enquiry@engisoftengineering.com'}`,
    '- Phone: +971 58 867 2901',
    `- Website: ${SITE_URL}/`,
    `- Request BIM professionals: ${SITE_URL}/request-talent/`,
    `- Contact: ${SITE_URL}/contact/`,
  ].join('\n');
}

type Entry = { route: string; title: string; description: string };
function entries(): Entry[] {
  return routes
    .map((r) => {
      const p = getPage(r.route);
      return p && !/noindex/.test(p.robots) ? { route: r.route, title: shortTitle(p.title), description: decode(p.description) } : null;
    })
    .filter((x): x is Entry => !!x);
}

function grouped(): [string, Entry[]][] {
  const all = entries();
  const used = new Set<string>();
  const out: [string, Entry[]][] = [];
  for (const [prefix, name] of SECTIONS) {
    const list = all.filter((e) => e.route.startsWith(prefix));
    list.forEach((e) => used.add(e.route));
    if (list.length) out.push([name, list]);
  }
  out.unshift(['Company', all.filter((e) => !used.has(e.route))]);
  return out;
}

export function llmsTxt(): string {
  const body = grouped()
    .map(([name, list]) => `## ${name}\n\n` + list.map((e) => `- [${e.title}](${SITE_URL}${e.route}): ${e.description}`).join('\n'))
    .join('\n\n');
  return `${header()}\n\n${body}\n\n## Optional\n\n- [Full text of every page](${SITE_URL}/llms-full.txt)\n`;
}

export function llmsFullTxt(): string {
  const body = grouped()
    .flatMap(([, list]) => list)
    .map((e) => {
      const p = getPage(e.route)!;
      return `---\n\n# ${e.title}\n\nURL: ${SITE_URL}${e.route}\n\n${htmlToText(p.main)}`;
    })
    .join('\n\n');
  return `${header()}\n\n${body}\n`;
}
