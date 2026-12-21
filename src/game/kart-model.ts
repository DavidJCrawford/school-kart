import * as THREE from 'three';
import { blobTexture } from './world';
import { VEHICLES, type VehicleId } from './vehicles';
export { VEHICLES, vehicleById, type Vehicle, type VehicleId } from './vehicles';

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

interface Layout { parts: THREE.BufferGeometry[]; wheels: { x: number; z: number; r: number; w: number; front: boolean }[]; shadow: [number, number] }

/** F1-style open-wheeler: needle nose, front and rear wings, exposed wheels. */
function racer(st: KartStyle): Layout {
  const B = st.body, A = st.accent, D = 0x1b2130;
  return {
    parts: [
      part(new THREE.BoxGeometry(2.2, 0.4, 0.9), B, [0, 0.45, 0]), // monocoque
      part(new THREE.BoxGeometry(1.3, 0.32, 0.5), B, [1.65, 0.38, 0]), // nose
      part(new THREE.BoxGeometry(0.4, 0.08, 2.0), A, [2.25, 0.22, 0]), // front wing
      part(new THREE.BoxGeometry(1.1, 0.34, 0.4), B, [-0.15, 0.4, 0.62]), // sidepods
      part(new THREE.BoxGeometry(1.1, 0.34, 0.4), B, [-0.15, 0.4, -0.62]),
      part(new THREE.BoxGeometry(1.7, 0.05, 0.22), A, [0.55, 0.67, 0]), // stripe
      part(new THREE.BoxGeometry(0.9, 0.5, 0.5), B, [-0.75, 0.85, 0]), // engine cover / airbox
      part(new THREE.BoxGeometry(0.45, 0.08, 1.9), A, [-1.3, 1.3, 0]), // rear wing
      part(new THREE.BoxGeometry(0.4, 0.5, 0.06), D, [-1.3, 1.05, 0.9]),
      part(new THREE.BoxGeometry(0.4, 0.5, 0.06), D, [-1.3, 1.05, -0.9]),
      part(new THREE.SphereGeometry(0.34, 12, 10), st.helmet, [0.05, 0.98, 0]), // driver
      part(new THREE.BoxGeometry(0.16, 0.18, 0.5), 0x1a2a44, [0.3, 1.0, 0]),
      part(new THREE.TorusGeometry(0.3, 0.05, 6, 12), D, [0.25, 0.85, 0], [0, Math.PI / 2, 0]), // halo
    ],
    wheels: [{ x: 1.15, z: 0.95, r: 0.38, w: 0.4, front: true }, { x: 1.15, z: -0.95, r: 0.38, w: 0.4, front: true },
      { x: -1.0, z: 1.0, r: 0.46, w: 0.5, front: false }, { x: -1.0, z: -1.0, r: 0.46, w: 0.5, front: false }],
    shadow: [4.6, 2.8],
  };
}

/** Side profile (x forward, y up) extruded across the car. */
function profile(pts: [number, number][], width: number) {
  const shape = new THREE.Shape(pts.map(([x, y]) => new THREE.Vector2(x, y)));
  const g = new THREE.ExtrudeGeometry(shape, { depth: width, bevelEnabled: false });
  g.translate(0, 0, -width / 2);
  return g;
}

/** A sleek generic electric car: smooth fastback body, glass canopy, no grille. */
function electric(st: KartStyle): Layout {
  const B = st.body, G = 0x1a2a44, D = 0x1b2130;
  return {
    parts: [
      part(profile([[-1.75, 0.3], [1.72, 0.3], [1.82, 0.55], [1.15, 0.8], [0.45, 1.32], [-0.75, 1.36], [-1.55, 0.98], [-1.78, 0.72]], 1.7), B, [0, 0, 0]),
      part(profile([[1.0, 0.84], [0.42, 1.27], [-0.72, 1.3], [-1.42, 0.96], [-1.3, 0.86]], 1.74), G, [0, 0, 0]), // glasshouse
      part(new THREE.BoxGeometry(0.06, 0.1, 1.5), 0xff5a4a, [-1.76, 0.8, 0]), // light bar
      part(new THREE.BoxGeometry(0.06, 0.08, 1.3), 0xf4f7ff, [1.79, 0.58, 0]),
      part(new THREE.BoxGeometry(3.3, 0.14, 1.72), D, [0, 0.33, 0]), // sill
      part(new THREE.SphereGeometry(0.26, 10, 8), st.helmet, [0.0, 1.05, 0.38]), // driver through the glass
    ],
    wheels: [{ x: 1.15, z: 0.82, r: 0.36, w: 0.3, front: true }, { x: 1.15, z: -0.82, r: 0.36, w: 0.3, front: true },
      { x: -1.15, z: 0.82, r: 0.36, w: 0.3, front: false }, { x: -1.15, z: -0.82, r: 0.36, w: 0.3, front: false }],
    shadow: [4.6, 2.6],
  };
}

/** Mini truck: tall cab, flat tray, chunky tyres. */
function truck(st: KartStyle): Layout {
  const B = st.body, A = st.accent, D = 0x1b2130, T = 0x8a9099;
  return {
    parts: [
      part(new THREE.BoxGeometry(3.3, 0.3, 1.6), D, [0, 0.62, 0]), // chassis
      part(new THREE.BoxGeometry(1.3, 1.05, 1.6), B, [0.95, 1.25, 0]), // cab
      part(new THREE.BoxGeometry(0.06, 0.5, 1.4), 0x1a2a44, [1.61, 1.45, 0]), // windscreen
      part(new THREE.BoxGeometry(1.0, 0.45, 0.06), 0x1a2a44, [0.95, 1.45, 0.81]),
      part(new THREE.BoxGeometry(1.0, 0.45, 0.06), 0x1a2a44, [0.95, 1.45, -0.81]),
      part(new THREE.BoxGeometry(1.4, 0.08, 1.64), A, [0.95, 1.8, 0]), // roof stripe
      part(new THREE.BoxGeometry(1.8, 0.12, 1.6), T, [-0.75, 0.86, 0]), // tray floor
      part(new THREE.BoxGeometry(1.8, 0.4, 0.08), T, [-0.75, 1.1, 0.78]), // tray sides
      part(new THREE.BoxGeometry(1.8, 0.4, 0.08), T, [-0.75, 1.1, -0.78]),
      part(new THREE.BoxGeometry(0.08, 0.4, 1.6), T, [-1.62, 1.1, 0]),
      part(new THREE.BoxGeometry(0.4, 0.4, 0.4), 0xc98a3c, [-0.5, 1.12, 0.3]), // a hay bale in the back
      part(new THREE.BoxGeometry(0.16, 0.3, 1.7), A, [1.68, 0.7, 0]), // bumper
      part(new THREE.SphereGeometry(0.28, 10, 8), st.helmet, [0.85, 1.45, 0.35]),
    ],
    wheels: [{ x: 1.0, z: 0.85, r: 0.5, w: 0.45, front: true }, { x: 1.0, z: -0.85, r: 0.5, w: 0.45, front: true },
      { x: -1.05, z: 0.85, r: 0.5, w: 0.45, front: false }, { x: -1.05, z: -0.85, r: 0.5, w: 0.45, front: false }],
    shadow: [4.4, 2.8],
  };
}

/** Low-poly vehicle facing +X, about 3 m long. Body and each wheel are one draw call. */
export function makeKart(style: KartStyle, vehicle: VehicleId = 'racer', ghost = false): KartView {
  const disposables: { dispose(): void }[] = [];
  const mat = new THREE.MeshLambertMaterial({ vertexColors: true, transparent: ghost, opacity: ghost ? 0.45 : 1, depthWrite: !ghost });
  disposables.push(mat);
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);
  const L = vehicle === 'electric' ? electric(style) : vehicle === 'truck' ? truck(style) : racer(style);

  const bodyGeo = mergeGeometries(L.parts);
  L.parts.forEach(g => g.dispose());
  disposables.push(bodyGeo);
  const bodyMesh = new THREE.Mesh(bodyGeo, mat);
  body.add(bodyMesh);
  if (!ghost) {
    // Silhouette that shows through buildings and trees. It is drawn after the world but before
    // the vehicle itself (render order 1 vs 2), so it only tests against the world's depth and
    // only appears where something is in front; the vehicle then paints over it where visible.
    const xray = new THREE.MeshBasicMaterial({ color: new THREE.Color(style.body).lerp(new THREE.Color(0xffffff), 0.45), depthFunc: THREE.GreaterDepth, depthWrite: false });
    disposables.push(xray);
    const sil = new THREE.Mesh(bodyGeo, xray);
    sil.renderOrder = 1;
    sil.userData.xray = true;
    body.add(sil);
    bodyMesh.renderOrder = 2;
  }

  // wheels: tyre and hub in one geometry per size
  const geoFor = new Map<string, THREE.BufferGeometry>();
  const wheels: THREE.Object3D[] = [], frontWheels: THREE.Object3D[] = [];
  for (const wd of L.wheels) {
    const k = `${wd.r}/${wd.w}`;
    let g = geoFor.get(k);
    if (!g) {
      const tyre = part(new THREE.CylinderGeometry(wd.r, wd.r, wd.w, 12), 0x22252b, [0, 0, 0], [Math.PI / 2, 0, 0]);
      const hub = part(new THREE.CylinderGeometry(wd.r * 0.48, wd.r * 0.48, wd.w + 0.02, 8), 0xc9ced6, [0, 0, 0], [Math.PI / 2, 0, 0]);
      g = mergeGeometries([tyre, hub]);
      tyre.dispose(); hub.dispose();
      geoFor.set(k, g);
      disposables.push(g);
    }
    const w = new THREE.Mesh(g, mat);
    w.renderOrder = 2;
    w.position.set(wd.x, wd.r, wd.z);
    root.add(w);
    wheels.push(w);
    if (wd.front) frontWheels.push(w);
  }

  // blob shadow
  if (!ghost) {
    const shGeo = new THREE.PlaneGeometry(L.shadow[0], L.shadow[1]);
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

/** Renders a small three-quarter picture of each vehicle (for the picker). */
export function vehicleThumbs(style: KartStyle, w = 280, h = 170): Record<VehicleId, string> {
  const r = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
  r.setSize(w, h, false);
  r.setPixelRatio(1);
  const scene = new THREE.Scene();
  scene.add(new THREE.HemisphereLight(0xe8f3ff, 0x7a9a5a, 1.9));
  const sun = new THREE.DirectionalLight(0xfff1d6, 2.2);
  sun.position.set(-3, 8, 5);
  scene.add(sun);
  const cam = new THREE.PerspectiveCamera(30, w / h, 0.1, 50);
  cam.position.set(4.6, 3.6, 6.2);
  cam.lookAt(0, 0.6, 0);
  const out = {} as Record<VehicleId, string>;
  for (const v of VEHICLES) {
    const view = makeKart(style, v.id, false);
    view.root.rotation.y = 0.5;
    view.root.traverse(c => { const m = (c as THREE.Mesh).material as THREE.Material | undefined; if (c.userData.xray || m?.transparent) c.visible = false; });
    scene.add(view.root);
    r.render(scene, cam);
    out[v.id] = r.domElement.toDataURL('image/png');
    scene.remove(view.root);
    view.dispose();
  }
  r.dispose();
  r.forceContextLoss();
  return out;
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
