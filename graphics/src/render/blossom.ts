import * as T from 'three'
import {V,TAU,clamp,rng} from '../math'
import {Draft} from '../art/mesh'
import {globals,type Fields} from './field'
import {penumbra} from './shadow'
import {sprays as spared} from './shy'
import {faces} from './faces'

// Four sprays of cherry blossom. Red is the light and dark of each petal,
// green how far forward a flower sits, blue its own hue, alpha the cutout.
// Open flowers crowd the middle, loose petals and buds break up the edge.
function sprays(size=512){
   const canvas=document.createElement('canvas'),r=rng(60121)
   canvas.width=canvas.height=2*size
   const c=canvas.getContext('2d')!
   const petal=(l:number,w:number)=>{
      c.beginPath();c.moveTo(0,0)
      c.bezierCurveTo(l*.18,-w*1.05,l*.72,-w*1.2,l*.97,-w*.34)
      c.lineTo(l*.88,0);c.lineTo(l*.97,w*.34)
      c.bezierCurveTo(l*.72,w*1.2,l*.18,w*1.05,0,0);c.fill()
   }
   const ink=(v:number,z:number,h:number)=>{c.fillStyle=`rgb(${clamp(v,0,255)|0},${clamp(z,0,255)|0},${h|0})`}
   for(let k=0;k<4;k++){
      c.save();c.translate((k%2)*size,Math.floor(k/2)*size);c.beginPath();c.rect(2,2,size-4,size-4);c.clip()
      const lobes=Array.from({length:6},(_,i)=>{const a=(i+r(-.3,.3))*TAU/6,d=size*r(.15,.27);return [size/2+Math.cos(a)*d,size/2+Math.sin(a)*d,size*r(.12,.19)]})
      lobes.push([size/2,size/2,size*.2])
      const spots:[number,number,number][]=[]
      for(let i=0;i<150;i++){
         const [x,y,s]=lobes[Math.floor(r(0,lobes.length))],a=r(0,TAU),d=s*Math.sqrt(r())*1.16
         spots.push([x+Math.cos(a)*d,y+Math.sin(a)*d,i/150])
      }
      // Loose petals first, so that whole flowers cover them.
      for(let i=0;i<120;i++){
         const a=r(0,TAU),d=size*r(.26,.485),l=size*r(.026,.05)
         c.save();c.translate(size/2+Math.cos(a)*d,size/2+Math.sin(a)*d);c.rotate(r(0,TAU))
         ink(r(90,215),r(30,120),r(0,255));petal(l,l*r(.26,.42));c.restore()
      }
      for(const [x,y,z] of spots){
         const s=size*r(.036,.062)*(1.1-.25*z),turn=r(0,TAU),squash=r(.55,1),skew=r(0,TAU),hue=r(0,255),light=r(-26,26)
         c.save();c.translate(x,y);c.rotate(skew);c.scale(1,squash);c.rotate(turn)
         for(let i=0;i<5;i++){
            c.save();c.rotate(i*TAU/5)
            ink(96+118*z+light+22*Math.cos(i*TAU/5+turn+skew-1),60+190*z,hue);petal(s,s*.43)
            c.restore()
         }
         ink(70+60*z,60+190*z,hue);c.beginPath();c.arc(0,0,s*.17,0,TAU);c.fill()
         c.restore()
      }
      c.restore()
   }
   const map=new T.CanvasTexture(canvas)
   map.name='Cherry sprays'
   map.wrapS=map.wrapT=T.RepeatWrapping
   map.magFilter=T.LinearFilter;map.minFilter=T.LinearMipmapLinearFilter;map.anisotropy=4
   map.flipY=false
   return map
}

// Clusters of cards on a shell. The normal follows the cluster and, half as
// much, the great form it belongs to, which is what makes a cloud of blossom
// instead of a heap of leaves. mask holds openness, height for the sway, hue.
export interface Puff{at:V;r:number;h:number;light:number;hue:number}
// How much blossom the light has to cross to reach a point, from the zenith
// and from the side the morning comes from.
const rays=[new V(0,1,0),new V(.62,.55,-.56).normalize(),new V(-.3,.8,.5).normalize()]
const share=[.5,.32,.18]
export function openness(p:V,all:readonly Puff[],unit:number){
   let light=0
   for(let i=0;i<3;i++){
      const d=rays[i]
      let through=0
      for(const q of all){
         const k=q.r/q.h,x=p.x-q.at.x,y=(p.y-q.at.y)*k,z=p.z-q.at.z
         const dy=d.y*k,dd=d.x*d.x+dy*dy+d.z*d.z,b=(x*d.x+y*dy+z*d.z)/dd,c=(x*x+y*y+z*z-q.r*q.r*.8)/dd,disc=b*b-c
         if(disc<=0)continue
         const s=Math.sqrt(disc),far=-b+s,near=Math.max(0,-b-s)
         if(far>near)through+=far-near
      }
      light+=share[i]*Math.exp(-through/unit)
   }
   return light
}
export class Bloom extends Draft{
   // Cards that turn towards the eye: they keep to the middle of their spray
   // and their size takes the place of the height for the sway. For flowers
   // one walks between, where a wall is mostly seen along its face.
   facing=false
   // Where no blossom may be, and where its mass gives way to.
   skip?:(p:V)=>boolean
   push?:(p:V)=>void
   constructor(readonly r:ReturnType<typeof rng>){super()}
   add(o:Puff,cards:number,size:number,low=-.62,open?:(p:V)=>number,parent?:Puff){
      const {r}=this,{at,r:rx,h:ry}=o,n=new V(),p=new V(),across=new V(),along=new V(),soft=new V(),big=new V(),up=new V(0,1,0),c=new T.Color(1,1,1)
      for(let i=0;i<cards;i++){
         const y=1-(1-low)*(i+r(.1,.9))/cards,s=Math.sqrt(1-y*y),a=i*2.39996+r(-.3,.3)
         n.set(Math.cos(a)*s,y,Math.sin(a)*s)
         const out=r(.76,1.06),l=size*r(.68,1.28)
         p.copy(at).add(soft.set(n.x*rx*out,n.y*ry*out,n.z*rx*out))
         // Lay the card on the shell, then tip it so the rim is never smooth.
         soft.copy(n);soft.x+=r(-.8,.8);soft.y+=r(-.5,.9);soft.z+=r(-.8,.8);soft.normalize()
         across.crossVectors(Math.abs(soft.y)>.93?new V(1,0,0):up,soft).normalize().applyAxisAngle(soft,r(0,TAU))
         along.crossVectors(soft,across)
         const v=Math.floor(r(0,4)),shade=o.light*(open?open(p):1)*(.76+.24*clamp(.5+.62*n.y+r(-.2,.2))),tint=o.hue+r(-.14,.14),k=this.count
         if(this.skip?.(p))continue
         if(this.facing){
            soft.copy(n);soft.y+=.24
            if(parent){big.copy(p).sub(parent.at);big.x/=parent.r;big.y=big.y/parent.h+.2;big.z/=parent.r;soft.normalize().addScaledVector(big.normalize(),.7)}
            soft.normalize()
            for(const [u,w] of [[-1,-1],[1,-1],[1,1],[-1,1]])this.point(p,c,(v%2+(u*.496+.5))*.5,((v>>1)+(w*.496+.5))*.5,shade,l,tint,soft)
            this.quad(k,k+1,k+2,k+3)
            continue
         }
         for(const [u,w] of [[-1,-1],[1,-1],[1,1],[-1,1]]){
            const q=p.clone().addScaledVector(across,u*l).addScaledVector(along,w*l)
            soft.copy(q).sub(at);soft.x/=rx;soft.y=soft.y/ry+.24;soft.z/=rx;soft.normalize()
            if(parent){big.copy(q).sub(parent.at);big.x/=parent.r;big.y=big.y/parent.h+.2;big.z/=parent.r;soft.addScaledVector(big.normalize(),.7).normalize()}
            this.point(q,c,(v%2+(u*.496+.5))*.5,((v>>1)+(w*.496+.5))*.5,shade,Math.max(0,q.y),tint,soft)
         }
         this.quad(k,k+1,k+2,k+3)
      }
   }
   // The mass inside a cluster. Opaque, so most of the cards behind it are
   // never shaded, and the only part that has to throw a shadow.
   core(b:Draft,o:Puff,share=.8,detail=1,open?:(p:V)=>number,parent?:Puff){
      if(share<=0)return
      const seg=Math.round(11*detail),rows=Math.round(7*detail),first=b.count,p=new V(),n=new V(),big=new V(),c=new T.Color(1,1,1),{r}=this,ph=r(0,9)
      const {at,r:rx,h:ry}=o
      for(let j=0;j<=rows;j++)for(let i=0;i<=seg;i++){
         const a=(i%seg)*TAU/seg,e=Math.PI*(j/rows-.5),s=Math.cos(e)
         n.set(Math.cos(a)*s,Math.sin(e),Math.sin(a)*s)
         const lump=share*(1+.12*Math.sin(a*3+ph+e*2)*s+.08*Math.sin(a*5-ph+e*4)*s)
         p.set(at.x+n.x*rx*lump,at.y+n.y*ry*lump,at.z+n.z*rx*lump)
         this.push?.(p)
         n.y+=.2;n.normalize()
         if(parent){big.copy(p).sub(parent.at);big.x/=parent.r;big.y=big.y/parent.h+.2;big.z/=parent.r;n.addScaledVector(big.normalize(),.7).normalize()}
         b.point(p,c,-1,-1,o.light*(open?open(p):1)*(.62+.28*clamp(.5+.55*n.y)),Math.max(0,p.y),o.hue,n)
      }
      b.join(first,seg,rows,true)
   }
}

const vertex=/*glsl*/`
 attribute vec3 mask;
 varying vec3 P,N,A,C;
 varying vec2 st;
 uniform float t,wind;
 // Both passes have to land on the very same depth.
 invariant gl_Position;
 void main(){
   vec4 pos=vec4(position,1.);
   vec3 n=normal;
   float unit=1.;
   C=vec3(1.,.5,0.);
   #ifdef USE_INSTANCING
    pos=instanceMatrix*pos;
    n=mat3(instanceMatrix)*n;
    unit=length(instanceMatrix[1].xyz);
   #endif
   #ifdef USE_INSTANCING_COLOR
    C=instanceColor;
   #endif
   st=uv;A=mask;
   P=(modelMatrix*pos).xyz;
   N=normalize(mat3(modelMatrix)*n);
   #ifdef FACING
   {
      vec3 look=P-cameraPosition;
      float away=length(look),dice=fract(sin(dot(position,vec3(12.99,78.2,37.7)))*4375.5),roll=dice*6.283;
      look/=away;
      // What grows on the far side of its heap is hidden by it, and from afar
      // the heap itself wears the same flowers: there only its rim needs
      // sprays. Without this they would lie fifty deep along a wall.
      float face=-dot(N,look),far=smoothstep(8.,22.,away),thin=far*mix(.36,.9,smoothstep(.05,.55,face));
      float size=mask.y*smoothstep(-.34,-.06,face)*step(thin,fract(dice*7.13))*(1.+.18*far);
      // Every spray has a turn of its own and keeps it.
      vec2 corner=step(.5,fract(uv*2.))*2.-1.;
      corner=mat2(cos(roll),-sin(roll),sin(roll),cos(roll))*corner*size;
      vec3 right=normalize(vec3(-look.z,1e-4,look.x)),high=cross(right,look);
      P+=right*corner.x+high*corner.y;
      N=normalize(N+(right*corner.x+high*corner.y)*.22);
      unit=9./max(.01,mask.y);
   }
   #endif
   float phase=t*1.31-dot(P.xz,vec2(.31,.13));
   float sway=.05*sin(phase)+.036*sin(phase*.53+P.y*.2);
   float beat=sin(P.x*3.1+P.z*2.3+t*2.9)*step(0.,uv.x);
   float free=min(mask.y*unit,9.)*.42;
   P+=vec3(sway+.014*beat,.02*beat,.5*sway)*wind*free;
   gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);
 }`
// How much of a spray is there at all, seen from here. Both passes ask.
const trim=spared+/*glsl*/`
 // From afar one does not count flowers. A painter dabs them in with a wide brush, and so the picture of a spray is
 // looked up coarser the further away it stands: what is left are strokes, not specks.
 float dabbed(vec3 p){return smoothstep(7.,48.,distance(cameraPosition,p));}
 vec4 spray(){
   float wide_=dabbed(P);
   // What stands before the lens, or on its edge, draws together towards its middle.
   vec2 middle=(floor(st*2.)+.5)*.5,off=(st-middle)/max(.02,spared(P,st,middle,.248));
   vec4 s=nearer(sprig,middle+off,1.7*wide_);
   // Small mips lose their holes, large ones their edges. Keep both.
   float a=s.a*(1.+.22*sat((fwidth(st.x)*1024.-1.)*.5)+.16*wide_)*step(max(abs(off.x),abs(off.y)),.249);
   return vec4(s.rgb,a);
 }`
// Flowers one walks between lie ten deep over each other. There the outlines
// go first, and then every flower is painted once, not ten times.
const outline=/*glsl*/`
 uniform sampler2D sprig;
 uniform vec4 followTarget;
 uniform float isMirror;
 varying vec2 st;
 varying vec3 P;
 float sat(float x){return clamp(x,0.,1.);}
 vec4 nearer(sampler2D s,vec2 p,float by){return texture(s,p,by);}
 ${trim}
 void main(){
   if(spray().a<.42)discard;
   gl_FragColor=vec4(0.);
 }`
// Four tones of gouache, from the violet inside of the crown to the cream
// where the sun comes through. The instance colour is light, warmth, and
// how much of a young red leaf shows between the flowers. A spray is cut out
// of its card; the mass inside a cluster never drops a pixel, so that it can
// hide what is behind it before anybody has painted that.
export type Inks=readonly (readonly [number,number,number])[]
const rose:Inks=[[.520,.312,.415],[.660,.398,.468],[.80,.47,.565],[.88,.555,.585],[.968,.715,.745],[.992,.782,.755],[1.02,.906,.868],[.17,.058,0]]
export const laurel:Inks=[[.17,.235,.205],[.245,.295,.19],[.325,.41,.235],[.43,.47,.225],[.55,.60,.29],[.66,.655,.30],[.83,.80,.45],[.10,.10,0]]
const colour=globals+penumbra+faces+/*glsl*/`
 uniform sampler2D sprig;
 uniform float grandeur;
 uniform vec3 inks[8];
 varying vec2 st;
 varying vec3 P,N,A,C;
 ${trim}
 #ifdef GHOST
 uniform float ghost;
 #endif
 void main(){
   #ifdef GHOST
   if(ghost>.004&&texture(randomField,P.xz*.21+P.y*vec2(.19,.27)).g<mix(.22,1.02,ghost))discard;
   #endif
   vec3 toP=P-cameraPosition;
   float reach=length(toP);
   vec4 s=vec4(1.);
   vec2 dab=P.xz*.31+P.y*vec2(.23,.37);
   // Heaps and patches are laid from the side the crown shows: on one slanted sheet they would run down its slopes in streaks.
   Faces heap_=facesOf(P,normalize(N),dFdx(P),dFdy(P));
   #ifndef MASS
   s=spray();
   #ifndef FACING
   if(s.a<.42)discard;
   #endif
   #else
      // The mass is covered with the same flowers. The first coat sits in the
      // corners the sprays of the last one leave empty, and between them one
      // looks into the dark. Laid on along the surface as it is, not as it is
      // lit, or the flowers would run into streaks.
      vec3 w=abs(normalize(cross(dFdx(P),dFdy(P))+vec3(0.,1e-9,0.)));
      vec2 q=(w.y>.62?P.xz:w.x>w.z?P.zy:P.xy)/(3.1*mix(1.,grandeur,.42));
      float wide_=dabbed(P);vec4 one=nearer(sprig,q,1.3*wide_),two=nearer(sprig,q.yx*1.31+vec2(.37,.71),1.3*wide_),under=nearer(sprig,q+.25,1.3*wide_);
      vec3 pile=mix(mix(vec3(.16,.14,.5),vec3(.42,.36,.5),wide_),under.rgb*vec3(.70,.6,1.),smoothstep(.3,.6,under.a));
      pile=mix(pile,two.rgb*vec3(.80,.7,1.),smoothstep(.3,.6,two.a));
      pile=mix(pile,one.rgb,smoothstep(.3,.6,one.a));
      s.rgb=mix(pile,texture(randomField,dab*.55).gbr,.16);
      // From afar the flowers run into one flat tone. Bunches of them keep
      // apart, or the mass would show the planes it is made of.
      float heaps=smoothstep(9.,30.,reach)*((lay(randomField,heap_,.26,vec2(0.)).g-.5)*.62+(lay(randomField,heap_,.71,vec2(.37)).b-.5)*.5);
   #endif
   // There the great forms take over from the single flower: lit from above, dark below, in patches with an edge.
   float calm=dabbed(P);
   s.r=mix(s.r,.57+.46*(s.r-.57),calm);
   vec4 patch_=lay(randomField,heap_,mix(.130,.071,step(4.,grandeur)),vec2(0.));
   vec3 form=normalize(N);
   vec3 dir=toP/max(.001,reach);
   vec3 n=normalize(N+vec3(s.r-.5,s.g-.5,s.b-.5)*.5);
   vec3 stroke=brush(dab*.17/grandeur)*detail;
   float seen=shadeAt(P+keyLight*mix(.2,1.6,step(4.,grandeur)),n);
   float facing=dot(n,keyLight)+.2*stroke.x+.24*(s.g-.5);
   float through=sat(dot(dir,keyLight));
   float open=sat(A.x*1.06+.12*n.y+.2*(s.r-.5));
   float key=smoothstep(-.18,.62,facing)*(.34+.66*seen);
   float tone=sat(-.02+calm*(.16*form.y+.30*(patch_.g-.5)+.03)+.52*open+.56*key*mix(.35,1.,open)+.27*(s.r-.45)+.1*stroke.y);
   #ifdef MASS
   // Where the sprays leave it bare it must not stand there like a dark ball.
   tone+=.34*heaps+.12*calm;
   #endif
   // In full sun only the heaps that look at it go up to the cream. All else keeps its pink, or the crown is one pale cloud.
   tone=mix(tone,min(tone,.50+.36*smoothstep(.15,.9,dot(form,keyLight))+1.15*(patch_.g-.5)+.30*(s.r-.57)),smoothstep(5.,26.,reach));
   #ifdef MASS
   tone=max(tone,.32*calm);
   #endif
   // Close by, one flower throws its shade on the next.
   #ifdef FACING
   tone=tone*.84+.30*(s.r-.6);
   #else
   tone=mix(tone*.80+.34*(s.r-.6),tone,smoothstep(16.,52.,reach));
   #endif
   vec3 deep=mix(inks[0],inks[1],s.b),mid=mix(inks[2],inks[3],sat(s.b+A.z)),lit=mix(inks[4],inks[5],sat(s.b+A.z)),hot=inks[6];
   vec3 ink=mix(deep,mid,smoothstep(mix(.16,.23,calm),mix(.44,.39,calm),tone));
   // The sea of clouds lights the underside of a great crown, softly.
   float lift=sat(-n.y*.75+.35)*step(4.,grandeur)*day;
   ink=mix(ink,mix(vec3(.695,.445,.500),vec3(.912,.672,.682),smoothstep(.30,.78,s.r)),lift*.8*(1.-smoothstep(.3,.6,tone)));
   ink=mix(ink,lit,smoothstep(mix(.43,.49,calm),mix(.70,.64,calm),tone));
   ink=mix(ink,hot,smoothstep(mix(.74,.78,calm),mix(.98,.93,calm),tone)*(.5+.5*s.r));
   #ifdef MASS
   // The full sun and the deep shade would swallow what is painted on it.
   ink*=.80+.36*s.r+.10*heaps;
   #endif
   ink=mix(ink,ink*vec3(1.07,.945,.86),.8*C.g*key);
   // Young bronze leaves deep between the flowers.
   ink=mix(ink,vec3(.46,.29,.27),C.b*smoothstep(.62,.9,s.b)*smoothstep(.5,.2,s.g));
   // Thin clusters glow salmon when the sun stands behind them.
   float edge=pow(through,3.)*(.35+.65*open)*(.3+.7*seen);
   ink+=inks[7]*edge*sunlight*day;
   vec3 dusk=mix(vec3(1.),vec3(1.09,.86,.86),gold);
   vec3 c=dye(ink*mix(.86,1.03,C.r))*mix(mix(vec3(.13,.145,.34),vec3(.21,.225,.43),key),dusk*mix(vec3(.83,.80,.90),vec3(1.06,1.01,.965),key),day);
   c=paintedLight(c,dye(ink)*.8,n,P);
   gl_FragColor=vec4(air(c,P),0.);
 }`
// A crown with a `ghost` can be brushed away while it stands in the picture.
export function blossoms(u:Fields,grandeur=1,{facing=false,inks=rose,ghost}:{facing?:boolean;inks?:Inks;ghost?:{value:number}}={}){
   // Collision tests build the same trees without a canvas or a renderer.
   u.sprig??={value:typeof document==='undefined'?null:sprays()}
   const uniforms={...u,grandeur:{value:grandeur},inks:{value:inks.map(o=>new V(...o))},...ghost?{ghost}:{}},veiled:Record<string,number>=ghost?{GHOST:1}:{},of=(fragmentShader:string,defines:Record<string,number>,more:T.ShaderMaterialParameters={})=>
      new T.ShaderMaterial({uniforms,vertexShader:vertex,fragmentShader,side:T.DoubleSide,defines,...more})
   return {
      spray:facing?of(colour,{FACING:1},{depthFunc:T.EqualDepth,depthWrite:false}):of(colour,{...veiled}),
      mass:of(colour,{MASS:1,...veiled}),
      outline:of(outline,{FACING:1},{colorWrite:false})
   }
}
