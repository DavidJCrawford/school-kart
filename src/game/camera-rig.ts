import * as THREE from 'three';
import { pxToWorld, WORLD } from './coords';
import { EAST_RECT } from './east-data';

/** Camera bounds: the school frame plus the east end along Clarkin Rd. */
const BOUNDS = (() => {
  const e = EAST_RECT.map(pxToWorld);
  return { minX: Math.min(WORLD.minX, ...e.map(p => p.x)), maxX: Math.max(WORLD.maxX, ...e.map(p => p.x)), minZ: Math.min(WORLD.minZ, ...e.map(p => p.z)), maxZ: Math.max(WORLD.maxZ, ...e.map(p => p.z)) };
})();
import { MAP_RECT } from './site-data';

export const FOV = 38;
const TILT = (20 * Math.PI) / 180;
const OVERVIEW_TILT = (9 * Math.PI) / 180;
const INTRO_SECONDS = 2.2;

// The map rectangle for the zoomed-out view: centre, its axes (u across, v down the map) and size
const school = (() => {
  const c = MAP_RECT.map(pxToWorld);
  const ux = c[1].x - c[0].x, uz = c[1].z - c[0].z, vx = c[3].x - c[0].x, vz = c[3].z - c[0].z;
  const w = Math.hypot(ux, uz), d = Math.hypot(vx, vz);
  return { cx: (c[0].x + c[2].x) / 2, cz: (c[0].z + c[2].z) / 2, w, d, u: { x: ux / w, z: uz / w }, v: { x: vx / d, z: vz / d } };
})();

export class CameraRig {
  readonly camera: THREE.PerspectiveCamera;
  private tx = 0; private tz = 0;
  private height = 52;
  private shake = 0;
  private t = 0;
  private intro = 1;
  private fromPos = new THREE.Vector3();
  private fromQuat = new THREE.Quaternion();
  private toPos = new THREE.Vector3();
  private toQuat = new THREE.Quaternion();

  constructor(aspect: number) {
    this.camera = new THREE.PerspectiveCamera(FOV, aspect, 5, 900);
  }

  snap(x: number, z: number) { this.tx = x; this.tz = z; }

  /** Glide from wherever the camera is now (the overview) down to the kart. */
  startIntro() {
    this.intro = 0;
    this.fromPos.copy(this.camera.position);
    this.fromQuat.copy(this.camera.quaternion);
  }

  get introducing() { return this.intro < 1; }

  bump(strength: number) { this.shake = Math.min(1, this.shake + strength * 0.05); }

  follow(x: number, z: number, vx: number, vz: number, speed: number, dt: number) {
    const lead = 0.5;
    let lx = vx * lead, lz = vz * lead;
    const ll = Math.hypot(lx, lz);
    if (ll > 11) { lx *= 11 / ll; lz *= 11 / ll; }
    const k = 1 - Math.exp(-dt * 4.5);
    this.tx += (x + lx - this.tx) * k;
    this.tz += (z + lz * 0.85 - this.tz) * k;
    const targetH = 46 + Math.min(speed, 30) * 0.3;
    this.height += (targetH - this.height) * (1 - Math.exp(-dt * 1.5));
    this.shake = Math.max(0, this.shake - dt * 3);
    this.t += dt;
    const sx = Math.sin(this.t * 61) * this.shake * 0.6, sz = Math.cos(this.t * 53) * this.shake * 0.6;
    this.place(this.tx + sx, this.tz + sz, this.height);
    if (this.intro < 1) {
      this.intro = Math.min(1, this.intro + dt / INTRO_SECONDS);
      const e = this.intro < 0.5 ? 4 * this.intro ** 3 : 1 - (-2 * this.intro + 2) ** 3 / 2;
      this.toPos.copy(this.camera.position);
      this.toQuat.copy(this.camera.quaternion);
      this.camera.position.lerpVectors(this.fromPos, this.toPos, e);
      this.camera.quaternion.slerpQuaternions(this.fromQuat, this.toQuat, e);
    }
  }

  private place(x: number, z: number, h: number) {
    x = Math.max(BOUNDS.minX + 20, Math.min(BOUNDS.maxX - 20, x));
    z = Math.max(BOUNDS.minZ + 10, Math.min(BOUNDS.maxZ - 10, z));
    this.camera.position.set(x, h, z + h * Math.tan(TILT));
    this.camera.lookAt(x, 0, z);
  }

  /**
   * Zoomed-out view of the whole school for the menus. `leftPx` is how much of
   * the screen's left side a panel covers; the school is framed in the rest.
   */
  overview(time: number, leftPx: number, screenW: number) {
    const aspect = this.camera.aspect;
    const free = Math.max(0.35, 1 - leftPx / screenW);
    const tanV = Math.tan((FOV * Math.PI) / 360);
    // the map is shown square-on (rotated so its edges line up with the screen), sized to fit
    // its depth, and its width in the free part of the screen
    const hD = (school.d * 1.04) / (2 * tanV);
    const hW = (school.w * 1.04) / (2 * tanV * aspect * free);
    const h = Math.max(hD, hW);
    const viewW = 2 * h * tanV * aspect;
    // shift so the map sits in the middle of the free area
    const shift = ((leftPx + (screenW - leftPx) / 2) / screenW - 0.5) * viewW;
    const along = -shift + Math.sin(time * 0.15) * 3, down = Math.cos(time * 0.11) * 2;
    const { u, v } = school;
    const x = school.cx + u.x * along + v.x * down, z = school.cz + u.z * along + v.z * down;
    const back = h * Math.tan(OVERVIEW_TILT);
    this.camera.up.set(0, 1, 0);
    this.camera.position.set(x + v.x * back, h, z + v.z * back);
    this.camera.lookAt(x, 0, z);
  }

  resize(aspect: number) { this.camera.aspect = aspect; this.camera.updateProjectionMatrix(); }
}
