import * as T from 'three'
import {loft,type Lathe} from '../art/loft'
import {Draft} from '../art/mesh'
import {ring,sweep} from '../art/sweep'
import {V,clamp,damp,smooth} from '../math'
import type {Fields} from '../render/field'
import {celPaint} from './paint'
import type {Vooo} from './vooo'

// The Wind Boots: a white wing at each ankle, and one more leap in the air. The
// wings are pieces of their own, so that they can beat.
const feathers=[.150,.146,.130,.104,.074]
/** One wing for the side s, its root at the origin, spread backwards and up. */
function wing(s:number){
   const b=new Draft(),ink=new T.Color(),wide=[.006,.017,.021,.016,.003]
   feathers.forEach((long,i)=>{
      const a=1.12-i*.36,way=new V(0,Math.sin(a),-Math.cos(a)),foot=new V(s*.004,.010-i*.007,-.004*i)
      ink.set(i%2?0xe3eaf6:0xfdfbf4)
      // Flat, bent outwards a little, and each lies half over the next.
      sweep(b,wide.map((w,k)=>{const f=k/4;return ring(foot.clone().addScaledVector(way,long*f).add(new V(s*(.030*Math.sin(f*2.3)+.004*i),-.022*f*f,0)),w*.24+.0014,w)}),ink,{sides:8,divisions:10,initial:new V(1,0,0)})
   })
   loft(b,[[-.016,0,0],[-.016,.009,.009],[-.006,.019,.019],[.006,.019,.019],[.016,.009,.009],[.016,0,0]],0xe8b45e,{segments:14,steps:2})
   return b
}
const down=(u:Fields)=>celPaint(u,'rim=.44;wrap=.2;')
export class Wings{
   readonly pair:{g:T.Group;s:number}[]=[]
   private was=0;private open=0
   constructor(u:Fields,hero:Vooo){
      const m=down(u)
      for(const {sign:s,ankle} of hero.rig.limbs){
         const g=new T.Group();g.name='Wing at the ankle';g.add(wing(s).mesh(m,'Wing'));g.position.set(s*.052,.052,-.012)
         ankle.add(g);this.pair.push({g,s})
      }
   }
   /** `leap` is how long ago he last kicked off from thin air. */
   render(t:number,leap:number,air:boolean){
      const dt=clamp(t-this.was,0,.1);this.was=t
      this.open=damp(this.open,air?1:0,air?15:5,dt)
      const {open}=this,flap=leap<.55?Math.sin(leap*34)*.62*smooth(.55,.08,leap):0
      for(const {g,s} of this.pair){g.rotation.set(-.62*(1-open)+.04*Math.sin(t*2.3+s),s*(.16+.74*open+flap),0);g.scale.setScalar(.86+.30*open)}
   }
}
/** The pair as it lies in a chest, about a hand and a half wide. */
export function windBoots(u:Fields){
   const g=new T.Group(),b=new Draft(),plume=down(u)
   for(const s of [-1,1]){
      const x=s*.078,at=(r:number[][])=>r.map(([y,w,d,z=0])=>[y,w,d,x,z] as Lathe),put=(r:number[][],ink:number,flatten=1)=>loft(b,at(r),ink,{segments:28,steps:2,flatten})
      put([[-.100,0,0,.03],[-.100,.050,.086,.03],[-.084,.055,.091,.03],[-.078,.049,.085,.03]],0xf2e4c4,.8)
      put([[-.080,.049,.084,.03],[-.052,.052,.086,.031],[-.022,.048,.070,.014],[0,.045,.052],[.045,.046,.049],[.085,.050,.053],[.106,.055,.058],[.112,.052,.055],[.104,.044,.047],[.02,.038,.040]],0x4a86c8)
      put([[.074,.051,.054],[.084,.059,.062],[.104,.061,.064],[.113,.054,.057]],0xf6ead0)
      put([[-.006,.047,.055],[.004,.052,.059],[.018,.051,.056],[.026,.046,.051]],0xe2a44c)
      const w=wing(s).mesh(plume,'Wing');w.position.set(x+s*.052,.030,.010);w.rotation.set(-.10,s*-1.18,0);g.add(w)
   }
   g.add(b.mesh(celPaint(u,'spice=.35;rim=.3;'),'Boots'));g.name='Wind Boots'
   return g
}
