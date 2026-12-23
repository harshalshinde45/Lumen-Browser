import { app, crashReporter } from 'electron';
import { join } from 'path';
import { WindowManager } from './window/WindowManager';
import { buildApplicationMenu } from './window/MenuBuilder';
import { registerIpcHandlers } from './ipc/registerHandlers';

// Isolate Electron userData & Chromium session partitions whenever a custom session dir is supplied
if (process.env['LUMEN_SESSION_DIR']) {
  app.setPath('userData', join(process.env['LUMEN_SESSION_DIR'], 'electron-user-data'));
}

// Local-only crash diagnostics (never uploads without explicit consent)
try {
  crashReporter.start({
    productName: 'Lumen Browser',
    companyName: 'Lumen',
    uploadToServer: false,
  });
} catch {
  // Non-fatal in headless/CI environments
}

const windowManager = new WindowManager();

// Ensure single instance on desktop
const gotLock = app.requestSingleInstanceLock();
if (!gotLock) {
  app.quit();
}

app.setName('Lumen Browser');

// Global web-contents hardening: disallow <webview> attachment and unsafe permissions by default
app.on('web-contents-created', (_event, contents) => {
  contents.on('will-attach-webview', (event) => {
    event.preventDefault();
  });
});

app.on('second-instance', () => {
  const existing = windowManager.getFocusedWindow();
  if (existing) {
    if (existing.isMinimized()) existing.restore();
    existing.focus();
  }
});

app.whenReady().then(() => {
  registerIpcHandlers(windowManager);

  buildApplicationMenu({
    getFocusedWindow: () => windowManager.getFocusedWindow(),
    getTabManager: (win) => windowManager.getByWindow(win)?.tabManager,
    createWindow: () => windowManager.createMainWindow({ restoreSession: false }),
    createPrivateWindow: () => windowManager.createMainWindow({ isPrivate: true }),
  });

  windowManager.createMainWindow();

  app.on('activate', () => {
    if (windowManager.getAllWindows().length === 0) {
      windowManager.createMainWindow();
    }
  });
});

app.on('before-quit', () => {
  windowManager.persistAllSessions();
});

app.on('will-quit', () => {
  windowManager.closeDatabases();
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});
