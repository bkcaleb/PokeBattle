import {BattleEngine, testRoster as r} from '../src';
const engine = BattleEngine.create({format:'singles',seed:[1,2,3,4],damageRoll:92,player:[r.bulbasaur],enemy:[r.squirtle]});
const branch=BattleEngine.restore(engine.snapshot());
engine.commit({p1:'move 1',p2:'move 1'});
branch.commit({p1:'move 1',p2:'move 1'});
if (JSON.stringify(engine.view()) !== JSON.stringify(branch.view())) throw Error('Browser restoration mismatch');
(globalThis as typeof globalThis & {__battleSmoke?:string}).__battleSmoke='PASS';
