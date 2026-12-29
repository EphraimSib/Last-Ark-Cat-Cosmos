/**
 * Shared landscape stage dimensions & pointer coordinate mapping.
 * When the browser viewport is portrait (height > width), the root game stage
 * is CSS-rotated 90deg clockwise so the entire game always plays in landscape.
 */

export function isForcedLandscape(): boolean {
  return window.innerHeight > window.innerWidth;
}

export function stageWidth(): number {
  return isForcedLandscape() ? window.innerHeight : window.innerWidth;
}

export function stageHeight(): number {
  return isForcedLandscape() ? window.innerWidth : window.innerHeight;
}

/** Converts viewport client coordinates into local landscape-stage coordinates. */
export function toStagePoint(clientX: number, clientY: number): { x: number; y: number } {
  if (!isForcedLandscape()) {
    return { x: clientX, y: clientY };
  }
  return {
    x: clientY,
    y: window.innerWidth - clientX,
  };
}

/** Converts a viewport pointer delta into a local landscape-stage delta. */
export function toStageDelta(dx: number, dy: number): { dx: number; dy: number } {
  if (!isForcedLandscape()) {
    return { dx, dy };
  }
  return {
    dx: dy,
    dy: -dx,
  };
}
