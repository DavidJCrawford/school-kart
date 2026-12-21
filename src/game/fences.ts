import { CLARKIN_POLY, COURTS, DRIVEWAY_POLY, LOT_FENCES, MAP_RECT, SCHOOL_POLY, type Px } from './site-data';
import { pointInPolyPx, pxToWorld, xToPx, zToPy, type V2 } from './coords';
import type { Track } from './track';

export type FenceKind = 'chain' | 'court' | 'timber';
export interface Fence { kind: FenceKind; pts: V2[] }

const STEP = 0.5; // metres between fence samples

/**
 * Fence lines in world metres. Each authored line is cut into runs wherever the
 * track crosses it, so gates appear exactly where the lap goes through.
 */
export function buildFences(track: Track): Fence[] {
  const lines: { kind: FenceKind; pts: readonly Px[]; closed?: boolean }[] = [
    { kind: 'chain', pts: SCHOOL_POLY, closed: true },
    { kind: 'court', pts: COURTS, closed: true },
    { kind: 'timber', pts: [DRIVEWAY_POLY[0], DRIVEWAY_POLY[5]] },
    { kind: 'timber', pts: [DRIVEWAY_POLY[1], DRIVEWAY_POLY[2]] },
    // property fences along the north footpath, and the far side of the road
    { kind: 'timber', pts: [[552, 1650], [913, 1532], [1294, 1432]] },
    { kind: 'timber', pts: [CLARKIN_POLY[0], CLARKIN_POLY[10]] },
    { kind: 'timber', pts: [CLARKIN_POLY[5], CLARKIN_POLY[6], CLARKIN_POLY[7], CLARKIN_POLY[8], CLARKIN_POLY[9], CLARKIN_POLY[10]] },
    ...LOT_FENCES.map(pts => ({ kind: 'timber' as const, pts })),
  ];
  const out: Fence[] = [];
  for (const l of lines) {
    const pts = l.pts.map(pxToWorld);
    if (l.closed) pts.push(pts[0]);
    let run: V2[] = [];
    const flush = () => { if (run.length >= 2) out.push({ kind: l.kind, pts: run }); run = []; };
    for (let i = 0; i < pts.length - 1; i++) {
      const a = pts[i], b = pts[i + 1];
      const len = Math.hypot(b.x - a.x, b.z - a.z);
      const dx = (b.x - a.x) / len, dz = (b.z - a.z) / len;
      const n = Math.max(1, Math.ceil(len / STEP));
      for (let k = 0; k <= n; k++) {
        if (k === 0 && i > 0) continue;
        const p = { x: a.x + dx * len * (k / n), z: a.z + dz * len * (k / n) };
        const near = track.nearest(p.x, p.z);
        let gate = false;
        if (near.i >= 0) {
          const s = track.samples[near.i];
          // a crossing (not a fence running alongside the track)
          if (near.dist < s.halfWidth + 1.4 && Math.abs(s.tx * dx + s.tz * dz) < 0.75) gate = true;
        }
        // nothing is built outside the map rectangle
        if (!gate && !pointInPolyPx(xToPx(p.x), zToPy(p.z), MAP_RECT)) gate = true;
        if (gate) flush(); else run.push(p);
      }
    }
    flush();
  }
  return out;
}
