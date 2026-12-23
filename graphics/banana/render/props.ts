import * as T from 'three'
import {V,TAU,mix,smooth} from '../../src/math'
import type {Fields} from '../../src/render/field'
import {lit} from '../../berry/render/glow'
import {Smith,brass,copper,cream,dark,iron,steel} from '../stage/smith'
import type {Paints} from './paints'

// What one can put a hand to in the factory. All of it is a size too big, as
// if it had been made for somebody who counts in tons.
const red=0xb23a26,o=(x:number,y:number,z:number)=>new V(x,y,z),X=new V(1,0,0),Y=new V(0,1,0),Z=new V(0,0,1)
export interface Switch extends T.Group{userData:{throw:(f:number)=>void;heat:{value:number}}}
// A knife switch as tall as Vooo. Up is off. Down is on.
export function knifeSwitch(u:Fields,p:Paints){
   const root=new T.Group(),s=new Smith(61),arm=new Smith(62),lamp=new Smith(63),heat={value:0}
   s.solid(o(0,.1,-.05),X,Y,Z,.62,.1,.42,iron);s.solid(o(0,.95,-.18),X,Y,Z,.5,.78,.12,0x5d6a63);s.solid(o(0,.95,-.05),X,Y,Z,.40,.66,.03,cream)
   for(const k of [-1,1]){
      s.solid(o(.45*k,.95,-.02),X,Y,Z,.045,.80,.05,brass)
      // Jaws above and below, for the blades to go into.
      for(const y of [.5,1.42])for(const e of [-1,1])s.solid(o(.2*k+.045*e,y,.09),X,Y,Z,.016,.10,.10,copper)
      s.solid(o(.2*k,.96,.05),X,Y,Z,.06,.09,.07,copper)
      arm.solid(o(.2*k,.31,.0),X,Y,Z,.022,.31,.05,copper)
   }
   s.drum(o(-.30,.96,.10),o(.30,.96,.10),.035,dark,{sides:8})
   arm.solid(o(0,.60,.0),X,Y,Z,.25,.045,.045,dark);arm.drum(o(0,.60,0),o(0,.80,.05),.03,dark,{sides:8});arm.drum(o(-.21,.83,.055),o(.21,.83,.055),.062,red,{sides:12});for(const k of [-1,1])arm.drum(o(.21*k,.83,.055),o(.25*k,.83,.055),.075,brass,{sides:12})
   s.lathe(0,.18,[[.17,1.73],[.17,1.80],[.12,1.82]],brass,14);lamp.lathe(0,.18,[[.125,1.80],[.14,1.88],[.11,1.99],[.05,2.04],[0,2.05]],0x9ff0a0,14)
   const lever=new T.Group();lever.position.set(0,.96,.10);lever.add(arm.mesh(p.iron,'Lever'))
   root.add(s.mesh(p.iron,'Switch'),lever,lamp.mesh(lit(u,heat,'base=C*mix(.30,.8,min(1.,heat));add=C*C*heat;rim=.3;spice=0.;'),'Switch light'))
   root.userData.heat=heat
   root.userData.throw=(f:number)=>{lever.rotation.x=mix(.42,Math.PI-.42,f)}
   return root as unknown as Switch
}
// A round target on the factory wall with an arrow across it. Its middle is
// what a pebble flies at. Whichever way it points, that way the first belt runs.
export function paddle(p:Paints,u:Fields){
   const root=new T.Group(),s=new Smith(71),a=new Smith(72),turn=new T.Group(),glow=new Smith(73),heat={value:0}
   s.drum(o(0,0,-.42),o(0,0,-.16),1.16,steel,{sides:28});s.drum(o(0,0,-.17),o(0,0,-.10),1.02,cream,{sides:28});s.drum(o(0,0,-.11),o(0,0,-.07),.74,red,{sides:26});s.drum(o(0,0,-.08),o(0,0,-.045),.44,cream,{sides:22})
   for(let i=0;i<8;i++){const g=i/8*TAU;s.drum(o(Math.cos(g)*1.09,Math.sin(g)*1.09,-.17),o(Math.cos(g)*1.09,Math.sin(g)*1.09,-.11),.05,dark,{sides:6})}
   for(const x of [-.9,.9])s.solid(o(x,-1.35,-.3),X,Y,Z,.09,.5,.10,iron)
   s.solid(o(0,-1.8,-.3),X,Y,Z,1.1,.09,.12,iron)
   // The arrow, in thick yellow tin.
   a.solid(o(-.22,0,.02),X,Y,Z,.62,.105,.035,0xe5ae2c);a.drum(o(0,0,-.08),o(0,0,.10),.15,dark,{sides:12})
   for(const [z,flip] of [[.055,false],[-.015,true]] as const){const k=a.count,c=new T.Color(0xe5ae2c);for(const [x,y] of [[.34,-.36],[1.0,0],[.34,.36]] as const)a.point(o(x,y,z),c,x,y,1,0,0);flip?a.triangle(k,k+2,k+1):a.triangle(k,k+1,k+2)}
   for(const [[x,y],[w,v]] of [[[.34,-.36],[1,0]],[[1,0],[.34,.36]],[[.34,.36],[.34,-.36]]] as const){const k=a.count,c=new T.Color(0xc08a1e);for(const q of [o(x,y,.055),o(x,y,-.015),o(w,v,-.015),o(w,v,.055)])a.point(q,c,0,0,.9,0,0);a.quad(k,k+1,k+2,k+3)}
   a.solid(o(-.86,0,.02),X,Y,Z,.10,.25,.035,0xe5ae2c)
   for(let i=0;i<12;i++){const g=(i+.5)/12*TAU;glow.drum(o(Math.cos(g)*.88,Math.sin(g)*.88,-.10),o(Math.cos(g)*.88,Math.sin(g)*.88,-.04),.055,0xffdf96,{sides:8})}
   turn.add(a.mesh(p.iron,'Arrow'));root.add(s.mesh(p.iron,'Paddle'),turn,glow.mesh(lit(u,heat),'Paddle lights'))
   root.userData.turn=turn;root.userData.heat=heat
   return root
}
// Where the crane is driven from: a slanting desk with two levers, a dial for
// each of them, and one red button.
export function desk(u:Fields,p:Paints){
   const root=new T.Group(),s=new Smith(81),lamp=new Smith(82),heat={value:0},levers:T.Group[]=[]
   s.solid(o(0,.07,-.02),X,Y,Z,.66,.07,.40,iron);s.solid(o(0,.46,-.08),X,Y,Z,.54,.34,.28,0x4f6f68)
   const tilt=new V(0,.88,.475).normalize(),fall=new V(0,-.475,.88).normalize()
   s.solid(o(0,.93,.02),X,tilt,fall,.62,.055,.42,brass);s.solid(o(0,.955,.02),X,tilt,fall,.55,.05,.35,0x3b4c49)
   s.solid(o(0,1.32,-.33),X,Y,Z,.62,.22,.05,0x4f6f68)
   for(const x of [-.34,.0,.34]){const c=o(x,1.33,-.285);s.drum(c,c.clone().add(o(0,0,.05)),.15,brass,{sides:18});s.drum(c.clone().add(o(0,0,.03)),c.clone().add(o(0,0,.056)),.12,cream,{sides:18});const g=x*2.4+.5;s.beam(c.clone().add(o(0,0,.06)),c.clone().add(o(Math.sin(g)*.09,Math.cos(g)*.09,.06)),.014,.01,red)}
   for(const x of [-.27,.27]){
      const g=new T.Group(),a=new Smith(83)
      a.drum(o(0,0,0),o(0,.30,0),.022,steel,{sides:8});a.lathe(0,0,[[0,.27],[.055,.29],[.07,.34],[.055,.39],[0,.41]],x<0?red:brass,12);a.drum(o(-.05,0,0),o(.05,0,0),.05,dark,{sides:10})
      g.position.set(x,.99,.06);g.add(a.mesh(p.iron,'Crane lever'));root.add(g);levers.push(g)
   }
   s.drum(o(0,.965,.19),o(0,1.0,.21),.10,dark,{sides:14});lamp.drum(o(0,.985,.19),o(0,1.05,.225),.078,0xff6a4a,{sides:14})
   s.drum(o(.5,1.5,-.33),o(.5,1.62,-.33),.03,dark,{sides:6});lamp.lathe(.5,.33,[[.07,1.62],[.085,1.68],[.06,1.76],[0,1.79]],0xffcf6a,12)
   root.add(s.mesh(p.iron,'Desk'),lamp.mesh(lit(u,heat),'Desk lights'))
   root.userData.levers=levers;root.userData.heat=heat
   return root
}
// Two wheels on a rope, and a bar to hold on to.
export const barDrop=.53
export function trolley(p:Paints){
   const root=new T.Group(),s=new Smith(91)
   for(const x of [-.17,.17]){const c=o(0,.055,x);s.drum(c.clone().add(o(-.035,0,0)),c.clone().add(o(.035,0,0)),.085,brass,{sides:14});s.drum(c.clone().add(o(-.06,0,0)),c.clone().add(o(.06,0,0)),.03,dark,{sides:8})}
   for(const x of [-.05,.05])s.solid(o(x,.0,0),X,Y,Z,.012,.10,.24,iron)
   s.beam(o(0,-.06,0),o(0,-barDrop,0),.05,.03,0x7a4a2c);s.drum(o(-.27,-barDrop,0),o(.27,-barDrop,0),.03,0xb98343,{sides:10});for(const k of [-1,1])s.drum(o(.27*k,-barDrop,0),o(.30*k,-barDrop,0),.045,brass,{sides:10})
   root.add(s.mesh(p.iron,'Trolley'))
   return root
}
// Two round glasses over the shutter, one for every switch.
export function signal(u:Fields,p:Paints,heats:{value:number}[]){
   const root=new T.Group(),s=new Smith(95)
   s.solid(o(0,0,.06),X,Y,Z,1.0,.40,.09,iron);s.solid(o(0,0,-.04),X,Y,Z,.92,.33,.03,0x4f6f68)
   heats.forEach((heat,i)=>{
      const x=i?.46:-.46,g=new Smith(96)
      s.drum(o(x,0,-.12),o(x,0,-.04),.28,brass,{sides:20});g.drum(o(x,0,-.20),o(x,0,-.10),.18,0x9ff0a0,{sides:20,top:.23})
      // A little roof over each, so that one sees it in the sun as well.
      for(let k=0;k<7;k++){const a=k/7*Math.PI,b=(k+1)/7*Math.PI;s.beam(o(x+Math.cos(a)*.27,Math.sin(a)*.27,-.20),o(x+Math.cos(b)*.27,Math.sin(b)*.27,-.20),.24,.02,dark)}
      root.add(g.mesh(lit(u,heat,'base=C*mix(.16,.8,min(1.,heat));add=C*C*heat;rim=.24;spice=0.;'),'Signal'))
   })
   root.add(s.mesh(p.iron,'Signal box'))
   return root
}
export {smooth}
