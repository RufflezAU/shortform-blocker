// Shared helpers used by content scripts and background.
// Kept framework-free and minimal.

const PLATFORMS = {
  youtube:   { name: 'YouTube',        hostRe: /(^|\.)youtube\.com$/i },
  facebook:  { name: 'Facebook',       hostRe: /(^|\.)facebook\.com$/i },
  instagram: { name: 'Instagram',      hostRe: /(^|\.)instagram\.com$/i },
  tiktok:    { name: 'TikTok',         hostRe: /(^|\.)tiktok\.com$/i },
  reddit:    { name: 'Reddit',         hostRe: /(^|\.)reddit\.com$/i },
  snapchat:  { name: 'Snapchat',       hostRe: /(^|\.)snapchat\.com$/i },
  twitter:   { name: 'X / Twitter',    hostRe: /(^|\.)twitter\.com$|(^|\.)x\.com$/i },
  pinterest: { name: 'Pinterest',      hostRe: /(^|\.)pinterest\.com$/i }
};

function platformForHost(host) {
  for (const [k, v] of Object.entries(PLATFORMS)) {
    if (v.hostRe.test(host)) return k;
  }
  return null;
}

const DEFAULT_SETTINGS = {
  enabled: true,
  platforms: {
    youtube:   { enabled: true, hideShelves: true, blockNav: true, redirectShortsToWatch: false },
    facebook:  { enabled: true, hideShelves: true, blockNav: true },
    instagram: { enabled: true, hideShelves: true, blockNav: true },
    tiktok:    { enabled: true, hideShelves: true, blockNav: true, blockSite: false },
    reddit:    { enabled: true, hideShelves: true, blockNav: true },
    snapchat:  { enabled: true, hideShelves: true, blockNav: true },
    twitter:   { enabled: true, hideShelves: true, blockNav: true },
    pinterest: { enabled: true, hideShelves: true, blockNav: true }
  },
  hideShelves: true,
  blockNavigation: true,
  redirectShortsToWatch: false,
  allowOnceMinutes: 5,
  frictionPhrase: 'I will stop scrolling',
  focusMode: { enabled: false, start: '22:00', end: '06:00' },
  notifications: true,
  stats: { blocked: 0, today: 0, lastReset: new Date().toDateString() }
};

async function getSettings() {
  const { settings } = await chrome.storage.sync.get('settings');
  if (!settings) return structuredClone(DEFAULT_SETTINGS);
  // merge defaults for new keys
  return deepMerge(structuredClone(DEFAULT_SETTINGS), settings);
}

async function setSettings(settings) {
  await chrome.storage.sync.set({ settings });
}

function deepMerge(base, override) {
  if (!override || typeof override !== 'object') return base;
  for (const k of Object.keys(override)) {
    if (override[k] && typeof override[k] === 'object' && !Array.isArray(override[k]) &&
        base[k] && typeof base[k] === 'object' && !Array.isArray(base[k])) {
      base[k] = deepMerge(base[k], override[k]);
    } else {
      base[k] = override[k];
    }
  }
  return base;
}

function todayKey() {
  return new Date().toDateString();
}

function inTimeRange(now, start, end) {
  // start/end "HH:MM"
  const [sh, sm] = start.split(':').map(Number);
  const [eh, em] = end.split(':').map(Number);
  const mins = now.getHours() * 60 + now.getMinutes();
  const s = sh * 60 + sm;
  const e = eh * 60 + em;
  if (s <= e) return mins >= s && mins < e;
  // wraps midnight
  return mins >= s || mins < e;
}

function escapeHtml(s) {
  return String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
}

async function isAllowedOnce(url) {
  try {
    const { allowTokens } = await chrome.storage.session.get('allowTokens');
    const tokens = allowTokens || {};
    const host = new URL(url).hostname;
    const now = Date.now();
    return Object.values(tokens).some(t => t && t.host === host && t.expires > now);
  } catch (e) {
    return false;
  }
}



const BLOCKED_PAGE = chrome.runtime.getURL('blocked.html');

function redirectTab(tabId, url) {
  try {
    chrome.scripting.executeScript({
      target: { tabId },
      func: (u) => { location.replace(u); },
      args: [url]
    }).catch(() => {
      chrome.tabs.update(tabId, { url });
    });
  } catch (e) {
    chrome.tabs.update(tabId, { url });
  }
}

// ---------- Install / defaults ----------
chrome.runtime.onInstalled.addListener(async () => {
  const { settings } = await chrome.storage.sync.get('settings');
  if (!settings) await chrome.storage.sync.set({ settings: DEFAULT_SETTINGS });
  await resetDailyIfNeeded();
  updateBadge();
});

chrome.runtime.onStartup.addListener(async () => {
  await resetDailyIfNeeded();
  updateBadge();
});

async function resetDailyIfNeeded() {
  const s = await getSettings();
  const today = todayKey();
  if (s.stats.lastReset !== today) {
    s.stats.today = 0;
    s.stats.lastReset = today;
    await setSettings(s);
  }
}

async function bumpBlocked() {
  const s = await getSettings();
  s.stats.blocked = (s.stats.blocked || 0) + 1;
  s.stats.today = (s.stats.today || 0) + 1;
  await setSettings(s);
  updateBadge();
}

function updateBadge() {
  getSettings().then(s => {
    if (!s.enabled) { chrome.action.setBadgeText({ text: '' }); return; }
    const t = s.stats.today || 0;
    chrome.action.setBadgeText({ text: t > 0 ? String(t) : '' });
    chrome.action.setBadgeBackgroundColor({ color: '#e53935' });
  }).catch(() => {});
}

// ---------- Allow-once tokens (in-memory + storage) ----------
// token: { host, platform, expires }
async function getAllowTokens() {
  const { allowTokens } = await chrome.storage.session.get('allowTokens');
  return allowTokens || {};
}
async function setAllowTokens(t) { await chrome.storage.session.set({ allowTokens: t }); }

async function isAllowedOnce(url) {
  const tokens = await getAllowTokens();
  const host = new URL(url).hostname;
  const now = Date.now();
  // clean expired
  for (const k of Object.keys(tokens)) if (tokens[k].expires < now) delete tokens[k];
  await setAllowTokens(tokens);
  return Object.values(tokens).some(t => t.host === host && t.expires > now);
}

async function grantAllowOnce(host, minutes) {
  const tokens = await getAllowTokens();
  const key = host + '_' + Date.now();
  tokens[key] = { host, expires: Date.now() + minutes * 60 * 1000 };
  await setAllowTokens(tokens);
}

// ---------- URL classification ----------
function classifyUrl(url) {
  let u;
  try { u = new URL(url); } catch { return null; }
  const host = u.hostname;
  const platform = platformForHost(host);
  if (!platform) return null;
  const path = u.pathname + u.search;
  // YouTube Shorts
  if (platform === 'youtube') {
    if (/^\/shorts(\/|$)/.test(u.pathname)) return { platform, kind: 'shorts', videoId: u.pathname.split('/')[2] };
    // shorts shelf handled in content script
  }
  if (platform === 'facebook') {
    if (/^\/reel(s)?(\/|$)/.test(u.pathname)) return { platform, kind: 'reel' };
    if (/[?&]shorts=/.test(u.search)) return { platform, kind: 'short' };
  }
  if (platform === 'instagram') {
    if (/^\/reels?(\/|$)/.test(u.pathname)) return { platform, kind: 'reel' };
    if (/^\/p\/[^/]+/.test(u.pathname) && u.search.includes('reel')) return { platform, kind: 'reel' };
  }
  if (platform === 'tiktok') {
    return { platform, kind: 'short' }; // whole site is short-form
  }
  if (platform === 'snapchat') {
    if (/spotlight/i.test(u.pathname)) return { platform, kind: 'spotlight' };
  }
  if (platform === 'reddit') {
    if (/^\/watch(\/|$)/.test(u.pathname)) return { platform, kind: 'watch' };
    if (/^\/r\/[^/]+\/s\//.test(u.pathname)) return { platform, kind: 'short' };
  }
  if (platform === 'twitter' || platform === 'x') {
    // no dedicated short url path
  }
  return null;
}

// ---------- Navigation handling ----------
async function handleNavigation(tabId, url) {
  if (!url || url.startsWith('chrome-extension://') || url.startsWith('chrome://') || url.startsWith('about:')) return;
  const s = await getSettings();
  if (!s.enabled) return;
  const info = classifyUrl(url);
  if (!info) return;
  const pcfg = s.platforms[info.platform];
  if (!pcfg || !pcfg.enabled) return;
  if (pcfg.blockNav === false && s.blockNavigation === false) return;
  // tiktok site-wide block
  if (info.platform === 'tiktok' && pcfg.blockSite) {
    // fall through to block
  } else if (info.platform === 'tiktok' && !pcfg.blockSite) {
    // only hide shelves; don't block navigation
    return;
  }
  // allow-once
  if (await isAllowedOnce(url)) return;
  // redirectShortsToWatch for youtube
  if (info.platform === 'youtube' && info.kind === 'shorts' && (pcfg.redirectShortsToWatch || s.redirectShortsToWatch)) {
    const vid = info.videoId;
    if (vid) {
      await bumpBlocked();
      redirectTab(tabId, `https://www.youtube.com/watch?v=${vid}`);
      return;
    }
  }
  // redirect to blocked page
  await bumpBlocked();
  const blockedUrl = BLOCKED_PAGE + '?url=' + encodeURIComponent(url) + '&platform=' + encodeURIComponent(info.platform) + '&kind=' + encodeURIComponent(info.kind);
  redirectTab(tabId, blockedUrl);
}

chrome.tabs.onUpdated.addListener((tabId, changeInfo, tab) => {
  if (changeInfo.url) handleNavigation(tabId, changeInfo.url);
});

// Also catch before navigate for faster block
chrome.webNavigation?.onBeforeNavigate?.addListener((details) => {
  if (details.frameId !== 0) return;
  handleNavigation(details.tabId, details.url);
}, { url: [{ urlMatches: '.*' }] });

// ---------- Messages ----------
chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
  (async () => {
    switch (msg?.type) {
      case 'getSettings': {
        sendResponse({ settings: await getSettings() });
        break;
      }
      case 'setSettings': {
        const cur = await getSettings();
        const merged = deepMerge(cur, msg.settings || {});
        await setSettings(merged);
        updateBadge();
        sendResponse({ ok: true, settings: merged });
        break;
      }
      case 'bumpBlocked': {
        await bumpBlocked();
        sendResponse({ ok: true });
        break;
      }
      case 'grantAllowOnce': {
        await grantAllowOnce(msg.host, msg.minutes || (await getSettings()).allowOnceMinutes);
        sendResponse({ ok: true });
        break;
      }
      case 'isAllowedOnce': {
        sendResponse({ allowed: await isAllowedOnce(msg.url) });
        break;
      }
      case 'resetStats': {
        const s = await getSettings();
        s.stats = { blocked: 0, today: 0, lastReset: todayKey() };
        await setSettings(s);
        updateBadge();
        sendResponse({ ok: true });
        break;
      }
      case 'focusModeCheck': {
        const s = await getSettings();
        const inFocus = s.focusMode.enabled && inTimeRange(new Date(), s.focusMode.start, s.focusMode.end);
        sendResponse({ inFocus });
        break;
      }
      default:
        sendResponse({ error: 'unknown' });
    }
  })();
  return true; // async
});

// ---------- Focus mode alarm ----------
chrome.alarms.create('focusTick', { periodInMinutes: 1 });
chrome.alarms.onAlarm.addListener(async (alarm) => {
  if (alarm.name !== 'focusTick') return;
  await resetDailyIfNeeded();
  const s = await getSettings();
  if (!s.focusMode.enabled) return;
  const inFocus = inTimeRange(new Date(), s.focusMode.start, s.focusMode.end);
  // notify on transition? keep simple: badge
  updateBadge();
  if (inFocus && s.notifications) {
    // optional: could show notification once; skip spam
  }
});

// ---------- Dynamic rules for tiktok site block (optional) ----------
async function syncDynamicRules() {
  const s = await getSettings();
  const rules = [];
  let id = 1000;
  // If tiktok blockSite enabled, block all tiktok navigation at network level
  if (s.enabled && s.platforms.tiktok?.enabled && s.platforms.tiktok?.blockSite) {
    rules.push({
      id: id++,
      priority: 1,
      action: { type: 'redirect', redirect: { url: BLOCKED_PAGE + '?url=https://www.tiktok.com/&platform=tiktok&kind=site' } },
      condition: { urlFilter: '*://*.tiktok.com/*', resourceTypes: ['main_frame'] }
    });
  }
  try {
    const existing = await chrome.declarativeNetRequest.getDynamicRules();
    await chrome.declarativeNetRequest.updateDynamicRules({
      removeRuleIds: existing.map(r => r.id),
      addRules: rules
    });
  } catch (e) {
    console.warn('DNR update failed', e);
  }
}

// sync on settings change
chrome.storage.onChanged.addListener((changes, area) => {
  if (area === 'sync' && changes.settings) syncDynamicRules();
});
syncDynamicRules();
updateBadge();
