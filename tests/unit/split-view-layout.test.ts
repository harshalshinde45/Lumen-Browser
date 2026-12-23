import { describe, it, expect } from 'vitest';
import { clampSplitRatio, computeSplitBounds, DEFAULT_SPLIT_GAP } from '../../src/main/engine/SplitViewLayout';

describe('SplitViewLayout (bounds & ratio invariants)', () => {
  it('clamps split ratio within [0.25, 0.75] and handles NaN/non-finite safely', () => {
    expect(clampSplitRatio(0.1)).toBe(0.25);
    expect(clampSplitRatio(0.95)).toBe(0.75);
    expect(clampSplitRatio(0.5)).toBe(0.5);
    expect(clampSplitRatio(0.623)).toBe(0.62);
    expect(clampSplitRatio(Number.NaN)).toBe(0.5);
  });

  it('computes non-overlapping left/right bounds summing cleanly inside viewport width', () => {
    const viewport = { x: 240, y: 80, width: 1200, height: 820 };
    const { leftBounds, rightBounds } = computeSplitBounds(viewport, 0.4);

    expect(leftBounds.x).toBe(240);
    expect(leftBounds.y).toBe(80);
    expect(leftBounds.height).toBe(820);
    expect(rightBounds.x).toBe(leftBounds.x + leftBounds.width + DEFAULT_SPLIT_GAP);
    expect(leftBounds.width + rightBounds.width + DEFAULT_SPLIT_GAP).toBe(viewport.width);
  });

  it('never overflows narrow viewports below 400px width', () => {
    const narrow = { x: 64, y: 80, width: 320, height: 500 };
    const { leftBounds, rightBounds } = computeSplitBounds(narrow, 0.75);

    expect(leftBounds.width).toBeGreaterThan(0);
    expect(rightBounds.width).toBeGreaterThan(0);
    expect(leftBounds.width + rightBounds.width + DEFAULT_SPLIT_GAP).toBeLessThanOrEqual(narrow.width);
  });
});
