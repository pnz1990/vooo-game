import { Player, neutral, type Support } from '../../berry/game/player'
import { Gait } from '../../berry/actors/gait'
import type { Vooo } from '../cast/vooo'

// Exercise the actual character controller and pose solver without a world
// draw. Each 5.6 second take begins and ends at rest.
const track:Support={
 surface(){return 0},
 move(p,x,z){p.x+=x;p.z+=z}
}
export class Study {
  gait:Gait
  hero=new Player(track,()=>{})
  private input=neutral()
  private step=0
  private name=''
  constructor(readonly model:Vooo){this.gait=new Gait(model)}
  reset(name:string){
    this.name=name
    const {hero}=this
    hero.set(hero.p.set(0,0,0),0)
    this.gait.reset(hero)
    this.step=0
    this.gait.pose(hero,0,1/120)
  }
  draw(t:number){
    const {hero:h,gait,input:i}=this
    const end=Math.floor((t%5.6)*120+.00001)
    if(this.step>end)this.reset(this.name)
    for(;this.step<end;this.step++){
       const j=this.step
       i.soft=j<157||j>498
       i.dash=j>=329&&j<456
       i.north=j<25||j>589?0:-1
       i.jump=this.name==='leap'&&(j===156||j===197||j===411)
       h.step(1/120,i,false)
       gait.pose(h,j/120,1/120)
    }
    this.model.node.position.set(0,h.p.y,0)
  }
}
