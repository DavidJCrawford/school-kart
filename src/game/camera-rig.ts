import * as THREE from 'three';
import { WORLD, pxToX, pxToZ } from './coords';

export const FOV = 38;
const TILT = (24 * Math.PI) / 180;

export class CameraRig {
  readonly camera: THREE.PerspectiveCamera;
  private tx = 0; private tz = 0;
  private height = 55;
  private shake = 0;
  private t = 0;

  constructor(aspect: number) {
    this.camera = new THREE.PerspectiveCamera(FOV, aspect, 5, 600);
  }

  snap(x: number, z: number) { this.tx = x; this.tz = z; }

  bump(strength: number) { this.shake = Math.min(1, this.shake + strength * 0.05); }

  follow(x: number, z: number, vx: number, vz: number, speed: number, dt: number) {
    const lead = 0.55;
    let lx = vx * lead, lz = vz * lead;
    const ll = Math.hypot(lx, lz);
    if (ll > 13) { lx *= 13 / ll; lz *= 13 / ll; }
    const k = 1 - Math.exp(-dt * 4.5);
    this.tx += (x + lx - this.tx) * k;
    this.tz += (z + lz * 0.85 - this.tz) * k;
    const targetH = 52 + Math.min(speed, 30) * 0.35;
    this.height += (targetH - this.height) * (1 - Math.exp(-dt * 1.5));
    this.shake = Math.max(0, this.shake - dt * 3);
    this.t += dt;
    const sx = Math.sin(this.t * 61) * this.shake * 0.6, sz = Math.cos(this.t * 53) * this.shake * 0.6;
    this.place(this.tx + sx, this.tz + sz, this.height);
  }

  private place(x: number, z: number, h: number) {
    x = Math.max(WORLD.minX + 20, Math.min(WORLD.maxX - 20, x));
    z = Math.max(WORLD.minZ + 10, Math.min(WORLD.maxZ - 10, z));
    this.camera.position.set(x, h, z + h * Math.tan(TILT));
    this.camera.lookAt(x, 0, z);
  }

  /** slow attract-mode drift over the school for the title screen */
  flyover(time: number) {
    const a = time * 0.035;
    const cx = pxToX(1060) + Math.cos(a) * 55, cz = pxToZ(560) + Math.sin(a * 1.3) * 32;
    const h = 95;
    this.camera.position.set(cx - 20, h, cz + h * Math.tan(TILT * 1.5));
    this.camera.lookAt(cx, 0, cz);
  }

  resize(aspect: number) { this.camera.aspect = aspect; this.camera.updateProjectionMatrix(); }
}
