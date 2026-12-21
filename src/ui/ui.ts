import type { Input, UiAction } from '../game/input';
import { KARTS, kartById, VEHICLES, type VehicleId } from '../game/kart-model';
import { fmt, LAPS } from '../game/race';
import type { Track } from '../game/track';
import { AWARDS, type AwardId, type Best, type Profile } from '../storage';

const h = (html: string) => {
  const t = document.createElement('template');
  t.innerHTML = html.trim();
  return t.content.firstElementChild as HTMLElement;
};
const esc = (s: string) => s.replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);
const hex = (n: number) => `#${n.toString(16).padStart(6, '0')}`;

/** Fixed-width digit cells so timers never jiggle. */
export const timeHTML = (s: string) =>
  `<span class="time">${[...s].map(ch => (/\d/.test(ch) ? `<span class="d">${ch}</span>` : `<span class="sep">${ch}</span>`)).join('')}</span>`;

export interface ResultsData {
  nickname: string;
  kartName: string;
  totalTicks: number;
  lapTicks: number[];
  newBestRace: boolean;
  newBestLap: boolean;
  previousBest: number | null;
  /** awards earned during this race */
  awards: AwardId[];
}

export class UI {
  readonly root = document.getElementById('ui')!;
  private screen: HTMLElement | null = null;
  private back: (() => void) | null = null;
  onClick: () => void = () => {};

  constructor(input: Input) {
    input.onUi(a => this.nav(a));
    addEventListener('keydown', e => {
      if (!this.screen) return;
      const typing = (e.target as HTMLElement)?.tagName === 'INPUT';
      const map: Record<string, UiAction> = { ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right', Escape: 'back' };
      const a = map[e.code];
      if (!a) return;
      if (typing && (a === 'left' || a === 'right')) return;
      e.preventDefault();
      this.nav(a);
    });
  }

  private focusables(): HTMLElement[] {
    if (!this.screen) return [];
    return [...this.screen.querySelectorAll<HTMLElement>('button:not([disabled]), input')].filter(el => el.offsetParent !== null);
  }

  private nav(a: UiAction) {
    if (!this.screen) return;
    if (a === 'back') { this.back?.(); return; }
    const els = this.focusables();
    if (!els.length) return;
    const cur = els.indexOf(document.activeElement as HTMLElement);
    if (a === 'confirm') {
      if (cur >= 0) (els[cur] as HTMLElement).click();
      else els[0].focus();
      return;
    }
    const dir = a === 'up' || a === 'left' ? -1 : 1;
    const next = cur < 0 ? 0 : (cur + dir + els.length) % els.length;
    els[next].focus();
  }

  private show(el: HTMLElement, back: (() => void) | null, focus = true) {
    this.clear();
    this.root.append(el);
    this.screen = el;
    this.back = back;
    el.querySelectorAll('button').forEach(b => b.addEventListener('click', () => this.onClick()));
    // phones: never focus automatically (a focused text box opens the keyboard and Safari zooms)
    if (focus && !document.documentElement.classList.contains('touch')) requestAnimationFrame(() => (el.querySelector<HTMLElement>('[autofocus]') ?? this.focusables()[0])?.focus({ preventScroll: true }));
  }

  clear() {
    this.root.querySelectorAll('.screen').forEach(n => n.remove());
    this.screen = null;
    this.back = null;
  }

  get inMenu() { return !!this.screen; }

  title(o: { best: Best | null; awards: AwardId[]; returning: boolean; onRace: () => void; onGarage: () => void; onHelp: () => void }) {
    const el = h(`
      <section class="screen scrim-left" aria-label="Title">
        <div class="title">
          <span class="sticker">Fairfield Intermediate Grand Prix</span>
          <h1 class="wordmark">School<span>Kart</span></h1>
          <p class="lede">Three laps through the classrooms, across the field, over the courts and out along Clarkin Road. Beat your ghost, then send your time to your friends.</p>
          ${o.best ? `<div class="chip"><span>Your best</span><span class="display">${timeHTML(fmt(o.best.totalTicks))}</span></div>` : ''}
          ${o.awards.length ? `<div class="awards">${o.awards.map(a => `<span class="award" title="${esc(AWARDS[a].how)}">${AWARDS[a].icon} ${esc(AWARDS[a].name)}</span>`).join('')}</div>` : ''}
          <div class="actions">
            <button class="btn primary" data-a="race" autofocus>${o.returning ? 'Race' : 'Start'}</button>
            <button class="btn ghost" data-a="garage">Garage</button>
            <button class="btn ghost" data-a="help">How to play</button>
          </div>
        </div>
        <p class="footer-note">A fan-made game, not affiliated with or endorsed by Fairfield Intermediate School. Open source. Map data © OpenStreetMap contributors.</p>
      </section>`);
    el.querySelector('[data-a=race]')!.addEventListener('click', o.onRace);
    el.querySelector('[data-a=garage]')!.addEventListener('click', o.onGarage);
    el.querySelector('[data-a=help]')!.addEventListener('click', o.onHelp);
    this.show(el, null);
  }

  garage(p: Profile, o: { onDone: (p: Profile) => void; onBack: () => void; firstTime: boolean }) {
    const profile = { ...p };
    const el = h(`
      <section class="screen scrim" aria-label="Garage">
        <div class="panel">
          <h2>Garage</h2>
          <label class="label" for="nick">Nickname (printed on your share picture)</label>
          <input id="nick" class="field" maxlength="12" autocomplete="off" spellcheck="false" placeholder="e.g. Zoomer" value="${esc(profile.nickname)}" />
          <p class="hint">Use a nickname, not your full name.</p>
          <div class="row" style="margin-top:var(--s4);gap:var(--s6)">
            <button class="toggle" role="switch" data-t="ghost" aria-checked="${profile.ghost}"><span class="track"></span>Race my ghost</button>
            <button class="toggle" role="switch" data-t="sound" aria-checked="${!profile.muted}"><span class="track"></span>Sound</button>
          </div>
          <div class="actions">
            <button class="btn primary" data-a="go">Next: pick a ride</button>
            ${o.firstTime ? '' : '<button class="btn" data-a="back">Back</button>'}
          </div>
        </div>
      </section>`);
    const nick = el.querySelector<HTMLInputElement>('#nick')!;
    nick.addEventListener('keydown', e => { if (e.code === 'Enter') (el.querySelector('[data-a=go]') as HTMLElement).click(); });
    el.querySelectorAll<HTMLElement>('.toggle').forEach(t => t.addEventListener('click', () => {
      const on = t.getAttribute('aria-checked') !== 'true';
      t.setAttribute('aria-checked', String(on));
      if (t.dataset.t === 'ghost') profile.ghost = on; else profile.muted = !on;
    }));
    el.querySelector('[data-a=go]')!.addEventListener('click', () => {
      profile.nickname = nick.value.trim().slice(0, 12);
      o.onDone(profile);
    });
    el.querySelector('[data-a=back]')?.addEventListener('click', o.onBack);
    this.show(el, o.firstTime ? null : o.onBack);
    if (document.documentElement.classList.contains('touch')) { /* phones: no automatic focus (keyboard + zoom) */ }
    else if (!profile.nickname) requestAnimationFrame(() => nick.focus());
    else requestAnimationFrame(() => el.querySelector<HTMLElement>('[data-a=go]')!.focus());
  }

  /** Before every race: pick one of three vehicles (with stats) and a colour. */
  picker(p: Profile, o: { thumbs: (colour: string) => Record<VehicleId, string>; onGo: (p: Profile) => void; onBack: () => void }) {
    const profile = { ...p };
    const pips = (n: number) => Array.from({ length: 5 }, (_, i) => `<i class="${i < n ? 'on' : ''}"></i>`).join('');
    const el = h(`
      <section class="screen scrim" aria-label="Pick your ride">
        <div class="panel picker">
          <h2>Pick your ride</h2>
          <div class="vcards">
            ${VEHICLES.map(v => `
              <button class="vcard" data-v="${v.id}" aria-pressed="${v.id === profile.vehicle}">
                <img alt="" width="280" height="170" />
                <span class="vname">${v.name}</span>
                <span class="vblurb">${v.blurb}</span>
                <span class="stats">
                  <span>Top speed</span><span class="pips">${pips(v.speed)}</span>
                  <span>Acceleration</span><span class="pips">${pips(v.accel)}</span>
                  <span>Grip</span><span class="pips">${pips(v.grip)}</span>
                </span>
              </button>`).join('')}
          </div>
          <span class="label">Colour</span>
          <div class="colours">
            ${KARTS.map(k => `<button class="colour" data-k="${k.id}" aria-pressed="${k.id === profile.kart}" aria-label="${k.name}" title="${k.name}" style="background:${hex(k.body)};color:${hex(k.accent)}">${k.number}</button>`).join('')}
          </div>
          <div class="actions">
            <button class="btn primary" data-a="go" autofocus>Race! <span class="key">Enter</span></button>
            <button class="btn" data-a="back">Back</button>
          </div>
        </div>
      </section>`);
    const paint = () => {
      const t = o.thumbs(profile.kart);
      el.querySelectorAll<HTMLElement>('.vcard').forEach(c => { c.querySelector('img')!.src = t[c.dataset.v as VehicleId]; });
    };
    el.querySelectorAll<HTMLElement>('.vcard').forEach(c => c.addEventListener('click', () => {
      if (profile.vehicle === c.dataset.v) { o.onGo(profile); return; } // second click on the chosen one races
      profile.vehicle = c.dataset.v as VehicleId;
      el.querySelectorAll('.vcard').forEach(x => x.setAttribute('aria-pressed', String(x === c)));
    }));
    el.querySelectorAll<HTMLElement>('.colour').forEach(c => c.addEventListener('click', () => {
      profile.kart = c.dataset.k!;
      el.querySelectorAll('.colour').forEach(x => x.setAttribute('aria-pressed', String(x === c)));
      paint();
    }));
    el.querySelector('[data-a=go]')!.addEventListener('click', () => o.onGo(profile));
    el.querySelector('[data-a=back]')!.addEventListener('click', o.onBack);
    this.show(el, o.onBack, false);
    paint();
    requestAnimationFrame(() => el.querySelector<HTMLElement>(`.vcard[data-v="${profile.vehicle}"]`)!.focus({ preventScroll: true }));
  }

  help(onBack: () => void) {
    const el = h(`
      <section class="screen scrim" aria-label="How to play">
        <div class="panel">
          <h2>How to play</h2>
          <table class="controls-table">
            <tr class="touch-only"><td>Touch</td><td>Left thumb: ◀ ▶ steer (slide across). Right thumb: Gas, Brake and Drift</td></tr>
            <tr><td>Drive</td><td><kbd>↑</kbd> or <kbd>W</kbd> · gamepad <kbd>RT</kbd> / <kbd>A</kbd></td></tr>
            <tr><td>Brake and reverse</td><td><kbd>↓</kbd> or <kbd>S</kbd> · <kbd>LT</kbd> / <kbd>B</kbd></td></tr>
            <tr><td>Steer</td><td><kbd>←</kbd> <kbd>→</kbd> or <kbd>A</kbd> <kbd>D</kbd> · left stick</td></tr>
            <tr><td>Drift</td><td>Hold <kbd>Space</kbd> · <kbd>RB</kbd> / <kbd>X</kbd></td></tr>
            <tr><td>Back on track</td><td><kbd>R</kbd> · <kbd>Y</kbd></td></tr>
            <tr><td>Pause</td><td><kbd>Esc</kbd> · <kbd>Start</kbd></td></tr>
            <tr><td>Restart the race</td><td><kbd>Backspace</kbd> · <kbd>Select</kbd> · or the Restart button</td></tr>
          </table>
          <p><strong>Mini-turbo:</strong> hold drift through a corner while steering into it. Sparks turn blue, then orange. Let go for a boost.</p>
          <p><strong>Dirt:</strong> on the field the back end slides out when you steer hard. Hold drift for a big slide and a turbo.</p>
          <p><strong>Perfect start:</strong> press drive just as the third light comes on.</p>
          <p>Follow the chalk lines and cones. Grass off the track is slow, cones cost you a little speed, and skipping checkpoints doesn't count.</p>
          <p class="credit">Building outlines and the school boundary: © OpenStreetMap contributors, under the Open Database Licence.</p>
          <div class="actions"><button class="btn primary" data-a="back">Got it</button></div>
        </div>
      </section>`);
    el.querySelector('[data-a=back]')!.addEventListener('click', onBack);
    this.show(el, onBack);
  }

  pause(o: { onResume: () => void; onRestart: () => void; onQuit: () => void }) {
    const el = h(`
      <section class="screen scrim" aria-label="Paused">
        <div class="panel" style="text-align:center">
          <h2>Paused</h2>
          <div class="actions" style="flex-direction:column;align-items:stretch;min-width:260px">
            <button class="btn primary" data-a="resume">Resume</button>
            <button class="btn" data-a="restart">Restart race</button>
            <button class="btn" data-a="quit">Quit to title</button>
          </div>
        </div>
      </section>`);
    el.querySelector('[data-a=resume]')!.addEventListener('click', o.onResume);
    el.querySelector('[data-a=restart]')!.addEventListener('click', o.onRestart);
    el.querySelector('[data-a=quit]')!.addEventListener('click', o.onQuit);
    this.show(el, o.onResume);
  }

  results(d: ResultsData, o: { onShare: () => void; onAgain: () => void; onGarage: () => void }) {
    const bestLap = Math.min(...d.lapTicks);
    const bestIdx = d.lapTicks.indexOf(bestLap);
    const diff = d.previousBest != null ? d.totalTicks - d.previousBest : null;
    const el = h(`
      <section class="screen scrim" aria-label="Results">
        <div class="panel results">
          <div class="checker"></div>
          ${d.newBestRace ? '<div class="pb">New personal best!</div>' : ''}
          <div class="inner">
            <div>
              <h2 style="margin:0 0 var(--s2);font-size:28px">Finished!</h2>
              <div class="display total">${timeHTML(fmt(d.totalTicks))}</div>
              <div class="who">${esc(d.nickname || 'Driver')} · ${esc(d.kartName)}${diff != null && !d.newBestRace ? (diff === 0 ? ' · equal to your best!' : ` · ${(diff / 120).toFixed(3)} s off your best`) : ''}</div>
            </div>
            ${d.awards.length ? `<div class="awards">${d.awards.map(a => `<span class="award">${AWARDS[a].icon} ${esc(AWARDS[a].name)}</span>`).join('')}</div>` : ''}
            <ul class="laps">
              ${d.lapTicks.map((t, i) => `<li class="${i === bestIdx ? 'best' : ''}"><span>Lap ${i + 1}${i === bestIdx ? (d.newBestLap ? ' · new best lap!' : ' · fastest') : ''}</span>${timeHTML(fmt(t))}</li>`).join('')}
            </ul>
            <div class="actions" style="margin-top:var(--s2)">
              <button class="btn primary" data-a="share" autofocus>Share my time</button>
              <button class="btn" data-a="again">Race again</button>
              <button class="btn" data-a="garage">Garage</button>
            </div>
          </div>
        </div>
      </section>`);
    el.querySelector('[data-a=share]')!.addEventListener('click', o.onShare);
    el.querySelector('[data-a=again]')!.addEventListener('click', o.onAgain);
    el.querySelector('[data-a=garage]')!.addEventListener('click', o.onGarage);
    this.show(el, o.onAgain);
  }

  share(o: {
    imageUrl: string; canNative: boolean;
    onNative: () => Promise<string>; onWhatsApp: () => Promise<string>; onEmail: () => Promise<string>;
    onSave: () => Promise<string>; onCopy: () => Promise<string>; onBack: () => void;
  }) {
    const el = h(`
      <section class="screen scrim" aria-label="Share">
        <div class="panel">
          <h2>Share your time</h2>
          <div class="share">
            <img alt="Your race result card" src="${o.imageUrl}" />
            <div>
              <div class="targets">
                ${o.canNative ? '<button class="btn primary" data-a="native">Share…</button>' : ''}
                <button class="btn ${o.canNative ? '' : 'primary'}" data-a="wa">WhatsApp</button>
                <button class="btn" data-a="email">Email</button>
                <button class="btn" data-a="save">Save picture</button>
                <button class="btn" data-a="copy">Copy picture</button>
              </div>
              <p class="hint" style="margin-top:var(--s3)">Messenger Kids: use ${o.canNative ? '<strong>Share…</strong> if the app is on this device, or ' : ''}<strong>Save picture</strong> and add it in the app.</p>
              <p class="status" role="status"></p>
            </div>
          </div>
          <div class="actions"><button class="btn" data-a="back">Done</button></div>
        </div>
      </section>`);
    const status = el.querySelector('.status')!;
    const bind = (a: string, fn: () => Promise<string>) => el.querySelector(`[data-a=${a}]`)?.addEventListener('click', async () => {
      status.textContent = '';
      try { status.textContent = await fn(); } catch { status.textContent = "That didn't work here. Try Save picture."; }
    });
    bind('native', o.onNative); bind('wa', o.onWhatsApp); bind('email', o.onEmail); bind('save', o.onSave); bind('copy', o.onCopy);
    el.querySelector('[data-a=back]')!.addEventListener('click', o.onBack);
    this.show(el, o.onBack);
  }
}

/** In-race heads-up display. Pure DOM, updated a few times per frame at most. */
export class Hud {
  readonly el: HTMLElement;
  private lapEl: HTMLElement; private timeEl: HTMLElement; private bestEl: HTMLElement; private deltaEl: HTMLElement;
  private speedBar: HTMLElement; private speedFill: HTMLElement; private speedNum: HTMLElement;
  private bigEl: HTMLElement; private bannerEl: HTMLElement;
  private mini: HTMLCanvasElement; private miniCtx: CanvasRenderingContext2D; private miniBase: HTMLCanvasElement;
  private last = { time: '', lap: '', speed: -1, cls: '' };
  private bannerTimer = 0; private bigTimer = 0; private deltaTimer = 0;
  private toMini: (x: number, z: number) => [number, number];

  constructor(track: Track, kartColor: string, onRestart: () => void, onQuit: () => void) {
    this.el = h(`
      <div class="hud" aria-hidden="true">
        <div class="tl"><div class="cap">Lap</div><div class="lapc"></div><div class="hudbtns"><button class="restart" data-a="restart" tabindex="-1">Restart <span class="key">⌫</span></button><button class="restart quit" data-a="quit" tabindex="-1">Quit</button></div></div>
        <div class="tc"><div class="cap">Time</div><div class="outline cur"></div><div class="deltawrap"></div></div>
        <div class="tr best"><div class="cap">Best lap</div><div class="bestv"></div></div>
        <div class="bl"><canvas class="minimap" width="380" height="300"></canvas></div>
        <div class="br"><div class="speed-num"><span class="sn">0</span> <small>km/h</small></div><div class="speed"><i></i></div></div>
        <div class="big" hidden></div>
        <div class="banner" hidden></div>
      </div>`);
    this.lapEl = this.el.querySelector('.lapc')!;
    for (const [a, fn] of [['restart', onRestart], ['quit', onQuit]] as const) {
      const b = this.el.querySelector<HTMLButtonElement>(`[data-a=${a}]`)!;
      b.addEventListener('mousedown', e => e.preventDefault()); // never take focus: Space is the drift key
      b.addEventListener('click', () => { b.blur(); fn(); });
    }
    this.timeEl = this.el.querySelector('.cur')!;
    this.bestEl = this.el.querySelector('.bestv')!;
    this.deltaEl = this.el.querySelector('.deltawrap')!;
    this.speedBar = this.el.querySelector('.speed')!;
    this.speedFill = this.el.querySelector('.speed > i')!;
    this.speedNum = this.el.querySelector('.sn')!;
    this.bigEl = this.el.querySelector('.big')!;
    this.bannerEl = this.el.querySelector('.banner')!;
    this.mini = this.el.querySelector('.minimap')!;
    this.miniCtx = this.mini.getContext('2d')!;

    // minimap base, cached
    let minX = Infinity, maxX = -Infinity, minZ = Infinity, maxZ = -Infinity;
    for (const s of track.samples) { minX = Math.min(minX, s.x); maxX = Math.max(maxX, s.x); minZ = Math.min(minZ, s.z); maxZ = Math.max(maxZ, s.z); }
    const W = this.mini.width, H = this.mini.height, pad = 22;
    const sc = Math.min((W - pad * 2) / (maxX - minX), (H - pad * 2) / (maxZ - minZ));
    const ox = (W - (maxX - minX) * sc) / 2, oz = (H - (maxZ - minZ) * sc) / 2;
    this.toMini = (x, z) => [ox + (x - minX) * sc, oz + (z - minZ) * sc];
    this.miniBase = document.createElement('canvas');
    this.miniBase.width = W; this.miniBase.height = H;
    const c = this.miniBase.getContext('2d')!;
    const path = () => { c.beginPath(); track.samples.forEach((s, i) => { const [x, y] = this.toMini(s.x, s.z); i ? c.lineTo(x, y) : c.moveTo(x, y); }); c.closePath(); };
    c.lineJoin = 'round';
    path(); c.strokeStyle = '#1d2547'; c.lineWidth = 22; c.stroke();
    path(); c.strokeStyle = '#f7f8fb'; c.lineWidth = 12; c.stroke();
    // dirt section tint
    c.strokeStyle = '#c9a26b'; c.lineWidth = 12; c.beginPath();
    let open = false;
    track.samples.forEach(s => {
      const [x, y] = this.toMini(s.x, s.z);
      if (s.surface === 1) { open ? c.lineTo(x, y) : c.moveTo(x, y); open = true; } else if (open) { c.stroke(); c.beginPath(); open = false; }
    });
    if (open) c.stroke();
    const s0 = track.samples[0];
    const [sx, sy] = this.toMini(s0.x, s0.z);
    c.fillStyle = '#1d2547'; c.fillRect(sx - 3, sy - 12, 6, 24);
    this.kartColor = kartColor;
  }
  private kartColor: string;

  update(o: { lap: number; ticks: number; bestLap: number | null; speed: number; charge: number; boosting: boolean; kart: { x: number; z: number }; ghost: { x: number; z: number } | null }) {
    const lap = `${Math.min(LAPS, o.lap + 1)}<small>/${LAPS}</small>`;
    if (lap !== this.last.lap) { this.lapEl.innerHTML = lap; this.last.lap = lap; }
    const t = fmt(o.ticks);
    if (t !== this.last.time) { this.timeEl.innerHTML = timeHTML(t); this.last.time = t; }
    const b = o.bestLap != null ? fmt(o.bestLap) : '–:––.–––';
    if (this.bestEl.dataset.v !== b) { this.bestEl.innerHTML = timeHTML(b); this.bestEl.dataset.v = b; }
    const kmh = Math.round(o.speed * 3.6);
    if (kmh !== this.last.speed) { this.speedNum.textContent = String(kmh); this.speedFill.style.width = `${Math.min(100, (o.speed / 33) * 100)}%`; this.last.speed = kmh; }
    const cls = `speed${o.boosting ? ' boost' : o.charge === 2 ? ' c2' : o.charge === 1 ? ' c1' : ''}`;
    if (cls !== this.last.cls) { this.speedBar.className = cls; this.last.cls = cls; }

    const c = this.miniCtx;
    c.clearRect(0, 0, this.mini.width, this.mini.height);
    c.drawImage(this.miniBase, 0, 0);
    if (o.ghost) {
      const [gx, gy] = this.toMini(o.ghost.x, o.ghost.z);
      c.beginPath(); c.arc(gx, gy, 9, 0, Math.PI * 2); c.strokeStyle = '#1d2547'; c.lineWidth = 7; c.stroke(); c.strokeStyle = '#f7f8fb'; c.lineWidth = 3; c.stroke();
    }
    const [kx, ky] = this.toMini(o.kart.x, o.kart.z);
    c.beginPath(); c.arc(kx, ky, 11, 0, Math.PI * 2); c.fillStyle = this.kartColor; c.fill(); c.strokeStyle = '#1d2547'; c.lineWidth = 5; c.stroke();
  }

  big(text: string, go = false, ms = 800) {
    this.bigEl.hidden = false;
    this.bigEl.textContent = text;
    this.bigEl.className = `big pop${go ? ' go' : ''}`;
    void this.bigEl.offsetWidth; // restart animation
    clearTimeout(this.bigTimer);
    this.bigTimer = window.setTimeout(() => (this.bigEl.hidden = true), ms);
  }

  banner(text: string | null, red = false, ms = 1600) {
    clearTimeout(this.bannerTimer);
    if (!text) { this.bannerEl.hidden = true; return; }
    if (this.bannerEl.hidden || this.bannerEl.textContent !== text) {
      this.bannerEl.hidden = false;
      this.bannerEl.textContent = text;
      this.bannerEl.className = `banner banner-text${red ? ' red' : ''}`;
    }
    if (ms > 0) this.bannerTimer = window.setTimeout(() => (this.bannerEl.hidden = true), ms);
  }

  delta(ticks: number) {
    const ahead = ticks <= 0;
    const s = `${ahead ? '−' : '+'}${(Math.abs(ticks) / 120).toFixed(2)}`;
    this.deltaEl.innerHTML = `<span class="delta ${ahead ? 'ahead' : 'behind'}">${s}</span>`;
    clearTimeout(this.deltaTimer);
    this.deltaTimer = window.setTimeout(() => (this.deltaEl.innerHTML = ''), 3000);
  }

  destroy() { clearTimeout(this.bannerTimer); clearTimeout(this.bigTimer); clearTimeout(this.deltaTimer); this.el.remove(); }
}

export { kartById };
