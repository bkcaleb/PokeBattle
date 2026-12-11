# PokeBattle coding instructions

## Project context
PokeBattle is an original desktop-first browser tower strategy game. The requirements
were iterated with Caleb through overview v0.7; the full agreed requirements and
architecture notes are in README.md. Read that before making changes. Do not
silently change product decisions or restart the project from scratch.

## Current status / next task
Phase 0 feasibility and Phase 1 headless battle core are complete.
The pinned @pkmn/sim v0.11.2 adapter provides seeded deterministic battles,
fixed damage rolls, singles/doubles, custom starting conditions, state restore,
atomic actions, forced switches, level 50, turn counts and complete logs.
The 12 test presets are development fixtures, not final challenge content.
There is no frontend yet.

Start Phase 2: implement declarative floor definitions, restricted team selection,
deterministic scripted/strategic enemy policy, legal action enumeration, turn
limits and automated puzzle validation, with representative original test floors.
A solver must distinguish actual action sequences and not claim uniqueness
when the search is incomplete or an unsupported action was omitted. Only selected
floors have in-game limits; solver exploration limits must be treated separately.
Keep mechanics and progression independent of rendering.

Planned later architecture: React + Vite + Phaser, TypeScript, Vitest,
Supabase Auth/PostgreSQL for optional accounts and leaderboards, localStorage for
guest progress. These later components have not been implemented. Keep the engine
lazy-loadable and preserve class names when bundling for snapshot restoration.
Use appropriately licensed existing resources where available; do not reproduce
another game's specific assets, levels or UI. No sprites or audio are bundled.

## Engineering rules
- Before changes, run the baseline tests or explain any setup problems.
- Use pinned dependencies and package-lock.json; avoid dependency churn.
- For each change add relevant tests, then run npm run typecheck, npm test,
  and npm run test:browser-bundle. Report actual results; the last is a VM
  smoke test, not a real browser test.
- Keep deterministic gameplay and replay invariants. Same seed/config/actions
  must yield equivalent battle state across restarts and independent snapshots.
- Keep test fixtures separate from production challenge content. Do not assume
  preset legality or exhaustive puzzle certification already exists.
- Preserve working files and history. Review diffs and do not commit, push,
  publish, or expose credentials unless requested.
- Update README.md with important decisions and current progress after each phase.
- If a meaningful product decision is unspecified, explain the choice/tradeoff
  rather than silently changing agreed requirements.

## Testing baseline
Node.js 24 and npm were used for Phase 1. In the project root:
    npm ci
    npm run typecheck
    npm test
    npm run test:browser-bundle
Expected baseline: 14 Vitest tests pass and the browser-targeted bundle smoke test
passes. Actual browser execution remains unverified. The README records known
limitations, including legal set validation and initial condition ordering.
