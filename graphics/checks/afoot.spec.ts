import {describe,expect,it} from 'vitest'
import {neutral} from '../src/gameplay/player'
import {tick,type Orders} from '../cherry/game/run'
import {rimOf,shelfHall,shelfTrunk} from '../cherry/stage/shelves'
import {brittle,gapOf,inGap,seat} from '../cherry/stage/heartwood'
import {limbs} from '../cherry/stage/hollows'
import {deckOf,paths} from '../cherry/stage/isles'
import {V} from '../src/math'
import {fresh} from './orchard'

// What looks like a way is one: nobody needs a jump on a path, a bridge or a
// stair, in the middle or along the edge, up or down.
const open=['sling','cloudBell','pondBell','highBell','orchardGate','sawGate','sawHollows','rootDoor']
type Spot=[x:number,n:number,y:number]
const along=(road:{length:number;at(s:number):V},from=0,to=road.length):Spot[]=>Array.from({length:Math.ceil((to-from)/.5)+1},(_,i)=>{const p=road.at(Math.min(to,from+i*.5));return [p.x,-p.z,p.y]})
const door=gapOf.get('rootDoor')!
// The rides at the ends of some paths carry him off, so those stop short.
const ways:[name:string,line:Spot[],offs:number[]][]=[
   ...(['lamp','root','ascent','meadow','slab','mill'] as const).filter(k=>k in paths).map((k):[string,Spot[],number[]]=>[k,along(paths[k],1,paths[k].length-(k==='mill'?3:1)),[0,.5,-.5]]),
   ...['lampBridge','rootBridge','plankBridge','meadowSteps','deckStair'].map((k):[string,Spot[],number[]]=>[k,along(deckOf.get(k)!.road,.3,deckOf.get(k)!.road.length-.3),[0,.5,-.5]]),
   ...limbs.filter(o=>!o.needs&&o.id!=='spiral').map((o):[string,Spot[],number[]]=>[o.id,along(o.road,.6,o.road.length-.6),[0,.35,-.35]]),
   ['stair into the trunk',Array.from({length:33},(_,i):Spot=>{const p=inGap(door,0,22-i*.5,46);return [p.x,-p.z,p.y]}),[0,.6,-.6]]
]
const at=(p:V)=>p.toArray().map(v=>v.toFixed(2)).join(' ')
describe('On foot',()=>{
   it.each(ways)('%s can be walked both ways without a jump',(_,line,offs)=>{
      const run=fresh('trunkLight',2,open,3),h=run.hero,bad:string[]=[]
      for(const back of [false,true])for(const off of offs){
         const way=back?[...line].reverse():line,shift=(k:number):[number,number]=>{
            const a=way[Math.max(0,k-1)],b=way[Math.min(way.length-1,k+1)],l=Math.hypot(b[0]-a[0],b[1]-a[1])||1,s=back?-off:off
            return [way[k][0]-(b[1]-a[1])/l*s,way[k][1]+(b[0]-a[0])/l*s]
         }
         const [x,n]=shift(0)
         run.trail.reset();run.spill=undefined;run.down=0
         h.set(new V(x,run.floor.surface(x,-n,way[0][2]+.7),-n),0)
         let k=1,t=0,stuck=0,air=0
         const most=line.length*.5/4+5
         while(k<way.length&&t<most&&stuck<.6&&!run.spill){
            const [px,pn]=shift(k),dx=px-h.p.x,dn=pn+h.p.z,d=Math.hypot(dx,dn)
            if(d<.34){k++;continue}
            const was=h.p.clone(),o=neutral() as Orders;o.east=dx/d;o.north=dn/d
            run.step(o);run.journal.hearts=3;t+=tick
            stuck=h.p.distanceTo(was)<.003?stuck+tick:0
            if(!h.grounded)air+=tick
         }
         if(k<way.length)bad.push(`${back?'back':'there'} ${off}: stopped at ${at(h.p)}`)
         else if(air>.45)bad.push(`${back?'back':'there'} ${off}: ${air.toFixed(2)} s in the air`)
      }
      expect(bad).toEqual([])
   },30000)
   it('holds him on every shelf and flake, right out to the brim',()=>{
      const run=fresh('trunkLight',2,[...open,'sealLight'],3),lost:string[]=[]
      const pads:[string,V,(dx:number,dn:number)=>number][]=[...shelfHall.map((g,i):[string,V,ReturnType<typeof rimOf>]=>['hall '+i,g.at,rimOf(g)]),...shelfTrunk.map((g,i):[string,V,ReturnType<typeof rimOf>]=>['trunk '+i,g.at,rimOf(g)]),
         ...brittle.map(([d,r,y,w],i):[string,V,()=>number]=>['flake '+i,seat(d,r,y),()=>w])]
      for(const [name,p,rim] of pads)for(let k=0;k<12;k++){
         const a=k*Math.PI/6,dx=Math.sin(a),dn=Math.cos(a),r=Math.min(1.6,rim(dx,dn))-.08,x=p.x+dx*r,z=p.z-dn*r
         if(Math.abs(run.floor.land(x,z,p.y+.3)-p.y)>.12)lost.push(`${name} at ${k*30}`)
      }
      expect(lost).toEqual([])
   })
})
