import {describe,it,expect} from 'vitest'
import {PerspectiveCamera} from 'three'
import {V} from '../src/math'
import {Course} from '../src/environment/course'
import {CameraRoutes} from '../src/camera/routes'
import {FollowCamera} from '../src/camera/follow'

function rig(){
   let space=20
   const run={
      hero:{p:new V(),yaw:Math.PI,grounded:true,guard:false,pace:5,v:new V(0,0,-5)},
      floor:{cameraDistance:(_:V,arm:V)=>Math.min(space,arm.length()),land:()=>0},t:0,enemies:[]
   }
   const camera=new FollowCamera(new PerspectiveCamera(49,16/9,.045,1850),run)
   camera.reset()
   const tick=(n=1)=>{for(let i=0;i<n;i++){run.t+=1/60;camera.steer(1/60,1,0);camera.render(1/60)}}
   return {camera,tick,run,limit:(d:number)=>space=d}
}

describe('Reusable camera director',()=>{
   it('follows a connected route in either direction and ignores locked and stacked paths',()=>{
      let open=false
      const first=new Course([[0,0,1],[0,4,1]])
      const last=new Course([[0,5,1],[0,11,1]])
      const above=new Course([[0,4,8],[10,4,8]])
      const roads=new CameraRoutes([above,first,last],{open:road=>road!==last||open})
      const out=new V()
      expect(roads.ahead(new V(0,1,-3),0,out)).toBeUndefined()
      open=true
      expect(roads.ahead(new V(0,1,-3),0,out)!.z).toBeCloseTo(-6.6)
      expect(roads.ahead(new V(0,1,-6),Math.PI,out)!.z).toBeCloseTo(-2.4)
      expect(roads.ahead(new V(0,8,-4),Math.PI/2,out)!.x).toBeCloseTo(3.1)
   })
   it('retracts immediately and waits before extending again',()=>{
      const {camera,tick,limit}=rig()
      tick(60);limit(1.4);tick()
      expect(camera.distance).toBeCloseTo(1.4)
      limit(20);tick(4)
      expect(camera.distance).toBeCloseTo(1.4)
      tick(80)
      expect(camera.distance).toBeGreaterThan(4)
   })
   it('keeps a deliberate manual look and distance through recovery',()=>{
      const {camera,tick,run}=rig()
      camera.mode='manual';camera.rotate(1,.12);camera.dolly(1.4)
      const {angle,pitch,radius}=camera
      run.hero.p.set(12,30,18)
      camera.recover();tick(120)
      expect(camera.angle).toBe(angle)
      expect(camera.pitch).toBe(pitch)
      expect(camera.distance).toBeCloseTo(radius)
      expect(camera.lens.position.distanceTo(run.hero.p)).toBeLessThan(8)
   })
   it('swings back behind him on request, and leaves his way as it is',()=>{
      for(const pushed of [false,true])for(const mode of ['auto','manual'] as const){
         const {camera,run}=rig(),off=(a:number)=>Math.abs(Math.atan2(Math.sin(a),Math.cos(a)))
         camera.mode=mode;run.hero.pace=pushed?5:0;run.hero.v.set(0,0,0)
         const step=(side:number,n=1)=>{for(let i=0;i<n;i++){run.t+=1/60;camera.steer(1/60,0,side);camera.render(1/60)}}
         camera.rotate(2.1,.4);step(pushed?1:0,2)
         const way=camera.frame
         camera.centre();step(pushed?1:0,1)
         // Not a jump, and the stick still means what it meant.
         expect(off(camera.angle-(Math.PI-run.hero.yaw))).toBeGreaterThan(1.4)
         if(pushed)expect(off(camera.frame-way)).toBeLessThan(.1)
         // Whoever pushes the stick in tilts it, too.
         camera.rotate(.02,0);step(0,40)
         expect(off(camera.angle-(Math.PI-run.hero.yaw)),mode+pushed).toBeLessThan(.12)
         expect(camera.pitch).toBeLessThan(.35)
         // And then it is his again.
         camera.rotate(.8,0);step(0,1);expect(off(camera.angle-(Math.PI-run.hero.yaw))).toBeGreaterThan(.6)
      }
   })
})
