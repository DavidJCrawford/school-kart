/** Reports where the track runs too close to solid things. Run: npm run check-track */
import { Track } from '../src/game/track';
import { Colliders } from '../src/game/collision';
import { xToPx, zToPy } from '../src/game/coords';
import { buildFences } from '../src/game/fences';

const track = new Track();
const col = new Colliders(track, buildFences(track));
console.log(`track length ${track.length.toFixed(0)} m, ${track.count} samples`);
let worst = Infinity;
const issues: string[] = [];
const blocked: { i: number; side: number; m: number }[] = [];
track.samples.forEach((s, i) => {
  // probe both edges of the track: is the kart (r=1.1) able to sit there?
  for (const side of [-1, 1]) {
    const off = s.halfWidth - 1.1;
    const p = { x: s.x + -s.tz * off * side, z: s.z + s.tx * off * side };
    const before = { ...p };
    col.resolve(p, 1.1);
    const moved = Math.hypot(p.x - before.x, p.z - before.z);
    if (moved > 0.01) blocked.push({ i, side, m: moved });
    if (moved > 0.01) issues.push(`#${i} side ${side} blocked by ${moved.toFixed(2)} m at px (${xToPx(s.x).toFixed(0)}, ${zToPy(s.z).toFixed(0)})`);
  }
  worst = Math.min(worst, Math.abs(s.curv) > 0 ? 1 / Math.abs(s.curv) : Infinity);
});
console.log(`tightest radius ${worst.toFixed(1)} m`);
// self-overlap check: samples far apart along the track but close in space
let overlaps = 0;
for (let i = 0; i < track.count; i += 2) for (let j = i + 30; j < track.count; j += 2) {
  if (track.count - (j - i) < 30) continue;
  const a = track.samples[i], b = track.samples[j];
  const d = Math.hypot(a.x - b.x, a.z - b.z);
  if (d < a.halfWidth + b.halfWidth + 2) { overlaps++; if (overlaps < 6) console.log(`overlap #${i} ~ #${j} (${d.toFixed(1)} m) px (${xToPx(a.x).toFixed(0)},${zToPy(a.z).toFixed(0)})`); }
}
// group consecutive blocked samples into runs
const runs: string[] = [];
for (const side of [-1, 1]) {
  const b = blocked.filter(x => x.side === side);
  for (let k = 0; k < b.length;) {
    let e = k;
    while (e + 1 < b.length && b[e + 1].i - b[e].i <= 2) e++;
    const mid = track.samples[b[Math.floor((k + e) / 2)].i];
    const worstM = Math.max(...b.slice(k, e + 1).map(x => x.m));
    runs.push(`#${b[k].i}-${b[e].i} side ${side} up to ${worstM.toFixed(2)} m near px (${xToPx(mid.x).toFixed(0)}, ${zToPy(mid.z).toFixed(0)})`);
    k = e + 1;
  }
}
console.log(runs.length ? runs.join('\n') + `\n${issues.length} blocked probes in ${runs.length} runs` : 'no blocked probes');
