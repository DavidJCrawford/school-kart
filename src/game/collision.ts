import { BAYS, ALL_BUILDINGS, PARKED_CARS, PROPS, SHADE_SAILS, TREES } from './site-data';
import { EAST_BUILDINGS, EAST_CAR_POSES, EAST_RECT, EAST_TREES, WORLD_OUTLINE } from './east-data';
import { M_PER_PX, pxToWorld, pxToX, pxToZ, WORLD, type V2 } from './coords';
import type { Track } from './track';
import type { Fence } from './fences';

export interface Box { cx: number; cz: number; hx: number; hz: number; c: number; s: number }
export interface Circle { x: number; z: number; r: number }
export interface Seg { ax: number; az: number; bx: number; bz: number }

export interface Hit { nx: number; nz: number; depth: number }

/** Bay centre and heading (radians, world) for a parked car. */
export function bayPose(i: number) {
  const b = BAYS[i].map(pxToWorld);
  const cx = (b[0].x + b[1].x + b[2].x + b[3].x) / 4, cz = (b[0].z + b[1].z + b[2].z + b[3].z) / 4;
  // the long side of the bay is the car's length
  const e1 = Math.hypot(b[1].x - b[0].x, b[1].z - b[0].z), e2 = Math.hypot(b[2].x - b[1].x, b[2].z - b[1].z);
  const [p, q] = e1 > e2 ? [b[0], b[1]] : [b[1], b[2]];
  return { x: cx, z: cz, rot: Math.atan2(q.z - p.z, q.x - p.x) };
}

/** Shade-sail corner poles, leaving out any that would stand on the track. */
export function sailPoles(track: Track) {
  const out: { x: number; z: number; tall: boolean }[] = [];
  for (const [x, y, rpx] of SHADE_SAILS) {
    for (let k = 0; k < 6; k++) {
      const a = (k / 6) * Math.PI * 2;
      const p = { x: pxToX(x + Math.cos(a) * rpx * 0.92), z: pxToZ(y + Math.sin(a) * rpx * 0.92), tall: k % 2 === 1 };
      const n = track.nearest(p.x, p.z);
      if (n.i >= 0 && n.dist < track.samples[n.i].halfWidth + 1.4) continue;
      out.push(p);
    }
  }
  return out;
}

/** Hard outer limits: the school frame plus the east end. */
const LIMITS = (() => {
  const e = EAST_RECT.map(pxToWorld);
  return { minX: Math.min(WORLD.minX, ...e.map(p => p.x)), maxX: Math.max(WORLD.maxX, ...e.map(p => p.x)), minZ: Math.min(WORLD.minZ, ...e.map(p => p.z)), maxZ: Math.max(WORLD.maxZ, ...e.map(p => p.z)) };
})();

/** Static world colliders with a coarse grid for quick queries. */
export class Colliders {
  boxes: Box[] = [];
  circles: Circle[] = [];
  segs: Seg[] = [];
  private cell = 12;
  private grid = new Map<number, { b: number[]; c: number[]; s: number[] }>();

  constructor(track: Track, fences: Fence[], extraCircles: Circle[] = []) {
    for (const b of ALL_BUILDINGS) {
      if (b.noCollide) continue;
      const pts = b.poly.map(pxToWorld);
      this.addLoop(pts, true);
    }
    for (const [bi] of PARKED_CARS) {
      const p = bayPose(bi);
      this.boxes.push({ cx: p.x, cz: p.z, hx: 2.15, hz: 0.95, c: Math.cos(p.rot), s: Math.sin(p.rot) });
    }
    for (const [kind, x, y, w, h, rot] of PROPS) {
      const r = (rot * Math.PI) / 180;
      if (kind === 'spinner') { this.circles.push({ x: pxToX(x), z: pxToZ(y), r: (w / 2) * M_PER_PX }); continue; }
      this.boxes.push({ cx: pxToX(x), cz: pxToZ(y), hx: (w / 2) * M_PER_PX, hz: (h / 2) * M_PER_PX, c: Math.cos(r), s: Math.sin(r) });
    }
    for (const p of sailPoles(track)) this.circles.push({ x: p.x, z: p.z, r: 0.25 });
    for (const [x, y] of TREES) {
      const wx = pxToX(x), wz = pxToZ(y);
      const n = track.nearest(wx, wz);
      if (n.i >= 0 && n.dist < 16) this.circles.push({ x: wx, z: wz, r: 0.8 });
    }
    for (const f of fences) this.addLoop(f.pts, false);
    // the east end along Clarkin Rd: houses, shops, parked cars and trees
    for (const b of EAST_BUILDINGS) this.addLoop(b.poly.map(pxToWorld), true);
    for (const c of EAST_CAR_POSES) this.boxes.push({ cx: pxToX(c.x), cz: pxToZ(c.y), hx: 2.15, hz: 0.95, c: Math.cos(c.rot), s: Math.sin(c.rot) });
    for (const [x, y] of EAST_TREES) this.circles.push({ x: pxToX(x), z: pxToZ(y), r: 0.8 });
    this.addLoop(WORLD_OUTLINE.map(pxToWorld), true); // invisible walls at the edge of the school map and the east end
    this.circles.push(...extraCircles);
    this.buildGrid();
  }

  private addLoop(pts: V2[], closed: boolean) {
    const n = closed ? pts.length : pts.length - 1;
    for (let i = 0; i < n; i++) {
      const a = pts[i], b = pts[(i + 1) % pts.length];
      this.segs.push({ ax: a.x, az: a.z, bx: b.x, bz: b.z });
    }
  }

  private key(cx: number, cz: number) { return (cx + 1000) * 4096 + (cz + 1000); }

  private cellFor(cx: number, cz: number) {
    const k = this.key(cx, cz);
    let e = this.grid.get(k);
    if (!e) this.grid.set(k, (e = { b: [], c: [], s: [] }));
    return e;
  }

  private insert(minX: number, minZ: number, maxX: number, maxZ: number, f: (e: { b: number[]; c: number[]; s: number[] }) => void) {
    for (let x = Math.floor(minX / this.cell); x <= Math.floor(maxX / this.cell); x++)
      for (let z = Math.floor(minZ / this.cell); z <= Math.floor(maxZ / this.cell); z++) f(this.cellFor(x, z));
  }

  private buildGrid() {
    const pad = 2;
    this.boxes.forEach((b, i) => {
      const ext = Math.hypot(b.hx, b.hz) + pad;
      this.insert(b.cx - ext, b.cz - ext, b.cx + ext, b.cz + ext, e => e.b.push(i));
    });
    this.circles.forEach((c, i) => {
      const r = c.r + pad;
      this.insert(c.x - r, c.z - r, c.x + r, c.z + r, e => e.c.push(i));
    });
    this.segs.forEach((s, i) => {
      this.insert(Math.min(s.ax, s.bx) - pad, Math.min(s.az, s.bz) - pad, Math.max(s.ax, s.bx) + pad, Math.max(s.az, s.bz) + pad, e => e.s.push(i));
    });
  }

  /** Resolve a circle against everything; returns the strongest hit (or null). Mutates pos. */
  resolve(pos: { x: number; z: number }, radius: number): Hit | null {
    let strongest: Hit | null = null;
    const apply = (h: Hit | null) => {
      if (!h) return;
      pos.x += h.nx * h.depth; pos.z += h.nz * h.depth;
      if (!strongest || h.depth > strongest.depth) strongest = h;
    };
    const e = this.grid.get(this.key(Math.floor(pos.x / this.cell), Math.floor(pos.z / this.cell)));
    if (e) {
      for (const i of e.b) apply(circleBox(pos, radius, this.boxes[i]));
      for (const i of e.c) {
        const c = this.circles[i];
        const dx = pos.x - c.x, dz = pos.z - c.z;
        const d = Math.hypot(dx, dz), min = radius + c.r;
        if (d < min && d > 1e-6) apply({ nx: dx / d, nz: dz / d, depth: min - d });
      }
      for (const i of e.s) apply(circleSeg(pos, radius, this.segs[i]));
    }
    // world border
    const pad = 2;
    const border = (nx: number, nz: number, depth: number) => { if (depth > 0) apply({ nx, nz, depth }); };
    border(1, 0, LIMITS.minX + pad - (pos.x - radius));
    border(-1, 0, pos.x + radius - (LIMITS.maxX - pad));
    border(0, 1, LIMITS.minZ + pad - (pos.z - radius));
    border(0, -1, pos.z + radius - (LIMITS.maxZ - pad));
    return strongest;
  }

  /** True if a circle at p would touch anything solid (used to place cones). */
  blocked(x: number, z: number, r: number) {
    const p = { x, z };
    return this.resolve(p, r) !== null;
  }
}

function circleSeg(p: { x: number; z: number }, r: number, s: Seg): Hit | null {
  const dx = s.bx - s.ax, dz = s.bz - s.az;
  const l2 = dx * dx + dz * dz || 1;
  const t = Math.max(0, Math.min(1, ((p.x - s.ax) * dx + (p.z - s.az) * dz) / l2));
  const qx = s.ax + dx * t, qz = s.az + dz * t;
  const ox = p.x - qx, oz = p.z - qz;
  const d = Math.hypot(ox, oz);
  if (d >= r || d < 1e-6) return null;
  return { nx: ox / d, nz: oz / d, depth: r - d };
}

function circleBox(p: { x: number; z: number }, r: number, b: Box): Hit | null {
  // to box local
  const dx = p.x - b.cx, dz = p.z - b.cz;
  const lx = dx * b.c + dz * b.s;
  const lz = -dx * b.s + dz * b.c;
  const qx = Math.max(-b.hx, Math.min(b.hx, lx));
  const qz = Math.max(-b.hz, Math.min(b.hz, lz));
  let ox = lx - qx, oz = lz - qz;
  const d = Math.hypot(ox, oz);
  let depth: number;
  if (d > 1e-6) {
    if (d >= r) return null;
    ox /= d; oz /= d; depth = r - d;
  } else {
    // centre inside: push out along the shallowest axis
    const px = b.hx - Math.abs(lx), pz = b.hz - Math.abs(lz);
    if (px < pz) { ox = Math.sign(lx) || 1; oz = 0; depth = px + r; }
    else { ox = 0; oz = Math.sign(lz) || 1; depth = pz + r; }
  }
  // back to world
  return { nx: ox * b.c - oz * b.s, nz: ox * b.s + oz * b.c, depth };
}
