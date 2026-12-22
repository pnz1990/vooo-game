import * as T from 'three'
import {Draft} from './mesh'
import {V,TAU,mix,up,xAxis,clamp} from '../math'

export type Turn={point:V;radius:number;height?:number}
export const ring=(point:V,radius:number,height=radius):Turn=>({point,radius,height})

export type Flute=(angle:number,t:number,tip:V)=>number
export interface SweepOptions{
 sides?:number; divisions?:number; initial?:V; close?:boolean; ribs?:Flute
 cavity?:number; bend?:number; offset?:number; length?:number
 // Its back stays up however it winds. Otherwise a bend would roll it over.
 level?:boolean
}

export function sweep(b:Draft,nodes:Turn[],tint:T.Color,options:SweepOptions={}){
 const {sides=8,divisions=nodes.length-1,close=true,ribs,cavity=.76,bend=0,offset=0}=options
 const path=nodes.map(q=>q.point)
 const curve=nodes.length>2?new T.CatmullRomCurve3(path,false,'centripetal'):new T.LineCurve3(path[0],path[1])
 const base=b.count
 const axis=curve.getTangent(0)
 let normal=(options.initial??(Math.abs(axis.y)>.9?xAxis:up)).clone()
 const last=axis.clone(),point=new V(),side=new V(),delta=new T.Quaternion()
 const renorm=()=>{
   normal.addScaledVector(axis,-normal.dot(axis)).normalize()
   if(normal.lengthSq()<.5)normal.crossVectors(axis,new V(.49,.479,-.642)).normalize()
   side.crossVectors(axis,normal).normalize()
 }
 renorm()
 let length=0
 for(let j=0;j<=divisions;j++){
   const v=j/divisions,t=v*(nodes.length-1),prev=Math.min(nodes.length-2,Math.floor(t))
   const a=nodes[prev],d=nodes[prev+1]
   const w=mix(a.radius,d.radius,t-prev)
   const h=mix(a.height??a.radius,d.height??d.radius,t-prev)
   const center=curve.getPoint(v)
   if(j>0){
      curve.getTangent(v,axis)
      if(options.level)normal.copy(up)
      else normal.applyQuaternion(delta.setFromUnitVectors(last,axis))
      last.copy(axis)
      renorm()
      length+=center.distanceTo(curve.getPoint((j-1)/divisions))
   }
   for(let k=0;k<=sides;k++){
     const u=k/sides,angle=u*TAU
     const q=ribs?ribs(angle,v,center):1.
     point.copy(center).addScaledVector(normal,w*q*Math.cos(angle)).addScaledVector(side,h*q*Math.sin(angle))
     b.point(point,tint,u,length*(options.length??1),clamp(cavity+.26*v),bend*v,offset)
   }
 }
 b.join(base,sides,divisions)
 const end=base+(sides+1)*divisions
 if(close)for(let i=1;i<sides-1;i++){
    b.triangle(base,base+i+1,base+i)
    b.triangle(end,end+i,end+i+1)
 }
 return base
}

export const timber=/*glsl*/`
   vec2 grain=vec2(patchUV.x,patchUV.y*.034);
   vec4 dust=texture(randomField,P.xy*.64+P.z*.25);
   vec4 coarse=texture(randomField,grain*.56+A.z);
   vec4 bark=texture(randomField,grain*2.4+.13*coarse.bg+A.z+P.xz*.0011);
   vec4 skin=texture(randomField,grain*vec2(5.8,2.7)+bark.gb*.075);
   float furrow=1.-smoothstep(.0,.212,abs(coarse.b-.44)+abs(bark.r-.46)*.39);
   float pocket=1.-smoothstep(.039,.172,abs(bark.b-.5)+abs(skin.r-.59)*.21);
   float dusty=smoothstep(.53,.63,dust.g*.46+skin.g*.32+bark.g*.37);
   float barkShade=.62+.52*coarse.g+.45*bark.g-furrow*.461-pocket*.381;
   base*=mix(1.,barkShade+max(.0,dusty)*.21,detail);
   base+=vec3(.058,.045,.034)*dusty*skin.g*mix(.16,.89,A.x)*detail;
   float moss=smoothstep(.48,.76,n.y*.24+coarse.g*.34+dust.g*.29+bark.r*.27);
   base=mix(base,dye(vec3(.281,.325,.063)),moss*detail);
   n=normalize(n+(bark.grb-.5)*.42*detail+(skin.bgr-.5)*.196*detail);
   rim=.17;rough=.906;
`
