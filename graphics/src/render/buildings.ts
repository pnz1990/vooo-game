import * as T from 'three'
import {material} from './surface'
import type {Fields} from './field'
import {sheer} from './shy'

// Building surfaces share world-space pigment and dirt so a
// streak of rust runs from an iron lip down over the brick below it.
export const distanceField=/*glsl*/`float away=distance(cameraPosition,P);`
// A bank of dirt in the coordinates of the world: slow, quick and fine.
const grime=/*glsl*/`
   vec3 an=abs(n);
   vec2 w=an.y>.62?P.xz:an.x>an.z?vec2(P.z,P.y):P.xy;
   vec4 slow=texture(randomField,w*.0137+.31),quick=texture(randomField,w*.083+slow.gb*.05),fine=texture(randomField,w*.47);
   vec3 stroke=brush(w*vec2(.16,.21)+.05*slow.gb)*detail;
`
export const brickPaint=/*glsl*/`
   ${distanceField}${grime}
   vec2 size=vec2(.60,.215);
   // On an arch they stand on edge, and round a column they follow it. What was turned or carved is
   // one piece (Draft.piece): a knob and a flower pot have no joints, a long moulding has one after each stone.
   bool whole=A.y>.5;float high=whole?1.34:.215;
   vec2 g=whole?vec2(.5,patchUV.y/high+.3):A.y<-1.5?patchUV/size:A.y<-.5?patchUV/vec2(.215,.60):w/size;
   vec2 soft=fwidth(g);
   float row=floor(g.y);
   g.x+=.5*mod(row,2.)+.045*sin(row*12.9898);
   vec2 id=vec2(floor(g.x),row),f=g-id;
   float dice=fract(52.9829*fract(dot(id,vec2(.0671106,.1183715)))),other=whole?.5:fract(dice*7.31+id.y*.137);
   float clear=1.-smoothstep(.22,.75,max(soft.x,soft.y));
   vec2 e=min(f,1.-f)*vec2(.60,high);if(whole)e.x=1.;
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
   base=mix(clay,plaster,worn*(whole?.16:.40));
   base=mix(base,mix(vec3(.17,.105,.075),base*.56,.55),joint*(.75-.4*worn));
   base*=1.-.10*smoothstep(.0,.07,e.y*clear)*smoothstep(.09,.0,f.y*high)*clear;
   // Soot from above, damp from below.
   float run=texture(randomField,vec2(w.x*.11,w.y*.006)).g;
   base*=1.-.34*smoothstep(.50,.72,run)*smoothstep(4.,34.,w.y)*(1.-step(.62,an.y));
   base*=mix(.66,1.,smoothstep(-2.,6.5,P.y+2.*slow.g));
   n=normalize(n+vec3(fine.g-.5,0.,fine.b-.5)*.10*clear*detail);
   // Every brick stands a little further out than the next, and has pores.
   float pit=grit(w,near(P,3.,13.)*detail);
   base*=1.+.62*pit;
   n=emboss(n,P,((.009+.007*other)*smoothstep(.002,.026,min(e.x,e.y)+rough_)*(1.-.6*worn)*clear*near(P,8.,26.)+.013*pit)*detail);
   ao=A.x*mix(1.,.86,joint);
   rough=.95;rim=.05;
`
export const slabPaint=/*glsl*/`
   ${distanceField}${grime}
   float pit=grit(w,near(P,3.,13.)*detail),stands=0.;
   if(an.y>.62){
      // Flagstones, dressed by hand. They lie in rows of different depth, no
      // two are as wide as each other, and every one has round corners and a
      // back that many feet have worn.
      vec2 q=w+(quick.rb-.5)*.13;
      float g=q.y/2.7,pair=floor(g),deep=.40+.22*fract(sin(pair*41.3)*17.7),half_=step(deep,g-pair),row=pair*2.+half_;
      float high=2.7*mix(deep,1.-deep,half_),v=2.7*(g-pair-half_*deep);
      float shift=fract(sin(row*12.9898)*437.58)*3.1,cell=(q.x+shift)/3.1,cid=floor(cell),cut=.34+.32*fract(sin(cid*78.233+row*37.7)*437.58),right=step(cut,cell-cid);
      float long_=3.1*mix(cut,1.-cut,right),u=3.1*(cell-cid-right*cut);
      vec2 id=vec2(cid*2.+right,row),mid_=vec2(long_,high)*.5,o=vec2(u,v)-mid_;
      float dice=fract(sin(dot(id,vec2(12.9898,78.233)))*437.585),other=fract(dice*7.31),soft=1.1*max(fwidth(w.x),fwidth(w.y));
      vec2 corner=abs(o)-mid_+.20+.10*other;float in_=-(length(max(corner,0.))+min(max(corner.x,corner.y),0.)-.20-.10*other)+(fine.g-.5)*.035;
      float gap=1.-smoothstep(.022,.050+soft,in_),far_=smoothstep(.10,.55,soft);
      vec3 tone=mix(C*vec3(1.05,1.,.92),C*vec3(.86,.80,.78),smoothstep(.35,.75,dice));
      tone=mix(tone,C*vec3(1.10,.88,.70),step(.86,other)*.7);tone=mix(tone,C*vec3(.80,.86,.74),step(other,.13)*.7);
      base=mix(tone,C*.95,far_*.7)*(.80+.40*stroke.x+.26*(quick.r-.5)+.16*(fine.r-.5));
      float stain=smoothstep(.50,.66,slow.r*.55+quick.g*.45);
      base=mix(base,base*vec3(.74,.66,.60),stain*.55);
      // A chip here and there, and hollows where the water stands.
      base*=1.-.16*smoothstep(.62,.72,fine.b*.5+quick.b*.5)*(1.-far_);
      float back_=smoothstep(.0,.26,in_);
      base*=mix(.70,1.,back_)*(1.+.10*smoothstep(.10,.20,in_)*smoothstep(.36,.20,in_));
      // Earth in the joints, and moss on the earth wherever nobody walks.
      vec3 bed=mix(vec3(.16,.115,.080),vec3(.20,.25,.085),smoothstep(.44,.62,slow.g*.6+quick.b*.4));
      base=mix(base,bed*(.6+.8*fine.g),gap*mix(.92,.40,far_));
      // From near moss is tufts with a dark foot, and creeps over the edge of the stone in tongues.
      float creeps=slow.g*.5+quick.b*.34+.26*(1.-back_)-.67+(.20*(fine.b-.5)+.42*pit)*(1.-far_),wide_=mix(.018,.07,max(far_,1.-near(P,5.,16.)));
      float moss=smoothstep(-wide_,wide_,creeps);
      base*=1.-.34*(1.-smoothstep(.0,.035,abs(in_-.012)))*(1.-far_)*(1.-moss*.6);
      base*=1.-.30*smoothstep(-.10,-.01,creeps)*(1.-moss)*(1.-far_);
      base=mix(base,dye(mix(vec3(.17,.23,.075),vec3(.36,.42,.13),sat(.45+.6*(fine.r-.5)+1.5*pit+2.2*creeps))),moss*.80*(1.-far_*.5));
      n=normalize(n+vec3(sign(o.x)*step(corner.y,corner.x),0.,sign(o.y)*step(corner.x,corner.y))*(1.-smoothstep(.02,.17,in_))*.34*(1.-far_)*(1.-gap)+vec3(fine.g-.5,0.,fine.b-.5)*.12*detail);
      stands=((.024+.012*other)*smoothstep(-.01,.085,in_)+.018*moss+.020*moss*pit)*(1.-far_);
   }else base=C*(.62+.4*quick.g+.4*stroke.x)*mix(.72,1.,smoothstep(-.4,.4,patchUV.y));
   base*=1.+.60*pit;
   n=emboss(n,P,(stands*near(P,9.,30.)+.014*pit)*detail);
   ao=A.x;rough=.93;rim=.05;
`
// Iron, steel, copper and brass. The colour is in the corners.
export const ironPaint=/*glsl*/`
   ${distanceField}${grime}
   float edge=0.,dome=0.;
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
         dome=.55*size*sqrt(max(0.,1.-d*d/(size*size)))*fade;
      }
   }
   base=mix(base,mix(vec3(.21,.082,.035),C,.35)*(.7+.6*quick.r),red*.50);
   base=mix(base,base*1.55+vec3(.035,.026,.016),edge*.62*(1.-.4*red));
   float run=texture(randomField,vec2(w.x*.19,w.y*.011)).r;
   base*=1.-.22*smoothstep(.52,.68,run)*(1.-step(.62,an.y));
   #ifdef BRICK
   // Metal takes its tone from what it faces: brass goes from umber through gold to straw, iron from violet to slate.
   float yellow=smoothstep(2.4,4.,C.r/max(.012,C.b))*smoothstep(.42,.58,C.g/max(.01,C.r));
   float turned=.5+.5*n.y+.55*(slow.g-.5)+.40*(quick.b-.5)+.16*stroke.x,tones=.5*smoothstep(.30,.44,turned)+.5*smoothstep(.62,.80,turned);
   base*=mix(mix(vec3(.80,.78,.92),vec3(1.10,1.15,1.24),tones),mix(vec3(.60,.47,.40),vec3(1.24,1.20,1.10),tones),yellow);
   #endif
   ao=A.x;rough=.80;rim=.12;
   n=normalize(n+vec3(fine.g-.5,0.,fine.b-.5)*.06*detail);
   // Heads of rivets are round, and rust is rough.
   float pit=grit(w,near(P,2.,9.)*detail);
   base*=1.+(.16+.50*red)*pit;
   n=emboss(n,P,(dome*near(P,6.,20.)+(.002+.007*red)*pit)*detail);
`
export const boardPaint=/*glsl*/`
   ${distanceField}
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
   // Fibres run along the board, and its long edges are round.
   float pit=grit(vec2(s.x*.16,s.y*1.9)+dice*3.7,near(P,3.,12.)*detail);
   base*=1.+.58*pit;
   n=emboss(n,P,((.009+.005*dice)*many*smoothstep(.0,.13,min(f,1.-f))*near(P,8.,24.)+.0055*pit)*detail);
   ao=A.x;rough=.95;rim=.08;
`
// Many things of one kind may each have a shade of their own.
const each=(m:T.ShaderMaterial)=>{m.vertexShader=m.vertexShader.replace('C=color;','C=color;\n#ifdef USE_INSTANCING_COLOR\nC*=instanceColor;\n#endif\n');return m}

// Build once per scene. Lighting patches on the resulting materials must
// stay local to the island that owns the uniform set.
export const buildingPaints=(u:Fields)=>({
   brick:material(u,brickPaint),slab:material(u,slabPaint),iron:material(u,ironPaint),board:each(material(u,boardPaint)),
   // For what the lens may pass through, and so has to make way for it: loose
   // crates and slim posts. To ask that of every wall would cost too much.
   crate:each(material(u,sheer+boardPaint)),post:material(u,sheer+ironPaint)
})
