// ============================================================================
// Gimboot Worker — API, SEO/AEO SSR pages, security headers, and static assets.
//
// Fetches BOTH game catalogs server-side (GameMonetize + GamePix), normalizes
// each into one common shape, merges them, and caches the merged result at
// Cloudflare's edge. The frontend (js/catalog.js, js/player.js) only ever
// talks to this one endpoint and never has to know there are two upstream
// providers with two completely different response formats.
//
// - GameMonetize replies with RSS 2.0 / XML even when called with
//   `&format=json` — verified directly against the live feed. Parsed with a
//   small tailored parser below (no external XML library needed).
// - GamePix replies with real JSON (the JSON Feed spec, jsonfeed.org).
//
// Every other path falls through to the static asset handler (env.ASSETS),
// which is how index.html, game.html, css/js, and games/kicau-mania/ are
// served under the Worker-with-assets deployment model this repo now uses
// (see wrangler.toml — `npx wrangler deploy`, not `wrangler pages deploy`).
// ============================================================================

import {
  ALLOWED_EMBED_HOSTS,
  ALLOWED_IMAGE_HOSTS,
  SITE_NAME,
  SITE_ORIGIN,
  SITE_ROOT,
  decodeEntities,
  escapeHtmlAttr,
  escapeJsonLd,
  gameCanonicalPath,
  gameCanonicalUrl,
  isAllowedHttpsUrl,
  renderGamePage,
  safeImageUrl,
  slugify,
  AppendHtml,
  RemoveElement,
  SetAttribute,
  SetInnerContent,
  SetTextContent,
} from '../functions/game.js';
import {
  CATEGORY_BY_SLUG,
  CATEGORIES,
  gamesForCategory,
} from './data/seo-content.js';
import {
  HOME_TITLE,
  buildCategoryPageHtml,
  buildGameCardsHtml,
  buildHomeHeadExtra,
  buildLlmsTxt,
  categoryCanonicalPath,
  categoryCanonicalUrl,
  isValidGameSlug,
  selectHomeGames,
} from './seo-pages.js';

export {
  decodeEntities,
  escapeHtmlAttr,
  escapeJsonLd,
  gameCanonicalPath,
  gameCanonicalUrl,
  slugify,
};

const WORKER_VERSION = '1.0.6';

const GM_FEED_BASE = 'https://gamemonetize.com/feed.php';
const CATALOG_DEFAULT_NUM = 50;
const CATALOG_MAX_NUM = 200;

const GAMEPIX_FEED_BASE = 'https://feeds.gamepix.com/v2/json';
const GAMEPIX_DEFAULT_SID = '985I2';
const GAMEPIX_PAGINATION_OPTIONS = [12, 24, 48, 96];

const CACHE_TTL_SECONDS = 1800; // 30 menit
const CATALOG_CACHE_VERSION = 'balanced-v3';
// SITE_ORIGIN / SITE_ROOT are imported from functions/game.js. Canonical host
// is always the production custom domain — never the request host. Preview /
// workers.dev deployments must not compete with gimboot.com in search.
const ALLOWED_HTTP_METHODS = new Set(['GET', 'HEAD', 'OPTIONS']);
const MAX_BODY_BYTES = 5 * 1024 * 1024;
const RATE_LIMIT_MAX = 100;
const RATE_LIMIT_WINDOW_MS = 60_000;
const FEED_ID_RE = /^[A-Za-z0-9._-]{1,128}$/;

// Sensitive paths never served by this Worker, even if the asset store is
// misconfigured or a file is accidentally added later. Checked before rate
// limiting so probes always get a clean, cacheless 404.
const SENSITIVE_PATH_RE = new RegExp(
  [
    // Credentials / dotfiles / local tooling anywhere in the path.
    '(?:^|/)\\.env[^/]*(?:/|$)',
    '(?:^|/)\\.dev\\.vars[^/]*(?:/|$)',
    '(?:^|/)\\.git[^/]*(?:/|$)',
    '(?:^|/)\\.(?:assetsignore|claude|kilo|serena|wrangler|wrangler-dry-run|husky|vscode|freebuff)(?:/|$)',
    '(?:^|/)(?:secrets|coverage|node_modules)(?:/|$)',
    // Non-public auth/private routes.
    '^/(?:admin|login)(?:/|$)',
    // Internal source/build/config/docs that must never become assets.
    '^/(?:src|functions|e2e|loadtest|docs)(?:/|$)',
    '^/(?:wrangler\\.toml|package(?:-lock)?\\.json|eslint\\.config\\.js|vitest(?:\\.e2e)?\\.config\\.js|_headers|_redirects|README\\.md|changelog\\.md|knowledge\\.md|prd\\.md)(?:/|$)',
    // Backups, dumps, certs, archives, and test files.
    '\\.(?:bak|old|orig|swp|swo|sql|sqlite|db|dump|pem|key|p12|zip|tar|gz|tgz|7z|rar|log)(?:/|$)',
    '\\.test\\.js$',
  ].join('|'),
  'i'
);

/**
 * True for localhost addresses. Production hardening (upgrade-insecure-requests
 * in the CSP + the unconditional http→https 301) must NOT fire on loopback
 * hosts — wrangler dev binds to 127.0.0.1 and serves a self-signed cert, so
 * forcing HTTPS there would break local development and the E2E suite.
 */
export function isLoopbackHost(hostname) {
  if (!hostname) return false;
  const lower = hostname.toLowerCase();
  return (
    lower === 'localhost' ||
    lower === '127.0.0.1' ||
    lower === '::1' ||
    lower === '[::1]' ||
    lower === '0.0.0.0'
  );
}

// Minimal env-var validation helper — fails fast with a clear error if a
// required var is missing. Intended for the first real vars added later;
// currently serves as a scaffold that can be expanded without changing
// the rest of the worker code.
// eslint-disable-next-line no-unused-vars
function requireEnvVar(name, val) {
  if (!val) {
    throw new Error('Missing required environment variable: ' + name);
  }
}

function structuredLog(level, message, extra = {}) {
  const entry = { timestamp: new Date().toISOString(), level, message, ...extra };
  if (level === 'error') {
    console.error(JSON.stringify(entry));
  } else {
    console.warn(JSON.stringify(entry));
  }
}

async function fetchWithTimeout(url, options = {}, timeoutMs = 5000) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...options, signal: controller.signal });
  } finally {
    clearTimeout(timeout);
  }
}

async function fetchLimitedText(response, maxBytes = MAX_BODY_BYTES) {
  const rawText = await response.text();
  if (rawText.length > maxBytes) {
    throw new Error('Response body exceeds ' + maxBytes + ' bytes');
  }
  return rawText;
}

async function isRateLimited(ip) {
  try {
    const cache = caches.default;
    const key = new Request('https://rate-limit/internal/' + ip);
    const cached = await cache.match(key);
    const now = Date.now();
    let count = 1;
    let expires = now + RATE_LIMIT_WINDOW_MS;
    if (cached) {
      const data = await cached.json();
      if (now < data.expires) {
        count = data.count + 1;
        expires = data.expires;
      }
    }
    if (count > RATE_LIMIT_MAX) return true;
    const resp = new Response(JSON.stringify({ count, expires }), {
      headers: { 'Cache-Control': 'public, max-age=60' },
    });
    await cache.put(key, resp);
    return false;
  } catch {
    return false;
  }
}

// `_headers` is useful for static hosting, but Worker-with-assets deployments
// do not consistently apply it to every response. Enforce the same policy at
// the Worker boundary so HTML, JavaScript, API, and game routes all share it.
// HSTS remains the pre-existing Worker value; edge/dashboard config is not
// changed here (duplicate HSTS values are reported separately).
const SECURITY_HEADERS = {
  'Strict-Transport-Security': 'max-age=31536000; includeSubDomains; preload',
  'X-Content-Type-Options': 'nosniff',
  'X-Permitted-Cross-Domain-Policies': 'none',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  'Permissions-Policy': 'camera=(), microphone=(), geolocation=()',
};

// Game(s) we host ourselves. Mirrors js/config.js's LOCAL_GAMES exactly —
// duplicated here (rather than imported) because this Worker script and the
// browser-side ES modules don't share a build step to import from one
// source. Keep the two in sync if you add another first-party game.
const LOCAL_GAMES = [
  {
    id: 'local-kicau-mania',
    title: 'Kicau Mania',
    category: 'Arcade',
    description:
      'Kicau Mania adalah game arcade santai tentang menerbangkan burung kicau melewati rintangan bambu. Ketuk layar atau tekan Spasi untuk mengepak, jaga ketinggian, dan lewati celah bambu sebanyak mungkin untuk mencetak skor tinggi di browser. Cocok untuk sesi singkat di ponsel maupun desktop.',
    url: '/games/kicau-mania/index.html',
    thumb: '/games/kicau-mania/thumb.svg',
    width: 360,
    height: 640,
    source: 'No Ads',
  },
  {
    id: 'local-ayo-kopdes',
    title: 'Ayo ke Kopdes',
    category: 'Arcade',
    description:
      'Ayo ke Kopdes adalah endless runner bertema perjalanan ke minimarket desa. Lompati batu dan parit, waspadai gagak yang terbang lebih cepat setelah skor 60, lalu kumpulkan skor sebanyak mungkin dengan keyboard atau sentuhan layar. Game lokal ini mudah dipelajari dan cocok untuk semua usia.',
    url: '/games/ayo-kopdes/index.html',
    thumb: '/games/ayo-kopdes/thumb.svg',
    width: 960,
    height: 540,
    source: 'No Ads',
  },
  {
    id: 'local-mobil-mbg',
    title: 'Mobil MBG',
    category: 'Balap',
    description:
      'Mobil MBG adalah game menyetir santai bertema pengantaran makanan. Kemudikan van di tiga lajur, kumpulkan kotak makanan, hindari mobil dan genangan oli, lalu jaga tiga nyawa Anda selama mungkin dengan keyboard atau sentuhan layar. Kontrolnya sederhana dan langsung terasa di ponsel maupun desktop.',
    url: '/games/mobil-mbg/index.html',
    thumb: '/games/mobil-mbg/thumb.svg',
    width: 360,
    height: 640,
    source: 'No Ads',
  },
  {
    id: 'local-kejar-koruptor',
    title: 'Kejar Koruptor',
    category: 'Arcade',
    description:
      'Kejar Koruptor adalah endless runner pseudo-3D bertema kaburnya seorang koruptor dari kejaran KPK. Berpindah lajur, lompati polisi dan dokumen bukti, kumpulkan kantong uang, dan kejar skor tertinggi dengan keyboard atau sentuhan layar. Temponya cepat, tetapi kontrolnya tetap mudah dipahami pemain baru.',
    url: '/games/kejar-koruptor/index.html',
    thumb: '/games/kejar-koruptor/thumb.svg',
    width: 360,
    height: 640,
    source: 'No Ads',
  },
  {
    id: 'local-solitaire',
    title: 'Solitaire',
    category: 'Kartu',
    description:
      'Solitaire di Gimboot adalah permainan kartu Klondike klasik yang bisa dimainkan langsung di browser. Pilih Draw 1 atau Draw 3, seret kartu antar-tumpukan, gunakan hint atau undo, dan selesaikan permainan dengan skor serta waktu terbaik Anda. Tidak perlu akun atau instal, cukup buka halaman dan mulai menyusun kartu.',
    url: '/games/solitaire/index.html',
    thumb: '/games/solitaire/thumb.svg',
    width: 1024,
    height: 768,
    source: 'No Ads',
  },
  {
    id: 'local-moba',
    title: 'Moba DOTA',
    category: 'Multiplayer',
    description:
      'Moba DOTA adalah game MOBA 3D yang dimainkan langsung di browser. Pilih hero, bergerak dengan WASD dan mouse, gunakan kemampuan unik, hancurkan menara, lindungi inti, dan kumpulkan emas untuk memenangkan pertempuran. Grafis tiga dimensi dan pertarungan bergelombang membuatnya terasa berbeda dari game arcade biasa.',
    url: '/games/moba/index.html',
    thumb: '/games/moba/thumb.svg',
    width: 1280,
    height: 720,
    source: 'No Ads',
  },
  {
    id: 'local-pawzle-maze',
    title: 'Pawzle Maze',
    category: 'Puzzle',
    description:
      'Pawzle Maze adalah game labirin santai di mana Miko si kucing mencari ikan di jalur tunggal. Mainkan lima tingkat kesulitan dari 7 × 7 hingga 34 × 34 dengan tombol panah, WASD, sentuhan, atau geser layar, lalu simpan waktu terbaik. Setiap tingkat membuat susunan labirin baru yang menantang ketelitian.',
    url: '/games/pawzle-maze/index.html?embed=1&parentOrigin=https%3A%2F%2Fgimboot.com',
    thumb: '/games/pawzle-maze/thumb.svg',
    width: 960,
    height: 720,
    source: 'No Ads',
  },
];

// Maps a first-party game shell folder (/games/<slug>) to the public SEO
// landing page that should be indexed instead of the raw iframe document.
// Derived from LOCAL_GAMES so the two can never drift apart.
const LOCAL_GAME_CANONICALS = Object.fromEntries(
  LOCAL_GAMES.map((game) => {
    const folder = new URL(game.url, SITE_ORIGIN).pathname.replace(/\/index\.html$/i, '');
    return [folder, gameCanonicalPath(game)];
  }),
);

export default {
  async fetch(request, env, ctx) {
    const requestId = crypto.randomUUID();
    const url = new URL(request.url);
    const clientIp = request.headers.get('CF-Connecting-IP') || 'unknown';

    // Reject sensitive paths before rate limiting and asset lookup. The body
    // is a fixed string (no path echo, no metadata) and must never be cached.
    if (isSensitivePath(url.pathname)) {
      return withSecurityHeaders(
        new Response(request.method === 'HEAD' ? null : 'Not Found', {
          status: 404,
          headers: {
            'Content-Type': 'text/plain; charset=utf-8',
            'Cache-Control': 'no-store',
          },
        }),
        requestId,
        url.hostname,
        url.pathname,
      );
    }

    if (await isRateLimited(clientIp)) {
      return withSecurityHeaders(
        new Response(JSON.stringify({ error: 'Rate limit exceeded' }), {
          status: 429,
          headers: { 'Content-Type': 'application/json', 'x-request-id': requestId },
        }),
        requestId,
        url.hostname,
        url.pathname,
      );
    }

    let response;
    let canonicalUrl = '';

    if (!ALLOWED_HTTP_METHODS.has(request.method)) {
      response = new Response('Method Not Allowed', {
        status: 405,
        headers: { Allow: 'GET, HEAD, OPTIONS' },
      });
    } else if (request.method === 'OPTIONS') {
      response = new Response(null, {
        status: 204,
        headers: { Allow: 'GET, HEAD, OPTIONS' },
      });
    } else if (/^\/index\.html?$/i.test(url.pathname)) {
      // /index.html and /index.htm are duplicates of the root document.
      // Tracking/query params are irrelevant on the root page, so drop them.
      response = redirectSingleHop(url, '/', false);
    } else if (url.protocol === 'http:' && !isLoopbackHost(url.hostname)) {
      const httpsUrl = new URL(url);
      httpsUrl.protocol = 'https:';
      response = Response.redirect(httpsUrl.toString(), 301);
    } else if (url.pathname === '/') {
      // Homepage is server-rendered: the catalog grid, categories, about
      // block, and structured data are present in the first HTML response.
      response = await handleHomeRoute(request, url, env, ctx);
      canonicalUrl = SITE_ROOT;
    } else if (/^\/game\.html(\/.*)?$/i.test(url.pathname)) {
      // Legacy shell (including trailing/wildcard paths): exactly one 301 hop
      // to the canonical /game/{id}/ URL (query string dropped).
      response = await handleLegacyGameHtmlRoute(request, url, env, ctx);
    } else if (url.pathname === '/game' || url.pathname.startsWith('/game/')) {
      // Canonical game page is /game/{slug}/. Legacy /game?id={slug} is only
      // redirected after verifying the slug exists in the catalog; empty or
      // unknown slugs are real 404s instead of redirecting to a dead URL.
      response = await handleGameRoute(request, url, env, ctx);
    } else if (url.pathname === '/kategori' || url.pathname.startsWith('/kategori/')) {
      response = await handleCategoryRoute(request, url, env, ctx);
    } else if (url.pathname === '/llms.txt') {
      response = handleLlmsTxt(request);
    } else if (url.pathname === '/api/health') {
      response = handleApiHealth();
    } else if (url.pathname === '/api/games') {
      response = await handleApiGames(url, env, ctx, requestId);
    } else if (url.pathname === '/api/search') {
      response = await handleApiSearch(url, env, ctx, requestId);
    } else if (url.pathname.startsWith('/share/')) {
      response = await handleShareRoute(request, url, env, ctx, requestId);
    } else if (url.pathname.startsWith('/play/')) {
      response = await handlePlayRoute(request, url, env, ctx, requestId);
    } else if (url.pathname === '/play' || url.pathname === '/play/') {
      // /play without a game id has no canonical destination. Send it back to
      // the catalog in one hop instead of serving a soft-404 or the generic
      // shell (GSC "duplicate without user-selected canonical").
      response = redirectSingleHop(url, '/', false);
    } else if (/^\/404(?:\.html)?$/i.test(url.pathname)) {
      // The error document itself is not a public page. Cloudflare can serve
      // /404.html at /404 with a 200, so make both spellings a real 404 and
      // never let a canonical be injected into them.
      response = await notFoundResponse(request, env);
    } else if (url.pathname === '/sitemap.xml') {
      response = await handleSitemap(url, env, ctx, requestId);
    } else {
      response = await env.ASSETS.fetch(request);

      // Unknown extensionless paths must be a real, branded 404 — never a
      // 200 shell. Asset requests (missing .js/.css/images) keep the asset
      // server's bare 404 so callers still see the correct content type.
      if (response.status === 404 && wantsHtml(request, url)) {
        response = await notFoundResponse(request, env);
      } else if (response.status === 200 && isHtmlResponse(response)) {
        canonicalUrl = canonicalUrlForStaticPage(url);
      }
    }

    return withSecurityHeaders(response, requestId, url.hostname, url.pathname, canonicalUrl);
  },
};

// ----------------------------------------------------------------------------
// GET /api/health — Lightweight liveness check.
//
// Returns immediately with no external I/O (no upstream fetch, no cache
// lookup) so the response is always <100ms regardless of feed availability.
// Suitable for uptime monitors and the Phase 7 load-test smoke probe.
//
// Response shape:
//   { status: "ok", version: "<semver>", timestamp: "<ISO 8601>" }
//
// Note on "uptime": Cloudflare Workers are per-request — there is no
// persistent process whose start time could be measured. `timestamp` (the
// current request time) is the closest meaningful equivalent for an edge
// deployment and avoids surfacing a misleading 0 or near-0 value.
// ----------------------------------------------------------------------------
function handleApiHealth() {
  return jsonResponse(
    {
      status: 'ok',
      version: WORKER_VERSION,
      timestamp: new Date().toISOString(),
    },
    200,
    0, // no-cache: health checks must reflect current state, not a stale snapshot
  );
}

function withSecurityHeaders(response, requestId = '', hostname = '', pathname = '', canonicalUrl = '') {
  const headers = new Headers(response.headers);
  const isHtml = isHtmlResponse(response);
  const isEmulator = isEmulatorPath(pathname);
  const nonce = isHtml ? createNonce() : null;
  let body = response.body;

  if (nonce) {
    let rewriter = new HTMLRewriter().on('script', new SetAttribute('nonce', nonce));

    // Server-rendered canonical for static HTML. Remove any hand-written
    // canonical first so a page can never emit two conflicting tags.
    if (canonicalUrl) {
      rewriter = rewriter
        .on('link[rel="canonical"]', new RemoveElement())
        .on('head', new AppendHtml(`<link rel="canonical" href="${escapeHtmlAttr(canonicalUrl)}">`));
    }

    body = rewriter.transform(response).body;
    headers.delete('Content-Length');
    headers.delete('Content-Encoding');
    headers.delete('ETag');
  }

  headers.set('Content-Security-Policy', buildContentSecurityPolicy(nonce, hostname, pathname));

  // Frames: default DENY everywhere; first-party game shells and the
  // same-origin emulator runtime need SAMEORIGIN so their parent pages can
  // iframe them. `frame-ancestors 'self'` stays in the CSP.
  headers.set(
    'X-Frame-Options',
    isHtml && isFrameableSameOriginPath(pathname) ? 'SAMEORIGIN' : 'DENY'
  );

  headers.delete('Cross-Origin-Opener-Policy');
  headers.delete('Cross-Origin-Embedder-Policy');
  if (isHtml) {
    // Internal HTML documents are same-origin resources. All non-HTML
    // responses (public assets + JSON API) are explicitly cross-origin so
    // CORP is never a global same-origin policy and the `*`-CORS API keeps
    // working from other origins.
    headers.set('Cross-Origin-Resource-Policy', 'same-origin');
    headers.set(
      'Cross-Origin-Opener-Policy',
      isEmulator ? 'same-origin' : 'same-origin-allow-popups'
    );
  } else {
    headers.set('Cross-Origin-Resource-Policy', 'cross-origin');
  }

  // Task #024: cross-origin isolate /emulator/* so SharedArrayBuffer is
  // exposed and thread-required cores (PPSSPP, DOSBox Pure) can boot.
  // Scoped strictly to emulator paths — the catalog / play / game pages
  // stay non-isolated, so third-party game iframes are unaffected.
  if (isEmulator) {
    headers.set('Cross-Origin-Opener-Policy', 'same-origin');
    headers.set('Cross-Origin-Embedder-Policy', 'require-corp');
  }
  if (requestId) {
    headers.set('x-request-id', requestId);
  }
  for (const [name, value] of Object.entries(SECURITY_HEADERS)) {
    headers.set(name, value);
  }

  return new Response(body, {
    status: response.status,
    statusText: response.statusText,
    headers,
  });
}

function isHtmlResponse(response) {
  return (response.headers.get('content-type') || '').toLowerCase().includes('text/html');
}

/** True for `/emulator`, `/emulator/`, and everything below it. */
function isEmulatorPath(pathname) {
  const path = String(pathname || '');
  return path === '/emulator' || path.startsWith('/emulator/');
}

/** Documents that first-party pages are allowed to frame same-origin. */
function isFrameableSameOriginPath(pathname) {
  const path = String(pathname || '');
  return path.startsWith('/games/') || /^\/emulator\/runtime(?:\.html)?\/?$/i.test(path);
}

/** True for paths that must always answer 404 without touching assets. */
export function isSensitivePath(pathname) {
  const raw = String(pathname || '');
  if (!raw) return false;
  const candidates = new Set([raw]);
  try {
    candidates.add(decodeURIComponent(raw));
  } catch {
    // Malformed percent-encoding: test the raw path only.
  }
  for (const candidate of candidates) {
    if (SENSITIVE_PATH_RE.test(candidate)) return true;
    // Collapse repeated slashes and resolve dot segments so `//admin` or
    // `/foo/../.env` cannot reach a sensitive probe target.
    try {
      const normalized = new URL(
        candidate.replace(/^\/+/, '/'),
        'https://sensitive.invalid'
      ).pathname;
      if (SENSITIVE_PATH_RE.test(normalized)) return true;
    } catch {
      // Ignore malformed candidates; the raw check above already ran.
    }
  }
  return false;
}

/**
 * True when a 404 should be rendered as an HTML page rather than returned as
 * a bare asset miss. Browser navigations declare text/html; extensionless
 * paths are also treated as pages. A request for `/missing.js` keeps the
 * asset server's plain 404 so script loaders and monitors still get a
 * non-HTML body.
 */
function wantsHtml(request, url) {
  const accept = (request.headers.get('accept') || '').toLowerCase();
  const destination = (request.headers.get('sec-fetch-dest') || '').toLowerCase();
  if (accept.includes('text/html') || destination === 'document' || destination === 'iframe') {
    return true;
  }
  const lastSegment = url.pathname.split('/').pop() || '';
  return !/\.[a-z0-9]{2,8}$/i.test(lastSegment);
}

function createNonce() {
  const bytes = new Uint8Array(16);
  crypto.getRandomValues(bytes);
  let binary = '';
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary);
}

function buildContentSecurityPolicy(nonce, hostname = '', pathname = '') {
  const isEmulator = isEmulatorPath(pathname);

  // EmulatorJS's runtime uses eval() for dynamic code (game-specific logic).
  // 'unsafe-eval' is added to script-src only on /emulator/* paths.
  const scriptSource = nonce
    ? `'nonce-${nonce}' 'strict-dynamic' 'wasm-unsafe-eval'${isEmulator ? " 'unsafe-eval'" : ''}`
    : "'none'";
  const scriptElementSource = nonce ? `'nonce-${nonce}' 'strict-dynamic'` : "'none'";

  // upgrade-insecure-requests rewrites same-origin http:// URLs (including
  // iframe src) to https:// in the browser. On loopback (wrangler dev /
  // the E2E suite) the Worker serves plain HTTP, so the directive would
  // upgrade the /emulator iframe src to https://127.0.0.1:PORT — which the
  // browser then blocks as a frame-src 'self' violation. Skip it on loopback,
  // mirroring the loopback-gated http→https 301 below.
  const upgradeDirective = isLoopbackHost(hostname) ? '' : ' upgrade-insecure-requests';

  // EmulatorJS applies inline styles programmatically (element.style.x),
  // creates blob: workers, and fetches a version-check from the CDN.
  // The /emulator/* path gets a relaxed CSP; all other paths keep the
  // strict policy.
  const styleSrcAttr = isEmulator ? "'unsafe-inline'" : "'none'";
  const workerSrc = isEmulator ? "'self' blob:" : "'self'";
  const connectSrc = isEmulator
    ? "'self' blob: https://cdn.emulatorjs.org"
    : "'self'";

  // Exact active hosts only — no scheme/suffix wildcards.
  const imageSources = ["'self'", 'data:', ...ALLOWED_IMAGE_HOSTS.map((host) => `https://${host}`)].join(' ');
  const frameSources = ["'self'", ...ALLOWED_EMBED_HOSTS.map((host) => `https://${host}`)].join(' ');

  return `default-src 'self'; script-src ${scriptSource}; script-src-elem ${scriptElementSource}; script-src-attr 'none'; style-src 'self'; style-src-elem 'self'; style-src-attr ${styleSrcAttr}; worker-src ${workerSrc}; font-src 'self' data:; img-src ${imageSources}; connect-src ${connectSrc}; frame-src ${frameSources}; object-src 'none'; base-uri 'self'; frame-ancestors 'self'; form-action 'self';${upgradeDirective}`;
}

/**
 * Fetches + merges both catalogs (GameMonetize + GamePix), cached at the
 * edge under one shared key so /api/games and /game/{id}/ never issue
 * redundant upstream requests for the same `num`. Returns the raw array —
 * callers decide how to present it (JSON response vs. HTML meta lookup).
 */
export async function getCombinedGames(num, env, ctx) {
  const cache = caches.default;
  const cacheKey = new Request(`https://cache.internal/api/games-${CATALOG_CACHE_VERSION}?num=${num}`, { method: 'GET' });
  const cached = await cache.match(cacheKey);
  if (cached) {
    return { games: await cached.clone().json(), response: cached };
  }

  // Each source is fetched independently — if one feed is down or errors,
  // the other's games still make it to the player instead of the whole
  // catalog going blank.
  // `num` is the total catalog window. Each source supplies half so the
  // browser receives a balanced catalog instead of a GameMonetize-first list.
  const sourceCount = Math.min(CATALOG_MAX_NUM, Math.ceil(num / 2));
  const [gmResult, gpResult] = await Promise.allSettled([
    fetchGameMonetize(sourceCount),
    fetchGamePix(env, sourceCount),
  ]);

  const gmGames = gmResult.status === 'fulfilled' ? gmResult.value : [];
  const gpGames = gpResult.status === 'fulfilled' ? gpResult.value : [];

  if (gmResult.status === 'rejected') {
    structuredLog('error', 'GameMonetize feed failed', { reason: String(gmResult.reason) });
  }
  if (gpResult.status === 'rejected') {
    structuredLog('error', 'GamePix feed failed', { reason: String(gpResult.reason) });
  }

  const combined = [...gmGames, ...gpGames];

  if (combined.length === 0) {
    return { games: null, error: { gameMonetize: gmResult.status, gamePix: gpResult.status } };
  }

  const response = jsonResponse(combined, 200, CACHE_TTL_SECONDS);
  if (ctx && typeof ctx.waitUntil === 'function') {
    ctx.waitUntil(cache.put(cacheKey, response.clone()));
  }
  return { games: combined, response };
}

/** Handles GET /api/games — returns merged catalog from all sources. */
export async function handleApiGames(url, env, ctx, _requestId = '') {
  const num = clampNum(url.searchParams.get('num'), CATALOG_DEFAULT_NUM, CATALOG_MAX_NUM);
  const { games, response, error } = await getCombinedGames(num, env, ctx);

  if (!games) {
    return jsonResponse({ error: 'Both game feeds failed', ...error }, 502);
  }
  const hasPagination = url.searchParams.has('page');
  if (hasPagination) {
    const page = Math.max(1, parseInt(url.searchParams.get('page')) || 1);
    const limit = clampNum(url.searchParams.get('limit') || num, 1, CATALOG_MAX_NUM);
    const start = (page - 1) * limit;
    const paged = games.slice(start, start + limit);
    return jsonResponse({ games: paged, pagination: { page, limit, total: games.length } }, 200, CACHE_TTL_SECONDS);
  }
  return response;
}

// ----------------------------------------------------------------------------
// /api/search?q={query} — Hybrid search fallback proxy.
//
// Queries the publisher feed for games matching the query string. Used by
// the frontend when a local in-memory search returns zero matches.
// ----------------------------------------------------------------------------

/** Handles GET /api/search?q={query} — filters the merged catalog by query. */
export async function handleApiSearch(url, env, ctx) {
  const q = (url.searchParams.get('q') || '').trim();
  if (!q) {
    return jsonResponse({ error: 'Missing required query param "q"' }, 400);
  }

  // Edge cache keyed by query so repeated identical searches hit the cache.
  const cache = caches.default;
  const cacheKey = new Request(`https://cache.internal/api/search?q=${encodeURIComponent(q)}`, { method: 'GET' });
  const cached = await cache.match(cacheKey);
  if (cached) return cached;

  try {
    const num = clampNum(url.searchParams.get('num'), CATALOG_DEFAULT_NUM, CATALOG_MAX_NUM);
    const { games } = await getCombinedGames(num, env, ctx);
    const lowerQuery = q.toLowerCase();

    const matches = (games || []).filter((g) =>
      `${g.title} ${g.category}`.toLowerCase().includes(lowerQuery)
    );

    if (matches.length === 0) {
      return jsonResponse([]);
    }

    const response = jsonResponse(matches, 200, 600);
    if (ctx && typeof ctx.waitUntil === 'function') {
      ctx.waitUntil(cache.put(cacheKey, response.clone()));
    }
    return response;
  } catch (error) {
    structuredLog('error', 'Search API failed', { error: String(error) });
    return jsonResponse({ error: 'Search failed' }, 502);
  }
}

// ----------------------------------------------------------------------------
// /share/{gameId} — Stateless Open Graph injection for social media bots.
//
// Completely stateless (no KV). Fetches the game catalog, finds the game by
// ID, and returns raw HTML with OG/Twitter meta tags. Human users are
// redirected to the canonical /game/{gameId}/ URL.
// ----------------------------------------------------------------------------

export async function handleShareRoute(request, url, env, ctx) {
  const segments = url.pathname.split('/').filter(Boolean); // ['share', '<id>']
  let gameId = null;
  try {
    gameId = segments[1] ? decodeURIComponent(segments[1]) : null;
  } catch {
    gameId = null;
  }
  if (!gameId) return Response.redirect(new URL('/', url), 302);

  try {
    const num = CATALOG_MAX_NUM * 2;
    const { games } = await getCombinedGames(num, env, ctx);
    const allGames = [...LOCAL_GAMES, ...(games || [])];
    const game = allGames.find((g) => String(g.id) === gameId);

    if (!game) {
      return Response.redirect(new URL('/', url), 302);
    }

    const targetUrl = gameCanonicalUrl(game, SITE_ORIGIN);

    const imageUrl = safeImageUrl(game.thumb, SITE_ORIGIN);
    const description = `Mainkan ${game.title} gratis di ${SITE_NAME}. Game ${game.category || 'HTML5'} tanpa install yang langsung bisa dimainkan di browser.`;

    const html = `<!DOCTYPE html>
<html lang="id">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Main ${escapeHtmlAttr(game.title)} Gratis di ${SITE_NAME}</title>
  <meta name="robots" content="noindex, follow">

  <!-- Open Graph / Facebook / Threads -->
  <meta property="og:type" content="website">
  <meta property="og:site_name" content="${escapeHtmlAttr(SITE_NAME)}">
  <meta property="og:locale" content="id_ID">
  <meta property="og:url" content="${escapeHtmlAttr(targetUrl)}">
  <meta property="og:title" content="Main ${escapeHtmlAttr(game.title)} Gratis di ${escapeHtmlAttr(SITE_NAME)}">
  <meta property="og:description" content="${escapeHtmlAttr(description)}">
  <meta property="og:image" content="${escapeHtmlAttr(imageUrl)}">

  <!-- Twitter / X -->
  <meta name="twitter:card" content="summary_large_image">
  <meta name="twitter:title" content="${escapeHtmlAttr(game.title)}">
  <meta name="twitter:description" content="${escapeHtmlAttr(description)}">
  <meta name="twitter:image" content="${escapeHtmlAttr(imageUrl)}">

  <!-- Redirect for human users (bots typically stop processing here) -->
  <meta http-equiv="refresh" content="0; url=${escapeHtmlAttr(targetUrl)}">
</head>
<body>
  <p>Memuat game... <a href="${escapeHtmlAttr(targetUrl)}">Klik di sini</a> jika tidak dialihkan otomatis.</p>
</body>
</html>`;

    return new Response(html, {
      headers: {
        'Content-Type': 'text/html;charset=UTF-8',
        'Cache-Control': 'public, max-age=86400',
        // /share/{id} is a social-card endpoint with a meta refresh, not a
        // search landing page. Keep it out of the index and pass authority to
        // the canonical /game/{id}/ URL it points at.
        'X-Robots-Tag': 'noindex, follow',
      },
    });
  } catch (error) {
    console.error('Error fetching game data:', error);
    return Response.redirect(new URL('/', url), 302);
  }
}

/** Parses a raw numeric query-param, clamps it to [1, max], or returns fallback. */
export function clampNum(rawNum, fallback, max) {
  const n = parseInt(rawNum, 10);
  if (!Number.isFinite(n) || n <= 0) return fallback;
  return Math.min(n, max);
}

// ----------------------------------------------------------------------------
// Programmatic SEO: /game?id={id}
//
// The `id` query parameter is the only value read. The id is resolved against
// LOCAL_GAMES first, then the live merged catalog, and the game.html asset is
// fetched as-is and transformed in place with Cloudflare's native
// HTMLRewriter (a streaming parser, not fragile string splicing) to set a
// per-game <title>, meta description, canonical, Open Graph/Twitter tags,
// JSON-LD, visible body copy, and links to related games before it ever
// reaches the browser or a crawler — so each of these thousands of URLs is a
// genuinely distinct, indexable page from one shared codebase.
//
// Exactly one URL spelling is allowed through to the renderer. Everything
// else (extra params, `?id=` plus tracking junk, `/game/`) is a single 301 to
// /game?id={id}. This is what removes the duplicate/redirect patterns in GSC.
// ----------------------------------------------------------------------------

/** Single-hop redirect: HTTPS + pathname/query normalization in one 301. */
export function redirectSingleHop(url, pathname, preserveSearch = true) {
  const canonical = new URL(url);
  canonical.protocol = 'https:';
  const [path, destinationSearch = ''] = String(pathname).split('?');
  canonical.pathname = path;
  if (!preserveSearch) {
    canonical.search = destinationSearch ? `?${destinationSearch}` : '';
  }
  canonical.hash = '';
  return Response.redirect(canonical.toString(), 301);
}

/**
 * Canonical redirect anchored on the production custom domain. Public SEO
 * routes (games and categories) must never emit a Location header that
 * varies with a preview host or a loopback dev server.
 */
export function canonicalRedirect(pathname) {
  return Response.redirect(`${SITE_ORIGIN}${pathname}`, 301);
}

// ----------------------------------------------------------------------------
// Homepage — SSR catalog grid + JSON-LD (WebSite, Organization)
// ----------------------------------------------------------------------------

export async function handleHomeRoute(request, _url, env, ctx) {
  const assetResponse = await env.ASSETS.fetch(
    new Request('https://assets.local/', request)
  );
  if (!assetResponse.ok || !isHtmlResponse(assetResponse)) {
    return serviceUnavailableResponse(request);
  }

  let feedGames = [];
  try {
    const { games } = await getCombinedGames(CATALOG_DEFAULT_NUM, env, ctx);
    if (Array.isArray(games)) feedGames = games;
  } catch (error) {
    structuredLog('error', 'Homepage catalog fetch failed', { reason: String(error) });
  }

  const homeGames = selectHomeGames(feedGames, LOCAL_GAMES);
  const gridHtml = buildGameCardsHtml(homeGames, {
    origin: SITE_ORIGIN,
    showSource: true,
  });
  const headExtra = buildHomeHeadExtra(SITE_ORIGIN);

  return new HTMLRewriter()
    .on('html', new SetAttribute('lang', 'id'))
    .on('link[rel="canonical"]', new RemoveElement())
    .on('meta[name="description"]', new RemoveElement())
    .on('meta[name="robots"]', new RemoveElement())
    .on('meta[property^="og:"]', new RemoveElement())
    .on('meta[name^="twitter:"]', new RemoveElement())
    .on('script[type="application/ld+json"]', new RemoveElement())
    .on('title', new SetTextContent(HOME_TITLE))
    .on('head', new AppendHtml(headExtra))
    .on('#game-grid', new SetInnerContent(gridHtml))
    .on('#game-count', new SetTextContent(String(homeGames.length)))
    .transform(assetResponse);
}

// ----------------------------------------------------------------------------
// Categories — /kategori/<slug>/ landing pages
// ----------------------------------------------------------------------------

export async function handleCategoryRoute(request, url, env, ctx) {
  const path = url.pathname;
  if (path === '/kategori' || path === '/kategori/') {
    return redirectSingleHop(url, '/', false);
  }

  const match = /^\/kategori\/([^/]+?)(\/?)$/.exec(path);
  if (!match) return notFoundResponse(request, env);

  let slug;
  try {
    slug = decodeURIComponent(match[1]);
  } catch {
    return notFoundResponse(request, env);
  }
  if (!slug || slug.includes('/') || !CATEGORY_BY_SLUG[slug]) {
    return notFoundResponse(request, env);
  }

  const hasTrailingSlash = match[2] === '/';
  if (!hasTrailingSlash) {
    return canonicalRedirect(categoryCanonicalPath(slug));
  }
  if (url.search) {
    return canonicalRedirect(categoryCanonicalPath(slug));
  }

  let feedGames = [];
  try {
    const { games } = await getCombinedGames(CATALOG_MAX_NUM * 2, env, ctx);
    if (Array.isArray(games)) feedGames = games;
  } catch (error) {
    structuredLog('error', 'Category catalog fetch failed', { reason: String(error) });
  }

  const allGames = [...LOCAL_GAMES, ...feedGames];
  const categoryGames = gamesForCategory(slug, allGames);
  const html = buildCategoryPageHtml(CATEGORY_BY_SLUG[slug], categoryGames, {
    origin: SITE_ORIGIN,
  });

  return new Response(request.method === 'HEAD' ? null : html, {
    status: 200,
    headers: {
      'Content-Type': 'text/html; charset=utf-8',
      'Cache-Control': `public, max-age=${CACHE_TTL_SECONDS}`,
    },
  });
}

// ----------------------------------------------------------------------------
// /llms.txt — concise Markdown discovery file for AI answer engines
// ----------------------------------------------------------------------------

export function handleLlmsTxt(request = null) {
  const body = buildLlmsTxt(LOCAL_GAMES, SITE_ORIGIN);
  return new Response(request && request.method === 'HEAD' ? null : body, {
    status: 200,
    headers: {
      'Content-Type': 'text/plain; charset=utf-8',
      'Cache-Control': `public, max-age=${CACHE_TTL_SECONDS}`,
    },
  });
}

/**
 * Canonical for static HTML assets that are not handled by /game or /share.
 * Kept in sync with the server-side canonical injection in withSecurityHeaders.
 * Legacy /game and /game.html return '' — those URLs are either the canonical
 * server-rendered page or a single-hop 301, never an indexable raw shell.
 */
export function canonicalUrlForStaticPage(url) {
  const path = url.pathname || '/';

  if (path === '/' || /^\/index\.html?$/i.test(path)) return SITE_ROOT;

  if (/^\/game(?:\.html)?(?:\/.*)?$/i.test(path)) return '';

  const directoryKey = path.replace(/\/index\.html?$/i, '').replace(/\/+$/, '');
  if (LOCAL_GAME_CANONICALS[directoryKey]) {
    return SITE_ORIGIN + LOCAL_GAME_CANONICALS[directoryKey];
  }

  if (/\/index\.html?$/i.test(path)) {
    // Directory-style URL: keep the trailing slash so relative assets and
    // Cloudflare's auto-trailing-slash routing both stay correct.
    return SITE_ORIGIN + path.replace(/index\.html?$/i, '');
  }

  const noSlash = path.replace(/\/+$/, '') || '/';
  if (/^\/games\/[^/]+$/i.test(noSlash) || noSlash === '/emulator') {
    return `${SITE_ORIGIN}${noSlash}/`;
  }

  return `${SITE_ORIGIN}${noSlash.replace(/\.html?$/i, '')}`;
}

/**
 * Legacy game shell route. /game.html and /game.html/* never render HTML:
 * they 301 straight to /game/{id}/ in a single hop. A shell with no id has
 * no canonical destination, so it goes back to the catalog.
 */
export async function handleLegacyGameHtmlRoute(request, url, _env, _ctx) {
  const gameId = (url.searchParams.get('id') || '').trim();
  if (!gameId) return redirectSingleHop(url, '/', false);
  if (!isValidGameSlug(gameId)) return notFoundResponse(request, _env);
  return canonicalRedirect(gameCanonicalPath(gameId));
}

/**
 * Canonical game route: /game/{slug}/.
 *
 * `/game?id={slug}` is the legacy spelling. It only redirects to the new
 * canonical URL after the slug is found in the catalog, so a missing id or an
 * unknown slug is a real 404 (never a redirect to a dead URL). The slug is
 * the catalog id (`local-*`, `gm-*`, `gp-*`).
 */
export async function handleGameRoute(request, url, env, ctx) {
  const path = url.pathname;

  if (path === '/game' || path === '/game/') {
    const rawId = (url.searchParams.get('id') || '').trim();
    if (!rawId || !isValidGameSlug(rawId)) {
      return notFoundResponse(request, env);
    }
    const resolution = await resolveGameById(rawId, env, ctx);
    if (resolution.status === 'unavailable') return serviceUnavailableResponse(request);
    if (!resolution.game) return notFoundResponse(request, env);
    return canonicalRedirect(gameCanonicalPath(rawId));
  }

  const match = /^\/game\/([^/]+?)(\/?)$/.exec(path);
  if (!match) return notFoundResponse(request, env);

  let gameId;
  try {
    gameId = decodeURIComponent(match[1]);
  } catch {
    return notFoundResponse(request, env);
  }
  if (!gameId || !isValidGameSlug(gameId)) {
    return notFoundResponse(request, env);
  }

  const hasTrailingSlash = match[2] === '/';
  if (!hasTrailingSlash || url.search) {
    return canonicalRedirect(gameCanonicalPath(gameId));
  }

  const resolution = await resolveGameById(gameId, env, ctx);
  if (resolution.status === 'unavailable') return serviceUnavailableResponse(request);

  if (!resolution.game) {
    if (isRetiredThirdPartyId(gameId)) {
      return goneResponse(request, gameId, selectPopularGames(resolution.games));
    }
    return notFoundResponse(request, env);
  }

  // Cloudflare Workers Assets' default html_handling canonicalizes
  // /game.html to /game with a 307. Fetch the canonical shell path directly so
  // HTMLRewriter receives actual HTML instead of a redirect.
  //
  // IMPORTANT: `_redirects` is also applied to env.ASSETS.fetch(). Do NOT add
  // `/game` or `/game.html` rules there — an internal 301 would make this
  // fetch non-OK and every game page would return 503. The redirects live in
  // this Worker, which runs first for public requests.
  const assetResponse = await env.ASSETS.fetch(new Request('https://assets.local/game', request));
  if (!assetResponse.ok || !isHtmlResponse(assetResponse)) {
    return serviceUnavailableResponse(request);
  }

  return renderGamePage(assetResponse, resolution.game, {
    origin: SITE_ORIGIN,
    siteName: SITE_NAME,
    relatedGames: selectRelatedGames(resolution.game, resolution.games),
  });
}

/**
 * Legacy /play/{id}/{slug} route. `/play` was the old canonical form; it now
 * exists only as a single-hop 301 source. The slug (if any) is ignored — the
 * id alone identifies the game, matching the canonical /game/{id}/ form.
 */
export function handlePlayRoute(_request, url, _env) {
  const segments = url.pathname.split('/').filter(Boolean); // ['play', '<id>', ...]
  let gameId;
  try {
    gameId = segments[1] ? decodeURIComponent(segments[1]) : null;
  } catch {
    gameId = null;
  }
  if (!gameId) return redirectSingleHop(url, '/', false);
  if (!isValidGameSlug(gameId)) return notFoundResponse(_request, _env);
  return canonicalRedirect(gameCanonicalPath(gameId));
}

/** True for GameMonetize/GamePix ids that are absent from the live feed. */
export function isRetiredThirdPartyId(gameId) {
  return /^(gm|gp)-/i.test(String(gameId || '').trim());
}

/**
 * Picks related games for the SSR body copy. Same-category games come first
 * and fill the full 4–6 link block whenever the catalog has enough of them;
 * other active games only top up the list when a category is sparse. That
 * keeps every canonical game page linked into its own category cluster (the
 * internal-link signal Google uses to distinguish near-duplicate pages)
 * without ever leaving a page with zero links. LOCAL_GAMES is always included
 * so a first-party game page still has internal links when both feeds are
 * down.
 */
export function selectRelatedGames(game, catalog = []) {
  const RELATED_MIN = 4;
  const RELATED_MAX = 6;
  const currentId = String(game?.id ?? '');
  const currentCategory = String(game?.category ?? '').trim().toLowerCase();
  const seen = new Set([currentId]);
  const sameCategory = [];
  const rest = [];

  for (const candidate of [...(catalog || []), ...LOCAL_GAMES]) {
    const id = String(candidate?.id ?? '');
    if (!id || !candidate.title || seen.has(id)) continue;
    seen.add(id);
    const category = String(candidate.category ?? '').trim().toLowerCase();
    if (currentCategory && category === currentCategory) {
      sameCategory.push(candidate);
    } else {
      rest.push(candidate);
    }
  }

  const picks = sameCategory.slice(0, RELATED_MAX);
  if (picks.length < RELATED_MIN) {
    picks.push(...rest.slice(0, RELATED_MAX - picks.length));
  }
  return picks;
}

/** Picks a handful of guaranteed-active games for error pages. */
export function selectPopularGames(catalog = []) {
  const seen = new Set();
  const picks = [];
  for (const candidate of [...LOCAL_GAMES, ...(catalog || [])]) {
    const id = String(candidate?.id ?? '');
    if (!id || !candidate.title || seen.has(id)) continue;
    seen.add(id);
    picks.push(candidate);
    if (picks.length >= 6) break;
  }
  return picks;
}

/** Resolves a game id against first-party games, then the merged catalog. */
export async function resolveGameById(gameId, env, ctx) {
  if (!gameId) return { game: null, status: 'missing' };

  const localGame = LOCAL_GAMES.find((game) => String(game.id) === gameId);
  if (localGame) return { game: localGame, status: 'ok' };

  try {
    const { games } = await getCombinedGames(CATALOG_MAX_NUM * 2, env, ctx);
    if (!games) return { game: null, status: 'unavailable' };

    const game = games.find((item) => String(item.id) === gameId);
    return { game: game || null, status: game ? 'ok' : 'notfound', games };
  } catch (error) {
    structuredLog('error', 'Game catalog lookup failed', { reason: String(error) });
    return { game: null, status: 'unavailable' };
  }
}

const FALLBACK_404_HTML = `<!DOCTYPE html>
<html lang="id">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>Game Tidak Ditemukan — Gimboot</title>
<meta name="robots" content="noindex, follow">
<link rel="stylesheet" href="/css/style.css">
</head>
<body>
<header class="site-header">
  <div class="header-inner">
    <a href="/" class="brand-lockup"><span class="brand-text"><span class="wordmark">GIMBOOT</span><span class="tagline">Tanpa Install, Langsung Main, Seru!</span></span></a>
  </div>
</header>
<main>
  <div class="status-block">
    <p class="status-title">Game tidak ditemukan</p>
    <p class="status-subtitle">Game yang Anda cari tidak ada di katalog atau sudah tidak tersedia.</p>
    <a class="btn btn--primary" href="/">Kembali ke Katalog</a>
  </div>
</main>
<footer class="site-footer"><p>Gimboot — main game online gratis tanpa install.</p></footer>
</body>
</html>`;

/**
 * Branded 404 with a hard 404 status and noindex. Prefers the static
 * /404.html asset when available, so Cloudflare's not_found_handling and this
 * route share the same page. Never gets a canonical tag injected.
 */
export async function notFoundResponse(request, env) {
  let assetResponse = null;
  try {
    if (env && env.ASSETS && typeof env.ASSETS.fetch === 'function') {
      // Fetch the extensionless path: html_handling ("auto-trailing-slash")
      // serves 404.html there, whereas /404.html itself can answer with a 307.
      const asset = await env.ASSETS.fetch(
        new Request('https://assets.local/404', {
          method: 'GET',
          headers: { Accept: 'text/html' },
        })
      );
      if (asset.ok && isHtmlResponse(asset)) {
        const text = await asset.text();
        if (text.trim()) assetResponse = new Response(text, { headers: asset.headers });
      }
    }
  } catch {
    // fall back to the inline 404 page
  }

  const response = assetResponse || new Response(FALLBACK_404_HTML, {
    headers: { 'Content-Type': 'text/html; charset=utf-8' },
  });

  // Guarantee the Indonesian document language even if an older 404 asset is
  // deployed, and never let a canonical tag leak onto an error document.
  const transformed = new HTMLRewriter()
    .on('html', new SetAttribute('lang', 'id'))
    .on('link[rel="canonical"]', new RemoveElement())
    .transform(response);

  return new Response(request.method === 'HEAD' ? null : transformed.body, {
    status: 404,
    headers: {
      'Content-Type': 'text/html; charset=utf-8',
      'Cache-Control': 'no-store',
      'X-Robots-Tag': 'noindex, follow',
    },
  });
}

/**
 * 410 Gone for a third-party game id that is no longer in the live feed.
 * The page is deliberately noindex/follow: Google drops the URL quickly while
 * still following the links to active games. It always lists real, resolvable
 * game links so a visitor (or crawler) is never left on a dead end.
 */
export async function goneResponse(request, gameId, popularGames = []) {
  const links = (popularGames || [])
    .filter((game) => game && game.id && game.title)
    .map(
      (game) =>
        `<li><a href="${escapeHtmlAttr(gameCanonicalPath(game))}">${escapeHtmlAttr(game.title)}</a></li>`
    );

  const gamesHtml = links.length
    ? `<ul class="game-seo__related-links">${links.join('')}</ul>`
    : '<p><a href="/">Lihat semua game gratis di Gimboot</a>.</p>';

  const html = `<!DOCTYPE html>
<html lang="id">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>Game Tidak Lagi Tersedia — Gimboot</title>
<meta name="robots" content="noindex, follow">
<link rel="stylesheet" href="/css/style.css">
</head>
<body>
<header class="site-header">
  <div class="header-inner">
    <a href="/" class="brand-lockup"><span class="brand-text"><span class="wordmark">GIMBOOT</span><span class="tagline">Tanpa Install, Langsung Main, Seru!</span></span></a>
  </div>
</header>
<main>
  <div class="status-block">
    <p class="status-title">Game ini sudah tidak tersedia</p>
    <p class="status-subtitle">Game <strong>${escapeHtmlAttr(gameId)}</strong> sudah dihapus dari katalog penyedia dan tidak bisa dimainkan lagi.</p>
    <a class="btn btn--primary" href="/">Kembali ke Katalog</a>
  </div>
  <section class="game-info game-seo" aria-labelledby="gone-games-title">
    <h2 id="gone-games-title">Game Populer Lainnya</h2>
    ${gamesHtml}
  </section>
</main>
<footer class="site-footer"><p>Gimboot — main game online gratis tanpa install.</p></footer>
</body>
</html>`;

  return new Response(request.method === 'HEAD' ? null : html, {
    status: 410,
    headers: {
      'Content-Type': 'text/html; charset=utf-8',
      'Cache-Control': 'public, max-age=3600',
      'X-Robots-Tag': 'noindex, follow',
    },
  });
}

/**
 * 503 for the case where the upstream catalog cannot be reached and the id is
 * not a first-party game. Returning 503 instead of 404 tells Google the URL
 * is temporarily unverifiable, so a feed outage can never deindex a valid
 * game page.
 */
export function serviceUnavailableResponse(request) {
  const html = `<!DOCTYPE html>
<html lang="id">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>Sementara Tidak Tersedia — Gimboot</title>
<link rel="stylesheet" href="/css/style.css">
</head>
<body>
<header class="site-header"><div class="header-inner"><a href="/" class="brand-lockup"><span class="brand-text"><span class="wordmark">GIMBOOT</span><span class="tagline">Tanpa Install, Langsung Main, Seru!</span></span></a></div></header>
<main><div class="status-block"><p class="status-title">Katalog sedang dimuat ulang</p><p class="status-subtitle">Coba muat ulang halaman ini beberapa saat lagi.</p><a class="btn btn--primary" href="/">Kembali ke Katalog</a></div></main>
<footer class="site-footer"><p>Gimboot — main game online gratis tanpa install.</p></footer>
</body>
</html>`;

  return new Response(request.method === 'HEAD' ? null : html, {
    status: 503,
    headers: {
      'Content-Type': 'text/html; charset=utf-8',
      'Cache-Control': 'no-store',
      'Retry-After': '3600',
    },
  });
}

// ----------------------------------------------------------------------------
// Sitemap — lets search engines discover every canonical game URL without
// needing to first crawl the catalog grid's client-rendered links.
// ----------------------------------------------------------------------------

async function handleSitemap(_url, env, ctx) {
  // Use the same catalog window as resolveGameById (CATALOG_MAX_NUM * 2) so
  // every URL emitted here is guaranteed to resolve to a 200 game page even
  // if the upstream feed ordering shifts between cache generations. A game
  // outside this window is simply not listed — the sitemap is a canonical
  // discovery aid, not a complete inventory.
  const { games } = await getCombinedGames(CATALOG_MAX_NUM * 2, env, ctx);
  const allGames = [...LOCAL_GAMES, ...(games || [])];
  // Feed ids that actually resolved in this catalog window. A retired
  // gm-/gp- id is never in `games`, so it can never be emitted as a loc that
  // would answer 410. Keeping the explicit check documents the contract and
  // prevents a future change to `allGames` from silently listing dead games.
  const activeFeedIds = new Set(
    (games || []).map((game) => String(game?.id ?? '').trim())
  );

  // Always emit the production custom-domain origin, regardless of the
  // incoming request host/protocol. This keeps workers.dev previews from
  // leaking into the production sitemap. Every game entry is the canonical
  // /game/{id}/ form — never /play/{id}/{slug}, never a .html URL, never the
  // legacy ?id= query string.
  const categoryEntries = CATEGORIES.map((category) => {
    const loc = categoryCanonicalUrl(category.slug, SITE_ORIGIN);
    return `<url><loc>${escapeHtmlAttr(loc)}</loc><changefreq>weekly</changefreq><priority>0.9</priority></url>`;
  });

  const seenIds = new Set();
  const gameEntries = allGames
    .filter((game) => {
      const id = String(game?.id ?? '').trim();
      if (!id || !game.title || !String(game.url ?? '').trim()) return false;
      if (isRetiredThirdPartyId(id) && !activeFeedIds.has(id)) return false;
      if (seenIds.has(id)) return false;
      seenIds.add(id);
      return true;
    })
    .map((game) => {
      const loc = gameCanonicalUrl(game, SITE_ORIGIN);
      return `<url><loc>${escapeHtmlAttr(loc)}</loc><changefreq>weekly</changefreq><priority>0.8</priority></url>`;
    });

  const urlEntries = [
    `<url><loc>${escapeHtmlAttr(SITE_ROOT)}</loc><changefreq>daily</changefreq><priority>1.0</priority></url>`,
    ...categoryEntries,
    ...gameEntries,
  ];

  const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urlEntries.join('\n')}\n</urlset>`;

  return new Response(xml, {
    headers: {
      'Content-Type': 'application/xml; charset=utf-8',
      'Cache-Control': `public, max-age=${CACHE_TTL_SECONDS}`,
    },
  });
}

// ----------------------------------------------------------------------------
// Feed URL validation
// ----------------------------------------------------------------------------

/** Extracts only non-sensitive scheme/host fields for warning logs. */
function urlLogInfo(rawUrl) {
  const raw = typeof rawUrl === 'string' ? rawUrl.trim() : '';
  if (!raw) return { scheme: '', host: '' };
  try {
    const parsed = new URL(raw);
    return {
      scheme: parsed.protocol.toLowerCase(),
      host: parsed.hostname.toLowerCase(),
    };
  } catch {
    const schemeMatch = /^([a-zA-Z][a-zA-Z0-9+.-]*):/.exec(raw);
    return {
      scheme: schemeMatch ? `${schemeMatch[1].toLowerCase()}:` : '',
      host: '',
    };
  }
}

function warnRejectedFeedUrl(source, kind, rawUrl, id) {
  const info = urlLogInfo(rawUrl);
  structuredLog('warn', `Rejected ${source} feed ${kind} URL outside allowlist`, {
    source,
    kind,
    id: String(id ?? '').slice(0, 64),
    scheme: info.scheme,
    host: info.host,
  });
}

/**
 * Validates an optional thumbnail URL. A bad thumbnail must never ship to
 * the client; the game itself stays playable with the default icon.
 */
function sanitizeFeedThumb(rawThumb, source, id) {
  const thumb = typeof rawThumb === 'string' ? rawThumb.trim() : '';
  if (!thumb) return '';
  if (isAllowedHttpsUrl(thumb, ALLOWED_IMAGE_HOSTS)) return thumb;
  warnRejectedFeedUrl(source, 'thumbnail', thumb, id);
  return '';
}

// ----------------------------------------------------------------------------
// GameMonetize
// ----------------------------------------------------------------------------

async function fetchGameMonetize(num) {
  const feedUrl = `${GM_FEED_BASE}?format=json&num=${num}`;
  const upstream = await fetchWithTimeout(feedUrl, {
    headers: { Accept: 'application/xml,text/xml,*/*' },
  });

  if (!upstream.ok) {
    throw new Error(`GameMonetize feed responded with ${upstream.status}`);
  }

  const rawText = await fetchLimitedText(upstream);
  const games = parseGameMonetizeFeed(rawText);
  if (games.length === 0) {
    throw new Error('GameMonetize feed produced zero items');
  }
  return games;
}

/** Parses the GameMonetize RSS/XML feed into a normalized game array. */
export function parseGameMonetizeFeed(xml) {
  const items = [];
  const itemRe = /<item>([\s\S]*?)<\/item>/g;
  let match;

  while ((match = itemRe.exec(xml)) !== null) {
    const block = match[1];
    const tag = (name) => {
      const re = new RegExp(`<${name}>([\\s\\S]*?)<\\/${name}>`);
      const m = re.exec(block);
      return m ? decodeEntities(m[1].trim()) : '';
    };

    const width = parseInt(tag('width'), 10) || null;
    const height = parseInt(tag('height'), 10) || null;
    const id = tag('id').trim();
    const title = tag('title');
    const url = tag('url').trim();
    if (!id || !title || !url) continue;

    if (!FEED_ID_RE.test(id)) {
      structuredLog('warn', 'Rejected GameMonetize feed item with invalid id', {
        source: 'GameMonetize',
        id: id.slice(0, 64),
      });
      continue;
    }
    if (!isAllowedHttpsUrl(url, ALLOWED_EMBED_HOSTS)) {
      warnRejectedFeedUrl('GameMonetize', 'embed', url, `gm-${id}`);
      continue;
    }

    items.push({
      id: `gm-${id}`,
      title,
      category: tag('category') || 'Arcade',
      description: tag('description') || tag('instructions') || '',
      url,
      thumb: sanitizeFeedThumb(tag('thumb'), 'GameMonetize', `gm-${id}`),
      width,
      height,
    });
  }

  return items;
}

// ----------------------------------------------------------------------------
// GamePix
// ----------------------------------------------------------------------------

async function fetchGamePix(env, count) {
  // Exactly the URL pattern confirmed from your GamePix dashboard — no
  // extra query params guessed on top of it. An earlier version of this
  // file added `&order=quality`, inferred from the dashboard's "Games
  // Order By" label rather than confirmed documentation; removed since it
  // was never actually verified and could cause the request to be rejected.
  const requestedCount = Math.max(1, Math.floor(Number(count) || 1));
  const pagination = GAMEPIX_PAGINATION_OPTIONS.find((size) => size >= requestedCount) || 96;
  const pageCount = Math.ceil(requestedCount / pagination);
  const feedSid = String(env.GAMEPIX_SID || GAMEPIX_DEFAULT_SID).trim();
  const pages = await Promise.all(
    Array.from({ length: pageCount }, (_, index) => fetchGamePixPage(feedSid, pagination, index + 1))
  );

  const games = pages
    .flatMap((items) => items)
    .filter((item) => item && item.id != null && item.title && item.url)
    .map((item) => {
      const rawId = String(item.id).trim();
      const gameId = `gp-${rawId}`;
      if (!FEED_ID_RE.test(rawId)) {
        structuredLog('warn', 'Rejected GamePix feed item with invalid id', {
          source: 'GamePix',
          id: rawId.slice(0, 64),
        });
        return null;
      }
      if (!isAllowedHttpsUrl(item.url, ALLOWED_EMBED_HOSTS)) {
        warnRejectedFeedUrl('GamePix', 'embed', item.url, gameId);
        return null;
      }
      const rawCategory = typeof item.category === 'string' ? item.category.trim() : '';
      const rawThumb = item.banner_image || item.image || '';
      const description =
        item.description || item.short_description || item.instructions || '';
      return {
        id: gameId,
        title: String(item.title),
        category: rawCategory ? capitalize(rawCategory) : 'Arcade',
        description: String(description),
        url: String(item.url).trim(),
        thumb: sanitizeFeedThumb(rawThumb, 'GamePix', gameId),
        width: item.width || null,
        height: item.height || null,
      };
    })
    .filter(Boolean)
    .filter((game, index, list) => list.findIndex((item) => item.id === game.id) === index)
    .slice(0, requestedCount);

  if (games.length === 0) {
    throw new Error('GamePix feed produced zero usable items');
  }
  return games;
}

async function fetchGamePixPage(feedSid, pagination, page) {
  const feedUrl = `${GAMEPIX_FEED_BASE}?sid=${encodeURIComponent(feedSid)}&pagination=${pagination}&page=${page}`;
  const upstream = await fetchWithTimeout(feedUrl, {
    headers: {
      Accept: 'application/json',
      'User-Agent': 'Mozilla/5.0 (compatible; GimbootPortal/1.0)',
    },
  });

  if (!upstream.ok) {
    const _bodySnippet = await fetchLimitedText(upstream).catch(() => '');
    structuredLog('error', 'GamePix feed non-OK response', { status: upstream.status });
    throw new Error(`GamePix feed responded with ${upstream.status}`);
  }

  const rawText = await fetchLimitedText(upstream);
  let data;
  try {
    data = JSON.parse(rawText);
  } catch {
    structuredLog('error', 'GamePix feed returned non-JSON body');
    throw new Error('GamePix feed response was not valid JSON');
  }

  if (!data || !Array.isArray(data.items)) {
    structuredLog('error', 'GamePix feed JSON missing items array');
    throw new Error('GamePix feed response missing an items array');
  }

  return data.items;
}

function capitalize(str) {
  if (!str) return '';
  return str.charAt(0).toUpperCase() + str.slice(1);
}

// ----------------------------------------------------------------------------
// Shared response helper
// ----------------------------------------------------------------------------

function jsonResponse(payload, status = 200, cacheSeconds = 0) {
  const headers = {
    'Content-Type': 'application/json; charset=utf-8',
    'Access-Control-Allow-Origin': '*',
    'Cross-Origin-Resource-Policy': 'cross-origin',
  };
  if (cacheSeconds > 0) {
    headers['Cache-Control'] = `public, max-age=${cacheSeconds}`;
  }
  return new Response(JSON.stringify(payload), { status, headers });
}
