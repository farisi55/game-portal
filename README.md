# Gimboot — Multi-Source Game Portal

**No install, just play, have fun.** A static, no-build-tool HTML5 game portal in the vein of CrazyGames — installable as a PWA, with programmatically generated SEO landing pages for every game in the catalog.

The catalog is a live merge of three sources:

- **GameMonetize** — fetched server-side from their game feed
- **GamePix** — fetched server-side from their JSON feed
- **First-party** — games built and hosted directly in this repo: Ayo Kopdes, Kejar Koruptor, Mobil MBG, Kicau Mania, Solitaire, Moba DOTA (a fantasy MOBA), and Pawzle Maze (a cat-themed maze puzzle). `src/index.js` (the Worker) recognizes all seven in its `LOCAL_GAMES`.

> **Related docs:** this README covers setup and architecture for someone working in the repo. Product scope and open decisions live in [`prd.md`](./prd.md), the full technical reference is [`knowledge.md`](./knowledge.md), and current task status/backlog is [`changelog.md`](./changelog.md). All three were reconciled against this codebase on 2026-08-28.

## Status

Live in production. Foundation hardening — automated tests, `/api/health`, a clean-code pass on unused files — is in progress. See `changelog.md` for the task list and `prd.md` §10 for the open technical decisions referenced throughout this file.

## Features

- **Aggregated catalog** — hundreds of games from GameMonetize + GamePix, merged with first-party titles server-side and cached at the edge (30 min)
- **Programmatic SEO** — every game gets a real, crawlable `/game?id={id}` URL with a server-injected title, meta description, Open Graph/Twitter tags, and canonical link — no page is hand-written
- **Dynamic sitemap** — `/sitemap.xml` lists every game's `/game?id={id}` URL, generated live from the same merged catalog
- **PWA** — installable to the home screen via standard manifest/service-worker installability, with an offline app shell
- **Viral sharing** — confetti + Web Share API when a player beats their high score, with a clipboard-copy fallback, plus an OG-tagged `/share/{id}` page for the link itself
- **Zero backend state** — no database, no accounts; scores and preferences live in `localStorage` on the player's device

## How it's wired together

```
Browser
  ├─ GET /                         → index.html   (catalog: grid, search, category filter)
  ├─ GET /game?id={id}             → src/index.js  (server-rendered SEO player page; canonical)
  ├─ GET /play/{id}/{slug}         → 301 → /game?id={id}  (legacy, one hop)
  ├─ GET /game.html?id={id}        → 301 → /game?id={id}  (legacy, one hop)
  ├─ GET /game or /play (no id)    → 301 → /  (catalog; never a thin shell)
  ├─ GET /game?id={unknown}        → 404 (branded, noindex); retired gm-/gp- id → 410 Gone
  ├─ GET /share/{id}               → src/index.js  (OG-tagged share page for a specific score)
  ├─ GET /api/games, /api/search   → src/index.js  (Cloudflare Worker)
  ├─ GET /sitemap.xml              → src/index.js  (every /game?id= URL, for crawlers)
  │                                       │
  │                                       ├─ fetch → gamemonetize.com/feed.php  (server-side, parsed from RSS/XML)
  │                                       ├─ fetch → feeds.gamepix.com/v2/json  (server-side, already JSON)
  │                                       ├─ normalize both into one common shape, merge with LOCAL_GAMES
  │                                       └─ cache the merged result at the edge (Cache API, 30 min)
  │
  ├─ <iframe src="https://html5.gamemonetize.co/...">   (a GameMonetize game)
  ├─ <iframe src="https://play.gamepix.com/.../embed">   (a GamePix game)
  └─ <iframe src="/games/kicau-mania/index.html">         (a game hosted directly)
```

Every response — static or dynamic — passes through the Worker first (`run_worker_first = ["/*"]` in `wrangler.toml`), so one nonce-based Content-Security-Policy can be applied consistently to everything, rather than relying on the static `_headers` file (kept only as a fallback for the rare case the Worker doesn't run).

## Programmatic SEO: `/game?id={id}`

Every game gets its own real, crawlable URL — e.g. `gimboot.com/game?id=gp-O6650` — without hand-writing a single page. `{id}` is the only parameter; metadata (`title`, `url`, `thumb`, `category`, `w`, `h`) is never accepted from the query string.

`src/index.js` resolves the id server-side, fetches the existing (noindex) `game.html` shell through the asset binding, then transforms it in place with Cloudflare's native **HTMLRewriter** (a streaming HTML parser, not string splicing) before the response reaches a browser or crawler: `<title>`, `<meta name="description">`, Open Graph/Twitter Card tags, a single absolute `<link rel="canonical">`, JSON-LD `VideoGame`, visible Indonesian “About / How to play / Features” copy, and links to related `/game?id={id}` pages are all generated per game. The visible copy is deliberately not one shared template: `functions/game.js` selects one of eight category profiles so the description angle, controls, tips, and feature bullets differ by genre, adds a `Beranda > {Category} > {Game}` breadcrumb, and renders 4–6 internal links that prioritise games in the same category. A small set of escaped `meta` tags also carries the resolved game data so `js/player.js` can load the right game without another lookup.

`/play/{id}/{slug}` and `/game.html?id={id}` are **legacy URLs only**. The Worker issues exactly one 301 to the canonical `/game?id={id}` URL; any extra query parameter on `/game` is stripped by the same single 301. `/game` and `/play` without an `id` 301 to `/` instead of rendering a thin shell. Unknown IDs are real 404s, retired third-party IDs (`gm-*`/`gp-*` no longer in the feed) return **410 Gone** with `noindex, follow` and links to active games, and a feed outage returns 503 so a valid game is never deindexed. There is deliberately no redirect chain.

`js/utils.js`'s `buildPlayUrl()` generates the canonical form client-side, and `games/shared/ui-share.js` uses the same `https://gimboot.com/game?id={id}` form for score shares.

`/sitemap.xml` lists the homepage plus every current game's canonical `/game?id={id}` URL — no `/play` URLs, no `.html` URLs, and no extra parameters — generated live from the same merged catalog window used to resolve `/game`, and filtered to entries with a valid `id`, `title`, and playable `url` so every published loc resolves to a 200 page. Worth submitting to Google Search Console / Bing Webmaster Tools so pages get discovered without waiting on the client-rendered grid to be crawled.

One thing to know if you touch routing: every asset reference in `index.html`, `game.html`, `js/config.js`, and `js/pwa.js`'s service-worker registration uses a root-relative path (`/css/style.css`) rather than a relative one, so the same markup works identically on the root and on game URLs (including legacy paths at different depths).

## Design & branding

The current identity: "GIMBOOT" wordmark in Press Start 2P, "No Install, Just Play, Have Fun" underneath in Space Mono, body text in Plus Jakarta Sans. A pixel-art joystick icon (cyan-to-magenta gradient, gold button) was designed as part of this rebrand to serve as the favicon and PWA icon set (`icon-192.png` / `icon-512.png`, including a maskable variant). `favicon.svg` is the confirmed official favicon file, though its current content doesn't yet match that description and it isn't wired into `index.html`/`game.html`/`manifest.json` — see [Known issues](#known-issues--roadmap). The footer credits both GameMonetize and GamePix.

## Getting started

```bash
npm install -g wrangler          # if you don't already have it

npx wrangler dev                 # local dev — runs src/index.js AND serves static assets
npx wrangler deploy              # deploy to production
```

The portal shell is served as plain ES modules and does not require a frontend bundling step; `package.json` provides lint, test, and Wrangler scripts. Moba DOTA is the exception: it is built separately from the `realm-siege-3d` source repository and its production output is hosted under `games/moba/` (see [Moba DOTA build](#moba-dota-build)).

**Rolling back a bad deploy:**

```bash
wrangler deployments list        # find the version to roll back to
wrangler rollback <version-id>   # or omit the id to roll back to the previous version
```

## Deployment model: Worker with static assets, not Pages

This project deploys as a single **Cloudflare Worker with static assets** — not Cloudflare Pages. `wrangler.toml`:

```toml
main = "./src/index.js"
[assets]
directory = "."
run_worker_first = ["/*"]
```

`npx wrangler deploy` is the correct command; `wrangler pages deploy` does not apply to this configuration.

`functions/api/games.js`, `functions/api/search.js`, and `functions/share/[id].js` followed the Cloudflare **Pages** Functions convention, which this deployment model doesn't use; they have been deleted. The only remaining file under `functions/` is `game.js`, which is the shared HTMLRewriter/SEO renderer **bundled into the Worker** (`.assetsignore` keeps it out of the public asset set).

## Project structure

```
gimboot/
├── index.html                   Catalog landing page — grid, search, category filter
├── game.html                    Noindex shell template for /game?id=; direct legacy requests 301/410 via the Worker
├── 404.html                     Branded noindex 404 document (served by the Worker, no canonical injected)
├── _redirects                   Static-hosting fallback only (`/index.html` → `/`); the Worker owns all other redirects
├── manifest.json                PWA manifest — name "Gimboot", pixel icons
├── sw.js                        Service worker — offline app shell + stale-while-revalidate
├── favicon.svg                   Official favicon — content/wiring still needs verification, see Known issues
├── .avicon.svg                   Unreferenced; candidate for removal now that favicon.svg is confirmed, see Known issues
├── icon-192.png / icon-512.png  Raster icons for home-screen install (in active use)
├── screenshot-desktop.png       PWA install-UI screenshots — currently identical to each other
├── screenshot-mobile.png        (see Known issues)
├── ads.txt                      GameMonetize / GamePix ad-network verification
├── robots.txt                   Allows public pages, disallows /vendor/, points crawlers at /sitemap.xml
├── _headers                     Fallback security headers (the Worker applies the real CSP and hardening headers per-response)
├── .gitignore                   Excludes local secrets (.env*, .dev.vars*) and AI-tool folders
├── .assetsignore                Excludes src/, functions/, tests, backups, env files, and repo metadata from static-asset serving
├── wrangler.toml                Worker + static-assets config
├── css/
│   └── style.css                Design tokens (Plus Jakarta Sans / Press Start 2P / Space Mono) + components
├── js/
│   ├── config.js                 Tunable constants, LOCAL_GAMES (client), embed allowlist
│   ├── utils.js                   escapeHtml, debounce, slugify, buildPlayUrl, fetchGameCatalog, exact-host allowlist validators, isAllowedEmbedUrl
│   ├── tailwind-config.js         Tailwind theme extension
│   ├── catalog.js                 Fetch, render grid, filter, search
│   ├── player.js                  Resolves game data, favorites, recently-played, fullscreen, native share
│   ├── pwa.js                     Service worker registration + cross-game high score via postMessage
│   └── state.js                   localStorage wrapper — favorites & recently-played only (not scores)
├── games/
│   ├── kicau-mania/               First-party game, active
│   ├── ayo-kopdes/                First-party game, active — pending sync in src/index.js, see Known issues
│   ├── kejar-koruptor/            First-party game, active — pending sync in src/index.js, see Known issues
│   ├── mobil-mbg/                 First-party game, active — pending sync in src/index.js, see Known issues
│   ├── solitaire/                 First-party game, active (Klondike; imported from farisi55/solitaire-puter)
│   ├── moba/                      First-party game, active (Moba DOTA fantasy MOBA)
│   ├── pawzle-maze/               First-party game, active (Pawzle Maze cat-themed maze puzzle)
│   └── shared/                    ui-share.js/css — confetti + share-prompt module
├── src/
│   └── index.js                  Worker: /api/games, /api/search, /share/:id, /game?id={id}, /play legacy redirects, /sitemap.xml
├── functions/
│   └── game.js                   HTMLRewriter SEO renderer + slug/canonical helpers (bundled into the Worker)
```

Per-game high scores live inside each `games/{slug}/game.js`, not in `js/state.js`. A separate, cross-game high score also exists in `js/pwa.js`, updated via `window.postMessage` from both first-party games and embedded GamePix games (GamePix sends this natively; GameMonetize embeds have no equivalent hook).

## Configuration

No secrets are currently required. When one is needed (e.g. a GameMonetize site ID), add it as a Cloudflare environment variable — never commit it to source.

- **Turning on GameMonetize monetization** — paste your real snippet from the GameMonetize dashboard into `ads.txt`, replacing the placeholder line, then redeploy. GameMonetize checks `https://<your-domain>/ads.txt` at the root.
- **SEO title/description template** — `buildGameSeo()` in `functions/game.js` (title, meta description, visible “About / How to play / Features” copy, JSON-LD).
- **GameMonetize catalog size** — `js/config.js` → `DEFAULT_GAME_COUNT`.
- **GamePix page size / site ID** — `GAMEPIX_PAGINATION` / `GAMEPIX_DEFAULT_SID` at the top of `src/index.js`. Worth double-checking against your GamePix dashboard — `ads.txt` currently has two different GamePix property IDs in its comments.
- **Adding another first-party game** — drop it under `games/<name>/`, then add an entry to **both** `LOCAL_GAMES` in `js/config.js` (client) and `LOCAL_GAMES` in `src/index.js` (server — needed for its `/game?id=`, `/share/`, and sitemap entries to work). The two lists are intentionally duplicated rather than shared, since the Worker and the browser's ES modules don't go through a build step together — keep them in sync by hand.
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

- `isAllowedEmbedUrl()` in `js/utils.js` only allows (a) absolute `https://` URLs on the GameMonetize/GamePix allowlist, or (b) a same-origin path under `/games/`.
- Every value injected into `/share/:id` and the server-rendered `/game?id={id}` HTML/meta output is escaped (`escapeHtmlAttr`/`escapeJsonLd` in `functions/game.js`) before it reaches the response. `HTMLRewriter` attribute values are escaped explicitly because `setAttribute()` does not entity-encode them in workerd.
- `/api/games` and `/api/search` return `Access-Control-Allow-Origin: *`. This is an intentional, accepted policy for these two endpoints since they're public, read-only, and carry no sensitive or authenticated data — the project's CORS policy was revised to allow this rather than narrowing the header. Wildcard CORS should still be avoided on any future endpoint that requires authentication or writes state.
- **Known gap:** `.gitignore` doesn't yet exclude `.env`, `*.pem`, `*.key`, `*.p12`, or `secrets/` — add these before any real secret is introduced (`changelog.md` Task #001).

## Testing

Run `npm test` for the portal's automated unit tests, `npm run test:e2e` for the Playwright journey (real `wrangler dev` + Chromium), and `npm run lint` for ESLint. The suite currently has 211 unit tests and 6 E2E tests, including SSR/canonical/JSON-LD coverage for `/game?id=`, category-specific SSR copy (150–250 words), the `/play` → `/game` redirect, 301s from `/game`/`/play` without an id, the 410/404 retirement contract, and a sitemap check that every loc resolves 200 with well-formed XML. The game source repository separately uses `npm run build` for TypeScript checking and its Vite production build. Manual browser QA is still recommended for gameplay and rendering.

## Known issues & roadmap

- **`src/index.js` `LOCAL_GAMES` sync** — resolved for all seven first-party games, including Moba DOTA (`local-moba`) and Pawzle Maze (`local-pawzle-maze`); keep it in sync with `js/config.js` when adding or changing a local title (see `changelog.md` Tasks #002 and #031).
- **Delete `functions/api/*`, `functions/share/[id].js`** — confirmed not invoked under the current deploy model; decided to remove them for clean code. **Files deleted** as part of `changelog.md` Task #002.
- **Verify and wire up `favicon.svg`** — confirmed as the official favicon, wired into `index.html`/`game.html` via `<link rel="icon">`, and referenced in `manifest.json`. **`.avicon.svg` removed** after verification (`changelog.md` Task #002).
- **`manifest.json` screenshots** — `screenshot-desktop.png` and `screenshot-mobile.png` were identical images. The "narrow" entry removed from `manifest.json`, keeping only "wide" (`changelog.md` Task #002).
- **Ad-script for GameMonetize/GamePix monetization** — a separate client-side ad unit (with load-timeout fallback so it never blocks game rendering) hasn't been built yet; this is distinct from the catalog-feed integration, which already has its own resilience (`changelog.md` Task #011).
- Ping Google/Bing with the sitemap URL after a deploy so indexing starts sooner.
- A provider filter (All / GameMonetize / GamePix / Original) — the `source` field used for the "Original" badge already exists to build on.
