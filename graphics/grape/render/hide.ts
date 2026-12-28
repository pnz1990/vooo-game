import {material} from '../../src/render/surface'
import {split} from './paints'
import type {Fields} from '../../src/render/field'
import {flowstone} from '../../src/render/flowstone'
import {fracture} from '../../src/art/rock'
import {scalesInSpace} from '../../src/render/scales'

// Moss, grass and rock over something that has scales. As long as it sleeps
// one takes the pebbles on its flanks for stones. `roused` shakes off the moss.
export const hidePaint=/*glsl*/`
   // Up on her legs, the foot of the hill lies behind the edge of her skin.
   if(roused>.001&&P.y<-2.1)discard;
   vec2 p=P.xz;
   vec2 plane=p+vec2(.449,.286)*P.y;
   vec3 w=abs(n);
   // Seen from above where it is flat and from the side where it is steep, so nothing is drawn out long. One side goes over
   // into the next: wherever the paint changes sides at once there is a cut through the stone.
   float side_=smoothstep(-.16,.16,w.x-w.z),lean_=P.x*.8+P.z*.6;
   vec4 paint=texture(randomField,plane*.089+vec2(.475,.21));
   float flat_=smoothstep(.46,.70,w.y+.30*(paint.b-.5));
   vec4 grit=mix(mix(texture(randomField,P.xy*vec2(.86,.71)),texture(randomField,P.zy*vec2(.86,.71)),side_),texture(randomField,p*vec2(.86,.71)),flat_);
   vec4 pattern=texture(randomField,plane*.021);
   vec3 stroke=mix(brush((side_>.5?P.zy:P.xy)*vec2(.214,.291))*abs(side_*2.-1.),brush(p*vec2(.214,.291)),flat_)*detail;
   float value=sat(.44+1.5*(pattern.r-.5)+.8*(paint.r-.5)+.52*stroke.x);
   vec3 moss=mix(vec3(.105,.215,.140),vec3(.560,.655,.215),value);
   moss=mix(moss,vec3(.720,.670,.255),.5*smoothstep(.50,.78,pattern.b+.55*stroke.y));
   // Pebbled skin, big scales with small ones between them. They lie in space: a pattern seen from two sides has a seam.
   vec2 s_=scalesInSpace(P*1.15+.35*(paint.gbr-.5));float id=s_.y;
   // Asleep it is weathered rock in slanting layers. One only guesses the rest.
   float show_=mix(.16+.30*smoothstep(.52,.70,pattern.g),1.,roused);
   float seam_=mix(1.,smoothstep(.02,.17,s_.x),show_);
   float strata=texture(randomField,vec2(lean_*.05+P.y*.04,P.y*.36+.14*lean_+.6*(paint.r-.5))).r;
   vec3 rock=mix(vec3(.215,.190,.275),vec3(.600,.540,.610),sat(.38+.55*(id-.5)*show_+1.4*(strata-.5)*(1.-.7*roused)+.6*(paint.r-.5)+.55*stroke.x));
   rock=mix(rock*.62,rock,seam_);
   // Asleep she is rock in great planes, the same as what stands round the valley.
   float sleep_=(1.-roused)*(1.-flat_);
   if(sleep_>.01){
      vec3 px_=dFdx(P),py_=dFdy(P),way_=facing(n,px_,py_);Faces wall_=facesOf(P,way_,px_,py_);
      vec4 warp_=lay(randomField,wall_,.055,vec2(0.),6.),grain_=lay(randomField,wall_,.43,vec2(0.));
      Flow stone_=flowOf(P,way_,px_,py_,warp_,grain_);
      splitOf(stone_,P,way_,px_,py_,warp_,grain_);
      vec3 cliff_=mix(vec3(.220,.205,.265),vec3(.675,.605,.565),sat(stone_.tone+.30*(id-.5)*show_))*stone_.worn*mix(.78,1.,seam_);
      cliff_=mix(cliff_,vec3(.590,.480,.400),stone_.vein);
      rock=mix(rock,cliff_,sleep_);n=normalize(n+stone_.tilt*.8*sleep_);
   }
   vec3 lie_=n;float plate_=1.;
   if(roused>.001){
      // Awake it is her back: plates of stone that have grown into her skin, fewer and fewer of them further down.
      plate_=smoothstep(.012,.105,along(n,P,s_.x,.62)+.05*(grit.g-.5));
      float root_=min(distance(P,vec3(-20.,1.,.2)),distance(P,vec3(19.5,3.,0.)));   // where her tail and her neck grow out of it
      float skin_=max(smoothstep(7.,-.5,P.y+6.*(paint.g-.5)+3.*(id-.5)),smoothstep(10.6,6.4,root_+3.*(paint.g-.5)+1.4*(id-.5)));
      vec3 own_=mix(vec3(.255,.180,.375),vec3(.610,.485,.770),sat(.42+1.0*(paint.r-.5)+.62*(id-.5)+.40*stroke.x));
      rock=mix(rock,mix(own_*.60,mix(rock*vec3(1.04,.95,1.08),own_,skin_),plate_),roused);
      n=emboss(n,P,.17*roused*smoothstep(0.,.46,s_.x)*near(P,20.,60.));
   }
   // Lichen in crusts: thin at the edge, uneven inside.
   float crust=smoothstep(.52,.74,grit.b*.5+paint.g*.55+.17*stroke.y+.05*stroke.x);
   rock=mix(rock,mix(vec3(.46,.48,.45),vec3(.66,.67,.58),sat(.5+1.5*(grit.r-.5)+.9*stroke.z)),.36*crust);
   float path=1.-smoothstep(-.1,.3,patchUV.x+(paint.g-.5)*.8);
   float mossy=smoothstep(.30,.62,lie_.y*.86+.42*(paint.g-.5)+.30*(grit.g-.5)+.16*(pattern.r-.5)-roused*(.20+.16*plate_+.9*(paint.b-.5)));
   float hanging=smoothstep(.52,.74,.72*mix(texture(randomField,P.xy*vec2(.30,.11)+.2).r,texture(randomField,P.zy*vec2(.30,.11)+.2).r,side_)+.30*grit.g+.22*n.y+.02)*(1.-roused);
   vec3 land=mix(rock,moss,sat(mossy+hanging*.72));
   land=mix(land,mix(vec3(.36,.27,.26),vec3(.66,.52,.44),sat(.5+1.2*(paint.g-.5)+.3*(grit.g-.5))),path*step(.001,C.r)*step(patchUV.x,3.)*smoothstep(.4,.7,n.y));
   float wet=1.-smoothstep(.06,.50,P.y+.3*(paint.g-.5));
   land=mix(land,land*vec3(.46,.50,.56),wet*(1.-roused));
   // A.y is how far one looks into one of the caves. It is worked out for every dot and not for every corner.
   float cave_=smoothstep(.02,.60,A.y+.05*(grit.g-.5));
   base=dye(land)*C*mix(1.,.10,cave_)*mix(1.,.62+.30*grit.r+.42*paint.b+.34*stroke.y,detail);
   n=normalize(n+vec3(grit.g-.5,0.,grit.b-.5)*.22*detail+(paint.gbr-.5)*.16*detail+(1.-seam_)*.18*(1.-mossy)*(grit.brg-.5));
   ao=A.x*(1.-.42*cave_)*mix(.62,.98,paint.r)*mix(.82,1.,seam_);rough=.93;rim=.16;
`
export const roused={value:0}
/** What stands up from the moss, for `sward` (src/art/sward.ts), as long as nothing shakes it off. */
export const hideGrowth=/*glsl*/`
   vec2 plane=P.xz+vec2(.449,.286)*P.y;
   vec4 grit=texture(randomField,P.xz*vec2(.86,.71)),paint=texture(randomField,plane*.089+vec2(.475,.21)),pattern=texture(randomField,plane*.021);
   vec3 stroke=brush(P.xz*vec2(.214,.291))*detail;
   vec3 moss=mix(vec3(.105,.215,.140),vec3(.560,.655,.215),sat(.44+1.5*(pattern.r-.5)+.8*(paint.r-.5)+.52*stroke.x));
   moss=mix(moss,vec3(.720,.670,.255),.5*smoothstep(.50,.78,pattern.b+.55*stroke.y));
   base=dye(moss)*mix(1.,.62+.30*grit.r+.42*paint.b+.34*stroke.y,detail);
   float mossy=smoothstep(.36,.70,n.y*.86+.42*(paint.g-.5)+.30*(grit.g-.5)+.16*(pattern.r-.5));
   grows=mossy*smoothstep(.0,.55,patchUV.x+(paint.g-.5)*.8)*smoothstep(.45,.9,P.y)*(1.-roused);
`
export const hideOf=(u:Fields)=>{u.plates??={value:fracture()};const m=material(u,hidePaint,{roused});m.fragmentShader=m.fragmentShader.replace('void main(){','uniform float roused;\n'+flowstone+split+scalesInSpace+'\nvoid main(){');return m}
