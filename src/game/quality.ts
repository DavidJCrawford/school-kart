import type * as THREE from 'three';

/**
 * Adaptive resolution: steps the pixel ratio down when frames are slow and
 * back up when there is headroom. Keeps the Chromebook at a steady frame rate.
 */
export class AdaptiveQuality {
  private samples: number[] = [];
  private cooldown = 0;
  ratio: number;
  readonly max: number;
  readonly min = 0.6;

  constructor(private renderer: THREE.WebGLRenderer) {
    this.max = Math.min(window.devicePixelRatio || 1, 1.5);
    this.ratio = Math.min(1, this.max);
    renderer.setPixelRatio(this.ratio);
  }

  frame(dtMs: number) {
    if (dtMs > 250) return; // tab was hidden
    this.samples.push(dtMs);
    if (this.samples.length > 45) this.samples.shift();
    if (this.cooldown > 0) { this.cooldown--; return; }
    if (this.samples.length < 45) return;
    const avg = this.samples.reduce((a, b) => a + b, 0) / this.samples.length;
    let next = this.ratio;
    if (avg > 19 && this.ratio > this.min) next = Math.max(this.min, this.ratio - 0.1);
    else if (avg < 13 && this.ratio < this.max) next = Math.min(this.max, this.ratio + 0.1);
    if (next !== this.ratio) {
      this.ratio = Math.round(next * 10) / 10;
      this.renderer.setPixelRatio(this.ratio);
      this.cooldown = 90;
      this.samples.length = 0;
    }
  }
}
