import { CONFIG } from './config.js';
import {
  buildPlayUrl,
  isAllowedEmbedUrl,
  readSessionGames,
  fetchGameCatalog,
  safeImageUrl,
} from './utils.js';
import { saveRecent, toggleFavorite, isFavorite } from './state.js';

// The canonical player route is /game/{id}/. The Worker resolves the
// catalog and injects the game as meta tags, so this script never trusts
// arbitrary query-string game data (title/url/thumb) or an arbitrary ?url=
// value. Legacy /play, /game.html, ?id=, and parameter-bloated /game URLs
// are 301-redirected server-side before they reach here.
const ssrGameId = readMetaContent('gimboot-play-id');
const ssrGame = readServerGame();
const pathGameId = readGameIdFromPath(window.location.pathname);
const queryGameId = readGameIdFromQuery(window.location.search);
const gameId = ssrGameId || pathGameId || queryGameId;

let embedUrl = '';
let title = 'Game';
let category = '';
let width = null;
let height = null;
let game = null;

const els = {
  frameWrap: document.getElementById('frame-wrap'),
  iframe: document.getElementById('game-frame'),
  placeholder: document.getElementById('frame-placeholder'),
  playBtn: document.getElementById('play-btn'),
  title: document.getElementById('game-title'),
  category: document.getElementById('game-category'),
  favoriteBtn: document.getElementById('favorite-btn'),
  favoriteLabel: document.getElementById('favorite-label'),
  fullscreenBtn: document.getElementById('fullscreen-btn'),
  shareBtn: document.getElementById('share-btn'),
  shareFeedback: document.getElementById('share-feedback'),
  related: document.getElementById('related-grid'),
  relatedStatus: document.getElementById('related-status'),
  playerStatus: document.getElementById('player-status'),
};

init();

async function init() {
  if (gameId) {
    game = ssrGame && String(ssrGame.id) === String(gameId) ? ssrGame : null;

    if (!game) {
      let games;
      try {
        // Direct links can point to games fetched by Load More, so the
        // fallback lookup must search the full catalog window.
        games = await fetchGameCatalog(CONFIG.GAMES_API_ENDPOINT, CONFIG.MAX_GAME_COUNT * 2, CONFIG.LOCAL_GAMES);
      } catch (err) {
        console.error('Failed to resolve game for /game/{id}/ route:', err);
        games = CONFIG.LOCAL_GAMES;
      }

      game = (games || []).find((g) => String(g.id) === String(gameId));
    }

    if (game) {
      embedUrl = game.url;
      title = game.title;
      category = game.category;
      width = Number(game.width) || null;
      height = Number(game.height) || null;
    }
  }

  if (!embedUrl || !isAllowedEmbedUrl(embedUrl, CONFIG.ALLOWED_EMBED_HOSTS)) {
    showPlayerError();
    return;
  }

  // Fallback: if a local game was not resolved yet, look it up from
  // LOCAL_GAMES so thumb/category/width/height are available.
  if (!game && gameId) {
    const local = CONFIG.LOCAL_GAMES.find((g) => String(g.id) === String(gameId));
    if (local) {
      game = local;
      if (!embedUrl) embedUrl = local.url;
      if (!title || title === 'Game') title = local.title;
      if (!category) category = local.category;
      if (!width) width = Number(local.width) || null;
      if (!height) height = Number(local.height) || null;
    }
  }

  // The Worker's server-side renderer owns the <title> and meta tags for
  // /game?id=. Don't clobber those SEO strings here; these assignments only
  // update the visible player heading and category badge.
  els.title.textContent = title;
  els.category.textContent = category;

  const gameWidth = Number(width);
  const gameHeight = Number(height);
  if (Number.isFinite(gameWidth) && gameWidth > 0 && Number.isFinite(gameHeight) && gameHeight > 0) {
    els.frameWrap.dataset.gameWidth = String(gameWidth);
    els.frameWrap.dataset.gameHeight = String(gameHeight);
  } else {
    delete els.frameWrap.dataset.gameWidth;
    delete els.frameWrap.dataset.gameHeight;
  }
  if (width && height && height > width) {
    els.frameWrap.classList.add('frame-wrap--portrait');
  }

  els.iframe.allow = allowAttributeFor(gameId);
  els.iframe.title = title;
  setupFavorite();

  // Lazy load: don't set iframe src until the user clicks "Main Sekarang".
  // This keeps the page fast and avoids loading the game script before
  // the user actually wants to play.
  els.playBtn.addEventListener('click', () => {
    saveRecent({ id: gameId, title, category, url: embedUrl, thumb: game?.thumb || readMetaContent('gimboot-play-image') || '' });
    loadGame();
  });

  bindActions();
  loadRelatedGames();
}

function loadGame() {
  if (els.iframe.dataset.loaded === 'true') return; // already loaded
  els.iframe.dataset.loaded = 'true';
  els.iframe.src = embedUrl;
  els.iframe.hidden = false;
  els.placeholder.hidden = true;
}

function readGameIdFromQuery(search) {
  try {
    return new URLSearchParams(search).get('id')?.trim() || null;
  } catch {
    return null;
  }
}

function readGameIdFromPath(pathname) {
  const match = /^\/game\/([^/]+)\/?$/.exec(String(pathname || ''));
  if (!match) return null;
  try {
    return decodeURIComponent(match[1]).trim() || null;
  } catch {
    return null;
  }
}

function readMetaContent(name) {
  const meta = document.querySelector(`meta[name="${name}"]`);
  return meta ? meta.getAttribute('content') || null : null;
}

function readMetaNumber(name) {
  const value = Number(readMetaContent(name));
  return Number.isFinite(value) && value > 0 ? value : null;
}

function readServerGame() {
  const id = readMetaContent('gimboot-play-id');
  const url = readMetaContent('gimboot-play-url');
  if (!id || !url) return null;

  return {
    id,
    url,
    title: readMetaContent('gimboot-play-title') || 'Game',
    category: readMetaContent('gimboot-play-category') || '',
    width: readMetaNumber('gimboot-play-width'),
    height: readMetaNumber('gimboot-play-height'),
  };
}

/**
 * GameMonetize's SDK specifically calls for `monetization` and
 * `focus-without-user-activation` in the iframe's `allow` attribute.
 * Neither GamePix nor our own local games use or expect those — leaving
 * them on unconditionally just produces "unrecognized feature" console
 * warnings for every non-GameMonetize game, so the permission set is
 * chosen per source instead of being one string for everything.
 */
function allowAttributeFor(id) {
  if (String(id).startsWith('gm-')) {
    return 'autoplay; fullscreen; focus-without-user-activation; monetization';
  }
  return 'autoplay; fullscreen';
}

// The iframe is intentionally not sandboxed. Sandboxing with both
// scripts and same-origin is self-defeating (the framed page can remove its
// own sandbox) and triggers a Chromium console warning; removing same-origin
// access breaks localStorage and CORS-dependent first-party/remote game
// runtimes (e.g. module scripts and GamePix's SDK). First-party games are
// same-origin trusted assets, while third-party embeds stay isolated by their
// own origin, the exact-host allowlist, and CSP frame-src. The `allow`
// attribute still controls fullscreen/autoplay (and monetization for
// GameMonetize).

function showPlayerError() {
  els.playerStatus.hidden = false;
  els.playerStatus.replaceChildren();

  const titleElement = document.createElement('p');
  titleElement.className = 'status-title';
  titleElement.textContent = 'Tautan game ini tidak valid';

  const subtitleElement = document.createElement('p');
  subtitleElement.className = 'status-subtitle';
  subtitleElement.textContent = 'Kembali ke katalog dan pilih game untuk dimainkan.';

  const backLink = document.createElement('a');
  backLink.className = 'btn btn--primary';
  backLink.href = '/';
  backLink.textContent = 'Kembali ke Katalog';

  els.playerStatus.append(titleElement, subtitleElement, backLink);
  els.frameWrap.hidden = true;
}

function bindActions() {
  els.favoriteBtn.addEventListener('click', togglePageFavorite);
  els.fullscreenBtn.addEventListener('click', toggleFullscreen);
  document.addEventListener('fullscreenchange', updateFullscreenLabel);
  els.shareBtn.addEventListener('click', shareGame);
}

function setupFavorite() {
  if (!gameId) {
    els.favoriteBtn.hidden = true;
    return;
  }

  updateFavoriteButton(isFavorite(gameId));
}

function togglePageFavorite() {
  if (!gameId) return;

  const added = toggleFavorite({
    id: gameId,
    title,
    category,
    url: embedUrl,
    thumb: game?.thumb || readMetaContent('gimboot-play-image') || '',
  });

  updateFavoriteButton(added);
  flashShareFeedback(added ? 'Ditambahkan ke favorit!' : 'Dihapus dari favorit');
}

function updateFavoriteButton(favorited) {
  els.favoriteBtn.classList.toggle('player-favorite--active', favorited);
  els.favoriteBtn.setAttribute('aria-pressed', String(favorited));
  const label = favorited ? 'Tersimpan' : 'Favorit';
  const ariaLabel = favorited ? 'Hapus dari favorit' : 'Tambahkan ke favorit';
  els.favoriteLabel.textContent = label;
  els.favoriteBtn.setAttribute('aria-label', ariaLabel);
  els.favoriteBtn.title = ariaLabel;
  els.favoriteBtn.querySelector('.player-favorite__icon').textContent = favorited ? '\u2764' : '\u2661';
}

async function toggleFullscreen() {
  // Fullscreen the whole frame (placeholder + iframe) so Play Now remains
  // clickable even before the game is loaded. Requesting fullscreen on the
  // hidden iframe alone would show a blank/black screen and block input.
  const target = els.frameWrap;
  try {
    if (!document.fullscreenElement) {
      // If game not yet loaded, keep placeholder visible — do not auto-load,
      // the user can still press Play Now while in fullscreen.
      await target.requestFullscreen();
    } else {
      await document.exitFullscreen();
    }
  } catch (_err) {
    // Fallback: try iframe directly (older browsers may require it)
    try {
      if (!document.fullscreenElement) {
        await els.iframe.requestFullscreen();
      } else {
        await document.exitFullscreen();
      }
    } catch (e) {
      console.error('Fullscreen request failed:', e);
    }
  }
}

function updateFullscreenLabel() {
  const isFullscreen = Boolean(document.fullscreenElement);
  els.fullscreenBtn.textContent = isFullscreen ? '\u2921 Keluar Layar Penuh' : '\u2922 Layar Penuh';
}

async function shareGame() {
  const shareUrl = new URL(
    buildPlayUrl({ id: gameId, title }),
    window.location.origin
  ).toString();

  if (navigator.share) {
    try {
      await navigator.share({
        title: `${title} — Gimboot`,
        text: `Main ${title} gratis di Gimboot`,
        url: shareUrl,
      });
    } catch {
      // Person cancelled the native share sheet — nothing to do.
    }
    return;
  }

  try {
    await navigator.clipboard.writeText(shareUrl);
    flashShareFeedback('Tautan disalin!');
  } catch {
    flashShareFeedback('Salin tautan dari kolom alamat');
  }
}

function flashShareFeedback(message) {
  els.shareFeedback.textContent = message;
  els.shareFeedback.hidden = false;
  setTimeout(() => {
    els.shareFeedback.hidden = true;
  }, 2200);
}

async function loadRelatedGames() {
  // The Worker server-renders up to six related links into #related-grid.
  // Never replace that SSR block with a smaller/shuffled client list.
  if (els.related && els.related.children.length > 0) {
    if (els.relatedStatus) els.relatedStatus.hidden = true;
    return;
  }

  let games = readSessionGames(CONFIG.SESSION_CACHE_KEY);

  if (!games) {
    try {
      games = await fetchGameCatalog(CONFIG.GAMES_API_ENDPOINT, CONFIG.DEFAULT_GAME_COUNT, CONFIG.LOCAL_GAMES);
    } catch (err) {
      console.error('Failed to load related games:', err);
      els.relatedStatus.hidden = false;
      els.relatedStatus.textContent = 'Gagal memuat game terkait.';
      return;
    }
  }

  const related = games
    .filter((g) => String(g.id) !== String(gameId) && g.category === category)
    .slice(0, CONFIG.RELATED_GAMES_LIMIT);

  if (related.length === 0) {
    els.relatedStatus.hidden = false;
    els.relatedStatus.textContent = 'Belum ada game terkait di kategori ini.';
    return;
  }

  els.relatedStatus.hidden = true;
  els.related.replaceChildren(...related.map(createRelatedCardElement));
}

function createRelatedCardElement(relatedGame) {
  const link = document.createElement('a');
  // Related games are internal links: always target the canonical
  // /game/{id}/ form so crawlers never discover /play or duplicate spellings.
  link.href = buildPlayUrl(relatedGame);
  link.className = 'game-card game-card--compact';

  const thumbWrap = document.createElement('div');
  thumbWrap.className = 'game-card__thumb-wrap';
  const image = document.createElement('img');
  image.className = 'game-card__thumb';
  image.src = safeImageUrl(relatedGame.thumb, CONFIG.ALLOWED_IMAGE_HOSTS);
  image.alt = `Main Game ${String(relatedGame.title ?? '')} Gratis Tanpa Install`;
  image.loading = 'lazy';
  image.decoding = 'async';
  image.width = 512;
  image.height = 384;
  const playLabel = document.createElement('span');
  playLabel.className = 'game-card__play';
  playLabel.textContent = '\u25b6 Main';
  thumbWrap.append(image, playLabel);

  const body = document.createElement('div');
  body.className = 'game-card__body';
  const titleElement = document.createElement('p');
  titleElement.className = 'game-card__title';
  titleElement.textContent = String(relatedGame.title ?? '');
  body.appendChild(titleElement);

  link.append(thumbWrap, body);
  return link;
}
