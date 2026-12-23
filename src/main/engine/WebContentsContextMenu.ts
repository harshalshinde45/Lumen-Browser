import {
  BrowserWindow,
  clipboard,
  Menu,
  type ContextMenuParams,
  type MenuItemConstructorOptions,
  type WebContents,
} from 'electron';
import { isSafeNavigationUrl } from '@shared/url';

export interface WebContentsContextMenuActions {
  canGoBack: boolean;
  canGoForward: boolean;
  goBack: () => void;
  goForward: () => void;
  reload: () => void;
  openLinkInNewTab: (url: string) => void;
  print: () => void;
  savePdf: () => void;
  viewSource: () => void;
}

export function showWebContentsContextMenu(
  hostWindow: BrowserWindow,
  wc: WebContents,
  params: ContextMenuParams,
  actions: WebContentsContextMenuActions
): void {
  if (hostWindow.isDestroyed() || wc.isDestroyed()) return;

  const items: MenuItemConstructorOptions[] = [
    { label: 'Back', enabled: actions.canGoBack, click: actions.goBack },
    { label: 'Forward', enabled: actions.canGoForward, click: actions.goForward },
    { label: 'Reload', click: actions.reload },
    { type: 'separator' },
  ];

  if (params.linkURL && isSafeNavigationUrl(params.linkURL)) {
    items.push(
      {
        label: 'Open Link in New Tab',
        click: () => actions.openLinkInNewTab(params.linkURL),
      },
      {
        label: 'Copy Link Address',
        click: () => clipboard.writeText(params.linkURL),
      },
      { type: 'separator' }
    );
  }

  if (params.mediaType === 'image' && params.srcURL && isSafeNavigationUrl(params.srcURL)) {
    items.push(
      {
        label: 'Save Image As...',
        click: () => wc.downloadURL(params.srcURL),
      },
      {
        label: 'Copy Image Address',
        click: () => clipboard.writeText(params.srcURL),
      },
      { type: 'separator' }
    );
  }

  if (params.selectionText) {
    items.push({ role: 'copy' });
  }
  if (params.isEditable) {
    items.push(
      { role: 'cut' },
      { role: 'copy' },
      { role: 'paste' },
      { role: 'selectAll' },
      { type: 'separator' }
    );
  }

  items.push(
    { label: 'Print...', click: actions.print },
    { label: 'Save Page as PDF...', click: actions.savePdf },
    { label: 'View Page Source', click: actions.viewSource },
    { type: 'separator' },
    {
      label: 'Inspect Element',
      click: () => {
        wc.inspectElement(params.x, params.y);
      },
    }
  );

  Menu.buildFromTemplate(items).popup({ window: hostWindow });
}
