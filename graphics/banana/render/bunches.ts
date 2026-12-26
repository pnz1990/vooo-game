import * as T from 'three'
import {V,TAU,mix,rng} from '../../src/math'
import {Draft} from '../../src/art/mesh'
import {ring,sweep} from '../../src/art/sweep'
import {material} from '../../src/render/surface'
import type {Fields} from '../../src/render/field'
import {Smith,at,brass,dark,iron} from '../stage/smith'

// What the factory is for. Under the roof a chain goes round and round, and on
// every hook hangs a bunch of bananas on its way from the harbour. It is out of
// everybody's reach, and it has never once stopped.
const high=33.3,apart=3.6,pace=.62
const line=(()=>{
   const p:V[]=[],x0=7,x1=105,a=18.4,b=8.6,r=(a-b)/2,m=(a+b)/2
   for(let i=0;i<=24;i++)p.push(at(mix(x0,x1,i/24),a,high+.14*Math.sin(i*1.1)))
   for(let i=1;i<10;i++){const g=i/10*Math.PI;p.push(at(x1+Math.sin(g)*r,m+Math.cos(g)*r,high))}
   for(let i=0;i<=24;i++)p.push(at(mix(x1,x0,i/24),b,high+.14*Math.sin(i*1.3)))
   for(let i=1;i<10;i++){const g=i/10*Math.PI;p.push(at(x0-Math.sin(g)*r,m-Math.cos(g)*r,high))}
   return p
})()
const starts=(()=>{const s=[0];line.forEach((p,i)=>s.push(s[i]+p.distanceTo(line[(i+1)%line.length])));return s})(),round=starts[line.length]
const bends=line.map((p,i)=>{const l=line.length,a=line[(i+l-1)%l],b=line[(i+1)%l];return p.clone().sub(a).normalize().add(b.clone().sub(p).normalize()).normalize()})
function along(d:number,p:V,way:V){
   d=((d%round)+round)%round
   let a=0,b=line.length
   while(b-a>1){const m=(a+b)>>1;if(starts[m]<=d)a=m;else b=m}
   const s=line[a],e=line[(a+1)%line.length]
   const f=(d-starts[a])/(starts[a+1]-starts[a])
   // Along the rail it turns bit by bit, and not at every joint of it.
   p.lerpVectors(s,e,f);way.lerpVectors(bends[a],bends[(a+1)%line.length],f).normalize()
}
// Two hands of bananas on one stalk, still a little green where they join.
function bunch(){
   const d=new Draft(),r=rng(83),ripe=new T.Color(0xf2be35),from=6
   sweep(d,[ring(new V(0,.05,0),.035),ring(new V(0,-.35,0),.06),ring(new V(.02,-1.02,0),.075),ring(new V(.05,-1.36,.02),.03)],new T.Color(0x7d8a3c),{sides:7,divisions:8,from})
   for(const [y,many,size] of [[-.42,8,1],[-.80,7,.88]] as const)for(let k=0;k<many;k++){
      const g=k/many*TAU+y*3+r(-.12,.12),o=new V(Math.cos(g),0,Math.sin(g)),l=size*r(.92,1.08),at_=(out:number,up:number)=>new V().addScaledVector(o,out*l).setY(y+up*l)
      const c=ripe.clone().multiplyScalar(r(.9,1.08))
      const nodes=[[.04,.0,.045],[.16,-.05,.070],[.33,-.02,.105],[.46,.13,.110],[.52,.32,.085],[.52,.44,.040],[.515,.485,.022]] as const
      sweep(d,nodes.map(([out,up,w])=>ring(at_(out,up),w*l)),c,{sides:7,divisions:10,cavity:.86,bend:1,from})
   }
   return d.geometry()
}
export class Bunches{
   readonly root=new T.Group()
   private fruit:T.InstancedMesh;private hooks:T.InstancedMesh
   private pose=new T.Object3D();private at=new V();private way=new V()
   constructor(u:Fields,metal:T.Material){
      this.root.name='The chain of bananas'
      const many=Math.floor(round/apart),r=rng(29)
      const skin=material(u,/*glsl*/`
         vec3 stroke=brush(vec2(patchUV.x*1.6,patchUV.y*.9)+P.y*.03)*detail;float seam=abs(fract(patchUV.x*5.)-.5);
         // Green where it holds on, and a dry brown tip.
         base=mix(C,vec3(.36,.42,.09),smoothstep(.26,.04,A.y)*step(.001,A.y)*.8);base=mix(base,vec3(.13,.075,.03),smoothstep(.90,.96,A.y));
         base*=(.84+.34*stroke.x)*(1.-.13*smoothstep(.34,.5,seam));thin=.35;rim=.34;rough=.82;ao=A.x;add=base*.10*day;`)
      this.fruit=new T.InstancedMesh(bunch(),skin,many);this.fruit.name='Bunches of bananas'
      const h=new Smith(95);h.drum(new V(-.11,.62,0),new V(.11,.62,0),.13,brass,{sides:12});h.solid(new V(0,.40,0),new V(1,0,0),new V(0,1,0),new V(0,0,1),.045,.24,.045,iron);h.tube([new V(0,.2,0),new V(0,.04,0),new V(.10,-.06,0),new V(.18,.03,0)],.028,dark,{turn:.08,sides:6})
      this.hooks=new T.InstancedMesh(h.geometry(),metal,many);this.hooks.name='Hooks'
      const c=new T.Color();for(let i=0;i<many;i++)this.fruit.setColorAt(i,c.setScalar(r(.92,1.08)))
      for(const m of [this.fruit,this.hooks]){m.frustumCulled=false;m.instanceMatrix.setUsage(T.DynamicDrawUsage);m.userData.noShade=m.userData.loose=true;this.root.add(m)}
      // Two rails, with the hangers that hold them.
      const s=new Smith(96),closed=[...line,line[0],line[1]]
      s.tube(closed.map(p=>p.clone().setY(p.y+.62)),.055,0x3b6d66,{turn:.3,sides:6,steps:1})
      for(let i=0;i<line.length;i+=2){const p=line[i];if(p.x<4||p.x>108)continue;s.drum(p.clone().setY(p.y+.62),p.clone().setY(43),.028,dark,{sides:4,caps:''});s.drum(p.clone().setY(p.y+.58),p.clone().setY(p.y+.76),.09,brass,{sides:8})}
      const rail=s.mesh(metal,'Rail of the bananas');rail.userData.noShade=true;this.root.add(rail)
      this.render(0)
   }
   render(t:number){
      const {pose,at:p,way}=this,n=this.fruit.count
      for(let i=0;i<n;i++){
         along(i*apart+t*pace,p,way)
         pose.position.copy(p);pose.rotation.set(.05*Math.sin(t*1.3+i*1.7),Math.atan2(-way.z,way.x)+i*.9*0,.06*Math.sin(t*1.1+i*2.3),'YXZ');pose.scale.setScalar(1);pose.updateMatrix();this.hooks.setMatrixAt(i,pose.matrix)
         pose.rotateY(i*2.1);pose.scale.setScalar(1.5+.18*Math.sin(i*4.1));pose.updateMatrix();this.fruit.setMatrixAt(i,pose.matrix)
      }
      this.fruit.instanceMatrix.needsUpdate=this.hooks.instanceMatrix.needsUpdate=true
   }
}
