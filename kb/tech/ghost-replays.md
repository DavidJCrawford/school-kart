---
type: Technical Note
title: Ghost replays
description: How personal-best ghosts are recorded, stored and played back.
tags: [ghost, storage]
generated: { by: "claude-code/claude-opus-5-5", at: "2026-12-21T02:00:00Z" }
---

* During a race the kart's x, z and heading are recorded every 4 simulation ticks (30 samples/s) into a growing Float32Array.
* Because the simulation is fixed-step, sample *n* corresponds exactly to race time n x 4/120 s, so playback interpolates between samples with no timestamps.
* When a race beats the stored best total time, the recording becomes the new ghost. Stored in `localStorage` as base64 (about 3 laps x 60 s x 30 x 3 floats ≈ 85 KB).
* Bests and ghosts are stored under a track version (`schoolkart.v2.*` since the 2026-12-21 site rebuild) so a physics or track change invalidates them; the profile stays under `schoolkart.v1.profile`.
* The ghost is drawn as a translucent kart and as a hollow dot on the minimap.
