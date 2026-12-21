---
type: Track Design
title: Track route
description: The School Kart lap, sector by sector, from the front carpark and back.
tags: [track, gameplay]
generated: { by: "claude-code/claude-opus-5-5", at: "2026-12-21T02:00:00Z" }
---

# Lap

A closed loop of **638 m**. Three laps per race. A cautious autopilot laps in about 32 s; a skilled driver using drift boosts should get under 30 s.

| Sector | Name | Surface | Character |
|--------|------|---------|-----------|
| S1 | **Carpark Dash** | Asphalt | Start/finish straight in the front carpark, heading west, then a sweeping left past the trees by the front lawn. |
| S2 | **Courtyard Climb** | Asphalt | North up the west side of the central complex, a kink past the courtyard pavilion. |
| S3 | **Classroom Corridor** | Asphalt | Tight, fast straight between the north block and the mid block. Kerbs both sides. |
| S4 | **Rally Field** | Dirt | Climb onto the field at its south-west corner, then a flowing rally stage of S-bends and a hairpin around the cricket oval, marked with hay bales. Low grip, big slides, dust. |
| S5 | **Back Lane** | Asphalt | Off the field at the south-east corner, over the top of the hall annex, then south past the octagonal hall and down the east side back to the carpark with a hairpin onto the start straight. |

Control points (image px) are in `src/game/site-data.ts` as `TRACK_POINTS`; the game fits a closed Catmull-Rom spline through them. Checkpoints are spaced along the spline to stop shortcuts. Grass off the racing line is legal but slow.
