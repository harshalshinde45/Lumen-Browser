# Lumen Browser 2.0

A next-generation desktop web browser built with **Electron**, **Chromium `WebContentsView`**, **React 19**, **TypeScript**, **Vite**, and **Tailwind CSS**.

## Architecture

- **Main Process (`src/main/`)**: Native desktop window management, `WebContentsView` tab engine, strict IPC payload & sender validation, and OS-level application/context menus.
- **Preload Layer (`src/preload/`)**: Sandboxed `contextBridge` API (`contextIsolation: true`, `nodeIntegration: false`, `sandbox: true`).
- **Shared Core (`src/shared/`)**: Single source of truth for IPC channel definitions, TypeScript contracts, and URL/search normalization.
- **Chrome Renderer (`src/renderer/`)**: React 19 + Tailwind CSS browser chrome, sidebar, omnibox, new tab dashboard, bookmarks, history, and customization studio.

## Development

```bash
# Install dependencies
npm install

# Run in development mode (launches native Electron desktop app with HMR)
npm run dev

# Build production bundles (main, preload, renderer)
npm run build

# Launch compiled production build
npm start
```

## Quality & Testing

```bash
# TypeScript strict checks
npm run typecheck

# ESLint
npm run lint

# Unit & integration tests (Vitest)
npm test

# Live Electron E2E tests (Playwright + Electron)
npm run test:e2e
```
