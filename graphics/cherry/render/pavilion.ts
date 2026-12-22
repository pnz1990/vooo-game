import * as T from 'three'
import {V,TAU,mix,noise,rng,up} from '../../src/math'
import {Draft} from '../../src/art/mesh'
import {loft,oval} from '../../src/art/loft'
import {ring,sweep} from '../../src/art/sweep'
import {blossom} from './props'
import {piping} from '../../src/cast/form'
import {celPaint} from '../../src/cast/paint'
import type {Fields} from '../../src/render/field'
import {paper as paper_} from '../stage/court'
import {cap} from '../stage/isles'
import {court,forecourt} from '../stage/terraces'

// The king's own roof: a paper parasol as tall as a house, with twenty ribs.
// Shut, it hangs about its pole like a tent, lit from within, and somebody
// dances inside. Open, it is the ceiling of a ballroom. `open` does the rest.
export const parasolOf=paper_
const facing=Math.atan2(forecourt.x-court.x,-(forecourt.n-court.n))
export function kingsParasol(u:Fields){
   const {ribs,tall,long,shut,wide}=parasolOf,root=new T.Group(),paper=new Draft(),pole=new Draft(),r=rng(6161),c=new T.Color(),open={value:0},glow={value:1},dance={value:new T.Vector4(0,0,0,1)},rows=16,cols=6
   root.name='The king’s parasol';root.position.set(court.x,cap(court,court.x,court.n)-.05,-court.n)
   for(let i=0;i<ribs;i++){
      const k=paper.count
      // A sheet from this rib to the next: how far across, how far out.
      for(let j=0;j<=rows;j++)for(let q=0;q<=cols;q++){const x=q/cols,f=mix(.035,1,j/rows);c.setHex(0xe6cdb2).multiplyScalar(mix(.92,1.03,noise(i*3.1+x*2,f*7)));paper.point(new V(0,1,0),c,x,f,1,(i+.5)/ribs,0)}
      paper.join(k,cols,rows)
      // The rib itself, a little outside, with a ball of brass at its end.
      const e=paper.count
      for(let j=0;j<=rows;j++)for(let q=0;q<=4;q++){const f=mix(.0,1.018,j/rows);c.setHex(j===rows?0xe0ab52:0xb08655).multiplyScalar(q===2?1.12:.8);paper.point(new V((q-2)/2,0,0),c,q/4,f,1,i/ribs,1)}
      paper.join(e,4,rows)
   }
   const paint=celPaint(u,/*glsl*/`
      n=normalize(cross(dFdx(P),dFdy(P)));if(dot(n,cameraPosition-P)<0.)n=-n;
      float f=patchUV.y,inner=0.;
      vec3 seat_=vec3(${court.x.toFixed(2)},${root.position.y.toFixed(2)},${(-court.n).toFixed(2)}),d_=P-seat_;
      if(A.z<.5){
         float hand=texture(randomField,vec2(patchUV.x*.21+A.y*7.,f*.9)).r;
         base*=.90+.16*hand;
         // Sewn onto its ribs, which one sees from above when it is open.
         float seam=min(patchUV.x,1.-patchUV.x)*f*3.2;
         base*=1.-open*(.26*smoothstep(.045,.018,seam)+.10*smoothstep(.34,.0,seam));
         // Three bands in the colours of the waltz, painted with a wide brush.
         float wob=.010*sin(patchUV.x*9.+A.y*40.)+.012*(hand-.5);
         float b1=smoothstep(.945,.952,f+wob),b2=smoothstep(.71,.716,f+wob)*smoothstep(.80,.794,f+wob),b3=smoothstep(.205,.198,f+wob);
         base=mix(base,dye(vec3(.80,.36,.33)),max(b1,b3));
         base=mix(base,dye(vec3(.93,.60,.64)),b2);
         base=mix(base,dye(vec3(.86,.66,.36)),smoothstep(.006,.003,abs(f+wob-.69))+smoothstep(.006,.003,abs(f+wob-.82))+smoothstep(.005,.002,abs(f+wob-.225)));
         // A lamp on the floor shines through, and what it finds on its way is
         // drawn on the paper far too big: round, with a crown, and all alone.
         float az=atan(d_.x,d_.z)-${facing.toFixed(4)}-dance.x,r_=max(.4,length(d_.xz)),s=atan(sin(az),cos(az))*min(r_,2.4),h=d_.y;
         // Two bodies on one stem. They hop in turn, and now and then they
         // change places.
         float who_=9.;
         for(int i=0;i<2;i++){
            float side=i==0?-1.:1.,cx=side*.79*dance.z,hop=max(0.,side*dance.y),q=s-cx,g=h-.35-hop;
            vec2 m=vec2(q,g-1.42);
            float one=length(m*vec2(1.,1.05))-.70+.035*sin(atan(m.x,m.y)*2.);
            one=min(one,max(abs(g-.78)-.42,abs(q)-.46-.34*(1.20-g)));
            one=min(one,min(length(vec2(q-.24,g-.17)*vec2(1.,1.5)),length(vec2(q+.24,g-.17)*vec2(1.,1.5)))-.17);
            float rise=clamp((g-2.02)/1.36,0.,1.);
            one=min(one,max(abs(q+cx*(1.-sqrt(1.-rise)))-.050,abs(g-2.70)-.68));
            if(i==1){float z_=abs(fract(q*3.3+.5)-.5)*2.;one=min(one,max(max(g-2.34-.34*(1.-z_),2.02-g),abs(q)-.36-.16*(g-2.1)));}
            who_=min(who_,one);
         }
         {vec2 m=vec2(s+.42,h-3.86-.35*abs(dance.y));m=mat2(.94,-.34,.34,.94)*m;who_=min(who_,length(m*vec2(1.,2.5+1.2*m.x))-.42);}
         float who=smoothstep(.10,-.06,who_)*dance.w*(1.-open);
         float lamp=lamp_*mix(1.15,.26,day)*mix(.35+.65*exp(-pow(max(0.,(d_.y-3.2))*.16,1.6)),.35,open);
         inner=lamp*(1.-.95*who);
         base=mix(base,dye(vec3(.455,.175,.255))*(.9+.25*hand),who*mix(.72,.90,day));
         // The day comes through as well.
         float through=sat(dot(normalize(P-cameraPosition),sun));
         add=base*(vec3(1.,.66,.40)*inner+vec3(1.,.80,.66)*(.02+.26*through*through)*day*(1.-.8*who));
         wrap=.22;rim=.10;
      }else{rim=.14;add=base*vec3(1.,.62,.34)*.10*lamp_;}`,{open,lamp_:glow,dance},/*glsl*/`
      float f=uv.y,over=mask.z*(uv.x-.5)*2.,bend_=open*(f-.72)*.34,th=mix(${shut.toFixed(4)}+.012*sin(t*.9+mask.y*12.),${wide.toFixed(4)}+.010*sin(t*1.3+mask.y*18.)*(1.-.75*open),open)+bend_;
      float rad=${long.toFixed(3)}*f*sin(th),low=${tall.toFixed(3)}-${long.toFixed(3)}*f*cos(th),step_=${(TAU/ribs).toFixed(6)};
      float az=mask.y*6.2831853;
      if(mask.z<.5){
         // Shut, every sheet folds in between its ribs. Open, it is taut and
         // hangs a little.
         float w0=${long.toFixed(3)}*f*sin(${wide.toFixed(4)})*step_*.5,w1=rad*step_*.5,in_=sqrt(max(0.,w0*w0-w1*w1)),x=uv.x*2.-1.;
         float across=x*step_*.5,k=1.-abs(x);
         rad=max(.17,rad*mix(1.,cos(step_*.5)/max(.2,cos(across)),1.)-min(in_,rad*.74)*k-.02);
         low-=.035*open*k*f;
         az+=across;
      }else{rad+=(.035+.022*(1.-abs(over)))*(1.-open);low-=(.050+.03*(1.-abs(over)))*open;az+=over*.034/max(.12,rad);}
      vec3 q_=vec3(sin(az)*rad,low,cos(az)*rad);
      P=(modelMatrix*vec4(q_,1.)).xyz;`)
   paint.vertexShader='uniform float open;\n'+paint.vertexShader;paint.fragmentShader='uniform float open,lamp_;uniform vec4 dance;\n'+paint.fragmentShader
   const sheet=paper.mesh(paint,'Paper of the king’s parasol');sheet.frustumCulled=false;sheet.userData.noClip=sheet.userData.noShade=true
   // The pole, lacquered red, and a cap of dark cloth tied over the hub.
   sweep(pole,[ring(new V(0,-2.6,0),.19),ring(new V(0,tall*.5,0),.17),ring(new V(0,tall+.1,0),.15)],new T.Color(0xb8503f),{sides:12,divisions:12})
   for(const y of [.34,.42,tall-1.5,tall-1.42])piping(pole,Array.from({length:21},(_,i)=>new V(Math.sin(i*TAU/20)*.19,y,Math.cos(i*TAU/20)*.19)),.028,0xd9a24e,6,1)
   loft(pole,[[-.62,.44,.44],[-.50,.36,.36],[-.14,.22,.22],[.10,.17,.17],[.22,.21,.21],[.30,.12,.12],[.34,0,0]],0x4a3a52,{segments:20,steps:2,origin:new V(0,tall,0),deform:(p,a,y)=>{const e=1+.08*Math.sin(a*8)*Math.max(0,-y);p.x*=e;p.z*=e}})
   piping(pole,Array.from({length:21},(_,i)=>new V(Math.sin(i*TAU/20)*.20,tall+.06,Math.cos(i*TAU/20)*.20)),.030,0xd9a24e,6,1)
   loft(pole,[[.28,.06,.06],[.40,.15,.15],[.58,.17,.17],[.76,.10,.10],[.98,0,0]],0xe0ab52,{segments:16,steps:2,origin:new V(0,tall,0)})
   oval(pole,new V(0,tall+.36,0),.20,.05,.20,0xd9a24e,{segments:16,steps:4})
   for(let i=0;i<5;i++){const a=i*TAU/5+r(-.05,.05),o=new V(Math.sin(a),0,Math.cos(a));blossom(pole,o.clone().multiplyScalar(.40).setY(tall-.5),new V(o.z,0,-o.x),up,.16,0xf6b9c0)}
   const post=pole.mesh(celPaint(u,'rim=.17;base*=.9+.2*brush(P.xy*.7+P.z).r;'),'Pole of the king’s parasol')
   root.add(sheet,post)
   root.userData.open=open;root.userData.glow=glow;root.userData.dance=dance
   return root
}
