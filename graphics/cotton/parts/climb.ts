import * as T from 'three'
import {Draft} from '../../src/art/mesh'
import {flavours,flossOf,heap} from '../../src/environment/floss'
import type {Mover} from '../../src/gameplay/matter'
import type {Part} from '../../src/gameplay/parts'
import {TAU,damp,rng,smooth} from '../../src/math'
import type {Place} from '../game/places'
import type {Run} from '../game/run'
import type {Isle} from '../stage/island'

// Clouds of floss lie on the air over the west of the lake, one above the other. They carry, but not for long: whoever
// stands on one sinks with it. And in the rain there are none at all.
export const clouds=[
   {x:-23.8,n:-8.0,y:3.9,r:1.45},{x:-20.2,n:-5.2,y:5.0,r:1.35},{x:-16.2,n:-6.8,y:6.2,r:1.35},{x:-13.4,n:-10.2,y:7.4,r:1.3},{x:-9.4,n:-9.4,y:8.6,r:1.35},
   {x:-6.8,n:-5.8,y:9.8,r:1.25},{x:-9.4,n:-2.2,y:11.0,r:1.3},{x:-13.6,n:-1.2,y:12.2,r:1.25},{x:-17.6,n:-2.8,y:13.4,r:1.3},{x:-20.4,n:-6.6,y:14.5,r:2.3}
] as const
export const nest=clouds[clouds.length-1],sinks=.85
export class Climb implements Part<Place>{
   readonly movers:Mover[]
   private readonly low=clouds.map(()=>0)
   private readonly dip=clouds.map(()=>0)
   private told=false
   constructor(readonly r:Run,isle:Isle){
      const {site}=isle,{u}=site,floss=flossOf(u,'thin=.8;add+=base*.06;'),inks=['cream','rose','lilac','cream','mint','rose','cream','lilac','rose','cream'] as const
      this.movers=clouds.map((c,i)=>{
         const w=rng(910+i*13),d=new Draft(),R=c.r,balls=[{x:0,y:-.73*R,z:0,r:.78*R}];for(let k=0;k<7;k++){const a=k/7*TAU+w(-.2,.2),r=w(.36,.50)*R;balls.push({x:Math.cos(a)*(R-r*.62),y:-r*.86+w(-.05,.03),z:Math.sin(a)*(R-r*.62),r})}
         for(let k=0;k<4;k++){const a=k*1.7+w(),r=w(.34,.46)*R;balls.push({x:Math.cos(a)*R*.42,y:-r*.93,z:Math.sin(a)*R*.42,r})}
         heap(d,balls,flavours[inks[i]],{seed:40+i,from:3,rough:.7})
         const g=new T.Group();g.name='Cloud to stand on '+(i+1);g.add(d.mesh(floss,'Cloud of floss'));g.position.set(c.x,c.y,-c.n);g.userData.noClip=true
         // One stands on something flat inside of it, and not on the bumps.
         const disc=new T.Mesh(new T.CylinderGeometry(R*.98,R*.7,.5,40).translate(0,-.25,0));disc.name='What carries';disc.visible=false;g.add(disc);const m=site.mover(g,o=>o===disc);return m
      })
   }
   reset(){this.low.fill(0);this.dip.fill(0)}
   get by(){const {p}=this.r.hero;return Math.hypot(p.x+15.5,p.z-6)}
   before(dt:number){
      const {r}=this,wet=r.weather.fall,gone=smooth(.25,.7,wet)
      if(this.by>46)return
      this.movers.forEach((m,i)=>{
         const c=clouds[i],on=r.floor.stood===m;m.on=gone<.6
         if(on&&r.hero.touchdown<.06)this.dip[i]=1
         this.low[i]=on?this.low[i]+(i===clouds.length-1?.12:sinks)*dt:Math.max(0,this.low[i]-1.5*dt);this.dip[i]=damp(this.dip[i],0,3.4,dt)
         m.root.position.y=c.y-this.low[i]-.20*this.dip[i]*Math.cos((1-this.dip[i])*7)+.06*Math.sin(r.t*.8+i*1.7);m.root.scale.setScalar(Math.max(.02,1-gone));m.root.visible=gone<.98
      })
      if(!this.told&&this.movers.includes(r.floor.stood!)){this.told=true;r.speak('It carries us! But it sinks. Go on, quickly!',3)}
   }
}
