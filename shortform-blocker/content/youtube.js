import { getSettings, platformForHost, isAllowedOnce } from '../lib/common.js';

const PLATFORM = 'youtube';

let settings = null;
let enabled = true;
let hideShelves = true;

async function loadSettings() {
  settings = await getSettings();
  const pcfg = settings.platforms[PLATFORM] || {};
  enabled = settings.enabled && (pcfg.enabled !== false);
  hideShelves = enabled && (pcfg.hideShelves !== false) && settings.hideShelves !== false;
}

// ---------- CSS injection is handled by youtube.css; JS handles dynamic + redirect ----------
function isShortsUrl() {
  return /^\/shorts(\/|$)/.test(location.pathname);
}

async function redirectShortsIfNeeded() {
  if (!enabled) return;
  if (!isShortsUrl()) return;
  const pcfg = settings?.platforms?.youtube || {};
  if (pcfg.redirectShortsToWatch || settings?.redirectShortsToWatch) {
    const vid = location.pathname.split('/')[2];
    if (vid) {
      location.replace(`https://www.youtube.com/watch?v=${vid}`);
      return;
    }
  }
  // hard block fallback for SPA navigations
  if (pcfg.blockNav !== false && (settings?.blockNavigation !== false)) {
    if (await isAllowedOnce(location.href)) return;
    const blocked = chrome.runtime.getURL('blocked.html') + '?url=' + encodeURIComponent(location.href) + '&platform=youtube&kind=shorts';
    location.replace(blocked);
  }
}

// ---------- Selectors to remove ----------
const SHELF_SELECTORS = [
  'ytd-rich-shelf-renderer[is-shorts]',
  'ytd-reel-shelf-renderer',
  'ytd-shorts',
  'ytd-rich-section-renderer:has(ytd-rich-shelf-renderer[is-shorts])',
  'ytd-item-section-renderer:has(ytd-reel-shelf-renderer)',
  'ytd-reel-item-renderer',
  'ytm-shorts-lockup-view-model',
  'ytm-shorts-lockup-view-model-v2',
  'ytd-video-renderer:has(a[href^="/shorts"])',
  'ytd-grid-video-renderer:has(a[href^="/shorts"])',
  'ytd-compact-video-renderer:has(a[href^="/shorts"])',
  'yt-lockup-view-model:has(a[href*="/shorts/"])'
];

const GUIDE_SELECTORS = [
  'ytd-guide-entry-renderer:has(a[href="/shorts"])',
  'ytd-guide-entry-renderer:has(a[href^="/shorts"])',
  'ytd-mini-guide-entry-renderer:has(a[href="/shorts"])',
  'ytd-mini-guide-entry-renderer:has(a[href^="/shorts"])'
];

function removeNodes(root = document) {
  if (!hideShelves) return;
  const all = [...SHELF_SELECTORS, ...GUIDE_SELECTORS];
  for (const sel of all) {
    try {
      root.querySelectorAll(sel).forEach(n => n.remove());
    } catch (e) { /* :has may not be supported in older; ignore */ }
  }
  // Fallback: walk links
  root.querySelectorAll('a[href^="/shorts"]').forEach(a => {
    // remove containing card if possible
    const card = a.closest('ytd-rich-item-renderer, ytd-video-renderer, ytd-grid-video-renderer, ytd-compact-video-renderer, yt-lockup-view-model, ytd-reel-item-renderer, ytd-guide-entry-renderer, ytd-mini-guide-entry-renderer');
    if (card) card.remove();
  });
  // Remove Shorts tab text entries
  root.querySelectorAll('yt-tab-shape, tp-yt-paper-tab').forEach(tab => {
    if (/shorts/i.test(tab.textContent || '')) {
      const p = tab.closest('ytd-feed-filter-chip-bar-renderer') ? null : tab;
      // only remove guide/mini tabs, not search chips necessarily; remove if it links to shorts
      if (tab.querySelector('a[href^="/shorts"]') || tab.getAttribute('tab-id') === 'shorts') tab.remove();
    }
  });
}

let observer = null;
function startObserver() {
  if (observer) return;
  observer = new MutationObserver((mutations) => {
    if (!hideShelves) return;
    for (const m of mutations) {
      for (const n of m.addedNodes) {
        if (n.nodeType === 1) removeNodes(n);
      }
    }
  });
  if (document.documentElement) { observer.observe(document.documentElement, { childList: true, subtree: true }); } else { setTimeout(() => { if (document.documentElement) observer.observe(document.documentElement, { childList: true, subtree: true }); }, 50); }
}

function stopObserver() {
  if (observer) { observer.disconnect(); observer = null; }
}

async function init() {
  await loadSettings();
  if (!enabled) return;
  redirectShortsIfNeeded();
  removeNodes();
  startObserver();
  // periodic sweep + SPA url watch
  setInterval(() => { if (hideShelves) removeNodes(); redirectShortsIfNeeded(); }, 1500);
}

// react to settings changes
chrome.storage.onChanged.addListener(async (changes, area) => {
  if (area !== 'sync') return;
  if (changes.settings) {
    await loadSettings();
    if (!enabled) { stopObserver(); return; }
    removeNodes();
    startObserver();
    redirectShortsIfNeeded();
  }
});

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', init, { once: true });
} else {
  init();
}
// run early
init();
