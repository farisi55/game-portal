# Gimboot — Multi-Source Game Portal

**No install, just play, have fun.** A static-HTML5, no-framework game portal in the vein of CrazyGames — installable as a PWA, with programmatically generated SEO landing pages for every game in the catalog, plus a self-hosted retro **Emulator Browser**.

The game catalog is a live server-side merge of three sources:

- **GameMonetize** — fetched server-side from their game feed
- **GamePix** — fetched server-side from their JSON feed
- **First-party** — games built and hosted directly in this repo: Ayo Kopdes, Kejar Koruptor, Mobil MBG, Kicau Mania, Solitaire, Moba DOTA (a fantasy MOBA), and Pawzle Maze (a cat-themed maze puzzle). `src/index.js` (the Worker) recognizes all seven in its `LOCAL_GAMES`.

> **Related docs:** this README is the getting-started/architecture guide for contributors. Product scope lives in [`prd.md`](./prd.md), the full technical reference in [`knowledge.md`](./knowledge.md), and task history in [`changelog.md`](./changelog.md). Operational procedures are in [`docs/deployment-runbook.md`](./docs/deployment-runbook.md); the public API is specced in [`docs/api.yaml`](./docs/api.yaml) (OpenAPI 3.1).

## Status

Live in production at **https://gimboot.com** (Cloudflare Worker `games`, custom domain). The planned roadmap is complete, including foundation hardening (tests, linting, security headers, rate limiting, health endpoint, load testing), SEO fixes from Google Search Console feedback, the Emulator Browser feature, and the Task #045 SEO/AEO build (canonical `/game/{id}/` URLs, SSR homepage, six category landing pages, editorial game content, `/llms.txt`, and updated structured data). Subsequent ad-hoc changes are recorded in `changelog.md`; remaining ideas are listed under [Roadmap](#roadmap).

## Features

- **Aggregated catalog** — hundreds of games from GameMonetize + GamePix, merged server-side with the seven first-party titles and cached at the edge (~30 min); `/api/games` supports `page`/`limit` pagination, `/api/search` does hybrid server-side search
- **SEO & AI Search (AEO)** — server-rendered homepage (~50 game cards, six categories, “About Gimboot”, JSON-LD `WebSite` + `Organization`), canonical `/game/{id}/` pages with `VideoGame` + `BreadcrumbList` JSON-LD, six `/kategori/{slug}/` landing pages with `CollectionPage` + `ItemList` + `BreadcrumbList`, and `/llms.txt` for AI answer engines. No `FAQPage`/`HowTo` JSON-LD
- **Programmatic SEO** — every game gets a real, crawlable `/game/{id}/` URL with a server-injected title, meta description, Open Graph/Twitter tags, and canonical link (stream-transformed via Cloudflare's HTMLRewriter — no hand-written pages)
- **Canonical URL hygiene** — legacy `/game?id={id}` (only when the slug exists in the catalog), `/play/{id}/{slug}`, and `/game.html?id=X` 301 straight to `/game/{id}/` in a single hop; `/game/{id}` without a trailing slash also 301s; missing/unknown `?id=` and unknown slugs are real 404s; HTTP→HTTPS and `/index.html` normalization are also single-hop
- **Dynamic sitemap** — `/sitemap.xml` lists the homepage, the six category pages, and every game's canonical `/game/{id}/` URL, generated live from the merged catalog and pointed to by `robots.txt` and `/llms.txt` (never `?id=` URLs)
- **Emulator Browser** — self-hosted [EmulatorJS](https://github.com/EmulatorJS/emulatorjs) v4.2.3 at `/emulator`, supporting all 35 systems (NES through PS1/PSP), with ROM & BIOS 100% client-side (see below)
- **PWA** — installable to the home screen (manifest + service worker), with an offline app shell and stale-while-revalidate caching
- **Viral sharing** — confetti + Web Share API when a player beats their high score, clipboard-copy fallback, and an OG-tagged `/share/{id}` page for the link itself
- **Zero backend state** — no database, no accounts, no PII; scores and preferences live in `localStorage` on the player's device; Worker-side rate limiting (100 req/min/IP) on the API routes

## How it's wired together

```
Browser
  ├─ GET /                          → src/index.js → index.html  (SSR grid ~50 games, 6 categories, about block, JSON-LD WebSite+Organization, then progressive enhancement search/tabs)
  ├─ GET /emulator                  → emulator/index.html  (EmulatorJS shell, 35 systems)
  ├─ GET /kategori/{slug}/         → src/index.js  (SSR category landing page: answer-first, editorial 300+ words, game grid, JSON-LD CollectionPage+ItemList+BreadcrumbList)
  ├─ GET /game/{id}/               → src/index.js  (SSR SEO player page; canonical trailing-slash URL)
  ├─ GET /game?id={valid}          → 301 → /game/{id}/  (legacy, one hop, catalog-verified)
  ├─ GET /game?id={unknown|empty}  → 404 (branded, noindex; never redirects to a dead URL)
  ├─ GET /game/{id}                → 301 → /game/{id}/  (missing trailing slash)
  ├─ GET /play/{id}/{slug}         → 301 → /game/{id}/  (legacy, one hop)
  ├─ GET /game.html?id={id}        → 301 → /game/{id}/  (legacy, one hop)
  ├─ GET /play (no id)             → 301 → /  (catalog; never a thin shell)
  ├─ GET /game (no id)             → 404 (no canonical destination)
  ├─ GET /kategori/{slug}          → 301 → /kategori/{slug}/; /kategori (no slug) → 301 → /
  ├─ GET /llms.txt                 → src/index.js  (Markdown discovery file for AI answer engines; text/plain)
  ├─ GET /share/{id}               → src/index.js  (OG-tagged share page for a specific score)
  ├─ GET /api/games, /api/search, /api/health
  │                                 → src/index.js  (Cloudflare Worker, rate-limited)
  ├─ GET /sitemap.xml              → src/index.js  (home + 6 categories + every /game/{id}/ URL, for crawlers)
  │                                       │
  │                                       ├─ fetch → gamemonetize.com/feed.php  (parsed from RSS/XML)
  │                                       ├─ fetch → feeds.gamepix.com/v2/json  (already JSON)
  │                                       ├─ normalize → merge with LOCAL_GAMES → edge cache (~30 min)
  │                                       └─ 5s fetch timeout; feed failures degrade gracefully
  │
  ├─ <iframe src="https://html5.gamemonetize.co/...">   (GameMonetize game)
  ├─ <iframe src="https://play.gamepix.com/.../embed">  (GamePix game)
  ├─ <iframe src="/games/kicau-mania/index.html">       (first-party game)
  └─ <iframe src="/emulator/runtime.html">              (emulator runtime, postMessage handshake)
```

Every response — static or dynamic — passes through the Worker first (`run_worker_first = ["/*"]` in `wrangler.toml`), so one nonce-based Content-Security-Policy can be applied consistently to everything. The one scoped exception: `/emulator/*` paths get a path-specific CSP relaxation plus COOP/COEP headers (needed for `SharedArrayBuffer`), because EmulatorJS requires `blob:` and `unsafe-eval` — catalog/game/category/error pages keep the strict policy (`script-src-attr 'none'`, `style-src 'self'`, `style-src-attr 'none'`, `object-src 'none'`, `base-uri 'self'`, `form-action 'self'`, `connect-src 'self'`). Non-HTML responses such as `/llms.txt`, `/api/*`, and assets get the non-script CSP (`script-src 'none'`). Every response also receives the shared hardening headers from the Worker (`X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `X-Permitted-Cross-Domain-Policies: none`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy: camera=(), microphone=(), geolocation=()`, selective CORP, and COOP) — including 404/410/503, redirect, category, `/llms.txt`, API, and cached responses. The static `_headers` file is kept only as a fallback for the rare case the Worker doesn't run; HSTS is edge-managed and not changed in code.

## SEO & AI Search (AEO)

**Homepage (`/`)** is server-rendered by the Worker before the response leaves the edge: `index.html` is augmented with `HTMLRewriter` to include the English title/description, `<link rel="canonical" href="https://gimboot.com/">`, full Open Graph/Twitter tags (`og:locale: en_US`, `og:image: /icon-512.png`), one `<h1>`, a visible 175-word “About Gimboot” block, links to all six categories (labels: `Indonesian Games`, `Arcade`, `Puzzle`, `Card Games`, `Racing`, `Multiplayer`; slugs unchanged), a server-rendered grid of ~50 games (the seven first-party `local-*` titles first) as plain `<a href="/game/{id}/">` cards with explicit thumbnail `width`/`height` (LCP image eager, the rest `loading="lazy" decoding="async"`), and JSON-LD `WebSite` + `Organization` with a per-request CSP nonce. Search, filters, and tabs in `js/catalog.js` remain progressive enhancement; no inline `style=` or `onclick=` is emitted.

**Category pages (`/kategori/{slug}/`)** exist for six editorial categories: `game-indonesia`, `arcade`, `puzzle`, `kartu`, `balap`, and `multiplayer` (`tanpa-iklan` is intentionally not a category and returns 404). Each page is fully server-rendered with a unique title/description, self canonical, complete OG tags, answer-first paragraph (40–60 words), 300+ word editorial intro, SSR grid of every game in that category (local membership via `localIds` plus feed category matches), cross-navigation between categories, and JSON-LD `CollectionPage` + `ItemList` + `BreadcrumbList`. `/kategori/{slug}` without a slash 301s to the canonical trailing-slash URL; `"/kategori"` redirects to `/`.

**Game pages (`/game/{id}/`)** use the catalog id as the slug (`local-*`, `gm-*`, `gp-*`). `src/index.js` resolves the id server-side, fetches the noindex `game.html` shell, and `functions/game.js` transforms it with **HTMLRewriter** (a streaming HTML parser, not string splicing): unique English `<title>`/meta description, Open Graph/Twitter, one absolute canonical, `VideoGame` JSON-LD (name, description, genre, url, image, applicationCategory, operatingSystem, gamePlatform, `inLanguage: "en"`, datePublished, isAccessibleForFree, publisher Organization, allowlisted embedUrl) plus `BreadcrumbList`, a semantic `<ol>` breadcrumb, answer-first paragraph, original description/tips, visible FAQ as `<dl>`, and exactly six server-rendered “Similar Games” links (same-category first, never self-linking). `FAQPage`/`HowTo` JSON-LD are intentionally **not** emitted. Editorial content lives in `src/data/seo-content.js`: all seven first-party games have hand-written answer-first/description/tips/FAQ copy, and ten GamePix titles have editorial overrides; other feed games use category-profile fallbacks. JSON-LD is escaped (`<`, `>`, `&`, U+2028, U+2029).

Legacy URL handling is single-hop and catalog-aware. `/game?id={id}` redirects with one absolute 301 to `https://gimboot.com/game/{id}/` only when the slug is valid and found in the catalog; a missing/empty/unknown id returns a real branded **404** (`noindex, follow`, full security headers) instead of redirecting to a dead page. `/game/{id}` without a trailing slash and `/play/{id}/{slug}` / `/game.html?id={id}` (valid slug form) also 301 straight to `/game/{id}/`. `/game` and `/game/` without an id are 404s; `/play` and `/play/` without an id still 301 to `/`. Unknown `/game/{id}/` slugs are 404s, retired third-party ids (`gm-*`/`gp-*` absent from the feed) return **410 Gone** with `noindex, follow` and links to active games, and a feed outage returns 503 + `Retry-After` so a valid game is never deindexed.

`js/utils.js`'s `buildPlayUrl()` generates `/game/{id}/` client-side, and `games/shared/ui-share.js` uses `https://gimboot.com/game/{id}/` for score shares. `/blog` and `/pricing` remain 404.

**Discovery files:** `/sitemap.xml` lists the homepage, all six category pages, and every current game's canonical `/game/{id}/` URL — no `?id=`, no `/play` URLs, no `.html` URLs — generated live from the same merged catalog window used to resolve game pages and filtered to entries that resolve to 200. `/llms.txt` serves a concise `text/plain; charset=utf-8` Markdown summary (site summary, home link, six categories, seven first-party games with canonical URLs, sitemap link) through the same security-header pipeline with the non-script CSP (`script-src 'none'`).

One thing to know if you touch routing: every asset reference in `index.html`, `game.html`, `js/config.js`, and `js/pwa.js`'s service-worker registration uses a root-relative path (`/css/style.css`) rather than a relative one, so the same markup works identically on the root and on nested game/category URLs.

Canonicalization is enforced single-hop (a past Google Search Console finding — no redirect chains): HTTP→HTTPS, `/index.html`→`/`, legacy game URLs→`/game/{id}/`, and missing-trailing-slash category URLs→`/kategori/{slug}/` each produce exactly one 301; `/sitemap.xml` emits only canonical HTTPS URLs.

## Emulator Browser: `/emulator`

A retro-console page built on **EmulatorJS v4.2.3**, self-hosted in `vendor/emulatorjs/` (~102 MB of cores — deliberately no external CDN dependency, consistent with the rest of the portal):

- **All 35 supported systems** (NES, SNES, GB/GBC, GBA, N64, DS, PS1, PSP, the Sega and Atari families, arcade, DOS, Amiga, C64, …) in a grouped dropdown. BIOS-requiring systems (PS1, Saturn, PC-FX, 3DO) and recommended-BIOS systems (Amiga) are labeled in the UI.
- **ROM & BIOS are 100% client-side** — picked via file input and handed to the emulator through `URL.createObjectURL`/`postMessage`; they never touch the server or any storage. Per-system ROM size caps: 128 MB by default, 999 MB for PS1, 2 GB for PSP — enforced in both `emulator/emulator-ui.js` and `emulator/runtime.html`.
- **Legal stance (hard rule):** the page links to no ROM sources — only legal homebrew references (itch.io etc.) — and EmulatorJS is used unmodified (GPL-3.0) to avoid copyleft obligations. See `knowledge.md` §9.
- PSP and DOS cores require threads: `/emulator*` responses carry COOP/COEP headers for cross-origin isolation (`SharedArrayBuffer`), and get the only path-scoped CSP relaxation in the app.
- The runtime is an isolated iframe (`/emulator/runtime.html`) talking to the shell over `postMessage`, following the same isolation pattern as embedded games.

## Design & branding

The current identity: "GIMBOOT" wordmark in Press Start 2P, "No Install, Just Play, Have Fun" underneath in Space Mono, body text in Plus Jakarta Sans. `favicon.svg` is the official favicon, wired into `index.html`/`game.html` via `<link rel="icon">`; the PWA icon set (`icon-192.png` / `icon-512.png`, including a maskable variant) is derived from the same pixel-art branding. The footer credits both GameMonetize and GamePix.

## Getting started

Requires Node ≥ 20 and npm ≥ 10.

```bash
npm install                      # dev tooling only (wrangler, vitest, eslint, playwright)

npm run dev                       # local dev — runs the Worker + serves assets
npm test                         # unit tests (Vitest + @cloudflare/vitest-plugin)
npm run test:e2e                 # Playwright E2E (run `npx playwright install` once)
npm run lint                     # ESLint, zero warnings allowed
npm run build                    # quality gate: lint + unit tests + npm audit --audit-level=high
npx wrangler deploy              # deploy to production
```

The portal shell is served as plain ES modules and does not require a frontend bundling step; `package.json` provides lint, test, and Wrangler scripts. Moba DOTA is the exception: it is built separately from the `realm-siege-3d` source repository and its production output is hosted under `games/moba/` (see [Moba DOTA build](#moba-dota-build)).

**Rolling back a bad deploy:**

```bash
npx wrangler deployments list    # find the version to roll back to
npx wrangler rollback <version-id>  # or omit the id to roll back to the previous version
```

Staging/preview (`npx wrangler preview`), smoke-test checklists, and the canary procedure for high-traffic periods are documented in [`docs/deployment-runbook.md`](./docs/deployment-runbook.md).

## Deployment model: Worker with static assets, not Pages

This project deploys as a single **Cloudflare Worker with static assets** — not Cloudflare Pages. `wrangler.toml`:

```toml
main = "./src/index.js"
[assets]
directory = "."
run_worker_first = ["/*"]
```

`npx wrangler deploy` is the correct command; `wrangler pages deploy` does not apply to this configuration. CI/CD is **Cloudflare Workers Builds** (auto-deploy on push/merge to production; preview builds exist but are not enabled for branch pushes — the manual preview path is in the runbook). The old Pages-Functions-style copies (`functions/api/games.js`, `functions/api/search.js`, `functions/share/[id].js`) were deleted in `changelog.md` Task #002; the only remaining file under `functions/` is `game.js`, the HTMLRewriter/SEO renderer bundled into the Worker. `src/index.js` is the single source of backend truth.

## Project structure

```
gimboot/
├── index.html                   Catalog landing page — SSR grid/categories/about injected by the Worker; client JS is progressive enhancement
├── game.html                    Noindex shell template for /game/{id}/; all SEO content is injected SSR by functions/game.js; legacy game URLs 301 via the Worker
├── 404.html                     Branded English noindex 404 document (served by the Worker, no canonical injected)
├── _redirects                   Static-hosting fallback only (`/index.html` → `/`); the Worker owns all game/category/legacy redirects (never add `/game*` rules here)
├── manifest.json                PWA manifest — name "Gimboot", pixel icons
├── sw.js                        Service worker — offline app shell + stale-while-revalidate (cache gimboot-portal-v9)
├── favicon.svg                  Official favicon — wired into index.html/game.html
├── icon-192.png / icon-512.png  Raster icons for home-screen install (incl. maskable); icon-512.png is the default OG image
├── ads.txt                      GameMonetize / GamePix ad-network verification
├── robots.txt                   Allows public pages, disallows /vendor/, points crawlers at /sitemap.xml
├── sitemap.xml                  Static fallback sitemap (home + 6 categories + 7 local game URLs in canonical form)
├── _headers                     Fallback security headers (the Worker applies the real nonce CSP and hardening headers per-response)
├── .gitignore                   Excludes local secrets (.env*, .dev.vars*) and AI-tool folders
├── .assetsignore                Excludes src/, functions/, tests, backups, env files, and repo metadata from static-asset serving
├── wrangler.toml                Worker + static-assets + [previews] config
├── package.json                 Dev tooling only (test/lint/build scripts) — no bundler
├── eslint.config.js / .prettierrc / .husky/   Lint & pre-commit hook (Task #001, #005)
├── vitest.config.js / vitest.e2e.config.js    Test runner configs (unit / Playwright E2E)
├── css/
│   └── style.css                Design tokens (Plus Jakarta Sans / Press Start 2P / Space Mono)
├── js/
│   ├── config.js                 Tunable constants, LOCAL_GAMES (client), embed allowlist
│   ├── utils.js                   escapeHtml, debounce, slugify, buildPlayUrl, fetchGameCatalog, exact-host allowlist validators, isAllowedEmbedUrl
│   ├── tailwind-config.js         Tailwind theme extension
│   ├── catalog.js                 Fetch, render grid, filter, search, category tabs (incl. Emulator tab)
│   ├── player.js                  Resolves game data, favorites, recently-played, fullscreen, native share
│   ├── pwa.js                     Service worker registration + cross-game high score via postMessage
│   ├── ad-loader.js               Ad-script loader with 3s timeout fallback (never blocks games)
│   └── state.js                   localStorage wrapper — favorites & recently-played (not scores)
├── games/
│   ├── kicau-mania/               First-party game
│   ├── ayo-kopdes/                First-party game
│   ├── kejar-koruptor/            First-party game
│   ├── mobil-mbg/                 First-party game
│   ├── solitaire/                 First-party Klondike game
│   ├── moba/                      First-party Moba DOTA (React/Three.js build)
│   ├── pawzle-maze/               First-party game, active (Pawzle Maze cat-themed maze puzzle)
│   └── shared/                    ui-share.js/css — confetti + share-prompt module
├── emulator/
│   ├── index.html                 Shell — 35-system dropdown (7 optgroups), ROM/BIOS pickers, how-to + legal disclaimer
│   ├── runtime.html               Iframed EmulatorJS runtime — core config, size caps, handshake
│   ├── emulator-ui.js             UI logic — validation, postMessage protocol, formatBytes
│   └── style.css
├── vendor/emulatorjs/             Self-hosted EmulatorJS v4.2.3 + cores (~102 MB)
├── src/
│   ├── index.js                   Worker — all routes (home SSR, game, kategori, llms.txt, sitemap, API), security headers, rate limiting, redirects
│   ├── seo-pages.js               SSR builders for homepage head/grid, category pages + JSON-LD, category nav, /llms.txt, canonical helpers
│   ├── data/
│   │   └── seo-content.js         Editorial SEO source: 6 categories, 7 local game contents, 10 syndicated overrides, helpers
│   ├── index.test.js              Worker unit tests (routes, escaping, redirects, handlers)
│   └── seo.test.js                SEO/AEO integration tests (SSR home, redirects, game/category pages, llms.txt, sitemap, security headers)
├── functions/
│   └── game.js                    HTMLRewriter SEO renderer for /game/{id}/ (JSON-LD, breadcrumb, FAQ, related) + canonical/escaping helpers (bundled into the Worker)
├── e2e/                           Playwright flows (catalog→game, emulator upload flow)
├── loadtest/                      k6 suites (smoke, capacity, cache-cold herd) + RESULTS.md
└── docs/                          api.yaml (OpenAPI 3.1), deployment-runbook.md, manual-qa-checklist.md
```

Per-game high scores live inside each `games/{slug}/game.js`, not in `js/state.js`. A separate, cross-game high score also exists in `js/pwa.js`, updated via `window.postMessage` from both first-party games and embedded GamePix games (GamePix sends this natively; GameMonetize embeds have no equivalent hook).

## Configuration

No secrets are currently required; `.gitignore` already excludes `.env`, `*.pem`, `*.key`, `*.p12`, and `secrets/` — add any future secret (e.g. a GameMonetize site ID) as a Cloudflare environment variable, never to source.

- **Turning on GameMonetize monetization** — paste your real snippet from the GameMonetize dashboard into `ads.txt`, replacing the placeholder line, then redeploy. GameMonetize checks `https://<your-domain>/ads.txt` at the root.
- **SEO title/description & editorial content** — site/category/game source copy lives in `src/data/seo-content.js` (`CATEGORIES`, `LOCAL_GAME_CONTENT`, `SYNDICATED_GAME_OVERRIDES`); `functions/game.js` renders game meta/JSON-LD and `src/seo-pages.js` renders homepage/category/`llms.txt` markup. `SITE_SOCIAL_URLS` is intentionally empty (no `Organization.sameAs` until an official profile exists).
- **GameMonetize catalog size** — `js/config.js` → `DEFAULT_GAME_COUNT` (server-side clamp: `MAX_GAME_COUNT` = 200).
- **GamePix page size / site ID** — `GAMEPIX_PAGINATION` / `GAMEPIX_DEFAULT_SID` at the top of `src/index.js`. Worth double-checking against your GamePix dashboard — `ads.txt` currently has two different GamePix property IDs in its comments.
- **Ad script loading** — `js/ad-loader.js` wraps external ad scripts with a 3s timeout so they can never block game rendering; swap `DEFAULT_TIMEOUT_MS` there if needed.
- **Adding another first-party game** — drop it under `games/<name>/`, then add an entry to **both** `LOCAL_GAMES` in `js/config.js` (client) and `LOCAL_GAMES` in `src/index.js` (server — needed for its `/game/{id}/`, `/share/`, `/kategori/`, `/llms.txt`, and sitemap entries), add its editorial content to `src/data/seo-content.js` (`LOCAL_GAME_CONTENT` + category `localIds`), and keep the category/description fields in sync. The two `LOCAL_GAMES` lists are intentionally duplicated rather than shared, since the Worker and the browser's ES modules don't go through a build step together — keep them in sync by hand.
- **Emulator ROM size caps** — per-system map in `emulator/emulator-ui.js` + `emulator/runtime.html` (default 128 MB; PS1 999 MB; PSP 2 GB).
- **Colors & typography** — CSS custom properties at the top of `css/style.css`.

### Moba DOTA build

Moba DOTA is the production build of the separate `realm-siege-3d` source project, hosted in `games/moba/`. Its source uses React, Three.js/WebGL, and Vite; the portal serves the built HTML, JavaScript, CSS, and Draco decoder as static same-origin assets. The game is registered as `local-moba` in both portal `LOCAL_GAMES` lists.

To refresh the hosted build from the source repository, run there:

```bash
npm run build -- --base=/games/moba/ --outDir <path-to-game-portal>/games/moba --emptyOutDir false
```

Keep `thumb.svg` in the target folder (the `--emptyOutDir false` option preserves it), and keep the matching `local-moba` records in `js/config.js` and `src/index.js` if the game's URL, title, category, or dimensions change.

### Pawzle Maze

Pawzle Maze is a first-party, static HTML5 maze puzzle hosted in `games/pawzle-maze/`. Its HTML, CSS, game logic, and cat icon are copied from the standalone `paws-maze-game` project; no build step or external runtime assets are required. The catalog loads it with `?embed=1` and sets `parentOrigin` to the portal origin for its `postMessage` game events. The game now includes five difficulty levels. It is registered as `local-pawzle-maze` in both portal `LOCAL_GAMES` lists.

## Security notes

- **Embed/image allowlist** — `isAllowedEmbedUrl()` in `js/utils.js` and the helpers in `functions/game.js` only allow (a) absolute `https://` URLs on the exact GameMonetize/GamePix allowlist (`html5.gamemonetize.co`, `play.gamepix.com` for embeds; `img.gamemonetize.com`, `img.gamepix.com` for images), or (b) a same-origin path under `/games/`. SSR `VideoGame.embedUrl`/`image` and external links use the same `https:` allowlist.
- **Output escaping** — every value injected into `/`, `/share/:id`, `/game/{id}/`, `/kategori/{slug}/`, and `/llms.txt` is escaped (`escapeHtmlAttr`/`escapeHtml`/`escapeJsonLd` in `functions/game.js` + `src/seo-pages.js`) before it reaches the response; JSON-LD additionally escapes `<`, `>`, `&`, U+2028, and U+2029. `HTMLRewriter` attribute values are escaped explicitly because `setAttribute()` does not entity-encode them in workerd — covered by unit tests (`src/index.test.js`, `src/seo.test.js`).
- **CSP** — per-request nonce + `strict-dynamic`, `script-src-attr 'none'`, `style-src 'self'`/`style-src-elem 'self'`/`style-src-attr 'none'`, `object-src 'none'`, `base-uri 'self'`, `frame-ancestors 'self'`, `form-action 'self'`, `connect-src 'self'`, and `upgrade-insecure-requests` on catalog/game/category/error pages; the nonce in the header is injected into every `<script>` in the HTML body. Non-HTML responses (`/llms.txt`, `/api/*`, assets) get `script-src 'none'`. The only relaxation is path-scoped to `/emulator/*` (`blob:`, `unsafe-eval`, `'unsafe-inline'` style attrs, CDN version check) plus COOP/COEP for `SharedArrayBuffer` — required by EmulatorJS; there is no global COEP.
- **Rate limiting** — in-Worker, 100 requests/minute/IP on the API routes (`src/index.js`, `RATE_LIMIT_MAX`).
- **CORS** — `/api/games`, `/api/search`, and `/api/health` return `Access-Control-Allow-Origin: *` with `Cross-Origin-Resource-Policy: cross-origin` (and `/llms.txt` is CORP `cross-origin` without ACAO). This is an intentional, accepted policy for these public, read-only endpoints that carry no sensitive or authenticated data. Wildcard CORS should still be avoided on any future endpoint that requires authentication or writes state.
- **Security headers on every response** — `X-Frame-Options: DENY` (only frameable first-party documents use `SAMEORIGIN`), `X-Content-Type-Options: nosniff`, `X-Permitted-Cross-Domain-Policies: none`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy: camera=(), microphone=(), geolocation=()`, COOP `same-origin-allow-popups`, and selective CORP (`same-origin` HTML, `cross-origin` non-HTML) apply to redirects, 404/410/503, categories, `/llms.txt`, and APIs too. HSTS stays edge-managed and is not modified in code. See `docs/api.yaml` for the full contract.
- **No third-party ad script in the shell** — `AD_SCRIPT_URL` is empty; third-party ads only come from GameMonetize/GamePix embeds, while first-party titles are labeled `No Ads`. `robots.txt` disallows `/vendor/`.
- **Security scanning** — periodic external scans (pentest-tools.com) with a documented per-item disposition policy; latest scan: 0 critical/high/medium, 2 accepted low (platform fingerprint). See `knowledge.md` §8.
- **Dependencies** — all npm dependencies are dev-only; production ships zero npm code. `npm audit --audit-level=high` is part of the build gate.
- **Secrets** — `.gitignore` excludes `.env`, `*.pem`, `*.key`, `*.p12`, and `secrets/`; add any future secret as a Cloudflare environment variable, never to source.

## Testing

- **Unit** — Vitest (`npm test`): Worker routes, redirects, SSR, and escaping in `src/index.test.js`; SEO/AEO contract tests in `src/seo.test.js` (13 tests: home SSR + JSON-LD + nonce sync, 301 `/game?id=`/`/game/{id}`/`/kategori/{slug}`, 404 slug palsu, full game page with `VideoGame`+`BreadcrumbList` and 6 related links, category pages with `CollectionPage`+`ItemList`+`BreadcrumbList` and `local-mobil-mbg` in `arcade`, `/llms.txt`, sitemap canonical-only, security headers everywhere); plus `js/` suites for utils, state, catalog, static HTML, and the ad loader (**281 tests across 7 files**).
- **E2E** — Playwright (`npm run test:e2e`): catalog→game flow (`e2e/full-flow.test.js`) and the emulator upload flow (`e2e/emulator-flow.test.js`).
- **Load** — k6 suites under `loadtest/` (smoke, 1,000-VU capacity, cache-cold herd); latest results in `loadtest/RESULTS.md`.
- **Gates** — `npm run build` = lint + unit tests + high/critical CVE scan; a Husky pre-commit hook enforces checks locally. Manual QA for the Canvas games uses `docs/manual-qa-checklist.md`.

## Roadmap

The planned roadmap is complete; implementation follow-ups are tracked in `changelog.md`. Previously listed implementation issues have been resolved:

- **`src/index.js` `LOCAL_GAMES` sync** — resolved for all seven first-party games, including Moba DOTA (`local-moba`) and Pawzle Maze (`local-pawzle-maze`); keep it in sync with `js/config.js` when adding or changing a local title (see `changelog.md` Tasks #002 and #031).
- **Delete `functions/api/*`, `functions/share/[id].js`** — confirmed not invoked under the current deploy model; decided to remove them for clean code. **Files deleted** as part of `changelog.md` Task #002.
- **Verify and wire up `favicon.svg`** — confirmed as the official favicon, wired into `index.html`/`game.html` via `<link rel="icon">`, and referenced in `manifest.json`. **`.avicon.svg` removed** after verification (`changelog.md` Task #002).
- **`manifest.json` screenshots** — `screenshot-desktop.png` and `screenshot-mobile.png` were identical images. The "narrow" entry removed from `manifest.json`, keeping only "wide" (`changelog.md` Task #002).

Open ideas:
- **Ad-script for GameMonetize/GamePix monetization** — a separate client-side ad unit (with load-timeout fallback so it never blocks game rendering) hasn't been built yet; this is distinct from the catalog-feed integration, which already has its own resilience (`changelog.md` Task #011).
- Ping Google/Bing with the sitemap URL after a deploy so indexing starts sooner.
- A provider filter (All / GameMonetize / GamePix / No Ads) for the catalog.
- Per-system SEO landing pages for the emulator (currently a single `/emulator` page by developer decision).
- Formal canary/staged rollout once concurrent traffic approaches ~7,000–8,000 users; procedure is already documented in `docs/deployment-runbook.md` §4–§5.
