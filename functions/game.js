// ============================================================================
// functions/game.js — Server-side SEO renderer for the canonical game page.
//
// DEPLOYMENT NOTE
// ---------------
// This repository is deployed as a Cloudflare Worker with static assets
// (`wrangler.toml` -> `main = "./src/index.js"`), not as Cloudflare Pages
// Functions. `functions/` is listed in `.assetsignore`, so this module is
// bundled into the Worker by `src/index.js` and is never served as a static
// file. Route interception lives in `src/index.js`; this module owns every
// HTMLRewriter transformation so the edge-rendering logic stays in the file
// the SEO task asked for and still runs in production.
//
// CANONICAL URL CONTRACT
// ----------------------
// There is exactly ONE canonical game URL form:
//
//     https://gimboot.com/game/{id}/
//
// The catalog id is used as the slug (local-*, gm-*, gp-*). No `.html`, no
// query-string metadata, no extra parameters. `/game?id={id}`,
// `/game.html?id={id}`, `/play/{id}/*`, and `/game/{id}` are single-hop 301s
// to the trailing-slash canonical form. Keeping one URL shape keeps internal
// links, canonical tags, JSON-LD, sitemap entries, and share links identical.
// ============================================================================

import {
  CATEGORY_BY_SLUG,
  getGameSeoContent,
} from '../src/data/seo-content.js';

export const SITE_NAME = 'Gimboot';
export const SITE_ORIGIN = 'https://gimboot.com';
export const SITE_ROOT = `${SITE_ORIGIN}/`;

const META_DESCRIPTION_MAX = 158;
const BODY_DESCRIPTION_MAX = 1600;
const OVERVIEW_WORD_MAX = 110;
const RELATED_GAMES_LIMIT = 6;

// Active hosts verified against the live GameMonetize/GamePix feeds. Keep in
// sync with js/config.js. Exact hosts only — no suffix/wildcard matching.
export const ALLOWED_EMBED_HOSTS = ['html5.gamemonetize.co', 'play.gamepix.com'];
export const ALLOWED_IMAGE_HOSTS = ['img.gamemonetize.com', 'img.gamepix.com'];

/**
 * Category-specific copy used by the SSR renderer. Each profile supplies the
 * "about" angle, control summary, tips, and feature bullets for one broad
 * genre. This is what keeps /game/{id}/ pages from looking like the same
 * template with only the title swapped — the main duplicate-content signal
 * reported by Google Search Console.
 */
const CATEGORY_PROFILES = [
  {
    match: /(racing|driving|balap|mobil|truck|motor|speed)/i,
    focus:
      'Fokus permainannya ada pada kecepatan, pengambilan tikungan, dan pengelolaan waktu saat melewati lintasan.',
    controls:
      'gunakan tombol panah atau WASD untuk mengemudi, mengerem, dan menikung',
    tip:
      'Mulai dengan kecepatan yang nyaman, hafalkan tikungan, lalu tingkatkan kecepatan setelah menguasai lintasan.',
    features: [
      'Lintasan balap dengan tantangan kecepatan dan rintangan.',
      'Kontrol kendaraan yang responsif di keyboard maupun layar sentuh.',
      'Pilihan kendaraan atau lintasan yang menambah variasi permainan.',
    ],
  },
  {
    match: /(puzzle|teka|maze|labirin|logic|logika)/i,
    focus:
      'Inti permainannya adalah mengamati pola, menguji logika, dan menemukan langkah yang tepat untuk menyelesaikan setiap teka-teki.',
    controls:
      'klik atau ketuk objek untuk memindahkan, mencocokkan, atau memecahkan teka-teki',
    tip:
      'Amati susunan papan sebelum bergerak, cari langkah yang membuka ruang baru, dan ulangi level untuk memperbaiki waktu atau jumlah langkah.',
    features: [
      'Teka-teki logika dengan tingkat kesulitan yang bertambah.',
      'Papan dan tujuan yang mudah dipahami tanpa tutorial panjang.',
      'Cocok untuk sesi singkat maupun permainan santai yang lebih lama.',
    ],
  },
  {
    match: /(card|cards|kartu|solitaire|poker|klondike)/i,
    focus:
      'Permainan menuntut strategi menyusun kartu, membaca peluang, dan mengambil keputusan yang tepat di setiap giliran.',
    controls:
      'klik atau seret kartu untuk memilih, memindahkan, atau menumpuknya sesuai aturan permainan',
    tip:
      'Utamakan membuka kartu tertutup, jaga pilihan langkah tetap terbuka, dan hindari memindahkan kartu tanpa tujuan yang jelas.',
    features: [
      'Aturan kartu klasik yang langsung bisa dimainkan di browser.',
      'Keputusan strategi di setiap giliran tanpa batas waktu yang ketat.',
      'Tampilan kartu yang jelas di desktop maupun ponsel.',
    ],
  },
  {
    match: /(moba|dota|league|hero|arena)/i,
    focus:
      'Permainan berpusat pada pemilihan hero, penguasaan medan, dan kombinasi kemampuan untuk memenangkan pertarungan.',
    controls:
      'gunakan WASD untuk bergerak, mouse untuk menargetkan, dan tombol kemampuan untuk menyerang',
    tip:
      'Kenali kemampuan hero terlebih dahulu, jaga posisi tetap aman, dan manfaatkan medan sebelum memulai pertarungan besar.',
    features: [
      'Pilihan hero dengan gaya permainan yang berbeda.',
      'Peta pertempuran yang menuntut positioning dan koordinasi.',
      'Kontrol keyboard dan mouse yang responsif untuk pertarungan cepat.',
    ],
  },
  {
    match: /(action|shooter|fighting|platform|adventure|petualangan)/i,
    focus:
      'Permainan menekankan refleks cepat, positioning yang tepat, dan pengambilan keputusan saat menghadapi rintangan atau lawan.',
    controls:
      'gunakan tombol arah atau WASD untuk bergerak, lalu mouse atau tombol aksi untuk menyerang dan menghindar',
    tip:
      'Perhatikan pola gerakan lawan, jangan terburu-buru menyerang, dan manfaatkan jeda antar-rontangan untuk mengatur posisi.',
    features: [
      'Aksi cepat dengan rintangan dan lawan yang terus bergerak.',
      'Kontrol gerak dan serangan yang mudah dipelajari.',
      'Tantangan bertahap yang mendorong pemain memperbaiki refleks.',
    ],
  },
  {
    match: /(sport|soccer|football|basket|tennis|golf|olahraga)/i,
    focus:
      'Permainan menuntut timing, koordinasi tangan-mata, dan pengambilan keputusan cepat untuk mencetak skor.',
    controls:
      'gunakan tombol arah atau WASD untuk bergerak dan tombol aksi untuk menendang, melempar, atau memukul',
    tip:
      'Latih timing dasar terlebih dahulu, perhatikan posisi lawan, dan manfaatkan momen ketika ruang terbuka.',
    features: [
      'Pertandingan olahraga ringkas dengan aturan yang mudah dipahami.',
      'Kontrol timing untuk menembak, mengoper, atau bertahan.',
      'Cocok untuk permainan cepat antar-ronde.',
    ],
  },
  {
    match: /(strategy|strategi|tower|defense|puzzle.*war|simulation|simulasi|hypercasual|idle|management)/i,
    focus:
      'Permainan menuntut perencanaan, pengelolaan sumber daya, dan keputusan bertahap untuk mencapai hasil terbaik.',
    controls:
      'klik atau ketuk menu, bangunan, atau karakter untuk mengatur strategi dan mengeluarkan sumber daya',
    tip:
      'Pahami tujuan utama lebih dulu, bangun fondasi yang stabil, lalu tingkatkan kemampuan secara bertahap sesuai kebutuhan.',
    features: [
      'Sistem keputusan bertahap dengan sumber daya yang terbatas.',
      'Pilihan strategi yang memengaruhi hasil akhir permainan.',
      'Alur permainan yang cocok untuk sesi singkat maupun panjang.',
    ],
  },
  {
    match: /(arcade|casual|hyper|clicker|runner|endless)/i,
    focus:
      'Permainan dibuat untuk sesi cepat: kuasai ritme, hindari kesalahan, dan kejar skor setinggi mungkin.',
    controls:
      'gunakan tombol arah, WASD, mouse, atau layar sentuh sesuai kontrol yang tampil di dalam game',
    tip:
      'Mulai dengan ritme yang stabil, hindari gerakan berlebihan, dan tingkatkan kecepatan setelah pola permainan terasa nyaman.',
    features: [
      'Permainan arcade cepat dengan skor yang bisa diulang.',
      'Kontrol sederhana yang langsung terasa saat dimainkan.',
      'Tantangan singkat untuk mengisi waktu luang.',
    ],
  },
];

const DEFAULT_CATEGORY_PROFILE = {
  focus:
    'Gameplay-nya dirancang untuk sesi singkat: pahami tujuan, ambil keputusan cepat, lalu kejar hasil terbaik.',
  controls:
    'gunakan tombol panah, WASD, mouse, atau layar sentuh sesuai kontrol yang tampil di dalam game',
  tip:
    'Baca petunjuk singkat di awal permainan, mulai dari tujuan utama, dan ulangi permainan untuk memperbaiki hasil.',
  features: [
    'Permainan browser yang langsung dimuat tanpa instal.',
    'Kontrol sederhana yang mudah dipelajari.',
    'Cocok untuk sesi singkat maupun permainan santai.',
  ],
};

const ENTITY_MAP = {
  amp: '&',
  lt: '<',
  gt: '>',
  quot: '"',
  apos: "'",
  nbsp: ' ',
  mdash: '\u2014',
  ndash: '\u2013',
  hellip: '\u2026',
  rsquo: '\u2019',
  lsquo: '\u2018',
  rdquo: '\u201d',
  ldquo: '\u201c',
  rarr: '\u2192',
  larr: '\u2190',
  uarr: '\u2191',
  darr: '\u2193',
  middot: '\u00b7',
  bull: '\u2022',
  zwj: '',
};

/** Decodes HTML entities (named + numeric) with a two-pass approach. */
export function decodeEntities(str) {
  let out = String(str ?? '');
  for (let pass = 0; pass < 2; pass += 1) {
    out = out
      .replace(/&#x([0-9a-f]+);/gi, (_, code) => {
        try {
          return String.fromCodePoint(parseInt(code, 16));
        } catch {
          return '';
        }
      })
      .replace(/&#(\d+);/g, (_, code) => {
        try {
          return String.fromCodePoint(Number(code));
        } catch {
          return '';
        }
      })
      .replace(/&([a-zA-Z]+);/g, (match, name) =>
        name in ENTITY_MAP ? ENTITY_MAP[name] : match
      );
  }
  return out;
}

/** Mirrors js/utils.js's slugify exactly — keep the two in sync. */
export function slugify(text) {
  return (
    String(text ?? '')
      .toLowerCase()
      .normalize('NFKD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 60) || 'game'
  );
}

/** Escapes a string for safe insertion into HTML text or an attribute. */
export function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

export const escapeHtmlAttr = escapeHtml;

/**
 * Escapes a JSON-LD object for safe embedding inside a
 * <script type="application/ld+json"> tag. HTML entities are NOT decoded
 * inside script data, so `</script`, `<!--`, and `-->` must be escaped.
 */
export function escapeJsonLd(obj) {
  return JSON.stringify(obj)
    .replace(/</g, '\\u003c')
    .replace(/>/g, '\\u003e')
    .replace(/&/g, '\\u0026')
    .replace(/\u2028/g, '\\u2028')
    .replace(/\u2029/g, '\\u2029');
}

/** Canonical path for a game (or a bare game id): `/game/{id}/`. */
export function gameCanonicalPath(gameOrId) {
  const rawId =
    gameOrId && typeof gameOrId === 'object' ? gameOrId.id : gameOrId;
  const encoded = encodeURIComponent(String(rawId ?? ''));
  return encoded ? `/game/${encoded}/` : '/game/';
}

/** Absolute canonical URL for a game. */
export function gameCanonicalUrl(game, origin = SITE_ORIGIN) {
  return `${origin}${gameCanonicalPath(game)}`;
}

/** Resolves a relative URL against the production origin, or returns ''. */
export function absoluteUrl(maybeRelative, origin = SITE_ORIGIN) {
  if (!maybeRelative) return '';
  try {
    return new URL(String(maybeRelative), origin).toString();
  } catch {
    return '';
  }
}

/** True when a string contains control characters or a backslash. */
function hasUnsafePathChars(raw) {
  for (let i = 0; i < raw.length; i += 1) {
    const code = raw.charCodeAt(i);
    if (code <= 0x1f || code === 0x7f || code === 0x5c) return true;
  }
  return false;
}

/**
 * True for our own root-relative asset paths (e.g. /games/x/thumb.svg).
 * Rejects protocol-relative URLs, backslash tricks, control characters, and
 * anything carrying a scheme.
 */
function isSafeLocalPath(rawUrl) {
  if (typeof rawUrl !== 'string') return false;
  const raw = rawUrl.trim();
  if (!raw) return false;
  if (hasUnsafePathChars(raw)) return false;
  if (raw.startsWith('//')) return false;
  if (/^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(raw)) return false;
  if (!raw.startsWith('/') && !raw.startsWith('games/')) return false;
  try {
    const parsed = new URL(raw, SITE_ORIGIN);
    if (parsed.origin !== new URL(SITE_ORIGIN).origin) return false;
    // Encoded slashes/dots in a query string (e.g. parentOrigin=https%3A%2F%2F…)
    // are data, not part of the local asset path. Only guard the pathname.
    if (/%2e|%2f|%5c/i.test(parsed.pathname)) return false;
    return true;
  } catch {
    return false;
  }
}

/** Same-origin path that stays inside the first-party /games/ directory. */
function isSafeLocalGamePath(rawUrl) {
  if (!isSafeLocalPath(rawUrl)) return false;
  try {
    return new URL(String(rawUrl).trim(), SITE_ORIGIN).pathname.startsWith('/games/');
  } catch {
    return false;
  }
}

/** Exact https host match with no credentials or non-default port. */
export function isAllowedHttpsUrl(rawUrl, allowedHosts = ALLOWED_EMBED_HOSTS) {
  if (typeof rawUrl !== 'string') return false;
  const raw = rawUrl.trim();
  if (!raw || raw.startsWith('//')) return false;
  try {
    const parsed = new URL(raw);
    if (parsed.protocol !== 'https:') return false;
    if (parsed.username || parsed.password || parsed.port) return false;
    return allowedHosts.includes(parsed.hostname.toLowerCase());
  } catch {
    return false;
  }
}

/**
 * Returns a safe iframe embed URL for the SSR meta tag: a first-party game
 * path or an exact allowlisted https host. Anything else becomes ''.
 */
export function safeEmbedUrl(rawUrl) {
  if (isSafeLocalGamePath(rawUrl)) return rawUrl.trim();
  if (isAllowedHttpsUrl(rawUrl, ALLOWED_EMBED_HOSTS)) return rawUrl.trim();
  return '';
}

/**
 * Resolves an image URL and falls back to the site icon for unsafe values.
 * Only first-party root-relative paths and exact allowlisted https image
 * hosts are accepted; http:, javascript:, data:, credentials, and custom
 * ports are rejected.
 */
export function safeImageUrl(maybeRelative, origin = SITE_ORIGIN) {
  const fallback = `${origin}/icon-512.png`;
  if (typeof maybeRelative !== 'string') return fallback;
  const raw = maybeRelative.trim();
  if (!raw) return fallback;

  if (isSafeLocalPath(raw)) {
    try {
      const parsed = new URL(raw, origin);
      if (parsed.origin === new URL(origin).origin) return parsed.toString();
    } catch {
      // fall through to the default icon
    }
    return fallback;
  }

  if (isAllowedHttpsUrl(raw, ALLOWED_IMAGE_HOSTS)) {
    try {
      return new URL(raw).toString();
    } catch {
      // fall through to the default icon
    }
  }
  return fallback;
}

/**
 * Transforms the static game shell into a fully server-rendered game page.
 *
 * The transformation is deliberately idempotent: every tag this function owns
 * is removed first, then re-added exactly once. That prevents a hand-written
 * or previously injected canonical/OG/JSON-LD tag from creating duplicates.
 *
 * @param {Response} assetResponse Raw `game.html` response from env.ASSETS.
 * @param {object} game Normalized game record from the catalog.
 * @param {{
 *   origin?: string,
 *   siteName?: string,
 *   relatedGames?: object[]
 * }} [options]
 * @returns {Response}
 */
export function renderGamePage(assetResponse, game, options = {}) {
  const origin = options.origin || SITE_ORIGIN;
  const siteName = options.siteName || SITE_NAME;
  const relatedGames = Array.isArray(options.relatedGames)
    ? options.relatedGames
    : [];
  const canonicalUrl = gameCanonicalUrl(game, origin);
  const seo = buildGameSeo(game, { siteName, canonicalUrl, origin });
  const headExtra = buildHeadExtra(game, seo, { origin, siteName });
  const bodyHtml = buildBodySection(game, seo, {
    siteName,
    relatedGames,
    origin,
  });

  return new HTMLRewriter()
    .on('html', new SetAttribute('lang', 'id'))
    .on('link[rel="canonical"]', new RemoveElement())
    .on('meta[name="description"]', new RemoveElement())
    .on('meta[name="robots"]', new RemoveElement())
    .on('meta[property^="og:"]', new RemoveElement())
    .on('meta[name^="twitter:"]', new RemoveElement())
    .on('meta[name^="gimboot-play-"]', new RemoveElement())
    .on('script[type="application/ld+json"]', new RemoveElement())
    .on('title', new SetTextContent(seo.title))
    .on('head', new AppendHtml(headExtra))
    .on('#game-title', new SetTextContent(game.title))
    .on('#game-category', new SetTextContent(game.category || 'Game'))
    .on('#game-frame', new SetAttribute('title', `${game.title} — main gratis di ${siteName}`))
    .on('main', new AppendHtml(bodyHtml))
    .transform(assetResponse);
}

function buildGameSeo(game, { siteName, canonicalUrl, origin }) {
  const title = `${game.title} — Main Gratis di ${siteName}`;
  const category = String(game.category || 'Game').trim() || 'Game';
  const profile = resolveCategoryProfile(category);
  const content = getGameSeoContent(game);
  const categorySlug = content.categorySlug || 'arcade';
  const categoryName =
    (CATEGORY_BY_SLUG[categorySlug] && CATEGORY_BY_SLUG[categorySlug].name) ||
    category;
  const rawDescription = plainText(game.description);
  const answerFirst = plainText(content.answerFirst);
  const descriptionText =
    content.description && content.description !== content.answerFirst
      ? plainText(content.description)
      : '';
  const baseDescription =
    rawDescription || defaultDescription(game, category, siteName);
  // Fallback copy is intentionally short and anchored on the feed's own
  // description; it is not repeated boilerplate across thousands of pages.
  const fallbackOverview = truncateWords(
    `${baseDescription} ${game.title} bisa dimainkan gratis di browser pada kategori ${category} di ${siteName}. ${profile.focus}`,
    OVERVIEW_WORD_MAX
  );
  const overview = answerFirst || fallbackOverview;
  const longDescription = truncateText(
    descriptionText || answerFirst || fallbackOverview,
    BODY_DESCRIPTION_MAX
  );
  const primaryParagraph = answerFirst || fallbackOverview;
  const description = truncateText(primaryParagraph, META_DESCRIPTION_MAX);
  const howToPlay = content.controls
    ? `Buka halaman ${game.title} di ${siteName} dan tekan tombol Main Sekarang. ${content.controls} ${profile.tip}`
    : buildHowToPlay(game, category, siteName, profile);
  const categoryNote = buildCategoryNote(
    game,
    categoryName,
    siteName,
    categorySlug
  );
  const imageUrl = safeImageUrl(game.thumb, origin);

  return {
    title,
    category,
    categorySlug,
    categoryName,
    description,
    overview,
    fallbackOverview,
    answerFirst,
    descriptionText,
    schemaDescription: longDescription,
    howToPlay,
    controls: content.controls || '',
    tips: content.tips || [],
    faq: content.faq || [],
    datePublished: content.datePublished,
    contentSource: content.source,
    categoryNote,
    imageUrl,
    canonicalUrl,
    features: profile.features,
  };
}

/** Picks the copy profile that best matches a feed category string. */
function resolveCategoryProfile(category) {
  const key = String(category ?? '').trim();
  return (
    CATEGORY_PROFILES.find((profile) => profile.match.test(key)) ||
    DEFAULT_CATEGORY_PROFILE
  );
}

/** Normalizes a validated embed URL to an absolute URL for JSON-LD. */
function absoluteEmbedUrlForJsonLd(rawUrl, origin) {
  const safe = safeEmbedUrl(rawUrl);
  if (!safe) return '';
  if (safe.startsWith('/')) {
    try {
      return new URL(safe, origin).toString();
    } catch {
      return '';
    }
  }
  return safe;
}

function buildHeadExtra(game, seo, { origin, siteName }) {
  const playerEmbedUrl = safeEmbedUrl(game.url);
  const embedUrl = absoluteEmbedUrlForJsonLd(game.url, origin);
  // Keep first-party thumbs root-relative for the client player (so stored
  // favorites stay same-origin paths); feed thumbs are already validated.
  const playerImageUrl =
    isSafeLocalGamePath(game.thumb) ? String(game.thumb).trim() : seo.imageUrl;
  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'VideoGame',
    name: game.title,
    description: seo.schemaDescription,
    genre: seo.category,
    url: seo.canonicalUrl,
    image: seo.imageUrl,
    applicationCategory: 'Game',
    operatingSystem: 'Any',
    gamePlatform: 'Web browser',
    inLanguage: 'id',
    datePublished: seo.datePublished,
    isAccessibleForFree: true,
    publisher: {
      '@type': 'Organization',
      name: siteName,
      url: `${origin}/`,
      logo: {
        '@type': 'ImageObject',
        url: `${origin}/icon-512.png`,
      },
    },
  };
  if (embedUrl) jsonLd.embedUrl = embedUrl;

  const breadcrumbLd = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      {
        '@type': 'ListItem',
        position: 1,
        name: 'Beranda',
        item: `${origin}/`,
      },
      {
        '@type': 'ListItem',
        position: 2,
        name: seo.categoryName,
        item: `${origin}/kategori/${seo.categorySlug}/`,
      },
      {
        '@type': 'ListItem',
        position: 3,
        name: game.title,
        item: seo.canonicalUrl,
      },
    ],
  };

  return [
    `<link rel="canonical" href="${escapeHtmlAttr(seo.canonicalUrl)}">`,
    `<meta name="description" content="${escapeHtmlAttr(seo.description)}">`,
    '<meta name="robots" content="index, follow, max-image-preview:large">',
    '<meta property="og:type" content="website">',
    `<meta property="og:site_name" content="${escapeHtmlAttr(siteName)}">`,
    '<meta property="og:locale" content="id_ID">',
    `<meta property="og:title" content="${escapeHtmlAttr(seo.title)}">`,
    `<meta property="og:description" content="${escapeHtmlAttr(seo.description)}">`,
    `<meta property="og:image" content="${escapeHtmlAttr(seo.imageUrl)}">`,
    `<meta property="og:image:alt" content="${escapeHtmlAttr(`${game.title} — ${siteName}`)}">`,
    `<meta property="og:url" content="${escapeHtmlAttr(seo.canonicalUrl)}">`,
    '<meta name="twitter:card" content="summary_large_image">',
    `<meta name="twitter:title" content="${escapeHtmlAttr(seo.title)}">`,
    `<meta name="twitter:description" content="${escapeHtmlAttr(seo.description)}">`,
    `<meta name="twitter:image" content="${escapeHtmlAttr(seo.imageUrl)}">`,
    `<meta name="twitter:image:alt" content="${escapeHtmlAttr(`${game.title} — ${siteName}`)}">`,
    `<meta name="gimboot-play-id" content="${escapeHtmlAttr(game.id)}">`,
    `<meta name="gimboot-play-url" content="${escapeHtmlAttr(playerEmbedUrl)}">`,
    `<meta name="gimboot-play-title" content="${escapeHtmlAttr(game.title)}">`,
    `<meta name="gimboot-play-category" content="${escapeHtmlAttr(game.category || '')}">`,
    `<meta name="gimboot-play-image" content="${escapeHtmlAttr(playerImageUrl)}">`,
    `<meta name="gimboot-play-width" content="${escapeHtmlAttr(game.width ?? '')}">`,
    `<meta name="gimboot-play-height" content="${escapeHtmlAttr(game.height ?? '')}">`,
    `<script type="application/ld+json">${escapeJsonLd(jsonLd)}</script>`,
    `<script type="application/ld+json">${escapeJsonLd(breadcrumbLd)}</script>`,
  ].join('\n');
}

function buildBodySection(game, seo, { siteName, relatedGames, origin }) {
  const title = escapeHtml(game.title);
  const category = escapeHtml(seo.categoryName || seo.category);
  const categoryUrl = `/kategori/${encodeURIComponent(seo.categorySlug)}/`;
  const relatedHtml = buildRelatedGamesHtml(
    relatedGames,
    siteName,
    game.id,
    origin
  );
  const featureItems = [
    ...(seo.features || []),
    `Main ${game.title} gratis di browser — tanpa download, tanpa instal.`,
    'Bisa dimainkan di ponsel, tablet, dan desktop modern.',
    'Tanpa registrasi atau akun.',
    'Mode layar penuh untuk pengalaman bermain yang lebih imersif.',
  ]
    .map((feature) => `<li>${escapeHtml(feature)}</li>`)
    .join('\n    ');

  const answerParagraph = seo.answerFirst
    ? `<p class="game-seo__answer-first">${escapeHtml(seo.answerFirst)}</p>`
    : `<p class="game-seo__overview">${escapeHtml(seo.fallbackOverview)}</p>`;
  const descriptionParagraph = seo.descriptionText
    ? `<p class="game-seo__overview">${escapeHtml(seo.descriptionText)}</p>`
    : '';
  const controlsParagraph = seo.controls
    ? `<p class="game-seo__how-to-play">${escapeHtml(seo.controls)}</p>`
    : '';
  const howToParagraph =
    seo.contentSource === 'local' && seo.controls
      ? ''
      : `<p class="game-seo__how-to-play">${escapeHtml(seo.howToPlay)}</p>`;
  const tipsHtml = (seo.tips || []).length
    ? `<h2>Tips Bermain ${title}</h2>
  <ul class="game-tips">
    ${seo.tips.map((tip) => `<li>${escapeHtml(tip)}</li>`).join('\n    ')}
  </ul>`
    : '';
  const faqHtml = (seo.faq || []).length
    ? `<section class="game-faq" aria-labelledby="game-faq-title">
  <h2 id="game-faq-title">Pertanyaan Umum tentang ${title}</h2>
  <dl class="faq-list">
    ${seo.faq
      .map(
        (item) =>
          `<dt>${escapeHtml(item.question)}</dt>\n    <dd>${escapeHtml(item.answer)}</dd>`
      )
      .join('\n    ')}
  </dl>
</section>`
    : '';

  return `
<section class="game-info game-seo" id="game-seo-content" aria-labelledby="game-seo-title">
  <nav class="game-seo__breadcrumb" aria-label="Breadcrumb">
    <ol>
      <li><a href="/">Beranda</a></li>
      <li><a href="${escapeHtmlAttr(categoryUrl)}">${category}</a></li>
      <li aria-current="page">${title}</li>
    </ol>
  </nav>

  <h2 id="game-seo-title">Tentang ${title}</h2>
  <p class="game-seo__category"><strong>Kategori:</strong> <a href="${escapeHtmlAttr(categoryUrl)}">${category}</a></p>
  ${answerParagraph}
  ${descriptionParagraph}

  <h2>Cara Bermain ${title}</h2>
  ${controlsParagraph}
  ${howToParagraph}

  ${tipsHtml}

  <p class="game-seo__category-note">${escapeHtml(seo.categoryNote)}</p>

  <h2>Fitur ${title}</h2>
  <ul class="game-features">
    ${featureItems}
  </ul>

  ${faqHtml}

  ${relatedHtml}

  <p>Cari game ${category} lainnya di <a href="${escapeHtmlAttr(categoryUrl)}">kategori ${category}</a> atau <a href="/">katalog game gratis ${escapeHtml(siteName)}</a>.</p>
</section>`;
}

function buildRelatedGamesHtml(relatedGames, siteName, currentId = '', origin = SITE_ORIGIN) {
  const current = String(currentId ?? '');
  const links = relatedGames
    .filter(
      (related) =>
        related &&
        related.id &&
        related.title &&
        String(related.id) !== current
    )
    .slice(0, RELATED_GAMES_LIMIT)
    .map((related) => {
      const href = gameCanonicalPath(related);
      const imageUrl = safeImageUrl(related.thumb, origin);
      return `<a class="game-card game-card--compact" href="${escapeHtmlAttr(href)}">
    <div class="game-card__thumb-wrap">
      <img class="game-card__thumb" src="${escapeHtmlAttr(imageUrl)}" alt="Main Game ${escapeHtmlAttr(related.title)} Gratis Tanpa Install" width="512" height="384" loading="lazy" decoding="async">
      <span class="game-card__play">\u25b6 Main</span>
    </div>
    <div class="game-card__body">
      <p class="game-card__title">${escapeHtml(related.title)}</p>
      <span class="game-card__tag">${escapeHtml(related.category || 'Game')}</span>
    </div>
  </a>`;
    });

  if (links.length === 0) {
    return `<section class="related-section" aria-labelledby="related-games-title">
  <h2 id="related-games-title">Game Serupa</h2>
  <div class="related-grid" id="related-grid"></div>
  <p class="status-subtitle" id="related-status" hidden>Belum ada game terkait saat ini. <a href="/">Lihat semua game gratis di ${escapeHtml(siteName)}</a>.</p>
</section>`;
  }

  return `<section class="related-section" aria-labelledby="related-games-title">
  <h2 id="related-games-title">Game Serupa</h2>
  <div class="related-grid" id="related-grid">
    ${links.join('\n    ')}
  </div>
  <p class="status-subtitle" id="related-status" hidden></p>
</section>`;
}

function buildHowToPlay(game, category, siteName, profile) {
  return `Buka ${game.title} di ${siteName}, tekan tombol Main Sekarang, lalu ${profile.controls}. ${profile.tip} Halaman game ${category} ini dimuat langsung di browser, jadi Anda bisa mulai bermain tanpa mengunduh atau memasang aplikasi.`;
}

function buildCategoryNote(game, category, siteName, categorySlug) {
  const categoryPath = `/kategori/${encodeURIComponent(categorySlug || 'arcade')}/`;
  return `Di ${siteName}, halaman ${game.title} ini merangkum game ${category} dari sisi ringkasan, kontrol, dan fitur. Jelajahi ${categoryPath} untuk melihat kumpulan game ${category} lainnya, lalu bandingkan tautan game serupa di bagian bawah halaman. Setiap halaman memakai URL kanonis yang sama sehingga mudah dibagikan.`;
}

function defaultDescription(game, category, siteName) {
  return `${game.title} adalah game ${category} gratis yang bisa dimainkan langsung di browser. Tanpa download, tanpa instal, dan tanpa registrasi — cukup buka halaman ini dan tekan Main Sekarang di ${siteName}.`;
}

function plainText(value, maxLength = 0) {
  let text = String(value ?? '')
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<[^>]*>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  text = decodeEntities(text).replace(/\s+/g, ' ').trim();
  return maxLength > 0 ? truncateText(text, maxLength) : text;
}

function truncateText(text, maxLength) {
  const normalized = String(text ?? '')
    .replace(/\s+/g, ' ')
    .trim();
  if (normalized.length <= maxLength) return normalized;

  const sliced = normalized.slice(0, maxLength - 1);
  const lastSpace = sliced.lastIndexOf(' ');
  const safeCut = lastSpace > maxLength * 0.6 ? sliced.slice(0, lastSpace) : sliced;
  return `${safeCut.trim()}…`;
}

/** Truncates on a word boundary so the overview stays inside a word budget. */
function truncateWords(text, maxWords) {
  const words = String(text ?? '')
    .replace(/\s+/g, ' ')
    .trim()
    .split(' ')
    .filter(Boolean);
  if (words.length <= maxWords) return words.join(' ');
  return `${words.slice(0, maxWords).join(' ')}…`;
}

export class SetTextContent {
  constructor(content) {
    this.content = content;
  }

  element(element) {
    element.setInnerContent(this.content);
  }
}

export class SetInnerContent {
  constructor(html) {
    this.html = html;
  }

  element(element) {
    element.setInnerContent(this.html, { html: true });
  }
}

export class SetAttribute {
  constructor(name, value) {
    this.name = name;
    this.value = value;
  }

  element(element) {
    // workerd's setAttribute does not entity-encode the value, so a title
    // containing `"` or `<` would break out of the attribute. Escape here.
    element.setAttribute(this.name, escapeHtml(this.value));
  }
}

export class AppendHtml {
  constructor(html) {
    this.html = html;
  }

  element(element) {
    element.append(this.html, { html: true });
  }
}

export class RemoveElement {
  element(element) {
    element.remove();
  }
}
