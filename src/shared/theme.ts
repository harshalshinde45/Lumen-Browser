export const DARK_IRIS_ACCENT = '#8065E8';
export const LIGHT_IRIS_ACCENT = '#5B43D6';

export function hexToRgb(hex: string): { r: number; g: number; b: number } | null {
  const clean = String(hex || '').replace('#', '').trim();
  if (clean.length !== 6) return null;
  const r = parseInt(clean.substring(0, 2), 16);
  const g = parseInt(clean.substring(2, 4), 16);
  const b = parseInt(clean.substring(4, 6), 16);
  if (Number.isNaN(r) || Number.isNaN(g) || Number.isNaN(b)) return null;
  return { r, g, b };
}

/**
 * Computes WCAG 2.1 relative luminance and returns a guaranteed high-contrast foreground (#0B0D12 or #FFFFFF).
 */
export function computeTextOnAccent(hex: string): '#0B0D12' | '#FFFFFF' {
  const rgb = hexToRgb(hex);
  if (!rgb) return '#FFFFFF';
  const toLinear = (c: number) => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  };
  const lum = 0.2126 * toLinear(rgb.r) + 0.7152 * toLinear(rgb.g) + 0.0722 * toLinear(rgb.b);
  return lum > 0.36 ? '#0B0D12' : '#FFFFFF';
}

export function resolveEffectiveAccent(
  accentColor: string | undefined,
  resolvedMode: 'dark' | 'light'
): string {
  let activeAccent = accentColor || (resolvedMode === 'dark' ? DARK_IRIS_ACCENT : LIGHT_IRIS_ACCENT);
  if (resolvedMode === 'light' && activeAccent.toUpperCase() === DARK_IRIS_ACCENT) {
    activeAccent = LIGHT_IRIS_ACCENT;
  } else if (resolvedMode === 'dark' && activeAccent.toUpperCase() === LIGHT_IRIS_ACCENT) {
    activeAccent = DARK_IRIS_ACCENT;
  }
  return activeAccent;
}
