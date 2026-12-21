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
| `game/world.ts` | Builds the three.js scene (ground, track, buildings, trees, houses, props) |
| `game/ground-paint.ts` | Paints the 2048 ground texture on a canvas |
| `game/kart-model.ts` | Low-poly kart mesh factory |
| `game/effects.ts` | Dust/smoke particles, skid marks |
| `game/race.ts` | Countdown, laps, timing, ghost recording/playback |
| `game/camera-rig.ts` | Follow camera and title flyover |
| `game/input.ts` | Keyboard + gamepad, unified actions |
| `game/audio.ts` | Synth sounds |
| `game/quality.ts` | Adaptive resolution |
| `ui/*.ts`, `ui/*.css` | Screens, HUD, minimap, tokens |
| `share/share-card.ts`, `share/share.ts` | Card rendering and share targets |
| `storage.ts` | Versioned localStorage |

## Loop
`requestAnimationFrame` → accumulate real time → run N fixed 1/120 s physics ticks (cap 8 per frame) → interpolate render state → render. Timing counts ticks.

## Performance budget
See `kb/platform/acer-chromebook-311.md`. Verified with `?stats` (FPS, draw calls, triangles, pixel ratio overlay).

## Debug flags (URL)
`?debug` shows track samples, checkpoints and colliders. `?stats` shows the perf overlay. `?map` (dev only) overlays the local reference image on the ground. `?overview` shows the whole map straight down, framed exactly like the 1920x1080 reference image; in dev a slider (or `s`) fades the local satellite reference over it (`?overview=0.5` starts half-blended).

## Deploy
GitHub Actions → Pages on push to `main`. `base: '/school-kart/'`.
