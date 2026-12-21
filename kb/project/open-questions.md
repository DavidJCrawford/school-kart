---
type: Open Questions
title: Open questions
description: Assumptions made during the build that the project owner may want to confirm or change.
tags: [questions, assumptions]
status: draft
generated: { by: "claude-code/claude-opus-5-5", at: "2026-12-21T02:00:00Z" }
---

# Open

| # | Question | Current assumption |
|---|----------|--------------------|
| Q1 | What are the school's official colours? The school site renders with JavaScript and could not be read automatically. | A bright kart-racer palette with a navy "ink" and a red primary. Swap in real colours in `src/ui/tokens.css` once known. |
| Q2 | Is the lap direction right (anticlockwise around the field)? | Anticlockwise: carpark, west along the front, through the courtyards, onto the field, back down the east side. |
| Q3 | Should the times be tamper-resistant? | No. A friendly game; share cards are trusted. |
| Q4 | Should there be a touch control mode later for tablets/phones? | Not in v1 (owner chose keyboard + gamepad). |
| Q5 | Kart and driver names? | Six generic karts with fun names; no real people. |
| Q7 | Does it hold 60 fps on the family's actual Chromebook 311? | Built to the budget (≈20k triangles, ≈50 draw calls, adaptive resolution) but only tested on a Mac so far. Try `?stats` on the Chromebook. |
| Q6 | Is the satellite site at Clarkin Road the main campus? A "Satellite Unit Pat Ave" marker appears to the north-east. | Yes; the satellite unit is outside the track. |

# Answered

* Race format, branding and controls were answered on 2026-12-21; see [Project overview](overview.md).
