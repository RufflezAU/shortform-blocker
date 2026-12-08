# Privacy Policy — ShortForm Blocker

**Last updated:** 2026-12-08

## Summary
ShortForm Blocker runs entirely on your device. It does not collect, transmit, sell, or share any personal data. There is no analytics, no telemetry, and no remote server.

## What the extension does
- Reads the URLs of pages you visit on supported sites (YouTube, Facebook, Instagram, TikTok, Reddit, Snapchat, X/Twitter, Pinterest) to detect and block short-form content.
- Stores your settings (toggles, schedule, stats) using your browser's built-in sync storage (`chrome.storage.sync` / `storage.local`). These may sync across your devices if you have browser sync enabled — that is handled by your browser vendor, not by us.
- Maintains a local counter of blocked items (today / total).

## Permissions used
- `storage` — save settings and stats.
- `tabs` / `webNavigation` — detect navigation to short-form URLs.
- `declarativeNetRequest` — block short-form URLs at the network level.
- `alarms` — focus-mode schedule.
- `notifications` — optional focus-mode notifications.
- Host permissions for the supported sites — required to inject the content scripts that hide Shorts/Reels shelves.

## Data we do NOT collect
- No browsing history beyond the momentary URL check.
- No account information, no cookies, no form data.
- No data is sent to any third party.

## Contact
For questions, open an issue at the project's repository.
