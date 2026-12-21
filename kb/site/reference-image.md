---
type: Reference
title: Reference imagery and map coordinates
description: The site px coordinate system, how the owner's satellite screenshots and OpenStreetMap were registered to it, and how imagery may (and may not) be used.
tags: [site, coordinates, imagery]
generated: { by: "claude-code/claude-opus-5-5", at: "2026-12-21T09:00:00Z" }
sources:
  - id: owner-screenshots
    resource: "Google Maps satellite screenshots and OSM cycle-map screenshots supplied by the project owner, 2026-12-21"
  - id: osm
    resource: "OpenStreetMap data, ODbL"
---

# The images

The owner supplied satellite screenshots of the whole campus, a close-up of the school, the playground and the driveway, plus OSM cycle-map views[^owner-screenshots]. Copies live in `reference/`, which is **git-ignored**: the imagery is copyright Google and its providers and must not be published (see [ADR-002](../decisions/adr-002-no-satellite-imagery.md)).

# Site px

* The coordinate system is the pixels of the close-up satellite image (`reference/school-zoom.webp`), north up: **1 site px = 0.108 m** (9.25 px per metre).
* The other screenshots were registered to it with SIFT features and a RANSAC similarity fit, and stitched into `reference/site-mosaic.webp`, which covers the game frame (site px x -450..2150, y -1000..1880, about 281 x 311 m).
* OpenStreetMap nodes[^osm] are converted from a local metre grid (origin -37.7625, 175.2837) by `x = 0.108125 u - 89.634`, `z = 0.108125 v - 24.285` (metres from site px), fitted with about 1 m residual.

# World coordinates

* Game units are metres on a flat XZ plane, Y up, X east, Z south. `coords.ts` converts site px to metres (`pxToX`, `pxToZ`, `pxToWorld`).
* In development, `?overview` shows the whole map straight down with a slider that fades the local mosaic over it; `&zoom=x,y,size` (site px) looks closely at one spot. `?map` lays the mosaic on the ground in the normal view. Both need the local, git-ignored copy.

[^owner-screenshots]: Screenshots supplied by the project owner.
[^osm]: © OpenStreetMap contributors, ODbL.
