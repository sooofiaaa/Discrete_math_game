# The Kingdom of Discreta

An educational fantasy kingdom-builder for discrete mathematics (KTH SF1688). Restore the kingdom by
solving challenges in which the mathematics *is* the game mechanic.

```bash
npm install
npm run dev     # http://localhost:5173
npm test        # graph algorithms + progression tests
npm run build
```

## What's in this MVP

- **Kingdom map**: illustrated SVG world with five regions, pan/zoom, chaos fog over locked regions.
  Graphoria visibly changes as you restore it (villages, roads, castle).
- **Graphoria**: four challenges, each with three stages (Predict → Experiment → Discover), a Royal Scholar
  hint ladder, a reveal option, a Royal Examination question and the Royal Codex explanation panel.
  1. *The Connected Kingdom*: spanning trees, components, bridges
  2. *The Royal Delivery*: Euler trails; bonus Euler circuit via adding one road
  3. *The Lost Royal Route*: Hamiltonian paths/cycles, contrasted with Euler
  4. *The Golden Network*: minimum spanning trees, Kruskal ledger, cycle-property hints
- **Royal Academy**: Graph Lab (directed/undirected editor with live property analysis) and the Codex library.
- **Progression**: gold, knowledge, prosperity, XP/levels/titles, building upgrades, achievements,
  main/side/discovery quests. Progress is saved to localStorage.

## Architecture

```
src/math/graph.ts      pure, tested graph algorithms (no UI)
src/game/              regions, levels, buildings, quests, codex, reducer/state, persistence
src/art/               hand-built SVG illustration kit + Graphoria terrain
src/components/        map, HUD, region view, challenge shell, panels, Graph Lab
src/levels/            one file per challenge (LevelConfig + Experiment component)
```

Adding a region: add it to `src/game/regions.ts` (set `playable: true`), add its levels to `LEVELS` in
`src/game/content.ts`, create `LevelConfig`s in `src/levels/`, and give it a region view.
