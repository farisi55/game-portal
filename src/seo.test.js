// SSR SEO / AEO integration tests for the homepage, category landing pages,
// canonical game pages, /llms.txt, real 404s, and redirect headers.
//
// Runs in the worker project (workerd) with the real static templates as the
// asset fixture so the Worker's HTMLRewriter transformations are exercised
// against the exact markup that ships to production.

import { describe, it, expect, vi, beforeEach } from 'vitest';
import worker from './index.js';
import { CATEGORIES, LOCAL_GAME_CONTENT } from './data/seo-content.js';
import indexHtml from '../index.html?raw';
import gameHtml from '../game.html?raw';
import notFoundHtml from '../404.html?raw';

const GM_XML_FIXTURE = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0"><channel>
  <item><id>100</id><title>Puzzle Adventure</title><category>Puzzle</category><url>https://html5.gamemonetize.co/pa</url><thumb>https://img.gamemonetize.com/pa.png</thumb><width>800</width><height>600</height></item>
  <item><id>200</id><title>Racing &amp; Fury</title><category>Racing</category><url>https://html5.gamemonetize.co/rf</url><thumb>https://img.gamemonetize.com/rf.png</thumb><width>1280</width><height>720</height></item>
</channel></rss>`;

const GP_JSON_FIXTURE = {
  items: [
    { id: '300', title: 'Space Explorer', category: 'adventure', url: 'https://play.gamepix.com/se', banner_image: 'https://img.gamepix.com/se.png', width: 960, height: 640 },
    { id: '400', title: 'Kicau Mania Remastered', category: 'arcade', url: 'https://play.gamepix.com/km', image: 'https://img.gamepix.com/km.png', width: 360, height: 640 },
  ],
};

const LOCAL_IDS = Object.keys(LOCAL_GAME_CONTENT);
const CATEGORY_SLUGS = CATEGORIES.map((category) => category.slug);

let fetchSpy;
let ipCounter = 0;

function createCtx() {
  return { waitUntil: vi.fn(), passThroughOnException: vi.fn() };
}

function createEnv() {
  return {
    GAMEPIX_SID: 'test-sid',
    ASSETS: {
      fetch: vi.fn(async (request) => {
        const pathname = new URL(request.url).pathname;
        if (pathname === '/' || pathname === '/index.html') {
          return new Response(indexHtml, {
            status: 200,
            headers: { 'Content-Type': 'text/html; charset=utf-8' },
          });
        }
        if (pathname === '/game' || pathname === '/game.html') {
          return new Response(gameHtml, {
            status: 200,
            headers: { 'Content-Type': 'text/html; charset=utf-8' },
          });
        }
        if (pathname === '/404' || pathname === '/404.html') {
          return new Response(notFoundHtml, {
            status: 200,
            headers: { 'Content-Type': 'text/html; charset=utf-8' },
          });
        }
        return new Response('Not found', {
          status: 404,
          headers: { 'Content-Type': 'text/plain' },
        });
      }),
    },
  };
}

async function fetchPath(path) {
  const request = new Request(`https://gimboot.com${path}`, {
    headers: {
      Accept: 'text/html',
      'CF-Connecting-IP': `10.9.0.${(ipCounter++ % 200) + 1}`,
    },
  });
  return worker.fetch(request, createEnv(), createCtx());
}

function jsonLdObjects(html) {
  return [
    ...html.matchAll(
      /<script type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/g
    ),
  ].map((match) => JSON.parse(match[1]));
}

function textContent(html) {
  return String(html)
    .replace(/<[^>]+>/g, ' ')
    .replace(/&[a-z#0-9]+;/gi, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function wordCount(text) {
  return textContent(text).split(' ').filter(Boolean).length;
}

function expectHardenedHeaders(res, { html = true } = {}) {
  const headers = res.headers;
  const csp = headers.get('content-security-policy') || '';
  expect(csp).toContain("script-src-attr 'none'");
  expect(csp).toContain("style-src 'self'");
  expect(csp).toContain("style-src-elem 'self'");
  expect(csp).toContain("style-src-attr 'none'");
  expect(csp).toContain("object-src 'none'");
  expect(csp).toContain("base-uri 'self'");
  expect(csp).toContain("frame-ancestors 'self'");
  expect(csp).toContain("form-action 'self'");
  expect(csp).toContain("connect-src 'self'");
  expect(csp).toContain('https://img.gamemonetize.com');
  expect(csp).toContain('https://img.gamepix.com');
  expect(csp).toContain('https://html5.gamemonetize.co');
  expect(csp).toContain('https://play.gamepix.com');
  expect(csp).toContain('upgrade-insecure-requests');
  if (html) {
    expect(csp).toMatch(/script-src 'nonce-[^']+' 'strict-dynamic'/);
    expect(headers.get('cross-origin-resource-policy')).toBe('same-origin');
    expect(headers.get('cross-origin-opener-policy')).toBe(
      'same-origin-allow-popups'
    );
  } else {
    expect(csp).toContain("script-src 'none'");
    expect(headers.get('cross-origin-resource-policy')).toBe('cross-origin');
  }
  expect(headers.get('x-frame-options')).toBe('DENY');
  expect(headers.get('x-content-type-options')).toBe('nosniff');
  expect(headers.get('referrer-policy')).toBe('strict-origin-when-cross-origin');
  expect(headers.get('permissions-policy')).toBe(
    'camera=(), microphone=(), geolocation=()'
  );
  expect(headers.get('x-permitted-cross-domain-policies')).toBe('none');
  expect(headers.get('strict-transport-security')).toContain('max-age=31536000');
  expect(headers.get('cross-origin-embedder-policy')).toBe(null);
  return csp;
}

function expectNonceSync(body, csp, { allowEmpty = false } = {}) {
  const nonce = (csp.match(/'nonce-([^']+)'/) || [])[1];
  expect(nonce).toBeTruthy();
  const scripts = [...body.matchAll(/<script\b[^>]*>/g)].map((m) => m[0]);
  if (!allowEmpty) expect(scripts.length).toBeGreaterThan(0);
  for (const tag of scripts) expect(tag).toContain(`nonce="${nonce}"`);
  return nonce;
}

beforeEach(() => {
  const store = new Map();
  globalThis.caches = {
    default: {
      match: vi.fn(async (req) => store.get(typeof req === 'string' ? req : req.url) || null),
      put: vi.fn(async (req, response) => {
        store.set(typeof req === 'string' ? req : req.url, response);
      }),
    },
  };
  fetchSpy = vi.fn(async (input) => {
    const url = String(input?.url || input);
    if (url.includes('gamemonetize.com')) {
      return new Response(GM_XML_FIXTURE, {
        status: 200,
        headers: { 'Content-Type': 'application/xml' },
      });
    }
    if (url.includes('gamepix.com')) {
      return new Response(JSON.stringify(GP_JSON_FIXTURE), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      });
    }
    return new Response('Not found', { status: 404 });
  });
  globalThis.fetch = fetchSpy;
});

describe('Homepage SSR (/): SEO, AEO, structured data, and security', () => {
  it('renders the full Indonesian homepage shell with one H1 and complete OG/Twitter tags', async () => {
    const res = await fetchPath('/');
    const body = await res.text();

    expect(res.status).toBe(200);
    expect(res.headers.get('content-type')).toContain('text/html');
    expect(body).toMatch(/<html[^>]*lang="id"/i);
    expect(body).toContain(
      '<title>Gimboot — Main Game Online Gratis Tanpa Install di Browser</title>'
    );
    const h1s = [...body.matchAll(/<h1\b[^>]*>([\s\S]*?)<\/h1>/gi)];
    expect(h1s).toHaveLength(1);
    expect(textContent(h1s[0][1])).toBe('Gimboot — Game Online Gratis Tanpa Install');

    expect((body.match(/name="description"/g) || [])).toHaveLength(1);
    expect(body).toContain(
      '<meta name="description" content="Gimboot adalah portal game online gratis berbahasa Indonesia. Mainkan game HTML5 dan game lokal pilihan langsung di browser tanpa install atau daftar akun.">'
    );
    expect(body).toContain('<meta property="og:locale" content="id_ID">');
    expect(body).toContain(
      '<meta property="og:title" content="Gimboot — Main Game Online Gratis Tanpa Install di Browser">'
    );
    expect(body).toContain('<meta property="og:description"');
    expect(body).toContain('<meta property="og:url" content="https://gimboot.com/">');
    expect(body).toContain(
      '<meta property="og:image" content="https://gimboot.com/icon-512.png">'
    );
    expect(body).toContain('<meta name="twitter:card" content="summary_large_image">');
    expect(body).toContain('<link rel="canonical" href="https://gimboot.com/">');
    expect((body.match(/rel="canonical"/g) || [])).toHaveLength(1);
    expect((body.match(/name="robots"/g) || [])).toHaveLength(1);

    // Visible "Tentang Gimboot" block on SSR, ~150–200 words.
    const about = body.match(
      /<section class="home-about"[\s\S]*?<p>([\s\S]*?)<\/p>/
    );
    expect(about).toBeTruthy();
    const aboutWords = wordCount(about[1]);
    expect(aboutWords).toBeGreaterThanOrEqual(150);
    expect(aboutWords).toBeLessThanOrEqual(200);
  });

  it('renders the homepage category nav in English below the catalog grid (not duplicated above it)', async () => {
    const res = await fetchPath('/');
    const body = await res.text();

    const gridIndex = body.indexOf('<div class="game-grid" id="game-grid">');
    const loadMoreIndex = body.indexOf('<div class="load-more-wrap" id="load-more-wrap"');
    const categoryIndex = body.indexOf('<nav class="category-nav"');
    const aboutIndex = body.indexOf('<section class="home-about"');

    expect(gridIndex).toBeGreaterThan(-1);
    expect(loadMoreIndex).toBeGreaterThan(gridIndex);
    expect(categoryIndex).toBeGreaterThan(loadMoreIndex);
    expect(aboutIndex).toBeGreaterThan(categoryIndex);

    const navMatch = body.match(
      /<nav class="category-nav" aria-label="Game categories">[\s\S]*?<\/nav>/
    );
    expect(navMatch).toBeTruthy();
    const nav = navMatch[0];
    expect(nav).toContain(
      '<h2 class="category-nav__title">Game Categories</h2>'
    );
    expect(nav).not.toContain('Kategori Game');
    expect(nav).not.toContain('Game Indonesia<');
    expect(nav).not.toContain('Kartu<');
    expect(nav).not.toContain('Balap<');
    for (const label of [
      'Indonesian Games',
      'Arcade',
      'Puzzle',
      'Card Games',
      'Racing',
      'Multiplayer',
    ]) {
      expect(nav).toContain(`>${label}</a>`);
    }
    for (const slug of CATEGORY_SLUGS) {
      expect(nav).toContain(`href="/kategori/${slug}/"`);
    }

    // The tab-bar genre menu is the only category navigation above the grid.
    const aboveGrid = body.slice(0, gridIndex);
    expect(aboveGrid).not.toContain('class="category-nav"');
  });

  it('server-renders the catalog grid with the 7 local games first, semantic anchors, and no inline style/event handlers', async () => {
    const res = await fetchPath('/');
    const body = await res.text();

    const cardHrefs = [
      ...body.matchAll(/class="game-card game-card__link" href="([^"]+)"/g),
    ].map((match) => match[1]);
    expect(cardHrefs.slice(0, 7)).toEqual(
      LOCAL_IDS.map((id) => `/game/${id}/`)
    );
    expect(cardHrefs.length).toBeGreaterThanOrEqual(10);
    for (const href of cardHrefs) expect(href).toMatch(/^\/game\/[^/]+\/$/);

    expect(body).not.toMatch(/\sstyle\s*=\s*["']/i);
    expect(body).not.toMatch(/\son[a-z]+\s*=\s*["']/i);

    for (const slug of CATEGORY_SLUGS) {
      expect(body).toContain(`href="/kategori/${slug}/"`);
    }

    // Thumbnails: explicit dimensions, LCP eager, below-the-fold lazy+async.
    const grid = body.match(
      /<div class="game-grid" id="game-grid">([\s\S]*?)<\/div>\s*<div class="status-block"/
    );
    expect(grid).toBeTruthy();
    const imgs = [...grid[1].matchAll(/<img\b[^>]*>/g)].map((m) => m[0]);
    expect(imgs.length).toBeGreaterThanOrEqual(10);
    for (const tag of imgs) {
      expect(tag).toMatch(/width="\d+"/);
      expect(tag).toMatch(/height="\d+"/);
      expect(tag).toContain('decoding="async"');
    }
    expect(imgs[0]).toContain('loading="eager"');
    expect(imgs[0]).toContain('fetchpriority="high"');
    for (const tag of imgs.slice(1)) expect(tag).toContain('loading="lazy"');
  });

  it('emits exactly WebSite + Organization JSON-LD with no FAQPage/HowTo and no invented sameAs', async () => {
    const res = await fetchPath('/');
    const body = await res.text();
    const objects = jsonLdObjects(body);

    expect(objects).toHaveLength(2);
    const website = objects.find((item) => item['@type'] === 'WebSite');
    const organization = objects.find((item) => item['@type'] === 'Organization');
    expect(website).toBeTruthy();
    expect(website.url).toBe('https://gimboot.com/');
    expect(website.inLanguage).toBe('id');
    expect(organization).toBeTruthy();
    expect(organization.url).toBe('https://gimboot.com/');
    expect(organization.sameAs).toBeUndefined();
    expect(organization.logo.url).toBe('https://gimboot.com/icon-512.png');

    expect(body).not.toContain('FAQPage');
    expect(body).not.toContain('HowTo');

    // Escaped inline JSON-LD cannot break out of its script element.
    for (const raw of [
      ...body.matchAll(
        /<script type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/g
      ),
    ].map((m) => m[1])) {
      expect(raw).not.toContain('</script');
      expect(raw).not.toContain('<');
    }
  });

  it('uses a fresh CSP nonce per request and stamps every script in sync', async () => {
    const first = await fetchPath('/');
    const second = await fetchPath('/');
    const firstBody = await first.text();
    const secondBody = await second.text();

    const csp = expectHardenedHeaders(first);
    const csp2 = second.headers.get('content-security-policy') || '';
    const nonce1 = expectNonceSync(firstBody, csp);
    const nonce2 = expectNonceSync(secondBody, csp2);
    expect(nonce1).not.toBe(nonce2);

    // Same nonce synchronisation for the second response header as well.
    expect(csp2).toContain(`'nonce-${nonce2}'`);
    expect(firstBody).not.toMatch(/\sstyle\s*=\s*["']/i);
    expect(firstBody).not.toMatch(/\son[a-z]+\s*=\s*["']/i);
  });
});

describe('Category landing pages (/kategori/<slug>/)', () => {
  it('renders all six categories with unique metadata, editorial copy, JSON-LD, and the full SSR game grid', async () => {
    const titles = new Set();
    const descriptions = new Set();
    const bodies = new Map();

    for (const category of CATEGORIES) {
      const res = await fetchPath(`/kategori/${category.slug}/`);
      const body = await res.text();
      bodies.set(category.slug, body);

      expect(res.status).toBe(200);
      expect(body).toMatch(/<html[^>]*lang="id"/i);
      expect(body).toContain(
        `<link rel="canonical" href="https://gimboot.com/kategori/${category.slug}/">`
      );
      expect((body.match(/rel="canonical"/g) || [])).toHaveLength(1);

      const title = body.match(/<title>([^<]+)<\/title>/)[1];
      const description = body.match(/<meta name="description" content="([^"]+)"/)[1];
      titles.add(title);
      descriptions.add(description);
      expect(body).toContain(`<meta property="og:title" content="${title}">`);
      expect(body).toContain(
        `<meta property="og:url" content="https://gimboot.com/kategori/${category.slug}/">`
      );
      expect(body).toContain('<meta property="og:locale" content="id_ID">');
      expect(body).toContain('<meta property="og:description"');
      expect(body).toContain(
        '<meta property="og:image" content="https://gimboot.com/icon-512.png">'
      );
      expect(body).toContain('<meta name="twitter:card" content="summary_large_image">');
      expect(body).toContain(
        '<meta name="robots" content="index, follow, max-image-preview:large">'
      );

      const h1s = [...body.matchAll(/<h1\b[^>]*>([\s\S]*?)<\/h1>/gi)];
      expect(h1s).toHaveLength(1);
      expect(textContent(h1s[0][1])).toBe(category.h1);

      const answer = body.match(
        /<p class="game-seo__answer-first">([\s\S]*?)<\/p>/
      );
      expect(answer).toBeTruthy();
      const answerWords = wordCount(answer[1]);
      expect(answerWords).toBeGreaterThanOrEqual(40);
      expect(answerWords).toBeLessThanOrEqual(60);

      const introHtml = body.match(
        /<section class="category-intro"[\s\S]*?<\/section>/
      )[0];
      const editorials = [
        ...introHtml.matchAll(
          /<p(?! class="game-seo__answer-first")[^>]*>([\s\S]*?)<\/p>/g
        ),
      ];
      const editorialWords = wordCount(
        editorials.map((match) => match[1]).join(' ')
      );
      expect(editorialWords).toBeGreaterThanOrEqual(300);

      // Semantic breadcrumb + cross-navigation between categories.
      expect(body).toMatch(
        /<nav class="game-seo__breadcrumb"[\s\S]*?<ol>[\s\S]*?<li><a href="\/">Beranda<\/a><\/li>[\s\S]*?<li aria-current="page">/
      );
      for (const other of CATEGORY_SLUGS) {
        expect(body).toContain(`href="/kategori/${other}/"`);
      }

      // SSR grid contains every game for this category using canonical links.
      const cardHrefs = [
        ...body.matchAll(/class="game-card game-card__link" href="([^"]+)"/g),
      ].map((match) => match[1]);
      expect(cardHrefs.length).toBeGreaterThanOrEqual(1);
      for (const href of cardHrefs) expect(href).toMatch(/^\/game\/[^/]+\/$/);
      if (category.slug === 'game-indonesia') {
        expect([...cardHrefs].sort()).toEqual(
          LOCAL_IDS.map((id) => `/game/${id}/`).sort()
        );
      }
      const expectedLocalByCategory = {
        arcade: ['/game/local-kicau-mania/', '/game/local-ayo-kopdes/', '/game/local-mobil-mbg/', '/game/local-kejar-koruptor/'],
        balap: ['/game/local-mobil-mbg/'],
        kartu: ['/game/local-solitaire/'],
        multiplayer: ['/game/local-moba/'],
        puzzle: ['/game/local-pawzle-maze/'],
      };
      for (const href of expectedLocalByCategory[category.slug] || []) {
        expect(cardHrefs).toContain(href);
      }
      const grid = body.match(
        /<div class="game-grid category-grid">([\s\S]*?)<\/section>/
      );
      expect(grid).toBeTruthy();
      expect((grid[1].match(/<img\b[^>]*>/g) || []).length).toBe(cardHrefs.length);

      // Three JSON-LD objects: CollectionPage + ItemList + BreadcrumbList.
      const objects = jsonLdObjects(body);
      const types = objects.map((item) => item['@type']);
      expect(types).toEqual([
        'CollectionPage',
        'ItemList',
        'BreadcrumbList',
      ]);
      expect(body).not.toContain('FAQPage');
      expect(body).not.toContain('HowTo');
      const itemList = objects[1];
      expect(itemList.itemListElement).toHaveLength(cardHrefs.length);
      expect(itemList.numberOfItems).toBe(cardHrefs.length);
      expect(itemList.itemListElement.map((entry) => entry.url)).toEqual(
        cardHrefs.map((href) => `https://gimboot.com${href}`)
      );

      expect(body).not.toMatch(/\sstyle\s*=\s*["']/i);
      expect(body).not.toMatch(/\son[a-z]+\s*=\s*["']/i);

      const csp = expectHardenedHeaders(res);
      expectNonceSync(body, csp);
    }

    expect(titles.size).toBe(CATEGORIES.length);
    expect(descriptions.size).toBe(CATEGORIES.length);
    expect(bodies.size).toBe(CATEGORIES.length);
  });

  it('301s slashless and query-string category URLs to the absolute canonical trailing-slash URL', async () => {
    for (const path of ['/kategori/arcade', '/kategori/arcade/?utm_source=x']) {
      const res = await fetchPath(path);
      expect(res.status).toBe(301);
      expect(res.headers.get('location')).toBe(
        'https://gimboot.com/kategori/arcade/'
      );
      expect(res.headers.get('x-frame-options')).toBe('DENY');
      expect(res.headers.get('content-security-policy')).toContain(
        "script-src 'none'"
      );
    }
  });

  it('404s unknown, malformed, or extra-segment category paths with full headers', async () => {
    for (const path of [
      '/kategori/tidak-ada/',
      '/kategori/tidak-ada',
      '/kategori/arcade/extra/',
      '/kategori/tanpa-iklan/',
    ]) {
      const res = await fetchPath(path);
      const body = await res.text();
      expect(res.status).toBe(404);
      expect(res.headers.get('location')).toBe(null);
      expect(res.headers.get('x-robots-tag')).toContain('noindex');
      expect(body).toMatch(/<html[^>]*lang="id"/i);
      expect(body).not.toContain('rel="canonical"');
      expectHardenedHeaders(res);
    }
  });

  it('301s bare /kategori and /kategori/ back to the catalog root', async () => {
    for (const path of ['/kategori', '/kategori/']) {
      const res = await fetchPath(path);
      expect(res.status).toBe(301);
      expect(res.headers.get('location')).toBe('https://gimboot.com/');
    }
  });
});

describe('/llms.txt', () => {
  it('serves concise Markdown with the required discovery links and non-script CSP', async () => {
    const res = await fetchPath('/llms.txt');
    const body = await res.text();

    expect(res.status).toBe(200);
    expect(res.headers.get('content-type')).toBe('text/plain; charset=utf-8');
    expect(body.startsWith('# Gimboot')).toBe(true);
    expect(body).toContain('[Gimboot — Game Online Gratis Tanpa Install](https://gimboot.com/)');
    for (const slug of CATEGORY_SLUGS) {
      expect(body).toContain(`https://gimboot.com/kategori/${slug}/`);
    }
    for (const id of LOCAL_IDS) {
      expect(body).toContain(`https://gimboot.com/game/${id}/`);
    }
    expect(body).toContain('https://gimboot.com/sitemap.xml');
    expect(body).not.toContain('?id=');

    const csp = expectHardenedHeaders(res, { html: false });
    expect(csp).not.toContain('nonce-');
    expectNonceSyncless(body);
  });
});

function expectNonceSyncless(body) {
  expect(body).not.toContain('<script');
}

describe('Game pages (/game/<slug>/) and legacy redirects/404s', () => {
  it('renders a complete local game page with VideoGame JSON-LD, visible FAQ, semantic breadcrumb, and exactly 6 related links', async () => {
    const res = await fetchPath('/game/local-kicau-mania/');
    const body = await res.text();

    expect(res.status).toBe(200);
    expect(body).toMatch(/<html[^>]*lang="id"/i);
    expect(body).toContain('<title>Kicau Mania — Main Gratis di Gimboot</title>');
    expect(body).toContain(
      '<link rel="canonical" href="https://gimboot.com/game/local-kicau-mania/">'
    );
    expect((body.match(/rel="canonical"/g) || [])).toHaveLength(1);
    expect(body).toContain(
      '<meta property="og:url" content="https://gimboot.com/game/local-kicau-mania/">'
    );
    expect(body).toContain('<meta property="og:locale" content="id_ID">');
    expect(body).toContain('<meta name="twitter:card" content="summary_large_image">');
    expect(body).toContain(
      '<meta name="robots" content="index, follow, max-image-preview:large">'
    );
    expect(body).not.toContain('noindex, follow');

    const h1s = [...body.matchAll(/<h1\b[^>]*>([\s\S]*?)<\/h1>/gi)];
    expect(h1s).toHaveLength(1);
    expect(textContent(h1s[0][1])).toBe('Kicau Mania');

    const objects = jsonLdObjects(body);
    const videoGames = objects.filter((item) => item['@type'] === 'VideoGame');
    expect(videoGames).toHaveLength(1);
    const [videoGame] = videoGames;
    expect(videoGame.name).toBe('Kicau Mania');
    expect(videoGame.url).toBe('https://gimboot.com/game/local-kicau-mania/');
    expect(videoGame.inLanguage).toBe('id');
    expect(videoGame.applicationCategory).toBe('Game');
    expect(videoGame.operatingSystem).toBe('Any');
    expect(videoGame.gamePlatform).toBe('Web browser');
    expect(videoGame.isAccessibleForFree).toBe(true);
    expect(videoGame.genre).toBe('Arcade');
    expect(videoGame.image).toBe(
      'https://gimboot.com/games/kicau-mania/thumb.svg'
    );
    expect(videoGame.embedUrl).toBe(
      'https://gimboot.com/games/kicau-mania/index.html'
    );
    expect(videoGame.datePublished).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    expect(videoGame.publisher.name).toBe('Gimboot');
    expect(videoGame.description.length).toBeGreaterThan(80);
    expect(objects.filter((item) => item['@type'] === 'BreadcrumbList')).toHaveLength(1);
    expect(objects.some((item) => item['@type'] === 'FAQPage')).toBe(false);
    expect(objects.some((item) => item['@type'] === 'HowTo')).toBe(false);

    // Visible AEO copy: answer-first, original description, tips, FAQ.
    expect(body).toMatch(/<p class="game-seo__answer-first">/);
    expect(body).toMatch(/<p class="game-seo__overview">/);
    expect(body).toContain('Tips Bermain Kicau Mania');
    const faqCount = (body.match(/<dt>/g) || []).length;
    expect(faqCount).toBeGreaterThanOrEqual(3);
    expect(faqCount).toBeLessThanOrEqual(4);

    // Semantic breadcrumb HTML.
    expect(body).toMatch(
      /<nav class="game-seo__breadcrumb"[\s\S]*?<ol>[\s\S]*?<li><a href="\/">Beranda<\/a><\/li>[\s\S]*?<li><a href="\/kategori\/arcade\/">Arcade<\/a><\/li>[\s\S]*?<li aria-current="page">Kicau Mania<\/li>/
    );

    // "Game Serupa": exactly 6 SSR links, all canonical, no self-link.
    const related = body.match(
      /<div class="related-grid" id="related-grid">([\s\S]*?)<\/div>\s*<p class="status-subtitle" id="related-status"/
    );
    expect(related).toBeTruthy();
    const relatedHrefs = [
      ...related[1].matchAll(/<a\s[^>]*href="([^"]+)"/g),
    ].map((match) => match[1]);
    expect(relatedHrefs).toHaveLength(6);
    expect(new Set(relatedHrefs).size).toBe(6);
    expect(relatedHrefs).not.toContain('/game/local-kicau-mania/');
    for (const href of relatedHrefs) expect(href).toMatch(/^\/game\/[^/]+\/$/);
    for (const tag of [...related[1].matchAll(/<img\b[^>]*>/g)].map((m) => m[0])) {
      expect(tag).toContain('width="512"');
      expect(tag).toContain('height="384"');
      expect(tag).toContain('loading="lazy"');
      expect(tag).toContain('decoding="async"');
    }

    expect(body).not.toMatch(/\sstyle\s*=\s*["']/i);
    expect(body).not.toMatch(/\son[a-z]+\s*=\s*["']/i);
    expect(body).not.toContain('/play/');
    expect(body).not.toContain('game.html');

    const csp = expectHardenedHeaders(res);
    expectNonceSync(body, csp);
  });

  it('renders a feed game with canonical trailing-slash URL and override/category copy', async () => {
    const res = await fetchPath('/game/gm-100/');
    const body = await res.text();

    expect(res.status).toBe(200);
    expect(body).toContain('<title>Puzzle Adventure — Main Gratis di Gimboot</title>');
    expect(body).toContain(
      '<link rel="canonical" href="https://gimboot.com/game/gm-100/">'
    );
    expect(body).toContain('href="/kategori/puzzle/"');
  });

  it('301s legacy /game?id=<valid> and slashless /game/<slug> to the absolute canonical URL with security headers', async () => {
    for (const [path, expected] of [
      ['/game?id=local-kicau-mania', 'https://gimboot.com/game/local-kicau-mania/'],
      ['/game?id=gm-100&title=Ignored', 'https://gimboot.com/game/gm-100/'],
      ['/game/local-kicau-mania', 'https://gimboot.com/game/local-kicau-mania/'],
      ['/game/gm-100', 'https://gimboot.com/game/gm-100/'],
      ['/game/local-kicau-mania/?utm_source=x', 'https://gimboot.com/game/local-kicau-mania/'],
    ]) {
      const res = await fetchPath(path);
      expect(res.status).toBe(301);
      expect(res.headers.get('location')).toBe(expected);
      expectHardenedHeaders(res, { html: false });
    }
  });

  it('404s invalid game URLs with lang=id, no canonical, noindex, and hardened headers', async () => {
    for (const path of [
      '/game',
      '/game/',
      '/game?id=',
      '/game?id=slug-palsu',
      '/game/slug-palsu/',
      '/game/unknown-game-id/',
      '/game/slug-palsu',
      '/blog',
      '/pricing',
    ]) {
      const res = await fetchPath(path);
      const body = await res.text();
      const expectedStatus = path === '/game/slug-palsu' ? 301 : 404;
      expect(res.status, path).toBe(expectedStatus);
      if (expectedStatus === 404) {
        expect(res.headers.get('x-robots-tag')).toContain('noindex');
        expect(body).toMatch(/<html[^>]*lang="id"/i);
        expect(body).not.toContain('rel="canonical"');
        const csp = expectHardenedHeaders(res);
        expectNonceSync(body, csp, { allowEmpty: true });
      }
    }
  });
});
