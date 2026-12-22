# Phase 8 Report — Distinctive Lumen Features & Performance Benchmarks

## 1. What Was Inspected
- `src/main/engine/TabManager.ts` (`WebContentsView` bounds lifecycle, session persistence, suspension engine)
- `src/main/data/Database.ts` & `src/main/data/BrowserRepository.ts` (SQLite schema v4 and CRUD APIs)
- `src/main/window/MenuBuilder.ts`, `src/main/ipc/registerHandlers.ts`, `src/preload/index.ts`
- `src/shared/ipcChannels.ts`, `src/shared/types.ts`
- `src/renderer/components/browser/BrowserWindow.jsx`, `Toolbar.jsx`, `CustomizePanel.jsx`
- `src/renderer/components/sidebar/Sidebar.jsx`
- `src/renderer/context/BrowserContext.jsx` & `TabsContext.jsx`

## 2. What Was Implemented
1. **Split View (Genuine Dual `WebContentsView` Rendering)**:
   - Extended `TabManager` with `splitTabId`, `splitRatio`, `setSplitView()`, `setSplitRatio()`, and `swapSplitView()`.
   - Renders two independent Chromium `WebContentsView` panes simultaneously side-by-side with configurable ratios (`40/60`, `50/50`, `60/40`), pane swap, right-click tab context menu `"Open in Split View"`, `Cmd/Ctrl+Shift+S` shortcut, and a top Split Control Strip above the viewport.
2. **Focus Mode**:
   - Minimal distraction-free browsing mode (`Cmd/Ctrl+Shift+F` or Toolbar EyeOff icon) that hides the sidebar and secondary toolbar chrome while preserving Back/Forward/Reload, omnibox, and a one-click `Exit Focus` pill.
3. **Quick Commands & Unified Search (`Cmd/Ctrl+K`)**:
   - Keyboard-driven command palette searching live across **Open Tabs**, **Bookmarks**, **Browsing History**, **Browser Commands**, and fallback web search/navigation.
   - Hides native `WebContentsView` cleanly while open so the modal is never occluded.
4. **Session Snapshots (SQLite Migration v5)**:
   - Added `session_snapshots` table in SQLite (`Database.ts` v5) with full CRUD (`list`, `save`, `restore`, `delete`) and `SnapshotsPage.jsx` UI to snapshot and restore entire multi-tab sessions with tab previews.
5. **Resource Monitor (`ResourceMonitorPage.jsx`)**:
   - Uses Electron `app.getAppMetrics()` and per-tab `webContents.getOSProcessId()` to report live working-set RAM (MB), CPU %, OS PIDs, and tab status (`active`, `split`, `background`, `suspended`, `internal`), with one-click **Suspend** and **Close** controls.
6. **Smart Reader Mode (`ReaderView.jsx`)**:
   - Extracts clean article content (title, byline, site name, reading time, structured headings/paragraphs/quotes/lists) via in-page DOM extraction (`extractReaderArticle`) while stripping `<nav>`, `<aside>`, `<script>`, and `<iframe>` noise.
   - Provides adjustable typography (`14px–28px`) and `Dark / Sepia / Light` reading themes (`Cmd/Ctrl+Shift+R` or Omnibox BookOpen button).
7. **Vertical Tabs Mode & Customization Studio**:
   - Added persistent `verticalTabs` setting in Customize Studio & Quick Commands: hides the horizontal top tab strip and promotes the Sidebar into a full vertical tab manager with live **Tab Search** filtering.
8. **Intelligent Workspace Organization (User-Approved)**:
   - Deterministic, explainable domain/topic classifier (`src/shared/workspaceClassifier.ts`) presented in `WorkspaceOrganizerModal.jsx`. Tabs are never moved silently — users review and explicitly approve individual or bulk workspace moves.

## 3. Files Created
- `src/shared/workspaceClassifier.ts`
- `src/renderer/pages/Monitor/ResourceMonitorPage.jsx`
- `src/renderer/pages/Snapshots/SnapshotsPage.jsx`
- `src/renderer/components/browser/ReaderView.jsx`
- `src/renderer/components/browser/CommandPalette.jsx`
- `src/renderer/components/browser/WorkspaceOrganizerModal.jsx`
- `tests/unit/workspace-classifier.test.ts`
- `tests/e2e/phase8-lumen-features.test.ts`
- `scripts/benchmark.mjs`
- `docs/phase-reports/phase-8.md`

## 4. Files Modified
- `src/shared/ipcChannels.ts`
- `src/shared/types.ts`
- `src/main/data/Database.ts`
- `src/main/data/BrowserRepository.ts`
- `src/main/engine/TabManager.ts`
- `src/main/window/MenuBuilder.ts`
- `src/main/ipc/registerHandlers.ts`
- `src/preload/index.ts`
- `src/renderer/context/TabsContext.jsx`
- `src/renderer/context/BrowserContext.jsx`
- `src/renderer/components/browser/BrowserWindow.jsx`
- `src/renderer/components/browser/Toolbar.jsx`
- `src/renderer/components/browser/CustomizePanel.jsx`
- `src/renderer/components/sidebar/Sidebar.jsx`
- `package.json`
- `README.md`

## 5. Dependencies Added or Removed
- None (zero new runtime dependencies added in Phase 8).

## 6. Bugs Fixed
- Prevented idle/manual tab suspension from suspending a tab currently visible in the right pane of Split View.
- Cleaned up `splitTabId` automatically when the split tab or active tab is closed.
- Automatically dismissed Smart Reader view when navigating or switching tabs so stale article text is never displayed.

## 7. Tests Executed
- `npm run typecheck`
- `npm run lint`
- `npm run test` (Vitest unit & integration tests)
- `npm run test:e2e` (Playwright + Electron live desktop browser E2E suite)
- `node scripts/benchmark.mjs` (Live Electron performance & 5/10/20/30-tab memory scaling benchmark)

## 8. Test Results
- **Typecheck**: PASS (0 errors)
- **ESLint**: PASS (0 errors, 0 warnings)
- **Unit Tests**: PASS — **6/6 test files, 19/19 tests passed** (328 ms)
- **Live Electron E2E Tests**: PASS — **8/8 test files, 10/10 tests passed** (19.81 s)
  - `phase8-lumen-features.test.ts`: Verified Smart Reader article extraction & noise stripping, dual `WebContentsView` Split View pixel bounds + 60/40 ratio + pane swap, live OS PID/RAM Resource Monitor + background tab suspension, SQLite Session Snapshot save/close/restore, Quick Commands palette, Focus Mode, and Vertical Tabs.

## 9. Measured Performance Benchmarks (`darwin arm64`, Electron `45.8.2`)
Measured directly via `node scripts/benchmark.mjs` against a local HTTP server (no comparative superiority claims made against Chrome, Brave, or Firefox):

| Metric | Measured Value |
|---|---|
| Cold startup (launch → DOM ready) | **430 ms** |
| Baseline idle memory (working set) | **379.5 MB** |
| Average new tab creation latency | **23.1 ms** |
| SQLite history search latency | **3.9 ms** |
| **5 active web tabs** | **790.5 MB** (9 OS processes) |
| **10 active web tabs** | **1,243.4 MB** (14 OS processes) |
| **20 active web tabs** | **2,083.9 MB** (24 OS processes) |
| **30 active web tabs** | **2,951.6 MB** (34 OS processes) |
| **After suspending 29 background tabs** | **530.8 MB** (5 OS processes; **168 ms** suspend time; **2,420.8 MB / 82.0% reclaimed**) |

## 10. Feature Status Summary
| Feature | Status |
|---|---|
| Split View (dual Chromium `WebContentsView` panes) | Implemented and tested |
| Focus Mode (`Cmd/Ctrl+Shift+F`) | Implemented and tested |
| Quick Commands & Unified Search (`Cmd/Ctrl+K`) | Implemented and tested |
| Session Snapshots (SQLite v5 save/restore/delete) | Implemented and tested |
| Resource Monitor (live `app.getAppMetrics()` + PID + Suspend) | Implemented and tested |
| Smart Reader Mode (DOM extraction + typography/theme controls) | Implemented and tested |
| Vertical Tabs Mode + Tab Search | Implemented and tested |
| Intelligent Workspace Organizer (user-approved clustering) | Implemented and tested |
| Privacy Dashboard (Phase 6) | Implemented and tested |
| Customization Studio | Implemented and tested |

## 11. Known Limitations
- Split View currently supports two side-by-side web tabs (`http://` / `https://`); internal `lumen://` pages display single-pane.
- Smart Reader extraction uses clean structural DOM heuristics (`<article>`, `<main>`, headings/paragraphs) rather than a site-specific parser, so heavily non-semantic web apps may have minimal extractable text.
- Electron's `session.extensions` API (Phase 7) supports unpacked local MV2/MV3 Chromium extensions, not Chrome Web Store `.crx` auto-updates or full `chrome.tabs` / `chrome.action` browser APIs.
- Tab-level memory in Chromium can share renderer OS processes for same-origin sites; `ResourceMonitorPage` reports exact OS process working-set memory per PID as provided by Electron.

## 12. Instructions to Run
```bash
npm install
npm run dev         # Development desktop app with HMR
npm start           # Build & launch production Electron app
npm test            # Run unit & SQLite tests
npm run test:e2e    # Run all 8 live Electron E2E test suites
npm run benchmark   # Run live 5/10/20/30-tab performance benchmark
```
