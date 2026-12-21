# Track

Route and site facts: `kb/site/track-route.md`, `kb/site/buildings.md`. Data: `src/game/site-data.ts`.

## Geometry
* Closed centripetal Catmull-Rom spline through `TRACK_POINTS` (image px → metres at 0.22 m/px), resampled every 1 m.
* Width: asphalt 10 m, dirt 12 m. Red/white kerbs (0.8 m) on asphalt on the inside of corners sharper than a threshold.
* Each sample stores position, tangent, distance, width and surface.

## Surfaces
Lookup order for a point: track ribbon (nearest sample within half-width → its surface) → carpark polygon (asphalt) → grass.

## Checkpoints and progress
* Progress = index of the nearest sample, searched locally around the previous index (±40 samples) so overlapping parts of the track can't confuse it.
* 8 checkpoints at equal distance. A lap counts when the start line is crossed forwards with all 8 passed.

## Solid things
* Buildings: oriented boxes and octagon (as a box for collision, inscribed).
* Trees within 14 m of the track centreline: circles r = 1.0 m (trunk).
* Hay bales on the rally stage outer edges: circles r = 0.9 m, placed every 6 m around the sharpest corners.
* World border: an invisible wall at the map bounds.

## Dressing
Start/finish checkered strip and light gantry; painted carpark bays; netball/tennis court markings; cricket wicket; low-poly trees; houses around the school; Clarkin Road with centre line; cones at the carpark hairpin; a few parked cars in the carpark (outside the racing line).
