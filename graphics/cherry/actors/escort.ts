import * as T from 'three'
import {V,clamp,mix,smooth} from '../../src/math'
import {globals,type Fields} from '../../src/render/field'
import type {Ride} from '../game/terraces'

// The others. When the great crane passes over the crown they come up out of
// the blossom, lead her in a wedge, and turn off before the last climb.
const flock=[0,1,2,3,4,5,6,7].map(i=>{const s=i%2?1:-1,k=i>>1;return {out:new V(s*(5.2+3.7*k),1.7-.25*k+.3*(i%3),9.4-3.5*k),from:new V(s*(4+3.4*k),-6.5-k,20+4*k),late:.10*i+.12*k,pace:1+.05*(i*3%5)}})
// One more flies at the point of the wedge when the great crane stays at home.
flock.push({out:new V(0,1.9,12.6),from:new V(0,-8,24),late:0,pace:1.08})
const span=[.25,.855] as const,joining=2.1
export class Escort{
   readonly mesh:T.InstancedMesh
   private pose=new T.Object3D()
   private since=-1
   private till=-1
   constructor(u:Fields){
      const pos:number[]=[],index:number[]=[],tone:number[]=[]
      const quad=(a:number[],b:number[],c:number[],d:number[],...k:number[])=>{const n=pos.length/3;pos.push(...a,...b,...c,...d);tone.push(...[0,1,2,3].map(i=>k[i]??k[0]));index.push(n,n+1,n+2,n,n+2,n+3)}
      // Body, neck and head, legs, and two wings of five panels each.
      const barrel=(z0:number,z1:number,a:number,b:number,y0:number,y1:number,k0:number,k1:number)=>{for(let i=0;i<6;i++){const f=i*Math.PI/3,g=f+Math.PI/3;quad([Math.sin(f)*a,y0+Math.cos(f)*a,z0],[Math.sin(g)*a,y0+Math.cos(g)*a,z0],[Math.sin(g)*b,y1+Math.cos(g)*b,z1],[Math.sin(f)*b,y1+Math.cos(f)*b,z1],k0,k0,k1,k1)}}
      barrel(-.62,-.15,.02,.15,.04,0,.1,.1);barrel(-.15,.30,.15,.13,0,.02,.1,.1);barrel(.30,.50,.13,.05,.02,.06,.1,.1);barrel(.50,1.02,.05,.034,.06,.05,.1,.9);barrel(1.02,1.18,.034,.055,.05,.06,.9,.9);barrel(1.18,1.26,.055,.03,.06,.05,2,2);barrel(1.26,1.56,.024,.004,.05,.03,3,3)
      for(const s of [-1,1])quad([s*.05,-.02,-.45],[s*.05+.02,-.02,-.45],[s*.05+.015,-.05,-1.15],[s*.05,-.05,-1.15],1)
      const rib=[[.07,.26,-.20],[.42,.30,-.24],[.80,.30,-.30],[1.18,.22,-.36],[1.54,.06,-.40],[1.86,-.16,-.42]]
      for(const s of [-1,1])for(let i=0;i<5;i++){const [x0,a0,b0]=rib[i],[x1,a1,b1]=rib[i+1],m0=mix(a0,b0,.55),m1=mix(a1,b1,.55),dark=i<3?.95:.12;quad([s*x0,.05,a0],[s*x1,.05,a1],[s*x1,.05,m1],[s*x0,.05,m0],.08);quad([s*x0,.05,m0],[s*x1,.05,m1],[s*x1,.05,b1],[s*x0,.05,b0],dark)}
      const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('tone',new T.Float32BufferAttribute(tone,1));g.setIndex(index)
      const m=this.mesh=new T.InstancedMesh(g,new T.ShaderMaterial({uniforms:u,side:T.DoubleSide,vertexShader:/*glsl*/`
         attribute float tone;uniform float t;varying vec3 P;varying float ink,out_;
         void main(){
            float id=float(gl_InstanceID),beat=t*(6.2+.5*sin(id*2.1))+id*1.9,glide=smoothstep(.35,.9,sin(t*.8+id*1.7));
            vec3 p=position;out_=abs(p.x);
            float w=max(0.,out_-.07);
            p.y+=w*mix(.62*sin(beat-w*1.1),.12+.10*w,glide)+w*w*.05;
            p.x*=1.-.06*w*abs(sin(beat));
            p.y-=.09*sin(beat-.5)*(1.-glide);
            ink=tone;P=(modelMatrix*instanceMatrix*vec4(p,1.)).xyz;
            gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);
         }`,fragmentShader:globals+/*glsl*/`
         varying vec3 P;varying float ink,out_;
         void main(){
            vec3 n=normalize(cross(dFdx(P),dFdy(P)));if(!gl_FrontFacing)n=-n;if(dot(n,cameraPosition-P)<0.)n=-n;
            vec3 c=ink>2.5?vec3(.52,.47,.34):ink>1.5?vec3(.75,.25,.21):mix(vec3(.93,.885,.87),vec3(.20,.18,.25),step(.5,ink));
            float key=smoothstep(-.15,.3,dot(n,keyLight));
            c=dye(c)*mix(vec3(.66,.64,.80),vec3(1.10,1.04,.98),key);
            gl_FragColor=vec4(air(c*mix(vec3(.17,.2,.42),mix(vec3(1.),vec3(1.1,.86,.74),gold),day),P),0.);
         }`}),flock.length)
      m.name='Escort';m.frustumCulled=false;m.visible=false;m.userData.noShade=m.userData.noClip=true
      m.instanceMatrix.setUsage(T.DynamicDrawUsage)
   }
   render(t:number,ride?:Ride,alone=false){
      const {mesh:m,pose}=this
      m.count=flock.length-Number(!alone)
      if(!ride){m.visible=false;this.since=this.till=-1;return}
      if(ride.f<span[0]){m.visible=false;this.since=-1;return}
      if(this.since<0||this.since>ride.age){this.since=ride.age;this.till=-1}
      if(ride.f>span[1]&&this.till<0)this.till=ride.age
      const age=ride.age-this.since,left=this.till<0?-1:ride.age-this.till,cs=Math.cos(ride.yaw),sn=Math.sin(ride.yaw)
      m.visible=left<4.5
      if(!m.visible)return
      for(const [i,o] of flock.entries()){
         const k=smooth(0,1,clamp((age-o.late)/joining)),off=Math.max(0,left-o.late),x=mix(o.from.x,o.out.x,k)+.35*Math.sin(t*.9+i)+Math.sign(o.out.x)*off*off*2.6,y=mix(o.from.y,o.out.y,k)+.3*Math.sin(t*1.3+i*2)+off*off*.9,z=mix(o.from.z,o.out.z,k)+.4*Math.sin(t*.7+i*3)-off*2
         pose.position.set(ride.at.x+x*cs+z*sn,ride.at.y+y,ride.at.z+z*cs-x*sn)
         pose.rotation.set(ride.pitch*.8-.25*(1-k)-.12*off,ride.yaw+Math.sign(o.out.x)*.16*off,ride.roll*.7-Math.sign(o.out.x)*.22*Math.min(2,off),'YXZ')
         pose.scale.setScalar(1.12*o.pace*smooth(0,.16,age-o.late)*smooth(4.4,3,Math.max(0,left)));pose.updateMatrix()
         m.setMatrixAt(i,pose.matrix)
      }
      m.instanceMatrix.needsUpdate=true
   }
}
