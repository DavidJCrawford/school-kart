import * as THREE from 'three';
import { ALL_BUILDINGS, PARKED_CARS, PROPS, SHADE_SAILS, TREES, type BuildingDef } from './site-data';
import { M_PER_PX, pxToWorld, pxToX, pxToZ, WORLD, type V2 } from './coords';
import type { Track } from './track';
import { bayPose, sailPoles, type Circle } from './collision';
import type { Fence } from './fences';
import { paintBlob, paintChecker, paintDetail, paintGround, paintRoofStripes, paintWindows, rng } from './ground-paint';

const tex = (c: HTMLCanvasElement, opts: { repeat?: boolean; srgb?: boolean; aniso?: number } = {}) => {
  const t = new THREE.CanvasTexture(c);
  if (opts.srgb !== false) t.colorSpace = THREE.SRGBColorSpace;
  if (opts.repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = opts.aniso ?? 4;
  t.generateMipmaps = true;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  return t;
};

/** Accumulates flat-shaded triangles with colour and uv. */
class GeoBuilder {
  pos: number[] = []; nor: number[] = []; col: number[] = []; uv: number[] = [];
  private a = new THREE.Vector3(); private b = new THREE.Vector3(); private c = new THREE.Vector3();
  private n = new THREE.Vector3(); private t = new THREE.Vector3();

  /** Adds a triangle, flipping its winding so the normal points away from `inside`. */
  tri(p: number[][], color: THREE.Color, uvs: number[][], inside: THREE.Vector3) {
    this.a.fromArray(p[0]); this.b.fromArray(p[1]); this.c.fromArray(p[2]);
    this.n.subVectors(this.b, this.a).cross(this.t.subVectors(this.c, this.a)).normalize();
    const centroid = this.t.copy(this.a).add(this.b).add(this.c).divideScalar(3);
    let order = [0, 1, 2];
    if (centroid.sub(inside).dot(this.n) < 0) { order = [0, 2, 1]; this.n.negate(); }
    for (const k of order) {
      this.pos.push(...p[k]); this.nor.push(this.n.x, this.n.y, this.n.z);
      this.col.push(color.r, color.g, color.b); this.uv.push(...uvs[k]);
    }
  }
  quad(p: number[][], color: THREE.Color, uvs: number[][], inside: THREE.Vector3) {
    this.tri([p[0], p[1], p[2]], color, [uvs[0], uvs[1], uvs[2]], inside);
    this.tri([p[0], p[2], p[3]], color, [uvs[0], uvs[2], uvs[3]], inside);
  }
  build() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.nor, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.col, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(this.uv, 2));
    g.computeBoundingSphere();
    return g;
  }
}

const BAY = 4; // metres per window bay

function signedArea(p: V2[]) {
  let a = 0;
  for (let i = 0; i < p.length; i++) { const q = p[i], r = p[(i + 1) % p.length]; a += q.x * r.z - r.x * q.z; }
  return a / 2;
}

/** Walls along every edge of a footprint, with normals facing out. */
function addWalls(pts: V2[], H: number, color: THREE.Color, walls: GeoBuilder) {
  const sgn = signedArea(pts) > 0 ? 1 : -1;
  const inside = new THREE.Vector3();
  for (let i = 0; i < pts.length; i++) {
    const a = pts[i], b = pts[(i + 1) % pts.length];
    const len = Math.hypot(b.x - a.x, b.z - a.z);
    if (len < 0.05) continue;
    // outward normal for this winding (x east, z south)
    const nx = (sgn * (b.z - a.z)) / len, nz = (-sgn * (b.x - a.x)) / len;
    inside.set((a.x + b.x) / 2 - nx, H / 2, (a.z + b.z) / 2 - nz);
    const ub = Math.max(1, Math.round(len / BAY));
    walls.quad([[a.x, 0, a.z], [b.x, 0, b.z], [b.x, H, b.z], [a.x, H, a.z]], color, [[0, 0], [ub, 0], [ub, 1], [0, 1]], inside);
  }
}

function addBuilding(b: BuildingDef, walls: GeoBuilder, roofs: GeoBuilder) {
  const pts = b.poly.map(pxToWorld);
  const H = b.height;
  const wallCol = new THREE.Color(b.wallColor);
  const roofCol = new THREE.Color(b.roofColor);
  addWalls(pts, H, wallCol, walls);

  if (b.roof === 'flat' || b.roof === 'pyramid' || pts.length !== 4) {
    const contour = pts.map(p => new THREE.Vector2(p.x, p.z));
    const below = new THREE.Vector3(0, -50, 0);
    // long edge direction for the roof stripes
    let ang = 0, best = 0;
    for (let i = 0; i < pts.length; i++) {
      const a = pts[i], c = pts[(i + 1) % pts.length], l = Math.hypot(c.x - a.x, c.z - a.z);
      if (l > best) { best = l; ang = Math.atan2(c.z - a.z, c.x - a.x); }
    }
    const ca = Math.cos(ang), sa = Math.sin(ang);
    const uvOf = (x: number, z: number) => [(x * ca + z * sa) / 0.7, 0];
    if (b.roof === 'pyramid') {
      let cx = 0, cz = 0;
      pts.forEach(p => { cx += p.x; cz += p.z; });
      cx /= pts.length; cz /= pts.length;
      const apex = [cx, H + 2.4, cz];
      for (let i = 0; i < pts.length; i++) {
        const a = pts[i], c = pts[(i + 1) % pts.length];
        below.set(cx, H - 20, cz);
        roofs.tri([[a.x, H, a.z], [c.x, H, c.z], apex], roofCol, [uvOf(a.x, a.z), uvOf(c.x, c.z), uvOf(cx, cz)], below);
      }
      return;
    }
    const tris = THREE.ShapeUtils.triangulateShape(contour, []);
    for (const [i, j, k] of tris) {
      const A = pts[i], B = pts[j], C = pts[k];
      below.set((A.x + B.x + C.x) / 3, H - 20, (A.z + B.z + C.z) / 3);
      roofs.tri([[A.x, H + 0.12, A.z], [B.x, H + 0.12, B.z], [C.x, H + 0.12, C.z]], roofCol, [uvOf(A.x, A.z), uvOf(B.x, B.z), uvOf(C.x, C.z)], below);
    }
    return;
  }

  // 4-point rectangle: gable or hip along the long axis
  const [p0, p1, p2, p3] = pts;
  const e01 = Math.hypot(p1.x - p0.x, p1.z - p0.z), e12 = Math.hypot(p2.x - p1.x, p2.z - p1.z);
  // corners ordered so a→b is a long edge: a b c d
  const [a, bb, c, d] = e01 >= e12 ? [p0, p1, p2, p3] : [p1, p2, p3, p0];
  const L = Math.max(e01, e12) / 2, W = Math.min(e01, e12) / 2;
  const cx = (a.x + c.x) / 2, cz = (a.z + c.z) / 2;
  const ux = (bb.x - a.x) / (2 * L), uz = (bb.z - a.z) / (2 * L); // along ridge
  const vx = (d.x - a.x) / (2 * W), vz = (d.z - a.z) / (2 * W); // across
  const Q = (l: number, w: number, y: number) => [cx + ux * l + vx * w, y, cz + uz * l + vz * w];
  const insideWall = new THREE.Vector3(cx, H / 2, cz);
  const insideRoof = new THREE.Vector3(cx, H - 6, cz);
  const o = 0.5; // eave overhang
  const R = H + Math.min(W * 0.45, 2.6);
  const eY = H - 0.2;
  const uvL = (l: number) => [(l + L) / 0.7, 0];
  if (b.roof === 'gable') {
    const Lo = L + o * 0.6;
    for (const sg of [-1, 1]) {
      roofs.quad([Q(-Lo, sg * (W + o), eY), Q(Lo, sg * (W + o), eY), Q(Lo, 0, R), Q(-Lo, 0, R)], roofCol, [uvL(-Lo), uvL(Lo), uvL(Lo), uvL(-Lo)], insideRoof);
      walls.tri([Q(sg * L, -W, H), Q(sg * L, W, H), Q(sg * L, 0, R)], wallCol, [[0, 1], [0, 1], [0, 1]], insideWall);
    }
  } else {
    const ridge = Math.max(0, L - W);
    const Lo = L + o, Wo = W + o;
    for (const sg of [-1, 1]) {
      roofs.quad([Q(-Lo, sg * Wo, eY), Q(Lo, sg * Wo, eY), Q(ridge, 0, R), Q(-ridge, 0, R)], roofCol, [uvL(-Lo), uvL(Lo), uvL(ridge), uvL(-ridge)], insideRoof);
      roofs.tri([Q(sg * Lo, -Wo, eY), Q(sg * Lo, Wo, eY), Q(sg * ridge, 0, R)], roofCol, [[0, 0], [2 * Wo / 0.7, 0], [Wo / 0.7, 0]], insideRoof);
    }
  }
}

/** Merged fence geometry: posts and rails (opaque) plus see-through mesh panels. */
function buildFences(fences: Fence[], keep: <T extends { dispose(): void }>(x: T) => T) {
  const solid = new GeoBuilder(), mesh = new GeoBuilder();
  const postC = new THREE.Color(0x2f4a3a), railC = new THREE.Color(0x3a5a46), timberC = new THREE.Color(0x9b7653), timberDark = new THREE.Color(0x7d5c3f);
  const meshC = new THREE.Color(0x9fb3a6);
  for (const f of fences) {
    const H = f.kind === 'court' ? 3 : f.kind === 'chain' ? 1.6 : 1.8;
    const pts = f.pts;
    // simplify to ~2.5 m spans
    const spans: V2[] = [pts[0]];
    let acc = 0;
    for (let i = 1; i < pts.length; i++) {
      acc += Math.hypot(pts[i].x - pts[i - 1].x, pts[i].z - pts[i - 1].z);
      if (acc >= 2.5 || i === pts.length - 1) { spans.push(pts[i]); acc = 0; }
    }
    for (let i = 0; i < spans.length - 1; i++) {
      const a = spans[i], b = spans[i + 1];
      const len = Math.hypot(b.x - a.x, b.z - a.z) || 1;
      const nx = -(b.z - a.z) / len, nz = (b.x - a.x) / len;
      if (f.kind === 'timber') {
        const t = 0.06;
        for (const sg of [-1, 1]) {
          const inside = new THREE.Vector3((a.x + b.x) / 2 - nx * sg, H / 2, (a.z + b.z) / 2 - nz * sg);
          solid.quad([[a.x + nx * t * sg, 0, a.z + nz * t * sg], [b.x + nx * t * sg, 0, b.z + nz * t * sg], [b.x + nx * t * sg, H, b.z + nz * t * sg], [a.x + nx * t * sg, H, a.z + nz * t * sg]],
            i % 2 ? timberC : timberDark, [[0, 0], [0, 0], [0, 0], [0, 0]], inside);
        }
        solid.quad([[a.x + nx * t, H, a.z + nz * t], [b.x + nx * t, H, b.z + nz * t], [b.x - nx * t, H, b.z - nz * t], [a.x - nx * t, H, a.z - nz * t]], timberDark, [[0, 0], [0, 0], [0, 0], [0, 0]], new THREE.Vector3(a.x, 0, a.z));
        continue;
      }
      // post at a
      const s = 0.07;
      const post = (p: V2) => {
        const corners = [[-s, -s], [s, -s], [s, s], [-s, s]];
        for (let k = 0; k < 4; k++) {
          const [u0, v0] = corners[k], [u1, v1] = corners[(k + 1) % 4];
          solid.quad([[p.x + u0, 0, p.z + v0], [p.x + u1, 0, p.z + v1], [p.x + u1, H + 0.05, p.z + v1], [p.x + u0, H + 0.05, p.z + v0]], postC, [[0, 0], [0, 0], [0, 0], [0, 0]], new THREE.Vector3(p.x, H / 2, p.z));
        }
      };
      post(a);
      if (i === spans.length - 2) post(b);
      // top rail: thin vertical strip
      for (const sg of [-1, 1]) {
        const ins = new THREE.Vector3((a.x + b.x) / 2 - nx * sg, H, (a.z + b.z) / 2 - nz * sg);
        solid.quad([[a.x + nx * 0.03 * sg, H - 0.08, a.z + nz * 0.03 * sg], [b.x + nx * 0.03 * sg, H - 0.08, b.z + nz * 0.03 * sg], [b.x + nx * 0.03 * sg, H, b.z + nz * 0.03 * sg], [a.x + nx * 0.03 * sg, H, a.z + nz * 0.03 * sg]], railC, [[0, 0], [0, 0], [0, 0], [0, 0]], ins);
      }
      // mesh panel (both faces)
      const ub = len / 0.9;
      for (const sg of [-1, 1]) {
        const ins = new THREE.Vector3((a.x + b.x) / 2 - nx * sg, H / 2, (a.z + b.z) / 2 - nz * sg);
        mesh.quad([[a.x, 0, a.z], [b.x, 0, b.z], [b.x, H - 0.08, b.z], [a.x, H - 0.08, a.z]], meshC, [[0, 0], [ub, 0], [ub, 1], [0, 1]], ins);
      }
    }
  }
  const solidMesh = new THREE.Mesh(keep(solid.build()), keep(new THREE.MeshLambertMaterial({ vertexColors: true })));
  const c = document.createElement('canvas');
  c.width = c.height = 32;
  const g = c.getContext('2d')!;
  g.strokeStyle = 'rgba(255,255,255,0.9)';
  g.lineWidth = 2;
  g.beginPath(); g.moveTo(0, 0); g.lineTo(32, 32); g.moveTo(32, 0); g.lineTo(0, 32); g.stroke();
  const meshTex = keep(tex(c, { repeat: true }));
  meshTex.repeat.set(1, 2);
  const meshMesh = new THREE.Mesh(keep(mesh.build()), keep(new THREE.MeshLambertMaterial({ vertexColors: true, map: meshTex, transparent: true, opacity: 0.55, depthWrite: false, side: THREE.DoubleSide })));
  meshMesh.renderOrder = 2;
  return [solidMesh, meshMesh];
}

export interface World {
  scene: THREE.Scene;
  gantryLamps: THREE.MeshLambertMaterial[];
  extraColliders: Circle[];
  dispose(): void;
}

export function buildWorld(track: Track, fences: Fence[]): World {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x557f41);
  const disposables: { dispose(): void }[] = [];
  const keep = <T extends { dispose(): void }>(x: T) => (disposables.push(x), x);

  // Lights
  scene.add(new THREE.HemisphereLight(0xe8f3ff, 0x7a9a5a, 1.7));
  const sun = new THREE.DirectionalLight(0xfff1d6, 2.4);
  sun.position.set(-30, 100, -60); // from the north: southern hemisphere
  scene.add(sun);

  // Ground
  const groundTex = keep(tex(paintGround(track), { aniso: 8 }));
  const detailTex = keep(tex(paintDetail(), { repeat: true, srgb: false }));
  const gw = WORLD.maxX - WORLD.minX, gh = WORLD.maxZ - WORLD.minZ;
  const groundGeo = keep(new THREE.PlaneGeometry(gw, gh));
  groundGeo.rotateX(-Math.PI / 2);
  groundGeo.translate((WORLD.minX + WORLD.maxX) / 2, 0, (WORLD.minZ + WORLD.maxZ) / 2);
  const groundMat = keep(new THREE.ShaderMaterial({
    uniforms: { map: { value: groundTex }, detail: { value: detailTex } },
    vertexShader: /* glsl */`
      varying vec2 vUv; varying vec2 vW;
      void main() { vUv = uv; vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xz; gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: /* glsl */`
      uniform sampler2D map; uniform sampler2D detail; varying vec2 vUv; varying vec2 vW;
      void main() {
        vec3 base = texture2D(map, vUv).rgb;
        float d = texture2D(detail, vW / 7.0).r * 0.6 + texture2D(detail, vW / 31.0).r * 0.4;
        gl_FragColor = vec4(base * (0.84 + 0.32 * d), 1.0);
        #include <colorspace_fragment>
      }`,
  }));
  scene.add(new THREE.Mesh(groundGeo, groundMat));
  // outer apron so the view never shows a void at the map edges
  const apronGeo = keep(new THREE.PlaneGeometry(gw * 3, gh * 3));
  apronGeo.rotateX(-Math.PI / 2);
  const apron = new THREE.Mesh(apronGeo, keep(new THREE.MeshBasicMaterial({ color: 0x4f7a3c })));
  apron.position.set((WORLD.minX + WORLD.maxX) / 2, -0.05, (WORLD.minZ + WORLD.maxZ) / 2);
  scene.add(apron);

  // Start/finish line + gantry
  const s0 = track.samples[0];
  const lineGeo = keep(new THREE.PlaneGeometry(s0.halfWidth * 2, 1.4));
  lineGeo.rotateX(-Math.PI / 2);
  const checker = keep(tex(paintChecker()));
  checker.magFilter = THREE.NearestFilter;
  const line = new THREE.Mesh(lineGeo, keep(new THREE.MeshBasicMaterial({ map: checker, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 })));
  line.position.set(s0.x, 0.04, s0.z);
  line.rotation.y = -Math.atan2(s0.tz, s0.tx) + Math.PI / 2;
  scene.add(line);

  const gantry = new THREE.Group();
  const postMat = keep(new THREE.MeshLambertMaterial({ color: 0x2b3444 }));
  const beamMat = keep(new THREE.MeshLambertMaterial({ color: 0xe23b2e }));
  const postGeo = keep(new THREE.BoxGeometry(0.4, 4.4, 0.4));
  const span = s0.halfWidth + 0.8;
  for (const sgn of [-1, 1]) { const p = new THREE.Mesh(postGeo, postMat); p.position.set(0, 2.2, sgn * span); gantry.add(p); }
  const beam = new THREE.Mesh(keep(new THREE.BoxGeometry(0.7, 0.8, span * 2 + 0.5)), beamMat);
  beam.position.y = 4.6;
  gantry.add(beam);
  const lampGeo = keep(new THREE.CylinderGeometry(0.5, 0.5, 0.3, 14));
  const gantryLamps: THREE.MeshLambertMaterial[] = [];
  for (let i = 0; i < 3; i++) {
    const mat = keep(new THREE.MeshLambertMaterial({ color: 0x222831, emissive: 0x000000 }));
    gantryLamps.push(mat);
    const l = new THREE.Mesh(lampGeo, mat);
    l.position.set(0, 5.15, (i - 1) * 1.4);
    gantry.add(l);
  }
  gantry.position.set(s0.x, 0, s0.z);
  gantry.rotation.y = -Math.atan2(s0.tz, s0.tx);
  scene.add(gantry);

  // Buildings
  const walls = new GeoBuilder(), roofs = new GeoBuilder();
  for (const b of ALL_BUILDINGS) addBuilding(b, walls, roofs);
  const wallTex = keep(tex(paintWindows(), { repeat: true }));
  scene.add(new THREE.Mesh(keep(walls.build()), keep(new THREE.MeshLambertMaterial({ vertexColors: true, map: wallTex }))));
  const roofTex = keep(tex(paintRoofStripes(), { repeat: true }));
  scene.add(new THREE.Mesh(keep(roofs.build()), keep(new THREE.MeshLambertMaterial({ vertexColors: true, map: roofTex }))));

  // Fences
  scene.add(...buildFences(fences, keep));

  // Props, shade sails, parked cars: one merged mesh
  const props = new GeoBuilder();
  const box = (cx: number, cz: number, y0: number, w: number, d: number, h: number, rot: number, color: THREE.Color) => {
    const c = Math.cos(rot), s = Math.sin(rot);
    const P = (u: number, v: number, y: number) => [cx + u * c - v * s, y, cz + u * s + v * c];
    const ins = new THREE.Vector3(cx, y0 + h / 2, cz);
    const hw = w / 2, hd = d / 2;
    const cs: [number, number][] = [[-hw, -hd], [hw, -hd], [hw, hd], [-hw, hd]];
    for (let k = 0; k < 4; k++) {
      const [u0, v0] = cs[k], [u1, v1] = cs[(k + 1) % 4];
      props.quad([P(u0, v0, y0), P(u1, v1, y0), P(u1, v1, y0 + h), P(u0, v0, y0 + h)], color, [[0, 0], [0, 0], [0, 0], [0, 0]], ins);
    }
    props.quad([P(-hw, -hd, y0 + h), P(hw, -hd, y0 + h), P(hw, hd, y0 + h), P(-hw, hd, y0 + h)], color, [[0, 0], [0, 0], [0, 0], [0, 0]], ins);
  };
  const C = (n: number) => new THREE.Color(n);
  for (const [kind, x, y, w, h, rotDeg] of PROPS) {
    const cx = pxToX(x), cz = pxToZ(y), W = w * M_PER_PX, D = h * M_PER_PX, r = (rotDeg * Math.PI) / 180;
    if (kind === 'container') box(cx, cz, 0, W, D, 2.6, r, C(0x3c78c8));
    else if (kind === 'tower') { box(cx, cz, 0, W, D, 2.4, r, C(0x8a6a4a)); box(cx, cz, 2.4, W + 0.4, D + 0.4, 0.5, r, C(0xd94a3a)); }
    else if (kind === 'spinner') { box(cx, cz, 0.3, W * 0.9, W * 0.9, 0.18, 0.3, C(0xe8b83a)); box(cx, cz, 0, 0.2, 0.2, 1.1, 0, C(0x2b3444)); }
    else {
      // climbing frame and cricket nets: posts at the corners and a top frame
      const col = kind === 'nets' ? C(0x2f6b4a) : C(0xc4552f);
      const Ht = kind === 'nets' ? 3 : 2.2;
      const c = Math.cos(r), s = Math.sin(r);
      for (const [u, v] of [[-1, -1], [1, -1], [1, 1], [-1, 1], [0, -1], [0, 1]] as const) {
        box(cx + (u * W / 2) * c - (v * D / 2) * s, cz + (u * W / 2) * s + (v * D / 2) * c, 0, 0.18, 0.18, Ht, 0, col);
      }
      box(cx, cz, Ht - 0.15, W, 0.15, 0.15, r + Math.PI / 2, col);
      box(cx + (W / 2) * c, cz + (W / 2) * s, Ht - 0.15, 0.15, D, 0.15, r, col);
      box(cx - (W / 2) * c, cz - (W / 2) * s, Ht - 0.15, 0.15, D, 0.15, r, col);
      if (kind === 'frame') box(cx, cz, 1.2, W * 0.95, D * 0.95, 0.12, r, C(0x8a6a4a));
    }
  }
  const sailC = C(0xf4f6f8), poleC = C(0x6c7480);
  for (const [x, y, rpx] of SHADE_SAILS) {
    const cx = pxToX(x), cz = pxToZ(y), R = rpx * M_PER_PX;
    const ring: number[][] = [];
    for (let k = 0; k < 6; k++) {
      const a = (k / 6) * Math.PI * 2;
      ring.push([cx + Math.cos(a) * R, 3.0 + (k % 2) * 0.7, cz + Math.sin(a) * R]);
    }
    const apex = [cx, 4.6, cz];
    for (let k = 0; k < 6; k++) props.tri([ring[k], ring[(k + 1) % 6], apex], sailC, [[0, 0], [0, 0], [0, 0]], new THREE.Vector3(cx, 0, cz));
  }
  for (const p of sailPoles(track)) box(p.x, p.z, 0, 0.16, 0.16, 3.2 + (p.tall ? 0.7 : 0), 0, poleC);
  for (const [bi, color] of PARKED_CARS) {
    const p = bayPose(bi);
    const col = C(color);
    box(p.x, p.z, 0.25, 4.2, 1.85, 0.8, p.rot, col);
    box(p.x - Math.cos(p.rot) * 0.2, p.z - Math.sin(p.rot) * 0.2, 1.05, 2.2, 1.65, 0.6, p.rot, col.clone().lerp(C(0x203040), 0.55));
  }
  scene.add(new THREE.Mesh(keep(props.build()), keep(new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }))));

  // Trees
  const canopyGeo = keep(new THREE.IcosahedronGeometry(1, 1));
  const trunkGeo = keep(new THREE.CylinderGeometry(0.22, 0.32, 1, 6));
  trunkGeo.translate(0, 0.5, 0);
  const canopy = new THREE.InstancedMesh(canopyGeo, keep(new THREE.MeshLambertMaterial({ color: 0xffffff, flatShading: true })), TREES.length * 2);
  const trunks = new THREE.InstancedMesh(trunkGeo, keep(new THREE.MeshLambertMaterial({ color: 0x6b4a32 })), TREES.length);
  const mtx = new THREE.Matrix4(), q = new THREE.Quaternion(), sc = new THREE.Vector3(), ps = new THREE.Vector3();
  const greens = [0x3f8a3a, 0x4d9a3f, 0x2f7a3c, 0x5aa447, 0x467f34].map(c => new THREE.Color(c));
  const tr = rng(99);
  let ci = 0;
  TREES.forEach(([x, y, rpx], i) => {
    const r = rpx * M_PER_PX;
    const wx = pxToX(x), wz = pxToZ(y);
    const trunkH = 1.8 + r * 0.45;
    mtx.compose(ps.set(wx, 0, wz), q.identity(), sc.set(1, trunkH + 0.5, 1));
    trunks.setMatrixAt(i, mtx);
    for (let k = 0; k < 2; k++) {
      const rr = r * (k ? 0.62 : 1);
      const ox = k ? (tr() - 0.5) * r * 0.7 : 0, oz = k ? (tr() - 0.5) * r * 0.7 : 0;
      q.setFromEuler(new THREE.Euler(tr() * 3, tr() * 3, 0));
      mtx.compose(ps.set(wx + ox, trunkH + rr * 0.75 + (k ? r * 0.55 : 0), wz + oz), q, sc.set(rr, rr * 0.85, rr));
      canopy.setMatrixAt(ci, mtx);
      canopy.setColorAt(ci, greens[Math.floor(tr() * greens.length)].clone().multiplyScalar(k ? 1.15 : 1));
      ci++;
    }
  });
  scene.add(trunks, canopy);

  // Hay bales round tight corners on the field (solid)
  const extraColliders: Circle[] = [];
  const bales: THREE.Vector3[] = [];
  const m = track.count;
  for (let i = 0; i < m; i += 4) {
    const s = track.samples[i];
    if (!s.dirt || Math.abs(s.curv) < 1 / 24) continue;
    const outward = s.curv > 0 ? -1 : 1; // right turn → outside is on the left
    const rx = -s.tz, rz = s.tx;
    const off = s.halfWidth + 1.4;
    const p = new THREE.Vector3(s.x + rx * off * outward, 0, s.z + rz * off * outward);
    const nn = track.nearest(p.x, p.z);
    if (nn.dist < track.samples[nn.i].halfWidth + 1.0) continue;
    bales.push(p); extraColliders.push({ x: p.x, z: p.z, r: 0.85 });
  }
  const baleGeo = keep(new THREE.CylinderGeometry(0.85, 0.85, 1.2, 10));
  baleGeo.rotateZ(Math.PI / 2);
  baleGeo.translate(0, 0.85, 0);
  const baleMesh = new THREE.InstancedMesh(baleGeo, keep(new THREE.MeshLambertMaterial({ color: 0xe8c35a })), Math.max(1, bales.length));
  const up = new THREE.Vector3(0, 1, 0);
  bales.forEach((p, i) => {
    q.setFromAxisAngle(up, tr() * Math.PI);
    mtx.compose(p, q, sc.set(1, 1, 1));
    baleMesh.setMatrixAt(i, mtx);
  });
  baleMesh.count = bales.length;
  scene.add(baleMesh);

  // Static scene: no per-frame matrix updates needed
  scene.traverse(o => { o.updateMatrixWorld(true); o.matrixAutoUpdate = false; });

  return {
    scene, gantryLamps, extraColliders,
    dispose() { disposables.forEach(d => d.dispose()); },
  };
}

/** Shared blob-shadow texture for karts. */
let blob: THREE.Texture | null = null;
export function blobTexture() {
  if (!blob) blob = tex(paintBlob());
  return blob;
}
