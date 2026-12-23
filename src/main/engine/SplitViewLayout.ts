import type { ViewportBounds } from '@shared/types';

export const MIN_SPLIT_RATIO = 0.25;
export const MAX_SPLIT_RATIO = 0.75;
export const DEFAULT_SPLIT_GAP = 4;

export function clampSplitRatio(ratio: number): number {
  if (typeof ratio !== 'number' || !Number.isFinite(ratio)) return 0.5;
  return Math.min(MAX_SPLIT_RATIO, Math.max(MIN_SPLIT_RATIO, Math.round(ratio * 100) / 100));
}

export function computeSplitBounds(
  viewport: ViewportBounds,
  ratio: number,
  gap = DEFAULT_SPLIT_GAP
): { leftBounds: ViewportBounds; rightBounds: ViewportBounds } {
  const safeRatio = clampSplitRatio(ratio);
  const available = Math.max(0, viewport.width - gap);
  const minPane = Math.min(200, Math.floor(available / 2));

  const rawLeft = Math.floor(available * safeRatio);
  const leftWidth = Math.min(available - minPane, Math.max(minPane, rawLeft));
  const rightWidth = Math.max(0, available - leftWidth);

  return {
    leftBounds: {
      x: viewport.x,
      y: viewport.y,
      width: leftWidth,
      height: viewport.height,
    },
    rightBounds: {
      x: viewport.x + leftWidth + gap,
      y: viewport.y,
      width: rightWidth,
      height: viewport.height,
    },
  };
}
