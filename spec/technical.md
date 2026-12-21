# Technical

## Stack
Vite + TypeScript + three.js, plain DOM/CSS UI, Web Audio. No runtime network calls. See ADR-001.

## Modules (`src/`)
| Path | Responsibility |
|------|----------------|
| `main.ts` | Boot, app state machine (title/garage/countdown/race/pause/results), main loop |
| `game/site-data.ts` | All authored site data in image px: buildings, track points, trees, props, zones |
| `game/coords.ts` | px ↔ world conversion |
| `game/track.ts` | Spline, samples, surface lookup, progress, checkpoints |
| `game/physics.ts` | Kart state and fixed-step update |
| `game/collision.ts` | Circle vs OBB/circle resolution |
| `game/world.ts` | Builds the three.js scene (ground, buildings from outlines, fences, trees, props) |
| `game/east-data.ts` | The east end's traced geometry (in image px of the owner's close-up, converted to site px), the combined world outline, and the pizza spot |
| `game/east.ts` | Builds the east end (own ground texture, buildings, trees, parked cars, pizza sign and floating pizza box), its surfaces, and the reveal animation |
| `game/bales.ts` | Pushable hay bales: heavy rolling discs with momentum exchange, bale-bale and wall bounces, cone knocking; stepped in the fixed 120 Hz sim |
| `game/fences.ts` | Fence lines, with gates cut where the lap crosses |
| `game/vehicles.ts` | The three vehicles and their 1-5 stats |
| `game/kart-model.ts` | Low-poly vehicle models (F1 racer, Tesla, mini truck) built from extruded side profiles (with wheel arches cut in), plates and boxes, merged per vehicle; picker thumbnails |
| `game/cones.ts` | Knock-over cones (instanced, simple ballistic flight) |
| `game/ground-paint.ts` | Paints the ground texture and the physics surface map from site data |
| `game/ground-paint.ts` | Paints the 2048 ground texture on a canvas |
| `game/kart-model.ts` | Low-poly kart mesh factory |
| `game/effects.ts` | Dust/smoke particles, skid marks |
| `game/race.ts` | Countdown, laps, timing, ghost recording/playback |
| `game/camera-rig.ts` | Follow camera, title overview of the whole school, race-start swoop |
| `game/input.ts` | Keyboard + gamepad + on-screen touch, unified actions |
| `scripts/phone-test.mjs` | Phone and tablet test suite (Playwright): 4 iPhones and 3 iPads in WebKit, 4 Android phones and 2 Galaxy Tabs in Chromium, landscape plus an upright check; checks first-run flow, no auto-focus, layout fits without overlaps, ground not black, real multi-touch driving, no zoom on double taps, pause |
| `ui/touch.ts` | Touch-device detection, the d-pad/pedal overlay (pointer events, multi-touch), rotate prompt, full screen + landscape lock |
| `game/audio.ts` | Synth sounds; one engine voice per vehicle (`setVehicle`) |
| `game/quality.ts` | Adaptive resolution |
| `ui/*.ts`, `ui/*.css` | Screens, HUD, minimap, tokens |
| `share/share-card.ts`, `share/share.ts` | Card rendering and share targets |
| `storage.ts` | Versioned localStorage |

## Loop
`requestAnimationFrame` → accumulate real time → run N fixed 1/120 s physics ticks (cap 8 per frame) → interpolate render state → render. Timing counts ticks.

## Performance budget
See `kb/platform/acer-chromebook-311.md`. Verified with `?stats` (FPS, draw calls, triangles, pixel ratio overlay).

## Debug flags (URL)
`?debug` shows track samples, checkpoints and colliders. `?stats` shows the perf overlay. `?map` (dev only) overlays the local reference image on the ground. `?overview` shows the whole map straight down; in dev a slider (or `s`) fades the local satellite mosaic over it (`?overview=0.5` starts half-blended) and `&zoom=x,y,size` (site px) looks closely at one spot.

## Deploy
GitHub Actions → Pages on push to `main`. `base: '/school-kart/'`.

## Phone GPU note: tiled, self-checking ground
An iPhone drew the whole painted ground black, then (with the first self-check) fell back to flat green at every level. Big canvases (the ground was 2048 x 2324 px) evidently paint nothing there, while small ones are fine. So (`game/ground-safe.ts`):
1. **Tiled painting on touch devices.** The ground is painted in 512 px tiles on one small reused canvas, and the pixels are joined as raw bytes. No large canvas ever exists. It matches the single-canvas picture (mean difference 0.04/255). The Chromebook keeps the single canvas, so its picture is unchanged.
2. **Raw bytes to the GPU.** Pixels go up as a power-of-two `DataTexture`, with the sRGB decode in the shader.
3. **Checks, stepping down a level on failure:**
   * a blank paint retries as tiles without the blur filter;
   * a startup GPU readback of the track must not be black, but only if a red control plane reads back red, so a broken readback cannot force a fallback;
   * the levels are: 0 full; 1 tiles without blur; 2 tiles at 1024 px with a plain basic material; 3 a flat lawn colour.

The east end uses the same level. `?diag` shows the GPU, the browser and what the checks did. Test switches: `?ground=N`; `?breakground=paint|gpu|bigcanvas` (bigcanvas imitates the iPhone: canvases over 1 Mpx paint nothing).
