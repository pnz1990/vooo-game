import {PerspectiveCamera} from 'three'
import {V,clamp,damp,smooth,mix,wrap} from '../../src/math'
import type {CameraMode} from '../../berry/actors/chase'
import type {Boom} from '../../berry/game/company'
import {pose} from '../../berry/game/scenes'
import {Behind} from '../../berry/actors/behind'
import {Course} from '../../berry/stage/course'
import type {Run} from '../game/run'
import {start} from '../game/places'
import {onMain,mainLong} from '../game/belts'
import {at,bays,cells,feedY,floorY,highDeck,hung,indoors,landingY,lane,lowRun,perch,press,slopeOf,towers,upper} from '../stage/plan'
import {lookout,titleView} from '../stage/title'
import {wallN} from '../stage/wheels'

// The camera of the other islands at work in the factory. It stands behind
// Vooo, rides the belts and the lines with him, and steps back to show the
// whole yard while he drives the crane. A touch on either look control hands
// it back.
const up=(...knots:[x:number,n:number,y:number][])=>new Course(knots,.6)
const ramp=(id:string,a=0,b=1)=>{const s=slopeOf.get(id)!,p=s.point(s.long*a),q=s.point(s.long*b);return new Course([[p.x,-p.z,p.y],[(p.x+q.x)/2,-(p.z+q.z)/2,(p.y+q.y)/2],[q.x,-q.z,q.y]],.6)}
const roads:Course[]=[
   up([15.4,-6,upper],[15.8,4,upper],[17,16,upper],[18.4,25,upper],[18.5,33,upper]),up([18.5,33,upper],[18.9,38,upper],[19,44,upper],[18.6,48.4,upper]),
   up([18.5,33,upper],[24,36.6,upper],[33,37,upper],[43.4,37,upper]),up([20,38.6,upper],[23,40.7,upper],[29.6,40.9,feedY],[33,42.6,feedY]),
   ramp('beltA'),up([62,37,landingY],[64.6,37.4,landingY],[66,41,landingY]),ramp('beltB'),up([66,59,towers.two.y],[66.4,61.6,towers.two.y],[70,63,towers.two.y]),ramp('lane'),up([92,63,towers.east.y],[94.4,63.8,towers.east.y],[94.6,65.4,towers.east.y]),
   up([35,-20.6,landingY],[33.4,-23.4,landingY],[30.6,-24.2,landingY]),ramp('stairs'),
   up([press.x0-6,press.mid,floorY],[press.x0,press.mid,press.y],[press.x1-6,press.mid,press.y],[97,19.6,press.y],[97.3,15.4,floorY],[97,11,floorY]),
   up([highDeck.x1-1,-6.4,highDeck.y],[78.6,-9,perch.y]),up([78.4,-9.4,perch.y],...hung.map(p=>[p.x,-p.z,p.y] as [number,number,number]))
]
const mode=PerspectiveCamera
const turned=new mode()
interface End{at:V;into:Course;from:number;way:number}
const ends=roads.flatMap(road=>[[0,1],[road.length,-1]].map(([from,way]):End=>({at:road.at(from),into:road,from,way})))
const still=()=>matchMedia('(prefers-reduced-motion:reduce)').matches
// From the console the yard is seen from behind him and from above.
const yardEye=at(18.6,37.2,38.6),yardLook=at(cells.x+6.2,cells.n+2.2,23.6)
// The gear board fills the picture, with the rack to its right.
const boardEye=at(40.2,-20.9,28.5),boardLook=at(39.1,wallN,27.1)

export class Chase implements Boom {
  mode:CameraMode='auto'
  heading=0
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
  private flight=0
  private clearance=0
  private sidestep=0
  private bias=0
  private jump=0
  private landing=0
  private defense=0
  private upward=0
  private roll=0
  private gaze=0
  // How much of the picture belongs to the crane.
  private yard=0
  // And how much of it to the gear board.
  private board=0
  private led=false
  private leading=false
  readonly behind=new Behind()
  constructor(readonly lens:PerspectiveCamera,readonly run:Run){this.reset()}
  reset(opening=false){
     const h=this.run.hero
     this.heading=wrap(Math.PI-h.yaw)
     this.bearing=this.heading
     this.aim.copy(h.p).y+=.941
     this.slope=this.pitch=.261
     this.rest=this.run.t
     this.focus=false
     this.pan=opening&&!still()?0:1
     this.bias=this.jump=this.landing=this.sidestep=this.defense=this.upward=this.roll=this.flight=this.gaze=this.yard=this.board=0
     this.lastNear=this.clearance=this.sweep=0;this.led=this.leading=false;this.behind.reset(this.heading)
     this.distance=this.radius
     this.render(1/60)
  }
  recover(){
     this.aim.copy(this.run.hero.p).y+=.94
     this.distance=this.radius
     this.lastNear=-1
     this.clearance=this.sidestep=this.jump=this.landing=this.bias=this.defense=this.flight=this.upward=this.roll=0
     this.bearing=this.heading;this.behind.reset(this.heading)
     this.pitch=Math.max(this.pitch,.2)
     this.slope=this.pitch
  }
  get angle(){return this.heading}
  get frame(){return this.yard>.5?0:this.board>.5?Math.PI:this.heading+this.behind.offset}
  // How much of the first travelling shot is still to come.
  get opening(){return 1-this.pan}
  rotate(yaw:number,up:number){
     if(Math.abs(yaw)+Math.abs(up)<1e-7||this.run.trail.manned)return
     this.rest=this.run.t+1.278
     this.heading+=yaw;this.behind.hand(yaw)
     this.pitch=clamp(this.pitch+up,-.72,1.217)
     this.focus=false
  }
  dolly(amount:number){this.radius=clamp(this.radius+amount,2.7,7.1)}
  point(target:V,aside=0){
     const {p}=this.run.hero
     this.heading+=wrap(Math.atan2(target.x-p.x,p.z-target.z)+aside-this.heading)
     this.pitch=clamp(.214+Math.atan2(p.y-target.y,Math.max(4.19,p.distanceTo(target))),-.32,.684)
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
     const {run,behind}=this,h=run.hero,auto=this.mode==='auto',looking=auto&&run.t<this.rest
     const free=auto&&!looking&&!this.led&&!run.spill&&!run.trail.busy,walks=h.pace>1&&Math.hypot(forward,side)>.55
     // Whatever it was shown, it lets go of when he walks on.
     if(free&&walks)this.focus=false
     this.heading=behind.turn(dt,run,this.heading,{forward,side,looking,free:free&&!this.focus,air:run.glide.up?.8:.4,room:this.room})
     if(free&&walks&&!h.guard){
        this.pitch=damp(this.pitch,.25,1.97*smooth(this.rest,this.rest+.59,run.t),dt)
        // Only whoever runs straight ahead is led along a road.
        if(forward>=.55&&Math.abs(side)<=.24)this.road(dt);else this.leading=false
     }else this.leading=false
     behind.leave(this.heading)
  }
  private road(dt:number){
     const {p,pace}=this.run.hero,target=this.ahead(p.x,-p.z,p.y)
     if(!target||target.distanceToSquared(p)<.3){this.leading=false;return}
     const d=wrap(Math.atan2(target.x-p.x,p.z-target.z)-this.heading)
     // Walking back down a path is as good as walking up it, but whoever
     // turns away from one means it.
     this.leading=Math.abs(d)<(this.leading?1.38:.75)
     const corner=1.48+.238*clamp(pace-3,0,4)
     if(this.leading)this.heading+=clamp(d*4.2,-corner,corner)*dt
  }
  private target=new V()
  // A little further along the way underfoot, and over its end onto the next.
  private ahead(x:number,n:number,y:number){
     const out=this.target
     let near=2.6,road:Course|undefined
     for(const c of roads){const s=c.near(x,n);if(s.distance<near&&Math.abs(s.y-y)<2.2){near=s.distance;road=c}}
     if(!road)return
     const s=road.near(x,n),a=road.at(Math.max(0,s.station-.3)),b=road.at(Math.min(road.length,s.station+.3))
     const way=Math.sin(this.heading)*(b.x-a.x)-Math.cos(this.heading)*(b.z-a.z)<0?-1:1
     const at=s.station+way*3.1
     if(at>=0&&at<=road.length)return road.at(at,0,out)
     const end=road.at(at<0?0:road.length),left=at<0?-at:at-road.length
     let best=2.6,next:End|undefined
     for(const e of ends){
        const d=e.at.distanceTo(end)
        if(e.into===road||d>=best)continue
        e.into.at(e.from+e.way*2.6,0,out)
        if(Math.sin(this.heading)*(out.x-x)-Math.cos(this.heading)*(out.z+n)<.4)continue
        best=d;next=e
     }
     if(!next)return
     return next.into.at(clamp(next.from+next.way*Math.max(.6,left-best*.5),0,next.into.length),0,out)
  }
  render(dt:number){
    const {lens,run,aim,arm,anchor}=this,h=run.hero,p=h.p,{trail}=run,{docks}=trail
    const auto=this.mode==='auto'
    const aspect=clamp(lens.aspect,.41,2.6),portrait=smooth(1.15,.495,aspect)
    const assist=auto?smooth(this.rest,this.rest+.38,run.t):0
    const n=-p.z,home=indoors(p.x,n,p.y),own=this.behind.deliberate
    let widen=0,bank=0
    const turnTo=(x:number,z:number,rate:number,most:number)=>{this.heading+=clamp(wrap(Math.atan2(x,-z)-this.heading)*rate,-most,most)*dt*assist}
    // ------------------------------------------------------- down the line
    const line=docks.lines.ride,sail=run.glide.up
    if(line){
       const {o}=line,x=o.to!.x-o.at.x,z=o.to!.z-o.at.z,near=smooth(0,.10,line.at/line.long)*smooth(1,.86,line.at/line.long)
       if(auto&&assist>0){turnTo(x,z,3.6,2.8);this.pitch=damp(this.pitch,.17,2.6*assist,dt)}
       widen=2.3*near
       if(!still())bank=.05*Math.sin(run.t*1.7)*near
    }
    // ------------------------------------------------------ on a long belt
    // It looks where the belt is going, and up at the hall when it gets there.
    const riding=h.grounded&&docks.belts.carrying>2.4,great=riding&&Math.abs(p.x-35)<1.5&&n<57
    if(great&&auto&&!own&&assist>0){
       onMain(Math.min(mainLong,57-n+5.5),this.target)
       if(n>-19)turnTo(this.target.x-p.x,this.target.z-p.z,1.9,1.2)
       this.pitch=damp(this.pitch,home?mix(.17,.30,smooth(17,8,n)*smooth(-4,3,n)):.24,1.5*assist,dt)
       widen=home?1.7:.8
    }
    if(sail){
       if(!this.focus&&auto&&assist>0)this.pitch=damp(this.pitch,.30,2*assist,dt)
       widen=1.35
       if(!still())bank=-.07*clamp((h.v.x*Math.cos(this.heading)+h.v.z*Math.sin(this.heading))/7)
    }
    // Down the gutter on the seat of his trousers.
    const slides=h.grounded&&docks.belts.carrying>8.6
    if(slides&&auto&&assist>0){turnTo(docks.belts.way.x,docks.belts.way.z,4.4,3.2);this.pitch=damp(this.pitch,.34,3*assist,dt);widen=1.5}
    // Between the boilers one looks up at where the steam goes.
    if(auto&&sail&&trail.mill.steam.riding>.3&&!own&&assist>0){this.pitch=damp(this.pitch,.05,1.8*assist,dt);widen=1.9}
    // Up the lane the barrels have to be seen in time.
    if(auto&&assist>0&&!own&&p.x>69&&p.x<93&&Math.abs(n-63)<4.2&&p.y>27.5&&Math.cos(this.heading-Math.PI/2)>.3){this.pitch=damp(this.pitch,.42,1.8*assist,dt);widen=1.3}
    this.flight=damp(this.flight,line?smooth(0,.10,line.at/line.long)*smooth(1,.9,line.at/line.long):0,3.6,dt)
    this.roll=damp(this.roll,bank,4.4,dt)
    this.sweep=damp(this.sweep,widen,3.2,dt)
    // Turn to what the slingshot has found, up in the air.
    const mark=trail.aim?.high?trail.aim:undefined
    let raise=0,rise=0
    if(mark&&auto){
       rise=Math.atan2(mark.at.y-p.y-1.1,Math.max(3,Math.hypot(mark.at.x-p.x,mark.at.z-p.z)))
       raise=smooth(.1,.55,trail.aimAge)*smooth(.1,.3,rise)
    }
    this.upward=damp(this.upward,raise,3.6,dt)
    const follow=1-Math.exp(-dt*(this.focus?9.3:line?9:21.6))
    this.bearing+=wrap(this.heading-this.bearing)*follow
    const backX=p.x-3.32*Math.sin(this.bearing),backZ=p.z+3.32*Math.cos(this.bearing)
    const behind=!auto||!h.grounded?p.y:run.floor.land(backX,backZ,p.y+2.89)
    // Nothing but air behind him: sink a little, and show more of what lies below.
    const slope=auto&&h.grounded?clamp((behind-p.y)*.103,-.075,.22):0
    const d=clamp(h.pace/5.4)
    const following=assist*Number(!line&&!this.focus)
    const airborne=following>0&&!h.grounded&&!h.stun&&!sail
    this.jump=damp(this.jump,airborne?following:0,airborne?6.28:4.54,dt)
    // Look ahead to where the next step or leap comes down.
    let pitchAhead=0
    if(following>0&&h.pace>1.3&&!sail){
       const lead=clamp((2.13+d*1.147)/h.pace,.267,.63)
       const y=run.floor.land(p.x+h.v.x*lead,p.z+h.v.z*lead,p.y+3.86)
       pitchAhead=following*clamp((p.y-y)*.101,-.13,.2)
       if(airborne)pitchAhead=Math.max(pitchAhead,.065+.15*smooth(3.1,-3.1,h.v.y))
    }
    this.landing=damp(this.landing,pitchAhead,5.781,dt)
    const surface=slope<=0&&this.landing<0?Math.min(this.landing,slope):Math.max(this.landing,slope)
    let nearby=0
    if(following>0){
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
    const combat=mix(this.pitch+surface,Math.max(this.pitch+surface,.62),this.defense)
    const pitchTarget=mix(combat,Math.min(combat,clamp(.2-rise*.74,-.62,.3)),this.upward)
    // Never below the boards he stands on, whose ends would be in the picture.
    const low=auto&&h.grounded?Math.asin(clamp((p.y+.62-aim.y)/Math.max(2,this.distance),-.4,.2)):-9
    this.slope=damp(this.slope,Math.max(low,pitchTarget),this.rest>run.t?16:6.1,dt)
    // Down a line it hangs beside the rope, or there would be nothing to see but
    // rope.
    const yaw=this.bearing+.364*this.defense+.30*this.flight
    this.zoom=damp(this.zoom,auto?smooth(3.54,6.41,h.pace)*Number(!line):0,4,dt)
    let si=Math.sin(yaw),co=Math.cos(yaw)
    const rad=this.radius+this.zoom*.38+this.sweep+.639*this.jump+.5*this.upward
    const lateral=(co*h.v.x+si*h.v.z)*.179
    this.bias=damp(this.bias,clamp(lateral,-.843,.843)*following,6.98,dt)
    const lift=clamp(h.v.y*.036,-.35,.36)*(1-this.flight)
    const lead=(.157+(.61*d*following+.213*this.jump)*(1-.32*portrait)+.343*this.defense)*(1-this.flight)+.9*this.flight
    anchor.copy(p)
    anchor.x+=si*lead+co*this.bias;anchor.z+=si*this.bias-co*lead
    anchor.y+=.89+lift+.42*this.flight
    if(run.spill)anchor.y=mix(anchor.y,run.spill.at.y+.526,smooth(0,.24,run.spill.age))
    const carried=line||riding?30:16.1
    aim.x=damp(aim.x,anchor.x,carried,dt)
    aim.y=damp(aim.y,anchor.y,line||riding?24:h.grounded?12.71:7.94,dt)
    aim.z=damp(aim.z,anchor.z,carried,dt)
    if(!line)aim.y=clamp(aim.y,(run.spill?.at.y??p.y)+.31,p.y+1.57)
    if(aim.distanceToSquared(p)>8.7)aim.copy(anchor)
    // With a wall right in front of the hero the look-ahead could put the
    // pivot on the far side. Start from the chest in that case.
    const core=this.body.copy(p)
    core.y+=.904
    const leadVector=this.between.subVectors(aim,core)
    const span=leadVector.length()
    if(span>.115&&!line){
       leadVector.normalize()
       const edge=run.floor.rock.hit(core,leadVector,span+.152) as {distance:number}|null
       if(edge)aim.copy(core).addScaledVector(leadVector,Math.max(0,edge.distance-.152))
    }
    const pivot=this.pivot,draw=(k:number)=>pivot.lerpVectors(aim,this.body.copy(p).setY(p.y+.904),this.drawn=k)
    draw(damp(this.drawn,0,4,dt))
    const probe=(pitch:number,offset=0)=>{
       si=Math.sin(yaw+offset);co=Math.cos(yaw+offset)
       arm.set(-si*Math.cos(pitch),Math.sin(pitch),co*Math.cos(pitch)).multiplyScalar(rad)
       return run.floor.cameraDistance(pivot,arm)
    }
    // Raise the boom over a low ledge before shortening it into Vooo.
    let raw=probe(this.slope)
    if(raw<.6)for(const k of [.5,1]){
       const was=this.drawn
       if(k<=was)continue
       draw(k);const reach=probe(this.slope)
       if(reach>raw+.3)raw=reach;else draw(was)
       if(raw>2)break
    }
    let liftBy=0,orbit=0,best=raw
    const enough=rad-.061
    if(raw<enough-.013&&this.slope<.948&&(auto||raw<1.14)){
       let score=raw
       for(const more of [.138,.279,.47,.657]){
          if(this.slope+more>1.24||(!auto&&more>.28))break
          const reach=probe(this.slope+more)
          if(reach>score+.091){score=reach;best=reach;liftBy=more}
          if(reach>enough)break
       }
    }
    if(following>.1&&best<2.18&&rad>2.89){
       const sign=this.sidestep<-.01?-1:this.sidestep>.01?1:this.bias<0?1:-1
       for(const angle of [.233,-.233,.479,-.479]){
          const side=angle*sign
          const available=probe(this.slope+liftBy,side)
          if(available>best+.24+(side*this.sidestep<0?.36:0)){best=available;orbit=side}
          if(best>rad-.085)break
       }
    }
    this.sidestep=damp(this.sidestep,orbit,orbit?12.16:4.06,dt)
    this.clearance=damp(this.clearance,liftBy,liftBy>this.clearance?16.3:6.7,dt)
    if(raw<1.14&&Math.abs(liftBy)>.01)this.clearance=liftBy
    const pitch=Math.min(1.237,this.slope+this.clearance)
    const cap=Math.abs(this.clearance)<.0001&&Math.abs(this.sidestep)<.0001&&raw>=rad-.074?raw:probe(pitch,this.sidestep)
    if(cap<rad-.041)this.lastNear=run.t
    const available=cap<rad-.041?cap:run.t-this.lastNear<.129?Math.min(this.distance,cap):rad
    this.distance=Math.min(available,damp(this.distance,available,6.57,dt))
    lens.position.copy(pivot).addScaledVector(arm,this.distance/rad)
    const speed=line?line.v/14.5:0
    let field=clamp(49+this.jump*1.86+9*this.flight*speed+3.6*this.zoom+4*this.upward+14*(1-smooth(.86,2.46,this.distance))+16*smooth(1.33,.49,aspect),45,81)
    // Where the ground keeps the lens from sinking far enough, it tilts.
    this.gaze=damp(this.gaze,Math.max(this.upward,Number(auto&&this.focus))*clamp(pitch-pitchTarget,0,.36),7,dt)
    field=Math.min(81,field+8*smooth(.05,.34,this.gaze))
    lens.rotation.set(this.gaze-pitch,-yaw-this.sidestep,this.roll,'YXZ')
    if(run.spill){
       // From above: Vooo sinks into the harbour, or into the dark of the well.
       const drop=run.spill,depth=1.02,look=this.body.copy(drop.at)
       look.y+=.5
       const reach=4.6+.9*smooth(0,.8,drop.age)+.8*portrait
       let clearance=0
       for(let tilt=depth;tilt<=1.54;tilt+=.092){
          arm.set(-si*Math.cos(tilt),Math.sin(tilt),co*Math.cos(tilt)).multiplyScalar(reach)
          clearance=run.floor.cameraDistance(look,arm)
          if(clearance>=reach-.112)break
       }
       lens.position.copy(look).addScaledVector(arm,Math.min(1,clearance/reach))
       lens.lookAt(look)
       field=50+12*portrait
    }
    // ----------------------------------------------- the whole yard at once
    const {crane}=docks
    this.yard=damp(this.yard,Number(crane.manned),crane.manned?3.1:4.2,dt);if(this.yard<.002)this.yard=0
    const narrow=(v:number)=>2*Math.atan(Math.tan(v*Math.PI/360)*Math.max(1,1.5/aspect)**.62)*180/Math.PI
    if(this.yard){
       const w=smooth(0,1,this.yard),q=lens.quaternion.clone(),look=this.between.copy(yardLook)
       look.x+=(crane.x-look.x)*.22;look.z+=(-crane.n-look.z)*.22
       lens.position.lerp(yardEye,w);turned.position.copy(lens.position);turned.lookAt(look);lens.quaternion.slerpQuaternions(q,turned.quaternion,w)
       field=mix(field,narrow(52),w)
    }
    // --------------------------------------------- the gear board and the rack
    const at=trail.mill.board
    this.board=damp(this.board,Number(at.manned),at.manned?3.6:4.6,dt);if(this.board<.002)this.board=0
    if(this.board){
       const w=smooth(0,1,this.board),q=lens.quaternion.clone(),look=this.between.copy(boardLook),eye=this.body.copy(boardEye)
       look.x+=(at.cursor.x-look.x)*.14;look.y+=(at.cursor.y-look.y)*.10;eye.x+=(at.cursor.x-eye.x)*.10
       lens.position.lerp(eye,w);turned.position.copy(lens.position);turned.lookAt(look);lens.quaternion.slerpQuaternions(q,turned.quaternion,w)
       field=mix(field,narrow(50),w)
    }
    this.led=!!(line||trail.scene||trail.manned)||!own&&great
    const {scene}=trail
    if(scene){
       const eye=this.body,look=this.between,q=lens.quaternion.clone(),view=pose(scene,eye,look)
       const w=scene.glide?smooth(0,1.5,scene.age)*smooth(0,1.2,scene.span-scene.age):1
       lens.position.lerp(eye,w);turned.position.copy(lens.position);turned.lookAt(look);lens.quaternion.slerpQuaternions(q,turned.quaternion,w)
       // Upright screens see less to either side.
       field=mix(field,narrow(view),w)
    }
    if(this.pan<1){
       this.pan=Math.min(1,this.pan+dt*(.34+.16*h.pace))
       // From the painting on the title page down to his shoulder.
       const a=smooth(0,1,this.pan),view=titleView(lens.aspect),q=lens.quaternion.clone(),from=this.body.copy(lookout),begin=start()
       const way=this.between.set(mix(from.x,lens.position.x,a),mix(from.y,lens.position.y,a)+1.2*Math.sin(a*Math.PI),mix(from.z,lens.position.z,a))
       turned.rotation.set(-view.pitch,-view.yaw,0,'YXZ')
       lens.position.copy(way);lens.quaternion.slerpQuaternions(turned.quaternion,q,smooth(.05,1,this.pan))
       field=mix(view.fov,field,a)
       void begin
    }
    if(Math.abs(lens.fov-field)>.001){lens.fov=field;lens.updateProjectionMatrix()}
    lens.updateMatrixWorld()
  }
}
void bays;void lane;void lowRun
