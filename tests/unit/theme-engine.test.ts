import { describe, it, expect } from 'vitest';
import {
  DARK_IRIS_ACCENT,
  LIGHT_IRIS_ACCENT,
  AURORA_ACCENT,
  AURORA_LIGHT_ACCENT,
  hexToRgb,
  computeTextOnAccent,
  resolveEffectiveAccent,
} from '@shared/theme';

describe('Lumen Iris themeEngine utilities', () => {
  it('parses valid 6-digit hex colors and rejects malformed values', () => {
    expect(hexToRgb('#8065E8')).toEqual({ r: 128, g: 101, b: 232 });
    expect(hexToRgb('5B43D6')).toEqual({ r: 91, g: 67, b: 214 });
    expect(hexToRgb('#FFF')).toBeNull();
    expect(hexToRgb('not-a-color')).toBeNull();
  });

  it('picks WCAG-compliant dark or light foreground text on accent surfaces', () => {
    expect(computeTextOnAccent('#5B43D6')).toBe('#FFFFFF');
    expect(computeTextOnAccent('#0B0D12')).toBe('#FFFFFF');
    expect(computeTextOnAccent('#FFFFFF')).toBe('#0B0D12');
    expect(computeTextOnAccent('#EAB308')).toBe('#0B0D12');
  });

  it('auto-adapts official Iris and Aurora accents between Dark and Light modes', () => {
    expect(resolveEffectiveAccent(DARK_IRIS_ACCENT, 'light')).toBe(LIGHT_IRIS_ACCENT);
    expect(resolveEffectiveAccent(LIGHT_IRIS_ACCENT, 'dark')).toBe(DARK_IRIS_ACCENT);
    expect(resolveEffectiveAccent(AURORA_ACCENT, 'light')).toBe(AURORA_LIGHT_ACCENT);
    expect(resolveEffectiveAccent(AURORA_LIGHT_ACCENT, 'dark')).toBe(AURORA_ACCENT);
    expect(resolveEffectiveAccent('#10B981', 'light')).toBe('#10B981');
  });
});
