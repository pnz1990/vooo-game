import {expect,it} from 'vitest'
import {PerspectiveCamera} from 'three'
import {Chase} from '../berry/actors/chase'
import {Directory,place} from '../berry/game/places'
import {Floor} from '../berry/game/floor'
import {Run} from '../berry/game/run'
import {fieldTrack} from '../berry/stage/fields'
import {V} from '../src/math'

function rig(aspect=16/9){
   const run=new Run(new Floor(new Directory()))
   const camera=new PerspectiveCamera(49,aspect,.045,1850)
   const h=run.hero,lens=new Chase(camera,run)
   h.set(place(47,fieldTrack(47)),Math.PI-1.61)
   h.pace=4;h.v.x=4
   run.journal.completed=2
   lens.reset()
   const tick=(n=1)=>{
      for(let i=0;i<n;i++){
         run.t+=1/60
         lens.steer(1/60,1,0)
         lens.render(1/60)
      }
   }
   return {run,camera,h,lens,tick}
}

it('steers round the field bend in Auto, gives a look priority and resumes gradually',()=>{
   const {lens,tick}=rig()
   expect(lens.mode).toBe('auto')
   tick(25)
   expect(lens.angle).toBeGreaterThan(1.87)
   lens.rotate(-.28,.127)
   const last=lens.angle
   tick(70)
   expect(lens.angle).toBe(last)
   tick(20)
   expect(lens.angle).toBeGreaterThan(last)
})

it('keeps manual yaw and pitch through a jump, a ride and a warning',()=>{
   const {run,h,lens,tick,camera}=rig()
   lens.mode='manual'
   lens.rotate(-.07,.105)
   const yaw=lens.angle,pitch=lens.pitch
   h.grounded=false
   h.p.y+=1
   tick(88)
   run.jan.phase='warn'
   run.jan.p.copy(h.p).add(new V(-4,0,-1))
   tick(40)
   run.trail.ride={id:'wind3',age:1.3,span:2.4} as NonNullable<typeof run.trail.ride>
   tick(18)
   expect(lens.angle).toBe(yaw)
   expect(lens.pitch).toBe(pitch)
   expect(-camera.rotation.y).toBeCloseTo(yaw,4)
   expect(-camera.rotation.x).toBeCloseTo(pitch,3)
   expect(lens.distance).toBeCloseTo(lens.radius,2)
})

it('looks toward a landing on descent and exposes more on the sides of a leap',()=>{
   const {lens,camera,h,tick}=rig()
   tick(35)
   const fov=camera.fov
   h.p.y+=2.9;h.grounded=false;h.v.y=-3.2
   tick(45)
   expect(camera.fov).toBeGreaterThan(fov+1)
   expect(-camera.rotation.x).toBeGreaterThan(.409)
   expect(lens.distance).toBeGreaterThan(lens.radius)
})

it.each([.46,1.78])('keeps a sideways encounter visible at aspect %s',aspect=>{
   const {run,h,lens,camera,tick}=rig(aspect)
   h.p.set(5.303,5.371,-88.83)
   h.pace=0;h.v.setScalar(0);h.yaw=Math.PI
   run.jan.phase='warn'
   run.jan.p.set(-2.697,5.371,-88.83)
   run.jan.target.copy(h.p)
   lens.reset()
   tick(157)
   for(const p of [h.p,run.jan.p]){
      const q=p.clone().project(camera)
      expect(Math.abs(q.x)).toBeLessThan(.932)
      expect(Math.abs(q.y)).toBeLessThan(.86)
   }
})

it('comes round behind him when he turns off the road, and leaves the stick its meaning',()=>{
   const {run,h,lens}=rig()
   run.enemies.length=0
   const from=lens.angle,go=(forward:number,side:number,n:number)=>{
      for(let i=0;i<n;i++){
         run.t+=1/60
         lens.steer(1/60,forward,side)
         const way=lens.frame+Math.atan2(side,forward)
         h.yaw=Math.PI-way;h.v.set(Math.sin(way)*4,0,-Math.cos(way)*4)
         lens.render(1/60)
      }
      return lens.frame+Math.atan2(side,forward)
   }
   // The way he runs stays where the stick pointed, and the view comes to it.
   expect(go(0,1,80)).toBeCloseTo(from+Math.PI/2,2)
   expect(lens.angle).toBeCloseTo(from+Math.PI/2,1)
   // Then straight on is straight ahead.
   expect(go(1,0,1)).toBeCloseTo(from+Math.PI/2,1)
})
