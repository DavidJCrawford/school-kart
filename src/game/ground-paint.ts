import {
  ASPHALT_POLYS, BAYS, ALL_BUILDINGS, FRONT_LOTS, POOLS, CLARKIN_ROAD, CONCRETE_POLYS, COURTS, COURTYARD_GARDEN, FIELD_POLY, GARDEN_POLYS, LAWN_POLYS,
  MAP_RECT, OVAL, PARKED_CARS, PATHS, PLAYGROUND_POLY, PROPS, SHADE_SAILS, TREES, VISIBLE_POLYS, WICKET, type Px,
} from './site-data';
import { M_PER_PX, SITE, xToPx, zToPy } from './coords';
import { EAST_UV, SCHOOL_UV, fromUV } from './east-data';
import type { Track } from './track';

/** Ground texture size; covers the SITE frame. */
export const GROUND_TEX = { w: 2048, h: Math.round((2048 * (SITE.maxY - SITE.minY)) / (SITE.maxX - SITE.minX)) } as const;
const S = GROUND_TEX.w / (SITE.maxX - SITE.minX);
/** px per metre in site space */
const PPM = 1 / M_PER_PX;

/** Seeded PRNG so the world looks the same every load. */
export function rng(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export type Ctx = CanvasRenderingContext2D;

export function poly(ctx: Ctx, pts: readonly Px[]) {
  ctx.beginPath();
  pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
  ctx.closePath();
}
export function line(ctx: Ctx, pts: readonly Px[]) {
  ctx.beginPath();
  pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
}
/** offset a polyline sideways by d px (positive = right of travel, y down) */
export function offsetLine(pts: readonly Px[], d: number): Px[] {
  return pts.map((p, i) => {
    const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)];
    const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1;
    return [p[0] - (dy / l) * d, p[1] + (dx / l) * d] as Px;
  });
}

/** Scatter soft blotches over whatever is currently clipped. */
export function blotches(ctx: Ctx, rand: () => number, n: number, colors: string[], rMin: number, rMax: number, alpha: number) {
  ctx.save();
  ctx.globalAlpha = alpha;
  for (let i = 0; i < n; i++) {
    ctx.fillStyle = colors[Math.floor(rand() * colors.length)];
    ctx.beginPath();
    ctx.arc(SITE.minX + rand() * (SITE.maxX - SITE.minX), SITE.minY + rand() * (SITE.maxY - SITE.minY), rMin + rand() * (rMax - rMin), 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}
export function speckle(ctx: Ctx, rand: () => number, n: number, colors: string[], size: number) {
  for (let i = 0; i < n; i++) {
    ctx.fillStyle = colors[Math.floor(rand() * colors.length)];
    ctx.fillRect(SITE.minX + rand() * (SITE.maxX - SITE.minX), SITE.minY + rand() * (SITE.maxY - SITE.minY), size * (0.5 + rand()), size * (0.5 + rand()));
  }
}
function clipTo(ctx: Ctx, polys: readonly (readonly Px[])[]) {
  ctx.beginPath();
  for (const p of polys) p.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
  ctx.clip();
}

/** Track centreline split into runs, in site px. */
function trackRuns(track: Track, filter: (i: number) => boolean) {
  const runs: { pts: Px[]; w: number[] }[] = [];
  let cur: { pts: Px[]; w: number[] } | null = null;
  const m = track.count;
  // start at a sample that fails the filter so runs do not split at the seam
  let start = 0;
  for (let i = 0; i < m; i++) if (!filter(i)) { start = i; break; }
  for (let k = 0; k <= m; k++) {
    const i = (start + k) % m;
    const s = track.samples[i];
    if (filter(i)) {
      if (!cur) runs.push((cur = { pts: [], w: [] }));
      cur.pts.push([xToPx(s.x), zToPy(s.z)]);
      cur.w.push(s.halfWidth * PPM);
    } else cur = null;
  }
  return runs;
}

/** Paints the stylised ground (no imagery, see ADR-002). */
/**
 * Paints the ground onto any context whose transform maps GROUND_TEX pixels to its own
 * (identity for a full-size canvas; a scale and offset for one tile of it).
 */
export function paintGroundOn(ctx: CanvasRenderingContext2D, track: Track, opts: { blur?: boolean } = {}) {
  ctx.transform(S, 0, 0, S, -SITE.minX * S, -SITE.minY * S);
  const rand = rng(7);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  // Outside the school: plain hedge green, deliberately quiet
  ctx.fillStyle = '#557f41';
  ctx.fillRect(SITE.minX, SITE.minY, SITE.maxX - SITE.minX, SITE.maxY - SITE.minY);
  blotches(ctx, rand, 500, ['#4c7639', '#5d8a47', '#4f7a3d'], 20, 70, 0.5);

  ctx.save();
  clipTo(ctx, VISIBLE_POLYS);
  // School lawn
  ctx.fillStyle = '#79b354';
  ctx.fillRect(SITE.minX, SITE.minY, SITE.maxX - SITE.minX, SITE.maxY - SITE.minY);
  blotches(ctx, rand, 1400, ['#6ca84b', '#85c05e', '#72ad50', '#8cc466'], 8, 34, 0.32);

  // Residential lots: tidier, slightly bluer lawns
  for (const p of FRONT_LOTS) { poly(ctx, p); ctx.fillStyle = 'rgba(92,150,80,0.55)'; ctx.fill(); }

  // Field: dry summer grass with mown stripes
  ctx.save();
  poly(ctx, FIELD_POLY);
  ctx.fillStyle = '#bdb26c';
  ctx.fill();
  ctx.clip();
  ctx.save();
  ctx.rotate(-0.27);
  for (let i = -60; i < 60; i++) {
    ctx.fillStyle = i % 2 ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.035)';
    ctx.fillRect(i * 60, -3000, 60, 6000);
  }
  ctx.restore();
  blotches(ctx, rand, 700, ['#aaa35c', '#c7bd7a', '#98a058', '#d0c48a', '#8f9d55'], 10, 40, 0.42);
  ctx.strokeStyle = 'rgba(255,255,255,0.32)';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.ellipse(OVAL.cx, OVAL.cy, OVAL.rx, OVAL.ry, -0.12, 0, Math.PI * 2);
  ctx.stroke();
  ctx.save();
  ctx.translate(WICKET.cx, WICKET.cy);
  ctx.rotate((WICKET.rot * Math.PI) / 180);
  ctx.fillStyle = '#8fb062';
  ctx.fillRect(-WICKET.w / 2, -WICKET.h / 2, WICKET.w, WICKET.h);
  ctx.fillStyle = 'rgba(255,255,255,0.7)';
  for (const y of [-WICKET.h / 2 + 14, WICKET.h / 2 - 14]) ctx.fillRect(-WICKET.w / 2 - 6, y, WICKET.w + 12, 2.5);
  ctx.restore();
  ctx.restore();

  // Greener lawn strips
  for (const p of LAWN_POLYS) { poly(ctx, p); ctx.fillStyle = 'rgba(110,170,80,0.55)'; ctx.fill(); }

  // Asphalt yards
  ctx.fillStyle = '#5f636a';
  for (const p of ASPHALT_POLYS) { poly(ctx, p); ctx.fill(); }
  ctx.save();
  clipTo(ctx, ASPHALT_POLYS);
  speckle(ctx, rng(31), 26000, ['rgba(255,255,255,0.06)', 'rgba(0,0,0,0.08)', 'rgba(120,110,95,0.10)'], 2.5);
  blotches(ctx, rng(32), 220, ['#585c63', '#676a70', '#5a5751'], 12, 46, 0.4);
  ctx.restore();
  // carpark bays
  ctx.strokeStyle = 'rgba(250,250,245,0.85)';
  ctx.lineWidth = 1.3;
  for (const b of BAYS) { poly(ctx, b); ctx.stroke(); }

  // Clarkin Rd: footpaths and road, painted over the yards so nothing spills onto them
  ctx.strokeStyle = '#d8d3c8';
  for (const fp of [CLARKIN_ROAD.footpathNorth, CLARKIN_ROAD.footpathSouth]) { line(ctx, fp); ctx.lineWidth = 16; ctx.stroke(); }
  line(ctx, CLARKIN_ROAD.centre);
  ctx.strokeStyle = '#c9c4b8'; ctx.lineWidth = CLARKIN_ROAD.halfWidth * 2 + 6; ctx.stroke(); // kerb
  ctx.strokeStyle = '#4b4f57'; ctx.lineWidth = CLARKIN_ROAD.halfWidth * 2; ctx.stroke();
  ctx.save();
  ctx.strokeStyle = 'rgba(245,243,236,0.9)';
  ctx.lineWidth = 1.4;
  ctx.setLineDash([28, 22]);
  line(ctx, CLARKIN_ROAD.centre); ctx.stroke();
  ctx.setLineDash([]);
  for (const d of [-CLARKIN_ROAD.halfWidth + 22, CLARKIN_ROAD.halfWidth - 22]) { line(ctx, offsetLine(CLARKIN_ROAD.centre, d)); ctx.stroke(); }
  ctx.restore();

  // Concrete pads and footpaths
  ctx.fillStyle = '#cdc8bc';
  for (const p of CONCRETE_POLYS) { poly(ctx, p); ctx.fill(); }
  ctx.strokeStyle = '#cdc8bc';
  for (const p of PATHS) { line(ctx, p.pts); ctx.lineWidth = p.w; ctx.stroke(); }

  // Swimming pools
  for (const p of POOLS) {
    poly(ctx, p); ctx.fillStyle = '#e8e4da'; ctx.lineWidth = 6; ctx.strokeStyle = '#e8e4da'; ctx.stroke();
    ctx.fillStyle = '#5cc6d8'; ctx.fill();
  }

  // Garden beds
  for (const p of GARDEN_POLYS) {
    poly(ctx, p); ctx.fillStyle = '#8e6c49'; ctx.fill();
    ctx.save(); ctx.clip();
    ctx.strokeStyle = 'rgba(95,140,60,0.55)'; ctx.lineWidth = 5;
    for (let y = -2000; y < 2000; y += 16) { ctx.beginPath(); ctx.moveTo(-500, y); ctx.lineTo(2500, y); ctx.stroke(); }
    ctx.restore();
  }
  // Courtyard garden with crossing paths
  poly(ctx, COURTYARD_GARDEN); ctx.fillStyle = '#6aa24d'; ctx.fill();
  ctx.strokeStyle = '#cdc8bc'; ctx.lineWidth = 8;
  const g = COURTYARD_GARDEN;
  ctx.beginPath(); ctx.moveTo(g[0][0], g[0][1]); ctx.lineTo(g[2][0], g[2][1]); ctx.moveTo(g[1][0], g[1][1]); ctx.lineTo(g[3][0], g[3][1]); ctx.stroke();

  // Courts: fenced block of four in faded sage acrylic (matched to the owner's photo), tennis lines in white, netball in pale yellow
  {
    const [a, b, , d] = COURTS;
    const ux = [(b[0] - a[0]), (b[1] - a[1])], vx = [(d[0] - a[0]), (d[1] - a[1])];
    const W = Math.hypot(ux[0], ux[1]), H = Math.hypot(vx[0], vx[1]);
    ctx.save();
    ctx.transform(ux[0] / W, ux[1] / W, vx[0] / H, vx[1] / H, a[0], a[1]);
    ctx.fillStyle = '#b4bf9c';
    ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = 'rgba(150,110,80,0.45)'; ctx.lineWidth = 5; ctx.strokeRect(2.5, 2.5, W - 5, H - 5); // reddish dirt along the fence
    const m = 10, ch = (H - m * 2) / 4;
    for (let k = 0; k < 4; k++) {
      const y0 = m + k * ch;
      ctx.fillStyle = k % 2 ? '#9fb2a0' : '#a5b7a3';
      ctx.fillRect(m + 6, y0 + 4, W - m * 2 - 12, ch - 8);
      ctx.strokeStyle = 'rgba(245,248,240,0.85)'; ctx.lineWidth = 1.6;
      ctx.strokeRect(m + 6, y0 + 4, W - m * 2 - 12, ch - 8);
      ctx.beginPath(); ctx.moveTo(m + 6, y0 + ch / 2); ctx.lineTo(W - m - 6, y0 + ch / 2); ctx.stroke(); // net
      ctx.beginPath(); ctx.moveTo(W / 2, y0 + ch * 0.2); ctx.lineTo(W / 2, y0 + ch * 0.8); ctx.stroke();
      ctx.strokeStyle = 'rgba(240,225,160,0.7)'; ctx.lineWidth = 1.2;
      ctx.beginPath(); ctx.arc(W / 2, y0 + ch / 2, 9, 0, Math.PI * 2); ctx.stroke();
    }
    ctx.restore();
  }

  // Playground: bark
  poly(ctx, PLAYGROUND_POLY);
  ctx.fillStyle = '#a5784e'; ctx.fill();
  ctx.save(); ctx.clip(); speckle(ctx, rng(41), 9000, ['rgba(70,40,20,0.35)', 'rgba(230,190,140,0.35)'], 2.4); ctx.restore();

  // Track: rally dirt on the field
  const m = track.count;
  const isDirt = (i: number) => track.samples[i].dirt;
  for (const run of trackRuns(track, i => isDirt(i) || isDirt((i + 3) % m) || isDirt((i - 3 + m) % m))) {
    const w = run.w.reduce((a, b) => a + b, 0) / run.w.length;
    line(ctx, run.pts);
    ctx.strokeStyle = 'rgba(150,108,66,0.55)'; ctx.lineWidth = w * 2 + 14; ctx.stroke();
    ctx.strokeStyle = '#9d7246'; ctx.lineWidth = w * 2 - 4; ctx.stroke();
    for (const off of [-w * 0.42, w * 0.42]) {
      line(ctx, offsetLine(run.pts, off));
      ctx.strokeStyle = 'rgba(96,66,38,0.55)'; ctx.lineWidth = w * 0.32; ctx.stroke();
    }
  }
  // Track: a soft highlight on hard ground and grass, with chalk edge lines
  for (const run of trackRuns(track, i => !isDirt(i))) {
    const w = run.w.reduce((a, b) => a + b, 0) / run.w.length;
    line(ctx, run.pts);
    ctx.strokeStyle = 'rgba(255,236,190,0.10)'; ctx.lineWidth = w * 2; ctx.stroke();
  }
  for (const run of trackRuns(track, () => true)) {
    for (const side of [-1, 1]) {
      const pts = run.pts.map((p, k) => {
        const a = run.pts[Math.max(0, k - 1)], b = run.pts[Math.min(run.pts.length - 1, k + 1)];
        const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1;
        const d = side * (run.w[k] - 3);
        return [p[0] - (dy / l) * d, p[1] + (dx / l) * d] as Px;
      });
      ctx.save();
      ctx.setLineDash([20, 9]);
      line(ctx, pts);
      ctx.strokeStyle = 'rgba(255,255,255,0.82)'; ctx.lineWidth = 2.6; ctx.stroke();
      ctx.restore();
    }
  }

  // Baked shadows. Hamilton is in the southern hemisphere: the sun is to the north,
  // so shadows fall south (down the screen) and a little east.
  // (without the canvas blur filter on phones that cannot use it: see ground-safe.ts)
  if (opts.blur !== false) ctx.filter = 'blur(3px)';
  for (const b of ALL_BUILDINGS) {
    const off = b.height * 0.9 * PPM;
    ctx.save();
    ctx.translate(off * 0.3, off * 0.7);
    poly(ctx, b.poly);
    ctx.fillStyle = 'rgba(20,30,45,0.30)';
    ctx.fill();
    ctx.restore();
  }
  ctx.fillStyle = 'rgba(20,40,25,0.28)';
  for (const [x, y, r] of TREES) { ctx.beginPath(); ctx.arc(x + r * 0.5, y + r, r, 0, Math.PI * 2); ctx.fill(); }
  for (const [x, y, r] of SHADE_SAILS) { ctx.beginPath(); ctx.arc(x + 10, y + 26, r * 0.95, 0, Math.PI * 2); ctx.fillStyle = 'rgba(20,30,45,0.18)'; ctx.fill(); }
  ctx.fillStyle = 'rgba(20,30,45,0.25)';
  for (const [, x, y, w, h, rot] of PROPS) {
    ctx.save(); ctx.translate(x + 6, y + 12); ctx.rotate((rot * Math.PI) / 180); ctx.fillRect(-w / 2, -h / 2, w, h); ctx.restore();
  }
  for (const [bi] of PARKED_CARS) {
    const b = BAYS[bi];
    ctx.save(); ctx.translate(4, 6); poly(ctx, b); ctx.restore(); ctx.fill();
  }
  if (opts.blur !== false) ctx.filter = 'none';
  ctx.restore(); // visible clip

  // Boundary line between the school and the outside
  ctx.strokeStyle = 'rgba(30,50,25,0.35)';
  ctx.lineWidth = 5;
  // (left open where the map joins the east end, so the two read as one place once it appears)
  const [a, b, cc, d] = MAP_RECT;
  const join = fromUV(SCHOOL_UV.u1, EAST_UV.v0);
  line(ctx, [join, b, a, d, cc]); ctx.stroke();
}

/** Physics surface codes in the red channel. */
export const SURF_CODE = { asphalt: 40, dirt: 90, paving: 140, grass: 190, outside: 240 } as const;
export const SURF_MAP_PPM = 2; // cells per metre

/** A coarse map of what is underfoot, for physics. */
export function paintSurfaceMap(track: Track): { data: Uint8ClampedArray; w: number; h: number } {
  const sc = SURF_MAP_PPM * M_PER_PX; // map px per site px
  const w = Math.ceil((SITE.maxX - SITE.minX) * sc), h = Math.ceil((SITE.maxY - SITE.minY) * sc);
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const ctx = c.getContext('2d', { willReadFrequently: true })!;
  ctx.setTransform(sc, 0, 0, sc, -SITE.minX * sc, -SITE.minY * sc);
  const fill = (code: number) => `rgb(${code},0,0)`;
  ctx.fillStyle = fill(SURF_CODE.outside);
  ctx.fillRect(SITE.minX, SITE.minY, SITE.maxX - SITE.minX, SITE.maxY - SITE.minY);
  ctx.fillStyle = fill(SURF_CODE.grass);
  for (const p of VISIBLE_POLYS) { poly(ctx, p); ctx.fill(); }
  ctx.fillStyle = fill(SURF_CODE.asphalt);
  line(ctx, CLARKIN_ROAD.centre); ctx.strokeStyle = fill(SURF_CODE.asphalt); ctx.lineWidth = CLARKIN_ROAD.halfWidth * 2; ctx.stroke();
  for (const p of ASPHALT_POLYS) { poly(ctx, p); ctx.fill(); }
  poly(ctx, COURTS); ctx.fill();
  ctx.fillStyle = fill(SURF_CODE.paving);
  for (const p of CONCRETE_POLYS) { poly(ctx, p); ctx.fill(); }
  ctx.strokeStyle = fill(SURF_CODE.paving);
  for (const p of PATHS) { line(ctx, p.pts); ctx.lineWidth = p.w + 6; ctx.stroke(); }
  for (const fp of [CLARKIN_ROAD.footpathNorth, CLARKIN_ROAD.footpathSouth]) { line(ctx, fp); ctx.lineWidth = 16; ctx.stroke(); }
  ctx.fillStyle = fill(SURF_CODE.dirt);
  for (const p of GARDEN_POLYS) { poly(ctx, p); ctx.fill(); }
  poly(ctx, PLAYGROUND_POLY); ctx.fill();
  ctx.strokeStyle = fill(SURF_CODE.dirt);
  for (const run of trackRuns(track, i => track.samples[i].dirt)) {
    line(ctx, run.pts); ctx.lineWidth = (run.w.reduce((a, b) => a + b, 0) / run.w.length) * 2 + 10; ctx.stroke();
  }
  return { data: ctx.getImageData(0, 0, w, h).data, w, h };
}

/** Tiling grey noise used to add close-up detail to the ground. */
export function paintDetail(): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const ctx = c.getContext('2d')!;
  const img = ctx.createImageData(256, 256);
  const rand = rng(3);
  // value noise: sum of a few octaves of a random grid (wrapping)
  const oct = [8, 16, 32, 64].map(n => ({ n, g: Array.from({ length: n * n }, () => rand()) }));
  for (let y = 0; y < 256; y++) for (let x = 0; x < 256; x++) {
    let v = 0, amp = 0.5, tot = 0;
    for (const o of oct) {
      const fx = (x / 256) * o.n, fy = (y / 256) * o.n;
      const x0 = Math.floor(fx), y0 = Math.floor(fy);
      const tx = fx - x0, ty = fy - y0;
      const g = (i: number, j: number) => o.g[((j + o.n) % o.n) * o.n + ((i + o.n) % o.n)];
      const sx = tx * tx * (3 - 2 * tx), sy = ty * ty * (3 - 2 * ty);
      const a = g(x0, y0) + (g(x0 + 1, y0) - g(x0, y0)) * sx;
      const b = g(x0, y0 + 1) + (g(x0 + 1, y0 + 1) - g(x0, y0 + 1)) * sx;
      v += (a + (b - a) * sy) * amp; tot += amp; amp *= 0.6;
    }
    v = v / tot;
    v += (rand() - 0.5) * 0.12; // grain
    const k = Math.max(0, Math.min(255, v * 255));
    const p = (y * 256 + x) * 4;
    img.data[p] = img.data[p + 1] = img.data[p + 2] = k;
    img.data[p + 3] = 255;
  }
  ctx.putImageData(img, 0, 0);
  return c;
}

export function paintChecker(): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = 64; c.height = 16;
  const ctx = c.getContext('2d')!;
  for (let x = 0; x < 16; x++) for (let y = 0; y < 4; y++) {
    ctx.fillStyle = (x + y) % 2 ? '#111418' : '#f7f7f7';
    ctx.fillRect(x * 4, y * 4, 4, 4);
  }
  return c;
}

export function paintBlob(): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const ctx = c.getContext('2d')!;
  const g = ctx.createRadialGradient(32, 32, 4, 32, 32, 31);
  g.addColorStop(0, 'rgba(0,0,0,0.55)');
  g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 64, 64);
  return c;
}

export function paintWindows(): HTMLCanvasElement {
  // one 4 m bay: wall with a window band; tinted per building via vertex colour
  const c = document.createElement('canvas');
  c.width = 64; c.height = 64;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, 64, 64);
  ctx.fillStyle = '#dcdcdc';
  ctx.fillRect(0, 56, 64, 8); // plinth
  ctx.fillStyle = '#3b5a7a';
  ctx.fillRect(8, 18, 48, 24);
  ctx.fillStyle = '#6f93b5';
  ctx.fillRect(10, 20, 20, 10);
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(31, 18, 2, 24);
  ctx.fillRect(8, 29, 48, 2);
  return c;
}

export function paintRoofStripes(): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = 16; c.height = 4;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, 16, 4);
  ctx.fillStyle = '#d6d6d6';
  ctx.fillRect(0, 0, 3, 4);
  ctx.fillStyle = '#ebebeb';
  ctx.fillRect(8, 0, 2, 4);
  return c;
}
