import * as T from 'three'
import type {Hung} from '../../src/gameplay/boughs'
import {leaves} from '../../src/art/foliage'
import {Draft} from '../../src/art/mesh'
import {pad} from '../../src/art/petals'
import {Rocks,stone} from '../../src/art/rock'
import {stand,type Instance} from '../../src/environment/instances'
import {broadleaf,drape,farGiant,fern,giant,grapes,hollowLog,liana,lotus,toadstools,trellis} from '../../src/environment/jungle'
import {brambles,seated} from '../../src/environment/shrubs'
import {Verge} from '../../src/environment/verge'
import {V,TAU,clamp,mix,noise,rng,smooth} from '../../src/math'
import type {Fields} from '../../src/render/field'
import {celPaint} from '../../src/cast/paint'
import {bow} from '../../src/render/shy'
import {violet} from '../render/paints'
import {frondOf,giantBarkOf,grapeOf} from '../../src/render/wildwood'
import {cella,climb,crest,onBack} from './hill'
import {bays,painted,relay,stairs} from './crossing'
import {nearDoorstone,nearHouse} from './village'
import {dial,swing} from './hearths'
import {booth,bankAt,bearingOf,beyond,court,dell,descent,falls,ground,lanes,pool,relief,ring,river,roads,shoreAt,shrine,sown,start,terraces,village} from './land'

// Trees with a place of their own: x, n, height, girth, which kind.
export interface Stem{x:number;n:number;tall:number;girth:number;kind:number;turn:number}
const t=(x:number,n:number,tall=19,girth=1.15,kind=0,turn=0):Stem=>({x,n,tall,girth,kind,turn})
export const treetops=[t(59,41,24,1.75,0,.3),t(73,31,25,1.85,1,2.1),t(69,53,24,1.7,2,4)]
export const giants:Stem[]=[
   // Either side of the way down, and of the first look at the lake.
   t(-20.5,-66.5,21,1.45,0,.5),t(24.5,-66.5,22,1.5,1,1.9),t(-31,-68,20,1.2,1,3),
   t(-64,-40,20,1.25,2,1),t(-70,-24,21,1.2,0,2.2),t(-44.5,-20.5,17,.95,1,2),t(-67,20,20,1.2,1,.7),t(-72,36,21,1.25,2,3.1),
   t(-33,64,20,1.2,0,1.3),t(-66,63,20,1.2,1,2.6),t(-19.5,63.6,18,1.05,2,.3),
   t(29,66,19,1.15,1,2.4),t(46,61,21,1.3,0,3.6),...treetops,t(80,43,21,1.2,1,1.1),
   t(60.5,-14.5,19,1.1,2,1.6),t(79,-13,20,1.2,0,2.9),t(65,-25,19,1.15,1,.8),
   t(-59,-68,19,1.15,0,2),t(-37,-73,19,1.2,2,.9)
]
export const shadeAt=(x:number,n:number)=>{let s=.12;for(const o of giants){const d=(x-o.x)**2+(n-o.n)**2;if(d<260)s+=.95*Math.exp(-d/62)}const r=Math.hypot(x,n),e=r-bankAt(bearingOf(x,n));return clamp(s+.6*smooth(-12,2,e))}
const spots=[{x:start.x,n:-85.5,r:6},{x:0,n:-51,r:8},{x:court.x,n:court.n,r:court.r+1.2},{x:shrine.x,n:shrine.n,r:5.4},{x:5.2,n:62.2,r:4.2},{x:village.x,n:village.n,r:12},{x:dell.x,n:dell.n,r:6},...painted.flatMap(o=>[{x:o.at.x,n:-o.at.z,r:3},{x:o.at.x*.95,n:-o.at.z*.95,r:2.4}]),{...relay,r:1.4}]
// How far a plant of radius r would stand clear of everything. Below zero: not here.
export function clear(x:number,n:number){
   let d=lanes.at(x,n).distance
   for(const o of spots)d=Math.min(d,Math.hypot(x-o.x,n-o.n)-o.r)
   for(const o of giants)d=Math.min(d,Math.hypot(x-o.x,n-o.n)-o.girth*2.1)
   return Math.min(d,river.near(x,n).distance-3.4,Math.hypot(x-pool.x,n-pool.n)-pool.r-.6)
}
const inside=(x:number,n:number)=>{const r=Math.hypot(x,n),b=bearingOf(x,n);return r>shoreAt(b)+.6&&r<bankAt(b)-.5}
const terraced=(x:number,n:number,wide=terraces.wide)=>{const b=(bearingOf(x,n)*180/Math.PI+360)%360;return Math.abs(b-terraces.mid)<wide&&Math.hypot(x,n)>terraces.from-1}
export const lotuses:V[]=[]
{
   const r=rng(808)
   for(let i=0;i<700&&lotuses.length<54;i++){
      const b=r(0,TAU),d=r(-7.5,-1.4),q=shoreAt(b)+d,x=Math.sin(b)*q,n=Math.cos(b)*q
      if(Math.abs(b-Math.PI)<.22||noise(b*9,3)<.46||x<-30&&Math.abs(n+4)<7||Math.hypot(x-8,n-46)<11||lotuses.some(o=>Math.hypot(o.x-x,o.z+n)<1.7))continue
      lotuses.push(new V(x,.03,-n))
   }
}
export interface Flora{wood:T.Group;crowns:T.Group;low:T.Group;grass:T.Group;water:T.Group;rocks:T.Group}
export function flora(u:Fields):Flora{
   const wood=new T.Group(),crowns=new T.Group(),low=new T.Group(),grass=new T.Group(),water=new T.Group(),rocks=new T.Group()
   wood.name='Giants';crowns.name='Crowns';low.name='Undergrowth'
   const bark=giantBarkOf(u),leaf=leaves(u,violet),green=leaves(u),q=new T.Object3D(),r=rng(9091)
   const put=(x:number,y:number,n:number,s:number|V,turn:number,ink?:T.Color):Instance=>{q.position.set(x,y,-n);q.rotation.set(0,turn,0);if(typeof s==='number')q.scale.setScalar(s);else q.scale.copy(s);q.updateMatrix();return {mat:q.matrix.clone(),ink}}
   // What a bay of the lake took the ground from (`land.ts`) is left out, once all dice are thrown.
   const dry=(l:Instance[])=>l.filter(({mat:{elements:e}})=>ground(e[12],-e[14])>.12||sown(e[12],-e[14])<=.12)
   const crown=(name:string,geo:T.BufferGeometry,list:Instance[],kind=leaf)=>{if(!list.length)return;const m=stand(crowns,name,geo,kind.colour,list);m.customDepthMaterial=kind.cutout;return m}
   // ---- the giants, each its own, and their crowns
   const kinds=[17,29,53].map(seed=>giant(seed,{tall:20,girth:1.25,fins:5+seed%3,reach:2.5,spread:7.2,boughs:7,head:1.62,thick:15}))
   const tops:Instance[][]=[[],[],[]]
   for(const [i,o] of giants.entries()){
      const k=kinds[o.kind],s=o.tall/20,wide=o.girth/1.25,m=new T.Mesh(k.wood,bark)
      m.position.set(o.x,ground(o.x,o.n)-.1,-o.n);m.rotation.y=o.turn;m.scale.set(wide,s,wide);m.name='Giant '+i
      m.geometry.computeBoundingBox();m.userData.viewDistance=190
      wood.add(m)
      const c=put(o.x,ground(o.x,o.n)-.1,o.n,new V(wide,s,wide),o.turn,new T.Color(i%4===3?0:r(.86,1),r(.15,.6),r(.3,.8)));tops[o.kind].push(c)
   }
   tops.forEach((l,i)=>crown('Crown '+i,kinds[i].canopy,l))
   const frond=frondOf(u),grape=grapeOf(u)
   tops.forEach((l,i)=>{const m=stand(low,'Ivy '+i,kinds[i].ivy,frond,l.map(o=>({mat:o.mat})),58,false);m.userData.noShade=m.userData.noMirror=true})
   // ---- the wall of trees on the bank
   const far=[5,6,7,8].map(seed=>farGiant(seed*13)),stock:Instance[][]=far.map(()=>[]),taken:[number,number][]=[]
   for(let i=0;i<5200&&taken.length<330;i++){
      const b=r(0,TAU),f=r(),x0=Math.sin(b),n0=Math.cos(b),d=bankAt(b)+mix(4.5,34,f*f),x=x0*d,n=n0*d
      if(Math.max(Math.abs(x),Math.abs(n))>115||taken.some(([a,c])=>(a-x)**2+(c-n)**2<mix(15,30,f)))continue
      if(Math.hypot(x-4,n+86)<8.5||Math.hypot(x-shrine.x,n-shrine.n)<8||x<-78&&Math.abs(n+1)<6||terraced(x,n)&&d<terraces.from+terraces.deep*terraces.count+3)continue
      if(n<-86&&Math.abs(x-4)<9)continue
      // Nothing between the ledge and the lake.
      if(n<-54&&n>-90&&Math.abs(x-5.3)<4.5+.62*(n+89))continue
      taken.push([x,n])
      const s=r(.72,1.12),pink=r()<.70
      stock[Math.floor(r()*4)].push(put(x,ground(x,n)-.2,n,new V(s*r(.9,1.15),s*r(.85,1.2),s*r(.9,1.15)),r(0,TAU),new T.Color(pink?r(.78,1):0,r(.05,.62),r(.2,.8))))
   }
   far.forEach((o,i)=>{const w=stand(wood,'Far trunks '+i,o.wood,bark,stock[i],150,false);w.userData.noClip=true;crown('Far crowns '+i,o.canopy,stock[i])})
   // ---- lianas and grapes, from the boughs of the giants
   const ropes=[2.6,4.2,6.4,8.6].map((l,i)=>liana(i*7+2,l)),hang:Instance[][]=ropes.map(()=>[]),bunch=[1,2,3].map(i=>{const o={long:mix(.8,1.25,i/3),wide:.34};return {near:grapes(i*5,{...o,round:[15,10]}),far:grapes(i*5,{...o,from:14})}}),hung:Instance[][]=bunch.map(()=>[])
   for(const o of giants)for(let i=0;i<15;i++){
      const a=r(0,TAU),d=r(2.4,7.4),x=o.x+Math.cos(a)*d,n=o.n+Math.sin(a)*d,g=Math.max(0,sown(x,n)),top=g+o.tall*mix(.60,.70,r())
      const l=Math.floor(r()*4),end=top-[2.6,4.2,6.4,8.6][l]
      // Room for the decks in the trees, for whoever swings, and for the lens.
      if(treetops.includes(o)&&end<15||Math.hypot(x-swing.at.x,n+swing.at.z)<9&&end<17)continue
      if(end<g+3.1||Math.hypot(x-dial.x,n-dial.n+13)<13.5)continue
      hang[l].push(put(x,top,n,1,r(0,TAU)))
      if(i%2===0)hung[i%3].push(put(x+r(-.3,.3),Math.max(g+3.4,top-r(1.2,4)),n+r(-.3,.3),r(.9,1.7),r(0,TAU)))
   }
   ropes.forEach((g,i)=>{const m=stand(low,'Lianas '+i,g,frond,hang[i],92,false);m.userData.noShade=i<2})
   // Round where one can count the corners.
   const ripe=(name:string,i:number,list:Instance[],far:number)=>{const g=bunch[i],m=stand(low,name,g.near,grape,list,far,false);m.userData.distant=g.far;m.userData.plainShade=true;g.near.computeBoundingSphere();m.userData.relativeRadius=g.near.boundingSphere!.radius/9}
   bunch.forEach((_,i)=>ripe('Grapes '+i,i,hung[i],64))
   // ---- what grows on the floor
   const ferns=[3,4,5].map(i=>fern(i*11,{size:mix(.8,1.2,(i-3)/2)})),broad=[1,2,3].map(i=>broadleaf(i*17,{size:mix(1.05,1.5,(i-1)/2),dark:i===2?0x3a2a5c:0x1c5a48,light:i===2?0x9a6fc0:0x7fb35a})),bush=brambles(rng(77),4)
   const f:Instance[][]=ferns.map(()=>[]),l:Instance[][]=broad.map(()=>[]),k:Instance[][]=bush.map(()=>[]),tint=(q=r)=>new T.Color(q(.82,1.12),q(.86,1.1),q(.8,1.1))
   for(let i=0;i<26000;i++){
      const b=r(0,TAU),d=mix(44,98,Math.sqrt(r())),x=Math.sin(b)*d,n=Math.cos(b)*d,y=ground(x,n)
      if(sown(x,n)<.4||terraced(x,n))continue
      const c=clear(x,n),deep=shadeAt(x,n),patch=noise(x*.13+5,n*.13),edge=smooth(3.4,.4,c)
      if(c<.35)continue
      const want=.10+.55*deep*patch+.34*edge*smooth(.35,.6,patch)
      if(r()>want*(inside(x,n)?.62:.34))continue
      const w=r()
      if(w<.52)f[Math.floor(r()*3)].push(put(x,y-.03,n,r(.62,1.3),r(0,TAU),tint()))
      else if(w<.72&&c>.8)l[Math.floor(r()*3)].push(put(x,y-.04,n,r(.6,1.2),r(0,TAU),tint()))
      // A bush needs ground under it; on a sheer wall it would look stuck on.
      else if(c>.9){const s=seated(r,x,y,-n,r(.62,1.35)),i=Math.floor(r()*4);if(relief.normal(x,n).y>.56)k[i].push(s)}
   }
   // ---- what hangs over the edges of the bank
   const curtains=[2,5,8,11].map((i,k)=>drape(i*13,{wide:[2.6,3.2,2.2,3][k],long:[3.4,2.4,4.6,3.6][k],dark:k===3?0x3a2a5c:0x23503a,light:k===3?0xa377cf:0x8fae4c})),sheets:Instance[][]=curtains.map(()=>[])
   const drapeOver=(r:ReturnType<typeof rng>,b:number,from:number,to:number,all=false)=>{
      const sx=Math.sin(b),sn=Math.cos(b)
      // Go outwards until the ground stands up, and hang it over that edge.
      for(let d=from,last=sown(sx*d,sn*d);d<to;d+=.31){
         const y=sown(sx*d,sn*d)
         if(y-last>.52&&sown(sx*(d+.62),sn*(d+.62))-y<.34&&y-sown(sx*(d-1.5),sn*(d-1.5))>1.5){
            const x=sx*(d-.42),n=sn*(d-.42)
            if(lanes.at(x,n).distance>1.6&&!(x<-76&&Math.abs(n)<7)&&Math.hypot(x-shrine.x,n-shrine.n)>6.4)sheets[Math.floor(r()*4)].push(put(x,ground(sx*d,sn*d)+.10,n,new V(r(.8,1.3),r(.7,1.25),r(.9,1.2)),Math.PI-b+Math.PI,tint(r)))
            if(all||r()<.5)break
         }
         last=y
      }
   }
   for(let i=0;i<620;i++){
      const b=r(0,TAU),c=bankAt(b)
      if(terraced(Math.sin(b)*c,Math.cos(b)*c)||noise(b*17,4)<.34)continue
      drapeOver(r,b,c-3.5,c+10)
   }
   // Beside the way up to the falls and from the shelf behind them, on the side of the lake: their edge would be as straight
   // as a board.
   const rim=rng(212),over=(x:number,n:number,out:number)=>sheets[Math.floor(rim()*4)].push(put(x,ground(x,n)+.06,n,new V(rim(.45,.85),rim(.26,.66),rim(.75,1.05)),out,tint(rim)))
   for(let s=20.4;s<falls.length-.2;s+=rim(.55,1.0)){const o=falls.at(s,-1.95+rim(-.1,.1)),a=falls.at(s,-3);over(o.x,-o.z,Math.atan2(a.x-o.x,a.z-o.z))}
   for(let n=1.8;n<5;n+=rim(.45,.8))over(-81.5+rim(-.05,.05),n,Math.PI/2)
   // Over the rock behind the vineyard too, and at the foot of it, with dice of their own.
   const back=terraces.from+terraces.deep*terraces.count,dice=rng(211)
   for(let i=0;i<150;i++){const b=(terraces.mid+dice(-1,1)*(terraces.wide-1))/180*Math.PI;if(noise(b*17,4)>.3)drapeOver(dice,b,back+.8,back+10,true)}
   for(let i=0;i<420;i++){
      const b=(terraces.mid+dice(-1,1)*(terraces.wide-2))/180*Math.PI,d=back+dice(1.6,12),x=Math.sin(b)*d,n=Math.cos(b)*d,y=ground(x,n)
      if(clear(x,n)<1||Math.hypot(sown(x+.4,n)-sown(x,n),sown(x,n+.4)-sown(x,n))>.34||noise(x*.21+5,n*.21)<.42)continue
      const w=dice();if(w<.5)f[Math.floor(dice()*3)].push(put(x,y-.03,n,dice(.7,1.3),dice(0,TAU),tint(dice)))
      else if(w<.7)l[Math.floor(dice()*3)].push(put(x,y-.04,n,dice(.6,1.1),dice(0,TAU),tint(dice)))
      else k[Math.floor(dice()*4)].push(seated(dice,x,y,-n,dice(.62,1.3)))
   }
   curtains.forEach((g,i)=>{const m=stand(low,'Curtains '+i,g,frond,sheets[i],96);m.userData.noShade=true})
   // ---- the vineyard
   const rows=[4,9].map(i=>trellis(i)),bayList:Instance[][]=[[],[]],bunches:Instance[]=[]
   for(const [i,o] of bays.entries()){
      bayList[i%2].push(put(o.x,o.y,o.n,1,o.yaw))
      for(let k=0;k<4;k++){const f=(k-1.5)*.5,e=r()<.7?1:-1;bunches.push(put(o.x+Math.cos(o.yaw)*f+Math.sin(o.yaw)*.10*e,o.y+r(1.0,1.62),o.n+Math.sin(o.yaw)*f-Math.cos(o.yaw)*.10*e,r(.34,.56),r(0,TAU)))}
   }
   const poles=giantBarkOf(u)
   rows.forEach((g,i)=>{const w=stand(low,'Trellis '+i,g.wood,poles,bayList[i],90,false);w.userData.noClip=true;stand(low,'Vines '+i,g.vine,frond,bayList[i],90,false)})
   ripe('Ripe grapes',1,bunches,62)
   // He walks along between the rows; the lens goes over them, or he is behind leaves.
   low.userData.hung=bays.flatMap(o=>[-.92,-.31,.31,.92].map(f=>({x:o.x+Math.cos(o.yaw)*f,z:-o.n-Math.sin(o.yaw)*f,radius:.33,bottom:o.y+.45,top:o.y+1.95,air:true} satisfies Hung)))
   // ---- on the hill, wherever something can hold on
   for(let i=0;i<5200;i++){
      const x=r(-25,25),n=r(-19,18.4),y=onBack(x,n)
      if(y<.7||Math.hypot(x-crest.x,n-crest.n)<crest.r-.4||climb.near(x,n).distance<1.75||Math.hypot(x-cella.x-.5,n-cella.n+4.4)<4.6)continue
      const steep=Math.hypot(onBack(x+.3,n)-onBack(x-.3,n),onBack(x,n+.3)-onBack(x,n-.3))/.6,patch=noise(x*.22+4,n*.22)
      if(steep>2.2)continue
      const w=r()
      if(steep>1.1){if(w<.10)f[i%3].push(put(x,y-.08,n,r(.5,1),r(0,TAU),tint()));continue}
      if(w>.30+.9*(patch-.4))continue
      if(w<.13)f[i%3].push(put(x,y-.05,n,r(.6,1.25),r(0,TAU),tint()))
      else if(w<.17)l[i%3].push(put(x,y-.06,n,r(.6,1.1),r(0,TAU),tint()))
      else if(w<.26)k[i%4].push(seated(r,x,y-.05,-n,r(.6,1.3)))
   }
   // As tall as he is, some of them. They bow where one looks at him over them.
   const polite=bow(frondOf(u))
   ferns.forEach((g,i)=>{const m=stand(low,'Ferns '+i,g.near,polite,dry(f[i]),54);m.userData.noMirror=true;m.userData.distant=g.far;m.userData.relativeRadius=g.near.boundingSphere!.radius/13})
   broad.forEach((g,i)=>{const m=stand(low,'Broad leaves '+i,g.near,polite,dry(l[i]),72);m.userData.noMirror=true;m.userData.distant=g.far;m.userData.relativeRadius=g.near.boundingSphere!.radius/11;m.userData.plainShade=true})
   bush.forEach((g,i)=>{const m=stand(low,'Bushes '+i,g,green.colour,dry(k[i]),110);m.customDepthMaterial=green.cutout})
   // ---- grass, thinner in the shade
   const verge=new Verge(u,{seed:551,thinFrom:15,unmirrored:true,grassDistance:40,flowerDistance:46,colours:[0xf3e6ff,0xffd0a0,0xd88bf0,0x9f86f0,0x86c8ff],minHeight:.34,minNormalY:.62})
   const both=(x:number,n:number)=>Math.max(ground(x,n),onBack(x,n)),bare=(x:number,n:number)=>Math.min(lanes.at(x,n).distance,Math.hypot(x-shrine.x,n-shrine.n)-4.4,nearHouse(x,n)+.35,nearDoorstone(x,n)-.42,Math.hypot(x-court.x,n-court.n)-court.r+.6,river.near(x,n).distance-2.6,Math.hypot(x-booth.x+.8,n-booth.n-.5)-1.75)
   for(let s=0;s<18;s++)grass.add(verge.patch('Meadow '+s,900+s,ground,(plant,q_)=>{
      for(let i=0;i<6900;i++){
         const b=(s+q_())/18*TAU,d=mix(43,91,Math.sqrt(q_())),x=Math.sin(b)*d,n=Math.cos(b)*d
         if(terraced(x,n,terraces.wide-4.8)&&d>terraces.from-2.4)continue
         const c=bare(x,n)
         if(c<-.45||!inside(x,n))continue
         const deep=shadeAt(x,n),patch=noise(x*.21,n*.21),fine=noise(x*.62+3,n*.62)
         if(q_()>(.44+.75*patch)*(1-.52*deep)*smooth(-.45,.5,c)*(.55+.9*fine))continue
         const size=q_(.72,1.42)*(1+.35*smooth(2,.5,Math.hypot(x,n)-shoreAt(b)))*mix(.62,1,smooth(-.3,1.2,c))
         plant(x,n,size,q_()<.05+.12*deep?9:undefined)
         if(noise(x*.33+7,n*.33)>.60&&q_()<.34)plant(x,n,size*1.1,4+Math.floor(noise(x*.12+31,n*.12)*4.99))
      }
   }))
   // Richer where one comes by most: the landing, the dell, and beside the road.
   for(const [i,[x,n,rx,rn,count]] of ([[-13,-55,9,6,2600],[14,-55,9,6,2600],[0,-59,9,4,1700],[-12,-46.6,8,2.6,1300],[13,-46.6,8,2.6,1300],[dell.x,dell.n,11,11,4200],[-44,-26,6,10,2200],[52,-14,6,12,2600],[54,16,6,10,2200],[30,54,9,5,2200],[-24,55.4,9,4,2000]] as const).entries())
      grass.add(verge.drift('Rich meadow '+i,1200+i,ground,{x,n,rx,rn,count,flowers:.20,density:(a,b)=>nearHouse(a,b)<.3||terraced(a,b)?0:smooth(-.25,.6,bare(a,b))}))
   for(let s=0;s<6;s++)grass.add(verge.patch('On the hill '+s,980+s,onBack,(plant,q_)=>{
      for(let i=0;i<1500;i++){
         const b=(s+q_())/6*TAU,d=Math.sqrt(q_()),x=Math.sin(b)*d*25,n=Math.cos(b)*d*18
         if(Math.hypot(x-crest.x,n-crest.n)<7.6||climb.near(x,n).distance<1.2||onBack(x,n)<.6)continue
         if(q_()>.42+.8*noise(x*.24,n*.24))continue
         plant(x,n,q_(.7,1.4));if(q_()<.10)plant(x,n,q_(.8,1.4),4+Math.floor(q_()*4.99))
      }
   }))
   for(let s=0;s<terraces.count;s++)grass.add(verge.patch('Vineyard '+s,960+s,ground,(plant,q_)=>{
      for(let i=0;i<1100;i++){
         const a=(terraces.mid+(q_()-.5)*2*(terraces.wide-5))*Math.PI/180,d=terraces.from+terraces.deep*(s+q_(.40,.985)),x=Math.sin(a)*d,n=Math.cos(a)*d
         plant(x,n,q_(.6,1.15));if(q_()<.08)plant(x,n,q_(.8,1.2),4+Math.floor(q_()*4.99))
      }
   }))
   void both;void stairs
   // ---- on the water: pads, and flowers that keep the light of the day
   const pads=new Draft(),glow=new Draft()
   for(const [i,p] of lotuses.entries()){
      for(let j=0;j<4;j++){const a=r(0,TAU),d=j?r(.7,1.7):.0;pad(pads,new V(p.x+Math.cos(a)*d,.045+.01*j,p.z+Math.sin(a)*d),r(.42,.86),r(0,TAU),[0x6fa04c,0x4f8a55,0x88ae52][j%3])}
      lotus(glow,new V(p.x,.07,p.z),r(.30,.48),r,i%5===0?0xb06cff:0x3fb0ff)
   }
   const padMesh=pads.mesh(celPaint(u),'Lily pads');padMesh.userData.noShade=true
   water.add(padMesh,glow.mesh(celPaint(u,'float lit_=mix(1.45,.30,day);add=C*lit_*(.86+.14*sin(t*1.1+P.x*.7+P.z));'),'Lotus lights'))
   // ---- rocks along the shore and under the bank
   const stones=new Rocks(6417)
   for(let i=0;i<2600;i++){
      const b=r(0,TAU),bank=r()<.45,d=bank?bankAt(b)+r(-2.6,2.4):shoreAt(b)+r(-1.6,1.6),x=Math.sin(b)*d,n=Math.cos(b)*d,c=clear(x,n)
      if(terraced(x,n)||Math.hypot(x+84,n)<9.6||c<(bank?1.1:.8)||noise(b*23,bank?2:7)<.52||Math.abs(n+4)<6&&x<-40&&!bank)continue
      if(r()>.36)continue
      const s=bank?r(.5,1.9):r(.22,.95),y=Math.max(-.5,ground(x,n))
      stones.boulder(x,y+s*.14,-n,s*r(.8,1.4),s*r(.55,1.05),s*r(.8,1.3),{moss:r(.22,.58),color:[0x75698a,0x6a5f80,0x807594][i%3],size:s>1.2?30:s>.7?22:s>.4?16:12})
   }
   // Beside the falls the cliff stands bare. What is set by hand has dice of its own: nothing it stands by may shift.
   const placed=new Rocks(977)
   for(const [x,y,n,s] of [[-83.5,3,8.6,2.6],[-87.2,10,7.6,2.7],[-83.2,2.4,-7.6,2.8],[-84.2,8.2,-9.6,3.1],[-86.6,13.2,4.6,1.9],[-85,12.8,-5.4,2.1],[-79.5,.4,-8.4,1.9],[-81.2,4.2,-6.6,1.7],[-74,.1,-8.6,1.4],[-70.5,.2,-6.6,1.1],[-78.6,.8,8,1.5]] as const)
      placed.boulder(x,y,-n,s,s*1.1,s*.95,{moss:.45,color:0x72678a,size:32})
   // Whoever jumps out through the falls lands on one of these.
   for(const [x,n,s] of [[-77.7,-3.9,1.25],[-76.3,-6.9,1.05]] as const)placed.add(x,.05,-n,s,.42,s*.92,{moss:.9,color:0x72678a,size:24,cut:.8,tilt:0})
   // A spur for the first post of the old pipe to stand on.
   placed.boulder(-80.1,3.2,-5,1.15,1.06,1.1,{moss:.45,color:0x72678a,size:24})
   const s=stone(u);const boulders=stones.mesh(s,'Boulders');rocks.add(boulders,placed.mesh(s,'Boulders by hand'))
   // ---- mushrooms, where it is dark
   const families=[0,1,2,3].map(i=>{const b=new Draft();toadstools(b,new V(),.34,2+i,rng(71+i*9));return b.geometry()}),troops:Instance[][]=families.map(()=>[])
   for(let i=0;i<900;i++){
      const o=giants[i%giants.length],a=r(0,TAU),d=o.girth*2.3+r(.2,3.4),x=o.x+Math.cos(a)*d,n=o.n+Math.sin(a)*d
      if(clear(x,n)<.4||sown(x,n)<.6||r()>.16)continue
      troops[i%4].push(put(x,ground(x,n)-.01,n,r(.5,1.2),r(0,TAU)))
   }
   const cap=celPaint(u,'add=C*(1.-day)*.34;');families.forEach((g,i)=>stand(low,'Toadstools '+i,g,cap,dry(troops[i]),52,false).userData.noMirror=true)
   void beyond;void descent;void falls;void ring;void roads
   return {wood,crowns,low,grass,water,rocks}
}
/** The old trunk that lies across the river. The road goes over it. */
export const log={from:new V(-57.4,-.02,9.35),to:new V(-57.5,-.02,-.8),radius:1.62}
export function crossing(u:Fields){
   const b=hollowLog(log.from,log.to,log.radius,{seed:12,sag:-.05,worn:.62})
   return b.mesh(giantBarkOf(u),'Fallen giant')
}
