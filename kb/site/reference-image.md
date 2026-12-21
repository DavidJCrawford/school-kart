---
type: Reference
title: Reference image and map coordinates
description: How the satellite reference image maps to game-world metres, and how it may (and may not) be used.
tags: [site, coordinates, imagery]
generated: { by: "claude-code/claude-opus-5-5", at: "2026-12-21T02:00:00Z" }
sources:
  - id: owner-screenshot
    resource: "Google Maps satellite screenshot supplied by the project owner, 1920x1080, 2026-12-21"
---

# The image

The owner supplied a 1920x1080 Google Maps satellite screenshot of the campus[^owner-screenshot]. A copy is kept locally at `reference/satellite-reference.webp`, which is **git-ignored**: the imagery is copyright Google/Airbus/Maxar and must not be published in this repo (see [ADR-002](../decisions/adr-002-no-satellite-imagery.md)).

# Scale

* The map's scale bar shows 20 m at roughly 90 px, so **1 px ≈ 0.22 m**.
* Sanity check: the hard-court block measures about 175 x 260 px, or 38 x 57 m, which matches two tennis courts side by side.
* The whole image covers about 422 x 238 m.

# World coordinates

* Game units are metres. The world is a flat XZ plane, Y is up.
* `worldX = (px - 1000) * 0.22`, `worldZ = (py - 500) * 0.22`. North in the image is -Z in the world.
* All site data is authored in **image pixels** in `src/game/site-data.ts` and converted at load time, so the reference image can be laid under a debug view (`?map` or `?overview` in development, using the local copy) to check alignment.

[^owner-screenshot]: Satellite screenshot supplied by the project owner.
