/** For each track control point: free space either side (from colliders) and a suggested centre/width. Run: npx tsx scripts/clearance.ts */
import { Track } from '../src/game/track';
import { Colliders } from '../src/game/collision';
import { pxToX, pxToZ, xToPx, zToPy, M_PER_PX } from '../src/game/coords';
import { buildFences } from '../src/game/fences';
import { TRACK_POINTS } from '../src/game/site-data';

const track = new Track();
const col = new Colliders(track, buildFences(track));
const free = (x: number, z: number) => !col.blocked(x, z, 0.05);
TRACK_POINTS.forEach(([px, py, w], k) => {
  const x = pxToX(px), z = pxToZ(py);
  const n = track.nearest(x, z);
  const s = track.samples[n.i];
  const rx = -s.tz, rz = s.tx;
  const reach = (side: number) => {
    let d = 0;
    while (d < 9 && free(x + rx * side * (d + 0.1), z + rz * side * (d + 0.1))) d += 0.1;
    return d;
  };
  const L = reach(-1), R = reach(1);
  const flag = L + R < w + 0.2 ? '  <-- pinch' : Math.min(L, R) < w / 2 ? '  <-- off-centre' : '';
  const c = (R - L) / 2; // shift toward the roomier side
  const sx = xToPx(x + rx * c), sy = zToPy(z + rz * c);
  console.log(`${k} [${px},${py},${w}] L ${L.toFixed(1)} R ${R.toFixed(1)}${flag}${flag ? ` -> centre [${sx.toFixed(0)},${sy.toFixed(0)}] max w ${(L + R).toFixed(1)}` : ''}`);
});
void M_PER_PX;

// sample-level: where the authored width does not fit, the free span and its centre
console.log('\nsamples that do not fit:');
let last = -10;
track.samples.forEach((s, i) => {
  const rx = -s.tz, rz = s.tx;
  const reach = (side: number) => {
    let d = 0;
    while (d < 9 && free(s.x + rx * side * (d + 0.1), s.z + rz * side * (d + 0.1))) d += 0.1;
    return d;
  };
  const L = reach(-1), R = reach(1);
  if (Math.min(L, R) >= s.halfWidth) return;
  if (i - last > 3) console.log('--');
  last = i;
  const c = (R - L) / 2;
  console.log(`#${i} at [${xToPx(s.x).toFixed(0)},${zToPy(s.z).toFixed(0)}] hw ${s.halfWidth.toFixed(1)} L ${L.toFixed(1)} R ${R.toFixed(1)} free ${(L + R).toFixed(1)} centre [${xToPx(s.x + rx * c).toFixed(0)},${zToPy(s.z + rz * c).toFixed(0)}]`);
});
