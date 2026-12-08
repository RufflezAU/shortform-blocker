import { getSettings } from '../lib/common.js';

const PLATFORM = 'snapchat';
let settings = null, enabled = true, hideShelves = true;

async function loadSettings() {
  settings = await getSettings();
  const pcfg = settings.platforms[PLATFORM] || {};
  enabled = settings.enabled && (pcfg.enabled !== false);
  hideShelves = enabled && (pcfg.hideShelves !== false) && settings.hideShelves !== false;
}

function hide(root = document) {
  if (!hideShelves) return;
  root.querySelectorAll('a[href*="spotlight"], a[href*="Spotlight"]').forEach(a => { a.style.display = 'none'; });
  root.querySelectorAll('div, span').forEach(d => {
    const t = (d.textContent || '').trim().toLowerCase();
    if (t === 'spotlight' && d.children.length <= 2) d.style.display = 'none';
  });
}

let observer = null;
function startObserver() {
  if (observer) return;
  observer = new MutationObserver(muts => { if (!hideShelves) return; for (const m of muts) for (const n of m.addedNodes) if (n.nodeType === 1) hide(n); });
  if (document.documentElement) { observer.observe(document.documentElement, { childList: true, subtree: true }); } else { setTimeout(() => { if (document.documentElement) observer.observe(document.documentElement, { childList: true, subtree: true }); }, 50); }
}

async function init() { await loadSettings(); if (!enabled) return; hide(); startObserver(); }
chrome.storage.onChanged.addListener(async (c, a) => { if (a !== 'sync' || !c.settings) return; await loadSettings(); if (!enabled) { if (observer) { observer.disconnect(); observer = null; } return; } hide(); startObserver(); });
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init, { once: true });
init();
