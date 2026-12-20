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
//     https://gimboot.com/game?id={id}
//
// No `.html`, no slug path, no `title`/`url`/`thumb`/`category`/`w`/`h`
// parameters. `/game.html?...` and `/play/:id/*` are single-hop 301s to that
// form, and any extra query parameter on `/game` is stripped by a single 301
// before this renderer runs. Keeping one query key (`id`) is what makes the
// URLs stable and deduplicates cleanly in Google Search Console.
// ============================================================================

export const SITE_NAME = 'Gimboot';
export const SITE_ORIGIN = 'https://gimboot.com';
export const SITE_ROOT = `${SITE_ORIGIN}/`;

const META_DESCRIPTION_MAX = 158;
const BODY_DESCRIPTION_MAX = 700;
const OVERVIEW_WORD_MAX = 110;
const RELATED_GAMES_LIMIT = 6;

// Active hosts verified against the live GameMonetize/GamePix feeds. Keep in
// sync with js/config.js. Exact hosts only — no suffix/wildcard matching.
export const ALLOWED_EMBED_HOSTS = ['html5.gamemonetize.co', 'play.gamepix.com'];
export const ALLOWED_IMAGE_HOSTS = ['img.gamemonetize.com', 'img.gamepix.com'];

/**
 * Category-specific copy used by the SSR renderer. Each profile supplies the
 * "about" angle, control summary, tips, and feature bullets for one broad
 * genre. This is what keeps /game?id={id} pages from looking like the same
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
    .replace(/&/g, '\\u0026');
}

/** Canonical path for a game (or a bare game id): `/game?id={id}`. */
export function gameCanonicalPath(gameOrId) {
  const rawId =
    gameOrId && typeof gameOrId === 'object' ? gameOrId.id : gameOrId;
  return `/game?id=${encodeURIComponent(String(rawId ?? ''))}`;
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
  const seo = buildGameSeo(game, { siteName, canonicalUrl });
  const headExtra = buildHeadExtra(game, seo, { origin, siteName });
  const bodyHtml = buildBodySection(game, seo, { siteName, relatedGames });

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

function buildGameSeo(game, { siteName, canonicalUrl }) {
  const title = `${game.title} - Main Gratis di ${siteName}`;
  const category = String(game.category || 'Game').trim() || 'Game';
  const profile = resolveCategoryProfile(category);
  const rawDescription = plainText(game.description);
  const baseDescription =
    rawDescription || defaultDescription(game, category, siteName);
  // Keep the overview comfortably inside the 150–250-word body-copy budget.
  // The feed description is unique per game; the category focus and the
  // title/category sentence give short or missing feed descriptions enough
  // substance without turning the page into a keyword dump.
  const overview = truncateWords(
    `${baseDescription} ${profile.focus} ${game.title} masuk kategori ${category} di ${siteName} dan bisa dimainkan langsung di browser tanpa instal.`,
    OVERVIEW_WORD_MAX
  );
  const longDescription = truncateText(overview, BODY_DESCRIPTION_MAX);
  const description = truncateText(
    `${game.title}: ${longDescription} Main gratis tanpa download di ${siteName}.`,
    META_DESCRIPTION_MAX
  );
  const howToPlay = buildHowToPlay(game, category, siteName, profile);
  const categoryNote = buildCategoryNote(game, category, siteName);
  const imageUrl = safeImageUrl(game.thumb);

  return {
    title,
    category,
    description,
    overview,
    longDescription,
    howToPlay,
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

function buildHeadExtra(game, seo, { origin, siteName }) {
  const playerEmbedUrl = safeEmbedUrl(game.url);
  // Keep first-party thumbs root-relative for the client player (so stored
  // favorites stay same-origin paths); feed thumbs are already validated.
  const playerImageUrl =
    isSafeLocalGamePath(game.thumb) ? String(game.thumb).trim() : seo.imageUrl;
  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'VideoGame',
    name: game.title,
    description: seo.longDescription,
    genre: seo.category,
    url: seo.canonicalUrl,
    image: seo.imageUrl,
    applicationCategory: 'GameApplication',
    operatingSystem: 'Windows, Android, iOS, macOS',
    gamePlatform: 'Web Browser',
    playMode: 'SinglePlayer',
    inLanguage: 'id-ID',
    isAccessibleForFree: true,
    offers: {
      '@type': 'Offer',
      price: '0',
      priceCurrency: 'IDR',
      category: 'free',
    },
    publisher: {
      '@type': 'Organization',
      name: siteName,
      url: origin,
    },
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
  ].join('\n');
}

function buildBodySection(game, seo, { siteName, relatedGames }) {
  const title = escapeHtml(game.title);
  const category = escapeHtml(seo.category);
  const relatedHtml = buildRelatedGamesHtml(relatedGames, siteName);
  const featureItems = [
    ...(seo.features || []),
    `Main ${game.title} gratis di browser — tanpa download, tanpa instal.`,
    'Bisa dimainkan di Windows, Android, iOS, dan macOS.',
    'Tanpa registrasi atau akun.',
    'Mode layar penuh untuk pengalaman bermain yang lebih imersif.',
  ]
    .map((feature) => `<li>${escapeHtml(feature)}</li>`)
    .join('\n    ');

  return `
<section class="game-info game-seo" id="game-seo-content" aria-labelledby="game-seo-title">
  <nav class="game-seo__breadcrumb" aria-label="Breadcrumb">
    <a href="/">Beranda</a>
    <span aria-hidden="true">&gt;</span>
    <span>${category}</span>
    <span aria-hidden="true">&gt;</span>
    <span aria-current="page">${title}</span>
  </nav>

  <h2 id="game-seo-title">Tentang ${title}</h2>
  <p class="game-seo__category"><strong>Kategori:</strong> ${category}</p>
  <p class="game-seo__overview">${escapeHtml(seo.overview)}</p>

  <h2>Cara Bermain ${title}</h2>
  <p class="game-seo__how-to-play">${escapeHtml(seo.howToPlay)}</p>

  <p class="game-seo__category-note">${escapeHtml(seo.categoryNote)}</p>

  <h2>Fitur ${title}</h2>
  <ul class="game-features">
    ${featureItems}
  </ul>

  ${relatedHtml}

  <p>Cari game ${category} lainnya di <a href="/">katalog game gratis ${escapeHtml(siteName)}</a>.</p>
</section>`;
}

function buildRelatedGamesHtml(relatedGames, siteName) {
  const links = relatedGames
    .filter((related) => related && related.id && related.title)
    .slice(0, RELATED_GAMES_LIMIT)
    .map((related) => {
      const href = gameCanonicalPath(related);
      return `<li><a href="${escapeHtmlAttr(href)}">${escapeHtml(related.title)}</a> <span class="game-seo__related-category">— ${escapeHtml(related.category || 'Game')}</span></li>`;
    });

  if (links.length === 0) {
    return `<h2>Game Lainnya</h2>
  <p>Belum ada game terkait di kategori ini. <a href="/">Lihat semua game gratis di ${escapeHtml(siteName)}</a>.</p>`;
  }

  return `<h2>Game Terkait</h2>
  <ul class="game-seo__related-links">
    ${links.join('\n    ')}
  </ul>`;
}

function buildHowToPlay(game, category, siteName, profile) {
  return `Buka ${game.title} di ${siteName}, tekan tombol Play Now, lalu ${profile.controls}. ${profile.tip} Halaman game ${category} ini dimuat langsung di browser, jadi Anda bisa mulai bermain tanpa mengunduh atau memasang aplikasi.`;
}

function buildCategoryNote(game, category, siteName) {
  return `Di ${siteName}, halaman ${game.title} ini merangkum game ${category} dari sisi ringkasan, kontrol, dan fitur. Bandingkan dengan tautan game ${category} terkait di bawah untuk menemukan variasi yang paling sesuai. Setiap halaman memakai URL kanonis yang sama sehingga mudah dibagikan.`;
}

function defaultDescription(game, category, siteName) {
  return `${game.title} adalah game ${category} gratis yang bisa dimainkan langsung di browser. Tanpa download, tanpa instal, dan tanpa registrasi — cukup buka halaman ini dan tekan Play Now di ${siteName}.`;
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
