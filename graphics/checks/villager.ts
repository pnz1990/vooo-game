import {expect} from 'vitest'
import * as T from 'three'
import {V} from '../src/math'
import {basin,obstructions} from '../src/world/basin'
import {earth,pathAt} from '../src/world/land'
import {lodge} from '../src/world/lodge'
import {trail} from '../src/world/trail'
import {Solids} from '../src/world/solids'
import type {Gallery} from '../src/render/gallery'
import {Garden} from '../berry/render/garden'
import {Directory,place} from '../berry/game/places'
import {Floor} from '../berry/game/floor'
import {neutral} from '../src/gameplay/player'
import {Journal} from '../src/gameplay/journal'
import {Run,range} from '../berry/game/run'
import {cavern,hillRoad} from '../berry/stage/hill'
import {fieldTrack} from '../berry/stage/fields'
import {limbs,woodland} from '../berry/stage/canopy'
import {crestRoad,strand} from '../berry/stage/cascade'
import {dell,divide} from '../berry/stage/highlands'
import {court,janRing} from '../berry/stage/royal'

// Somebody who plays Berry Village by its real walls, rocks and houses.
export const village=()=>{
   const book=new Directory(),u={},solids=new Solids(basin(u))
   const world={u,solids,way:trail(u,solids),bough:new T.Group(),inn:lodge(u),terraces:earth(new T.MeshBasicMaterial()),
      scene:new T.Scene(),room:{hero:{node:new T.Group()}},visibility:{register(){},subdivide(){}},shades:{register(){}}}
   const floor=new Floor(book,solids,obstructions)
   new Garden(world as unknown as Gallery,new Run(floor))
   return floor
}
export class Villager{
   run:Run
   deepest=0
   private bound=new V()
   /** With `run` he plays one that is there already, before a picture for instance. */
   constructor(readonly floor:Floor,page?:object,run?:Run){this.run=run??this.wake(page)}
   private wake(page?:object){return new Run(new Floor(this.floor.book,this.floor.rock,obstructions),page?new Journal(page as never):undefined)}
   get hero(){return this.run.hero}
   get where(){const {p}=this.hero;return [p.x,-p.z,p.y].map(v=>+v.toFixed(1))}
   get book(){return this.floor.book}
   // Close the game, and open it again.
   reload(){this.run=this.wake(JSON.parse(JSON.stringify(this.run.journal.snapshot())))}
   next(o:Partial<ReturnType<typeof neutral>>={}){
      this.run.step({...neutral(),...o})
      this.deepest=Math.max(this.deepest,this.run.floor.contact!.penetration(this.hero.p))
   }
   wait(s:number,o:Partial<ReturnType<typeof neutral>>={}){for(let i=0;i<s*120;i++)this.next(o)}
   walk(dest:V|string,hops:number[]=[],stop=.27,o:{avoid?:boolean;guard?:boolean}={}){
      const to=typeof dest==='string'?this.book.get(dest).at:dest,h=this.hero
      // Lands first, on the spot he was making for, before a leap that counts.
      for(let i=0;hops.length&&!h.grounded&&i<120;i++){const b=this.bound,d=Math.max(.3,range(h.p,b));this.next({east:(b.x-h.p.x)/d,north:(h.p.z-b.z)/d,hold:true})}
      this.bound=to
      // Runs up against a chest or a post: a step to one side, then to the other.
      let best=Infinity,stale=0,aside=0,side=1
      for(let i=0;i<700&&range(h.p,to)>stop;i++){
         const d=range(h.p,to)
         if(d<best-.02){best=d;stale=0}else if(++stale===90){aside=45;side=-side;stale=-45}
         const turn=aside-->0?side*1.35:0,ex=(to.x-h.p.x)/d,nx=(h.p.z-to.z)/d
         const bite=o.avoid!==false&&h.grounded&&this.run.enemies.some(e=>e.def.kind==='bite'&&e.hit<0&&e.p.distanceTo(h.p)<1.95)
         this.next({east:ex*Math.cos(turn)+nx*Math.sin(turn),north:nx*Math.cos(turn)-ex*Math.sin(turn),hold:true,guard:!!o.guard,jump:bite||hops.includes(i)})
      }
      expect(range(h.p,to),`stands at ${this.where} on the way to ${typeof dest==='string'?dest:[to.x.toFixed(1),(-to.z).toFixed(1)]}`).toBeLessThanOrEqual(stop)
   }
   act(id:string,stop:number){this.walk(id,[],stop);for(let i=0;i<240&&!this.hero.grounded;i++)this.next();this.wait(.25);expect(this.run.near?.id).toBe(id);this.next({interact:true})}
   open(id:string,stop:number){
      this.act(id,stop)
      expect(this.run.journal.flags.has(id),'opens '+id).toBe(true)
      this.wait(.3)
   }
   sing(){expect(this.run.teaching).toBe(true);this.run.teaching=false;this.run.remember();this.wait(1.1)}
   // A beetle on the last step throws him up, and a lantern is lit by whoever stands before it.
   lit(n:number){for(let i=0;i<240&&!this.hero.grounded;i++)this.next();this.wait(.45);expect(this.run.journal.completed,`has lit ${n}, at ${this.where}`).toBe(n)}
}
export const meadow=(v:Villager)=>{
   for(const n of [5.5,7,10,12,14,17,19,21,23.61])v.walk(new V(pathAt(n).x,0,-n))
   v.walk(new V(pathAt(26).x,0,-26),[0,37])
   for(const n of [28,32,34,37,41])v.walk(new V(pathAt(n).x,0,-n))
   v.lit(1)
}
const road=(n:number)=>place(hillRoad(n),n),cave=(n:number)=>place(cavern(n),n)
export const hill=(v:Villager,vault=true)=>{
   v.open('shield',1.14)
   for(const n of [45.31,46.22,47.5,48.53,49.92,51.58,53.1])v.walk(road(n),[],.28,{guard:n>=46.22})
   if(vault){
      v.walk('wind1',[],.38);v.wait(2.2)
      v.walk('cloud');v.wait(.35);expect(v.run.journal.flags.has('cloud')).toBe(true)
      for(const n of [55.3,53,51.6,49.4,47.5,46.11,45.44])v.walk(road(n))
      v.walk('fire',[],.89)
      for(const n of [47.24,49.38,51.02,53.4,55.81])v.walk(cave(n),[],.28,{guard:true})
      expect(v.run.journal.flags.has('veil2')).toBe(true)
      v.open('treasury',.96)
      for(const n of [58.32,60.17])v.walk(cave(n))
      v.wait(.24);expect(v.run.seeds).toBe(1)
      for(const n of [58.32,55.81,53.4,51.02,49.38,47.24,45.44])v.walk(cave(n))
      for(const n of [46.11,47.5,49.4,51.6,53.1])v.walk(road(n),[],.28,{guard:true})
   }
   for(const n of [54.13,55.21,56.39,58.43,60,62.91,64.4,66.07,67.9])v.walk(road(n),[],.28,{guard:n>=58&&n<=60})
   v.walk('light2',[],.81);v.lit(2)
}
const low=(x:number)=>place(x,fieldTrack(x))
export const fields=(v:Villager)=>{
   v.open('melodica',.84)
   for(const x of [44.34,46.65,48.63,50.22,51.56,52.54])v.walk(low(x))
   v.walk(low(52.825),[],.083);v.walk(low(56.863),[0,35])
   for(const x of [58.18,60.71,63.91,64.86,65.753])v.walk(low(x))
   v.walk(low(65.887),[],.083);v.walk(low(69.817),[0,35])
   for(const x of [71.44,73.49,76,78.66,81.74,84.271])v.walk(low(x))
   v.walk('light3',[],.84);v.lit(3)
}
export const canopy=(v:Villager,climb=true)=>{
   v.act('tablet',1.383);v.sing()
   for(const s of [4.96,6.827,8.31])v.walk(woodland.at(s))
   if(climb){
      v.walk('wind2',[],.48);v.wait(1.89)
      for(const s of [2.39,4.14,5.82])v.walk(limbs[0].at(s))
      for(const limb of limbs.slice(1)){
         v.walk(limb.at(.776),[0,34])
         for(const s of [2.391,limb.length-.16])v.walk(limb.at(s))
      }
      v.wait(.4);expect(v.run.journal.inventory.has('seed2')).toBe(true)
   }else for(const s of [10,12.24,14.3])v.walk(woodland.at(s))
   for(const s of [17.43,19.6,21.18,23,25,27,29,31.41])v.walk(woodland.at(s))
   v.walk('bluecap',[],.68)
   for(const s of [35.78,37.92,39.83,41.91])v.walk(woodland.at(s))
   v.open('bounty',1.01)
   for(const s of [44.21,46.46,48.87])v.walk(woodland.at(s))
   v.walk('light4',[],.83);v.lit(4)
}
export const falls=(v:Villager)=>{
   for(const s of [2.11,4.47,6.52,8.29])v.walk(strand.at(s,s>6?-.54:0))
   v.walk('lily',[],.64);v.walk(place(68.88,95.446));v.walk(place(66.657,94.861));v.walk('valve');v.wait(.38)
   expect(v.run.trail.canRide(v.book.get('wind3'))).toBe(true)
   for(const s of [18.845,21.488,24.143,26.98,29.379,31.558])v.walk(strand.at(s))
   v.walk('wind3',[],.61);v.wait(4.2)
   for(const s of [1.917,3.74,5.684,7.183,9.279,11.207,12.768])v.walk(crestRoad.at(s))
   v.walk(crestRoad.at(13.938),[],.055);v.walk(crestRoad.at(17.966),[0,34])
   for(const s of [19.477,21.571,23.414,25.496])v.walk(crestRoad.at(s))
   v.walk('light5',[],.948);v.lit(5)
}
export const highland=(v:Villager)=>{
   const along=(...a:number[])=>a.forEach(s=>v.walk(divide.at(s)))
   along(2.1,4.73);v.walk(divide.at(6.336),[],.08);v.walk(divide.at(10.37),[0,34]);along(12,15,18,21,23)
   v.walk('wind4',[],.92);v.wait(2.83);along(36,39,42,45,47)
   v.walk('wind5',[],.92);v.wait(2.2);v.walk('sun');v.walk(place(-3,153))
   expect(v.run.journal.inventory.has('seed3')).toBe(true)
   v.walk('down5',[],.89);v.wait(.2);v.next({interact:true});v.wait(2.3)
   for(const s of [0,2,4,6])v.walk(dell.at(s))
   v.walk('moon');expect(v.run.journal.flags.has('moon')).toBe(true)
   for(const s of [10,12,13,14,15.6])v.walk(dell.at(s))
   expect(v.run.journal.flags.has('garden')).toBe(true)
   along(60,63,66,69.42);v.lit(6)
}
export const terraces=(v:Villager)=>{
   for(const s of [1.63,3.61,5.821,7.893,10.04,12.37,14.56,17.212,19.418,21.791,23.568,26.589,28.771,30.943,32.31,34.35])v.walk(court(s))
   v.lit(7)
   v.open('rest',1.384)
   for(const s of [36.5,38.5,40.69])v.walk(court(s))
   for(let i=0;i<240&&!v.hero.grounded;i++)v.next()
   v.wait(.29);expect(v.run.near?.id).toBe('songGate');v.next({interact:true});v.sing()
}
export const guardian=(v:Villager)=>{
   for(const s of [42.31,45,46.662])v.walk(court(s))
   v.walk(new V(janRing.x,janRing.y,-94.75),[],.19)
   const {run:r,hero:h}=v,{jan}=r
   expect(jan.story).toBe('before');jan.proceed()
   for(let i=0;i<120*60&&jan.phase!=='after';i++){
      if(jan.phase==='bow'){
         const d=Math.max(.001,range(h.p,jan.p))
         v.next({hold:true,jump:h.grounded&&d<1.78,east:(jan.p.x-h.p.x)/d,north:(h.p.z-jan.p.z)/d})
      }else v.next(jan.phase==='warn'||jan.phase==='leap'?{guard:true}:{})
   }
   expect(jan.story).toBe('after');jan.proceed()
   v.walk(jan.gift,[],.53,{avoid:false});v.wait(.25)
   expect(r.journal.flags.has('memory')).toBe(true)
   v.walk('keeper',[],1.832,{avoid:false});v.wait(.25)
   expect(r.showEnd).toBe(true)
}
