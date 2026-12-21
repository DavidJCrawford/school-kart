import * as THREE from 'three';
import { BUILDINGS, NO_HOUSE_POLYS, PARKED_CARS, ROADS, TREES, type BuildingDef } from './site-data';
import { M_PER_PX, pointInPoly, pxToWorld, pxToX, pxToZ, WORLD, type V2 } from './coords';
import { Surface, type Track } from './track';
import type { Circle } from './collision';
import {
  paintAsphalt, paintBlob, paintChecker, paintDetail, paintDirt, paintGround, paintKerb, paintRoofStripes, paintWindows, rng,
} from './ground-paint';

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

function addBuilding(b: BuildingDef, walls: GeoBuilder, roofs: GeoBuilder) {
  const cx = pxToX(b.cx), cz = pxToZ(b.cy);
  const r = (b.rot * Math.PI) / 180, c = Math.cos(r), s = Math.sin(r);
  const hx = (b.w / 2) * M_PER_PX, hz = (b.h / 2) * M_PER_PX;
  const H = b.height;
  const P = (u: number, v: number, y: number) => [cx + u * c - v * s, y, cz + u * s + v * c];
  const wallCol = new THREE.Color(b.wallColor);
  const roofCol = new THREE.Color(b.roofColor);
  const insideWall = new THREE.Vector3(cx, H / 2, cz);
  const insideRoof = new THREE.Vector3(cx, H - 6, cz);
  const bay = 4;

  if (b.roof === 'octagon') {
    const R = hx;
    const pts: [number, number][] = [];
    for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2 + Math.PI / 8; pts.push([Math.cos(a) * R, Math.sin(a) * R]); }
    const side = 2 * R * Math.sin(Math.PI / 8);
    for (let i = 0; i < 8; i++) {
      const [u0, v0] = pts[i], [u1, v1] = pts[(i + 1) % 8];
      const ub = side / bay;
      walls.quad([P(u0, v0, 0), P(u1, v1, 0), P(u1, v1, H), P(u0, v0, H)], wallCol, [[0, 0], [ub, 0], [ub, 1], [0, 1]], insideWall);
    }
    const apex = P(0, 0, H + R * 0.32);
    const ov = 1.06;
    for (let i = 0; i < 8; i++) {
      const [u0, v0] = pts[i], [u1, v1] = pts[(i + 1) % 8];
      roofs.tri([P(u0 * ov, v0 * ov, H - 0.15), P(u1 * ov, v1 * ov, H - 0.15), apex], roofCol, [[0, 0], [side / 0.7, 0], [side / 1.4, 0]], insideRoof);
    }
    return;
  }

  // walls
  const corners: [number, number][] = [[-hx, -hz], [hx, -hz], [hx, hz], [-hx, hz]];
  for (let i = 0; i < 4; i++) {
    const [u0, v0] = corners[i], [u1, v1] = corners[(i + 1) % 4];
    const len = Math.hypot(u1 - u0, v1 - v0);
    const ub = Math.max(1, Math.round(len / bay));
    walls.quad([P(u0, v0, 0), P(u1, v1, 0), P(u1, v1, H), P(u0, v0, H)], wallCol, [[0, 0], [ub, 0], [ub, 1], [0, 1]], insideWall);
  }

  const o = 0.6; // eave overhang
  if (b.roof === 'flat') {
    roofs.quad([P(-hx - 0.2, -hz - 0.2, H + 0.15), P(hx + 0.2, -hz - 0.2, H + 0.15), P(hx + 0.2, hz + 0.2, H + 0.15), P(-hx - 0.2, hz + 0.2, H + 0.15)], roofCol,
      [[0, 0], [2 * hx / 0.7, 0], [2 * hx / 0.7, 0], [0, 0]], insideRoof);
    return;
  }

  // ridge along the long axis: express in (L along ridge, W across)
  const alongU = hx >= hz;
  const L = (alongU ? hx : hz), W = (alongU ? hz : hx);
  const Q = (l: number, w: number, y: number) => (alongU ? P(l, w, y) : P(w, l, y));
  const R = H + W * 0.5;
  const eY = H - 0.2;
  const uvL = (l: number) => [(l + L) / 0.7, 0];
  if (b.roof === 'gable') {
    const Lo = L + o * 0.6;
    for (const sgn of [-1, 1]) {
      roofs.quad([Q(-Lo, sgn * (W + o), eY), Q(Lo, sgn * (W + o), eY), Q(Lo, 0, R), Q(-Lo, 0, R)], roofCol,
        [uvL(-Lo), uvL(Lo), uvL(Lo), uvL(-Lo)], insideRoof);
      // gable end (wall-coloured triangle)
      walls.tri([Q(sgn * L, -W, H), Q(sgn * L, W, H), Q(sgn * L, 0, R)], wallCol, [[0, 1], [0, 1], [0, 1]], insideWall);
    }
  } else {
    // hip
    const ridge = Math.max(0, L - W);
    const Lo = L + o, Wo = W + o;
    for (const sgn of [-1, 1]) {
      roofs.quad([Q(-Lo, sgn * Wo, eY), Q(Lo, sgn * Wo, eY), Q(ridge, 0, R), Q(-ridge, 0, R)], roofCol,
        [uvL(-Lo), uvL(Lo), uvL(ridge), uvL(-ridge)], insideRoof);
      roofs.tri([Q(sgn * Lo, -Wo, eY), Q(sgn * Lo, Wo, eY), Q(sgn * ridge, 0, R)], roofCol, [[0, 0], [2 * Wo / 0.7, 0], [Wo / 0.7, 0]], insideRoof);
    }
  }
}

export interface World {
  scene: THREE.Scene;
  gantryLamps: THREE.MeshLambertMaterial[];
  extraColliders: Circle[];
  dispose(): void;
}

function distToPolyline(p: V2, pts: V2[]) {
  let best = Infinity;
  for (let i = 0; i < pts.length - 1; i++) {
    const a = pts[i], b = pts[i + 1];
    const dx = b.x - a.x, dz = b.z - a.z;
    const t = Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.z - a.z) * dz) / (dx * dx + dz * dz)));
    best = Math.min(best, Math.hypot(p.x - (a.x + dx * t), p.z - (a.z + dz * t)));
  }
  return best;
}

export function buildWorld(track: Track): World {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x78b553);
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
        gl_FragColor = vec4(base * (0.82 + 0.36 * d), 1.0);
        #include <colorspace_fragment>
      }`,
  }));
  const ground = new THREE.Mesh(groundGeo, groundMat);
  scene.add(ground);
  // outer apron so the view never shows a void at the map edges
  const apronGeo = keep(new THREE.PlaneGeometry(gw * 3, gh * 3));
  apronGeo.rotateX(-Math.PI / 2);
  const apron = new THREE.Mesh(apronGeo, keep(new THREE.MeshBasicMaterial({ color: 0x6fa94c })));
  apron.position.set((WORLD.minX + WORLD.maxX) / 2, -0.05, (WORLD.minZ + WORLD.maxZ) / 2);
  scene.add(apron);

  // Track ribbons
  const m = track.count;
  const ribbon = (filter: (i: number) => boolean, vScale: number, y: number) => {
    const pos: number[] = [], uv: number[] = [], idx: number[] = [];
    let run: number[] = [];
    const flush = () => {
      if (run.length >= 2) {
        const base = pos.length / 3;
        run.forEach((i, k) => {
          const s = track.samples[i];
          const rx = -s.tz, rz = s.tx, hw = s.halfWidth;
          pos.push(s.x - rx * hw, y, s.z - rz * hw, s.x + rx * hw, y, s.z + rz * hw);
          // v continues past the lap end so the texture does not jump at the seam
          const d = k > 0 && i < run[k - 1] ? s.d + track.length : s.d;
          uv.push(0, d / vScale, 1, d / vScale);
          if (k > 0) { const q = base + (k - 1) * 2; idx.push(q, q + 1, q + 2, q + 1, q + 3, q + 2); }
        });
      }
      run = [];
    };
    for (let k = 0; k <= m; k++) {
      const i = k % m;
      if (filter(i)) run.push(i);
      else flush();
    }
    flush();
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.setIndex(idx);
    return keep(g);
  };
  const isA = (i: number) => track.samples[i].surface === Surface.Asphalt || track.samples[(i + 1) % m].surface === Surface.Asphalt || track.samples[(i - 1 + m) % m].surface === Surface.Asphalt;
  const isD = (i: number) => {
    for (let o = -3; o <= 3; o++) if (track.samples[(i + o + m) % m].surface === Surface.Dirt) return true;
    return false;
  };
  const asphaltMat = keep(new THREE.MeshBasicMaterial({ map: keep(tex(paintAsphalt(), { repeat: true, aniso: 8 })), polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 }));
  scene.add(new THREE.Mesh(ribbon(isA, 8, 0.02), asphaltMat));
  const dirtMat = keep(new THREE.MeshBasicMaterial({ map: keep(tex(paintDirt(), { repeat: true, aniso: 8 })), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
  const dirtMesh = new THREE.Mesh(ribbon(isD, 9, 0.03), dirtMat);
  dirtMesh.renderOrder = 1;
  scene.add(dirtMesh);

  // Kerbs on tight asphalt corners (both edges, 0.9 m wide, just outside the track)
  const kerbTex = keep(tex(paintKerb(), { repeat: true }));
  const kerbMat = keep(new THREE.MeshBasicMaterial({ map: kerbTex, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 }));
  const tight = (i: number) => {
    if (track.samples[i].surface !== Surface.Asphalt) return false;
    for (let o = -3; o <= 3; o++) if (Math.abs(track.samples[(i + o + m) % m].curv) > 1 / 32) return true;
    return false;
  };
  // left kerb: from -hw-0.9 to -hw ; right kerb: from hw to hw+0.9
  const kerbs = (side: 1 | -1) => {
    const pos: number[] = [], uv: number[] = [], idx: number[] = [];
    let k = 0, open = false;
    for (let j = 0; j <= m; j++) {
      const i = j % m;
      if (!tight(i)) { open = false; continue; }
      const s = track.samples[i];
      const rx = -s.tz, rz = s.tx, hw = s.halfWidth;
      const a = side * hw, b = side * (hw + 0.9);
      pos.push(s.x + rx * a, 0.025, s.z + rz * a, s.x + rx * b, 0.025, s.z + rz * b);
      uv.push(0, s.d / 2, 1, s.d / 2);
      if (open) { const q = (k - 1) * 2; idx.push(q, q + 1, q + 2, q + 1, q + 3, q + 2); }
      open = true; k++;
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.setIndex(idx);
    return keep(g);
  };
  scene.add(new THREE.Mesh(kerbs(1), kerbMat), new THREE.Mesh(kerbs(-1), kerbMat));

  // Start/finish line + gantry
  const s0 = track.samples[0];
  const lineGeo = keep(new THREE.PlaneGeometry(s0.halfWidth * 2, 1.6));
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
  const postGeo = keep(new THREE.BoxGeometry(0.5, 5, 0.5));
  const span = s0.halfWidth + 1.2;
  for (const sgn of [-1, 1]) { const p = new THREE.Mesh(postGeo, postMat); p.position.set(0, 2.5, sgn * span); gantry.add(p); }
  const beam = new THREE.Mesh(keep(new THREE.BoxGeometry(0.8, 0.9, span * 2 + 0.6)), beamMat);
  beam.position.y = 5.2;
  gantry.add(beam);
  const lampGeo = keep(new THREE.CylinderGeometry(0.55, 0.55, 0.3, 14));
  const gantryLamps: THREE.MeshLambertMaterial[] = [];
  for (let i = 0; i < 3; i++) {
    const mat = keep(new THREE.MeshLambertMaterial({ color: 0x222831, emissive: 0x000000 }));
    gantryLamps.push(mat);
    const l = new THREE.Mesh(lampGeo, mat);
    l.position.set(0, 5.8, (i - 1) * 1.6);
    gantry.add(l);
  }
  gantry.position.set(s0.x, 0, s0.z);
  gantry.rotation.y = -Math.atan2(s0.tz, s0.tx);
  scene.add(gantry);

  // Buildings
  const walls = new GeoBuilder(), roofs = new GeoBuilder();
  for (const b of BUILDINGS) addBuilding(b, walls, roofs);
  const wallTex = keep(tex(paintWindows(), { repeat: true }));
  scene.add(new THREE.Mesh(keep(walls.build()), keep(new THREE.MeshLambertMaterial({ vertexColors: true, map: wallTex }))));
  const roofTex = keep(tex(paintRoofStripes(), { repeat: true }));
  scene.add(new THREE.Mesh(keep(roofs.build()), keep(new THREE.MeshLambertMaterial({ vertexColors: true, map: roofTex }))));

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
    const trunkH = 1.6 + r * 0.4;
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

  // Houses (procedural, deterministic)
  const housesRand = rng(1234);
  const noHouse = NO_HOUSE_POLYS.map(p => p.map(pxToWorld));
  const roads = ROADS.map(r => ({ pts: r.pts.map(pxToWorld), hw: (r.width / 2) * M_PER_PX }));
  const treeW = TREES.map(([x, y, r]) => ({ x: pxToX(x), z: pxToZ(y), r: r * M_PER_PX }));
  const houses: { x: number; z: number; w: number; d: number; h: number; rot: number }[] = [];
  for (let py = 30; py < 1080; py += 62) for (let px = 30; px < 1920; px += 66) {
    const p = { x: pxToX(px + (housesRand() - 0.5) * 24), z: pxToZ(py + (housesRand() - 0.5) * 20) };
    if (housesRand() < 0.18) continue;
    if (noHouse.some(poly => pointInPoly(p.x, p.z, poly))) continue;
    if (roads.some(r => distToPolyline(p, r.pts) < r.hw + 7)) continue;
    if (treeW.some(t => Math.hypot(t.x - p.x, t.z - p.z) < t.r + 4)) continue;
    houses.push({ ...p, w: 9 + housesRand() * 5, d: 7 + housesRand() * 4, h: 2.8 + housesRand() * 0.8, rot: (Math.floor(housesRand() * 4) * 90 + (housesRand() - 0.5) * 30) * Math.PI / 180 });
  }
  const boxGeo = keep(new THREE.BoxGeometry(1, 1, 1));
  boxGeo.translate(0, 0.5, 0);
  // unit gable prism: ridge along x, height 1, width 1 (z), length 1
  const prism = keep(new THREE.BufferGeometry());
  {
    const v = [
      -0.5, 0, -0.5, 0.5, 0, -0.5, 0.5, 1, 0, -0.5, 1, 0, // north slope
      0.5, 0, 0.5, -0.5, 0, 0.5, -0.5, 1, 0, 0.5, 1, 0, // south slope
      -0.5, 0, 0.5, -0.5, 0, -0.5, -0.5, 1, 0, // west gable
      0.5, 0, -0.5, 0.5, 0, 0.5, 0.5, 1, 0, // east gable
    ];
    prism.setAttribute('position', new THREE.Float32BufferAttribute(v, 3));
    prism.setIndex([0, 2, 1, 0, 3, 2, 4, 6, 5, 4, 7, 6, 8, 10, 9, 11, 13, 12]);
  }
  const prismFlat = keep(prism.toNonIndexed());
  prismFlat.computeVertexNormals();
  const houseBodies = new THREE.InstancedMesh(boxGeo, keep(new THREE.MeshLambertMaterial({ color: 0xffffff })), houses.length);
  const houseRoofs = new THREE.InstancedMesh(prismFlat, keep(new THREE.MeshLambertMaterial({ color: 0xffffff, side: THREE.DoubleSide })), houses.length);
  const wallsC = [0xf2efe8, 0xe8e2d6, 0xdfe7ea, 0xf0e6d2, 0xd9dfe6].map(c => new THREE.Color(c));
  const roofsC = [0x4b5563, 0x6b7280, 0xb4533c, 0x3f6e8c, 0x2f3b4a, 0x7c8b6a, 0x9a3b2f, 0x5c6f82].map(c => new THREE.Color(c));
  const up = new THREE.Vector3(0, 1, 0);
  houses.forEach((h, i) => {
    q.setFromAxisAngle(up, h.rot);
    mtx.compose(ps.set(h.x, 0, h.z), q, sc.set(h.w, h.h, h.d));
    houseBodies.setMatrixAt(i, mtx);
    houseBodies.setColorAt(i, wallsC[Math.floor(housesRand() * wallsC.length)]);
    mtx.compose(ps.set(h.x, h.h - 0.05, h.z), q, sc.set(h.w + 1, h.d * 0.42, h.d + 1));
    houseRoofs.setMatrixAt(i, mtx);
    houseRoofs.setColorAt(i, roofsC[Math.floor(housesRand() * roofsC.length)]);
  });
  scene.add(houseBodies, houseRoofs);

  // Parked cars
  const carBody = new THREE.InstancedMesh(boxGeo, keep(new THREE.MeshLambertMaterial({ color: 0xffffff })), PARKED_CARS.length);
  const carCab = new THREE.InstancedMesh(boxGeo, keep(new THREE.MeshLambertMaterial({ color: 0xffffff })), PARKED_CARS.length);
  PARKED_CARS.forEach(([x, y, rot, color], i) => {
    q.setFromAxisAngle(up, -(rot * Math.PI) / 180);
    mtx.compose(ps.set(pxToX(x), 0.25, pxToZ(y)), q, sc.set(4.2, 0.85, 1.9));
    carBody.setMatrixAt(i, mtx);
    carBody.setColorAt(i, new THREE.Color(color));
    mtx.compose(ps.set(pxToX(x), 1.05, pxToZ(y)), q, sc.set(2.2, 0.65, 1.7));
    carCab.setMatrixAt(i, mtx);
    carCab.setColorAt(i, new THREE.Color(color).lerp(new THREE.Color(0x203040), 0.55));
  });
  scene.add(carBody, carCab);

  // Hay bales around tight dirt corners (solid), cones at tight asphalt corners (decor)
  const extraColliders: Circle[] = [];
  const bales: THREE.Vector3[] = [];
  const cones: THREE.Vector3[] = [];
  for (let i = 0; i < m; i += 4) {
    const s = track.samples[i];
    const k = s.curv;
    if (Math.abs(k) < 1 / 26) continue;
    const outward = k > 0 ? -1 : 1; // right turn → outside is on the left
    const rx = -s.tz, rz = s.tx;
    const off = s.halfWidth + 1.6;
    const p = new THREE.Vector3(s.x + rx * off * outward, 0, s.z + rz * off * outward);
    const nn = track.nearest(p.x, p.z);
    if (nn.dist < track.samples[nn.i].halfWidth + 1.0) continue; // would sit on another part of the track
    if (s.surface === Surface.Dirt) { bales.push(p); extraColliders.push({ x: p.x, z: p.z, r: 0.85 }); }
    else cones.push(p);
  }
  const baleGeo = keep(new THREE.CylinderGeometry(0.85, 0.85, 1.2, 10));
  baleGeo.rotateZ(Math.PI / 2);
  baleGeo.translate(0, 0.85, 0);
  const baleMesh = new THREE.InstancedMesh(baleGeo, keep(new THREE.MeshLambertMaterial({ color: 0xe8c35a })), Math.max(1, bales.length));
  bales.forEach((p, i) => {
    q.setFromAxisAngle(up, tr() * Math.PI);
    mtx.compose(p, q, sc.set(1, 1, 1));
    baleMesh.setMatrixAt(i, mtx);
  });
  baleMesh.count = bales.length;
  const coneGeo = keep(new THREE.ConeGeometry(0.35, 0.9, 8));
  coneGeo.translate(0, 0.45, 0);
  const coneMesh = new THREE.InstancedMesh(coneGeo, keep(new THREE.MeshLambertMaterial({ color: 0xff7a1a })), Math.max(1, cones.length));
  cones.forEach((p, i) => { mtx.compose(p, q.identity(), sc.set(1, 1, 1)); coneMesh.setMatrixAt(i, mtx); });
  coneMesh.count = cones.length;
  scene.add(baleMesh, coneMesh);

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
