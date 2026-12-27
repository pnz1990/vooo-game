import * as T from 'three'
import {Draft} from '../../src/art/mesh'
import {loft} from '../../src/art/loft'
import {key,type Key} from '../../src/camera/scenes'
import {Mason} from '../../src/environment/masonry'
import {onto,sigil,type Sigil} from '../../src/environment/sigils'
import type {Bowl,Fires} from '../../src/gameplay/fire'
import type {Part} from '../../src/gameplay/parts'
import {Slider} from '../../src/gameplay/slider'
import {V,damp} from '../../src/math'
import {fireBowl,rim} from '../../src/render/flames'
import {lit} from '../../src/render/glow'
import {flames} from '../game/errands'
import type {Place} from '../game/places'
import type {Run} from '../game/run'
import {bronzeOf,ruinOf} from '../../src/render/wildwood'
import type {Isle} from '../stage/island'
import {crest} from '../stage/hill'

// The door of the temple. Four signs are cut into it, and a bowl stands before
// it for each. Whatever flame burns out there, burns up here as well.
export const signs:Sigil[]=['water','breath','stone','leaves']
const inks=[0x7fd6ff,0xb9f3d6,0xffc46a,0xb6ec6e]
const carved='base=mix(dye(vec3(.19,.165,.235)),base,min(1.,heat));add=C*heat*1.15;rim=.17;spice=0.;'
export class Gate implements Part<Place>{
   readonly bowls:Bowl[]
   readonly door:Slider<Place>
   readonly heat=signs.map(()=>({value:0}))
   /** This one is on its way: it is lit when everybody is looking. */
   private due=-1
   private beat=0
   constructor(readonly r:Run,readonly isle:Isle,readonly fires:Fires<Place>){
      const {site}=isle,{u}=site,slab=new T.Group(),m=new Mason(8,[0x8a8096]),stone=ruinOf(u),bronze=new Draft(),y=crest.y
      slab.name='Temple door'
      m.block(new V(),new V(1.27,1.56,.24),{round:.07,cells:7,chip:.6})
      const boss=new Draft()
      signs.forEach((kind,i)=>{
         const x=i%2?.56:-.56,h=i<2?.62:-.56,disc=new T.Quaternion().setFromAxisAngle(new V(1,0,0),Math.PI/2)
         loft(boss,[[0,.50,.50],[.05,.50,.50],[.075,.46,.46],[.055,.42,.42],[.055,0,0]],0x9a90a6,{origin:new V(x,h,.22),rotation:disc,segments:36,steps:2})
         const b=new Draft();sigil(b,kind,new V(x,h,.285),.31,inks[i]);const s=b.mesh(lit(u,this.heat[i],carved),'Sign of '+kind);s.userData.noClip=true;slab.add(s)
      })
      slab.add(m.mesh(stone,'Slab'),boss.mesh(stone,'Bosses'))
      const at=new V(0,y+1.50,4.86);slab.position.copy(at)
      this.door=r.trail.add(new Slider<Place>(r,site.mover(slab,o=>!o.userData.noClip),{shut:at,open:new V(0,y-1.75,4.86),when:()=>this.open,seconds:4.2}))
      this.bowls=signs.map((kind,i)=>{
         const p=new V([-4.55,-2.05,2.05,4.55][i],y,6.0),plinth=new Mason(60+i,[0x857c92,0x928799]);plinth.block(new V(p.x,y+.36,p.z),new V(.50,.44,.50),{yaw:(i-1.5)*.02,round:.09,cells:4})
         site.set(plinth.mesh(stone,'Plinth'))
         const b=new Draft();sigil(b,kind,new V(p.x,y+.40,p.z+.53),.27,inks[i],.075,o=>o,onto(plinth,new V(0,0,1)));site.show(b.mesh(lit(u,this.heat[i],carved),'Sign'))
         fireBowl(bronze,new V(p.x,y+.78,p.z),.92)
         return {id:'gate'+i,at:new V(p.x,y+.78+rim*.92,p.z),size:.92,burning:()=>this.known(i)}
      })
      site.set(bronze.mesh(bronzeOf(u),'Bowls of the gate'))
      fires.add({bowls:this.bowls});this.reset()
   }
   /** The stone a flame of the jungle stands on, with its sign, which glows as soon as it burns. */
   stand(i:number,at:V,wide=.62,yaw=0,high=.55){
      const {site}=this.isle,m=new Mason(Math.round(at.x*7+90),[0x857c92,0x928799,0x8d8496]),b=new Draft(),q=new T.Quaternion().setFromAxisAngle(new V(0,1,0),yaw)
      m.block(new V(at.x,at.y+high/2-.12,at.z),new V(wide,high/2+.12,wide),{yaw,round:.10,cells:5})
      sigil(b,signs[i],new V(0,high*.42,wide+.03).applyQuaternion(q).add(at),high*.36,inks[i],.075,p=>p.applyQuaternion(q),onto(m,new V(0,0,1).applyQuaternion(q)))
      site.set(m.mesh(ruinOf(site.u),'Pedestal'));site.show(b.mesh(lit(site.u,this.heat[i],carved),'Sign'))
   }
   private has(i:number){return this.r.journal.flags.has(flames[i][0])}
   private known(i:number){return this.has(i)&&this.due!==i}
   get lit(){return flames.filter((_,i)=>this.has(i)).length}
   get open(){return flames.every((_,i)=>this.known(i))}
   reset(){this.due=-1;this.heat.forEach((h,i)=>{h.value=this.known(i)?1:0})}
   /** It burns out there: first one sees that, and then what it does up here. */
   show(i:number,there:Key[]){
      const {r}=this,cut=there.at(-1)!.t+.01,x=this.bowls[i].at.x,y=crest.y
      this.due=i;this.beat=0;const n=this.lit
      r.trail.show({id:'gate'+i,span:cut+5.6,glide:true,cut:true,keys:[...there,
         key(cut,new V(x*.35-1.5,y+2.5,13.6),new V(x*.45,y+1.45,4.9),50,true),key(cut+2.4,new V(x*.4-.6,y+2.1,11.6),new V(x*.4,y+1.5,4.9),47),key(cut+5.6,new V(x*.4,y+2.0,10.9),new V(x*.35,y+1.55,4.9),45)],
         // It comes with the heartbeat.
         says:[{t:cut+2.2,time:5.2,text:n===4?'All four! The door is open. Let us see who has been roaring in there.':n===1?'One of four signs glows on the temple door. And did you feel that? Boom… ba-boom.':`${['','','Two','Three'][n]} of four! ${n===2?'Something under the vines is counting along.':'Only one more.'}`}]},()=>this.kindle())
      this.at=cut
   }
   private at=0
   private kindle(){
      const i=this.due;if(i<0)return
      this.due=-1;const {r}=this,o=this.bowls[i];this.fires.since.set(o.id,r.t);r.cue('ignite',o.at);r.cue('checkpoint',o.at)
   }
   step(dt:number){
      const s=this.r.trail.scene
      if(s?.id.startsWith('gate')){
         if(this.due>=0&&s.age>this.at+1.1)this.kindle()
         // Boom… ba-boom.
         if(!this.beat&&s.age>this.at+2.4){this.beat=1;this.r.cue('heartbeat',new V(0,crest.y,0))}
      }
      this.heat.forEach((h,i)=>{h.value=damp(h.value,this.known(i)?1+.12*Math.sin(this.r.t*1.7+i):0,2.4,dt)})
   }
}
