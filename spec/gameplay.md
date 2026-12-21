# Gameplay

## Flow
`Title → Garage (nickname, first visit) → Pick your ride → Countdown → Race (3 laps) → Results → (Share | Race again → Pick your ride | Garage)`

* First visit: Title → Garage → Pick your ride. Later visits: Title "Race" goes straight to Pick your ride (last choice preselected, Enter to go).
* **Pause** (Esc / Start): Resume, Restart, Quit to title. The race clock stops while paused.
* **Restart** (the Restart button under the lap counter, Backspace or Select at any time in a race): straight back to the countdown in the same vehicle. For when a lap goes badly.
* **Quit** (the Quit button under Restart): abandons the race and goes back to the title screen.

## Race rules
* 3 laps. The clock starts on "GO" and stops when lap 3 crosses the line.
* Laps are only counted if every checkpoint was passed in order (8 checkpoints per lap, evenly spaced by distance).
* Driving the wrong way shows a "Wrong way" banner after 1 s.
* **Reset** (R / Y): puts the kart back on the track centreline at the last progress point, facing forward, stopped. Costs the time it takes to get going again; no extra penalty.
* Timing is in simulation ticks (120 Hz), so it is exact and frame-rate independent. Displayed as `m:ss.mmm`.

## Countdown
A 3-light gantry over the start line. 3, 2, 1 lights + beeps at 0.8 s intervals, then GO. Holding accelerate during the countdown is allowed (no jump-start penalty in v1). Pressing accelerate in the last 0.25 s before "GO" (and holding it) gives a perfect-start boost.

## Vehicles
Picked before every race, with one of six colours. Three stats, 1-5:

| Vehicle | Top speed | Acceleration | Grip | Character |
|---------|-----------|--------------|------|-----------|
| F1 Racer | 5 | 3 | 4 | Fastest flat out, slower to get going |
| Tesla | 3 | 5 | 4 | Instant electric shove off the line and out of corners |
| Mini Truck | 4 | 4 | 3 | Slammed old-school pickup: 12 % faster than the others on grass and dirt, slides more |

Each point away from 4 changes top speed by 3.5 %, acceleration by 10 % and grip by 10 %. The differences are deliberately small: lap times are within about a second of each other.

### Models
All about 4.5-5 m long, low-poly, one merged mesh each plus four wheels, coloured in the chosen colour:
* **F1 Racer**: modern open-wheeler. Long narrow nose, swept front wing with two flaps and endplates, sidepods with dark inlets, airbox above the driver, shark fin, halo, rear wing with flap and beam wing, visible wishbones, wide rear tyres with a coloured sidewall band.
* **Tesla**: smooth electric saloon. No grille, slim swept headlights, all-glass roof and windscreen, short fastback tail with a lip spoiler, full-width tail lights, grey aero wheels. The name only: no badge or logo.
* **Mini Truck**: a slammed 1980s compact pickup (the owner's reference photo). Boxy single cab, long bed with a black tonneau cover, chrome grille and bumpers, square headlights, gold pinstripe, body sitting low over polished chrome deep-dish wheels. No maker badge.

## Pizza side quest and awards
Drive out of the map along Clarkin Rd (east) and the east end appears. Drive onto the pizza spot in front of the pizza shop for the **Pizza!** award; a pizza box then rides on your roof. Drive back into the school grounds with it for the **Pizza Delivery!** award. Each award pops up in big letters with a fanfare. Awards are kept on the device forever and shown as stickers on the title screen, and on the results screen of the race they were earned in. The race clock keeps running; the side quest costs time. Off the track the "Wrong way" banner is not shown.

### Donut! (secret)
On the field, keep turning the same way in a tight circle (inside an 18 m square, faster than 3 m/s) until the kart has turned three full times: **Donut!** award. At full lock the circle is about 5 m across and three turns take about 9 s. Turning the other way, leaving the field, slowing to a crawl or drifting wide starts the count again. It is not mentioned anywhere in the game until earned.

## Hay bales
The round bales on the outside of tight field corners can be pushed anywhere. Each is a heavy body (3x the kart's mass) and hits are a momentum exchange, so they feel heavy:
* ramming one at 20 m/s leaves the kart at about 2 m/s and sends the bale rolling about 3-5 m;
* holding the throttle against one shoves it along at a crawl (about 10 m in 4 s);
* a free bale rolls (turning across its direction of travel), slows at 3 m/s², bounces softly off walls and other bales, and knocks cones over.
Bales go back to their spots at the start of each race.

## Dirt handling
The kart keeps its momentum when it turns, and grip pulls the slide back in line, so low grip means a real slide. On the field's dirt:
* steering hard (more than about half lock) above 9 m/s swings the tail out on its own (a power slide, about 45° at full lock);
* holding drift gives an even bigger, controllable slide (about 60°) and charges the mini-turbo 30 % faster;
* steering is 30 % quicker so you can catch and hold the slide.
On asphalt the kart only twitches a few degrees unless you drift.

## Ghost
* The personal-best **race** (all three laps) is saved on the device and replayed as a faint (20 % opaque) copy of the vehicle it was driven in, drawn as one clean layer so it never distracts.
* Toggle in Garage (default on). Shown on the minimap as a hollow dot.
* Split readout: at each lap line the HUD shows the delta vs the ghost's lap split (green ahead, red behind).

## Personal bests
Stored per device: best total time, best single lap, total races finished. The results screen flags a new best race and a new best lap.

## Controls

| Action | Keyboard | Gamepad (standard) | Touch (phones and tablets) |
|--------|----------|--------------------|----------------------------|
| Accelerate | ↑ / W | RT, A | Gas button |
| Brake / reverse | ↓ / S | LT, B | Brake button |
| Steer | ← → / A D | Left stick, D-pad | ◀ ▶ buttons (slide your thumb across) |
| Drift (hold) | Space / Shift | RB, X | Drift button |
| Reset to track | R | Y | "Back on track" button |
| Pause | Esc / P | Start | ❚❚ button, or turn the phone upright |
| Restart race | Backspace (or the HUD button) | Select/Back | HUD Restart button |
| Mute | M | — |

Touch controls appear on touch-first phones and tablets (iPad, Galaxy Tab; an iPad with a trackpad keyboard counts as a keyboard device and gets the Chromebook controls), only on touch-first devices (CSS `pointer: coarse` and no fine pointer), and only during a race: two big steering buttons ◀ ▶ under the left thumb (left/right only), and Gas (big), Brake and Drift under the right thumb, all multi-touch. Page zoom is locked on touch devices (viewport `maximum-scale=1`, iOS gesture events, double taps and touch scrolling blocked outside menu panels), and menus never focus a control automatically, so the on-screen keyboard never opens by itself. The game is landscape only on phones: held upright, a "Turn your phone sideways" screen ("tablet" when the short side is 600 px or more) covers it and a running race pauses. On Android, starting a race asks for full screen and locks landscape. `?touch` / `?notouch` force it on or off for testing.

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
Synthesised with Web Audio (no files). Each vehicle has its own engine voice:
* **F1 Racer**: the original engine tone, a buzzy saw with a square an octave below (about 55-220 Hz), rising with speed.
* **Tesla**: clean electronic whine (about 110-610 Hz; sine plus a fifth and a shimmering octave, slight vibrato), rising smoothly with speed and almost silent at rest.
* **Mini Truck**: low growl (about 35-125 Hz) through soft distortion, with a lumpy wobble that quickens with revs.

Also: tyre squeal while sliding, bump thud, countdown beeps, lap chime, finish fanfare. M to mute; remembered.
