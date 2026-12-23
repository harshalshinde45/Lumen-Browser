import { DEFAULT_SEARCH_ENGINE_URL, INTERNAL_NEWTAB_URL } from '@shared/url';
import {
  DARK_IRIS_ACCENT,
  LIGHT_IRIS_ACCENT,
  hexToRgb,
  computeTextOnAccent,
  resolveEffectiveAccent,
} from '@shared/theme';
import { themes } from '../data/themes';

export { DARK_IRIS_ACCENT, LIGHT_IRIS_ACCENT, hexToRgb, computeTextOnAccent, resolveEffectiveAccent };

export const DEFAULT_PROFILES_FALLBACK = [
  { id: 'default', name: 'Personal', avatar: '🏠', color: DARK_IRIS_ACCENT, isActive: true },
];

export const DEFAULT_SETTINGS = {
  theme: 'lumen-iris',
  themeMode: 'dark',
  darkMode: true,
  accentColor: DARK_IRIS_ACCENT,
  blurAmount: 0,
  transparency: 1,
  borderRadius: 14,
  layoutDensity: 'comfortable',
  sidebarWidth: 240,
  isSidebarCollapsed: false,
  verticalTabs: false,
  autoSuspendMinutes: 30,
  homepage: INTERNAL_NEWTAB_URL,
  searchEngine: DEFAULT_SEARCH_ENGINE_URL,
  searchEngineName: 'Google',
  wallpaper: '',
  animationsEnabled: true,
  showGreeting: true,
  showWeather: true,
  showTasks: true,
  showNotes: true,
  showPomodoro: true,
};

export const DEFAULT_WORKSPACES = [
  { id: 'w-study', label: 'Study', icon: 'FileText', color: '#EAB308' },
  { id: 'w-work', label: 'Work', icon: 'Monitor', color: '#3B82F6' },
  { id: 'w-ent', label: 'Entertainment', icon: 'Play', color: '#EC4899' },
  { id: 'w-shop', label: 'Shopping', icon: 'Package', color: '#F97316' },
  { id: 'w-social', label: 'Social', icon: 'Users', color: '#06B6D4' },
];

export const THEME_TOKEN_MAP = {
  '--bg-primary': '--bg-app',
  '--bg-secondary': '--bg-surface',
  '--bg-card': '--bg-card',
  '--bg-card-hover': '--bg-card-hover',
  '--text-primary': '--text-primary',
  '--text-secondary': '--text-secondary',
  '--text-muted': '--text-muted',
  '--border-color': '--border-color',
  '--border-hover': '--border-hover',
  '--border-accent': '--border-accent',
  '--shadow-accent': '--shadow-accent',
  '--accent-hover': '--accent-hover',
};

export function applyThemeToDocument(settings, root = document.documentElement) {
  const mode = settings.themeMode || (settings.darkMode ? 'dark' : 'light');
  let resolved = mode === 'light' ? 'light' : 'dark';
  if (mode === 'system') {
    resolved = window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  }

  root.setAttribute('data-theme', resolved);
  root.setAttribute('data-reduced-motion', settings.animationsEnabled === false ? 'true' : 'false');

  Object.values(THEME_TOKEN_MAP).forEach((cssVar) => root.style.removeProperty(cssVar));

  const preset = themes.find((t) => t.id === settings.theme);
  if (preset && ((resolved === 'dark' && preset.isDark) || (resolved === 'light' && !preset.isDark))) {
    Object.entries(THEME_TOKEN_MAP).forEach(([srcKey, destVar]) => {
      if (preset.variables?.[srcKey]) {
        root.style.setProperty(destVar, preset.variables[srcKey]);
      }
    });
  }

  const blurPx = Math.max(0, Math.min(24, Number(settings.blurAmount ?? 0)));
  root.style.setProperty('--surface-blur', `${blurPx}px`);
  root.style.setProperty('--glass-blur', `${blurPx}px`);

  const radiusLg = Math.max(4, Math.min(22, Number(settings.borderRadius ?? 14)));
  root.style.setProperty('--radius-lg', `${radiusLg}px`);
  root.style.setProperty('--radius-md', `${Math.max(4, Math.round(radiusLg * 0.72))}px`);
  root.style.setProperty('--radius-sm', `${Math.max(3, Math.round(radiusLg * 0.45))}px`);

  const rawOpacity = Number(settings.transparency ?? 1);
  const cardAlpha = rawOpacity >= 0.6 && rawOpacity <= 1 ? rawOpacity : 1;
  root.style.setProperty('--surface-card-alpha', String(cardAlpha));
  if (cardAlpha < 0.99) {
    const baseCardHex =
      (preset && ((resolved === 'dark' && preset.isDark) || (resolved === 'light' && !preset.isDark))
        ? preset.variables?.['--bg-card']
        : null) || (resolved === 'dark' ? '#171B26' : '#FFFFFF');
    const cardRgb = hexToRgb(baseCardHex);
    if (cardRgb) {
      root.style.setProperty('--bg-card', `rgba(${cardRgb.r}, ${cardRgb.g}, ${cardRgb.b}, ${cardAlpha})`);
    }
  }

  const activeAccent = resolveEffectiveAccent(settings.accentColor, resolved);
  root.style.setProperty('--accent', activeAccent);
  root.style.setProperty('--text-on-accent', computeTextOnAccent(activeAccent));
  const rgb = hexToRgb(activeAccent);
  if (rgb) {
    root.style.setProperty('--accent-rgb', `${rgb.r}, ${rgb.g}, ${rgb.b}`);
  }
}
