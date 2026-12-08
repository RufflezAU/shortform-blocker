import { getSettings, isAllowedOnce } from '../lib/common.js';

const PLATFORM = 'instagram';
let settings = null, enabled = true, hideShelves = true;

async function loadSettings() {
  settings = await getSettings();
  const pcfg = settings.platforms[PLATFORM] || {};
  enabled = settings.enabled && (pcfg.enabled !== false);
  hideShelves = enabled && (pcfg.hideShelves !== false) && settings.hideShelves !== false;
}

async function redirectIfNeeded() {
  if (!enabled) return;
  const pcfg = settings?.platforms?.instagram || {};
  if (!/^\/reels?(\/|$)/.test(location.pathname)) return;
  if (pcfg.blockNav === false && settings?.blockNavigation === false) return;
  if (await isAllowedOnce(location.href)) return;
  const blocked = chrome.runtime.getURL('blocked.html') + '?url=' + encodeURIComponent(location.href) + '&platform=instagram&kind=reel';
  location.replace(blocked);
}

function hideReels(root = document) {
  if (!hideShelves) return;
  // Nav items pointing to reels
  root.querySelectorAll('a[href*="/reels/"], a[href="/reels/"], a[href*="/reel/"]').forEach(a => {
    const navItem = a.closest('nav, [role="navigation"], div') ;
    if (navItem && navItem.offsetHeight < 120) a.style.display = 'none';
    else a.style.display = 'none';
  });
  // aria-label based
  root.querySelectorAll('a[aria-label*="Reel"], a[aria-label*="reel"]').forEach(a => { a.style.display = 'none'; });
  root.querySelectorAll('svg[aria-label*="Reel"]').forEach(svg => {
    const a = svg.closest('a, button, div[role="button"]');
    if (a) a.style.display = 'none';
  });
  // Hide suggested reels sections in feed (containers with "Reels" heading)
  root.querySelectorAll('h1,h2,h3,span,div[role="heading"]').forEach(h => {
    const t = (h.textContent || '').trim().toLowerCase();
    if (t === 'reels' || t.includes('suggested reels')) {
      const section = h.closest('section, article, div[role="presentation"]') || h.parentElement;
      if (section && section !== document.body) section.style.display = 'none';
    }
  });
  // Hide any article containing a link to /reel/
  root.querySelectorAll('article').forEach(art => {
    if (art.querySelector('a[href*="/reel/"], a[href*="/reels/"]')) art.style.display = 'none';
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
  hideReels(); startObserver();
});

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init, { once: true });
init();
