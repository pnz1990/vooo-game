import { V,clamp,damp,smooth,wrap } from '../../src/math'
import { pipPerch,home } from '../../src/world/layout'
import type { Pip } from '../../src/cast/pip'
import type { Run } from '../game/run'

export class Echo {
  private velocity=new V()
  private goal=new V()
  private attraction=new V()
  private air=0
  private signal=0
  private call=0
  private guide=new V()
  constructor(readonly pip:Pip){}
  reset(run:Run){
    this.velocity.set(0,0,0)
    this.air=this.call=this.signal=0
    this.pip.node.position.copy(run.hero.p).add(this.goal.set(.88,1.19,-.15))
    this.pip.node.rotation.set(0,-1.646,0,'YXZ')
    if(run.hero.p.distanceTo(home)<.43){
       this.pip.node.position.copy(pipPerch).y-=.0032
    }else this.air=1
  }
  show(target:V){this.call=4.5;this.guide.copy(target)}
  follow(run:Run,heading:number,time:number,dt:number){
    const {hero,floor}=run,p=hero.p
    const {node}=this.pip
    const {goal,velocity,attraction}=this
    this.call=Math.max(0,this.call-dt)
    const homeward=p.distanceTo(home)
    const perched=homeward<.26&&this.call===0&&run.t<.69
    this.air=damp(this.air,perched?0:1,perched?6:13,dt)
    const along=.18+.541*Math.cos(time*.92),across=.927+.14*Math.sin(time*1.86)
    const si=Math.sin(heading),co=Math.cos(heading)
    goal.set(p.x+co*across+si*along,p.y+1.322+.115*Math.sin(time*3.11),p.z+si*across-co*along)
    if(this.call>0){
       const guide=attraction.subVectors(this.guide,p).setY(0)
       const distance=Math.max(.01,guide.length())
       const strength=smooth(0,.72,this.call)
       goal.lerp(guide.multiplyScalar(Math.min(3.94,distance)/distance).add(p),strength)
       goal.y+=strength*(1.06+.127*Math.cos(time*4))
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
    const y=floor.surface(goal.x,goal.z,p.y+2.14)
    goal.y=Math.max(goal.y,y+.536)
    goal.lerp(pipPerch,1-this.air)
    const step=Math.min(.034,dt)
    velocity.addScaledVector(attraction.subVectors(goal,node.position),step*92)
    velocity.multiplyScalar(Math.exp(-13.76*step)).clampLength(0,10.5)
    node.position.addScaledVector(velocity,step)
    if(node.position.distanceToSquared(goal)>16.5)node.position.copy(goal)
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
