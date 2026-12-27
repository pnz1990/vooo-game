import * as T from 'three'
import {celPaint} from '../cast/paint'
import {stonework} from './stonework'
import {material} from './surface'
import type {Fields} from './field'

// What an old wood is painted with: the bark of giants, fronds and lianas, grapes, mossy ruins, bronze and boards.

// The bark of the giants: long folds, moss on the weather side and on whatever
// looks up, pale lichen, and small ferns' worth of green in the folds.
export const giantBark=/*glsl*/`
   vec2 grain=vec2(patchUV.x*1.0,patchUV.y*.050);
   vec4 coarse=texture(randomField,grain*vec2(2.,1.)+A.z);
   vec4 bark=texture(randomField,grain*vec2(7.,2.6)+.11*coarse.bg);
   // What lies is seen from above. Along its height there would be nothing but long streaks on it.
   float lies=smoothstep(.40,.66,abs(n.y));
   vec4 skin=mix(texture(randomField,vec2(P.x+P.z,P.y*.6)*.82+bark.gb*.09),texture(randomField,P.xz*.58+bark.gb*.05),lies);
   vec4 tuft=texture(randomField,(lies>.5?P.xz:vec2(P.x+P.z,P.y))*2.7+skin.gb*.12);
   float fold=1.-smoothstep(.0,.20,abs(coarse.b-.46)+abs(bark.r-.47)*.42);
   float ridge=smoothstep(.40,.74,bark.g+.35*(skin.r-.5));
   base*=mix(1.,.56+.46*coarse.g+.44*bark.g-.42*fold+.16*ridge,detail);
   base=mix(base,base*vec3(1.16,1.0,.88)+vec3(.022,.014,.010),ridge*.6);
   // Below nought A.y says how much feet have worn it: there the wood is bare, smooth and pale.
   float worn=sat(-A.y*1.5+.9*(skin.b-.5)+.5*(tuft.r-.5))*step(A.y,-.001);
   float damp=n.y*.34+mix(coarse.g*.36+skin.g*.36,skin.g*.60+tuft.g*.16,lies)+.20*(n.x*.55-n.z*.55)+.26*max(A.y,0.)-.46*worn;
   float mossy=smoothstep(mix(.42,.50,lies),mix(.72,.66,lies),damp);
   vec3 mossInk=mix(dye(vec3(.150,.235,.110)),dye(vec3(.500,.565,.190)),sat(skin.r*1.3-.2+.4*n.y+lies*(1.5*(tuft.b-.5)-.18)));
   base=mix(base,dye(vec3(.500,.385,.330))*(.62+.62*bark.g+.20*tuft.a),worn*.55);
   base=mix(base,mossInk,mossy*detail);
   // Crusts that thin out towards the edge, and are not all of one tone.
   float lichen=smoothstep(.55,.73,skin.b*.6+bark.b*.42+.14*(tuft.g-.5))*(1.-mossy)*(1.-sat(worn*2.));
   base=mix(base,dye(vec3(.560,.585,.520))*(.72+.52*tuft.r),lichen*.44);
   // Folds as deep as a hand, and crests with an edge: they take the light from near.
   n=normalize(mix(n,emboss(n,P,(.075*(1.-fold)+.050*ridge+.014*skin.r)*near(P,10.,34.)*detail),(1.-.6*mossy)*(1.-.6*worn)));
   n=normalize(n+(bark.grb-.5)*.50*detail*(1.-.5*worn)+(skin.bgr-.5)*.24*detail+(tuft.grb-.5)*.55*mossy*lies*detail);
   ao=A.x*mix(1.,.72,fold)*mix(1.,.70+.42*tuft.b,mossy*lies*detail);rim=.24;rough=.94;
`
export const giantBarkOf=(u:Fields)=>material(u,giantBark)

// Broad leaves, ferns, lianas: thin, so the light comes through, with a rib in
// the middle, veins that run out from it towards the tip, and the leaf raised a
// little between them. A.y is how much it sways.
export const frondPaint=/*glsl*/`
   vec4 g=texture(randomField,P.xz*.31+P.y*.17);
   float out_=abs(patchUV.x),run_=patchUV.y*8.-out_*2.4,clear_=smoothstep(.60,.18,fwidth(run_)),turn_=fract(run_);
   float rib=smoothstep(.10,.0,out_),vein=smoothstep(.13,.02,min(turn_,1.-turn_))*smoothstep(1.,.55,out_)*clear_;
   base*=(.74+.46*g.r)*(1.+.26*(turn_-.5)*smoothstep(.04,.30,out_)*clear_)*(1.+.12*smoothstep(.84,1.,out_));
   base=mix(base,base*1.5+vec3(.02,.03,.0),max(rib*.45,vein*.34));
   thin=.62;rim=.30;rough=.92;ao=A.x;
`
/** Whatever hangs or stands thinly gives way to the wind: `mask.y` says how much, `much` how far. */
export const sway=(m:T.ShaderMaterial,much:string)=>{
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

/** Old stone, plum-grey. `worn` is how much feet have kept the moss off: then it only sits in the joints and in patches. */
export const ruinOf=(u:Fields,worn=0)=>stonework(u,{worn})

/** Beaten bronze that has stood in the wet for a long time. */
export const bronzeOf=(u:Fields)=>celPaint(u,'vec4 g_=mix(texture(randomField,vec2(patchUV.x*3.,P.y*1.7)),texture(randomField,P.xz*1.3),smoothstep(.35,.75,abs(n.y)));base*=.74+.5*g_.g;base=mix(base,base*vec3(.62,.86,.78),smoothstep(.55,.72,g_.b));rim=.34;wrap=.08;')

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
