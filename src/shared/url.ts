export interface SearchEngineOption {
  name: string;
  key: string;
  url: string;
}

export const SEARCH_ENGINES: SearchEngineOption[] = [
  { name: 'Google', key: 'google', url: 'https://www.google.com/search?q=' },
  { name: 'DuckDuckGo', key: 'duckduckgo', url: 'https://duckduckgo.com/?q=' },
  { name: 'Brave Search', key: 'brave', url: 'https://search.brave.com/search?q=' },
  { name: 'Bing', key: 'bing', url: 'https://www.bing.com/search?q=' },
  { name: 'Startpage', key: 'startpage', url: 'https://www.startpage.com/search?q=' },
];

export const DEFAULT_SEARCH_ENGINE_URL = SEARCH_ENGINES[0].url;
export const INTERNAL_NEWTAB_URL = 'lumen://newtab';

const BLOCKED_SCHEMES = /^(javascript|vbscript|data|file):/i;
const EXPLICIT_HTTP_REGEX = /^https?:\/\//i;
const INTERNAL_SCHEME_REGEX = /^lumen:\/\//i;
const LOCALHOST_REGEX = /^localhost(:\d+)?(\/.*)?$/i;
const IPV4_REGEX = /^(\d{1,3}\.){3}\d{1,3}(:\d+)?(\/.*)?$/;
const DOMAIN_REGEX = /^[a-zA-Z0-9]([a-zA-Z0-9-]*[a-zA-Z0-9])?(\.[a-zA-Z0-9]([a-zA-Z0-9-]*[a-zA-Z0-9])?)*\.[a-zA-Z]{2,}(:\d+)?(\/.*)?$/;

export const INTERNAL_PANEL_ROUTES: Record<string, string> = {
  newtab: 'home',
  home: 'home',
  bookmarks: 'bookmarks',
  history: 'history',
  downloads: 'downloads',
  settings: 'settings',
  privacy: 'privacy',
  passwords: 'passwords',
  extensions: 'extensions',
  monitor: 'monitor',
  resources: 'monitor',
  snapshots: 'snapshots',
  canvas: 'canvas',
  spaces: 'canvas',
  help: 'help',
  about: 'about',
};

export function resolveInternalPanelId(url: string | undefined | null): string | null {
  if (!url) return null;
  const trimmed = url.trim().toLowerCase();
  if (!trimmed.startsWith('lumen://')) return null;
  const slug = trimmed.replace(/^lumen:\/\//, '').split(/[/?#]/)[0] || 'newtab';
  return INTERNAL_PANEL_ROUTES[slug] ?? 'home';
}

export function isInternalUrl(url: string | undefined | null): boolean {
  if (!url) return true;
  return INTERNAL_SCHEME_REGEX.test(url.trim());
}

export function isValidIpv4Host(input: string): boolean {
  const hostPart = input.split('/')[0].split(':')[0];
  const parts = hostPart.split('.');
  if (parts.length !== 4) return false;
  return parts.every((p) => {
    if (!/^\d{1,3}$/.test(p)) return false;
    const n = Number(p);
    return n >= 0 && n <= 255;
  });
}

export function isSafeNavigationUrl(url: string): boolean {
  const trimmed = url.trim();
  if (!trimmed) return false;
  if (BLOCKED_SCHEMES.test(trimmed)) return false;
  if (INTERNAL_SCHEME_REGEX.test(trimmed)) return true;
  if (/^view-source:https?:\/\//i.test(trimmed)) return true;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

export function isLikelyUrl(raw: string): boolean {
  const input = raw.trim();
  if (!input || /\s/.test(input)) return false;
  if (INTERNAL_SCHEME_REGEX.test(input) || EXPLICIT_HTTP_REGEX.test(input)) return true;
  if (LOCALHOST_REGEX.test(input)) return true;
  if (IPV4_REGEX.test(input) && isValidIpv4Host(input)) return true;
  if (DOMAIN_REGEX.test(input)) return true;
  return false;
}

export interface NormalizedNavigation {
  url: string;
  isSearch: boolean;
  displayTitle: string;
}

export function normalizeAddressInput(
  raw: string,
  searchEngineUrl: string = DEFAULT_SEARCH_ENGINE_URL
): NormalizedNavigation | null {
  const input = raw.trim();
  if (!input) return null;

  // Reject dangerous schemes explicitly
  if (BLOCKED_SCHEMES.test(input)) {
    return null;
  }

  // Internal lumen:// pages
  if (INTERNAL_SCHEME_REGEX.test(input)) {
    const page = input.replace(/^lumen:\/\//i, '') || 'newtab';
    const title = page === 'newtab' ? 'New Tab' : page.charAt(0).toUpperCase() + page.slice(1);
    return { url: `lumen://${page.toLowerCase()}`, isSearch: false, displayTitle: title };
  }

  // View-source URLs (e.g. view-source:https://example.com)
  if (/^view-source:https?:\/\//i.test(input)) {
    return {
      url: input,
      isSearch: false,
      displayTitle: `Source: ${getHostnameTitle(input.replace(/^view-source:/i, ''))}`,
    };
  }

  // Explicit http:// or https://
  if (EXPLICIT_HTTP_REGEX.test(input)) {
    try {
      const parsed = new URL(input);
      return {
        url: parsed.toString(),
        isSearch: false,
        displayTitle: getHostnameTitle(parsed.toString()),
      };
    } catch {
      // Fall through to search if malformed
    }
  }

  // Localhost or IPv4 → default to http:// (fixes local dev server breakage)
  if (!/\s/.test(input) && (LOCALHOST_REGEX.test(input) || (IPV4_REGEX.test(input) && isValidIpv4Host(input)))) {
    const url = `http://${input}`;
    return {
      url,
      isSearch: false,
      displayTitle: getHostnameTitle(url),
    };
  }

  // Domain without scheme → default to https://
  if (!/\s/.test(input) && DOMAIN_REGEX.test(input)) {
    const url = `https://${input}`;
    return {
      url,
      isSearch: false,
      displayTitle: getHostnameTitle(url),
    };
  }

  // Otherwise treat as a real web search query
  const safeEngine = EXPLICIT_HTTP_REGEX.test(searchEngineUrl)
    ? searchEngineUrl
    : DEFAULT_SEARCH_ENGINE_URL;

  return {
    url: `${safeEngine}${encodeURIComponent(input)}`,
    isSearch: true,
    displayTitle: input,
  };
}

export function getHostnameTitle(url: string): string {
  if (isInternalUrl(url)) {
    const page = url.replace(/^lumen:\/\//i, '') || 'newtab';
    return page === 'newtab' ? 'New Tab' : page.charAt(0).toUpperCase() + page.slice(1);
  }
  try {
    const parsed = new URL(url);
    return parsed.hostname.replace(/^www\./, '') || url;
  } catch {
    return url;
  }
}
