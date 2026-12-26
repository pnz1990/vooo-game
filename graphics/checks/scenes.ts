import {pose,type Scene} from '../src/camera/scenes'
import {V} from '../src/math'

// Goes through the whole time line of every scene that a run shows, before
// anybody looks at it: is there something right before the lens, or does the
// lens fly through a wall? Hang it on a run that plays a whole island.
interface Shows{step(o:never):void;floor:object;trail:{scene?:Scene}}
type Arm=(from:V,unit:V,span:number)=>number
export const watchScenes=(run:Shows)=>{
   const floor=run.floor as {rock?:{arm:Arm};matter?:{arm:Arm};ray?:Arm},body=floor.matter??floor.rock,arm:Arm=(p,q,l)=>body?body.arm(p,q,l):floor.ray?.(p,q,l)??l
   const seen=new Set<string>(),shut:string[]=[],eye=new V(),look=new V(),way=new V(),before=new V(),side=new V(),up=new V(),front=new V(),step=run.step.bind(run),where=(age:number)=>`${age.toFixed(1)} s, ${eye.toArray().map(v=>v.toFixed(1)).join(' ')}`
   let was:Scene|undefined
   run.step=o=>{
      step(o)
      const {scene}=run.trail
      if(scene&&scene!==was&&scene.keys.length>1)probe({...scene})
      was=scene
   }
   const probe=(s:Scene)=>{
      seen.add(s.id)
      // With `glide` the lens is still on its way from his shoulder.
      const first=s.glide?1.6:.05
      let near='',seconds=0,most=0,wall='',shots=0
      for(s.age=first;s.age<s.span;s.age+=.1){
         const h=Math.tan(pose(s,eye,look)*Math.PI/360),cut=s.keys.filter(k=>k.cut&&k.t<=s.age).length,far=way.subVectors(eye,before).length()
         if(!wall&&s.age>first&&cut===shots&&far>1e-3&&arm(before,way.normalize(),far)<far-1e-3)wall=where(s.age)
         before.copy(eye);shots=cut
         front.subVectors(look,eye).normalize();side.set(-front.z,0,front.x).normalize();up.crossVectors(side,front)
         let hits=0
         for(let i=0;i<15;i++){
            way.copy(front).addScaledVector(side,(i%5-2)*.42*h*16/9).addScaledVector(up,(Math.floor(i/5)-1)*.66*h).normalize()
            if(arm(eye,way,1)<.99)hits++
         }
         if(hits>=5){seconds+=.1;if(hits>most){most=hits;near=where(s.age)}}
      }
      if(seconds>.15)shut.push(`${s.id}: something before the lens at ${near}, for ${seconds.toFixed(1)} s`)
      if(wall)shut.push(`${s.id}: through a wall at ${wall}`)
   }
   return {seen,shut}
}
