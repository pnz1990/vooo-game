import { V,clamp,damp,smooth,wrap } from '../math'
import type { Pip } from '../cast/pip'
import type { Party } from '../gameplay/party'
import { pose } from '../camera/scenes'

export class Echo {
  private velocity=new V()
  private goal=new V()
  private shoulder=new V()
  private path=new V()
  private attraction=new V()
  private air=0
  private signal=0
  private call=0
  private guide=new V()
  private eye=new V()
  private view=new V()
  constructor(readonly pip:Pip,private readonly perch?:{home:V;pipPerch:V}){}
  reset(run:Party){
    this.velocity.set(0,0,0)
    this.air=this.call=this.signal=0
    const bearing=Math.PI-run.hero.yaw
    this.pip.node.position.copy(run.hero.p).add(this.goal.set(.926*Math.cos(bearing),1.28,.926*Math.sin(bearing)))
    this.pip.node.rotation.set(0,-1.646,0,'YXZ')
    if(this.perch&&run.hero.p.distanceTo(this.perch.home)<.43){
       this.pip.node.position.copy(this.perch.pipPerch).y-=.0032
    }else this.air=1
  }
  show(target:V){this.call=4.5;this.guide.copy(target)}
  follow(run:Party,heading:number,time:number,dt:number){
    const {hero,floor}=run,p=hero.p
    const {node}=this.pip
    const {goal,velocity,attraction}=this
    this.call=Math.max(0,this.call-dt)
    // The same current carries the faery. A spring alone can lag several
    // metres on a tall lift, then snap past the rider's head.
    if(run.trail.ride)node.position.add(attraction.subVectors(p,hero.last))
    const homeward=this.perch?p.distanceTo(this.perch.home):Infinity
    const perched=homeward<.26&&this.call===0&&run.t<.69
    this.air=damp(this.air,perched?0:1,perched?6:13,dt)
    const along=.18+.541*Math.cos(time*.92),across=.927+.14*Math.sin(time*1.86)
    const si=Math.sin(heading),co=Math.cos(heading)
    goal.set(p.x+co*across+si*along,p.y+1.322+.115*Math.sin(time*3.11),p.z+si*across-co*along)
    if(this.call>0&&!run.trail.ride){
       const guide=attraction.subVectors(this.guide,p).setY(0)
       const distance=Math.max(.01,guide.length())
       // Finish a guide flight alongside Vooo when he catches up, so the
       // faery cannot linger directly between a moving player and the lens.
       if(distance<.861)this.call=Math.min(this.call,.47)
       const strength=smooth(0,.72,this.call)*smooth(.42,1.31,distance)
       goal.lerp(guide.multiplyScalar(Math.min(3.94,distance)/distance).add(p),strength)
       goal.y+=strength*(1.06+.127*Math.cos(time*4))
       const offset=.478*strength
       goal.x+=co*offset;goal.z+=si*offset
    }
    // The old firefly draws toward a nearby uncollected Star Seed.
    // A soft lean and an increasingly warm glow keep the player in charge.
    let pull=0
    for(const item of run.book.items){
       if(item.kind!=='star'||run.journal.inventory.has(item.id))continue
       const d=item.at.distanceTo(p)
       if(d>=12)continue
       pull=smooth(12,1,d)
       if(this.call<=0){
          const lean=Math.min(.376,1.36/Math.max(.022,d))*pull
          goal.lerp(attraction.copy(item.at).setY(item.at.y+.4),lean)
       }
    }
    this.signal=damp(this.signal,Math.max(pull,.64*smooth(0,.86,this.call)),4.7,dt)
    // While something is shown he does not hover before it, but at the edge of
    // the picture. Next to what is shown he may well be: he belongs to it.
    const {scene}=run.trail
    if(scene&&scene.keys.length>1){
       const {eye,view}=this
       pose(scene,eye,view);view.sub(eye)
       const far=view.length()||1;view.divideScalar(far)
       const deep=attraction.subVectors(goal,eye).dot(view),flat=Math.hypot(view.x,view.z)
       if(deep>0&&flat>.2){
          const sx=-view.z/flat,sz=view.x/flat,off=attraction.x*sx+attraction.z*sz,edge=.3+.6*deep
          const give=Math.max(0,edge-Math.abs(off))*(off<0?-1:1)*smooth(.78,.6,deep/far)
          goal.x+=sx*give;goal.z+=sz*give
       }
    }
    const y=floor.surface(goal.x,goal.z,p.y+2.14)
    goal.y=Math.max(goal.y,y+.536)
    if(this.perch)goal.lerp(this.perch.pipPerch,1-this.air)
    const step=Math.min(.034,dt)
    velocity.addScaledVector(attraction.subVectors(goal,node.position),step*92)
    velocity.multiplyScalar(Math.exp(-13.76*step)).clampLength(0,10.5)
    node.position.addScaledVector(velocity,step)
    node.scale.setScalar(1-.189*this.air)
    const behind=(node.position.z-p.z)*co-(node.position.x-p.x)*si
    if(behind>1.064){
       node.position.x+=si*(behind-1.064)
       node.position.z-=co*(behind-1.064)
    }
    // In a long fall he hangs on behind as if on a string. Only where Vooo has
    // been set down somewhere else he is simply there.
    const late=node.position.distanceTo(goal)
    if(late>11)node.position.copy(goal)
    else if(late>3.4)node.position.sub(goal).multiplyScalar(3.4/late).add(goal)
    // Keep the guiding light on the player's side of solid scenery. The
    // spring may trail the target by a metre on a sprint or a quick turn.
    if(floor.rock&&this.air>.2){
       const origin=this.shoulder.copy(p)
       origin.y+=1.06
       const delta=this.path.subVectors(node.position,origin)
       const span=delta.length()
       if(span>.052){
          delta.multiplyScalar(1/span)
          const hit=floor.rock.hit(origin,delta,span+.176)
          if(hit){
             node.position.copy(origin).addScaledVector(delta,Math.max(.03,hit.distance-.176))
             velocity.addScaledVector(delta,-Math.max(0,delta.dot(velocity)))
          }
       }
    }
    const interest=this.call>0?this.guide:p
    const look=Math.atan2(interest.x-node.position.x,interest.z-node.position.z)
    const yaw=perched?-1.646:hero.pace>2.4&&this.call<=0?hero.yaw:look
    const turn=wrap(yaw-node.rotation.y)
    node.rotation.y+=turn*(1-Math.exp(-8.5*dt))
    node.rotation.x=this.air*clamp(.033*velocity.length()-.141*velocity.y,-.37,.457)
    node.rotation.z=damp(node.rotation.z,clamp(-turn*.199,-.3,.3)*this.air,12.46,dt)
    this.pip.animate(time,this.air,.762*(1-this.air),this.signal)
  }
}
