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

/** Bakes a part's transform and colour into a non-indexed geometry for merging. */
function part(g: THREE.BufferGeometry, color: number, pos: [number, number, number], rot: [number, number, number] = [0, 0, 0], scl: [number, number, number] = [1, 1, 1]) {
  const m = new THREE.Matrix4().compose(new THREE.Vector3(...pos), new THREE.Quaternion().setFromEuler(new THREE.Euler(...rot)), new THREE.Vector3(...scl));
  const out = (g.index ? g.toNonIndexed() : g).applyMatrix4(m);
  const c = new THREE.Color(color);
  const n = out.getAttribute('position').count;
  const cols = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) cols.set([c.r, c.g, c.b], i * 3);
  out.setAttribute('color', new THREE.BufferAttribute(cols, 3));
  out.deleteAttribute('uv');
  if (g !== out) g.dispose();
  return out;
}

/** Low-poly kart facing +X, ~2.8 m long. Body and each wheel are one draw call. */
export function makeKart(style: KartStyle, ghost = false): KartView {
  const disposables: { dispose(): void }[] = [];
  const mat = new THREE.MeshLambertMaterial({ vertexColors: true, transparent: ghost, opacity: ghost ? 0.45 : 1, depthWrite: !ghost });
  disposables.push(mat);
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);
  const B = style.body, A = style.accent, D = 0x1b2130;

  const parts = [
    part(new THREE.BoxGeometry(2.4, 0.45, 1.5), B, [0, 0.45, 0]), // chassis tub
    part(new THREE.CylinderGeometry(0.35, 0.62, 0.9, 4, 1), B, [1.45, 0.45, 0], [Math.PI / 4, 0, -Math.PI / 2], [1, 1, 0.7]), // nose
    part(new THREE.BoxGeometry(0.25, 0.25, 1.9), A, [1.85, 0.32, 0]), // bumper
    part(new THREE.BoxGeometry(1.2, 0.35, 0.35), A, [-0.1, 0.42, 0.92]), // side pods
    part(new THREE.BoxGeometry(1.2, 0.35, 0.35), A, [-0.1, 0.42, -0.92]),
    part(new THREE.BoxGeometry(2.0, 0.06, 0.32), A, [0.25, 0.7, 0]), // stripe
    part(new THREE.BoxGeometry(0.6, 0.45, 0.9), D, [-1.05, 0.75, 0]), // engine
    part(new THREE.BoxGeometry(0.5, 0.1, 1.9), B, [-1.3, 1.25, 0]), // rear wing
    part(new THREE.BoxGeometry(0.12, 0.45, 0.08), D, [-1.25, 1.0, 0.6]),
    part(new THREE.BoxGeometry(0.12, 0.45, 0.08), D, [-1.25, 1.0, -0.6]),
    part(new THREE.CylinderGeometry(0.32, 0.4, 0.6, 8), A, [-0.35, 0.95, 0]), // driver
    part(new THREE.SphereGeometry(0.42, 12, 10), style.helmet, [-0.3, 1.5, 0]),
    part(new THREE.BoxGeometry(0.2, 0.22, 0.6), 0x1a2a44, [0.02, 1.52, 0]), // visor
    part(new THREE.TorusGeometry(0.28, 0.06, 6, 12), D, [0.2, 1.05, 0], [0.5, Math.PI / 2, 0, ]), // roll hoop
  ];
  const bodyGeo = mergeGeometries(parts);
  parts.forEach(g => g.dispose());
  disposables.push(bodyGeo);
  body.add(new THREE.Mesh(bodyGeo, mat));
  if (!ghost) {
    // silhouette that shows through buildings and trees (drawn only where something is in front)
    const xray = new THREE.MeshBasicMaterial({ color: new THREE.Color(style.body).lerp(new THREE.Color(0xffffff), 0.35), transparent: true, opacity: 0.6, depthFunc: THREE.GreaterDepth, depthWrite: false });
    disposables.push(xray);
    const sil = new THREE.Mesh(bodyGeo, xray);
    sil.renderOrder = 6;
    body.add(sil);
  }

  // wheels: tyre and hub in one geometry
  const tyre = part(new THREE.CylinderGeometry(0.42, 0.42, 0.45, 12), 0x22252b, [0, 0, 0], [Math.PI / 2, 0, 0]);
  const hub = part(new THREE.CylinderGeometry(0.2, 0.2, 0.47, 8), 0xc9ced6, [0, 0, 0], [Math.PI / 2, 0, 0]);
  const wheelGeo = mergeGeometries([tyre, hub]);
  tyre.dispose(); hub.dispose();
  disposables.push(wheelGeo);
  const wheels: THREE.Object3D[] = [], frontWheels: THREE.Object3D[] = [];
  for (const [x, z, front] of [[1.0, 0.98, true], [1.0, -0.98, true], [-0.95, 1.02, false], [-0.95, -1.02, false]] as const) {
    const w = new THREE.Mesh(wheelGeo, mat);
    w.position.set(x, 0.42, z);
    if (!front) w.scale.set(1.12, 1.12, 1.15);
    root.add(w);
    wheels.push(w);
    if (front) frontWheels.push(w);
  }

  // blob shadow
  if (!ghost) {
    const shGeo = new THREE.PlaneGeometry(4.2, 3.0);
    const sh = new THREE.Mesh(shGeo, new THREE.MeshBasicMaterial({ map: blobTexture(), transparent: true, depthWrite: false }));
    disposables.push(shGeo, sh.material as THREE.Material);
    sh.rotation.x = -Math.PI / 2;
    sh.position.set(-0.3, 0.06, 0.5);
    sh.renderOrder = 2;
    root.add(sh);
  }

  return {
    root, body, wheels, frontWheels,
    setOpacity(o: number) { mat.opacity = o; },
    dispose() { disposables.forEach(d => d.dispose()); },
  };
}

function mergeGeometries(gs: THREE.BufferGeometry[]) {
  const names = ['position', 'normal', 'color'] as const;
  const out = new THREE.BufferGeometry();
  for (const n of names) {
    const total = gs.reduce((a, g) => a + g.getAttribute(n).array.length, 0);
    const arr = new Float32Array(total);
    let o = 0;
    for (const g of gs) { arr.set(g.getAttribute(n).array as Float32Array, o); o += g.getAttribute(n).array.length; }
    out.setAttribute(n, new THREE.BufferAttribute(arr, 3));
  }
  out.computeBoundingSphere();
  return out;
}
