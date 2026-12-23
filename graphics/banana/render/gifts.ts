import * as T from 'three'
import {V,TAU,smooth} from '../../src/math'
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
