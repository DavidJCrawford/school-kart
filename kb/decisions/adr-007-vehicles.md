---
type: Decision Record
title: ADR-007 Three vehicles with small stat differences
description: Players pick an F1-style racer, a generic electric car or a mini truck before every race; stats differ slightly so no choice is a trap.
tags: [adr, gameplay, vehicles]
generated: { by: "claude-code/claude-opus-5-5", at: "2026-12-21T10:30:00Z" }
---

**Context.** The owner asked for a choice of three cars at the start of each race (an F1-style racecar, a Tesla and a mini truck) with three key stats that differ slightly.

**Decision.**
1. Three vehicles: **F1 Racer**, **Electric** and **Mini Truck**. The electric car is a generic sleek fastback with no badge, grille or brand name (no logos, ADR-002 spirit); it reads as "the electric one" through instant acceleration.
2. Three stats on a 1-5 scale: **Top speed, Acceleration, Grip**, shown as pips. Multipliers are small (3.5 % / 10 % / 10 % per point) so lap times stay within about a second; the truck's off-road bonus balances its lower grip.
3. The pick happens on a "Pick your ride" screen before every race (last choice preselected, so it costs one key press). Colour is picked there too; the garage keeps the nickname and toggles.
4. The ghost replays in the vehicle the best race was driven in.

**Consequences.** Saved bests from the previous physics stay valid (the track version did not change), but the momentum-based slide model makes cornering slightly different; old ghosts may be a little faster or slower than a new run in the same line.
