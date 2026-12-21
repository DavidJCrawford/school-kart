import '@fontsource-variable/bricolage-grotesque/standard.css';
import '@fontsource-variable/figtree';
import './ui/app.css';
import * as THREE from 'three';
import { Track, Surface } from './game/track';
import { Colliders } from './game/collision';
import { buildWorld } from './game/world';
import { buildFences } from './game/fences';
import { Bales } from './game/bales';
import { Cones } from './game/cones';
import { TouchControls, goFullscreenLandscape, isTouchDevice, rotatePrompt } from './ui/touch';
import { EastEnd, pizzaLid } from './game/east';
import { diag, groundDiag, readbackWorks, sampleFromAbove, type GroundLevel } from './game/ground-safe';
import { setDiagSource, showDiagnostics } from './debug';
import { FIELD_POLY, SCHOOL_POLY } from './game/site-data';
import { pointInPolyPx, xToPx, zToPy } from './game/coords';
import { DT, Kart, type Controls } from './game/physics';
import { makeKart, kartById, vehicleById, vehicleThumbs, type KartView, type VehicleId } from './game/kart-model';
import { Particles, SkidMarks } from './game/effects';
import { CameraRig, FOV } from './game/camera-rig';
import { Input } from './game/input';
import { Sfx } from './game/audio';
import { AdaptiveQuality } from './game/quality';
import { Race, GO_TICK, LAPS } from './game/race';
import { Hud, UI, type ResultsData } from './ui/ui';
import { AWARDS, store, type AwardId, type Profile } from './storage';
import { renderShareCard, shareText } from './share/share-card';
import { canNativeShare, copyPicture, fileFor, nativeShare, openEmail, openWhatsApp, savePicture } from './share/share';
import { fmt } from './game/race';
import { startDebug } from './debug';
import { startOverview } from './overview';

const params = new URLSearchParams(location.search);
const hex = (n: number) => `#${n.toString(16).padStart(6, '0')}`;

// ---------- Setup ----------
const canvas = document.getElementById('game') as HTMLCanvasElement;
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance', stencil: false });
renderer.setSize(innerWidth, innerHeight);
const quality = new AdaptiveQuality(renderer);

const track = new Track();
track.initSurfaces();
const fences = buildFences(track);
const world = buildWorld(track, fences);
const colliders = new Colliders(track, fences, world.extraColliders);
const scene = world.scene;
const cones = new Cones(track, colliders);
scene.add(cones.mesh);
const bales = new Bales(track, colliders);
scene.add(bales.mesh);
// the east end of Clarkin Rd (roundabout and shops), revealed when the player drives out to it
// Phones: make sure the ground actually draws, stepping down to safer modes if it comes out black.
if (params.get('ground')) world.setGroundLevel(Number(params.get('ground')) as GroundLevel); // testing
{
  const s = track.samples.find(p => p.dirt) ?? track.samples[0];
  const rb = readbackWorks(renderer);
  diag(`GPU readback test: red plane reads ${rb.rgb.join(',')} ${rb.ok ? 'ok' : 'UNRELIABLE, skipping GPU checks'}`);
  for (;;) {
    if (!rb.ok) break;
    const rgb = sampleFromAbove(renderer, scene, s.x, s.z);
    const ok = rgb[0] + rgb[1] + rgb[2] > 30;
    diag(`GPU check at level ${world.groundLevel}: rgb ${rgb.join(',')} ${ok ? 'ok' : 'BLACK'}`);
    if (ok || world.groundLevel >= 3) break;
    world.setGroundLevel((world.groundLevel + 1) as GroundLevel);
  }
}
const east = new EastEnd(world.groundLevel);
if (params.has('diag')) {
  showDiagnostics(renderer);
  // live: what the ground under the car looks like to the GPU, every second
  let live = '';
  setInterval(() => { const rgb = sampleFromAbove(renderer, scene, kart.x + 3, kart.z + 3); live = `ground near car: rgb ${rgb.join(',')}`; }, 1000);
  setDiagSource(() => [`ground level ${world.groundLevel}`, ...groundDiag, live]);
}
scene.add(east.group);
track.extraSurface = east.surfaceAt;
const rig = new CameraRig(innerWidth / innerHeight);
const particles = new Particles();
const skids = new SkidMarks();
scene.add(particles.points, skids.mesh);
particles.setScale(innerHeight * quality.ratio, FOV);

const input = new Input();
// phones and tablets: on-screen d-pad and pedals, and a prompt to hold the phone sideways
const touch = isTouchDevice(params) ? new TouchControls(input) : null;
if (touch) {
  rotatePrompt();
  matchMedia('(orientation: portrait)').addEventListener('change', e => { if (e.matches) pause(); });
}
const sfx = new Sfx();
const ui = new UI(input);
ui.onClick = () => sfx.ui();

let profile: Profile = store.profile();

// ---------- Pizza side quest ----------
type PizzaState = 'none' | 'carrying' | 'delivered';
let pizza: PizzaState = 'none';
let raceAwards: AwardId[] = [];
let shownWrongWay = false;
/**
 * Donut detector: heading turned in one direction while the kart stays on the field inside a
 * small area. Three full turns (and the kart moving, not crawling) earns the Donut! award.
 */
const DONUT_TURNS = 3, DONUT_SPAN = 18, DONUT_MIN_SPEED = 3;
const donut = { turn: 0, lastHeading: 0, minX: 0, maxX: 0, minZ: 0, maxZ: 0, active: false, done: false };
function resetDonut() { donut.turn = 0; donut.active = false; }
function trackDonut() {
  if (donut.done) return;
  const onField = pointInPolyPx(xToPx(kart.x), zToPy(kart.z), FIELD_POLY);
  if (!onField || kart.speed < DONUT_MIN_SPEED) { resetDonut(); return; }
  if (!donut.active) {
    Object.assign(donut, { active: true, turn: 0, lastHeading: kart.heading, minX: kart.x, maxX: kart.x, minZ: kart.z, maxZ: kart.z });
    return;
  }
  let d = kart.heading - donut.lastHeading;
  d = Math.atan2(Math.sin(d), Math.cos(d));
  donut.lastHeading = kart.heading;
  // turning the other way starts a new count
  if (donut.turn !== 0 && Math.sign(d) !== Math.sign(donut.turn) && Math.abs(d) > 1e-4) { resetDonut(); return; }
  donut.turn += d;
  donut.minX = Math.min(donut.minX, kart.x); donut.maxX = Math.max(donut.maxX, kart.x);
  donut.minZ = Math.min(donut.minZ, kart.z); donut.maxZ = Math.max(donut.maxZ, kart.z);
  // too big a circle: start counting again from here
  if (donut.maxX - donut.minX > DONUT_SPAN || donut.maxZ - donut.minZ > DONUT_SPAN) { resetDonut(); return; }
  if (Math.abs(donut.turn) >= DONUT_TURNS * Math.PI * 2) { donut.done = true; award('donut'); }
}
const pizzaBox = (() => {
  const lid = new THREE.CanvasTexture(pizzaLid());
  lid.colorSpace = THREE.SRGBColorSpace;
  const side = new THREE.MeshLambertMaterial({ color: 0xf4efe4 });
  return new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.16, 1.0), [side, side, new THREE.MeshLambertMaterial({ map: lid }), side, side, side]);
})();
/** Put the pizza box on (or take it off) the player's vehicle roof. */
function carryPizza(on: boolean) {
  pizzaBox.removeFromParent();
  if (!on || !kartView) return;
  const box = new THREE.Box3().setFromObject(kartView.body.children[0]);
  const top = (box.max.y - kartView.root.position.y);
  pizzaBox.position.set(-0.2, top + 0.08, 0);
  pizzaBox.rotation.set(0, 0.3, 0);
  kartView.body.add(pizzaBox);
}
function award(id: AwardId) {
  raceAwards.push(id);
  const fresh = store.addAward(id);
  sfx.fanfare();
  hud?.big(AWARDS[id].name, true, 2200);
  hud?.banner(id === 'pizza' ? (fresh ? 'Award unlocked! Now deliver it to school' : 'Now deliver it to school!') : fresh ? 'Award unlocked!' : id === 'delivery' ? 'Delivered!' : 'Sweet!', false, 3200);
}
function resetSideQuests() {
  pizza = 'none';
  raceAwards = [];
  shownWrongWay = false;
  resetDonut();
  donut.done = false;
  carryPizza(false);
  east.reset();
}
/** Reveal the east end, pick up the pizza at the shops, deliver it to school. */
function sideQuests() {
  trackDonut();
  if (!east.revealed && east.near(kart.x, kart.z)) east.reveal();
  if (east.revealed && pizza === 'none' && Math.hypot(kart.x - east.pizzaSpot.x, kart.z - east.pizzaSpot.z) < 4.5) {
    pizza = 'carrying';
    east.setPizzaWaiting(false);
    carryPizza(true);
    award('pizza');
  }
  if (pizza === 'carrying' && pointInPolyPx(xToPx(kart.x), zToPy(kart.z), SCHOOL_POLY)) {
    pizza = 'delivered';
    carryPizza(false);
    award('delivery');
  }
}
sfx.setMuted(profile.muted);

const kart = new Kart();
let kartView: KartView;
let ghostView: KartView;
let builtFor = '';
/** (Re)build the player's vehicle and the ghost (shown as whatever the best race was driven in). */
function buildKartViews() {
  const ghostVehicle: VehicleId = store.best()?.vehicle ?? profile.vehicle;
  const k = `${profile.kart}/${profile.vehicle}/${ghostVehicle}`;
  kart.vehicle = vehicleById(profile.vehicle);
  sfx.setVehicle(profile.vehicle);
  if (k === builtFor) return;
  builtFor = k;
  if (kartView) { scene.remove(kartView.root); kartView.dispose(); }
  if (ghostView) { scene.remove(ghostView.root); ghostView.dispose(); }
  const style = kartById(profile.kart);
  kartView = makeKart(style, profile.vehicle);
  ghostView = makeKart(style, ghostVehicle, true);
  ghostView.root.visible = false;
  scene.add(kartView.root, ghostView.root);
}
buildKartViews();

const gridPose = () => {
  const m = track.count;
  const s = track.samples[m - 6];
  return { x: s.x, z: s.z, heading: Math.atan2(s.tz, s.tx) };
};
{ const p = gridPose(); kart.place(p.x, p.z, p.heading); }

const overviewCam = params.has('overview') ? startOverview(scene, params) : null;
if (params.has('debug') || params.has('stats') || params.has('map')) startDebug({ scene, track, colliders, renderer, quality, params });

// ---------- State ----------
type Mode = 'menu' | 'race' | 'paused' | 'results';
let mode: Mode = 'menu';
let race: Race | null = null;
let hud: Hud | null = null;
let finishAt = 0;
let captureFrame = false;
let frameCopy: HTMLCanvasElement | null = null;
let lastResults: ResultsData | null = null;
const ctl: Controls = { throttle: 0, brake: 0, steer: 0, drift: false };
let lastCharge = 0;

function setLamps(n: number, go = false) {
  world.gantryLamps.forEach((m, i) => {
    m.emissive.setHex(go ? 0x2bd96b : i < n ? 0xff3322 : 0x000000);
    m.color.setHex(go ? 0x2bd96b : i < n ? 0xff3322 : 0x222831);
  });
}

function toTitle() {
  mode = 'menu';
  race = null;
  hud?.destroy(); hud = null;
  setLamps(0);
  ghostView.root.visible = false;
  const p = gridPose(); kart.place(p.x, p.z, p.heading);
  resetSideQuests();
  ui.title({
    best: store.best(),
    awards: store.awards(),
    returning: !!profile.nickname,
    onRace: () => { sfx.unlock(); profile.nickname ? toPicker() : toGarage(true); },
    onGarage: () => { sfx.unlock(); toGarage(false); },
    onHelp: () => ui.help(toTitle),
  });
}

function toGarage(firstTime: boolean) {
  mode = 'menu';
  hud?.destroy(); hud = null;
  ui.garage(profile, {
    firstTime,
    onBack: toTitle,
    onDone: p => {
      profile = p;
      store.saveProfile(profile);
      sfx.setMuted(profile.muted);
      toPicker();
    },
  });
}

const thumbCache = new Map<string, Record<VehicleId, string>>();
/** Before every race: choose a vehicle and colour. */
function toPicker() {
  mode = 'menu';
  race = null;
  hud?.destroy(); hud = null;
  ghostView.root.visible = false;
  ui.picker(profile, {
    thumbs: colour => {
      let t = thumbCache.get(colour);
      if (!t) thumbCache.set(colour, (t = vehicleThumbs(kartById(colour))));
      return t;
    },
    onBack: toTitle,
    onGo: p => {
      profile = p;
      store.saveProfile(profile);
      buildKartViews();
      startRace();
    },
  });
}

function startRace() {
  sfx.unlock();
  if (touch) void goFullscreenLandscape();
  ui.clear();
  hud?.destroy();
  buildKartViews();
  hud = new Hud(track, hex(kartById(profile.kart).body), () => { if (mode === 'race') startRace(); }, () => {
    if (mode !== 'race') return;
    sfx.engine(false, 0, 0, 0, false);
    toTitle();
  });
  ui.root.append(hud.el);
  const p = gridPose();
  kart.place(p.x, p.z, p.heading);
  rig.snap(p.x, p.z);
  if (mode === 'menu') rig.startIntro();
  particles.clear(); skids.clear(); cones.reset(); bales.reset();
  resetSideQuests();
  setLamps(0);
  const best = store.best();
  const ghost = profile.ghost ? store.ghost() : null;
  ghostView.root.visible = !!ghost;
  race = new Race(track, kart, ghost, ghost && best ? best.lapTicks : null, {
    lamp: n => { setLamps(n); sfx.beep(); hud?.big(String(4 - n), false, 700); },
    go: () => { setLamps(3, true); sfx.beep(true); hud?.big('Go!', true, 700); if (kart.boostTime > 0) { sfx.boost(); hud?.banner('Perfect start!', false, 1200); } },
    lap: (i, _t, delta) => {
      sfx.lap();
      if (delta != null) hud?.delta(delta);
      if (i + 1 === LAPS - 1) hud?.banner('Final lap!', false, 1500);
    },
    finish: onFinish,
  });
  mode = 'race';
  acc = 0;
}

function onFinish() {
  if (!race) return;
  sfx.fanfare();
  hud?.big('Finish!', true, 1600);
  setLamps(3, true);
  finishAt = performance.now();
  frameCopy = null;
  const total = race.raceTicks;
  const laps = race.lapTicks.slice();
  const prev = store.best();
  const bestLap = Math.min(...laps);
  const newBestRace = !prev || total < prev.totalTicks;
  const newBestLap = !prev || bestLap < prev.bestLapTicks;
  store.saveBest({
    totalTicks: newBestRace ? total : prev!.totalTicks,
    lapTicks: newBestRace ? laps : prev!.lapTicks,
    bestLapTicks: newBestLap ? bestLap : prev!.bestLapTicks,
    races: (prev?.races ?? 0) + 1,
    date: newBestRace ? new Date().toISOString() : prev!.date,
    vehicle: newBestRace ? profile.vehicle : prev!.vehicle ?? profile.vehicle,
  });
  if (newBestRace) store.saveGhost(race.recording());
  lastResults = {
    nickname: profile.nickname, kartName: `${kartById(profile.kart).name} ${vehicleById(profile.vehicle).name}`, totalTicks: total, lapTicks: laps,
    newBestRace, newBestLap, previousBest: prev?.totalTicks ?? null, awards: [...raceAwards],
  };
}

function showResults() {
  if (!lastResults) return;
  mode = 'results';
  hud?.destroy(); hud = null;
  ui.results(lastResults, { onShare: openShare, onAgain: toPicker, onGarage: () => toGarage(false) });
}

let shareUrl: string | null = null;
async function openShare() {
  if (!lastResults || !frameCopy) return;
  const d = lastResults;
  const blob = await renderShareCard(frameCopy, d, hex(kartById(profile.kart).body));
  const name = `school-kart-${fmt(d.totalTicks).replace(/[:.]/g, '-')}.png`;
  const file = fileFor(blob, name);
  const text = shareText(d);
  if (shareUrl) URL.revokeObjectURL(shareUrl);
  shareUrl = URL.createObjectURL(blob);
  ui.share({
    imageUrl: shareUrl,
    canNative: canNativeShare(file),
    onNative: () => nativeShare(file, text),
    onWhatsApp: async () => openWhatsApp(blob, name, text),
    onEmail: async () => openEmail(blob, name, text),
    onSave: async () => savePicture(blob, name),
    onCopy: () => copyPicture(blob),
    onBack: showResults,
  });
}

function pause() {
  if (mode !== 'race') return;
  mode = 'paused';
  sfx.engine(false, 0, 0, 0, false);
  ui.pause({
    onResume: () => { ui.clear(); mode = 'race'; acc = 0; },
    onRestart: startRace,
    onQuit: toTitle,
  });
}

input.onGame(a => {
  if (a === 'mute') { profile.muted = !profile.muted; store.saveProfile(profile); sfx.setMuted(profile.muted); return; }
  if (mode === 'race' && race) {
    if (a === 'pause') pause();
    else if (a === 'restart') startRace();
    else if (a === 'reset' && race.phase === 'racing') {
      const p = race.resetPose();
      kart.place(p.x, p.z, p.heading);
      skids.add(0, null, 0); skids.add(1, null, 0);
    }
  } else if (mode === 'paused' && a === 'pause') {
    ui.clear(); mode = 'race'; acc = 0;
  }
});

addEventListener('resize', () => {
  renderer.setSize(innerWidth, innerHeight);
  rig.resize(innerWidth / innerHeight);
});
let autoPause = !params.has('test');
document.addEventListener('visibilitychange', () => { if (document.hidden && autoPause) pause(); });

// ---------- Loop ----------
let acc = 0;
let last = performance.now();
let time = 0;
const tmpV = { x: 0, z: 0 };

function wheelWorld(lx: number, lz: number, out: { x: number; z: number }) {
  const c = Math.cos(kart.heading), s = Math.sin(kart.heading);
  out.x = kart.x + lx * c - lz * s;
  out.z = kart.z + lx * s + lz * c;
  return out;
}

function effects(dt: number) {
  const sp = kart.speed;
  const onDirt = kart.surface === Surface.Dirt, onGrass = kart.surface === Surface.Grass || kart.surface === Surface.Turf;
  const sliding = kart.drifting || kart.slip > 0.45;
  for (const side of [0, 1] as const) {
    const w = wheelWorld(-0.95, side ? 1.0 : -1.0, tmpV);
    if (sliding && sp > 5 && !onGrass) skids.add(side, w, onDirt ? 0.6 : 0.9);
    else skids.add(side, null, 0);
    const rate = dt * 60;
    if ((onDirt || onGrass) && sp > 4 && Math.random() < rate * (onDirt ? 0.9 : 0.4)) {
      particles.emit(w.x, 0.4, w.z, -kart.vx * 0.15 + (Math.random() - 0.5) * 2, 1.2 + Math.random(), -kart.vz * 0.15 + (Math.random() - 0.5) * 2, onDirt ? 0xc8a27a : 0x9cc27a, 1.4, 0.9, 3);
    } else if (sliding && sp > 6 && Math.random() < rate * 0.6) {
      particles.emit(w.x, 0.3, w.z, (Math.random() - 0.5) * 1.5, 1.0, (Math.random() - 0.5) * 1.5, 0xe9ecf2, 1.1, 0.7, 2.6);
    }
    if (kart.drifting && kart.charge > 0 && Math.random() < rate * 0.8) {
      particles.emit(w.x, 0.3, w.z, (Math.random() - 0.5) * 4, 2 + Math.random() * 2, (Math.random() - 0.5) * 4, kart.charge === 2 ? 0xff9a2e : 0x4fa8ff, 0.45, 0.3, 0);
    }
  }
  if (kart.boostTime > 0 && Math.random() < dt * 40) {
    const w = wheelWorld(-1.6, 0, tmpV);
    particles.emit(w.x, 0.7, w.z, -kart.vx * 0.2, 0.5, -kart.vz * 0.2, 0xffd23f, 0.9, 0.35, 1);
  }
  particles.update(dt);
}

function poseKartView(v: KartView, x: number, z: number, heading: number) {
  v.root.position.set(x, 0, z);
  v.root.rotation.y = -heading;
}

let autopilot = false;
function simStep() {
  if (!race) return;
  input.controls(ctl);
  if (autopilot) autoDrive(ctl);
  if (race.phase === 'countdown') { ctl.throttle = ctl.brake = ctl.steer = 0; ctl.drift = false; }
  if (race.phase === 'finished') { ctl.throttle = 0; ctl.brake = 0.35; ctl.drift = false; }
  race.step(input.throttleHeld || (autopilot && race.tick > GO_TICK - 20));
  kart.step(ctl, track, colliders);
  if (kart.hitSpeed > 3) { sfx.bump(kart.hitSpeed); rig.bump(kart.hitSpeed); }
  if (race.phase === 'racing') sideQuests();
  bales.update(1 / 120); // in the fixed step so pushes are deterministic
  const baleHit = bales.collide(kart);
  for (const b of bales.movers()) cones.collide(b);
  if (baleHit > 1.5) {
    sfx.bump(baleHit * 0.8); rig.bump(baleHit * 0.6);
    for (let i = 0; i < 10; i++) particles.emit(kart.x, 0.8, kart.z, (Math.random() - 0.5) * 4, 1.5 + Math.random() * 2, (Math.random() - 0.5) * 4, 0xe8c35a, 0.5, 0.7, 2);
  }
  const coneHits = cones.collide(kart);
  if (coneHits) {
    const k = Math.pow(0.94, coneHits);
    kart.vx *= k; kart.vz *= k;
    sfx.bump(3 + coneHits);
    for (let i = 0; i < 6; i++) particles.emit(kart.x, 0.5, kart.z, (Math.random() - 0.5) * 5, 2 + Math.random() * 2, (Math.random() - 0.5) * 5, 0xff7a1a, 0.6, 0.4, 2);
  }
}

/** Dev/test autopilot: chase a point ahead on the centreline. */
function autoDrive(c: Controls) {
  if (!race) return;
  const m = track.count;
  const look = Math.round(4 + kart.speed * 0.3);
  const t = track.samples[(race.progressIdx + look) % m];
  const want = Math.atan2(t.z - kart.z, t.x - kart.x);
  let d = want - kart.heading; d = Math.atan2(Math.sin(d), Math.cos(d));
  c.steer = Math.max(-1, Math.min(1, d * 2.2));
  const k = Math.abs(track.samples[(race.progressIdx + look + 6) % m].curv);
  const narrow = track.samples[(race.progressIdx + look) % m].halfWidth < 2.6;
  const target = Math.min(k > 1 / 12 ? 10 : k > 1 / 20 ? 13 : k > 1 / 35 ? 18 : 30, narrow ? 15 : 30);
  c.throttle = kart.speed < target ? 1 : 0;
  c.brake = kart.speed > target + 3 ? 1 : 0;
  c.drift = false;
}

function frame(now: number) {
  requestAnimationFrame(frame);
  const rawMs = now - last;
  const dt = Math.max(0, Math.min(0.1, rawMs / 1000));
  last = Math.max(last, now);
  time += dt;
  quality.frame(rawMs);
  input.poll();
  touch?.visible(mode === 'race');

  if ((mode === 'race') && race) {
    acc += dt;
    let steps = 0;
    while (acc >= DT && steps < 8) {
      simStep();
      acc -= DT;
      steps++;
    }
    if (steps === 8) acc = 0;
    if (kart.charge === 0 && lastCharge > 0 && kart.boostTime > 0) sfx.boost();
    lastCharge = kart.charge;
    const a = acc / DT;
    const x = kart.px + (kart.x - kart.px) * a, z = kart.pz + (kart.z - kart.pz) * a;
    let dh = kart.heading - kart.ph; dh = Math.atan2(Math.sin(dh), Math.cos(dh));
    poseKartView(kartView, x, z, kart.ph + dh * a);
    const g = race.ghostPose(a);
    ghostView.root.visible = !!g && profile.ghost;
    if (g) poseKartView(ghostView, g.x, g.z, g.heading);
    rig.follow(x, z, kart.vx, kart.vz, kart.speed, dt);
    sfx.engine(true, kart.speed, ctl.throttle, kart.slip, kart.boostTime > 0);
    hud?.update({
      lap: race.lap, ticks: race.raceTicks,
      bestLap: (() => { const b = store.best()?.bestLapTicks ?? null; const cur = race.lapTicks.length ? Math.min(...race.lapTicks) : null; return b == null ? cur : cur == null ? b : Math.min(b, cur); })(),
      speed: kart.speed, charge: kart.drifting ? kart.charge : 0, boosting: kart.boostTime > 0,
      kart: { x, z }, ghost: g,
    });
    // only touch the banner when the wrong-way state changes, so other banners can show
    if (race.phase === 'racing' && race.wrongWay !== shownWrongWay) { shownWrongWay = race.wrongWay; hud?.banner(shownWrongWay ? 'Wrong way!' : null, true, 0); }
    if (race.phase === 'countdown' && race.tick < GO_TICK) { /* waiting */ }
    // grab the share-card frame once the kart has rolled clear of the gantry
    if (race.phase === 'finished' && finishAt && !frameCopy && now - finishAt > 900) captureFrame = true;
    if (race.phase === 'finished' && finishAt && now - finishAt > 1800) { finishAt = 0; sfx.engine(false, 0, 0, 0, false); showResults(); }
  } else if (mode === 'menu') {
    // zoomed-out view of the whole school, framed beside the title panel
    const panel = document.querySelector<HTMLElement>('.screen.scrim-left .title');
    rig.overview(time, panel ? Math.min(innerWidth * 0.55, panel.getBoundingClientRect().right) : 0, innerWidth);
    poseKartView(kartView, kart.x, kart.z, kart.heading);
  }

  // kart body animation
  const speed = kart.speed;
  kartView.body.rotation.x = -kart.steerVis * Math.min(1, speed / 20) * 0.07;
  kartView.frontWheels.forEach(w => (w.rotation.y = -kart.steerVis * 0.45));
  kartView.wheels.forEach(w => (w.rotation.z -= (kart.forwardSpeed * dt) / 0.42));

  if (mode === 'race') effects(dt); else particles.update(dt);
  cones.update(dt);
  east.animate(dt, time);

  renderer.render(scene, overviewCam ?? rig.camera);
  if (captureFrame) {
    captureFrame = false;
    frameCopy = document.createElement('canvas');
    frameCopy.width = canvas.width; frameCopy.height = canvas.height;
    frameCopy.getContext('2d')!.drawImage(canvas, 0, 0);
  }
}

toTitle();
requestAnimationFrame(frame);

// Expose for debugging in dev
if (import.meta.env.DEV || params.has('test')) Object.assign(window, {
  kart, track, race: () => race, renderer, scene, rig, startRace, cones, bales, east,
  setAutopilot: (on: boolean) => (autopilot = on),
  /** run the simulation synchronously for n seconds (tests: hidden tabs throttle rAF) */
  frame: (n = 1) => { for (let i = 0; i < n; i++) frame(last + 1000 / 60); },
  noAutoPause: () => (autoPause = false),
  ff: (sec: number) => { for (let i = 0; i < sec * 120; i++) simStep(); },
});
