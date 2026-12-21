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
* Nothing outside the school rectangle is built; houses, the dental clinic and the satellite unit are not shown.

[^osm]: © OpenStreetMap contributors, available under the Open Database Licence.
