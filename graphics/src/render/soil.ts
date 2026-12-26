import {fracture} from '../art/rock'
import {faces} from './faces'
import type {Fields} from './field'
import {material} from './surface'

// The ground of a green island: grass, trodden earth, sand at the water, and rock where it is steep.
const soil=/*glsl*/`
   vec2 p=P.xz;
   float slope=1.-smoothstep(.38,.76,n.y);
   vec2 plane=p+vec2(.449,.286)*P.y;
   vec4 grit=texture(randomField,plane*vec2(.86,.71));
   vec4 paint=texture(randomField,plane*.089+vec2(.475,.21));
   vec4 pattern=texture(randomField,plane*.021);
   vec3 stroke=brush(plane*vec2(.214,.291)+.074*(pattern.gb-.5))*detail;
   // On a wall it is laid onto the wall. Seen from above, all of it would run down there in long streaks.
   vec3 px_=dFdx(P),py_=dFdy(P);float gap_=0.,hair_=0.,tone_=.5,wall_=smoothstep(.12,.62,slope);
   if(wall_>0.){
      Faces f_=facesOf(P,facing(n,px_,py_),px_,py_);
      grit=mix(grit,lay(randomField,f_,vec2(.86,.71),vec2(0.)),wall_);
      paint=mix(paint,lay(randomField,f_,.089,vec2(.475,.21)),wall_);
      pattern=mix(pattern,lay(randomField,f_,.021,vec2(0.)),wall_);
      stroke=mix(stroke,brush(f_.a*vec2(.214,.291)+.074*(pattern.gb-.5))*detail*smoothstep(.46,.20,f_.k),wall_);
      // Blocks and hair cracks, bent out of line: laid straight they would look like a honeycomb.
      const vec3 far_=vec3(.62,1.,.62);
      Faces b_=facesOf(P*far_+1.25*(paint.gbr-.5)+.17*(grit.gbr-.5),facing(n,px_,py_),px_*far_,py_*far_);
      vec4 big_=lay(plates,b_,.046,vec2(.11)),fine_=lay(plates,b_,.19,vec2(.3));
      tone_=mix(.5,big_.b,wall_);gap_=wall_*(1.-smoothstep(.02,.12+.7*fwidth(big_.r),big_.r))*smoothstep(.30,.50,grit.b+.5*(paint.r-.5));
      hair_=wall_*(1.-smoothstep(.015,.085+.7*fwidth(fine_.r),fine_.r))*smoothstep(.40,.58,grit.r+.3*(paint.b-.5));
   }
   float path=1.-smoothstep(-.057,.094,patchUV.x+(paint.g-.5)*.205+(grit.g-.5)*.092+(pattern.b-.5)*.262);
   path*=1.-smoothstep(72.,83.,patchUV.y);
   vec3 grass=turf(paint,pattern,stroke,A.y-.5);
   float lines=smoothstep(.54,.64,grit.r+.08*grit.a);
   vec3 trail=mix(vec3(.493,.368,.29),vec3(.886,.727,.542),sat(.51+1.2*(paint.g-.51)+.4*(pattern.r-.5)+.29*grit.g));
   trail*=1.-lines*.089*detail+.27*stroke.x+.163*stroke.z;
   vec3 shelf=mix(vec3(.318,.319,.372),vec3(.608,.561,.495),paint.r)*mix(1.,(.92+.16*tone_)*(1.-.46*gap_)*(1.-.28*hair_),detail);
   vec3 land=mix(mix(grass,shelf,slope),trail,path);
   float gritPattern=smoothstep(.58,.64,paint.r+.19*(grit.g-.5));
   float fold=sin(P.z*29.4+P.x*5.71+7.*pattern.g+1.47*paint.r);
   vec3 sand=mix(vec3(.299,.352,.292),vec3(.861,.762,.528),pattern.g+gritPattern*.116);
   sand*=.88+.176*grit.a+.14*fold+.36*(grit.g-.5);
   vec3 ground=mix(sand,land,smoothstep(.09,.71,P.y+.43*(paint.g-.5)));
   base=dye(ground)*mix(1.,.548+.31*grit.r+.47*paint.b+.078*grit.a+.37*stroke.y,detail);
   n=normalize(n+vec3(grit.g-.5,0.,grit.b-.5)*.186*detail+vec3(paint.g-.5,0.,paint.b-.5)*.151*detail);
   ao=mix(.64,.96,paint.r);
   rough=.89;
`
export const soilOf=(u:Fields)=>{
   u.plates??={value:fracture()}
   const m=material(u,soil);m.fragmentShader=m.fragmentShader.replace('void main(){','uniform sampler2D plates;'+faces+'\nvoid main(){');return m
}
