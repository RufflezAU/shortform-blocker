import { getSettings, isAllowedOnce } from '../lib/common.js';

const PLATFORM = 'tiktok';
let settings = null, enabled = true;

async function loadSettings() {
  settings = await getSettings();
  const pcfg = settings.platforms[PLATFORM] || {};
  enabled = settings.enabled && (pcfg.enabled !== false);
}

function blockScreen() {
  if (document.getElementById('sfb-block')) return;
  const div = document.createElement('div');
  div.id = 'sfb-block';
  div.style.cssText = 'position:fixed;inset:0;z-index:2147483647;background:#0b0b0f;color:#fff;display:flex;flex-direction:column;align-items:center;justify-content:center;font-family:sans-serif;text-align:center;padding:24px;';
  const h1 = document.createElement('h1');
  h1.style.cssText = 'color:#e53935;font-size:32px;margin:0 0 12px';
  h1.textContent = 'TikTok blocked';
  const p = document.createElement('p');
  p.style.cssText = 'color:#a8a8b3;max-width:420px;line-height:1.5';
  p.textContent = 'Short-form content is disabled. Close this tab and get back to work.';
  div.appendChild(h1);
  div.appendChild(p);
  document.documentElement.appendChild(div);
  // stop scrolling
  document.body.style.overflow = 'hidden';
}

async function check() {
  await loadSettings();
  if (!enabled) return;
  const pcfg = settings.platforms[PLATFORM] || {};
  if (!pcfg.blockSite) return; // allow browsing if not site-block
  if (await isAllowedOnce(location.href)) return;
  blockScreen();
}

// SPA navigation
let last = location.href;
new MutationObserver(() => {
  if (location.href !== last) { last = location.href; check(); }
}).observe(document, { subtree: true, childList: true });

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', check, { once: true });
check();
setInterval(check, 2000);

chrome.storage.onChanged.addListener(async (changes, area) => {
  if (area !== 'sync' || !changes.settings) return;
  await loadSettings();
  check();
});
