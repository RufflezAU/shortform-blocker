// Shared helpers used by content scripts and background.
// Kept framework-free and minimal.

export const PLATFORMS = {
  youtube:   { name: 'YouTube',        hostRe: /(^|\.)youtube\.com$/i },
  facebook:  { name: 'Facebook',       hostRe: /(^|\.)facebook\.com$/i },
  instagram: { name: 'Instagram',      hostRe: /(^|\.)instagram\.com$/i },
  tiktok:    { name: 'TikTok',         hostRe: /(^|\.)tiktok\.com$/i },
  reddit:    { name: 'Reddit',         hostRe: /(^|\.)reddit\.com$/i },
  snapchat:  { name: 'Snapchat',       hostRe: /(^|\.)snapchat\.com$/i },
  twitter:   { name: 'X / Twitter',    hostRe: /(^|\.)twitter\.com$|(^|\.)x\.com$/i },
  pinterest: { name: 'Pinterest',      hostRe: /(^|\.)pinterest\.com$/i }
};

export function platformForHost(host) {
  for (const [k, v] of Object.entries(PLATFORMS)) {
    if (v.hostRe.test(host)) return k;
  }
  return null;
}

export const DEFAULT_SETTINGS = {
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

export async function getSettings() {
  const { settings } = await chrome.storage.sync.get('settings');
  if (!settings) return structuredClone(DEFAULT_SETTINGS);
  // merge defaults for new keys
  return deepMerge(structuredClone(DEFAULT_SETTINGS), settings);
}

export async function setSettings(settings) {
  await chrome.storage.sync.set({ settings });
}

export function deepMerge(base, override) {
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

export function todayKey() {
  return new Date().toDateString();
}

export function inTimeRange(now, start, end) {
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

export function escapeHtml(s) {
  return String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
}

export async function isAllowedOnce(url) {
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
