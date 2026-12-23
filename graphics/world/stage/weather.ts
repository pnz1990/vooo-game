import * as T from 'three'
import {V,TAU,clamp,mix,noise,rng,smooth} from '../../src/math'
import {Draft} from '../../src/art/mesh'
import {loft,oval} from '../../src/art/loft'
import {ring,sweep} from '../../src/art/sweep'
import {celPaint} from '../../src/cast/paint'
import {material} from '../../src/render/surface'
import type {Fields} from '../../src/render/field'
import {passage,sites,siteOf,spot,type Site} from './sites'

// Clouds are solid here, like everything else on a model. The sea is laid
// over the picture by depth, and it would drown a veil.
const billow=/*glsl*/`
   vec4 a=texture(randomField,vec2(P.x+P.z*.6+t*.05,P.y*1.3-P.z*.3)*.19);
   vec4 b=texture(randomField,vec2(P.x-P.z*.5,P.y+t*.03)*.67);
   base=mix(C*vec3(.62,.60,.80),C,sat(.50+.60*n.y+.62*(a.r-.5)+.12*(b.g-.5)));
   n=normalize(n+(a.gbr-.5)*.62+(b.gbr-.5)*.22);
   thin=.85;rim=.7;ao=.92;
`
const seat=new T.Matrix4(),turn=new T.Quaternion(),size=new V(),at=new V()
class Puffs{
   readonly mesh:T.InstancedMesh
   constructor(u:Fields,count:number,tint:number,name:string){
      const b=new Draft()
      oval(b,new V(),1,.74,1,tint,{segments:18,steps:12,deform:v=>v.multiplyScalar(1+.24*noise(v.x*2.1+7,v.y*2.4+v.z*2.1)+.09*noise(v.x*5,v.z*5+v.y*4))})
      this.mesh=new T.InstancedMesh(b.geometry(),material(u,billow),count)
      this.mesh.name=name;this.mesh.frustumCulled=false
   }
   put(i:number,p:V,r:number,spin:number,high=1){
      turn.setFromAxisAngle(size.set(0,1,0),spin)
      this.mesh.setMatrixAt(i,seat.compose(p,turn,size.set(r,r*high,r)))
      this.mesh.instanceMatrix.needsUpdate=true
   }
}
// What keeps an island hidden until its turn has come. It parts to all sides.
export class Cover{
   readonly puffs:Puffs
   private list:{p:V;out:V;r:number;spin:number;beat:number}[]=[]
   amount=-1
   constructor(readonly site:Site,u:Fields,tint:number){
      const r=rng(site.x*7+31),{heart:h,wide,high,name}=site,n=46
      this.puffs=new Puffs(u,n,tint,name+' clouds')
      for(let i=0;i<n;i++){
         // Most of them stand before the island, a few behind and above.
         const a=mix(-.25,1.25,i/(n-1))*Math.PI,row=i%3,d=mix(.78,1.04,r())
         const p=new V(h.x+Math.cos(a)*wide*d,mix(.5,high*.92,row/2*r(.7,1))+r(-.3,.5),h.z+Math.sin(a)*wide*.86*d)
         this.list.push({p,out:p.clone().sub(h).setY(r(.6,3)).normalize(),r:r(1.7,3.1)*(row===2?.86:1),spin:r(0,TAU),beat:r(0,TAU)})
      }
   }
   // 1 is shut, 0 is a clear day.
   update(t:number,amount:number){
      this.puffs.mesh.visible=amount>.001
      if(!this.puffs.mesh.visible)return
      this.list.forEach((o,i)=>{
         const f=smooth(0,1,clamp(amount*1.6-.6*(i%7)/6)),drift=(1-f)*11
         this.puffs.put(i,at.copy(o.p).addScaledVector(o.out,drift).add(new V(.3*Math.sin(t*.23+o.beat),.16*Math.sin(t*.31+o.beat*2),0)),o.r*Math.max(.001,f)*(1+.04*Math.sin(t*.4+o.beat)),o.spin+t*.02)
      })
   }
}
// The mountain breathes. Heavy while the Triplets cannot stand still.
export class Smoke{
   readonly puffs:Puffs
   private foot=spot(siteOf('volcano'),-1,40,82)
   constructor(u:Fields){this.puffs=new Puffs(u,18,0xcdb0b4,'Mountain smoke')}
   update(t:number,heavy:number){
      for(let i=0;i<18;i++){
         const f=(t*.028+i/18)%1,s=Math.sin(i*2.7)
         at.set(this.foot.x+f*f*7.5+s*.5*(.3+f),this.foot.y+.4+f*7.2,this.foot.z-f*2.4+Math.cos(i*4.1)*.5)
         this.puffs.put(i,at,(.34+1.9*f)*smooth(0,.12,f)*smooth(1,.62,f)*mix(.62,1.05,heavy)+.001,i*1.7+t*.05,.9)
      }
   }
}
// Notes that rise over an island that has its song back.
export class Tunes{
   readonly root=new T.Group()
   private each:{mesh:T.InstancedMesh;site:Site}[]=[]
   constructor(u:Fields){
      const b=new Draft(),tint=0xffd884
      oval(b,new V(-.09,-.2,0),.12,.085,.05,tint,{segments:12,steps:7,rotation:new T.Quaternion().setFromAxisAngle(new V(0,0,1),.35)})
      sweep(b,[ring(new V(.015,-.18,0),.018),ring(new V(.015,.24,0),.018)],new T.Color(tint),{sides:6,divisions:2})
      sweep(b,[ring(new V(.015,.24,0),.036,.02),ring(new V(.12,.13,0),.03,.02),ring(new V(.17,0,0),.01,.01)],new T.Color(tint),{sides:6,divisions:6})
      const geo=b.geometry(),m=celPaint(u,'add=C*vec3(1.1,.82,.42)*mix(1.25,.6,day);rim=.3;')
      for(const site of sites){
         const mesh=new T.InstancedMesh(geo,m,7)
         mesh.name=site.name+' song';mesh.frustumCulled=false
         this.each.push({mesh,site});this.root.add(mesh)
      }
   }
   update(t:number,song:(o:Site)=>number,camera:T.Camera){
      for(const {mesh,site} of this.each){
         const s=song(site)
         mesh.visible=s>.01
         if(!mesh.visible)continue
         for(let i=0;i<7;i++){
            const f=(t*.05+i/7)%1,a=i*2.4+f*3.1,r=site.wide*(.20+.26*f)
            at.set(site.heart.x+Math.cos(a)*r,site.high*.55+f*site.high*.62+.12*Math.sin(t*2+i),site.heart.z+Math.sin(a)*r*.6+1.2)
            const k=s*smooth(0,.14,f)*smooth(1,.74,f)*1.5+.001
            turn.setFromAxisAngle(size.set(0,0,1),.22*Math.sin(t*1.6+i)).premultiply(camera.quaternion)
            mesh.setMatrixAt(i,seat.compose(at,turn,size.setScalar(k)))
         }
         mesh.instanceMatrix.needsUpdate=true
      }
   }
}
// Petals on the water, from one island to the next. They light up one after
// the other when the way is open.
export class Trail{
   readonly root=new T.Group()
   private legs:{mesh:T.Mesh<T.BufferGeometry,T.ShaderMaterial>;heat:{value:number}}[]=[]
   constructor(u:Fields){
      for(let i=1;i<sites.length;i++){
         const b=new Draft(),n=12,heat={value:0},p=new V()
         for(let k=1;k<n;k++){
            passage(sites[i-1],sites[i],k/n,p)
            p.y=Math.max(.05,p.y-.32)
            for(let q=0;q<5;q++){
               const a=q*TAU/5+k
               oval(b,p.clone().add(new V(Math.cos(a)*.13,.02,Math.sin(a)*.13)),.10,.026,.10,0xffc2c4,{segments:8,steps:4,mask:()=>[1,k/n,0]})
            }
            oval(b,p.clone().add(new V(0,.05,0)),.06,.045,.06,0xffe39a,{segments:8,steps:4,mask:()=>[1,k/n,1]})
         }
         const m=celPaint(u,'float on=smoothstep(A.y-.08,A.y+.02,heat*1.1);base=mix(vec3(luma(base))*vec3(.5,.56,.66),base,on);add=C*on*(.16+A.z*1.5)*(.8+.3*sin(t*2.6-A.y*16.));',{heat})
         m.fragmentShader='uniform float heat;\n'+m.fragmentShader
         const mesh=b.mesh(m,'Petal road') as T.Mesh<T.BufferGeometry,T.ShaderMaterial>
         this.legs.push({mesh,heat});this.root.add(mesh)
      }
   }
   set(i:number,open:number){this.legs[i].heat.value=open}
}
// The seven worlds nobody has mapped in this telling yet. Shapes in the
// mist, in the order of the journey, further away with every one.
export function beyond(u:Fields){
   const root=new T.Group(),b=new Draft(),r=rng(90210)
   const blob=(x:number,y:number,z:number,w:number,h:number,c:number,d=w)=>oval(b,new V(x,y,z),w,h,d,c,{segments:16,steps:9,deform:v=>v.multiplyScalar(1+.06*noise(v.x*.5+x,v.y*.5+v.z*.4))})
   const cone=(x:number,z:number,w:number,h:number,c:number,top=.12)=>loft(b,[[-2,w*1.2,w],[h*.22,w*.82,w*.7],[h*.62,w*.44,w*.4],[h,w*top,w*top],[h+.02,0,0]],c,{segments:14,steps:3,origin:new V(x,0,z),deform:(v,a,y)=>{v.x*=1+.10*Math.sin(3*a+y)}})
   // Banana Factory: chimneys, and the fruit on its roof.
   blob(96,0,-66,13,4,0x8aa06a);for(const [x,h] of [[90,11],[95,15],[101,9.4]])loft(b,[[0,1.7,1.7],[h*.8,1.2,1.2],[h,1.6,1.6],[h+.1,0,0]],0xb98a58,{segments:12,steps:2,origin:new V(x,2,-66)})
   sweep(b,[ring(new V(100,8,-64),.3),ring(new V(104,6.6,-64),1.5),ring(new V(108,8.6,-64),1.4),ring(new V(110,13,-64),.3)],new T.Color(0xe9c04e),{sides:8,divisions:14})
   // Grape Jungle: one great bunch between leaves.
   blob(130,0,-84,15,4.4,0x5e8a58);for(let j=0;j<5;j++)for(let i=0;i<=j;i++)blob(130+(i-j/2)*4.6,6+j*3.7,-84+r(-1,1),2.8,2.8,0x7f63a8)
   blob(122,25,-84,6,1.6,0x6d9a55);blob(139,26,-85,6,1.7,0x6d9a55)
   // Cotton Candy Caverns.
   blob(158,0,-112,17,4,0xc796b4);for(const [x,h,w] of [[147,16,6],[157,24,7.6],[168,18,6.4]])for(let k=0;k<3;k++)blob(x+r(-1,1),h-k*w*.85,-112,w*(1-.14*k),w*.7,0xf2b6cf)
   // Marshmallow Mountains.
   for(const [x,w,h] of [[150,17,24],[172,21,33],[191,15,22]]){cone(x,-170,w,h,0xe9dfe6,.3);blob(x,h-1,-170,w*.36,4.4,0xfffaf0)}
   // Bubble Bottom Bay.
   blob(112,-1,-206,26,5,0x5fa7a4);for(let i=0;i<9;i++)blob(94+i*4.6,7+9*Math.sin(i*.55)+r(0,3),-206+r(-3,3),r(1.6,3.8),r(1.6,3.8),0x9fdce0)
   // Challenger Deep: only its horns are above the water.
   for(const s of [-1,1])sweep(b,[ring(new V(52+s*14,-3,-232),4.4),ring(new V(52+s*18,10,-232),3.2),ring(new V(52+s*13,22,-232),1.8),ring(new V(52+s*5,27,-232),.2)],new T.Color(0x4a6488),{sides:9,divisions:14})
   // The Memory Rift: a ring that broke, and what still floats of it.
   for(let i=0;i<9;i++){const a=.5+i*.56;if(i===3||i===6)continue;sweep(b,[ring(new V(-16+17*Math.cos(a),22+17*Math.sin(a),-250),.5),ring(new V(-16+18*Math.cos(a+.24),22+18*Math.sin(a+.24),-250),2.1),ring(new V(-16+17*Math.cos(a+.46),22+17*Math.sin(a+.46),-250),.4)],new T.Color(0x9a8fc0),{sides:7,divisions:6})}
   blob(-16,-1,-250,24,5,0x8f8ab0)
   const m=material(u,`vec3 far=normalize(P-cameraPosition);float shape=.5+.5*dot(n,keyLight);
      add=mix(C*(.55+.6*shape),horizonTint(far),mix(.62,.82,sat((length(P-cameraPosition)-170.)/330.)));base=vec3(0.);`)
   const mesh=b.mesh(m,'Worlds beyond')
   mesh.userData.noShade=true
   // Too far to be seen from the map, where they would only be in the way.
   mesh.scale.set(1.9,1.55,1.9);mesh.position.z=-66;mesh.position.x=-64
   root.add(mesh)
   return root
}
