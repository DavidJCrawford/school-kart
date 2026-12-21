---
type: Site Survey
title: Buildings and landmarks
description: Where the building outlines, footpaths, courts and other landmarks come from, and the few places we bent reality for gameplay.
tags: [site, buildings, survey]
generated: { by: "claude-code/claude-opus-5-5", at: "2026-12-21T09:00:00Z" }
sources:
  - id: osm
    resource: "OpenStreetMap, api.openstreetmap.org map call for bbox 175.2815,-37.7645,175.2860,-37.7608, fetched 2026-12-21 (ODbL)"
---

# Source of truth

All coordinates live in `src/game/site-data.ts` in **site px** (see [Reference image](reference-image.md)).

* **Building outlines, the school boundary, parking bays and the hall** are OpenStreetMap polygons[^osm], converted to site px with the fitted transform. They line up with the satellite to about a metre.
* **Footpaths, asphalt yards, concrete pads, gardens, the courts, the playground, trees and Clarkin Rd** were traced by hand from the registered satellite mosaic, because OSM does not map them (or, for the court pitches, has them about 6 m west).

# Roofs

| Footprint | Roof |
|-----------|------|
| Rectangle (4 points) | Gable or hip along the long side, as seen in the satellite |
| Other polygon | Flat roof at the eave height |
| The hall | Pyramid, white |
| Complexes (main block, east block) | The whole OSM outline as a flat base, plus gabled roof parts on top that match the satellite roof lines. Only the base outline collides. |

OSM way 5328 is a garden plot, not a building, and is painted as a garden.

# Simplifications

* Wall heights are estimates (4-7 m); roof pitches are generic.
* One guessed tree in the south passage was moved about 4 m; a shade-sail pole is left out where it would stand on the lap.
* Outside the school rectangle only the Clarkin Rd lots in front of the school are built (see below); the dental clinic, the satellite unit and other streets are not shown.

# Front lots on Clarkin Rd

The owner supplied a close-up of the houses along Clarkin Rd either side of the driveway (`reference/front-houses.webp`, git-ignored). It was registered to site px with SIFT (scale 0.690, ~572 inliers): `x = 0.6904 u + 33.4`, `y = 0.6904 v + 977.4`. Eighteen houses and sheds were traced (one, at the far west, was later dropped because it falls outside the map rectangle; see [ADR-006](../decisions/adr-006-osm-outlines-school-only.md)) from it as rectangles with hip roofs (gable for sheds) in roof colours sampled from the image, plus concrete driveways, one pool, five trees and the timber fences between lots (`HOUSES`, `FRONT_LOTS`, `LOT_CONCRETE`, `POOLS`, `LOT_FENCES` in `site-data.ts`). They are generic bungalows: no street numbers, names or signs. The same image showed that the earlier driveway outline included the hedge strip on its east side; the driveway was narrowed about 1.2 m and the track recentred on the real drive surface.

[^osm]: © OpenStreetMap contributors, available under the Open Database Licence.
