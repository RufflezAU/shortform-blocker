# Notes to Reviewer

## What it does
ShortForm Blocker hides and blocks short-form content (YouTube Shorts, Facebook/Instagram Reels, TikTok, Snapchat Spotlight, Reddit Watch, X/Twitter immersive video, Pinterest video pins) to help users stop doom-scrolling. It runs 100% locally; no data is collected or transmitted.

## Permissions justification
- `storage` — save user settings, per-platform toggles, focus schedule, and blocked counters.
- `tabs` — detect tab URL changes to short-form paths and redirect.
- `webNavigation` — earlier, more reliable detection of short-form navigations (SPA).
- `declarativeNetRequest` — network-level redirect of short-form URLs to the in-extension blocked page.
- `alarms` — daily stats reset and focus-mode schedule ticks.
- `notifications` — optional focus-mode transition notifications.
- Host permissions (youtube, facebook, instagram, tiktok, reddit, snapchat, twitter/x, pinterest) — inject content scripts that remove Shorts/Reels shelves, tabs, and cards from those sites.

## Data collection
None. `data_collection_permissions.required` is set to `["none"]`. Settings live in `chrome.storage.sync` (browser-vendor sync only).

## How to test
1. Install the extension and open https://www.youtube.com/shorts (or any /shorts/ URL). You should be redirected to the blocked page.
2. Open https://www.youtube.com and confirm Shorts shelves/tabs are gone.
3. Open the popup to toggle platforms, focus mode, and view stats.
4. To test the friction unlock: on the blocked page click "Allow once (5 min)" and type the phrase "I will stop scrolling".
5. TikTok site-wide block: enable "block entire site" in the popup, then visit tiktok.com.

## Source code
All code is original and proprietary (All Rights Reserved). Source can be provided on request for review purposes. No third-party libraries or remote code are used.

## Contact
Open an issue at the project repository for any questions.
