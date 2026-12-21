# School Kart

Top-down three.js time-trial racer set in Fairfield Intermediate. Read `spec/README.md` for what we're building and `kb/index.md` (an Open Knowledge Format v0.3 bundle) for facts and decisions.

## Rules
- Keep `spec/` current: update it in the same change as any behaviour, tuning or look change. Tick `spec/roadmap.md`.
- New facts/research/decisions go in `kb/` as OKF concepts (frontmatter with `type`; standard markdown links, not wikilinks; add to the directory index and `kb/log.md`).
- Never commit `reference/` (copyrighted satellite imagery). No logos, no real people.
- Performance target is an Acer Chromebook 311 (1366x768, weak iGPU): no shadow maps, no post-processing, keep draw calls under 60.
- `npm run dev`, `npm run build` (type-checks first).
- Test without a visible browser using `?test`: `startRace(); setAutopilot(true); ff(100)` runs a full race synchronously; `frame(n)` renders n frames.
