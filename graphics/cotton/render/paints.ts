import * as T from 'three'
import {closeup} from '../../src/render/closeup'
import {flowstone} from '../../src/render/flowstone'
import {pebbles} from '../../src/render/pebbles'
import {material} from '../../src/render/surface'
import {fracture} from '../../src/art/rock'
import type {Fields} from '../../src/render/field'

// The floor of the cave: moss of floss, rose where it is dry and mint where it is not, paths trodden into pale sand, and
// rock the colour of milk chocolate with plum in the cracks. patchUV.x is how far the nearest way is, patchUV.y how deep in
// the shade of the walls a point lies.
const moss_=/*glsl*/`
   float value=sat(.42+1.5*(pattern.r-.5)+.8*(paint.r-.5)+.52*stroke.x-.16*stroke.z+.5*(A.y-.5)-.20*deep);
   vec3 moss=mix(vec3(.430,.580,.450),vec3(.800,.900,.660),value);
   float rose_=smoothstep(.52,.62,pattern.b+.26*(paint.g-.5)+.26*stroke.y);
   moss=mix(moss,mix(vec3(.680,.460,.570),vec3(.975,.770,.810),value),rose_);
`
export const floorPaint=/*glsl*/`
   vec2 p=P.xz;
   vec2 plane=p+vec2(.449,.286)*P.y;
   vec4 grit=texture(randomField,plane*vec2(.86,.71));
   vec4 paint=texture(randomField,plane*.089+vec2(.475,.21));
   vec4 pattern=texture(randomField,plane*.021);
   vec3 stroke=brush(plane*vec2(.214,.291)+.074*(pattern.gb-.5))*detail;
   vec3 px_=dFdx(P),py_=dFdy(P);vec4 warp_=vec4(.5),grain_=vec4(.5);n=walling(n,px_,py_);vec3 way_=n;
   float steep=1.-smoothstep(.50,.80,n.y+.10*(paint.g-.5));
   float deep=patchUV.y,lies_=smoothstep(.72,.92,n.y);
   if(steep>.01){
      way_=facing(n,px_,py_);Faces wall_=facesOf(P,way_,px_,py_);
      warp_=lay(randomField,wall_,.055,vec2(0.),6.);grain_=lay(randomField,wall_,.43,vec2(0.));
      vec4 mid_=lay(randomField,wall_,.11,vec2(.31));
      grit=mix(grit,grain_,steep);paint=mix(paint,mid_,steep);pattern=mix(pattern,warp_,steep);
      stroke=mix(stroke,brush(wall_.a*vec2(.214,.291)+.074*(warp_.gb-.5))*detail*smoothstep(.46,.20,wall_.k),steep);
   }
${moss_}
   // Sugar that has trickled down, in grains and in little drifts.
   float drift_=smoothstep(.60,.70,paint.b*.62+grit.r*.30+.10*pattern.g);
   moss=mix(moss,vec3(.965,.890,.880),drift_*.55*lies_);
   float sprinkle=smoothstep(.70,.735,grit.b*.62+grit.a*.20+paint.g*.24)*lies_*(1.-steep);
   moss=mix(moss,mix(vec3(.98,.80,.46),vec3(.55,.82,.88),step(.5,paint.a)),sprinkle*.62);
   // Trodden sand.
   float path=1.-smoothstep(-.12,.22,patchUV.x+(paint.g-.5)*.72+(grit.g-.5)*.26+(pattern.b-.5)*.5);
   vec3 trail=mix(vec3(.640,.520,.510),vec3(.920,.810,.730),sat(.55+.9*(paint.g-.5)+.4*(pattern.r-.5)+.30*(grit.g-.5)+.5*stroke.x));
   if(path>.01)trail=trodden(trail,plane,lying(n,vec2(.449,.286)),patchUV.x,grit,paint,pattern,vec3(.54,.46,.54),vec3(.92,.84,.82),detail);
   vec3 rock=vec3(.46,.36,.40);
   if(steep>.01){
      Flow stone_=flowOf(P,way_,px_,py_,warp_,grain_);
      // Higher up the walls are cooler, and between two layers runs a vein of rose sugar.
      float up_=smoothstep(3.,26.,P.y);
      rock=mix(mix(vec3(.430,.300,.350),vec3(.345,.275,.450),up_),mix(vec3(.950,.770,.690),vec3(.800,.665,.810),up_),stone_.tone)*stone_.worn;
      rock=mix(rock,mix(vec3(.945,.660,.740),vec3(.980,.880,.800),warp_.b),stone_.vein);
      n=normalize(n+stone_.tilt);
   }
   rock=mix(rock,moss*.94,smoothstep(.34,.62,n.y*.9+paint.g*.55-.30+.3*(grit.g-.5)));
   vec3 land=mix(mix(moss,trail,path),rock,steep);
   float wet=1.-smoothstep(.10,.62,P.y+.34*(paint.g-.5));
   vec3 shore=mix(vec3(.420,.300,.360),vec3(.830,.660,.640),sat(pattern.g*.7+.8*(grit.r-.35)));
   float pebble=smoothstep(.56,.66,grit.g*.6+grit.a*.1+paint.r*.35);
   shore=mix(shore,mix(vec3(.72,.56,.68),vec3(.62,.72,.78),step(.5,paint.b)),pebble*.6);
   land=mix(land,shore,wet);
   base=dye(land)*mix(1.,.62+.30*grit.r+.42*paint.b+.07*grit.a+.32*stroke.y,detail);
   base*=mix(1.,.80,deep*.5);
   n=normalize(n+vec3(grit.g-.5,0.,grit.b-.5)*.24*detail+vec3(paint.g-.5,0.,paint.b-.5)*.16*detail);
   ao=mix(.62,.98,paint.r)*mix(1.,.80,deep*.6);
   closeup(n,base,ao,mix(.62,1.,path)*(1.-.8*steep),px_,py_);
   rough=.93;rim=.12;
`
export const floorOf=(u:Fields)=>{
   u.plates??={value:fracture()}
   const m=material(u,floorPaint,{},T.FrontSide);m.fragmentShader=m.fragmentShader.replace('void main(){',flowstone+closeup+pebbles+'\nvoid main(){');return m}
/** The floss that stands up from it, for `sward`. */
export const floorGrowth=/*glsl*/`
   vec2 plane=P.xz+vec2(.449,.286)*P.y;
   vec4 grit=texture(randomField,plane*vec2(.86,.71)),paint=texture(randomField,plane*.089+vec2(.475,.21)),pattern=texture(randomField,plane*.021);
   vec3 stroke=brush(plane*vec2(.214,.291)+.074*(pattern.gb-.5))*detail;float deep=patchUV.y;
${moss_}
   base=dye(moss)*mix(1.,.62+.30*grit.r+.42*paint.b+.07*grit.a+.32*stroke.y,detail)*mix(1.,.80,deep*.5);
   float way=patchUV.x+(paint.g-.5)*.72+(grit.g-.5)*.26+(pattern.b-.5)*.5;
   grows=smoothstep(.12,.75,way)*smoothstep(.62,1.,P.y+.34*(paint.g-.5))*smoothstep(.72,.88,n.y);
`
