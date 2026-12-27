import * as T from 'three'
import {V,TAU,mix,rng} from '../../src/math'
import {Draft} from '../../src/art/mesh'
import {ring,sweep} from '../../src/art/sweep'
import {petal} from '../../src/cast/form'
import {celPaint} from '../../src/cast/paint'
import type {Fields} from '../../src/render/field'
import {bark,core,inGap,sill,type Gap} from '../stage/heartwood'
import {edge} from '../stage/timber'
import {amberGlsl} from '../../src/render/heartwood'

// The windows of the great tree are shut with amber. From the hollow one
// sees the day in it, and whatever else it has kept.
const white=new T.Color(1,1,1),dusky=new T.Color(.30,.17,.12)
// Once round an opening. An arch also needs its sill.
function rim(o:Gap,n:number,k:number):[number,number][]{
   const list:[number,number][]=[]
   for(let i=0;i<n;i++)list.push(edge(o,i/(o.round?n:n-1)))
   if(!o.round){const [a]=edge(o,1),[b]=edge(o,0);for(let i=1;i<k;i++)list.push([mix(a,b,i/k),sill(o)])}
   return list
}
type Look=(side:number,out:number,y:number)=>V
function plug(b:Draft,o:Gap,index:number,inside:boolean){
   const line=rim(o,26,7),n=line.length,rows=6,r0=inside?core(o.deg,o.y)+.42:bark(o.deg,o.y)-.42,way=inside?-1:1,p=new V(),first=b.count
   for(let j=0;j<=rows;j++)for(let i=0;i<=n;i++){
      const [s,y]=line[i%n],f=j/rows,bulge=.34*(1-f*f)+.05*Math.sin(s*3+y*4+index)*(1-f)
      p.copy(inGap(o,s*f,r0+way*bulge,mix(o.y,y,f)))
      b.point(p,white,s*f/o.half,(mix(o.y,y,f)-o.y)/o.tall,mix(1,.72,f**4),f,index)
   }
   b.join(first,n,rows,!inside)
}
// Sap that ran over the frame long ago and set there. It stays.
function runs(b:Draft,o:Gap,r:ReturnType<typeof rng>){
   for(let i=0;i<11;i++){
      const f=i<7?r(0,1):r(.3,.7),[s,y0]=i<7?[mix(-o.half,o.half,(i+r(.1,.9))/7),sill(o)]:edge(o,f,.02),long=(i<7?r(.14,.62):r(.1,.3))*(o.round?.6:1),w=r(.05,.12),line=[]
      for(let k=0;k<=5;k++){const q=k/5,y=y0+.08-q*long;line.push(ring(inGap(o,s*.94,core(o.deg,o.y)-.02-.09*Math.sin(q*3),y),w*(k===5?.35:k===4?1.25:.7+.3*Math.sin(q*5+i))))}
      const k0=b.count
      sweep(b,line,white,{sides:8,divisions:14})
      for(let k=k0;k<b.count;k++){b.uv[2*k]=.3*Math.sin(k*.7);b.uv[2*k+1]=.3*Math.cos(k*.9);b.mask[3*k+1]=0;b.mask[3*k+2]=4}
   }
}
// What it has caught: a fern for the door, a petal, a dragonfly, a blossom.
function caught(b:Draft,o:Gap,index:number){
   const at:Look=(s,d,y)=>inGap(o,s,core(o.deg,o.y)+.05-d,y),k0=b.count,side=at(1,0,0).sub(at(0,0,0)),out=at(0,1,0).sub(at(0,0,0)),v=(s:number,y:number)=>at(s,.07+.14*(1-(s/o.half)**2-((y-o.y)/o.tall)**2),y)
   const leaf=(s0:number,y0:number,s1:number,y1:number,w:number)=>{const d=new V(s1-s0,y1-y0).normalize();petal(b,v(s0,y0),v(s1,y1),side.clone().multiplyScalar(-d.y*w).add(new V(0,d.x*w,0)),0xffffff,out.clone().multiplyScalar(.02))}
   if(index===0){
      for(let i=0;i<9;i++){const f=i/9,x=-.62+.5*f+.25*f*f,y=o.y-1.1+1.9*f,l=.5*Math.sin(Math.PI*(.2+.75*f));for(const s of [-1,1])leaf(x,y,x+s*l*.9,y+l*.55,.075)}
      leaf(-.64,o.y-1.2,-.05,o.y+1.05,.03)
      // A beetle, by the look of it a great-grandfather.
      leaf(.5,o.y-.62,.62,o.y-.02,.2);leaf(.62,o.y-.02,.74,o.y+.34,.05);leaf(.66,o.y+.2,.52,o.y+.36,.035)
      for(const y of [-.5,-.32,-.16])for(const s of [-1,1])leaf(.56+s*.14,o.y+y,.56+s*.36,o.y+y-.05+.12*Math.abs(y),.025)
   }else if(index===1){leaf(-.26,o.y-.18,.2,o.y+.2,.14);leaf(.12,o.y-.3,.3,o.y-.12,.06)}
   else if(index===2){
      leaf(-.5,o.y-.9,.02,o.y+.3,.055);leaf(-.02,o.y+.22,.12,o.y+.48,.1)
      for(const [a,l,w] of [[.35,1.05,.13],[-.02,.95,.12]] as const){leaf(-.02,o.y+.2,-.02+l*Math.cos(a),o.y+.2-l*Math.sin(a)*.4+.24,w);leaf(-.02,o.y+.2,-.02-l*.86*Math.cos(a),o.y+.32+l*Math.sin(a)*.9,w)}
   }else for(const [x,y,q] of [[-.3,.35,.42],[.52,-.5,.32],[.1,-1.05,.24]] as const)for(let i=0;i<5;i++){const a=i*TAU/5+x*3;leaf(x+Math.sin(a)*q*.14,o.y+y+Math.cos(a)*q*.14,x+Math.sin(a)*q,o.y+y+Math.cos(a)*q,q*.36)}
   for(let k=k0;k<b.count;k++){
      b.uv[2*k]=.4;b.uv[2*k+1]=-.2;b.mask[3*k]=1;b.mask[3*k+1]=.4;b.mask[3*k+2]=4
      b.c[3*k]=dusky.r;b.c[3*k+1]=dusky.g;b.c[3*k+2]=dusky.b
   }
}
export interface Pieces{inner:T.Mesh[];outer:T.Mesh[];shards:T.Mesh[];frame:T.Mesh;crack:{value:number[]};age:{value:number}[]}
export function plugs(u:Fields,list:readonly Gap[]):Pieces{
   const crack={value:[0,0,0,0,0]},r=rng(1881),amberPaint=(gleam:number,extra:Fields={},deform='')=>{
      const m=celPaint(u,amberGlsl,{crack,shine:{value:gleam},...extra},deform)
      m.fragmentShader='uniform sampler2D plates;uniform float crack[5],shine;\n'+m.fragmentShader
      return m
   }
   const within=amberPaint(1),beyond=amberPaint(.42),frame=new Draft(),age:{value:number}[]=[]
   const inner=list.map((o,i)=>{const b=new Draft();plug(b,o,i,true);caught(b,o,i);return b.mesh(within,'Amber '+o.id)})
   const outer=list.map((o,i)=>{const b=new Draft();plug(b,o,i,false);return b.mesh(beyond,'Amber from outside '+o.id)})
   for(const o of list)runs(frame,o,r)
   const shards=list.map(o=>{
      const b=new Draft(),pivot:number[]=[],fling:number[]=[],spin:number[]=[],nx=o.round?5:7,ny=o.round?5:9,r0=core(o.deg,o.y)+.3,mid=inGap(o,0,r0,o.y),inward=inGap(o,0,r0-1,o.y).sub(mid).setY(0).normalize(),right=inGap(o,1,r0,o.y).sub(mid).setY(0)
      for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){
         const s=mix(-o.half,o.half,(i+r(.15,.85))/nx),y=mix(sill(o),o.y+o.tall,(j+r(.15,.85))/ny),q=(o.round||y>o.y)?Math.hypot(s/o.half,(y-o.y)/o.tall):0
         if(q>.96)continue
         const at=inGap(o,s,r0,y),w=o.half/nx*r(1.1,1.9),k0=b.count,sides=3+Math.floor(r(0,2.6)),turn=r(0,TAU),thick=r(.04,.1)
         const corner=(k:number,z:number)=>{const a=turn+k*TAU/sides+.35*Math.sin(k*3+i);return at.clone().addScaledVector(right,Math.cos(a)*w).add(new V(0,Math.sin(a)*w,0)).addScaledVector(inward,z)}
         for(const z of [thick,-thick]){const c=b.count;b.point(at.clone().addScaledVector(inward,z*1.3),white,.1,.1,1,.2,4);for(let k=0;k<=sides;k++)b.point(corner(k,z),white,.4*Math.cos(k),.4*Math.sin(k),1,.7,4);for(let k=0;k<sides;k++)z>0?b.triangle(c,c+k+1,c+k+2):b.triangle(c,c+k+2,c+k+1)}
         for(let k=0;k<sides;k++){const c=b.count;for(const [n,z] of [[k,thick],[k+1,thick],[k+1,-thick],[k,-thick]] as const)b.point(corner(n,z),white,.8,.2*n,.9,.9,4);b.quad(c,c+1,c+2,c+3)}
         const v=inward.clone().multiplyScalar(r(1.6,6.4)*(1-.35*q)).addScaledVector(right,s*r(.8,2)+r(-.6,.6)).add(new V(0,r(.4,3.2),0))
         for(let k=k0;k<b.count;k++){pivot.push(at.x,at.y,at.z);fling.push(v.x,v.y,v.z);spin.push(2+i*1.7+j)}
      }
      const own={value:-1};age.push(own)
      const paint=amberPaint(1.15,{age:own,floorAt:{value:sill(o)+.05}},/*glsl*/`
         {
            float a=max(0.,age),q=a*(3.+3.*fract(spin*.37)),c=cos(q),s=sin(q);
            vec3 l=P-pivot,ax=normalize(vec3(sin(spin*3.1),cos(spin*1.7),sin(spin*5.3)));
            l=l*c+cross(ax,l)*s+ax*dot(ax,l)*(1.-c);
            N=N*c+cross(ax,N)*s+ax*dot(ax,N)*(1.-c);
            vec3 at=pivot+fling*(1.-exp(-a*1.5))/1.5+vec3(0.,-9.5*a*a,0.);
            at.y=max(at.y,floorAt);
            P=at+l*smoothstep(2.3,1.3,a+.5*fract(spin*.61));
         }`)
      paint.vertexShader='attribute vec3 pivot,fling;attribute float spin;uniform float age,floorAt;\n'+paint.vertexShader
      const m=b.mesh(paint,'Shards '+o.id)
      m.geometry.setAttribute('pivot',new T.Float32BufferAttribute(pivot,3));m.geometry.setAttribute('fling',new T.Float32BufferAttribute(fling,3));m.geometry.setAttribute('spin',new T.Float32BufferAttribute(spin,1))
      m.frustumCulled=false;m.visible=false
      return m
   })
   return {inner,outer,shards,frame:frame.mesh(within,'Old sap'),crack,age}
}
