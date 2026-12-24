# Manual Smoke-Test Checklist — First-Party Canvas Games

- **Task:** #014 — Manual Smoke-Test Checklist for First-Party Canvas Games
- **Execution date:** 2026-09-23
- **Environment:** Microsoft Edge headless Chromium on Windows x64
- **Scope:** Standalone Canvas game pages, loaded from a temporary local HTTP server
- **Result:** PASS — all four active first-party games loaded, started, scored, and reached game over

## Execution method

This run used a temporary, isolated browser profile and a local HTTP server rooted at the repository. Each game page was opened directly at its route below. The runner sent real browser keyboard events through the Chrome DevTools Protocol, waited for the game's live state to reach `playing`, observed the score increase, and then waited for the visible game-over screen. JavaScript exceptions and console errors were captured for each page.

Audio preferences were set to muted and high scores were seeded in the temporary browser profile so the run exercised core Canvas flow without opening the new-record sharing modal. No repository files or production data were changed. The temporary server and browser profile were removed after execution.

## Results

| Game | Route | Load | Start | Score progressed | Game over | Final score | JavaScript/console errors |
| --- | --- | --- | --- | --- | --- | ---: | --- |
| Ayo ke Kopdes | `/games/ayo-kopdes/index.html` | PASS | PASS | PASS | PASS | 59 | 0 |
| Kejar Koruptor | `/games/kejar-koruptor/index.html` | PASS | PASS | PASS | PASS | 139 | 0 |
| Kicau Mania | `/games/kicau-mania/index.html` | PASS | PASS | PASS | PASS | 1 | 0 |
| Mobil MBG | `/games/mobil-mbg/index.html` | PASS | PASS | PASS | PASS | 230 | 0 |
| Solitaire | `/games/solitaire/index.html` | PENDING | PENDING | PENDING | PENDING | — | — |

> **Note (Task #027, 2026-10-13):** Solitaire was added to the first-party roster after the 2026-09-23 run above. Its row is PENDING until the next manual smoke run; the repeatable checklist below now includes its steps. Automated coverage (E2E catalog count, unit tests, lint) passed at integration time.

### Resource log observation

Ayo ke Kopdes produced one browser resource-log entry for the temporary server's automatic `/favicon.ico` request returning 404. It was not a JavaScript exception or application console error. The other three games produced no resource-log entries. The game pages themselves rendered and completed their smoke flow.

## repeatable checklist

Use a fresh browser profile for each game when repeating this checklist.

- [x] Open `/games/ayo-kopdes/index.html` and wait for the loading screen to clear.
- [x] Start Ayo ke Kopdes with Space and confirm the game enters `playing` state.
- [x] Confirm the score increases from zero.
- [x] Let the runner play until the game-over screen is visible and confirm the final score is displayed.
- [x] Confirm no JavaScript exception or console error is emitted.
- [x] Open `/games/kejar-koruptor/index.html` and wait for the loading screen to clear.
- [x] Start Kejar Koruptor with Space and confirm the game enters `playing` state.
- [x] Confirm the score increases from zero.
- [x] Let the runner play until the game-over screen is visible and confirm the final score is displayed.
- [x] Confirm no JavaScript exception or console error is emitted.
- [x] Open `/games/kicau-mania/index.html` and wait for the loading screen to clear.
- [x] Start Kicau Mania with Space and confirm the game enters `playing` state.
- [x] Send repeated Space events while following the upcoming pipe gap until the score increases from zero.
- [x] Stop input and confirm the bird reaches the visible game-over screen and the final score is displayed.
- [x] Confirm no JavaScript exception or console error is emitted.
- [x] Open `/games/mobil-mbg/index.html` and wait for the loading screen to clear.
- [x] Start Mobil MBG with Space and confirm the game enters `playing` state.
- [x] Confirm the score increases from zero.
- [x] Let the runner play until the game-over screen is visible and confirm the final score is displayed.
- [x] Confirm no JavaScript exception or console error is emitted.
- [ ] Open `/games/solitaire/index.html` and wait for the board to render (7 tableau piles, stock + waste, 4 foundations).
- [ ] Confirm the game deals 52 cards with no JavaScript exception or console error.
- [ ] Draw from the stock, move a card to a tableau/foundation pile, and confirm the score and move counters update.
- [ ] Trigger a hint (H) and undo (Ctrl+Z) and confirm both work without errors.
- [ ] Confirm the Content Security Policy console shows zero violations (no inline style/script/font/connect requests).
- [ ] Play through to a win (or use Auto finish) and confirm the win modal, high-score persistence, and share prompt appear.
- [ ] Confirm no requests to cdn.tailwindcss.com, cdn.jsdelivr.net, fonts.googleapis.com, or builder.puter.com in the Network tab.

## Boundary

This checklist covers the five first-party Canvas games only. Catalog-to-player navigation, iframe integration, high-score sharing, and social-preview metadata are covered by Task #015 and were not exercised here.

## Infrastructure fixes applied alongside this task

The following gate-required fixes were applied to `src/index.js`, `eslint.config.js`, `vitest.config.js`, `.husky/`, and `.gitignore`:

- [x] HSTS header added to `SECURITY_HEADERS`
- [x] `unsafe-inline` removed from all CSP directives
- [x] Pre-commit hook restored (`.husky/pre-commit` runs lint + test + build; `.husky/` removed from `.gitignore`)
- [x] `@vitest/coverage-v8@4.1.11` installed and coverage configured in `vitest.config.js`
- [x] `fetchWithTimeout` + `AbortController` adds 5s timeout to upstream fetches
- [x] `fetchLimitedText` enforces 5MB response body limit
- [x] `structuredLog()` provides JSON-formatted structured logging
- [x] `x-request-id` correlation ID generated at entry via `crypto.randomUUID()`
- [x] Cache-based rate limiter limits to 100 requests/minute per IP
- [x] Optional `page`/`limit` pagination added to `/api/games`
- [x] `npm test` — 162 passed, 0 failed; lint clean; build passes; 0 vulnerabilities

---

## Task #015 — End-to-End Smoke Test: Catalog → Play → Record → Share

- **Execution date:** 2026-09-24
- **Scope:** The full player journey through the live `src/index.js` routes, driven against a real `wrangler dev` server and a real Chromium browser (Playwright, via `npm run test:e2e`).
- **Result:** PASS — 5/5 tests in `full-flow.test.js` (6/6 across the E2E suite including the emulator flow), zero console errors.

### What the suite exercises

`e2e/full-flow.test.js` (5 tests):

> **Catatan migrasi Task #045 (2026-12-23):** URL game kanonik berubah dari `/game?id={id}` menjadi `/game/{id}/` (trailing slash). Ekspektasi di bawah sudah diselaraskan; `/game?id={id}` yang valid kini 301 absolut ke `/game/{id}/`, sedangkan `/game?id={slug-palsu}` dan `/game` tanpa id adalah 404 nyata.

1. **Full player journey** — catalog card links directly to canonical `/game/{id}/` (no redirect hop) → SSR title/canonical/robots/OG/JSON-LD and visible SEO copy are present → Play Now → lazy iframe → deterministic new record via the game's classic-script globals → ViralShare modal (confetti + score) → score bridged to the PWA global high-score (`arcade-high-score-v1`) → Share button copies the canonical deep link → close. Asserts zero `console.error`/`pageerror` across every frame.
2. **Share/SEO surface** — `GET /share/local-kicau-mania` serves `og:title`/`og:image` carrying the real game name and thumb.
3. **Canonical game route** — `GET /game/local-kicau-mania/` returns 200 with exactly one canonical `https://gimboot.com/game/local-kicau-mania/` and visible SEO copy (JSON-LD `VideoGame` + `BreadcrumbList`, FAQ visible, “Similar Games” 6 links without self-link). `GET /game?id=local-kicau-mania` (maxRedirects: 0) returns 301 `https://gimboot.com/game/local-kicau-mania/`.
4. **Legacy redirect** — `GET /play/local-kicau-mania/kicau-mania?utm_source=e2e` (maxRedirects: 0) returns exactly one 301 to `/game/local-kicau-mania/`.
5. **Legacy shell hygiene** — `GET /game` (no id) is a real 404 with `X-Robots-Tag: noindex`; `GET /play` (no id) 301s to `/`; unknown slugs/ids are real 404s with `X-Robots-Tag: noindex`; `GET /game.html` (no id) 301s to `/`; `GET /game.html?id=local-kicau-mania` 301s straight to `/game/local-kicau-mania/` with the query dropped, and following it resolves to a single 200 page; retired `gm-88448` returns 410 with `noindex` and links to active games.

### Determinism strategy

- The external games feed is stubbed at the network layer (Playwright `context.route`), so the suite never depends on GameMonetize/GamePix availability. The stub IDs use the `gm-` prefix so `fetchGameCatalog`'s balanced split keeps them in the catalog (7 LOCAL_GAMES + 3 stubbed remote = 10 cards).
- The server is booted with `localProtocol: 'http'`, not HTTPS. wrangler dev serves a self-signed cert over HTTPS and every script fetch from the game iframe then trips a hard `console.error` ("An SSL certificate error occurred when fetching the script"). Over plain HTTP the journey is completely clean. The Worker's http→https 301 is gated on `isLoopbackHost()` so it still fires for real production traffic — the suite just doesn't exercise it here.
- The game is driven through its classic-script globals (`startPlaying()` / `state.score = 5` / `gameOver()`) rather than physics flapping, so the "new record" path is deterministic.

### Files

- `e2e/full-flow.test.js` — the suite.
- `vitest.e2e.config.js` — separate Vitest config; `npm test` / the pre-commit hook never run it.
- `src/index.js` — `isLoopbackHost()` added; the http→https 301 now skips loopback hosts.
- `src/index.test.js` — 6 unit tests for `isLoopbackHost`.
- `games/shared/ui-share.js` — share text targets the canonical `https://gimboot.com/game/{id}/` form (Task #045; sebelumnya `https://gimboot.com/game?id={id}`); inline `<style>` fallback removed (blocked by the strict CSP, only produced console errors).

---

## Task #045 — SEO & AI Search (AEO) — Manual Post-Deploy Checklist

- **Execution:** manual setelah deploy ke `https://gimboot.com` (belum dijalankan; otomatis tercakup smoke lokal 769 PASS / 0 FAIL).
- **Scope:** URL kanonik game, redirect legacy, 6 halaman kategori, `/llms.txt`, sitemap, 404 nyata, header keamanan/CSP, structured data, dan indexing GSC.
- **Guardrail uji:** jangan commit/push/deploy dari agent; jangan melonggarkan header keamanan/CSP; jangan tambah `sandbox` berisi `allow-scripts` + `allow-same-origin` pada iframe game/emulator (Task #044).

### 1. Homepage (`/`)
- [ ] `GET https://gimboot.com/` → 200, `Content-Type: text/html; charset=utf-8`.
- [ ] View Source: `<html lang="en">`, title `Gimboot — Play Free Online Games Without Install in Your Browser`, natural English meta description, tepat satu `<h1>` (`Gimboot — Free Online Games With No Install`), canonical `https://gimboot.com/`, `og:locale` `en_US`, `og:image` `/icon-512.png`, `og:title`/`og:description`/`og:url`, `twitter:card`.
- [ ] Blok “About Gimboot” terlihat (~150–200 kata), 6 link kategori (`game-indonesia`, `arcade`, `puzzle`, `kartu`, `balap`, `multiplayer`) dengan label Inggris (`Indonesian Games`, `Arcade`, `Puzzle`, `Card Games`, `Racing`, `Multiplayer`) ada di HTML SSR.
- [ ] Grid SSR ~50 kartu `<a href="/game/<slug>/">`; 7 `local-*` di urutan atas; thumbnail punya `width`/`height`; LCP image eager, sisanya `loading="lazy"` + `decoding="async"`; **0** atribut `style=` dan `onclick=`/`on*` di HTML SSR.
- [ ] JSON-LD valid: `WebSite` + `Organization`, `sameAs` kosong (tidak ada URL karangan), tidak ada `FAQPage`/`HowTo`.
- [ ] Dua request berurutan: nonce CSP di header `Content-Security-Policy` berbeda dan cocok dengan seluruh `<script nonce="...">` di body.

### 2. Redirect kanonik & 404 nyata
- [ ] `curl -sI "https://gimboot.com/game?id=<slug-valid>"` → 301 absolut satu hop ke `https://gimboot.com/game/<slug>/` (uji salah satu `local-*` dan satu `gp-*`/`gm-*` aktif).
- [ ] `curl -sI "https://gimboot.com/game/<slug-valid>"` (tanpa slash) → 301 ke `https://gimboot.com/game/<slug-valid>/`.
- [ ] `curl -sI "https://gimboot.com/kategori/arcade"` → 301 ke `https://gimboot.com/kategori/arcade/`.
- [ ] `curl -sI "https://gimboot.com/game?id=slug-palsu"` → **404** (bukan 301/302), body `lang="en"`, `X-Robots-Tag: noindex, follow`, tanpa canonical, header keamanan utuh.
- [ ] `GET /game/slug-palsu/` → 404 nyata; `GET /kategori/tidak-ada/` → 404 nyata; `GET /kategori/tanpa-iklan/` → 404; `/blog` dan `/pricing` → 404.
- [ ] `/game` dan `/game/` tanpa id → 404; `/play` tanpa id → 301 `/`; `/kategori` → 301 `/`.

### 3. Halaman game (`/game/<slug>/`)
- [ ] 200 untuk 7 game lokal (`local-kicau-mania`, `local-ayo-kopdes`, `local-kejar-koruptor`, `local-mobil-mbg`, `local-solitaire`, `local-moba`, `local-pawzle-maze`) dan sample game feed aktif.
- [ ] Meta title/description unik, canonical self absolut, OG/Twitter lengkap, `og:url` = canonical.
- [ ] JSON-LD `VideoGame` lengkap (name, description, genre, url, image, applicationCategory, operatingSystem, gamePlatform, inLanguage `en`, datePublished, isAccessibleForFree, publisher Organization, embedUrl allowlist) + `BreadcrumbList`; **tidak ada** `FAQPage`/`HowTo`.
- [ ] Breadcrumb `<ol>` semantik, answer-first 40–60 kata (lokal), deskripsi original 100–150+ kata (lokal) atau ringkasan 50–100 kata untuk 10 override GamePix (`gp-737HCH`, `gp-401685`, `gp-AON121`, `gp-7DO9L8`, `gp-6312AO`, `gp-O1H119`, `gp-A97NE0`, `gp-EE5DCF`, `gp-J8L81M`, `gp-T223SW`), tips, FAQ terlihat (4 item via `<dl>`).
- [ ] “Similar Games” tepat 6 tautan `/game/<slug>/` SSR, tanpa self-link, kategori sama diprioritaskan.
- [ ] Play Now tetap memuat iframe dengan benar (game lokal & embed), tanpa peringatan sandbox baru; tidak ada CSP violation di console.
- [ ] Game retired `gm-`/`gp-` → 410 `noindex, follow`; feed outage → 503 + `Retry-After`.

### 4. Halaman kategori (`/kategori/<slug>/`)
- [ ] 6 slug 200: meta unik, canonical self, OG lengkap, satu `<h1>`, answer-first 40–60 kata, intro editorial 300+ kata, grid SSR seluruh game kategori, navigasi silang ke kategori lain.
- [ ] `local-mobil-mbg` muncul di `arcade` dan `balap`; 7 game lokal di `game-indonesia`; `local-solitaire` di `kartu`; `local-moba` di `multiplayer`; `local-pawzle-maze` di `puzzle`.
- [ ] JSON-LD `CollectionPage` + `ItemList` + `BreadcrumbList` valid (Rich Results Test / validator.schema.org).

### 5. Discovery files & API
- [ ] `curl -sI https://gimboot.com/llms.txt` → 200, `Content-Type: text/plain; charset=utf-8`, security header standar + CSP non-script (`script-src 'none'`), CORP `cross-origin`; isi memuat ringkasan situs, link home, 6 kategori, 7 game lokal URL `/game/<slug>/`, link sitemap.
- [ ] `https://gimboot.com/sitemap.xml` → 200 XML well-formed, memuat root + 6 kategori + semua game aktif `/game/<slug>/`, **0** URL `?id=`, **0** `/play`, **0** ID retired; sample 20 loc semua 200.
- [ ] `GET /api/games` dan `GET /api/health` tanpa regresi: 200 JSON, `Access-Control-Allow-Origin: *`, `Cross-Origin-Resource-Policy: cross-origin`.

### 6. Header keamanan & CSP (semua respons)
- [ ] Periksa `/`, `/game/<slug>/`, `/kategori/arcade/`, `/llms.txt`, `/api/games`, `/api/health`, 301 redirect, 404 slug palsu, 410, 503 (jika bisa disimulasikan): semua membawa `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy: camera=(), microphone=(), geolocation=()`, `Cross-Origin-Opener-Policy: same-origin-allow-popups`, `X-Permitted-Cross-Domain-Policies: none`, CORP sesuai tipe (`same-origin` HTML, `cross-origin` `/api/games` + `/api/health` + `/llms.txt`).
- [ ] CSP HTML: nonce dinamis + `'strict-dynamic'`, `script-src-attr 'none'`, `style-src 'self'`, `style-src-elem 'self'`, `style-src-attr 'none'`, `object-src 'none'`, `base-uri 'self'`, `frame-ancestors 'self'`, `form-action 'self'`, `connect-src 'self'`, `upgrade-insecure-requests`, allowlist `img.gamemonetize.com`, `img.gamepix.com`, `html5.gamemonetize.co`, `play.gamepix.com`.
- [ ] Tidak ada COEP global (hanya `/emulator*`); HSTS edge tidak berubah; ACAO `*` `/api/games` + `/api/health` tetap.

### 7. Google Search Console / Rich Results (pasca-deploy, 2–4 minggu)
- [ ] Submit ulang `https://gimboot.com/sitemap.xml` di GSC & Bing Webmaster Tools; pastikan status "Success" dan jumlah URL bertambah (root + 6 kategori + game aktif).
- [ ] URL Inspection: `/`, satu `/kategori/<slug>/`, satu `/game/<slug>/` → "URL is on Google" / minta indexing; `/game?id=<slug-valid>` → dikenali sebagai redirect; `/game?id=slug-palsu` → 404.
- [ ] Rich Results Test / Schema Markup Validator: `VideoGame`, `BreadcrumbList`, `CollectionPage`, `ItemList`, `WebSite`, `Organization` tanpa error; pastikan tidak ada `FAQPage`/`HowTo` yang tidak disengaja.
- [ ] Pantau "Page indexing" 2–4 minggu: pastikan varian `?id=` lama teralihkan ke `/game/<slug>/` dan tidak muncul duplikat/soft-404 baru.
- [ ] Cek performa CWV (PageSpeed Insights) untuk `/` dan satu `/game/<slug>/`: LCP image eager + `width`/`height` mencegah CLS; tidak ada regresi signifikan.
