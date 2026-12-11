import type { PokemonSet } from '@pkmn/sim';

export type BattleFormat = 'singles' | 'doubles';
export type SideId = 'p1' | 'p2';
export type Seed = readonly [number, number, number, number];
export type Status = 'brn' | 'par' | 'psn' | 'tox' | 'slp' | 'frz';
export type Preset = Readonly<Pick<PokemonSet, 'species' | 'ability' | 'item' | 'moves' | 'nature' | 'evs' | 'ivs' | 'teraType'>>;
export interface StartingCreature {
  /** One-based index in the initial team order. HP is absolute, not percent. */
  slot: number;
  hp?: number;
  status?: Status;
}
export interface StartingConditions {
  p1?: StartingCreature[];
  p2?: StartingCreature[];
  weather?: 'raindance' | 'sunnyday' | 'sandstorm' | 'snowscape';
  terrain?: 'electricterrain' | 'grassyterrain' | 'mistyterrain' | 'psychicterrain';
  hazards?: Partial<Record<SideId, { stealthrock?: boolean; spikes?: 0|1|2|3; toxicspikes?: 0|1|2; stickyweb?: boolean }>>;
}
export interface BattleConfig {
  format: BattleFormat;
  seed: Seed;
  /** Fixed integer percentage, 85–100, for ordinary variable damage. */
  damageRoll: number;
  player: Preset[];
  enemy: Preset[];
  start?: StartingConditions;
  /** Allow Terastallization only on explicitly enabled floors. */
  teraEnabled?: boolean;
}
export type Choices = Partial<Record<SideId, string>>;
export interface BattleSnapshot {
  version: 1;
  engine: '0.11.2';
  config: BattleConfig;
  state: string;
  turns: number;
}
