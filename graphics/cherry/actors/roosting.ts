import {V,clamp,damp,mix,smooth,wrap} from '../../src/math'
import {homing,type Terraces} from '../game/terraces'
import {byCrane,crane,homeward,resting,seat} from '../stage/terraces'
import {Crane,beatOf,settle} from './crane'

// What the great crane is up to. Asleep she keeps one eye on the world, first
// the left one, then the right. Awake she looks after whoever woke her.
const home=byCrane(0,0,resting),bearing=Math.atan2(crane.face[0],-crane.face[1])
const p0=new V(),way=new V()
export class Roosting{
   private lids:[number,number]=[0,0]
   private look=0
   private lift=0
   private woken=0
   private beat=0
   private rolled=0
   constructor(readonly bird:Crane,readonly rules:Terraces){bird.root.rotation.order='YXZ'}
   render(t:number,dt:number,guest:V){
      const {bird,rules:r}=this,{mood:m,root}=bird,{ride}=r,awake=r.awake,waking=r.scene?.id==='crane'?r.scene.age:99
      m.breath=Math.sin(t*(awake?1.5:.95))
      // ----------------------------------------------------- in the air
      if(ride||r.alone<homing){
         const f=ride?1:clamp(r.alone/homing),land=ride?0:smooth(.80,.97,f)
         if(ride){
            root.rotation.set(ride.pitch,ride.yaw,ride.roll);root.position.copy(ride.at).sub(p0.copy(seat).applyEuler(root.rotation))
            this.rolled=ride.roll;this.beat=ride.beat
         }else{
            const e=mix(f,smooth(0,1,f),.55),back=f<.02?0:wrap(this.heading(Math.min(1,e+.02))-root.rotation.y)
            homeward.getPointAt(e,p0);homeward.getTangentAt(e,way)
            root.rotation.y+=back*(1-Math.exp(-dt*4))
            this.rolled=damp(this.rolled,clamp(-back*.9,-.5,.5)*(1-land),3,dt)
            root.rotation.x=damp(root.rotation.x,-Math.asin(way.y)*.8*(1-land)-.30*land*smooth(1,.94,f),4,dt);root.rotation.z=this.rolled
            root.position.copy(p0).sub(p0.copy(seat).applyEuler(root.rotation))
         }
         const power=ride?ride.power:Math.max(land*smooth(1,.95,f),smooth(.16,.05,f),clamp(way.y*2+.06)),ready=ride?smooth(.15,.85,ride.age):smooth(1,.95,f)
         if(!ride)this.beat+=dt*Math.PI*2*(.42+.5*power)
         // Down a slope the wings draw in, and every glide has a tremble in it.
         const dive=ride?smooth(.12,.52,root.rotation.x):0
         beatOf(m,this.beat,power,ready*(1-.24*dive))
         for(const w of [m.left,m.right]){w.lift[0]+=.10*(1-power)+.015*Math.sin(t*2.3);w.lift[1]+=.04*(1-power);w.lift[2]+=.10*(1-power)+.02*Math.sin(t*3.1)}
         settle(m,{fly:ready*(1-land),tall:1-ready*(1-land)},4,dt)
         m.turn=damp(m.turn,ride?clamp(-ride.roll*.35,-.3,.3):0,3,dt);m.nod=damp(m.nod,0,4,dt);m.call=damp(m.call,0,6,dt)
         m.legs=damp(m.legs,ride?mix(1,2,smooth(1,2.6,ride.age))*smooth(.3,1,ride.age):mix(2,1,smooth(.78,.92,f))*smooth(1,.96,f),6,dt)
         this.lids[0]=this.lids[1]=m.lids[0]=m.lids[1]=1
         this.woken=1
         bird.pose()
         return
      }
      // ------------------------------------------------------- on the roost
      root.position.copy(home);root.rotation.set(0,bearing,0);this.rolled=0
      const dx=guest.x-home.x,dz=guest.z-home.z,near=Math.hypot(dx,dz)
      const goal=awake?1:0
      this.woken=damp(this.woken,waking<.5?0:goal,waking<9?3.2:5,dt)
      const w=this.woken
      if(!awake){
         // One of them opens a crack, looks about, and closes again.
         const turn=(t/5.6)%2,which=Math.floor(turn),s=turn-which,peek=.46*smooth(.10,.20,s)*smooth(.46,.34,s)
         for(const i of [0,1]){
            const left=r.lids[i],goal=left>0?Math.min(1,.30+left*.55)*(left<1.2?.72+.28*Math.sin(t*9):1):r.lids[1-i]>0?0:i===which?peek:0
            this.lids[i]=damp(this.lids[i],goal,left>0?15:8,dt)
         }
      }else{
         const blink=smooth(.07,0,Math.abs(((t*.23+.3*Math.sin(t*.13))%1+1)%1-.5)*3.9),slow=waking<9?smooth(.10,0,Math.abs(waking-.55))+smooth(.10,0,Math.abs(waking-.95)):0
         for(const i of [0,1])this.lids[i]=damp(this.lids[i],(waking<3?1:.84)*(1-Math.max(blink,slow)),24,dt)
      }
      m.lids[0]=this.lids[0];m.lids[1]=this.lids[1]
      // Up goes the head, and then it bows down to him.
      const bow=awake?(waking<9?smooth(3.3,4.5,waking):smooth(13,8.5,near)):0
      settle(m,{doze:1-w,tall:w*(1-bow),bow:w*bow},waking<9?4.2:2.4,dt)
      const side=wrap(Math.atan2(dx,dz)-bearing),see=awake&&waking>2.9&&near<34?clamp(side,-1.25,1.25):.10*Math.sin(t*.31)*w
      this.look=damp(this.look,see,2.6,dt);m.turn=this.look
      this.lift=damp(this.lift,awake&&waking>1&&waking<2.6?1:0,5,dt)
      m.nod=.5*this.lift+(awake?.05*Math.sin(t*.7):-.07*Math.max(0,Math.sin(t*.95)))
      m.call=awake?smooth(1.05,1.2,waking)*smooth(1.9,1.7,waking)*(.7+.3*Math.sin(t*31)):0
      // She shows him what she has: open, two great strokes, and shut again.
      const show=smooth(1.4,2.2,waking)*smooth(4.5,3.6,waking),stroke=smooth(2.3,2.6,waking)*smooth(4,3.6,waking)
      beatOf(m,(waking-2.5)*Math.PI*2*.78,waking<9?stroke:0,show)
      for(const q of [m.left,m.right]){q.lift[0]+=.62*show;q.lift[1]+=.30*show;q.lift[2]+=.34*show}
      m.legs=damp(m.legs,0,5,dt)
      bird.pose()
   }
   private heading(f:number){homeward.getTangentAt(Math.min(1,f),way);return f>.93?bearing:Math.atan2(way.x,way.z)}
}
