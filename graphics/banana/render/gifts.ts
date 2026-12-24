import * as T from 'three'
import {V,TAU,mix,smooth} from '../../src/math'
import {Draft} from '../../src/art/mesh'
import {loft,oval} from '../../src/art/loft'
import {panel,petal,piping} from '../../src/cast/form'
import {celPaint} from '../../src/cast/paint'
import type {Fields} from '../../src/render/field'
import {hardHat} from '../../berry/render/cap'
import {pitch,radius,teeth,type Size} from '../stage/wheels'
import {gear,tooth} from '../stage/smith'

// The prizes of the factory, as he holds them up out of the chest.
const shiny='rim=.3;wrap=.2;add=base*.22;'
const q=(a:number,b=0,c=0)=>new T.Quaternion().setFromEuler(new T.Euler(a,b,c))
// A pair of soles with ridges, and a strap for each.
export function gripSoles(u:Fields){
   const root=new T.Group()
   for(const s of [-1,1]){
      const b=new Draft()
      loft(b,[[-.024,.036,.092,0,.0],[-.02,.046,.108,0,.0],[.012,.046,.108],[.018,.040,.10]],0x3f5a55,{segments:28,steps:2,deform:(p)=>{p.x*=1+.34*smooth(-.02,.09,p.z)-.12*smooth(-.03,-.1,p.z);p.x+=.012*s*smooth(-.02,.1,p.z)}})
      for(let i=0;i<7;i++){const z=-.082+i*.0275,w=(.036+.017*smooth(-.02,.09,z))*(i===0||i===6?.66:1);piping(b,[new V(-w,-.026,z+.008),new V(.004*s,-.031,z-.006),new V(w,-.026,z+.008)],.0078,0xe9b04a,6,3)}
      piping(b,[new V(-.047,.012,.02),new V(-.044,.062,.018),new V(0,.084,.014),new V(.044,.062,.018),new V(.047,.012,.02)],.0105,0xa8563a,7,4)
      oval(b,new V(.0,.087,.02),.017,.013,.012,0xf2c35b,{segments:12,steps:6})
      const m=b.mesh(celPaint(u,shiny),'Grip Sole')
      m.position.set(.062*s,.01*s,.01);m.quaternion.copy(q(-1.12,.22*s,.16*s));root.add(m)
   }
   return root
}
// A tin box with a handle, a banana on its lid, and a corner of bread.
export function lunchbox(u:Fields){
   const b=new Draft()
   panel(b,new V(0,-.02,0),.27,.165,.12,.036,.012,0xb5452f);panel(b,new V(0,-.024,.004),.222,.118,.124,.026,.008,0xd66a40)
   piping(b,[new V(-.136,.022,.055),new V(0,.024,.066),new V(.136,.022,.055)],.0052,0xf4e2c4,6,2)
   for(const s of [-1,1]){panel(b,new V(.074*s,.026,.066),.024,.034,.016,.006,.004,0xe9c46a);oval(b,new V(.083*s,.068,0),.014,.012,.014,0xe9c46a,{segments:10,steps:5})}
   piping(b,[new V(-.083,.07,0),new V(-.076,.108,0),new V(-.03,.128,0),new V(.03,.128,0),new V(.076,.108,0),new V(.083,.07,0)],.0115,0x6b4a34,8,4)
   const line=Array.from({length:9},(_,i)=>{const a=-2.55+i*.245;return new V(Math.cos(a)*.056+.006,.024+Math.sin(a)*.056,.070)})
   for(let i=0;i<8;i++){const w=.0065+.012*Math.sin((i+.5)/8*Math.PI);piping(b,[line[i],line[i+1]],w,0xf3c23a,8,1)}
   oval(b,line[0],.007,.007,.006,0x5a3a22,{segments:8,steps:4});oval(b,line[8],.008,.010,.006,0x8f9a34,{segments:8,steps:4})
   return b.mesh(celPaint(u,shiny),'Lunchbox')
}
// The hat, as he holds it: tipped towards whoever looks.
export function cap(u:Fields){const root=new T.Group(),m=hardHat(u);m.scale.setScalar(.72);m.rotation.set(.35,.35,0);m.position.y=-.05;root.add(m);return root}
// One of the lost wheels, small enough for two hands.
export function smallWheel(paint:T.Material,size:Size){
   const root=new T.Group(),k=.155/radius(teeth[size]),m=gear(teeth[size],.17,{S:0xd9a441,M:0xb5623a,L:0x9a7a3a,F:0x7d8f86}[size],{spokes:size==='S'?4:5,rim:.2,hub:.2},pitch/tooth).mesh(paint,'A wheel for the board')
   m.scale.setScalar(k);m.position.y=.04;root.add(m)
   return root
}
// Three little cogs that never lie still.
export function cogPebbles(u:Fields){
   const root=new T.Group(),paint=celPaint(u,shiny),at=[[0,.045,.012,.082,0xe9b04a],[-.085,-.062,0,.062,0xb8643f],[.083,-.05,.02,.054,0x9fb0a8]] as const
   const cogs=at.map(([x,y,z,r,c],k)=>{
      const b=new Draft(),n=k===0?10:8,ink=new T.Color(c),light=ink.clone().multiplyScalar(1.2),h=.017,line:V[]=[]
      for(let i=0;i<n;i++)for(const [f,m] of [[-.3,.80],[-.17,1],[.17,1],[.3,.80]] as const){const a=(i+f)/n*TAU;line.push(new V(Math.cos(a)*r*m,Math.sin(a)*r*m,0))}
      for(const s of [1,-1]){
         const mid=b.point(new V(0,0,h*1.25*s),light),first=b.count
         for(const p of line)b.point(p.clone().setZ(h*s),ink)
         for(let i=0;i<line.length;i++){const a=first+i,d=first+(i+1)%line.length;if(s>0)b.triangle(mid,a,d);else b.triangle(mid,d,a)}
      }
      for(let i=0;i<line.length;i++){const p=line[i],o=line[(i+1)%line.length],k0=b.count;b.point(p.clone().setZ(h),light);b.point(p.clone().setZ(-h),ink);b.point(o.clone().setZ(-h),ink);b.point(o.clone().setZ(h),light);b.quad(k0,k0+1,k0+2,k0+3)}
      loft(b,[[-h*1.7,r*.30,r*.30],[h*1.7,r*.30,r*.30],[h*1.9,r*.2,r*.2],[h*1.9,0,0]],0x5a4030,{segments:14,steps:1,rotation:q(Math.PI/2)})
      const m=b.mesh(paint,'Cog Pebble');m.position.set(x,y,z);root.add(m)
      return m
   })
   root.userData.show=(t:number)=>{cogs[0].rotation.z=t*1.5;cogs[1].rotation.z=-t*1.5*10/8+.3;cogs[2].rotation.z=-t*1.5*10/8}
   return root
}
// A card with eight fields, five of them stamped already.
export function stampCard(u:Fields){
   const b=new Draft(),inks=[0xe0a92c,0xc8503a,0x5f9440]
   panel(b,new V(0,0,0),.30,.21,.014,.022,.005,0xf4e6c2);panel(b,new V(0,.078,.006),.262,.026,.008,.010,.003,0x3f7f78)
   for(let i=0;i<8;i++){
      const x=-.099+(i%4)*.066,y=.026-Math.floor(i/4)*.070,ring=Array.from({length:17},(_,k)=>new V(x+Math.cos(k/16*TAU)*.025,y+Math.sin(k/16*TAU)*.025,.008))
      piping(b,ring,.0026,0xb98d5e,5,1)
      if(i<5){if(i%3===1)for(let k=0;k<5;k++){const a=k/5*TAU,d=new V(Math.sin(a),Math.cos(a),0);petal(b,new V(x,y,.010),new V(x,y,.012).addScaledVector(d,.024),new V(d.y,-d.x,0).multiplyScalar(.008),inks[1])}
         else if(i%3===0)piping(b,Array.from({length:7},(_,k)=>{const a=-2.6+k*.36;return new V(x+Math.cos(a)*.017,y+.010+Math.sin(a)*.020,.012)}),.0062,inks[0],7,2)
         else petal(b,new V(x,y-.022,.010),new V(x,y+.024,.013),new V(.012,0,0),inks[2])}
   }
   const root=new T.Group(),m=b.mesh(celPaint(u,shiny),'Stamp Card');m.rotation.set(-.12,.22,.10);root.add(m)
   return root
}
// A letter that waited for eighty years, and still has a heart on it.
export function loveLetter(u:Fields){
   const b=new Draft()
   panel(b,new V(0,0,0),.30,.20,.018,.016,.006,0xf6e4d0)
   for(const s of [-1,1]){piping(b,[new V(s*.143,.092,.011),new V(s*.07,.034,.015),new V(0,-.016,.017)],.0042,0xd9a58a,6,3);piping(b,[new V(s*.143,-.092,.011),new V(s*.06,-.020,.012)],.0032,0xe3bfa4,6,2)}
   // The seal: a heart of wax, a little too much of it.
   for(const s of [-1,1])oval(b,new V(.023*s,-.008,.020),.031,.030,.014,0xc2362f,{segments:18,steps:9})
   petal(b,new V(0,.010,.026),new V(0,-.066,.018),new V(.050,0,0),0xc2362f);oval(b,new V(-.026,.002,.032),.009,.006,.004,0xf09a86,{segments:8,steps:4})
   for(let i=0;i<3;i++)piping(b,[new V(.070,.078-.016*i,.012),new V(.124-.018*i,.078-.016*i,.012)],.0024,0xa8866a,5,1)
   const root=new T.Group(),m=b.mesh(celPaint(u,shiny),'Love Letter');m.rotation.set(-.10,-.20,-.08);root.add(m)
   return root
}
// The bloom of a briar: five wild petals, a heart of gold, and a tendril that
// would like to wind itself round something.
export function briarBloom(u:Fields){
   const b=new Draft()
   for(let k=0;k<5;k++){const a=k/5*TAU+.3,d=new V(Math.sin(a),Math.cos(a),0);petal(b,d.clone().multiplyScalar(.012),d.clone().multiplyScalar(.155).setZ(.030),new V(d.y,-d.x,0).multiplyScalar(.072),k%2?0xf2a7b8:0xf7bfca,new V(0,0,.022))}
   for(let k=0;k<5;k++){const a=k/5*TAU+.93,d=new V(Math.sin(a),Math.cos(a),0);petal(b,d.clone().multiplyScalar(.02).setZ(-.012),d.clone().multiplyScalar(.150).setZ(-.02),new V(d.y,-d.x,0).multiplyScalar(.030),0x5f8f45)}
   oval(b,new V(0,0,.024),.034,.034,.018,0xf3c23a,{segments:16,steps:8});for(let i=0;i<9;i++){const a=i/9*TAU;oval(b,new V(Math.cos(a)*.044,Math.sin(a)*.044,.036),.007,.007,.007,0xd98a2a,{segments:8,steps:4})}
   piping(b,Array.from({length:30},(_,i)=>{const f=i/29,a=-1.2+f*7.4,r=.17-.028*f*2;return new V(Math.cos(a)*r,Math.sin(a)*r*.86,-.03+.03*Math.sin(f*9))}),.0085,0x6d7f3a,6,2)
   for(let i=0;i<7;i++){const f=(i+.5)/7,a=-1.2+f*7.4,r=.17-.056*f,p=new V(Math.cos(a)*r,Math.sin(a)*r*.86,-.03+.03*Math.sin(f*9));petal(b,p,p.clone().add(new V(Math.cos(a)*.05,Math.sin(a)*.05,.01)),new V(-Math.sin(a),Math.cos(a),0).multiplyScalar(.016),i%2?0x79a552:0x5b8a3c)}
   return b.mesh(celPaint(u,shiny),'Briar Bloom')
}
// The watchman's alarm clock: two bells, two feet, and a face that is awake.
export function alarmClock(u:Fields){
   const b=new Draft(),o=(x:number,y:number,z:number)=>new V(x,y,z),red=0xc8503a,gold=0xe9b04a,round=(r:number,z:number)=>Array.from({length:25},(_,i)=>o(Math.sin(i/24*TAU)*r,Math.cos(i/24*TAU)*r,z))
   const body=(rings:[number,number][],c:number)=>loft(b,rings.map(([z,r])=>[z,r,r] as [number,number,number]),c,{segments:36,steps:1,rotation:q(Math.PI/2)})
   body([[-.052,0],[-.052,.06],[-.044,.102],[-.02,.118],[.03,.118],[.044,.110],[.046,.096],[.036,.094],[.036,0]],red);body([[.036,0],[.0365,.094],[.038,.092],[.038,0]],0xfff1cf)
   piping(b,round(.112,.044),.009,gold,8,1)
   for(let i=0;i<12;i++){const a=i/12*TAU,l=i%3?.010:.018;piping(b,[o(Math.sin(a)*.080,Math.cos(a)*.080,.041),o(Math.sin(a)*(.080-l),Math.cos(a)*(.080-l),.041)],i%3?.0028:.0042,0x4a2a1c,5,1)}
   piping(b,[o(0,0,.045),o(-.030,.034,.045)],.0055,0x4a2a1c,6,1);piping(b,[o(0,0,.047),o(.024,.056,.047)],.0042,0x4a2a1c,6,1);oval(b,o(0,0,.047),.010,.010,.006,gold,{segments:12,steps:5})
   for(const s of [-1,1]){
      loft(b,[[0,.052,.052],[.006,.052,.052],[.026,.040,.040],[.042,.020,.020],[.048,0,0]],gold,{segments:24,steps:2,origin:o(.066*s,.118,0),rotation:q(0,0,-.50*s)});oval(b,o(.092*s,.166,0),.010,.010,.010,red,{segments:10,steps:6})
      piping(b,[o(.070*s,-.092,.0),o(.090*s,-.128,.012),o(.098*s,-.142,.014)],.011,gold,7,2);oval(b,o(.099*s,-.146,.014),.015,.010,.015,red,{segments:10,steps:6})
   }
   piping(b,[o(0,.118,0),o(0,.150,0)],.005,0x7a5a3a,6,1);oval(b,o(0,.160,0),.017,.012,.012,0x7a5a3a,{segments:12,steps:6})
   piping(b,[o(-.050,.158,0),o(-.042,.196,0),o(0,.212,0),o(.042,.196,0),o(.050,.158,0)],.0068,gold,7,4)
   return b.mesh(celPaint(u,shiny),'Alarm Clock')
}
// A tag for a parcel, with a string through its eye: a few lines, a stamp, and
// an arrow that says on it which way everything goes.
export function addressLabel(u:Fields){
   const b=new Draft(),o=(x:number,y:number,z:number)=>new V(x,y,z),card=0xf3e2bd,edge=[o(-.150,.072,0),o(-.158,0,0),o(-.150,-.072,0),o(.096,-.076,0),o(.150,-.030,0),o(.150,.030,0),o(.096,.076,0),o(-.150,.072,0)]
   panel(b,o(-.028,0,0),.246,.146,.014,.012,.005,card);for(let i=0;i<=8;i++){const f=i/8,h=mix(.072,.034,f*f);panel(b,o(.092+.050*f,0,0),.016,h*2,.0138-.0002*i,.004,.003,card)}
   piping(b,edge,.0052,0xb5552f,7,2)
   // The eye, and a good strong string.
   const eye=Array.from({length:17},(_,i)=>o(.116+Math.cos(i/16*TAU)*.019,Math.sin(i/16*TAU)*.019,.008));piping(b,eye,.0062,0xe9b04a,7,1);oval(b,o(.116,0,.0062),.014,.014,.002,0x4a2f22,{segments:14,steps:4})
   for(const s of [-1,1])piping(b,[o(.116,0,.012),o(.150,.020*s,.026),o(.196,.052+.030*s,.018),o(.214,.104+.012*s,.004),o(.190+.016*s,.150,.0)],.0048,s>0?0xc9a878:0xb8925e,6,5)
   // To whom, and where to.
   for(const [y,a,c] of [[.030,-.130,.002],[.006,-.130,-.018],[-.018,-.130,-.034]] as const)piping(b,[o(a,y,.0085),o(mix(a,c,.35),y+.003,.0085),o(mix(a,c,.7),y-.002,.0085),o(c,y+.001,.0085)],.0036,0x6b4a34,5,3)
   piping(b,[o(-.128,-.048,.009),o(-.04,-.048,.0095),o(.034,-.048,.009)],.0068,0xc8503a,7,3);for(const s of [-1,1])piping(b,[o(.014,-.048+.020*s,.009),o(.038,-.048,.0095)],.0068,0xc8503a,7,1)
   panel(b,o(.050,.034,.008),.050,.056,.005,.005,.002,0x5f9284);piping(b,Array.from({length:7},(_,i)=>{const a=-2.6+i*.36;return o(.050+Math.cos(a)*.014,.044+Math.sin(a)*.017,.0125)}),.0054,0xf3c23a,7,2)
   const root=new T.Group(),m=b.mesh(celPaint(u,shiny),'Address Label');m.rotation.set(-.10,-.24,.22);root.add(m)
   return root
}
// A pigeon with a cap and a bag, and very good at finding things.
export function postPigeon(u:Fields){
   const b=new Draft(),o=(x:number,y:number,z:number)=>new V(x,y,z),grey=new T.Color(0x9aa6b6),neck=new T.Color(0x5f9690),white=new T.Color(0xf1ece0),c0=new T.Color()
   loft(b,[[-.15,.012,.004,0,-.028],[-.12,.030,.012,0,-.020],[-.07,.050,.046],[0,.072,.074],[.05,.066,.070,0,.006],[.09,.044,.048,0,.022],[.12,.036,.036,0,.040],[.15,.034,.034,0,.058],[.172,.022,.022,0,.066],[.18,0,0,0,.068]],0x9aa6b6,{segments:26,steps:4,rotation:q(Math.PI*.36),pigment:(c,_a,y)=>{c.copy(grey).lerp(neck,smooth(.045,.075,y)*smooth(.125,.10,y)).lerp(white,smooth(.03,-.06,y)*.35)}})
   void c0
   for(const s of [-1,1]){
      const k=b.count;for(let j=0;j<=6;j++)for(let i=0;i<=3;i++){const f=j/6,v=i/3;b.point(o(s*(.070+.012*Math.sin(f*Math.PI)-.02*f),.028-.062*v*(1-.45*f)-.062*f,.040-.165*f),c0.set(j>4?0x3b4256:0x8492a4),f,v,.92)}b.join(k,3,6)
      oval(b,o(s*.030,.163,.108),.0075,.009,.006,0x241a1c,{segments:9,steps:5});oval(b,o(s*.028,.166,.1135),.0022,.0026,.002,0xffffff,{segments:6,steps:4})
      piping(b,[o(s*.024,-.066,.010),o(s*.026,-.112,.016),o(s*.026,-.116,.040)],.0055,0xd9704e,6,2)
   }
   piping(b,[o(0,.150,.126),o(0,.143,.158)],.0085,0xe9b04a,7,1)
   // Cap, strap and bag.
   loft(b,[[0,.037,.037],[.016,.040,.040],[.030,.044,.042],[.038,.030,.030],[.040,0,0]],0x2f5f9a,{segments:20,steps:2,origin:o(0,.182,.086),rotation:q(-.10)});oval(b,o(0,.186,.120),.034,.005,.022,0x22426c,{segments:14,steps:5});oval(b,o(0,.200,.126),.007,.007,.004,0xf0c24a,{segments:9,steps:5})
   piping(b,[o(-.052,.060,.052),o(0,.052,.102),o(.060,.010,.070),o(.078,-.030,.020)],.0055,0xa8563a,6,5);panel(b,o(.086,-.046,.010),.026,.060,.074,.012,.006,0xa8563a);panel(b,o(.092,-.030,.010),.022,.030,.066,.010,.005,0xc9744f)
   panel(b,o(.094,-.004,.012),.004,.034,.048,.003,.002,0xfff1cf)
   const m=b.mesh(celPaint(u,shiny),'Post Pigeon');m.position.y=-.03;return m
}
