import { Surface, type Track } from './track';
import type { Colliders, Hit } from './collision';

export const DT = 1 / 120;
export const KART_RADIUS = 1.1;

interface SurfaceParams { top: number; accel: number; grip: number; drag: number }

/** Tuning constants (see kb/tech/kart-physics.md). */
export const SURFACES: Record<Surface, SurfaceParams> = {
  [Surface.Asphalt]: { top: 25, accel: 16, grip: 11, drag: 0.25 },
  [Surface.Dirt]: { top: 23, accel: 14, grip: 4.5, drag: 0.35 },
  [Surface.Paving]: { top: 24, accel: 15.5, grip: 10, drag: 0.3 },
  [Surface.Grass]: { top: 12, accel: 8, grip: 6, drag: 1.1 },
  [Surface.Turf]: { top: 21, accel: 13, grip: 7.5, drag: 0.45 },
};

const TUNE = {
  brake: 30,
  reverseTop: 7,
  turnRate: 2.7, // rad/s at full lock and speed
  turnRateDrift: 3.4,
  driftGripFactor: 0.32,
  driftMinSpeed: 8,
  miniTurbo1: 0.7, miniTurbo2: 1.4,
  boostMul1: 1.25, boostMul2: 1.35,
  boostTime1: 0.6, boostTime2: 1.0,
  startBoostMul: 1.3, startBoostTime: 0.9,
  wallRestitution: 0.3,
  wallFriction: 0.85,
};

export interface Controls { throttle: number; brake: number; steer: number; drift: boolean }

export class Kart {
  x = 0; z = 0; heading = 0;
  vx = 0; vz = 0;
  /** previous tick state for render interpolation */
  px = 0; pz = 0; ph = 0;
  surface: Surface = Surface.Asphalt;
  drifting = false;
  driftDir = 0;
  driftTime = 0;
  boostTime = 0;
  boostMul = 1;
  steerVis = 0;
  /** 0..1 how sideways the kart is sliding, for effects/audio */
  slip = 0;
  lastHit: Hit | null = null;
  hitSpeed = 0;
  /** turbo level charged right now (0,1,2) */
  get charge() { return this.driftTime >= TUNE.miniTurbo2 ? 2 : this.driftTime >= TUNE.miniTurbo1 ? 1 : 0; }

  place(x: number, z: number, heading: number) {
    this.x = this.px = x; this.z = this.pz = z; this.heading = this.ph = heading;
    this.vx = this.vz = 0; this.drifting = false; this.driftTime = 0; this.boostTime = 0; this.slip = 0;
  }

  get speed() { return Math.hypot(this.vx, this.vz); }
  get forwardSpeed() { return this.vx * Math.cos(this.heading) + this.vz * Math.sin(this.heading); }

  startBoost() { this.boostTime = TUNE.startBoostTime; this.boostMul = TUNE.startBoostMul; }

  step(c: Controls, track: Track, colliders: Colliders) {
    this.px = this.x; this.pz = this.z; this.ph = this.heading;
    this.surface = track.surfaceAt(this.x, this.z);
    const sp = SURFACES[this.surface];
    const fx = Math.cos(this.heading), fz = Math.sin(this.heading);
    const rx = -fz, rz = fx;
    let vF = this.vx * fx + this.vz * fz;
    let vS = this.vx * rx + this.vz * rz;

    // boost
    if (this.boostTime > 0) this.boostTime -= DT;
    const boosting = this.boostTime > 0;
    const top = sp.top * (boosting ? this.boostMul : 1);

    // longitudinal
    if (c.throttle > 0) {
      if (vF < top) vF = Math.min(top, vF + sp.accel * c.throttle * (boosting ? 1.6 : 1) * DT);
      else vF -= (vF - top) * 2 * DT; // bleed excess (e.g. after leaving a boost or hitting grass)
    }
    if (c.brake > 0) {
      if (vF > 0.5) vF = Math.max(0, vF - TUNE.brake * c.brake * DT);
      else if (vF > -TUNE.reverseTop) vF -= sp.accel * 0.6 * c.brake * DT;
    }
    if (c.throttle === 0 && c.brake === 0) vF -= vF * 0.6 * DT;
    vF -= vF * sp.drag * DT;
    if (vF > top * 1.02 && c.throttle === 0) vF -= (vF - top) * 1.5 * DT;

    // drift state
    const wantDrift = c.drift && vF > TUNE.driftMinSpeed;
    if (wantDrift && !this.drifting && Math.abs(c.steer) > 0.2) {
      this.drifting = true; this.driftDir = Math.sign(c.steer); this.driftTime = 0;
    }
    if (this.drifting && (!wantDrift)) {
      // release → mini-turbo
      const ch = this.charge;
      if (ch === 2) { this.boostTime = TUNE.boostTime2; this.boostMul = TUNE.boostMul2; }
      else if (ch === 1) { this.boostTime = TUNE.boostTime1; this.boostMul = TUNE.boostMul1; }
      this.drifting = false; this.driftTime = 0;
    }
    if (this.drifting) {
      // charge only while steering into the drift
      if (c.steer * this.driftDir > 0.1) this.driftTime += DT * (this.surface === Surface.Grass ? 0.3 : 1);
    }

    // steering
    const speedFactor = Math.min(1, Math.abs(vF) / 6) * (1 - Math.min(0.35, Math.abs(vF) / 90));
    let steer = c.steer;
    let rate = TUNE.turnRate;
    if (this.drifting) {
      // drifting biases the turn into the drift direction
      steer = this.driftDir * 0.55 + c.steer * 0.6;
      rate = TUNE.turnRateDrift;
    }
    this.steerVis += (steer - this.steerVis) * Math.min(1, DT * 12);
    this.heading += steer * rate * speedFactor * Math.sign(vF || 1) * DT;

    // lateral grip
    const grip = sp.grip * (this.drifting ? TUNE.driftGripFactor : 1);
    vS *= Math.exp(-grip * DT);
    this.slip = Math.min(1, Math.abs(vS) / 6);

    const nfx = Math.cos(this.heading), nfz = Math.sin(this.heading);
    const nrx = -nfz, nrz = nfx;
    this.vx = nfx * vF + nrx * vS;
    this.vz = nfz * vF + nrz * vS;
    this.x += this.vx * DT;
    this.z += this.vz * DT;

    // collisions
    const hit = colliders.resolve(this, KART_RADIUS);
    this.lastHit = hit;
    this.hitSpeed = 0;
    if (hit) {
      const vn = this.vx * hit.nx + this.vz * hit.nz;
      if (vn < 0) {
        this.hitSpeed = -vn;
        const tx = this.vx - vn * hit.nx, tz = this.vz - vn * hit.nz;
        this.vx = tx * TUNE.wallFriction - vn * TUNE.wallRestitution * hit.nx;
        this.vz = tz * TUNE.wallFriction - vn * TUNE.wallRestitution * hit.nz;
        if (this.hitSpeed > 6) { this.drifting = false; this.driftTime = 0; }
      }
    }
  }
}
