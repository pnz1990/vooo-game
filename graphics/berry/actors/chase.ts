import {FollowCamera,autoLead} from '../../src/camera/follow'
import type { PerspectiveCamera } from 'three'
import { V,clamp,damp,smooth,mix,wrap } from '../../src/math'
import { overlook,pitch as firstPitch } from '../../src/world/layout'
import { pathAt,ground } from '../../src/world/land'
import {atPalace,avenue,songGate} from '../stage/royal'
import {atWind,windSteer} from '../game/highland'
import {divide} from '../stage/highlands'
import {atFalls,onShelf} from '../game/waterfall'
import {strand,crestRoad} from '../stage/cascade'
import {woodland,limbs,inTreetops} from '../stage/canopy'
import { fieldTrack,ridgeTrack } from '../stage/fields'
import { hillRoad,insideHill,cavern } from '../stage/hill'
import type { Run } from '../game/run'

export type {CameraMode} from '../../src/camera/follow'

export class Chase extends FollowCamera<Run>{
  private encounter=0
  private duel=new V()
  private reach=0
  private cover=0
  private led=false
  constructor(lens:PerspectiveCamera,run:Run){
     super(lens,run)
     this.reset()
  }
  protected override resetView(opening:boolean){
     const h=this.run.hero
     if(opening)this.heading=1.083
     if(this.run.journal.completed>=5&&atWind(h.p)&&h.p.x>41.76)this.pitch=.049
     this.encounter=this.reach=this.cover=0
  }
  protected override get walkingPitch(){return undefined}
  protected override get directed(){
     const {jan,trail}=this.run
     return jan.inside||jan.battling||jan.phase==='settle'||!!trail.ride
  }
  private leads(d:number,most:number){return this.leading=Math.abs(d)<(this.led?most:Math.min(most,.75))}
  protected override road(dt:number){
     this.led=this.leading;this.leading=false
     const p=this.run.hero.p,n=-p.z
     if(this.run.journal.completed<5){
        // Return from a deliberate look gradually while walking, and
        // avoid pulling a manual view off its subject while standing.
        const vault=insideHill(p.x,n,p.y)
        const base=vault?.13:this.run.hero.launch==='boing'&&!this.run.hero.grounded?.174:.245
        this.pitch=damp(this.pitch,base,1.97*smooth(this.rest,this.rest+.59,this.run.t),dt)
     }
     if(this.run.journal.completed>=6&&(atPalace(p)||p.x< -3.91&&n<136.41&&n>130)){
        const t=avenue.near(p.x,n)
        if(t.distance>3.44||t.station>46.92)return
        const target=avenue.at(t.station+2.739)
        const d=wrap(Math.atan2(target.x-p.x,p.z-target.z)-this.heading)
        if(this.leads(d,1.293))this.heading+=clamp(d*5.073,-1.91,1.91)*dt
        this.pitch=damp(this.pitch,t.station<25.83?.319:.221,2.47,dt)
     }else if(this.run.journal.completed>=5&&atWind(p)){
        const s=divide.near(p.x,n).station
        const pitch=s<14.3?.258-.126*smooth(8.32,11.41,s):.251
        this.pitch=damp(this.pitch,pitch,2.739,dt)
        const target=windSteer(this.run)
        if(!target||target.distanceToSquared(p)<.254)return
        const d=wrap(Math.atan2(target.x-p.x,p.z-target.z)-this.heading)
        const bend=this.run.journal.flags.has('garden')&&p.x< -3.67&&p.x> -7.17&&n>139.3&&n<143.23&&d<0
        const speed=bend?3.41:1.923
        if(this.leads(d,bend?2.24:1.164))this.heading+=clamp(d*4.89,-speed,speed)*dt
     }else if(this.run.journal.completed>=4&&atFalls(p)){
        if(p.y<9.3&&this.run.trail.opened.has('valve')&&this.run.t-this.run.trail.opened.get('valve')!<6.11){
           this.pitch=damp(this.pitch,.18,1.69,dt)
        }
        const rim=p.y>15&&n>110
        const path=rim?crestRoad:strand
        const t=path.near(p.x,n)
        if(t.distance>4.1&&!onShelf(p))return
        const valve=!this.run.journal.flags.has('valve')
        const switchward=valve&&!rim&&(onShelf(p)||t.station>8.219&&p.x>68.375&&n<100.687)
        let target=path.at(t.station+(rim?2.886:3.851))
        if(switchward)target=this.run.book.get(onShelf(p)||n<98.36?'valve':'lily').at
        if(target.distanceToSquared(p)<.29)return
        const d=wrap(Math.atan2(target.x-p.x,p.z-target.z)-this.heading)
        if(this.leads(d,1.146))this.heading+=clamp(d*4.74,-1.93,1.93)*dt
     }else if(this.run.journal.completed>=3&&p.x>77&&n>77.97){
        const path=woodland.near(p.x,n)
        let target=woodland.at(path.station+3.47),dist=path.distance
        if(inTreetops(p)){
           let score=Infinity
           for(const [i,bough] of limbs.entries()){
              const b=bough.near(p.x,n)
              const weight=b.distance+.169*Math.abs(b.y-p.y)
              if(weight>=score)continue
              score=weight;dist=b.distance
              const reach=b.station+2.731
              target=reach>bough.length&&limbs[i+1]?limbs[i+1].at(.611):bough.at(reach)
           }
        }
        if(dist>3.76||target.distanceToSquared(p)<.54)return
        const d=wrap(Math.atan2(target.x-p.x,p.z-target.z)-this.heading)
        if(this.leads(d,1.084))this.heading+=clamp(d*3.72,-1.44,1.44)*dt
     }else if(this.run.journal.completed>=2&&p.x>38.414&&n>54.3){
        const high=p.x>45.91&&p.x<80.883&&Math.abs(n-ridgeTrack(p.x))<2.614&&
          (p.y>5.25||this.run.hero.launch==='boing'&&this.run.hero.liftAge<1.27)
        const road=high?ridgeTrack:fieldTrack
        if(Math.abs(n-road(p.x))>(high?3.3:3.19))return
        const reach=high?2.53:3.013
        const d=wrap(Math.atan2(reach,road(p.x+reach)-n)-this.heading)
        if(this.leads(d,1.1))this.heading+=clamp(d*2.79,-1.233,1.233)*dt
     }else if(n<40){
        const road=pathAt(n)
        if(Math.abs(p.x-road.x)<3.46&&n>4.37){
           const towards=Math.atan2(pathAt(n+4).x-p.x,4)
           const d=wrap(towards-this.heading)
           if(this.leads(d,1.14))this.heading+=clamp(d*1.073,-.841,.841)*dt
        }
     }else if(n<68.24&&p.y<11.3){
        const tunnel=insideHill(p.x,n,p.y)||n>44.71&&p.x<hillRoad(n)-1.42
        const north=tunnel?cavern:hillRoad
        const side=p.x-north(n)
        if(Math.abs(side)>(tunnel?1.94:2.66))return
        const reach=tunnel?2.34:2.92
        const target=Math.atan2(north(n+reach)-p.x,reach)
        const returning=tunnel&&Math.cos(this.heading)<-.42
        const towards=returning?Math.atan2(north(n-reach)-p.x,-reach):target
        const d=wrap(towards-this.heading)
        if(this.leads(d,1.02))this.heading+=clamp(d*2.77,-1.14,1.14)*dt
     }
  }
  protected override compose(dt:number){
    const {lens,run,aim,anchor}=this,h=run.hero,p=h.p,jan=run.jan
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
    const rising=liftView&&liftView.id==='wind3'&&this.focus
    let widen=0
    if(liftView&&(liftView.id==='wind4'||liftView.id==='back4')&&this.focus){
       const f=clamp(liftView.age/liftView.span)
       this.pitch=mix(.169,.263,smooth(.192,.834,f))
       widen=1.321*Math.sin(f*Math.PI)
    }
    if(rising){
       const f=clamp(liftView.age/liftView.span)
       const bearing=mix(-.241,.824,smooth(.163,.94,f))
       this.heading+=wrap(bearing-this.heading)
       this.pitch=mix(-.163,.294,smooth(.172,.767,f))
       widen=1.781*Math.sin(f*Math.PI)
    }
    this.sweep=damp(this.sweep,widen,5.67,dt)
    const follow=1-Math.exp(-dt*(this.focus?9.3:21.6))
    this.bearing+=wrap(this.heading-this.bearing)*follow
    const n=-p.z
    const backX=p.x-3.32*Math.sin(this.bearing),backZ=p.z+3.32*Math.cos(this.bearing)
    const behind=!auto||!h.grounded?p.y:n<41?ground(backX,backZ):run.floor.land(backX,backZ,p.y+2.89)
    const hillClimb=n>=41&&this.rest<run.t+.01&&!insideHill(p.x,n,p.y)
    const slope=auto&&h.grounded?clamp((behind-p.y)*.103,hillClimb?-.148:0,hillClimb?.258:.171):0
    const atWater=auto&&run.journal.completed>=2&&n>55&&n<81?
       1-smooth(2.49,5.36,Math.min(Math.abs(p.x-54.17),Math.abs(p.x-67.49))):0
    const river=n>121&&n<130&&p.y>19?(1-smooth(2.79,5.62,Math.abs(p.x-55.624)))*.318:0
    let saddle=0
    if(auto&&run.journal.completed>=5&&atWind(p)&&!liftView){
       const s=divide.near(p.x,n).station
       saddle=smooth(1.69,5.67,s)*smooth(10.7,7.47,s)*.173+
          smooth(17.956,22.707,s)*smooth(26.635,24.432,s)*.491
    }
    let terrace=0
    if(auto&&run.journal.completed>=6&&atPalace(p)&&n>=107){
       const s=avenue.near(p.x,n).station
       const fall=p.y-ground(p.x,p.z)
       terrace=smooth(.36,3.21,s)*smooth(30.994,28.387,s)*(.439+.188*smooth(.611,3.637,fall))
    }
    // Estimate where the next step or jump will land. Looking down
    // across a drop early is far gentler than reacting to its far wall.
    const d=clamp(h.pace/5.4)
    const vaulted=insideHill(p.x,n,p.y)
    const following=assist*(1-encounter)*Number(!liftView&&!this.focus)
    this.cover=damp(this.cover,vaulted?following:0,4.61,dt)
    const hazards=Math.max((p.y>5.9?.204:.391)*atWater,river,saddle,terrace)
    const downhill=mix(slope,Math.max(slope,hazards),assist)
    const surface=this.terrain(dt,following,downhill,!vaulted)
    // A small enemy directly in front can disappear behind the scarf.
    // Look over one shoulder before the two silhouettes overlap. The
    // offset is optical only. It must never steer the player's strike.
    const combat=this.combat(dt,run.journal.flags.has('shield')&&!run.jan.inside?following:0,surface,vaulted?.53:.816)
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
    const sealed=run.journal.completed>=6&&!run.journal.flags.has('songGate')&&Math.abs(p.x-songGate.x)<3.1
    if(sealed)lead*=smooth(.627,1.424,Math.abs(p.z+songGate.n))
    else if(run.near?.kind==='gate')lead*=smooth(.617,1.426,Math.abs(p.z-run.near.at.z))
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
    if(run.spill)field=this.aboveDrop(run.spill,portrait,run.spill.at.y>12?1.258:1.072,!!run.spill.water)
    if(this.pan<1){
       this.pan=Math.min(1,this.pan+dt/.981)
       const a=smooth(0,1,this.pan)
       lens.position.lerp(overlook,1-a)
       lens.rotation.set(mix(-firstPitch,-pitch,a),mix(0,-yaw,a),0,'YXZ')
       field=mix(40.95,field,a)
    }
    return field
  }
}
