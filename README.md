# Monir Hossen — 3D Desk Portfolio

Interactive, single-file 3D portfolio website built with Three.js (r128), Verlet rope lanyard physics, glossy 3D monoline script lettering, Light/Dark mode syncing, and a scroll-driven scattered 3D project desk showcasing 15 original projects.

## Highlights

- **Interactive 3D ID Badge & Verlet Lanyard:** Drag to swing with real rope physics; click to flip 180° for services and a scannable QR code (`hello@monirhossen.tech`).
- **Puffy 3D Script Name (`Monir`):** Single-stroke animated `TubeGeometry` lettering with dynamic lighting that adapts to Light and Dark mode.
- **Selected Work & All-15 Archive:** Sticky scroll-choreographed 3D card spread featuring 6 flagship projects (**Prostuti**, **TakaFlow**, **NoteSprint**, **CirkleFlix**, **FreePDF**, **Meridian Bay**) plus a filterable archive of all 15 projects.
- **Zero-Build Deployment:** `index.html` is completely self-contained — deploy directly to Cloudflare Pages, Vercel, or GitHub Pages with no build step required.

## Updating the ID Badge Photo

Run the included helper script to embed a local headshot directly into `index.html` with unaltered colors:

```bash
node scripts/build-assets.mjs --photo path/to/your-headshot.jpg
```
