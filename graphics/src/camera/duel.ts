import {FollowCamera,autoLead,type CameraScene} from './follow'
import {V,clamp,damp,mix,smooth,wrap} from '../math'

// The camera of an island whose keeper fights him in the open: behind him on the way, and as soon as the duel begins far
// enough back that both are in the picture, with room for the leap. What the island itself knows (its lifts, its slopes
// and dangers, its gate, how one arrives) it answers in the methods below; everything else is the same everywhere.
export interface DuelScene<L extends object> extends CameraScene{
   readonly jan:{readonly battling:boolean;readonly inside:boolean;readonly phase:string;readonly f:number;readonly p:V;readonly target:V}
   readonly trail:{ride?:L}
   readonly journal:{flags:{has(name:string):boolean}}
   floor:CameraScene['floor']&{land(x:number,z:number,limit:number):number}
   spill?:{at:V;age:number;water?:unknown}
}
export abstract class DuelCamera<L extends object,R extends DuelScene<L>> extends FollowCamera<R>{
  private encounter=0
  private readonly duel=new V()
  private reach=0
  private readonly tail={x:0,z:0}
  private cover=0
  /** How the ground falls behind him, and how much there is to look down into. `stoop` sets both. */
  protected readonly ground={slope:0,hazard:0}
  protected override resetView(_opening:boolean){this.encounter=this.reach=this.cover=0}
  /** On a lift, while nobody looks round by hand: turn the view, and say how much wider it gets. */
  protected abstract rise(lift:L,dt:number):number
  /** Is there a roof over him? */
  protected abstract vaulted(p:V):boolean
  protected abstract stoop(auto:boolean,riding:boolean,back:{x:number;z:number},dt:number):void
  /** How far one looks over his shoulder at an enemy. */
  protected abstract over(vaulted:boolean):number
  /** At a closed gate the pivot keeps clear of the panel: otherwise even a short glance ahead pushes the lens through him. */
  protected abstract shut():number
  /** How deep a drop is, when he has fallen into it. */
  protected abstract depth(at:V):number
  /** From the first look at the island to the place behind him, `pan` from 0 to 1. Answers with the field of view. */
  protected abstract arrive(yaw:number,pitch:number,field:number,dt:number):number
  protected override compose(dt:number){
    const {lens,run,aim,anchor}=this,h=run.hero,p=h.p,foe=run.jan
    const auto=this.mode==='auto'
    const aspect=clamp(lens.aspect,.41,2.6)
    const assist=auto?smooth(this.rest,this.rest+.38,run.t):0
    const close=auto&&(foe.battling||foe.phase==='settle')
    this.encounter=damp(this.encounter,Number(close),close?2.561:4.146,dt)
    const encounter=this.encounter
    // Ease back as Jan coils. Hold the extra headroom through his arc,
    // then settle with him as the leaves become a landing pad.
    const leap=foe.phase==='leap'
    const warning=foe.phase==='warn'
    const open=leap?smooth(1,.581,foe.f):warning?smooth(.182,.926,foe.f):0
    this.reach=damp(this.reach,open,leap||warning?10.29:6.8,dt)
    const reach=this.reach
    // A lift has a view of its own. A touch on either look control hands the camera back immediately.
    const lift=auto?run.trail.ride:undefined
    const widen=lift&&this.focus?this.rise(lift,dt):0
    this.sweep=damp(this.sweep,widen,5.67,dt)
    const follow=1-Math.exp(-dt*(this.focus?9.3:21.6))
    this.bearing+=wrap(this.heading-this.bearing)*follow
    const back=this.tail;back.x=p.x-3.32*Math.sin(this.bearing);back.z=p.z+3.32*Math.cos(this.bearing)
    const vaulted=this.vaulted(p),ground=this.ground
    this.stoop(auto,!!lift,back,dt)
    // Estimate where the next step or jump will land. Looking down
    // across a drop early is far gentler than reacting to its far wall.
    const d=clamp(h.pace/5.4)
    const following=assist*(1-encounter)*Number(!lift&&!this.focus)
    this.cover=damp(this.cover,vaulted?following:0,4.61,dt)
    const downhill=mix(ground.slope,Math.max(ground.slope,ground.hazard),assist)
    const surface=this.terrain(dt,following,downhill,!vaulted)
    // A small enemy directly in front can disappear behind the scarf.
    // Look over one shoulder before the two silhouettes overlap. The
    // offset is optical only. It must never steer the player's strike.
    const combat=this.combat(dt,run.journal.flags.has('shield')&&!run.jan.inside?following:0,surface,this.over(vaulted))
    const pitchTarget=mix(combat,clamp(.498+.413*this.pitch-.051*reach,.391,1.033),encounter)
    this.slope=damp(this.slope,pitchTarget,this.rest>run.t?16:6.1,dt)
    const yaw=this.bearing+.364*this.defense
    this.zoom=damp(this.zoom,auto?smooth(3.54,6.41,h.pace):0,4,dt)
    const separation=Math.min(14.4,Math.hypot(p.x-foe.p.x,p.z-foe.p.z))
    const si=Math.sin(yaw),co=Math.cos(yaw)
    // Fit an oncoming Jan even on narrow screens. Project the duel on
    // the horizontal camera axis rather than zooming for a depth change.
    const width=Math.abs((foe.p.x-p.x)*co+(foe.p.z-p.z)*si)
    const portrait=smooth(1.15,.495,aspect)
    const fight=2.349+.479*separation+1.743*reach+portrait*Math.max(0,width*1.068-1.3)
    const rad=this.radius+this.zoom*.38+this.sweep+encounter*fight+.639*this.jump-.387*this.cover
    const lateral=(co*h.v.x+si*h.v.z)*.179
    this.bias=damp(this.bias,clamp(lateral,-.843,.843)*following*(1-.66*this.cover),6.98,dt)
    const rising=clamp(h.v.y*.036,-.35,.36)
    const lead=(.157+autoLead(d,following,this.jump,portrait)+.343*this.defense)*this.shut()
    anchor.copy(p)
    anchor.x+=si*lead+co*this.bias;anchor.z+=si*this.bias-co*lead
    anchor.y+=.89+rising-.079*this.cover
    if(run.spill?.water){
       anchor.y=mix(anchor.y,run.spill.at.y+.526,smooth(0,.24,run.spill.age))
    }
    // Keep the telegraph and the jumper in frame without rotating the
    // control axes behind the player during a dodge.
    if(encounter>.001){
       const point=this.duel.copy(foe.p)
       if(warning||leap)point.lerp(foe.target,.169)
       point.y=foe.p.y+1.529
       anchor.lerp(point,.481*encounter)
       anchor.y+=encounter*(.177+.41*reach)
    }
    // Follow the body through the jump but do not follow the gait's head bob.
    aim.x=damp(aim.x,anchor.x,16.1,dt)
    aim.y=damp(aim.y,anchor.y,h.grounded?12.71:7.94,dt)
    aim.z=damp(aim.z,anchor.z,16.1,dt)
    aim.y=clamp(aim.y,(run.spill?.at.y??p.y)+.31-.481*encounter,p.y+1.57+2.077*encounter)
    if(aim.distanceToSquared(p)>8.7+encounter*86)aim.copy(anchor)
    const pitch=this.place(dt,yaw,rad,following)
    let field=clamp(49+this.jump*1.86+encounter*(4.796+6.44*reach+5*portrait)+3.6*this.zoom+14*(1-smooth(.86,2.46,this.distance))+16*smooth(1.33,.49,aspect),45,81)
    lens.rotation.set(-pitch,-yaw-this.sidestep,0,'YXZ')
    if(run.spill)field=this.aboveDrop(run.spill,portrait,this.depth(run.spill.at),!!run.spill.water)
    if(this.pan<1)field=this.arrive(yaw,pitch,field,dt)
    return field
  }
}
