import { getSettings, isAllowedOnce } from '../lib/common.js';

const PLATFORM = 'facebook';
let settings = null, enabled = true, hideShelves = true;

async function loadSettings() {
  settings = await getSettings();
  const pcfg = settings.platforms[PLATFORM] || {};
  enabled = settings.enabled && (pcfg.enabled !== false);
  hideShelves = enabled && (pcfg.hideShelves !== false) && settings.hideShelves !== false;
}

async function redirectIfNeeded() {
  if (!enabled) return;
  const pcfg = settings?.platforms?.facebook || {};
  if (!/^\/reels?(\/|$)/.test(location.pathname)) return;
  if (pcfg.blockNav === false && settings?.blockNavigation === false) return;
  if (await isAllowedOnce(location.href)) return;
  const blocked = chrome.runtime.getURL('blocked.html') + '?url=' + encodeURIComponent(location.href) + '&platform=facebook&kind=reel';
  location.replace(blocked);
}

function hideReels(root = document) {
  if (!hideShelves) return;
  // Remove any anchor-driven reel cards
  root.querySelectorAll('a[href*="/reel/"], a[href*="/reels/"]').forEach(a => {
    const card = a.closest('[role="article"], [data-pagelet], div[class*="x1"], li, article') || a.parentElement;
    if (card && card !== document.body) {
      // only hide if it's a feed card, not the whole feed
      if (card.offsetHeight < window.innerHeight * 0.9) card.style.display = 'none';
    }
    a.style.display = 'none';
  });
  // Hide sections whose heading text is Reels
  root.querySelectorAll('h2, h3, span, div[role="heading"]').forEach(h => {
    const t = (h.textContent || '').trim().toLowerCase();
    if (t === 'reels' || t === 'reel' || t.startsWith('reels ') || t.includes('reels for you')) {
      const section = h.closest('[data-pagelet], section, [role="region"], article') || h.parentElement;
      if (section && section !== document.body && section.offsetHeight < window.innerHeight) {
        section.style.display = 'none';
      }
    }
  });
  // Hide the Reels tab in navigation
  root.querySelectorAll('a[aria-label*="Reel"], a[href*="/reel"]').forEach(a => {
    const nav = a.closest('nav, [role="navigation"]') || a.parentElement;
    if (nav && nav.offsetHeight < 80) a.style.display = 'none';
  });
}

let observer = null;
function startObserver() {
  if (observer) return;
  observer = new MutationObserver(muts => {
    if (!hideShelves) return;
    for (const m of muts) for (const n of m.addedNodes) if (n.nodeType === 1) hideReels(n);
  });
  if (document.documentElement) { observer.observe(document.documentElement, { childList: true, subtree: true }); } else { setTimeout(() => { if (document.documentElement) observer.observe(document.documentElement, { childList: true, subtree: true }); }, 50); }
}

async function init() {
  await loadSettings();
  if (!enabled) return;
  hideReels();
  redirectIfNeeded();
  startObserver();
  setInterval(() => { if (hideShelves) hideReels(); redirectIfNeeded(); }, 2000);
}

chrome.storage.onChanged.addListener(async (changes, area) => {
  if (area !== 'sync' || !changes.settings) return;
  await loadSettings();
  if (!enabled) { if (observer) { observer.disconnect(); observer = null; } return; }
  hideReels();
  startObserver();
});

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init, { once: true });
init();
