import type { Px } from './site-data';

/**
 * Site pixels → world metres. Site pixels are the grid of the zoomed satellite
 * reference (registered to OpenStreetMap: 9.25 px per metre, north up). World
 * x = east, z = south, origin at lat -37.7625, lon 175.2837.
 */
export const M_PER_PX = 0.108125;
export const ORIGIN_PX = { x: 828.98, y: 224.6 } as const;

export const pxToX = (px: number) => (px - ORIGIN_PX.x) * M_PER_PX;
export const pxToZ = (py: number) => (py - ORIGIN_PX.y) * M_PER_PX;
export const xToPx = (x: number) => x / M_PER_PX + ORIGIN_PX.x;
export const zToPy = (z: number) => z / M_PER_PX + ORIGIN_PX.y;

export interface V2 { x: number; z: number }
export const pxToWorld = (p: Px): V2 => ({ x: pxToX(p[0]), z: pxToZ(p[1]) });

/** The mapped frame in site px (an axis-aligned box around the map rectangle). */
export const SITE = { minX: -450, maxX: 2150, minY: -1000, maxY: 1950 } as const;

/** The frame the local satellite mosaic (reference/site-mosaic.webp, dev only) covers. */
export const MOSAIC_FRAME = { minX: -450, maxX: 2150, minY: -1000, maxY: 1880 } as const;

/** World bounds of the mapped frame. */
export const WORLD = {
  minX: pxToX(SITE.minX),
  maxX: pxToX(SITE.maxX),
  minZ: pxToZ(SITE.minY),
  maxZ: pxToZ(SITE.maxY),
} as const;

export function pointInPoly(x: number, z: number, poly: V2[]): boolean {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const a = poly[i], b = poly[j];
    if ((a.z > z) !== (b.z > z) && x < ((b.x - a.x) * (z - a.z)) / (b.z - a.z) + a.x) inside = !inside;
  }
  return inside;
}

export function pointInPolyPx(x: number, y: number, poly: readonly Px[]): boolean {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const a = poly[i], b = poly[j];
    if ((a[1] > y) !== (b[1] > y) && x < ((b[0] - a[0]) * (y - a[1])) / (b[1] - a[1]) + a[0]) inside = !inside;
  }
  return inside;
}

/** Distance from a point to a polyline. */
export function distToPolyline(p: V2, pts: V2[], closed = false) {
  let best = Infinity;
  const n = closed ? pts.length : pts.length - 1;
  for (let i = 0; i < n; i++) {
    const a = pts[i], b = pts[(i + 1) % pts.length];
    const dx = b.x - a.x, dz = b.z - a.z;
    const t = Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.z - a.z) * dz) / (dx * dx + dz * dz || 1)));
    best = Math.min(best, Math.hypot(p.x - (a.x + dx * t), p.z - (a.z + dz * t)));
  }
  return best;
}
