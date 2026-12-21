---
type: Decision Record
title: ADR-005 Keyboard and gamepad first, touch on phones
description: Keyboard and the Gamepad API on the Chromebook; an on-screen d-pad and pedals on touch-first phones and tablets (amended 2026-12-22).
tags: [adr, input]
verified: { by: "human:project-owner", at: "2026-12-21T01:30:00Z" }
generated: { by: "claude-code/claude-opus-5-5", at: "2026-12-21T02:00:00Z" }
---

**Decision.** Keyboard (arrows or WASD, Space to drift, R to reset, Esc to pause) and standard-mapping gamepads (left stick/D-pad, RT/A accelerate, LT/B brake, RB/X drift). Menus are fully navigable with both.

**Why.** Owner's choice; most Chromebook 311s have no touchscreen.

**Amendment (2026-12-22).** The owner asked for phone play without changing the Chromebook version. Touch controls are added only when the primary pointer is coarse and no fine pointer exists, so a Chromebook with a trackpad (even one with a touchscreen) keeps the keyboard layout untouched. On phones: left/right steering buttons only (left thumb; owner's follow-up the same day), Gas/Brake/Drift buttons (right thumb), landscape only with a rotate prompt. Compact menu styles apply only below 500 px tall.
