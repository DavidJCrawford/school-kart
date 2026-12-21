import { CARPARK_POLY, DIRT_RANGE, PAVING_POLYS, START_LINE, TRACK_POINTS, TRACK_WIDTH_M } from './site-data';
import { pointInPoly, pxToWorld, type V2 } from './coords';

export enum Surface { Asphalt = 0, Dirt = 1, Paving = 2, Grass = 3 }

export interface TrackSample {
  x: number; z: number;
  /** unit tangent */
  tx: number; tz: number;
  /** distance from start line, m */
  d: number;
  halfWidth: number;
  surface: Surface;
  /** signed curvature (1/m), + = turning right (clockwise on screen) */
  curv: number;
}

const SAMPLE_STEP = 1; // metres
const CHECKPOINTS = 8;

function catmullRom(p0: V2, p1: V2, p2: V2, p3: V2, t: number): V2 {
  // centripetal Catmull-Rom (alpha = 0.5)
  const a = 0.5;
  const t0 = 0;
  const t1 = t0 + Math.pow(Math.hypot(p1.x - p0.x, p1.z - p0.z), a);
  const t2 = t1 + Math.pow(Math.hypot(p2.x - p1.x, p2.z - p1.z), a);
  const t3 = t2 + Math.pow(Math.hypot(p3.x - p2.x, p3.z - p2.z), a);
  const tt = t1 + (t2 - t1) * t;
  const lerp = (pa: V2, pb: V2, ta: number, tb: number): V2 => {
    const k = (tt - ta) / (tb - ta);
    return { x: pa.x + (pb.x - pa.x) * k, z: pa.z + (pb.z - pa.z) * k };
  };
  const A1 = lerp(p0, p1, t0, t1), A2 = lerp(p1, p2, t1, t2), A3 = lerp(p2, p3, t2, t3);
  const B1 = lerp(A1, A2, t0, t2), B2 = lerp(A2, A3, t1, t3);
  return lerp(B1, B2, t1, t2);
}

export class Track {
  readonly samples: TrackSample[] = [];
  readonly length: number;
  readonly checkpoints: number[] = []; // sample indices
  readonly carpark: V2[] = CARPARK_POLY.map(pxToWorld);
  readonly paving: V2[][] = PAVING_POLYS.map(p => p.map(pxToWorld));
  private grid = new Map<number, number[]>();
  private readonly cell = 8;

  constructor() {
    const ctrl = TRACK_POINTS.map(pxToWorld);
    const n = ctrl.length;
    // dense polyline with segment ids
    const dense: { p: V2; seg: number }[] = [];
    for (let i = 0; i < n; i++) {
      const p0 = ctrl[(i - 1 + n) % n], p1 = ctrl[i], p2 = ctrl[(i + 1) % n], p3 = ctrl[(i + 2) % n];
      const steps = Math.max(8, Math.ceil(Math.hypot(p2.x - p1.x, p2.z - p1.z) * 2));
      for (let s = 0; s < steps; s++) dense.push({ p: catmullRom(p0, p1, p2, p3, s / steps), seg: i });
    }
    // resample at equal spacing
    const raw: { x: number; z: number; seg: number }[] = [];
    let carry = 0;
    for (let i = 0; i < dense.length; i++) {
      const a = dense[i].p, b = dense[(i + 1) % dense.length].p;
      const len = Math.hypot(b.x - a.x, b.z - a.z);
      let t = carry;
      while (t < len) {
        const k = t / len;
        raw.push({ x: a.x + (b.x - a.x) * k, z: a.z + (b.z - a.z) * k, seg: dense[i].seg });
        t += SAMPLE_STEP;
      }
      carry = t - len;
    }
    // rotate so index 0 is the start line
    const s = pxToWorld(START_LINE);
    let best = 0, bestD = Infinity;
    raw.forEach((r, i) => { const d = (r.x - s.x) ** 2 + (r.z - s.z) ** 2; if (d < bestD) { bestD = d; best = i; } });
    const rot = raw.slice(best).concat(raw.slice(0, best));
    const m = rot.length;
    for (let i = 0; i < m; i++) {
      const prev = rot[(i - 1 + m) % m], next = rot[(i + 1) % m];
      let tx = next.x - prev.x, tz = next.z - prev.z;
      const l = Math.hypot(tx, tz) || 1; tx /= l; tz /= l;
      const dirt = rot[i].seg >= DIRT_RANGE[0] && rot[i].seg < DIRT_RANGE[1];
      this.samples.push({
        x: rot[i].x, z: rot[i].z, tx, tz, d: i * SAMPLE_STEP,
        halfWidth: (dirt ? TRACK_WIDTH_M.dirt : TRACK_WIDTH_M.asphalt) / 2,
        surface: dirt ? Surface.Dirt : Surface.Asphalt, curv: 0,
      });
    }
    // curvature from heading change over ±4 m, smoothed
    for (let i = 0; i < m; i++) {
      const a = this.samples[(i - 4 + m) % m], b = this.samples[(i + 4) % m];
      const cross = a.tx * b.tz - a.tz * b.tx;
      const dot = a.tx * b.tx + a.tz * b.tz;
      this.samples[i].curv = Math.atan2(cross, dot) / 8;
    }
    this.length = m * SAMPLE_STEP;
    for (let c = 0; c < CHECKPOINTS; c++) this.checkpoints.push(Math.floor((c * m) / CHECKPOINTS));
    // spatial grid
    this.samples.forEach((sm, i) => {
      const k = this.key(Math.floor(sm.x / this.cell), Math.floor(sm.z / this.cell));
      let arr = this.grid.get(k);
      if (!arr) this.grid.set(k, (arr = []));
      arr.push(i);
    });
  }

  private key(cx: number, cz: number) { return (cx + 1000) * 4096 + (cz + 1000); }

  get count() { return this.samples.length; }

  /** Nearest sample anywhere (uses the grid; radius ~ 2 cells). Returns -1 if none within 16 m. */
  nearest(x: number, z: number): { i: number; dist: number } {
    const cx = Math.floor(x / this.cell), cz = Math.floor(z / this.cell);
    let bi = -1, bd = Infinity;
    for (let gx = cx - 2; gx <= cx + 2; gx++) for (let gz = cz - 2; gz <= cz + 2; gz++) {
      const arr = this.grid.get(this.key(gx, gz));
      if (!arr) continue;
      for (const i of arr) {
        const s = this.samples[i];
        const d = (s.x - x) ** 2 + (s.z - z) ** 2;
        if (d < bd) { bd = d; bi = i; }
      }
    }
    return { i: bi, dist: Math.sqrt(bd) };
  }

  /** Nearest sample searched locally around a previous index (for progress). */
  nearestLocal(x: number, z: number, around: number, span = 40): number {
    const m = this.samples.length;
    let bi = around, bd = Infinity;
    for (let o = -span; o <= span; o++) {
      const i = (around + o + m) % m;
      const s = this.samples[i];
      const d = (s.x - x) ** 2 + (s.z - z) ** 2;
      if (d < bd) { bd = d; bi = i; }
    }
    return bi;
  }

  surfaceAt(x: number, z: number): Surface {
    const n = this.nearest(x, z);
    if (n.i >= 0) {
      const s = this.samples[n.i];
      if (n.dist <= s.halfWidth + 0.4) return s.surface;
    }
    if (pointInPoly(x, z, this.carpark)) return Surface.Asphalt;
    for (const p of this.paving) if (pointInPoly(x, z, p)) return Surface.Paving;
    return Surface.Grass;
  }

  /** Signed lateral offset of a point from sample i (+ = right of travel direction). */
  lateral(i: number, x: number, z: number) {
    const s = this.samples[i];
    // right vector in XZ (screen): (-tz, tx) rotated... right of (tx,tz) is (-tz, tx) when Z points down-screen
    return (x - s.x) * -s.tz + (z - s.z) * s.tx;
  }
}
