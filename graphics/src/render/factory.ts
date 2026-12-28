import * as T from 'three'
import {material} from './surface'
import type {Fields} from './field'

import {buildingPaints,distanceField} from './buildings'

// Panes. From inside they are the light of the day, from outside a dark
// mirror by day and a lit room at night. mask.x says which pane it is.
export const panePaint=/*glsl*/`
   float dice=fract(sin(A.x*91.7)*437.1),milk=texture(randomField,P.xy*.11+P.z*.07).r,smear=texture(randomField,vec2(P.x+P.z,P.y)*vec2(.37,.09)).g;
   float out_=min(1.,step(.5,A.y)*step(cameraPosition.z,-30.6)+step(1.5,A.y)*step(A.y,4.)*step(56.,cameraPosition.y)+step(9.,A.y));
   vec3 v=normalize(P-cameraPosition);
   float low=smoothstep(-.35,.55,v.y);
   vec3 sky=mix(vec3(.93,.72,.42),vec3(.98,.86,.62),low);
   #ifdef BRICK
   // Old glass over the harbour: gold where the sun stands behind it, the blue of the morning everywhere else, and further
   // down the haze over the sea with the hills in it.
   float toSun_=smoothstep(1.25,.15,sunward(v)),hills=smoothstep(.02,-.02,v.y-.055-.09*(texture(randomField,vec2(atan(v.x,-v.z)*.41,.3)).g-.4));
   sky=mix(mix(vec3(.80,.82,.74),vec3(.50,.70,.86),smoothstep(-.02,.62,v.y)),vec3(1.12,.88,.52),.25+.75*toSun_);
   sky=mix(sky,sky*vec3(.62,.72,.80),hills*.7);
   #endif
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
// Whatever stands in the lake of syrup. Up to where it is when it is full the
// wall has drunk it for a hundred years: it is brown like toffee, long runs of
// it have set like glass, and there is a dark line where it always stops.
export const soaked=/*glsl*/`
   if(P.y<.4){
      vec3 face_=normalize(N),look_=normalize(cameraPosition-P);
      float lies=smoothstep(.62,.86,abs(face_.y)),u_=P.x+P.z,deep_=-P.y-.28,wide_=fwidth(u_)+fwidth(P.y)+.012;
      vec4 b_=texture(randomField,P.xz*.083+P.y*vec2(.11,.07)),c_=texture(randomField,vec2(u_*.21,P.y*.17)+.13);
      float set_=0.,side_=0.,thick_=0.;
      if(lies<.99){
         // It ran down from the line like icing: broad drops and thin ones, each
         // as far as it came, and each with a round end.
         float d_=-9.;
         for(int l=0;l<2;l++){
            float w_=l==0?1.15:.47,k_=floor(u_/w_);
            for(int i=-1;i<=1;i++){
               float id_=k_+float(i);vec4 h_=fract(sin(id_*vec4(12.99,78.23,37.71,93.17)+float(l)*4.1)*vec4(437.5,913.3,271.9,651.7));
               float r_=w_*(.17+.17*h_.y),far_=(l==0?5.2:3.1)*h_.z*h_.z+.25,at_=(id_+.5+.42*(h_.x-.5))*w_;
               r_*=.78+.34*smoothstep(far_-r_*5.,far_,deep_);
               float o_=u_-at_,e_=r_-length(vec2(o_,max(0.,deep_-far_)));
               if(e_>d_){d_=e_;side_=o_/r_;thick_=r_;}
            }
         }
         // Between them hangs a hem of it, and the corners are never sharp.
         float hem_=.34+.16*sin(u_*2.3+1.7*sin(u_*.7))-deep_,m_=clamp(.5+.5*(hem_-d_)/.26,0.,1.);
         d_=mix(d_,hem_,m_)+.26*m_*(1.-m_);side_*=1.-m_;
         float in_=smoothstep(-.04,.02,deep_);
         set_=smoothstep(0.,wide_,d_)*in_;
         base*=1.-.42*smoothstep(-.16,0.,d_)*(1.-set_)*in_;
         // At the bottom everything stands in a crust of it, in scallops.
         float edge_=-6.25+.62*pow(abs(sin(u_*1.15+.9*sin(u_*.43))),.62)+.26*pow(abs(sin(u_*2.9+1.3)),.6)-P.y;
         float crust_=smoothstep(0.,wide_,edge_);side_=mix(side_,0.,crust_);base*=1.-.35*smoothstep(-.2,0.,edge_)*(1.-crust_);
         set_=max(set_,crust_)*(1.-lies);
         base*=mix(vec3(1.),vec3(.84,.74,.62),in_*(1.-set_));
      }
      float pool_=0.;
      if(lies>.5&&P.y<-1.){
         // On the flat it lies in round pools.
         vec2 k_=P.xz/1.9,i_=floor(k_);float s_=0.;
         for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 q_=i_+vec2(x,y);vec3 h_=fract(sin(vec3(dot(q_,vec2(127.1,311.7)),dot(q_,vec2(269.5,183.3)),dot(q_,vec2(419.2,371.9))))*4375.85);vec2 o_=P.xz-(q_+.15+.7*h_.xy)*1.9;float r_=.22+.60*h_.z*h_.z,g_=atan(o_.y,o_.x);r_*=1.+.17*sin(g_*2.+h_.x*9.)+.10*sin(g_*3.+h_.y*9.);s_+=step(.52,h_.z)*exp(-dot(o_,o_)/(r_*r_)*1.6);}
         pool_=smoothstep(.40,.40+wide_*1.4,s_+.10*(b_.g-.5));base*=1.-.30*smoothstep(.22,.40,s_)*(1.-pool_);set_=max(set_,pool_);
         n=normalize(mix(n,face_,.92*pool_));
      }
      vec3 toffee=mix(vec3(.085,.026,.006),vec3(.240,.082,.013),sat(c_.r*.7+b_.b*.6-.2));
      base=mix(base,toffee,set_*.94);
      // Light goes in at the edge of it, and a stroke of it lies on the round.
      float rim_=(1.-lies)*smoothstep(.35,1.,abs(side_)),lit_=(1.-lies)*smoothstep(.20,.0,abs(side_+.42))*step(.01,thick_);
      float low_=exp(-max(0.,P.y-lake.x)*1.5),glint_=pool_*smoothstep(.50,.62,texture(randomField,P.xz*.21+look_.xz*.6).g);
      add+=set_*lake.y*(vec3(.74,.245,.024)*(.040+.15*rim_+.17*low_*(1.-lies)+.05*pool_)*(.45+.9*c_.g)+vec3(1.,.66,.28)*(.085*lit_+.10*glint_));
      rough=mix(rough,.5,set_*.8);
   }
`
// Where it is never day they are always lit.
const torchPaint=/*glsl*/`base=C*.4;add=C*1.7;ao=1.;rim=0.;`
// The sky, seen through an iron grate from below.
const openPaint=/*glsl*/`base=vec3(0.);add=mix(vec3(.10,.14,.30),mix(vec3(1.9,1.62,1.12),vec3(2.0,1.22,.60),gold),day);ao=1.;rim=0.;`
// How brightly the lamps burn (`lamped`) is something only a factory knows. Anywhere else they simply do.
const lit=(u:Fields,body:string)=>{const m=material(u,body);m.fragmentShader='#ifndef BRICK\nconst float lamped=1.;\n#endif\n'+m.fragmentShader;return m}
export const paints=(u:Fields)=>({
   ...buildingPaints(u),
   pane:lit(u,panePaint),bulb:lit(u,bulbPaint),torch:material(u,torchPaint),open:material(u,openPaint),ember:material(u,emberPaint)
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
