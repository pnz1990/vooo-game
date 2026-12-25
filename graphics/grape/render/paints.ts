import * as T from 'three'
import {celPaint} from '../../src/cast/paint'
import {material} from '../../src/render/surface'
import type {Fields} from '../../src/render/field'
import type {Bloom} from '../../src/art/foliage'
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
   float steep=1.-smoothstep(.50,.80,n.y+.10*(paint.g-.5));
   float deep=patchUV.y;
   // Moss in three greens, the lit one almost yellow.
   float value=sat(.42+1.5*(pattern.r-.5)+.8*(paint.r-.5)+.52*stroke.x-.16*stroke.z+.5*(A.y-.5)-.20*deep);
   vec3 moss=mix(vec3(.105,.205,.140),vec3(.540,.640,.215),value);
   moss=mix(moss,vec3(.690,.660,.260),.5*smoothstep(.50,.78,pattern.b+.55*stroke.y)*(1.-deep));
   // Last year's leaves, with this year's petals on them.
   float litter=smoothstep(.46,.62,paint.b+.34*(grit.r-.5)+.30*(deep-.45));
   vec3 leafy=mix(vec3(.235,.150,.150),vec3(.520,.335,.235),sat(.5+1.3*(grit.g-.5)+.9*stroke.x));
   moss=mix(moss,leafy,litter*.78*smoothstep(.05,.5,deep));
   float petals=smoothstep(.655,.70,grit.b*.55+grit.a*.18+paint.g*.36)*smoothstep(.1,.6,deep);
   moss=mix(moss,vec3(.69,.47,.83),petals*.85);
   // Trodden earth.
   float path=1.-smoothstep(-.12,.22,patchUV.x+(paint.g-.5)*.72+(grit.g-.5)*.26+(pattern.b-.5)*.5);
   vec3 trail=mix(vec3(.360,.255,.235),vec3(.720,.545,.430),sat(.50+1.25*(paint.g-.5)+.4*(pattern.r-.5)+.30*(grit.g-.5)+.5*stroke.x));
   float root=smoothstep(.030,.0,abs(texture(randomField,plane*.23+.3).g-.5))*smoothstep(.4,.6,pattern.g);
   trail=mix(trail,trail*vec3(.60,.55,.56),root*.8);
   trail*=1.-.10*smoothstep(.54,.64,grit.r+.08*grit.a);
   // Rock the colour of plums, in layers, with moss hanging over its edges.
   float strata=texture(randomField,vec2(plane.x*.05+plane.y*.03,P.y*.42+.5*(paint.r-.5))).r;
   vec3 rock=mix(vec3(.225,.200,.290),vec3(.585,.530,.590),sat(.38+1.5*(strata-.5)+.7*(paint.r-.5)+.6*stroke.x));
   rock*=1.-.30*smoothstep(.12,.0,abs(fract(P.y*.62+.8*(pattern.g-.5)+.2*paint.g)-.5)-.36);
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
   rough=.93;rim=.12;
`
export const floorOf=(u:Fields)=>material(u,floorPaint,{},T.FrontSide)

// The bark of the giants: long folds, moss on the weather side and on whatever
// looks up, pale lichen, and small ferns' worth of green in the folds.
export const giantBark=/*glsl*/`
   vec2 grain=vec2(patchUV.x*1.0,patchUV.y*.050);
   vec4 coarse=texture(randomField,grain*vec2(2.,1.)+A.z);
   vec4 bark=texture(randomField,grain*vec2(7.,2.6)+.11*coarse.bg);
   vec4 skin=texture(randomField,vec2(P.x+P.z,P.y*.6)*.82+bark.gb*.09);
   float fold=1.-smoothstep(.0,.20,abs(coarse.b-.46)+abs(bark.r-.47)*.42);
   float ridge=smoothstep(.40,.74,bark.g+.35*(skin.r-.5));
   base*=mix(1.,.56+.46*coarse.g+.44*bark.g-.42*fold+.16*ridge,detail);
   base=mix(base,base*vec3(1.16,1.0,.88)+vec3(.022,.014,.010),ridge*.6);
   float mossy=smoothstep(.42,.72,n.y*.34+coarse.g*.36+skin.g*.36+.20*(n.x*.55-n.z*.55)+.26*A.y);
   vec3 mossInk=mix(dye(vec3(.150,.235,.110)),dye(vec3(.500,.565,.190)),sat(skin.r*1.3-.2+.4*n.y));
   base=mix(base,mossInk,mossy*detail);
   float lichen=smoothstep(.60,.66,skin.b*.6+bark.b*.42)*(1.-mossy);
   base=mix(base,dye(vec3(.560,.585,.520)),lichen*.46);
   n=normalize(n+(bark.grb-.5)*.50*detail+(skin.bgr-.5)*.24*detail);
   ao=A.x*mix(1.,.72,fold);rim=.24;rough=.94;
`
export const giantBarkOf=(u:Fields)=>material(u,giantBark)

// Broad leaves, ferns, lianas: thin, so the light comes through, with a rib in
// the middle and pale edges. A.y is how much it sways.
export const frondPaint=/*glsl*/`
   vec4 g=texture(randomField,P.xz*.31+P.y*.17);
   float rib=smoothstep(.10,.0,abs(patchUV.x));
   float veins=smoothstep(.34,.5,abs(fract(patchUV.y*9.+abs(patchUV.x)*2.2)-.5));
   base*=(.74+.46*g.r)*(1.-.10*veins);
   base=mix(base,base*1.5+vec3(.02,.03,.0),rib*.45);
   thin=.62;rim=.30;rough=.92;ao=A.x;
`
const sway=(m:T.ShaderMaterial,much:string)=>{
   m.vertexShader=m.vertexShader.replace('N=normalize(mat3(modelMatrix)*objectNormal);',`N=normalize(mat3(modelMatrix)*objectNormal);
   {float ph=t*1.27+P.x*.61+P.z*.47;P.xz+=wind*mask.y*${much}*vec2(sin(ph)+.4*sin(ph*2.3+P.y),cos(ph*.83)+.35*sin(ph*1.9));P.y+=wind*mask.y*${much}*.3*sin(ph*1.3);}`)
   return m
}
export const frondOf=(u:Fields)=>{const m=material(u,frondPaint);
   m.vertexShader=m.vertexShader.replace('C=color;','C=color;\n#ifdef USE_INSTANCING_COLOR\n C*=instanceColor;\n#endif\n')
   return sway(m,'.42')}

// Grapes: a bloom of wax on top, dark between them, and light that shines through.
export const grapePaint=/*glsl*/`
   vec4 g=texture(randomField,P.xz*.9+P.y*.7);
   float up_=sat(n.y*.5+.5);
   base*=.70+.50*up_;
   base=mix(base,dye(vec3(.62,.55,.80)),.30*smoothstep(.42,.62,g.r+.20*up_));
   thin=.75;rim=.55;rough=.8;ao=A.x;
`
export const grapeOf=(u:Fields)=>{const m=material(u,grapePaint);
   m.vertexShader=m.vertexShader.replace('C=color;','C=color;\n#ifdef USE_INSTANCING_COLOR\n C*=instanceColor;\n#endif\n')
   return sway(m,'.30')}

// Old stone: plum-grey blocks, a key pattern cut into the bands (A.y marks
// where), moss on every ledge and dark streaks below them.
// `worn` is how much feet have kept the moss off: then it only sits in the joints and in patches.
const ruinPaint=(worn:number)=>/*glsl*/`
   vec3 w=abs(n);
   vec2 face_=w.x>w.z?vec2(P.z,P.y):vec2(P.x,P.y);
   if(w.y>.72)face_=P.xz;
   vec4 a=texture(randomField,face_*.11+A.z),g=texture(randomField,face_*.74),h=texture(randomField,face_*vec2(.40,.06)+.4);
   vec3 stroke=brush(face_*.23)*detail;
   base*=.70+.52*a.r+.34*(g.g-.5)+.34*stroke.x;
   base*=1.-.34*smoothstep(.54,.68,g.r*.6+a.b*.45);
   if(A.y>.5){
      // A meander, cut a finger deep. patchUV runs along the band.
      vec2 q=vec2(fract(patchUV.x)*8.,clamp(patchUV.y,0.,.999)*7.);
      vec2 c=floor(q);
      float cut=0.;
      if(c.y<1.||c.y>5.)cut=1.;
      else if(c.x<1.)cut=1.;
      else if(c.y>4.&&c.x<6.)cut=1.;
      else if(c.x>5.&&c.x<7.&&c.y>1.)cut=1.;
      else if(c.y>1.&&c.y<3.&&c.x>2.&&c.x<7.)cut=1.;
      vec2 e=abs(fract(q)-.5);
      cut*=1.-.16*smoothstep(.38,.5,max(e.x,e.y));
      float worn=smoothstep(.64,.52,a.g*.6+g.b*.42);
      base*=1.-.52*cut*worn;
   }
   float ledge=smoothstep(.40,.80,n.y*.72+a.g*.42+.22*(g.r-.5)-.04-${worn.toFixed(2)}*(.40-.62*(1.-A.x)));
   float hang=smoothstep(.55,.72,h.r+.20*A.x)*(1.-smoothstep(.3,.8,n.y));
   vec3 mossInk=mix(dye(vec3(.155,.225,.125)),dye(vec3(.525,.585,.205)),sat(g.r*1.2-.12+.35*n.y));
   base=mix(base,mossInk,sat(ledge*.95+hang*.42)*detail);
   n=normalize(n+(g.rgb-.5)*.34*detail+(a.gbr-.5)*.20*detail);
   ao=A.x;rim=.16;rough=.95;
`
export const ruinOf=(u:Fields,worn=0)=>material(u,ruinPaint(worn))

/** Beaten bronze that has stood in the wet for a long time. */
export const bronzeOf=(u:Fields)=>celPaint(u,'vec4 g_=texture(randomField,vec2(patchUV.x*3.,P.y*1.7));base*=.74+.5*g_.g;base=mix(base,base*vec3(.62,.86,.78),smoothstep(.55,.72,g_.b));rim=.34;wrap=.08;')

/** Boards that people have sawn and other people have walked on. */
const plankPaint=/*glsl*/`
   vec2 g=vec2(patchUV.x*.9+A.z*7.,patchUV.y*.16+A.z*3.);
   vec4 w=texture(randomField,g*vec2(.8,1.)),f=texture(randomField,g*vec2(3.4,1.3)),d=texture(randomField,P.xz*.23+.3);
   float line=smoothstep(.05,.0,abs(f.g-.5));
   base*=.80+.36*w.g+.26*(f.r-.45);
   base*=1.-.34*line*smoothstep(.35,.6,w.b);
   float mossy=smoothstep(.60,.78,d.g*.62+f.b*.22+.30*(1.-A.x))*smoothstep(.5,.9,n.y);
   base=mix(base,mix(dye(vec3(.200,.270,.125)),dye(vec3(.500,.545,.200)),sat(f.r*1.3-.1)),mossy*.72*detail);
   n=normalize(n+(f.grb-.5)*.26*detail);
   ao=A.x;rim=.18;rough=.94;
`
export const woodOf=(u:Fields)=>{const m=material(u,plankPaint);m.vertexShader=m.vertexShader.replace('C=color;','C=color;\n#ifdef USE_INSTANCING_COLOR\n C*=instanceColor;\n#endif\n');return m}

// The inside of the hill: rock like the folds of a very old hide, wet at the
// foot, with veins in it that glow a little whenever the drum beats. What the
// fire on the island throws on the wall comes out of the shadow play.
const cavePaint=/*glsl*/`
   vec3 w=abs(n);
   vec2 face_=w.y>.72?P.xz:w.x>w.z?vec2(P.z,P.y):vec2(P.x,P.y);
   vec4 paint=texture(randomField,face_*.083+.17),grit=texture(randomField,face_*.72),broad=texture(randomField,face_*.021+.4);
   vec3 stroke=brush(face_*vec2(.21,.27))*detail;
   float strata=texture(randomField,vec2(face_.x*.04,P.y*.31+.5*(paint.r-.5))).r;
   vec3 rock=mix(vec3(.225,.170,.255),vec3(.640,.520,.560),sat(.42+1.2*(strata-.5)+.8*(paint.r-.5)+.62*stroke.x));
   rock=mix(rock,vec3(.60,.40,.42),.38*smoothstep(.52,.72,broad.g+.3*(paint.b-.5)));
   rock*=1.-.30*smoothstep(.10,.0,abs(fract(P.y*.40+.10*face_.x+.9*(broad.g-.5)+.3*paint.g)-.5)-.41);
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
   float vein=smoothstep(.050,.0,abs(texture(randomField,face_*.030+.6).g-.5+.10*(paint.r-.5)))*smoothstep(.40,.62,broad.b+.2*paint.b);
   float fine=smoothstep(.020,.0,abs(texture(randomField,face_*.13+.2).b-.5))*smoothstep(.46,.60,broad.b);
   float near_=smoothstep(11.,1.,P.y)*.75+.25;
   // One sees them only while it beats.
   add+=vec3(.95,.27,.33)*(vein*.17+fine*.02)*(.03+.80*beat)*near_*(1.-.6*wet);
   add+=vec3(.30,.07,.10)*beat*.07*near_;
   n=normalize(n+(grit.grb-.5)*.24*detail+(paint.gbr-.5)*.18*detail);
   add+=(base+vec3(.008,.006,.006))*firelight(P,n);
   ao=A.x*mix(.70,1.,paint.r);rough=.95;rim=.10;
`
export const beat={value:0}
export const caveOf=(u:Fields,play:ShadowPlay)=>{const m=material(u,cavePaint,{beat,...play.uniforms});m.fragmentShader=m.fragmentShader.replace('void main(){','uniform float beat;\n'+ShadowPlay.glsl+'\nvoid main(){');return m}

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
