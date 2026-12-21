/**
 * Authored site data for Fairfield Intermediate, measured from the owner's
 * satellite reference (1920x1080 px, ~0.22 m/px). Everything here is in IMAGE
 * PIXELS; see coords.ts for the conversion to world metres.
 *
 * Reality has been bent where the track needs room. See kb/site/buildings.md.
 */

export type Px = readonly [number, number];

export type RoofKind = 'gable' | 'hip' | 'flat' | 'octagon';

export interface BuildingDef {
  id: string;
  /** centre, px */
  cx: number;
  cy: number;
  /** footprint size before rotation, px (w along image x, h along image y) */
  w: number;
  h: number;
  /** rotation in degrees, clockwise on the image */
  rot: number;
  /** wall height in metres */
  height: number;
  roof: RoofKind;
  roofColor: number;
  wallColor: number;
  /** decoration only (no collision) */
  ghost?: boolean;
}

const GREY_ROOF = 0x7f8ea6;
const GREY_ROOF_2 = 0x8c99ae;
const WHITE_ROOF = 0xf1f3f6;
const RED_ROOF = 0xb8483a;
const WALL = 0xece4d6;
const WALL_2 = 0xdfe6ec;
const WALL_BRICK = 0xc9a58a;

export const BUILDINGS: BuildingDef[] = [
  // School core
  { id: 'north-block', cx: 983, cy: 503, w: 267, h: 43, rot: 0, height: 4.2, roof: 'gable', roofColor: GREY_ROOF, wallColor: WALL },
  { id: 'mid-block', cx: 1025, cy: 615, w: 100, h: 46, rot: 0, height: 4.0, roof: 'gable', roofColor: GREY_ROOF_2, wallColor: WALL },
  { id: 'hall-annex', cx: 1303, cy: 505, w: 100, h: 56, rot: 0, height: 5.0, roof: 'hip', roofColor: GREY_ROOF, wallColor: WALL_2 },
  { id: 'hall', cx: 1306, cy: 578, w: 106, h: 106, rot: 0, height: 7.5, roof: 'octagon', roofColor: WHITE_ROOF, wallColor: WALL_2 },
  { id: 'east-annex', cx: 1210, cy: 590, w: 90, h: 100, rot: 0, height: 4.2, roof: 'gable', roofColor: GREY_ROOF_2, wallColor: WALL },
  { id: 'central-complex', cx: 1265, cy: 707, w: 140, h: 105, rot: 0, height: 4.8, roof: 'hip', roofColor: GREY_ROOF, wallColor: WALL },
  { id: 'east-long-north', cx: 1375, cy: 645, w: 40, h: 100, rot: -4, height: 4.0, roof: 'gable', roofColor: GREY_ROOF_2, wallColor: WALL },
  { id: 'east-long-south', cx: 1378, cy: 738, w: 70, h: 128, rot: -6, height: 4.6, roof: 'gable', roofColor: GREY_ROOF, wallColor: WALL_2 },
  { id: 'sw-a', cx: 862, cy: 660, w: 75, h: 44, rot: -18, height: 4.0, roof: 'gable', roofColor: GREY_ROOF, wallColor: WALL },
  { id: 'sw-b', cx: 932, cy: 683, w: 72, h: 48, rot: 38, height: 4.0, roof: 'gable', roofColor: GREY_ROOF_2, wallColor: WALL },
  { id: 'sw-c', cx: 874, cy: 742, w: 80, h: 40, rot: -20, height: 4.0, roof: 'gable', roofColor: GREY_ROOF, wallColor: WALL },
  { id: 'diag-block', cx: 1035, cy: 750, w: 140, h: 45, rot: 20, height: 4.2, roof: 'gable', roofColor: GREY_ROOF_2, wallColor: WALL },
  { id: 'sw-d', cx: 926, cy: 802, w: 85, h: 44, rot: -25, height: 4.0, roof: 'gable', roofColor: GREY_ROOF, wallColor: WALL },
  { id: 'sw-e', cx: 766, cy: 840, w: 50, h: 34, rot: -12, height: 3.6, roof: 'gable', roofColor: GREY_ROOF_2, wallColor: WALL },
  { id: 'pavilion', cx: 1040, cy: 688, w: 36, h: 36, rot: 0, height: 3.0, roof: 'octagon', roofColor: WHITE_ROOF, wallColor: WALL_2 },
  { id: 'portables', cx: 657, cy: 405, w: 34, h: 90, rot: 0, height: 3.2, roof: 'flat', roofColor: 0x9a8f80, wallColor: WALL_BRICK },
  { id: 'dental-clinic', cx: 1352, cy: 205, w: 100, h: 40, rot: -14, height: 3.6, roof: 'hip', roofColor: 0x9fc4e8, wallColor: WALL_2 },

  // Neighbouring red-roofed campus to the north-west (decor)
  { id: 'nw-1', cx: 345, cy: 165, w: 75, h: 210, rot: -12, height: 7, roof: 'gable', roofColor: RED_ROOF, wallColor: WALL_BRICK },
  { id: 'nw-2', cx: 485, cy: 110, w: 80, h: 150, rot: -12, height: 7, roof: 'gable', roofColor: RED_ROOF, wallColor: WALL_BRICK },
  { id: 'nw-3', cx: 665, cy: 125, w: 145, h: 105, rot: -8, height: 6, roof: 'hip', roofColor: RED_ROOF, wallColor: WALL_BRICK },
  { id: 'nw-4', cx: 530, cy: 215, w: 110, h: 40, rot: -15, height: 4, roof: 'gable', roofColor: 0xa65a3c, wallColor: WALL_BRICK },
  { id: 'nw-5', cx: 290, cy: 220, w: 60, h: 70, rot: -10, height: 5, roof: 'hip', roofColor: 0x8f8f8f, wallColor: WALL_2 },
];

/** Closed track control points (image px), in driving order. Start/finish is near index 1. */
export const TRACK_POINTS: Px[] = [
  [1420, 850],
  [1300, 852],
  [1215, 830],
  [1165, 790],
  [1150, 735],
  [1140, 680],
  [1122, 622],
  [1095, 566],
  [1030, 556],
  [940, 556],
  [880, 575],
  [812, 545],
  [790, 470], // top of the ramp onto the field: dirt starts here
  [745, 385],
  [735, 275],
  [790, 195],
  [900, 165],
  [1010, 190],
  [1040, 255],
  [985, 330],
  [995, 410],
  [1080, 432],
  [1150, 365],
  [1165, 245],
  [1220, 170],
  [1262, 245],
  [1255, 345],
  [1262, 425], // off the field: asphalt again
  [1330, 440],
  [1395, 470],
  [1410, 560],
  [1440, 640],
  [1455, 760],
  [1440, 820],
];

/** Control-point index range (inclusive start, exclusive end) whose spline segments are dirt. */
export const DIRT_RANGE: readonly [number, number] = [12, 27];

/** Start/finish line position (image px). */
export const START_LINE: Px = [1372, 851];

export const TRACK_WIDTH_M = { asphalt: 10, dirt: 12 } as const;

/** Areas painted as carpark asphalt (fast off-line surface). */
export const CARPARK_POLY: Px[] = [
  [1288, 800], [1468, 800], [1474, 896], [1286, 906],
];

/** Paved school grounds (courtyards, paths): medium-speed surface. */
export const PAVING_POLYS: Px[][] = [
  [[845, 470], [1365, 458], [1445, 600], [1448, 800], [1290, 800], [1160, 880], [980, 860], [845, 820], [835, 560]],
];

/** Field (dry grass) outline, painted only. */
export const FIELD_POLY: Px[] = [
  [610, 150], [760, 150], [880, 120], [1120, 125], [1250, 140], [1300, 200], [1298, 460], [1120, 470], [840, 478], [600, 470],
];

export const COURTS = { cx: 697, cy: 622, w: 175, h: 260, rot: -8 } as const;

export const WICKET = { cx: 1067, cy: 310, w: 12, h: 92, rot: -4 } as const;
export const OVAL = { cx: 1080, cy: 300, r: 125 } as const;

export interface RoadDef { pts: Px[]; width: number; centreLine?: boolean }

export const ROADS: RoadDef[] = [
  { pts: [[800, 1100], [1060, 1020], [1300, 955], [1600, 870], [1940, 765]], width: 58, centreLine: true },
  { pts: [[1230, 30], [1300, 110], [1450, 150], [1500, 270], [1600, 380], [1940, 300]], width: 34 },
  { pts: [[1430, 0], [1450, 150]], width: 30 },
  { pts: [[60, 540], [110, 780], [180, 900], [260, 1100]], width: 32 },
  { pts: [[60, 540], [250, 490], [460, 440]], width: 30 },
  { pts: [[180, 880], [380, 830], [545, 775]], width: 30 },
  { pts: [[1690, 860], [1700, 960], [1730, 1100]], width: 30 },
  { pts: [[1295, 905], [1300, 960]], width: 30 }, // carpark entrance
];

/** Hand-placed trees: [x, y, radius px]. */
export const TREES: (readonly [number, number, number])[] = [
  // Field north tree line
  [770, 118, 16], [800, 108, 18], [832, 112, 15], [862, 104, 17], [895, 110, 16], [928, 100, 18], [960, 104, 15],
  [992, 96, 17], [1025, 92, 15], [1058, 88, 16], [1090, 80, 14], [1150, 60, 20], [1190, 50, 15],
  // Field west edge
  [612, 260, 14], [604, 300, 12], [630, 450, 16], [600, 500, 14],
  // Between field and hall
  [1140, 485, 15], [1172, 478, 16], [1205, 486, 14],
  // Front lawn and carpark
  [1180, 868, 16], [1208, 896, 14], [1250, 780, 15], [1288, 790, 13], [1155, 905, 15],
  // Courtyards
  [935, 600, 13], [1096, 695, 12], [880, 610, 12], [960, 640, 11],
  // West residential and others
  [600, 430, 15], [545, 470, 14], [565, 520, 16], [440, 330, 18], [300, 330, 16], [180, 470, 15], [130, 700, 14],
  [470, 640, 15], [610, 700, 16], [580, 760, 15], [300, 790, 18], [800, 950, 20], [990, 990, 16], [1380, 990, 22],
  [1520, 960, 18], [1690, 700, 14], [1780, 880, 20], [1850, 650, 15], [1620, 320, 14], [1720, 160, 16],
  [1520, 110, 14], [1380, 300, 14], [1240, 20, 18], [1090, 30, 16], [940, 40, 16], [1480, 520, 16], [1490, 700, 15],
];

/** Parked cars: [x, y, rot deg, colour]. Solid. */
export const PARKED_CARS: (readonly [number, number, number, number])[] = [
  [1312, 896, 90, 0xd8d8d8], [1336, 897, 90, 0x3d5a80], [1384, 896, 90, 0xb03a2e], [1408, 895, 90, 0xeeeeee],
  [1432, 894, 90, 0x2e2e2e], [1456, 893, 90, 0x7aa95c], [1340, 812, 90, 0xe9c46a], [1388, 810, 90, 0x8d99ae],
];

/** Excluded from procedural houses: the school grounds and NW campus (px polygon). */
export const NO_HOUSE_POLYS: Px[][] = [
  [[590, 60], [1320, 60], [1320, 450], [1480, 460], [1490, 900], [1280, 930], [820, 880], [590, 790]],
  [[230, 0], [760, 0], [760, 260], [230, 280]],
  [[1270, 150], [1420, 150], [1420, 260], [1270, 260]],
];

export const MAP_PX = { w: 1920, h: 1080 } as const;
