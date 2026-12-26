import {celPaint} from '../cast/paint'
import {emboss} from './emboss'
import type {Fields} from './field'

// Pebbled skin: big scales with small ones between them, each a little
// different, dark in the seams. `scales(q)` answers with how far it is to the
// next seam and with a number for the scale one is on.
export const scales=/*glsl*/`
vec2 scales(vec2 q){
   vec2 cell=floor(q),f=fract(q);float near=9.,second=9.,id=0.;
   for(int j=-1;j<2;j++)for(int i=-1;i<2;i++){vec2 g=vec2(float(i),float(j)),o=vec2(rand(cell+g+3.7),rand(cell+g+19.1))*.8+.1;float d=length(g+o-f);if(d<near){second=near;near=d;id=rand(cell+g+7.3);}else if(d<second)second=d;}
   return vec2(second-near,id);
}
`
// The same in space: for heads and paws, round on all sides, where any pattern that is wrapped about them would be
// drawn together somewhere.
export const scalesInSpace=/*glsl*/`
vec3 seedOf(vec3 c){c=fract(c*vec3(.1031,.1030,.0973));c+=dot(c,c.yxz+33.33);return fract((c.xxy+c.yxx)*c.zyx);}
vec2 scalesInSpace(vec3 q){
   vec3 cell=floor(q),f=q-cell;float near=9.,second=9.,id=0.;
   for(int k=-1;k<2;k++)for(int j=-1;j<2;j++)for(int i=-1;i<2;i++){vec3 g=vec3(float(i),float(j),float(k)),o=seedOf(cell+g);float tone=fract(o.x*57.3+o.y*31.7);o=g+o*.8+.1-f;float d=dot(o,o);if(d<near){second=near;near=d;id=tone;}else if(d<second)second=d;}
   return vec2(sqrt(second)-sqrt(near),id);
}
`
/** Skin of something big, in the colour of its points. The pattern lies in the
 * uv, in metres, so it goes with whatever moves; `solid` lays it in space
 * instead, in the measure of the mesh. Moss is left on its back. A.y says how
 * far one looks into a hole, a nostril or an ear: it is dark there, and bare. */
export function hide(u:Fields,{size=1.15,moss=.0,glow='',solid=false}:{size?:number;moss?:number;glow?:string;solid?:boolean}={}){
   // In space the paint is laid on from three sides, and each counts as much as the skin looks that way.
   const look=(by:string)=>solid?`(texture(randomField,vOwn.zy*${by})*w_.x+texture(randomField,vOwn.xz*${by})*w_.y+texture(randomField,vOwn.xy*${by})*w_.z)`:`texture(randomField,patchUV*${by})`
   const m=celPaint(u,/*glsl*/`
      ${solid?'vec3 w_=vTurn*vTurn;w_*=w_;w_/=w_.x+w_.y+w_.z;vec2 lies_=vOwn.xz+vOwn.y*vec2(.41,.77);':'vec2 lies_=patchUV;'}
      vec4 paint_=${look('.11+.3')},grit_=${look('.62')};
      vec3 tuft_=brush(lies_*vec2(.30,.21))*detail;
      vec2 s_=${solid?`scalesInSpace(vOwn*${size.toFixed(2)}+.35*(paint_.gbr-.5))`:`scales(patchUV*${size.toFixed(2)}+.35*(paint_.gb-.5))`};
      vec2 k_=scales(lies_*${(size*2.7).toFixed(2)}+7.);
      // Close by the seams get thinner, and one sees that every scale is made of small ones.
      float near_=near(P,14.,46.),close_=near(P,3.,11.),dome_=smoothstep(0.,.52,s_.x),small_=smoothstep(.0,.030,along(n,P,k_.x,${(size*1.4).toFixed(2)}));
      float seam_=mix(1.,smoothstep(${(.004/size).toFixed(4)},mix(${(.085/size).toFixed(3)},${(.050/size).toFixed(3)},close_),along(n,P,s_.x,${(size*.55).toFixed(2)})),.35+.65*near_)*mix(1.,mix(.88+.12*small_,.76+.24*small_,close_),near_);
      base*=(.80+.34*(s_.y-.5)+.16*close_*(k_.y-.5)+.42*paint_.r)*(.58+.42*seam_)*(.80+.30*dome_);
      // Every scale is a low dome, and the small ones between them stand out as well when one is near.
      vec3 flat_=n;n=emboss(n,P,(${(.105/size).toFixed(3)}*dome_+.016*close_*smoothstep(0.,.34,k_.x))*near_);
      base=mix(base,base*vec3(1.10,1.04,1.16)+.012,smoothstep(.55,.75,paint_.b));
      float up_=smoothstep(.35,.85,flat_.y+.5*(paint_.g-.5)+.10*(grit_.r-.5)+.4*tuft_.z);
      base=mix(base,dye(mix(vec3(.13,.25,.14),vec3(.58,.64,.22),sat(.44+.30*(grit_.g-.5)+1.3*(paint_.r-.5)+1.05*tuft_.x+.35*tuft_.y))),up_*${moss.toFixed(2)}*(1.-smoothstep(.0,.25,A.y))*smoothstep(.40,.60,paint_.r+.12*grit_.b+.30*tuft_.x+.12));
      n=normalize(n+(1.-seam_)*.35*(grit_.brg-.5)+(paint_.gbr-.5)*.12);
      float hole_=smoothstep(.08,.95,A.y+.05*(grit_.g-.5));base*=1.-.90*hole_;
      ao=A.x*mix(.84,1.,seam_)*(1.-.5*hole_);wrap=.14;rim=.24*(1.-hole_);spice=.2;broad=.24;${glow}`,{},solid?'vOwn=position;vTurn=normal;':'')
   m.fragmentShader=m.fragmentShader.replace('void main(){',emboss+scales+(solid?'varying vec3 vOwn,vTurn;\n'+scalesInSpace:'')+'\nvoid main(){')
   if(solid)m.vertexShader='varying vec3 vOwn,vTurn;\n'+m.vertexShader
   return m
}
/** Horns, claws and teeth of something big: rings where they have grown, furrows from the root to the tip, and pale where they are worn.
 * patchUV goes round them once, and once from the root to the tip. */
export const horn=(u:Fields)=>celPaint(u,/*glsl*/`
   vec4 long_=texture(randomField,vec2(patchUV.x*2.,patchUV.y*.16)),fine_=texture(randomField,vec2(patchUV.x*7.,patchUV.y*.5+.3));
   float ring_=abs(fract(patchUV.y*7.+1.1*(long_.g-.5))-.5)*2.;
   base*=.80+.30*long_.r+.20*(fine_.g-.5);
   base*=1.-.15*smoothstep(.72,1.,ring_)*smoothstep(.95,.5,patchUV.y);
   base=mix(base,base*1.22+.02,smoothstep(.62,1.,patchUV.y+.2*(fine_.r-.5)));
   n=normalize(n+(long_.gbr-.5)*.16);ao=A.x;wrap=.16;rim=.28;spice=.25;broad=.30;`)
