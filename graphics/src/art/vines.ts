import * as T from 'three'
import {V,TAU,clamp,mix,rng,smooth,up} from '../math'
import {Draft} from './mesh'
import {ring,sweep,timber} from './sweep'
import {petal} from '../cast/form'
import {material} from '../render/surface'
import type {Fields} from '../render/field'

// Roots, briars, and what grows on them, for every island that has some.
export const old=0x6b5138,green=0x5d6b3a,young=0x7f8f45,leafInk=[0x5f8f45,0x79a552,0x4d7a44]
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
// `veil` goes first: how they make way for the lens, where they hang over the way.
export const barkOf=(u:Fields,pulse:T.IUniform,veil='')=>{const m=material(u,veil+barkPaint,{pulse});m.fragmentShader='uniform float pulse;\n'+m.fragmentShader;return m}
export const leafOf=(u:Fields,veil='')=>material(u,veil+leafPaint)
export type Split='end'|'middle'|'none'
export interface StemStyle{r0?:number;r1?:number;sides?:number;steps?:number;ink?:number;leaves?:number;leafSize?:number;thorns?:number;split?:Split;group?:number;seed?:number;gnarl?:number}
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
   stem(line:readonly V[],{r0=.1,r1=r0*.5,sides=7,steps=5,ink=old,leaves=0,leafSize=1,thorns=0,split='none',group=0,seed=1,gnarl=.16}:StemStyle={}){
      const r=rng(seed*977+31),b=this.bark,first=b.count,n=(line.length-1)*steps,curve=new T.CatmullRomCurve3(line as V[],false,'centripetal'),kind=this.kinds.length,phase=r(0,6.28)
      this.kinds.push({split,group,late:r(0,.22)})
      const built=sweep(b,line.map((p,i)=>ring(p,mix(r0,r1,i/(line.length-1)))),new T.Color(ink).multiplyScalar(r(.88,1.12)),{sides,divisions:n,bend:1,offset:r(),ribs:(a,v)=>1+gnarl*Math.sin(3*a+v*17+phase)+gnarl*.6*Math.sin(2*a-v*31+phase*2)})
      const c=new V()
      for(let i=first;i<b.count;i++){const v=clamp(Math.floor((i-built.base)/(built.sides+1))/built.divisions);curve.getPoint(v,c);this.book.bark.push(c.x,c.y,c.z,v,kind)}
      const tan=new V(),out=new V(),tip=new V(),side_=new V()
      const spot=(f:number,g:number)=>{curve.getPoint(f,c);curve.getTangent(f,tan);out.crossVectors(tan,Math.abs(tan.y)>.9?new V(1,0,0):up).normalize().applyAxisAngle(tan,g);return mix(r0,r1,f)}
      for(let k=0;k<thorns;k++){
         const f=clamp((k+r(.2,.8))/thorns),w=spot(f,r(0,TAU)),l=w*r(1.1,1.7)+.03,q=b.count
         tip.copy(c).addScaledVector(out,w+l).addScaledVector(tan,l*.5)
         sweep(b,[ring(c.clone().addScaledVector(out,w*.7),w*.42),ring(tip,.004)],new T.Color(0xb98a5a),{sides:5,divisions:2})
         for(let i=q;i<b.count;i++)this.book.bark.push(c.x,c.y,c.z,f,kind)
      }
      for(let k=0;k<leaves;k++){
         const f=clamp((k+r(.1,.9))/leaves),w=spot(f,r(0,TAU)),l=r(.16,.30)*leafSize,q=this.leaf.count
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
