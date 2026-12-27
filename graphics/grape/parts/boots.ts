import * as T from 'three'
import {Draft} from '../../src/art/mesh'
import {key} from '../../src/camera/scenes'
import {Mason} from '../../src/environment/masonry'
import {onto,sigil} from '../../src/environment/sigils'
import type {Part} from '../../src/gameplay/parts'
import {Slider} from '../../src/gameplay/slider'
import {V,damp} from '../../src/math'
import {lit} from '../../src/render/glow'
import type {Place} from '../game/places'
import type {Run} from '../game/run'
import {ruinOf} from '../../src/render/wildwood'
import {crest,cella} from '../stage/hill'
import type {Isle} from '../stage/island'
import type {Gate} from './gate'

// The little shrine beside the temple. Two flames are enough for it, and what
// it keeps makes everything on the island half as high.
export const wanted=2
export class Boots implements Part<Place>{
   private readonly heat={value:0}
   constructor(readonly r:Run,isle:Isle,readonly gate:Gate){
      const {site}=isle,{u}=site,m=new Mason(23,[0x8a8096,0x928799,0x7d738c]),{x,n,half,deep,high}=cella,y=crest.y,at=(dx:number,dy:number,dn:number)=>new V(x+dx,y+dy,-(n+dn))
      // Two walls, one behind, and a roof that is a little too big for them.
      for(const s of [-1,1])for(let i=0;i<3;i++)m.block(at(s*(half+.17),high*(i+.5)/3,deep/2),new V(.17,high/6-.006,deep/2+.05),{yaw:m.r(-.012,.012),round:.06,cells:3,band:i===2?[.2,.86]:undefined})
      m.block(at(0,high/2,deep+.12),new V(half+.30,high/2,.18),{round:.06,cells:5})
      m.block(at(0,-.07,deep/2-.1),new V(half+.42,.10,deep/2+.36),{round:.05,cells:5})
      m.block(at(0,high+.13,deep/2),new V(half+.52,.15,deep/2+.32),{round:.09,cells:5})
      m.block(at(0,high+.42,deep/2+.05),new V(half+.16,.16,deep/2+.02),{round:.10,cells:4,band:[.2,.86]})
      m.block(at(0,high+.70,deep/2+.1),new V(half*.55,.14,deep/2-.22),{round:.10,cells:3})
      // Wings of stone on either side of the roof.
      for(const s of [-1,1])for(let i=0;i<3;i++)m.block(at(s*(half+.30+.17*i),high+.46+.20*i,-.06+.02*i),new V(.10,.24-.035*i,.07),{roll:-s*(.42+.20*i),round:.05,cells:2})
      site.set(m.mesh(ruinOf(u),'The little shrine'))
      const slab=new T.Group(),d=new Mason(9,[0x928799]),b=new Draft();slab.name='Door of the little shrine'
      d.block(new V(),new V(half-.02,high/2-.02,.11),{round:.05,cells:5,chip:.6});slab.add(d.mesh(ruinOf(u),'Slab'))
      sigil(b,'wind',new V(0,.06,.125),.44,0xbfe6ff,.075,p=>p,onto(d,new V(0,0,1)));const s=b.mesh(lit(u,this.heat,'base=mix(dye(vec3(.19,.165,.235)),base,min(1.,heat));add=C*heat*1.1;rim=.17;spice=0.;'),'Winged boot');s.userData.noClip=true;slab.add(s)
      const shut=at(0,high/2,.06)
      r.trail.add(new Slider<Place>(r,site.mover(slab,o=>!o.userData.noClip),{shut,open:shut.clone().setY(y-high/2-.06),when:()=>this.open,seconds:3.2}))
      this.reset()
   }
   get open(){return this.r.journal.flags.has('shrineOpen')}
   reset(){this.heat.value=this.r.journal.flags.has('shrineOpen')?1:0}
   step(dt:number){
      const {r,gate}=this,{trail,journal:{flags}}=r
      this.heat.value=damp(this.heat.value,this.open?.9+.1*Math.sin(r.t*1.9):gate.lit?.22:0,2.6,dt)
      if(this.open||gate.lit<wanted||trail.scene||trail.busy)return
      flags.add('shrineOpen');r.dirty=true
      const {x,n}=cella,y=crest.y,see=new V(x,y+1.1,-n)
      trail.show({id:'boots',span:5.4,glide:false,keys:[key(0,new V(x-1.5,y+1.95,-n+4.2),see,52,true),key(3.4,new V(x-.85,y+1.65,-n+3.2),see,48),key(5.4,new V(x-.7,y+1.6,-n+3.0),see,48)],
         says:[{t:.7,time:5.8,text:'And beside the temple a little shrine opens! There are wings carved on its door.'}]})
   }
}
