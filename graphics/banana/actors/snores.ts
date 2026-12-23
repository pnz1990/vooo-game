import * as T from 'three'
import {V} from '../../src/math'
import {Draft} from '../../src/art/mesh'
import {ring,sweep} from '../../src/art/sweep'
import type {Fields} from '../../src/render/field'
import {celPaint} from '../../src/cast/paint'

// Whoever is asleep up there says so: three letters rise over each of them,
// one after the other, and lean with the breath.
const each=3
export class Snores{
   readonly mesh:T.InstancedMesh
   private pose=new T.Object3D()
   constructor(u:Fields,readonly sleepers:readonly {dozed:number;p:V;hit:number}[]){
      const d=new Draft(),c=new T.Color(0xfdf3d6),o=(x:number,y:number)=>new V(x,y,0)
      sweep(d,[o(-.5,.5),o(.1,.52),o(.46,.5),o(.40,.38),o(-.34,-.36),o(-.46,-.5),o(-.1,-.50),o(.5,-.48)].map((p,i)=>ring(p,i===0||i===7?.05:.095,.06)),c,{sides:8,divisions:40})
      this.mesh=new T.InstancedMesh(d.geometry(),celPaint(u,'rim=.1;add=base*(.10+.55*(1.-day));'),Math.max(1,sleepers.length*each))
      this.mesh.name='Snores';this.mesh.frustumCulled=false;this.mesh.count=0;this.mesh.userData.noShade=true;this.mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
   }
   update(t:number,camera:T.Camera,seen:(at:V)=>boolean){
      const {mesh,pose}=this;mesh.count=0
      for(const [i,e] of this.sleepers.entries()){
         if(e.dozed<.8||e.hit>=0||camera.position.distanceToSquared(e.p)>44*44||!seen(e.p))continue
         for(let k=0;k<each;k++){
            const f=(t*.24+k/each+i*.37)%1,s=.05+.17*Math.sqrt(f)
            pose.position.set(e.p.x+.16+.42*f+.07*Math.sin(f*9+i),e.p.y+1.25+1.15*f,e.p.z)
            pose.quaternion.copy(camera.quaternion);pose.rotateZ(.26*Math.sin(f*7+k));pose.scale.setScalar(s*Math.min(1,f*8)*Math.min(1,(1-f)*5));pose.updateMatrix();mesh.setMatrixAt(mesh.count++,pose.matrix)
         }
      }
      mesh.visible=mesh.count>0;mesh.instanceMatrix.needsUpdate=true
   }
}
