import * as THREE from 'three';
import { blobTexture } from './world';

export interface KartStyle { id: string; name: string; body: number; accent: number; helmet: number; number: number }

export const KARTS: KartStyle[] = [
  { id: 'rocket', name: 'Rocket', body: 0xe23b2e, accent: 0xffffff, helmet: 0xffd23f, number: 1 },
  { id: 'sunny', name: 'Sunny', body: 0xffcc1f, accent: 0x1d2a4d, helmet: 0xe23b2e, number: 7 },
  { id: 'splash', name: 'Splash', body: 0x2f7fe0, accent: 0xffffff, helmet: 0x7be0ff, number: 3 },
  { id: 'pickle', name: 'Pickle', body: 0x3fbf5a, accent: 0x14361f, helmet: 0xffffff, number: 8 },
  { id: 'tangerine', name: 'Tangerine', body: 0xff8a1f, accent: 0x1d2a4d, helmet: 0x2f7fe0, number: 5 },
  { id: 'bubblegum', name: 'Bubblegum', body: 0xff6fb5, accent: 0xffffff, helmet: 0x8a5cff, number: 9 },
];

export const kartById = (id: string) => KARTS.find(k => k.id === id) ?? KARTS[0];

export interface KartView {
  root: THREE.Group;
  body: THREE.Group;
  frontWheels: THREE.Object3D[];
  wheels: THREE.Object3D[];
  setOpacity(o: number): void;
  dispose(): void;
}

/** Low-poly kart facing +X, ~2.8 m long. */
export function makeKart(style: KartStyle, ghost = false): KartView {
  const disposables: { dispose(): void }[] = [];
  const mats: THREE.MeshLambertMaterial[] = [];
  const mat = (color: number) => {
    const m = new THREE.MeshLambertMaterial({ color, transparent: ghost, opacity: ghost ? 0.45 : 1, depthWrite: !ghost });
    mats.push(m); disposables.push(m); return m;
  };
  const geo = <T extends THREE.BufferGeometry>(g: T) => (disposables.push(g), g);
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);

  const bodyM = mat(style.body), accentM = mat(style.accent), darkM = mat(0x1b2130), helmetM = mat(style.helmet), visorM = mat(0x1a2a44);

  // chassis tub
  const tub = new THREE.Mesh(geo(new THREE.BoxGeometry(2.4, 0.45, 1.5)), bodyM);
  tub.position.y = 0.45;
  body.add(tub);
  // nose
  const nose = new THREE.Mesh(geo(new THREE.CylinderGeometry(0.35, 0.62, 0.9, 4, 1)), bodyM);
  nose.rotation.z = -Math.PI / 2; nose.rotation.x = Math.PI / 4;
  nose.position.set(1.45, 0.45, 0);
  nose.scale.set(1, 1, 0.7);
  body.add(nose);
  // front bumper + side pods
  const bumper = new THREE.Mesh(geo(new THREE.BoxGeometry(0.25, 0.25, 1.9)), accentM);
  bumper.position.set(1.85, 0.32, 0);
  body.add(bumper);
  for (const s of [-1, 1]) {
    const pod = new THREE.Mesh(geo(new THREE.BoxGeometry(1.2, 0.35, 0.35)), accentM);
    pod.position.set(-0.1, 0.42, s * 0.92);
    body.add(pod);
  }
  // stripe across the bodywork
  const stripe = new THREE.Mesh(geo(new THREE.BoxGeometry(2.0, 0.06, 0.32)), accentM);
  stripe.position.set(0.25, 0.7, 0);
  body.add(stripe);
  // engine + rear wing
  const engine = new THREE.Mesh(geo(new THREE.BoxGeometry(0.6, 0.45, 0.9)), darkM);
  engine.position.set(-1.05, 0.75, 0);
  body.add(engine);
  const wing = new THREE.Mesh(geo(new THREE.BoxGeometry(0.5, 0.1, 1.9)), bodyM);
  wing.position.set(-1.3, 1.25, 0);
  body.add(wing);
  for (const s of [-1, 1]) {
    const strut = new THREE.Mesh(geo(new THREE.BoxGeometry(0.12, 0.45, 0.08)), darkM);
    strut.position.set(-1.25, 1.0, s * 0.6);
    body.add(strut);
  }
  // driver
  const torso = new THREE.Mesh(geo(new THREE.CylinderGeometry(0.32, 0.4, 0.6, 8)), accentM);
  torso.position.set(-0.35, 0.95, 0);
  body.add(torso);
  const helmet = new THREE.Mesh(geo(new THREE.SphereGeometry(0.42, 12, 10)), helmetM);
  helmet.position.set(-0.3, 1.5, 0);
  body.add(helmet);
  const visor = new THREE.Mesh(geo(new THREE.BoxGeometry(0.2, 0.22, 0.6)), visorM);
  visor.position.set(0.02, 1.52, 0);
  body.add(visor);
  const wheelBar = new THREE.Mesh(geo(new THREE.TorusGeometry(0.28, 0.06, 6, 12)), darkM);
  wheelBar.position.set(0.2, 1.05, 0);
  wheelBar.rotation.y = Math.PI / 2; wheelBar.rotation.x = 0.5;
  body.add(wheelBar);

  // wheels
  const wheelGeo = geo(new THREE.CylinderGeometry(0.42, 0.42, 0.45, 12));
  wheelGeo.rotateX(Math.PI / 2);
  const hubGeo = geo(new THREE.CylinderGeometry(0.2, 0.2, 0.47, 8));
  hubGeo.rotateX(Math.PI / 2);
  const tyreM = mat(0x22252b), hubM = mat(0xc9ced6);
  const wheels: THREE.Object3D[] = [], frontWheels: THREE.Object3D[] = [];
  for (const [x, z, front] of [[1.0, 0.98, true], [1.0, -0.98, true], [-0.95, 1.02, false], [-0.95, -1.02, false]] as const) {
    const w = new THREE.Group();
    w.add(new THREE.Mesh(wheelGeo, tyreM), new THREE.Mesh(hubGeo, hubM));
    w.position.set(x, 0.42, z);
    if (!front) w.scale.set(1.12, 1.12, 1.15);
    root.add(w);
    wheels.push(w);
    if (front) frontWheels.push(w);
  }

  // blob shadow
  if (!ghost) {
    const sh = new THREE.Mesh(geo(new THREE.PlaneGeometry(4.2, 3.0)), new THREE.MeshBasicMaterial({ map: blobTexture(), transparent: true, depthWrite: false }));
    disposables.push(sh.material as THREE.Material);
    sh.rotation.x = -Math.PI / 2;
    sh.position.set(-0.3, 0.06, 0.5);
    sh.renderOrder = 2;
    root.add(sh);
  }

  return {
    root, body, wheels, frontWheels,
    setOpacity(o: number) { mats.forEach(m => (m.opacity = o)); },
    dispose() { disposables.forEach(d => d.dispose()); },
  };
}
