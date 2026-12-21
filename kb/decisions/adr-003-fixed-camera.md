---
type: Decision Record
title: ADR-003 Fixed top-down camera
description: The camera keeps north-up and does not rotate with the kart.
tags: [adr, camera]
generated: { by: "claude-code/claude-opus-5-5", at: "2026-12-21T02:00:00Z" }
---

**Decision.** North-up camera, tilted for a 3D read, following the kart with look-ahead. Controls rotate the kart.

**Why.** Genre-true, makes the map learnable (the school always looks the way it does from above), and avoids motion sickness from a spinning world.
