---
type: Technical Note
title: three.js rendering approach
description: Scene structure, draw-call budget and the tricks used to look 3D cheaply on a Chromebook.
resource: https://threejs.org
tags: [rendering, threejs, performance]
generated: { by: "claude-code/claude-opus-5-5", at: "2026-12-21T02:00:00Z" }
---

# Camera

A perspective camera (FOV 38°) high above the kart, tilted about 20° from vertical so building walls show and the world reads as 3D, while the view stays top-down. It does not rotate (see [ADR-003](../decisions/adr-003-fixed-camera.md)). It leads the kart along its velocity and pulls back slightly with speed. On the menus it shows the whole school from high above, framed beside the title panel; at race start it swoops down to the kart over 2.2 s. The kart has a see-through silhouette (one extra draw call, drawn only where something is in front) so it never disappears behind a roof or tree.

# Layers

| Layer | Technique | Draw calls |
|-------|-----------|-----------|
| Ground | One plane, custom unlit shader: painted 2048 canvas base (lawn, field, yards, footpaths, courts, road, the chalk-marked lap and baked shadows) times a tiling noise detail texture | 1 |
| Buildings | OSM outlines extruded; all walls merged into one geometry with a window texture; all roofs (gable, hip, flat, pyramid) merged with vertex colours | 2 |
| Fences | Posts, rails and timber merged; see-through mesh panels merged | 2 |
| Trees | Two InstancedMeshes (trunks, canopies) | 2 |
| Props | Container, playground, nets, shade sail and parked cars merged; hay bales instanced; start gantry | 8 |
| Cones | One InstancedMesh, matrices updated only while cones are flying | 1 |
| Karts | Body and each wheel are one mesh (vertex colours), plus blob shadow and silhouette | ~12 for player + ghost |
| Effects | One Points cloud for dust/smoke; one dynamic mesh for skid marks | 2 |

Materials are `MeshLambertMaterial` (cheap per-vertex lighting) with a hemisphere + directional light. No shadow maps.

Measured: 25-32 draw calls in a race, 27 on the title overview.

# Look

Bright, saturated toy-like colours, chunky low-poly shapes, soft baked shadows. The 3D read comes from the tilted perspective, building walls with windows, roof shapes (gable, hip, octagon), tree canopies and blob shadows.
