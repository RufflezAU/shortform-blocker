import { getSettings } from '../lib/common.js';

const PLATFORM = 'reddit';
let settings = null, enabled = true, hideShelves = true;

async function loadSettings() {
  settings = await getSettings();
  const pcfg = settings.platforms[PLATFORM] || {};
  enabled = settings.enabled && (pcfg.enabled !== false);
  hideShelves = enabled && (pcfg.hideShelves !== false) && settings.hideShelves !== false;
}

function hideShorts(root = document) {
  if (!hideShelves) return;
  // Hide Watch tab / short video entries in nav
  root.querySelectorAll('a[href*="/watch"], a[href*="/watch/"]').forEach(a => {
    const nav = a.closest('nav, [role="navigation"], header') || a.parentElement;
    if (nav && nav.offsetHeight < 100) a.style.display = 'none';
  });
  // Hide posts containing v.redd.it short videos in feeds (cards with video + small height)
  root.querySelectorAll('shreddit-post, article, [data-testid="post-container"]').forEach(p => {
    const hasVideo = p.querySelector('video, shreddit-player, [data-testid="video-player"]');
    const isShort = p.querySelector('a[href*="/watch"]') || /short/i.test(p.textContent || '');
    if (hasVideo && isShort) p.style.display = 'none';
  });
  // Hide "Shorts" style shelves
  root.querySelectorAll('div').forEach(d => {
    const t = (d.textContent || '').trim().toLowerCase();
    if ((t === 'watch' || t === 'shorts') && d.children.length <= 3 && d.offsetHeight < 60) {
      d.style.display = 'none';
    }
  });
}

let observer = null;
function startObserver() {
  if (observer) return;
  observer = new MutationObserver(muts => {
    if (!hideShelves) return;
    for (const m of muts) for (const n of m.addedNodes) if (n.nodeType === 1) hideShorts(n);
  });
  if (document.documentElement) { observer.observe(document.documentElement, { childList: true, subtree: true }); } else { setTimeout(() => { if (document.documentElement) observer.observe(document.documentElement, { childList: true, subtree: true }); }, 50); }
}

async function init() {
  await loadSettings();
  if (!enabled) return;
  hideShorts();
  startObserver();
  setInterval(() => { if (hideShelves) hideShorts(); }, 2500);
}

chrome.storage.onChanged.addListener(async (changes, area) => {
  if (area !== 'sync' || !changes.settings) return;
  await loadSettings();
  if (!enabled) { if (observer) { observer.disconnect(); observer = null; } return; }
  hideShorts(); startObserver();
});

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init, { once: true });
init();
