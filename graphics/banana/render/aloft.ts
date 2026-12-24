import {moving} from '../../src/render/shadow'
import * as T from 'three'
import {V,TAU,mix} from '../../src/math'
import {ring as hoop,sweep} from '../../src/art/sweep'
import type {Fields} from '../../src/render/field'
import {lit} from '../../berry/render/glow'
import {Kit,type Stuffs} from '../stage/kit'
import {Smith,brass,copper,cream,dark,ink} from '../stage/smith'

// What one can lay hands on up on the roofs: clocks to punch, a wheel that
// opens the flues, and a whistle with five voices.
const o=(x:number,y:number,z:number)=>new V(x,y,z),X=o(1,0,0),Y=o(0,1,0),Z=o(0,0,1)
const walnut=0x6f4a2c,honey=0xa8743c,teal=0x3f7f78,red=0xb5452f,night=0x2b3a63,dayBlue=0x7fb8cc
// A time clock on a turned post. Its face is half a day and half a night, and
// one of the two looks out from under the hood.
export function timeClock(u:Fields,m:Stuffs){
   const g=new T.Group(),k=new Kit(3001,'time clock'),face=new Kit(3002,'day and night'),glow=new Smith(3003),turn=new T.Group(),bell=new T.Group(),b=new Kit(3004,'bell'),heat={value:0},y=1.24
   k.brick.lathe(0,0,[[.40,-.12],[.39,.05],[.31,.10],[.27,.13],[0,.14]],0xb9a88c,20)
   k.log([o(0,.10,0),o(0,.22,0),o(0,.30,0),o(0,.46,0),o(0,.62,0),o(0,.74,0)],.17,.13,walnut,14);for(const [h,r] of [[.17,.21],[.34,.17],[.66,.17]] as const)k.wood.lash(o(0,h,0),r-.02,.03,1)
   // The case: a round one with shoulders, and a hood like an eyelid.
   const c=k.enamel
   c.drum(o(0,y,-.17),o(0,y,.12),.47,teal,{sides:34});c.drum(o(0,y,-.20),o(0,y,-.17),.40,teal,{sides:30});sweep(k.brass,Array.from({length:29},(_,i)=>{const a=i/28*TAU;return hoop(o(Math.sin(a)*.47,y+Math.cos(a)*.47,.13),.045,.05)}),new T.Color(brass),{sides:9,divisions:56,length:1})
   for(const s of [-1,1])k.log([o(s*.10,.72,0),o(s*.30,.80,0),o(s*.38,.96,0)],.07,.05,walnut,8)
   {const h=c.count,n=18,rows=4;for(let j=0;j<=rows;j++)for(let i=0;i<=n;i++){const a=mix(-Math.PI*.52,Math.PI*.52,i/n),f=j/rows,r=.50+.07*Math.sin(f*Math.PI);c.point(o(Math.sin(a)*r,y+Math.cos(a)*r,mix(-.22,.36*Math.cos(a*.82),f)),ink(red),i,j,.95)}c.join(h,n,rows)}
   sweep(k.brass,Array.from({length:15},(_,i)=>{const a=mix(-Math.PI*.52,Math.PI*.52,i/14);return hoop(o(Math.sin(a)*.50,y+Math.cos(a)*.50,.36*Math.cos(a*.82)),.022)}),new T.Color(brass),{sides:7,divisions:28})
   // The turning face.
   for(const [from,tone] of [[0,dayBlue],[Math.PI,night]] as const){const d=face.enamel,q=d.count;d.point(o(0,0,0),ink(tone),0,0,1);for(let i=0;i<=18;i++){const a=from-Math.PI/2+i/18*Math.PI;d.point(o(Math.sin(a)*.42,Math.cos(a)*.42,0),ink(tone),0,0,.86)}for(let i=0;i<18;i++)d.triangle(q,q+2+i,q+1+i)}
   face.brass.drum(o(0,.21,0),o(0,.21,.03),.105,0xf2c23e,{sides:20});for(let i=0;i<10;i++){const a=i/10*TAU,p=o(Math.sin(a)*.135,.21+Math.cos(a)*.135,.015),d=o(Math.sin(a),Math.cos(a),0);sweep(face.brass,[hoop(p,.022,.012),hoop(p.clone().addScaledVector(d,.055),.004)],new T.Color(0xf2c23e),{sides:6,divisions:3})}
   sweep(face.enamel,Array.from({length:13},(_,i)=>{const a=mix(-2.5,.5,i/12),w=.045*Math.sin(i/12*Math.PI)+.004;return hoop(o(Math.sin(a)*.115,-.22+Math.cos(a)*.115,.015),w,.018)}),new T.Color(0xf4ecd2),{sides:8,divisions:24})
   for(const [x,q,r] of [[.17,-.10,.016],[-.20,-.12,.012],[.22,-.24,.012],[.10,-.34,.016],[-.13,-.33,.012]] as const)face.enamel.drum(o(x,q,0),o(x,q,.018),r,0xf4ecd2,{sides:7})
   face.build(m,turn);turn.position.set(0,y,.135);g.add(turn)
   // One hand, that shows which of the two it is, and three little lights.
   k.brass.drum(o(0,y,.13),o(0,y,.18),.05,brass,{sides:14});for(let i=-1;i<=1;i++)glow.drum(o(i*.15,y+.575-.05*Math.abs(i),.28),o(i*.15,y+.575-.05*Math.abs(i),.335-.03*Math.abs(i)),.028,0xffd98a,{sides:9})
   // A copper bell on top, with the hammer that strikes it.
   b.brass.lathe(0,0,[[.24,.0],[.25,.03],[.19,.09],[.15,.20],[.08,.29],[0,.31]],copper,24);b.brass.lathe(0,0,[[.23,.0],[.18,.02],[0,.10]],0x6a3f28,20);b.build(m,bell);bell.position.set(0,y+.62,-.04);g.add(bell)
   k.iron.beam(o(0,y+.46,-.04),o(0,y+.64,-.04),.05,.05,dark);k.brass.lathe(0,.04,[[.035,y+.91],[.045,y+.95],[.02,y+1.0],[0,y+1.03]],brass,10)
   // The slot one puts the card in, and a card that somebody forgot.
   c.solid(o(.56,.88,.02),X,Y,Z,.10,.15,.05,cream);k.log([o(.42,.98,0),o(.50,.94,0),o(.56,.92,0)],.04,.035,walnut,7);c.solid(o(.56,.95,.055),o(1,.12,0).normalize(),o(-.12,1,0).normalize(),Z,.065,.11,.006,0xf3e2ba)
   k.build(m,g);const small=glow.mesh(lit(u,heat),'Lights of a time clock');g.add(small);Object.assign(g.userData,{turn,bell,heat,small});return g
}
// The wheel of a ship, on a pipe as thick as his arm.
export function helm(u:Fields,m:Stuffs){
   const g=new T.Group(),k=new Kit(3011,'helm'),w=new Kit(3012,'helm wheel'),turn=new T.Group(),heat={value:0},glow=new Smith(3013),y=1.02
   k.brick.lathe(0,0,[[.42,-.02],[.40,.10],[.30,.15],[0,.16]],0xb9a88c,18);k.iron.tube([o(0,.1,0),o(0,.55,0),o(0,y-.10,-.03),o(0,y,.10),o(0,y,.22)],.10,0x9a4f35,{turn:.16,sides:12});for(const h of [.22,.62])k.brass.lathe(0,0,[[.11,h-.06],[.16,h-.04],[.16,h+.04],[.11,h+.06]],brass,14)
   k.iron.tube([o(0,.42,0),o(-.34,.40,-.05),o(-.42,.20,-.10),o(-.42,-.02,-.10)],.06,0x9a4f35,{turn:.12,sides:9})
   const rim=(r:number,c:number,t:number)=>sweep(w.wood,Array.from({length:25},(_,i)=>{const a=i/24*TAU;return hoop(o(Math.sin(a)*r,Math.cos(a)*r,0),c,c*1.1)}),new T.Color(t),{sides:9,divisions:48,length:1})
   rim(.40,.050,honey);rim(.40,.030,0xc79a5c);w.brass.drum(o(0,0,-.07),o(0,0,.08),.10,brass,{sides:18})
   for(let i=0;i<8;i++){const a=i/8*TAU,d=o(Math.sin(a),Math.cos(a),0);w.log([d.clone().multiplyScalar(.08),d.clone().multiplyScalar(.24),d.clone().multiplyScalar(.40),d.clone().multiplyScalar(.50),d.clone().multiplyScalar(.60)],.028,.030,i?walnut:red,8)}
   w.build(m,turn);moving(turn).position.set(0,y,.27);g.add(turn);glow.drum(o(0,y,.345),o(0,y,.37),.045,0xffd98a,{sides:12})
   // A gauge beside it: half red, half green.
   k.brass.drum(o(.34,.70,.02),o(.34,.70,.08),.15,brass,{sides:20});k.enamel.drum(o(.34,.70,.07),o(.34,.70,.09),.125,cream,{sides:20});k.iron.tube([o(0,.62,0),o(.2,.60,0),o(.34,.62,.02)],.035,0x9a4f35,{turn:.08,sides:7})
   k.build(m,g);const small=glow.mesh(lit(u,heat),'Light of the helm');g.add(small);Object.assign(g.userData,{turn,heat,small});return g
}
// Five pipes of brass on a kettle. Every note of the march has one of its own.
export const pipesOf=[-2,-1,0,1,2].map(i=>({x:i*.34,z:.42-.05*i*i,top:2.75-.30*Math.abs(i)-.12*(i+2)*.5}))
export function whistle(u:Fields,m:Stuffs){
   const g=new T.Group(),k=new Kit(3021,'whistle'),heat={value:0},glow=new Smith(3023)
   const kettle=k.brass,dome:[number,number][]=[[1.02,0],[1.02,.14],[.94,.20],[.94,.62],[.86,.82],[.62,1.0],[.3,1.08],[0,1.10]]
   {const c=kettle.count,n=36;for(const [r,y] of dome)for(let i=0;i<=n;i++){const a=i/n*TAU;kettle.point(o(Math.sin(a)*r,y,.42+Math.cos(a)*r*.62),ink(copper),i,y,.75+.25*y)}kettle.join(c,n,dome.length-1)}
   for(const y of [.17,.60])sweep(kettle,Array.from({length:33},(_,i)=>{const a=i/32*TAU;return hoop(o(Math.sin(a)*.96,y,.42+Math.cos(a)*.60),.035)}),new T.Color(brass),{sides:7,divisions:64,length:1});for(let i=0;i<16;i++){const a=i/16*TAU;kettle.lathe(Math.sin(a)*.965,-(.42+Math.cos(a)*.605),[[0,.34],[.035,.36],[.035,.42],[0,.44]],brass,7)}
   pipesOf.forEach((p,i)=>{
      const r=.125-.008*Math.abs(i-2),y0=.95-.07*Math.abs(i-2)**1.4
      kettle.lathe(p.x,-p.z,[[r*.55,y0-.15],[r*.6,y0+.12],[r*1.25,y0+.18],[r*1.25,y0+.24],[r*.7,y0+.28],[r*.7,y0+.34],[r,y0+.40],[r,p.top-.12],[r*1.12,p.top-.08],[r*.85,p.top],[r*.3,p.top+.06],[0,p.top+.14]],i%2?0xd1a548:brass,20)
      // The mouth, dark inside, with a lip.
      k.iron.solid(o(p.x,y0+.50,p.z+r*.86),X,Y,Z,r*.62,.045,r*.2,0x1b1512);kettle.solid(o(p.x,y0+.575,p.z+r*.95),X,o(0,1,-.3).normalize(),Z,r*.7,.025,.02,0xf0cf72);glow.drum(o(p.x,p.top-.32,p.z+r*.9),o(p.x,p.top-.32,p.z+r*1.12),.04,0xffd98a,{sides:10})
   })
   // It gets its steam from the chimney behind it.
   k.iron.tube([o(-.7,.45,.1),o(-.95,.55,-.4),o(-.8,1.2,-.72)],.09,0x9a4f35,{turn:.2,sides:10});k.iron.tube([o(.7,.45,.1),o(.95,.55,-.4),o(.8,1.2,-.72)],.09,0x9a4f35,{turn:.2,sides:10})
   k.wood.cord(o(.98,1.55,.30),o(1.0,.95,.42),.016,0xc3a16a,0);k.iron.tube([o(.72,1.62,.30),o(.98,1.58,.30)],.028,dark,{sides:7});sweep(k.brass,Array.from({length:15},(_,i)=>{const a=i/14*TAU;return hoop(o(1.0+Math.sin(a)*.085,.86+Math.cos(a)*.085,.42),.018)}),new T.Color(red),{sides:6,divisions:28})
   k.build(m,g);const small=glow.mesh(lit(u,heat),'Lights of the whistle');g.add(small);Object.assign(g.userData,{heat,small});return g
}
