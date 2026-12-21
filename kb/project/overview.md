---
type: Project Brief
title: Project overview
description: What School Kart is, who it is for and what "done" means for v1.
tags: [brief, scope]
status: stable
generated: { by: "claude-code/claude-opus-5-5", at: "2026-12-21T02:00:00Z" }
verified: { by: "human:project-owner", at: "2026-12-21T01:30:00Z" }
---

# Summary

School Kart is a free, open-source, browser-based top-down racing game in the style of the classic micro-scale racers. The track weaves through the buildings of [Fairfield Intermediate School](../site/fairfield-intermediate.md) in Hamilton, New Zealand. A parent is building it for their daughter and her friends.

# Confirmed requirements (from the project owner, 2026-12-21)

* Open source, published on GitHub Pages from `DavidJCrawford/school-kart`.
* Top-down view that still looks modern and 3D. three.js is the suggested engine.
* The track weaves through the school buildings, starts and finishes in the front carpark, and has a rally-style dirt section on the field. See [Track route](../site/track-route.md).
* Each attempt is timed. A results screen shows the time and offers **Share**, which makes a picture and sends it over email, WhatsApp or Messenger Kids. That is how the kids compare best times.
* Must run well on an [Acer Chromebook 311](../platform/acer-chromebook-311.md) in Chrome.
* UI: fun and colourful (kart-racer energy) with top-tier design craft. See [Design principles](../design/design-principles.md).
* Race format for v1: solo **3-lap time trial with a ghost** of your personal best.
* Branding: school name and colours, **no official logo**, plus a fan-made disclaimer.
* Controls: **keyboard and gamepad** (no touch in v1).

# Definition of done for v1

1. Playable 3-lap time trial from the carpark start line, with checkpoint-validated laps.
2. Ghost of the personal best race, saved on the device.
3. Results screen with total time, lap splits, personal-best flags and a Share flow that produces a picture.
4. Holds a smooth frame rate on the Chromebook budget (see platform note).
5. Deployed automatically to GitHub Pages on every push to `main`.

# Where the detail lives

The living specification is in `/spec` at the repository root. This knowledge base holds facts, research and decisions; the spec holds what we are building.
