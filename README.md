# School Kart 🏁

A top-down, toy-scale time-trial racer set in **Fairfield Intermediate School** in Hamilton, New Zealand. Three laps through the classrooms, a rally stage across the field, and back to the front carpark. Race your ghost, then share your time with your friends.

**Play:** https://davidjcrawford.github.io/school-kart/

> A fan-made game, not affiliated with or endorsed by Fairfield Intermediate School. No logos, no real people, no data leaves your device unless you share it.

## Controls

| | Keyboard | Gamepad |
|---|---|---|
| Drive / brake | ↑ ↓ or W S | RT / LT (or A / B) |
| Steer | ← → or A D | Left stick / D-pad |
| Drift (hold, then let go for a mini-turbo) | Space | RB / X |
| Back on track | R | Y |
| Pause · quick restart · mute | Esc · Backspace · M | Start · Select |

## Built with

Vite, TypeScript and [three.js](https://threejs.org). No game engine, no image assets: the school, the track and every sound are generated in code. Tuned for an Acer Chromebook 311 (1366x768, low-power GPU).

## Develop

```bash
npm install
npm run dev          # http://localhost:5173/school-kart/
npm run check-track  # checks the track has room everywhere
npm run build
```

URL flags: `?debug` (track, checkpoints, colliders), `?stats` (fps, draw calls), `?overview` (whole map from above; in dev, a slider blends in the local satellite reference), `?test` (exposes `startRace`, `setAutopilot`, `ff` on `window`).

## Docs

* [`spec/`](spec/README.md) is the living specification.
* [`kb/`](kb/index.md) is the knowledge base, in [Open Knowledge Format](https://github.com/open-knowledge-format/open-knowledge-format) v0.3: site survey, target device, decisions.

Pushes to `main` deploy to GitHub Pages automatically.

## Licence

MIT. Fonts: Bricolage Grotesque and Figtree (SIL Open Font License).
