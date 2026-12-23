# Phase 5 — Final Release QA, Packaging Verification & Performance Benchmarks

**Date:** 2026-12-23  
**Platform:** `darwin (arm64)` · Electron `45.8.2` · Chromium `156.0.8078.159` · Node `24.24.0`

---

## 1. Reproducible Performance Benchmarks (`npm run benchmark`)

Measured using [scripts/benchmark.mjs](../../scripts/benchmark.mjs) with clean temporary profile storage, identical local HTTP HTML pages, and real OS process metrics (`app.getAppMetrics()`).

| Metric | Measured Result |
|---|---:|
| Cold Startup (fresh profile, launch -> DOM ready) | `1,535 ms` |
| Warm Startup (existing SQLite profile, launch -> DOM ready) | `511 ms` |
| Baseline Memory (1 New Tab) | `424.6 MB` |
| Average New Tab Creation (29 samples) | `26.8 ms` |
| Average Tab Switch Latency (10 switches) | `15.1 ms` |
| SQLite History Search (`tab-1`) | `3.0 ms` (`11` matches) |
| **5 Live Tabs** | `880.4 MB` (`9` processes) |
| **10 Live Tabs** | `1,265.2 MB` (`14` processes) |
| **20 Live Tabs** | `2,109.1 MB` (`24` processes) |
| **30 Live Tabs** | `2,774.4 MB` (`34` processes) |
| **After Suspending 29 Background Tabs** (`155 ms`) | **`554.0 MB`** (`5` processes) — **`2,220.4 MB` reclaimed (80.0%)** |

---

## 2. Cross-Browser Comparison (`npm run benchmark:compare`)

Measured on the exact same Apple Silicon macOS machine against locally installed **Google Chrome** and **Brave Browser** using [scripts/compare-browsers.mjs](../../scripts/compare-browsers.mjs) with clean temporary profiles, zero extensions, and identical local HTTP pages.

| Browser | Cold Startup | Idle Memory | 10-Tab Load & Settle | 10-Tab Memory |
|---|---:|---:|---:|---:|
| **Lumen Browser 2.0 (Electron 45)** | `1,537 ms` (Warm: `511 ms`) | `423 MB` | `1,061 ms` | `1,318 MB` |
| **Google Chrome** | `1,251 ms` | `603 MB` | `2,463 ms` | `1,391 MB` |
| **Brave Browser** | `1,094 ms` | `478 MB` | `2,678 ms` | `1,344 MB` |

**Methodology Caveats (Reported Honestly):**
- Chrome and Brave cold startup is ~285–440 ms faster than Lumen's first-run Electron launch (while Lumen's warm startup is `511 ms`).
- For the 10-tab open benchmark, Chrome and Brave await sequential Playwright `page.goto(..., domcontentloaded)` per tab while Lumen creates background `WebContentsView` tabs concurrently and settles for `800 ms`; memory totals are directly comparable across all 10 live tabs (`1,318 MB` vs `1,391 MB` vs `1,344 MB`).

---

## 3. Desktop Packaging Verification (`electron-builder`)

- Added app icon assets (`build/icon.svg`, `build/icon.png` 1024×1024) and updated [electron-builder.yml](../../electron-builder.yml) and `package.json` scripts (`package:dir`, `package:mac`, `package:win`, `package:linux`).
- Built standalone macOS ARM64 application bundle via `CSC_IDENTITY_AUTO_DISCOVERY=false npm run package:dir`:
  - Output: `dist/mac-arm64/Lumen Browser.app` (`302 MB`)
- **Live Packaged App Smoke Test**: Launched `dist/mac-arm64/Lumen Browser.app/Contents/MacOS/Lumen Browser` via Playwright Electron:
  - Verified `window.lumen.app.getInfo()` (`v2.0.0`, Electron `45.8.2`, Chromium `156.0.8078.159`).
  - Verified Aurora Dark theme (`--bg-app: #090A0F`) and Bento Start Page rendered cleanly.
  - Verified `0` console errors and `0` uncaught page errors.

---

## 4. Automated Test Matrix

- `npm run typecheck`: **PASS** (`0` errors across `tsconfig.node.json` & `tsconfig.web.json`)
- `npm run lint`: **PASS** (`0` errors across `src/` & `tests/`)
- `npm test`: **PASS — `8/8` unit suites (`28/28` tests)**
- `npm run test:e2e`: **PASS — `13/13` live Electron E2E suites (`15/15` tests)**

---

## 5. Known Limitations & Release Notes

- **macOS Code Signing & Notarization**: Unsigned local builds use `CSC_IDENTITY_AUTO_DISCOVERY=false`. Public macOS `.dmg` distribution requires an Apple Developer ID certificate and notarization credentials (`APPLE_ID`, `APPLE_APP_SPECIFIC_PASSWORD`, `APPLE_TEAM_ID`).
- **Cross-Platform Installers**: Windows NSIS (`.exe`) and Linux AppImage/DEB targets are configured in `electron-builder.yml` and should be built/verified on native Windows and Linux runners before public release.
- **Extension Support**: Unpacked MV2/MV3 Chromium extensions work via `session.extensions`; Chrome Web Store `.crx` one-click installation is not built in due to Electron platform limitations.
