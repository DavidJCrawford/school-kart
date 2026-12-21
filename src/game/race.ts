import { DT } from './physics';
import type { Kart } from './physics';
import type { Track } from './track';

export const LAPS = 3;
export const TICKS_PER_SEC = 120;
const GHOST_EVERY = 4;
/** countdown: lamps at 0.6/1.4/2.2 s, GO at 3.0 s */
export const LAMP_TICKS = [72, 168, 264];
export const GO_TICK = 360;

export type Phase = 'countdown' | 'racing' | 'finished';

export interface RaceEvents {
  lamp?(n: number): void;
  go?(): void;
  lap?(lapIndex: number, lapTicks: number, deltaTicks: number | null): void;
  finish?(): void;
}

export const fmt = (ticks: number) => {
  const ms = Math.round((ticks / TICKS_PER_SEC) * 1000);
  const m = Math.floor(ms / 60000), s = Math.floor((ms % 60000) / 1000), r = ms % 1000;
  return `${m}:${String(s).padStart(2, '0')}.${String(r).padStart(3, '0')}`;
};

export class Race {
  phase: Phase = 'countdown';
  tick = 0; // ticks since countdown start
  raceTicks = 0;
  lap = 0;
  lapStart = 0;
  lapTicks: number[] = [];
  progressIdx = 0;
  private cpPassed = 0;
  wrongWayTicks = 0;
  private firstThrottleTick = -1;
  /** recorded x,z,heading every GHOST_EVERY ticks from GO */
  private rec: number[] = [];

  constructor(private track: Track, private kart: Kart, private ghost: Float32Array | null, private ghostLaps: number[] | null, private ev: RaceEvents) {
    this.progressIdx = track.count - 7;
  }

  get wrongWay() { return this.wrongWayTicks > TICKS_PER_SEC; }
  get distance() { return this.lap * this.track.count + this.progressIdx; }

  step(throttleHeld: boolean) {
    this.tick++;
    if (this.phase === 'countdown') {
      const li = LAMP_TICKS.indexOf(this.tick);
      if (li >= 0) this.ev.lamp?.(li + 1);
      if (throttleHeld && this.firstThrottleTick < 0) this.firstThrottleTick = this.tick;
      if (!throttleHeld) this.firstThrottleTick = -1;
      if (this.tick === GO_TICK) {
        this.phase = 'racing';
        // perfect start: throttle first pressed within ~0.25 s before GO and held
        if (this.firstThrottleTick >= GO_TICK - 30) this.kart.startBoost();
        this.ev.go?.();
      }
      return;
    }
    if (this.phase !== 'racing') return;
    this.raceTicks++;
    if (this.raceTicks % GHOST_EVERY === 0) this.rec.push(this.kart.x, this.kart.z, this.kart.heading);

    const m = this.track.count;
    const prev = this.progressIdx;
    const idx = this.track.nearestLocal(this.kart.x, this.kart.z, prev);
    this.progressIdx = idx;

    // checkpoints
    if (this.cpPassed < this.track.checkpoints.length - 1) {
      const cp = this.track.checkpoints[this.cpPassed + 1];
      const ahead = (idx - cp + m) % m;
      if (ahead < 25) this.cpPassed++;
    }
    // crossing the line forwards
    const crossed = prev > m - 40 && idx < 40;
    if (crossed && this.cpPassed >= this.track.checkpoints.length - 1) {
      const lt = this.raceTicks - this.lapStart;
      this.lapTicks.push(lt);
      let delta: number | null = null;
      if (this.ghostLaps && this.ghostLaps.length > this.lap) {
        const ghostCum = this.ghostLaps.slice(0, this.lap + 1).reduce((a, b) => a + b, 0);
        delta = this.raceTicks - ghostCum;
      }
      this.lap++;
      this.lapStart = this.raceTicks;
      this.cpPassed = 0;
      this.ev.lap?.(this.lap - 1, lt, delta);
      if (this.lap >= LAPS) {
        this.phase = 'finished';
        this.ev.finish?.();
      }
    }
    // wrong way
    const s = this.track.samples[idx];
    const vdot = this.kart.vx * s.tx + this.kart.vz * s.tz;
    const offTrack = Math.hypot(this.kart.x - s.x, this.kart.z - s.z) > s.halfWidth + 8; // exploring, not racing backwards
    if (vdot < -2 && !offTrack) this.wrongWayTicks++;
    else this.wrongWayTicks = Math.max(0, this.wrongWayTicks - 3);
  }

  /** where to put the kart when the player presses reset */
  resetPose() {
    const s = this.track.samples[this.progressIdx];
    return { x: s.x, z: s.z, heading: Math.atan2(s.tz, s.tx) };
  }

  recording() { return new Float32Array(this.rec); }

  /** ghost pose at the current race time (interpolated), or null */
  ghostPose(alpha = 0): { x: number; z: number; heading: number } | null {
    const g = this.ghost;
    if (!g || this.phase === 'countdown') return this.phase === 'countdown' && g ? { x: g[0], z: g[1], heading: g[2] } : null;
    const f = (this.raceTicks + alpha) / GHOST_EVERY - 1;
    const n = g.length / 3;
    if (f >= n - 1) return null;
    const i = Math.max(0, Math.floor(f)), t = Math.max(0, f - i);
    const j = Math.min(n - 1, i + 1);
    let dh = g[j * 3 + 2] - g[i * 3 + 2];
    dh = Math.atan2(Math.sin(dh), Math.cos(dh));
    return { x: g[i * 3] + (g[j * 3] - g[i * 3]) * t, z: g[i * 3 + 1] + (g[j * 3 + 1] - g[i * 3 + 1]) * t, heading: g[i * 3 + 2] + dh * t };
  }

  get elapsedSeconds() { return this.raceTicks * DT; }
}
