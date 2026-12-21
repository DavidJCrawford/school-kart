import * as THREE from 'three';
import type { Track } from './track';
import type { Colliders } from './collision';

const R = 0.85; // bale radius (round bale lying on its side, 1.2 m long)
const KART_R = 1.1;
const MASS = 3; // times the kart's mass: shoving one is slow going
const RESTITUTION = 0.1;
const FRICTION = 3; // m/s² a free bale slows by (it rolls)
const WALL_BOUNCE = 0.3;

/**
 * Round hay bales, placed on the outside of tight corners on the field, that can be pushed
 * anywhere. Each is a heavy disc (3x the kart's mass): a hit transfers momentum, so the kart
 * loses most of its speed and the bale rolls away slowly; holding the throttle shoves it along
 * at a crawl. Bales roll along the ground, bounce off walls and each other, knock cones over,
 * and go back to their spots at the start of each race.
 */
export class Bales {
  readonly mesh: THREE.InstancedMesh;
  private n: number;
  readonly home: Float32Array;
  readonly p: Float32Array; // x z
  private v: Float32Array; // vx vz
  private yaw: Float32Array; // direction of the bale's axis
  private roll: Float32Array; // rotation about its axis
  private moving = new Set<number>();
  private m = new THREE.Matrix4(); private q = new THREE.Quaternion(); private q2 = new THREE.Quaternion();
  private t = new THREE.Vector3(); private s = new THREE.Vector3(1, 1, 1);
  private up = new THREE.Vector3(0, 1, 0); private ax = new THREE.Vector3(1, 0, 0);

  constructor(track: Track, private colliders: Colliders) {
    const spots: number[] = [];
    for (let i = 0; i < track.count; i += 4) {
      const s = track.samples[i];
      if (!s.dirt || Math.abs(s.curv) < 1 / 24) continue;
      const outward = s.curv > 0 ? -1 : 1; // right turn: outside is on the left
      const off = s.halfWidth + 1.4;
      const x = s.x - s.tz * off * outward, z = s.z + s.tx * off * outward;
      const nn = track.nearest(x, z);
      if (nn.dist < track.samples[nn.i].halfWidth + 1.0) continue;
      spots.push(x, z);
    }
    this.n = spots.length / 2;
    this.home = new Float32Array(spots);
    this.p = new Float32Array(this.n * 2);
    this.v = new Float32Array(this.n * 2);
    this.yaw = new Float32Array(this.n);
    this.roll = new Float32Array(this.n);

    const geo = new THREE.CylinderGeometry(R, R, 1.2, 12);
    geo.rotateZ(Math.PI / 2);
    geo.translate(0, R, 0);
    this.mesh = new THREE.InstancedMesh(geo, new THREE.MeshLambertMaterial({ color: 0xe8c35a }), Math.max(1, this.n));
    this.mesh.count = this.n;
    this.mesh.frustumCulled = false;
    this.mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.reset();
  }

  get count() { return this.n; }

  reset() {
    this.moving.clear();
    for (let i = 0; i < this.n; i++) {
      this.p[i * 2] = this.home[i * 2]; this.p[i * 2 + 1] = this.home[i * 2 + 1];
      this.v[i * 2] = this.v[i * 2 + 1] = 0;
      this.yaw[i] = (i * 2.399) % Math.PI;
      this.roll[i] = 0;
      this.write(i);
    }
    this.mesh.instanceMatrix.needsUpdate = true;
  }

  /** Collide the kart with the bales (momentum exchange). Returns the hardest impact speed. */
  collide(kart: { x: number; z: number; vx: number; vz: number }) {
    let impact = 0;
    for (let i = 0; i < this.n; i++) {
      const b = i * 2;
      const dx = this.p[b] - kart.x, dz = this.p[b + 1] - kart.z;
      const d = Math.hypot(dx, dz);
      if (d >= KART_R + R || d < 1e-4) continue;
      const nx = dx / d, nz = dz / d;
      // separate in inverse proportion to mass
      const pen = KART_R + R - d, wk = MASS / (1 + MASS), wb = 1 / (1 + MASS);
      kart.x -= nx * pen * wk; kart.z -= nz * pen * wk;
      this.p[b] += nx * pen * wb; this.p[b + 1] += nz * pen * wb;
      this.moving.add(i);
      const vn = (kart.vx - this.v[b]) * nx + (kart.vz - this.v[b + 1]) * nz; // closing speed
      if (vn <= 0) continue;
      const j = ((1 + RESTITUTION) * vn) / (1 + 1 / MASS);
      kart.vx -= nx * j; kart.vz -= nz * j;
      this.v[b] += (nx * j) / MASS; this.v[b + 1] += (nz * j) / MASS;
      impact = Math.max(impact, vn);
    }
    return impact;
  }

  /** Moving bales as kart-sized bodies, for knocking cones over. */
  *movers() {
    for (const i of this.moving) yield { x: this.p[i * 2], z: this.p[i * 2 + 1], vx: this.v[i * 2], vz: this.v[i * 2 + 1] };
  }

  update(dt: number) {
    if (!this.moving.size) return;
    // bale against bale
    for (const i of this.moving) for (let k = 0; k < this.n; k++) {
      if (k === i) continue;
      const a = i * 2, b = k * 2;
      const dx = this.p[b] - this.p[a], dz = this.p[b + 1] - this.p[a + 1];
      const d = Math.hypot(dx, dz);
      if (d >= 2 * R || d < 1e-4) continue;
      const nx = dx / d, nz = dz / d, pen = (2 * R - d) / 2;
      this.p[a] -= nx * pen; this.p[a + 1] -= nz * pen; this.p[b] += nx * pen; this.p[b + 1] += nz * pen;
      const vn = (this.v[a] - this.v[b]) * nx + (this.v[a + 1] - this.v[b + 1]) * nz;
      if (vn > 0) {
        const j = ((1 + RESTITUTION) * vn) / 2;
        this.v[a] -= nx * j; this.v[a + 1] -= nz * j; this.v[b] += nx * j; this.v[b + 1] += nz * j;
      }
      this.moving.add(k);
    }
    for (const i of this.moving) {
      const b = i * 2;
      const sp = Math.hypot(this.v[b], this.v[b + 1]);
      if (sp > 0) {
        const ns = Math.max(0, sp - FRICTION * dt);
        this.v[b] *= ns / sp; this.v[b + 1] *= ns / sp;
        const nx = this.p[b] + this.v[b] * dt, nz = this.p[b + 1] + this.v[b + 1] * dt;
        if (this.colliders.blocked(nx, nz, R)) {
          // bounce back off whatever is there
          if (!this.colliders.blocked(this.p[b] - this.v[b] * dt, nz, R)) this.v[b] *= -WALL_BOUNCE;
          else if (!this.colliders.blocked(nx, this.p[b + 1] - this.v[b + 1] * dt, R)) this.v[b + 1] *= -WALL_BOUNCE;
          else { this.v[b] *= -WALL_BOUNCE; this.v[b + 1] *= -WALL_BOUNCE; }
        } else {
          this.p[b] = nx; this.p[b + 1] = nz;
          // roll: turn the axis across the direction of travel and spin about it
          const want = Math.atan2(this.v[b + 1], this.v[b]) + Math.PI / 2;
          let dy = want - this.yaw[i]; dy = Math.atan2(Math.sin(2 * dy), Math.cos(2 * dy)) / 2; // axis is symmetric
          this.yaw[i] += dy * Math.min(1, dt * 3);
          this.roll[i] += (ns * dt) / R;
        }
      }
      this.write(i);
      if (still(this.v, b)) this.moving.delete(i);
    }
    this.mesh.instanceMatrix.needsUpdate = true;
  }

  private write(i: number) {
    // yaw turns the axis (local x) in the ground plane; roll spins about it
    this.q.setFromAxisAngle(this.up, -this.yaw[i]);
    this.q2.setFromAxisAngle(this.ax, this.roll[i]);
    this.q.multiply(this.q2);
    this.m.compose(this.t.set(this.p[i * 2], 0, this.p[i * 2 + 1]), this.q, this.s);
    this.mesh.setMatrixAt(i, this.m);
  }

  dispose() { this.mesh.geometry.dispose(); (this.mesh.material as THREE.Material).dispose(); }
}

const still = (v: Float32Array, b: number) => Math.abs(v[b]) + Math.abs(v[b + 1]) < 1e-6;
