import {
  BUILDINGS, CARPARK_POLY, COURTS, FIELD_POLY, MAP_PX, OVAL, PARKED_CARS, PAVING_POLYS, ROADS, TREES, WICKET, type Px,
} from './site-data';
import { M_PER_PX } from './coords';
import type { Track } from './track';
import { xToPx, zToPy } from './coords';

export const GROUND_TEX = { w: 2048, h: 1152 } as const;
const S = GROUND_TEX.w / MAP_PX.w;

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

function poly(ctx: CanvasRenderingContext2D, pts: readonly Px[]) {
  ctx.beginPath();
  pts.forEach(([x, y], i) => (i ? ctx.lineTo(x * S, y * S) : ctx.moveTo(x * S, y * S)));
  ctx.closePath();
}

function rotRect(ctx: CanvasRenderingContext2D, cx: number, cy: number, w: number, h: number, rotDeg: number) {
  ctx.save();
  ctx.translate(cx * S, cy * S);
  ctx.rotate((rotDeg * Math.PI) / 180);
  ctx.beginPath();
  ctx.rect((-w / 2) * S, (-h / 2) * S, w * S, h * S);
  ctx.restore();
}

function blotches(ctx: CanvasRenderingContext2D, rand: () => number, n: number, colors: string[], rMin: number, rMax: number, alpha: number) {
  ctx.save();
  ctx.globalAlpha = alpha;
  for (let i = 0; i < n; i++) {
    ctx.fillStyle = colors[Math.floor(rand() * colors.length)];
    ctx.beginPath();
    ctx.arc(rand() * GROUND_TEX.w, rand() * GROUND_TEX.h, rMin + rand() * (rMax - rMin), 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

/** Paints the stylised ground (no imagery, see ADR-002). */
export function paintGround(track: Track): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = GROUND_TEX.w; c.height = GROUND_TEX.h;
  const ctx = c.getContext('2d')!;
  const rand = rng(7);

  // Lawn
  ctx.fillStyle = '#78b553';
  ctx.fillRect(0, 0, c.width, c.height);
  blotches(ctx, rand, 900, ['#6aa84a', '#86c25e', '#73b04f', '#8fc768'], 6, 28, 0.35);

  // Field (dry grass), mown stripes
  ctx.save();
  poly(ctx, FIELD_POLY);
  ctx.fillStyle = '#b8b46a';
  ctx.fill();
  ctx.clip();
  for (let i = -20; i < 60; i++) {
    ctx.fillStyle = i % 2 ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.035)';
    ctx.save();
    ctx.translate(600 * S, 0);
    ctx.rotate(-0.06);
    ctx.fillRect(i * 28 * S, -200, 28 * S, 2000);
    ctx.restore();
  }
  blotches(ctx, rand, 260, ['#a9a35c', '#c4bd78', '#9fa45a', '#cfc489'], 6, 26, 0.45);
  // cricket oval boundary + wicket
  ctx.strokeStyle = 'rgba(255,255,255,0.35)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.ellipse(OVAL.cx * S, OVAL.cy * S, OVAL.r * S, OVAL.r * 0.82 * S, 0, 0, Math.PI * 2);
  ctx.stroke();
  rotRect(ctx, WICKET.cx, WICKET.cy, WICKET.w, WICKET.h, WICKET.rot);
  ctx.fillStyle = '#d8c79a';
  ctx.fill();
  ctx.restore();

  // Roads
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  for (const r of ROADS) {
    ctx.beginPath();
    r.pts.forEach(([x, y], i) => (i ? ctx.lineTo(x * S, y * S) : ctx.moveTo(x * S, y * S)));
    ctx.strokeStyle = '#d9d6cf';
    ctx.lineWidth = (r.width + 10) * S; // footpath
    ctx.stroke();
    ctx.strokeStyle = '#5d636c';
    ctx.lineWidth = r.width * S;
    ctx.stroke();
    if (r.centreLine) {
      ctx.setLineDash([14 * S, 12 * S]);
      ctx.strokeStyle = '#f3f1ea';
      ctx.lineWidth = 2 * S;
      ctx.stroke();
      ctx.setLineDash([]);
    }
  }

  // Paved school grounds
  for (const p of PAVING_POLYS) {
    poly(ctx, p);
    ctx.fillStyle = '#c9c4b6';
    ctx.fill();
  }
  // little lawns inside the paving to break it up
  ctx.save();
  for (const p of PAVING_POLYS) { poly(ctx, p); ctx.clip(); }
  blotches(ctx, rng(11), 26, ['#7fba57', '#86c25e'], 14, 34, 0.9);
  blotches(ctx, rng(12), 300, ['#b9b4a6', '#d6d1c4'], 3, 10, 0.4);
  ctx.restore();

  // Courts
  ctx.save();
  ctx.translate(COURTS.cx * S, COURTS.cy * S);
  ctx.rotate((COURTS.rot * Math.PI) / 180);
  const cw = COURTS.w * S, ch = COURTS.h * S;
  ctx.fillStyle = '#4f8f73';
  ctx.fillRect(-cw / 2, -ch / 2, cw, ch);
  ctx.strokeStyle = 'rgba(255,255,255,0.85)';
  ctx.lineWidth = 1.6;
  for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) {
    const w = cw / 2 - 10, h = ch / 2 - 10;
    const x = -cw / 2 + 5 + i * (cw / 2), y = -ch / 2 + 5 + j * (ch / 2);
    ctx.fillStyle = '#3f7fa8';
    ctx.fillRect(x + 6, y + 6, w - 12, h - 12);
    ctx.strokeRect(x + 6, y + 6, w - 12, h - 12);
    ctx.beginPath(); ctx.moveTo(x + 6, y + h / 2); ctx.lineTo(x + w - 6, y + h / 2); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x + w / 2, y + 6 + h * 0.18); ctx.lineTo(x + w / 2, y + h - 6 - h * 0.18); ctx.stroke();
  }
  ctx.strokeStyle = 'rgba(40,50,60,0.6)';
  ctx.lineWidth = 2;
  ctx.strokeRect(-cw / 2, -ch / 2, cw, ch);
  ctx.restore();

  // Carpark
  poly(ctx, CARPARK_POLY);
  ctx.fillStyle = '#5f646c';
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.8)';
  ctx.lineWidth = 1.5;
  for (let x = 1300; x <= 1468; x += 24) {
    ctx.beginPath(); ctx.moveTo(x * S, 880 * S); ctx.lineTo(x * S, 903 * S); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x * S, 800 * S); ctx.lineTo(x * S, 822 * S); ctx.stroke();
  }

  // Track shoulders (blend the ribbons into the ground)
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  const strokeTrack = (filter: (i: number) => boolean, color: string, extra: number) => {
    ctx.strokeStyle = color;
    let open = false;
    track.samples.forEach((s, i) => {
      const on = filter(i);
      if (on && !open) { ctx.beginPath(); ctx.moveTo(xToPx(s.x) * S, zToPy(s.z) * S); ctx.lineWidth = ((s.halfWidth * 2 + extra) / M_PER_PX) * S; open = true; }
      else if (on) ctx.lineTo(xToPx(s.x) * S, zToPy(s.z) * S);
      else if (open) { ctx.stroke(); open = false; }
    });
    if (open) { const s = track.samples[0]; ctx.lineTo(xToPx(s.x) * S, zToPy(s.z) * S); ctx.stroke(); }
  };
  strokeTrack(i => track.samples[i].surface === 1, 'rgba(150,112,70,0.55)', 5);
  strokeTrack(i => track.samples[i].surface === 0, 'rgba(90,90,90,0.25)', 3);

  // Baked shadows. Hamilton is in the southern hemisphere: the sun is to the north,
  // so shadows fall south (down the screen) and a little east.
  ctx.save();
  ctx.filter = 'blur(3px)';
  ctx.fillStyle = 'rgba(20,30,45,0.32)';
  for (const b of BUILDINGS) {
    const off = (b.height * 0.9) / M_PER_PX;
    if (b.roof === 'octagon') {
      ctx.beginPath();
      ctx.arc((b.cx + off * 0.3) * S, (b.cy + off * 0.7) * S, (b.w / 2) * S, 0, Math.PI * 2);
      ctx.fill();
    } else {
      rotRect(ctx, b.cx + off * 0.3, b.cy + off * 0.7, b.w, b.h, b.rot);
      ctx.fill();
    }
  }
  ctx.fillStyle = 'rgba(20,40,25,0.30)';
  for (const [x, y, r] of TREES) {
    ctx.beginPath();
    ctx.arc((x + r * 0.5) * S, (y + r * 1.0) * S, r * S, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = 'rgba(20,30,45,0.28)';
  for (const [x, y, rot] of PARKED_CARS) {
    rotRect(ctx, x + 2, y + 3, 9, 20, rot - 90);
    ctx.fill();
  }
  ctx.restore();

  return c;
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

export function paintAsphalt(): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = 128; c.height = 256;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#50555e';
  ctx.fillRect(0, 0, 128, 256);
  const rand = rng(21);
  for (let i = 0; i < 1800; i++) {
    const g = 60 + rand() * 60;
    ctx.fillStyle = `rgba(${g},${g + 3},${g + 8},0.55)`;
    ctx.fillRect(rand() * 128, rand() * 256, 1 + rand() * 1.5, 1 + rand() * 1.5);
  }
  // racing-line darkening in the middle
  const grad = ctx.createLinearGradient(0, 0, 128, 0);
  grad.addColorStop(0, 'rgba(0,0,0,0)');
  grad.addColorStop(0.5, 'rgba(0,0,0,0.10)');
  grad.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 256);
  // edge lines
  ctx.fillStyle = '#f4f2ec';
  ctx.fillRect(4, 0, 3, 256);
  ctx.fillRect(121, 0, 3, 256);
  return c;
}

export function paintDirt(): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = 128; c.height = 256;
  const ctx = c.getContext('2d')!;
  const rand = rng(33);
  const grad = ctx.createLinearGradient(0, 0, 128, 0);
  grad.addColorStop(0, 'rgba(160,118,74,0)');
  grad.addColorStop(0.12, 'rgba(160,118,74,1)');
  grad.addColorStop(0.88, 'rgba(160,118,74,1)');
  grad.addColorStop(1, 'rgba(160,118,74,0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 256);
  ctx.globalCompositeOperation = 'source-atop';
  for (const u of [40, 88]) {
    ctx.fillStyle = 'rgba(110,76,44,0.45)';
    ctx.fillRect(u - 7, 0, 14, 256);
  }
  for (let i = 0; i < 900; i++) {
    const r = rand();
    ctx.fillStyle = r < 0.5 ? 'rgba(120,86,52,0.6)' : r < 0.8 ? 'rgba(196,160,112,0.6)' : 'rgba(230,220,200,0.7)';
    ctx.fillRect(rand() * 128, rand() * 256, 1 + rand() * 2, 1 + rand() * 2);
  }
  return c;
}

export function paintKerb(): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = 16; c.height = 64;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#e23b2e';
  ctx.fillRect(0, 0, 16, 32);
  ctx.fillStyle = '#f7f5ef';
  ctx.fillRect(0, 32, 16, 32);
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
