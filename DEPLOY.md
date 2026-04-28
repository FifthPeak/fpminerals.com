# FP Minerals — Deploy Guide

This site is a static bundle. Drop the folder onto Netlify, point your Squarespace DNS at it, and you're live. Below is the full path.

Last updated: April 27, 2026.

---

## What's in this folder

```
/                               Static site root — publish this whole folder
├── index.html                  Single-page seller-facing site
├── assets/
│   └── css/
│       └── site.css            Stylesheet (lifted out of the v2 mockup's <style> block)
├── favicon.svg                 5-triangle mark (placeholder — will be redrawn in Illustrator)
├── favicon-32.png              MISSING — Brandon to add (32×32 PNG fallback)
├── apple-touch-icon.png        MISSING — Brandon to add (180×180 iOS home-screen)
├── icon-192.png                MISSING — Brandon to add (PWA / Android)
├── icon-512.png                MISSING — Brandon to add (PWA / Android)
├── og-image.png                MISSING — Brandon to add (1200×630 social preview card)
├── robots.txt
├── sitemap.xml
├── netlify.toml                Build & headers config
└── DEPLOY.md                   This file (safe to leave; Netlify will serve it but no one links to it)
```

**Asset gap to close before launch.** Only `favicon.svg` is present, and it's a placeholder using the same five-triangle SVG geometry from the v2 mockup. The PNG fallbacks (`favicon-32.png`, `apple-touch-icon.png`, `icon-192.png`, `icon-512.png`) and the social card (`og-image.png`, 1200×630) need to be exported once the logo is redrawn in Illustrator. The HTML `<link>` tags and `og:image` meta tags already point at the right paths — drop the files into `site/` root and they'll wire up automatically.

`fpminerals_handoff.md` and `fpminerals_site_v2.html` (one level up in the project folder) are NOT needed for the deploy. They're the reference / scratch files. Don't ship them.

---

## Step 1 — Push the site to GitHub, then connect Netlify

### 1a. The repo

GitHub repo: **`FifthPeak/fpminerals.com`** (TBD — confirm the org name; same org as `FifthPeak/5thpeak.com` is the cleanest choice).

SSH remote: `git@github.com:FifthPeak/fpminerals.com.git`

### 1b. Initialize Git and push

Open Terminal and run:

```bash
cd "/Users/brandonbenson/Documents/Claude/Projects/FP Minerals/site"

git init -b main
git add .
git commit -m "Initial commit — FP Minerals static site"
git remote add origin git@github.com:FifthPeak/fpminerals.com.git
git push -u origin main
```

The `.gitignore` already excludes `.DS_Store`, `*.gdoc`, and `INFRASTRUCTURE.md` (private internal reference), so nothing extraneous will get pushed.

### 1c. Connect Netlify to the repo

1. Sign up / log in at https://app.netlify.com (free tier covers this site forever).
2. **Add new site → Import an existing project → Deploy with GitHub**.
3. Authorize Netlify to access your GitHub account (use the same `bbenson1980` account already wired up for `5thpeak`).
4. Pick the `fpminerals.com` repo.
5. Build settings — leave at defaults. `netlify.toml` already declares `publish = "."` and no build command, so Netlify will figure it out automatically.
6. Click **Deploy**. First build takes ~30 seconds. You'll get a temporary URL like `inspirational-pasteur-12abc.netlify.app`.

From here on, every `git push` to `main` triggers a redeploy in ~30 seconds. Pull requests get their own preview URLs automatically.

---

## Step 2 — Add your custom domain (and don't break Google Workspace)

The DNS for `fpminerals.com` is hosted at Squarespace. Google Workspace mail records (MX, SPF, DKIM, DMARC, verification CNAMEs) are **already in place** and serving `hello@fpminerals.com`. The DNS swap to Netlify only touches the `A @` and `CNAME www` records — everything else stays.

### CRITICAL — do not delete or modify these records

When you go into Squarespace DNS, **leave alone** any record that:
- has Type `MX` (Google's inbound mail)
- is a TXT containing `v=spf1`, `v=DMARC1`, `google-site-verification`, or `google._domainkey` / DKIM
- is a CNAME pointing at `googlehosted.com`, `smtp.google.com`, `aspmx.l.google.com`, or any `gv-*.dv.googlehosted.com`

Touching any of those will break inbound mail to `hello@fpminerals.com`. You only need to change two records.

### The two records that change

1. In Netlify: **Site configuration → Domain management → Add a domain**. Enter `fpminerals.com`.
2. Netlify will tell you to either (a) move the domain's nameservers to Netlify, or (b) add specific DNS records at your current registrar. Pick **(b) — DNS records at Squarespace** (moving nameservers means moving everything, including the Google MX records).
3. In Squarespace → **Settings → Domains → fpminerals.com → DNS Settings**:
   - **Change** the existing `A` record on `@` from `198.49.23.145` (Squarespace default) → `75.2.60.5` (Netlify load balancer — confirm the current value in Netlify's UI when you add the domain).
   - **Change** the existing `CNAME` record on `www` from `ext-sq.squarespace.com` (Squarespace default) → `<your-netlify-subdomain>.netlify.app`.
   - Save. Propagation is usually 5–30 minutes, occasionally up to 24 hours.
4. Back in Netlify, click **Verify DNS configuration**. Once it's green, **enable HTTPS** — Netlify provisions a Let's Encrypt cert automatically.
5. In Netlify, set the primary domain to **`www.fpminerals.com`** (apex `fpminerals.com` 301-redirects to www). The `<link rel="canonical">` and `og:url` tags in `index.html` point to `https://fpminerals.com/`, which is fine — Netlify's apex→www redirect handles the rest.

> **Sanity check before declaring victory:** send yourself an email at `hello@fpminerals.com` from a different account and confirm it lands. If mail flow is intact, the DNS swap was clean.

---

## Step 3 — Netlify Forms (offer-lookup + print-agreement)

There are two forms on the page, both auto-detected on first deploy because each `<form>` has `data-netlify="true"`:

| Form name | Lives in | Purpose |
|--|--|--|
| `offer-lookup` | Hero offer panel | Owner enters their offer code (e.g. `FPM-1A4B-7Q2X`) to review their valuation |
| `print-agreement` | Contact section, "Prefer a printed agreement?" card | Owner requests a mailed offer packet (name + address + optional code) |

After your first deploy:

1. **Submit one test entry through each form** on the live site. Netlify uses these to confirm form processing.
2. Go to **Forms** in the Netlify dashboard. You'll see both `offer-lookup` and `print-agreement` listed.
3. For each: click the form → **Settings & usage → Form notifications → Add notification → Email notification**. Point both at `hello@fpminerals.com`.
4. Free tier gives you 100 form submissions per month total across both forms. More than enough at this stage.

Each form's `action="/?offer-submitted=true"` (or `?print-submitted=true`) returns the user to the homepage with a query param after submission. If you want dedicated thank-you pages, create `thanks-offer.html` / `thanks-print.html` and update the actions.

The honeypot (`netlify-honeypot="bot-field"`) and Akismet spam filter are on by default. If spam ever leaks through, enable reCAPTCHA in the form settings.

> **Forms are interim.** Both forms are placeholders for the real workflows: `offer-lookup` will eventually post to the offer-code lookup backend (PandaDoc / pre-filled agreement); `print-agreement` will eventually trigger the mail-house workflow (Lob / Postalytics). Until those backends exist, Netlify Forms collects the submissions and notifies `hello@fpminerals.com` so nothing is missed.

---

## Step 4 — Verify after deploy

A short post-deploy checklist:

1. **Mobile** — open the live URL on your phone. Hero, offer panel, contact section should all look right at iPhone width. The seller is reading on their phone in their kitchen — this is the screen that matters most.
2. **Forms** — submit a test through both `offer-lookup` and `print-agreement`. Confirm email notifications arrive at `hello@fpminerals.com`.
3. **Email flow** — send a test message TO `hello@fpminerals.com` from a different account; confirm it lands in the Workspace mailbox. (Validates the MX records survived the DNS swap.)
4. **Social previews** — paste your URL into LinkedIn's [Post Inspector](https://www.linkedin.com/post-inspector/) and Twitter/X's card validator. The OG image should render once `og-image.png` is uploaded. (LinkedIn caches aggressively; force a refresh in Post Inspector if it shows the wrong thing.)
5. **Search Console** — submit `https://fpminerals.com/sitemap.xml` to [Google Search Console](https://search.google.com/search-console).
6. **Lighthouse** — run an audit in Chrome DevTools → Lighthouse. Targets: Performance ≥ 95, Accessibility ≥ 95, Best Practices = 100, SEO = 100.

---

## Confirmed by Brandon

- Domain is `fpminerals.com` — locked.
- `hello@fpminerals.com` is the live Workspace mailbox; `brandon@fpminerals.com` is an alias on `brandon@5thpeak.com`. Both domains live in the same Workspace tenant.
- Locked content in `index.html` matches `fpminerals_site_v2.html` exactly — no copy edits, no structural changes.
- Color palette, typography, and 5-triangle mark geometry are locked (see `fpminerals_handoff.md` §2).

## Open for later

- **Logo redrawn in Illustrator** — the SVG geometry in `index.html` and `favicon.svg` is concept-grade, not production-grade. Redraw cleanly with proper vector geometry and export the lockup variants (full lockup, mark-only, single-line, vertical, color/mono).
- **Favicon set** — drop `favicon-32.png`, `apple-touch-icon.png` (180×180), `icon-192.png`, `icon-512.png` into `site/` root. The HTML link tags are already in place.
- **Open Graph card** — design and export `og-image.png` at 1200×630 (logo + tagline). Drop into `site/` root.
- **USPTO trademark search** — confirm "FP Minerals" wordmark and the mirrored 5-triangle mark before final adoption.
- **Entity registration** — confirm `FP Minerals, LLC` is formally registered in Texas.
- **Privacy / terms pages** — most jurisdictions require these for any commercial site collecting contact info. Add `privacy.html` and `terms.html`, link from the footer, add to the sitemap.
- **Real backend wiring** — replace the Netlify Forms catch with the real offer-code lookup flow and the real mail-house workflow when those backends are stood up.
- **GitHub repo / org name confirmation** — the deploy guide assumes `FifthPeak/fpminerals.com`. Confirm or change before running the `git remote add` command.

---

## Editing later

The site is plain HTML + one CSS file. Edit `index.html` or `assets/css/site.css` and re-deploy (drag-drop or `git push`). All the content lives in `index.html`; all the styling lives in `assets/css/site.css`. Change a color or a font-size in one place and the whole site updates.
