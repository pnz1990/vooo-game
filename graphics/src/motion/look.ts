import {V,damp,clamp} from '../math'
import type {Gallery} from '../render/gallery'
import {glide} from '../views'
import {Vector2} from 'three'

export class Look {
 pad=new Vector2()
 readonly keys=new Set<string>()
 moving=false
 yaw=0
 pitch=0
 speed=new V()
 direction=new V()
 local=new V()
 momentum=0
 radius=1
 distance=1
 private pointer=-1
 private origin=new Vector2()
 private last=new Vector2()
 private dragging=false
 private lastDrop=0
 constructor(readonly gallery:Gallery){
    const el=gallery.canvas
    this.reset()
    addEventListener('blur',()=>{this.keys.clear();this.speed.set(0,0,0)})
    addEventListener('keydown',e=>{
      if(e.metaKey||e.ctrlKey||e.altKey||(e.target as HTMLElement)?.matches('select,input,textarea'))return
      this.keys.add(e.code)
      if(e.code.startsWith('Arrow'))e.preventDefault()
    })
    addEventListener('keyup',e=>{this.keys.delete(e.code)})
    el.addEventListener('pointerdown',e=>{
      if(this.pointer!==-1)return
      el.setPointerCapture(e.pointerId);this.pointer=e.pointerId
      this.origin.set(e.clientX,e.clientY);this.last.copy(this.origin)
      this.dragging=false
    })
    el.addEventListener('pointermove',e=>{
       if(this.pointer!==e.pointerId)return
       const dx=e.clientX-this.last.x,dy=e.clientY-this.last.y
       this.last.set(e.clientX,e.clientY)
       if(this.last.distanceTo(this.origin)>4)this.dragging=true
       if(!this.dragging)return
       if(e.shiftKey||e.buttons===2){
          if(performance.now()-this.lastDrop>67)this.touch(e.clientX,e.clientY)
          return
       }
       this.moving=true
       this.yaw-=dx*.0035;this.pitch-=dy*.0035
    })
    el.addEventListener('contextmenu',e=>e.preventDefault())
    el.addEventListener('lostpointercapture',()=>this.pointer=-1)
    el.addEventListener('pointerup',e=>{
       if(this.pointer===e.pointerId&&!this.dragging)this.touch(e.clientX,e.clientY)
       this.pointer=-1
    })
    el.addEventListener('wheel',e=>{e.preventDefault();this.momentum=clamp(this.momentum-e.deltaY*.062,-32,32)},{passive:false})
 }
 reset(){
   const {camera}=this.gallery
   this.speed.set(0,0,0)
   camera.rotation.order='YXZ'
   camera.rotation.setFromQuaternion(camera.quaternion,'YXZ')
   this.yaw=camera.rotation.y;this.pitch=camera.rotation.x
   this.radius=this.distance=camera.position.distanceTo(this.gallery.room.target)
   this.momentum=0;this.moving=false
 }
 touch(x:number,y:number){
    if(this.gallery.room.active)return
    const {camera,lake,time}=this.gallery
    const p=this.direction.set(x*2/innerWidth-1,1-y*2/innerHeight,.1).unproject(camera).sub(camera.position).normalize()
    const d=-camera.position.y/p.y
    if(d<0||d>280)return
    p.multiplyScalar(d).add(camera.position)
    lake.impulse(p.x,p.z,time,.33)
    this.lastDrop=performance.now()
 }
 tick(dt:number){
   const {view,camera,time}=this.gallery
   const k=(key:string)=>+this.keys.has(key)
   const pad=navigator.getGamepads?.().find(Boolean)
   const axis=(n:number)=>{
      const a=pad?.axes[n]??0
      return Math.sign(a)*Math.max(0,(Math.abs(a)-.16)/.84)
   }
   const dx=k('KeyD')-k('KeyA')+axis(0)+this.pad.x,dy=k('KeyE')-k('KeyQ'),dz=k('KeyS')-k('KeyW')+axis(1)+this.pad.y
   const rx=k('ArrowLeft')-k('ArrowRight')-axis(2),ry=k('ArrowUp')-k('ArrowDown')-axis(3)
   if(dx||dy||dz||rx||ry||Math.abs(this.momentum)>.001)this.moving=true
   if(!this.moving){
      if(view.name==='flight'){glide(camera,time);this.reset()}
      return
   }
   const orbit=this.gallery.room.active
   this.yaw+=(rx-(orbit?dx:0))*dt*1.57
   this.pitch=clamp(this.pitch+ry*dt*1.32,-1.493,1.493)
   const q=camera.rotation
   q.set(damp(q.x,this.pitch,27,dt),damp(q.y,this.yaw,27,dt),0,'YXZ')
   if(orbit){
     this.radius=clamp(this.radius*Math.exp((dz*1.55-this.momentum*.22)*dt),.31,6)
     this.momentum*=Math.exp(-dt*6)
     this.distance=damp(this.distance,this.radius,15,dt)
     if(dy)this.gallery.room.target.y=clamp(this.gallery.room.target.y+dy*dt*.48,.12,1.46)
     camera.position.set(0,0,this.distance).applyQuaternion(camera.quaternion).add(this.gallery.room.target)
     camera.updateMatrixWorld()
     return
   }
   const speed=(k('ShiftLeft')||k('ShiftRight')||pad?.buttons[0]?.pressed)?15.9:4.33
   this.local.set(dx,0,dz).clampLength(0,1).multiplyScalar(speed)
   this.local.z-=this.momentum
   this.local.applyQuaternion(camera.quaternion)
   this.local.y+=dy*speed
   this.speed.lerp(this.local,1-Math.exp(-dt*12))
   this.momentum*=Math.exp(-dt*6)
   camera.position.addScaledVector(this.speed,dt)
   camera.position.clampScalar(-218,218)
   camera.position.y=clamp(camera.position.y,-10,142)
   camera.updateMatrixWorld()
 }
}
