import * as T from 'three'
import {material} from '../../src/render/surface'
import type {Fields} from '../../src/render/field'

// What the factory is painted with. Everything reads the same dirt, so a
// streak of rust runs from an iron lip down over the brick below it.
const near=/*glsl*/`float away=distance(cameraPosition,P);`
// A bank of dirt in the coordinates of the world: slow, quick and fine.
const grime=/*glsl*/`
   vec3 an=abs(n);
   vec2 w=an.y>.62?P.xz:an.x>an.z?vec2(P.z,P.y):P.xy;
   vec4 slow=texture(randomField,w*.0137+.31),quick=texture(randomField,w*.083+slow.gb*.05),fine=texture(randomField,w*.47);
   vec3 stroke=brush(w*vec2(.16,.21)+.05*slow.gb)*detail;
`
export const brickPaint=/*glsl*/`
   ${near}${grime}
   vec2 size=vec2(.60,.215);
   vec2 g=A.y<-.5?patchUV/vec2(.215,.60):w/size;
   vec2 soft=fwidth(g);
   float row=floor(g.y);
   g.x+=.5*mod(row,2.)+.045*sin(row*12.9898);
   vec2 id=vec2(floor(g.x),row),f=g-id;
   float dice=fract(52.9829*fract(dot(id,vec2(.0671106,.1183715)))),other=fract(dice*7.31+id.y*.137);
   float clear=1.-smoothstep(.22,.75,max(soft.x,soft.y));
   vec2 e=min(f,1.-f)*vec2(.60,.215);
   float rough_=(fine.g-.5)*.030;
   float joint=(1.-smoothstep(.006,.021,min(e.x,e.y)+rough_))*clear;
   float worn=smoothstep(.57,.70,slow.r*.62+quick.r*.38+.10*stroke.x);
   vec3 clay=C*(.80+.36*dice*clear+.18*(1.-clear));
   clay=mix(clay,C*vec3(.62,.56,.66),step(.86,other)*clear*.8);
   clay=mix(clay,C*vec3(1.30,1.16,.92),step(other,.12)*clear*.7);
   clay*=.86+.34*quick.g+.42*stroke.x-.16*stroke.z;
   clay+=(fine.r-.5)*.05*C*clear;
   // Where plaster is left on the wall, the courses only show through.
   vec3 plaster=vec3(.44,.315,.215)*(.82+.3*quick.g+.3*stroke.y);
   base=mix(clay,plaster,worn*.40);
   base=mix(base,mix(vec3(.17,.105,.075),base*.56,.55),joint*(.75-.4*worn));
   base*=1.-.10*smoothstep(.0,.07,e.y*clear)*smoothstep(.09,.0,f.y*.215)*clear;
   // Soot from above, damp from below.
   float run=texture(randomField,vec2(w.x*.11,w.y*.006)).g;
   base*=1.-.34*smoothstep(.50,.72,run)*smoothstep(4.,34.,w.y)*(1.-step(.62,an.y));
   base*=mix(.66,1.,smoothstep(-2.,6.5,P.y+2.*slow.g));
   n=normalize(n+vec3(fine.g-.5,0.,fine.b-.5)*.10*clear*detail);
   ao=A.x*mix(1.,.86,joint);
   rough=.95;rim=.05;
`
export const slabPaint=/*glsl*/`
   ${near}${grime}
   if(an.y>.62){
      vec2 size=vec2(2.5,1.9),g=w/size;
      float row=floor(g.y);
      g.x+=.5*mod(row,2.);
      vec2 id=vec2(floor(g.x),row),f=g-id,e=min(f,1.-f)*size,soft=fwidth(w);
      float dice=fract(52.9829*fract(dot(id,vec2(.0671106,.1183715)))),wide=max(.016,.7*max(soft.x,soft.y));
      float seam=1.-smoothstep(wide*.55,wide*1.5,min(e.x,e.y)+(fine.g-.5)*.02);
      float stain=smoothstep(.50,.66,slow.r*.55+quick.g*.45);
      base=C*(.82+.26*dice+.40*stroke.x+.18*(quick.r-.5));
      base=mix(base,base*vec3(.70,.62,.55),stain*.62);
      base=mix(base,vec3(.40,.24,.13)*(.8+.4*quick.g),smoothstep(.60,.72,quick.b*.6+slow.g*.4)*.35);
      float crack=1.-smoothstep(.0,.012,abs(quick.r-.5)-.002*away);
      base*=1.-.46*seam*min(1.,.03/wide+.3)-.22*crack*smoothstep(.52,.62,slow.b)*smoothstep(26.,6.,away);
      base*=mix(.74,1.,smoothstep(.0,.34,min(e.x,e.y)+.12*quick.r));
      n=normalize(n+vec3(fine.g-.5,0.,fine.b-.5)*.08*detail);
   }else base=C*(.62+.4*quick.g+.4*stroke.x)*mix(.72,1.,smoothstep(-.4,.4,patchUV.y));
   ao=A.x;rough=.93;rim=.05;
`
// Iron, steel, copper and brass. The colour is in the corners.
export const ironPaint=/*glsl*/`
   ${near}${grime}
   float edge=0.;
   float red=smoothstep(.55,.70,quick.g*.55+slow.r*.45+.16*stroke.x);
   base=C*(.80+.28*quick.r+.46*stroke.x-.20*stroke.z);
   if(A.y>0.){
      vec2 rest=A.yz-abs(patchUV);
      float soft=max(.008,1.1*fwidth(patchUV.x)+1.1*fwidth(patchUV.y));
      float rimmed=min(rest.x,rest.y),small=min(A.y,A.z);
      edge=(1.-smoothstep(.010,.018+soft,rimmed+(fine.g-.5)*.024))*min(1.,.05/soft)*step(.05,small);
      base*=mix(.80,1.,smoothstep(.0,.16*min(1.,small*3.),rimmed));
      // Rivets, wherever there is a flange wide enough to hold them.
      if(small>.085&&max(A.y,A.z)>.5&&away<34.){
         vec2 s=A.y>A.z?patchUV:patchUV.yx,h=A.y>A.z?A.yz:A.zy;
         float step_=.62,line=h.y>.24?h.y-.10:0.;
         float along=(fract(s.x/step_+.5)-.5)*step_,up_=abs(s.y)-line;
         float d=length(vec2(along,up_)),size=min(.034,h.y*.34),fade=smoothstep(34.,20.,away)*step(abs(s.x),h.x-.08);
         float head=(1.-smoothstep(size-soft*.8,size+soft*.8,d))*fade;
         float under=(1.-smoothstep(size,size*2.1+soft,length(vec2(along,up_+size*.45*sign(s.y)))))*fade*(1.-head);
         base*=1.-.42*under;
         base=mix(base,base*1.32+.01,head);
      }
   }
   base=mix(base,mix(vec3(.21,.082,.035),C,.35)*(.7+.6*quick.r),red*.50);
   base=mix(base,base*1.55+vec3(.035,.026,.016),edge*.62*(1.-.4*red));
   float run=texture(randomField,vec2(w.x*.19,w.y*.011)).r;
   base*=1.-.22*smoothstep(.52,.68,run)*(1.-step(.62,an.y));
   ao=A.x;rough=.80;rim=.12;
   n=normalize(n+vec3(fine.g-.5,0.,fine.b-.5)*.06*detail);
`
export const boardPaint=/*glsl*/`
   ${near}
   // Boards run along the longer side of every face.
   vec2 s=A.y>=A.z?patchUV:patchUV.yx,h=A.y>=A.z?A.yz:A.zy;
   vec4 slow=texture(randomField,P.xz*.021+P.y*.013),grainy=texture(randomField,vec2(s.x*.045,s.y*.74)+dot(P,vec3(.013,.021,.017))*0.+slow.rg*.02),fine=texture(randomField,vec2(s.x*.21,s.y*2.1));
   vec3 stroke=brush(vec2(s.x*.06,s.y*.4)+slow.rg)*detail;
   float wide=.30,k=s.y/wide+.5,id=floor(k),f=k-id,soft=fwidth(k);
   float many=step(.24,h.y);
   float gap=(1.-smoothstep(.02,.055+soft,min(f,1.-f)))*many*min(1.,.12/max(.03,soft));
   float dice=fract(sin(id*12.9+dot(C,vec3(3.,5.,7.)))*437.5)*many;
   base=C*(.74+.24*dice+.40*(grainy.g-.3)+.5*stroke.x+.20*(fine.r-.5));
   base*=1.-.55*gap;
   vec2 rest=h-abs(s);
   float edge=1.-smoothstep(.01,.03+1.2*fwidth(s.y),min(rest.x,rest.y));
   base=mix(base,base*1.38+.012,edge*.5*step(h.y,.3));
   base*=mix(.78,1.,smoothstep(.0,.14,min(rest.x,rest.y)));
   base=mix(base,base*vec3(.72,.68,.70),smoothstep(.55,.68,slow.r)*.6);
   ao=A.x;rough=.95;rim=.08;
`
// Panes. From inside they are the light of the day, from outside a dark
// mirror by day and a lit room at night. mask.x says which pane it is.
export const panePaint=/*glsl*/`
   float dice=fract(sin(A.x*91.7)*437.1),milk=texture(randomField,P.xy*.11+P.z*.07).r,smear=texture(randomField,vec2(P.x+P.z,P.y)*vec2(.37,.09)).g;
   float out_=step(.5,A.y)*step(cameraPosition.z,-30.6)+step(1.5,A.y)*step(56.,cameraPosition.y);
   vec3 v=normalize(P-cameraPosition);
   float low=smoothstep(-.35,.55,v.y);
   vec3 sky=mix(vec3(.93,.72,.42),vec3(.98,.86,.62),low);
   sky=mix(sky,vec3(1.16,.60,.24),gold*.7);
   vec3 bright=mix(vec3(.045,.060,.135),sky*1.24,day);
   bright*=.80+.26*dice+.30*(milk-.5)-.20*smoothstep(.55,.7,smear);
   // A dark pane with a piece of the sky in it, each hung a little differently.
   vec3 back=reflect(v,normalize(n+vec3(dice-.5,milk-.5,0.)*.10));
   vec3 mirror=mix(vec3(.02,.03,.07),mix(vec3(.055,.075,.085),horizonTint(back)*.62,.30+.45*sat(back.y*1.6)),day)*(.82+.36*dice);
   mirror+=mix(vec3(1.05,.55,.18),vec3(.10,.06,.025),day)*mix(.45,1.,lamped)*(.45+.75*dice);
   base=vec3(0.);add=mix(bright,mirror,out_);
   ao=1.;rim=0.;
`
// Slats that run. patchUV.y is metres along the belt, and `run` how far it
// has moved. Painted arrows say which way that is, and turn round with it.
export const beltPaint=/*glsl*/`
   ${near}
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
export interface Paints{bulb:T.ShaderMaterial;ember:T.ShaderMaterial;brick:T.ShaderMaterial;slab:T.ShaderMaterial;iron:T.ShaderMaterial;board:T.ShaderMaterial;pane:T.ShaderMaterial}
// Many things of one kind may each have a shade of their own.
const each=(m:T.ShaderMaterial)=>{m.vertexShader=m.vertexShader.replace('C=color;','C=color;\n#ifdef USE_INSTANCING_COLOR\nC*=instanceColor;\n#endif\n');return m}
export const paints=(u:Fields):Paints=>({
   brick:material(u,brickPaint),slab:material(u,slabPaint),iron:material(u,ironPaint),board:each(material(u,boardPaint)),
   pane:material(u,panePaint),bulb:material(u,bulbPaint),ember:material(u,emberPaint)
})
export const beltPaintOf=(u:Fields,run:T.IUniform,way:T.IUniform)=>{const m=material(u,beltPaint,{run,way});m.fragmentShader='uniform float run,way;\n'+m.fragmentShader;return m}
