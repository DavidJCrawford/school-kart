---
type: Guideline
title: Design principles
description: The UI quality bar (impeccable.style) and how it applies to a playful kart-racer interface.
resource: https://impeccable.style/
tags: [design, ui]
generated: { by: "claude-code/claude-opus-5-5", at: "2026-12-21T02:00:00Z" }
sources:
  - id: impeccable
    resource: https://impeccable.style/slop
    title: Impeccable, design anti-patterns catalogue
---

# Mode

Impeccable frames work by mode[^impeccable]. School Kart's menus are **Experience** mode (expressive, playful) and the in-race HUD is **Operate** mode (glanceable, zero decoration).

# What we take from it

* Keep a written system: `spec/DESIGN.md` (tokens, type, components) and `spec/PRODUCT.md` (audience, purpose). Follow it; do not invent per screen.
* Clear type hierarchy, deliberate font pairing, no default system fonts.
* Avoid the catalogued anti-patterns, notably: gradient text, glow/neon accents, glassmorphism, cards in cards, identical card grids, hairline borders with big soft shadows, extreme radii, bounce/elastic easing on dialogs, grey text on colour, low contrast, text touching edges, generic copy, em-dash overuse.
* Test with a keyboard and at the real target size (1366x768).

# How playful and impeccable meet

* Colour is **saturated but structured**: a small set of OKLCH hues with fixed roles, on a confident navy ink and clean white, never beige.
* Personality comes from **type and shape**: a characterful heavy grotesque for display, slight sticker-style tilts, chunky buttons with an inner bevel, a checkered band only where it means "finish".
* Motion is quick and springy only for in-game moments (countdown, new record); menus use calm ease-out.

[^impeccable]: Impeccable, design guidance for AI-built interfaces.
