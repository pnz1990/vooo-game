import type {PerspectiveCamera} from 'three'
import type {Chat} from '../gameplay/folk'
import {V,clamp,mix,smooth} from '../math'
import type {Pip} from './pip'
import type {Vooo} from './vooo'

// Two who talk, seen from the side, a little over Vooo's shoulder. He stays
// where he stands. Of the two sides the one with more room is taken.
const arm=new V(),mid=new V(),eye=new V(),look=new V()
interface Scene{hero:{p:V;yaw:number};floor:{cameraDistance(eye:V,direction:V,length?:number):number}}
let side=1,of:Chat|undefined
export function chatShot(lens:PerspectiveCamera,hero:Vooo,pip:Pip,chat:Chat,{hero:h,floor}:Scene,t:number){
   const {p,tall}=chat,dx=p.x-h.p.x,dz=p.z-h.p.z,d=Math.max(.6,Math.hypot(dx,dz)),fx=dx/d,fz=dz/d
   const portrait=smooth(1.28,.559,lens.aspect),far=mix(2.35,3.1,portrait)+d*.42+tall*.42,high=mix(.98,tall*.72,.45)
   mid.set(mix(h.p.x,p.x,.56),mix(h.p.y+1.02,p.y+tall*.72,.5),mix(h.p.z,p.z,.56))
   const room=(s:number)=>{arm.set(-fx*.62+fz*s*.86,.20,-fz*.62-fx*s*.86).normalize().multiplyScalar(far);return floor.cameraDistance(mid,arm)}
   if(of!==chat){of=chat;side=room(1)>=room(-1)-.2?1:-1}
   const length=Math.max(1.15,Math.min(far,room(side)-.1))
   eye.copy(mid).addScaledVector(arm.normalize(),length)
   eye.y+=.02*Math.sin(t*.7)
   // The words stand below, so both heads go a little above the middle.
   look.copy(mid);look.y-=mix(.30,.62,portrait)*length/3
   lens.position.copy(eye);lens.lookAt(look)
   lens.fov=mix(41,52,portrait)+6*(1-smooth(1.2,2.6,length))
   if(chat.shot){const {shot}=chat;lens.position.copy(shot.eye);lens.position.y+=.03*Math.sin(t*.7);lens.lookAt(shot.look);lens.fov=shot.fov+(portrait?8*portrait:0)}
   lens.updateProjectionMatrix();lens.updateMatrixWorld()
   hero.idle(t,false)
   const nod=smooth(.2,.5,chat.saying)*smooth(1.1,.6,chat.saying),{rig}=hero
   rig.head.rotation.x-=clamp((p.y+tall*.8-h.p.y-1.2)*.32,-.25,.5)*.8;rig.head.rotation.x+=.07*nod
   pip.node.position.set(h.p.x+fz*side*-.55-fx*.12,h.p.y+1.42+.05*Math.sin(t*2.1),h.p.z-fx*side*-.55-fz*.12)
   pip.node.rotation.set(0,Math.atan2(dx,dz)+side*.35,0,'YXZ');pip.node.scale.setScalar(.66)
   pip.animate(t,1,-.1,chat.line?.who==='pip'?.5:.15)
   void high
}
