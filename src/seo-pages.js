// ============================================================================
// src/seo-pages.js — Server-rendered SEO/AEO page builders.
//
// Homepage augmentation, category pages (/kategori/<slug>/), and /llms.txt
// all share the same escaping helpers and structured-data contract as
// functions/game.js. Every value that originates from a feed or from a
// request is HTML-escaped; JSON-LD goes through escapeJsonLd (safe for inline
// <script type="application/ld+json">).
// ============================================================================

import {
  SITE_NAME,
  SITE_ORIGIN,
  escapeHtml,
  escapeHtmlAttr,
  escapeJsonLd,
  gameCanonicalPath,
  gameCanonicalUrl,
  safeImageUrl,
} from '../functions/game.js';
import {
  CATEGORIES,
  SITE_DESCRIPTION,
  SITE_SOCIAL_URLS,
} from './data/seo-content.js';

export const HOME_TITLE =
  'Gimboot — Main Game Online Gratis Tanpa Install di Browser';
export const HOME_H1 = 'Gimboot — Game Online Gratis Tanpa Install';
export const HOME_DESCRIPTION = SITE_DESCRIPTION;
export const HOME_OG_IMAGE_ALT =
  'Gimboot — Main Game Online Gratis Tanpa Install di Browser';

const HOME_GAME_LIMIT = 50;
const RELATED_GAMES_LIMIT = 6;

/** True when a value can be used as a public game id (catalog slug). */
export function isValidGameSlug(rawId) {
  const id = String(rawId ?? '').trim();
  if (!/^[A-Za-z0-9._-]{1,128}$/.test(id)) return false;
  // `.` and `..` are valid regex matches but never catalog ids.
  return !/^\.+$/.test(id);
}

/** Encoded canonical path for a category (`/kategori/<slug>/`). */
export function categoryCanonicalPath(slug) {
  const encoded = encodeURIComponent(String(slug ?? '').trim());
  return encoded ? `/kategori/${encoded}/` : '/kategori/';
}

/** Absolute canonical URL for a category. */
export function categoryCanonicalUrl(slug, origin = SITE_ORIGIN) {
  return `${origin}${categoryCanonicalPath(slug)}`;
}

/** Local first-party games always lead, then feed games, capped at ~50. */
export function selectHomeGames(feedGames = [], localGames = []) {
  const result = [];
  const seen = new Set();
  for (const game of [...localGames, ...(feedGames || [])]) {
    const id = String(game?.id ?? '').trim();
    if (!id || !game.title || seen.has(id)) continue;
    seen.add(id);
    result.push(game);
    if (result.length >= HOME_GAME_LIMIT) break;
  }
  return result;
}

/**
 * Renders one SSR game card as a plain anchor. No inline style/onclick:
 * every visual rule lives in css/style.css and the link works without JS.
 */
export function buildGameCardHtml(
  game,
  { origin = SITE_ORIGIN, eager = false, showSource = false } = {}
) {
  const href = gameCanonicalPath(game);
  const imageUrl = safeImageUrl(game.thumb, origin);
  const title = String(game.title ?? '');
  const category = String(game.category ?? 'Game');
  const loading = eager ? 'eager' : 'lazy';
  const fetchPriority = eager ? ' fetchpriority="high"' : '';
  const rawSource = String(game.source ?? '').trim();
  const sourceLabel = rawSource === 'No Ads' ? 'Tanpa Iklan' : rawSource;
  const sourceBadge = showSource && sourceLabel
    ? `\n      <span class="game-card__source">${escapeHtml(sourceLabel)}</span>`
    : '';

  return `<a class="game-card game-card__link" href="${escapeHtmlAttr(href)}" data-game-id="${escapeHtmlAttr(game.id)}">
    <div class="game-card__thumb-wrap">
      <img class="game-card__thumb" src="${escapeHtmlAttr(imageUrl)}" alt="Main Game ${escapeHtmlAttr(title)} Gratis Tanpa Install" width="512" height="384" loading="${loading}" decoding="async"${fetchPriority}>
      <span class="game-card__play">\u25b6 Main</span>${sourceBadge}
    </div>
    <div class="game-card__body">
      <p class="game-card__title">${escapeHtml(title)}</p>
      <span class="game-card__tag">${escapeHtml(category)}</span>
    </div>
  </a>`;
}

/** Renders a list of cards for an SSR grid. First card is the LCP image. */
export function buildGameCardsHtml(
  games = [],
  { origin = SITE_ORIGIN, showSource = false } = {}
) {
  return (games || [])
    .filter((game) => game && game.id && game.title)
    .map((game, index) =>
      buildGameCardHtml(game, {
        origin,
        eager: index === 0,
        showSource,
      })
    )
    .join('\n    ');
}

/** Homepage head tags + JSON-LD (WebSite + Organization). */
export function buildHomeHeadExtra(origin = SITE_ORIGIN) {
  const rootUrl = `${origin}/`;
  const imageUrl = `${origin}/icon-512.png`;

  const websiteLd = {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    '@id': `${rootUrl}#website`,
    name: SITE_NAME,
    alternateName: 'Gimboot Games',
    url: rootUrl,
    description: HOME_DESCRIPTION,
    inLanguage: 'id',
    publisher: { '@id': `${rootUrl}#organization` },
  };

  const organizationLd = {
    '@context': 'https://schema.org',
    '@type': 'Organization',
    '@id': `${rootUrl}#organization`,
    name: SITE_NAME,
    url: rootUrl,
    logo: {
      '@type': 'ImageObject',
      url: imageUrl,
      width: 512,
      height: 512,
    },
  };
  if (Array.isArray(SITE_SOCIAL_URLS) && SITE_SOCIAL_URLS.length > 0) {
    organizationLd.sameAs = SITE_SOCIAL_URLS.filter(Boolean);
  }

  return [
    `<link rel="canonical" href="${escapeHtmlAttr(rootUrl)}">`,
    `<meta name="description" content="${escapeHtmlAttr(HOME_DESCRIPTION)}">`,
    '<meta name="robots" content="index, follow, max-image-preview:large">',
    '<meta property="og:type" content="website">',
    `<meta property="og:site_name" content="${escapeHtmlAttr(SITE_NAME)}">`,
    '<meta property="og:locale" content="id_ID">',
    `<meta property="og:title" content="${escapeHtmlAttr(HOME_TITLE)}">`,
    `<meta property="og:description" content="${escapeHtmlAttr(HOME_DESCRIPTION)}">`,
    `<meta property="og:url" content="${escapeHtmlAttr(rootUrl)}">`,
    `<meta property="og:image" content="${escapeHtmlAttr(imageUrl)}">`,
    `<meta property="og:image:alt" content="${escapeHtmlAttr(HOME_OG_IMAGE_ALT)}">`,
    '<meta name="twitter:card" content="summary_large_image">',
    `<meta name="twitter:title" content="${escapeHtmlAttr(HOME_TITLE)}">`,
    `<meta name="twitter:description" content="${escapeHtmlAttr(HOME_DESCRIPTION)}">`,
    `<meta name="twitter:image" content="${escapeHtmlAttr(imageUrl)}">`,
    `<meta name="twitter:image:alt" content="${escapeHtmlAttr(HOME_OG_IMAGE_ALT)}">`,
    `<script type="application/ld+json">${escapeJsonLd(websiteLd)}</script>`,
    `<script type="application/ld+json">${escapeJsonLd(organizationLd)}</script>`,
  ].join('\n');
}

/** Structured data for a category landing page. */
export function buildCategoryJsonLdScripts(
  category,
  categoryGames = [],
  origin = SITE_ORIGIN
) {
  const canonical = categoryCanonicalUrl(category.slug, origin);
  const rootUrl = `${origin}/`;
  const itemListId = `${canonical}#itemlist`;
  const breadcrumbId = `${canonical}#breadcrumb`;
  const validGames = (categoryGames || []).filter(
    (game) => game && game.id && game.title
  );

  const collectionLd = {
    '@context': 'https://schema.org',
    '@type': 'CollectionPage',
    '@id': `${canonical}#collection`,
    name: category.h1,
    description: category.metaDescription,
    url: canonical,
    inLanguage: 'id',
    isPartOf: {
      '@type': 'WebSite',
      name: SITE_NAME,
      url: rootUrl,
    },
    breadcrumb: { '@id': breadcrumbId },
    mainEntity: { '@id': itemListId },
  };

  const itemListLd = {
    '@context': 'https://schema.org',
    '@type': 'ItemList',
    '@id': itemListId,
    name: `Daftar ${category.name} di ${SITE_NAME}`,
    numberOfItems: validGames.length,
    itemListElement: validGames.map((game, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      url: gameCanonicalUrl(game, origin),
      name: String(game.title),
    })),
  };

  const breadcrumbLd = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    '@id': breadcrumbId,
    itemListElement: [
      {
        '@type': 'ListItem',
        position: 1,
        name: 'Beranda',
        item: rootUrl,
      },
      {
        '@type': 'ListItem',
        position: 2,
        name: category.name,
        item: canonical,
      },
    ],
  };

  return [
    `<script type="application/ld+json">${escapeJsonLd(collectionLd)}</script>`,
    `<script type="application/ld+json">${escapeJsonLd(itemListLd)}</script>`,
    `<script type="application/ld+json">${escapeJsonLd(breadcrumbLd)}</script>`,
  ].join('\n');
}

/** Cross-navigation between all category landing pages. */
export function buildCategoryNavHtml(currentSlug = '') {
  const links = CATEGORIES.map((category) => {
    const isCurrent = category.slug === currentSlug;
    const currentAttr = isCurrent ? ' aria-current="page"' : '';
    return `<li><a href="${escapeHtmlAttr(categoryCanonicalPath(category.slug))}"${currentAttr}>${escapeHtml(category.name)}</a></li>`;
  }).join('\n      ');

  return `<nav class="category-nav" aria-label="Kategori game">
    <h2 class="category-nav__title">Kategori Game</h2>
    <ul class="category-nav__list">
      ${links}
    </ul>
  </nav>`;
}

function siteHeaderHtml() {
  return `<header class="site-header">
  <div class="chase-strip" aria-hidden="true"></div>
  <div class="header-inner">
    <a href="/" class="brand-lockup">
      <img src="/icon-192.png" alt="" class="brand-icon" width="64" height="64">
      <span class="brand-text">
        <span class="wordmark">GIMBOOT</span>
        <span class="tagline">Tanpa Install, Langsung Main, Seru!</span>
      </span>
    </a>
    <a href="/" class="btn btn--ghost ml-auto">&larr; Kembali ke Katalog</a>
  </div>
</header>`;
}

function siteFooterHtml() {
  return `<footer class="site-footer">
  <p>Gimboot — main game online gratis tanpa install. &copy; 2026 Powered by <a href="https://hazanacorp.farisi55.workers.dev/" target="_blank" rel="noopener">Hazana Corp</a>.</p>
</footer>`;
}

/** Full standalone HTML for `/kategori/<slug>/` (no client JS required). */
export function buildCategoryPageHtml(
  category,
  categoryGames = [],
  { origin = SITE_ORIGIN } = {}
) {
  const canonical = categoryCanonicalUrl(category.slug, origin);
  const imageUrl = `${origin}/icon-512.png`;
  const title = category.title;
  const description = category.metaDescription;
  const gridHtml = buildGameCardsHtml(categoryGames, {
    origin,
    showSource: false,
  });
  const editorialHtml = (category.editorial || [])
    .map((paragraph) => `<p>${escapeHtml(paragraph)}</p>`)
    .join('\n      ');
  const jsonLdHtml = buildCategoryJsonLdScripts(category, categoryGames, origin);
  const categoryNav = buildCategoryNavHtml(category.slug);
  const total = (categoryGames || []).filter((game) => game && game.id && game.title).length;

  return `<!DOCTYPE html>
<html lang="id">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>${escapeHtml(title)}</title>
<meta name="description" content="${escapeHtmlAttr(description)}">
<meta name="robots" content="index, follow, max-image-preview:large">
<link rel="canonical" href="${escapeHtmlAttr(canonical)}">
<link rel="icon" type="image/png" sizes="192x192" href="/icon-192.png">
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<link rel="apple-touch-icon" href="/icon-192.png">
<link rel="manifest" href="/manifest.json">
<meta name="theme-color" content="#0e0b1a">
<meta name="mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-title" content="Gimboot">
<meta name="apple-mobile-web-app-status-bar-style" content="black-translucent">
<meta property="og:type" content="website">
<meta property="og:site_name" content="${escapeHtmlAttr(SITE_NAME)}">
<meta property="og:locale" content="id_ID">
<meta property="og:title" content="${escapeHtmlAttr(title)}">
<meta property="og:description" content="${escapeHtmlAttr(description)}">
<meta property="og:url" content="${escapeHtmlAttr(canonical)}">
<meta property="og:image" content="${escapeHtmlAttr(imageUrl)}">
<meta property="og:image:alt" content="${escapeHtmlAttr(`${category.name} — ${SITE_NAME}`)}">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="${escapeHtmlAttr(title)}">
<meta name="twitter:description" content="${escapeHtmlAttr(description)}">
<meta name="twitter:image" content="${escapeHtmlAttr(imageUrl)}">
<meta name="twitter:image:alt" content="${escapeHtmlAttr(`${category.name} — ${SITE_NAME}`)}">
<link rel="stylesheet" href="/css/style.css">
${jsonLdHtml}
</head>
<body>
${siteHeaderHtml()}
<main class="category-page">
  <nav class="game-seo__breadcrumb" aria-label="Breadcrumb">
    <ol>
      <li><a href="/">Beranda</a></li>
      <li aria-current="page">${escapeHtml(category.name)}</li>
    </ol>
  </nav>

  <section class="category-intro" aria-labelledby="category-title">
    <h1 id="category-title">${escapeHtml(category.h1)}</h1>
    <p class="game-seo__answer-first">${escapeHtml(category.answerFirst)}</p>
    ${editorialHtml}
  </section>

  <section class="category-games" aria-labelledby="category-games-title">
    <h2 id="category-games-title">Daftar Game ${escapeHtml(category.name)} (${total})</h2>
    <div class="game-grid category-grid">
      ${gridHtml}
    </div>
  </section>

  ${categoryNav}

  <p class="category-back"><a href="/">Lihat semua game gratis di ${escapeHtml(SITE_NAME)}</a></p>
</main>
${siteFooterHtml()}
</body>
</html>`;
}

/** Concise Markdown for `/llms.txt`. */
export function buildLlmsTxt(localGames = [], origin = SITE_ORIGIN) {
  const categoryLines = CATEGORIES.map(
    (category) =>
      `- [${category.name}](${categoryCanonicalUrl(category.slug, origin)}): ${category.metaDescription}`
  ).join('\n');

  const localLines = (localGames || [])
    .filter((game) => game && game.id && game.title)
    .map(
      (game) =>
        `- [${game.title}](${gameCanonicalUrl(game, origin)}): ${game.category || 'Game'} lokal Gimboot, gratis dimainkan di browser tanpa install.`
    )
    .join('\n');

  return `# ${SITE_NAME}

> ${SITE_DESCRIPTION}

## Halaman Utama
- [Gimboot — Game Online Gratis Tanpa Install](${origin}/)

## Kategori
${categoryLines}

## Game Lokal
${localLines}

## Sitemap
- [Sitemap Gimboot](${origin}/sitemap.xml)
`;
}

export { RELATED_GAMES_LIMIT };
