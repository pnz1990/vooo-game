import * as T from 'three'
import {Draft} from '../art/mesh'
import {ring,sweep} from '../art/sweep'
import {roundness} from '../art/round'
import {TAU,V,clamp,fbm,mix,noise,rng,smooth} from '../math'
import {material} from '../render/surface'
import type {Fields} from '../render/field'

// Spun sugar. A heap of it is a handful of soft balls that have run into each other, with threads that stand off at the
// edge. It lets light through, is darkest where two balls meet, and never shines.
export interface Ball{x:number;y:number;z:number;r:number}
type Ink=readonly [deep:number,pale:number]
export const flavours={rose:[0xd98bb4,0xffdfe6],lilac:[0xa58bd0,0xeee2fb],mint:[0x86c4b6,0xe4f8ec],cream:[0xe3bfa4,0xfff3e2],grey:[0x7d8496,0xc3cad6]} as const
/** One skin round all of the balls: out from the middle of each to where the outermost one ends. */
export function heap(d:Draft,balls:readonly Ball[],[deep,pale]:Ink,{seed=1,rough=1,flat=-Infinity,from=3}={}){
   const a=new T.Color(deep),b=new T.Color(pale),c=new T.Color(),dir=new V(),p=new V()
   const field=(x:number,y:number,z:number,not:Ball)=>{let most=-9;for(const o of balls)if(o!==not)most=Math.max(most,1-Math.hypot(x-o.x,y-o.y,z-o.z)/o.r);return most}
   let low=Infinity,high=-Infinity;for(const o of balls){low=Math.min(low,o.y-o.r);high=Math.max(high,o.y+o.r)}
   for(const o of balls){
      const segments=Math.max(18,Math.min(40,roundness(o.r,22,from))),steps=Math.ceil(segments*.55),first=d.count
      for(let j=0;j<=steps;j++)for(let i=0;i<=segments;i++){
         const v=Math.PI*j/steps,u=TAU*(i%segments)/segments;dir.set(Math.sin(v)*Math.cos(u),-Math.cos(v),Math.sin(v)*Math.sin(u))
         const X=o.x+dir.x*o.r,Y=o.y+dir.y*o.r,Z=o.z+dir.z*o.r,lump=fbm(X*1.5/o.r+seed*7+dir.y,Z*1.5/o.r+Y*1.1/o.r,3)-.5,tuft=noise(X*5/o.r+seed,Z*5/o.r+Y*4/o.r)-.5
         const out=o.r*(1+rough*(.24*lump+.15*tuft));p.set(o.x+dir.x*out,Math.max(flat,o.y+dir.y*out),o.z+dir.z*out)
         const near=field(p.x,p.y,p.z,o),nook=smooth(-.16,.10,near),h=clamp((p.y-low)/(high-low))
         c.copy(a).lerp(b,clamp(.22+.55*h+.50*lump+.45*tuft-.26*nook))
         d.point(p,c,i/segments*6,h,mix(1,.60,nook)*mix(.70,1,smooth(0,.35,h)),h,seed*.37%1)
      }
      d.join(first,segments,steps,true)
   }
}
export const flossPaint=/*glsl*/`
   vec3 v_=normalize(cameraPosition-P);float glance=1.-abs(dot(n,v_));
   vec4 g_=texture(randomField,P.xz*.31+P.y*.23),h_=texture(randomField,vec2(P.x+P.z*.4,P.y*1.7)*1.35+g_.rg*.35);
   // Nobody can say where a ball of it ends: towards the edge only single threads are left.
   if(glance+.42*(h_.b-.5)+.20*(g_.b-.5)>.66+.34*sift(gl_FragCoord.xy))discard;
   // Threads, wound round and round.
   float wind_=texture(randomField,vec2(patchUV.x*.31+g_.r*.3,P.y*2.1+g_.g*.6)).g,close_=near(P,3.,13.);
   base=C*mix(1.,.72+.36*h_.r+.30*g_.g+.26*(wind_-.5)*close_,detail);
   base=mix(base,base*vec3(1.12,1.05,1.06)+.02,smoothstep(.55,.95,glance));
   n=normalize(n+vec3(h_.g-.5,wind_-.5,h_.b-.5)*.42*detail);
   ao=A.x;thin=.85;rough=1.;rim=.45;calm=1.;
   add=C*.10*glance*day;
`
export const flossOf=(u:Fields,more='',extra:Fields={})=>material(u,flossPaint+more,extra,T.FrontSide)
/** Barley sugar: a stick with a stripe wound round it. patchUV: once round, and metres along. */
export const barleyPaint=/*glsl*/`
   vec4 g_=texture(randomField,P.xz*.9+P.y*.35);
   float turn_=fract(patchUV.x+patchUV.y*TWIST),band_=smoothstep(.0,.035,turn_)*smoothstep(.50,.465,turn_);
   base=mix(dye(vec3(.965,.90,.86)),C,band_)*(.80+.34*g_.r);ao=A.x;rough=.9;rim=.25;thin=.12;calm=.7;
`
export const barleyOf=(u:Fields,twist=.55)=>{const m=material(u,barleyPaint,{},T.FrontSide);m.defines={...m.defines,TWIST:twist.toFixed(3)};return m}
export function stick(d:Draft,path:readonly V[],radii:readonly number[],ink:number,sides=18){
   sweep(d,path.map((p,i)=>ring(p,radii[i])),new T.Color(ink),{sides,divisions:10})
}
/** A tree of it, on a stick that has grown a little crooked. */
export function flossTree(seed:number,{tall=5.2,wide=2,ink='rose',bark=0xd0668c}:{tall?:number;wide?:number;ink?:keyof typeof flavours;bark?:number}={}){
   const w=rng(seed*971+5),wood=new Draft(),crown=new Draft(),lean=w(-.5,.5),side=w(-.4,.4),at=(f:number)=>new V(lean*f*f+side*Math.sin(f*3)*.3,tall*.70*f,side*f*f)
   stick(wood,[at(-.04),at(.12),at(.4),at(.7),at(1.1)],[.24,.185,.155,.135,.10].map(r=>r*wide/2),bark)
   const top=at(1),balls:Ball[]=[{x:top.x,y:top.y+wide*.42,z:top.z,r:wide*.66}]
   for(let i=0;i<7;i++){const a=i*2.4+w(-.3,.3),o=wide*w(.46,.64),h=wide*w(.0,.75);balls.push({x:top.x+Math.cos(a)*o,y:top.y+h,z:top.z+Math.sin(a)*o,r:wide*w(.32,.48)})}
   heap(crown,balls,flavours[ink],{seed})
   return {wood:wood.geometry(),crown:crown.geometry()}
}
/** A low cushion, as others have bushes. */
export function cushion(seed:number,ink:keyof typeof flavours='rose'){
   const w=rng(seed*577+1),d=new Draft(),balls:Ball[]=[{x:0,y:.22,z:0,r:.52}]
   for(let i=0;i<4;i++){const a=i*1.7+w(-.4,.4),o=w(.36,.56);balls.push({x:Math.cos(a)*o,y:w(.06,.22),z:Math.sin(a)*o,r:w(.24,.40)})}
   heap(d,balls,flavours[ink],{seed});return d.geometry()
}
/** Threads that hang down in a bow from one point to another, as they do under a ceiling. */
export function garland(d:Draft,a:V,b:V,sag:number,r:number,ink:Ink,w:ReturnType<typeof rng>){
   const [deep,pale]=ink.map(c=>new T.Color(c)),n=Math.max(8,Math.ceil(a.distanceTo(b)*1.1)),path=Array.from({length:n+1},(_,i)=>{const f=i/n;return ring(new V().lerpVectors(a,b,f).add(new V(0,-sag*4*f*(1-f),0)),r*(1+.5*(noise(i*.9,sag*7)-.5)+.5*Math.pow(Math.abs(2*f-1),3)))})
   const c=deep.clone().lerp(pale,w(.35,.8)),first=d.count;sweep(d,path,c,{sides:9,divisions:n*2});for(let k=first;k<d.count;k++){const l=w(.92,1.08);d.c[3*k]*=l;d.c[3*k+1]*=l;d.c[3*k+2]*=l}
   for(let i=2;i<n-1;i++)if(w()<.30){const q=new V().lerpVectors(a,b,i/n).add(new V(0,-sag*4*i/n*(1-i/n),0)),l=w(.5,2.4);sweep(d,[ring(q,r*.8),ring(q.clone().add(new V(w(-.1,.1),-l*.6,w(-.1,.1))),r*.5),ring(q.clone().add(new V(w(-.2,.2),-l,w(-.2,.2))),r*.12)],c,{sides:7,divisions:8})}
}
