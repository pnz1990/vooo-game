import {describe,expect,it} from 'vitest'
import {Floor} from '../volcano/game/floor'
import {Journal} from '../volcano/game/journal'
import {Directory} from '../volcano/game/places'
import {Run} from '../volcano/game/run'
import * as T from 'three'
import {V} from '../src/math'
import {earth} from '../src/world/land'
import {Solids} from '../src/world/solids'
import {lights} from '../src/render/field'
import {Works} from '../volcano/render/works'
import type {Forge} from '../volcano/render/forge'
import {Climber,crater,halls,mine,shoulder,slopes} from './climber'

// The same rock the player collides with: terrain walls, vaults, crags,
// columns and props, all in the real triangle search.
const book=new Directory(),solids=new Solids(new T.Group())
const studio={u:lights(),solids,terraces:earth(new T.MeshBasicMaterial()),scene:new T.Scene(),ash:{beat:{value:0}},
   room:{hero:{node:new T.Group()}},visibility:{register(){}},shades:{register(){}}} as unknown as Forge
new Works(studio,new Run(new Floor(book,solids),new Journal(),5))
const fresh=(checkpoint?:string,completed=0,flags:string[]=[],limit=5)=>{
   const j=new Journal()
   if(checkpoint)j.checkpoint=checkpoint
   j.completed=completed;flags.forEach(f=>j.flags.add(f))
   const run=new Run(new Floor(new Directory(),solids),j,limit)
   run.enemies.length=0
   return run
}
describe('The road up Strawblaze Volcano',()=>{
   it('crosses the slopes and wakes both seals',()=>{
      const run=fresh(undefined,0,[],1);slopes(new Climber(run))
      expect(run.journal.flags.has('smelter')).toBe(true)
      expect(run.journal.completed).toBe(1)
   })
   it('climbs the halls and leaves by the flue',()=>{
      const run=fresh('light1',1);halls(new Climber(run))
      expect(run.hero.p.x).toBeGreaterThan(34)
   })
   it('rides the rafts and the geyser',()=>{
      const run=fresh('light2',2);shoulder(new Climber(run))
      expect(run.journal.inventory.has('star2')).toBe(true)
      expect(run.journal.completed).toBe(3)
   })
   it('finds three seals under the mountain',()=>{
      const run=fresh('light3',3);mine(new Climber(run))
      expect(run.journal.flags.has('crucible')).toBe(true)
      expect(run.journal.completed).toBe(4)
   })
   it('swings over the gully to the crater',()=>{
      const run=fresh('light4',4);crater(new Climber(run))
      expect(run.journal.inventory.has('star3')).toBe(true)
      expect(run.journal.completed).toBe(5)
      expect(run.jan.phase).not.toBe('watch')
   })
   it('keeps the road above the last released lantern shut',()=>{
      const run=fresh('light1',1,['smelter'],1),still={dash:true,soft:false,jump:false,hold:false,interact:false,guard:false,bonk:false}
      let north=0
      for(let i=0;i<120*6;i++){
         run.step({...still,east:.12*Math.sin(i*.03),north:1,jump:i%70===0||i%70===30,hold:i%70<50})
         run.journal.hearts=3
         north=Math.max(north,-run.hero.p.z)
      }
      expect(north).toBeGreaterThan(48)
      expect(north).toBeLessThan(50)
      expect(run.message).toContain('still cooling')
      // Someone who does land beyond the rope can still walk back.
      run.hero.set(new V(30,run.floor.surface(30,-51,16),-51))
      for(let i=0;i<120*3;i++)run.step({...still,east:0,north:-1})
      expect(-run.hero.p.z).toBeLessThan(49.5)
   })
})
