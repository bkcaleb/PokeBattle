import {describe,it,expect} from 'vitest';
import {BattleEngine, testRoster as r, type BattleConfig} from '../src';
const config=(overrides:Partial<BattleConfig>={}):BattleConfig=>({
 format:'singles',seed:[1,2,3,4],damageRoll:92,
 player:[r.pikachu,r.bulbasaur],enemy:[r.squirtle,r.charmander],...overrides
});
const attack={p1:'move 1',p2:'move 1'};
const teamHp=(e:BattleEngine)=>e.view().sides.map(s=>s.team.map(p=>p.hp));
describe('PokeBattle headless engine',()=>{
 it('initializes level 50 and a twelve-member development roster',()=>{
   expect(Object.keys(r)).toHaveLength(12);
   const e=BattleEngine.create(config());
   expect(e.view().phase).toBe('move');
   expect(e.view().sides.flatMap(s=>s.team).every(p=>p.level===50)).toBe(true);
   expect(e.view().sides[0].team[0].moves.length).toBe(4);
 });
 it('rejects duplicate species and invalid fixed rolls',()=>{
   expect(()=>BattleEngine.create(config({player:[r.pikachu,r.pikachu]}))).toThrow(/Duplicate/);
   expect(()=>BattleEngine.create(config({damageRoll:101}))).toThrow(/Damage roll/);
 });
 it('restarts deterministically',()=>{
   const e=BattleEngine.create(config());
   e.commit(attack);const hp=teamHp(e);
   const restarted=e.restart();restarted.commit(attack);
   expect(teamHp(restarted)).toEqual(hp);
   expect(restarted.view()).toEqual(e.view());
 });
 it('honors floor-specific fixed rolls',()=>{
   const low=BattleEngine.create(config({player:[r.bulbasaur],enemy:[r.charmander],damageRoll:85}));
   const high=BattleEngine.create(config({player:[r.bulbasaur],enemy:[r.charmander],damageRoll:100}));
   low.commit(attack);high.commit(attack);
   expect(low.view().sides[1].team[0].hp).toBeGreaterThan(high.view().sides[1].team[0].hp);
 });
 it('sets absolute HP, status, weather, terrain, and hazard layers',()=>{
   const e=BattleEngine.create(config({start:{p1:[{slot:1,hp:60,status:'brn'}],weather:'raindance',terrain:'electricterrain',hazards:{p2:{stealthrock:true,spikes:3,toxicspikes:2}}}}));
   const v=e.view();expect(v.sides[0].team[0]).toMatchObject({hp:60,status:'brn'});
   expect(v.weather).toBe('raindance');expect(v.terrain).toBe('electricterrain');
   expect(v.sides[1].hazards).toMatchObject({stealthrock:{layers:1},spikes:{layers:3},toxicspikes:{layers:2}});
   expect(BattleEngine.restore(e.snapshot()).view()).toEqual(v);
 });
 it('branches with independent state and preserves deterministic damage policy',()=>{
   const e=BattleEngine.create(config());const saved=e.snapshot();
   const a=BattleEngine.restore(saved), b=BattleEngine.restore(saved), c=BattleEngine.restore(saved);
   a.commit(attack);b.commit(attack);c.commit({p1:'move 2',p2:'move 1'});
   expect(a.view()).toEqual(b.view());expect(teamHp(a)).not.toEqual(teamHp(c));
   expect(e.view().turnsTaken).toBe(0);
 });
 it('rejects invalid enemy action without mutating live state',()=>{
   const e=BattleEngine.create(config());const before=e.snapshot();
   expect(()=>e.commit({p1:'move 1',p2:'move 99'})).toThrow(/Invalid choice/);
   expect(e.snapshot()).toEqual(before);
 });
 it('supports doubles targeting',()=>{
   const e=BattleEngine.create(config({format:'doubles'}));
   expect(e.view().sides[0].active).toHaveLength(2);
   e.commit({p1:'move 1 1, move 1 2',p2:'move 1 1, move 1 2'});
   expect(e.view().turnsTaken).toBe(1);
 });
 it('handles forced switches, counting the fight turn only once',()=>{
   const e=BattleEngine.create(config({start:{p2:[{slot:1,hp:1}]}}));
   e.commit(attack);
   expect(e.view().phase).toBe('switch');expect(e.requiredSides()).toEqual(['p2']);
   e.commit({p2:'switch 2'});
   expect(e.view().turnsTaken).toBe(1);expect(e.view().sides[1].active[0].species).toBe('Charmander');
 });
 it('reports victory and blocks subsequent moves',()=>{
   const e=BattleEngine.create(config({enemy:[r.squirtle],start:{p2:[{slot:1,hp:1}]}}));
   e.commit(attack);expect(e.view()).toMatchObject({ended:true,winner:'p1',turnsTaken:1});
   expect(()=>e.commit(attack)).toThrow(/already ended/);
   expect(e.log().some(l=>l.includes('|win|Player'))).toBe(true);
   expect(BattleEngine.restore(e.snapshot()).view()).toEqual(e.view());
 });
 it('gates terastallization',()=>{
   const e=BattleEngine.create(config());expect(()=>e.commit({p1:'move 1 terastallize',p2:'move 1'})).toThrow(/disabled/);
   expect(()=>e.commit({p1:'move 1 terastal',p2:'move 1'})).toThrow(/disabled/);
   const enabled=BattleEngine.create(config({teraEnabled:true}));
   enabled.commit({p1:'move 1 terastallize',p2:'move 1'});
   expect(enabled.view().sides[0].team[0].terastallized).toBe('Electric');
 });
 it('loads all twelve development presets in legal-size teams',()=>{
   const roster=Object.values(r);
   const e=BattleEngine.create(config({player:roster.slice(0,6),enemy:roster.slice(6)}));
   expect(e.view().sides.map(s=>s.team.length)).toEqual([6,6]);
 });
 it('keeps rendering reads side-effect free',()=>{
   const e=BattleEngine.create(config());
   const before=e.snapshot();
   e.view();e.view();e.log();
   expect(e.snapshot()).toEqual(before);
 });
 it('does not mutate inputs and never shares view objects',()=>{
   const input=config();const e=BattleEngine.create(input);
   input.damageRoll=85;
   const v=e.view();v.sides[0].team[0].hp=0;
   expect(e.view().sides[0].team[0].hp).toBeGreaterThan(0);
   expect(e.snapshot().config.damageRoll).toBe(92);
 });
});
