import type { Preset } from './types';

const ivs = {hp:31, atk:31, def:31, spa:31, spd:31, spe:31};
const physical = {hp:4, atk:252, def:0, spa:0, spd:0, spe:252};
const special = {hp:4, atk:0, def:0, spa:252, spd:0, spe:252};
const support = {hp:252, atk:0, def:128, spa:0, spd:128, spe:0};
function preset(species:string, ability:string, item:string, moves:string[], nature:string, evs:Preset['evs'], teraType:string):Preset {
  return {species, ability, item, moves, nature, evs:{...evs}, ivs:{...ivs}, teraType};
}
/** Development fixtures, not final floor-specific competitive sets. */
export const testRoster: Readonly<Record<string, Preset>> = {
  pikachu: preset('Pikachu','Static','Light Ball',['Thunderbolt','Quick Attack','Volt Switch','Protect'],'Timid',special,'Electric'),
  raichu: preset('Raichu','Lightning Rod','Focus Sash',['Thunderbolt','Fake Out','Nuzzle','Protect'],'Timid',special,'Electric'),
  bulbasaur: preset('Bulbasaur','Overgrow','Eviolite',['Giga Drain','Sludge Bomb','Sleep Powder','Protect'],'Modest',special,'Grass'),
  squirtle: preset('Squirtle','Torrent','Eviolite',['Water Pulse','Ice Beam','Rapid Spin','Protect'],'Modest',special,'Water'),
  charmander: preset('Charmander','Blaze','Eviolite',['Flamethrower','Will-O-Wisp','Dragon Pulse','Protect'],'Timid',special,'Fire'),
  arcanine: preset('Arcanine','Intimidate','Sitrus Berry',['Flare Blitz','Extreme Speed','Will-O-Wisp','Protect'],'Jolly',physical,'Fire'),
  gyarados: preset('Gyarados','Intimidate','Leftovers',['Waterfall','Dragon Dance','Ice Fang','Protect'],'Jolly',physical,'Water'),
  gengar: preset('Gengar','Cursed Body','Focus Sash',['Shadow Ball','Sludge Bomb','Taunt','Protect'],'Timid',special,'Ghost'),
  garchomp: preset('Garchomp','Rough Skin','Rocky Helmet',['Earthquake','Dragon Claw','Stealth Rock','Protect'],'Jolly',physical,'Ground'),
  corviknight: preset('Corviknight','Pressure','Leftovers',['Brave Bird','Body Press','Roost','Protect'],'Impish',support,'Flying'),
  amoonguss: preset('Amoonguss','Regenerator','Rocky Helmet',['Spore','Rage Powder','Pollen Puff','Protect'],'Relaxed',support,'Grass'),
  pelipper: preset('Pelipper','Drizzle','Damp Rock',['Hurricane','Weather Ball','Tailwind','Protect'],'Modest',special,'Water'),
};
