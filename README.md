# HireNurse.pk

Static Next.js site for **https://hirenurse.pk** — a nurse staffing platform for Pakistan — optimized for SEO, AEO/AIO (answer engines), GEO/GSO (generative/AI search), AXO and Local SEO.

## Go live (one command on the server)

Open the Hostinger **Web console** for the VPS (logged in as root) and run:

```bash
curl -fsSL https://raw.githubusercontent.com/pinetravelpk-bit/hirenurse/main/deploy/install.sh | bash
```

This installs nginx + Node.js, builds the site, publishes it to `/var/www/hirenurse.pk`, issues a free Let's Encrypt HTTPS certificate for `hirenurse.pk` and `www.hirenurse.pk` (www → apex 301), and adds a 5-minute auto-deploy: every push to `main` goes live automatically. Logs: `/var/log/hirenurse-deploy.log`. Manual redeploy: `bash /opt/hirenurse/deploy/update.sh --force`.

DNS: `A hirenurse.pk → 72.62.193.221` and `A www.hirenurse.pk → 72.62.193.221` (already set).

## Add your business details (important for Local SEO)

Edit **`lib/site.mjs`** — phone, WhatsApp, email, office address, coordinates, opening hours, social profiles and Search Console verification codes. Empty values are left out of the pages and schema (nothing is invented). When `whatsapp` or `email` is set, every form sends the enquiry there.

## What's optimized

| Area | Implementation |
|---|---|
| SEO | Unique title/description/keywords + canonical per page, Open Graph & Twitter cards, `sitemap.xml` (71 URLs), `robots.txt`, breadcrumbs, internal linking (footer, service↔city chips), correct image sizes + lazy loading, gzip/caching headers, clean trailing-slash URLs with 301s |
| Structured data | JSON-LD `@graph` on every page: Organization (EmploymentAgency when an address is set), WebSite, WebPage/CollectionPage/AboutPage/ContactPage, BreadcrumbList, Service (with areaServed City + GeoCoordinates), FAQPage, Article, HowTo, ItemList, SpeakableSpecification |
| AEO / AIO / AXO | “Quick answer” boxes answering the page question in the first paragraph, FAQ sections on every service/city page, `/faq/` hub, key-takeaway lists on articles |
| GEO / GSO (AI search) | `/llms.txt` and `/llms-full.txt` summaries, AI crawlers (GPTBot, ClaudeBot, PerplexityBot, Google-Extended, …) explicitly allowed, factual entity-rich copy |
| Local SEO / Local GEO | 7 city pages with neighbourhood lists, **42 service × city landing pages** (e.g. `/services/elderly-care/karachi/`), geo meta tags, City/AdministrativeArea schema, NAP from `lib/site.mjs` |

## Content files
- `lib/content.mjs` — services, cities, sample nurse profiles, articles, FAQ
- `lib/seo-content.mjs` — long-form service, city and article content
- `lib/seo.mjs` — metadata + JSON-LD builders
- `lib/render.mjs` — page markup; `app/globals.css` — styling

The four nurse profiles are illustrative samples, clearly labelled, and set to `noindex` until replaced with verified records.

## Local development
```bash
npm install
npm run dev      # http://localhost:3000
npm run build    # static export in out/
```
