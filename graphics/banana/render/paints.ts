import * as T from 'three'
import {material} from '../../src/render/surface'
import type {Fields} from '../../src/render/field'

import {buildingPaints,distanceField} from '../../src/render/buildings'

// Panes. From inside they are the light of the day, from outside a dark
// mirror by day and a lit room at night. mask.x says which pane it is.
export const panePaint=/*glsl*/`
   float dice=fract(sin(A.x*91.7)*437.1),milk=texture(randomField,P.xy*.11+P.z*.07).r,smear=texture(randomField,vec2(P.x+P.z,P.y)*vec2(.37,.09)).g;
   float out_=min(1.,step(.5,A.y)*step(cameraPosition.z,-30.6)+step(1.5,A.y)*step(A.y,4.)*step(56.,cameraPosition.y)+step(9.,A.y));
   vec3 v=normalize(P-cameraPosition);
   float low=smoothstep(-.35,.55,v.y);
   vec3 sky=mix(vec3(.93,.72,.42),vec3(.98,.86,.62),low);
   sky=mix(sky,vec3(1.16,.60,.24),gold*.7);
   vec3 bright=mix(vec3(.045,.060,.135),sky*1.24,day);
   // In the tower somebody has put coloured glass between the clear.
   float stained=step(.1,A.y)*step(A.y,.3),pick=fract(dice*7.13);
   vec3 tint=pick<.40?vec3(1.):pick<.56?vec3(1.10,.72,.30):pick<.72?vec3(.42,.82,.80):pick<.86?vec3(1.05,.50,.38):vec3(.62,.86,.42);
   bright*=mix(vec3(1.),tint,stained*.72);
   bright*=.80+.26*dice+.30*(milk-.5)-.20*smoothstep(.55,.7,smear);
   if(A.y>4.5&&A.y<6.5){
      // Glass one can look through. The day outside is blue, with clouds that
      // go by, and at night there are stars. Some panes are older than others.
      vec2 far_=v.xz/max(.16,abs(v.y)+.12);float puff_=texture(randomField,far_*.105+t*.0009).g*.62+texture(randomField,far_*.31-t*.0012).r*.38,white=smoothstep(.50,.63,puff_)*smoothstep(.02,.22,v.y);
      vec3 blue=mix(vec3(.72,.86,.90),vec3(.23,.50,.80),smoothstep(-.02,.72,v.y));blue=mix(blue,mix(vec3(1.12,1.08,.98),vec3(.80,.88,.98),smoothstep(.72,.56,puff_)),white*.9);
      blue=mix(blue,vec3(1.16,.70,.38),gold*.6);float glow_=pow(max(0.,dot(v,sun)),9.);blue+=vec3(1.1,.82,.46)*glow_*.75;
      vec2 s_=floor(v.xz/(abs(v.y)+.2)*38.);float star=step(.988,fract(sin(dot(s_,vec2(12.9,78.2)))*437.5));
      vec3 dark_=mix(vec3(.050,.075,.170),vec3(.020,.032,.095),smoothstep(0.,.8,v.y))+vec3(.75,.72,.55)*star*(1.-smoothstep(.1,.5,length(fract(v.xz/(abs(v.y)+.2)*38.)-.5)));
      bright=mix(dark_,blue,day)*(.86+.18*dice+.12*(milk-.5));bright=mix(bright,vec3(luma(bright))*vec3(1.08,1.02,.90)+.05,.34*step(.80,dice)+.24*smoothstep(.58,.72,smear));
   }
   // A dark pane with a piece of the sky in it, each hung a little differently.
   vec3 back=reflect(v,normalize(n+vec3(dice-.5,milk-.5,0.)*.10));
   vec3 mirror=mix(vec3(.02,.03,.07),mix(vec3(.030,.082,.105),mix(mix(horizonTint(back),vec3(.40,.70,.86),.66)*.74,dye(vec3(.19,.42,.62)),smoothstep(.05,.55,back.y)),.40+.34*sat(back.y*1.6)+.22*(milk-.5)),day)*(.82+.36*dice);
   if(A.y>9.){
      // On the round roofs the clouds go by in the glass.
      vec2 far_=back.xz/max(.22,abs(back.y)+.15);float puff_=texture(randomField,far_*.095+t*.0009).g*.62+texture(randomField,far_*.29-t*.0012).r*.38;
      mirror=mix(mirror,vec3(.72,.80,.80)*(.74+.34*dice),smoothstep(.50,.64,puff_)*smoothstep(.0,.30,back.y)*.62*day);
      mirror+=vec3(1.,.86,.58)*pow(max(0.,dot(back,sun)),90.)*.9*day;
   }
   mirror+=mix(vec3(1.05,.55,.18),vec3(.10,.06,.025),day)*mix(.45,1.,lamped)*(.45+.75*dice);
   if(day<.99&&(A.y>1.5&&A.y<4.||A.y>10.5)){
      // By night one looks down into the hall: the lamps hang far below the
      // glass, and slide along under it as he walks.
      vec3 down=normalize(v+vec3(dice-.5,0.,milk-.5)*.10);
      vec2 hit=P.xz+down.xz*((27.-P.y)/min(-.10,down.y));
      vec2 e=vec2(mod(hit.x-14.,14.)-7.,hit.y+14.),f=vec2(mod(hit.x-7.,14.)-7.,hit.y-9.);
      float a=dot(e,e),b=dot(f,f),glow=1.5*(exp(-a/5.)+exp(-b/5.))+.46*(exp(-a/64.)+exp(-b/64.));
      // Straight down one sees the light, and flat over the panes the night.
      float flat_=pow(1.-abs(dot(v,n)),2.2),low_=mix(.45,1.,lamped);
      vec3 sky_=mix(vec3(.060,.085,.200),vec3(.028,.045,.130),smoothstep(0.,.7,back.y))*(.75+.5*dice);
      vec3 warm_=mix(vec3(.62,.20,.055),vec3(1.12,.62,.22),smoothstep(.0,.9,glow))*(.10+1.15*glow)*(.55+.5*dice)*(.8+.4*milk)*low_;
      mirror=mix(warm_*(1.-.55*flat_)+sky_*(.35+1.25*flat_),mirror,day);
   }
   base=vec3(0.);add=mix(bright,mirror,out_);
   ao=1.;rim=0.;
`
// Slats that run. patchUV.y is metres along the belt, and `run` how far it
// has moved. Painted arrows say which way that is, and turn round with it.
export const beltPaint=/*glsl*/`
   ${distanceField}
   float s=patchUV.y-run,k=s/.42,f=fract(k),soft=fwidth(patchUV.y)/.42;
   float gap=(1.-smoothstep(.05,.10+soft,min(f,1.-f)))*min(1.,.14/max(.04,soft));
   float dice=fract(sin(floor(k)*17.1)*91.3);
   vec4 dirt=texture(randomField,vec2(patchUV.x*.4,s*.13));
   base=C*(.78+.26*dice+.5*(dirt.g-.4));
   base*=1.-.62*gap;
   base+=vec3(.05,.045,.035)*(1.-smoothstep(.0,.10,abs(f-.16)))*(1.-gap);
   // An arrow every third slat or so says which way it goes.
   float a=fract(s/3.36)*3.36,arrow=smoothstep(.11+soft*.2,.04,abs(a-(way>0.?.9:2.46)+way*abs(patchUV.x)*1.0))*step(abs(patchUV.x),.62);
   base=mix(base,vec3(.70,.43,.10)*(.7+.5*dirt.r),arrow*.72*smoothstep(46.,24.,away));
   ao=A.x;rough=.9;rim=.06;
`
// Bulbs. By day they are only glass that catches a little of the light.
export const bulbPaint=/*glsl*/`base=C*.4;add=C*mix(.55,2.3,lamped)*mix(1.,.62,day);ao=1.;rim=0.;`
// Fire behind a door: hot below, with dark coals and tongues that lick up.
export const emberPaint=/*glsl*/`
   vec2 q=patchUV;
   // Only what the arch leaves open.
   if(q.y>1.1&&dot(vec2(q.x,q.y-1.1),vec2(q.x,q.y-1.1))>1.58)discard;
   float a=texture(randomField,vec2(q.x*.19+A.x*.3,q.y*.12-t*.16)).g,b=texture(randomField,vec2(q.x*.41-A.x,q.y*.24-t*.31)).r;
   float h=q.y*.42+.55-1.15*(a*.6+b*.4)-.25*(1.-q.x*q.x*.6);
   vec3 heat=mix(vec3(2.6,1.35,.34),vec3(1.7,.42,.05),smoothstep(.0,.38,h));
   heat=mix(heat,vec3(.20,.045,.02),smoothstep(.30,.72,h));
   base=vec3(0.);add=heat*mix(.86,1.1,texture(randomField,vec2(t*.05,A.x)).r);ao=1.;rim=0.;
`
// Where it is never day they are always lit.
const torchPaint=/*glsl*/`base=C*.4;add=C*1.7;ao=1.;rim=0.;`
// The sky, seen through an iron grate from below.
const openPaint=/*glsl*/`base=vec3(0.);add=mix(vec3(.10,.14,.30),mix(vec3(1.9,1.62,1.12),vec3(2.0,1.22,.60),gold),day);ao=1.;rim=0.;`
export const paints=(u:Fields)=>({
   ...buildingPaints(u),
   pane:material(u,panePaint),bulb:material(u,bulbPaint),torch:material(u,torchPaint),open:material(u,openPaint),ember:material(u,emberPaint)
})
export type Paints=ReturnType<typeof paints>
export const beltPaintOf=(u:Fields,run:T.IUniform,way:T.IUniform)=>{const m=material(u,beltPaint,{run,way});m.fragmentShader='uniform float run,way;\n'+m.fragmentShader;return m}

// Something one can see through: a shadow, a stripe of light, a dusting of
// flour. `paint` sets glassy to how much of it there is.
export const filmOf=(u:Fields,paint:string,extra:Fields={},head='')=>{
   const m=material(u,paint,extra)
   m.fragmentShader=head+'\n'+m.fragmentShader.replace('void main(){','float glassy=0.;\nvoid main(){').replace('gl_FragColor=vec4(air(colour,P),0.);','gl_FragColor=vec4(air(colour,P),glassy);')
   m.transparent=true;m.depthWrite=false
   return m
}
