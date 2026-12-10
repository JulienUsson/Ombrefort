# AGENTS.md

Guidance for AI agents working on Ombrefort, a roguelike real-time card tower defense in TypeScript, Vite and Canvas 2D, shipped as a PWA. UI text is in French.

## Commands

- `npm run dev`: dev server.
- `npm run typecheck`, `npm test`, `npm run build`: run all three before committing; CI runs the same.
- `npm run build:single`: one self-contained `dist-single/index.html` without the service worker, for sharing a playable page.

## Rules

- `src/sim/` (one fight) and `src/run/` (the descent: floors, doors, rewards, campfire, altar) are pure: no DOM, no `Math.random`, no wall clock. `src/run/save.ts` is the only place that touches `localStorage`. Randomness goes through `rand`, `pickOne` and `shuffle` in `src/sim/rng.ts`, which use the seed stored in the state. Time only advances through `step(state, TICK)`.
- Every gameplay change (targeting, movement, waves, cards, relics, rooms, rewards, win and loss) comes with a test in `tests/` that drives the simulation headlessly.
- Balance numbers belong in `src/data/`, not inline in the simulation.
- `src/render/` reads the state and never mutates it. `src/ui/` turns DOM events into `App.do(action)` calls or `playCard`; `src/app.ts` owns the run, the current fight and saving.
- Fight and run states are plain JSON saved as is: no class instances, functions or object references between entities (use ids). A change to their shape bumps `Run.version` and the save key in `src/run/save.ts`.
- New units get a sprite in `src/render/sprites.ts`, drawn with the helpers of `src/render/shapes.ts`.
- Do not add explanatory comments; put rationale in commit messages.
- Keep the game playable on a phone: test at 400px wide, touch and drag included.
