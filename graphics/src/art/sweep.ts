import * as T from 'three'
import {Draft} from './mesh'
import {roundness,slack} from './round'
import {V,TAU,up,xAxis,clamp} from '../math'

export type Turn={point:V;radius:number;height?:number}
export const ring=(point:V,radius:number,height=radius):Turn=>({point,radius,height})

export type Flute=(angle:number,t:number,tip:V)=>number
export interface SweepOptions{
 sides?:number; divisions?:number; initial?:V; close?:boolean; ribs?:Flute
 cavity?:number; bend?:number; offset?:number; length?:number
 // Its back stays up however it winds. Otherwise a bend would roll it over.
 level?:boolean
 // How near one ever gets to it, in metres (3). What is far away needs no more corners than it was given.
 from?:number
}

// How fast the thickness grows at every node: never beyond what is given on either side of it.
const swell=(w:number[])=>w.map((_,i)=>{const a=w[i]-w[i-1],b=w[i+1]-w[i];return i===0?b:i===w.length-1?a:a*b<=0?0:2*a*b/(a+b)})
const between=(a:number,b:number,ma:number,mb:number,t:number)=>{const u=1-t;return a*u*u*(1+2*t)+b*t*t*(3-2*t)+ma*u*u*t-mb*u*t*t}

/** Returns how it was built, for it may have become rounder than asked for: the first point after its cut end, and
 * the sides and steps that follow. */
export function sweep(b:Draft,nodes:Turn[],tint:T.Color,options:SweepOptions={}){
 const {close=true,ribs,cavity=.76,bend=0,offset=0,from}=options
 const path=nodes.map(q=>q.point)
 const curve=nodes.length>2?new T.CatmullRomCurve3(path,false,'centripetal'):new T.LineCurve3(path[0],path[1])
 const wide=nodes.map(q=>q.radius),high=nodes.map(q=>q.height??q.radius),dw=swell(wide),dh=swell(high)
 const sides=roundness(Math.max(...wide,...high),options.sides??8,from)
 let divisions=options.divisions??nodes.length-1
 // Where it bends or swells, as many steps as it takes to look bent and not broken. That shows less than the outline.
 if((options.sides??8)>=6&&divisions>1&&nodes.length>2){
   const a=curve.getTangent(0),c=new V(),p=curve.getPoint(0),q=new V(),step=Math.min(1,(nodes.length-1)/divisions);let off=0
   for(let j=1;j<=divisions;j++){
      curve.getPoint(j/divisions,q);curve.getTangent(j/divisions,c)
      off=Math.max(off,p.distanceTo(q)*a.angleTo(c)/8);p.copy(q);a.copy(c)
   }
   // A collar is meant to have an edge: what changes within a finger's breadth does not count.
   for(let i=1;i<nodes.length-1;i++)if(Math.min(path[i].distanceTo(path[i-1]),path[i].distanceTo(path[i+1]))>.05)
      off=Math.max(off,Math.abs(wide[i+1]-2*wide[i]+wide[i-1])*step*step/8)
   divisions*=Math.min(2,Math.max(1,Math.ceil(Math.sqrt(off/(slack(from??3)*2.5)))))
 }
 let base=0,top=0,rows=0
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
   const w=between(a.radius,d.radius,dw[prev],dw[prev+1],t-prev)
   const h=between(a.height??a.radius,d.height??d.radius,dh[prev],dh[prev+1],t-prev)
   const center=curve.getPoint(v)
   if(j>0){
      curve.getTangent(v,axis)
      if(options.level)normal.copy(up)
      else normal.applyQuaternion(delta.setFromUnitVectors(last,axis))
      last.copy(axis)
      renorm()
      length+=center.distanceTo(curve.getPoint((j-1)/divisions))
   }
   // A cut end is flat and has an edge that is a bit worn. What is thinner than an arm just ends.
   const edge=Math.min(w,h)>.05&&close&&sides>5?Math.min(.035,Math.min(w,h)*.24):0
   const row=(out:number,wide:number,high_:number)=>{
      for(let k=0;k<=sides;k++){
        const u=k/sides,angle=u*TAU
        const q=ribs?ribs(angle,v,center):1.
        point.copy(center).addScaledVector(axis,out).addScaledVector(normal,wide*q*Math.cos(angle)).addScaledVector(side,high_*q*Math.sin(angle))
        b.point(point,tint,u,(length+out)*(options.length??1),clamp(cavity+.26*v),bend*v+b.piece,offset)
      }
   }
   // Cut through, wood shows its rings: as fine as its grain, and none of them quite round.
   const cut=(out:number,f:number)=>{
      for(let k=0;k<=sides;k++){
        const angle=k/sides*TAU,q=(ribs?ribs(angle,v,center):1.)*f
        point.copy(center).addScaledVector(axis,out).addScaledVector(normal,(w-edge)*q*Math.cos(angle)).addScaledVector(side,(h-edge)*q*Math.sin(angle))
        b.point(point,tint,.37+f*(.24+.018*Math.sin(angle*2+1)+.012*Math.sin(angle*3+.4)),(length+out)*(options.length??1),clamp(cavity+.26*v),bend*v+b.piece,offset)
      }
   }
   if(j===0){
      if(edge){cut(-edge,0);cut(-edge,1);b.join(b.count-2*(sides+1),sides,1);rows=2;row(-edge,w-edge,h-edge);row(-edge*.7,w-edge*.29,h-edge*.29)}
      base=b.count;top=base-rows*(sides+1)
   }
   row(0,w,h)
   if(j===divisions){
      if(edge){row(edge*.7,w-edge*.29,h-edge*.29);row(edge,w-edge,h-edge);rows+=2}
      b.join(top,sides,divisions+rows)
      if(edge){cut(edge,1);cut(edge,0);b.join(b.count-2*(sides+1),sides,1)}
      else if(close)for(let i=1;i<sides-1;i++){const end=b.count-sides-1;b.triangle(end,end+i,end+i+1)}
      if(close&&top===base)for(let i=1;i<sides-1;i++)b.triangle(base,base+i+1,base+i)
   }
 }
 return {base,sides,divisions}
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
   // From near: fibres no thicker than a finger, along the wood. How far it is once round nobody tells the paint, so it
   // measures that, and goes over from one doubling to the next.
   float close_=smoothstep(6.5,2.,distance(P,cameraPosition))*detail;
   vec2 ux_=dFdx(patchUV),uy_=dFdy(patchUV);vec3 px_=dFdx(P),py_=dFdy(P);vec4 fibre=vec4(.5);
   if(close_>.004){
      float girth_=log2(clamp(length(px_*uy_.y-py_*ux_.y)/max(abs(ux_.x*uy_.y-uy_.x*ux_.y),1e-9),.25,16.));
      vec2 fast_=vec2(exp2(floor(girth_)),.21)*1.9,twice_=vec2(2.,1.),fine_=patchUV*fast_+.09*(bark.gb-.5)+.07*(skin.rg-.5)+A.z;
      ux_*=fast_;uy_*=fast_;
      fibre=mix(textureGrad(randomField,fine_,ux_,uy_),textureGrad(randomField,fine_*twice_,ux_*twice_,uy_*twice_),fract(girth_));
      base*=1.+close_*(.55*(fibre.g-.5)-.36*smoothstep(.45,.27,fibre.r+.16*(skin.g-.5)));
   }
   base+=vec3(.058,.045,.034)*dusty*skin.g*mix(.16,.89,A.x)*detail;
   float moss=smoothstep(.48,.76,n.y*.24+coarse.g*.34+dust.g*.29+bark.r*.27);
   base=mix(base,dye(vec3(.281,.325,.063)),moss*detail);
   // The furrows are cut into it, and take the light.
   n=normalize(mix(n,emboss(n,P,(.030*(1.-furrow)+.018*(1.-pocket)+.012*skin.g)*near(P,8.,24.)*detail),1.-moss));
   n=normalize(n+(bark.grb-.5)*.42*detail+(skin.bgr-.5)*.196*detail+(fibre.brg-.5)*.17*close_);
   rim=.17;rough=.906;
`
