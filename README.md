# PokeBattle — Phase 1: Battle core (0.1.0)

Headless TypeScript foundation for the original tower-based competitive strategy game.
The simulator is pinned to @pkmn/sim 0.11.2; the project does not include sprite, audio or copied game-level assets.

## Quick start

Requires Node.js 24 (tested) and npm.
```sh
npm ci
npm run typecheck
npm test
npm run test:browser-bundle
```

## Project files

- `src/types.ts`: battle configuration, presets, starting conditions, snapshots.
- `src/engine.ts`: deterministic simulator adapter and read-only battle view.
- `src/roster.ts`: 12 development presets, not final floor-specific teams.
- `tests/engine.test.ts`: 14 regression tests.
- `scripts/browser-smoke.mjs`: minified browser-targeted bundle test.

## Example

```ts
import { BattleEngine, testRoster as roster } from './src';

const engine = BattleEngine.create({
  format: 'singles',
  seed: [1, 2, 3, 4],
  damageRoll: 92,
  player: [roster.bulbasaur],
  enemy: [roster.squirtle],
  start: { weather: 'raindance' },
});

const before = engine.snapshot();
const result = engine.commit({ p1: 'move 1', p2: 'move 1' });
console.log(result.turnsTaken, result.sides, engine.log());
const alternate = BattleEngine.restore(before);
alternate.commit({ p1: 'move 4', p2: 'move 1' });
```

Actions use simulator choice strings; doubles use comma-separated actions with
target slots, e.g. `move 1 1, move 1 2`. Use `requiredSides()` to determine
whether a forced switch is needed by one or both sides. A move request consumes
one score turn; a forced-switch request does not. The renderer must not commit
until the player confirms. Failed choices leave the original state unchanged.
Restart creates a fresh engine from the same configuration; the progression
layer will count it as a failure.

## Decisions and limitations

- Gen 9 custom game formats; all presets level 50, one to six per side
  (minimum two for doubles). Duplicates by base species are rejected.
- Seeded accuracy, crits, secondary effects, speed ties and other simulator
  randomness repeat when the configuration and action sequence are identical.
  Different branches can consume different random draws. This is not an
  unconditional guarantee of no misses or critical hits.
- Ordinary damage rolls are fixed at a floor-configured integer 85–100%.
  Fixed-damage moves and other mechanic-specific damage stay native.
  Preserve the ordinary RNG draw to keep the random stream aligned.
- Initial conditions are applied after the initial lead entry events, before
  player actions. Hazards affect subsequent switches. This supports HP,
  status, weather, terrain and standard hazards; other field conditions and
  more elaborate initialization ordering may need future adapters.
- Terastallization is disabled unless enabled by the floor. The raw move request
  is simulator-derived; use the returned rules flag to gate UI options.
- Stats shown are base calculated and stage-adjusted, without context-specific
  move or ability modifiers. Full data is exposed to future UI; pre-battle
  enemy-set visibility and discovery are progression/UI responsibilities.
- Presets check species, move, ability/item existence and team sizes, but
  competitive learnset legality/EV constraints and floor pool validation are
  not fully implemented. Custom game format is used intentionally.
- Snapshot version and engine version are pinned. The damage adapter is
  reapplied on every restore. Snapshots are local trusted data, not verified
  scores or a client security boundary.
- Preserve class names in production bundles to keep the simulator's object
  references serializable. The browser-targeted smoke test verifies this in
  a Node VM with browser-like globals, not a real browser.
- Full log is available; protocol timestamps are not deterministic gameplay
  fields. The bundle is about 6.58 MB minified; lazy-load battle code.
- No visual gameplay UI, enemy AI strategy, unique-solution validator,
  progression/account system, audio or graphics has been implemented yet.
- The simulator has an MIT code license; this does not grant rights to
  third-party characters, art, music or trademarks. Use appropriately licensed
  assets and validate relevant permissions before any public distribution.

## Product requirements retained (overview v0.7)

- 100 floors in fixed order, floor-selection navigation, unlimited retries.
- 30 exact-one-winning-sequence puzzles, 70 team-building challenges. Bosses
  every difficulty tier combining prior knowledge, either challenge format.
- Singles or doubles as specified per floor, Gen 9 mechanics, gradual
  introduction of special mechanics, all level 50, deterministic outcomes.
- Selected floors have visible turn limits; floor-specific fixed damage,
  starting HP, status, and field conditions.
- Per-floor independent restricted creature pools with variable pool and
  team sizes (up to 6), preset moves/abilities/items, floor-specific sets,
  no duplicate species, challenge-specific deterministic AI.
- All battle stats, moves, abilities, items visible. Enemy species visible
  before team selection, sets revealed in battle and retained after discovery.
- Restart anytime; manual restart counts as failure. Undo before confirming
  actions, previous team defaults after defeat, normal/2x/4x playback,
  complete battle log, victory summary only.
- Optional hints in both formats unlocked after 3, 5, and 10 failures,
  unlock thresholds visible from beginning. Hint-use marker permanently
  retained on floor record even after an unassisted reclear.
- Score by completed floors and then turn count, best successful clear
  recorded. Leaderboard shows hint status at floor and aggregate levels.
- Guest local saves transferred on registration, account required for
  leaderboard, client-reported scores.
- 2D pixel-art desktop-first browser game, sound effects/background music,
  existing appropriately licensed assets rather than hand-created sprites.
- Initial demo: 10 floors, development roster of 10–20 creatures.

## Next

Phase 2: declarative floor schema, restricted team selection, deterministic
enemy policy, legal choice generation, bounded unique-solution search and
turn-limit enforcement. Then build the React/Vite/Phaser interface and
progression/persistence layers.
