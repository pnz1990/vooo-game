import * as T from 'three'
import {celPaint} from '../../src/cast/paint'
import {pebbles} from '../../src/render/pebbles'
import {closeup} from '../../src/render/closeup'
import {crag} from '../../src/render/crag'
import {faces} from '../../src/render/faces'
import {material} from '../../src/render/surface'
import type {Fields} from '../../src/render/field'
import type {Bloom} from '../../src/art/foliage'
import {fracture} from '../../src/art/rock'
import {ShadowPlay} from '../../src/render/shadowplay'

// Violet crowns, as in the picture this island was painted after.
export const violet:Bloom={lit:'vec3(.93,.66,1.02)',shade:'vec3(.225,.165,.375)',open:'vec3(.31,.235,.40)'}

// The floor of the jungle: moss, brown leaves and fallen violet petals under the
// trees, trodden earth with roots in it, wet pebbles at the water, and rock
// where it is steep. patchUV.x is how far away the nearest way is, patchUV.y
// how deep in the shade of the trees a point lies.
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
   // On a wall everything is laid onto the wall. Seen from above, moss and grit would run down it in long streaks.
   if(steep>.01){
      way_=facing(n,px_,py_);Faces wall_=facesOf(P,way_,px_,py_);
      warp_=lay(randomField,wall_,.055,vec2(0.),6.);grain_=lay(randomField,wall_,.43,vec2(0.));
      vec4 mid_=lay(randomField,wall_,.11,vec2(.31));
      grit=mix(grit,grain_,steep);paint=mix(paint,mid_,steep);pattern=mix(pattern,warp_,steep);
      stroke=mix(stroke,brush(wall_.a*vec2(.214,.291)+.074*(warp_.gb-.5))*detail*smoothstep(.46,.20,wall_.k),steep);
   }
   // Moss in three greens, the lit one almost yellow.
   float value=sat(.42+1.5*(pattern.r-.5)+.8*(paint.r-.5)+.52*stroke.x-.16*stroke.z+.5*(A.y-.5)-.20*deep);
   vec3 moss=mix(vec3(.265,.415,.255),vec3(.540,.640,.215),value);
   moss=mix(moss,vec3(.690,.660,.260),.5*smoothstep(.50,.78,pattern.b+.55*stroke.y)*(1.-deep));
   // Last year's leaves, with this year's petals on them.
   float litter=smoothstep(.46,.62,paint.b+.34*(grit.r-.5)+.30*(deep-.45));
   vec3 leafy=mix(vec3(.235,.150,.150),vec3(.520,.335,.235),sat(.5+1.3*(grit.g-.5)+.9*stroke.x));
   moss=mix(moss,leafy,litter*.78*smoothstep(.05,.5,deep)*(.25+.75*lies_));
   float petals=smoothstep(.655,.70,grit.b*.55+grit.a*.18+paint.g*.36)*smoothstep(.1,.6,deep)*lies_;
   moss=mix(moss,vec3(.69,.47,.83),petals*.85);
   // Trodden earth.
   float path=1.-smoothstep(-.12,.22,patchUV.x+(paint.g-.5)*.72+(grit.g-.5)*.26+(pattern.b-.5)*.5);
   vec3 trail=mix(vec3(.360,.255,.235),vec3(.720,.545,.430),sat(.50+1.25*(paint.g-.5)+.4*(pattern.r-.5)+.30*(grit.g-.5)+.5*stroke.x));
   if(path>.01)trail=trodden(trail,plane,lying(n,vec2(.449,.286)),patchUV.x,grit,paint,pattern,vec3(.38,.32,.37),vec3(.74,.65,.61),detail);
   trail*=1.-.10*smoothstep(.54,.64,grit.r+.08*grit.a);
   // Rock the colour of plums, with moss hanging over the edges.
   vec3 rock=vec3(.40,.36,.43);
   if(steep>.01){
      Crag stone_=cragOf(P,way_,px_,py_,warp_,grain_,stroke.x);
      rock=mix(vec3(.205,.180,.275),vec3(.610,.545,.600),stone_.tone)*stone_.worn;
      n=normalize(n+stone_.tilt);
   }
   rock=mix(rock,moss*.92,smoothstep(.34,.62,n.y*.9+paint.g*.55-.30+.3*(grit.g-.5)));
   vec3 land=mix(mix(moss,trail,path),rock,steep);
   float wet=1.-smoothstep(.10,.62,P.y+.34*(paint.g-.5));
   vec3 shore=mix(vec3(.250,.235,.215),vec3(.560,.480,.400),sat(pattern.g*.7+.8*(grit.r-.35)));
   float pebble=smoothstep(.56,.66,grit.g*.6+grit.a*.1+paint.r*.35);
   shore=mix(shore,vec3(.50,.47,.53),pebble*.7);
   land=mix(land,shore,wet);
   base=dye(land)*mix(1.,.60+.30*grit.r+.44*paint.b+.07*grit.a+.34*stroke.y,detail);
   base*=mix(1.,.80,deep*.5);
   n=normalize(n+vec3(grit.g-.5,0.,grit.b-.5)*(.20+.22*litter*deep)*detail+vec3(paint.g-.5,0.,paint.b-.5)*.16*detail);
   ao=mix(.60,.98,paint.r)*mix(1.,.80,deep*.6);
   closeup(n,base,ao,mix(.62,1.,max(path,steep)),px_,py_);
   rough=.93;rim=.12;
`
export const floorOf=(u:Fields)=>{
   u.plates??={value:fracture()}
   const m=material(u,floorPaint,{},T.FrontSide);m.fragmentShader=m.fragmentShader.replace('void main(){',crag+closeup+pebbles+'\nvoid main(){');return m}

/** The moss that stands up from it, for `sward` (src/art/sward.ts). In deep shade it is a cushion, and under leaves nothing grows. */
export const floorGrowth=/*glsl*/`
   vec2 plane=P.xz+vec2(.449,.286)*P.y;
   vec4 grit=texture(randomField,plane*vec2(.86,.71)),paint=texture(randomField,plane*.089+vec2(.475,.21)),pattern=texture(randomField,plane*.021);
   vec3 stroke=brush(plane*vec2(.214,.291)+.074*(pattern.gb-.5))*detail;float deep=patchUV.y;
   float value=sat(.42+1.5*(pattern.r-.5)+.8*(paint.r-.5)+.52*stroke.x-.16*stroke.z+.5*(A.y-.5)-.20*deep);
   vec3 moss=mix(vec3(.265,.415,.255),vec3(.540,.640,.215),value);
   moss=mix(moss,vec3(.690,.660,.260),.5*smoothstep(.50,.78,pattern.b+.55*stroke.y)*(1.-deep));
   float litter=smoothstep(.46,.62,paint.b+.34*(grit.r-.5)+.30*(deep-.45))*smoothstep(.05,.5,deep);
   base=dye(moss)*mix(1.,.60+.30*grit.r+.44*paint.b+.07*grit.a+.34*stroke.y,detail)*mix(1.,.80,deep*.5);
   float way=patchUV.x+(paint.g-.5)*.72+(grit.g-.5)*.26+(pattern.b-.5)*.5;
   grows=smoothstep(.12,.75,way)*smoothstep(.62,1.,P.y+.34*(paint.g-.5))*smoothstep(.72,.88,n.y)*(1.-.75*litter)*mix(1.,.55,deep);
`

// The inside of the hill: rock like the folds of a very old hide, wet at the
// foot, with veins in it that glow a little whenever the drum beats. What the
// fire on the island throws on the wall comes out of the shadow play.
const cavePaint=/*glsl*/`
   // The wall goes round, and so does what is painted on it.
   Faces f_=facesOf(P,n);
   vec4 paint=lay(randomField,f_,.083,vec2(.17)),grit=lay(randomField,f_,.72,vec2(0.)),broad=lay(randomField,f_,.021,vec2(.4));
   vec3 stroke=brush(f_.a*vec2(.21,.27))*detail*smoothstep(.46,.20,f_.k);
   float strata=texture(randomField,vec2((P.x+P.z)*.03,P.y*.31+.5*(paint.r-.5))).r;
   vec3 rock=mix(vec3(.225,.170,.255),vec3(.640,.520,.560),sat(.42+1.2*(strata-.5)+.8*(paint.r-.5)+.62*stroke.x));
   rock=mix(rock,vec3(.60,.40,.42),.38*smoothstep(.52,.72,broad.g+.3*(paint.b-.5)));
   rock*=1.-.30*smoothstep(.10,.0,abs(fract(P.y*.40+.9*(broad.g-.5)+.07*(P.x+P.z)+.3*paint.g)-.5)-.41);
   // The wall for shadows is plainer than the others.
   rock=mix(vec3(.56,.43,.44)*(.86+.28*paint.r),rock,.30+.70*A.y);
   float mossy=smoothstep(.62,.84,paint.g*.6+grit.b*.18+.34*n.y)*smoothstep(-1.,1.5,P.y)*A.y;
   rock=mix(rock,mix(vec3(.14,.22,.16),vec3(.40,.50,.24),grit.r),mossy*.55);
   float floor_=smoothstep(.55,.8,n.y);
   vec3 sand=mix(vec3(.30,.225,.27),vec3(.68,.55,.50),sat(.5+1.2*(paint.g-.5)+.5*(grit.g-.5)+.5*stroke.x));
   rock=mix(rock,sand,floor_*(1.-mossy*.5));
   float wet=1.-smoothstep(.05,.55,P.y+.3*(paint.g-.5));
   base=dye(rock*mix(vec3(1.),vec3(.50,.52,.60),wet))*C*mix(1.,.66+.28*grit.r+.36*paint.b,detail);
   // Veins: where the lines of two slow noises meet.
   float vein=smoothstep(.050,.0,abs(lay(randomField,f_,.030,vec2(.6)).g-.5+.10*(paint.r-.5)))*smoothstep(.40,.62,broad.b+.2*paint.b);
   float fine=smoothstep(.020,.0,abs(lay(randomField,f_,.13,vec2(.2)).b-.5))*smoothstep(.46,.60,broad.b);
   float near_=smoothstep(11.,1.,P.y)*.75+.25;
   // One sees them only while it beats.
   add+=vec3(.95,.27,.33)*(vein*.17+fine*.02)*(.03+.80*beat)*near_*(1.-.6*wet);
   add+=vec3(.30,.07,.10)*beat*.07*near_;
   n=normalize(n+(grit.grb-.5)*.24*detail+(paint.gbr-.5)*.18*detail);
   add+=(base+vec3(.008,.006,.006))*firelight(P,n);
   ao=A.x*mix(.70,1.,paint.r);rough=.95;rim=.10;
`
export const beat={value:0}
export const caveOf=(u:Fields,play:ShadowPlay)=>{const m=material(u,cavePaint,{beat,...play.uniforms});m.fragmentShader=m.fragmentShader.replace('void main(){','uniform float beat;\n'+faces+ShadowPlay.glsl+'\nvoid main(){');return m}

/** A skin on a frame, painted with rings, that lights up from below. A.y runs from its middle to its rim. */
export const skinOf=(u:Fields)=>{const m=celPaint(u,/*glsl*/`
   vec4 g_=texture(randomField,P.xz*.42),h_=texture(randomField,P.xz*1.9);
   float r_=A.y,a_=patchUV.x*20.;
   base=dye(mix(vec3(.62,.46,.33),vec3(.93,.80,.60),sat(.35+.9*g_.g+.3*(h_.r-.5))))*mix(1.,.72,smoothstep(.55,1.,r_));
   vec3 ink=dye(vec3(.52,.13,.20));
   float ring_=smoothstep(.018,.008,abs(r_-.80))+smoothstep(.026,.014,abs(r_-.28));
   float tooth=smoothstep(.02,.0,abs(r_-.60)-.11*(1.-abs(fract(a_)*2.-1.)));
   float sun_=step(r_,.17+.05*step(.5,fract(patchUV.x*10.)));
   base=mix(base,ink,sat(ring_+tooth+sun_)*(.72+.28*h_.g));
   base*=1.+.12*beat;add=(vec3(.95,.45,.24)*(1.-r_*.6))*beat*.42;wrap=.12;rim=.12;
`,{beat});m.fragmentShader='uniform float beat;\n'+m.fragmentShader;return m}
