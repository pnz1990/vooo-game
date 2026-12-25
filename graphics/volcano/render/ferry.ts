import {moving} from '../../src/render/shadow'
import * as T from 'three'
import {TAU,V,smooth,up} from '../../src/math'
import {Carpenter,joinery} from '../../src/art/joinery'
import {axes,loft,oval} from '../../src/art/loft'
import {Draft} from '../../src/art/mesh'
import {celPaint} from '../../src/cast/paint'
import {piping} from '../../src/cast/form'
import type {Fields} from '../../src/render/field'
import {bronze,honey,indigo,sigil,teal,wheat} from '../../src/environment/keepsakes'
import type {Place} from '../game/places'
import type {Run} from '../game/run'
import {flight} from '../game/flight'

function luminous(u:Fields,heat:{value:number}){
   const m=celPaint(u,'add=C*signal;rim=.17;spice=0.;',{signal:heat})
   m.fragmentShader='uniform float signal;\n'+m.fragmentShader
   return m
}
function roundel(b:Draft,p:V,r:number,thickness:number,c:number,axis=new V(0,1,0)){
   const t=axes(axis)
   const points=Array.from({length:25},(_,i)=>new V(Math.sin(i*TAU/24)*r,0,Math.cos(i*TAU/24)*r).applyQuaternion(t).add(p))
   piping(b,points,thickness,c,6,24)
}

export function belfry(u:Fields,sun:boolean){
   const root=new T.Group(),bracket=new Draft(),wood=new Carpenter(78),rim=new Draft(),b=new Draft()
   const iron=celPaint(u,'spice=.04;rim=.15;'),heat={value:0}
   const swing=new T.Group()
   const patina=sun?0xbf5821:0x138688,sky=sun?0xff9c32:0x61edef
   loft(bracket,[[-.32,.912,.912],[.04,.86,.86],[.134,.77,.77],[.146,0,0]],0x483045,{segments:10,steps:1})
   roundel(bracket,new V(0,.08,0),.834,.035,bronze)
   for(const s of [-1,1]){
      wood.beam(new V(s*.745,-.42,0),new V(s*.68,2.234,0),.106,.122,0x794023)
      wood.beam(new V(s*.715,1.62,-.11),new V(s*.356,2.031,-.11),.072,.096,0x55323b)
      wood.lash(new V(s*.676,1.861,0),.119,.022,4)
      loft(bracket,[[.04,.165,.165],[.33,.15,.15],[.41,.171,.171],[.47,.123,.123]],indigo,
         {segments:8,origin:new V(s*.743,0,0)})
      roundel(bracket,new V(s*.735,.354,0),.151,.027,honey)
      oval(bracket,new V(s*.684,2.176,.16),.052,.052,.042,honey,{segments:10,steps:4})
      piping(bracket,[new V(s*.796,2.16,0),new V(s*.92,1.89,0),new V(s*.957,1.71,.037)],.023,wheat,5,5)
      loft(bracket,[[1.418,.075,.075],[1.69,.045,.045],[1.724,0,0]],patina,{segments:8,origin:new V(s*.957,0,.037)})
   }
   wood.beam(new V(-.99,2.123,0),new V(.99,2.123,0),.123,.159,0x613138)
   piping(bracket,[new V(-1.19,2.513,0),new V(-.71,2.378,0),new V(0,2.354,0),new V(.71,2.378,0),new V(1.19,2.513,0)],.125,indigo,7,16)
   sigil(bracket,new V(0,2.292,.151),.286,sky)
   // Put the bell's pivot at the yoke. A blow swings the entire shell.
   swing.position.y=2.013
   loft(b,[[-1.171,.51,.51],[-1.079,.459,.459],[-.949,.361,.361],[-.555,.294,.294],
      [-.37,.236,.236],[-.281,.076,.076],[-.267,0,0]],patina,{segments:28,steps:3})
   loft(b,[[-1.19,.549,.549],[-1.091,.531,.531],[-1.03,.458,.458]],bronze,{segments:28})
   roundel(b,new V(0,-.214,0),.132,.039,bronze,new V(1,0,0))
   roundel(b,new V(0,-.43,0),.277,.035,honey)
   roundel(rim,new V(0,-1.162,0),.55,.037,sky)
   roundel(b,new V(0,-.972,0),.383,.027,indigo)
   for(let i=0;i<14;i++){
      const a=TAU*i/14
      oval(rim,new V(.427*Math.sin(a),-1.033,.427*Math.cos(a)),.026,.041,.026,honey,{segments:7,steps:3})
   }
   for(const s of [-1,1])sigil(rim,new V(0,-.708,.355*s),.191,sky)
   piping(b,[new V(0,-.29,0),new V(0,-1.21,0)],.043,indigo)
   oval(rim,new V(0,-1.274,0),.122,.127,.122,honey,{segments:12,steps:6})
   piping(b,[new V(0,-1.33,0),new V(.031,-1.714,0)],.032,wheat)
   swing.add(b.mesh(iron,'Hammered bell'),rim.mesh(luminous(u,heat),'Answering chime'))
   root.add(moving(swing),wood.mesh(joinery(u),'Belfry beam'),bracket.mesh(iron,'Eaves'))
   root.userData.swing=swing;root.userData.heat=heat
   return root
}

export function pier(u:Fields){
   const root=new T.Group(),b=new Draft(),inlay=new Draft(),glow={value:0}
   loft(b,[[-.74,1.26,1.26],[-.02,1.372,1.372],[.074,1.314,1.314],[.076,0,0]],indigo,{segments:16,steps:1})
   roundel(b,new V(0,.061,0),1.306,.048,bronze)
   roundel(inlay,new V(0,.075,0),.97,.031,honey)
   for(let i=0;i<8;i++){
      const a=i*TAU/8
      oval(inlay,new V(1.125*Math.sin(a),.092,1.125*Math.cos(a)),.071,.031,.071,wheat,{segments:8,steps:4})
   }
   const flower=new Draft()
   sigil(flower,new V(),.67,wheat)
   const light=luminous(u,glow)
   const mark=flower.mesh(light,'Ferry mark')
   mark.rotation.x=-Math.PI/2;mark.position.y=.096
   root.add(b.mesh(celPaint(u),'Ferry stop'),inlay.mesh(light,'Gilded berth'),mark)
   root.userData.on=glow
   return root
}

// A paired-wing orchard skiff. Both wings stow below their hinges at the
// dock. Steering is automatic, but looking around in flight stays free.
export class Ferry{
   readonly node=new T.Group()
   private leaves:T.Group[]=[]
   private pos=new V()
   constructor(u:Fields){
      const b=new Draft(),w=new Carpenter(470),metal=new Draft()
      loft(b,[[-1.05,0,0],[-.953,.31,.5],[-.62,.764,.919],[-.187,1.116,1.326],[-.084,1.133,1.34],[-.018,1.03,1.24]],0x983a24,{segments:24})
      for(const [y,r] of [[-.936,.36],[-.61,.821],[-.135,1.139]]){
         const line=Array.from({length:25},(_,i)=>new V(Math.sin(i*TAU/24)*r,y,Math.cos(i*TAU/24)*(r+.197)))
         piping(metal,line,.061,bronze,8,28)
      }
      for(let i=-5;i<=5;i++){
         const z=i*.214,a=1.114*Math.sqrt(1-(z/1.26)**2)
         w.beam(new V(-a,-.058,z),new V(a,-.058,z),.046,.105,0xad6331,0,1)
      }
      for(const side of [-1,1]){
         const wing=new T.Group(),cloth=new Draft(),ribs=new Draft()
         wing.position.set(.84*side,-.19,0)
         for(let k=0;k<5;k++){
            const base=new V(side*.07,0,(k-2)*.266)
            const t=k%2?0x2b9e85:teal
            const end=base.clone().add(new V(side*(2.281-.19*(k-2)**2),.216+.12*k,(k-1)*.698+.1))
            const line:V[]=[]
            const start=cloth.count
            for(let i=0;i<=10;i++){
               const v=i*.1,a=Math.sin(v*Math.PI)
               const p=base.clone().lerp(end,v).addScaledVector(up,.334*a)
               line.push(p)
               const c=new T.Color(indigo).lerp(new T.Color(t),.12+.8*v)
               for(const s of [-1,0,1])cloth.point(p.clone().add(new V(-.028*s*side,-Math.abs(s)*.126*a,.485*s*a**.73)),s?c:new T.Color(0x7dceb0),s,v)
            }
            cloth.join(start,2,10)
            piping(ribs,line,.023,honey,5,10)
         }
         wing.add(cloth.mesh(celPaint(u,'wrap=.48;add=.22*C;'),'Silk wings'),ribs.mesh(celPaint(u),'Wing battens'))
         this.leaves.push(wing);this.node.add(wing)
         const curve=Array.from({length:11},(_,i)=>new V(side*Math.sin(.678+i*.171)*1.06,.314-.063*Math.sin(i*.314),-1.22*Math.cos(.678+i*.171)))
         piping(metal,curve,.049,honey,7,10)
         for(const a of [curve[0],curve[5],curve[10]])piping(metal,[a.clone().setY(-.145),a],.044,indigo)
      }
      this.node.add(b.mesh(celPaint(u),'Ferry hull'),w.mesh(joinery(u),'Flying deck'),metal.mesh(celPaint(u),'Ferry rail'))
      this.node.visible=false
   }
   draw(r:Run){
      const ride=r.trail.ride
      if(!ride?.vent.ferry){this.node.visible=false;return}
      const {vent,age,span}=ride,s=age/span
      const fly=smooth(.015,.116,s)*smooth(1,.944,s)
      this.node.visible=true
      const at=flight(this.pos,ride.from,vent,s)
      this.node.position.copy(at)
      this.node.position.y-=.37*(1-fly)
      this.node.rotation.y=ferryBearing(vent)
      const sweep=.14*Math.sin(age*3.97)*fly
      this.leaves.forEach((m,k)=>m.rotation.z=(k?1:-1)*(sweep-(1-fly)*1.28))
      this.node.scale.setScalar(fly)
   }
}
function ferryBearing(o:Place){
   return -Math.atan2(o.target!.x-o.at.x,o.at.z-o.target!.z)
}
