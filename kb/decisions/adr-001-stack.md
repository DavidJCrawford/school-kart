---
type: Decision Record
title: ADR-001 Vite + TypeScript + three.js
description: Use Vite, TypeScript and three.js with no UI framework.
tags: [adr, stack]
generated: { by: "claude-code/claude-opus-5-5", at: "2026-12-21T02:00:00Z" }
---

**Decision.** Vite for dev/build, TypeScript, three.js for rendering, plain DOM + CSS for UI. No game engine, no UI framework, no physics library.

**Why.** three.js is mature, small when tree-shaken and was suggested by the owner. A hand-written arcade model is lighter and more tunable than a rigid-body engine for kart handling. The UI is a handful of screens; a framework would add weight without benefit on a 4 GB Chromebook. Vite builds a static site that GitHub Pages can serve.
