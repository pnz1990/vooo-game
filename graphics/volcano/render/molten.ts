import * as T from 'three'
import {V,TAU,clamp,noise,rng,smooth,mix} from '../../src/math'
import {Draft} from '../../src/art/mesh'
import {oval} from '../../src/art/loft'
import {celPaint} from '../../src/cast/paint'
import {material} from '../../src/render/surface'
import type {Fields} from '../../src/render/field'
import type {Fall} from '../../berry/game/company'
import {gully,hall,lake,lava,moat,relief,runs,crack,sea} from '../stage/mountain'

// Slow plates of crust ride a brighter current. The seams between them
// are the light source for everything around, so they go past white.
const melt=/*glsl*/`
   float fall=A.x<.5?1.:0.;
   vec2 q=fall>.5?vec2(patchUV.x*1.1,patchUV.y*.34-t*.31):P.xz*.17+vec2(t*.013,-t*.009);
   float away=distance(P.xz,cameraPosition.xz);
   vec4 slow=texture(randomField,q*.31+vec2(t*.0021,0.));
   vec2 warp=q+(slow.gb-.5)*.62;
   vec4 plates=texture(randomField,warp*.74);
   vec4 fine=texture(randomField,warp*2.3+vec2(0.,t*.011));
   // Far out the plates would repeat. A broader pattern takes over. It is
   // blended in: stretching q itself draws rings around the camera.
   float far=smoothstep(34.,120.,away)*(1.-fall);
   vec2 wide=q*.23;
   vec4 broad=texture(randomField,wide*.31+vec2(t*.0021,.4));
   wide+=(broad.gb-.5)*.62;
   slow=mix(slow,broad,far);
   plates=mix(plates,texture(randomField,wide*.74),far);
   fine=mix(fine,texture(randomField,wide*2.3),far);
   float seam=abs(plates.r+.36*(fine.g-.5)+.22*(slow.r-.5)-.5);
   float crustier=smoothstep(.035,.17,seam);
   float shore=fall>.5?smoothstep(.62,1.,abs(patchUV.x)):1.-smoothstep(.05,.62,A.y);
   float pulse=.88+.12*sin(t*1.1+slow.b*9.)+.4*beat;
   vec3 glowing=mix(vec3(1.,.31,.028),vec3(1.,.72,.2),1.-smoothstep(0.,.05,seam));
   vec3 cooled=mix(vec3(.56,.055,.012),vec3(.93,.19,.02),sat(.35+1.4*(plates.b-.5)+.5*(fine.r-.5)));
   vec3 hot=mix(glowing*1.75,cooled*.92,crustier*(fall>.5?.55:.86));
   hot=mix(hot,vec3(1.75,1.16,.46),shore*.74*(.7+.6*fine.b));
   hot=mix(hot,cooled*(.34+.5*slow.b),smoothstep(70.,210.,away)*(1.-fall));
   base=vec3(0.);rim=0.;
   add=hot*pulse;
`
export const lavaPaint=(u:Fields)=>{
   const m=material(u,melt)
   m.fragmentShader=m.fragmentShader.replace('colour=paintedLight(colour,base,n,P);','')
   return m
}
function pool(b:Draft,x0:number,x1:number,n0:number,n1:number,level:number,size:number,wet=(x:number,n:number)=>relief(x,n)<level+.12){
   const nx=Math.ceil((x1-x0)/size),nz=Math.ceil((n1-n0)/size),ids=new Int32Array((nx+1)*(nz+1)).fill(-1)
   const c=new T.Color(0xff8a2a),up=new V(0,1,0)
   const deep=new Float32Array(ids.length)
   for(let j=0;j<=nz;j++)for(let i=0;i<=nx;i++)deep[i+j*(nx+1)]=Number(wet(x0+i*size,n0+j*size))
   const id=(k:number)=>{
      if(ids[k]>=0)return ids[k]
      const x=x0+k%(nx+1)*size,n=n0+Math.floor(k/(nx+1))*size
      ids[k]=b.count
      b.point(new V(x,level,-n),c,x,n,1,clamp((level-relief(x,n))*.62),0,up)
      return ids[k]
   }
   for(let j=0;j<nz;j++)for(let i=0;i<nx;i++){
      const a=i+j*(nx+1),q=[a,a+1,a+nx+2,a+nx+1]
      if(q.some(k=>deep[k]))b.quad(id(q[0]),id(q[1]),id(q[2]),id(q[3]))
   }
}
// A ribbon of lava down a wall. The path is given from the lip downward.
function cascade(b:Draft,path:V[],width:number,out:V){
   const c=new T.Color(0xffa040),curve=new T.CatmullRomCurve3(path),first=b.count,rows=26,cols=6
   const side=new V(out.z,0,-out.x)
   for(let j=0;j<=rows;j++){
      const f=j/rows,p=curve.getPoint(f)
      const w=width*(1+.16*Math.sin(f*7+1)+.3*f*f)
      for(let i=0;i<=cols;i++){
         const s=i/cols*2-1
         b.point(p.clone().addScaledVector(side,s*w).addScaledVector(out,.3*(1-s*s)+.1*noise(i*1.7,j*.7)),c,s,f*curve.getLength(),0,0,0,out)
      }
   }
   b.join(first,cols,rows)
}
export function molten(u:Fields){
   const root=new T.Group(),mat=lavaPaint(u)
   root.name='Lava'
   const add=(name:string,draw:(b:Draft)=>void)=>{
      const b=new Draft();draw(b)
      const m=b.mesh(mat,name)
      m.userData.noShade=m.userData.noClip=true
      m.geometry.computeBoundingBox()
      root.add(m)
   }
   for(const [i,run] of runs.entries())add('Lava run '+i,b=>pool(b,-63,63,i?22:9,i?37:25.4,run.level,.5,
      (x,n)=>run.path.near(x,n).distance<run.half+.8&&relief(x,n)<run.level+.12))
   add('The hall’s pool',b=>pool(b,-12,18,47,77,hall.level,.45,(x,n)=>Math.hypot(x-hall.x,n-hall.n)<hall.r+.4&&relief(x,n)<hall.level+.12))
   add('Steam lake',b=>pool(b,30,53,77,101,lake.level,.45))
   add('Mine crack',b=>pool(b,-15,-7.8,143.6,153.6,crack.level,.35,(x,n)=>Math.abs(x-crack.x)<3.3&&relief(x,n)<crack.level+.12))
   add('Gully',b=>pool(b,-42,-24,106,115,gully.level,.45,(x,n)=>lava(x,n)===gully.level&&relief(x,n)<gully.level+.12))
   add('Moat',b=>pool(b,-15.5,15.5,84.5,115.5,moat.level,.45,(x,n)=>Math.hypot(x,n-100)<15&&relief(x,n)<moat.level+.12))
   add('Falls',b=>{
      const south=Math.PI/180
      // Two springs in the wall have eaten the gaps in the middle ledge.
      for(const [a,w] of [[219,.95],[248,1.15]] as const){
         const s=Math.sin(a*south),c=Math.cos(a*south),o=new V(s,0,c)
         const at=(r:number,y:number)=>new V(hall.x-s*r,y,-(hall.n-c*r))
         cascade(b,[at(14.9,21.2),at(14.1,21),at(13.75,19.6),at(13.6,14.5),at(13.45,8.1)],w,o)
      }
      // The lake is fed from the crater. So is the gully.
      const wall=(x:number,n:number,dx:number,dn:number,top:number,low:number,w:number)=>{
         const o=new V(dx,0,-dn),pts:V[]=[]
         for(let i=0;i<=5;i++){
            const y=mix(top,low,i/5)
            let r=0
            while(r<13&&relief(x+dx*r,n+dn*r)>y)r+=.12
            pts.push(new V(x+dx*(r+.12),y,-(n+dn*(r+.12))))
         }
         cascade(b,pts,w,o)
      }
      wall(24,89.5,1,0,32,lake.level-.1,1.7)
      wall(-22.5,110.6,-1,0,33,gully.level-.1,1.2)
   })
   // Beyond the foot of the mountain there is nothing but fire.
   const far=new Draft(),c=new T.Color(0xff8a2a),n=36
   for(let j=0;j<=n;j++)for(let i=0;i<=n;i++){
      const bend=(k:number)=>{const f=k/n*2-1;return Math.sign(f)*(Math.abs(f)*140+f*f*560)}
      far.point(new V(bend(i),sea,-(90+bend(j))),c,0,0,1,.5,0,new V(0,1,0))
   }
   far.join(0,n,n)
   const ocean=far.mesh(mat,'The burning sea')
   ocean.userData.noShade=ocean.userData.noClip=true
   root.add(ocean)
   return root
}

// Falling in. A crown of melt, then sparks. The rescue is already on its way.
export class Molten{
   readonly root=new T.Group()
   private crown:T.Mesh
   private drops:T.InstancedMesh
   private pose=new T.Object3D()
   private grains:number[][]=[]
   constructor(u:Fields){
      const b=new Draft(),r=rng(90121),deep=new T.Color(0xe0370a),pale=new T.Color(0xffd257)
      for(let i=0;i<=72;i++){
         const a=TAU*i/72,h=.2+.62*(.5+.5*Math.sin(9*a+Math.sin(4*a)))**3
         for(const [x,y,c] of [[.3,-.1,deep],[.55,.35*h,deep],[.74,h,pale]] as const)b.point(new V(Math.sin(a)*x,y,Math.cos(a)*x),c)
         if(i)for(let k=0;k<2;k++){const j=(i-1)*3+k;b.quad(j,j+3,j+4,j+1)}
      }
      const paint=celPaint(u,'add=base*1.5;diffuseOnly=.6;')
      this.crown=b.mesh(paint,'Crown of melt')
      const d=new Draft();oval(d,new V(),1,1,1,0xffb03a,{segments:7,steps:4})
      this.drops=new T.InstancedMesh(d.geometry(),paint,44)
      this.drops.frustumCulled=false
      for(let i=0;i<44;i++)this.grains.push([r(0,TAU),r(.5,2.1),r(1.9,4.7),r(.03,.085)])
      this.root.add(this.crown,this.drops)
      this.root.visible=false
      this.root.traverse(o=>{o.userData.noShade=true})
   }
   draw(spill?:Fall){
      this.root.visible=!!spill?.water
      if(!spill?.water)return
      const t=spill.age,f=clamp(t/.62)
      this.root.position.copy(spill.at)
      this.crown.scale.set(.6+1.3*f,Math.max(.001,1.5*Math.sin(Math.PI*f)*(1-.4*f)),.6+1.3*f)
      this.grains.forEach(([a,out,up,size],i)=>{
         const y=up*t-4.7*t*t
         this.pose.position.set(Math.sin(a)*out*t,y,Math.cos(a)*out*t)
         this.pose.scale.setScalar(size*smooth(.8,.3,t)*(y>-.1?1:.001))
         this.pose.updateMatrix()
         this.drops.setMatrixAt(i,this.pose.matrix)
      })
      this.drops.instanceMatrix.needsUpdate=true
   }
}
