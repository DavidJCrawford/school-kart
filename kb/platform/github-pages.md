---
type: Runbook
title: GitHub Pages hosting
description: How School Kart is built and deployed to GitHub Pages.
resource: https://github.com/DavidJCrawford/school-kart
tags: [deploy, github]
generated: { by: "claude-code/claude-opus-5-5", at: "2026-12-21T02:00:00Z" }
---

# How it works

* Vite builds static files into `dist/` with `base: '/school-kart/'`.
* `.github/workflows/deploy.yml` runs on every push to `main`: install, type-check, build, upload the Pages artifact and deploy with `actions/deploy-pages`.
* The Pages source is set to **GitHub Actions** in the repo settings.
* Public URL: https://davidjcrawford.github.io/school-kart/

# Local development

```
npm install
npm run dev      # http://localhost:5173/school-kart/
npm run build && npm run preview
```
