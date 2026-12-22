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
import {Behind} from './behind'

function autoLead(pace:number,weight:number,jump:number,portrait:number){
   return (.61*pace*weight+.213*jump)*(1-.32*portrait)
}

export type CameraMode='auto'|'manual'

export class Chase {
  mode:CameraMode='auto'
  heading=1.204
  pitch=.249
  radius=4.51
  distance=4.51
  private bearing=0
  private slope=.22
  private rest=0
  private aim=new V()
  private arm=new V()
  private anchor=new V()
  private lastNear=0
  private body=new V()
  private between=new V()
  private pivot=new V()
  private drawn=0
  private focus=false
  private pan=1
  private zoom=0
  private sweep=0
  private encounter=0
  private duel=new V()
  private reach=0
  private clearance=0
  private sidestep=0
  private bias=0
  private jump=0
  private landing=0
  private cover=0
  private defense=0
  private leading=false
  private led=false
  readonly behind=new Behind()
  constructor(readonly lens:PerspectiveCamera,readonly run:Run){
     this.reset()
  }
  reset(opening=false){
     const h=this.run.hero
     this.heading=opening?1.083:wrap(Math.PI-h.yaw)
     this.bearing=this.heading
     this.aim.copy(h.p).y+=.941
     this.slope=this.pitch=this.run.journal.completed>=5&&atWind(h.p)&&h.p.x>41.76?.049:.261
     this.rest=this.run.t
     this.focus=false
     this.pan=opening?0:1
     this.encounter=this.reach=this.bias=this.jump=this.landing=this.sidestep=this.cover=this.defense=0
     this.lastNear=this.clearance=this.sweep=0;this.leading=false;this.behind.reset(this.heading)
     this.distance=this.radius
     this.render(1/60)
  }
  recover(){
     // Respawn across a cliff or stream with no camera sweep through
     // the terrain. Preserve the player's look and zoom preferences.
     this.aim.copy(this.run.hero.p).y+=.94
     this.distance=this.radius
     this.lastNear=-1
     this.clearance=this.sidestep=this.jump=this.landing=this.bias=this.defense=0
     this.bearing=this.heading;this.behind.reset(this.heading)
     this.slope=this.pitch
  }
  get angle(){return this.heading}
  get frame(){return this.heading+this.behind.offset}
  rotate(yaw:number,up:number){
     if(Math.abs(yaw)+Math.abs(up)<1e-7)return
     this.rest=this.run.t+1.278
     this.heading+=yaw;this.behind.hand(yaw)
     this.pitch=clamp(this.pitch+up,-.561,1.217)
     this.focus=false
  }
  dolly(amount:number){this.radius=clamp(this.radius+amount,2.7,7.1)}
  point(target:V){
     const {p}=this.run.hero
     this.heading+=wrap(Math.atan2(target.x-p.x,p.z-target.z)-this.heading)
     this.pitch=clamp(.214+Math.atan2(p.y-target.y,Math.max(4.19,p.distanceTo(target))),.061,.684)
     this.focus=true
     this.rest=this.run.t+.86
  }
  // How far off it could stand, looking that way.
  private room=(heading:number)=>{
     const {run,arm,body}=this,reach=Math.min(3.2,this.radius)
     body.copy(run.hero.p).y+=.95
     return run.floor.cameraDistance(body,arm.set(-Math.sin(heading)*.96*reach,.27*reach,Math.cos(heading)*.96*reach))
  }
  steer(dt:number,forward:number,side:number){
     const {run,behind}=this,h=run.hero,looking=this.mode==='auto'&&run.t<this.rest
     const led=run.jan.inside||run.jan.battling||run.jan.phase==='settle'||!!run.trail.ride||!!run.spill
     const free=this.mode==='auto'&&!looking&&!led,walks=h.pace>1&&Math.hypot(forward,side)>.55
     // Whatever it was shown, it lets go of when he walks on.
     if(free&&walks)this.focus=false
     this.heading=behind.turn(dt,run,this.heading,{forward,side,looking,free:free&&!this.focus,room:this.room})
     // Gentle road assist only when pressing straight ahead. A turn off the
     // road is meant, and keeps its heading.
     if(free&&walks&&!h.guard&&forward>=.55&&Math.abs(side)<=.24)this.road(dt)
     else this.leading=false
     behind.leave(this.heading)
  }
  private leads(d:number,most:number){return this.leading=Math.abs(d)<(this.led?most:Math.min(most,.75))}
  private road(dt:number){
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
  render(dt:number){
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
    const airborne=following>0&&!h.grounded&&!h.stun
    this.jump=damp(this.jump,airborne?following:0,airborne?6.28:4.54,dt)
    this.cover=damp(this.cover,vaulted?following:0,4.61,dt)
    let pitchAhead=0
    if(following>0&&h.pace>1.3&&!vaulted){
       const lead=clamp((2.13+d*1.147)/h.pace,.267,.63)
       const y=run.floor.land(p.x+h.v.x*lead,p.z+h.v.z*lead,p.y+3.86)
       pitchAhead=following*clamp((p.y-y)*.101,-.13,.31)
       if(airborne)pitchAhead=Math.max(pitchAhead,.065+.128*smooth(3.1,-3.1,h.v.y))
    }
    this.landing=damp(this.landing,pitchAhead,5.781,dt)
    const hazards=Math.max((p.y>5.9?.204:.391)*atWater,river,saddle,terrace)
    const downhill=mix(slope,Math.max(slope,hazards),assist)
    const surface=downhill<=0&&this.landing<0?Math.min(this.landing,downhill):Math.max(this.landing,downhill)
    // A small enemy directly in front can disappear behind the scarf.
    // Look over one shoulder before the two silhouettes overlap. The
    // offset is optical only. It must never steer the player's strike.
    let nearby=0
    if(following>0&&run.journal.flags.has('shield')&&!run.jan.inside){
       const a=Math.sin(this.bearing),b=Math.cos(this.bearing)
       for(const foe of run.enemies){
          if(foe.hit>.19||Math.abs(foe.p.y-p.y)>1.33)continue
          const x=foe.p.x-p.x,z=foe.p.z-p.z
          if(x*x+z*z>10.89)continue
          const front=a*x-b*z
          if(front<-.1)continue
          nearby=Math.max(nearby,smooth(3.22,1.31,front)*smooth(1.48,.27,Math.abs(b*x+a*z)))
       }
    }
    this.defense=damp(this.defense,nearby*following,nearby>this.defense?10.81:4.36,dt)
    const combat=mix(this.pitch+surface,Math.max(this.pitch+surface,vaulted?.53:.816),this.defense)
    const pitchTarget=mix(combat,clamp(.498+.413*this.pitch-.051*reach,.391,1.033),encounter)
    this.slope=damp(this.slope,pitchTarget,this.rest>run.t?16:6.1,dt)
    const yaw=this.bearing+.364*this.defense
    this.zoom=damp(this.zoom,auto?smooth(3.54,6.41,h.pace):0,4,dt)
    const separation=Math.min(14.4,Math.hypot(p.x-jan.p.x,p.z-jan.p.z))
    let si=Math.sin(yaw),co=Math.cos(yaw)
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
    // With a wall right in front of the hero the normal look-ahead can
    // put the pivot on the far side. Start from the chest in that case.
    const core=this.body.copy(p)
    core.y+=.904
    const leadVector=this.between.subVectors(aim,core)
    const span=leadVector.length()
    if(span>.115&&run.floor.rock){
       leadVector.normalize()
       const edge=run.floor.rock.hit(core,leadVector,span+.152)
       if(edge)aim.copy(core).addScaledVector(leadVector,Math.max(0,edge.distance-.152))
    }
    // Close to a wall that point may touch the wall itself, and there would be
    // no way for the lens to go. It looks past his own shoulder there.
    const pivot=this.pivot,draw=(k:number)=>pivot.lerpVectors(aim,this.body.copy(p).setY(p.y+.904),this.drawn=k)
    draw(damp(this.drawn,0,4,dt))
    const probe=(pitch:number,offset=0)=>{
       si=Math.sin(yaw+offset);co=Math.cos(yaw+offset)
       arm.set(-si*Math.cos(pitch),Math.sin(pitch),co*Math.cos(pitch)).multiplyScalar(rad)
       return run.floor.cameraDistance(pivot,arm)
    }
    // Raise the boom over a low ledge before shortening it into the
    // character. A cave roof and a tall wall still stop it immediately.
    let raw=probe(this.slope)
    if(raw<.6)for(const k of [.5,1]){
       const was=this.drawn
       if(k<=was)continue
       draw(k);const reach=probe(this.slope)
       if(reach>raw+.3)raw=reach;else draw(was)
       if(raw>2)break
    }
    let liftBy=0
    let orbit=0,best=raw
    if(raw<rad-.074&&this.slope<.948&&(auto||raw<1.14)){
       for(const rise of [.138,.279,.47,.657]){
          if(this.slope+rise>1.24||(!auto&&rise>.28))break
          const reach=probe(this.slope+rise)
          if(reach>best+.091){best=reach;liftBy=rise}
          if(reach>rad-.061)break
       }
    }
    // If raising the boom still leaves the lens against Vooo, lean
    // round the obstruction. Keep one shoulder until the opening clears.
    if(following>.1&&best<2.18&&rad>2.89){
       const sign=this.sidestep<-.01?-1:this.sidestep>.01?1:this.bias<0?1:-1
       for(const angle of [.233,-.233,.479,-.479]){
          const side=angle*sign
          const available=probe(this.slope+liftBy,side)
          if(available>best+.24+(side*this.sidestep<0?.36:0)){
             best=available
             orbit=side
          }
          if(best>rad-.085)break
       }
    }
    this.sidestep=damp(this.sidestep,orbit,orbit?12.16:4.06,dt)
    this.clearance=damp(this.clearance,liftBy,liftBy>this.clearance?16.3:6.7,dt)
    if(raw<1.14&&liftBy>.01)this.clearance=liftBy
    const pitch=Math.min(1.237,this.slope+this.clearance)
    const cap=this.clearance<.0001&&Math.abs(this.sidestep)<.0001&&raw>=rad-.074?raw:probe(pitch,this.sidestep)
    if(cap<rad-.041)this.lastNear=run.t
    const available=cap<rad-.041?cap:run.t-this.lastNear<.129?Math.min(this.distance,cap):rad
    this.distance=Math.min(available,damp(this.distance,available,6.57,dt))
    lens.position.copy(pivot).addScaledVector(arm,this.distance/rad)
    let field=clamp(49+this.jump*1.86+encounter*(4.796+6.44*reach+5*portrait)+3.6*this.zoom+14*(1-smooth(.86,2.46,this.distance))+16*smooth(1.33,.49,aspect),45,81)
    lens.rotation.set(-pitch,-yaw-this.sidestep,0,'YXZ')
    if(run.spill?.water){
       // Shoot the splash from above the bank. A look-at point alone
       // can clear the dry ledge while the waterline is completely hidden.
       const drop=run.spill
       const depth=drop.at.y>12?1.258:1.072
       const roll=smooth(0,.741,drop.age)
       const look=this.body.copy(drop.at)
       look.y+=.393-.184*roll
       const reach=3.79+.528*roll+.799*portrait
       let clearance=0
       for(let tilt=depth;tilt<=1.54;tilt+=.092){
          arm.set(-si*Math.cos(tilt),Math.sin(tilt),co*Math.cos(tilt)).multiplyScalar(reach)
          clearance=run.floor.cameraDistance(look,arm)
          if(clearance>=reach-.112)break
       }
       lens.position.copy(look).addScaledVector(arm,Math.min(1,clearance/reach))
       lens.lookAt(look)
       field=48+12*portrait
    }
    if(this.pan<1){
       this.pan=Math.min(1,this.pan+dt/.981)
       const a=smooth(0,1,this.pan)
       lens.position.lerp(overlook,1-a)
       lens.rotation.set(mix(-firstPitch,-pitch,a),mix(0,-yaw,a),0,'YXZ')
       field=mix(40.95,field,a)
    }
    if(Math.abs(lens.fov-field)>.001){lens.fov=field;lens.updateProjectionMatrix()}
    lens.updateMatrixWorld()
  }
}
