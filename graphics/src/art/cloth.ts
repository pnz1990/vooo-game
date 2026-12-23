import * as T from 'three'
import {V,mix} from '../math'
import {Draft} from './mesh'
import {material} from '../render/surface'
import {sheer} from '../render/shy'
import type {Fields} from '../render/field'

// Awnings, washing, flags and sails, for every island that has a wind. The
// mask says how open a place is, how loose the cloth hangs there, and which
// piece it is, so that no two of them flutter alike.
export const clothPaint=/*glsl*/`
   vec4 weave=texture(randomField,P.xy*.41+P.z*.37),worn=texture(randomField,P.xz*.13+P.y*.17);
   vec3 stroke=brush(vec2(P.x+P.z,P.y)*.31)*detail;
   base=C*(.80+.26*weave.g+.34*stroke.x+.10*worn.r);
   base=mix(base,base*vec3(.86,.78,.66),smoothstep(.52,.68,worn.b)*.6);
   thin=.62;rough=.97;rim=.22;ao=A.x;
`
export function clothOf(u:Fields,first=sheer){
   const m=material(u,first+clothPaint)
   m.vertexShader=m.vertexShader.replace('P=(modelMatrix',/*glsl*/`{
      float w_=mask.z*6.3,q_=dot(position,vec3(.9,.6,.8));
      transformed+=vec3(sin(t*1.7+q_*1.3+w_),.35*sin(t*2.3+q_*1.9+w_),cos(t*1.4+q_*1.1+w_*2.))*mask.y*(.055+.10*wind);
   }
   P=(modelMatrix`)
   return m
}
/** A sheet from a rule: u and v run from 0 to 1. `loose` is 0 where it is held. */
export function sheet(d:Draft,at:(u:number,v:number)=>V,dye:(u:number,v:number)=>T.Color,loose:(u:number,v:number)=>number,{across=8,down=8,piece=0,shade=(_u:number,_v:number):number=>1}={}){
   const k=d.count
   for(let j=0;j<=down;j++)for(let i=0;i<=across;i++){const u=i/across,v=j/down;d.point(at(u,v),dye(u,v),u,v,shade(u,v),loose(u,v),piece)}
   d.join(k,across,down)
}
/** Washing on a line between two points, each piece as wide and long as it says. */
export function washing(d:Draft,from:V,to:V,sag:number,pieces:readonly {at:number;wide:number;long:number;ink:T.Color;kind?:'shirt'|'cloth'|'sock'}[]){
   const line=(f:number)=>{const p=from.clone().lerp(to,f);p.y-=4*sag*f*(1-f);return p},dir=new V().subVectors(to,from),long=dir.length();dir.setY(0).normalize()
   pieces.forEach((o,i)=>{
      const half=o.wide/2/long,out=new V(-dir.z,0,dir.x)
      sheet(d,(u,v)=>{
         const p=line(o.at+(u*2-1)*half),shirt=o.kind==='shirt',narrow=shirt?(v<.34?1:.62):o.kind==='sock'?1:1-.06*Math.sin(v*3)
         p.addScaledVector(dir,(u-.5)*o.wide*(narrow-1)).addScaledVector(out,.10*Math.sin(u*7+i)*v)
         p.y-=v*o.long*(shirt&&Math.abs(u-.5)>.31?.36:1)*(1+.05*Math.sin(u*9+i*2))
         return p
      },()=>o.ink,(_,v)=>v*1.6,{across:8,down:7,piece:i*.37%1,shade:(_,v)=>mix(.82,1,Math.min(1,v*4))})
   })
   return line
}
/** A string of little flags. */
export function pennants(d:Draft,from:V,to:V,sag:number,many:number,inks:readonly T.Color[],size=.34){
   const line=(f:number)=>{const p=from.clone().lerp(to,f);p.y-=4*sag*f*(1-f);return p}
   for(let i=0;i<many;i++){
      const f=(i+.5)/many,w=size*.5/from.distanceTo(to),a=line(f-w),b=line(f+w),c=line(f);c.y-=size*1.25
      const k=d.count,e=inks[i%inks.length]
      d.point(a,e,0,0,1,0,i*.29%1);d.point(b,e,1,0,1,0,i*.29%1);d.point(b.clone().lerp(c,.55),e,.8,.5,1,.8,i*.29%1);d.point(c,e,.5,1,1,1.5,i*.29%1);d.point(a.clone().lerp(c,.55),e,.2,.5,1,.8,i*.29%1)
      d.triangle(k,k+1,k+2);d.triangle(k,k+2,k+4);d.triangle(k+4,k+2,k+3)
   }
   return line
}
