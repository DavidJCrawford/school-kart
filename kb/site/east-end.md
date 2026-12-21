---
type: Site Survey
title: The east end of Clarkin Rd
description: The hidden area east of the school (Clarkin Rd to the Hukanui Rd roundabout and the Davies Corner shops), how it was traced and how the pizza side quest uses it.
tags: [site, survey, side-quest]
generated: { by: "claude-code/claude-opus-5-5", at: "2026-12-21T12:00:00Z" }
sources:
  - id: east-closeup
    resource: "Owner-supplied Google Maps satellite close-up of Clarkin Rd east of the school (reference/east-clarkin.webp, git-ignored), 2026-12-21"
  - id: shops-closeup
    resource: "Owner-supplied close-up of the Davies Corner shops (reference/davies-corner.webp, git-ignored), 2026-12-21"
---

# What it is

A second map area joined to the school map's east edge, along Clarkin Rd. It runs about 300 m east to the Hukanui Rd roundabout and the Davies Corner shops, where there is a pizza shop. It is not part of the lap. It stays hidden until the player drives out towards it; then it fades in and its buildings rise out of the ground.

# How it was traced

The owner's close-up was registered to site px with SIFT and RANSAC: 368 inliers, scale 1.603 site px per image px, no rotation.

`site x = 1.60324 u + 1470.4`, `site y = 1.60324 v - 396.3`

Features were traced in image px and converted in code (`img()` in `src/game/east-data.ts`):

* Clarkin Rd's centreline, continuing the school map's road;
* the roundabout: island radius about 11 m, outer edge about 18.6 m;
* stubs of Hukanui Rd, Snell Dr, Douglas Cres and Kenney Cres up to the map edge;
* the shops as one flat-roofed block, plus the front, back and childcare carparks;
* 33 generic hip-roofed houses with roof colours sampled from the image;
* 20 trees.

The area is a rectangle in the school map's rotated frame (u 1634-4560, v 700-1922), so the two together form one outline with invisible walls.

# Rules kept

* No logos. At the owner's request (2026-12-21) the pizza shop's sign says "DOMINO'S" in plain white lettering on red, next to a drawn pizza slice. The name is used the way "Tesla" is (ADR-007); the brand's logo and artwork are not. Houses have no numbers.
* The reference images stay out of git (ADR-002).
* Performance: the east end is its own ground texture (2048 x 855) and adds about 8 draw calls, and only once revealed. Surfaces are computed from the road geometry rather than a bitmap.

# Pizza side quest

Drive to the painted pizza spot in front of the shop (within 4.5 m): **Pizza!** award, and a pizza box rides on the vehicle's roof. Bring it back inside the school grounds (`SCHOOL_POLY`): **Pizza Delivery!** award. Awards are kept forever on the device, shown as stickers on the title screen and on the results of the race they were earned in. Everything resets at the start of each race.
