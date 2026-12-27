import {fracture} from '../art/rock'
import {closeup} from './closeup'
import {crag} from './crag'
import type {Fields} from './field'
import {pebbles} from './pebbles'
import {material} from './surface'

// The ground of a green island: grass, trodden earth, sand at the water, and rock where it is steep.
const soil=/*glsl*/`
   vec2 p=P.xz;
   vec3 px_=dFdx(P),py_=dFdy(P);n=walling(n,px_,py_);float slope=1.-smoothstep(.38,.76,n.y);
   vec2 plane=p+vec2(.449,.286)*P.y;
   vec4 grit=texture(randomField,plane*vec2(.86,.71));
   vec4 paint=texture(randomField,plane*.089+vec2(.475,.21));
   vec4 pattern=texture(randomField,plane*.021);
   vec3 stroke=brush(plane*vec2(.214,.291)+.074*(pattern.gb-.5))*detail;
   // On a wall it is laid onto the wall. Seen from above, all of it would run down there in long streaks.
   float wall_=smoothstep(.12,.62,slope);Crag stone_=Crag(.5,1.,vec3(0.));
   if(wall_>0.){
      vec3 way_=facing(n,px_,py_);Faces f_=facesOf(P,way_,px_,py_);
      vec4 warp_=lay(randomField,f_,.055,vec2(0.),6.),grain_=lay(randomField,f_,.43,vec2(0.));
      grit=mix(grit,grain_,wall_);paint=mix(paint,lay(randomField,f_,.11,vec2(.31)),wall_);pattern=mix(pattern,warp_,wall_);
      stroke=mix(stroke,brush(f_.a*vec2(.214,.291)+.074*(warp_.gb-.5))*detail*smoothstep(.46,.20,f_.k),wall_);
      stone_=cragOf(P,way_,px_,py_,warp_,grain_,stroke.x);
   }
   float path=1.-smoothstep(-.057,.094,patchUV.x+(paint.g-.5)*.205+(grit.g-.5)*.092+(pattern.b-.5)*.262);
   // Nobody treads on a bank: what is steep beside a path is rock, not earth that runs down it.
   path*=(1.-smoothstep(72.,83.,patchUV.y))*(1.-wall_);
   vec3 grass=turf(paint,pattern,stroke,A.y-.5);
   float lines=smoothstep(.54,.64,grit.r+.08*grit.a);
   vec3 trail=mix(vec3(.493,.368,.29),vec3(.886,.727,.542),sat(.51+1.2*(paint.g-.51)+.4*(pattern.r-.5)+.29*grit.g));
   trail*=1.-lines*.089*detail+.27*stroke.x+.163*stroke.z;
   if(path>.01)trail=trodden(trail,plane,lying(n,vec2(.449,.286)),patchUV.x,grit,paint,pattern,vec3(.58,.51,.49),vec3(.98,.91,.82),detail);
   vec3 shelf=mix(vec3(.318,.319,.372),vec3(.608,.561,.495),mix(paint.r,stone_.tone,wall_))*mix(1.,stone_.worn,wall_);
   n=normalize(n+stone_.tilt*wall_*(1.-path));
   vec3 land=mix(mix(grass,shelf,slope),trail,path);
   float gritPattern=smoothstep(.58,.64,paint.r+.19*(grit.g-.5));
   float fold=sin(P.z*29.4+P.x*5.71+7.*pattern.g+1.47*paint.r);
   vec3 sand=mix(vec3(.299,.352,.292),vec3(.861,.762,.528),pattern.g+gritPattern*.116);
   sand*=.88+.176*grit.a+.14*fold+.36*(grit.g-.5);
   vec3 ground=mix(sand,land,smoothstep(.09,.71,P.y+.43*(paint.g-.5)));
   base=dye(ground)*mix(1.,.548+.31*grit.r+.47*paint.b+.078*grit.a+.37*stroke.y,detail);
   n=normalize(n+vec3(grit.g-.5,0.,grit.b-.5)*.186*detail+vec3(paint.g-.5,0.,paint.b-.5)*.151*detail);
   ao=mix(.64,.96,paint.r);
   closeup(n,base,ao,mix(.62,1.,max(path,wall_)),px_,py_);
   rough=.89;
`
export const soilOf=(u:Fields)=>{
   u.plates??={value:fracture()}
   const m=material(u,soil);m.fragmentShader=m.fragmentShader.replace('void main(){',crag+closeup+pebbles+'\nvoid main(){');return m
}
/** What grows on it, for `sward` (src/art/sward.ts): the same strokes, asked at the root of every blade. */
export const soilGrowth=/*glsl*/`
   vec2 plane=P.xz+vec2(.449,.286)*P.y;
   vec4 grit=texture(randomField,plane*vec2(.86,.71)),paint=texture(randomField,plane*.089+vec2(.475,.21)),pattern=texture(randomField,plane*.021);
   vec3 stroke=brush(plane*vec2(.214,.291)+.074*(pattern.gb-.5))*detail;
   float way=patchUV.x+(paint.g-.5)*.205+(grit.g-.5)*.092+(pattern.b-.5)*.262,shore=P.y+.43*(paint.g-.5);
   base=dye(turf(paint,pattern,stroke,A.y-.5))*mix(1.,.548+.31*grit.r+.47*paint.b+.078*grit.a+.37*stroke.y,detail);
   grows=smoothstep(.06,.62,max(way,smoothstep(72.,83.,patchUV.y)))*smoothstep(.50,.95,shore)*smoothstep(.66,.84,n.y)*mix(.62,1.,smoothstep(.35,.62,paint.b*.6+pattern.r*.4));
`
