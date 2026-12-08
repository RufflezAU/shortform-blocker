# Build Instructions — ShortForm Blocker (Firefox)

## Source layout
This repository IS the extension source. There is no build step, bundler, or transpiler.

## Requirements
- No Node.js build required for the extension itself.
- (Optional) `web-ext` for packaging/validation: `npm install -g web-ext`.

## Build environment requirements
- Operating system: Windows, macOS, or Linux.
- Node.js >= 18 (https://nodejs.org/) and npm (bundled with Node.js).
- (Optional) Python >= 3.8 for the pure-Python fallback (`build.py`).

## How to build the .xpi
From the source root:

    # Option A (recommended): web-ext
    npm install -g web-ext
    web-ext lint
    web-ext build

This produces `web-ext-artifacts/shortform_blocker-<version>.zip`, which can be renamed to `.xpi` and submitted.

    # Option B (no Node.js): pure Python
    python3 build.py

This produces `shortform-blocker-built.xpi` in the source root.

    # Option C (Windows one-click)
    build.bat

## Build scripts provided
- `build.sh` — bash (Linux/macOS/WSL). Installs web-ext if missing, lints, builds.
- `build.bat` — Windows batch equivalent.
- `build.py` — pure-Python fallback (no Node.js required).

All three scripts reproduce the exact packaged extension from this source tree.

## How to lint/validate
    web-ext lint

## How to run locally (temporary add-on)
    web-ext run --no-reload

## File overview
- manifest.json — MV3 manifest (Firefox)
- background.js — service worker (inlines lib/common.js)
- lib/common.js — shared helpers (also used by content scripts via ES module import)
- content/* — per-site content scripts + CSS
- popup/* — settings UI
- blocked.html / blocked.css / blocked.js — friction interstitial
- rules.json — declarativeNetRequest ruleset (empty base; dynamic rules at runtime)

## Notes
- Content scripts use ES module imports (`type: module`) and import `../lib/common.js`.
- The Chrome build is a sibling folder (`shortform-blocker`) with the same structure but a Chrome-targeted manifest.
- No minification or obfuscation is applied; submitted code matches the packaged extension exactly.
