import * as T from 'three'
import {V,TAU,clamp,noise,rng,smooth,mix} from '../../src/math'
import {Draft} from '../../src/art/mesh'
import {oval} from '../../src/art/loft'
import {melt,plates} from '../../src/render/melt'
import {celPaint} from '../../src/cast/paint'
import {material} from '../../src/render/surface'
import type {Fields} from '../../src/render/field'
import type {Fall} from '../../src/gameplay/company'
import {aeries} from '../stage/aerie'
import {bowl,bowlRadius} from '../stage/gardens'
import {gully,hall,organ,lake,lava,moat,relief,runs,crack,sea} from '../stage/mountain'

// How lava looks and runs. The hand that paints it is shared with the syrup of
// the factory (`src/render/melt.ts`). What is said here is only true up here.
const lava_=melt({
   tones:['vec3(.7,.075,.012)','vec3(1.14,.235,.018)','vec3(1.46,.52,.046)','vec3(1.72,1.,.26)'],
   crust:['vec3(.105,.034,.036)','vec3(.25,.085,.062)'],ember:'vec3(1.15,.2,.022)',
   edge:/*glsl*/`if(P.y>25.&&P.z>9.){
         // The thin spill on a hanging island beads up before it
         // vanishes in the haze. The channels in the walls run full.
         float tail=1.-smoothstep(.72,5.1,P.y-A.z);
         if(rim>.96-.866*tail||c.g+.36*b.r<tail*.93)discard;
      }
      // It wells up out of the rock, so the top of it is round.
      if(rim+.6*smoothstep(.8,0.,lane.y)>.96)discard;`,
   // Heavy as honey: long tongues of it, the hottest in the middle. To the sides it goes red, and skin forms on it.
   pour:/*glsl*/`float strand=texture(randomField,vec2(lane.x*.52+.07*(c.g-.5),lane.y*.058-t*.21)).g*.62+b.r*.38,mid=1.-smoothstep(.10,.92,rim);
      float hotter=.20+.40*mid+1.75*(strand-.5)+.34*(c.g-.5)+.22*smoothstep(1.8,0.,P.y-A.z)+.10*beat;
      hot=mix(vec3(.62,.045,.008),vec3(1.30,.185,.012),smoothstep(.10,.18,hotter));
      hot=mix(hot,vec3(1.95,.50,.030),smoothstep(.34,.41,hotter));
      hot=mix(hot,vec3(2.35,1.10,.16),smoothstep(.60,.68,hotter));
      hot*=.90+.20*c.r;
      slab=smoothstep(.50,.57,a.b*.62+c.b*.38+.16*(1.-mid)-.10*mid)*smoothstep(.6,2.2,lane.y)*smoothstep(.62,.40,hotter);cooled=.35+.5*c.g;`,
   more:/*glsl*/`else if(P.z>45.&&sea<.5){
      vec2 coals=P.xz*.0225+vec2(.0012,-.0027)*t+(a.gb-.5)*.021+(c.rb-.5)*.006;
      vec4 seam=texture(plates,coals);
      float widen=smoothstep(7.,45.,away);
      float edge=seam.r+.053*(c.r-.5);
      float crack=1.-smoothstep(.034+.035*widen,.111+.077*widen,edge);
      hot=mix(vec3(.252,.014,.007),vec3(1.278,.105,.006),sat(.47+.51*(seam.b-.5)+.58*(b.r-.5)));
      hot+=vec3(.694,.13,.012)*exp(-edge*6.);
      hot+=vec3(1.24,.87,.042)*crack;
      slab*=.46;
   }`,
   last:/*glsl*/`// Out at sea the crust closes, and the haze takes the glare off it.
   float off=sea*smoothstep(35.,330.,away);
   hot=mix(hot,mix(vec3(.2,.062,.045),vec3(.86,.21,.035),smoothstep(.55,.72,heat)*.8),off*.82);
   base=vec3(0.);rim=0.;
   add=hot;`
})
export const lavaPaint=(u:Fields)=>{
   u.plates??={value:plates()}
   const m=material(u,lava_)
   m.fragmentShader='uniform sampler2D plates;\n'+m.fragmentShader.replace('colour=paintedLight(colour,base,n,P);','')
   return m
}
type Flow=(x:number,n:number)=>readonly [number,number]
function pool(b:Draft,x0:number,x1:number,n0:number,n1:number,level:number,size:number,wet=(x:number,n:number)=>relief(x,n)<level+.12,flow:Flow=(x,n)=>[x,n]){
   const nx=Math.ceil((x1-x0)/size),nz=Math.ceil((n1-n0)/size),ids=new Int32Array((nx+1)*(nz+1)).fill(-1)
   const c=new T.Color(0xff8a2a),up=new V(0,1,0)
   const deep=new Float32Array(ids.length)
   for(let j=0;j<=nz;j++)for(let i=0;i<=nx;i++)deep[i+j*(nx+1)]=Number(wet(x0+i*size,n0+j*size))
   const id=(k:number)=>{
      if(ids[k]>=0)return ids[k]
      const x=x0+k%(nx+1)*size,n=n0+Math.floor(k/(nx+1))*size
      ids[k]=b.count
      const [s,o]=flow(x,n)
      b.point(new V(x,level,-n),c,s,o,1,clamp((level-relief(x,n))*.62),0,up)
      return ids[k]
   }
   for(let j=0;j<nz;j++)for(let i=0;i<nx;i++){
      const a=i+j*(nx+1),q=[a,a+1,a+nx+2,a+nx+1]
      if(q.some(k=>deep[k]))b.quad(id(q[0]),id(q[1]),id(q[2]),id(q[3]))
   }
}
// A ribbon of lava down a wall. The path is given from the lip downward.
function cascade(b:Draft,path:V[],width:number,out:V){
   const foot=path.at(-1)!.y
   const c=new T.Color(0xffa040),curve=new T.CatmullRomCurve3(path),first=b.count,rows=34,cols=8
   const side=new V(out.z,0,-out.x)
   for(let j=0;j<=rows;j++){
      const f=j/rows,p=curve.getPoint(f)
      const w=width*(1.06+.1*Math.sin(f*7+1)+.42*f**3)
      for(let i=0;i<=cols;i++){
         // Thick in the middle, and its sides run into the rock: a sheet of one thickness would show its edge.
         const s=i/cols*2-1
         b.point(p.clone().addScaledVector(side,s*w).addScaledVector(out,(.20+.34*Math.min(1.2,width))*(1-s*s)-.24*s**4+.26*noise(i*1.7,j*.7)+.3*f**4),c,s,f*curve.getLength(),0,0,foot,out)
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
      (x,n)=>run.path.near(x,n).distance<run.half+.8&&relief(x,n)<run.level+.12,
      (x,n)=>{const s=run.path.near(x,n);return [-s.station,s.distance*Math.sign(n-s.n)]}))
   add('Cauldron',b=>pool(b,-61,-17,-81,-51,bowl.y,.37,
      (x,n)=>bowlRadius(x,n)<1.019&&relief(x,n)<bowl.y+.24,(x,n)=>[x*.47,n*.47]))
   add('The hall’s pool',b=>pool(b,-12,18,47,77,hall.level,.45,(x,n)=>Math.hypot(x-hall.x,n-hall.n)<hall.r+.4&&relief(x,n)<hall.level+.12))
   add('The tuning bowl',b=>pool(b,16,32,62.8,79,organ.level,.3,(x,n)=>Math.hypot(x-organ.x,n-organ.n)<organ.r+.18&&relief(x,n)<organ.level+.18))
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
         // It comes out at the lip. Before that the ground is nearly level, and it would lie across the grass like a plank.
         let lip=0
         while(lip<13&&relief(x+dx*lip,n+dn*lip)>top-.6)lip+=.12
         for(let i=0;i<=5;i++){
            const y=mix(top,low,i/5)
            let r=Math.max(0,lip-.45)
            while(r<13&&relief(x+dx*r,n+dn*r)>y)r+=.12
            pts.push(new V(x+dx*(r+.12),y,-(n+dn*(r+.12))))
         }
         cascade(b,pts,w,o)
      }
      wall(24,89.5,1,0,32,lake.level-.1,1.7)
      wall(-22.5,110.6,-1,0,33,gully.level-.1,1.2)
      // The embankments pour directly into the lava sea below the ferry.
      wall(-61.4,-66.3,1,0,24,bowl.y-.19,1.33)
      wall(-57.8,-79.6,1,0,22.1,sea-.28,.66)
      wall(-6,-48.4,-1,0,24.36,sea-.28,1.34)
      wall(5,-35,-1,0,16.29,sea-.28,1.64)
      wall(-33.21,-53.2,-.61,-.792,14.31,bowl.y-.16,.618)
      wall(-58.6,-25.6,1,0,10.8,sea-.28,1.04)
      wall(-37.1,-80.2,1,0,15.21,sea-.28,.419)
      cascade(b,[new V(-41.3,bowl.y,78.4),new V(-41.3,bowl.y,79.61),new V(-41.3,11.21,80.2),
         new V(-41.3,9.47,80.93),new V(-41.3,4,81.34),new V(-41.3,1,81.58)],1.073,new V(0,0,1))
      for(const island of [aeries[0],aeries[1],aeries[2]]){
         const {x,n,y,r,tail}=island,at=(d:number,h:number)=>new V(x+.61*d*r,y-tail*h,-n+.817*d*r)
         cascade(b,[at(.74,.001),at(1.01,.007),at(1.04,.132),at(1.048,.5),at(1.063,.78)],r*.042,new V(.61,0,.817))
      }
      wall(-78.2,-42.6,0,-1,21.41,sea-.28,1.11)
   })
   // Beyond the foot of the mountain there is nothing but fire.
   const far=new Draft(),c=new T.Color(0xff8a2a),n=36
   for(let j=0;j<=n;j++)for(let i=0;i<=n;i++){
      const bend=(k:number)=>{const f=k/n*2-1;return Math.sign(f)*(Math.abs(f)*140+f*f*560)}
      far.point(new V(bend(i),sea,-(90+bend(j))),c,bend(i),bend(j),1,.8,1,new V(0,1,0))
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
