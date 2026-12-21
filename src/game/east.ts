import * as THREE from 'three';
import { M_PER_PX, pxToWorld, pxToX, pxToZ, xToPx, zToPy } from './coords';
import { Surface } from './track';
import { addBuilding, GeoBuilder, GROUND_SRGB_DECODE, groundTex, tex } from './world';
import { blotches, line, offsetLine, paintDetail, paintRoofStripes, paintWindows, poly, rng, speckle } from './ground-paint';
import {
  BAY_PITCH, BAY_RANGE, EAST_ASPHALT, EAST_BUILDINGS, EAST_CAR_POSES, EAST_ROADS, EAST_TREES, EAST_UV, MAP_ANG, PIZZA, ROUNDABOUT, distToLine, fromUV, inEast,
} from './east-data';
import type { Px } from './site-data';

const TEX_W = 2048;
const S = TEX_W / (EAST_UV.u1 - EAST_UV.u0);
const TEX_H = Math.round((EAST_UV.v1 - EAST_UV.v0) * S);
const FOOT = 20; // footpath centre beyond the road edge (site px)
const REVEAL_S = 1.1;

/** Paints the east end's ground in the map's rotated frame (canvas x along u, y along v). */
function paintEastGround() {
  const c = document.createElement('canvas');
  c.width = TEX_W; c.height = TEX_H;
  const ctx = c.getContext('2d')!;
  const ca = Math.cos(MAP_ANG), sa = Math.sin(MAP_ANG);
  // site (x, y) -> canvas: S * (u - u0, v - v0)
  ctx.setTransform(S * ca, -S * sa, S * sa, S * ca, -S * EAST_UV.u0, -S * EAST_UV.v0);
  const corners = [fromUV(EAST_UV.u0, EAST_UV.v0), fromUV(EAST_UV.u1, EAST_UV.v0), fromUV(EAST_UV.u1, EAST_UV.v1), fromUV(EAST_UV.u0, EAST_UV.v1)];

  // lawns
  ctx.fillStyle = '#79b354'; // same lawn as the school map
  poly(ctx, corners); ctx.fill();
  blotches(ctx, rng(51), 260, ['#6aa24a', '#7fb85a', '#679c46'], 20, 70, 0.35);
  speckle(ctx, rng(52), 9000, ['rgba(255,255,255,0.05)', 'rgba(0,0,0,0.06)'], 3);

  // concrete driveways from each house to the nearest road
  ctx.strokeStyle = '#cdc8bc'; ctx.lineCap = 'butt';
  for (const b of EAST_BUILDINGS) {
    if (b.id === 'shops' || b.id === 'e-office') continue;
    const cx = b.poly.reduce((a, p) => a + p[0], 0) / 4, cy = b.poly.reduce((a, p) => a + p[1], 0) / 4;
    let best: Px = [cx, cy], bd = Infinity;
    for (const r of EAST_ROADS) for (let i = 0; i < r.pts.length - 1; i++) {
      const [ax, ay] = r.pts[i], [bx, by] = r.pts[i + 1], dx = bx - ax, dy = by - ay;
      const t = Math.max(0, Math.min(1, ((cx - ax) * dx + (cy - ay) * dy) / (dx * dx + dy * dy)));
      const px = ax + dx * t, py = ay + dy * t, d = Math.hypot(cx - px, cy - py);
      if (d < bd) { bd = d; best = [px, py]; }
    }
    if (bd > 260) continue;
    ctx.lineWidth = 26;
    line(ctx, [[cx, cy], best]); ctx.stroke();
  }

  // asphalt yards and their bay lines
  ctx.fillStyle = '#5f636a';
  for (const p of EAST_ASPHALT) { poly(ctx, p); ctx.fill(); }

  // roads: footpaths, kerbs, then the seal
  const roundPath = (r: number) => { ctx.beginPath(); ctx.arc(ROUNDABOUT.c[0], ROUNDABOUT.c[1], r, 0, Math.PI * 2); };
  ctx.strokeStyle = '#d8d3c8'; ctx.lineWidth = 16;
  for (const r of EAST_ROADS) if (r.footpaths) for (const sg of [-1, 1]) { line(ctx, offsetLine(r.pts, sg * (r.hw + FOOT))); ctx.stroke(); }
  roundPath(ROUNDABOUT.outer + FOOT); ctx.stroke();
  ctx.lineCap = 'round';
  for (const r of EAST_ROADS) { line(ctx, r.pts); ctx.strokeStyle = '#c9c4b8'; ctx.lineWidth = r.hw * 2 + 6; ctx.stroke(); }
  roundPath(ROUNDABOUT.outer + 3); ctx.fillStyle = '#c9c4b8'; ctx.fill();
  for (const r of EAST_ROADS) { line(ctx, r.pts); ctx.strokeStyle = '#4b4f57'; ctx.lineWidth = r.hw * 2; ctx.stroke(); }
  roundPath(ROUNDABOUT.outer); ctx.fillStyle = '#4b4f57'; ctx.fill();
  ctx.lineCap = 'butt';
  // markings: Clarkin Rd lanes like the school end, give-way lines at the roundabout, dashed ring
  ctx.strokeStyle = 'rgba(245,243,236,0.9)'; ctx.lineWidth = 1.4;
  const clarkin = EAST_ROADS[0].pts.slice(0, -1);
  ctx.setLineDash([28, 22]);
  line(ctx, clarkin); ctx.stroke();
  roundPath((ROUNDABOUT.island + ROUNDABOUT.outer) / 2); ctx.stroke();
  ctx.setLineDash([]);
  for (const d of [-EAST_ROADS[0].hw + 22, EAST_ROADS[0].hw - 22]) { line(ctx, offsetLine(clarkin, d)); ctx.stroke(); }
  ctx.lineWidth = 3; ctx.setLineDash([8, 6]);
  roundPath(ROUNDABOUT.outer - 2); ctx.stroke();
  ctx.setLineDash([]);
  // central island: kerb and lawn
  roundPath(ROUNDABOUT.island + 4); ctx.fillStyle = '#d8d3c8'; ctx.fill();
  roundPath(ROUNDABOUT.island); ctx.fillStyle = '#6fa84d'; ctx.fill();

  // shop carpark bays: lines square to the shop front
  ctx.strokeStyle = 'rgba(250,250,245,0.8)'; ctx.lineWidth = 1.3;
  const { door, nx, ny } = PIZZA;
  const tx = -ny, ty = nx;
  for (let k = BAY_RANGE[0]; k <= BAY_RANGE[1]; k++) {
    if (k >= -1 && k <= 1) continue; // keep the pizza pickup clear
    const ox = door[0] + tx * k * BAY_PITCH, oy = door[1] + ty * k * BAY_PITCH;
    line(ctx, [[ox + nx * 8, oy + ny * 8], [ox + nx * 50, oy + ny * 50]]); ctx.stroke();
  }
  // pizza pickup: a bright painted circle with a slice in it
  const [sx, sy] = PIZZA.spot;
  ctx.beginPath(); ctx.arc(sx, sy, 34, 0, Math.PI * 2); ctx.fillStyle = '#e23b2e'; ctx.fill();
  ctx.lineWidth = 5; ctx.strokeStyle = '#fff4d6'; ctx.stroke();
  ctx.save(); ctx.translate(sx, sy); ctx.rotate(PIZZA.along);
  ctx.beginPath(); ctx.moveTo(-16, -14); ctx.lineTo(18, 0); ctx.lineTo(-16, 14); ctx.closePath();
  ctx.fillStyle = '#ffcf4a'; ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = '#c47a2c'; ctx.stroke();
  ctx.fillStyle = '#c8362b';
  for (const [a, b] of [[-6, -4], [2, 3], [-8, 6]]) { ctx.beginPath(); ctx.arc(a, b, 3, 0, Math.PI * 2); ctx.fill(); }
  ctx.restore();

  // baked shadows (sun to the north: shadows fall south)
  ctx.fillStyle = 'rgba(20,30,45,0.26)';
  for (const b of EAST_BUILDINGS) { ctx.save(); ctx.translate(4, 8 + b.height * 2); poly(ctx, b.poly); ctx.restore(); ctx.fill(); }
  ctx.fillStyle = 'rgba(20,40,25,0.28)';
  for (const [x, y, r] of EAST_TREES) { ctx.beginPath(); ctx.arc(x + r * 0.5, y + r, r, 0, Math.PI * 2); ctx.fill(); }
  return c;
}

/**
 * The east end of Clarkin Rd: the road on to the Hukanui Rd roundabout, the houses either side
 * and the Davies Corner shops with a pizza shop. Hidden until the player drives out towards it,
 * then it rises out of the ground.
 */
export class EastEnd {
  readonly group = new THREE.Group();
  private structures = new THREE.Group();
  private groundMat: THREE.ShaderMaterial;
  private marker: THREE.Mesh;
  private disposables: { dispose(): void }[] = [];
  revealed = false;
  private t = 0;
  /** Pickup spot in world metres. */
  readonly pizzaSpot = pxToWorld(PIZZA.spot);

  constructor() {
    const keep = <T extends { dispose(): void }>(x: T) => (this.disposables.push(x), x);
    // ground: one quad over the rotated rectangle
    const groundMap = keep(groundTex(paintEastGround()));
    const detailTex = keep(tex(paintDetail(), { repeat: true, srgb: false }));
    const cs = [fromUV(EAST_UV.u0, EAST_UV.v0), fromUV(EAST_UV.u1, EAST_UV.v0), fromUV(EAST_UV.u1, EAST_UV.v1), fromUV(EAST_UV.u0, EAST_UV.v1)].map(pxToWorld);
    const g = keep(new THREE.BufferGeometry());
    g.setAttribute('position', new THREE.Float32BufferAttribute(cs.flatMap(p => [p.x, 0.012, p.z]), 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute([0, 1, 1, 1, 1, 0, 0, 0], 2));
    g.setIndex([0, 2, 1, 0, 3, 2]);
    g.computeBoundingSphere();
    this.groundMat = keep(new THREE.ShaderMaterial({
      uniforms: { map: { value: groundMap }, detail: { value: detailTex }, opacity: { value: 0 } },
      vertexShader: /* glsl */`
        varying vec2 vUv; varying vec2 vW;
        void main() { vUv = uv; vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xz; gl_Position = projectionMatrix * viewMatrix * w; }`,
      fragmentShader: /* glsl */`
        uniform sampler2D map; uniform sampler2D detail; uniform float opacity; varying vec2 vUv; varying vec2 vW;
        ${GROUND_SRGB_DECODE}
        void main() {
          vec3 base = srgbDecode(texture2D(map, vUv).rgb);
          float d = texture2D(detail, vW / 7.0).r * 0.6 + texture2D(detail, vW / 31.0).r * 0.4;
          gl_FragColor = vec4(base * (0.84 + 0.32 * d), opacity);
          #include <colorspace_fragment>
        }`,
      side: THREE.DoubleSide,
      transparent: true,
      polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1,
    }));
    this.group.add(new THREE.Mesh(g, this.groundMat));

    // buildings
    const walls = new GeoBuilder(), roofs = new GeoBuilder();
    for (const b of EAST_BUILDINGS) addBuilding(b, walls, roofs);
    this.structures.add(new THREE.Mesh(keep(walls.build()), keep(new THREE.MeshLambertMaterial({ vertexColors: true, map: keep(tex(paintWindows(), { repeat: true })) }))));
    this.structures.add(new THREE.Mesh(keep(roofs.build()), keep(new THREE.MeshLambertMaterial({ vertexColors: true, map: keep(tex(paintRoofStripes(), { repeat: true })) }))));

    // parked cars, shop verandah and sign posts: one merged mesh
    const props = new GeoBuilder();
    const box = (cx: number, cz: number, y0: number, w: number, d: number, h: number, rot: number, color: THREE.Color) => {
      const c = Math.cos(rot), s = Math.sin(rot);
      const P = (u: number, v: number, y: number) => [cx + u * c - v * s, y, cz + u * s + v * c];
      const ins = new THREE.Vector3(cx, y0 + h / 2, cz);
      const cs4: [number, number][] = [[-w / 2, -d / 2], [w / 2, -d / 2], [w / 2, d / 2], [-w / 2, d / 2]];
      for (let k = 0; k < 4; k++) {
        const [u0, v0] = cs4[k], [u1, v1] = cs4[(k + 1) % 4];
        props.quad([P(u0, v0, y0), P(u1, v1, y0), P(u1, v1, y0 + h), P(u0, v0, y0 + h)], color, [[0, 0], [0, 0], [0, 0], [0, 0]], ins);
      }
      props.quad([P(-w / 2, -d / 2, y0 + h), P(w / 2, -d / 2, y0 + h), P(w / 2, d / 2, y0 + h), P(-w / 2, d / 2, y0 + h)], color, [[0, 0], [0, 0], [0, 0], [0, 0]], ins);
    };
    for (const c of EAST_CAR_POSES) {
      const col = new THREE.Color(c.col), x = pxToX(c.x), z = pxToZ(c.y);
      box(x, z, 0.25, 4.2, 1.85, 0.8, c.rot, col);
      box(x - Math.cos(c.rot) * 0.2, z - Math.sin(c.rot) * 0.2, 1.05, 2.2, 1.65, 0.6, c.rot, col.clone().lerp(new THREE.Color(0x203040), 0.55));
    }
    // verandah along the shop front
    {
      const [, , E, Sx] = EAST_BUILDINGS[0].poly;
      const a = pxToWorld(Sx), b = pxToWorld(E);
      const len = Math.hypot(b.x - a.x, b.z - a.z), rot = Math.atan2(b.z - a.z, b.x - a.x);
      const dep = 2.6, ox = PIZZA.nx * dep / 2, oz = PIZZA.ny * dep / 2;
      box((a.x + b.x) / 2 + ox, (a.z + b.z) / 2 + oz, 3.1, len, dep, 0.25, rot, new THREE.Color(0x3d4a5c));
    }
    this.structures.add(new THREE.Mesh(keep(props.build()), keep(new THREE.MeshLambertMaterial({ vertexColors: true }))));

    // pizza shop sign over the door: the shop's name in plain lettering (no logo), as the owner asked
    {
      const c = document.createElement('canvas');
      c.width = 320; c.height = 64;
      const x = c.getContext('2d')!;
      x.fillStyle = '#d7262e'; x.fillRect(0, 0, 320, 64);
      x.fillStyle = '#ffffff'; x.font = '900 40px system-ui, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
      x.fillText("DOMINO'S", 186, 34);
      x.beginPath(); x.moveTo(18, 14); x.lineTo(62, 32); x.lineTo(18, 50); x.closePath(); x.fillStyle = '#ffcf4a'; x.fill();
      x.fillStyle = '#c8362b'; for (const [a, b] of [[28, 26], [38, 34], [26, 40]]) { x.beginPath(); x.arc(a, b, 4, 0, Math.PI * 2); x.fill(); }
      const signGeo = keep(new THREE.BoxGeometry(5.4, 1.1, 0.2));
      const signMat = keep(new THREE.MeshLambertMaterial({ map: keep(tex(c)) }));
      const sign = new THREE.Mesh(signGeo, signMat);
      const d = pxToWorld(PIZZA.door);
      sign.position.set(d.x + PIZZA.nx * 2.7, 3.95, d.z + PIZZA.ny * 2.7);
      sign.rotation.y = -Math.atan2(PIZZA.ny, PIZZA.nx) + Math.PI / 2;
      this.structures.add(sign);
    }

    // trees
    const canopyGeo = keep(new THREE.IcosahedronGeometry(1, 1));
    const trunkGeo = keep(new THREE.CylinderGeometry(0.22, 0.32, 1, 6));
    trunkGeo.translate(0, 0.5, 0);
    const canopy = new THREE.InstancedMesh(canopyGeo, keep(new THREE.MeshLambertMaterial({ color: 0xffffff, flatShading: true })), EAST_TREES.length * 2);
    const trunks = new THREE.InstancedMesh(trunkGeo, keep(new THREE.MeshLambertMaterial({ color: 0x6b4a32 })), EAST_TREES.length);
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), sc = new THREE.Vector3(), ps = new THREE.Vector3();
    const greens = [0x3f8a3a, 0x4d9a3f, 0x2f7a3c, 0x5aa447, 0x467f34].map(c => new THREE.Color(c));
    const tr = rng(77);
    let ci = 0;
    EAST_TREES.forEach(([x, y, rpx], i) => {
      const r = rpx * M_PER_PX, wx = pxToX(x), wz = pxToZ(y), trunkH = 1.8 + r * 0.45;
      m.compose(ps.set(wx, 0, wz), q.identity(), sc.set(1, trunkH + 0.5, 1));
      trunks.setMatrixAt(i, m);
      for (let k = 0; k < 2; k++) {
        const rr = r * (k ? 0.62 : 1);
        const ox = k ? (tr() - 0.5) * r * 0.7 : 0, oz = k ? (tr() - 0.5) * r * 0.7 : 0;
        q.setFromEuler(new THREE.Euler(tr() * 3, tr() * 3, 0));
        m.compose(ps.set(wx + ox, trunkH + rr * 0.75 + (k ? r * 0.55 : 0), wz + oz), q, sc.set(rr, rr * 0.85, rr));
        canopy.setMatrixAt(ci, m);
        canopy.setColorAt(ci, greens[Math.floor(tr() * greens.length)].clone().multiplyScalar(k ? 1.15 : 1));
        ci++;
      }
    });
    this.structures.add(trunks, canopy);

    // floating pizza box over the pickup spot
    this.marker = new THREE.Mesh(keep(new THREE.BoxGeometry(1.6, 0.28, 1.6)), [
      ...Array(2).fill(null).map(() => keep(new THREE.MeshLambertMaterial({ color: 0xf4efe4 }))),
      keep(new THREE.MeshLambertMaterial({ map: keep(tex(pizzaLid())) })),
      ...Array(3).fill(null).map(() => keep(new THREE.MeshLambertMaterial({ color: 0xf4efe4 }))),
    ]);
    this.marker.position.set(this.pizzaSpot.x, 2.2, this.pizzaSpot.z);
    this.structures.add(this.marker);

    this.group.add(this.structures);
    this.reset();
  }

  /** Hide everything again (new race, title screen). */
  reset() {
    this.revealed = false;
    this.t = 0;
    this.group.visible = false;
    this.groundMat.uniforms.opacity.value = 0;
    this.groundMat.transparent = true;
    this.structures.scale.y = 0.001;
    this.marker.visible = true;
  }

  /** True when the kart is close enough to the map's east edge for the east end to appear. */
  near(x: number, z: number) {
    const px = xToPx(x), py = zToPy(z);
    const ca = Math.cos(MAP_ANG), sa = Math.sin(MAP_ANG);
    const u = px * ca + py * sa, v = -px * sa + py * ca;
    return u > EAST_UV.u0 - 300 && v > EAST_UV.v0 && v < EAST_UV.v1;
  }

  reveal() {
    if (this.revealed) return;
    this.revealed = true;
    this.group.visible = true;
  }

  setPizzaWaiting(on: boolean) { this.marker.visible = on; }

  /** Rise-out-of-the-ground animation and the bobbing pizza box. */
  animate(dt: number, time: number) {
    if (!this.revealed) return;
    if (this.t < 1) {
      this.t = Math.min(1, this.t + dt / REVEAL_S);
      const k = this.t;
      this.groundMat.uniforms.opacity.value = Math.min(1, k * 1.6);
      // ease out with a little overshoot
      const c1 = 1.4, e = 1 + (c1 + 1) * Math.pow(k - 1, 3) + c1 * Math.pow(k - 1, 2);
      this.structures.scale.y = Math.max(0.001, e);
      if (this.t >= 1) { this.groundMat.transparent = false; this.groundMat.needsUpdate = true; this.structures.scale.y = 1; }
    }
    if (this.marker.visible) {
      this.marker.position.y = 2.2 + Math.sin(time * 3) * 0.25;
      this.marker.rotation.y = time * 1.5;
    }
  }

  /** Surface under a world point if it is in the east end, else null. */
  surfaceAt = (x: number, z: number): Surface | null => {
    const px = xToPx(x), py = zToPy(z);
    if (!inEast(px, py)) return null;
    const dc = Math.hypot(px - ROUNDABOUT.c[0], py - ROUNDABOUT.c[1]);
    if (dc <= ROUNDABOUT.island) return Surface.Grass;
    if (dc <= ROUNDABOUT.outer) return Surface.Asphalt;
    let foot = false;
    for (const r of EAST_ROADS) {
      const d = distToLine(px, py, r.pts);
      if (d <= r.hw) return Surface.Asphalt;
      if (r.footpaths && Math.abs(d - r.hw - FOOT) <= 9) foot = true;
    }
    for (const p of EAST_ASPHALT) if (pointIn(px, py, p)) return Surface.Asphalt;
    return foot ? Surface.Paving : Surface.Grass;
  };

  dispose() { this.disposables.forEach(d => d.dispose()); }
}

function pointIn(x: number, y: number, p: readonly Px[]) {
  let inside = false;
  for (let i = 0, j = p.length - 1; i < p.length; j = i++) {
    if ((p[i][1] > y) !== (p[j][1] > y) && x < ((p[j][0] - p[i][0]) * (y - p[i][1])) / (p[j][1] - p[i][1]) + p[i][0]) inside = !inside;
  }
  return inside;
}

/** Top of a pizza box: a red lid with a slice on it. */
export function pizzaLid() {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const x = c.getContext('2d')!;
  x.fillStyle = '#f4efe4'; x.fillRect(0, 0, 128, 128);
  x.fillStyle = '#d7262e'; x.fillRect(10, 10, 108, 108);
  x.beginPath(); x.moveTo(34, 30); x.lineTo(98, 64); x.lineTo(34, 98); x.closePath();
  x.fillStyle = '#ffcf4a'; x.fill(); x.lineWidth = 6; x.strokeStyle = '#c47a2c'; x.stroke();
  x.fillStyle = '#c8362b';
  for (const [a, b] of [[48, 52], [62, 66], [46, 78]]) { x.beginPath(); x.arc(a, b, 6, 0, Math.PI * 2); x.fill(); }
  return c;
}

