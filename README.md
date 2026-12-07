# ENGISOFT Engineering — Next.js website

The ENGISOFT website as a Next.js 16 (App Router) app. Same 171 pages, URLs, design, animations,
content and SEO strategy as the WordPress theme and the static HTML version.

## Run it

```bash
npm install          # first time only
npm run build        # prerenders all 171 pages as static HTML
npm start            # http://localhost:3000
```

On this computer you can also double-click `start-site.cmd` (it builds on first run, then starts).
For development with live reload: `npm run dev`.

## Folder structure (mirrors the URLs)

```
app/
  layout.tsx                    html/head, fonts, stylesheet, SVG sprite, animation scripts
  page.tsx                      /
  [page]/page.tsx               /about/ /why-engisoft/ /expertise/ /contact/ /careers/ ... (top-level pages)
  bim-staffing/                 /bim-staffing/        + [slug]/  10 staffing models
  engineering-staffing/         /engineering-staffing/ + [slug]/ 18 disciplines
  talent-pool/                  /talent-pool/         + [slug]/  6 categories
  verified-talent/              /verified-talent/     + [slug]/  technical assessment, competency passport
  bim-services/                 /bim-services/        + [slug]/  16 services
  digital-engineering/          /digital-engineering/ + [slug]/  5 capabilities
  industries/                   /industries/          + [slug]/  12 industries
  locations/                    /locations/           + [slug]/  15 locations
  case-studies/                 /case-studies/        + [slug]/  45 case studies
  insights/                     /insights/ + [category]/ + [category]/[slug]/  categories and articles
  api/enquiry/route.ts          form endpoint (all forms)
  sitemap.ts  robots.ts  not-found.tsx
components/   header.ts (menu + BIM Staffing / BIM Services dropdowns), footer.ts, SiteShell.tsx
lib/          content.ts (content loader), seo.ts (Metadata API), render.tsx
content/      pages/<url>.json (one file per page), routes.json, site.json (menu, footer, redirects)
public/assets css, js (GSAP, Lenis, BIM canvas, main.js), fonts, images, films
scripts/      extract-content.mjs (rebuilds content/ from the HTML version)
```

## SEO and GEO (AI search)

- Unique title, meta description, canonical (https://engisoftengineering.com/...), robots, Open Graph
  and Twitter tags (title, description, image) on every page, through the Next.js Metadata API.
- JSON-LD on every page as one `@graph`: a full Organization profile (address, contact point, areas
  served, social profiles, `knowsAbout`), WebSite, a WebPage node linking page -> site -> organization
  (with `dateModified`), plus Service, CollectionPage, AboutPage, ContactPage, FAQPage,
  BreadcrumbList, Article and BlogPosting from the content files (`lib/seo.ts`).
- Old WordPress `/wp-content/...` image URLs in the content files are mapped to `/assets/...` at load
  time (`fixLegacyUrls` in `lib/content.ts`), so structured data and social images never 404.
- `/llms.txt` (site map for AI assistants) and `/llms-full.txt` (plain text of every page), generated
  from the content at build time (`lib/llms.ts`).
- `/robots.txt` explicitly allows search and AI answer-engine crawlers (Googlebot, Bingbot, GPTBot,
  OAI-SearchBot, ClaudeBot, PerplexityBot, Google-Extended, Applebot ...) and blocks `/api/`.
- `/sitemap.xml` (171 URLs, lastmod, priority), `/manifest.webmanifest`, `geo.region` / `geo.placename`
  meta for Dubai, security headers (HSTS, X-Frame-Options, Permissions-Policy).
- 386 permanent (301) redirects from the old site's URLs in `next.config.ts` (from content/site.json).
- Trailing-slash URLs, identical to the WordPress site. Custom 404 page (noindex).

### Environment variables (set before `npm run build`)

| Variable | Use |
|---|---|
| `SITE_NOINDEX=1` | Staging/preview only: every page `noindex`, robots.txt `Disallow: /`, `X-Robots-Tag` header. **Never set on the live site.** |
| `GOOGLE_SITE_VERIFICATION` | Google Search Console HTML-tag code |
| `BING_SITE_VERIFICATION` | Bing Webmaster Tools code |

### Go-live checklist

1. Build on the live server **without** `SITE_NOINDEX`, then open `/robots.txt` and confirm it says `Allow: /`.
2. Add the site to Google Search Console and Bing Webmaster Tools (set the verification variables,
   rebuild), then submit `https://engisoftengineering.com/sitemap.xml` in both.
3. Test a few pages in Google's Rich Results Test and https://validator.schema.org.
4. Claim/update the Google Business Profile for the Dubai office with the same name, address and phone
   as the site (Office 608, Apricot Tower, Dubai Silicon Oasis · +971 58 867 2901).

## Forms

Contact, Request BIM Professionals, Book a Consultation and Careers post to `/api/enquiry/`. Each
enquiry is validated, spam-checked (honeypot + rate limit) and saved to `data/enquiries.jsonl`. To
also email them, copy `.env.example` to `.env.local` and fill in the SMTP settings.

## Updating content

Content files are generated from the HTML version (which is exported from the WordPress theme):

```bash
npm run extract -- ../engisoft-site-final   # regenerate content/ from the HTML version
npm run build
```

## Deploying

Any Node.js host (Vercel, a VPS with `npm run build && npm start`, Hostinger Node.js hosting).
The enquiry endpoint needs a Node.js server; everything else is prerendered static HTML.
