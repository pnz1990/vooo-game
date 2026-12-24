import {Group} from 'three'
import {V,damp,smooth} from '../math'
import type {Fields} from '../render/field'
import {attend,stallKit} from '../cast/moss'
import {chestKit} from './chest'
import {lanternKit,roadside} from './roadside'
import {echoTablet} from './tablet'

type Kind='sign'|'lantern'|'chest'|'tablet'|'stall'|'spring'|'mushroom'
interface Place{id:string;kind:string;at:V;area:number;angle?:number}
interface View{
   t:number
   dt:number
   eye:V
   h:{p:V;launch:string;liftAge:number}
   journal:{completed:number;checkpoint:string}
   trail:{prize?:object;revealAge:number}
   awake:boolean
   calm:boolean
   ride?:{vent?:object;age:number}
}

// Every island gets its own materials and uniforms. Copies within one island
// share buffers, but hinges, lit/awake uniforms, blink clocks and transforms
// belong to the individual prop. Nothing here is keyed by a story id.
export class Wayside{
   private readonly signs=new Map<number,Group>()
   private cap?:Group
   private chest?:()=>Group
   private lantern?:()=>Group
   private stall?:()=>Group
   constructor(readonly u:Fields,readonly song:number,readonly reach:number){}
   make(kind:Kind,mark?:number):Group
   make(kind:string,mark?:number):Group|undefined
   make(kind:string,mark=0){
      const {u}=this
      let root:Group
      switch(kind){
         case 'chest':root=(this.chest??=chestKit(u))();break
         case 'lantern':root=(this.lantern??=lanternKit(u))();break
         case 'stall':root=(this.stall??=stallKit(u,this.reach))();break
         case 'tablet':root=echoTablet(u,this.song);break
         case 'sign':{
            let model=this.signs.get(mark)
            if(!model){model=roadside.woodSign(u,mark);this.signs.set(mark,model)}
            root=model.clone()
            break
         }
         case 'spring':
         case 'mushroom':{
            const cap=(this.cap??=roadside.spring(u)).clone()
            if(kind==='spring')root=cap
            else{
               root=new Group()
               cap.scale.setScalar(1.12)
               root.add(cap)
               root.userData.cap=cap
            }
            break
         }
         default:return
      }
      root.userData.shared=kind
      return root
   }
}

// Sign and lamp posts stay solid at the feet. Only lower the picture when it
// stands between the camera and Vooo, or right against the near plane.
export function clearPost(prop:Group,at:V,p:V,eye:V){
   const dx=p.x-eye.x,dz=p.z-eye.z,x=at.x-eye.x,z=at.z-eye.z
   const f=Math.max(0,(x*dx+z*dz)/Math.max(.01,dx*dx+dz*dz))
   const side=Math.hypot(x-f*dx,z-f*dz),up=eye.y+(p.y+.941-eye.y)*f-at.y
   const clear=f>=1?1:Math.max(smooth(.357,.85,side),smooth(1.534,2.429,up))
   const show=Math.min(clear,smooth(.53,1.37,Math.hypot(x,z,at.y+1.086-eye.y)))
   prop.position.y=at.y-1.971*(1-show)
   prop.visible=show>.012
}

// The first view after loading or returning from far away is already settled.
// A paused redraw at the same time never advances an activation.
function light(node:Group,name:'lit'|'awake',on:boolean,t:number,dt:number){
   const data=node.userData
   const before=data.lastLight
   data.lastLight=t
   const target=Number(on)
   const value=before===undefined||t<before||t-before>.25?target:damp(data[name].value,target,name==='lit'?5:3.1,dt)
   data[name].value=Math.abs(value-target)<.0001?target:value
}

export function showProp(o:Place,prop:Group,open:boolean,age:number,view:View){
   const {eye,t,dt,h,trail,journal}=view
   switch(o.kind){
      case 'chest':{
         const lid=trail.prize===o?trail.revealAge:age,gleam=prop.userData.gleam
         // Let the catch give a little before the heavy lid meets the stops.
         const travel=smooth(.035,.462,lid),settle=Math.max(0,lid-.462)
         prop.userData.lid.rotation.x=open?-1.819*travel-.097*Math.sin(settle*23)*Math.exp(-settle*12):0
         gleam.visible=!open
         if(!open){
            const size=.94+.102*Math.cos(t*3.7)
            gleam.rotation.y=Math.atan2(eye.x-o.at.x,eye.z-o.at.z)-prop.rotation.y
            gleam.position.y=.053*Math.sin(t*3.88)
            gleam.scale.set(size,1+size*.08,1)
         }
         break
      }
      case 'tablet':light(prop,'awake',view.awake,t,dt);break
      case 'sign':
      case 'lantern':
         if(o.kind==='lantern')light(prop,'lit',open||journal.completed>o.area||journal.checkpoint===o.id,t,dt)
         clearPost(prop,o.at,h.p,eye)
         break
      case 'stall':attend(prop,o,h.p,t,view.calm);break
      case 'spring':{
         const dx=o.at.x-eye.x,dz=o.at.z-eye.z
         const fade=smooth(1.26,2.42,Math.hypot(dx,dz,o.at.y+.56-eye.y))
         prop.visible=fade>.05
         prop.scale.x=prop.scale.z=fade
         const bounce=h.launch==='boing'&&h.liftAge<.43&&o.at.distanceToSquared(h.p)<12
         prop.scale.y=fade*(bounce?1-.43*Math.sin(h.liftAge*41)*Math.exp(-h.liftAge*7.77):1)
         break
      }
      case 'mushroom':{
         const cap=prop.userData.cap as Group,hit=view.ride?.vent===o?view.ride.age:9
         const q=hit<.9?Math.exp(-hit*5)*Math.cos(hit*24):.02*Math.sin(t*2.2)
         cap.scale.set(1.12*(1+.22*q),1.12*(1-.42*q),1.12*(1+.22*q))
         break
      }
      default:return false
   }
   return true
}
