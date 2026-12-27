import {expect,it,vi} from 'vitest'
import {neutral} from '../src/gameplay/player'
import {V,rng} from '../src/math'
// Whoever walks over a stone goes up and down on it in a few pictures. In one it
// looks like a leap, and on the edge of a stone like trembling. The same for whoever
// rolls. All foes of all islands, with Vooo standing near each of them.
const runs:Record<string,()=>Promise<any>>={
   berry:async()=>{const m=await import('./villager'),v=new m.Villager(m.village());return v.run},
   volcano:async()=>{const {book,solids}=await import('./peak'),{Floor}=await import('../volcano/game/floor'),{Journal}=await import('../volcano/game/journal'),{Run}=await import('../volcano/game/run');return new Run(new Floor(book,solids),new Journal())},
   cherry:async()=>{const {solids}=await import('./orchard'),{Run}=await import('../cherry/game/run'),{Floor}=await import('../cherry/game/floor'),{Journal}=await import('../cherry/game/journal'),{Directory}=await import('../cherry/game/places');return new Run(new Floor(new Directory(),solids),new Journal())},
   banana:async()=>{const {Hand}=await import('./foreman'),{Journal}=await import('../banana/game/journal');return new Hand(new Journal()).run},
   grape:async()=>{const {maroon}=await import('./castaway');return maroon().run}
}
it.each(Object.keys(runs))('walks smoothly over sticks and stones: %s',async name=>{
   vi.stubGlobal('matchMedia',()=>({matches:false}))
   const run=await runs[name](),r=rng(3),still=neutral() as any,by=new Map<string,{n:number;most:number;at:string;kind:string}>();
   for(const e of run.enemies){
      for(let k=0;k<2;k++){
         try{run.trail.scene=undefined}catch{}run.spill=undefined;run.down=0;run.teaching=false;run.trading=false
         const a=r(0,6.283),d=r(2.4,6),x=e.p.x+Math.sin(a)*d,z=e.p.z+Math.cos(a)*d,y=run.floor.surface(x,z,e.p.y+1.2);if(Math.abs(y-e.p.y)>2)continue
         run.hero.set(new V(x,y+.02,z),0);const last=run.enemies.map((e:any)=>e.p.clone()),was=run.enemies.map((e:any)=>e.hit)
         for(let f=0;f<420;f++){run.hero.immune=99;run.step(still)
            run.enemies.forEach((q:any,i:number)=>{
               const side=Math.hypot(q.p.x-last[i].x,q.p.z-last[i].z),up=Math.abs(q.p.y-last[i].y)
               if(f>2&&q.hit<0&&was[i]<0&&(up>.06+1.2*side||side>.16)){const id=String(q.def?.id??i),o=by.get(id)??{n:0,most:0,at:'',kind:q.constructor.name};o.n++;const m=Math.max(up,side);if(m>o.most){o.most=m;o.at=[last[i].x,-last[i].z,last[i].y,q.p.x,-q.p.z,q.p.y].map(v=>v.toFixed(2)).join(' ')}by.set(id,o)}
               last[i].copy(q.p);was[i]=q.hit})}
      }
   }
   expect([...by].map(([id,o])=>`${o.kind} ${id}: ${o.n} steps, most ${o.most.toFixed(2)} at ${o.at}`)).toEqual([])
},900_000)
