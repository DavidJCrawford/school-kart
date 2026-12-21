import type { Px } from './site-data';

/** Metres per reference-image pixel (scale bar: 20 m ≈ 90 px). */
export const M_PER_PX = 0.22;
export const ORIGIN_PX = { x: 1000, y: 500 } as const;

export const pxToX = (px: number) => (px - ORIGIN_PX.x) * M_PER_PX;
export const pxToZ = (py: number) => (py - ORIGIN_PX.y) * M_PER_PX;
export const xToPx = (x: number) => x / M_PER_PX + ORIGIN_PX.x;
export const zToPy = (z: number) => z / M_PER_PX + ORIGIN_PX.y;

export interface V2 { x: number; z: number }
export const pxToWorld = (p: Px): V2 => ({ x: pxToX(p[0]), z: pxToZ(p[1]) });

/** World bounds of the reference image. */
export const WORLD = {
  minX: pxToX(0),
  maxX: pxToX(1920),
  minZ: pxToZ(0),
  maxZ: pxToZ(1080),
} as const;

export function pointInPoly(x: number, z: number, poly: V2[]): boolean {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const a = poly[i], b = poly[j];
    if ((a.z > z) !== (b.z > z) && x < ((b.x - a.x) * (z - a.z)) / (b.z - a.z) + a.x) inside = !inside;
  }
  return inside;
}
