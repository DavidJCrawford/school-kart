---
type: Technical Note
title: Arcade kart physics
description: The handling model used for karts and its tuning constants.
tags: [physics, gameplay, tuning]
generated: { by: "claude-code/claude-opus-5-5", at: "2026-12-21T02:00:00Z" }
---

# Model

A 2D (XZ) arcade model stepped at a fixed **120 Hz**:

1. Split velocity into forward and sideways parts relative to the kart's heading.
2. Throttle adds forward acceleration up to the surface's top speed; brake decelerates and then reverses slowly.
3. Rolling drag and air drag reduce forward speed.
4. **Grip** removes sideways speed exponentially; asphalt grips hard, dirt less, and holding **drift** lowers grip further so the kart slides.
5. Steering rate scales with speed (no turning on the spot) and reverses when reversing.
6. Holding a drift through a corner charges a **mini-turbo** (blue at 0.7 s, orange at 1.4 s); releasing drift gives a short boost.
7. Collision: the kart is a circle (r = 1.1 m) against wall segments (buildings, fences), oriented boxes (cars, props) and circles (trees, poles, hay bales). It is pushed out, the into-wall speed is reflected at 30 %, and slide speed is damped.

# Surfaces

| Surface | Top speed | Accel | Grip | Notes |
|---------|-----------|-------|------|-------|
| Asphalt | 25 m/s | 16 | 11 | Yards, carpark, courts, road |
| Paving | 24 m/s | 15.5 | 10 | Concrete footpaths and pads |
| Turf | 21 m/s | 13 | 7.5 | Grass inside the marked lap |
| Dirt | 23 m/s | 14 | 4.5 | Dust trail; slidey |
| Grass | 12 m/s | 8 | 6 | Off the lap: slows you right down |

Hitting a cone knocks it flying and multiplies speed by 0.94 per cone.

Exact numbers live in `src/game/physics.ts` and are tuned by play-testing.
