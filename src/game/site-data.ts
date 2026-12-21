/**
 * Authored site data for Fairfield Intermediate.
 *
 * Everything here is in SITE PIXELS: the pixel grid of the owner's zoomed
 * satellite reference (≈9.25 px per metre, north up). Every other reference
 * image was registered onto this grid with feature matching, and building
 * outlines come from OpenStreetMap (© OpenStreetMap contributors, ODbL),
 * checked against the imagery. See kb/site/reference-image.md and coords.ts.
 *
 * The imagery itself is never shipped (ADR-002); only these traced shapes are.
 */

export type Px = readonly [number, number];

/** Roof style. 'gable' needs a 4-point rectangle; 'flat' and 'pyramid' take any simple polygon. */
export type RoofKind = 'gable' | 'hip' | 'flat' | 'pyramid';

export interface BuildingDef {
  id: string;
  /** footprint polygon, site px, any winding */
  poly: Px[];
  /** wall height in metres */
  height: number;
  roof: RoofKind;
  roofColor: number;
  wallColor: number;
  /** collision is supplied by another part with the same outline */
  noCollide?: boolean;
}

const ROOF = 0x7d8aa0;
const ROOF_2 = 0x8b97ab;
const ROOF_DARK = 0x6c7890;
const ROOF_WHITE = 0xf2f4f7;
const WALL = 0xece6da;
const WALL_2 = 0xdfe5ea;

/** Rectangle from three corners: p0→p1 is one edge, p1→p2 the next. */
const rect = (p0: Px, p1: Px, p2: Px): Px[] => [p0, p1, p2, [p0[0] + p2[0] - p1[0], p0[1] + p2[1] - p1[1]]];

export const BUILDINGS: BuildingDef[] = [
  // North row (OSM 5403 / 5372 / 5376)
  { id: 'nw-block', poly: rect([240, 208], [472, 206], [473, 312]), height: 4.2, roof: 'gable', roofColor: ROOF, wallColor: WALL },
  { id: 'nw-block-wing', poly: rect([331, 300], [422, 300], [422, 403]), height: 4.2, roof: 'gable', roofColor: ROOF_2, wallColor: WALL },
  { id: 'north-block', poly: rect([475, 228], [849, 225], [850, 330]), height: 4.2, roof: 'gable', roofColor: ROOF, wallColor: WALL },
  { id: 'north-block-east', poly: rect([860, 226], [1075, 224], [1076, 326]), height: 4.2, roof: 'gable', roofColor: ROOF_2, wallColor: WALL },
  // Middle block (5383)
  { id: 'mid-block', poly: rect([726, 485], [1111, 481], [1112, 607]), height: 4.2, roof: 'gable', roofColor: ROOF, wallColor: WALL },
  // Central complex (5301): outline plus gabled wings on top
  {
    id: 'complex', height: 4.4, roof: 'flat', roofColor: ROOF_DARK, wallColor: WALL_2,
    poly: [[1020, 820], [1014, 792], [1011, 746], [1013, 722], [1021, 691], [1074, 691], [1074, 659], [1300, 653], [1297, 607], [1226, 569], [1239, 550], [1239, 486], [1269, 489], [1287, 498], [1292, 472], [1091, 472], [1090, 357], [1290, 356], [1293, 352], [1426, 350], [1426, 488], [1366, 492], [1364, 505], [1415, 503], [1418, 644], [1453, 647], [1523, 629], [1534, 656], [1570, 643], [1587, 682], [1657, 684], [1659, 782], [1679, 842], [1566, 884], [1537, 819], [1429, 862], [1401, 801], [1329, 824], [1327, 889], [1196, 940], [1166, 856], [1071, 859], [1069, 817]],
  },
  { id: 'complex-ne-a', poly: rect([1091, 357], [1290, 356], [1291, 472]), height: 4.6, roof: 'gable', roofColor: ROOF, wallColor: WALL_2, noCollide: true },
  { id: 'complex-ne-b', poly: rect([1293, 352], [1426, 350], [1426, 488]), height: 4.8, roof: 'hip', roofColor: ROOF_2, wallColor: WALL_2, noCollide: true },
  { id: 'complex-admin', poly: rect([1298, 492], [1416, 492], [1418, 646]), height: 4.6, roof: 'gable', roofColor: ROOF, wallColor: WALL_2, noCollide: true },
  { id: 'complex-main', poly: rect([1076, 662], [1325, 655], [1327, 856]), height: 4.8, roof: 'gable', roofColor: ROOF, wallColor: WALL_2, noCollide: true },
  { id: 'complex-wing-a', poly: rect([1385, 770], [1518, 742], [1537, 819]), height: 4.6, roof: 'gable', roofColor: ROOF_2, wallColor: WALL_2, noCollide: true },
  { id: 'complex-wing-b', poly: rect([1537, 735], [1655, 725], [1672, 840]), height: 4.6, roof: 'gable', roofColor: ROOF_2, wallColor: WALL_2, noCollide: true },
  // Hall (5395): grey gym block and the white octagonal hall
  { id: 'hall-annex', poly: [[1460, 167], [1627, 165], [1725, 290], [1647, 350], [1600, 302], [1545, 302], [1523, 345], [1462, 297]], height: 6, roof: 'flat', roofColor: ROOF_2, wallColor: WALL_2 },
  { id: 'hall', poly: [[1523, 345], [1545, 302], [1600, 302], [1647, 350], [1732, 458], [1640, 529], [1514, 530], [1435, 468]], height: 7.2, roof: 'pyramid', roofColor: ROOF_WHITE, wallColor: WALL_2 },
  { id: 'hall-leanto', poly: rect([1430, 186], [1454, 186], [1454, 298]), height: 3, roof: 'flat', roofColor: ROOF_DARK, wallColor: WALL_2 },
  // East block and the Taekwondo wing (5300)
  {
    id: 'east', height: 4.2, roof: 'flat', roofColor: ROOF_DARK, wallColor: WALL,
    poly: [[1593, 1175], [1894, 1015], [1857, 932], [1851, 904], [1900, 895], [1884, 841], [1856, 849], [1788, 500], [1740, 509], [1756, 595], [1704, 606], [1760, 882], [1697, 896], [1674, 955], [1700, 1006], [1543, 1090]],
  },
  { id: 'east-block', poly: rect([1704, 606], [1760, 882], [1853, 863]), height: 4.4, roof: 'gable', roofColor: ROOF, wallColor: WALL, noCollide: true },
  { id: 'east-block-top', poly: rect([1740, 509], [1788, 500], [1806, 592]), height: 4.4, roof: 'gable', roofColor: ROOF_2, wallColor: WALL, noCollide: true },
  { id: 'taekwondo', poly: rect([1543, 1090], [1593, 1175], [1894, 1015]), height: 4.6, roof: 'gable', roofColor: ROOF, wallColor: WALL, noCollide: true },
  { id: 'east-shed', poly: rect([1862, 920], [1905, 905], [1938, 997]), height: 3.2, roof: 'gable', roofColor: ROOF_2, wallColor: WALL },
  // South-west classrooms
  { id: 'long-block', poly: rect([730, 788], [1133, 917], [1098, 1026]), height: 4.2, roof: 'gable', roofColor: ROOF, wallColor: WALL },
  { id: 'block-5331', poly: rect([582, 619], [728, 751], [650, 835]), height: 4, roof: 'gable', roofColor: ROOF_2, wallColor: WALL },
  { id: 'block-5399-a', poly: rect([307, 665], [398, 641], [425, 735]), height: 4, roof: 'gable', roofColor: ROOF, wallColor: WALL },
  { id: 'block-5399-b', poly: rect([389, 642], [465, 579], [526, 652]), height: 4, roof: 'gable', roofColor: ROOF, wallColor: WALL },
  { id: 'block-5400-a', poly: rect([361, 885], [453, 857], [478, 940]), height: 4, roof: 'gable', roofColor: ROOF_2, wallColor: WALL },
  { id: 'block-5400-b', poly: rect([453, 857], [523, 784], [580, 839]), height: 4, roof: 'gable', roofColor: ROOF_2, wallColor: WALL },
  { id: 'block-2132', poly: [[614, 925], [692, 1030], [526, 1152], [468, 1074], [513, 1040], [493, 1014]], height: 4.2, roof: 'flat', roofColor: ROOF_DARK, wallColor: WALL },
  { id: 'block-2132-roof', poly: rect([493, 1014], [614, 925], [692, 1030]), height: 4.4, roof: 'gable', roofColor: ROOF, wallColor: WALL, noCollide: true },
  { id: 'block-5356', poly: rect([667, 1060], [760, 995], [800, 1051]), height: 4, roof: 'gable', roofColor: ROOF_DARK, wallColor: WALL },
  { id: 'shed-6446', poly: rect([1042, 1036], [1089, 1026], [1094, 1049]), height: 2.6, roof: 'gable', roofColor: 0x9fc0d8, wallColor: WALL },
  { id: 'sw-house-a', poly: rect([69, 1103], [228, 1062], [249, 1141]), height: 3.8, roof: 'gable', roofColor: ROOF, wallColor: WALL },
  { id: 'sw-house-b', poly: rect([130, 1172], [183, 1158], [207, 1251]), height: 3.6, roof: 'gable', roofColor: ROOF_2, wallColor: WALL },
];

/** Houses on the Clarkin Rd lots in front of the school, traced from the owner's close-up (reference/front-houses.webp). Generic hip-roofed NZ bungalows. */
export const HOUSES: BuildingDef[] = [
  { id: 'house-235', poly: rect([209, 1512], [316, 1506], [327, 1648]), height: 4.4, roof: 'hip', roofColor: 0x4a4e55, wallColor: 0xe9ecef },
  { id: 'house-235-rear', poly: rect([313, 1454], [399, 1445], [415, 1579]), height: 4.2, roof: 'hip', roofColor: 0x50545b, wallColor: 0xf6f1e4 },
  { id: 'house-231-rear', poly: rect([160, 1440], [248, 1432], [257, 1507]), height: 3.8, roof: 'hip', roofColor: 0x5c6168, wallColor: 0xdfe5ea },
  { id: 'house-237', poly: rect([470, 1336], [530, 1331], [537, 1405]), height: 3.8, roof: 'hip', roofColor: 0x575c63, wallColor: 0xf3efe6 },
  { id: 'house-241', poly: rect([517, 1426], [586, 1419], [613, 1555]), height: 4.2, roof: 'hip', roofColor: 0xb9bec4, wallColor: 0xe9ecef },
  { id: 'house-243', poly: rect([626, 1178], [703, 1169], [717, 1252]), height: 4.0, roof: 'hip', roofColor: 0xa9c9b0, wallColor: 0xf6f1e4 },
  { id: 'house-243-b', poly: rect([707, 1167], [750, 1162], [757, 1233]), height: 3.6, roof: 'hip', roofColor: 0x5f646b, wallColor: 0xdfe5ea },
  { id: 'house-245', poly: rect([600, 1296], [696, 1288], [724, 1455]), height: 4.4, roof: 'hip', roofColor: 0x9fb6cf, wallColor: 0xf3efe6 },
  { id: 'house-249a', poly: rect([767, 1185], [854, 1176], [877, 1285]), height: 4.2, roof: 'hip', roofColor: 0x3e4248, wallColor: 0xe9ecef },
  { id: 'house-249a-flat', poly: rect([833, 1294], [889, 1288], [895, 1323]), height: 3.0, roof: 'hip', roofColor: 0xc2c8cf, wallColor: 0xf6f1e4 },
  { id: 'house-249', poly: rect([793, 1333], [889, 1324], [921, 1439]), height: 4.4, roof: 'hip', roofColor: 0x3a3e44, wallColor: 0xdfe5ea },
  { id: 'house-251-shed', poly: rect([978, 1178], [1034, 1171], [1052, 1250]), height: 3.2, roof: 'hip', roofColor: 0xc4ccd5, wallColor: 0xf3efe6 },
  { id: 'house-251', poly: rect([923, 1280], [997, 1273], [1017, 1437]), height: 4.4, roof: 'hip', roofColor: 0x8ea4bd, wallColor: 0xe9ecef },
  { id: 'house-251-b', poly: rect([997, 1298], [1061, 1294], [1067, 1395]), height: 4.2, roof: 'hip', roofColor: 0x8ea4bd, wallColor: 0xf6f1e4 },
  { id: 'house-253', poly: rect([1071, 1243], [1195, 1235], [1207, 1381]), height: 4.4, roof: 'hip', roofColor: 0xa8c3dc, wallColor: 0xdfe5ea },
  { id: 'shed-253-a', poly: rect([1145, 1115], [1176, 1110], [1185, 1162]), height: 2.6, roof: 'gable', roofColor: 0x9b4a3c, wallColor: 0xf3efe6 },
  { id: 'shed-253-b', poly: rect([1137, 1198], [1167, 1193], [1174, 1227]), height: 2.6, roof: 'gable', roofColor: 0xa5503f, wallColor: 0xe9ecef },
];

/** The residential lots between the school and Clarkin Rd, either side of the driveway. */
export const FRONT_LOTS: Px[][] = [
  [[-70, 1395], [118, 1334], [352, 1240], [480, 1668], [-70, 1808]],
  [[416, 1228], [1172, 1026], [1294, 1437], [576, 1647], [552, 1650]],
];

/** Concrete driveways and pads on the lots. */
export const LOT_CONCRETE: Px[][] = [
  [[175, 1523], [206, 1523], [214, 1726], [182, 1730]],
  [[751, 1185], [786, 1181], [814, 1564], [779, 1568]],
  [[682, 1471], [724, 1468], [727, 1530], [686, 1533]],
  [[610, 1550], [641, 1547], [648, 1623], [617, 1626]],
  [[1069, 1254], [1104, 1250], [1114, 1464], [1079, 1468]],
];

export const POOLS: Px[][] = [[[463, 1298], [510, 1296], [511, 1321], [464, 1323]]];

/** Timber fences between the lots (the front fence and the school boundary are separate). */
export const LOT_FENCES: Px[][] = [
  [[101, 1354], [137, 1733]],
  [[588, 1274], [629, 1633]],
  [[727, 1185], [765, 1571]],
  [[909, 1267], [934, 1550]],
  [[1067, 1185], [1077, 1469]],
  [[100, 1772], [480, 1662]],
];

/** Every building, school and houses. */
export const ALL_BUILDINGS: BuildingDef[] = [...BUILDINGS, ...HOUSES];

/** Shade sails (white tents): centre, radius (site px). */
export const SHADE_SAILS: (readonly [number, number, number])[] = [[880, 738, 62]];

/** Simple props: [kind, centre x, centre y, w px, h px, rot deg]. Solid. */
export type PropKind = 'container' | 'nets' | 'frame' | 'tower' | 'spinner';
export const PROPS: (readonly [PropKind, number, number, number, number, number])[] = [
  ['container', 1725, 262, 30, 115, 0],
  ['nets', -141, 252, 58, 108, -14],
  ['frame', 4, 28, 66, 130, -14],
  ['tower', 32, 163, 42, 58, -8],
  ['spinner', -20, -100, 36, 36, 0],
];

/** The school boundary (OSM), and the extra strips of the outside world we show. */
export const SCHOOL_POLY: Px[] = [
  [118, 1334], [-406, -463], [1408, -974], [1533, -555], [1544, -509], [2063, 1220], [1768, 1303], [1641, 1339], [1527, 1371], [1294, 1437], [1172, 1026],
];
export const DRIVEWAY_POLY: Px[] = [[352, 1240], [405, 1230], [540, 1650], [556, 1700], [490, 1716], [480, 1668]];
export const CLARKIN_POLY: Px[] = [
  [420, 1668], [913, 1532], [1408, 1389], [1957, 1230], [2150, 1176], [2150, 1366], [2009, 1407], [1460, 1566], [965, 1709], [480, 1848], [420, 1866],
];
/** Areas shown in full. Everything else is painted as a plain hedge-green "outside". */
/**
 * The whole map: one rectangle square to the school (rotated 16.1° from north), from the
 * school's north fence to just past Clarkin Rd's south footpath, and between the school's
 * west and east fences. Everything outside it is plain hedge green.
 */
export const MAP_RECT: Px[] = [[-402, -458], [1417, -983], [2103, 1394], [284, 1919]];
export const MAP_ANGLE = (-16.1 * Math.PI) / 180;

export const VISIBLE_POLYS: Px[][] = [MAP_RECT];

/** Clarkin Road centreline (OSM) and its pieces. Half width to the kerb, in px. */
export const CLARKIN_ROAD = {
  centre: [[100, 1858], [300, 1800], [541, 1730], [811, 1652], [938, 1618], [1433, 1475], [1508, 1453], [1588, 1428], [1982, 1316], [2200, 1254]] as Px[],
  halfWidth: 60,
  footpathNorth: [[100, 1764], [300, 1712], [520, 1656], [576, 1647], [1484, 1383], [1527, 1371], [2200, 1176]] as Px[],
  footpathSouth: [[100, 1946], [300, 1888], [990, 1689], [1106, 1652], [1171, 1626], [1457, 1545], [2200, 1335]] as Px[],
};

/** Ground surfaces, painted in this order (later wins). */
export const FIELD_POLY: Px[] = [
  [-300, -430], [150, -560], [700, -770], [1390, -950], [1440, -560], [1585, -40], [1600, 70], [1440, 150], [1080, 195], [250, 200], [160, 226], [-140, 296], [-230, 150],
];
/** Lush lawn strip on the west of the field and the north-west corner (painted greener). */
export const LAWN_POLYS: Px[][] = [
  [[-406, -463], [-150, -540], [-60, -420], [-240, -360], [-260, 300], [-330, 300]],
];

/** Asphalt yards (dark), site px. */
export const ASPHALT_POLYS: Px[][] = [
  // central courtyard round the shade sail and down to the south-west yard
  [[600, 612], [1112, 610], [1110, 650], [1074, 660], [1021, 691], [1011, 746], [1014, 792], [1020, 820], [1069, 817], [1071, 859], [1166, 856], [1150, 905], [1100, 905], [1133, 917], [730, 788], [700, 800], [650, 835], [600, 790], [728, 751], [582, 619]],
  // gap between the long block and the shade sail, and the SW yard
  [[650, 835], [700, 800], [730, 788], [695, 897], [614, 925], [540, 975], [493, 1014], [468, 1074], [430, 1110], [420, 1228], [352, 1240], [300, 1150], [270, 1000], [384, 962], [492, 925], [580, 839]],
  [[526, 1152], [692, 1030], [720, 1090], [667, 1100], [560, 1200], [420, 1228], [430, 1110], [468, 1074]],
  // south courtyard and the courtyard behind the Taekwondo wing
  [[1166, 856], [1327, 889], [1329, 824], [1401, 801], [1429, 862], [1537, 819], [1566, 884], [1679, 842], [1700, 1006], [1543, 1090], [1500, 1060], [1430, 930], [1300, 950], [1196, 940]],
  // corridor between the complex and the east block, and the pocket south of the hall
  [[1657, 684], [1704, 606], [1756, 595], [1740, 509], [1732, 458], [1640, 529], [1514, 530], [1453, 600], [1418, 644], [1453, 647], [1523, 629], [1534, 656], [1570, 643], [1587, 682], [1659, 782], [1679, 842], [1697, 896], [1760, 882]],
  // paved strip north of the complex and the hall
  [[1076, 316], [1424, 310], [1430, 186], [1470, 132], [1545, 110], [1650, 60], [1700, 120], [1627, 165], [1460, 167], [1454, 300], [1426, 350], [1091, 357]],
  // east service road along the boundary
  [[1440, -520], [1480, -520], [1640, 10], [1720, 120], [1775, 300], [1790, 420], [1740, 470], [1735, 330], [1695, 190], [1650, 80], [1600, 40]],
  // forecourt and the carpark entrance
  [[1400, 1250], [1640, 1180], [1700, 1230], [1740, 1252], [1811, 1290], [1836, 1283], [1641, 1339], [1527, 1371], [1440, 1395]],
  // front carpark (OSM)
  [[1657, 1228], [1643, 1174], [1670, 1165], [1682, 1154], [1682, 1140], [1846, 1054], [1925, 1029], [1971, 1014], [2029, 1211], [1978, 1225], [1834, 1263], [1816, 1208], [1787, 1199], [1750, 1199]],
  // driveway out to Clarkin Rd
  DRIVEWAY_POLY,
];

/** Concrete footpaths and pads (light), as polylines with a width in px. */
export const PATHS: { pts: Px[]; w: number }[] = [
  { pts: [[471, 348], [615, 345], [1080, 340], [1297, 333]], w: 16 },
  { pts: [[607, 345], [607, 470], [610, 619], [716, 720], [741, 756]], w: 16 },
  { pts: [[717, 470], [716, 720]], w: 12 },
  { pts: [[615, 470], [1073, 470], [1122, 478], [1276, 479]], w: 12 },
  { pts: [[1118, 478], [1118, 625]], w: 18 },
  { pts: [[1501, 1379], [1560, 1268], [1508, 1099], [1498, 1080], [1428, 933]], w: 18 },
  { pts: [[1504, 1092], [1377, 1015]], w: 14 },
  { pts: [[1498, 1080], [1521, 1026], [1556, 971], [1577, 912], [1585, 902]], w: 14 },
  { pts: [[500, 377], [500, 500]], w: 8 },
];
export const CONCRETE_POLYS: Px[][] = [
  ...LOT_CONCRETE,
  // pad beside the tennis courts
  [[206, 330], [300, 332], [302, 562], [348, 598], [292, 612]],
  // pad east of the north-west block's wing
  [[427, 345], [472, 345], [472, 425], [427, 425]],
];

/** Garden beds and bare dirt (brown). */
export const GARDEN_POLYS: Px[][] = [
  [[502, 372], [589, 371], [591, 596], [504, 597]],
  [[379, 450], [503, 449], [504, 518], [380, 518]],
];
/** Inner courtyard garden with crossing paths. */
export const COURTYARD_GARDEN: Px[] = [[1126, 495], [1226, 495], [1226, 625], [1126, 625]];

/** Tennis/netball courts: one fenced block of four, from three corners. */
export const COURTS: Px[] = rect([-141, 307], [166, 231], [334, 847]);
/** Gaps in the court fence where the track goes through: [edge index, from t, to t]. Edge 0 = north, 1 = east, 2 = south, 3 = west. */
export const COURT_GATES: (readonly [number, number, number])[] = [[0, 0.3, 0.62], [2, 0.18, 0.5]];

/** Playground bark area (OSM). */
export const PLAYGROUND_POLY: Px[] = [[-78, -141], [25, -165], [104, 169], [0, 193]];

/** Cricket wicket and the faint oval boundary line on the field. */
export const WICKET = { cx: 925, cy: -235, w: 26, h: 215, rot: -5 } as const;
export const OVAL = { cx: 965, cy: -300, rx: 400, ry: 330 } as const;

/** Trees: [x, y, canopy radius] in site px. */
const RAW_TREES: (readonly [number, number, number])[] = [
  // front lots on Clarkin Rd
  [392, 1660, 45], [986, 1509, 41], [675, 1585, 41], [562, 1371, 24], [938, 1178, 35],
  // north boundary belt
  [190, -650, 42], [275, -672, 44], [372, -688, 46], [462, -702, 44], [550, -726, 46], [628, -750, 42], [712, -770, 44],
  [800, -808, 42], [878, -834, 40], [952, -858, 40], [1075, -898, 44], [1150, -922, 40], [1250, -940, 40], [1335, -958, 38],
  // north-west corner
  [-150, -470, 40], [-75, -505, 36], [5, -548, 34], [90, -566, 32], [-262, -440, 34], [-200, -380, 22],
  // field edges
  [-50, 212, 25], [1578, 108, 30],
  // south edge of the field, behind the hall
  [1120, 222, 40], [1198, 206, 42], [1276, 218, 40], [1350, 206, 38],
  // the big tree group between the north and middle blocks
  [680, 428, 40], [760, 424, 40], [840, 422, 42], [920, 424, 40], [1000, 424, 40], [1066, 430, 30],
  [722, 466, 26], [802, 462, 28], [882, 466, 26], [962, 462, 28], [1040, 466, 24],
  // around the shade sail
  [480, 642, 20], [598, 728, 40], [832, 722, 38], [692, 682, 20],
  // between classroom blocks
  [400, 796, 22], [540, 975, 26], [690, 972, 22], [822, 980, 30], [880, 1050, 40], [950, 1070, 36], [275, 1160, 32],
  // front lawn tree belt
  [1248, 1012, 46], [1185, 1055, 38], [1252, 1062, 34], [1300, 1020, 38], [1330, 1085, 40], [1310, 1150, 36],
  [1352, 1185, 34], [1362, 1252, 34], [1392, 1312, 28],
  [1465, 1130, 15], [1470, 1182, 22], [1565, 1185, 28],
  // east boundary
  [1800, 300, 30], [1812, 400, 30], [1832, 480, 26], [1900, 760, 30], [1930, 880, 26],
];

/** Trees, each pulled in so its whole canopy sits inside the map rectangle. */
export const TREES: (readonly [number, number, number])[] = RAW_TREES.map(([x, y, r]) => {
  let px = x, py = y;
  for (let i = 0; i < 4; i++) {
    const a = MAP_RECT[i], b = MAP_RECT[(i + 1) % 4];
    const ex = b[0] - a[0], ey = b[1] - a[1], l = Math.hypot(ex, ey);
    // inward normal (the rectangle is listed clockwise on screen, y down)
    const nx = -ey / l, ny = ex / l;
    const d = (px - a[0]) * nx + (py - a[1]) * ny;
    const need = r * 0.95;
    if (d < need) { px += nx * (need - d); py += ny * (need - d); }
  }
  return [Math.round(px), Math.round(py), r] as const;
});

/** Carpark bays (OSM parking spaces). */
export const BAYS: Px[][] = [
  [[1878,1251],[1871,1229],[1913,1218],[1920,1240]], [[1871,1229],[1865,1208],[1907,1197],[1913,1218]],
  [[1907,1197],[1901,1175],[1859,1187],[1865,1208]], [[1901,1175],[1895,1154],[1854,1166],[1859,1187]],
  [[1895,1154],[1889,1133],[1849,1144],[1854,1166]], [[1889,1133],[1883,1112],[1843,1123],[1849,1144]],
  [[1843,1123],[1803,1134],[1809,1156],[1849,1144]], [[1849,1144],[1854,1166],[1814,1177],[1809,1156]],
  [[1854,1166],[1859,1187],[1820,1199],[1814,1177]], [[1859,1187],[1865,1208],[1828,1220],[1820,1199]],
  [[1865,1208],[1871,1229],[1834,1240],[1828,1220]], [[1871,1229],[1878,1251],[1840,1261],[1834,1240]],
  [[1978,1225],[1971,1201],[2022,1185],[2029,1211]], [[1971,1201],[1967,1180],[2016,1165],[2022,1185]],
  [[1967,1180],[1961,1158],[2009,1143],[2016,1165]], [[1961,1158],[1955,1136],[2003,1122],[2009,1143]],
  [[1955,1136],[1949,1115],[1997,1101],[2003,1122]], [[1949,1115],[1944,1094],[1991,1080],[1997,1101]],
  [[1944,1094],[1938,1073],[1985,1059],[1991,1080]], [[1938,1073],[1931,1052],[1978,1036],[1985,1059]],
  [[1931,1052],[1925,1029],[1971,1014],[1978,1036]], [[1686,1185],[1646,1201],[1654,1225],[1696,1212]],
];

/** Parked cars: [bay index, colour]. Solid. */
export const PARKED_CARS: (readonly [number, number])[] = [
  [0, 0xd8d8d8], [2, 0x3d5a80], [5, 0xb03a2e], [7, 0xeeeeee], [10, 0x2e2e2e],
  [12, 0x7aa95c], [13, 0xe9c46a], [16, 0x8d99ae], [18, 0xf4f1ea], [20, 0x5b6b7a],
];

/**
 * Closed track control points in driving order: [x, y, width m, flags].
 * Flags: 'd' = rally dirt on the field.
 */
export const TRACK_POINTS: (readonly [number, number, number, string?])[] = [
  // front forecourt (start/finish) and up past the Taekwondo wing
  [1585, 1350, 8], [1572, 1280, 7], [1532, 1222, 6], [1508, 1158, 6], [1494, 1088, 6], [1462, 1005, 6],
  // south courtyard, then west through the gap beside the long block
  [1400, 960, 6], [1300, 952, 6], [1222, 978, 5], [1182, 966, 5], [1163, 927, 5], [1140, 894, 4.4], [1077, 877, 3.8], [1040, 860, 4.6],
  // round the shade sail and north-west up the diagonal path
  [960, 820, 6], [886, 793, 6], [806, 775, 6], [760, 700, 6], [694, 634, 6], [622, 590, 5.5],
  // up the west path, then east along the north path
  [606, 500, 5.5], [610, 420, 5.5], [640, 368, 5.5], [760, 364, 5.5], [960, 368, 5.5], [1050, 358, 4.4], [1083, 342, 3.8], [1118, 325, 4.6], [1297, 321, 6],
  // under the trees past the hall, out onto the field
  [1395, 300, 5.5], [1392, 205, 5.5], [1442, 128, 6], [1542, 83, 7],
  [1560, 0, 10, 'd'], [1470, -150, 10, 'd'], [1410, -340, 10, 'd'], [1300, -500, 10, 'd'], [1140, -540, 10, 'd'],
  [1040, -420, 10, 'd'], [1015, -240, 10, 'd'], [975, -80, 10, 'd'], [900, -55, 10, 'd'], [845, -150, 10, 'd'],
  [830, -320, 10, 'd'], [760, -450, 10, 'd'], [560, -470, 10, 'd'], [330, -405, 10, 'd'], [120, -340, 10, 'd'],
  [-90, -290, 10, 'd'], [-195, -160, 10, 'd'], [-175, 20, 9, 'd'],
  // past the playground and through the court gates
  [-100, 135, 7], [-22, 190, 5], [10, 260, 7], [40, 340, 9], [125, 470, 10], [95, 620, 10], [175, 760, 10], [170, 880, 8],
  // south-west yard and down the driveway
  [240, 980, 7], [310, 1080, 6.5], [370, 1170, 6], [386, 1262, 5.5], [430, 1400, 5.5], [476, 1550, 5.5], [506, 1648, 6],
  // east along Clarkin Rd and back in through the gate
  [590, 1690, 8], [760, 1632, 9], [1000, 1565, 9], [1250, 1495, 9], [1450, 1440, 9], [1545, 1420, 8],
];

/** Start/finish line position (site px). */
export const START_LINE: Px = [1580, 1318];
