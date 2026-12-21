---
type: Decision Record
title: ADR-006 OpenStreetMap outlines, school rectangle only, marked track
description: Buildings come from OpenStreetMap; only the school rectangle and its road frontage are modelled; the lap is marked with chalk lines and cones rather than paved.
tags: [adr, site, art, track]
generated: { by: "claude-code/claude-opus-5-5", at: "2026-12-21T09:00:00Z" }
---

**Context.** The owner asked for buildings "as accurate as possible", nothing outside the (rectangular) school grounds, real footpaths, a lap over the courts, past the playground and out the driveway onto Clarkin Rd, and no racetrack tarmac.

**Decision.**
1. Building footprints, the school boundary and parking bays are **OpenStreetMap** data (ODbL), credited in the README and the How to play screen. Everything OSM lacks is traced by hand from the registered satellite mosaic (kept local, see ADR-002).
2. Only the school rectangle, the driveway and the Clarkin Rd strip in front are modelled. Everything else is a plain hedge green, so the school's shape reads at a glance. *Amended 2026-12-21:* the owner asked for the visible map to be a perfect rectangle. It is now one rectangle square to the school, from the north fence to past Clarkin Rd, between the school's west and east fences (`MAP_RECT`); everything inside it is shown, with invisible walls along its edges.
3. The lap is **marked, not paved**: a faint tint, dashed chalk edge lines and orange knock-over cones on the real surfaces; a worn dirt band only on the field.
4. The game opens on a zoomed-out view of the whole school so players learn the layout, then swoops down to the kart at race start.

**Consequences.** Real gaps between buildings are narrow (3.8-5 m), so the asphalt top speed drops from 27 to 25 m/s and paths and turf are nearly as fast as asphalt. The kart shows as a silhouette when walls or trees hide it. A reference image of the Clarkin Rd frontage is still to come from the owner and may refine the road strip.
