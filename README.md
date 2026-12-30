# Max González Koop — Portfolio

Cloud Solutions Architect portfolio showcasing serverless AWS architecture (`eu-south-2`), Terraform Infrastructure as Code, DevSecOps labs, and prior JavaScript/C++ systems engineering.

Live site: https://maxgkdev.github.io/github-portfolio/

## Architecture & Highlights

- **Interactive 3D Edge Network Globe** (`Three.js`, lazy-loaded) — Dot-matrix Earth with great-circle CloudFront routes terminating at `eu-south-2` (Madrid), drag-to-orbit on desktop, and touch-safe vertical scrolling on mobile.
- **Pinned Request Lifecycle Story** (`GSAP ScrollTrigger` + `Lenis`) — 4-layer walkthrough across Edge, Ingress, Compute, and Data with a full `prefers-reduced-motion` fallback.
- **Interactive Architecture Workbench** — Topology inspector & simulated request tracer (`AI Extract`, `Edge PWA`, `Chaos: 401`, `Offline SW`), Terraform HCL preview with simulated `terraform apply` drawer, and AWS Well-Architected pillar breakdown.
- **Playable Action Platformer (`PHASEBLITZ`)** — 3-stage custom `HTML5_Engine` platformer with multi-phase bosses, responsive mobile controls, and a live AWS Lambda + DynamoDB World Record ghost leaderboard — playable inline, standalone, or on [itch.io](https://maxgk10.itch.io/phaseblitz).
- **Editorial Light / Obsidian Dark Theme** — Respects system color scheme on first visit and transitions via the View Transitions API.

## Tech Stack

- React 19 + TypeScript 5.8 + Vite 7
- Tailwind CSS v4 + Radix UI primitives
- GSAP (`ScrollTrigger`, `@gsap/react`) + Lenis smooth scroll
- Three.js (dynamically imported)

## Local Development

```bash
npm ci
npm run dev       # Start local Vite dev server
npm run lint      # Type-check (tsc --noEmit) + ESLint
npm run build     # Production build to ./dist
npm run preview   # Preview production build locally
```

## Deployment

Pushes to `main` trigger [`.github/workflows/deploy.yml`](.github/workflows/deploy.yml), which runs `npm ci`, `npm run lint`, `npm run build`, and deploys `./dist` to GitHub Pages.
