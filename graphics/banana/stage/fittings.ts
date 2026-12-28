import {moving} from '../../src/render/shadow'
import * as T from 'three'
import {V,TAU,rng} from '../../src/math'
import type {Fields} from '../../src/render/field'
import {beltPaintOf,soaked,type Paints} from '../../src/render/factory'
import {brickPaint,slabPaint} from '../../src/render/buildings'
import {material} from '../../src/render/surface'
import {Smith,at,brass,brick,bronze,copper,cream,dark,gear,ink,iron,plank,steel,stone,tooth,wood} from './smith'
import {band,boards,coping,quoins,railing,rim} from '../../src/environment/decks'
import {jamb,voussoirs} from '../../src/environment/walls'
import {plaster} from '../../src/render/plaster'
import {amberOf} from '../../src/environment/amber'
import {cellar,shaftway} from './cellar'
import {craneHouse} from './cranehouse'
import {lakebed} from './lakebed'
import {bodies,boilers,cellarY,deepIn,grates,cells,crates,feedY,floorY,hung,landingY,lane,mainBelt,mast,mouth,nook,oldWheels,pit,posts,rails,runway,shed,slopeOf,train,upper,ways,yard,type Body,type Way,type Wheel} from './plan'
import {fires,lamps} from './lamps'
import {inTower} from './tower'
import {millwork} from './millwork'

// Everything that stands, hangs or turns in the hall and on the quay. What
// one can stand on is drawn from the same plan that holds one's feet.
const indoor=(b:{x0:number;x1:number;n0:number;n1:number})=>b.n1<31.4&&b.n0>-31.4
interface Spinner{node:T.Object3D;speed:number;phase:number}
export interface Side{brick:Smith;slab:Smith;iron:Smith;board:Smith;post?:Smith;coat?:Smith;amber?:Smith}
export const side=(seed:number):Side=>({brick:new Smith(seed),slab:new Smith(seed+1),iron:new Smith(seed+2),board:new Smith(seed+3),coat:new Smith(seed+4),amber:new Smith(seed+5),post:new Smith(seed+6)})

// What the floors are laid with: honey in the light, darker where it is damp.
const honeyed=[0xa9794a,0x96683d,0xb78a56,0x8a5f3a] as const,damp=[0x84603f,0x745238,0x92704a,0x684a34] as const
const sandstone=[0xc9b792,0xbda883,0xd3c4a2,0xb79f7c] as const,mossy=[0x9d8f76,0x8f8069,0xa89a80,0x857760] as const
const frame=0x3b6d66,fence=0xa8482e
const wet=(y:number)=>y<floorY-1.2
// A deck: what one walks on, what holds it together, and what it rests on.
export function deck(s:Side,b:Body){
   const {x0,x1,n0,n1,y0,y1,look}=b,w=x1-x0,d=n1-n0,bare=b.bare??'',long=w>=d
   if(look==='brick'){
      // Below the hall every wall has a coat of its own.
      (y0<floorY-1.2&&n1<31&&s.coat||s.brick).box(x0,x1,n0,n1,y0,y1,brick,{skip:'b'})
      if(n1>31.4&&y1-y0>3&&Math.min(w,d)>1.6&&b.id!=='craneHouse')for(const [sx,sn] of [[1,1],[1,-1],[-1,1],[-1,-1]] as const)quoins(s.slab,sx>0?x1:x0,sn>0?n1:n0,Math.max(y0,-1.2),y1,sx,sn,sandstone)
      return
   }
   if(look==='stone'){
      // The floor of the hall is of another, greyer stone than its walls and galleries, so one knows them apart from far away.
      s.slab.box(x0,x1,n0,n1,y0,y1,Math.abs(y1-floorY)<.01&&n1<31?0xa39c8d:stone,{skip:bare+'b',foot:.7})
      if(y0>0&&bare!=='nesw'||y0>14)s.slab.box(x0,x1,n0,n1,y0-.01,y0+.02,0x6b5a4a,{skip:'tnesw'})
      rim(s.slab,b,y1,bare,(q,f,t,o)=>coping(q,f,t,o,wet(y1)?mossy:sandstone))
      return
   }
   const tones=wet(y1)?damp:honeyed
   boards(s.board,b,y1,tones)
   // Joists below, with a brace to each side where there is room for one.
   const m=Math.max(1,Math.round((long?w:d)/2.4))
   for(let i=0;i<=m;i++){
      const c=(long?x0+.14:n0+.14)+((long?w:d)-.28)*i/m,p=long?at(c,n0+.05,y1-.26):at(x0+.05,c,y1-.26),q=long?at(c,n1-.05,y1-.26):at(x1-.05,c,y1-.26)
      s.board.beam(p,q,.16,.30,0x6b4b33,{skip:'t',soft:.03})
   }
   if(look==='steel')rim(s.iron,b,y1,bare,(q,f,t,o)=>band(q,f,t,o,frame))
}
// An iron grate let into a floor of stone.
function grate(s:Side,x0:number,x1:number,n0:number,n1:number,y:number){
   s.slab.box(x0,x1,n0,n1,y,y+.006,0x120d0d,{skip:'bnesw'})
   for(let x=x0+.09;x<x1;x+=.18)s.iron.box(x-.018,x+.018,n0,n1,y,y+.02,0x6b5d50,{skip:'bns'})
   for(let n=n0+.09;n<n1;n+=.18)s.iron.box(x0,x1,n-.018,n+.018,y,y+.018,0x6b5d50,{skip:'bew'})
   for(const [a,b,c,d] of [[x0-.1,x1+.1,n0-.1,n0],[x0-.1,x1+.1,n1,n1+.1],[x0-.1,x0,n0,n1],[x1,x1+.1,n0,n1]] as const)s.iron.box(a,b,c,d,y,y+.03,iron,{skip:'b'})
}
export function sloping(s:Side,w:Way){
   const q=slopeOf.get(w.id)!,edge=(d:number,k:number,y=0)=>{const p=q.point(d,k*w.half);p.y+=y;return p},tones=wet(Math.max(w.from.y,w.to.y))?damp:honeyed,r=s.board.dice
   const x=new V(q.dx,q.rise,-q.dn).normalize(),z=new V(q.dn,0,q.dx),y=new V().crossVectors(z,x),pick=()=>ink(tones[Math.floor(r(0,3.999))]).clone().multiplyScalar(r(.86,1.12))
   if(w.stairs){
      const n=Math.round(Math.abs(w.to.y-w.from.y)/.2),run=q.long/n
      for(let i=0;i<n;i++){
         const a=q.point((i+.5)*run);a.y=q.height((i+.5)*run)-.05
         s.board.solid(a,new V(q.dx,0,-q.dn),new V(0,1,0),z,run*.60,.045,w.half+.04,pick(),{soft:.03})
         // Worn brass on every nosing.
         const e=a.clone().add(new V(q.dx,0,-q.dn).multiplyScalar(run*.58*Math.sign(-q.rise)));e.y+=.032;s.iron.drum(e.clone().addScaledVector(z,-w.half),e.clone().addScaledVector(z,w.half),.020,brass,{sides:6,caps:''})
      }
      for(const k of [-1,1]){s.iron.beam(edge(-.1,k*1.04,-.16),edge(q.long+.1,k*1.04,-.16),.09,.46,frame);s.iron.drum(edge(-.1,k*1.04,.08),edge(q.long+.1,k*1.04,.08),.035,brass,{sides:7,caps:''})}
   }else if(w.look==='plank'||w.look==='steel'){
      const n=Math.max(1,Math.round(q.long/.38))
      for(let i=0;i<n;i++){const a=q.point((i+.5)/n*q.long);a.y-=.052+r(0,.014);s.board.solid(a,x,y,z,q.long/n*.478,.045,w.half+r(-.03,.03),pick(),{soft:.022})}
      if(w.look==='plank')for(const k of [-1,1])s.board.beam(edge(0,k*.86,-.2),edge(q.long,k*.86,-.2),.16,.22,0x6b4b33)
      else for(const k of [-1,1]){s.iron.beam(edge(-.04,k,-.13),edge(q.long+.04,k,-.13),.09,.28,frame);s.iron.drum(edge(-.04,k,.02),edge(q.long+.04,k,.02),.032,brass,{sides:7,caps:''})}
   }
   if(w.rails)for(const k of [-1,1])railing(s.iron,[edge(0,k*.98),edge(q.long,k*.98)],fence)
}
// A belt is a carcass that stays and a skin that runs over it.
export interface Belt{id:string;run:T.IUniform<number>;rolls:Spinner[]}
type Moving={run:T.IUniform<number>;way:T.IUniform<number>}
// `span` draws only a part of it: the great belt lies half in the sun and half
// in the hall, and the two are not always seen together.
function belt(list:readonly Way[],s:Side,u:Fields,g:T.Group,rolls:{x:V;axis:V}[],moving:Moving={run:{value:0},way:{value:1}},span:readonly [number,number]=[0,1e3]):Moving{
   const {run,way}=moving,skin=new Smith(41),tone=ink(0x6d675c)
   let before=0
   for(const w of list){
      const q=slopeOf.get(w.id)!,x=new V(q.dx,q.rise,-q.dn).normalize(),z=new V(q.dn,0,q.dx),y=new V().crossVectors(z,x),flat=x.dot(new V(q.dx,0,-q.dn)),all=q.long/flat,e=w.half+.10,start=Math.max(0,span[0]-before),end=Math.min(all,span[1]-before),long=end-start,far=before+start
      before+=all
      if(long<=0)continue
      const top=(d:number,k:number,h:number)=>q.point((start+d)*flat).addScaledVector(z,k).addScaledVector(y,h)
      const n=Math.max(1,Math.round(long/3))
      for(let i=0;i<n;i++){
         const a=long*i/n,b=long*(i+1)/n,k=skin.count
         for(const [d,m] of [[a,-1],[a,1],[b,1],[b,-1]] as const)skin.point(top(d,m*(w.half-.06),0),tone,m*(w.half-.06),far+d,1,0,0)
         skin.quad(k,k+1,k+2,k+3)
         const c=skin.count
         for(const [d,m] of [[a,-1],[a,1],[b,1],[b,-1]] as const)skin.point(top(d,m*(w.half-.06),-.5),tone,m*(w.half-.06),-far-d,.5,0,0)
         skin.quad(c,c+1,c+2,c+3,true)
      }
      for(const k of [-1,1]){
         s.iron.beam(top(0,k*e,-.20),top(long,k*e,-.20),.12,.46,steel)
         s.iron.beam(top(0,k*(e+.05),.05),top(long,k*(e+.05),.05),.1,.05,copper)
         for(let d=.6;d<long;d+=1.25)rolls.push({x:top(d,k*(e+.08),-.22),axis:z})
      }
      s.iron.beam(top(0,0,-.25),top(long,0,-.25),w.half*2,.22,0x241d1d,{skip:'ew'})
      for(const d of [0,long]){if(d?end<all:start>0)continue;const c=top(d,0,-.23);s.iron.drum(c.clone().addScaledVector(z,-e-.14),c.clone().addScaledVector(z,e+.14),.30,steel,{sides:14});for(const k of [-1,1])s.iron.drum(c.clone().addScaledVector(z,k*(e+.14)),c.clone().addScaledVector(z,k*(e+.24)),.14,brass,{sides:10})}
   }
   const m=skin.mesh(beltPaintOf(u,run,way),'Belt '+list[0].belt)
   g.add(m)
   return moving
}
// Cast iron: a round shaft on a foot, a ring at the height of one's eyes, and
// a small capital that carries what lies on it.
export function column(d:Smith,x:number,n:number,r:number,y0:number,y1:number,colour:number=iron){
   const h=y1-y0,w=r*.86,bead=(y:number,k=1.3):[number,number][]=>[[w,y-.06],[w*k,y-.03],[w*k,y+.03],[w,y+.06]]
   if(r<.35)d.lathe(x,n,[[w*2.0,y0],[w*2.0,y0+.10],[w*1.55,y0+.17],[w*1.6,y0+.30],[w*1.15,y0+.42],[w,y0+.52],...(h>3.4?bead(y0+1.7):[]),...(h>7?bead(y0+h*.62):[]),[w*.94,y1-.62],...(h>1.6?[[w*1.24,y1-.54],[w*1.0,y1-.46],[w*1.15,y1-.30],[w*1.9,y1-.12],[w*1.9,y1]] as [number,number][]:[[w*1.3,y1-.10],[w*1.3,y1]] as [number,number][]),[0,y1]],colour,12,colour===frame?y=>Math.abs(y-y0-1.7)<.05||h>7&&Math.abs(y-y0-h*.62)<.05||Math.abs(y-y1+.5)<.06?brass:colour:undefined)
   else d.lathe(x,n,[[r*1.5,y0],[r*1.5,y0+.12],[r*1.1,y0+.18]],colour,20)
}
// Over the eaves everything is made by hand, and drawn in zinc.ts and aloft.ts.
const aloft=(x:number,n:number,y:number)=>y>45&&!(x>pit.x0-1&&x<pit.x1+1&&n<pit.n1+1&&y<46.4)
export class Fittings{
   readonly inner=new T.Group();readonly outer=new T.Group();readonly deep=new T.Group();readonly shaft=new T.Group()
   readonly belts=new Map<string,{run:T.IUniform<number>;way:T.IUniform<number>}>()
   readonly spinners:Spinner[]=[]
   // Runs when the main belt runs, and stands still otherwise.
   readonly train:Spinner[]=[]
   // One crate, a metre wide.
   crateShape!:T.BufferGeometry
   readonly glows:T.Mesh
   constructor(u:Fields,private readonly paint:Paints){
      // Lime wash, over tiles as dark as the lake is old. It comes off in
      // sheets down here, and nobody minds.
      const amber=amberOf(u),lime=plaster(u,{floor:cellarY,tiles:2.02,glaze:['vec3(.050,.135,.125)','vec3(.095,.215,.185)','vec3(.34,.235,.10)'],tones:[[cellarY,'vec3(.44,.325,.195)'],[5.05,'vec3(.150,.235,.190)']],
         frieze:{y:4.42,half:.52,every:1.3,inks:['vec3(.60,.36,.075)','vec3(.42,.145,.070)','vec3(.09,.25,.23)','vec3(.20,.29,.105)'],line:'vec3(.42,.145,.070)'},wear:.535,edge:'vec3(.31,.150,.070)',last:soaked}),drunk={brick:material(u,brickPaint+soaked),slab:material(u,slabPaint+soaked)} as Partial<Record<string,T.Material>>
      const hall=side(101),quay=side(201),deep=side(301),shaft=side(401)
      // Under the floor of the hall, and in the shaft that leads down there.
      const low=(x:number,n:number,y:number)=>y>=floorY-.95||x>nook.x0-.6&&x<nook.x1+.6&&n>nook.n0-.6&&n<nook.n1+.6&&y>8?undefined:deepIn(x,n,y)?deep:x>pit.x0-1.1&&x<pit.x1+1.1&&n<pit.n1+1.1?shaft:undefined
      for(const b of bodies){
         if(b.look==='none'||b.id==='pier'||aloft((b.x0+b.x1)/2,(b.n0+b.n1)/2,b.y1)||b.id!=='span'&&inTower((b.x0+b.x1)/2,(b.n0+b.n1)/2,b.y1,-.2))continue
         deck(b.id==='span'?quay:low((b.x0+b.x1)/2,(b.n0+b.n1)/2,Math.min(b.y1,floorY-1))??(indoor(b)?hall:quay),b)
      }
      for(const b of bodies)if(b.id==='pier')quay.brick.box(b.x0,b.x1,b.n0,b.n1,b.y0,b.y1,brick)
      for(const w of ways)if(w.look!=='none'&&!w.belt&&!aloft(w.from.x,-w.from.z,Math.max(w.from.y,w.to.y))&&!inTower(w.from.x,-w.from.z,w.from.y))sloping(low(w.from.x,-w.from.z,w.from.y)??(-w.from.z<31&&-w.to.z<31?hall:quay),w)
      for(const l of rails)if(!aloft(l[0].x,-l[0].z,l[0].y)&&!inTower(l[0].x,-l[0].z,l[0].y,-.05))railing((low(l[0].x,-l[0].z,l[0].y)??(Math.abs(l[0].z)<31.1?hall:quay)).iron,l,fence)
      for(const p of posts){
         // The mast belongs to the ship.
         if(!p.thin||p.x===mast.x||p.y1>49&&p.n>-31.4||inTower(p.x,p.n,p.y1))continue
         const s=low(p.x,p.n,p.y1)??(p.n<31.2?hall:quay)
         column(s.post??s.iron,p.x,p.n,p.r,p.y0,p.y1,p.n<31.2?iron:frame)
      }
      this.crates()
      this.hallWorks(hall);millwork(hall);cellar(deep);lakebed(deep);shaftway(shaft)
      this.pipes(hall)
      this.quayWorks(quay)
      this.wheels()
      this.lights(hall,quay,deep)
      const rolls:{x:V;axis:V}[]=[]
      const door=57-30.6;this.belts.set('main',belt(mainBelt,quay,u,this.outer,rolls,undefined,[0,door]));belt(mainBelt,hall,u,this.inner,rolls,this.belts.get('main'),[door,1e3])
      this.belts.set('line',belt(ways.filter(w=>w.belt==='line'),hall,u,this.inner,rolls))
      for(const id of ['A','B'])this.belts.set(id,belt(ways.filter(w=>w.belt===id),quay,u,this.outer,rolls))
      this.rollers(rolls.filter(o=>o.x.z>-30.6),this.inner);this.rollers(rolls.filter(o=>o.x.z<=-30.6),this.outer)
      for(const [s,g] of [[hall,this.inner],[quay,this.outer],[deep,this.deep],[shaft,this.shaft]] as const)for(const k of ['brick','slab','iron','board','post','coat','amber'] as const)if(s[k]?.count){const m=s[k]!.mesh(k==='coat'?lime:k==='amber'?amber:s===deep&&drunk[k]||paint[k],k+' of the '+(s===hall?'hall':s===quay?'quay':s===deep?'cellar':'shaft'));g.add(m)}
      this.glows=this.fires()
   }
   private rollers(list:{x:V;axis:V}[],g:T.Group){
      const s=new Smith(3)
      s.drum(new V(0,0,-.03),new V(0,0,.03),.13,steel,{sides:10});s.drum(new V(0,0,-.05),new V(0,0,.05),.05,brass,{sides:6});s.solid(new V(.075,0,0),new V(1,0,0),new V(0,1,0),new V(0,0,1),.03,.02,.04,dark)
      const m=new T.InstancedMesh(s.geometry(),this.paint.iron,list.length),o=new T.Object3D()
      list.forEach(({x,axis},i)=>{o.position.copy(x);o.rotation.set(0,Math.atan2(axis.x,axis.z),0);o.updateMatrix();m.setMatrixAt(i,o.matrix)})
      m.name='Rollers';m.userData.viewDistance=64;m.userData.noShade=true
      g.add(m)
   }
   private crates(){
      // Boards inside, a frame round every face, and one across.
      const s=new Smith(77),h=.5,b=.085,t=.028,z=[new V(1,0,0),new V(0,1,0),new V(0,0,1)] as const
      s.solid(new V(0,.5,0),z[0],z[1],z[2],h-.03,h-.03,h-.03,0xc79a57)
      const frame=ink(0xb27e3d)
      for(const [n,a,c] of [[0,1,2],[0,1,2],[1,0,2],[1,0,2],[2,0,1],[2,0,1]].map((q,i)=>[z[q[0]].clone().multiplyScalar(i%2?-1:1),z[q[1]],z[q[2]]] as const)){
         const m=new V(0,.5,0).addScaledVector(n,h-t)
         for(const k of [-1,1]){s.solid(m.clone().addScaledVector(a,k*(h-b)),c,a,n,h,b,t,frame);s.solid(m.clone().addScaledVector(c,k*(h-b)),a,c,n,h-2*b,b,t,frame)}
         const d=a.clone().add(c).normalize(),e=new V().crossVectors(n,d)
         s.solid(m,d,e,n,(h-2*b)*1.36,b*.9,t*.8,frame)
      }
      this.crateShape=s.geometry()
      const make=(list:typeof crates,g:T.Group)=>{
         const m=new T.InstancedMesh(this.crateShape,this.paint.crate,list.length),o=new T.Object3D(),r=rng(99),c=new T.Color()
         list.forEach((q,i)=>{o.position.copy(at(q.x,q.n,q.y));o.rotation.set(0,q.turn,0);o.scale.setScalar(q.s);o.updateMatrix();m.setMatrixAt(i,o.matrix);m.setColorAt(i,c.setScalar(r(.82,1.12)))})
         m.name='Crates';m.userData.viewDistance=150
         g.add(m)
      }
      make(crates.filter(q=>q.n<31),this.inner);make(crates.filter(q=>q.n>=31),this.outer)
   }
   private spin(node:T.Object3D,speed:number,list=this.spinners){moving(node);list.push({node,speed,phase:node.rotation.z});return node}
   private wheels(){
      const put=(w:{x:number;n:number;y:number;phase?:number;turn?:number},s:Smith,face:'x'|'z',speed:number,list=this.spinners)=>{
         const m=s.mesh(this.paint.iron,'Wheel'),o=new T.Group()
         m.rotation.z=w.phase??0
         o.add(m);o.position.copy(at(w.x,w.n,w.y))
         if(face==='x')o.rotation.y=Math.PI/2
         this.inner.add(o)
         this.spin(m,speed,list)
         return m
      }
      // The train by the belt. Its teeth really go into each other.
      const big=train[0],mesh=(a:Wheel,b:Wheel,speed:number)=>-speed*a.teeth/b.teeth
      const v=.42
      put(big,gear(big.teeth,big.wide,big.ink,{spokes:8,rim:.13}),'x',v,this.train)
      const link=(b:Wheel)=>{const g=Math.atan2(b.y-big.y,b.n-big.n);return Math.PI+g+g*big.teeth/b.teeth+Math.PI/b.teeth}
      put({...train[1],phase:link(train[1])},gear(train[1].teeth,train[1].wide,train[1].ink,{spokes:6,rim:.14}),'x',mesh(big,train[1],v),this.train)
      put({...train[2],phase:.2},gear(train[2].teeth,train[2].wide,train[2].ink,{spokes:8,rim:.13}),'x',-v*.7,this.train)
      // Old black wheels in the well, by the lift and on the north wall.
      for(const w of oldWheels)put(w,gear(w.teeth,w.wide,w.ink,w.rim?{spokes:w.spokes,rim:w.rim}:{spokes:w.spokes},w.size),w.face,w.speed)
   }
   private hallWorks({iron:s,brick:b,slab}:Side){
      // Bearings for the train: an A of cast iron on either side.
      for(const w of train.slice(0,2))for(const x of [w.x-1.15,w.x+1.15]){
         for(const k of [-1,1])s.beam(at(x,w.n+k*w.r*.30,floorY+1),at(x,w.n+k*.18,w.y),.26,.5,0x8a8378)
         s.drum(at(x-.18,w.n,w.y),at(x+.18,w.n,w.y),.72,0x8a8378,{sides:16});s.drum(at(x-.3,w.n,w.y),at(x+.3,w.n,w.y),.3,dark,{sides:12})
         s.beam(at(x,w.n-w.r*.24,floorY+2.4),at(x,w.n+w.r*.24,floorY+2.4),.2,.34,0x8a8378)
      }
      {const w=train[2];s.drum(at(w.x-.6,w.n,w.y),at(w.x+3,w.n,w.y),.28,dark);s.beam(at(w.x+2.4,w.n,floorY),at(w.x+2.4,w.n,w.y+.2),.5,.5,iron);s.drum(at(w.x+2,w.n,w.y),at(w.x+2.8,w.n,w.y),.6,0x8a8378)}
      // Boilers and stills.
      for(const q of boilers){
         const {x,n,r,tall}=q,c=q.copper?0xb8713a:0x8a4030,y=floorY,t=y+tall
         slab.lathe(x,n,[[r+.62,y],[r+.62,y+.30],[r+.52,y+.42],[r+.30,y+.46],[r+.30,y+.60],[r*.8,y+.66]],0xa8977b,30)
         s.lathe(x,n,[[r*.92,y+.5],[r,y+1],[r,t-r*.95],[r*.93,t-r*.6],[r*.72,t-r*.27],[r*.38,t-r*.04],[r*.30,t+.2],[r*.27,t+1.4],[r*.36,t+1.45],[r*.36,t+1.75],[r*.27,t+1.8]],c,26,h=>h>t-.05?0x5f4a3a:c)
         for(const h of [y+1.1,y+tall*.38,t-r*.95])s.lathe(x,n,[[r+.0,h-.14],[r+.09,h-.12],[r+.09,h+.12],[r,h+.14]],h>t-r?brass:iron,26)
         // Plates as large as a door, one row set off against the next, with a row of rivets along every hoop, and a painted stripe.
         {
            const low=y+1.24,mid=y+tall*.38,high=t-r*.95,on=(g:number,h:number,out:number)=>at(x+Math.cos(g)*(r+out),n+Math.sin(g)*(r+out),h),many=Math.round(r*9)
            for(let i=0;i<7;i++)for(const [h0,h1,off] of [[low,mid-.13,0],[mid+.13,high-.13,.5]] as const){const g=(i+off)/7*TAU,d=on(g,0,0).sub(on(g,0,-1));s.solid(on(g,(h0+h1)/2,.012),new V(-d.z,0,d.x),new V(0,1,0),d,.085,(h1-h0)/2,.022,new T.Color(c).multiplyScalar(.82));for(let k=0;k<Math.floor((h1-h0)/.5);k++)s.drum(on(g,h0+.28+k*.5,.02),on(g,h0+.28+k*.5,.075),.045,new T.Color(c).multiplyScalar(1.12),{sides:6,top:.026,caps:'z'})}
            for(const h of [y+1.1,mid,high])for(let i=0;i<many;i++){const g=i/many*TAU;s.drum(on(g,h,.08),on(g,h,.135),.052,h===high?0xe0b75a:0x77706a,{sides:6,top:.03,caps:'z'})}
            s.lathe(x,n,[[r+.004,mid+.34],[r+.028,mid+.35],[r+.028,mid+.91],[r+.004,mid+.92]],q.copper?0x3f7a70:0xd8c08e,26)
         }
         // A porthole with a fire behind it, a gauge, and a wheel to turn.
         const face=n<-10?1:-1,p=(d:number,h:number,out:number)=>at(x-Math.cos(d)*(r+out)*1,n+face*Math.sin(d)*(r+out)*-1,h)
         for(const [d,h,k] of [[.15,y+3.1,.62],[1.1,y+3.6,.34],[-.7,y+4.6,.34]] as const){const o=p(d,h,-.1),e=p(d,h,.16);s.drum(o,e,k,brass,{sides:16});s.drum(o,p(d,h,.18),k*.72,d===.15?0x20140f:0xe0cfa6,{sides:14})}
      }
      // The freight lift: four posts from the cellar to the roof.
      const {x0,x1,n0,n1}=pit
      for(const x of [x0+.35,x1-.35])for(const n of [n0+.35,n1-.35]){s.drum(at(x,n,-3),at(x,n,45.2),.27,steel,{sides:14,caps:''});s.lathe(x,n,[[.50,floorY],[.50,floorY+.22],[.40,floorY+.34],[.40,floorY+.52],[.27,floorY+.66]],0x8b6a34,16);for(let y=16.5;y<45;y+=4.4)s.lathe(x,n,[[.26,y-.22],[.36,y-.18],[.36,y+.18],[.26,y+.22]],0x8b6a34,14)}
      for(let y=16.5;y<40;y+=4.4)for(const [a,e] of [[at(x0+.35,n0+.35,y),at(x1-.35,n0+.35,y)],[at(x0+.35,n0+.35,y),at(x0+.35,n1-.35,y)],[at(x1-.35,n0+.35,y),at(x1-.35,n1-.35,y)]] as const){
         // One gets on in the west: nothing crosses the way there.
         if(e.x<x0+1&&y>20&&y<28){if(y<24)for(const [q,w,h] of [[24.05,.2,.3],[29.0,.26,.36]] as const)s.beam(a.clone().setY(q),e.clone().setY(q),w,h,steel);if(y<24){s.beam(a,e.clone().setY(23.9),.09,.12,iron);s.beam(e,a.clone().setY(23.9),.09,.12,iron);s.beam(a,e,.2,.3,steel)}continue}
         s.beam(a,e,.2,.3,steel);const up_=a.clone().setY(y+4.1),q=e.clone().setY(y+4.1)
         // On the south side there is a door, high up.
         if(y<40&&!(y>37&&a.z>28&&e.z>28)){s.beam(a,q,.09,.12,iron);s.beam(e,up_,.09,.12,iron)}
      }
      s.box(x0-.2,x1+.2,n0-.2,n1+.2,45.2,45.9,steel);s.drum(at(x0+1.6,-25,46.5),at(x1-1.6,-25,46.5),.62,iron,{sides:16})
      for(const x of [x0+2.4,x1-2.4])s.drum(at(x,-25,landingY+4.2),at(x,-25,45.4),.045,dark,{sides:5,caps:''})
      // Braces under the landing, and the furnaces below it.
      for(const x of [23,29.5,40.5,45.4])for(const k of [-1,1])if(x+k*2.2>22&&x+k*2.2<46)s.beam(at(x,-21.9,landingY-2.6),at(x+k*2.1,-21.9,landingY-.4),.16,.2,iron)
      s.girder(at(22,-21.6,landingY-.55),at(46,-21.6,landingY-.55),.3,.6,iron)
      b.box(23.4,42.6,-30,-27.6,floorY,floorY+5.6,0x8a4632,{skip:'sb'});slab.box(23.0,43.0,-30,-27.25,floorY+5.5,floorY+6.05,0xb5a386,{soft:.16});slab.box(23.1,42.9,-30,-27.35,floorY,floorY+.42,0x9d8c72,{soft:.12,skip:'b'})
      for(const x of [23.4,42.6])quoins(slab,x,-27.6,floorY+.44,floorY+5.5,x<30?-1:1,1,sandstone,{size:.5,every:.62})
      for(const f of fires){
         voussoirs(slab,at(f.x,-27.55,floorY+1.1),new V(1,0,0),new V(0,0,1),1.44,1.5,sandstone,{many:11,thick:.46,deep:.34,key:1.3});for(const k of [-1,1])jamb(slab,at(f.x+k*1.68,-27.55,floorY+.42),new V(1,0,0),new V(0,0,1),.70,[.22,.17],sandstone,{every:.35,soft:.06,proud:.04})
         for(let i=0;i<9;i++){const g=(i-.5)/8*Math.PI,h=(i+.5)/8*Math.PI,p=(a:number)=>at(f.x-Math.cos(a)*1.25,-27.5,floorY+1.1+Math.sin(a)*1.3);if(i<8)s.beam(p(Math.max(0,g)),p(Math.min(Math.PI,h)),.3,.34,iron)}
         s.box(f.x-1.4,f.x+1.4,-27.6,-27,floorY,floorY+.5,iron);for(const k of [-1,1])s.box(f.x+k*1.32-.2,f.x+k*1.32+.2,-27.6,-27.36,floorY+.5,floorY+1.25,iron);s.beam(at(f.x-2.15,-27.42,floorY+.62),at(f.x-2.15,-27.42,floorY+2.5),1.05,.09,0x3f3835,undefined,new V(1,0,0))
         s.tube([at(f.x,-28.8,floorY+6),at(f.x,-28.8,floorY+9),at(f.x,-29.6,floorY+9),at(f.x,-29.6,landingY-1)],.4,0x6a4636,{turn:.9})
      }
      // A funnel over the fires.
      s.lathe(36,-25,[[.35,floorY+4.6],[.5,floorY+5],[1.9,floorY+7.4],[1.9,floorY+8.6],[1.4,floorY+8.7],[1.4,floorY+11.6]],0x6a4a36,14)
      // The hung walk: rods up to the roof.
      for(let i=0;i<hung.length;i++){const p=hung[i],q=hung[Math.min(hung.length-1,i+1)],o=hung[Math.max(0,i-1)],d=new V().subVectors(q,o).setY(0).normalize(),z=new V(d.z,0,-d.x);for(const k of [-1.1,1.1]){const f=p.clone().addScaledVector(z,k);s.drum(f,f.clone().setY(43.2),.045,dark,{sides:5,caps:''})}}
      {const e=hung[hung.length-1];s.beam(at(e.x,-e.z-1.15,34.02),at(e.x,-e.z+1.15,34.02),.1,.3,iron)}
      // Struts below the walk at the far end, and under the balcony.
      for(let n=-27;n<=27;n+=6.75)s.beam(at(112,n,20.4),at(108.6,n,22.7),.16,.2,iron)
      for(const x of [22.5,27,31.5])s.beam(at(x,30,24.7),at(x,26.6,26.7),.18,.22,iron)
      // The door that leads to the balcony, and a lamp in it.
      s.box(24.5,26.3,29.9,30,27,30.3,iron);s.box(24.66,26.14,29.86,29.95,27,30.14,0x4f626b);s.box(25,25.8,29.82,29.9,28.7,29.5,0xd6b579)
      // Jib cranes on the pilasters.
      for(const [x,y,l] of [[42,31.4,9.5],[70,30.6,8.4],[98,31,8]] as const){
         s.box(x-.35,x+.35,28.9,29.5,y-3,y+1.6,steel)
         s.truss(at(x,29.2,y),at(x,29.2-l,y),.9,8,.13,bronze);s.beam(at(x,29.2,y-2.6),at(x,29.2-l*.52,y),.18,.22,iron)
         const n=29.2-l*.72
         s.box(x-.42,x+.42,n-.5,n+.5,y-.82,y-.1,bronze);s.drum(at(x-.55,n,y-.5),at(x+.55,n,y-.5),.34,bronze,{sides:12})
         s.chain(at(x,n,y-.8),2.4+l*.1,.13);s.drum(at(x-.1,n,y-3.5),at(x+.1,n,y-3.5),.2,dark,{sides:10});s.tube([at(x,n,y-3.6),at(x,n,y-4),at(x,n+.22,y-4.15),at(x,n+.22,y-3.9)],.05,dark,{turn:.1,sides:6,caps:true})
         s.cable(at(x+.2,28.8,y-.2),at(x+.2,n+.4,y-.3),.9)
      }
      // The overhead crane, right across the hall, with its chains.
      for(const x of [24.2,26])s.truss(at(x,-28.4,34.4),at(x,28.4,34.4),1.9,24,.24,iron)
      s.box(23.6,26.6,-28.9,-27.9,33.9,35.4,iron);s.box(23.6,26.6,27.9,28.9,33.9,35.4,iron)
      s.box(23.8,26.4,8.6,11.2,36.4,37.6,bronze);s.drum(at(24,9.9,37.4),at(26.2,9.9,37.4),.8,iron)
      for(const [x,n,l] of [[24.2,14.5,8.6],[24.2,12.8,9.6]] as const)s.chain(at(x,n,34.3),l,.24)
      s.cable(at(24,28.4,34.3),at(24,13,34.4),5.4,.05);s.cable(at(24,13,34.4),at(24,7.6,36.4),1.6,.05);s.cable(at(24,-1,36.2),at(24,-25,36.2),4.6,.06);s.cable(at(24,-22,36),at(24,-29,31),2.6,.05)
      for(const [x,n,l] of [[42,2.6,13],[42,1.6,9],[56,-6,12],[56,3.4,8.6],[70,6.8,13],[84,-3.4,11],[42,-15,8]] as const){s.box(x-.3,x+.3,n-.3,n+.3,42.4,43.2,iron);s.chain(at(x,n,42.5),l,.22)}
      s.cable(at(42,20,43),at(42,4,43),3.4,.05);s.cable(at(56,-4,43),at(56,-24,43),4,.05);s.cable(at(84,18,43),at(84,-6,43),5,.05);s.cable(at(108,20,30.6),at(108,-20,30.6),2.4,.05)
      // Handwheels, painted red so they are found in a hurry.
      for(const [x,n,y,r] of [[46-.7,-20.9,17.4,.95],[60.2,.4,17.6,.5],[45.2,-20.95,28.2,.6]] as const)this.handwheel(s,at(x,n,y),r)
      grate(this.slabOf,12.2,17.6,3.9,8.1,upper);grate(this.slabOf,12.6,18.8,-9.4,-4,upper);grate(this.slabOf,12.4,18,-19.6,-16.6,upper)
      for(const o of grates)grate(this.slabOf,o.x-o.half,o.x+o.half,o.n-o.half,o.n+o.half,floorY)
      // Below the lip of the gallery: a lattice, corbels, and what is left of
      // a wall that somebody once wanted to mend.
      s.truss(at(9.8,-29.5,19.1),at(9.8,-7,19.1),1.3,14,.2,iron);s.truss(at(9.8,3.4,19.1),at(9.8,29.5,19.1),1.3,16,.2,iron)
      for(const n of [-28.8,-14,-6.4,3,14,28.8]){s.drum(at(9.5,n,-3),at(9.5,n,19.4),.36,frame,{sides:14,caps:''});s.lathe(9.5,n,[[.36,18.9],[.50,18.98],[.50,19.12],[.38,19.2],[.46,19.5],[.74,19.9],[.74,20.3]],0x8b6a34,16)}
   }
   private get slabOf():Side{return this.floorBits}
   private readonly floorBits:Side=side(301)
   private handwheel(s:Smith,c:V,r:number,face=new V(0,0,1)){
      const red=0xa33a22,line:V[]=[]
      const u=new V(1,0,0),v=new V(0,1,0)
      for(let i=0;i<=16;i++){const g=i/16*TAU;line.push(c.clone().addScaledVector(u,Math.cos(g)*r).addScaledVector(v,Math.sin(g)*r).addScaledVector(face,.25))}
      s.tube(line,r*.085,red,{turn:.05,sides:6,steps:1})
      for(let i=0;i<5;i++){const g=i/5*TAU;s.beam(c.clone().addScaledVector(face,.25),c.clone().addScaledVector(face,.25).addScaledVector(u,Math.cos(g)*r).addScaledVector(v,Math.sin(g)*r),r*.09,r*.09,red)}
      s.drum(c.clone().addScaledVector(face,-.2),c.clone().addScaledVector(face,.34),r*.17,dark,{sides:8})
   }
   private pipes({iron:s}:Side){
      const grey=0x5d5650,warm=0x6f4a36
      // Along the north wall, over the gallery and down again.
      s.pipe([at(0,28.9,28.3),at(12.4,28.9,28.3),at(12.4,28.9,21.4)],.62,grey,{every:4})
      s.pipe([at(-1,28.2,26.4),at(9.4,28.2,26.4),at(9.4,28.2,17)],.55,grey)
      s.pipe([at(12.4,28.9,28.3),at(20.4,28.9,28.3),at(20.4,28.9,33),at(34.4,28.9,33),at(34.4,28.9,30.6),at(38.6,28.9,30.6),at(38.6,28.9,13)],.5,grey,{every:5})
      s.pipe([at(39.6,29.2,25.4),at(47.4,29.2,25.4),at(47.4,29.2,19),at(55,29.2,19),at(55,29.2,12)],.42,warm)
      s.pipe([at(17.4,29.6,27.3),at(22.4,29.6,27.3),at(22.4,29.6,22.6)],.09,0x5c6660,{turn:.3,every:2})
      s.pipe([at(68,29,12),at(68,29,25.8),at(84,29,25.8),at(84,29,31),at(111,29,31)],.5,grey);s.pipe([at(74,29.3,12),at(74,29.3,21),at(104,29.3,21),at(104,29.3,12)],.3,warm)
      // The south wall carries the big ones.
      s.pipe([at(6,-28.4,46),at(6,-28.4,36.4),at(30,-28.4,36.4),at(30,-28.4,31),at(56,-28.4,31)],.85,grey,{every:5})
      s.pipe([at(12,-29,42),at(12,-29,30.4),at(18.6,-29,30.4),at(18.6,-29,22.2)],.42,warm);s.pipe([at(56,-28.6,38.4),at(98,-28.6,38.4),at(98,-28.6,14)],.7,grey)
      s.pipe([at(70,-29,12),at(70,-29,29.4),at(92,-29,29.4),at(92,-29,12)],.4,warm)
      // A flue along the roof, all the way to the back.
      s.pipe([at(20,-9.6,48.4),at(108,-9.6,48.4),at(108,-9.6,40)],1.05,grey,{every:7,turn:3})
      // From the boilers to one another and up to the wall.
      s.pipe([at(60,3.4,floorY+10.2),at(60,3.4,floorY+12.4),at(66.4,3.4,floorY+12.4),at(66.4,-1.6,floorY+12.4),at(66.4,-1.6,floorY+11.6)],.42,0x8a6a4a,{turn:1.1});s.pipe([at(73.4,3.6,floorY+10.4),at(73.4,3.6,floorY+15),at(73.4,29,floorY+15)],.45,0x7a5b42)
      s.pipe([at(66.4,-1.6,floorY+11.8),at(66.4,-1.6,floorY+17),at(66.4,-29,floorY+17)],.5,0x8a6a4a);s.pipe([at(59,-22.6,floorY+11),at(59,-22.6,floorY+13),at(64,-22.6,floorY+13),at(66,-24,floorY+9.4)],.4,0x8a6a4a)
      // In the well below the title: one great pipe that dives into the brick.
      s.pipe([at(8.2,29.5,18.3),at(8.2,2.2,18.3),at(8.2,2.2,10)],.46,0x6f665e,{every:5});s.pipe([at(8.6,-9,18.9),at(8.6,-.4,18.9),at(8.6,-.4,12)],.20,warm);s.pipe([at(8.8,-10,18.2),at(8.8,-1.2,18.2),at(8.8,-1.2,10)],.17,0x6f665e)
      s.pipe([at(8.6,-29.5,17.4),at(8.6,-25,17.4),at(8.6,-25,10)],.42,grey);for(const n of [-10.6,-11.6])s.pipe([at(8.7,n,20),at(8.7,n,8)],.24,grey)
      s.pipe([at(23,-26.9,floorY+8.4),at(42,-26.9,floorY+8.4),at(42,-26.9,floorY+3)],.34,warm)
   }
   private quayWorks({iron:s,brick:b,slab,board}:Side){
      // Runway and bridge of the yard crane stand here; what moves on them is
      // drawn by whoever plays with it.
      for(const x of runway.x){
         s.girder(at(x,runway.n[0]-1,runway.y+.3),at(x,runway.n[3]+.4,runway.y+.3),.6,.8,0x8b6a34)
         for(const n of runway.n)for(const k of [-1,1])if(n+k*2>46&&n+k*2<71)s.beam(at(x,n,runway.y-2.4),at(x,n+k*1.9,runway.y),.2,.22,0x8b6a34)
      }
      for(let i=0;i<=cells.wide;i++){const c=cells.x+(i-.5)*cells.size;s.box(c-.05,c+.05,cells.n-1.5,cells.n+(cells.deep-.5)*cells.size,upper+.004,upper+.014,0xd8a13a,{skip:'bnesw'})}
      for(let i=0;i<=cells.deep;i++){const c=cells.n+(i-.5)*cells.size;s.box(cells.x-1.5,cells.x+(cells.wide-.5)*cells.size,c-.05,c+.05,upper+.004,upper+.014,0xd8a13a,{skip:'bnesw'})}
      // The hopper from which the belt is fed, high over the water.
      s.lathe(35,59.5,[[.9,24.6],[1,25.6],[2.2,27.8],[3.1,29.4],[3.4,30.2],[3.44,31.4],[3.46,32.6],[3.42,33.8],[3.3,34.3]],0xd9c08a,28,y=>y<30.1?0xb0522f:0xd9c08a);s.lathe(35,59.5,[[3.62,34.1],[3.70,34.24],[3.5,34.5],[2.2,35.5],[.9,36.2],[.5,36.35],[.42,36.9],[.62,37.0],[.62,37.14],[0,37.7]],frame,28)
      for(const [r,y] of [[3.42,30.2],[3.47,32.0],[3.45,33.7]] as const)s.lathe(35,59.5,[[r,y-.12],[r+.09,y-.10],[r+.09,y+.10],[r,y+.12]],brass,28)
      // On all four sides the sign of the house.
      for(let i=0;i<4;i++){const g=i*Math.PI/2+.4,o=new V(Math.cos(g),0,Math.sin(g)),u=new V(-o.z,0,o.x),m=at(35,59.5,32.85).addScaledVector(o,3.40),q=(x:number,y:number,z:number)=>m.clone().addScaledVector(u,x).add(new V(0,y,0)).addScaledVector(o,z);s.drum(q(0,0,-.1),q(0,0,.10),.82,cream,{sides:26});s.drum(q(0,0,-.1),q(0,0,.12),.68,frame,{sides:26});for(let k=0;k<9;k++){const a=-2.75+k*.235,b_=a+.25,t=.045+.10*Math.sin((k+.5)/9*Math.PI);s.beam(q(Math.cos(a)*.42+.05,Math.sin(a)*.42+.18,.13),q(Math.cos(b_)*.42+.05,Math.sin(b_)*.42+.18,.13),.03,t*2,0xf0c33c)}}
      for(const [x,n] of [[32.4,56.9],[37.6,56.9],[32.4,62.1],[37.6,62.1]] as const)column(s,x,n,.26,-3,30.4,frame)
      // Bridges of the belts: a lattice below each of them.
      s.truss(at(44,37,18.4),at(62,37,21.9),1.5,11,.16,iron,false);s.truss(at(66,41,21.8),at(66,59,25.3),1.6,11,.16,iron,false)
      for(const [x,n,y] of [[50,37,18.7],[56,37,19.9],[66,47,22.2],[66,53,23.4]] as const)column(s,x,n,.34,-3,y,frame)
      // Legs of the lane for the barrels, and a board along it.
      const q=slopeOf.get('lane')!
      for(const k of [-1,1])board.beam(q.point(0,k*1.62).setY(28.12),q.point(q.long,k*1.62).setY(34.12),.09,.24,0x7a5638)
      // Teeth along the coping and stone feet of the towers.
      for(const w of [[2,44,31.2,42],[yard.x0,yard.x1,yard.n0,71.2]] as const)slab.box(w[0]-.3,w[1]+.3,w[2],w[3]+.3,-3,-.2,0x6d6255)
      craneHouse({slab,iron:s,board})
      void lane;void feedY
      // The cooper's shed on the far tower: three walls of brick, a roof of
      // boards that leans, and a round board with half a barrel on it.
      {
         const {x0,x1,n0,n1,y0,y1}=shed,m=(n0+n1)/2
         b.box(x1-.4,x1,n0,n1,y0,y1,brick,{skip:'b',foot:.7});for(const n of [n0,n1-.45])b.box(x0,x1,n,n+.45,y0,y1-.5,brick,{skip:'b',foot:.7})
         slab.box(x0,x1-.4,n0+.45,n1-.45,y0+.004,y0+.02,0x2a1f1c,{skip:'bnesw'});board.box(x0+1.1,x1-.4,n0+.45,n1-.45,y0,y1-.3,0x2a1d17,{skip:'nesb'})
         for(let i=0;i<8;i++){const n=n0-.35+(n1-n0+.7)*(i+.5)/8;board.beam(at(x0-.75,n,y1-.16),at(x1+.2,n,y1+.42),(n1-n0+.7)/8-.03,.09,ink(plank).clone().multiplyScalar(i%2?1:.86))}
         for(const n of [n0+.1,n1-.1])board.beam(at(x0-.6,n,y1-.28),at(x1,n,y1+.24),.16,.2,0x6b4b33);board.box(x0-.10,x0+.10,n0,n1,y1-.72,y1-.42,0x6b4b33)
         s.drum(at(x0-.16,m,y1-.55),at(x0-.10,m,y1-.55),.62,iron,{sides:22});board.drum(at(x0-.20,m,y1-.55),at(x0-.12,m,y1-.55),.54,0xd9b479,{sides:22});for(const k of [-.26,0,.26])s.box(x0-.23,x0-.19,m-.40+Math.abs(k)*.3,m+.40-Math.abs(k)*.3,y1-.58+k,y1-.52+k,0x6b4b33)
      }
      // Bollards, for ships that come in at high tide.
      for(const x of [6,12.6,26,33,40])s.lathe(x,41.3,[[.26,upper],[.2,upper+.35],[.34,upper+.5],[.3,upper+.66],[.0,upper+.7]],dark,12)
   }
   private lights({iron:s}:Side,{iron:o}:Side,{iron:d}:Side){
      const above=new Smith(5),below=new Smith(5),street=new Smith(5),glow=ink(0xffd48a)
      for(const l of lamps){
         if(l.tower)continue
         const i=l.deep?d:l.n<31.2?s:o,bulbs=l.deep?below:l.n<31.2?above:street,p=at(l.x,l.n,l.y)
         if(l.kind==='shade'){
            i.drum(p.clone().setY(l.y+.7),p.clone().setY(l.y+(l.drop??3)),.03,dark,{sides:4,caps:''})
            i.lathe(l.x,l.n,[[.72,l.y-.02],[.7,l.y+.05],[.44,l.y+.36],[.16,l.y+.52],[.12,l.y+.74],[0,l.y+.76]],0x3d5a50,16);i.lathe(l.x,l.n,[[0,l.y+.4],[.40,l.y+.34],[.68,l.y+.02]],0xe9d9b4,16)
            bulbs.lathe(l.x,l.n,[[0,l.y-.08],[.12,l.y],[.16,l.y+.12],[.08,l.y+.3]],glow,10)
         }else if(l.kind==='bulkhead'&&l.side){
            const x=l.x+.3*l.side
            i.tube([at(l.x-.5*l.side,l.n,l.y+.5),at(x,l.n,l.y+.5),at(x,l.n,l.y+.12)],.035,dark,{turn:.2,sides:6});i.lathe(x,l.n,[[.26,l.y+.06],[.24,l.y+.12],[.09,l.y+.24],[0,l.y+.25]],0x3d5a50,12)
            bulbs.lathe(x,l.n,[[0,l.y-.12],[.10,l.y-.06],[.12,l.y+.04],[.06,l.y+.14]],glow,10)
         }else if(l.kind==='bulkhead'){
            const out=l.turn?-1:1,w=l.n>31.2?out:-out,n=l.n
            i.tube([at(l.x,n-w*.5,l.y+.5),at(l.x,n+w*.3,l.y+.5),at(l.x,n+w*.3,l.y+.12)],.035,dark,{turn:.2,sides:6});i.lathe(l.x,n+w*.3,[[.26,l.y+.06],[.24,l.y+.12],[.09,l.y+.24],[0,l.y+.25]],0x3d5a50,12)
            bulbs.lathe(l.x,n+w*.3,[[0,l.y-.12],[.10,l.y-.06],[.12,l.y+.04],[.06,l.y+.14]],glow,10)
         }else if(l.kind==='post'){
            i.drum(p.clone().setY(l.y-3.6),p.clone().setY(l.y),.07,dark,{sides:8});i.lathe(l.x,l.n,[[.2,l.y-3.6],[.13,l.y-3.2],[.08,l.y-3]],dark,10);i.lathe(l.x,l.n,[[.10,l.y-.02],[.2,l.y],[.22,l.y+.04]],dark,8);i.lathe(l.x,l.n,[[.3,l.y+.5],[.26,l.y+.56],[.08,l.y+.72],[0,l.y+.76]],dark,8)
            bulbs.lathe(l.x,l.n,[[.19,l.y+.04],[.23,l.y+.3],[.23,l.y+.5]],glow,8)
         }
      }
      const m=above.mesh(this.paint.bulb,'Bulbs');m.userData.noShade=true
      this.inner.add(m)
      const w=street.mesh(this.paint.bulb,'Bulbs on the quay');w.userData.noShade=true;this.outer.add(w)
      this.deep.add(below.mesh(this.paint.torch,'Bulbs of the cellar'))
      for(const k of ['iron','slab'] as const){const f=this.floorBits[k];if(f.count){const g=f.mesh(this.paint[k],'Grates');g.userData.noShade=true;this.inner.add(g)}}
   }
   // What burns behind the furnace doors.
   private fires(){
      const s=new Smith(8),c=ink(0xffffff)
      for(const f of fires){const k=s.count;for(const [x,y] of [[-1.2,.35],[1.2,.35],[1.2,2.5],[-1.2,2.5]] as const)s.point(at(f.x+x,-27.52,floorY+y),c,x,y,f.x,0,0);s.quad(k,k+1,k+2,k+3)}
      const m=s.mesh(this.paint.ember,'Fires');m.userData.noShade=true
      this.inner.add(m)
      return m
   }
   step(t:number,dt:number,turning:number){
      for(const s of this.spinners)s.node.rotation.z=s.phase+s.speed*t
      for(const s of this.train)s.phase=s.node.rotation.z=s.node.rotation.z+s.speed*dt*turning
   }
}
void tooth;void wood;void mouth
