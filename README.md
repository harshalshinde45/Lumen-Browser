# Lumen Browser 2.0

A genuine desktop web browser built with **Electron (`WebContentsView`)**, **React 19**, **TypeScript**, **Vite (`electron-vite`)**, **Tailwind CSS**, and **SQLite (`node:sqlite`)**.

Lumen renders real web pages using Chromium's native `WebContentsView` engine (no iframes, no deprecated `BrowserView`, no `<webview>` tags) with strict process isolation (`contextIsolation: true`, `nodeIntegration: false`, `sandbox: true`) and validated IPC.

## Key Features

- **Genuine Chromium Web Engine (Phase 1)**: Full-viewport native desktop window on macOS & Windows/Linux with `WebContentsView` rendering, native error pages, and zero Node.js leakage into web content.
- **Tab & Navigation Engine (Phase 2)**: Multi-window (`Cmd/Ctrl+N`), Back/Forward/Reload/Stop, drag-and-drop tab reordering, tab pinning, muting, tab groups, Restore Closed Tab (`Cmd/Ctrl+Shift+T`), idle & manual tab suspension, and session restoration across restarts.
- **SQLite Persistence (Phase 3)**: WAL-mode SQLite database with versioned migrations for browsing history (date-filtered), search history, deduplicated bookmarks + folders, Netscape HTML/JSON bookmark import & export, workspaces, preferences, shortcuts, tasks, and notes.
- **Isolated Profiles & Workspaces (Phase 4)**: True per-profile Electron session partitions (`persist:lumen-profile-<id>`) + dedicated SQLite databases, workspace-scoped tab collections, and RAM-only Private Browsing windows (`Cmd/Ctrl+Shift+N`).
- **Downloads & Browser Tools (Phase 5)**: Native `will-download` interception with live speed/progress, pause/resume/cancel/retry, Reveal in Finder, Find in Page (`Cmd/Ctrl+F`), Page Zoom (`Cmd/Ctrl +/-/0`), Print (`Cmd/Ctrl+P`), Save as PDF, View Page Source, and native web context menus.
- **Security & Privacy (Phase 6)**: EasyList/EasyPrivacy tracker & ad blocker (`@ghostery/adblocker-electron`) with live Privacy Shield counter & site allowlist, native OS site permission prompts, cookie/site-data manager, and OS Keychain-encrypted Password Vault (`safeStorage`).
- **Real Chromium Extension Support (Phase 7)**: Load unpacked local MV2/MV3 Chromium extensions via Electron `session.extensions`, toggle enable/disable, inspect permissions, and open extension popups.
- **Distinctive Lumen Features (Phase 8)**:
  - **Split View (`Cmd/Ctrl+Shift+S`)**: Render two independent websites side-by-side with `40/60`, `50/50`, `60/40` ratios and pane swap.
  - **Focus Mode (`Cmd/Ctrl+Shift+F`)**: Distraction-free minimal chrome.
  - **Quick Commands & Unified Search (`Cmd/Ctrl+K`)**: Keyboard command palette searching across open tabs, bookmarks, history, and browser actions.
  - **Session Snapshots**: Save and restore complete multi-tab sessions in SQLite.
  - **Resource Monitor**: Live OS process RAM/CPU metrics per tab with one-click tab suspension.
  - **Smart Reader (`Cmd/Ctrl+Shift+R`)**: Clean distraction-free article reader with Dark/Sepia/Light themes and font scaling.
  - **Vertical Tabs & Customization Studio**: Switch between horizontal and sidebar vertical tabs with tab search, themes, accent colors, wallpapers, and widget toggles.
  - **Intelligent Workspace Organizer**: User-approved domain/topic tab grouping suggestions.

## Architecture

```text
src/
├── main/           # Electron Main Process (WindowManager, TabManager, SQLite, Security, Downloads, Extensions)
├── preload/        # Sandboxed contextBridge exposing window.lumen
├── shared/         # IPC channels, TypeScript contracts, URL/search parser, workspace classifier
└── renderer/       # React 19 + Tailwind CSS browser chrome, toolbar, sidebar, internal pages
```

## Keyboard Shortcuts

| Action | macOS | Windows / Linux |
|---|---|---|
| Quick Commands & Unified Search | `Cmd + K` | `Ctrl + K` |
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

## Development & Running

```bash
# Install dependencies
npm install

# Run in development mode (Electron desktop app with HMR)
npm run dev

# Build production bundles (main, preload, renderer)
npm run build

# Build and launch production desktop browser
npm start
```

## Testing & Benchmarks

```bash
# TypeScript strict typecheck (Main + Preload + Renderer)
npm run typecheck

# ESLint across src/ and tests/
npm run lint

# Unit & SQLite repository tests (Vitest)
npm test

# Live Electron E2E test suite across all 8 phases (Playwright + Electron)
npm run test:e2e

# Live performance & 5/10/20/30-tab memory benchmark
npm run benchmark
```

## Phase Reports

Detailed implementation, test, and limitation reports for every phase are stored in `docs/phase-reports/`:
- [Phase 1 — Desktop Browser Foundation](docs/phase-reports/phase-1.md)
- [Phase 2 — Navigation & Tab Engine](docs/phase-reports/phase-2.md)
- [Phase 3 — SQLite Persistence](docs/phase-reports/phase-3.md)
- [Phase 4 — Workspaces & Profiles](docs/phase-reports/phase-4.md)
- [Phase 5 — Downloads & Browser Tools](docs/phase-reports/phase-5.md)
- [Phase 6 — Security & Privacy](docs/phase-reports/phase-6.md)
- [Phase 7 — Extension Support](docs/phase-reports/phase-7.md)
- [Phase 8 — Distinctive Features & Benchmarks](docs/phase-reports/phase-8.md)
