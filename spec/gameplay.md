# Gameplay

## Flow
`Title → Garage (nickname + kart) → Countdown → Race (3 laps) → Results → (Share | Race again | Garage)`

* First visit: Title → Garage. Later visits: Title shows "Race" (straight to countdown with saved kart) and "Garage".
* **Pause** (Esc / Start): Resume, Restart, Quit to title. The race clock stops while paused.
* **Quick restart** (Backspace or Select at any time in a race): straight back to the countdown.

## Race rules
* 3 laps. The clock starts on "GO" and stops when lap 3 crosses the line.
* Laps are only counted if every checkpoint was passed in order (8 checkpoints per lap, evenly spaced by distance).
* Driving the wrong way shows a "Wrong way" banner after 1 s.
* **Reset** (R / Y): puts the kart back on the track centreline at the last progress point, facing forward, stopped. Costs the time it takes to get going again; no extra penalty.
* Timing is in simulation ticks (120 Hz), so it is exact and frame-rate independent. Displayed as `m:ss.mmm`.

## Countdown
A 3-light gantry over the start line. 3, 2, 1 lights + beeps at 0.8 s intervals, then GO. Holding accelerate during the countdown is allowed (no jump-start penalty in v1). Pressing accelerate in the last 0.25 s before "GO" (and holding it) gives a perfect-start boost.

## Ghost
* The personal-best **race** (all three laps) is saved on the device and replayed as a translucent kart from the start.
* Toggle in Garage (default on). Shown on the minimap as a hollow dot.
* Split readout: at each lap line the HUD shows the delta vs the ghost's lap split (green ahead, red behind).

## Personal bests
Stored per device: best total time, best single lap, total races finished. The results screen flags a new best race and a new best lap.

## Controls

| Action | Keyboard | Gamepad (standard) |
|--------|----------|--------------------|
| Accelerate | ↑ / W | RT, A |
| Brake / reverse | ↓ / S | LT, B |
| Steer | ← → / A D | Left stick, D-pad |
| Drift (hold) | Space / Shift | RB, X |
| Reset to track | R | Y |
| Pause | Esc / P | Start |
| Quick restart | Backspace | Select/Back |
| Mute | M | — |

Menus: arrows/Tab to move, Enter/Space to choose, Esc to go back. Gamepad: D-pad/stick to move, A to choose, B to go back.

## Handling
Arcade model; see `kb/tech/kart-physics.md`. Key feel targets:
* 0-100% top speed in about 2 s on asphalt.
* Cones are not solid: hitting one sends it flying and costs a little speed (6 % per cone).
* Releasing drift after charging gives a mini-turbo (blue 0.7 s → +25% for 0.6 s; orange 1.4 s → +35% for 1.0 s).
* Walls bounce you off gently; you lose speed, not control.
* Grass is legal but about half speed, so corner cutting rarely pays.
* Dirt is slidey and fast; drifting there feels like a rally car.

## Karts
Six karts, cosmetic only (identical handling): Rocket (red), Sunny (yellow), Splash (blue), Pickle (green), Tangerine (orange), Bubblegum (pink). Each has a body colour, a contrasting helmet and a number.

## Audio
Synthesised with Web Audio (no files): engine tone following speed, tyre squeal while sliding, bump thud, countdown beeps, lap chime, finish fanfare. M to mute; remembered.
