import { BUILDINGS, PARKED_CARS, TREES } from './site-data';
import { M_PER_PX, pxToX, pxToZ, WORLD } from './coords';
import type { Track } from './track';

export interface Box { cx: number; cz: number; hx: number; hz: number; c: number; s: number }
export interface Circle { x: number; z: number; r: number }

export interface Hit { nx: number; nz: number; depth: number }

/** Static world colliders with a coarse grid for quick queries. */
export class Colliders {
  boxes: Box[] = [];
  circles: Circle[] = [];
  private cell = 16;
  private grid = new Map<number, { b: number[]; c: number[] }>();

  constructor(track: Track, extraCircles: Circle[] = []) {
    for (const b of BUILDINGS) {
      if (b.ghost) continue;
      if (b.roof === 'octagon') {
        this.circles.push({ x: pxToX(b.cx), z: pxToZ(b.cy), r: (b.w / 2) * M_PER_PX * 0.96 });
        continue;
      }
      const r = (b.rot * Math.PI) / 180;
      this.boxes.push({ cx: pxToX(b.cx), cz: pxToZ(b.cy), hx: (b.w / 2) * M_PER_PX, hz: (b.h / 2) * M_PER_PX, c: Math.cos(r), s: Math.sin(r) });
    }
    for (const [x, y, rot] of PARKED_CARS) {
      const r = (rot * Math.PI) / 180;
      this.boxes.push({ cx: pxToX(x), cz: pxToZ(y), hx: 2.1, hz: 0.95, c: Math.cos(r), s: Math.sin(r) });
    }
    for (const [x, y] of TREES) {
      const wx = pxToX(x), wz = pxToZ(y);
      const n = track.nearest(wx, wz);
      if (n.i >= 0 && n.dist < 14) this.circles.push({ x: wx, z: wz, r: 1.0 });
    }
    this.circles.push(...extraCircles);
    this.buildGrid();
  }

  private key(cx: number, cz: number) { return (cx + 1000) * 4096 + (cz + 1000); }

  private cellFor(cx: number, cz: number) {
    const k = this.key(cx, cz);
    let e = this.grid.get(k);
    if (!e) this.grid.set(k, (e = { b: [], c: [] }));
    return e;
  }

  private buildGrid() {
    this.boxes.forEach((b, i) => {
      const ext = Math.hypot(b.hx, b.hz) + 2;
      for (let x = Math.floor((b.cx - ext) / this.cell); x <= Math.floor((b.cx + ext) / this.cell); x++)
        for (let z = Math.floor((b.cz - ext) / this.cell); z <= Math.floor((b.cz + ext) / this.cell); z++) this.cellFor(x, z).b.push(i);
    });
    this.circles.forEach((c, i) => {
      const r = c.r + 2;
      for (let x = Math.floor((c.x - r) / this.cell); x <= Math.floor((c.x + r) / this.cell); x++)
        for (let z = Math.floor((c.z - r) / this.cell); z <= Math.floor((c.z + r) / this.cell); z++) this.cellFor(x, z).c.push(i);
    });
  }

  /** Resolve a circle against everything; returns the strongest hit (or null). Mutates pos. */
  resolve(pos: { x: number; z: number }, radius: number): Hit | null {
    let strongest: Hit | null = null;
    const e = this.grid.get(this.key(Math.floor(pos.x / this.cell), Math.floor(pos.z / this.cell)));
    if (e) {
      for (const i of e.b) {
        const h = circleBox(pos, radius, this.boxes[i]);
        if (h) { pos.x += h.nx * h.depth; pos.z += h.nz * h.depth; if (!strongest || h.depth > strongest.depth) strongest = h; }
      }
      for (const i of e.c) {
        const c = this.circles[i];
        const dx = pos.x - c.x, dz = pos.z - c.z;
        const d = Math.hypot(dx, dz), min = radius + c.r;
        if (d < min && d > 1e-6) {
          const h = { nx: dx / d, nz: dz / d, depth: min - d };
          pos.x += h.nx * h.depth; pos.z += h.nz * h.depth;
          if (!strongest || h.depth > strongest.depth) strongest = h;
        }
      }
    }
    // world border
    const pad = 4;
    const border = (nx: number, nz: number, depth: number) => {
      if (depth <= 0) return;
      pos.x += nx * depth; pos.z += nz * depth;
      if (!strongest || depth > strongest.depth) strongest = { nx, nz, depth };
    };
    border(1, 0, WORLD.minX + pad - (pos.x - radius));
    border(-1, 0, pos.x + radius - (WORLD.maxX - pad));
    border(0, 1, WORLD.minZ + pad - (pos.z - radius));
    border(0, -1, pos.z + radius - (WORLD.maxZ - pad));
    return strongest;
  }
}

function circleBox(p: { x: number; z: number }, r: number, b: Box): Hit | null {
  // to box local
  const dx = p.x - b.cx, dz = p.z - b.cz;
  const lx = dx * b.c + dz * b.s;
  const lz = -dx * b.s + dz * b.c;
  const qx = Math.max(-b.hx, Math.min(b.hx, lx));
  const qz = Math.max(-b.hz, Math.min(b.hz, lz));
  let ox = lx - qx, oz = lz - qz;
  let d = Math.hypot(ox, oz);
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
