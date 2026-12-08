# ShortForm Blocker

A professional Manifest V3 browser extension that blocks all short-form content — YouTube Shorts, Facebook/Instagram Reels, TikTok, Snapchat Spotlight, Reddit Watch, X/Twitter immersive video, and Pinterest video pins.

## Install (Chrome / Edge / Brave / Opera)

1. Download or clone this folder.
2. Open `chrome://extensions` (or `edge://extensions`).
3. Enable **Developer mode** (top right).
4. Click **Load unpacked** and select the `shortform-blocker` folder.
5. Pin the extension to your toolbar.

## Features

- **Network-level blocking** of short-form URLs (redirects to a friction interstitial).
- **YouTube Shorts** → blocked page, or optionally redirected to the normal watch player (removes the swipe UI). Shorts shelves, tabs, and search results are removed from every page.
- **Facebook / Instagram Reels** → Reels sections, tabs, and cards hidden; `/reel/` URLs blocked.
- **TikTok** → entire site blockable (on by default? toggle in popup).
- **Reddit Watch**, **Snapchat Spotlight**, **X/Twitter immersive video**, **Pinterest video pins** → hidden/blocked.
- **Focus mode** with a schedule (e.g. 22:00–06:00).
- **Friction unlock**: to allow a site for 5 minutes you must type a phrase ("I will stop scrolling"). Designed to break impulse loops.
- **Per-platform toggles**, stats (blocked today / total), reset.
- **Master kill switch**.

## Files

- `manifest.json` — MV3 manifest
- `background.js` — service worker: settings, navigation blocking, stats, alarms, dynamic rules
- `content/*` — per-site content scripts + CSS
- `popup/*` — settings UI
- `blocked.html` — interstitial page
- `lib/common.js` — shared helpers

## Privacy

Everything runs locally. No data leaves your browser. Settings sync via your browser's built-in sync (chrome.storage.sync) if enabled.

## Notes

- TikTok "block entire site" is off by default; enable it in the popup if you want a hard block.
- To temporarily allow a blocked site, use "Allow once" on the blocked page and type the friction phrase.
