import {celPaint} from '../cast/paint'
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
/** Skin of something big, in the colour of its points. The pattern lies in the
 * uv, in metres, so it goes with whatever moves. Moss is left on its back. */
export function hide(u:Fields,{size=1.15,moss=.0,glow=''}:{size?:number;moss?:number;glow?:string}={}){
   const m=celPaint(u,/*glsl*/`
      vec4 paint_=texture(randomField,patchUV*.11+.3),grit_=texture(randomField,patchUV*.62);
      vec3 tuft_=brush(patchUV*vec2(.30,.21))*detail;
      vec2 s_=scales(patchUV*${size.toFixed(2)}+.35*(paint_.gb-.5));
      vec2 k_=scales(patchUV*${(size*2.7).toFixed(2)}+7.);
      float near_=smoothstep(46.,14.,distance(cameraPosition,P)),seam_=mix(1.,smoothstep(.02,.16,s_.x),.35+.65*near_)*mix(1.,.86+.14*smoothstep(.0,.2,k_.x),near_);
      base*=(.80+.34*(s_.y-.5)+.42*paint_.r)*(.66+.34*seam_);
      base=mix(base,base*vec3(1.10,1.04,1.16)+.012,smoothstep(.55,.75,paint_.b));
      float up_=smoothstep(.35,.85,n.y+.5*(paint_.g-.5)+.10*(grit_.r-.5)+.4*tuft_.z);
      base=mix(base,dye(mix(vec3(.13,.25,.14),vec3(.58,.64,.22),sat(.44+.30*(grit_.g-.5)+1.3*(paint_.r-.5)+1.05*tuft_.x+.35*tuft_.y))),up_*${moss.toFixed(2)}*smoothstep(.40,.60,paint_.r+.12*grit_.b+.30*tuft_.x+.12));
      n=normalize(n+(1.-seam_)*.35*(grit_.brg-.5)+(paint_.gbr-.5)*.12);
      ao=A.x*mix(.84,1.,seam_);wrap=.14;rim=.24;spice=.2;${glow}`)
   m.fragmentShader=m.fragmentShader.replace('void main(){',scales+'\nvoid main(){')
   return m
}
