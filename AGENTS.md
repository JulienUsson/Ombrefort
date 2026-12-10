# AGENTS.md

Guidance for AI agents working on Ombrefort, a solo real-time card tower defense in TypeScript, Vite and Canvas 2D. UI text is in French.

## Commands

- `npm run dev`: dev server.
- `npm run typecheck`, `npm test`, `npm run build`: run all three before committing; CI runs the same.

## Rules

- `src/sim/` is pure: no DOM, no `Math.random`, no wall clock. Randomness goes through `rand`, `pickOne` and `shuffle` in `src/sim/rng.ts`, which use the seed stored in the state. Time only advances through `step(state, TICK)`.
- Every gameplay change (targeting, movement, waves, cards, boons, win and loss) comes with a test in `tests/` that drives the simulation headlessly.
- Balance numbers belong in `src/data/`, not inline in the simulation.
- `src/render/` reads the state and never mutates it. `src/ui/` turns DOM events into calls to the simulation's API (`playCard`, `applyBoon`).
- The state is plain JSON: no class instances, functions or object references between entities (use ids).
- New units get a sprite in `src/render/sprites.ts`, drawn with the helpers of `src/render/shapes.ts`.
- Do not add explanatory comments; put rationale in commit messages.
- Keep the game playable on a phone: test at 400px wide, touch and drag included.
