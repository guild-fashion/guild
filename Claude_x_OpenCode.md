# Claude x OpenCode — Shared Work Log for Guild Fashion Store

This file is the single source of truth shared between Claude Code and OpenCode sessions.
Whichever tool opens this project next: READ THE "CURRENT STATE" SECTION FIRST, then the latest session entry.
Append a new session entry for every working session. Update "Current State" whenever a decision is made or a phase changes.

---

## CURRENT STATE (keep this section up to date)

**Project:** Guild Fashion Store — hip-hop / streetwear fashion shop (gender-neutral, not "menswear"), 1st Floor Star Plaza Building, Kinnigoli, Karnataka 574150 (near Mangalore).
Owner/Founder: Namith Salian. Previous developer: Suhan K Amin (not involved going forward; no contact needed — we own all code, DB has no real data).
User (our client/collaborator) is building the online presence: Google Business Profile + full website redesign.
Brand: red + black palette, **spider mascot** ("Guild Spider", red-and-black, vinyl-toy/graffiti-sticker style). Hours daily 09:30–20:30.
**Domain: `guildstore.online` (confirmed, live).** Canonical host is **`https://www.guildstore.online`** — the apex 308-redirects to `www`; `site.ts` must match the served host or every canonical becomes a redirect hop (Session 9).
**NAP — one set everywhere, reconciled in Session 9b. Do not reintroduce the old values.**
Email **info@guildstore.online** · Instagram **@guildstore.on1ine** — ⚠️ **that is the digit `1`, not an `L`.** Verified live: `@guildstore.on1ine` is the real account (GUILD, 8 posts); `@guildstore.online` with an L is an empty placeholder; `@guildstore.inn` (previously in `site.ts`) does not exist. **Never "fix" the spelling.** Dead: `fashionstoreguild@gmail.com`, `@guild_fashion_store`, `guildfashionstore.*`.
Display text comes from the `instagramHandle` export in `site.ts`, derived from the URL — never hardcode a handle in a component.

**Where we are:** **Deployed** (Vercel + Render, image batches 01+02 done). **GO-LIVE IS 2026-12-31.** Until then production serves the **`coming-soon`** branch (branded landing page); **`main` is the launch build.** Note the gate leaks: `/shop`, `/about`, `/contact` return 200 with full content on production — only unmatched routes hit the `[...slug]` catch-all (Session 9).
Two home-page variants on two branches for the user to compare:
- **`dev1`** (GitHub default, what's live) — original Guild home: onboarding intro → single-screen stage with hanging rail + product drawer + mascot.
- **`dev2`** — the Nike "Nikey" Shopify reference rebuilt on a black stage with Guild red. Scroll page: mobile stories → Scene Rail (hero) → Try the Look → Shoe Orbit → hero carousel → footer. Uses Nike placeholder images/data in `web/public/images/nike` + `web/src/data/nike.ts` until Guild stock is shot. See Session 5.
**WhatsApp Cloud API is live for +91 94835 65675 (Session 7): WABA `1720700386125354`, Phone ID `1471295789407838`; 4 marketing templates pending approval; webhook at `https://api.guildstore.online/api/whatsapp/webhook/`. See Session 7 before touching Meta (decoy IDs, token traps).** All other pages (/shop, /products, /about, …) are identical on both. Auth / checkout / admin redesign are **on hold** by user request. Open info (domain, phone, Maps pin, Razorpay/Shiprocket/MSG91) still pending.

**Positioning (user-confirmed):** Kinnigoli is the **"First Outlet"** — always frame it that way (implies more coming). `site.ts` has an `outlets[]` array; footer/JSON-LD/contact iterate it. Don't hardcode a single address anywhere.

**How to run locally (two terminals):**
```
# backend
cd backend && .\.venv\Scripts\python.exe manage.py runserver 127.0.0.1:8000
# frontend
cd web && npm run dev -- -p 3100
```
Backend `.env` (gitignored) exists with dev defaults. Seed/refresh catalogue: `python manage.py seed_demo [--reset]`.

**Image workflow (confirmed):** We write a single self-contained Codex prompt file in `docs/image-prompts/batch-NN-*.md` containing per-image prompts + exact output path + size. User pastes it into Codex; Codex generates and saves files into `web/public/images/...`. We then wire them in. Never reference an image path in code that isn't listed in a batch file.

**Key decisions made:**
- KEEP the existing Django REST backend (`backend/`). It is custom, substantial, and functional (products/sizes, cart, Razorpay, Shiprocket, OTP checkout, returns, stock reservation, audit logs, MatchingOutfit). Do not rewrite it.
- REBUILD the customer-facing frontend from scratch (new app, see stack below). The old `frontend/` (React 19 + Vite) stays as reference until the new one is at parity, then gets deleted.
- REDESIGN the admin dashboard too, but AFTER the customer site ships (old `AdminDashboard.jsx` keeps working against the same API meanwhile).
- Site was never live. DB in `backend.zip` is test data only (0 orders, 6 dummy products). Safe to wipe and reseed.
- No dependency on Suhan. We own the code. All his credentials/accounts must be rotated/removed before launch.
- Image assets: user generates them via ChatGPT/Codex from prompts we write. Prompts MUST include the exact destination path + filename + dimensions. Product photos stay real photos.
- Mascot suggestions v1 = rule-based using the existing `MatchingOutfit` model. LLM copy/personality = v2. No LLM keys in the browser, ever.

**New frontend stack (decided):** Next.js **16.4** (App Router, Turbopack) + TypeScript + Tailwind **v4** (CSS-first `@theme`, loaded via `@tailwindcss/turbopack` rule in `next.config.ts` — NO postcss config) + Framer Motion 14, deployed on Vercel. Next 16 gotchas: `params`/`searchParams` are Promises, `images.remotePatterns` not `domains`, `next lint` is gone (use `eslint` directly), read `web/node_modules/next/dist/docs/` before using unfamiliar APIs. Rationale: SEO is the #1 requirement ("zero presence"); the old Vite SPA has no SSR/metadata/sitemap story. Next.js gives SSR/ISR product pages, metadata API, sitemap/robots, JSON-LD, image optimisation, and Framer Motion is already the team's animation library.

**Backend security — DONE in Session 3 (all in `backend/`):**
- ~~`User.plain_password`~~ removed (model, serializer, 2 views) → migration `0026_remove_user_plain_password`.
- ~~`DEBUG=True` / `CORS_ALLOW_ALL_ORIGINS` / hardcoded hosts~~ → all env-driven (`DEBUG`, `SECRET_KEY` required when DEBUG off, `ALLOWED_HOSTS`, `CSRF_TRUSTED_ORIGINS`, `CORS_ALLOWED_ORIGINS`, `FRONTEND_URL`, `SUPER_ADMIN_EMAIL`). Prod hardening block (HSTS, secure cookies, SSL redirect) auto-applies when `DEBUG=false`. See `backend/.env.example`.
- ~~Suhan backdoors~~ removed: `IsSuperAdmin` no longer accepts his hardcoded Gmail; `grep -i suhan backend/**/*.py` → 0 hits.
- `requirements.txt` regenerated (12 pinned deps incl. dj-rest-auth[with_social], django-allauth, razorpay, gunicorn, whitenoise).
- `cost_price` hidden from anonymous/customer API responses (`ProductSerializer.to_representation`).
- Public read access added: `CategoryViewSet` list/retrieve, `MatchingOutfitViewSet` list/retrieve/match → `AllowAny`.
- New: `store/management/commands/seed_demo.py` — seeds 9 Guild categories + 7 demo garments (copies PNGs into MEDIA_ROOT) + 9 MatchingOutfit pairs; removes stale empty categories.
- STILL TODO: `_zip_extract/` + `backend.zip` still on disk (contain Suhan's live keys). Delete before any commit/push. Old `frontend/` still has `/suhanadmin` route — irrelevant once `frontend/` is deleted.

**SEO invariants (Session 9) — do not regress these:**
- `site.url` must equal the host Vercel actually serves (`www`). Changing it silently breaks every canonical, sitemap `<loc>` and JSON-LD `@id`.
- The brand name must exist as **real text** in an `<h1>`, never only as an `<img alt>`. That alone was why the brand didn't rank.
- Never ship a branch with `clothingStoreJsonLd`/`websiteJsonLd` removed from `layout.tsx` — that deletes the business entity.
- Never list API-derived URLs in `sitemap.ts` on a branch where the API is unreachable from the builder; it publishes 404s and degrades trust in the whole sitemap.
- `/llms.txt` is generated from `lib/site.ts` (Route Handler, not a static file) so the NAP can't drift from the JSON-LD. Keep it that way.

**Next steps (in order):**
0. **USER, before Dec 31:** set `NEXT_PUBLIC_SITE_URL=https://www.guildstore.online` in Vercel; submit sitemap + request indexing in Search Console; claim/fix **Google Business Profile** (the #1 lever for a local brand query) and correct the IndiaMART listing that currently outranks the site with a wrong locality. See Session 9 "STILL TO DO".
1. ~~GBP kit~~ DONE
2. ~~Scaffold `web/`~~ DONE
3. ~~Image batch 01~~ DONE (23 assets in `web/public/images/{brand,mascot,onboarding,ui}`)
4. ~~Layout shell, all pages, stage, onboarding, cart, mascot~~ DONE
5. ~~Backend hardening + local run + seed~~ DONE
6. ~~Deploy config~~ DONE — `render.yaml` + `backend/build.sh` for Django on Render; Next.js on Vercel as plain import (root: `web/`).
7. **USER: Deploy.** Render: New > Blueprint Instance, connect repo, auto-reads `render.yaml`. Then `python manage.py seed_demo` from Render shell. Vercel: import repo, root dir = `web`, set `NEXT_PUBLIC_SITE_URL`, `NEXT_PUBLIC_API_URL=https://guild-api.onrender.com/api`, `NEXT_PUBLIC_MEDIA_URL=https://guild-api.onrender.com`. Update Render's `CORS_ALLOWED_ORIGINS` and `FRONTEND_URL` with the actual Vercel URL.
8. **USER:** paste `docs/image-prompts/batch-02-stage-and-pages.md` into Codex (Guild-owned stage backdrops ×4, landscape room, about/contact heroes, 404/empty-bag art, 3 more spider poses). Code already references these paths with fallbacks, so nothing breaks before they land.
9. **USER:** photograph real stock → use Section 5 of batch-02 per item → add to Django via admin (or extend `seed_demo`).
10. Auth (login/register/Google via dj-rest-auth), account pages (orders, addresses, returns) against existing endpoints.
11. Checkout: Django cart sync when logged in → OTP → `checkout/reserve-stock` → Razorpay → `payment/verify`. Owner's Razorpay keys required.
12. Admin redesign (replace 175 KB `AdminDashboard.jsx`).
13. Delete `frontend/`, `backend.zip`, `_zip_extract/`, `deltaarchive-source/` (keep extracted garments in `web/public/images/garments/`).

**Open questions for the user:** ~~domain~~ (guildstore.online, confirmed); **store phone (E.164)** — still `""` in `site.ts`, so `telephone` is dropped from the JSON-LD entirely (is it the Session 7 WhatsApp line +91 94835 65675?); exact Google Maps pin + GBP share link (→ `site.ts` `outlets[0].geo` / `mapsUrl`, both still `TODO`); apex-vs-`www` as primary host; owner's Razorpay + Shiprocket + MSG91 accounts; opening date (for GBP "years in business"); real product list + photos.

---

## SESSION LOG

### Session 1 — 2026-11-23 — OpenCode (claude-fable-5-1)

**What happened:**
- User described the vision: Guild store in Kinnigoli has zero online presence. Wants Google Business Profile + full website redesign, mobile-first, spider onboarding animation, interactive mascot on add-to-cart with outfit suggestions, image-prompt workflow (we write prompts, user generates in ChatGPT), and this shared log file.
- Explored the existing codebase. Initially MISREAD the location as Kinnegad, Ireland — user corrected: Kinnigoli, Karnataka is the store. Lesson recorded.
- Assessment: backend is a genuine custom Django REST build (not a template). Frontend is functional but monolithic, not mobile-first, no SEO. Decision: keep backend, rebuild frontend.
- Unzipped `backend.zip` -> `_zip_extract/`. Read `read.md` (developer's schema doc — good reference, mirrors models.py). Inspected `db.sqlite3`: test data only, 0 orders. Inspected `.env` key names only (not values): Shiprocket, MSG91, SMTP, Plunk, Razorpay — all under Suhan's accounts.
- Confirmed with user: site never live; permission to do anything; redesign everything; frontend approach is our call; SEO is top priority.
- Created this file.

**Files touched:** `Claude_x_OpenCode.md` (created), `_zip_extract/` (extracted from backend.zip, read-only inspection).

**Decisions:** see Current State.

**Open questions asked to user:**
1. Product range and approximate SKU count; are there real product photos beyond the 21 in `backend/media/products/`?
2. Domain name — owned already? Which?
3. Does the owner have his own Razorpay + Shiprocket accounts, or were those Suhan's?
4. Confirm mascot concept: is the spider the mascot, or a separate character?
5. Brand: keep the existing logo (`frontend/public/guild-logo.png`) and red/black palette, or redesign identity too?

**Lessons / notes for the other agent:**
- "Kinnigoli" (Karnataka) not "Kinnegad" (Ireland). Currency is INR.
- Do not touch `_zip_extract/backend/.env` values or commit them anywhere. Delete `backend.zip` and `_zip_extract/` once backend hardening is done.
- Old frontend is at `frontend/`. New one will go in `web/`. Never mix them.

### Session 2 — 2026-11-23 — OpenCode (claude-fable-5-1) — build mode

**What happened:**
- User clarified: catalogue is hip-hop/streetwear, gender-neutral (not "menswear"); red/black palette stays; spider becomes the mascot; domain likely guildfashionstore.*; images via Codex paste-prompt workflow; "do anything".
- Confirmed no need to contact Suhan (see Current State).
- Wrote `docs/google-business-profile.md` — full GBP kit: fields, 712-char description, categories, attributes, 17-shot photo list, posts, reviews, Q&A seeds, citations, checklist. Hours/email/Instagram pulled from old `FAQs.jsx` / `Footer.jsx`.
- Scaffolded `web/` with `create-next-app` (Next 16.4.6, React 19.3, Tailwind 4.3, TS). Added `framer-motion`, `clsx`. Deleted scaffold SVGs.
- Wrote:
  - `web/src/app/globals.css` — brand tokens as CSS vars + Tailwind `@theme` (guild-black/ink/charcoal/ash/bone/white/red/red-deep/red-glow), `.display` utility, reduced-motion guard.
  - `web/src/lib/site.ts` — NAP/SEO single source of truth (TODOs: phone, geo, domain).
  - `web/src/lib/types.ts` — TS shapes mirroring DRF serializers (Product has `variants`, `linked_bottoms`, `linked_shirts`).
  - `web/src/lib/api.ts` — fetch wrapper w/ Next cache tags, `mediaUrl()`, `formatINR()`, `productSlug()` (`/products/{id}-{slug}`).
  - `web/src/lib/jsonld.ts` + `components/seo/JsonLd.tsx` — ClothingStore, WebSite, Product, BreadcrumbList builders.
  - `web/src/app/layout.tsx` — Anton (display) + Inter, full metadata (OG/Twitter/robots/icons/manifest), global JSON-LD.
  - `web/src/app/robots.ts`, `sitemap.ts` (static + categories + products, fail-soft), `manifest.ts`.
  - `web/next.config.ts` — Tailwind turbopack loader rule, `remotePatterns` for Django `/media/**`, `dangerouslyAllowLocalIP` in dev only.
  - `web/.env.example`, placeholder `page.tsx`.
- Gotcha hit: my first `next.config.ts` dropped the `@tailwindcss/turbopack` rule the scaffold had added → "Unknown at rule: @theme". Restored. `tsc --noEmit` and `next build` both clean.
- Wrote `docs/image-prompts/batch-01-brand.md` — 23 assets (9 brand, 7 mascot poses, 2 UI, 4 onboarding) with style bible, paths, sizes.

**Files touched:** `docs/google-business-profile.md` (new), `docs/image-prompts/batch-01-brand.md` (new), entire `web/` (new), this file.

**Blocked on user:** running image batch 01; logo file; domain; phone.

**Notes for the other agent:**
- Run the frontend with `npm run dev` inside `web/`. Backend not yet run locally in this project — needs `python -m venv`, deps (requirements.txt is incomplete; add dj-rest-auth django-allauth razorpay requests), `.env` from `_zip_extract/backend/.env` for local dev ONLY.
- Image paths referenced in code so far: `/images/brand/logo-wordmark.png`, `/images/brand/og-default.jpg`, `/images/brand/favicon-32.png`, `/images/brand/apple-touch-icon.png`, `/images/brand/icon-{192,512,512-maskable}.png`, `/images/brand/logo-square.png`, `/images/ui/placeholder-product.png`. All of these are produced by batch 01.

### Session 3 — 2026-11-24 — OpenCode (claude-fable-5-1) — build mode

**Inputs from user:** batch 01 images generated (all 23 present, quality good); `deltaarchive-source/` added as an interaction reference ("use the idea on top of what we have, not instead"); confirmed we're building the complete site incl. Suhan's Django backend; Kinnigoli = "first outlet"; wants prompts for desktop bg etc.

**Delta Archive findings:** Apper.io demo called "THE ARCHIVE" (no backend, fake checkout). Worth copying: hanging-rail with proximity hover + neighbour push, side→front CSS 3D turn, slide-up PDP with Front/Side/Back angles, right cart drawer, red ticker. 7 garments × 4 images (side/front/back 360×540 PNG + campaignFront 1024×1536 WebP) were base64 in JS → extracted to `web/public/images/garments/` (+ `stage-bg.jpg` studio photo). Treat these as placeholders until real Guild stock is shot.

**Built (web/):**
- `data/garments.ts` — 7 demo garments, INR, Guild categories, `pairsWith`.
- `components/store/`: `HangingRail`, `GarmentCard` (hook anchor `50% 24px`), `ProductDrawer` (framer slide, 3 angles), `CartContext` (localStorage `guild_cart_v2`, lines carry a `snapshot` so API products persist), `CartDrawer`, `MascotMoment` (spider + 2 pairings; accepts pre-resolved suggestions), `Onboarding` (thread drop from the wordmark's "D", room iris, garments swing in, 3.4s, skippable, `guild_onboarded_v1`), `Stage` (composes all), `StageBackdrop` (per-breakpoint Guild bg with Delta fallback on 404), `StoreProviders` (global cart + drawer + mascot in root layout).
- `components/site/`: `Header`, `Footer` (iterates `site.outlets`), `PageHeader`, `Prose`, `ProductCard`, `ProductGrid`+`CategoryChips`, `ProductGallery`, `ProductPurchase`, `ContactForm` (POST `/api/queries/`, honeypot), `PolicyPage`.
- `lib/catalog.ts` — unified `CatalogItem`; reads Django (products+categories+matching-outfits), falls back to demo garments if API down. `getItemBySlug` accepts `id`, `id-slug`, or demo id; PDP `permanentRedirect`s to canonical slug.
- Routes: `(site)/` group with header/footer → `/shop`, `/shop/[category]` (SSG), `/products/[slug]` (SSG + Product/Breadcrumb JSON-LD + MerchantReturnPolicy), `/about`, `/contact` (Maps embed, no API key), `/faq` (FAQPage JSON-LD), `/size-guide` (4 tables from Suhan's data), `/policies/{shipping,returns,privacy,terms}` (shared layout), `not-found`.
- `lib/site.ts` → `outlets[]` + `primaryOutlet` + `formatHours()`; `lib/jsonld.ts` emits one `ClothingStore` per outlet.
- `globals.css` — keyframes the Delta build was missing: `subtle-sway`, `thread-sway`, `render-enter`, `ticker`.
- Intro fixes: cropped wordmark via `overflow-hidden` wrapper (no double spider), thread anchored at 86%/64% (desktop/phone), garments spread to 14/50/86% so they don't cover the spider.
- Lint: React Compiler rule `react-hooks/set-state-in-effect` is on — never `setState` synchronously in an effect body; use rAF/timeout callbacks or derive state (see CartContext/Onboarding/Stage for the patterns).

**Built (backend/):** see "Backend security — DONE" in Current State. `.venv` created (Python 3.14, Django 6.0.10). Migrated fresh SQLite, seeded, verified anonymous GETs on products/categories/match return 200.

**Docs:** `docs/image-prompts/batch-02-stage-and-pages.md` (17 assets + reusable per-product 4-angle prompt in Section 5). GBP doc updated with first-outlet framing + multi-listing guidance.

**Verified in browser (gstack browse → `$B`):** desktop + mobile stage, intro frames, /shop, /products/[slug], /about; full flow add-to-bag on a Django product → mascot shows Django-sourced pairings → bag badge updates. 0 console errors except the expected 404 for `about/storefront-hero.jpg` (batch 02).

**Not done / known gaps:** auth, checkout, orders UI; Django cart sync (cart is client-only); hover tag on the rail uses `formatINR` with 0 decimals (intentional); `ProductDrawer` on the stage only knows demo garments (API products are reachable via /shop); `images.remotePatterns` only covers 127.0.0.1 — add the prod media host before deploy.

### Session 4 — 2026-11-24 — OpenCode (claude-opus-4-6) — deploy config

**What happened:**
- User attempted Vercel services mode (multi-service monorepo: Django + Next.js in one Vercel project). Reviewed the config prompt and Django's fit for Vercel's serverless Python runtime.
- Recommended against Django on Vercel: no persistent filesystem (SQLite breaks), cold starts on every invocation, no background workers, Django admin/sessions fight the stateless model. Recommended split: **Django on Render** (proper server, free Postgres, persistent process) + **Next.js on Vercel** (what it's built for).
- User agreed.

**Changes made:**
- **`render.yaml`** (new) — Render Blueprint: `guild-api` web service (Python, free) + `guild-db` Postgres (free). Pre-fills env vars: `SECRET_KEY` (auto-generated), `DATABASE_URL` (from DB), `ALLOWED_HOSTS`, `CSRF_TRUSTED_ORIGINS`, `CORS_ALLOWED_ORIGINS`, `FRONTEND_URL`. User adds payment/email keys after deploy.
- **`backend/build.sh`** (new) — Render build script: `pip install -r requirements.txt`, `collectstatic --no-input`, `migrate`.
- **`backend/requirements.txt`** — added `dj-database-url>=2.2`.
- **`backend/backend_project/settings.py`**:
  - `import dj_database_url` at top.
  - Added `whitenoise.middleware.WhiteNoiseMiddleware` after `SecurityMiddleware`.
  - Added `STORAGES` with `CompressedManifestStaticFilesStorage` for whitenoise.
  - `DATABASE_URL` env var now takes priority over `USE_POSTGRES` (Render injects `DATABASE_URL` automatically).
  - `SECURE_SSL_REDIRECT` defaults to `False` (Render/Vercel terminate TLS at the proxy; Django redirecting causes loops).

**No changes needed in `web/`** — `api.ts` and `ContactForm.tsx` already read `NEXT_PUBLIC_API_URL` from env. Set it in Vercel dashboard.

**Pushed:** commit `133087a` on `main`.

**Deploy checklist for user:**
1. Render: render.com > New > Blueprint Instance > connect `lakshcode9/guild` repo. Auto-creates service + DB from `render.yaml`. After deploy, run `python manage.py seed_demo` from Render shell.
2. Vercel: import repo as plain Next.js (NOT services mode). Root dir: `web`. Set env vars: `NEXT_PUBLIC_SITE_URL=https://guild-v0.vercel.app`, `NEXT_PUBLIC_API_URL=https://guild-api.onrender.com/api`, `NEXT_PUBLIC_MEDIA_URL=https://guild-api.onrender.com`.
3. Update Render env vars `CORS_ALLOWED_ORIGINS` and `FRONTEND_URL` with the actual Vercel URL.
4. Add `onrender.com` to `web/next.config.ts` `images.remotePatterns` for product images served from Django media.

**Notes for next session:**
- Vercel project name is `guild-v0` on `lakshcode9`'s Hobby plan. `NEXT_PUBLIC_SITE_URL` already set to `https://guild-v0.vercel.app` in Vercel dashboard (visible in screenshot).
- Render service name will be `guild-api` (from `render.yaml`). Actual URL may differ if name is taken — user should confirm.
- `images.remotePatterns` in `web/next.config.ts` still only covers `127.0.0.1`. Must add `*.onrender.com` before prod images work through `next/image`.

### Session 5 — 2026-11-25 — OpenCode (claude-fable-5-1) — branches + dev2 (Nikey port)

**Inputs from user:** deploys live, image batches done, hold auth/checkout/admin. Rename `main`→`dev1`, create `dev2`, and rebuild the home page from a local capture of a Nike Shopify demo ("Nikey", `C:\Users\laksh\Desktop\EVERYTHINGG\Dev\Work 2.0\experiment\nikey-store`). Guildify = black background + red accents, Nike's exact images for now.

**Lesson (cost a full rewrite):** my first dev2 attempt invented "inspired-by" components (hero slider, card rail, serif fonts, sound effects). User: "absolute bullshit", deleted. What was wanted: the *actual* Nikey sections, same physics, on a dark stage. Read the reference source line by line before building; don't abstract.

**Scope confirmed with user (per Nikey section):** mobile stories ✔ · Scene Rail ✔ (the hero) · Rack Showcase ✘ (same rail, skip) · "Bags" rail ✘ · Runway "Try the Look" ✔ · Shoe Orbit ✔ (placed where "obsessed." text block was; a shoe supplier is being considered) · "obsessed." ✘ · Lumina WebGL slider ✘ ("extra load") · bottom carousel ✔ (same images).

**Git:** `main` renamed to `dev1` locally + on GitHub (default branch switched via `gh repo edit`). `dev2` created from `dev1`. First dev2 (commits 992ba41, 1f9e591) deleted locally + remote, recreated from dev1. Final: `dev2` = `6653579`.

**Built on dev2 (`web/`):**
- `public/images/nike/{garments,looks,products,shoes,stories,hero}` — 41 files pulled from the Shopify CDN (6 garments × side/front/back @1400h, 6 look models @1100w, 3 shoe thumbs, 7 orbit shoes @1200w, 5 story images, 2 hero slides).
- `src/data/nike.ts` — RAIL_GARMENTS (+ RAIL_ORDER, 15 hangers), LOOKS (6, pins as % + pieces), ORBIT_SHOES (7), STORIES (6), HERO_SLIDES. Prices ≈ INR.
- `src/lib/nikeToGarment.ts` — adapters so every section adds into the existing `CartContext` (`Garment` shape).
- `components/rail/` — `sceneRailEngine.ts` (imperative port of Nikey `inline-4.js`: curved SVG rod, `--sr-p` hover-turn with width easing, damped pendulum `--sr-sw` (K=26, damp 2.3, max 11°) driven by cursor brush / scroll / breeze / drop-in / neighbour nudges, endless loop with clones + silent recentre, drag-glide, progress bar, focus popup moved to `<body>` with lift-off flight, drag-to-turn, size pills, fly-to-cart) + `SceneRail.tsx` (markup) + `scene-rail.css` (dark port of `inline-3.css`). Config: hover 650ms, turn 850ms, swing 75, shape curved, sag 30, chrome finish, 90vh desktop.
- `components/runway/` — `Runway.tsx` (ring mode only: N=12 bodies, one critically damped spring K=95 C=2√K, placeRing math verbatim, drag via `unit=max(120,W*.3)`, fling, ticks, autoplay 5s, zoom lightbox with pins → `.rw__item.is-hot`, size picker, bundle −10%) + `runway.css`.
- `components/orbit/` — `ShoeOrbit.tsx` (geometry cx .80/cy 1.17/R .97H, hero 121°, step 21°, fade 2.5; mobile 1.13/.80/.95W/128/24/1.5; `damp()` critically damped; wheel pps 64/46, stage 220/130; 44 ridges; flick ×110 clamp ±2.5; float sin(t/700)×5) + `shoe-orbit.css`.
- `components/stories/` — `MobileStories.tsx` + `stories.css` (≤749px only; `<dialog>`, 5s rAF progress, hold-to-pause, tap/swipe nav, swipe-down close, dock, size sheet).
- `components/hero/HeroCarousel.tsx` — 2-slide crossfade.
- `components/store/HomeV2.tsx` composes them; `app/page.tsx` now renders Header → HomeV2 → Footer (dev1's `Stage.tsx`/`Home` left in tree, unrouted).
- `Header.tsx`: `data-cart-icon` on the bag button (fly-to-cart target).

**Verified in browser (gstack `$B`, localhost:3100):** rail renders on curved rod with red tags; hover turns garment + pushes neighbours + shows peek; click opens popup, Add to bag → badge 1 + localStorage line; runway ring places 9 visible bodies, autoplay ticks, zoom lightbox shows pins; orbit renders arc + wheel; mobile 375px shows stories strip, rail, stacked runway/orbit. 0 console errors.

**Bugs fixed along the way:** `put()` in Runway used the wrong bottom formula (bodies invisible) · `.sr-focus` popup must be re-homed into the section on effect cleanup (Strict Mode double-mount deleted it) · Runway clones duplicated on re-mount · rail garments too small when section is height-fitted (min `--sr-h` 90→220).

**Known gaps / next:** Scene Rail on phones uses the two-tap flow but hasn't been touched-tested on a device · no sound effects (user said "could keep", not built) · `Stage.tsx`, `HangingRail.tsx`, `Onboarding.tsx` etc. still in tree — delete once dev2 wins or merge pieces back · Nike data everywhere; the switch to Guild stock is `nike.ts` + the image folder.

**How to run:** `cd web && npx next dev -p 3100` (Django not needed; catalog falls back).

### Session 6 — 2026-11-27 — Claude Code (claude-opus-5-5) — customer list + WhatsApp broadcasts

**Inputs from user:** clean `PartyReport.xlsx` / `PartyReport.pdf` (billing-software party export) into unique customers, then plan WhatsApp Business API mass broadcasts (e.g. a "tonight only" offer on a slow Friday) plus Codex visuals.

**Data findings:** the PDF and XLSX hold the same 813 parties (phone sets identical). 20 rows have a GSTIN and are **suppliers** (Bengaluru/Tiruppur/Mumbai vendors), so they are excluded. 2 junk rows ("...", "?"). 196 customers have no phone. 11 phones are 9 or 11 digits, so they cannot be guessed and are flagged. 47 numbers appear on 2–3 rows each: spelling variants (Amogh/Amough) are merged and the fuller name is kept; different names (Adithya/Jayanth) are treated as a shared family phone, kept once, and greeted as "there". **Result: 534 unique WhatsApp-ready numbers.**

**Files:**
- `customers/Guild_Customers_Clean.xlsx` (sheets: Summary, Broadcast List, Merged Duplicates, Fix Numbers, No Phone, Suppliers) + `customers/whatsapp_broadcast_contacts.csv` (`name,greeting_name,phone` as `91XXXXXXXXXX`). `customers/` added to `.gitignore` (personal data, never commit).
- `docs/whatsapp-broadcast-setup.md`: opt-in/limits/cost warnings, Route A (Meta Cloud API + our Django) vs Route B (AiSensy/Interakt etc.), Meta setup steps, IDs to collect, 4 template drafts.
- `docs/image-prompts/batch-04-whatsapp-broadcast.md`: 9 assets in `web/public/images/whatsapp/` (5 headers 1200x628, 1 status 1080x1920, A4 opt-in poster with a blank QR square, welcome header, 640 profile).

**Decisions pending (user):** Route A vs B; new SIM vs coexistence with the shop's current WhatsApp Business app number; business verification docs (GST cert). Access token goes into Render env `WHATSAPP_TOKEN`, never in chat.

### Session 7 — 2026-12-20 — Claude Code (claude-sonnet-5-5) — WhatsApp Cloud API go-live

**Inputs from user:** cloned the repo fresh (note: default branch is now `main`, not `dev1`); wanted number **+91 94835 65675** connected to WhatsApp Business so broadcasts work. Meta setup was painful; the user pasted tokens in chat (all expired or to be revoked; **never store tokens in this file**).

**Outcome: the number is LIVE on the Cloud API.**
- Meta app: `guild`, App ID `1470067188175334`. Business portfolio **Guild Fashion Store**, Business ID `2484614275627390`.
- **Real WABA ID `1720700386125354`**, **Phone Number ID `1471295789407838`**. Status `CLOUD_API` / `VERIFIED` / `CONNECTED`, display name "Guild Fashion Store", account `APPROVED`, limit 250 customers/24h, quality rating unknown (new).
- Business verification: **in process** (user uploaded GST/ID docs; a driving-licence photo was resized to 2000x1293 for Meta's 1500x1000 minimum). Payment method added.
- Webhook configured and verified in the Meta dev console. App subscribed to the WABA via `POST /{waba}/subscribed_apps`.

**Traps hit (read before touching Meta again):**
1. Two decoys exist: the **sandbox** WABA `1734320724916709` with test number `+1 555-658-5080` (Phone ID `1560096033848790`, only 5 allow-listed recipients, hello_world/jaspers_market templates), and the portfolio **asset ID** `2211623632828194` for the real account. The asset ID returned Graph error 2388339 "API not supported for this WhatsApp Business Account". The IDs the API accepts are the **"Messaging Account ID" and "Phone Number ID" shown in the dev console: app -> WhatsApp -> Step 2 Production setup -> Register your WhatsApp phone number**. Always take IDs from there.
2. Unverified portfolios allow only **one system user**, and one ("Employee", ID 61597774981214) already exists. Creating another gives "Error handling the query". Until verification clears, a permanent system-user token is hard to get; use Employee, or a Graph API Explorer user token (`developers.facebook.com/tools/explorer`, app `guild`, permissions `whatsapp_business_management` + `whatsapp_business_messaging`), which lasts only about 1-3 hours.
3. `https://guild-api.onrender.com` is NOT our service (it is some Flask app). The Django API is at **`https://api.guildstore.online`**.
4. A user token without `business_management` cannot list businesses or WABAs. Get IDs from the dev console instead.

**Code (commit `789c2a1` on `main`):**
- `backend/store/whatsapp_webhook.py` + route `/api/whatsapp/webhook/` (in `store/urls.py`). GET = Meta verify handshake (`WHATSAPP_VERIFY_TOKEN`); POST = inbound messages/statuses. "Stop offers"/STOP sets `BroadcastContact.opted_in=False`; any other inbound message creates/re-opts-in the contact; failed deliveries are logged; always returns 200; optional `X-Hub-Signature-256` check if `WHATSAPP_APP_SECRET` is set.
- New settings `WHATSAPP_VERIFY_TOKEN`, `WHATSAPP_APP_SECRET` in `settings.py` / `.env.example`. Existing: `store/whatsapp.py` client, `Broadcast` / `BroadcastContact` models (migration 0027).
- Verified live: handshake against `api.guildstore.online` returned the challenge with HTTP 200. Not run locally (no Django on the dev Mac).

**Templates submitted via API (all Marketing, en, text-only, status PENDING at time of writing):**
`friday_tonight` (id 1595558699272155), `new_drop` (917946858077465), `weekend_sale` (1732453745110050), `welcome_optin` (2082584269125879). Body variables: `{{1}}` = greeting name, `{{2}}` = offer. Buttons: URL "Get directions" (Google Maps search link for Guild Fashion Store Kinnigoli) + quick reply "Stop offers" (`welcome_optin` has only the quick reply). No header images yet (image headers need the resumable-upload handle; add as new versions later using batch-04 assets).

**STILL TO DO (next session starts here):**
1. Check template approval: `GET /1720700386125354/message_templates?fields=name,status`.
2. **Render env on `guild-api`:** `WHATSAPP_PHONE_NUMBER_ID=1471295789407838`, `WHATSAPP_BUSINESS_ACCOUNT_ID=1720700386125354`, `WHATSAPP_ACCESS_TOKEN` (permanent token, user adds it themselves; never in chat or git), `WHATSAPP_VERIFY_TOKEN` (already set, matches the Meta console), optional `WHATSAPP_APP_SECRET`.
3. In the dev console webhook fields, confirm the `messages` field is subscribed (only the app-to-WABA subscription was verified).
4. Wait for business verification, then create a never-expiring system-user token.
5. Import `customers/whatsapp_broadcast_contacts.csv` into `BroadcastContact` as `opted_in` only per the opt-in plan. Do **not** blast all 534 until the opt-in warm-up in `docs/whatsapp-broadcast-setup.md` is done (limit is 250/day until verification, and Meta marketing caps apply).
6. Build the admin Broadcast screen (template picker, recipient count, cost estimate, Send, per-broadcast report). `backend/store/whatsapp.py` `wa.broadcast()` already sends in batches.
7. Production DB is empty (`/api/products/` returns `[]`): run `python manage.py seed_demo` from the Render shell.
8. Opt-in QR poster + counter consent (image batch 04).

### Session 8 — 2026-12-20 — Claude Code (claude-opus-5-5) — Sinful White Ep 01: new look, keyframes v3, Blender -> Seedance

**Full detail lives in `docs/sinful-white/HANDOFF.md` (sections "session 2" and "session 2b" + Next steps). Read that first.**
- Look reset after the user rejected v1 frames as "AI-looking": adopted the Maxi Made prompting method ("A candid photograph...", real camera flaws, HEX palette, no "cinematic"). New grade: raw, dark, green-heavy (motivated tube/mercury light), 35mm Vision3 500T pushed, only warm lights are sodium + final dawn. Guide breakdown + images in `docs/sinful-white/reference/maximade-seedance/`.
- Model for stills: **GPT Image 2.6** (high, 2k, 9:16, 2 credits). Reference sheets (him, shirt states, crow, 4 locations) in `docs/sinful-white/references/`; 11 keyframes in `docs/sinful-white/keyframes/v3/` (K04 + K08 need redo). Job ids in HANDOFF.
- **Blender -> Seedance pipeline proven:** Blender 5.3.1 (`/Applications/Blender.app/Contents/MacOS/Blender -b -P script.py`) builds a grey-box blockout + handheld camera and renders a 480x854 mp4 in ~1 min (`docs/sinful-white/blender/shot06_beating.py`). Uploaded via Higgsfield media_upload and fed to **Seedance 2.5** omni_reference at 480p draft with keyframe + sheets: 18 credits for 6 s. Result `blender/shot06_seedance_draft_v1.mp4` followed blocking/timing/camera exactly and matched the look; fixes needed: muddier shirt, keep face hidden.
- Credits: ~80 spent this session (Higgsfield unlimited NOT active; always use_unlim:false).
- Nothing committed. `docs/sinful-white/` is untracked except HANDOFF.md (modified); keyframes/ is ~174 MB of PNGs.

**Next:** shot 06 draft v2, then blockouts + drafts for the remaining shots (see HANDOFF Next steps).

### Session 9 — 2026-12-28 — OpenCode (claude-opus-5) — SEO: why "guild fashion store" doesn't rank

**Trigger:** user reported the site not ranking for its own brand name. **Go-live is Dec 31** (user-confirmed this session) — `main` is the launch build, `coming-soon` is what's in production until then.

**Diagnosis — the keyword was never the problem. The brand name did not exist as text on the live page.** Evidence gathered from the live site, not assumed:
- The only `<h1>` on production said **"Coming Soon"**. "Guild Fashion Store" appeared *solely* as an `<img alt>`. Nothing for Google to match the query against.
- **JSON-LD was deleted in production.** `b0e0488` (coming-soon) dropped `clothingStoreJsonLd` + `websiteJsonLd` from `layout.tsx`, so the brand entity, NAP and hours were invisible to Google and every AI engine. This was the single biggest loss.
- **Every canonical was a redirect hop.** `site.url` was the apex; the apex 308-redirects to `www`. Canonicals, sitemap `<loc>`s and JSON-LD `@id`s all pointed at a URL that does not serve content.
- **Name collision, zero disambiguation:** `guildworld.com`, `guildstore.de`, Guild LA, Guild Guitars, Vintage Fashion Guild all rank for "Guild". Worse, an **IndiaMART listing for this same business outranks the site**, and it shows a different locality ("Badagaulipady") than `site.ts` ("Kinnigoli") — inconsistent NAP actively suppresses local ranking.
- **Sitemap advertised 404s:** `/shop/bottom` and `/shop/top` were listed and both 404. The catalogue loop builds from the API, which is unreachable from the Vercel builder on `coming-soon`, so it published stale slugs.
- **The Coming Soon gate leaks:** `/shop`, `/about`, `/contact` all return **200 with full content**; only unmatched routes hit the `[...slug]` catch-all. So the gate hides nothing while starving the homepage.

**Changed — both branches** (Coming Soon deliberately kept as the production landing page, per user):
- `lib/site.ts`: canonical origin → `https://www.guildstore.online` (the host Vercel actually serves).
- `lib/jsonld.ts`: `alternateName: ["Guild Store","Guild Streetwear","Guild Kinnigoli"]` + `slogan` + `knowsLanguage` on the primary outlet, to separate this entity from the other Guilds.
- `app/robots.ts`: AI answer-engine user-agents named explicitly (`OAI-SearchBot`, `ChatGPT-User`, `PerplexityBot`, `ClaudeBot`, `Claude-SearchBot`, `Applebot`, `Google-Extended`, `DuckAssistBot`, …) so a later block of *training* crawlers can't silently drop the brand out of AI search. Added `Host`.
- **New `app/llms.txt/route.ts`** — llms.txt spec **v2.1** (verified against llmstxt.org, not from memory: H1, blockquote summary, `Base URL:`, H2 file lists). Built as a Route Handler reading `lib/site.ts`, *not* a static file in `public/`, so the NAP cannot drift from the JSON-LD. Includes an explicit "not affiliated with" line for the rival Guilds.

**`coming-soon` only** (`8674b4b`):
- Restored both JSON-LD blocks in `layout.tsx`.
- Title now leads with the brand + locality instead of "Coming Soon".
- Wordmark promoted to `<h1>` with an `sr-only` brand string; `<img>` set `aria-hidden`. **Visual design unchanged.** Old "Coming Soon" `<h1>` → `<h2>` to keep one H1/page.
- Outlet address rendered as crawlable `<address>`.
- `sitemap.ts`: dropped the API-built catalogue loop (now sync, no `api` import). Comment left in place to restore it on `main` once the API is deployed.

**`main` only** (`bd5b672`): already had a correct H1 and JSON-LD, so it needed only the shared fixes + locality in the default title. `llms.txt` wording differs — main's says "shop online with delivery across India" vs coming-soon's "launching soon".

**Verification (all four gates, per branch):** `tsc --noEmit` clean · `next build` clean · JSON-LD parsed out of the built HTML and asserted · generated `robots.txt`/`sitemap.xml`/`llms.txt` bodies read from `.next/server/app/*.body` · rendered H1 + canonical grepped from `index.html`. Lint: **4 pre-existing errors on `coming-soon`** (confirmed identical by stashing and re-running — none introduced), **0 on `main`**.

**Traps for next session:**
- `next lint` is **gone** in Next 16 — it silently misreads its arg as a directory ("Invalid project directory provided, no such directory: .../lint"). Use `npx eslint src`.
- Work was done in **git worktrees** under `$TMPDIR/opencode/` because the user's `main` checkout has ~20 untracked Sinful White files + 4 modified docs. Worktrees removed after push; the user's dirty tree was never touched.
- `main` was pushed from a temp branch (`seo/brand-entity:main`). **The user's local `main` is still at `8f4e80c`** (their unpushed Sinful White docs commit) while `origin/main` is at `bd5b672` → they must `git pull --rebase` before pushing.

**STILL TO DO (not code — these are the real levers):**
1. **Google Business Profile is the #1 remaining lever** for a local brand query. Claim/fix it and make NAP byte-identical to `site.ts`. Get the IndiaMART listing corrected or removed — it currently outranks the site with a *wrong locality*.
2. `site.ts` still has `phone: ""` and `TODO`s on `outlets[0].geo` + `mapsUrl` → `telephone` is being **dropped from the JSON-LD entirely**. Real E.164 number needed (Session 7 used +91 94835 65675 for WhatsApp — confirm it's the same line).
3. **Before Dec 31:** set `NEXT_PUBLIC_SITE_URL=https://www.guildstore.online` in Vercel, then submit the sitemap in Search Console and request indexing on `/`.
4. Decide **apex vs `www` as primary**. This session matched the existing redirect rather than changing hosting behaviour; apex is the cleaner choice if the user would rather flip the redirect direction (if flipped, `site.ts` must change with it).
5. Restore the catalogue loop in `coming-soon`'s `sitemap.ts` if that branch ever needs product URLs (it shouldn't — it's going away on the 31st).
6. ~~NAP disagrees across `site.ts` / Current State / GBP kit~~ **DONE in 9b below.**

### Session 9b — 2026-12-28 — OpenCode (claude-opus-5) — NAP unification ("make everything equal")

**Found a live bug while reconciling, not just doc drift: every Instagram link on the site was broken.** `site.ts` pointed at `@guildstore.inn`, which does not resolve. Checked all three candidates against Instagram's `og:description` (Instagram returns HTTP 200 for non-existent handles, so status codes prove nothing — read the title/description):
- `@guildstore.on1ine` → "GUILD", 47 followers, 8 posts. **The real account.** The `1` is a digit.
- `@guildstore.online` (with an `L`) → "Guild Store", 1 follower, **0 posts** — empty placeholder.
- `@guildstore.inn` → no profile at all.

Also: Contact and About **displayed** `@guild_fashion_store` next to an `href` pointing at a *different* account — label and link disagreed on the same element.

**Changed** (`878c369` on main, cherry-picked to `da0695a` on coming-soon — both built and verified):
- `site.ts`: Instagram → `guildstore.on1ine`, with a comment telling the next reader not to "correct" the digit.
- `site.ts`: new **`instagramHandle`** export, derived from the URL, so display text can never drift from the href again. Contact + About now use it; no component hardcodes a handle.
- `render.yaml`: `FRONTEND_URL` apex → `www`. It builds `PASSWORD_RESET_CONFIRM_URL` (`settings.py:268`) and the apex 308-redirects, which can drop the reset token. (`CORS_ALLOWED_ORIGINS` correctly lists both hosts — left as is.)
- `docs/google-business-profile.md` + `docs/whatsapp-broadcast-setup.md`: stale handle and `fashionstoreguild@gmail.com` removed. **These get pasted into public listings Google reads**, so they must match `site.ts` byte-for-byte.

**Verified:** `tsc` + `next build` clean on both branches; **0 lint errors**; rendered contact/about HTML, the live landing page's "Follow the drop" CTA, JSON-LD `sameAs` and `llms.txt` all now resolve to the one real account.

**Note:** Instagram 200s on dead handles — always verify a handle by its `og:title`/`og:description`, never by status code.

**Not touched** (user's call, deliberately left uncommitted): `.gitignore`, `docs/sinful-white/*`, `mumbai-picks/`, `zi/`, the mp4s and the CLAY pdf — brand/film material, separate from the store code.
