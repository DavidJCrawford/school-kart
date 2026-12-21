---
type: Technical Note
title: Arcade kart physics
description: The handling model, the three vehicles' stat multipliers, dirt slides and the tuning constants.
tags: [physics, gameplay, tuning]
generated: { by: "claude-code/claude-opus-5-5", at: "2026-12-21T02:00:00Z" }
---

# Model

A 2D (XZ) arcade model stepped at a fixed **120 Hz**:

1. Split velocity into forward and sideways parts relative to the kart's heading.
2. Throttle adds forward acceleration up to the surface's top speed; brake decelerates and then reverses slowly.
3. Rolling drag and air drag reduce forward speed.
4. Steering turns the heading; the rate scales with speed (no turning on the spot) and reverses when reversing.
5. **Momentum stays in the world frame.** After turning, the velocity is measured again against the new heading, so a turn creates sideways speed. **Grip** removes that sideways speed exponentially, turning it back into forward speed and losing 12 % of what it removes. Low grip = a long, real slide. (Until 2026-12-21 the velocity was rebuilt along the new heading every tick, so nothing ever slid and grip had no effect.)
6. Holding a drift through a corner charges a **mini-turbo** (blue at 0.7 s, orange at 1.4 s); releasing drift gives a short boost.
7. Collision: the kart is a circle (r = 1.1 m) against wall segments (buildings, fences), oriented boxes (cars, props) and circles (trees, poles). Hay bales are separate pushable discs (`bales.ts`) with 3x the kart's mass: contacts are separated in inverse proportion to mass and resolved as an impulse with restitution 0.1, so the kart loses about 80 % of its closing speed and the bale takes about 27 %. Free bales slow at 3 m/s² and bounce off walls at 30 %. It is pushed out, the into-wall speed is reflected at 30 %, and slide speed is damped.

# Dirt slides

On dirt, steering is 30 % quicker. Steering hard (over 55 % lock) above 9 m/s caps grip at 2.4 (a **power slide**, about 45° at full lock). Holding drift sets grip to 2.2 (about 60°) and charges the mini-turbo 30 % faster. Measured at 20 m/s, full lock for 1 s: asphalt slides 8°, asphalt drift 36°, dirt 45°, dirt drift 61°.

# Vehicles

Stats are 1-5; 4 is neutral. Each point changes top speed by 3.5 %, acceleration by 10 % and grip by 10 %. The Mini Truck is also 12 % faster on grass, turf and dirt.

| Vehicle | Speed | Accel | Grip |
|---------|-------|-------|------|
| F1 Racer | 5 | 3 | 4 |
| Tesla | 3 | 5 | 4 |
| Mini Truck | 4 | 4 | 3 |

With the cautious autopilot all three lap within about a second of each other (59-60 s).

# Surfaces

| Surface | Top speed | Accel | Grip | Notes |
|---------|-----------|-------|------|-------|
| Asphalt | 25 m/s | 16 | 15 | Yards, carpark, courts, road |
| Paving | 24 m/s | 15.5 | 13 | Concrete footpaths and pads |
| Turf | 21 m/s | 13 | 9 | Grass inside the marked lap |
| Dirt | 23 m/s | 14 | 4.5 | Dust trail; slidey |
| Grass | 12 m/s | 8 | 6 | Off the lap: slows you right down |

Hitting a cone knocks it flying and multiplies speed by 0.94 per cone.

Exact numbers live in `src/game/physics.ts` and are tuned by play-testing.
