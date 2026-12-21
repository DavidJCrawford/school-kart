/**
 * On-screen touch controls for phones and tablets: a d-pad under the left thumb
 * (left/right steer, up accelerates, down brakes; diagonals work) and Gas, Brake and Drift
 * buttons under the right thumb. Only built on touch-first devices, so the keyboard
 * Chromebook layout is untouched.
 */
import type { Input } from '../game/input';

/** Touch-first device: the main pointer is a finger. `?touch` / `?notouch` override for testing. */
export function isTouchDevice(params: URLSearchParams) {
  if (params.has('notouch')) return false;
  if (params.has('touch')) return true;
  return matchMedia('(pointer: coarse)').matches && !matchMedia('(pointer: fine)').matches;
}

type Role = 'pad' | 'gas' | 'brake' | 'drift';

export class TouchControls {
  readonly el: HTMLElement;
  private pad: HTMLElement;
  private dirs: Record<'up' | 'down' | 'left' | 'right', HTMLElement>;
  /** active pointers: which control each finger is on (and, for the d-pad, where) */
  private fingers = new Map<number, { role: Role; x: number; y: number }>();
  private shown = false;

  constructor(private input: Input) {
    document.documentElement.classList.add('touch');
    const tpl = document.createElement('template');
    tpl.innerHTML = `
      <div class="touchpad" hidden>
        <div class="dpad" data-role="pad">
          <i class="dir up">▲</i><i class="dir left">◀</i><i class="dir right">▶</i><i class="dir down">▼</i>
        </div>
        <div class="tmenu">
          <button class="tsmall" data-act="reset" tabindex="-1">Back on track</button>
          <button class="tsmall" data-act="pause" tabindex="-1" aria-label="Pause">❚❚</button>
        </div>
        <div class="pedals">
          <button class="tbtn drift" data-role="drift" tabindex="-1">Drift</button>
          <button class="tbtn brake" data-role="brake" tabindex="-1">Brake</button>
          <button class="tbtn gas" data-role="gas" tabindex="-1">Gas</button>
        </div>
      </div>`;
    this.el = tpl.content.firstElementChild as HTMLElement;
    this.pad = this.el.querySelector('.dpad')!;
    const q = (c: string) => this.el.querySelector<HTMLElement>(`.dir.${c}`)!;
    this.dirs = { up: q('up'), down: q('down'), left: q('left'), right: q('right') };

    const roleAt = (t: EventTarget | null) => (t as HTMLElement | null)?.closest<HTMLElement>('[data-role]')?.dataset.role as Role | undefined;
    this.el.addEventListener('pointerdown', e => {
      const role = roleAt(e.target);
      if (!role) return;
      e.preventDefault();
      try { (e.target as HTMLElement).setPointerCapture(e.pointerId); } catch { /* pointer already gone */ }
      this.fingers.set(e.pointerId, { role, x: e.clientX, y: e.clientY });
      navigator.vibrate?.(8);
      this.apply();
    });
    this.el.addEventListener('pointermove', e => {
      const f = this.fingers.get(e.pointerId);
      if (!f) return;
      f.x = e.clientX; f.y = e.clientY;
      if (f.role === 'pad') this.apply();
    });
    const up = (e: PointerEvent) => { if (this.fingers.delete(e.pointerId)) this.apply(); };
    this.el.addEventListener('pointerup', up);
    this.el.addEventListener('pointercancel', up);
    this.el.addEventListener('contextmenu', e => e.preventDefault());
    for (const b of this.el.querySelectorAll<HTMLElement>('[data-act]')) {
      b.addEventListener('click', () => this.input.emitGame(b.dataset.act as 'reset' | 'pause'));
    }
    document.body.append(this.el);
  }

  /** Show while racing; hidden on menus (fingers are released). */
  visible(on: boolean) {
    if (on === this.shown) return;
    this.shown = on;
    this.el.hidden = !on;
    if (!on) { this.fingers.clear(); this.apply(); }
  }

  /** Work out the controls from every finger that is down. */
  private apply() {
    let throttle = 0, brake = 0, steer = 0, drift = false;
    const lit = { up: false, down: false, left: false, right: false };
    for (const f of this.fingers.values()) {
      if (f.role === 'gas') throttle = 1;
      else if (f.role === 'brake') brake = 1;
      else if (f.role === 'drift') drift = true;
      else {
        // d-pad: eight sectors around its centre, with a small dead zone
        const r = this.pad.getBoundingClientRect();
        const dx = f.x - (r.left + r.width / 2), dy = f.y - (r.top + r.height / 2);
        if (Math.hypot(dx, dy) < r.width * 0.12) continue;
        const a = Math.atan2(dy, dx), s = Math.PI / 8; // 22.5 degrees
        if (Math.abs(a) < 3 * s) { steer = 1; lit.right = true; }
        if (Math.abs(a) > 5 * s) { steer = -1; lit.left = true; }
        if (a < -s && a > -7 * s) { throttle = 1; lit.up = true; }
        if (a > s && a < 7 * s) { brake = 1; lit.down = true; }
      }
    }
    Object.assign(this.input.touch, { throttle, brake, steer, drift });
    for (const k of Object.keys(lit) as (keyof typeof lit)[]) this.dirs[k].classList.toggle('on', lit[k]);
    for (const [role, on] of [['gas', throttle && !lit.up], ['brake', brake && !lit.down], ['drift', drift]] as const) {
      this.el.querySelector(`.tbtn.${role}`)!.classList.toggle('on', !!on);
    }
  }
}

/** Ask to turn the phone sideways while it is upright. */
export function rotatePrompt() {
  const el = document.createElement('div');
  el.className = 'rotate';
  el.innerHTML = `<div class="rotate-card"><div class="rotate-phone" aria-hidden="true"></div><h2>Turn your phone sideways</h2><p>School Kart plays in landscape.</p></div>`;
  document.body.append(el);
}

/** Try for full screen in landscape (Android browsers; quietly does nothing elsewhere). */
export async function goFullscreenLandscape() {
  try {
    if (!document.fullscreenElement && document.documentElement.requestFullscreen) await document.documentElement.requestFullscreen({ navigationUI: 'hide' });
    await (screen.orientation as ScreenOrientation & { lock?: (o: string) => Promise<void> }).lock?.('landscape');
  } catch { /* not supported (e.g. iPhone Safari): the rotate prompt covers it */ }
}
