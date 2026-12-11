import { Battle, Dex, toID, type PokemonSet, type Pokemon } from '@pkmn/sim';
import type { BattleConfig, BattleSnapshot, Choices, Preset, SideId } from './types';

const sides = ['p1','p2'] as const;
function normalize(p: Preset): PokemonSet {
  return { ...structuredClone(p), name:p.species, level:50, gender:'', shiny:false, happiness:255 };
}
function validate(config: BattleConfig) {
  if (!['singles','doubles'].includes(config.format)) throw Error('Unsupported format');
  if (!Number.isInteger(config.damageRoll) || config.damageRoll < 85 || config.damageRoll > 100) throw Error('Damage roll must be an integer from 85 through 100');
  if (config.seed.length !== 4 || config.seed.some(n => !Number.isInteger(n) || n < 0 || n > 65535)) throw Error('Expected four unsigned 16-bit seed values');
  const dex = Dex.forGen(9);
  for (const team of [config.player, config.enemy]) {
    const min = config.format === 'doubles' ? 2 : 1;
    if (team.length < min || team.length > 6) throw Error('Invalid team size');
    const seen = new Set<string>();
    for (const p of team) {
      const species = dex.species.get(p.species);
      if (!species.exists || species.gen > 9) throw Error('Unknown species: '+p.species);
      if (seen.has(species.baseSpecies)) throw Error('Duplicate species: '+species.baseSpecies);
      seen.add(species.baseSpecies);
      if (p.moves.length < 1 || p.moves.length > 4 || p.moves.some(m => !dex.moves.get(m).exists)) throw Error('Invalid moves for '+p.species);
      if (!dex.abilities.get(p.ability).exists || (p.item && !dex.items.get(p.item).exists)) throw Error('Unknown ability or item for '+p.species);
    }
  }
}
/** Deterministic original floor rules layered over the simulator. */
function attachRules(battle: Battle, config: BattleConfig): Battle {
  battle.randomizer = function(baseDamage:number) {
    // Consume the normal damage draw so subsequent RNG retains its normal position.
    this.random(16);
    return this.trunc(this.trunc(baseDamage * config.damageRoll)/100);
  };
  return battle;
}
function applyStart(b:Battle, config:BattleConfig) {
  const start=config.start;
  if (!start) return;
  const source=b.p1.active[0];
  if (start.weather && b.field.weather !== start.weather && !b.field.setWeather(start.weather,source)) throw Error('Could not set weather');
  if (start.terrain && b.field.terrain !== start.terrain && !b.field.setTerrain(start.terrain,source)) throw Error('Could not set terrain');
  for (const id of sides) {
    const side=b[id];
    const seen=new Set<number>();
    for (const entry of start[id] ?? []) {
      if (!Number.isInteger(entry.slot) || seen.has(entry.slot)) throw Error('Invalid or repeated starting slot');
      seen.add(entry.slot);
      const creature=side.pokemon[entry.slot-1];
      if (!creature) throw Error('Unknown starting slot');
      if (entry.hp !== undefined) {
        if (!Number.isInteger(entry.hp) || entry.hp < 1 || entry.hp > creature.maxhp) throw Error('Invalid starting HP');
        creature.sethp(entry.hp);
      }
      if (entry.status && creature.status !== entry.status && !creature.setStatus(entry.status)) throw Error('Could not apply starting status');
    }
    const hazards=start.hazards?.[id];
    if (hazards) {
      const layers: [string, number][]=[['stealthrock',Number(!!hazards.stealthrock)],['spikes',hazards.spikes??0],['toxicspikes',hazards.toxicspikes??0],['stickyweb',Number(!!hazards.stickyweb)]];
      for(const [hazard, count] of layers) {
        const max=hazard==='spikes'?3:hazard==='toxicspikes'?2:1;
        if (!Number.isInteger(count) || count<0 || count>max) throw Error('Invalid hazard layer count');
        for(let i=0;i<count;i++) if(!side.addSideCondition(hazard,source)) throw Error('Could not apply hazard');
      }
    }
  }
  b.makeRequest(); // Refresh move requests after applying starting conditions.
}
function creatureView(p:Pokemon) {
  return {species:p.species.name, name:p.name, level:p.level, hp:p.hp, maxHp:p.maxhp,
    status:p.status, types:[...p.types], ability:p.ability, item:p.item, fainted:p.fainted,
    baseStats:{...p.storedStats},
    stats:{atk:p.getStat('atk',false,true),def:p.getStat('def',false,true),spa:p.getStat('spa',false,true),spd:p.getStat('spd',false,true),spe:p.getStat('spe',false,true)},
    boosts:{...p.boosts}, moves:p.moveSlots.map(m=>({name:m.move,id:m.id,pp:m.pp,maxPp:m.maxpp})),
    teraType:p.teraType, terastallized:p.terastallized};
}
/**
 * Each commit is atomic: validate on a restored branch, then replace the live state.
 * UI may draft/undo choices locally before calling commit; no post-confirm undo.
 */
export class BattleEngine {
  private constructor(private battle:Battle, private config:BattleConfig, private turns=0) {}
  static create(input:BattleConfig):BattleEngine {
    const config=structuredClone(input);
    validate(config);
    const b=attachRules(new Battle({
      formatid:toID(config.format==='doubles'?'gen9doublescustomgame':'gen9customgame'),
      seed:config.seed.join(',') as `${number},${string}`,
      p1:{name:'Player',team:config.player.map(normalize)},
      p2:{name:'Opponent',team:config.enemy.map(normalize)},
    }),config);
    for(const id of sides) {
      if (!b.choose(id,'team '+b[id].pokemon.map((_,i)=>i+1).join(''))) throw Error('Team ordering rejected');
    }
    if (!b.ended) applyStart(b,config);
    return new BattleEngine(b,config);
  }
  static restore(snapshot:BattleSnapshot):BattleEngine {
    if(snapshot.version!==1 || snapshot.engine!=='0.11.2') throw Error('Unsupported snapshot version');
    const config=structuredClone(snapshot.config);
    validate(config);
    return new BattleEngine(attachRules(Battle.fromJSON(snapshot.state),config),config,snapshot.turns);
  }
  snapshot():BattleSnapshot {
    return {version:1,engine:'0.11.2',config:structuredClone(this.config),state:JSON.stringify(this.battle.toJSON()),turns:this.turns};
  }
  restart():BattleEngine {return BattleEngine.create(this.config);}
  /** Complete raw battle log (including protocol timestamps). */
  log():string[] {return [...this.battle.log];}
  view() {
    const b=this.battle;
    return {rules:{damageRoll:this.config.damageRoll,teraEnabled:!!this.config.teraEnabled},turn:b.turn,turnsTaken:this.turns,phase:b.requestState,ended:b.ended,winner:b.ended?(b.winner==='Player'?'p1':b.winner==='Opponent'?'p2':'tie'):null,
      weather:b.field.weather,terrain:b.field.terrain,
      sides:sides.map(id=>({id,team:b[id].pokemon.map(creatureView),active:b[id].active.filter(Boolean).map(creatureView),
        hazards:Object.fromEntries(Object.entries(b[id].sideConditions).map(([key,val])=>[key,{layers:val.layers??1}]))})),
      requests:Object.fromEntries(sides.map(id=>[id,structuredClone(b[id].activeRequest)]))};
  }
  requiredSides():SideId[] {
    if(this.battle.ended) return [];
    return sides.filter(id=>{const req=this.battle[id].activeRequest;return !!req && !('wait' in req && req.wait);});
  }
  commit(choices:Choices) {
    if(this.battle.ended) throw Error('Battle has already ended');
    const required=this.requiredSides();
    for(const id of sides) {
      if(required.includes(id) !== Boolean(choices[id])) throw Error('Incorrect choices for '+id);
      if(!this.config.teraEnabled && choices[id] && /\bterastal(?:lize)?\b/i.test(choices[id]!)) throw Error('Terastallization is disabled on this floor');
    }
    const branch=BattleEngine.restore(this.snapshot());
    const wasMove=this.battle.requestState==='move';
    for(const id of required) {
      if(!branch.battle.choose(id,choices[id]!)) throw Error('Invalid choice for '+id+': '+(branch.battle[id].choice.error??choices[id]));
    }
    if(wasMove) branch.turns++;
    const view=branch.view();
    this.battle=branch.battle;
    this.turns=branch.turns;
    return view;
  }
}
