export const MIN_ZOOM = 0.8;
export const MAX_ZOOM = 2.0;
export const DEFAULT_ZOOM = 1.0;
export const ZOOM_STEP = 0.1;
export const BASE_READING_FONT = 18;
export const BASE_READING_LINE = 31;

export type TouchPoint = { pageX: number; pageY: number };

export function clampZoom(scale: number): number {
  if (!Number.isFinite(scale)) return DEFAULT_ZOOM;
  const clamped = Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, scale));
  return Math.round(clamped * 100) / 100;
}

export function stepZoom(current: number, direction: -1 | 1): number {
  const next = Math.round((clampZoom(current) + direction * ZOOM_STEP) * 10) / 10;
  return clampZoom(next);
}

export function touchDistance(a: TouchPoint, b: TouchPoint): number {
  return Math.hypot(a.pageX - b.pageX, a.pageY - b.pageY);
}

export function pinchZoom(startScale: number, startDistance: number, currentDistance: number): number {
  if (!Number.isFinite(startDistance) || startDistance < 10 || !Number.isFinite(currentDistance) || currentDistance <= 0) {
    return clampZoom(startScale);
  }
  const raw = startScale * (currentDistance / startDistance);
  const quantized = Math.round(raw * 50) / 50;
  return clampZoom(quantized);
}

export function readingTypography(scale: number): { fontSize: number; lineHeight: number; percent: number } {
  const clamped = clampZoom(scale);
  return {
    fontSize: Math.round(BASE_READING_FONT * clamped * 10) / 10,
    lineHeight: Math.round(BASE_READING_LINE * clamped * 10) / 10,
    percent: Math.round(clamped * 100),
  };
}
