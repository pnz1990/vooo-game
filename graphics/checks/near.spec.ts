import {describe,it,expect} from 'vitest'
import * as T from 'three'
import {FollowCamera} from '../src/camera/follow'
import {Near} from '../src/camera/near'
import {lean} from '../src/render/shy'
import {V} from '../src/math'

const paint=()=>new T.ShaderMaterial({vertexShader:'void main(){gl_Position=projectionMatrix*vec4(position,1.);}',fragmentShader:'void main(){}'})
const box=(w:number,h:number,d:number,at:V,m:T.Material=paint())=>{const o=new T.Mesh(new T.BoxGeometry(w,h,d),m);o.position.copy(at);return o}
const north=new V(0,0,-1)
function stand(...things:T.Object3D[]){
   const scene=new T.Scene(),lens=new T.PerspectiveCamera(49,16/9,.045,1850);scene.add(...things);scene.updateMatrixWorld(true)
   const near=new Near(scene,lens,[new V()]);near.finish()
   return {near,scene,lens,sees:(eye:V,ahead=north)=>{near.gather(eye,1.05);return near.fills(eye,ahead)}}
}

describe('What stands right before the lens',()=>{
   it('is known without being told, for as far as a step',()=>{
      const {sees}=stand(box(4,.7,.3,new V(0,2,-3)))
      expect(sees(new V(0,2,-2.3))).toBe(1)
      // From two steps off it is a beam in the picture, and no picture of a beam.
      expect(sees(new V(0,2,0))).toBe(0)
      // Behind the lens, or below it.
      expect(sees(new V(0,2,-3.6))).toBe(0)
      expect(sees(new V(0,3.4,-2.3))).toBe(0)
   })
   it('is not the inside of a rock: that is not drawn',()=>{
      const rock=box(1.4,1.4,1.4,new V(0,2,0)),{sees}=stand(rock),both=paint();both.side=T.DoubleSide
      expect(sees(new V(0,2,0))).toBe(0)
      expect(sees(new V(0,2,1.3))).toBe(1)
      expect(stand(box(1.4,1.4,1.4,new V(0,2,0),both)).sees(new V(0,2,0))).toBe(1)
   })
   it('may be one of many, of any size and turned any way, and moves along with them',()=>{
      const many=new T.InstancedMesh(new T.BoxGeometry(.02,.1,.1),paint(),2),q=new T.Quaternion().setFromAxisAngle(new V(0,1,0),Math.PI/2)
      many.setMatrixAt(0,new T.Matrix4().compose(new V(40,0,0),q,new V(8,8,8)))
      many.setMatrixAt(1,new T.Matrix4().compose(new V(0,2,-3),q,new V(8,8,8)))
      const {sees,scene}=stand(many)
      expect(sees(new V(0,2,-2.3))).toBeGreaterThan(.5)
      expect(sees(new V(0,2,-1))).toBe(0)
      many.position.z=1.3;scene.updateMatrixWorld(true)
      expect(sees(new V(0,2,-1))).toBeGreaterThan(.5)
      many.visible=false
      expect(sees(new V(0,2,-1))).toBe(0)
   })
   it('is not what has shrunk to nothing, and nobody searches the whole world for it',()=>{
      // Flowers, sparks and gems go and come by their size. Seen from one of a thousandth, a step of the lens is a mile.
      const many=new T.InstancedMesh(new T.BoxGeometry(1,1,1),paint(),3),q=new T.Quaternion(),{sees,near}=stand(many),t=performance.now()
      for(const size of [1,.2,.05,.004,1e-3,1e-6,1e-12,0]){
         for(let i=0;i<3;i++)many.setMatrixAt(i,new T.Matrix4().compose(new V(i?40:0,2,-3),q,new V(size,size,size)))
         sees(new V(0,2,-2.4))
         // In its middle as well: there the lens may be on its way past.
         near.gather(new V(0,2,-3),1.05);expect(near.fills(new V(0,2,-3),north,true)).toBeLessThanOrEqual(1);near.parts(new V(0,2,-2),new V(0,2,-4))
      }
      const one=box(1,1,1,new V(0,2,-3)),alone=stand(one)
      for(const size of [1,1e-3,1e-9,1e-24,1e-60,0]){
         one.scale.setScalar(size);alone.scene.updateMatrixWorld(true)
         expect(alone.sees(new V(0,2,-2.1))).toBe(size===1?1:0)
      }
      expect(performance.now()-t).toBeLessThan(150)
   })
   it('may come out of nothing and grow, and is then seen as it is',()=>{
      const gate=box(4,4,.3,new V(0,2,-3)),many=new T.InstancedMesh(new T.BoxGeometry(4,4,.3),paint(),2),q=new T.Quaternion(),put=(size:number)=>{for(let i=0;i<2;i++)many.setMatrixAt(i,new T.Matrix4().compose(new V(i?40:0,2,3),q,new V(size,size,size)))}
      gate.scale.setScalar(.004);put(.004);const {sees,near,scene}=stand(gate,many),south=new V(0,0,1)
      expect(sees(new V(0,2,-2.3))).toBe(0);expect(sees(new V(0,2,2.3),south)).toBe(0)
      gate.scale.setScalar(1);put(1);scene.updateMatrixWorld(true)
      sees(new V(0,2,-2.3));near.finish()
      // Just as if it had always been there.
      const grown=stand(box(4,4,.3,new V(0,2,-3))).sees(new V(0,2,-2.3))
      expect(grown).toBeGreaterThan(.8);expect(sees(new V(0,2,-2.3))).toBe(grown);expect(sees(new V(0,2,2.3),south)).toBeGreaterThan(.8)
      // Not a whole step before it.
      expect(sees(new V(0,2,-1))).toBe(0);expect(sees(new V(0,2,1),south)).toBe(0)
   })
   it('is no leaf that gives way, no water, and nothing hidden',()=>{
      const glass=paint();glass.transparent=true
      for(const m of [lean(paint()),glass])expect(stand(box(4,4,.3,new V(0,2,-3),m)).sees(new V(0,2,-2.3))).toBe(0)
      const wall=box(4,4,.3,new V(0,2,-3));wall.visible=false
      expect(stand(wall).sees(new V(0,2,-2.3))).toBe(0)
   })
   it('is read only near to where there is something to do',()=>{
      const land=new T.PlaneGeometry(200,200,50,50).rotateX(-Math.PI/2),{sees}=stand(new T.Mesh(land,paint())),down=new V(0,-.96,-.28)
      expect(sees(new V(3,.6,3),down)).toBeGreaterThan(.9)
      expect(sees(new V(80,.6,3),down)).toBe(0)
   })
   it('parts the two if it is a wall, not if it is a post',()=>{
      const eye=new V(0,2,4),him=new V(0,1,-1),ask=(o:T.Object3D)=>{const {near}=stand(o);near.gather(new V(0,1.5,1.5),4);return near.parts(eye,him)}
      expect(ask(box(6,6,.3,new V(0,2,1.5)))).toBe(true)
      expect(ask(box(.3,6,.3,new V(0,2,1.5)))).toBe(false)
   })
})

describe('The lens on its way past a beam that lets the boom pass',()=>{
   // He walks north below a row of beams, or back south towards the lens.
   function walk(knows:boolean,way:number){
      const beams=[0,9,18].map(n=>box(6,way>0?.8:.42,.4,new V(0,way>0?2.2:2,-n))),{near,sees,lens}=stand(...beams)
      const run={hero:{p:new V(0,0,way>0?6:-24),yaw:way>0?Math.PI:0,grounded:true,guard:false,pace:5,v:new V(0,0,-5*way)},floor:{cameraDistance:(_:V,arm:V)=>arm.length(),land:()=>0},t:0,enemies:[]}
      const camera=new FollowCamera(lens,run);camera.reset();camera.heading=0;if(knows)camera.near=near
      let full=0,steps=0,least=99;const last=new V(),before=new V()
      for(let i=0;i<360;i++){
         run.t+=1/60;run.hero.p.z-=5/60*way;before.copy(run.hero.p)
         camera.render(1/60)
         if(i>30){
            if(sees(lens.position,lens.getWorldDirection(new V()))>=.5)full++
            if(last.distanceTo(lens.position)>.35)steps++
            least=Math.min(least,camera.distance)
         }
         last.copy(lens.position)
      }
      return {full,steps,least}
   }
   it('is on the other side in one step',()=>{
      expect(walk(false,1).full).toBeGreaterThan(8)
      const {full,steps,least}=walk(true,1)
      expect(full).toBe(0)
      expect(steps).toBeLessThanOrEqual(3)
      expect(least).toBeGreaterThan(2)
   })
   it('does the same when he comes towards it',()=>{
      expect(walk(false,-1).full).toBeGreaterThan(5)
      const {full,steps}=walk(true,-1)
      expect(full).toBeLessThanOrEqual(3)
      expect(steps).toBeLessThanOrEqual(6)
   })
})
