import {moving} from '../../src/render/shadow'
import * as T from 'three'
import {V,TAU,mix,smooth} from '../../src/math'
import type {Fields} from '../../src/render/field'
import {lit as light} from '../../src/render/glow'
import {sheer} from '../../src/render/shy'
import {Smith,brass,copper,cream,dark,gear,iron,steel,tooth} from '../stage/smith'
import {pitch,radius,teeth,type Size} from '../stage/wheels'
import type {Paints} from './paints'

// Its lamps go when the machine makes way for the lens.
const lit=(u:Fields,heat:{value:number},glsl='add=C*heat;rim=.17;spice=0.;')=>light(u,heat,sheer+glsl)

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
// Two round glasses over the shutter, one for every switch. They stand on the sill of the window.
export function signal(u:Fields,p:Paints,heats:{value:number}[]){
   const root=new T.Group(),s=new Smith(95)
   s.solid(o(0,0,.06),X,Y,Z,1.0,.40,.09,iron);s.solid(o(0,0,-.04),X,Y,Z,.92,.33,.03,0x4f6f68)
   heats.forEach((heat,i)=>{
      const x=i?.46:-.46,g=new Smith(96)
      s.drum(o(x,0,-.12),o(x,0,-.04),.28,brass,{sides:20});g.drum(o(x,0,-.20),o(x,0,-.10),.18,0x9ff0a0,{sides:20,top:.23})
      // A little roof over each, so that one sees it in the sun as well.
      for(let k=0;k<14;k++){const a=k/14*Math.PI,b=(k+1)/14*Math.PI;s.beam(o(x+Math.cos(a)*.27,Math.sin(a)*.27,-.20),o(x+Math.cos(b)*.27,Math.sin(b)*.27,-.20),.24,.02,dark)}
      root.add(g.mesh(lit(u,heat,'base=C*mix(.16,.8,min(1.,heat));add=C*C*heat;rim=.24;spice=0.;'),'Signal'))
   })
   root.add(s.mesh(p.iron,'Signal box'))
   return root
}
// Hangs over the gap between two floors, and is the same from both sides: two
// arrows that say change places.
export function target(p:Paints,u:Fields){
   const root=new T.Group(),s=new Smith(101),glow=new Smith(102),heat={value:0}
   s.drum(o(0,0,-.11),o(0,0,.11),.98,steel,{sides:28});s.drum(o(0,0,-.13),o(0,0,.13),.88,cream,{sides:28});s.drum(o(0,0,-.145),o(0,0,.145),.62,red,{sides:26});s.drum(o(0,0,-.16),o(0,0,.16),.36,cream,{sides:22})
   for(const x of [-.5,.5]){s.beam(o(x,.8,0),o(x,1.75,0),.05,.05,iron)}
   s.drum(o(-.7,1.75,0),o(.7,1.75,0),.05,dark,{sides:8})
   // An arrow up on one side, an arrow down on the other.
   for(const e of [-1,1])for(const z of [-.14,.14]){s.solid(o(e*1.32,0,z),X,Y,Z,.085,.40,.03,0xe5ae2c);for(const k of [-1,1])s.solid(o(e*1.32+k*.13,e*.36,z),new V(.707*k,-.707*e,0),new V(.707*e*k,.707,0),Z,.21,.075,.03,0xe5ae2c)}
   s.solid(o(0,0,0),X,Y,Z,1.42,.07,.07,iron)
   for(const z of [-.14,.14])for(let i=0;i<12;i++){const g=(i+.5)/12*TAU;glow.drum(o(Math.cos(g)*.75,Math.sin(g)*.75,z*.8),o(Math.cos(g)*.75,Math.sin(g)*.75,z*1.25),.05,0xffdf96,{sides:8})}
   root.add(s.mesh(p.iron,'Target'),glow.mesh(lit(u,heat),'Target lights'));root.userData.heat=heat
   return root
}
// A pipe that comes out of the floor, a red wheel to turn, and over it a round
// disc that shows from far off whether it is open. A pebble turns it as well.
export function valve(u:Fields,p:Paints){
   const root=new T.Group(),s=new Smith(111),w=new Smith(112),f=new Smith(113),glow=new Smith(114),heat={value:0},turn=new T.Group(),flag=new T.Group()
   s.drum(o(0,0,0),o(0,.08,0),.34,iron,{sides:16});s.drum(o(0,0,0),o(0,1.18,0),.15,copper,{sides:16});for(const y of [.42,.92])s.drum(o(0,y,0),o(0,y+.09,0),.21,brass,{sides:16})
   s.drum(o(0,1.18,0),o(0,1.38,0),.055,dark,{sides:8});s.beam(o(0,.98,-.15),o(0,1.45,-.24),.05,.05,iron)
   for(let i=0;i<14;i++){const a=i/14*TAU,b=(i+1)/14*TAU;w.beam(o(Math.cos(a)*.34,0,Math.sin(a)*.34),o(Math.cos(b)*.34,0,Math.sin(b)*.34),.06,.06,red)}for(let i=0;i<5;i++){const a=i/5*TAU;w.beam(o(0,0,0),o(Math.cos(a)*.34,0,Math.sin(a)*.34),.045,.045,red)}
   turn.position.y=1.36;turn.add(w.mesh(p.iron,'Valve wheel'))
   for(const [r,z,c] of [[.46,.05,steel],[.41,.065,cream],[.26,.075,red]] as const)s.drum(o(0,1.75,-.22-z),o(0,1.75,-.22+z),r,c,{sides:22})
   f.solid(o(0,0,0),X,Y,Z,.045,.30,.10,0xe5ae2c);flag.position.set(0,1.75,-.22);flag.add(f.mesh(p.iron,'Valve hand'))
   for(let i=0;i<8;i++){const g=(i+.5)/8*TAU;glow.drum(o(Math.cos(g)*.34,1.75+Math.sin(g)*.34,-.30),o(Math.cos(g)*.34,1.75+Math.sin(g)*.34,-.14),.03,0xffdf96,{sides:11})}
   root.add(s.mesh(p.iron,'Valve'),moving(turn),moving(flag),glow.mesh(lit(u,heat),'Valve lights'));root.userData={heat,turn,flag}
   return root
}
// Air for the tubes. A pipe as thick as a tree, a wheel to turn with both
// hands, and a dial over it that everybody can read from the other side.
export function airValve(u:Fields,p:Paints){
   const root=new T.Group(),s=new Smith(131),w=new Smith(132),g=new Smith(133),glow=new Smith(134),heat={value:0},turn=new T.Group(),needle=new T.Group(),teal=0x3f7f78
   s.lathe(0,0,[[.46,0],[.46,.08],[.40,.12],[.34,.13],[.30,.24],[.29,.62],[.34,.72],[.40,.76],[.40,.88],[.34,.93],[.27,1.02],[.25,1.5],[.31,1.56],[.31,1.66],[.24,1.72],[.22,1.80]],0xb08a3c,26)
   s.tube([o(0,1.0,-.02),o(0,1.0,-.62),o(0,2.6,-.62)],.17,copper,{turn:.34,sides:14});for(const y of [1.5,2.2])s.drum(o(0,y,-.62),o(0,y+.1,-.62),.23,brass,{sides:16})
   s.drum(o(0,.98,.2),o(0,.98,.56),.13,brass,{sides:16});s.drum(o(0,.98,.44),o(0,.98,.50),.20,steel,{sides:16})
   // The wheel: a round rim, five bent spokes.
   const rim:V[]=[];for(let i=0;i<=28;i++){const a=i/28*TAU;rim.push(o(Math.cos(a)*.47,Math.sin(a)*.47,0))}
   w.tube(rim,.052,red,{turn:.03,sides:9,steps:1});for(let i=0;i<5;i++){const a=i/5*TAU;w.tube([o(0,0,.03),o(Math.cos(a+.25)*.24,Math.sin(a+.25)*.24,.05),o(Math.cos(a)*.46,Math.sin(a)*.46,0)],.036,red,{turn:.1,sides:7});}
   w.lathe(0,0,[[0,0]],brass,3);w.drum(o(0,0,-.05),o(0,0,.10),.10,brass,{sides:14});for(let i=0;i<5;i++){const a=(i+.5)/5*TAU;w.drum(o(Math.cos(a)*.47,Math.sin(a)*.47,-.05),o(Math.cos(a)*.47,Math.sin(a)*.47,.05),.065,brass,{sides:10})}
   turn.position.set(0,.98,.56);turn.add(w.mesh(p.iron,'Air wheel'))
   for(const [r,z,c] of [[.44,.09,brass],[.38,.11,cream]] as const)s.drum(o(0,2.12,-z),o(0,2.12,z),r,c,{sides:30})
   s.drum(o(0,1.74,0),o(0,1.84,0),.10,dark,{sides:10})
   for(let i=0;i<9;i++){const a=2.1-3.6*i/8+Math.PI/2;s.solid(o(Math.cos(a)*.30,2.12+Math.sin(a)*.30,.112),o(-Math.sin(a),Math.cos(a),0),o(Math.cos(a),Math.sin(a),0),Z,.018,i%4?.03:.05,.006,i>5?0x4f8a3f:i<3?red:dark)}
   g.solid(o(0,.10,0),X,Y,Z,.026,.17,.010,dark);g.drum(o(0,0,-.02),o(0,0,.03),.05,brass,{sides:12});needle.position.set(0,2.12,.13);needle.add(g.mesh(p.iron,'Needle'))
   for(let i=0;i<10;i++){const a=(i+.5)/10*TAU;glow.drum(o(Math.cos(a)*.41,2.12+Math.sin(a)*.41,.08),o(Math.cos(a)*.41,2.12+Math.sin(a)*.41,.12),.028,0xffdf96,{sides:11})}
   void teal
   root.add(s.mesh(p.iron,'Air valve'),moving(turn),moving(needle),glow.mesh(lit(u,heat),'Valve lights'));root.userData={heat,turn,needle}
   return root
}
// One of the lost wheels on a stand.
export function standing(u:Fields,p:Paints,size:Size){
   const root=new T.Group(),s=new Smith(121),r=radius(teeth[size]),glow=new Smith(122),heat={value:0}
   s.lathe(0,0,[[.46,0],[.46,.12],[.34,.18],[.30,.62],[.40,.70],[.40,.78],[0,.78]],0x5d6a63,22);for(const x of [-.13,.13])s.beam(o(0,.78,x*1.4),o(0,.86+r,x*1.2),.09,.05,brass);s.drum(o(0,.86+r,-.2),o(0,.86+r,.2),.04,dark,{sides:8})
   for(let i=0;i<10;i++){const g=i/10*TAU;glow.drum(o(Math.cos(g)*.37,.775,Math.sin(g)*.37),o(Math.cos(g)*.37,.80,Math.sin(g)*.37),.03,0xffdf96,{sides:11})}
   const cog=gear(teeth[size],.17,size==='S'?0xd9a441:0xb5623a,{spokes:size==='S'?4:5,rim:.2,hub:.2},pitch/tooth).mesh(p.iron,'Lost wheel');cog.position.y=.86+r
   root.add(s.mesh(p.iron,'Stand'),moving(cog),glow.mesh(lit(u,heat),'Stand lights'));root.userData={cog,heat}
   return root
}
// The winch of the sluice: a drum of rope between two cheeks of iron, and a
// wheel as tall as Vooo to turn it with.
export function winch(u:Fields,p:Paints){
   const root=new T.Group(),s=new Smith(131),w=new Smith(132),b=new Smith(133),glow=new Smith(134),heat={value:0},turn=new T.Group()
   s.solid(o(0,.05,-.12),X,Y,Z,.80,.05,.52,iron)
   for(const x of [-.56,.40]){s.solid(o(x,.48,-.16),X,Y,Z,.055,.42,.34,0x5d6a63);s.drum(o(x-.06,.94,-.16),o(x+.06,.94,-.16),.34,0x5d6a63,{sides:20})}
   s.drum(o(-.72,.94,-.16),o(.56,.94,-.16),.055,dark,{sides:10})
   // Rope on the drum, layer beside layer.
   for(let i=0;i<9;i++)b.drum(o(-.48+i*.092,.94,-.16),o(-.48+i*.092+.088,.94,-.16),.235,i%2?0xc9a468:0xb8925a,{sides:18,caps:''})
   for(let i=0;i<20;i++){const a=i/20*TAU,e=(i+1)/20*TAU;w.beam(o(0,Math.cos(a)*.58,Math.sin(a)*.58),o(0,Math.cos(e)*.58,Math.sin(e)*.58),.075,.085,red)}
   for(let i=0;i<6;i++){const a=i/6*TAU;w.beam(o(0,0,0),o(0,Math.cos(a)*.58,Math.sin(a)*.58),.06,.06,red);w.drum(o(0,Math.cos(a)*.58,Math.sin(a)*.58),o(0,Math.cos(a)*.80,Math.sin(a)*.80),.032,0xb98343,{sides:8,top:.042})}
   w.drum(o(-.07,0,0),o(.09,0,0),.12,brass,{sides:14})
   turn.position.set(.62,.94,-.16);turn.add(w.mesh(p.iron,'Wheel of the winch'))
   s.lathe(-.20,.16,[[.06,.10],[.05,.12]],brass,10)
   for(const x of [-.56,.40]){s.drum(o(x,1.24,-.16),o(x,1.33,-.16),.075,brass,{sides:12});glow.lathe(x,.16,[[.066,1.32],[.078,1.39],[.05,1.48],[0,1.51]],0xffcf6a,12)}
   root.add(s.mesh(p.iron,'Winch'),b.mesh(p.board,'Rope on the winch'),turn,glow.mesh(lit(u,heat),'Winch lights'));root.userData={turn,heat}
   return root
}
export {smooth}
