import {V,mix,rng} from '../../src/math'
import {railing} from '../../src/environment/decks'
import {halfColumn,jamb,voussoirs} from '../../src/environment/walls'
import {cluster,drips} from '../../src/environment/amber'
import type {Side} from './fittings'
import {at,brass,bronze,copper,cream,dark,ink,iron,steel,type Smith} from './smith'
import {alley,anchors,arch,cave,cellarY,chamber,cradle,eastEnd,far,gantryY,grates,isle,ledge,lobby,northBank,pit,ribs,shore,side,sluice,southBank,southEnd,tide,tunnel,vaultAt,westEnd} from './plan'

// What stands still under the hall: the vaults over the lake of syrup, the
// piers they rest on, the first room, the chamber of the roots and the tunnel.
const X=new V(1,0,0),Y=new V(0,1,0),Z=new V(0,0,1),clay=0x6d4c42,old=0x5f463f,yellow=0xc8892b,capstone=0x9a8a72
const dressed=[0xa8977b,0x94846b,0xb3a286,0x8a7a62] as const
const mid=(cave.n0+cave.n1)/2,span=(cave.n1-cave.n0)/2
// How high the underside of a rib is, that far from the middle.
export const soffit=(n:number)=>{const u=Math.min(1,Math.abs(n-mid)/span);return cave.top-.8-5.2*u**4.5}
// One arch of brick across the whole cave.
function rib(b:Smith,slab:Smith,x:number){
   const w=.8,steps=30,tone=ink(0x7a5446),dim=ink(0x67463c),p=new V()
   for(let i=0;i<steps;i++){
      const a=cave.n0+(cave.n1-cave.n0)*i/steps,e=cave.n0+(cave.n1-cave.n0)*(i+1)/steps,ya=soffit(a),ye=soffit(e),far_=(a-cave.n0)*1.1,next=(e-cave.n0)*1.1
      let k=b.count
      for(const [n,y,s,f] of [[a,ya,-w,far_],[e,ye,-w,next],[e,ye,w,next],[a,ya,w,far_]] as const)b.point(p.copy(at(x+s,n,y)),dim,s,f,.86,-1,0)
      b.quad(k,k+1,k+2,k+3,true)
      for(const s of [-w,w]){
         k=b.count
         for(const [n,y] of [[a,ya],[e,ye],[e,cave.top],[a,cave.top]] as const)b.point(p.copy(at(x+s,n,y)),tone,n,y,.94,0,0)
         b.quad(k,k+1,k+2,k+3,s<0)
      }
      // A ring of bricks on edge, a little proud of the arch.
      for(const s of [-w-.05,w+.05]){
         k=b.count
         for(const [n,y,v,f] of [[a,ya-.04,0,far_],[e,ye-.04,0,next],[e,ye+.5,.54,next],[a,ya+.5,.54,far_]] as const)b.point(p.copy(at(x+s,n,y)),ink(0x8f6450),v,f,1,-1,0)
         b.quad(k,k+1,k+2,k+3,s<0)
      }
   }
   // The piers, with a stone on each where the arch begins.
   for(const [n0,n1] of [[cave.n0,cave.n0+1],[cave.n1-1.5,cave.n1]] as const){
      // Round ones, with a foot and a ring where the arch begins.
      const south=n0===cave.n0,foot=at(x,south?n0:n1,0),out=new V(0,0,south?-1:1),flat=n1-n0,y=cellarY
      halfColumn(b,foot,out,[[1,cave.bed],[1,-4],[1,y],[1,3],[1,4.9]],0x7d5244,{flat,bricks:true,foot:.6})
      halfColumn(slab,foot,out,[[1.02,y-.1],[1.20,y-.02],[1.20,y+.34],[1.15,y+.42],[1.08,y+.46],[1.10,y+.62],[1.05,y+.70],[.99,y+.72]],0x9d8c72,{flat,foot:.7})
      halfColumn(slab,foot,out,[[.99,4.52],[1.07,4.58],[1.07,4.68],[1.01,4.74],[1.10,4.84],[1.22,4.92],[1.22,5.16],[1.10,5.24],[.9,5.26]],capstone,{flat})
   }
}
export function cellar({iron:s,slab,brick:b,board,coat:own,amber}:Side){
   const coat=own??b
   const r=rng(8123)
   // ----------------------------------------------------- round the lake
   {
      const {x0,x1,n0,n1,bed,top}=cave
      coat.box(x0-.6,x1+.6,n1,n1+.5,bed,top,clay,{skip:'tbnew',foot:.6})
      coat.box(x1,x1+.5,n0,n1,bed,top,clay,{skip:'tbnes',foot:.6})
      // The south wall goes round the gate, and round the end of the tunnel.
      const S=(a:number,e:number,y0:number,y1:number)=>coat.box(a,e,n0-.5,n0,y0,y1,clay,{skip:'tbsew',foot:.7})
      S(x0-.6,47,bed,top);S(47,53,5,top);S(47,53,bed,cellarY);S(53,tunnel.east,bed,top);S(tunnel.east,tunnel.x1,tunnel.top,top);S(tunnel.east,tunnel.x1,bed,cellarY);S(tunnel.x1,x1+.6,bed,top)
      // The west wall, and the mouth of the sluice with an arch of stone.
      const w=(a:number,e:number,y0:number,y1:number)=>coat.box(x0-.5,x0,a,e,y0,y1,clay,{skip:'tbwns',foot:.65})
      w(n0,sluice.n0,bed,top);w(sluice.n1,n1,bed,top);w(sluice.n0,sluice.n1,sluice.top,top)
      const q=(sluice.n0+sluice.n1)/2,h=(sluice.n1-sluice.n0)/2
      slab.box(x0-.4,x0+.5,sluice.n0-.7,sluice.n0,bed,sluice.top,capstone,{skip:'b'});slab.box(x0-.4,x0+.5,sluice.n1,sluice.n1+.7,bed,sluice.top,capstone,{skip:'b'})
      for(let i=0;i<11;i++){const g=(i+.5)/11*Math.PI,c=Math.cos(g),t=Math.sin(g);slab.solid(at(x0+.08,q+c*(h+.35),sluice.top+t*1.5),new V(0,-c*.4+0,-t).normalize(),new V(0,t,-c),X,.50,.42,.45,i===5?0xb09a78:capstone)}
      // Behind it it is dark, and the syrup goes round a corner.
      b.box(x0-7,x0-.5,sluice.n0-.6,sluice.n0,bed,4.4,0x3a241d,{skip:'tbsew'});b.box(x0-7,x0-.5,sluice.n1,sluice.n1+.6,bed,4.4,0x3a241d,{skip:'tbnew'});b.box(x0-7,x0-.5,sluice.n0,sluice.n1,4,4.4,0x2a1a16,{skip:'tnesw'});b.box(x0-7.2,x0-7,sluice.n0,sluice.n1,bed,4.4,0x1a1110,{skip:'tbnsw'})
      // Rails of iron, in which the gate runs, and its gallows with a wheel.
      for(const n of [sluice.n0-.1,sluice.n1+.1])s.box(x0+.45,x0+.75,n-.16,n+.16,bed,8.6,steel);s.girder(at(x0+.6,sluice.n0-.5,8.8),at(x0+.6,sluice.n1+.5,8.8),.3,.5,yellow)
      s.drum(at(x0+.45,q,8.35),at(x0+.75,q,8.35),.42,bronze,{sides:18});s.drum(at(x0+.55,-.6,8.3),at(x0+.85,-.6,8.3),.34,bronze,{sides:16});s.beam(at(x0,-.6,8.8),at(x0+1.4,-.6,8.8),.22,.3,yellow)
      // A bitt on the edge of the platform. That is where the rope ends.
      const o=sluice.rope;s.lathe(o.x,o.n,[[.30,cellarY],[.30,cellarY+.10],[.17,cellarY+.18],[.15,cellarY+.72],[.24,cellarY+.80],[.24,cellarY+.92],[.10,cellarY+.98],[0,cellarY+.98]],steel,16);s.drum(at(o.x-.38,o.n,cellarY+.56),at(o.x+.38,o.n,cellarY+.56),.06,brass,{sides:10})
      railing(s,[at(26.9,.7,cellarY),at(25.4,.7,cellarY)],0xa8482e);railing(s,[at(22.6,.7,cellarY),at(23,.7,cellarY)],0xa8482e)
   }
   for(const x of ribs)rib(b,slab,x)
   // --------------------------------------------- the ceiling between them
   {
      const xs=[cave.x0,...ribs,cave.x1],y=cave.top,p=new V()
      for(let i=1;i<xs.length;i++){
         const a=xs[i-1]+(i>1?.8:0),e=xs[i]-(i<xs.length-1?.8:0),n=Math.max(1,Math.round((e-a)/3.6)),w=(e-a)/n
         for(let j=0;j<n;j++){
            const x0=a+w*j,seg=7
            if(j)s.girder(at(x0,cave.n0,y-.42),at(x0,cave.n1,y-.42),.30,.56,0x4a3a34)
            // A flat vault of brick from one girder to the next.
            for(let k=0;k<seg;k++){
               const f=k/seg,g=(k+1)/seg,h=(t:number)=>y-.62+.50*(1-(2*t-1)**2),c=b.count,tone=ink(0x60443c)
               for(const [t,m] of [[f,cave.n0],[g,cave.n0],[g,cave.n1],[f,cave.n1]] as const)b.point(p.copy(at(x0+w*t,m,h(t))),tone,m,x0+w*t,.66+.3*Math.sin(t*Math.PI),0,0)
               b.quad(c,c+1,c+2,c+3,true)
            }
         }
      }
      // Round every grate a frame of iron, that hangs a little lower.
      for(const o of grates){
         const h=o.half,top=o.n<cave.n0?chamber.top:y,lo=o.n<cave.n0?top-.5:y-.92
         for(const [x0,x1,n0,n1] of [[-h-.4,h+.4,-h-.4,-h],[-h-.4,h+.4,h,h+.4],[-h-.4,-h,-h,h],[h,h+.4,-h,h]] as const)s.box(o.x+x0,o.x+x1,o.n+n0,o.n+n1,lo,top+.3,0x54483f)
         for(let k=-2;k<=2;k++){s.box(o.x+k*.62-.05,o.x+k*.62+.05,o.n-h,o.n+h,lo+.06,lo+.22,dark,{skip:'ns'});s.box(o.x-h,o.x+h,o.n+k*.62-.05,o.n+k*.62+.05,lo+.10,lo+.24,dark,{skip:'ew'})}
      }
   }
   // --------------------------------------------- pipes, and what runs in them
   s.pipe([at(38.9,29.2,3.6),at(38.9,26.2,3.6),at(38.9,25.4,2.2)],.62,copper,{turn:1,every:2,sides:16});s.drum(at(38.9,29.4,3.6),at(38.9,28.9,3.6),1.05,iron,{sides:20})
   s.pipe([at(107.8,17.2,3.4),at(105.2,17.2,3.4),at(104.4,17.2,2)],.62,copper,{turn:1,every:2,sides:16});s.drum(at(108,17.2,3.4),at(107.5,17.2,3.4),1.05,iron,{sides:20})
   s.pipe([at(22.4,-7.1,6.4),at(46.2,-7.1,6.4)],.30,0x6f4a36,{every:4});s.pipe([at(54,-7.1,7.2),at(107.6,-7.1,7.2)],.36,0x5d5650,{every:4});s.pipe([at(54,-7.15,8),at(107.6,-7.15,8)],.18,copper,{every:3})
   s.pipe([at(22.4,28.9,6),at(107.6,28.9,6)],.30,0x6f4a36,{every:5});s.pipe([at(107.5,-7,9),at(107.5,28,9)],.34,0x5d5650,{every:4})
   // ------------------------------------------------- the gantry hangs on rods
   {
      const g=gantryY-.35,hang=(x:number,n:number)=>{s.drum(at(x,n,g),at(x,n,cave.top-.4),.045,dark,{sides:6,caps:''});s.box(x-.14,x+.14,n-.14,n+.14,g-.12,g+.02,iron)}
      for(const x of [66.4,73.2,76.8,83.6])for(const n of [21.9,29])hang(x,n)
      for(const x of [58.7,53.2,47])for(const n of [alley.n0+.12,alley.n1-.12])hang(x,n)
      for(const x of [westEnd.x0+.4,westEnd.x1-.4])for(const n of [westEnd.n0+.3,westEnd.n1-.3])hang(x,n)
      for(const x of [eastEnd.x0+.4,98,eastEnd.x1-.4])for(const n of [eastEnd.n0+.3,28.8])hang(x,n)
      for(const x of [southEnd.x0+.3,southEnd.x1-.3])for(const n of [southEnd.n1-.3,-7])hang(x,n)
      for(const x of [87])for(const n of [23.6,25.4])hang(x,n)
      // A stripe along the edge of the narrow walk.
      for(const n of [alley.n0+.10,alley.n1-.10])s.box(alley.x0,alley.x1,n-.07,n+.07,gantryY,gantryY+.022,yellow,{skip:'b'})
      // The two places where the ropes of the plates are made fast.
      s.lathe(68.9,22.1,[[.20,gantryY],[.20,gantryY+.08],[.09,gantryY+.12],[.08,gantryY+.9],[.14,gantryY+.96],[0,gantryY+1.0]],steel,12)
      // What the roots have wound themselves round.
      for(const o of anchors)s.lathe(o.x,o.n,[[.46,gantryY],[.46,gantryY+.14],[.26,gantryY+.26],[.24,gantryY+1.2],[.40,gantryY+1.34],[.40,gantryY+1.52],[.12,gantryY+1.62],[0,gantryY+1.62]],steel,18)
      // The wheel over which basket and vat hang.
      const c=cradle,cx=(c.x0+c.x1)/2,cn=(c.n0+c.n1)/2;s.girder(at(cx,cn,cave.top-.85),at(c.vat.x,c.vat.n,cave.top-.85),.26,.4,yellow);for(const [x,n] of [[cx,cn],[c.vat.x,c.vat.n]] as const){const d=new V(c.vat.x-cx,0,cn-c.vat.n).normalize(),q=new V(d.z,0,-d.x).multiplyScalar(.13);s.drum(at(x,n,cave.top-1.15).sub(q),at(x,n,cave.top-1.15).add(q),.44,bronze,{sides:20})}
   }
   // ------------------------------------------------------------ on the banks
   {
      const crate=(x:number,n:number,y:number,q:number)=>board.box(x-q/2,x+q/2,n-q/2,n+q/2,y,y+q,0xb27e3d)
      void crate
      // Barrels against the walls, where nobody has to pass.
      const cask=(x:number,n:number,y:number,k=1)=>{board.lathe(x,n,[[0,y],[.40*k,y],[.50*k,y+.30*k],[.53*k,y+.55*k],[.50*k,y+.80*k],[.40*k,y+1.1*k],[0,y+1.1*k]],0xa8703a,14);for(const h of [.16,.38,.72,.94])s.drum(at(x,n,y+h*k-.03),at(x,n,y+h*k+.03),(.43+.095*Math.sin(h/1.1*Math.PI))*k+.012,dark,{sides:14,caps:''})}
      for(const [x,n,y,k] of [[41.2,-6.9,cellarY,1],[42.3,-7,cellarY,.9],[66.6,28.6,northBank.y,1],[70,28.7,northBank.y,1.05],[71.1,28.5,northBank.y,.9],[107.2,-6.8,cellarY,1.1],[106,-7,cellarY,.95],[107.3,-5.6,cellarY,.9],[93.2,-6.9,cellarY,1],[107.2,9.4,cellarY,1],[105.2,28.5,gantryY,1],[91,18.4,gantryY,.95]] as const)cask(x,n,y,k)
      // Consoles under the ledge in the west.
      for(const n of [ledge.n0+.6,(ledge.n0+ledge.n1)/2,ledge.n1-.6])s.beam(at(cave.x0,n,ledge.y-2.6),at(ledge.x1-.6,n,ledge.y-.5),.22,.34,iron)
      // The edges of the bank by the stairs.
      for(const [x,n] of [[southBank.x1-.2,-1.8],[southBank.x0+.3,-1.8],[far.x0+.3,far.n0+.3],[far.x0+.3,far.n1-.3],[northBank.x0+.3,northBank.n0+.3],[northBank.x1-.3,northBank.n0+.3],[shore.x1-.6,shore.n1-.4]] as const){const y=n>20?northBank.y:cellarY;s.lathe(x,n,[[.17,y],[.17,y+.06],[.10,y+.12],[.09,y+.62],[.15,y+.68],[.15,y+.78],[0,y+.82]],iron,12)}
      // How deep it is, painted on the pier by the gate.
      for(let k=0;k<9;k++){const y=-6+k*.75;halfColumn(s,at(44.5,cave.n0,0),new V(0,0,-1),[[1.012,y],[1.014,y+.10]],k%2?cream:0xb23a26,{flat:1})}
      void r;void pit;void tide
   }
   // ---------------------------------------------- the first room of the cellar
   {
      const {x0,x1,n0,n1,top}=lobby
      for(const n of [n0+2.6,(n0+n1)/2,n1-2.6]){s.girder(at(x0,n,top-.25),at(x1,n,top-.25),.36,.5,iron);for(const x of [x0+.3,x1-.3])if(x<50||n<side.n0-.7||n>side.n1+.7){const o=new V(x<50?1:-1,0,0),f=at(x<50?x0:x1,n,0),y=cellarY;halfColumn(b,f,o,[[.46,y],[.46,3],[.46,top-.9]],0x8a5743,{bricks:true,flat:.9,foot:.7});halfColumn(slab,f,o,[[.66,y],[.66,y+.40],[.58,y+.50],[.60,y+.66],[.46,y+.78]],0x9d8c72,{flat:.9,foot:.7});halfColumn(slab,f,o,[[.45,top-1.1],[.56,top-1.04],[.56,top-.94],[.50,top-.9],[.72,top-.62],[.72,top-.45],[.5,top-.42]],capstone,{flat:.9})}}
      s.pipe([at(x0+.7,n0+.1,4.6),at(x0+.7,n1,4.6)],.34,0x6f4a36,{every:4});s.pipe([at(x1-.6,n0+.1,5.6),at(x1-.6,n1,5.6)],.24,0x5d5650,{every:3})
      for(const [a,e] of [[x0-1,pit.x0],[pit.x1,x1+1]] as const)coat.box(a,e,pit.n1+.3,pit.n1+.985,cellarY-.1,top,clay,{skip:'tb',foot:.66})
      // The gate in the north, and the one through which the roots have come.
      // Both are made of dressed stone, with a flat arch over the way.
      for(const x of [46.86,53.14])jamb(slab,at(x,n1+.5,cellarY),X,Z,4.35,[.26,.66],dressed)
      lintel(slab,at(50,n1+.5,5.02),X,Z,3.45,.62,.68)
      for(const n of [side.n0-.02,side.n1+.02])jamb(slab,at(x1+.5,n,cellarY),Z,X,side.top-cellarY-.1,[.22,.64],dressed)
      lintel(slab,at(x1+.5,(side.n0+side.n1)/2,side.top-.06),Z,X,2.15,.52,.66)
      for(const [x,n,q] of [[45.2,-11,1.2],[55.6,-19.3,1.1]] as const)board.box(x-q/2,x+q/2,n-q/2,n+q/2,cellarY,cellarY+q,0xb27e3d)
      // The way to the chamber, low and round.
      vault(b,coat,x1+1,chamber.x0,side.n0-.4,side.n1+.4,side.spring,side.top)
   }
   // ------------------------------------------------ the chamber of the roots
   {
      const {x0,x1,n0,n1,top,brink,spring}=chamber,Yy=cellarY
      const W=(a:number,e:number,c:number,d:number,y0:number,y1:number,skip:string)=>coat.box(a,e,c,d,y0,y1,old,{skip,foot:.62})
      W(x0-.4,x0,n0,side.n0-.4,Yy,top,'tbwns');W(x0-.4,x0,side.n1+.4,n1,Yy,top,'tbwns');W(x0-.4,x0,side.n0-.4,side.n1+.4,side.top-.4,top,'tbwns')
      W(x0,x1,n0-.4,n0,-3,top,'tbsew');W(x0,x1,n1,n1+.4,-3,top,'tbnew')
      W(x1,x1+.4,n0,tunnel.n0,-3,top,'tbens');W(x1,x1+.4,tunnel.n1,n1,-3,top,'tbens');W(x1,x1+.4,tunnel.n0,tunnel.n1,tunnel.top,top,'tbens');W(x1,x1+.4,tunnel.n0,tunnel.n1,-3,Yy-.4,'tbens')
      // A vault over it, in brick as well, with four ribs of iron.
      vault(b,undefined,x0,x1,n0,n1,spring,top)
      for(const x of [66,75.6,80.6]){
         voussoirs(slab,at(x,(n0+n1)/2,spring),Z,X,(n1-n0)/2-.42,top-spring-.42,dressed,{many:25,thick:.5,deep:.72,key:1.1})
         for(const [n,o] of [[n0,-1],[n1,1]] as const){const f=at(x,n,0),w=new V(0,0,o),y=x>brink?-3:Yy;halfColumn(b,f,w,[[.42,y],[.42,3],[.42,5.6]],0x8a5743,{bricks:true,flat:.95,foot:.7});halfColumn(slab,f,w,[[.42,5.46],[.52,5.52],[.50,5.66],[.68,5.92],[.68,6.14],[.46,6.24]],capstone,{flat:.95});if(x<brink)halfColumn(slab,f,w,[[.60,y],[.60,y+.38],[.53,y+.47],[.55,y+.62],[.42,y+.74]],0x9d8c72,{flat:.95,foot:.7})}
      }
      // The edge of the ditch.
      s.box(brink-.5,brink+.05,n0,tunnel.n0,Yy,Yy+.05,iron,{skip:'b'});s.box(brink-.5,brink+.05,tunnel.n1,n1,Yy,Yy+.05,iron,{skip:'b'});b.box(brink-.4,brink,n0,n1,-3,Yy-.4,old,{skip:'tbwns'})
      for(const n of [tunnel.n0-.24,tunnel.n1+.24])jamb(slab,at(x1+.12,n,Yy-1),Z,X,tunnel.top-Yy+.98,[.24,.46],dressed)
      lintel(slab,at(x1+.12,(tunnel.n0+tunnel.n1)/2,tunnel.top-.04),Z,X,2.55,.58,.48)
   }
   // --------------------------------------------------------------- the tunnel
   {
      const t=tunnel
      vault(b,undefined,t.x0+.4,t.x1,t.n0,t.n1,t.spring,t.top)
      // Its north wall ends where the way turns the corner, at a doorway.
      coat.box(t.x0+.4,t.x1,t.n0-.4,t.n0,cellarY,t.spring,old,{skip:'tbsew',foot:.66});coat.box(t.x0+.4,t.east,t.n1,t.n1+.4,cellarY,t.spring,old,{skip:'tbnew',foot:.66})
      coat.box(t.east,t.x1,t.n1,t.n1+.3,t.spring,t.top,old,{skip:'tews'})
      for(const x of [t.east-.02,t.x1+.02])jamb(slab,at(x,t.n1+.15,cellarY),X,Z,t.spring-cellarY-.06,[.24,.34],dressed)
      lintel(slab,at((t.east+t.x1)/2,t.n1+.15,t.spring-.04),X,Z,2.5,.5,.36)
      coat.box(t.x1,t.x1+.4,t.n0,cave.n0-.5,cellarY,t.top,old,{skip:'tbens'})
      // Round the corner, and out onto the shore.
      const n0=t.n1,n1=cave.n0-.5;coat.box(t.east-.4,t.east,n0,n1,cellarY,t.top,old,{skip:'tbwns'});b.box(t.east,t.x1,n0,n1,t.top,t.top+.2,old,{skip:'tnesw'})
      // Every few steps a ring of stone, on two flat piers.
      for(const x of [87.4,90.9,94.4]){voussoirs(slab,at(x,(t.n0+t.n1)/2,t.spring),Z,X,(t.n1-t.n0)/2-.20,t.top-t.spring-.20,dressed,{many:11,thick:.34,deep:.62,key:1.15});for(const [n,k] of [[t.n0,1],[t.n1,-1]] as const)jamb(slab,at(x,n+k*.04,cellarY),X,Z,2.2,[.30,.17],dressed,{every:.55,soft:.07,proud:.05})}
      s.pipe([at(t.x0+1,t.n0+.3,3.5),at(t.x1-.4,t.n0+.3,3.5),at(t.x1-.4,cave.n0-.6,3.5)],.14,copper,{every:3});for(const x of [t.east-.02,t.x1+.02])jamb(slab,at(x,cave.n0-.14,cellarY),X,Z,t.top-cellarY-.06,[.24,.34],dressed);lintel(slab,at((t.east+t.x1)/2,cave.n0-.14,t.top-.04),X,Z,2.5,.56,.36)
      if(amber)sugar(amber)
      // Arches that somebody has walled up, one between every two piers.
      for(const [i,x] of ribs.entries())if(i){const c=(x+ribs[i-1])/2;arcade(slab,at(c,cave.n1,cellarY+1.9),1);if(c<46||c>54&&c<92)arcade(slab,at(c,cave.n0,cellarY+1.9),-1)}
   }
}
// A barrel vault from wall to wall. The plan knows how high it is where.
function vault(b:Smith,walls:Smith|undefined,x0:number,x1:number,n0:number,n1:number,spring:number,top:number){
   const seg=14,p=new V(),tone=ink(old)
   if(walls){walls.box(x0,x1,n0-.4,n0,cellarY,spring,old,{skip:'tbsew',foot:.66});walls.box(x0,x1,n1,n1+.4,cellarY,spring,old,{skip:'tbnew',foot:.66})}
   for(let i=0;i<seg;i++){
      const g=i/seg*Math.PI,h=(i+1)/seg*Math.PI,f=(1-Math.cos(g))/2,e=(1-Math.cos(h))/2,c=b.count
      for(const [x,q] of [[x0,f],[x1,f],[x1,e],[x0,e]] as const)b.point(p.copy(at(x,n0+(n1-n0)*q,vaultAt(q,spring,top))),tone,x,q*(n1-n0),.9,0,0)
      b.quad(c,c+1,c+2,c+3,false)
   }
}
// A flat arch: wedges side by side, each with its foot towards the middle.
function lintel(d:Smith,mid_:V,x:V,out:V,half:number,high:number,deep:number,many=9){
   for(let i=0;i<many;i++){
      const u=(i+.5)/many*2-1,key=i===(many-1)/2,lean=u*.30,c=mid_.clone().addScaledVector(x,u*half);c.y+=high/2+(key?.07:0)
      const y=new V().addScaledVector(x,lean).setY(1).normalize(),z=out.clone(),w=new V().crossVectors(y,z).normalize()
      d.solid(c,w,y,z,half/many-.012,high/2+(key?.10:0),deep+(key?.08:0),ink(dressed[Math.floor(d.dice(0,3.999))]).clone().multiplyScalar(d.dice(.9,1.1)),{soft:.08})
   }
}
function arcade(d:Smith,mid_:V,s:1|-1){
   const out=new V(0,0,s),half=2.5
   voussoirs(d,mid_,X,out,half,1.7,dressed,{many:15,thick:.44,deep:.30,key:1.25,soft:.07})
   for(const k of [-1,1])jamb(d,mid_.clone().addScaledVector(X,k*(half+.22)).setY(cellarY),X,out,1.9,[.20,.14],dressed,{every:.48,soft:.07,proud:.07})
}
// Where syrup has dried for a hundred years. None of it is in anybody's way:
// it sits high on the piers, in corners, and hangs from the girders.
function sugar(d:Smith){
   const r=d.dice,o=(x:number,y:number,z:number)=>new V(x,y,z).normalize()
   for(const [x,n,y,w,s,m] of [
      [33,cave.n0+1,3.1,o(-.5,.5,-.8),.9,8],[56,cave.n0+1,3.2,o(.5,.6,-.7),.8,7],[67.5,cave.n0+.9,2.9,o(-.4,.7,-.8),1.0,9],[79,cave.n0+1,3.0,o(.5,.6,-.7),1.0,8],[90.5,cave.n0+.9,3.3,o(-.5,.7,-.6),.8,7],
      [44.5,cave.n1-1.3,2.9,o(.4,.7,.7),1.0,8],[56,cave.n1-1.4,2.6,o(-.5,.7,.7),1.3,10],[90.5,cave.n1-1.4,3.0,o(-.5,.6,.7),1.1,9],[102,cave.n1-1.4,2.8,o(.4,.7,.7),.9,7],
      [cave.x0+.1,8,3.4,o(1,.5,.2),1.1,9],[cave.x0+.1,27.6,2.6,o(1,.7,.4),1.2,9],[cave.x1-.1,21.5,2.6,o(-1,.6,-.2),1.2,10],[cave.x1-.1,26.8,4.4,o(-1,.3,.2),.8,7],
      [isle_.x0-.1,isle_.n0-.1,.1,o(-1,1,1),.7,8],[far.x1+.05,far.n0-.1,.1,o(.7,1,.8),.8,8],
      [chamber.x0+.2,chamber.n0+.2,1.0,o(1,1.1,-1),1.5,11],[chamber.x0+.2,chamber.n1-.2,3.4,o(1,.3,1),.8,7],[chamber.x1-.2,chamber.n0+.2,-.6,o(-1,1.2,-1),1.5,11],[chamber.x1-.1,chamber.n1-.3,5,o(-1,.2,1),.9,7],
      [tunnel.x1-.1,tunnel.n0+.1,.8,o(-1,1.2,-1),.8,9],[lobby.x1-.1,lobby.n0+.2,.8,o(-1,1.4,-1),.7,8]
   ] as const)cluster(d,at(x,n,y),w,s,m)
   // From the arches it hangs in rows.
   for(const x of ribs)for(let k=0;k<9;k++){
      const n=mix(cave.n0+3,cave.n1-4,(k+r(.1,.9))/9),l=r(.3,1.1)
      if(r(0,1)<.72)drips(d,at(x+r(-.6,.6),n,soffit(n)-.01),.26,l,Math.round(r(3,7)))
   }
}
const isle_=isle
// The way out of the shaft. It belongs to both.
export function shaftway({slab}:Side){
   for(const x of [arch.x0-.02,arch.x1+.02])jamb(slab,at(x,pit.n1+.5,cellarY),X,Z,arch.top-cellarY-.06,[.24,.64],dressed)
   lintel(slab,at((arch.x0+arch.x1)/2,pit.n1+.5,arch.top-.04),X,Z,2.8,.6,.66)
}
void Y;void Z
