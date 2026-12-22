import * as T from 'three'
import {V,TAU,clamp} from '../../src/math'
import {Draft} from '../../src/art/mesh'
import {celPaint} from '../../src/cast/paint'
import {texture,type Fields} from '../../src/render/field'
import {ball,entry,lineAt,ring} from '../stage/court'
import {cap} from '../stage/isles'
import {court} from '../stage/terraces'

// The dancing floor: boards of cherry wood laid in rings, a great blossom
// round the pole, and the waltz inlaid in brass. Whatever is about to happen
// on it is painted into the boards by the same shader, so that nothing hovers
// above them: where he swings, where he comes down, where the shock runs, and
// the round shadows of everybody who is too far away for the shadow map.
export interface Glowing{
   arc:{value:T.Vector4[]};arcGlow:{value:T.Vector2[]}
   aim:{value:T.Vector4};aimGlow:{value:number}
   shock:{value:T.Vector4}
   fuses:{value:T.Vector4[]}
   balls:{value:T.Vector4[]}
   heat:{value:number[]}
   trace:{value:number}
   party:{value:number}
}
const from=3.7,span=1.6
export function danceFloor(u:Fields){
   const b=new Draft(),c=new T.Color(1,1,1),cols=96,rows=[0,.5,1.4,2.4,3.4,4.4,5.4,6.4,7.4,7.9,ball.r,ball.r+.05,ball.r+ball.lip*.55,ball.r+ball.lip]
   for(const [j,r] of rows.entries())for(let i=0;i<=cols;i++){
      const a=i/cols*TAU,x=ball.x+Math.cos(a)*r,n=ball.n+Math.sin(a)*r
      // Its lip goes down into the grass all the way round.
      const y=j<11?ball.y:j===11?ball.y-.025:j===12?ball.y-.06:Math.min(ball.y-.09,cap(court,x,n)-.05)
      b.point(new V(x,y,-n),c,r,a,1,j<11?0:1,0,new V(j<11?0:Math.cos(a)*.6,1,j<11?0:-Math.sin(a)*.6).normalize())
   }
   b.join(0,cols,rows.length-1,true)
   // Where the brass line of the waltz runs, for every direction.
   const n=512,data=new Uint8Array(n*4)
   for(let i=0;i<n;i++){const v=clamp((lineAt((i+.5)/n).r-from)/span)*65535;data[i*4]=v>>8;data[i*4+1]=v&255;data[i*4+3]=255}
   const path=texture(data,n,1);path.minFilter=path.magFilter=T.NearestFilter;path.generateMipmaps=false
   const glow:Glowing={arc:{value:[0,1].map(()=>new T.Vector4())},arcGlow:{value:[0,1].map(()=>new T.Vector2())},aim:{value:new T.Vector4()},aimGlow:{value:0},shock:{value:new T.Vector4()},
      fuses:{value:[0,1,2].map(()=>new T.Vector4())},balls:{value:[0,1,2,3,4,5,6].map(()=>new T.Vector4(0,-99,0,.01))},heat:{value:ring.map(()=>0)},trace:{value:0},party:{value:0}}
   const spots=ring.map(o=>`vec3(${o.at.x.toFixed(3)},${o.at.z.toFixed(3)},${o.angle.toFixed(4)})`).join(',')
   const paint=celPaint(u,/*glsl*/`
      const vec3 spots[10]=vec3[10](${spots});
      vec2 o_=P.xz-vec2(${ball.x.toFixed(3)},${(-ball.n).toFixed(3)});
      float r=length(o_),a=atan(-o_.y,o_.x),px=fwidth(r)+.0015,near=smoothstep(.05,.012,px);
      vec4 wide_=texture(randomField,P.xz*.043);
      vec3 stroke=brush(P.xz*.19);
      const vec3 brass=vec3(.70,.475,.17);
      if(A.y<.5){
         float wob=.012*(texture(randomField,P.xz*.61).g-.5);
         // Boards, bent round the pole, every ring of them shifted a little.
         float row=floor((r-2.36)/.585),in_=fract((r-2.36)/.585),many=floor(6.2831853*(row*.585+2.65)/1.55),turn=a/6.2831853*many+rand(vec2(row*7.,3.))*7.,one=floor(turn);
         float id=rand(vec2(one*3.1,row*11.7)),along=fract(turn);
         vec3 g=brush(vec2(turn*.31+id*7.,r*.92+id*3.));
         base=mix(dye(vec3(.715,.545,.39)),dye(vec3(.845,.69,.515)),sat(id*.72+.30*g.r+.26*(wide_.r-.2)));
         base=mix(base,dye(vec3(.80,.55,.455)),.42*step(.80,rand(vec2(id*91.,row))));
         base*=1.+.15*g.g+.05*g.b;
         float seam=min(min(in_,1.-in_)*.585,min(along,1.-along)*(row*.585+2.65)*6.2831853/many)+wob*.4;
         base*=mix(1.,.60,(1.-smoothstep(.006,.014+px,seam))*mix(.45,1.,near));
         base*=1.+.10*smoothstep(.05,.016,seam)*near*smoothstep(.006,.016,seam);
         // Many feet have been here, and most of them in one ring.
         base*=1.+.09*exp(-sq((r-4.5)*1.1));
         // The great blossom round the pole, in rose on cream.
         if(r<2.40){
            float k=a*5./6.2831853-.25,q=abs(fract(k)-.5)*2.,edge=mix(1.98,1.38,pow(q,2.6))-.16*smoothstep(.12,.0,abs(fract(k)-.5));
            float cream_=sat(.5+.9*(wide_.g-.5));
            base=mix(dye(vec3(.83,.735,.60)),dye(vec3(.915,.835,.71)),cream_)*(1.+.12*stroke.r);
            float leaf=1.-smoothstep(-px-.006,px+.006,r-edge+wob);
            vec3 rosy=mix(dye(vec3(.735,.40,.405)),dye(vec3(.885,.60,.575)),sat(r/1.9+.35*stroke.g));
            rosy*=1.-.20*smoothstep(.055,.0,abs(fract(k)-.5)*r*.9)*step(.62,r)*step(r,1.72);
            base=mix(base,rosy,leaf);
            base=mix(base,brass*(1.+.35*stroke.g),1.-smoothstep(.016,.024+px,abs(r-edge+wob)));
            base=mix(base,dye(vec3(.90,.72,.40))*(1.+.3*stroke.r),1.-smoothstep(.62-px,.62+px,r));
            float dots=length(vec2(fract(a*15./6.2831853)-.5,(r-.78)*2.4/r*1.0)*vec2(.42*r,.42*r));
            base=mix(base,dye(vec3(.62,.27,.27)),leaf*(1.-smoothstep(.028,.036+px,dots)));
         }
         float line_=min(min(abs(r-2.36),abs(r-6.86)),min(abs(r-7.02),abs(r-8.06)));
         // Waves of petals run round the brim.
         if(r>7.02&&r<8.06){
            float m=a*30./6.2831853,s=floor((r-7.02)/.26),e=fract(m+.5*mod(s,2.))-.5,h=(r-7.02)-s*.26,w=length(vec2(e*1.66,h));
            vec3 dark=dye(vec3(.545,.265,.235))*(1.+.22*stroke.r+.18*(wide_.b-.5)),light_=dye(vec3(.80,.49,.44))*(1.+.16*stroke.g);
            base=mix(dark,light_,smoothstep(.022+px,.012,abs(w-.235))+.75*smoothstep(.018+px,.010,abs(w-.145)));
         }
         if(r>8.06)base=dye(vec3(.50,.27,.225))*(1.+.2*stroke.r);
         base=mix(base,brass*(1.+.4*stroke.g),1.-smoothstep(.021,.030+px,line_+wob));
         // The waltz: a line of brass from blossom to blossom.
         float lit_=0.;
         if(r>3.1&&r<5.8){
            float f=fract((a-(${entry.toFixed(5)}))/6.2831853),x=f*512.-.5;
            vec4 p0=texelFetch(path,ivec2(int(mod(floor(x),512.)),0),0),p1=texelFetch(path,ivec2(int(mod(floor(x)+1.,512.)),0),0);
            float way=${from.toFixed(2)}+${span.toFixed(2)}*mix(p0.r*255.*256.+p0.g*255.,p1.r*255.*256.+p1.g*255.,fract(x))/65535.,off=abs(r-way)+wob*.5;
            float cord=1.-smoothstep(.030,.040+px,off),done=step(f,trace);
            base=mix(base,brass*(1.05+.4*stroke.g),cord);
            base*=1.-.18*(1.-smoothstep(.040,.070+px,off))*(1.-cord);
            lit_=done*(cord*.9+.35*exp(-off*off*34.))*(.8+.2*sin(t*3.-f*30.));
            for(int i=0;i<10;i++){
               vec2 q=P.xz-spots[i].xy;float d=length(q);
               if(d>.80)continue;
               float an=atan(-q.y,q.x)-spots[i].z,k=an*5./6.2831853,s=abs(fract(k)-.5)*2.,edge=mix(.235,.445,pow(1.-s,.62))-.05*smoothstep(.24,.0,1.-s);
               float disc=1.-smoothstep(.535,.545+px,d),leaf=1.-smoothstep(-.004,.006+px,d-edge),hot=heat[i];
               vec3 bed=dye(vec3(.50,.262,.23))*(1.+.2*stroke.g),rosy=mix(dye(vec3(.86,.47,.49)),dye(vec3(.965,.75,.71)),sat(d*2.1));
               rosy*=1.-.24*smoothstep(.10,.0,1.-s)*step(.15,d);
               base=mix(base,mix(bed,rosy,leaf),disc);
               base=mix(base,brass*1.12,max(1.-smoothstep(.020,.028+px,abs(d-.555)),1.-smoothstep(.085,.095+px,d)));
               lit_=max(lit_,hot*(leaf*.85*(.7+.3*smoothstep(.5,.0,d))+1.1*(1.-smoothstep(.02,.035+px,abs(d-.555)))+.55*exp(-sq(max(0.,d-.50))*30.)*disc*.4));
               // A ring runs out from a note that has just been struck.
               lit_+=sat(hot-1.)*.9*exp(-sq((d-.55-.25*(2.2-hot))*9.));
            }
         }
         add=mix(vec3(1.,.66,.30),vec3(1.,.60,.50),.35)*lit_*mix(1.05,.52,day);
         // Where the one who swings is going to be: a wide stroke of light,
         // brightest along its middle, and it is wiped away behind him.
         for(int i=0;i<2;i++)if(arcGlow[i].x>.001){
            vec4 o=arc[i];vec2 q=P.xz-o.xy;float d=length(q);
            if(abs(d-2.)>.7)continue;
            float way_=o.w<0.?-1.:1.,w=mod((atan(q.x,q.y)-o.z)*way_+.35,6.2831853)-.35,len=abs(o.w);
            float side=smoothstep(.62,.50,abs(d-2.)),ends=smoothstep(-.10,.06,w)*smoothstep(len+.20,len+.08,w),keep=smoothstep(arcGlow[i].y*len-.35,arcGlow[i].y*len+.10,w);
            float comb=.72+.28*smoothstep(.35,.65,fract(w*3.2-t*1.7)),rimmed=smoothstep(.10,.03,abs(abs(d-2.)-.52));
            float on=side*ends*keep*arcGlow[i].x;
            base=mix(base,dye(vec3(.93,.30,.29)),on*sat(.34+.22*comb+.35*rimmed));
            add+=vec3(1.,.27,.17)*on*(.10+.10*comb+.42*rimmed);
         }
         // Where he comes down, filling up while he is in the air.
         if(aimGlow>.001){
            vec2 q=P.xz-aim.xy;float d=length(q)/aim.z,e=px/aim.z,edge=smoothstep(1.+e,1.,d)*smoothstep(.90-e,.93,d),fill=smoothstep(aim.w+.02,aim.w-.02,d),dash=step(.35,fract(atan(q.x,q.y)*2.5464791+t*.6))*smoothstep(.75,.77,d)*smoothstep(.85,.83,d);
            base=mix(base,dye(vec3(.90,.24,.23)),aimGlow*max(edge*.95,max(dash*.8,fill*.42)));
            add+=vec3(1.,.20,.12)*aimGlow*(edge*.55+dash*.3+fill*.13);
         }
         if(shock.w>.001){
            float d=length(P.xz-shock.xy),e=(d-shock.z);
            float crest_=exp(-sq(e*5.2)),tail=smoothstep(-1.15,.0,e)*step(e,.0);
            base=mix(base,dye(vec3(1.,.86,.78)),shock.w*sat(crest_*.95+tail*.32));
            add+=vec3(1.,.70,.58)*shock.w*(crest_*.55+tail*.07);
         }
         for(int i=0;i<3;i++)if(fuses[i].z>.01){
            float d=length(P.xz-fuses[i].xy)/fuses[i].z,e=px/fuses[i].z,edge=smoothstep(1.+e,1.,d)*smoothstep(.90-e,.94,d),fill=smoothstep(fuses[i].w+.02,fuses[i].w-.02,d);
            base=mix(base,dye(vec3(.93,.36,.22)),max(edge*.85,fill*.34));
            add+=vec3(1.,.32,.12)*(edge*.4+fill*.09);
         }
      }else{
         // Stones round the edge, each a little different, moss in the joints.
         float k=a*46./6.2831853,id=rand(vec2(floor(k),5.)),e=min(fract(k),1.-fract(k))*1.17;
         base=mix(dye(vec3(.60,.52,.47)),dye(vec3(.745,.665,.575)),id)*(1.+.3*stroke.r);
         base=mix(base,dye(vec3(.44,.47,.29)),sat(smoothstep(.09,.02,e)+smoothstep(8.62,8.86,r)*.8+.5*(wide_.g-.55)));
         ao=mix(1.,.72,smoothstep(8.5,8.9,r));
      }
      // Everybody's shadow, straight from the sun to the boards.
      float thrown=0.,under=0.;
      for(int i=0;i<7;i++){
         vec3 d=balls[i].xyz-P;float w=balls[i].w,l=dot(d,keyLight),off=length(d-keyLight*l);
         if(l>0.)thrown=max(thrown,1.-smoothstep(w*.90,w*1.03+.004*l,off));
         under=max(under,(1.-smoothstep(w*.2,w*1.25,length(d.xz)))*smoothstep(2.1,.4,d.y));
      }
      base*=mix(vec3(1.),vec3(.635,.60,.735),thrown*.92*mix(.55,1.,day));
      base*=1.-.30*under;
      add*=1.-.55*max(thrown*.4,under);
      // Paper lanterns overhead, once the parasol has opened.
      add+=base*vec3(1.,.60,.34)*party*mix(.42,.05,day)*smoothstep(9.5,3.,r);
      wrap=.10;rim=.10;`,{path:{value:path},...glow} as unknown as Fields)
   paint.fragmentShader='uniform vec4 arc[2],aim,shock,fuses[3],balls[7];uniform vec2 arcGlow[2];uniform float aimGlow,trace,party,heat[10];uniform sampler2D path;\n'+paint.fragmentShader
   const mesh=b.mesh(paint,'Dancing floor')
   return {mesh,glow}
}
