---
type: Decision Record
title: ADR-004 Share card rendered on a 2D canvas
description: The share "screenshot" is a composed PNG card, not a raw screen grab.
tags: [adr, sharing]
generated: { by: "claude-code/claude-opus-5-5", at: "2026-12-21T02:00:00Z" }
---

**Decision.** At the finish, the game renders one WebGL frame and immediately copies it into a 1080x1080 2D canvas, then draws the result (nickname, total time, laps, date, game URL) on top in the UI fonts. That PNG is what gets shared.

**Why.** A browser page cannot screenshot itself (DOM overlays are not in the WebGL canvas), and a designed card reads better in a chat than a raw screen grab. Copying right after rendering avoids `preserveDrawingBuffer`, which costs performance every frame.
