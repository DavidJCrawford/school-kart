---
type: Technical Note
title: three.js rendering approach
description: Scene structure, draw-call budget and the tricks used to look 3D cheaply on a Chromebook.
resource: https://threejs.org
tags: [rendering, threejs, performance]
generated: { by: "claude-code/claude-opus-5-5", at: "2026-12-21T02:00:00Z" }
---

# Camera

A perspective camera (FOV 38°) high above the kart, tilted about 25° from vertical so building walls show and the world reads as 3D, while the view stays top-down. It does not rotate (see [ADR-003](../decisions/adr-003-fixed-camera.md)). It leads the kart along its velocity and pulls back slightly with speed.

# Layers

| Layer | Technique | Draw calls |
|-------|-----------|-----------|
| Ground | One plane, custom unlit shader: painted 2048 canvas base (grass, field, courts, roads, baked building shadows) times a tiling noise detail texture | 1 |
| Track | Ribbon meshes along the spline with their own tiling canvas textures (asphalt with kerbs; dirt with ruts) so the surface stays crisp close up | 2 |
| Buildings | All walls merged into one geometry with a window texture; all roofs merged with vertex colours | 2 |
| Trees | Two InstancedMeshes (trunks, canopies) | 2 |
| Houses | Two InstancedMeshes (bodies, roofs) | 2 |
| Props | Hay bales, cones, start gantry merged or instanced | 3-4 |
| Karts | Player + ghost, a handful of meshes each | ~10 |
| Effects | One Points cloud for dust/smoke; one dynamic mesh for skid marks | 2 |

Materials are `MeshLambertMaterial` (cheap per-vertex lighting) with a hemisphere + directional light. No shadow maps.

# Look

Bright, saturated toy-like colours, chunky low-poly shapes, soft baked shadows. The 3D read comes from the tilted perspective, building walls with windows, roof shapes (gable, hip, octagon), tree canopies and blob shadows.
