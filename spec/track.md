# Track

Route and site facts: `kb/site/track-route.md`, `kb/site/buildings.md`. Data: `src/game/site-data.ts` (site px, see `kb/site/reference-image.md`).

## Geometry
* Closed centripetal Catmull-Rom spline through `TRACK_POINTS` `[x, y, widthM, 'd'?]` (site px), resampled every 1 m. About 950 m a lap.
* Width is set per control point (3.8 m in the tightest gap between buildings, 10 m on the field) and eased between points.
* Points flagged `'d'` start a rally (dirt) segment on the field.
* Each sample stores position, tangent, distance, half-width, dirt flag and the surface under it.

## Look: no tarmac ribbon
The lap is marked, not paved. The ground keeps its real surface (asphalt yards, concrete paths, lawn, courts, bark, road), and the track is highlighted by:
* a faint warm tint across the racing width,
* dashed white spray-chalk lines along both edges,
* orange traffic cones along both edges (every ~6.5 m, ~3 m in tight corners, ~9 m on the field),
* on the field only: a worn dirt band with darker wheel ruts, and hay bales on the outside of tight corners.

## Surfaces
A coarse surface map (2 cells per metre) is painted from the same polygons as the ground: asphalt (yards, carpark, courts, road), paving (concrete pads and footpaths), dirt (gardens, playground bark, the rally band) and grass. Any grass or dirt within the track's width counts as **turf** (or dirt on the rally stage), so the marked lap is never slow; leaving it is.

## Checkpoints and progress
* Progress = index of the nearest sample, searched locally around the previous index (±40 samples) so overlapping parts of the track can't confuse it.
* 8 checkpoints at equal distance. A lap counts when the start line is crossed forwards with all 8 passed.

## Solid things
* Buildings: every edge of the OpenStreetMap outline is a wall segment (complexes collide on their outer outline; their roof parts do not collide).
* Fences: the school boundary (chain-link, 1.6 m), the court enclosure (3 m) and timber fences along the driveway and Clarkin Rd frontages. Gates open automatically wherever the lap crosses a fence.
* Parked cars (in their OSM bays), the container, climbing frame, tower, cricket nets, spinner, and shade-sail poles (poles that would stand on the lap are left out).
* Tree trunks within 16 m of the track: circles r = 0.8 m.
* Hay bales on the field: circles r = 0.85 m, but pushable (see `spec/gameplay.md`).
* Cones are not solid: hitting one knocks it flying (it lies where it lands until the next race) and costs 6 % of speed.
* World border: an invisible wall at the map bounds.

## Dressing
Start/finish checkered strip and light gantry on the front forecourt; carpark bay lines; four marked courts in faded sage-green acrylic (pale white tennis and yellow netball lines, matched to the owner's photo); playground bark with frame and tower; cricket wicket and oval line; trees hand-placed from the satellite; Clarkin Rd with centre and lane lines and both footpaths. Along Clarkin Rd, the residential lots in front of the school (both sides of the driveway) have generic hip-roofed houses, sheds, concrete driveways, a pool and timber lot fences, traced from the owner's close-up (`kb/site/buildings.md`). 

Clarkin Rd and its footpaths are painted on top of the school's asphalt yards, so the forecourt and driveway stop at the footpath.

## The east end (hidden)
Past the map's east edge, Clarkin Rd carries on about 300 m to the Hukanui Rd roundabout (drivable all the way round) and the Davies Corner shops. Houses line both sides, and there is a Domino's pizza shop (name in plain lettering, no logo) with a painted pickup spot in its carpark. The area is hidden until the kart comes within about 30 m of the edge. Then it fades in and its buildings rise out of the ground over about a second. It hides again at the start of each race and on the title screen. Details in `kb/site/east-end.md`.

## Map edge
The whole map is one rectangle square to the school (rotated 16.1° like the school's fences): from the north fence to just past Clarkin Rd's south footpath, between the school's west and east fences (about 205 m x 285 m; `MAP_RECT` in `site-data.ts`). Everything inside it is modelled, including the neighbouring lots and the full width of Clarkin Rd; outside is plain hedge green. Invisible walls along its edges keep the kart in, except where Clarkin Rd and its verges run on into the east end. Trees whose canopy would cross an edge are pulled in, and fences stop at the edge.

## Checking
`npm run check-track` reports places where the track's edges touch something solid. `npx tsx scripts/clearance.ts` measures the free space either side of every control point and sample, with a suggested centre.
