/** All sounds are synthesised (no audio files). */
export class Sfx {
  private ctx: AudioContext | null = null;
  private master!: GainNode;
  private engGain!: GainNode;
  private eng1!: OscillatorNode;
  private eng2!: OscillatorNode;
  private engFilter!: BiquadFilterNode;
  private skidGain!: GainNode;
  private noise!: AudioBuffer;
  muted = false;

  /** Must be called from a user gesture. */
  unlock() {
    if (this.ctx) { if (this.ctx.state === 'suspended') void this.ctx.resume(); return; }
    const ctx = new AudioContext();
    this.ctx = ctx;
    this.master = ctx.createGain();
    this.master.gain.value = this.muted ? 0 : 0.5;
    this.master.connect(ctx.destination);

    this.noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const d = this.noise.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;

    this.engFilter = ctx.createBiquadFilter();
    this.engFilter.type = 'lowpass';
    this.engFilter.frequency.value = 600;
    this.engGain = ctx.createGain();
    this.engGain.gain.value = 0;
    this.eng1 = ctx.createOscillator(); this.eng1.type = 'sawtooth';
    this.eng2 = ctx.createOscillator(); this.eng2.type = 'square';
    const g2 = ctx.createGain(); g2.gain.value = 0.35;
    this.eng1.connect(this.engFilter); this.eng2.connect(g2); g2.connect(this.engFilter);
    this.engFilter.connect(this.engGain); this.engGain.connect(this.master);
    this.eng1.start(); this.eng2.start();

    const skid = ctx.createBufferSource(); skid.buffer = this.noise; skid.loop = true;
    const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 1400; bp.Q.value = 1.2;
    this.skidGain = ctx.createGain(); this.skidGain.gain.value = 0;
    skid.connect(bp); bp.connect(this.skidGain); this.skidGain.connect(this.master);
    skid.start();
  }

  setMuted(m: boolean) {
    this.muted = m;
    if (this.ctx) this.master.gain.setTargetAtTime(m ? 0 : 0.5, this.ctx.currentTime, 0.02);
  }

  /** speed 0..~35, throttle 0..1, slip 0..1, onDirt for gravel crunch */
  engine(on: boolean, speed: number, throttle: number, slip: number, boost: boolean) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    const f = 55 + speed * 6.5 + (boost ? 40 : 0);
    this.eng1.frequency.setTargetAtTime(f, t, 0.05);
    this.eng2.frequency.setTargetAtTime(f * 0.5, t, 0.05);
    this.engFilter.frequency.setTargetAtTime(500 + throttle * 900 + speed * 20, t, 0.05);
    this.engGain.gain.setTargetAtTime(on ? 0.07 + throttle * 0.06 : 0, t, 0.08);
    this.skidGain.gain.setTargetAtTime(on ? Math.max(0, slip - 0.3) * 0.25 : 0, t, 0.05);
  }

  private tone(freq: number, dur: number, type: OscillatorType = 'square', vol = 0.18, when = 0) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime + when;
    const o = this.ctx.createOscillator(); o.type = type; o.frequency.value = freq;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(vol, t + 0.01);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    o.connect(g); g.connect(this.master);
    o.start(t); o.stop(t + dur + 0.05);
  }

  beep(go = false) { this.tone(go ? 880 : 440, go ? 0.5 : 0.22, 'square', 0.16); }
  lap() { this.tone(660, 0.12, 'triangle', 0.2); this.tone(990, 0.2, 'triangle', 0.2, 0.1); }
  boost() { this.tone(300, 0.25, 'sawtooth', 0.08); this.tone(600, 0.2, 'sawtooth', 0.06, 0.05); }
  ui() { this.tone(720, 0.06, 'triangle', 0.08); }
  fanfare() { [523, 659, 784, 1046, 784, 1046].forEach((f, i) => this.tone(f, i === 5 ? 0.6 : 0.16, 'square', 0.12, i * 0.13)); }

  bump(strength: number) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    const s = this.ctx.createBufferSource(); s.buffer = this.noise;
    const lp = this.ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 300;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(Math.min(0.5, strength * 0.04), t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.25);
    s.connect(lp); lp.connect(g); g.connect(this.master);
    s.start(t); s.stop(t + 0.3);
  }
}
