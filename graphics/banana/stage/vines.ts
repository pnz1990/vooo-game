import * as T from 'three'
import {V,TAU,clamp,mix,rng,smooth,up} from '../../src/math'
import {Draft} from '../../src/art/mesh'
import {ring,sweep,timber} from '../../src/art/sweep'
import {petal} from '../../src/cast/form'
import {material} from '../../src/render/surface'
import type {Fields} from '../../src/render/field'
import {at,cave,cellarY,chamber,lobby,side,southBank,tide,tunnel} from './plan'

// Roots, briars, and what grows on them. Living wood in a place of iron: it is
// the one thing down here that has no straight line in it.
const old=0x6b5138,green=0x5d6b3a,young=0x7f8f45,leafInk=[0x5f8f45,0x79a552,0x4d7a44]
// Along a root runs a faint green light, always towards what it holds.
export const barkPaint=/*glsl*/`
   ${timber}
   float slope_=sat(n.y);
   float beat_=abs(fract(A.y*1.6-t*.11+A.z*3.7)-.5),vein=smoothstep(.10,.015,abs(coarse.g-.47+.10*(bark.r-.5)));
   add+=vec3(.15,.30,.075)*exp(-beat_*beat_*46.)*(.05+.95*vein)*pulse;
   base*=1.10+.16*slope_;
`
// Earth that the roots have pushed up.
export const earthPaint=/*glsl*/`
   vec4 a=texture(randomField,P.xz*.21),g=texture(randomField,P.xz*.93+a.gb*.1);
   base*=.66+.55*a.r+.35*(g.g-.5);
   base=mix(base,dye(vec3(.24,.30,.075)),smoothstep(.44,.60,a.g*.6+g.r*.4)*smoothstep(.2,.6,A.x));
   n=normalize(n+vec3(g.r-.5,0.,g.b-.5)*.7);rough=.95;rim=.06;ao=mix(.6,1.,A.x);
`
export const leafPaint=/*glsl*/`
   vec4 g=texture(randomField,P.xz*.33+P.y*.21);
   base*=.82+.42*g.r;thin=.4;rim=.2;rough=.9;ao=.95;
   base*=1.-.22*smoothstep(.10,.0,abs(patchUV.x));
`
export const barkOf=(u:Fields,pulse:T.IUniform)=>{const m=material(u,barkPaint,{pulse});m.fragmentShader='uniform float pulse;\n'+m.fragmentShader;return m}
export const leafOf=(u:Fields)=>material(u,leafPaint)
export type Split='end'|'middle'|'none'
export interface StemStyle{r0?:number;r1?:number;sides?:number;steps?:number;ink?:number;leaves?:number;thorns?:number;split?:Split;group?:number;seed?:number;gnarl?:number}
// Stems that can be cut. A cut one draws itself in, away from the blade.
export class Vines{
   readonly bark=new Draft();readonly leaf=new Draft()
   // For each point: the middle of the stem there, how far along it is, and
   // which bunch it belongs to.
   private book={bark:[] as number[],leaf:[] as number[]}
   private kinds:{split:Split;group:number;late:number}[]=[]
   private meshes:{mesh:T.Mesh;book:Float32Array;from:Float32Array}[]=[]
   private state:number[]=[]
   readonly root=new T.Group()
   constructor(name:string){this.root.name=name}
   stem(line:readonly V[],{r0=.1,r1=r0*.5,sides=7,steps=5,ink=old,leaves=0,thorns=0,split='none',group=0,seed=1,gnarl=.16}:StemStyle={}){
      const r=rng(seed*977+31),b=this.bark,first=b.count,n=(line.length-1)*steps,curve=new T.CatmullRomCurve3(line as V[],false,'centripetal'),kind=this.kinds.length,phase=r(0,6.28)
      this.kinds.push({split,group,late:r(0,.22)})
      sweep(b,line.map((p,i)=>ring(p,mix(r0,r1,i/(line.length-1)))),new T.Color(ink).multiplyScalar(r(.88,1.12)),{sides,divisions:n,bend:1,offset:r(),ribs:(a,v)=>1+gnarl*Math.sin(3*a+v*17+phase)+gnarl*.6*Math.sin(2*a-v*31+phase*2)})
      const c=new V()
      for(let i=first;i<b.count;i++){const j=Math.min(n,Math.floor((i-first)/(sides+1))),v=j/n;curve.getPoint(v,c);this.book.bark.push(c.x,c.y,c.z,v,kind)}
      const tan=new V(),out=new V(),tip=new V(),side_=new V()
      const spot=(f:number,g:number)=>{curve.getPoint(f,c);curve.getTangent(f,tan);out.crossVectors(tan,Math.abs(tan.y)>.9?new V(1,0,0):up).normalize().applyAxisAngle(tan,g);return mix(r0,r1,f)}
      for(let k=0;k<thorns;k++){
         const f=clamp((k+r(.2,.8))/thorns),w=spot(f,r(0,TAU)),l=w*r(1.1,1.7)+.03,q=b.count
         tip.copy(c).addScaledVector(out,w+l).addScaledVector(tan,l*.5)
         sweep(b,[ring(c.clone().addScaledVector(out,w*.7),w*.42),ring(tip,.004)],new T.Color(0xb98a5a),{sides:5,divisions:2})
         for(let i=q;i<b.count;i++)this.book.bark.push(c.x,c.y,c.z,f,kind)
      }
      for(let k=0;k<leaves;k++){
         const f=clamp((k+r(.1,.9))/leaves),w=spot(f,r(0,TAU)),l=r(.16,.30),q=this.leaf.count
         side_.crossVectors(tan,out).multiplyScalar(l*.30);tip.copy(c).addScaledVector(out,w+l).addScaledVector(tan,r(-.12,.2)).addScaledVector(up,r(-.10,.06))
         petal(this.leaf,c.clone().addScaledVector(out,w*.8),tip.clone(),side_.clone(),leafInk[Math.floor(r(0,2.99))],out.clone().cross(side_).normalize().multiplyScalar(-l*.12))
         for(let i=q;i<this.leaf.count;i++)this.book.leaf.push(c.x,c.y,c.z,f,kind)
      }
      return curve
   }
   build(bark:T.Material,leaf:T.Material){
      for(const [k,m] of [['bark',bark],['leaf',leaf]] as const){
         const b=this[k]
         if(!b.count)continue
         const mesh=b.mesh(m,this.root.name+' · '+k)
         this.meshes.push({mesh,book:new Float32Array(this.book[k]),from:Float32Array.from((mesh.geometry.getAttribute('position') as T.BufferAttribute).array)})
         this.root.add(mesh)
      }
      return this
   }
   // How far a bunch has drawn itself in: 0 is whole, 1 is gone.
   retreat(group:number,f:number){
      if((this.state[group]??0)===f)return
      this.state[group]=f
      for(const {mesh,book,from} of this.meshes){
         const at_=mesh.geometry.getAttribute('position') as T.BufferAttribute,p=at_.array as Float32Array
         for(let i=0,j=0;i<p.length;i+=3,j+=5){
            const kind=this.kinds[book[j+4]]
            if(kind.group!==group)continue
            const v=book[j+3],g=clamp(f*(1+kind.late)*1.25-kind.late),u=kind.split==='middle'?Math.abs(v-.5)*2:1-v
            // Thin at the cut end, and nothing beyond it.
            const s=f<=0?1:f>=1?0:smooth(g*1.22-.20,g*1.22+.02,u)
            for(let k=0;k<3;k++)p[i+k]=book[j+k]+(from[i+k]-book[j+k])*s
         }
         at_.needsUpdate=true
      }
   }
   gone(...groups:number[]){return groups.every(g=>(this.state[g]??0)>=1)}
}
// A wall of thorns that fills a gate: stems from side to side that sag and
// cross each other. `x` and `z` say which way the gate looks.
export function thicket(v:Vines,a:V,b:V,high:number,group:number,seed:number,{many=15,deep=.34,thick=.085}:{many?:number;deep?:number;thick?:number}={}){
   const r=rng(seed*313+7),along=new V().subVectors(b,a),out=new V().crossVectors(along,up).normalize(),p=(f:number,y:number,d:number)=>a.clone().addScaledVector(along,f).addScaledVector(up,y).addScaledVector(out,d)
   for(let i=0;i<many;i++){
      const h=high*(i+.5)/many,y0=clamp((h+r(-.5,.5))/high)*high,y1=clamp((h+r(-1.1,1.1))/high)*high,d=r(-deep,deep),steep=i%5>2
      const line=steep?[p(r(.05,.95),-.1,d),p(r(.0,1),high*.36,-d+r(-.1,.1)),p(r(.0,1),high*.7,d),p(r(.05,.95),high+.1,-d)]:[p(-.04,y0,d),p(.27+r(-.05,.05),mix(y0,y1,.3)+r(-.75,.4),-d+r(-.12,.12)),p(.62+r(-.06,.06),mix(y0,y1,.66)+r(-.4,.75),d+r(-.12,.12)),p(1.04,y1,-d)]
      v.stem(line,{r0:thick*r(.75,1.35),r1:thick*r(.6,1),steps:6,ink:i%3?green:old,thorns:9,leaves:7,split:'middle',group,seed:seed*40+i})
   }
}
// Where a flower will open once the machine has let go of the roots.
export interface Bud{at:V;out:V;late:number}
// All the roots that stay. They have come through the walls and the vault, and
// they all lead to the one place.
export function undergrowth(){
   const v=new Vines('Roots of the jungle'),r=rng(515),buds:Bud[]=[],o=(x:number,n:number,y:number)=>at(x,n,y)
   const root=(line:V[],r0:number,{leaves=Math.round(line.length*2.2),flowers=line.length,...more}:StemStyle&{flowers?:number}={},seed=buds.length+7)=>{
      const curve=v.stem(line,{r0,r1:r0*.42,sides:r0>.2?9:7,steps:6,leaves,seed,...more})
      for(let i=0;i<flowers;i++){const f=clamp((i+r(.15,.85))/flowers),c=curve.getPoint(f),d=curve.getTangent(f),q=new V().crossVectors(d,up).normalize().applyAxisAngle(d,r(-2.7,-.4)),w=mix(r0,r0*.42,f);buds.push({at:c.addScaledVector(q,w*.9),out:q,late:clamp(Math.hypot(c.x-84,c.z+5.3)/42)})}
      // A few hairs that hang off it.
      for(let i=0;i<Math.floor(line.length*.8);i++){const c=curve.getPoint(r(.15,.9)),l=r(.5,1.5);v.stem([c,c.clone().add(new V(r(-.12,.12),-l*.5,r(-.12,.12))),c.clone().add(new V(r(-.2,.2),-l,r(-.2,.2)))],{r0:r0*.16+.012,r1:.008,sides:5,steps:3,seed:seed*9+i})}
   }
   // Out from the grate over the knot, under the ceiling, to all sides.
   root([o(83.6,6.6,11.1),o(82,9,10.1),o(80,13,9.9),o(80.6,18,9.7),o(79.4,22.2,9.6),o(80.4,26.4,8.8),o(80.2,29.2,7.4)],.30)
   root([o(86.6,7,11.1),o(88.4,8.8,10),o(92.6,10.6,9.8),o(97,10,9.8),o(101.4,12.2,9.6),o(106,12.6,8.9),o(107.6,13,6)],.34)
   root([o(86.8,3.8,11.1),o(89,1.6,9.9),o(91.6,-1.8,9.5),o(94,-5.4,8.2),o(95.2,-7.3,6),o(95.6,-7.35,3.4)],.30)
   root([o(83.4,3.8,11.1),o(81,1.8,10),o(78.8,-1.6,9.6),o(77.4,-5.2,8.2),o(77,-7.2,5.4),o(76,-7.3,1),o(75.6,-7.2,-5)],.28)
   root([o(83.5,5,11.1),o(79,4.8,10),o(73.4,6,9.8),o(68.8,4.6,9.7),o(63.6,7,9.7),o(58.4,6.4,9.8),o(54,8.6,10)],.26)
   // Down the east wall and over the edge of the shore.
   root([o(107.8,7,10.4),o(107,6.4,8),o(107.2,4.8,5.4),o(106.7,3.6,2.8),o(106.9,1.6,1.2),o(106.2,-.8,.86),o(105,-2.4,.72)],.30)
   root([o(107.8,10,9.2),o(107.1,10.8,6),o(107,11.8,3),o(106.3,13.2,1.1),o(105.6,14.5,.2),o(104.4,15.6,-1.6),o(103.8,16,-6.6)],.32)
   root([o(107.8,25,9.6),o(107.2,25.6,7.6),o(107.1,27,5.4),o(106.4,28.4,3),o(105.4,28.9,-1),o(104,28.6,-7)],.26)
   // Out of the south wall, beside the gate.
   root([o(62,-7.8,9.4),o(62.6,-6.9,7.4),o(63.8,-6.9,4.6),o(63.4,-6.8,2.2),o(64.6,-6.5,-1),o(65,-6.2,-6.8)],.26)
   root([o(40.4,-7.8,8.6),o(39.8,-7,6.6),o(38.4,-7.1,4.6),o(38.4,-7.2,2.6),o(37.2,-7,1.2)],.20)
   root([o(56.2,-7.8,7.4),o(55.4,-7.2,6.2),o(53.4,-7.1,5.9),o(50.6,-7.2,6.1),o(47.6,-7.1,5.8),o(46,-7.2,4.4)],.17)
   // North wall and the pier behind the basket.
   root([o(64,29.6,9.8),o(64.6,28.9,8),o(63.2,28.8,5.2),o(63.8,28.7,2),o(62.6,28.3,-1.4),o(63,27.6,-6.8)],.26)
   root([o(86.6,29.6,9),o(86,28.8,6.4),o(87.2,28.7,3.4),o(86.4,28.6,1),o(86.8,28,-2),o(87.4,27.2,-7)],.28)
   root([o(48,29.6,9.4),o(48.4,28.9,7.2),o(47.4,28.8,4.4),o(48.4,28.7,1),o(48,28.3,-6.8)],.22)
   // Some lie on the ground of the lake, and one comes out beside the island.
   root([o(76.6,12,-8.6),o(77.6,14.6,-5.6),o(79.6,16.4,-5.2),o(82,17.4,-6.4),o(85,18.6,-8.6)],.44,{flowers:0,leaves:0})
   root([o(53,10.2,-8.6),o(54,11.4,-4.4),o(53.8,13,-1),o(53,14.8,.9),o(52.4,16.8,-.5),o(53.2,18.6,-4.6),o(54,19.6,-8)],.40)
   root([o(31,8,-8.8),o(33,10.6,-6.2),o(35.4,12.6,-5.8),o(37.6,13.4,-7),o(39.6,15,-8.8)],.46,{flowers:0,leaves:0})
   root([o(88,20,-8.8),o(91,17.8,-5.4),o(94.6,17.2,-5.6),o(98,18.6,-8.6)],.42,{flowers:0,leaves:0})
   // The chamber: from the walls and the vault they all lean in to the thorn.
   const Y=cellarY,C=chamber
   root([o(C.x0-.1,-26.6,7.4),o(63.4,-26,6.4),o(63.1,-24.7,5.2),o(62.7,-23.4,3),o(63.6,-22.2,1.4),o(65.6,-20.8,.86),o(67.6,-19.7,.80)],.28,{flowers:5})
   root([o(66.6,C.n0-.1,8.2),o(67,-27.9,6.6),o(66.2,-27.7,4),o(67.2,-27.2,2),o(68.6,-25.2,.90),o(69.4,-22.8,.82),o(69.7,-21.2,.80)],.30,{flowers:5})
   root([o(76.4,C.n0-.1,8),o(75.6,-28,6.8),o(74.2,-28,5.4),o(73.4,-28.1,3.6),o(74.4,-27.4,1.7),o(73.6,-24.8,.88),o(72.4,-21.8,.82),o(71.8,-20.8,.80)],.28,{flowers:5})
   root([o(68.6,C.n1+.1,8.4),o(69,-11.6,6.4),o(68.4,-11.7,4),o(69.2,-11.9,2),o(69.6,-13.6,.90),o(69.8,-15.4,.82),o(70,-16.2,.80)],.27,{flowers:5})
   root([o(78.6,C.n1+.1,8),o(77.8,-11.9,6.8),o(75.8,-12.6,6.6),o(73.4,-12,6.2),o(71.8,-11.6,4.6),o(72.6,-11.8,2),o(73.8,-13.6,.92),o(73,-16,.82),o(72,-17,.80)],.24,{flowers:5})
   root([o(84.1,-22.6,7.6),o(83.2,-23,5.6),o(83.3,-24.4,2.8),o(82.6,-25.6,-.6),o(82,-26,-2)],.26)
   root([o(75,-24,9.5),o(74.6,-22,8.9),o(75.2,-19.4,8.5),o(75,-16.4,8.3),o(75.4,-13.4,8.0),o(76.4,-11.2,7.4)],.22)
   // Through the low passage, and over the first door. That is how one knows.
   root([o(63.6,side.n0-.2,3.9),o(61,side.n0,4.0),o(58.6,side.n0-.1,3.9),o(56.9,side.n0-.3,4.6),o(56.2,-15.2,4.98),o(56.3,side.n1+.2,4.7),o(56.2,-12.2,3.8),o(56.3,-11.2,2.2),o(56.2,-10.6,.8)],.17,{flowers:6})
   root([o(63,side.n1,3.4),o(60,side.n1+.05,3.2),o(57.6,side.n1,2.6),o(56,side.n1+.3,1.4),o(55.2,-12.4,.82),o(54.2,-12.2,.74)],.13)
   // And a few that found the tunnel.
   root([o(84.3,tunnel.n0,4.2),o(87,tunnel.n0+.1,4.4),o(90,tunnel.n0+.2,3.8),o(93,tunnel.n0+.1,4.3),o(96,tunnel.n0+.1,3.4),o(98.6,tunnel.n0+.2,4.1)],.15)
   void lobby;void southBank;void tide;void cave;void young;void Y
   return {vines:v,buds}
}
