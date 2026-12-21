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

type P2 = [number, number];
interface WheelLook { tyre: number; rim: number; rimR: number; band?: number; cap: number; capR: number }
interface Layout {
  parts: THREE.BufferGeometry[];
  wheels: { x: number; z: number; r: number; w: number; front: boolean }[];
  look: WheelLook;
  shadow: [number, number];
}

/** Side profile (x forward, y up) extruded across the car, optionally narrowed by taper(x, y). */
function profile(pts: P2[], width: number, taper?: (x: number, y: number) => number) {
  const shape = new THREE.Shape(pts.map(([x, y]) => new THREE.Vector2(x, y)));
  const g = new THREE.ExtrudeGeometry(shape, { depth: width, bevelEnabled: false, curveSegments: 6 });
  g.translate(0, 0, -width / 2);
  if (taper) {
    const p = g.getAttribute('position');
    for (let i = 0; i < p.count; i++) p.setZ(i, p.getZ(i) * taper(p.getX(i), p.getY(i)));
    g.computeVertexNormals();
  }
  return g;
}

/** Top-down outline (x forward, z across) as a horizontal plate whose top is at yTop. */
function plate(pts: P2[], yTop: number, thick: number) {
  const shape = new THREE.Shape(pts.map(([x, z]) => new THREE.Vector2(x, z)));
  const g = new THREE.ExtrudeGeometry(shape, { depth: thick, bevelEnabled: false });
  g.rotateX(Math.PI / 2); // shape y -> world z, extrusion -> down
  g.translate(0, yTop, 0);
  g.computeVertexNormals();
  return g;
}

/** A thin bar from a to b (suspension arms, struts). */
function rod(a: [number, number, number], b: [number, number, number], t: number, color: number) {
  const va = new THREE.Vector3(...a), vb = new THREE.Vector3(...b);
  const d = vb.clone().sub(va);
  const g = new THREE.BoxGeometry(d.length(), t, t);
  const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(1, 0, 0), d.normalize());
  g.applyMatrix4(new THREE.Matrix4().compose(va.clone().add(vb).multiplyScalar(0.5), q, new THREE.Vector3(1, 1, 1)));
  return part(g, color, [0, 0, 0]);
}

/**
 * Bottom edge of a body side profile, front to rear, with a wheel arch cut over each wheel
 * (arch circle centred on the wheel hub). Extruding the profile cuts the arch right through.
 */
function sill(xFront: number, xRear: number, y0: number, arches: { x: number; cy: number; r: number }[]): P2[] {
  const pts: P2[] = [[xFront, y0]];
  for (const a of [...arches].sort((p, q) => q.x - p.x)) {
    const t0 = Math.asin(Math.max(-1, Math.min(1, (y0 - a.cy) / a.r)));
    for (let k = 0; k <= 10; k++) {
      const t = t0 + ((Math.PI - 2 * t0) * k) / 10;
      pts.push([a.x + a.r * Math.cos(t), a.cy + a.r * Math.sin(t)]);
    }
  }
  pts.push([xRear, y0]);
  return pts;
}

const ease = (v: number) => Math.max(0, Math.min(1, v));

/** Modern F1 car: long narrow nose, multi-element front wing, sidepods, halo, airbox and fin, big rear wing. */
function racer(st: KartStyle): Layout {
  const B = st.body, A = st.accent, D = 0x1b1e24, C = 0x2a2e36;
  const FX = 1.55, RX = -1.4;
  const halo = new THREE.TorusGeometry(0.3, 0.035, 6, 14, Math.PI);
  halo.rotateX(-Math.PI / 2);
  halo.rotateY(-Math.PI / 2);
  const noseTaper = (x: number, y: number) => (1 - 0.7 * Math.pow(ease((x - 0.45) / 2.0), 0.75)) * (y > 0.6 ? 0.85 : 1);
  const coverTaper = (x: number, y: number) => (y > 0.82 ? 0.55 : 1) * (1 - 0.55 * ease((-0.9 - x) / 1.05));
  const podTaper = (x: number) => 1 - 0.55 * ease((-0.5 - x) / 1.0);
  const parts = [
    // floor and diffuser
    part(plate([[1.0, 0.3], [0.55, 0.72], [-1.85, 0.72], [-2.0, 0.5], [-2.0, -0.5], [-1.85, -0.72], [0.55, -0.72], [1.0, -0.3]], 0.15, 0.05), D, [0, 0, 0]),
    // nose and monocoque
    part(profile([[2.48, 0.18], [2.48, 0.3], [1.6, 0.5], [0.7, 0.66], [0.42, 0.74], [-0.42, 0.74], [-0.42, 0.13], [1.3, 0.13], [2.0, 0.16]], 0.78, noseTaper), B, [0, 0, 0]),
    part(new THREE.BoxGeometry(1.6, 0.02, 0.1), A, [1.55, 0.5, 0], [0, 0, -0.2]), // nose stripe
    // sidepods with dark inlets
    part(profile([[0.55, 0.2], [0.55, 0.56], [0.3, 0.62], [-0.5, 0.56], [-1.5, 0.3], [-1.5, 0.16], [0.2, 0.16]], 0.42, podTaper), B, [0, 0, 0.56]),
    part(profile([[0.55, 0.2], [0.55, 0.56], [0.3, 0.62], [-0.5, 0.56], [-1.5, 0.3], [-1.5, 0.16], [0.2, 0.16]], 0.42, podTaper), B, [0, 0, -0.56]),
    part(new THREE.BoxGeometry(0.04, 0.24, 0.34), D, [0.56, 0.42, 0.56]),
    part(new THREE.BoxGeometry(0.04, 0.24, 0.34), D, [0.56, 0.42, -0.56]),
    part(new THREE.BoxGeometry(1.4, 0.03, 0.08), A, [-0.4, 0.6, 0.62], [0, 0, 0.12]), // pod stripes
    part(new THREE.BoxGeometry(1.4, 0.03, 0.08), A, [-0.4, 0.6, -0.62], [0, 0, 0.12]),
    // engine cover, airbox above the driver, shark fin
    part(profile([[0.08, 0.74], [-0.08, 1.1], [-0.55, 1.12], [-1.0, 0.86], [-1.9, 0.52], [-1.98, 0.34], [-1.98, 0.15], [0.08, 0.15]], 0.64, coverTaper), B, [0, 0, 0]),
    part(new THREE.BoxGeometry(0.04, 0.14, 0.17), D, [-0.07, 1.01, 0]),
    part(profile([[-0.55, 1.12], [-1.85, 0.6], [-1.85, 0.82], [-1.0, 1.02]], 0.03), A, [0, 0, 0]),
    // driver
    part(new THREE.SphereGeometry(0.2, 14, 10), st.helmet, [-0.12, 0.86, 0]),
    part(new THREE.BoxGeometry(0.08, 0.07, 0.26), 0x14203a, [0.05, 0.9, 0]),
    // halo
    part(halo, C, [-0.08, 0.99, 0]),
    part(new THREE.BoxGeometry(0.05, 0.24, 0.05), C, [0.25, 0.87, 0], [0, 0, -0.35]),
    part(new THREE.BoxGeometry(0.05, 0.24, 0.05), C, [-0.08, 0.87, 0.3]),
    part(new THREE.BoxGeometry(0.05, 0.24, 0.05), C, [-0.08, 0.87, -0.3]),
    // mirrors
    part(new THREE.BoxGeometry(0.08, 0.07, 0.18), B, [0.38, 0.8, 0.46]),
    part(new THREE.BoxGeometry(0.08, 0.07, 0.18), B, [0.38, 0.8, -0.46]),
    // front wing: swept main plane, two flaps each side, endplates
    part(plate([[2.6, -1.0], [2.6, 1.0], [2.36, 1.0], [2.16, 0.32], [2.16, -0.32], [2.36, -1.0]], 0.17, 0.04), A, [0, 0, 0]),
    part(new THREE.BoxGeometry(0.16, 0.035, 0.66), B, [2.3, 0.24, 0.64], [0, 0, 0.35]),
    part(new THREE.BoxGeometry(0.16, 0.035, 0.66), B, [2.3, 0.24, -0.64], [0, 0, 0.35]),
    part(new THREE.BoxGeometry(0.13, 0.03, 0.6), A, [2.2, 0.31, 0.66], [0, 0, 0.55]),
    part(new THREE.BoxGeometry(0.13, 0.03, 0.6), A, [2.2, 0.31, -0.66], [0, 0, 0.55]),
    part(new THREE.BoxGeometry(0.5, 0.26, 0.035), B, [2.36, 0.24, 1.0]),
    part(new THREE.BoxGeometry(0.5, 0.26, 0.035), B, [2.36, 0.24, -1.0]),
    // rear wing: endplates, main plane, flap, beam wing, pylon, rain light
    part(profile([[-1.82, 0.5], [-1.85, 1.16], [-2.34, 1.16], [-2.34, 0.6]], 0.04), B, [0, 0, 0.53]),
    part(profile([[-1.82, 0.5], [-1.85, 1.16], [-2.34, 1.16], [-2.34, 0.6]], 0.04), B, [0, 0, -0.53]),
    part(new THREE.BoxGeometry(0.36, 0.05, 1.03), A, [-2.12, 0.98, 0]),
    part(new THREE.BoxGeometry(0.22, 0.04, 1.03), A, [-2.0, 1.09, 0], [0, 0, -0.4]),
    part(new THREE.BoxGeometry(0.2, 0.04, 0.9), D, [-2.08, 0.44, 0]),
    part(new THREE.BoxGeometry(0.1, 0.48, 0.05), D, [-2.05, 0.72, 0]),
    part(new THREE.BoxGeometry(0.04, 0.07, 0.1), 0xff3b30, [-2.0, 0.3, 0]),
    // suspension wishbones and push rods
    ...[1, -1].flatMap(s => [
      rod([1.15, 0.44, 0.26 * s], [FX, 0.42, 0.66 * s], 0.035, D),
      rod([0.95, 0.3, 0.3 * s], [FX, 0.3, 0.66 * s], 0.035, D),
      rod([0.8, 0.62, 0.25 * s], [FX, 0.3, 0.62 * s], 0.03, D),
      rod([-1.0, 0.42, 0.3 * s], [RX, 0.44, 0.6 * s], 0.035, D),
      rod([-1.05, 0.3, 0.3 * s], [RX, 0.3, 0.6 * s], 0.035, D),
    ]),
  ];
  return {
    parts,
    wheels: [{ x: FX, z: 0.84, r: 0.36, w: 0.36, front: true }, { x: FX, z: -0.84, r: 0.36, w: 0.36, front: true },
      { x: RX, z: 0.82, r: 0.38, w: 0.46, front: false }, { x: RX, z: -0.82, r: 0.38, w: 0.46, front: false }],
    look: { tyre: 0x1c1e22, rim: 0x2c3038, rimR: 0.62, band: 0xf2c230, cap: 0xc9ced6, capR: 0.16 },
    shadow: [5.6, 2.8],
  };
}

/** Tesla-style electric saloon: smooth nose with no grille, all-glass roof, short fastback tail with a lip, aero wheels. */
function electric(st: KartStyle): Layout {
  const B = st.body, G = 0x16202e, D = 0x1b1e24;
  const FX = 1.38, RX = -1.42, R = 0.34;
  const taper = (x: number, y: number) =>
    (y > 0.9 ? 1 - (y - 0.9) * 0.42 : 1) * (1 - 0.14 * ease((x - 1.65) / 0.6) ** 2) * (1 - 0.1 * ease((-1.75 - x) / 0.5) ** 2);
  const arches = [{ x: FX, cy: R, r: R + 0.07 }, { x: RX, cy: R, r: R + 0.07 }];
  const bodyPts: P2[] = [
    ...sill(2.12, -2.12, 0.2, arches),
    [-2.22, 0.42], [-2.25, 0.68], [-2.2, 0.88], [-1.95, 0.9], [-1.6, 0.96], [-0.75, 1.37], [0, 1.41], [0.25, 1.38], [1.0, 0.93], [1.7, 0.83], [2.08, 0.73], [2.24, 0.56], [2.22, 0.34],
  ];
  const glassPts: P2[] = [[1.025, 0.92], [0.262, 1.395], [0, 1.425], [-0.76, 1.385], [-1.625, 0.955], [-1.45, 0.91], [0.8, 0.91]];
  return {
    parts: [
      part(profile(bodyPts, 1.84, taper), B, [0, 0, 0]),
      part(profile(glassPts, 1.86, taper), G, [0, 0, 0]), // windscreen, side glass and glass roof
      part(new THREE.BoxGeometry(0.03, 0.42, 0.06), B, [-0.12, 1.12, 0.8], [0.42, 0, 0]), // B-pillars
      part(new THREE.BoxGeometry(0.03, 0.42, 0.06), B, [-0.12, 1.12, -0.8], [-0.42, 0, 0]),
      // slim swept headlights, lower intake, full-width tail lights, diffuser
      part(new THREE.BoxGeometry(0.22, 0.07, 0.36), 0xeef4ff, [2.06, 0.7, 0.62], [0, 0.45, -0.25]),
      part(new THREE.BoxGeometry(0.22, 0.07, 0.36), 0xeef4ff, [2.06, 0.7, -0.62], [0, -0.45, -0.25]),
      part(new THREE.BoxGeometry(0.06, 0.08, 1.0), D, [2.21, 0.32, 0]),
      part(new THREE.BoxGeometry(0.08, 0.1, 0.5), 0xd8262a, [-2.2, 0.8, 0.56], [0, -0.3, 0]),
      part(new THREE.BoxGeometry(0.08, 0.1, 0.5), 0xd8262a, [-2.2, 0.8, -0.56], [0, 0.3, 0]),
      part(new THREE.BoxGeometry(0.12, 0.12, 1.4), D, [-2.18, 0.26, 0]),
      // mirrors, flush door seams
      part(new THREE.BoxGeometry(0.2, 0.12, 0.16), B, [0.82, 1.0, 0.97]),
      part(new THREE.BoxGeometry(0.2, 0.12, 0.16), B, [0.82, 1.0, -0.97]),
      part(new THREE.BoxGeometry(0.02, 0.5, 1.86), 0x000000, [-0.12, 0.62, 0]),
    ],
    wheels: [{ x: FX, z: 0.8, r: R, w: 0.26, front: true }, { x: FX, z: -0.8, r: R, w: 0.26, front: true },
      { x: RX, z: 0.8, r: R, w: 0.26, front: false }, { x: RX, z: -0.8, r: R, w: 0.26, front: false }],
    look: { tyre: 0x1c1e22, rim: 0xa7aeb8, rimR: 0.72, cap: 0x3a3f48, capR: 0.5 },
    shadow: [5.2, 2.6],
  };
}

/** Slammed 1980s compact pickup: boxy single cab, long bed with a tonneau cover, chrome bumpers and polished deep-dish wheels. */
function truck(st: KartStyle): Layout {
  const B = st.body, G = 0x16202e, D = 0x1b1e24, CH = 0xe6eaef, GOLD = 0xd9a441;
  const FX = 1.42, RX = -1.3, R = 0.36;
  const tumble = (_x: number, y: number) => (y > 0.98 ? 1 - (y - 0.98) * 0.22 : 1);
  const arches = [{ x: FX, cy: R, r: R + 0.04 }, { x: RX, cy: R, r: R + 0.04 }];
  const bodyPts: P2[] = [
    ...sill(2.28, -2.26, 0.17, arches),
    [-2.28, 0.92], [-0.82, 0.92], [-0.82, 1.47], [-0.06, 1.49], [0.62, 1.0], [0.78, 0.96], [2.2, 0.92], [2.3, 0.88], [2.3, 0.17],
  ];
  // windscreen lies on the slope from (0.62, 1.0) to (-0.06, 1.49)
  const ang = Math.atan2(1.49 - 1.0, -0.06 - 0.62) + Math.PI, len = Math.hypot(0.68, 0.49);
  const nx = 0.49 / len, ny = 0.68 / len;
  return {
    parts: [
      part(profile(bodyPts, 1.72, tumble), B, [0, 0, 0]),
      // glass
      part(new THREE.BoxGeometry(len - 0.08, 0.02, 1.48), G, [0.28 + nx * 0.03, 1.245 + ny * 0.03, 0], [0, 0, ang]),
      part(profile([[0.55, 1.03], [0.02, 1.42], [-0.74, 1.42], [-0.74, 1.03]], 1.74, tumble), G, [0, 0, 0]),
      part(new THREE.BoxGeometry(0.02, 0.3, 1.2), G, [-0.832, 1.24, 0]),
      // tonneau cover and bed rails
      part(plate([[-0.86, -0.8], [-0.86, 0.8], [-2.24, 0.8], [-2.24, -0.8]], 0.945, 0.03), D, [0, 0, 0]),
      // grille with chrome surround and bars, square headlights in chrome bezels
      part(new THREE.BoxGeometry(0.03, 0.3, 1.02), CH, [2.31, 0.68, 0]),
      part(new THREE.BoxGeometry(0.03, 0.22, 0.9), D, [2.322, 0.68, 0]),
      part(new THREE.BoxGeometry(0.02, 0.03, 0.88), CH, [2.335, 0.65, 0]),
      part(new THREE.BoxGeometry(0.02, 0.03, 0.88), CH, [2.335, 0.72, 0]),
      ...[1, -1].flatMap(s => [
        part(new THREE.BoxGeometry(0.03, 0.24, 0.32), CH, [2.31, 0.68, 0.68 * s]),
        part(new THREE.BoxGeometry(0.03, 0.17, 0.25), 0xf4f1dc, [2.322, 0.68, 0.68 * s]),
        part(new THREE.BoxGeometry(0.04, 0.08, 0.12), 0xffb13b, [2.3, 0.46, 0.74 * s]), // indicators
        part(new THREE.BoxGeometry(0.04, 0.3, 0.14), 0xd8262a, [-2.29, 0.68, 0.74 * s]), // tail lights
        part(new THREE.BoxGeometry(0.1, 0.12, 0.12), CH, [0.56, 1.06, 0.92 * s]), // mirrors
      ]),
      // bumpers: rubber strip over chrome
      part(new THREE.BoxGeometry(0.2, 0.06, 1.78), D, [2.35, 0.47, 0]),
      part(new THREE.BoxGeometry(0.18, 0.14, 1.76), CH, [2.34, 0.36, 0]),
      part(new THREE.BoxGeometry(0.16, 0.14, 1.72), CH, [-2.31, 0.32, 0]),
      // gold pinstripe along the shoulder
      part(new THREE.BoxGeometry(4.5, 0.025, 1.728), GOLD, [0, 0.83, 0]),
      // door seam
      part(new THREE.BoxGeometry(0.02, 0.62, 1.726), 0x000000, [-0.3, 0.68, 0]),
    ],
    wheels: [{ x: FX, z: 0.76, r: R, w: 0.3, front: true }, { x: FX, z: -0.76, r: R, w: 0.3, front: true },
      { x: RX, z: 0.76, r: R, w: 0.3, front: false }, { x: RX, z: -0.76, r: R, w: 0.3, front: false }],
    look: { tyre: 0x1c1e22, rim: CH, rimR: 0.8, band: 0xb9c0c9, cap: 0xc4cbd4, capR: 0.32 },
    shadow: [5.4, 2.5],
  };
}

/** How see-through the ghost is (0 = invisible). Kept low so it never distracts. */
export const GHOST_OPACITY = 0.2;

/** Low-poly vehicle facing +X, about 4.5 m long. Body and each wheel are one draw call. */
export function makeKart(style: KartStyle, vehicle: VehicleId = 'racer', ghost = false): KartView {
  const disposables: { dispose(): void }[] = [];
  const mat = new THREE.MeshLambertMaterial({ vertexColors: true, transparent: ghost, opacity: ghost ? GHOST_OPACITY : 1, depthWrite: !ghost });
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
  if (ghost) {
    // Depth-only pre-pass so the faint ghost draws as one clean layer, without its inner parts showing through.
    const pre = new THREE.MeshBasicMaterial({ colorWrite: false });
    disposables.push(pre);
    const pm = new THREE.Mesh(bodyGeo, pre);
    pm.renderOrder = 3;
    body.add(pm);
    bodyMesh.renderOrder = 4;
  } else {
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
      const lk = L.look, cyl = (r: number, w: number, c: number) => part(new THREE.CylinderGeometry(r, r, w, 16), c, [0, 0, 0], [Math.PI / 2, 0, 0]);
      const bits = [cyl(wd.r, wd.w, lk.tyre)];
      if (lk.band) bits.push(cyl(wd.r * (lk.rimR + 0.07), wd.w + 0.01, lk.band));
      bits.push(cyl(wd.r * lk.rimR, wd.w + 0.02, lk.rim), cyl(wd.r * lk.capR, wd.w + 0.03, lk.cap));
      g = mergeGeometries(bits);
      bits.forEach(b => b.dispose());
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
export function vehicleThumbs(style: KartStyle, w = 560, h = 340): Record<VehicleId, string> {
  const r = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
  r.setSize(w, h, false);
  r.setPixelRatio(1);
  const scene = new THREE.Scene();
  scene.add(new THREE.HemisphereLight(0xe8f3ff, 0x7a9a5a, 1.9));
  const sun = new THREE.DirectionalLight(0xfff1d6, 2.2);
  sun.position.set(-3, 8, 5);
  scene.add(sun);
  const cam = new THREE.PerspectiveCamera(30, w / h, 0.1, 50);
  cam.position.set(4.3, 3.0, 5.9);
  cam.lookAt(0, 0.55, 0);
  const out = {} as Record<VehicleId, string>;
  for (const v of VEHICLES) {
    const view = makeKart(style, v.id, false);
    view.root.rotation.y = -0.05; // front three-quarter view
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
