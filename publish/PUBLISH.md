# Publishing ShortForm Blocker

## Package ready
- Firefox (AMO): `C:\shortform-blocker-firefox\web-ext-artifacts\shortform_blocker-1.0.0.zip` (also copied to `shortform-blocker.xpi`)
- Chrome: zip the contents of `C:\shortform-blocker` (use `Compress-Archive` or web-ext build with a Chrome manifest).

Both pass validation: Firefox `web-ext lint` = 0 errors.

## A. Publish to Firefox Add-ons (AMO) — free
1. Create a developer account at https://addons.mozilla.org/developers/.
2. Click **Submit a New Add-on** → choose **On this site** (listed) or **Self-distribution** (unlisted/signed only).
3. Upload `shortform_blocker-1.0.0.zip`.
4. Fill in listing:
   - Name: ShortForm Blocker
   - Summary: (see STORE_LISTING.md)
   - Description: (see STORE_LISTING.md)
   - Categories: Productivity
   - Tags: shorts, reels, tiktok, blocker, focus
   - Privacy policy URL: host `PRIVACY.md` publicly (e.g. GitHub) and paste the URL. AMO requires a privacy policy if you use storage/permissions — we do, so provide it.
   - Support email / homepage: your email / repo URL.
5. Upload at least 1 screenshot (1280x800 recommended). Capture real ones from the running extension: blocked page + popup.
6. Choose license (e.g. MIT) and version notes.
7. Submit. AMO review typically takes a few days to a week. You'll get a signed `.xpi` back even for unlisted.

### Firefox version requirement (updated)
- `strict_min_version` is now **140.0** because AMO requires `data_collection_permissions`, which is only supported in Firefox 140+. This is unavoidable for new extensions.

### Notes for AMO review
- All `innerHTML` assignments were converted to `createElement`/`textContent` to avoid unsafe-assignment flags.
- No remote code, no eval, no analytics. Settings use `chrome.storage.sync` (local to browser vendor).
- Permissions are justified in the listing; reviewers may ask why `tabs`/`webNavigation` are needed — answer: to detect and redirect short-form URLs.

## B. Publish to Chrome Web Store
1. Pay the one-time $5 developer registration at https://chrome.google.com/webstore/devconsole.
2. Zip the contents of `C:\shortform-blocker` (manifest at zip root). You can use web-ext with a Chrome-targeted manifest or just zip manually.
3. **New item** → upload zip.
4. Fill in store listing (title, description, category, language).
5. Upload icon (128x128 already in `icons/icon128.png`) and screenshots (1280x800 or 640x400).
6. Privacy tab: declare permissions usage; provide privacy policy URL.
7. Submit for review (usually 1–3 days).

## C. Keep both builds in sync
When you update the extension, edit the source in `C:\shortform-blocker` (Chrome) and mirror changes to `C:\shortform-blocker-firefox`, then:
- Firefox: `cd shortform-blocker-firefox && npx web-ext build`
- Chrome: zip contents of `shortform-blocker`
- Bump `version` in both manifests.

## Privacy policy hosting
AMO and CWS both require a publicly reachable privacy policy URL. Quickest: create a GitHub repo, commit `PRIVACY.md`, enable GitHub Pages, and use that URL.

## Screenshots
The `screenshots/` folder contains placeholders. Replace them with real captures:
- `blocked.png` — the blocked interstitial page (open a Shorts URL to trigger it).
- `popup.png` — the extension popup (click the toolbar icon).

Capture at 1280x800 for best results.
