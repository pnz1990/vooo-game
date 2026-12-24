import {FollowCamera,autoLead} from '../../src/camera/follow'
import type {PerspectiveCamera} from 'three'
import {V,clamp,damp,smooth,mix,wrap} from '../../src/math'
import {eastWay,hall,indoors,lava,mine,onHall,rimRoad,shoulder,slopes,westWay} from '../stage/mountain'
import {gardenRoads,landing,landingView,lookout,lookAcross} from '../stage/gardens'
import type {Run} from '../game/run'

// Berry Island's camera, taught the shape of a mountain: it follows the
// nearest trail, walks round the halls and looks down when lava is close.
const roads=[slopes,westWay,eastWay,shoulder,rimRoad]
export class Chase extends FollowCamera<Run>{
  private encounter=0
  private duel=new V()
  private reach=0
  private cover=0
  private hazard=0
  constructor(lens:PerspectiveCamera,run:Run){
     super(lens,run,{steering:'trail',pullPivot:false})
     this.reset()
  }
  protected override resetView(){this.encounter=this.reach=this.cover=0}
  protected override get directed(){return this.run.jan.inside||!!this.run.trail.ride}
  protected override get walkingPitch(){
     const {p}=this.run.hero
     return indoors(p.x,-p.z,p.y)?.17:.255
  }
  protected override road(dt:number){
     const p=this.run.hero.p,n=-p.z
     const target=this.ahead(p.x,n,p.y)
     if(!target||target.distanceToSquared(p)<.3)return
     const d=wrap(Math.atan2(target.x-p.x,p.z-target.z)-this.heading)
     // Walking back down a trail is as good as walking up it.
     if(n< -7&&Math.abs(d)<1.38){
        const corner=1.48+.238*clamp(this.run.hero.pace-3,0,4)
        this.heading+=clamp(d*4.36,-corner,corner)*dt
     }else if(Math.abs(d)<1.12)this.heading+=clamp(d*3.6,-1.5,1.5)*dt
  }
  private ahead(x:number,n:number,y:number){
     const out=this.target
     const r=Math.hypot(x-hall.x,n-hall.n)
     if(x>14.2&&x<21.1&&n>62.64&&n<66.51&&y>13.6&&y<18.69&&Math.abs(Math.sin(this.heading))>.69){
        const east=Math.sin(this.heading)>0
        return out.set(east?21.65:14.57,15,east?-65.78:-64.38)
     }
     if(r<hall.r&&y<24){
        if(r<hall.pillar+3)return
        const a=this.run.trail.turn(),way=Math.cos(this.heading+a*Math.PI/180+Math.PI/2)>0?1:-1
        const [tx,tn]=onHall(a+way*17,11.5)
        return out.set(tx,y,-tn)
     }
     if(n>126&&indoors(x,n,y)){
        // Whichever tunnel points most nearly where the player is looking.
        let best=.45,found=false
        for(const m of mine.rooms){
           const dx=m.b[0]-m.a[0],dn=m.b[1]-m.a[1],l=Math.hypot(dx,dn)
           if(l<.1)continue
           const f=clamp(((x-m.a[0])*dx+(n-m.a[1])*dn)/(l*l))
           if(Math.hypot(x-m.a[0]-f*dx,n-m.a[1]-f*dn)>m.r)continue
           const look=(Math.sin(this.heading)*dx+Math.cos(this.heading)*dn)/l
           if(Math.abs(look)<best)continue
           best=Math.abs(look);found=true
           const g=f+Math.sign(look)*2.8/l
           out.set(m.a[0]+dx*g,y,-(m.a[1]+dn*g))
        }
        return found?out:undefined
     }
     let near=3.3,road
     for(const c of n< -7?gardenRoads:roads){const s=c.near(x,n);if(s.distance<near&&Math.abs(s.y-y)<3.4){near=s.distance;road=c}}
     if(!road)return
     const s=road.near(x,n),a=road.at(s.station-.3),b=road.at(s.station+.3)
     const way=Math.sin(this.heading)*(b.x-a.x)-Math.cos(this.heading)*(b.z-a.z)<0?-1:1
     const at=s.station+way*3.1
     if(at<0||at>road.length)return n< -7?lookAcross(road,at,out):undefined
     return road.at(at,0,out)
  }
  protected override compose(dt:number){
    const {lens,run,aim,arm,anchor}=this,h=run.hero,p=h.p,jan=run.jan
    const auto=this.mode==='auto'
    const aspect=clamp(lens.aspect,.41,2.6)
    const assist=auto?smooth(this.rest,this.rest+.38,run.t):0
    const close=auto&&(jan.battling||jan.phase==='settle')
    this.encounter=damp(this.encounter,Number(close),close?2.561:4.146,dt)
    const encounter=this.encounter
    // Ease back as Jan coils. Hold the extra headroom through his arc,
    // then settle with him as the leaves become a landing pad.
    const leap=jan.phase==='leap'
    const warning=jan.phase==='warn'
    const open=leap?smooth(1,.581,jan.f):warning?smooth(.182,.926,jan.f):0
    this.reach=damp(this.reach,open,leap||warning?10.29:6.8,dt)
    const reach=this.reach
    // A hands-off lift starts facing the sheet of water. Broaden the view
    // as the lake opens up and settle behind the rider before touchdown.
    // A touch on either look control hands the camera back immediately.
    const liftView=auto?run.trail.ride:undefined
    let widen=0
    if(liftView&&this.focus){
       const f=clamp(liftView.age/liftView.span),far=liftView.span>3
       const to=liftView.vent.target!
       this.heading+=wrap(Math.atan2(to.x-liftView.from.x,liftView.from.z-to.z)-this.heading)*(1-Math.exp(-dt*2.7))
       this.pitch=liftView.vent.ferry?mix(.036,.294,smooth(.42,.96,f)):mix(far?-.18:.1,far?.42:.3,smooth(.16,.8,f))
       widen=(far?3.4:1.2)*Math.sin(f*Math.PI)
    }
    this.sweep=damp(this.sweep,widen,5.67,dt)
    const follow=1-Math.exp(-dt*(this.focus?9.3:21.6))
    this.bearing+=wrap(this.heading-this.bearing)*follow
    const n=-p.z
    const backX=p.x-3.32*Math.sin(this.bearing),backZ=p.z+3.32*Math.cos(this.bearing)
    const vaulted=indoors(p.x,n,p.y)
    const behind=!auto||!h.grounded?p.y:run.floor.land(backX,backZ,p.y+2.89)
    const slope=auto&&h.grounded&&!vaulted?clamp((behind-p.y)*.103,-.13,.22):0
    // Look down into the fire a little before the next jump.
    let burning=0
    if(auto&&!liftView){
       const si=Math.sin(this.bearing),co=Math.cos(this.bearing)
       for(const d of [1.4,2.6,3.8]){
          const a=p.x+si*d,b=n+co*d
          if(lava(a,b)>run.floor.land(a,-b,p.y+1))burning=Math.max(burning,smooth(4.6,1.4,d))
       }
       const keys=p.x>17&&p.x<31.5&&n>62&&n<78.3&&p.y<23
       burning*=keys?.35:vaulted?.2:.34
    }
    // Estimate where the next step or jump will land. Looking down
    // across a drop early is far gentler than reacting to its far wall.
    const d=clamp(h.pace/5.4)
    const following=assist*(1-encounter)*Number(!liftView&&!this.focus)
    this.cover=damp(this.cover,vaulted?following:0,4.61,dt)
    this.hazard=damp(this.hazard,burning,3.4,dt)
    const hazards=this.hazard
    const downhill=mix(slope,Math.max(slope,hazards),assist)
    const surface=this.terrain(dt,following,downhill,!vaulted)
    // A small enemy directly in front can disappear behind the scarf.
    // Look over one shoulder before the two silhouettes overlap. The
    // offset is optical only. It must never steer the player's strike.
    const combat=this.combat(dt,run.journal.flags.has('shield')&&!run.jan.inside?following:0,surface,vaulted?.5:.76)
    const pitchTarget=mix(combat,clamp(.498+.413*this.pitch-.051*reach,.391,1.033),encounter)
    this.slope=damp(this.slope,pitchTarget,this.rest>run.t?16:6.1,dt)
    const yaw=this.bearing+.364*this.defense
    this.zoom=damp(this.zoom,auto?smooth(3.54,6.41,h.pace):0,4,dt)
    const separation=Math.min(14.4,Math.hypot(p.x-jan.p.x,p.z-jan.p.z))
    const si=Math.sin(yaw),co=Math.cos(yaw)
    // Fit an oncoming Jan even on narrow screens. Project the duel on
    // the horizontal camera axis rather than zooming for a depth change.
    const width=Math.abs((jan.p.x-p.x)*co+(jan.p.z-p.z)*si)
    const portrait=smooth(1.15,.495,aspect)
    const fight=2.349+.479*separation+1.743*reach+portrait*Math.max(0,width*1.068-1.3)
    const rad=this.radius+this.zoom*.38+this.sweep+encounter*fight+.639*this.jump-.387*this.cover
    const lateral=(co*h.v.x+si*h.v.z)*.179
    this.bias=damp(this.bias,clamp(lateral,-.843,.843)*following*(1-.66*this.cover),6.98,dt)
    const lift=clamp(h.v.y*.036,-.35,.36)
    let lead=.157+autoLead(d,following,this.jump,portrait)+.343*this.defense
    // At a closed gate keep the pivot clear of the panel. Otherwise
    // even a short forward glance can push the lens through the player.
    if(run.near?.kind==='gate')lead*=smooth(.617,1.426,run.near.at.distanceTo(p))
    anchor.copy(p)
    anchor.x+=si*lead+co*this.bias;anchor.z+=si*this.bias-co*lead
    anchor.y+=.89+lift-.079*this.cover
    if(run.spill?.water){
       anchor.y=mix(anchor.y,run.spill.at.y+.526,smooth(0,.24,run.spill.age))
    }
    // Keep the telegraph and the jumper in frame without rotating the
    // control axes behind the player during a dodge.
    if(encounter>.001){
       const point=this.duel.copy(jan.p)
       if(warning||leap)point.lerp(jan.target,.169)
       point.y=jan.p.y+1.529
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
    if(run.spill)field=this.aboveDrop(run.spill,portrait,1.16,!!run.spill.water)
    if(this.pan<1){
       this.pan=Math.min(1,this.pan+dt*(.46+.184*h.pace))
       const a=smooth(0,1,this.pan)
       // Open on the whole mountain, then settle behind Vooo.
       // Orbit the moving shoulder from the very first step. A chord
       // through the camera arc used to push the player out of frame.
       const dx=lookout.x-landing.x,dz=lookout.z-landing.z
       const entry=Math.atan2(-dx,dz),arc=entry+wrap(yaw+this.sidestep-entry)*a
       const reach=mix(Math.hypot(dx,dz),this.distance*Math.cos(pitch),a)
       const height=mix(lookout.y-landing.y-.941,Math.sin(pitch)*this.distance,a)
       arm.set(-Math.sin(arc)*reach,height,Math.cos(arc)*reach)
       const r=arm.length(),limit=run.floor.cameraDistance(aim,arm)
       lens.position.copy(aim).addScaledVector(arm,mix(1,Math.min(1,limit/r),smooth(0,.54,a)))
       lens.rotation.set(mix(-landingView.pitch,-pitch,a),-arc+(entry-landingView.yaw)*(1-a),0,'YXZ')
       field=mix(landingView.fov+16*smooth(1.15,.495,lens.aspect),field,a)
    }
    return field
  }
}
