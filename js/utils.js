// ============================================================================
// Shared, dependency-free helpers used across catalog.js and player.js.
// ============================================================================

/**
 * Escapes a string for safe insertion into innerHTML. Every piece of text
 * that comes from the GameMonetize feed (title, category, tags) MUST pass
 * through this before it touches the DOM — the feed is third-party content
 * and is treated as untrusted input, not as trusted markup.
 */
export function escapeHtml(str) {
  if (str == null) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

/** Debounces a function so it only runs after `wait` ms of silence. */
export function debounce(fn, wait = 250) {
  let timer;
  return (...args) => {
    clearTimeout(timer);
    timer = setTimeout(() => fn(...args), wait);
  };
}

/** Turns a game title into a URL-friendly slug, e.g. "Moto X3M!" -> "moto-x3m". */
export function slugify(text) {
  return String(text ?? '')
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60) || 'game';
}

/**
 * Builds the one canonical game URL: /game?id={id}.
 *
 * The id is the only lookup key the Worker reads. There is no slug, no
 * `.html` suffix, and no metadata in the query string — that keeps every
 * share/canonical link on exactly one indexable URL form and avoids the
 * redirect/duplicate patterns reported in Search Console.
 */
export function buildPlayUrl(game) {
  return `/game?id=${encodeURIComponent(game.id ?? '')}`;
}

/**
 * True for a same-origin path under games/ (our own locally-hosted games,
 * e.g. /games/kicau-mania/index.html), with or without a leading slash.
 * Rejects protocol-relative ("//host/..."), control/backslash tricks, and
 * anything with a scheme ("https:", "javascript:", "data:" etc.) before
 * treating a string as a safe local path — such a path can never resolve to
 * a different origin, so it can't be used to frame an arbitrary external
 * site the way an absolute URL could.
 */
export function isLocalGamePath(rawUrl) {
  if (typeof rawUrl !== 'string') return false;
  const raw = rawUrl.trim();
  if (!raw || raw.startsWith('//')) return false;
  for (let i = 0; i < raw.length; i += 1) {
    const code = raw.charCodeAt(i);
    if (code <= 0x1f || code === 0x7f || code === 0x5c) return false;
  }
  if (/^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(raw)) return false;
  try {
    const parsed = new URL(raw, 'https://local.invalid');
    if (parsed.origin !== 'https://local.invalid') return false;
    // Only the pathname is used for asset lookup; an encoded query string
    // (e.g. Pawzle Maze's parentOrigin) is harmless and must not reject the
    // URL. Encoded traversal/separators in the pathname are still refused.
    if (/%2e|%2f|%5c/i.test(parsed.pathname)) return false;
    return parsed.pathname.startsWith('/games/');
  } catch {
    return false;
  }
}

/**
 * Exact https host match with no credentials or non-default port. Unlike a
 * suffix match, this can never accept `evil.example.com` for `example.com`.
 */
export function isAllowedHttpsUrl(rawUrl, allowedHosts = []) {
  if (typeof rawUrl !== 'string') return false;
  const raw = rawUrl.trim();
  if (!raw || raw.startsWith('//')) return false;
  try {
    const parsed = new URL(raw);
    if (parsed.protocol !== 'https:') return false;
    if (parsed.username || parsed.password || parsed.port) return false;
    const host = parsed.hostname.toLowerCase();
    return allowedHosts.some((allowed) => String(allowed).toLowerCase() === host);
  } catch {
    return false;
  }
}

/**
 * Confirms an embed URL is safe to assign to an <iframe src>: either one of
 * our own local games (same-origin, always allowed) or an absolute https URL
 * whose hostname exactly matches the allowed list.
 */
export function isAllowedEmbedUrl(rawUrl, allowedHosts = []) {
  if (isLocalGamePath(rawUrl)) return true;
  return isAllowedHttpsUrl(rawUrl, allowedHosts);
}

/** Confirms a thumbnail URL is either a local /games/ path or an allowed host. */
export function isAllowedImageUrl(rawUrl, allowedHosts = []) {
  if (isLocalGamePath(rawUrl)) return true;
  return isAllowedHttpsUrl(rawUrl, allowedHosts);
}

/**
 * Returns a thumbnail URL that is safe to assign to <img src>. Feed data is
 * untrusted, so invalid/missing values fall back to the local site icon.
 */
export function safeImageUrl(rawUrl, allowedHosts = [], fallback = '/icon-512.png') {
  const raw = typeof rawUrl === 'string' ? rawUrl.trim() : '';
  if (raw && isAllowedImageUrl(raw, allowedHosts)) return raw;
  return fallback;
}

/** Reads the cached game list from sessionStorage, if present and valid. */
export function readSessionGames(key) {
  try {
    const raw = sessionStorage.getItem(key);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

/** Writes the game list to sessionStorage so the player page can reuse it. */
export function writeSessionGames(key, games) {
  try {
    sessionStorage.setItem(key, JSON.stringify(games));
  } catch {
    // Storage can fail (quota, private browsing) — non-fatal. player.js
    // simply falls back to re-fetching from the API in that case.
  }
}

/**
 * Fetches the merged catalog from the API (GameMonetize + GamePix, combined
 * server-side) and prepends any locally-hosted games. Used by both
 * catalog.js and player.js so there's exactly one place that knows how to
 * read the API response defensively and exactly one place local games get
 * added — the two can never drift out of sync with each other.
 */
export async function fetchGameCatalog(endpoint, num, localGames = []) {
  const res = await fetch(`${endpoint}?num=${num}`);
  if (!res.ok) throw new Error(`API responded with ${res.status}`);

  const contentType = (res.headers.get('content-type') || '').toLowerCase();
  let games;

  if (contentType.includes('application/json')) {
    games = await res.json();
  } else {
    // Server returned something other than JSON (likely an HTML error page).
    const body = await res.text();
    try {
      games = JSON.parse(body);
    } catch {
      console.error('Non-JSON response from games API:', {
        status: res.status,
        contentType,
        bodySnippet: body.slice(0, 200),
      });
      throw new Error(`Expected JSON but received ${contentType || 'unknown'} (status ${res.status})`);
    }
  }

  if (!Array.isArray(games)) throw new Error('Catalog response was not an array');

  const requestedCount = Number(num);
  if (!Number.isFinite(requestedCount) || requestedCount <= 0) {
    return shuffleGames([...localGames, ...games]);
  }

  // Keep every requested window balanced: local games are kept separately,
  // then the remote catalog is split by source before the final order is
  // randomized. The source order remains cumulative for Load More requests.
  const local = localGames.slice(0, requestedCount);
  const remoteCount = Math.max(0, requestedCount - local.length);
  const gameMonetize = games.filter((game) => String(game.id).startsWith('gm-'));
  const gamePix = games.filter((game) => String(game.id).startsWith('gp-'));
  const other = games.filter(
    (game) => !String(game.id).startsWith('gm-') && !String(game.id).startsWith('gp-')
  );
  const gameMonetizeCount = Math.ceil(remoteCount / 2);
  const gamePixCount = Math.floor(remoteCount / 2);
  const selected = [
    ...local,
    ...gameMonetize.slice(0, gameMonetizeCount),
    ...gamePix.slice(0, gamePixCount),
    ...other.slice(0, Math.max(0, remoteCount - gameMonetizeCount - gamePixCount)),
  ];

  return shuffleGames(selected).slice(0, requestedCount);
}

function shuffleGames(games) {
  const shuffled = [...games];
  for (let index = shuffled.length - 1; index > 0; index -= 1) {
    const swapIndex = Math.floor(Math.random() * (index + 1));
    [shuffled[index], shuffled[swapIndex]] = [shuffled[swapIndex], shuffled[index]];
  }
  return shuffled;
}
