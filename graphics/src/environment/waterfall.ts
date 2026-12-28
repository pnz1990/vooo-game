import type {Runout} from './water'
import * as T from 'three'
import {Draft} from '../art/mesh'
import {globals,type Fields} from '../render/field'
import {V,rng,mix,smooth} from '../math'

const drift=/*glsl*/`
 uniform vec2 fallBasis;
 uniform float fallSpeed;

 #ifdef BACKLIT
 uniform vec4 fallLamp;
 #endif
 vec2 acrossFall(vec2 shift){
    return mat2(fallBasis.x,-fallBasis.y,fallBasis.y,fallBasis.x)*shift;
 }
`
/** The colours of falling water, from what still holds together to the froth on it, by day and by night: the same for a great
 * fall and for a trickle. `head` is where it comes over the edge. */
export const fallInk=/*glsl*/`
vec3 fallInk(float strand,float froth,float head){
  vec3 col=mix(dye(vec3(.183,.263,.432)),dye(vec3(.379,.486,.682)),sat(.146+strand+.26*head));
  return mix(col,dye(vec3(1.,.993,.989)),.742*froth);
}
vec3 fallLight(vec3 col){return col*mix(vec3(.072,.109,.249),vec3(.978,.993,1.09),day);}
`
const curtain=globals+drift+fallInk+/*glsl*/`
varying vec3 P,info;
varying vec2 river;
void main(){
  float s=river.y;
  float release=river.x;
  float head=1.-smoothstep(.0,.84,s);
  float base=smoothstep(.37,2.17,s);
  float reach=abs(release);
  float skirt=1.-smoothstep(.882,1.,reach);
  vec2 w=vec2(release,s-t*fallSpeed);
  vec4 grain=texture(randomField,w*vec2(.493,.298));
  vec4 body=texture(randomField,w*vec2(.17,.078));
  float bed=noise2(vec2(release*8.34+body.r,.4*s+.41*t));
  vec4 thread=texture(randomField,w*vec2(2.12,.213)+.046*grain.gr);
  float strand=sat(.53*thread.b+.53*grain.g+.51*body.g+.42*bed-.424);
  float life=info.x;
  float trail=1.-smoothstep(.08,1.,abs(info.z));
  // Strands of every width that part and meet again. A sine would be a zebra, wherever one stands beside the lip.
  float part=release+.035*(body.g-.5)*(1.+s)+.012*(grain.r-.5);
  vec4 broadly=texture(randomField,vec2(part*.61,w.y*.031)),finely=texture(randomField,vec2(part*1.93+.4,w.y*.052));
  float rip=clamp(3.1*(broadly.g-.5)+2.5*(finely.r-.5)+.7*(thread.b-.5)+base*.35*sin(39.*w.y+9.*thread.r),-1.,1.);
  float brook=smoothstep(.07,.52,-s);
  float froth=smoothstep(.50,.851,strand+.226*rip-.021*base);
  float spray=smoothstep(.79,.93,thread.r*.62+grain.g*.39+.27*base);
  float glints=smoothstep(.47,.59,grain.g*.88+thread.g*.42);
  float lace=1.-smoothstep(.55,.88,thread.r);
  vec3 col=fallInk(strand,froth,head);
  col+=vec3(.612,.71,.777)*head*head*glints*froth;
  col+=vec3(.53,.365,.187)*pow(glints*strand,3.)*gold*head;
  col=mix(col,vec3(.284,.415,.683),base*.31);
  vec2 upstream=P.xz*vec2(.317,.136)-vec2(-.33,1.)*t*.14;
  vec4 run=texture(randomField,upstream);
  float bright=smoothstep(.481,.834,run.g*.665+body.r*.563);
  vec3 stream=mix(dye(vec3(.126,.357,.42)),horizonTint(normalize(P-cameraPosition)),.083+.443*bright);
  stream+=vec3(.51,.686,.814)*smoothstep(.723,.917,run.r+.29*thread.g+.16*smoothstep(.5,.93,abs(release)));
  col=mix(col,stream,brook);
  float a=skirt*sat(.31+.59*strand+.14*base+.31*head);
  a*=1.-.59*spray*base;
  col+=spray*vec3(.346,.42,.474);
  if(life>.0){
    col=mix(col,vec3(.94,.984,1.16),.53+.44*head);
    float start=smoothstep(info.y,info.y+.30,s);
    a=trail*start*life*sat(.16+lace*.97)*glints*(.45+.55*sin(w.y*20.+release*25.));
    // Thinner than a dot of the picture, a strand would be a dotted line.
    a*=min(1.,.7/max(fwidth(info.z),.001));
  }
  // It does not end where the pool begins: on its last metre it falls apart into the foam.
  a*=1.-smoothstep(FOOT-.085,FOOT+.004,s+.075*(thread.g-.5)+.05*(grain.r-.5));
  #ifdef INK
  // The same light and shade, in another colour.
  col=mix(vec3(dot(col,vec3(.30,.45,.25))),col,.25)*INK*1.12+vec3(.10,.02,.05)*(1.-froth);
  #endif
  col=fallLight(col);
  #ifdef BACKLIT
  // Whoever stands behind it sees a sheet, not the strands it is made of.
  if(life>0.)a*=smoothstep(3.5,8.,length(P-cameraPosition));
  // Something burns behind the water: a glow round it that runs along the
  // strands and is gone before the lip and the foot. All of it lit, a fall is a
  // plank of wood from across a valley.
  float far_=length((P-fallLamp.xyz)*vec3(1.,.80,1.));
  float glow_=fallLamp.w*exp(-far_*far_*.15);
  col*=mix(vec3(1.),vec3(1.34,.86,.58),sat(glow_*1.2));
  col+=vec3(1.34,.47,.11)*glow_*(.16+1.15*strand+.35*froth*lace)*mix(1.05,.6,day);
  #endif
  if(a<.004)discard;
  gl_FragColor=vec4(air(col,P),a);
}
`

export interface Cascade{
   /** Lip of the cliff, in east, height, south. Width is the full sheet. */
   sill:readonly [number,number,number]
   width:number
   /** Metres per second to the right and out of the cliff. */
   launch:readonly [number,number]
   upstream?:readonly [number,number]
   yaw?:number
   skew?:number
   pool?:number
   inletSeconds?:number
   seed?:number
   name?:string
   /** Not every fall is of water: what its light is dyed. */
   ink?:readonly [r:number,g:number,b:number]
   /** Something can burn behind it: then `lamp` says where, and how strongly. */
   backlit?:boolean
}

const gravity=4.905
// Normalise the moving brush strokes to the length of the sheet. Geometry
// follows the real time of flight, including the short section below water.
const referenceTime=Math.sqrt(21.28/gravity)
export class Waterfall{
   readonly widthScale:number
   readonly duration:number
   readonly timeScale:number
   readonly pool:number
   readonly feed:number
   readonly yaw:number
   private readonly cos:number
   private readonly sin:number
   readonly runout:Runout
   readonly lamp=new T.Vector4()
   constructor(readonly plan:Cascade){
      const [x,y,z]=plan.sill
      this.pool=plan.pool??0
      if(!(y>this.pool&&plan.width>0))throw new Error('A waterfall needs positive width and a sill above the pool')
      this.duration=Math.sqrt((y-this.pool)/gravity)
      this.timeScale=this.duration/referenceTime
      this.widthScale=plan.width/8.92
      this.feed=plan.inletSeconds??3
      this.yaw=plan.yaw??0
      this.cos=Math.cos(this.yaw)
      this.sin=Math.sin(this.yaw)
      const [dx,dz]=plan.launch
      this.runout={x:x+(this.cos*dx+this.sin*dz)*this.duration,z:z+(this.cos*dz-this.sin*dx)*this.duration,
         halfWidth:plan.width*.55,yaw:this.yaw,skew:plan.skew??0,spread:this.widthScale}
   }
   /** Across is -1 to 1. Negative seconds follow the headwaters uphill. */
   point(across:number,seconds:number){
      const {plan,cos,sin,widthScale}=this
      const [x,y,z]=plan.sill,[vx,vz]=plan.launch,[ux,uz]=plan.upstream??plan.launch
      const r=Math.max(0,seconds),feed=Math.min(0,seconds)
      const s=r/this.timeScale
      const w=across*(4.46-.49*Math.sin(1.4*s)+.84*smooth(1.25,2.17,s))*widthScale
      const a=ux*feed+vx*r+w+.84*Math.sin(1.341*feed)*widthScale
      const b=uz*feed+vz*r+(plan.skew??0)*w+.22*Math.cos(across*6.5+feed)*widthScale
      return new V(x+cos*a+sin*b,y-gravity*r*r-.19*feed,z+cos*b-sin*a)
   }
   offset(p:V,a:number,b:number){
      p.x+=this.widthScale*(this.cos*a+this.sin*b)
      p.z+=this.widthScale*(this.cos*b-this.sin*a)
   }
   build(fields:Fields){
      const group=new T.Group()
      group.name=this.plan.name??'Waterfall'
      const u={...fields,
         fallBasis:{value:new T.Vector2(this.cos,this.sin).multiplyScalar(this.widthScale)},
         fallSpeed:{value:1/this.timeScale},...(this.plan.backlit?{fallLamp:{value:this.lamp}}:{})}
      group.add(waterSheet(u,this),atomise(u,this))
      return group
   }
}

function waterSheet(u:Fields,fall:Waterfall){
 const r=rng(fall.plan.seed??1976),panel=new Draft(),clear=new T.Color()
 function drop(width:number,center:number,opacity:number,phase:number,offset:number,nx:number,ny:number,river=false){
  const k=panel.count
  const release=r(-.43,1.29)
  for(let j=0;j<=ny;j++){
     const s=river?mix(-fall.feed/fall.timeScale,.001,j/ny):mix(-.008,2.19,j/ny)
     const g=Math.max(s,0)
     for(let i=0;i<=nx;i++){
        const a=i/nx*2-1
        const q=center+a*width
        const p=fall.point(q,s*fall.timeScale)
        const rip=g*.113*Math.sin(q*26+g*2.1+phase)
        fall.offset(p,rip*.38,offset*(.056+g*.61)+.24*rip)
        panel.point(p,clear,q,s,opacity,release,a)
     }
  }
  panel.join(k,nx,ny)
 }
 if(fall.feed>0)drop(1.23,0,0,0,0,64,68,true)
 drop(1,0,0,0,0,96,42)
 for(let i=0;i<64;i++)drop(r(.003,.051),r(-1.,1.),r(.19,.73),r(0,7),r(.23,1.04),2,25)
 const mesh=panel.mesh(new T.ShaderMaterial({uniforms:u,defines:{FOOT:referenceTime.toFixed(4),...(fall.plan.ink?{INK:`vec3(${fall.plan.ink.map(v=>v.toFixed(3)).join()})`}:{}),...(fall.plan.backlit?{BACKLIT:1}:{})},vertexShader:drift+`
 attribute vec3 mask;
 uniform float t,wind;
 varying vec2 river;
 varying vec3 P,info;
 void main(){
   float g=max(0.,uv.y);
   float slow=uv.x*23.+t*.41;
   float flow=(g-t*fallSpeed)*8.;
   vec3 p=position;
   // Whoever looks along the sheet would see its waves fold over each other, and the
   // triangles they are made of. So there it hangs smooth, and the strands do the rest.
   vec2 out_=acrossFall(vec2(0.,1.)),eye_=cameraPosition.xz-p.xz;
   float open_=mask.x>0.?1.:smoothstep(.08,.92,abs(dot(out_,eye_))/max(length(out_)*length(cameraPosition-p),.001));
   if(mask.x<=0.){float rip=(open_-1.)*g*.113*sin(uv.x*26.+g*2.1);p.xz+=acrossFall(vec2(rip*.38,.24*rip));}
   float dz=open_*g*(.036*sin(slow+flow)+.062*sin(slow*1.51+g*2.));
   float dx=g*wind*(.124*sin(flow+slow*.434)+.108*mask.x*sin(flow*1.68+mask.y*27.));
   p.xz+=acrossFall(vec2(dx,dz));
   p.y+=.039*sin(flow+slow*.21)*min(1.,abs(uv.y));
   P=p;river=uv;info=mask;
   gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
 }`,fragmentShader:curtain,side:T.DoubleSide,transparent:true,depthWrite:false}),'Stream and fall')
 mesh.material.forceSinglePass=true
 mesh.renderOrder=24
 mesh.userData.noShade=true
 return mesh
}

function atomise(u:Fields,fall:Waterfall){
 return spray(u,rng((fall.plan.seed??1976)+874315),fall.widthScale,rand=>{
   const q=rand(-1.,1.),s=rand(1.94,2.12)
   const p=fall.point(q,s*fall.timeScale)
   fall.offset(p,0,rand(-.65,1.56))
   p.y=fall.pool+rand(-.21,.14)*fall.widthScale
   return p
 },116,238,{foot:fall.pool,ink:fall.plan.ink})
}

/** Mist that hangs where water comes down, and drops that jump out of it. `size` is 1 under a fall nine metres wide.
 * They drift away from the cliff, or `around`: from the middle to all sides. */
export function spray(u:Fields,rand:ReturnType<typeof rng>,size:number,at:(rand:ReturnType<typeof rng>)=>V,fog=116,drops=238,{around=false,foot=0,ink}:{around?:boolean;foot?:number;ink?:readonly [number,number,number]}={}){
 const b=new Draft(),white=new T.Color()
 if(!('fallBasis' in u))u={...u,fallBasis:{value:new T.Vector2(size,0)}} as Fields
 for(let i=0;i<fog+drops;i++){
   const mist=i<fog,p=at(rand)
   const phase=rand(0,1),radius=mist?rand(.85,3.64):rand(.038,.266)
   const k=b.count
   for(const [a,c] of [[-1,-1],[1,-1],[1,1],[-1,1]]){
     b.point(p,white,a,c,phase,radius*size,mist?1:0)
   }
   b.quad(k,k+1,k+2,k+3)
 }
 const m=new T.ShaderMaterial({uniforms:u,defines:{FOOT:foot.toFixed(3),MIST:ink?`vec3(${ink.map(v=>(v*.86).toFixed(3)).join()})`:'vec3(.544,.641,.883)',...(around?{AROUND:1}:{})},transparent:true,depthWrite:false,vertexShader:drift+`
   attribute vec3 mask;
   varying vec3 P,info;
   varying vec2 st;
   varying float over;
   uniform float t,wind;
   void main(){
     float mist=mask.z;
     float life=fract(mask.x+t*mix(1.39,.25,mist));
     float phase=mask.x*443.;
     float rad=mask.y*mix(1.-.6*life,.57+life,mist);
     P=(modelMatrix*vec4(position,1.)).xyz;
     P.y+=length(fallBasis)*mix(1.77*(1.-.73*mask.x)*4.*life*(1.-life),life*4.72,mist);
     float dz=life*mix(2.7,4.74,mist)*(.63+.44*cos(phase));
     #ifdef AROUND
     vec2 off_=mat3(modelMatrix)[0].xz*position.x+mat3(modelMatrix)[2].xz*position.z;
     P.xz+=length(fallBasis)*(dz*.62*off_/max(length(off_),.01)+vec2(sin(phase),wind)*life*.8);
     #else
     P.xz+=acrossFall(vec2(life*(sin(phase)*3.1+wind*1.92),dz));
     #endif
     vec4 q=viewMatrix*vec4(P,1.);
     q.xy+=rad*uv;
     over=(P.y+rad*(uv.x*viewMatrix[1][0]+uv.y*viewMatrix[1][1])-modelMatrix[3].y-FOOT)/length(fallBasis);
     st=uv;
     info=vec3(life,mask.x,mist);
     gl_Position=projectionMatrix*q;
   }
 `,fragmentShader:globals+`
 varying vec3 P,info;
 varying vec2 st;
 varying float over;
 void main(){
    vec4 mist=texture(randomField,st*.084+vec2(info.y,t*.021));
    vec2 p=st+(mist.gb-.5)*.236*info.z;
    float cover=sat(1.-dot(p,p));
    float fade=sin(info.x*3.14159);
    float a=mix(smoothstep(.0,.89,cover)*.52,cover*cover*mix(.021,.139,mist.b),info.z)*fade;
    // The ground, or the water, would cut it off in a straight line.
    a*=mix(1.,smoothstep(.0,1.6,over),info.z);
    gl_FragColor=vec4(air(MIST*mix(.135,1.,day),P),a);
 }
 `})
 const mesh=b.mesh(m,'Atomised water')
 mesh.renderOrder=26
 return mesh
}
