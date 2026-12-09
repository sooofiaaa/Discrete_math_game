# The Kingdom of Discreta

An educational fantasy kingdom-builder for discrete mathematics (KTH SF1688). Restore the kingdom by
solving challenges in which the mathematics *is* the game mechanic.

```bash
npm install
npm run dev     # http://localhost:5173
npm test        # math, content and progression tests
npm run build
```

## The game

- **Kingdom map**: an illustrated SVG world with seven regions and pan/zoom. Chaos fog covers regions
  that are still locked. Each region has its own scene, which changes visibly as you restore it.
- **Challenges**: 29 in all: four per region, plus an optional fifth in Graphoria that does not count towards unlocking the next region. Each has three stages (Predict → Experiment → Discover),
  a Royal Scholar hint ladder, an option to reveal the answer, a Royal Examination question and a Royal Codex
  explanation.
- **Royal Academy**: a lab for each region, where you can experiment freely, and the Royal Codex library.
- **Progression**: gold, knowledge, prosperity, XP with levels and titles, building upgrades
  (each region ends in a capital building), achievements, and main, side and discovery quests.
  Progress is saved in localStorage.

| Region | Topic | Challenges | Lab |
| --- | --- | --- | --- |
| **Graphoria** | Graph theory | The Connected Kingdom (spanning trees, bridges) · The Royal Delivery (Euler trails) · The Lost Royal Route (Hamiltonian paths) · The Golden Network (minimum spanning trees) · optional: The Guild Fair (matchings, Hall’s theorem) | Graph Lab: graph properties, highlights, matchings and crowded groups |
| **Symmetria** | Groups | The Turning Seal (symmetry) · The Five Altars (group axioms) · The Bell Tower (cyclic groups) · The Inner Sanctum (subgroups) | Group Lab |
| **Permutopia** | Permutations | The Wandering Banners (permutations) · The Clockwork Bridge (composition) · The Dancers' Square (cycle notation) · The Swap Market (parity) | Permutation Lab |
| **Ringheim** | Rings | The Overflowing Cauldron (rings ℤₙ) · The Annihilating Flasks (zero divisors) · The Alchemist's Keys (units) · The Pure Crucible (integral domains) | Ring Lab: tables of ℤₙ, solving a·x = c |
| **Fieldlands** | Finite fields | The Sleeping Crystals (fields) · The Mirror of Powers (Fermat's little theorem) · The Turning Prism (generators) · The Four-Fold Spire (fields of pⁿ elements) | Field Lab: powers in 𝔽ₚ, building 𝔽ₚⁿ, polynomials |
| **Codeholm** | Error-correcting codes | The Parity Lanterns (parity checks) · The Distance Between Words (Hamming distance) · The Seven-Lantern Tower (the Hamming code) · The Mended Chart (Reed–Solomon codes) | Code Lab: Hamming, linear codes, Reed–Solomon |
| **Arcanum** | Number theory & ciphers | The Doubling Stair (fast powers, Fermat’s test) · The Two Clock Towers (the Chinese Remainder Theorem) · The Envoys’ Handshake (Diffie–Hellman) · The Royal Seal (RSA) | Cipher Lab: power ladder, two clocks, RSA seal, cracking a seal, handshakes |

## Architecture

```
src/math/          pure, tested math (graphs, groups, permutations, rings, fields, polynomials, codes, ciphers); no UI
src/game/          regions, levels, buildings, Codex, quests, reducer/state, persistence, and their tests
src/scenes/        one illustrated scene per region (buildings, roads, celebration anchors)
src/art/           hand-built SVG illustration kit
src/components/    map, HUD, region view, challenge shell, panels, labs and benches
src/levels/        one file per challenge (LevelConfig + Experiment component), grouped by region
```

To add a challenge:

1. Add it to `LEVELS` in `src/game/content.ts`, with its building, Codex concept and examination question.
2. Write its `LevelConfig` in `src/levels/<region>/`.
3. Register it in `LEVEL_CONFIGS` in `src/levels/index.ts`.
4. Run `npm test`. `src/game/content.test.ts` checks that levels, quests, Codex entries and buildings all
   point at each other correctly.

A new region also needs:

- an entry in `src/game/regions.ts`
- a scene in `src/scenes/`, registered in `SCENES` in `src/components/RegionView.tsx`
- its Codex entries and quests
