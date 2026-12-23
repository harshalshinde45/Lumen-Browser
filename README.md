# Lumen Browser 2.0

A genuine desktop web browser built with **Electron (`WebContentsView`)**, **React 19**, **TypeScript**, **Vite (`electron-vite`)**, **Tailwind CSS**, and **SQLite (`node:sqlite`)**, designed around the **Lumen Aurora** dark glassmorphism design system.

Lumen renders real web pages using Chromium's native `WebContentsView` engine (no iframes, no deprecated `BrowserView`, no `<webview>` tags) with strict process isolation (`contextIsolation: true`, `nodeIntegration: false`, `sandbox: true`) and validated IPC.

## Key Features

- **Aurora Design System & Adaptive Themes**: Deep charcoal foundation (`#090A0F`) with controlled glassmorphism, subtle Aurora ambient lighting, Daylight Light theme, custom accent colors with WCAG contrast auto-adaptation, and full reduced-motion accessibility support.
- **Aurora Bento Start Page**: Asymmetric 2×2 bento layout combining central frosted search, customizable shortcuts, Frequently & Recently Visited sites, Workspace switcher & Quick Bookmarks, live Browsing Insights, and optional Weather, Tasks, Notes, and Pomodoro widgets.
- **Contextual Right Side Panel (`Cmd/Ctrl+Shift+B`)**: Collapsible right-docked panel that resizes the live `WebContentsView` cleanly alongside webpages, offering Reading List & Bookmarks, side-by-side Notes, Activity (History & Downloads), Workspace tabs, and live Page Tools.
- **Genuine Chromium Web Engine**: Full-viewport native desktop window on macOS & Windows/Linux with `WebContentsView` rendering, native error pages, interactive Site Security & Cookie Inspector, and zero Node.js leakage into web content.
- **Tab, Workspace & Spatial Canvas Engine**: Multi-window (`Cmd/Ctrl+N`) with live sibling profile sync, Back/Forward/Reload/Stop, drag-and-drop tab reordering, pinning, muting, tab groups, Restore Closed Tab (`Cmd/Ctrl+Shift+T`), idle & 1-click bulk background tab suspension, customizable Spaces (name/color/icon), and **Spatial Canvas 2.0** (`lumen://canvas`) with Tab, Bookmark, Group, and Note cards + pan/zoom persistence.
- **SQLite Persistence (`v1–v6`)**: WAL-mode SQLite database with `busy_timeout`, pre-migration backups, normalized `session_tabs` dual-read crash recovery, date-filtered history, deduplicated bookmarks + folders, Netscape HTML/JSON import & export, preferences, shortcuts, tasks, and notes.
- **Isolated Profiles & Private Browsing**: True per-profile Electron session partitions (`persist:lumen-profile-<id>`) + dedicated SQLite databases, and RAM-only Private Browsing windows (`Cmd/Ctrl+Shift+N`).
- **Downloads & Browser Tools**: Native `will-download` interception with live speed/progress, pause/resume/cancel/retry, Reveal in Finder, Find in Page (`Cmd/Ctrl+F`), Page Zoom (`Cmd/Ctrl +/-/0`), Print (`Cmd/Ctrl+P`), Save as PDF, View Page Source, and native web context menus.
- **Security & Privacy**: Disk-cached EasyList/EasyPrivacy tracker & ad blocker (`@ghostery/adblocker-electron`) with live Privacy Shield counter, 1-click Filter Update, per-site Allowlist, OS site permission prompts, cookie/site-data manager, and OS Keychain-encrypted Password Vault (`safeStorage`).
- **Real Chromium Extension Support**: Load unpacked local MV2/MV3 Chromium extensions via Electron `session.extensions`, toggle enable/disable, inspect permissions, and open extension popups.
- **Distinctive Lumen Tools**: Split View (`Cmd/Ctrl+Shift+S` with draggable ratio slider & pane swap), Focus Mode (`Cmd/Ctrl+Shift+F`), Quick Commands (`Cmd/Ctrl+K`), Session Snapshots, Resource Monitor (live RAM/CPU + bulk suspend), Smart Reader (`Cmd/Ctrl+Shift+R`), Vertical Tabs, and Intelligent Workspace Organizer.

## Architecture

```text
src/
├── main/           # Electron Main Process (WindowManager, TabManager, SQLite, Security, Downloads, Extensions)
├── preload/        # Sandboxed contextBridge exposing window.lumen
├── shared/         # IPC channels, TypeScript contracts, theme contrast math, URL/search parser, workspace classifier
└── renderer/       # React 19 + Tailwind CSS Aurora browser chrome, sidebar, contextual panel, bento start page & internal pages
```

## Keyboard Shortcuts

| Action | macOS | Windows / Linux |
|---|---|---|
| Quick Commands & Unified Search | `Cmd + K` | `Ctrl + K` |
| Toggle Contextual Side Panel | `Cmd + Shift + B` | `Ctrl + Shift + B` |
| Toggle Left Sidebar | `Cmd + B` | `Ctrl + B` |
| Focus Address Bar | `Cmd + L` | `Ctrl + L` |
| New Tab / Close Tab | `Cmd + T` / `Cmd + W` | `Ctrl + T` / `Ctrl + W` |
| Reopen Closed Tab | `Cmd + Shift + T` | `Ctrl + Shift + T` |
| New Window / Private Window | `Cmd + N` / `Cmd + Shift + N` | `Ctrl + N` / `Ctrl + Shift + N` |
| Toggle Split View | `Cmd + Shift + S` | `Ctrl + Shift + S` |
| Toggle Focus Mode | `Cmd + Shift + F` | `Ctrl + Shift + F` |
| Toggle Smart Reader | `Cmd + Shift + R` | `Ctrl + Shift + R` |
| Find in Page | `Cmd + F` | `Ctrl + F` |
| Bookmark Current Page | `Cmd + D` | `Ctrl + D` |
| Zoom In / Out / Reset | `Cmd + =` / `-` / `0` | `Ctrl + =` / `-` / `0` |
| Jump to Tab 1–8 / Last Tab | `Cmd + 1..9` | `Ctrl + 1..9` |
| Developer Tools | `Alt + Cmd + I` | `Ctrl + Shift + I` |

## Development, Packaging & Running

```bash
# Install dependencies
npm install

# Run in development mode (Electron desktop app with HMR)
npm run dev

# Build production bundles (main, preload, renderer)
npm run build

# Build and launch production desktop browser
npm start

# Package unpacked desktop app bundle (macOS/Win/Linux via electron-builder)
CSC_IDENTITY_AUTO_DISCOVERY=false npm run package:dir

# Build macOS DMG + ZIP release (requires Apple Developer ID for notarization)
npm run package:mac
```

## Testing & Benchmarks

```bash
# TypeScript strict typecheck (Main + Preload + Renderer)
npm run typecheck

# ESLint across src/ and tests/
npm run lint

# Unit & SQLite repository tests (Vitest)
npm test

# Live Electron E2E test suite (Playwright + Electron)
npm run test:e2e

# Live performance & 5/10/20/30-tab memory + suspension benchmark
npm run benchmark

# Reproducible side-by-side comparison vs locally installed Chrome & Brave
npm run benchmark:compare
```

## Phase & Release Reports

- [Phase 1–8 Original Engine Reports](docs/phase-reports/phase-8.md)
- [Phase 5 — Final Release QA, Packaging & Cross-Browser Benchmarks](docs/phase-reports/phase-5-release-qa.md)
