import * as THREE from 'three';
import type { Track } from './track';
import type { Colliders } from './collision';

const R = 0.85; // bale radius (round bale lying on its side, 1.2 m long)
const KART_R = 1.1;
const FRICTION = 9; // m/s² the bale slides to a stop with
const MAX_SHOVE = 3; // m/s: a bale only ever moves a little

/**
 * Round hay bales on the outside of tight corners on the field. They are heavy: hitting one
 * stops most of the kart's speed and only shoves the bale a short way (well under a metre),
 * with a little wobble. They go back to their spots at the start of each race.
 */
export class Bales {
  readonly mesh: THREE.InstancedMesh;
  private n: number;
  private home: Float32Array;
  private p: Float32Array; // x z
  private v: Float32Array; // vx vz
  private yaw: Float32Array;
  private wob: Float32Array; // wobble angle
  private wobV: Float32Array;
  private cool: Float32Array; // seconds before a bale can slow the kart again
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
    this.wob = new Float32Array(this.n);
    this.wobV = new Float32Array(this.n);
    this.cool = new Float32Array(this.n);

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
      this.wob[i] = this.wobV[i] = this.cool[i] = 0;
      this.write(i);
    }
    this.mesh.instanceMatrix.needsUpdate = true;
  }

  /**
   * Push the kart out of any bale it overlaps. Returns the impact speed of a fresh hit (0 if none),
   * after cutting the kart's speed hard.
   */
  collide(kart: { x: number; z: number; vx: number; vz: number }) {
    let impact = 0;
    for (let i = 0; i < this.n; i++) {
      const dx = this.p[i * 2] - kart.x, dz = this.p[i * 2 + 1] - kart.z;
      const d = Math.hypot(dx, dz);
      if (d >= KART_R + R || d < 1e-4) continue;
      const nx = dx / d, nz = dz / d;
      // separate: the kart takes nearly all of it, the bale only budges
      const pen = KART_R + R - d;
      kart.x -= nx * pen * 0.9; kart.z -= nz * pen * 0.9;
      this.p[i * 2] += nx * pen * 0.1; this.p[i * 2 + 1] += nz * pen * 0.1;
      const vn = kart.vx * nx + kart.vz * nz; // speed into the bale
      if (vn <= 0) continue;
      // the bale gets a small shove, the kart loses its speed into the bale (tiny bounce)
      const shove = Math.min(MAX_SHOVE, vn * 0.25);
      this.v[i * 2] += nx * shove; this.v[i * 2 + 1] += nz * shove;
      this.wobV[i] += Math.min(3, vn * 0.25) * (i % 2 ? 1 : -1);
      kart.vx -= nx * vn * 1.15; kart.vz -= nz * vn * 1.15;
      if (this.cool[i] <= 0 && vn > 2) {
        // and scrubs off a big chunk of what is left
        kart.vx *= 0.45; kart.vz *= 0.45;
        this.cool[i] = 0.4;
        impact = Math.max(impact, vn);
      }
      this.moving.add(i);
    }
    return impact;
  }

  update(dt: number) {
    if (!this.moving.size) return;
    for (const i of this.moving) {
      const b = i * 2;
      this.cool[i] = Math.max(0, this.cool[i] - dt);
      const sp = Math.hypot(this.v[b], this.v[b + 1]);
      if (sp > 0) {
        const ns = Math.max(0, sp - FRICTION * dt);
        const nx = this.p[b] + this.v[b] * dt, nz = this.p[b + 1] + this.v[b + 1] * dt;
        if (this.colliders.blocked(nx, nz, R)) { this.v[b] = this.v[b + 1] = 0; }
        else {
          this.p[b] = nx; this.p[b + 1] = nz;
          this.v[b] *= ns / sp; this.v[b + 1] *= ns / sp;
          this.yaw[i] += sp * dt * 0.25;
        }
      }
      // wobble: a damped spring
      this.wobV[i] += (-60 * this.wob[i] - 6 * this.wobV[i]) * dt;
      this.wob[i] += this.wobV[i] * dt;
      this.write(i);
      if (sp === 0 && Math.abs(this.wob[i]) < 0.002 && Math.abs(this.wobV[i]) < 0.01 && this.cool[i] === 0) {
        this.wob[i] = this.wobV[i] = 0;
        this.write(i);
        this.moving.delete(i);
      }
    }
    this.mesh.instanceMatrix.needsUpdate = true;
  }

  private write(i: number) {
    this.q.setFromAxisAngle(this.up, this.yaw[i]);
    if (this.wob[i]) { this.q2.setFromAxisAngle(this.ax, this.wob[i]); this.q.multiply(this.q2); }
    this.m.compose(this.t.set(this.p[i * 2], 0, this.p[i * 2 + 1]), this.q, this.s);
    this.mesh.setMatrixAt(i, this.m);
  }

  dispose() { this.mesh.geometry.dispose(); (this.mesh.material as THREE.Material).dispose(); }
}
