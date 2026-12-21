import type { BuildingDef, Px } from './site-data';

/**
 * The "east end": Clarkin Rd from the school's east edge up to the Hukanui Rd roundabout and
 * the Davies Corner shops. Traced from the owner's Google close-up (reference/east-clarkin.webp,
 * git-ignored), registered to site px with SIFT (368 inliers, no rotation):
 *   site x = 1.60324 u + 1470.4,  site y = 1.60324 v - 396.3   (u, v = image px)
 * Everything here is generic: houses have no numbers and the shops carry no brand signs.
 */
const IMG = { s: 1.60324, x: 1470.4, y: -396.3 };
export const img = (u: number, v: number): Px => [Math.round(IMG.s * u + IMG.x), Math.round(IMG.s * v + IMG.y)];
const imgPts = (pts: [number, number][]) => pts.map(([u, v]) => img(u, v));

/** The map rectangle's frame: rotated 16.1° like the school's fences (u east, v south). */
export const MAP_ANG = (-16.1 * Math.PI) / 180;
const CA = Math.cos(MAP_ANG), SA = Math.sin(MAP_ANG);
export const toUV = (x: number, y: number) => ({ u: x * CA + y * SA, v: -x * SA + y * CA });
export const fromUV = (u: number, v: number): Px => [Math.round(u * CA - v * SA), Math.round(u * SA + v * CA)];

/** School map rectangle in (u, v): see MAP_RECT. */
export const SCHOOL_UV = { u0: -259, u1: 1634, v0: -551, v1: 1922 };
/** The east end, joined to the school map along part of its east edge. */
export const EAST_UV = { u0: 1634, u1: 4560, v0: 700, v1: 1922 };
export const EAST_RECT: Px[] = [fromUV(EAST_UV.u0, EAST_UV.v0), fromUV(EAST_UV.u1, EAST_UV.v0), fromUV(EAST_UV.u1, EAST_UV.v1), fromUV(EAST_UV.u0, EAST_UV.v1)];

/** Outline of the whole drivable world (school map plus the east end): invisible walls. */
export const WORLD_OUTLINE: Px[] = [
  fromUV(SCHOOL_UV.u0, SCHOOL_UV.v0), fromUV(SCHOOL_UV.u1, SCHOOL_UV.v0), fromUV(SCHOOL_UV.u1, EAST_UV.v0),
  fromUV(EAST_UV.u1, EAST_UV.v0), fromUV(EAST_UV.u1, EAST_UV.v1), fromUV(SCHOOL_UV.u0, SCHOOL_UV.v1),
];

export const inEast = (x: number, y: number) => {
  const { u, v } = toUV(x, y);
  return u >= EAST_UV.u0 && u <= EAST_UV.u1 && v >= EAST_UV.v0 && v <= EAST_UV.v1;
};

export interface Road { pts: Px[]; hw: number; footpaths: boolean }

/** Clarkin Rd continues from the school map (first two points match CLARKIN_ROAD) to the roundabout. */
export const ROUNDABOUT = { c: img(1840, 232), island: 104, outer: 172 };
export const EAST_ROADS: Road[] = [
  { pts: [[1982, 1316], [2200, 1254], ...imgPts([[600, 975], [800, 910], [1000, 830], [1100, 775], [1200, 705], [1300, 640], [1400, 578], [1500, 520], [1600, 460], [1700, 400], [1760, 340], [1840, 232]])], hw: 60, footpaths: true },
  // Hukanui Rd (north-west and east arms) and Snell Dr (north-east)
  { pts: imgPts([[1840, 232], [1690, 95], [1590, -10]]), hw: 50, footpaths: false },
  { pts: imgPts([[1840, 232], [1930, 110], [2000, 20]]), hw: 46, footpaths: false },
  { pts: imgPts([[1840, 232], [1960, 300], [2080, 300]]), hw: 50, footpaths: false },
  // side streets, as stubs to the map edge
  { pts: imgPts([[1455, 555], [1530, 680], [1620, 850]]), hw: 42, footpaths: true },
  { pts: imgPts([[690, 955], [715, 1080], [735, 1200]]), hw: 42, footpaths: true },
];

/** Asphalt yards: the shops' front and back carparks and the childcare centre's carpark. */
export const EAST_ASPHALT: Px[][] = [
  imgPts([[1405, 365], [1690, 195], [1745, 250], [1745, 300], [1720, 330], [1520, 455], [1460, 490], [1420, 470]]),
  imgPts([[1150, 120], [1300, 40], [1360, 250], [1300, 290], [1200, 270]]),
  imgPts([[675, 705], [790, 700], [805, 860], [705, 880]]),
];

/** Davies Corner shops: one long flat-roofed block facing the carpark. Corners W, N, E, S. */
export const SHOPS: Px[] = imgPts([[1360, 255], [1620, 100], [1695, 190], [1435, 345]]);
/** Where along the shop front (S→E, 0..1) the pizza shop's door is. */
export const PIZZA_T = 0.3;

const H = (id: string, cx: number, cy: number, w: number, h: number, deg: number, roofColor: number, wallColor = 0xf3efe6, height = 4.2): BuildingDef => {
  const a = (deg * Math.PI) / 180, c = Math.cos(a), s = Math.sin(a);
  const P = (x: number, y: number) => img(cx + x * c - y * s, cy + x * s + y * c);
  return { id, poly: [P(-w / 2, -h / 2), P(w / 2, -h / 2), P(w / 2, h / 2), P(-w / 2, h / 2)], height, roof: 'hip', roofColor, wallColor };
};

export const EAST_BUILDINGS: BuildingDef[] = [
  { id: 'shops', poly: SHOPS, height: 5.5, roof: 'flat', roofColor: 0xe9ebee, wallColor: 0xd9d2c3 },
  // north of Clarkin Rd, west to east
  H('e-271a', 262, 458, 110, 70, -20, 0x9fb39a),
  H('e-273b', 375, 445, 80, 130, 0, 0x5a4a48),
  H('e-21', 460, 370, 80, 110, 0, 0x9aa3ad),
  H('e-green', 490, 600, 150, 60, -5, 0x3f9a5a),
  H('e-17', 600, 350, 90, 100, -15, 0x2c2f36),
  H('e-15', 700, 350, 80, 90, -15, 0x5d6b70),
  H('e-13', 795, 290, 90, 80, -10, 0x6e747c),
  H('e-11', 895, 265, 100, 90, -10, 0xe4e6e8),
  H('e-white', 690, 545, 100, 110, -5, 0xeceeee),
  H('e-9', 930, 445, 90, 60, -25, 0x30343c),
  H('e-9a', 835, 495, 90, 60, -20, 0x55595f),
  H('e-275b', 550, 705, 70, 90, 0, 0x55595f),
  H('e-273', 478, 850, 60, 90, 0, 0xc0443a),
  H('e-273r', 488, 770, 40, 60, 0, 0xc0443a, 0xf3efe6, 3.2),
  H('e-275', 570, 820, 80, 80, -5, 0xc9ccd1),
  { ...H('e-285', 800, 700, 150, 150, -30, 0x9aa0a8, 0xe9e4d8, 4.6), roof: 'hip' },
  H('e-287', 940, 705, 80, 70, -30, 0x6b4a40),
  H('e-289', 950, 590, 50, 50, -20, 0xeeeeee, 0xf3efe6, 3.4),
  H('e-291', 1020, 650, 70, 80, -30, 0xc23a32),
  H('e-293a', 1030, 490, 80, 70, -25, 0xbf3a34),
  H('e-293', 1110, 585, 70, 70, -20, 0x4a4d52),
  H('e-295', 1185, 495, 140, 70, 35, 0x9aa3b2),
  H('e-297', 1255, 460, 80, 80, 35, 0xaab3bf),
  H('e-301', 1340, 390, 90, 90, 35, 0x4d5258),
  H('e-297a', 1270, 350, 60, 60, 30, 0x8a4a3e, 0xf3efe6, 3.6),
  H('e-295a', 1040, 280, 90, 160, -10, 0xa0453c),
  H('e-office', 1135, 230, 110, 150, -30, 0x4c5a52, 0xd9d4c8, 5),
  // south of Clarkin Rd
  H('e-296', 1330, 790, 80, 80, -30, 0x4a4d55),
  H('e-298', 1430, 740, 90, 110, -30, 0xb8443c),
  H('e-304', 1610, 605, 90, 80, -30, 0xc8643c),
  H('e-308', 1685, 540, 80, 80, -30, 0x8fb5ad),
  H('e-310', 1770, 490, 70, 90, -30, 0xd8c9a8),
  H('e-312', 1835, 445, 90, 70, -25, 0xc8643c),
  H('e-415', 1925, 520, 90, 80, -30, 0x4b4f57),
];

/** Trees: image u, v, radius in image px. Any that would stand on a road are dropped. */
export const EAST_TREES_IMG: [number, number, number][] = [
  [420, 525, 32], [645, 645, 38], [1240, 555, 58], [1105, 520, 24], [870, 445, 22], [1690, 455, 32], [1840, 232, 48],
  [980, 560, 26], [760, 410, 24], [1380, 700, 35], [1930, 380, 40], [600, 470, 22], [330, 560, 26], [1560, 650, 24],
  [1050, 380, 22], [1500, 420, 18], [905, 650, 22], [1765, 600, 26], [1880, 600, 30], [1180, 420, 20],
];

/** Cars parked in the back carpark and at the childcare centre: image u, v, heading (deg), colour. */
export const EAST_CARS: [number, number, number, number][] = [
  [1230, 160, 60, 0xc23a32], [1270, 130, 60, 0xd8dde3], [1290, 210, 60, 0x2b2f38],
  [700, 740, 0, 0xd8dde3], [700, 775, 0, 0x8a2a2a], [770, 760, 0, 0x2b2f38],
];

/** Distance from a point to a polyline (site px). */
export function distToLine(x: number, y: number, pts: readonly Px[]) {
  let best = Infinity;
  for (let i = 0; i < pts.length - 1; i++) {
    const [ax, ay] = pts[i], [bx, by] = pts[i + 1];
    const dx = bx - ax, dy = by - ay, l2 = dx * dx + dy * dy;
    const t = l2 ? Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / l2)) : 0;
    best = Math.min(best, Math.hypot(x - ax - dx * t, y - ay - dy * t));
  }
  return best;
}

/** How far a point is inside the road surface (negative = on a road). */
export function roadClearance(x: number, y: number) {
  let c = Math.hypot(x - ROUNDABOUT.c[0], y - ROUNDABOUT.c[1]) - ROUNDABOUT.outer;
  for (const r of EAST_ROADS) c = Math.min(c, distToLine(x, y, r.pts) - r.hw);
  return c;
}

/** Trees in site px [x, y, r], leaving out any whose trunk would stand on a road (the island tree stays). */
export const EAST_TREES: [number, number, number][] = EAST_TREES_IMG
  .map(([u, v, r]) => { const [x, y] = img(u, v); return [x, y, Math.round(r * IMG.s)] as [number, number, number]; })
  .filter(([x, y, r]) => Math.hypot(x - ROUNDABOUT.c[0], y - ROUNDABOUT.c[1]) < ROUNDABOUT.island
    || (roadClearance(x, y) > Math.max(30, r * 0.5) && !EAST_ASPHALT.some(p => pointInPx(x, y, p))));


/** The pizza shop's door on the shop front, and the pickup spot in the carpark in front of it (site px). */
export const PIZZA = (() => {
  const [, , E, S] = SHOPS;
  const dx = E[0] - S[0], dy = E[1] - S[1], l = Math.hypot(dx, dy);
  const door: Px = [S[0] + dx * PIZZA_T, S[1] + dy * PIZZA_T];
  // outward normal (away from the building, towards the carpark)
  let nx = dy / l, ny = -dx / l;
  const [W] = SHOPS;
  if ((W[0] - door[0]) * nx + (W[1] - door[1]) * ny > 0) { nx = -nx; ny = -ny; }
  return { door, spot: [door[0] + nx * 62, door[1] + ny * 62] as Px, nx, ny, along: Math.atan2(dy, dx) };
})();

export function pointInPx(x: number, y: number, p: readonly Px[]) {
  let inside = false;
  for (let i = 0, j = p.length - 1; i < p.length; j = i++) {
    if ((p[i][1] > y) !== (p[j][1] > y) && x < ((p[j][0] - p[i][0]) * (y - p[i][1])) / (p[j][1] - p[i][1]) + p[i][0]) inside = !inside;
  }
  return inside;
}

/** Shop carpark bays: lines every 17 px along the shop front, from 8 to 50 px out. Bay k sits between lines k and k+1. */
export const BAY_PITCH = 17;
export const BAY_RANGE = [-9, 7] as const;
const BAY_COLOURS = [0xd8dde3, 0x2b2f38, 0xb8c0c8, 0x1f3550, 0xe8eaec, 0x8a2a2a, 0x3a5a3a, 0xc9a23a];

/** Parked cars in site px: x, y, heading (radians), colour. Shop bays are filled in a fixed pattern, never next to the pizza door. */
export const EAST_CAR_POSES = [
  ...EAST_CARS.map(([u, v, deg, col]) => { const [x, y] = img(u, v); return { x, y, rot: (deg * Math.PI) / 180, col }; }),
  ...Array.from({ length: BAY_RANGE[1] - BAY_RANGE[0] }, (_, i) => BAY_RANGE[0] + i)
    .filter(k => k < -2 || k > 1)
    .filter(k => (k * 7 + 3) % 5 < 3) // about 60 % full
    .map(k => {
      const { door, nx, ny } = PIZZA, tx = -ny, ty = nx, o = (k + 0.5) * BAY_PITCH;
      return { x: door[0] + tx * o + nx * 29, y: door[1] + ty * o + ny * 29, rot: Math.atan2(ny, nx), col: BAY_COLOURS[(k + 20) % BAY_COLOURS.length] };
    })
    .filter(c => EAST_ASPHALT.some(p => pointInPx(c.x, c.y, p)) && roadClearance(c.x, c.y) > 25),
];
