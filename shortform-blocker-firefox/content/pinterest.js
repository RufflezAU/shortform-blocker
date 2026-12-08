import { getSettings } from '../lib/common.js';

const PLATFORM = 'pinterest';
let settings = null, enabled = true, hideShelves = true;

async function loadSettings() {
  settings = await getSettings();
  const pcfg = settings.platforms[PLATFORM] || {};
  enabled = settings.enabled && (pcfg.enabled !== false);
  hideShelves = enabled && (pcfg.hideShelves !== false) && settings.hideShelves !== false;
}

function hide(root = document) {
  if (!hideShelves) return;
  // Hide pins that contain video
  root.querySelectorAll('[data-test-id="pin"], div[class*="Pin"], article').forEach(p => {
    if (p.querySelector('video')) p.style.display = 'none';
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
