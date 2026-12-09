# ENGISOFT Engineering — Next.js website

The ENGISOFT website as a Next.js 16 (App Router) app. Same 171 pages, URLs, design, animations,
content and SEO strategy as the WordPress theme and the static HTML version.

## Run it locally

Needs Node.js 20.9 or newer (22 LTS recommended) and Git.

```bash
git clone https://github.com/Faizan504/Engisofteng.git
cd Engisofteng
cp .env.example .env.local   # optional: SMTP, verification codes, IndexNow key
npm install                  # first time only
npm run build                # prerenders all 171 pages as static HTML
npm start                    # http://localhost:3000
```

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
  sitemap.ts  robots.ts  manifest.ts  not-found.tsx
  llms.txt/ llms-full.txt/      AI-assistant site summary and full text
  indexnow.txt/                 IndexNow key file (served only when INDEXNOW_KEY is set)
components/   header.ts (menu + BIM Staffing / BIM Services dropdowns), footer.ts, SiteShell.tsx
lib/          content.ts (content loader), seo.ts (metadata + JSON-LD), llms.ts, render.tsx
content/      pages/<url>.json (one file per page), routes.json, site.json (menu, footer, redirects)
public/assets css, js (GSAP, Lenis, BIM canvas, main.js), fonts, images, films
scripts/      extract-content.mjs (rebuilds content/ from the HTML version), indexnow.mjs (re-crawl ping)
```

## SEO and GEO (AI search)

- Unique title, meta description, canonical (https://engisoftengineering.com/...), `hreflang`
  (`en` + `x-default`), robots, Open Graph and Twitter tags (title, description, image) on every page,
  through the Next.js Metadata API.
- JSON-LD on every page as one `@graph`: a full Organization profile (address, contact point, areas
  served, social profiles, `knowsAbout`), WebSite, a WebPage node linking page -> site -> organization
  (with `dateModified`), plus Service, CollectionPage, AboutPage, ContactPage, FAQPage,
  BreadcrumbList, Article and BlogPosting from the content files (`lib/seo.ts`). On top of that:
  - every breadcrumb trail starts at Home; every Service / Article / case study has an `@id`, is the
    `mainEntity` of its WebPage, and articles carry `datePublished` / `dateModified` and an image;
  - hub pages (`/bim-services/`, `/locations/`, `/case-studies/` ...) list their child pages as an `ItemList`;
  - the Organization has a PNG logo, a correct PostalAddress and a map link. Add the office's
    coordinates and opening hours in `GEO` / `OPENING_HOURS` at the top of `lib/seo.ts` when you
    have them from your Google Business Profile (left empty rather than guessed).
- Old WordPress `/wp-content/...` image URLs in the content files are mapped to `/assets/...` at load
  time (`fixLegacyUrls` in `lib/content.ts`), so structured data and social images never 404.
- `/llms.txt` (site map for AI assistants) and `/llms-full.txt` (plain text of every page), generated
  from the content at build time (`lib/llms.ts`).
- `/robots.txt` explicitly allows search and AI answer-engine crawlers (Googlebot, Bingbot, GPTBot,
  OAI-SearchBot, ClaudeBot, PerplexityBot, Google-Extended, Applebot ...) and blocks `/api/`.
- `/sitemap.xml` (171 URLs, lastmod, priority, image), `/manifest.webmanifest` with PNG icons,
  apple-touch-icon, `geo.region` / `geo.placename` meta for Dubai, security headers (HSTS,
  X-Frame-Options, Permissions-Policy).
- Every `<img>` has `width`/`height` (read from the image file at build time) so the browser reserves
  space before images load: no layout shift (Core Web Vitals / CLS).
- IndexNow: `/indexnow.txt` + `npm run indexnow` ask Bing (which also powers Microsoft Copilot and
  ChatGPT search), Yandex, Seznam and Naver to re-crawl changed pages within minutes.
- 386 permanent (301) redirects from the old site's URLs in `next.config.ts` (from content/site.json).
- Trailing-slash URLs, identical to the WordPress site. Custom 404 page (noindex).

### Environment variables (set before `npm run build`)

| Variable | Use |
|---|---|
| `SITE_NOINDEX=1` | Staging/preview only: every page `noindex`, robots.txt `Disallow: /`, `X-Robots-Tag` header. **Never set on the live site.** |
| `GOOGLE_SITE_VERIFICATION` | Google Search Console HTML-tag code |
| `BING_SITE_VERIFICATION` | Bing Webmaster Tools code |
| `INDEXNOW_KEY` | Any 8-128 letters/digits (e.g. `openssl rand -hex 16`). Enables `/indexnow.txt` and `npm run indexnow` |

### Go-live checklist

1. Build on the live server **without** `SITE_NOINDEX`, then open `/robots.txt` and confirm it says `Allow: /`.
2. Add the site to Google Search Console and Bing Webmaster Tools (set the verification variables,
   rebuild), then submit `https://engisoftengineering.com/sitemap.xml` in both.
3. Test a few pages in Google's Rich Results Test and https://validator.schema.org.
4. Set `INDEXNOW_KEY`, rebuild and deploy, then run `npm run indexnow` (repeat after each content update).
5. Check `/llms.txt` opens, and run PageSpeed Insights (https://pagespeed.web.dev) on the home page.
6. Claim/update the Google Business Profile for the Dubai office with the same name, address and phone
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

## Pushing changes to GitHub

Your repository: `https://github.com/Faizan504/Engisofteng` (default branch `claude/bold-euler-n929gl`).

```bash
git add -A
git commit -m "Describe your change"
git push origin HEAD
```

To also push the same code to a collaborator's repository (they must add you as a collaborator
with write access first, under Settings -> Collaborators on GitHub):

```bash
git remote add collab https://github.com/<collaborator-username>/<repo-name>.git
git push collab HEAD:main
```

After that, `git push origin HEAD` and `git push collab HEAD:main` update each one.

