---
type: Site Survey
title: Buildings and landmarks
description: Each building and landmark measured from the reference image, with the simplifications made for gameplay.
tags: [site, buildings, survey]
generated: { by: "claude-code/claude-opus-5-5", at: "2026-12-21T02:00:00Z" }
---

# Source of truth

Coordinates live in `src/game/site-data.ts` (image pixels, see [Reference image](reference-image.md)). This note explains what each item is and where we bent reality for gameplay.

# Inventory

| Id | What it looks like in the image | Approx. px box | Game treatment |
|----|----------------------------------|----------------|----------------|
| north-block | Long grey-roofed classroom block, labelled with the school name | 797-1117 x 485-530 | Kept; west end trimmed to 850 so the track can climb onto the field. Small south wing dropped. |
| mid-block | Grey block south of the north block | 977-1127 x 588-637 | Kept; east end trimmed so the track can pass between it and the hall annex. The gap between it and the north block is the **Classroom Corridor** sector. |
| hall-annex | Grey hexagonal roof north of the hall | 1252-1355 x 465-525 | Kept, nudged south a little to leave room for the track above it. |
| hall | Octagonal building, white roof | centre 1306,570, r≈55 | Kept as an octagonal prism with a white roof. Landmark. |
| east-annex | Blocks between mid-block and hall | 1120-1250 x 535-640 | Kept, slimmed. |
| central-complex | Large multi-roof block in the middle | 1110-1335 x 655-760 | Kept; west edge pulled east so the track can run up its west side. |
| east-long-block | Narrow long block running south to the carpark (taekwondo club end) | 1340-1435 x 595-850 | Kept as two pieces. |
| sw-blocks | Five smaller blocks at angles, south-west of the courtyard | 820-1130 x 635-840 | Kept, angles approximated. |
| pavilion | Small white shelter in the courtyard | around 1040,685 | Kept as a small octagonal shelter. |
| courts | Four hard courts, green/blue surface, fenced | 648-825 x 492-755 | Painted on the ground; shifted ~40 px west. |
| portables | Small sheds on the west edge of the field | 690-740 x 345-470 | Moved slightly west, off the rally line. |
| field | Large dry-grass field with a cricket oval and wicket | 600-1290 x 90-470 | The **Rally Field** dirt sector. Wicket strip painted. |
| front-carpark | Carpark next to the taekwondo club, off Clarkin Road | 1300-1460 x 800-890 | Start/finish straight. Painted bays. |
| clarkin-rd | Main road along the south | diagonal, (850,1080) to (1920,760) | Painted road, outside the play area. |
| trees | Tree lines along the field's north and south edges, clumps near the carpark | various | Instanced low-poly trees; those near the track are solid. |
| houses | Residential streets all around | outside the campus | Procedurally placed low-poly houses, decoration only. |
