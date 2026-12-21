---
type: Guideline
title: Audience and privacy
description: Players are intermediate-school kids (about 11-13); rules that follow from that.
tags: [privacy, kids, audience]
status: stable
generated: { by: "claude-code/claude-opus-5-5", at: "2026-12-21T02:00:00Z" }
---

# Audience

Fairfield Intermediate covers Years 7-8, so most players are 11-13. They play on school-style Chromebooks and share results through family messaging apps.

# Rules

* **No accounts, no servers, no tracking.** Everything (nickname, best times, ghosts, settings) lives in `localStorage` on the device. No analytics.
* **Nickname only.** The game asks for a short nickname (12 characters max) to print on the share card. The UI suggests not using a full name.
* **No real people in the game.** Drivers are generic helmeted characters; no student or staff names or likenesses.
* **No external requests at runtime** apart from loading the game itself. Fonts and assets are bundled.
* **Sharing is user-initiated** and goes through the device share sheet or a link the child taps; the game never sends anything by itself.
* Times are self-reported and easy to fake; that is acceptable for a friendly game and noted in [Open questions](open-questions.md).
