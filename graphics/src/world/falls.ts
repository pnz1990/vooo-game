import * as T from 'three'
import {Draft} from '../art/mesh'
import {globals,type Fields} from '../render/field'
import {V,rng,mix,smooth} from '../math'

const curtain=globals+/*glsl*/`
varying vec3 P,info;
varying vec2 river;
void main(){
  float s=river.y;
  float release=river.x;
  float head=1.-smoothstep(.0,.84,s);
  float base=smoothstep(.37,2.17,s);
  float reach=abs(release);
  float skirt=1.-smoothstep(.882,1.,reach);
  vec2 w=vec2(release,s-t);
  vec4 grain=texture(randomField,w*vec2(.493,.298));
  vec4 body=texture(randomField,w*vec2(.17,.078));
  float bed=noise2(vec2(release*8.34+body.r,.4*s+.41*t));
  vec4 thread=texture(randomField,w*vec2(2.12,.213)+.046*grain.gr);
  float strand=sat(.53*thread.b+.53*grain.g+.51*body.g+.42*bed-.424);
  float life=info.x;
  float trail=1.-smoothstep(.08,1.,abs(info.z));
  float rip=sin(33.*release+1.4*body.g+1.57*grain.r-1.03*s+base*(.476*thread.b+sin(39.*w.y)));
  float brook=smoothstep(.07,.52,-s);
  float froth=smoothstep(.50,.851,strand+.226*rip-.021*base);
  float spray=smoothstep(.79,.93,thread.r*.62+grain.g*.39+.27*base);
  float glints=smoothstep(.47,.59,grain.g*.88+thread.g*.42);
  float lace=1.-smoothstep(.55,.88,thread.r);
  vec3 muted=dye(vec3(.183,.263,.432));
  vec3 middle=dye(vec3(.379,.486,.682));
  vec3 white=dye(vec3(1.,.993,.989));
  vec3 col=mix(muted,middle,sat(.146+strand+.26*head));
  col=mix(col,white,.742*froth);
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
  }
  col*=mix(vec3(.072,.109,.249),vec3(.978,.993,1.09),day);
  if(a<.004)discard;
  gl_FragColor=vec4(air(col,P),a);
}
`

// Parameter s measures the time since crossing the sill, in seconds.
// Negative values run back up the stream. Gravity stretches the flow texture
// and leaves the water at the same location as the outward-moving wave packets.
export function course(q:number,s:number){
 const r=Math.max(0,s),feed=Math.min(0,s)
 const w=q*(4.46-.49*Math.sin(1.4*r)+.84*smooth(1.25,2.17,r))
 const x=50.69-2.91*feed-4.55*r+w+.84*Math.sin(1.341*feed)
 const y=21.28-4.905*r*r-.19*feed
 const z=-116.32+4.98*feed+4.23*r+.11*w+.22*Math.cos(q*6.5+feed)
 return new V(x,y,z)
}
function waterSheet(u:Fields){
 const r=rng(1976),panel=new Draft(),clear=new T.Color()
 function drop(width:number,center:number,opacity:number,phase:number,offset:number,nx:number,ny:number,river=false){
  const k=panel.count
  const release=r(-.43,1.29)
  for(let j=0;j<=ny;j++){
     const s=river?mix(-6.16,.001,j/ny):mix(-.008,2.19,j/ny)
     const g=Math.max(s,0)
     for(let i=0;i<=nx;i++){
        const a=i/nx*2-1
        const q=center+a*width
        const p=course(q,s)
        const rip=g*.113*Math.sin(q*26+g*2.1+phase)
        p.z+=offset*(.056+g*.61)+.24*rip
        p.x+=rip*.38
        panel.point(p,clear,q,s,opacity,release,a)
     }
  }
  panel.join(k,nx,ny)
 }
 drop(1.23,0,0,0,0,64,68,true)
 drop(1,0,0,0,0,96,42)
 for(let i=0;i<64;i++)drop(r(.003,.051),r(-1.,1.),r(.19,.73),r(0,7),r(.23,1.04),2,25)
 const mesh=panel.mesh(new T.ShaderMaterial({uniforms:u,vertexShader:`
 attribute vec3 mask;
 uniform float t,wind;
 varying vec2 river;
 varying vec3 P,info;
 void main(){
   float g=max(0.,uv.y);
   float slow=uv.x*23.+t*.41;
   float flow=(g-t)*8.;
   vec3 p=position;
   p.z+=g*(.036*sin(slow+flow)+.062*sin(slow*1.51+g*2.));
   p.x+=g*wind*(.124*sin(flow+slow*.434)+.108*mask.x*sin(flow*1.68+mask.y*27.));
   p.y+=.039*sin(flow+slow*.21)*min(1.,abs(uv.y));
   P=p;river=uv;info=mask;
   gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
 }`,fragmentShader:curtain,side:T.DoubleSide,transparent:true,depthWrite:false}),'Silver Threads · stream and fall')
 mesh.material.forceSinglePass=true
 mesh.renderOrder=24
 mesh.userData.noShade=true
 return mesh
}

function atomise(u:Fields){
 const rand=rng(876291)
 const b=new Draft(),white=new T.Color()
 for(let i=0;i<354;i++){
   const mist=i<116
   const q=rand(-1.,1.),s=rand(1.94,2.12)
   const p=course(q,s)
   p.z+=rand(-.65,1.56)
   p.y=rand(-.21,.14)
   const phase=rand(0,1),radius=mist?rand(.85,3.64):rand(.038,.266)
   const k=b.count
   for(const [a,c] of [[-1,-1],[1,-1],[1,1],[-1,1]]){
     b.point(p,white,a,c,phase,radius,mist?1:0)
   }
   b.quad(k,k+1,k+2,k+3)
 }
 const m=new T.ShaderMaterial({uniforms:u,transparent:true,depthWrite:false,vertexShader:`
   attribute vec3 mask;
   varying vec3 P,info;
   varying vec2 st;
   uniform float t,wind;
   void main(){
     float mist=mask.z;
     float life=fract(mask.x+t*mix(1.39,.25,mist));
     float phase=mask.x*443.;
     float rad=mask.y*mix(1.-.6*life,.57+life,mist);
     P=position;
     P.y+=mix(1.77*(1.-.73*mask.x)*4.*life*(1.-life),life*4.72,mist);
     P.z+=life*mix(2.7,4.74,mist)*(.63+.44*cos(phase));
     P.x+=life*(sin(phase)*3.1+wind*1.92);
     vec4 q=viewMatrix*vec4(P,1.);
     q.xy+=rad*uv;
     st=uv;
     info=vec3(life,mask.x,mist);
     gl_Position=projectionMatrix*q;
   }
 `,fragmentShader:globals+`
 varying vec3 P,info;
 varying vec2 st;
 void main(){
    vec4 mist=texture(randomField,st*.084+vec2(info.y,t*.021));
    vec2 p=st+(mist.gb-.5)*.236*info.z;
    float cover=sat(1.-dot(p,p));
    float fade=sin(info.x*3.14159);
    float a=mix(smoothstep(.0,.89,cover)*.52,cover*cover*mix(.021,.139,mist.b),info.z)*fade;
    gl_FragColor=vec4(air(vec3(.544,.641,.883)*mix(.135,1.,day),P),a);
 }
 `})
 const mesh=b.mesh(m,'Atomised water')
 mesh.renderOrder=26
 return mesh
}
export function waterfall(fields:Fields){
 const group=new T.Group()
 group.name='Silver Threads'
 group.add(waterSheet(fields),atomise(fields))
 return group
}
