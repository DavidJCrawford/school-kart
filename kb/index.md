---
okf_version: "0.3"
title: School Kart knowledge base
description: Everything we know about School Kart (the site, the players, the target hardware, the tech and the decisions). Read it before changing the game or the specs.
license: MIT
---

# Project

* [Project overview](project/overview.md) - What School Kart is, who it is for and what "done" means for v1.
* [Audience and privacy](project/audience-and-privacy.md) - Players are intermediate-school kids; rules that follow from that.
* [Open questions](project/open-questions.md) - Things we have assumed and would like confirmed.

# Site

* [Fairfield Intermediate site](site/fairfield-intermediate.md) - The real school the track is set in, and how we use its identity.
* [Reference imagery and map coordinates](site/reference-image.md) - Site px, how the satellite screenshots and OpenStreetMap were registered, and imagery rules.
* [Buildings and landmarks](site/buildings.md) - Where outlines, footpaths and landmarks come from (OpenStreetMap plus hand tracing).
* [Track route](site/track-route.md) - The lap, sector by sector: carpark, school, field, courts, driveway, Clarkin Rd.
* [The east end of Clarkin Rd](site/east-end.md) - Hidden area out to the roundabout and shops; how it was traced; the pizza side quest.

# Platform

* [Acer Chromebook 311](platform/acer-chromebook-311.md) - The target device and the performance budget it implies.
* [Sharing on ChromeOS](platform/sharing-on-chromeos.md) - How Web Share, WhatsApp, email and Messenger Kids behave from a web page.
* [GitHub Pages hosting](platform/github-pages.md) - How the game is built and deployed.

# Tech

* [three.js rendering approach](tech/threejs-rendering.md) - Scene structure, draw-call budget and the tricks we use to look 3D cheaply.
* [Arcade kart physics](tech/kart-physics.md) - The handling model, vehicle stats, dirt slides and tuning constants.
* [Ghost replays](tech/ghost-replays.md) - How personal-best ghosts are recorded and stored.

# Design

* [Genre reference: top-down micro racers](design/genre-micro-racers.md) - What makes the genre feel right.
* [Design principles](design/design-principles.md) - The quality bar (impeccable.style) and how we apply it to a playful game UI.

# Decisions

* [ADR-001 Vite + TypeScript + three.js](decisions/adr-001-stack.md) - Stack choice.
* [ADR-002 No satellite imagery in the game](decisions/adr-002-no-satellite-imagery.md) - Why the world is modelled, not photographed.
* [ADR-003 Fixed top-down camera](decisions/adr-003-fixed-camera.md) - Camera does not rotate with the kart.
* [ADR-004 Share card rendered on a 2D canvas](decisions/adr-004-share-card.md) - How the "screenshot" for sharing is made.
* [ADR-005 Keyboard and gamepad first, touch on phones](decisions/adr-005-controls.md) - Input scope for v1.
* [ADR-006 OpenStreetMap outlines, school rectangle only, marked track](decisions/adr-006-osm-outlines-school-only.md) - Accuracy, what is shown, and how the lap is marked.
* [ADR-007 Three vehicles with small stat differences](decisions/adr-007-vehicles.md) - F1 racer, Tesla, mini truck; picked before every race.
