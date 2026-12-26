import {describe,it,expect} from 'vitest'
import {PerspectiveCamera} from 'three'
import {V} from '../src/math'
import {Course} from '../src/environment/course'
import {CameraRoutes} from '../src/camera/routes'
import {FollowCamera} from '../src/camera/follow'
import {key,pose,type Scene} from '../src/camera/scenes'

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
   it('leaves a tight corner behind, and from then on rises over a low wall as before',()=>{
      const {camera,tick,run}=rig()
      let room=(_:V)=>20
      run.floor.cameraDistance=(_:V,arm:V)=>Math.min(room(arm),arm.length())
      tick(60)
      // Rock all round him, but for one side.
      room=arm=>arm.x>Math.abs(arm.z)?3:.5
      tick(40)
      expect(camera.lens.position.x-run.hero.p.x).toBeGreaterThan(1)
      room=()=>20;tick(90)
      expect(camera.distance).toBeGreaterThan(4)
      // Two steps behind him, and as high as he is.
      room=arm=>arm.y>.62*arm.length()?20:2.6
      tick(90)
      expect(camera.distance).toBeGreaterThan(4)
   })
   it('steps aside before a hill, but never to where something hides him',()=>{
      const {camera,tick,run}=rig(),side=()=>Math.abs(Math.atan2(Math.sin(camera.angle),Math.cos(camera.angle)))
      const floor=run.floor as typeof run.floor&{rock?:{hit(from:V,dir:V,max:number):{distance:number}|null}}
      // A hill to one side of the way back: the boom drifts to the other.
      floor.cameraDistance=(_:V,arm:V)=>Math.min(arm.x>.3*Math.abs(arm.z)?2.2:20,arm.length())
      tick(120)
      const lens=camera.lens.position
      expect(lens.x-run.hero.p.x).toBeLessThan(-.4)
      // The same, with a wall on that side which only he himself cannot look past.
      floor.rock={hit:(_:V,dir:V)=>dir.x<-.06?{distance:1}:null}
      tick(240)
      expect(Math.abs(lens.x-run.hero.p.x)).toBeLessThan(.4)
      expect(side()).toBeLessThan(.2)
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
   it('glides over to what is shown, and cuts when something stands in between',()=>{
      for(const free of [true,false]){
         let scene:Scene|undefined
         const run={hero:{p:new V(),yaw:Math.PI,grounded:true,guard:false,pace:0,v:new V()},floor:{cameraDistance:(_:V,arm:V)=>free?arm.length():Math.min(5,arm.length()),land:()=>0},t:0,enemies:[]}
         class Showing extends FollowCamera<typeof run>{protected override get showing(){return scene}}
         const camera=new Showing(new PerspectiveCamera(49,16/9,.045,1850),run),at=camera.lens.position,last=new V(),there=new V(9,3,-2)
         camera.reset();for(let i=0;i<30;i++)camera.render(1/60)
         const home=at.clone();let most=0;last.copy(at)
         scene={id:'far',age:0,span:5,glide:true,keys:[key(0,there,new V(0,1,0),40,true),key(5,there,new V(0,1,0),40)]}
         for(;scene.age<scene.span;scene.age+=1/60){camera.render(1/60);most=Math.max(most,at.distanceTo(last));last.copy(at);if(scene.age>1.6&&scene.age<3.7)expect(at.distanceTo(there)).toBeLessThan(.01)}
         scene=undefined;camera.render(1/60);most=Math.max(most,at.distanceTo(last))
         expect(at.distanceTo(home)).toBeLessThan(.4)
         if(free)expect(most).toBeLessThan(.6);else expect(most).toBeGreaterThan(5)
      }
   })
   it('shows on an upright screen what is off to one side, if the scene says so',()=>{
      const eye=new V(0,2,20),far=new V(0,3,26),mid=new V(),side=new V(12,2,0),keys=[key(0,eye,mid,40,true),key(4,eye,mid,40,false,[far,side])],at=new V(),look=new V()
      const s:Scene={id:'side',age:4,span:4,glide:false,keys}
      expect(pose(s,at,look)).toBe(40);expect(at).toEqual(eye);expect(look).toEqual(mid)
      pose(s,at,look,1);expect(at.distanceTo(far)).toBeLessThan(1e-6);expect(look.distanceTo(side)).toBeLessThan(1e-6)
      pose(s,at,look,.5);expect(look.x).toBeCloseTo(6)
      // And nothing of the scene itself has changed.
      expect(keys[1].look).toBe(mid);pose({...s,age:0},at,look,1);expect(look).toEqual(mid)
   })
})
