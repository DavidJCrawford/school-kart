---
type: Device Profile
title: Acer Chromebook 311
description: The target device for School Kart and the performance budget it implies.
tags: [platform, performance, chromebook]
generated: { by: "claude-code/claude-opus-5-5", at: "2026-12-21T02:00:00Z" }
---

# Hardware (common variants)

The "Chromebook 311" name covers several models (CB311-9H/9HT, C722/C733, CB311-11H/12H). They share the traits that matter:

* 11.6" **1366x768** display, devicePixelRatio 1. Some variants have a touchscreen.
* Low-power SoC: Intel Celeron N4000/N4020/N4500 (Intel UHD 600/605) or MediaTek MT8183/MT8186 (Mali-G72 MP3 / G52).
* **4 GB RAM** shared with the GPU; eMMC storage.
* Chrome with WebGL 2 available. Integrated GPUs are fill-rate limited, so pixel count and overdraw matter more than triangle count.

# Budget we design to

| Item | Budget |
|------|--------|
| Frame rate | 60 fps target, never below 30 |
| Render resolution | 1366x768 at pixelRatio ≤ 1, adaptive down to 0.6 if frames are slow |
| Draw calls | < 60 per frame |
| Triangles | < 150k visible |
| Textures | < 48 MB GPU memory in total; biggest single texture 2048x2048 |
| Real-time shadows | **None.** Building shadows are baked into the ground texture; karts get blob shadows. |
| Post-processing | None. Optional MSAA only when the adaptive scaler is at 1.0 |
| JS heap | < 150 MB |
| Download | < 1.5 MB gzipped first load |

# Techniques

* Merge static geometry by material; instance trees and houses.
* Ground is a flat plane with an **unlit** shader (flat ground does not need lighting): a painted 2048 base texture plus a tiling detail texture.
* Fixed simulation step (120 Hz) decoupled from rendering so slow frames do not change handling.
* An adaptive resolution controller watches a rolling frame-time average and steps the pixel ratio down/up.
* No allocation in the frame loop (re-used vectors), to avoid GC hitches.
