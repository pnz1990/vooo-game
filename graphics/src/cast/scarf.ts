import * as T from 'three'
import {loft} from '../art/loft'
import {Draft} from '../art/mesh'
import {V,up,TAU,mix,smooth,clamp} from '../math'
import type {Fields} from '../render/field'
import {celPaint,weave} from './paint'
const blue=new T.Color(0x2672ae)

// A separate gathered collar, with an embroidered tail sewn under the fold.
function cowl(){
 const b=new Draft()
 loft(b,[
   [.939,.073,.084],[.927,.119,.103],[.914,.151,.123],[.935,.159,.133],
   [.953,.156,.125],[.965,.152,.129],[.989,.154,.123],[1.017,.142,.114],
   [1.035,.113,.104],[1.027,.078,.075],[.995,.072,.071]
 ],0x205a93,{segments:62,steps:3,flatten:.89,
   deform:(v,a,y,t)=>{
      const stream=.014*Math.cos(2*a+t*3.1)+.007*Math.sin(5*a-t*2.8)
      const crease=.005*Math.sin(y*97.+a*1.77)+.004*Math.sin(a*5.0+y*21.)
      v.x+=Math.sin(a)*crease
      v.z+=Math.cos(a)*crease-.014
      v.y+=stream+.012-.032*smooth(.47,.97,Math.cos(a))+.006*Math.sin(a)
   },pigment:(c,a,_,t)=>{c.multiplyScalar(.91+.13*Math.sin(t*19.2+a)+.24*t)},
   mask:(_,y,t)=>[clamp(.89-.29*smooth(.81,1.,t)+.07*Math.cos(137*y)),0,0]})
 loft(b,[[.908,.123,.113],[.91,.148,.134],[.923,.161,.138],[.938,.157,.136],[.946,.149,.121]],
    0x2776ad,{segments:64,steps:3,deform:(p,a)=>{
      p.y+=Math.sin(2*a+.13)*.016+.024*Math.sin(a)-.03*Math.cos(a)
      p.z-=.017
    }})
 return b
}
const woven=/*glsl*/`
   float x=patchUV.x,z=patchUV.y;
   float border=1.-smoothstep(.982,1.,abs(z));
   float ink=.0;
   for(int i=0;i<3;i++){
      vec2 p=vec2((x-.216-float(i)*.283)*5.46,z*.62);
      for(int j=0;j<5;j++){
         float a=6.2831853*float(j)/5.+float(i)*.87;
         vec2 n=vec2(cos(a),sin(a));
         vec2 q=vec2(dot(p,n),dot(p,n.yx*vec2(-1.,1.)));
         float w=.075*pow(max(.0001,sin(3.14159*sat((q.x-.06)*2.99))),.84);
         float mark=1.-smoothstep(.96,1.16,abs(q.y)/max(.001,w));
         ink=max(ink,mark*step(.06,q.x)*step(q.x,.391));
      }
      ink+=1.-smoothstep(.024,.057,length(p));
   }
   base=mix(C,dye(vec3(.984,.854,.61)),sat(ink*.91+.436*(1.-border)));
   spice=.19;wrap=.101;rim=.219;
`

export class Scarf {
 group=new T.Group()
 private fabric
 private collar
 private centers:V[]=[]
 private spine=Array.from({length:36},()=>new V())
 private tangent=new V()
 private lateral=new V()
 private normal=new V()
 private vertex=new V()
 private last=-1
 private readonly rows=35
 private readonly columns=8
 constructor(u:Fields){
    const collar=this.collar=cowl().mesh(celPaint(u,weave),'Gathered collar')
    const b=new Draft(),colour=new T.Color(0x2672ae)
    for(let j=0;j<=this.rows;j++){
       this.centers.push(new V())
       for(let i=0;i<=this.columns;i++){
          const z=i*2/this.columns-1,f=j/this.rows
          b.point(new V(),colour.clone().multiplyScalar(1-.106*Math.abs(z)),f,z,.737+.26*smooth(.0,.29,f))
       }
    }
    b.join(0,this.columns,this.rows)
    this.fabric=b.mesh(celPaint(u,woven),'First Song scarf')
    this.fabric.frustumCulled=false
    const attr=this.fabric.geometry.getAttribute("position") as T.BufferAttribute
    attr.setUsage(T.DynamicDrawUsage)
    this.group.add(collar,this.fabric)
    this.group.position.y=-.871
 }
 reset(){this.last=-1}
 // Another cloth, with every fold as light or dark as it was before.
 dye(cloth:number,edge=cloth){
    this.plain()
    const c=new T.Color(),a=new T.Color(cloth),b=new T.Color(edge),light=(o:T.Color)=>.21*o.r+.72*o.g+.07*o.b,was=light(blue)
    for(const m of [this.collar,this.fabric]){
       const attr=m.geometry.getAttribute('color') as T.BufferAttribute,uv=m.geometry.getAttribute('uv')
       for(let i=0;i<attr.count;i++){
          const k=light(c.fromBufferAttribute(attr,i))/was
          c.copy(m===this.fabric&&Math.abs(uv.getY(i))>.7?b:a).multiplyScalar(clamp(k,.4,1.5))
          attr.setXYZ(i,c.r,c.g,c.b)
       }
       attr.needsUpdate=true
    }
 }
 // As it was woven.
 plain(){
    for(const m of [this.collar,this.fabric]){
       const attr=m.geometry.getAttribute('color') as T.BufferAttribute
       const first=(m.userData.woven??=Float32Array.from(attr.array)) as Float32Array
       attr.array.set(first);attr.needsUpdate=true
    }
 }
 // Where the loose end of it is, in the world.
 end(out:V){return this.group.localToWorld(out.copy(this.centers[this.rows]))}
 update(t:number,wind:number,pace:number,sink:number,yaw:number){
    const {spine,centers,tangent,lateral,normal,vertex,rows,columns}=this
    const attr=this.fabric.geometry.getAttribute('position') as T.BufferAttribute
    const dt=t-this.last
    const snap=dt<=0||dt>.128||this.last<0.
    this.last=t
    const travel=smooth(.217,3.3,pace)
    for(let j=0;j<=rows;j++){
       const f=j/rows,phase=TAU*f
       const angle=travel*f*1.22-yaw*travel*f*.261
       const length=.781*f
       const wave=Math.sin(phase*1.16-t*1.74-.66)*wind
       const windY=(.059*wave+.021*wind*Math.sin(phase*1.86-t*3.15))*Math.sqrt(f)
       const riff=.018*Math.cos(phase*1.36+.81)*f
       const p=spine[j]
       p.x=.037+length*Math.cos(angle)+.009*wave
       p.y=.925+.047*smooth(.112,.489,f)-.046*smooth(.57,.817,f)+.016*Math.sin(phase*1.6+.96)
       p.y+=windY-.076*travel*f+.152*clamp(-sink*.24,-.67,1.13)*f
       p.z=-.135-length*Math.sin(angle)+riff+.017*Math.cos(phase-t*1.62)*wind
       const old=centers[j]
       if(snap)old.copy(p)
       else old.lerp(p,1-Math.exp(-dt*mix(54.,10.,Math.sqrt(f))))
       if(j>0){
          const prev=centers[j-1]
          const step=old.distanceTo(prev)
          old.sub(prev).normalize().multiplyScalar(clamp(step,.751/rows,.844/rows)).add(prev)
       }
    }
    for(let j=0;j<=rows;j++){
       const f=j/rows,phase=TAU*f
       const p=centers[j]
       tangent.subVectors(centers[Math.min(j+1,rows)],centers[Math.max(j-1,0)]).normalize()
       const twist=1.05*Math.sin(phase*1.31-t*1.26+.431)+.79-1.44*smooth(.592,.96,f)
       lateral.copy(up).addScaledVector(tangent,-tangent.y).normalize().applyAxisAngle(tangent,twist)
       normal.crossVectors(tangent,lateral).normalize()
       const width=.061*(.766+.181*Math.sin(phase-.651)+.58*Math.sin(f*2.641))*(1.-.334*smooth(.814,1.,f))
       for(let i=0;i<=columns;i++){
          const s=2*i/columns-1
          vertex.copy(p).addScaledVector(lateral,width*s)
          vertex.addScaledVector(normal,width*(s*s*.17+.143*Math.cos(s*4.61+phase+t*1.417)))
          vertex.addScaledVector(tangent,-.074*Math.max(0.,1.-Math.abs(s+.168))*smooth(.74,1.,f))
          attr.setXYZ(j*(columns+1)+i,vertex.x,vertex.y,vertex.z)
       }
    }
    attr.needsUpdate=true
    this.fabric.geometry.computeVertexNormals()
 }
}
