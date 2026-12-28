import * as T from 'three'
import {V,TAU,clamp,rng} from '../math'
import {Draft} from '../art/mesh'
import {fracture} from '../art/rock'
import {material} from './surface'
import {flowstone} from './flowstone'
import type {Fields} from './field'

type Dice=ReturnType<typeof rng>
// Columns of basalt for anywhere (`shaft`), their paint, and the honeycomb of a vault they broke off from (`soffit`).
// One paint for every cooled column. A face is flat, so its normal comes
// from the triangle. patchUV counts faces round the shaft and metres up
// it, A.y is the seed of the shaft and A.z marks what hangs from a roof.
export const basalt=(u:Fields,close=true)=>{
   const m=material(u,`
   #ifdef CLOSE
   float close_=distance(P,cameraPosition);
   if(smoothstep(.12,.36,close_)<sift(gl_FragCoord.xy))discard;
   #endif
   vec3 facet=normalize(cross(dFdx(P),dFdy(P)));
   if(dot(facet,cameraPosition-P)<0.)facet=-facet;
   #ifdef ASH
   vec4 plan=forge(P);
   float cave=sheltered(P,plan);
   #else
   const float cave=0.;
   #endif
   float cap=smoothstep(.62,.86,facet.y);
   // Marks lie across a shaft, course on course: along it they would be the grain of a plank.
   vec4 grain=texture(randomField,vec2(patchUV.x*.09+A.y*7.,patchUV.y*.27));
   vec4 fine=texture(randomField,mix(vec2(patchUV.x*.30+A.y*3.,patchUV.y*1.30),P.xz*.7,cap));
   vec3 stroke=(texture(daubs,mix(vec2(patchUV.x*.13+A.y,patchUV.y*.58),P.xz*.47,cap)).rgb-.425)*detail;
   float course=patchUV.y*mix(.38,.8,fract(A.y*7.13))+A.y*31.+.075*(grain.g-.5)+.05*step(.5,fract(patchUV.x*.5));
   float band=fract(course),mark=fract(sin(floor(course)*12.9+A.y*78.2)*437.5),off=min(band,1.-band);
   // A course breaks off here and there, or the notches would be lines ruled round every shaft.
   float notch=smoothstep(.34,.56,grain.b+.45*(mark-.5))*(1.-cap)*(1.-A.z);
   float joint=(1.-smoothstep(.0,.030,off))*notch,lip_=smoothstep(.022,.045,off)*smoothstep(.13,.05,off)*notch;
   float edge=abs(fract(patchUV.x)-.5)*2.;
   float arris=smoothstep(.70,1.02,edge+.12*(fine.g-.5))*(1.-cap);
   // No two shafts are of one stone, nor two faces of one shaft: slate, iron, plum.
   float own=fract(A.y*17.31),turned=fract(sin(floor(patchUV.x)*37.7+A.y*91.3)*43.7);
   base=C*(.74+.56*grain.r+.42*(mark-.5)*notch+.3*(fine.r-.5)+.72*stroke.x)*(.88+.26*turned*(1.-cap));
   base*=mix(vec3(.80,.95,1.20),vec3(1.08,.95,1.02),smoothstep(.15,.85,own+.35*(grain.g-.5)));
   base=mix(base,base*vec3(1.30,.86,.72),.22*smoothstep(.5,.64,.5*fract(A.y*3.7)+grain.b*.5));
   base*=mix(vec3(1.),vec3(.50,.43,.52),joint);
   base+=(vec3(.062,.047,.040)*arris*(.25+1.2*fine.b)+vec3(.040,.031,.027)*lip_*fine.g);
   float dust=cap*smoothstep(.32,.62,grain.r*.4+fine.g*.35+.25)*(1.-.75*cave);
   base=mix(base,dye(mix(vec3(.46,.36,.32),vec3(.80,.63,.48),sat(fine.r+.6*stroke.y))),dust*.72);
   base*=mix(vec3(1.),vec3(.86,.91,1.08),cave);
   #ifdef ASH
   // Fire at its foot shines up it and out of its joints.
   float low=max(0.,P.y-plan.g*50.);
   float warm=plan.r*(1.-cap);
   add=vec3(2.5,.46,.04)*warm*exp(-low*3.1)*(.5+.6*grain.b)*step(-.3,P.y-plan.g*50.);
   add+=vec3(2.9,.62,.06)*joint*warm*exp(-low*.42)*step(.52,mark)*(.7+.3*sin(t*1.3+A.y*40.));
   #endif
   // Weather has taken the edges off: there the face turns over to the next one.
   float round_=smoothstep(.66,1.,edge)*(1.-cap);
   n=normalize(mix(n,facet,.92-.62*round_)+(fine.gbr-.5)*.20*detail+vec3(stroke.x,stroke.z,stroke.y)*.16);
   // Where the shaft cooled in courses there is a notch, and the skin between is full of bubbles.
   float pit=grit(cap>.5?P.xz:vec2(patchUV.x*.42+A.y*7.,patchUV.y*1.5),near(P,3.,14.)*detail);
   base*=1.+.66*pit;
   n=emboss(n,P,((.026*smoothstep(.0,.045,off)*notch+.009*fine.r)*near(P,9.,30.)+.010*pit)*detail);
   ao=A.x*(1.-.4*joint)*mix(.82,1.,grain.r);
   rim=.2;rough=.9;`,{},T.FrontSide)
   if(close)m.defines={...m.defines,CLOSE:1}
   return m
}

// The underside of a vault is where the columns broke off: a honeycomb of
// ends, no two at the same height. Where it bends down into the walls the
// shafts show from the side.
export const soffit=(u:Fields)=>{
   u.plates??={value:fracture()}
   const m=material(u,`
   float close_=distance(P,cameraPosition);
   if(close_<.36&&smoothstep(.12,.36,close_)<sift(gl_FragCoord.xy))discard;
   vec4 wide=texture(randomField,P.xz*.041+P.y*.02);
   vec4 fine=texture(randomField,P.xz*.57+P.y*.31);
   float steep=1.-smoothstep(.5,.78,abs(n.y));
   vec2 crook=(fine.gb-.5)*.0045+(wide.gb-.5)*.011;
   vec4 comb=texture(plates,P.xz*.098+crook);
   float seam=(1.-smoothstep(.0,.13,comb.r+.05*(fine.g-.5)))*(1.-steep);
   float lip=smoothstep(.10,.17,comb.r)*(1.-smoothstep(.17,.34,comb.r))*(1.-steep);
   vec3 stroke=brush(P.xz*.27+P.y*.1)*detail;
   base=C*(.46+.8*comb.b+.34*(fine.r-.5)+.4*stroke.x)*mix(.78,1.12,wide.r);
   base*=mix(vec3(1.),vec3(.34,.29,.36),seam);
   // Down the walls the rock stands in great planes, as it does in the caves of the last island.
   vec3 tall_=vec3(0.),px_=dFdx(P),py_=dFdy(P);
   if(steep>.02){
      vec3 way_=facing(n,px_,py_);Faces wall_=facesOf(P,way_,px_,py_);
      vec4 warp_=lay(randomField,wall_,.055,vec2(0.),6.),grain_=lay(randomField,wall_,.43,vec2(0.));
      Flow c=flowOf(P,way_,px_,py_,warp_,grain_);
      vec3 rock=mix(C*vec3(.42,.44,.56),C*vec3(1.42,1.26,1.20),c.tone)*c.worn;
      rock=mix(rock,C*vec3(1.75,1.10,.78),c.vein);
      base=mix(base,rock,steep);tall_=c.tilt*steep;
   }
   base+=vec3(.036,.028,.03)*lip*(.4+fine.b);
   vec3 tilt=vec3(comb.b-.5,0.,comb.a-.5);
   n=normalize(n+tilt*.95*(1.-steep)+tall_+(fine.gbr-.5)*.16*detail);
   ao=A.x*mix(1.,.45,seam)*mix(mix(.62,1.,comb.a),1.,steep);
   rim=.12;rough=.94;`)
   m.fragmentShader=m.fragmentShader.replace('void main(){',flowstone+'void main(){')
   return m
}

// A shaft of six rough faces with a chipped, slightly tilted head.
export function shaft(b:Draft,at:V,r:number,foot:number,dice:Dice,tint:T.Color,ao=1,rough=1){
   const first=b.count,seed=dice(),turn=dice(0,TAU),tilt=dice(-.24,.24)*rough,lean=dice(0,TAU)
   const ring=Array.from({length:6},(_,i)=>[turn+(i+dice(-.16,.16))*TAU/6,r*dice(.86,1.13)] as const)
   const top=at.y,lip=Math.min(.075,r*.2)
   for(const [k,[y,s,v]] of [[foot,1.03,.6],[top-lip,1,1],[top,.9,1.22]].entries())for(let i=0;i<=6;i++){
      const [a,w]=ring[i%6],x=Math.sin(a)*w*s,z=Math.cos(a)*w*s
      const h=k?y+tilt*(x*Math.sin(lean)+z*Math.cos(lean)):y
      b.point(new V(at.x+x,h,at.z+z),tint.clone().multiplyScalar(v),i,h,k?ao:ao*clamp(.3+(top-foot)*.02,.3,.6),seed,0,new V(Math.sin(a),k===2?.5:0,Math.cos(a)))
   }
   b.join(first,6,2)
   const cap=b.count,up=new V(0,1,0)
   b.point(new V(at.x,top+.01,at.z),tint.clone().multiplyScalar(1.2),0,top,ao,seed,0,up)
   for(let i=0;i<6;i++){
      const p=3*(first+14+i)
      b.point(new V().fromArray(b.p,p),tint.clone().multiplyScalar(1.12),0,top,ao,seed,0,up)
   }
   for(let i=0;i<6;i++)b.triangle(cap,cap+1+i,cap+1+(i+1)%6)
}
