---
type: Track Design
title: Track route
description: The School Kart lap, sector by sector - carpark, through the school, the field, the courts and playground, out the driveway and along Clarkin Rd.
tags: [track, gameplay]
generated: { by: "claude-code/claude-opus-5-5", at: "2026-12-21T09:00:00Z" }
---

# Lap

A closed loop of about **950 m**, three laps a race. The cautious autopilot laps in about 58 s. Order agreed with the owner: carpark, then the school, then the field, then the courts, playground and driveway back to the start.

| Sector | Name | Surface | Character |
|--------|------|---------|-----------|
| S1 | **Forecourt** | Asphalt | Start on the front forecourt by the Taekwondo wing, north up the lawn edge into the south courtyard. |
| S2 | **The Squeeze** | Asphalt | West past the south side of the main block, through the 5 m gap at its corner and a 4 m slot beside the long block, round the shade sail. |
| S3 | **Footpath Run** | Concrete / lawn | North-west up the diagonal footpath and the west path, then east along the north path under the courtyard trees (a 4 m pinch between two blocks). |
| S4 | **Hall Hop** | Asphalt | North of the hall annex on the paved strip, then out onto the field. |
| S5 | **Rally Field** | Dirt | A flowing rally stage: a hairpin around the cricket wicket, back along the northern tree line and down the west side. Hay bales mark the outside of tight corners. |
| S6 | **Playground and Courts** | Bark / court | Between the cricket nets and the playground tower, through a gate into the court enclosure, slalom down the four courts and out through the south gate. |
| S7 | **Driveway Dash** | Asphalt | Across the south-west yard, down the narrow driveway between timber fences onto Clarkin Rd. |
| S8 | **Clarkin Rd** | Road | East along the north (eastbound) lane, then a hard left back through the front gate to the line. |

# Why it goes where it goes

* The east service road past the hall is blocked by a shipping container (about 1.6 m clearance), so the lap crosses north of the hall annex instead.
* Narrow gaps are real: the widths were measured between OpenStreetMap building outlines and checked against the satellite with `?overview&zoom=x,y,size`.
* A shade-sail pole and one tree that stood on the line were left out or moved slightly; every other tree is where the satellite shows it.

Control points (site px) are in `src/game/site-data.ts` as `TRACK_POINTS`.
