import { getSettings } from './lib/common.js';

const params = new URLSearchParams(location.search);
const originalUrl = params.get('url') || '';
const platform = params.get('platform') || '';
const kind = params.get('kind') || '';

const QUOTES = [
  "Discipline is choosing between what you want now and what you want most.",
  "The cost of your good habits is in the present. The cost of your bad habits is in the future.",
  "You don't have to be great to start, but you have to start to be great.",
  "Amateurs sit and wait for inspiration. The rest of us just get up and go to work.",
  "Focus is saying no to a thousand good ideas.",
  "Your future self is watching you right now through your memories."
];

document.getElementById('quote').textContent = '"' + QUOTES[Math.floor(Math.random()*QUOTES.length)] + '"';
document.getElementById('site').textContent = platform || '—';
document.getElementById('kind').textContent = kind || 'short-form';

(async () => {
  const s = await getSettings();
  document.getElementById('today').textContent = s.stats.today || 0;
  document.getElementById('total').textContent = s.stats.blocked || 0;
  document.getElementById('phrase').textContent = s.frictionPhrase || 'I will stop scrolling';
})();

document.getElementById('goBack').addEventListener('click', () => {
  const ref = document.referrer || '';
  const isShort = /\/shorts(\/|$)|\/reels?(\/|$)|\/reel(\/|$)/i.test(ref);
  // Prefer the page that led here, unless it is itself a short-form URL.
  if (ref && !isShort) {
    location.href = ref;
    return;
  }
  // Otherwise bail out to a neutral page so we never land back in the feed.
  chrome.tabs?.update?.({ url: 'https://www.google.com' }) ||
    (location.href = 'https://www.google.com');
});

const allowBtn = document.getElementById('allowOnce');
const friction = document.getElementById('friction');
const typed = document.getElementById('typed');
const unlock = document.getElementById('unlock');
const phraseEl = document.getElementById('phrase');

allowBtn.addEventListener('click', () => {
  friction.classList.remove('hidden');
  typed.focus();
});

let targetPhrase = '';
getSettings().then(s => { targetPhrase = s.frictionPhrase || 'I will stop scrolling'; });

typed.addEventListener('input', () => {
  unlock.disabled = (typed.value.trim() !== targetPhrase);
});

unlock.addEventListener('click', async () => {
  if (typed.value.trim() !== targetPhrase) return;
  const host = (() => { try { return new URL(originalUrl).hostname; } catch { return ''; } })();
  if (!host) return;
  const s = await getSettings();
  await chrome.runtime.sendMessage({ type: 'grantAllowOnce', host, minutes: s.allowOnceMinutes });
  if (originalUrl) location.replace(originalUrl);
});

document.getElementById('settings').addEventListener('click', (e) => {
  e.preventDefault();
  chrome.runtime.openOptionsPage();
});

document.getElementById('disable').addEventListener('click', async (e) => {
  e.preventDefault();
  if (!confirm('Disable the blocker entirely? This removes all protection.')) return;
  const s = await getSettings();
  s.enabled = false;
  await chrome.runtime.sendMessage({ type: 'setSettings', settings: { enabled: false } });
  if (originalUrl) location.replace(originalUrl);
});
