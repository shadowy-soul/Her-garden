# Her Garden 🌸

A from-scratch, browser-based 3D garden experience built with React, Three.js and React Three Fiber.

## Features
- A living 3D valley with procedurally placed flowers and dense instanced grass.
- A cinematic camera journey, with scroll / keyboard / touch exploration.
- Tap a flower to focus it and reveal its name; return to the path at any time.
- Daylight, warm dusk and moonlit-night transitions.
- Fireflies, stars, a rising moon, butterflies and small garden visitors.
- Optional synthesized ambient sound (enabled by the visitor).
- Full-screen controls and responsive mobile layout.
- A 20-second automatic reel mode, with an optional animated code panel.
- Quality presets for lower-powered devices.

## Run locally
Requires Node.js 18 or newer.

```bash
npm install
npm run dev
```

Open the local URL printed by Vite.

## Modes
- `/` — interactive garden.
- `/?reel` — 20-second cinematic reel, loops automatically.
- `/?reel&code` — reel with a code-typing panel below the scene.
- Add `&q=low` or `&q=medium` to reduce scene density on slower devices.

## Build
```bash
npm run build
npm run preview
```

## About this implementation
This repository contains an independent implementation. Its scene, geometry, animation, interface and effects are authored from scratch; it does not include the source project's code or artwork assets. The goal is to recreate the broad experience and interaction set while allowing the implementation to evolve independently.
