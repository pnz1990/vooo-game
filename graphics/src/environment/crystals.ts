import * as T from 'three'
import {Draft} from '../art/mesh'
import {TAU,V,mix,rng,up,xAxis} from '../math'
import {material} from '../render/surface'
import type {Fields} from '../render/field'

// Crystals that have grown out of a wall or a floor. Each has six sides that are not quite even and a crooked point, milky
// inside and paler along its edges. Nothing about them shines like glass: light goes in and stays there. `lure` is where
// somebody is whom they answer to (xyz, and how strongly), `chime` a wave that runs through all of them from a point.
export const hues={rose:[0xf2a0bf,0xffdbe2],lilac:[0xa98be0,0xe6dcff],mint:[0x7ed0c2,0xdcf8ea],honey:[0xeeb35e,0xffecc0],sky:[0x86b2e8,0xdcedff]} as const
export type Hue=keyof typeof hues
type Dice=ReturnType<typeof rng>
/** One of them. A.x is how deep in it, A.y how far from an edge of its face, patchUV.y how far up. */
export function prism(d:Draft,w:Dice,foot:V,dir:V,long:number,r:number,hue:Hue){
   const x=new V().crossVectors(dir,Math.abs(dir.y)>.9?xAxis:up).normalize(),z=new V().crossVectors(dir,x),turn=w(0,TAU),p=new V(),q=new V(),m=new V()
   const [deep,pale]=hues[hue].map(c=>new T.Color(c).multiplyScalar(w(.88,1.08))),wide=Array.from({length:6},()=>w(.80,1.14)),neck=Array.from({length:6},()=>long*w(.62,.84))
   const tip=foot.clone().addScaledVector(dir,long).addScaledVector(x,r*w(-.35,.35)).addScaledVector(z,r*w(-.35,.35)),c=new T.Color(),seed=w()
   const on=(k:number,f:number,out:V)=>{const g=turn+k/6*TAU,s=r*wide[k%6]*mix(1,.88,f);return out.copy(foot).addScaledVector(dir,f>0?neck[k%6]*f:-.12*r).addScaledVector(x,Math.cos(g)*s).addScaledVector(z,Math.sin(g)*s)}
   // A narrow worn face runs along each edge: light catches it, and no edge is as sharp as a knife.
   const point=(at:V,edge:number,h:number)=>d.point(at,c.copy(deep).lerp(pale,Math.min(1,h*h*.8+.2*(1-edge))),seed,h,mix(.35,1,Math.min(1,h*2.4)),edge,seed)
   const cut=.13
   for(let k=0;k<6;k++){
      const first=d.count
      for(const f of [0,.5,1])for(const s of [cut,.5,1-cut]){on(k,f,p);on(k+1,f,q);point(m.lerpVectors(p,q,s),s===.5?1:0,f*.78)}
      d.join(first,2,2)
      const e=d.count
      for(const f of [0,.5,1])for(const s of [1-cut,1+cut]){const b=s>1;on(b?k+1:k,f,p);on(b?k+2:k+1,f,q);point(m.lerpVectors(p,q,b?s-1:s),0,f*.78)}
      d.join(e,1,2)
      // The point: a wide face and a narrow one again.
      const t=d.count;for(const s of [cut,.5,1-cut]){on(k,1,p);on(k+1,1,q);point(m.lerpVectors(p,q,s),s===.5?1:0,.78)}
      on(k,1,p);on(k+1,1,q);m.lerpVectors(p,q,cut).lerp(tip,.95);point(m,0,1);on(k,1,p);on(k+1,1,q);m.lerpVectors(p,q,1-cut).lerp(tip,.95);point(m,0,1)
      d.triangle(t,t+1,t+3);d.triangle(t+1,t+4,t+3);d.triangle(t+1,t+2,t+4)
      const o=d.count;on(k,1,p);on(k+1,1,q);point(m.lerpVectors(p,q,1-cut),0,.78);on(k+1,1,p);on(k+2,1,q);point(m.lerpVectors(p,q,cut),0,.78);on(k,1,p);on(k+1,1,q);point(m.lerpVectors(p,q,1-cut).lerp(tip,.95),0,1);on(k+1,1,p);on(k+2,1,q);point(m.lerpVectors(p,q,cut).lerp(tip,.95),0,1)
      d.quad(o,o+1,o+3,o+2)
   }
   const cap=d.count;for(let k=0;k<6;k++)for(const s of [cut,1-cut]){on(k,1,p);on(k+1,1,q);point(m.lerpVectors(p,q,s).lerp(tip,.95),0,1)}
   const top=point(tip,0,1);for(let k=0;k<12;k++)d.triangle(cap+k,cap+(k+1)%12,top)
}
/** A bunch, the tallest in the middle, the others leaning out of it. */
export function bunch(d:Draft,w:Dice,foot:V,dir:V,size:number,hue:Hue|readonly Hue[],many=7){
   const x=new V().crossVectors(dir,Math.abs(dir.y)>.9?xAxis:up).normalize(),z=new V().crossVectors(dir,x)
   for(let i=0;i<many;i++){
      const f=i/many,g=i*2.4+w(-.4,.4),o=Math.sqrt(f)*size*.40,lean=mix(.04,1.0,f)*w(.8,1.2),q=foot.clone().addScaledVector(x,Math.cos(g)*o).addScaledVector(z,Math.sin(g)*o)
      const way=dir.clone().addScaledVector(x,Math.cos(g)*lean).addScaledVector(z,Math.sin(g)*lean).normalize()
      prism(d,w,q,way,size*mix(1.1,.36,f)*w(.8,1.2),size*mix(.165,.085,f)*w(.9,1.15),typeof hue==='string'?hue:hue[i%hue.length])
   }
}
export const crystalPaint=/*glsl*/`
   vec3 v_=normalize(cameraPosition-P);
   vec4 g_=texture(randomField,P.xz*.37+P.y*.29),h_=texture(randomField,(abs(n.y)>.7?P.xz*.40+v_.xz*.14:P.xy*1.1+v_.xy*.33)+C.rg);
   float edge_=1.-smoothstep(.0,.55,A.y),glance=pow(1.-abs(dot(n,v_)),1.6),cloud_=smoothstep(.32,.70,h_.r*.6+g_.g*.4),up_=patchUV.y;
   // From near one sees layers in it, across its length.
   float layer_=smoothstep(.10,.0,abs(fract(up_*5.+g_.r*1.3+patchUV.x*7.)-.5)-.40)*near(P,3.,12.);
   base=C*(.60+.26*g_.r+.22*edge_-.16*layer_)*mix(.62,1.,A.x);
   float d_=distance(P,lure.xyz),call=lure.w*smoothstep(7.5,.5,d_)*(.75+.25*sin(t*2.1+A.z*9.));
   float ring_=chime.w*exp(-pow((distance(P,chime.xyz)-chimeFar)*.34,2.));
   add=C*(.10+.34*cloud_+.24*glance+.14*edge_)*mix(.35,1.,A.x)*mix(1.6,1.,day);
   add+=C*(.20+.9*cloud_)*(call*.55+ring_*.9);
   thin=.55;rim=.30;rough=.9;ao=mix(.55,1.,A.x);calm=.8;
`
export const answer=()=>({lure:{value:new T.Vector4(0,-99,0,0)},chime:{value:new T.Vector4()},chimeFar:{value:0}})
export const crystalOf=(u:Fields,to:ReturnType<typeof answer>)=>{const m=material(u,crystalPaint,to,T.FrontSide);m.fragmentShader='uniform vec4 lure,chime;uniform float chimeFar;\n'+m.fragmentShader;return m}
