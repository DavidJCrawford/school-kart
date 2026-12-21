# Directory Update Log

## 2026-12-22
* **Update**: Owner confirmed the iPhone works. Tablets (iPad, Galaxy Tab) get the touch controls too, with the minimap shown; test suite covers 13 devices.
* **Update**: The iPhone showed flat green (every level failed), which points at big canvases not painting there. Phones now paint the ground in 512 px tiles; the GPU check is guarded by a control readback.
* **Update**: The iPhone still showed a black ground. The ground now self-checks (blank canvas check, raw-byte upload, GPU readback) and steps down through safer levels; `?diag` panel for phone screenshots.
* **Update**: Phone fixes after the owner's iPhone test: ground textures made iPhone-safe (power of two, shader sRGB decode), page zoom locked and no auto-focus on touch devices, steering buttons left/right only. Phone test suite added (scripts/phone-test.mjs).
* **Update**: [ADR-005](decisions/adr-005-controls.md) amended: touch controls (d-pad and pedals) on touch-first phones and tablets, landscape only.

## 2026-12-21
* **Update**: Courts recoloured from saturated blue to the faded sage acrylic in the owner's photo.
* **Update**: Secret Donut! award: three full turns in one direction, inside 18 m, on the field. Award stickers now have their own icons (pizza, scooter, donut).
* **Update**: The pizza shop sign now reads DOMINO'S (owner's request; plain lettering, no logo).
* **Create**: [The east end of Clarkin Rd](site/east-end.md): a hidden area revealed when driving east, with the roundabout, shops and the pizza side quest (two awards).
* **Fix**: A forecourt corner sat about 8 m into Clarkin Rd; it now stops at the north footpath, and the road and footpaths are painted over the yards.
* **Update**: Hay bales are fully pushable heavy bodies (3x kart mass) that roll across the map; first version only let them budge.
* **Update**: Hay bales are pushable but heavy. House 237 moved about 2.4 m east: it overlapped the driveway.
* **Update**: The owner found the F1 scream too high: it is back to the original engine tone. The Tesla whine was lowered about an octave.
* **Update**: Ghost faded to 20 % with a depth pre-pass (owner found it distracting). Per-vehicle engine voices: high F1 scream with gear shifts, electronic Tesla whine, low distorted truck growl.
* **Update**: The map is a single rectangle square to the school ([ADR-006](decisions/adr-006-osm-outlines-school-only.md)). The electric car is named Tesla and the mini truck is a slammed 80s pickup ([ADR-007](decisions/adr-007-vehicles.md)); all three models rebuilt in detail.
* **Update**: Houses on the Clarkin Rd lots from the owner's close-up ([buildings](site/buildings.md)). Three vehicles ([ADR-007](decisions/adr-007-vehicles.md)), a momentum-based slide model with power slides on dirt ([physics](tech/kart-physics.md)), and a HUD restart button.
* **Update**: Rebuilt the site from OpenStreetMap outlines and a registered satellite mosaic in a new site px frame ([reference](site/reference-image.md), [buildings](site/buildings.md)). New 950 m lap over the courts, past the playground, down the driveway and along Clarkin Rd ([route](site/track-route.md)). Added [ADR-006](decisions/adr-006-osm-outlines-school-only.md). Updated the camera and rendering notes ([rendering](tech/threejs-rendering.md), [physics](tech/kart-physics.md)).
* **Update**: Added the `?overview` whole-map view for checking alignment against the [reference image](site/reference-image.md).
* **Update**: Track built and validated (638 m lap, autopilot lap ≈ 32 s). Buildings nudged for clearance as recorded in [Buildings and landmarks](site/buildings.md); `npm run check-track` reports no blocked spots.
* **Initialization**: Created the knowledge base, the site survey from the satellite reference, platform notes and ADR-001 to ADR-005.
