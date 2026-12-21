---
type: Decision Record
title: ADR-002 No satellite imagery in the game
description: The world is modelled and painted procedurally; the satellite screenshot is only a local reference.
tags: [adr, legal, art]
generated: { by: "claude-code/claude-opus-5-5", at: "2026-12-21T02:00:00Z" }
---

**Decision.** The satellite screenshot is used only as a local measuring reference (git-ignored). The game's ground is painted procedurally from vector data.

**Why.** Map imagery is copyrighted and its terms forbid redistribution; this repo is public. A painted, stylised world also looks better at toy scale and compresses to almost nothing.
