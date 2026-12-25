import {CameraRoutes} from '../../src/camera/routes'
import {FollowCamera,autoLead,aerialView} from '../../src/camera/follow'
import type {PerspectiveCamera} from 'three'
import {V,clamp,damp,smooth,mix,wrap} from '../../src/math'
import {Course} from '../../src/environment/course'
import type {Run} from '../game/run'
import {onMain,mainLong} from '../game/belts'
import {at,bays,cellarY,cells,far,feedY,gantryY,northBank,tide,floorY,highDeck,hung,indoors,landingY,lane,lowRun,perch,press,slopeOf,towers,upper} from '../stage/plan'
import {lookout,titleView} from '../stage/title'
import {crown,shelf,spine,street,tower,upY} from '../stage/tower'
import {gapOf} from '../game/cable'
import {boards,camp,east,flues,roofY,skylight,west} from '../stage/roofs'
import {wallN} from '../stage/wheels'
import {depot as round} from '../stage/depot'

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
   // Under the hall: the first rooms, along the bank, over the ground of the
   // lake, on the walk under the ceiling, and round through the tunnel.
   up([50,-23,cellarY],[50.4,-18,cellarY],[53.4,-15.6,cellarY],[58,-15.2,cellarY],[63.4,-15.4,cellarY],[66.6,-16.6,cellarY]),up([50,-18,cellarY],[50,-12,cellarY],[50,-6.4,cellarY],[49,-4.4,cellarY]),up([50,-5.4,cellarY],[44,-5.4,cellarY],[39,-6.2,cellarY],[28,-6.2,cellarY],[25.4,-5,cellarY],[24.4,-1.8,cellarY]),
   ramp('deepStairs'),up([70,-4.6,tide.causeway],[72,-3,tide.causeway],[72.2,1,tide.causeway],[72.2,10,tide.causeway],[72,16,tide.causeway],[69.6,17.5,tide.causeway],[63.4,17.6,tide.causeway],[61.6,19.4,tide.causeway],[60.6,22.4,tide.causeway],[56,22.9,tide.causeway],[37.2,22.9,tide.causeway]),up([71.4,5.2,tide.causeway],[66,5.2,tide.causeway],[49,5.2,tide.causeway]),
   up([73,24.4,gantryY],[67,24.5,gantryY],[56,24.5,gantryY],[45.4,24.5,gantryY],[39.6,24.9,gantryY]),up([77,24.4,gantryY],[84,24.5,gantryY],[90.4,24.5,gantryY],[96,24,gantryY],[102.4,23.4,gantryY]),up([66.4,25.4,northBank.y],[72.6,25.6,northBank.y]),
   up([77,5.3,far.y],[90,5.2,far.y],[95.6,3,far.y],[98.4,-2,far.y],[99,-7,far.y],[99,-13,cellarY],[97,-15.8,cellarY],[92,-16,cellarY],[84,-16,cellarY],[76,-16,cellarY],[71,-15.6,cellarY]),
   // The tower: over the bridge, along the street against the belt, round to
   // the trays, and from the shelf up to the clock.
   up([50,-29.6,upY],[50,-36,upY],[50,-44,upY],[50,-49,upY]),up([50,-49.6,upY],[52,-51,upY],[52.4,-54,upY],[52.4,-59.6,upY]),up([35.4,-74.7,street.y],[42,-74.7,street.y],[52,-74.7,street.y],[62,-74.7,street.y]),
   up([63.4,-74,street.y],[63.6,-70,street.y],[63.2,-65,street.y],[60.4,-62,street.y],[55,-62,street.y]),up([58.4,-73,shelf.y],[62,-72.4,shelf.y],[63.6,-70,shelf.y]),up([63.6,-69,shelf.y],[63.6,-60,tower.floor]),
   // The ridge, from one end to the other, and down to what stands on the slopes.
   up([8,0,boards.y],[24,0,boards.y],[44,0,boards.y],[60,0,boards.y],[86,0,boards.y]),up([51.5,-3,camp.y],[51.5,-8,roofY(8)+.6],[51.5,-13,roofY(13)]),up([51.5,3,camp.y],[51.5,8,roofY(8)+.6],[51.5,13,roofY(13)]),
   up([highDeck.x1-1,-6.4,highDeck.y],[78.6,-9,perch.y]),up([78.4,-9.4,perch.y],...hung.map(p=>[p.x,-p.z,p.y] as [number,number,number]))
]
const still=()=>matchMedia('(prefers-reduced-motion:reduce)').matches
// From the console the yard is seen from behind him and from above.
const yardEye=at(18.6,37.2,38.6),yardLook=at(cells.x+6.2,cells.n+2.2,23.6)
// The gear board fills the picture, with the rack to its right.
const boardEye=at(40.2,-20.9,28.5),boardLook=at(39.1,wallN,27.1)

export class Chase extends FollowCamera<Run>{
  private led=false
  private flight=0
  private upward=0
  private roll=0
  private gaze=0
  private yard=0
  private board=0
  // On air through the tubes.
  private air=0
  private tube?:{point(s:number,out?:V):V;long:number}
  private along=0
  // In the Shipping Hall, with somebody who is five times as heavy as he is.
  private encounter=0
  private duel=new V()
  private wall=0
  private look=0
  // How far it turns its head on top of that, to have both in the picture.
  private swivel=0
  // When he comes too near the lens, it climbs over him.
  private crowd=0
  private dip=0
  private tuck=0
  private rail=[{x:0,n:0,y:0},{x:0,n:0,y:0}] as const
  constructor(lens:PerspectiveCamera,run:Run){
     const routes=new CameraRoutes(roads,{width:2.6,height:2.2,gap:2.6})
     super(lens,run,{...aerialView,routes})
     this.reset()
  }
  protected override resetView(){
     this.upward=this.roll=this.flight=this.gaze=this.yard=this.board=this.air=this.encounter=this.wall=this.tuck=this.look=this.swivel=this.crowd=this.dip=0
     this.led=false
  }
  protected override recoverView(){this.flight=this.upward=this.roll=0}
  protected override get directed(){return this.led||this.run.trail.busy}
  protected override get airControl(){return this.run.glide.up?.8:.4}
  override get frame(){return this.yard>.5?0:this.board>.5?Math.PI:super.frame+this.tuck+this.swivel}
  override rotate(yaw:number,up:number){if(!this.run.trail.manned)super.rotate(yaw,up)}
  // How far round to the side the lens has to go to see both of them. From
  // behind Vooo is best, as long as there is room for it: not in the wall, and
  // not in the banana.
  private aside(face:number,apart:number,portrait:number){
     const {p}=this.run.hero,{jan}=this.run,x=p.x-round.x,z=p.z+round.n,need=Math.min(7,this.radius+1.5+.30*apart)+portrait*2.2,c=x*x+z*z-(round.r-1.1)**2,half=Math.atan(Math.tan(this.lens.fov*Math.PI/360)*this.lens.aspect)*.94
     let best=0,cost=Infinity
     for(let i=-11;i<=11;i++){
        const turn=i*.18,g=face+turn,bx=-Math.sin(g),bz=Math.cos(g),b=x*bx+z*bz,room=b*b>c?Math.max(.3,-b+Math.sqrt(b*b-c)):.3,far=Math.min(room,need)
        // Where he is in the picture then, and how much of it he fills.
        const u=jan.p.x-p.x-bx*far,v=jan.p.z-p.z-bz*far,l=Math.hypot(u,v),close=Math.max(0,4.2-l),off=Math.abs(wrap(Math.atan2(u,-v)-g))+1.7/Math.max(2,l)+.16-2*half
        const bad=Math.abs(turn)*(.45+.10*Math.min(7,apart))+1.1*(need-far)+1.4*close+14*Math.max(0,off)+.55*Math.abs(turn-this.look)
        if(bad<cost){cost=bad;best=turn}
     }
     return best
  }
  protected override compose(dt:number){
    const {lens,run,aim,anchor}=this,h=run.hero,p=h.p,{trail}=run,{docks}=trail
    const auto=this.mode==='auto'
    const aspect=clamp(lens.aspect,.41,2.6),portrait=smooth(1.15,.495,aspect)
    const assist=auto?smooth(this.rest,this.rest+.38,run.t):0
    const n=-p.z,home=indoors(p.x,n,p.y),own=this.behind.deliberate
    let widen=0,bank=0
    const turnTo=(x:number,z:number,rate:number,most:number)=>{this.heading+=clamp(wrap(Math.atan2(x,-z)-this.heading)*rate,-most,most)*dt*assist}
    // ------------------------------------------------------- down the line
    const line=docks.lines.ride,sail=run.glide.up,trip=trail.tower.tubes.ride
    if(trip){this.tube=trip.c;this.along=trip.at;const w=trip.c.along(Math.min(trip.c.long-.1,trip.at+2),this.target);if(Math.hypot(w.x,w.z)>.3)this.heading+=wrap(Math.atan2(w.x,-w.z)-this.heading)*(1-Math.exp(-dt*5));this.pitch=damp(this.pitch,.24,3,dt);this.rest=Math.min(this.rest,run.t)}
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
    // Up on a tray: it turns until he looks at the deck where he gets off. That
    // side of the chain is free all the way, through the middle of the ring.
    const tray=h.grounded&&trail.tower.has('spineOn')&&Math.abs(p.x-spine.x-spine.off)<1.3&&Math.abs(n-spine.n)<1.3&&p.y>spine.low&&p.y<crown.y+.6
    if(tray&&auto&&!own&&assist>0){turnTo(-.12,-1,1.7,1.5);this.pitch=damp(this.pitch,mix(.10,.20,smooth(crown.y-7,crown.y-1,p.y)),1.6*assist,dt);widen=1.1}
    // On the roofs. In a basket it looks where the rope goes, and at the arms in
    // time; in warm air it looks up to where he will get off.
    const {roofs}=trail,car=h.grounded&&p.y>60?roofs.cable.here():undefined
    if(car&&auto&&!own){
       const l=car.line?east:west,s=(roofs.cable.run+roofs.cable.phaseOf(car.line)+car.i)*gapOf(car.line),a=l.at(s,this.rail[0]),b=l.at(s+7.5,this.rail[1])
       if(assist>0)turnTo(b.x-a.x,-(b.n-a.n),1.5,1.0)
       this.pitch=damp(this.pitch,.21,1.4*assist,dt);widen=2.1
    }else if(h.grounded&&p.y>60&&roofs.vane.here()!==undefined)widen=1.6
    if(auto&&sail&&roofs.breath.riding>.3&&!own&&assist>0){const o=flues[Math.max(0,roofs.breath.which)];this.pitch=damp(this.pitch,mix(.06,.30,smooth(o.top-9,o.top-1,p.y)),1.8*assist,dt);widen=2.2}
    // ------------------------------------------------------ the Shipping Hall
    // The lens keeps both of them in the picture from the side of Vooo, and
    // swings round only as fast as one can think. When he hangs in the air it
    // looks up at him, and from up there it looks down.
    const {jan}=run,{depot}=trail,meet=auto&&depot.here&&!trail.scene&&(jan.battling||jan.phase==='settle'),aloft=meet&&jan.high
    this.encounter=damp(this.encounter,Number(meet&&!aloft),meet?2.6:3.6,dt)
    const {encounter}=this,separation=Math.min(16,Math.hypot(p.x-jan.p.x,p.z-jan.p.z)),above=aloft&&p.y<jan.p.y+.5&&!this.focus
    if(meet){
       this.focus=false
       const face=Math.atan2(jan.p.x-p.x,p.z-jan.p.z),steady=jan.act==='charge'||jan.act==='turn'&&jan.f>.35||jan.act==='notice'
       // While he sets off and comes, the picture stays as it is.
       if(!steady)this.look=damp(this.look,aloft?0:this.aside(face,separation,portrait),3.2+3.4*this.crowd,dt)
       const d=wrap(face+this.look-this.heading),free=aloft?.10:.26,fast=1.5+1.7*this.crowd
       if(assist>0&&separation>1.2&&Math.abs(d)>free)this.heading+=clamp((d-Math.sign(d)*free)*1.7,-fast,fast)*dt*assist
       if(aloft&&assist>0){const under=jan.p.y+1.9-p.y;this.pitch=damp(this.pitch,h.grounded&&under>3?.10:mix(.50,.12,smooth(0,8,under)),1.8*assist,dt);widen=2.6}
    }else if(auto&&depot.here&&assist>0&&!own&&!trail.scene){
       // Afterwards one wants to see the doors, and what is on the ring.
       if(sail&&depot.riding>.3){this.pitch=damp(this.pitch,.16,1.8*assist,dt);widen=2.2}
       else if(depot.delivering&&h.grounded&&p.y<jan.p.y+1){this.pitch=damp(this.pitch,.40,1.6*assist,dt);widen=2.4}
       else widen=Math.max(widen,1.2)
    }
    // Over the open roof one looks down into the hall.
    if(auto&&!h.grounded&&!own&&assist>0&&roofs.wings>.6&&p.x>skylight.x0-3&&p.x<skylight.x1+3&&Math.abs(n)<8&&p.y>40&&p.y<62){this.pitch=damp(this.pitch,.62,2.4*assist,dt);widen=1.6}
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
    if(above){rise=Math.atan2(jan.p.y+1.6-p.y,Math.max(4,separation));raise=smooth(.12,.5,rise)*(sail?.45:.8)}
    this.upward=damp(this.upward,raise,3.6,dt)
    const follow=1-Math.exp(-dt*(this.focus?9.3:line?9:21.6))
    this.bearing+=wrap(this.heading-this.bearing)*follow
    const backX=p.x-3.32*Math.sin(this.bearing),backZ=p.z+3.32*Math.cos(this.bearing)
    const behind=!auto||!h.grounded?p.y:run.floor.land(backX,backZ,p.y+2.89)
    // Nothing but air behind him: sink a little, and show more of what lies below.
    const slope=auto&&h.grounded?clamp((behind-p.y)*.103,-.075,.22):0
    const d=clamp(h.pace/5.4)
    const following=assist*(1-encounter)*Number(!line&&!this.focus)
    const surface=this.terrain(dt,following,slope,true,sail)
    const combat=this.combat(dt,following,surface,.62)
    // With his back to the wall there is no room behind him. Then the lens
    // climbs up along it, and looks down on both of them.
    const reach_=this.radius+this.zoom*.38+this.sweep+1.5+.30*separation+portrait*2.2
    let steep=0,room=99
    if(meet){
       const x=aim.x-round.x,z=aim.z+round.n,bx=-Math.sin(this.bearing),bz=Math.cos(this.bearing),b=x*bx+z*bz,c=x*x+z*z-(round.r-.75)**2
       room=Math.max(.5,-b+Math.sqrt(Math.max(0,b*b-c)));steep=Math.acos(clamp(room/reach_,.58,1))
    }
    this.wall=damp(this.wall,steep*encounter,steep>this.wall?6:2.4,dt)
    const pitchTarget=mix(mix(combat,Math.min(combat,clamp(.2-rise*.74,-.62,.3)),this.upward),Math.max(this.wall,clamp(.26+.413*this.pitch+.10*depot.dusk,.28,1.03)),encounter)
    // Never below the boards he stands on, whose ends would be in the picture.
    const low=auto&&h.grounded?Math.asin(clamp((p.y+.62-aim.y)/Math.max(2,this.distance),-.4,.2)):-9
    this.slope=damp(this.slope,Math.max(low,pitchTarget),this.rest>run.t?16:6.1,dt)
    // Down a line it hangs beside the rope, or there would be nothing to see but
    // rope.
    // Along the round wall it stays on the side of the room, clear of window
    // sills and lamps, and looks a little outwards.
    let tuck=0
    if(depot.here&&!meet&&!trail.scene){
       const x=aim.x-round.x,z=aim.z+round.n,r=Math.hypot(x,z),far=this.radius*Math.cos(this.slope)
       if(r>14){
          const off=wrap(Math.atan2(x,-z)-this.bearing),most=Math.acos(clamp((r*r+far*far-(round.r-1.9)**2)/(2*far*r),-1,1))
          tuck=Math.sign(off)*clamp(Math.abs(off)-most,0,.62)*smooth(2.75,2.05,Math.abs(off))
       }
    }
    this.tuck=damp(this.tuck,tuck,3.4,dt)
    const yaw=this.bearing+.364*this.defense+.30*this.flight+this.tuck
    this.zoom=damp(this.zoom,auto?smooth(3.54,6.41,h.pace)*Number(!line):0,4,dt)
    const si=Math.sin(yaw),co=Math.cos(yaw)
    const rad=Math.min(this.radius+this.zoom*.38+this.sweep+.639*this.jump+.5*this.upward+encounter*(1.5+.30*separation+portrait*2.2),mix(99,room/Math.max(.2,Math.cos(this.slope))+.6,encounter))
    const lateral=(co*h.v.x+si*h.v.z)*.179
    this.bias=damp(this.bias,clamp(lateral,-.843,.843)*following,6.98,dt)
    const lift=clamp(h.v.y*.036,-.35,.36)*(1-this.flight)
    const lead=(.157+autoLead(d,following,this.jump,portrait)+.343*this.defense)*(1-this.flight)+.9*this.flight
    anchor.copy(p)
    anchor.x+=si*lead+co*this.bias;anchor.z+=si*this.bias-co*lead
    anchor.y+=.89+lift+.42*this.flight
    if(encounter>.001){
       const point=this.duel.copy(jan.p);point.y=p.y+1.7;anchor.lerp(point,encounter*Math.min(.36,2.9/Math.max(1,separation)));anchor.y+=.25*encounter
    }
    if(run.spill)anchor.y=mix(anchor.y,run.spill.at.y+.526,smooth(0,.24,run.spill.age))
    const carried=trip?60:line||riding?30:16.1
    aim.x=damp(aim.x,anchor.x,carried,dt)
    aim.y=damp(aim.y,anchor.y,trip?60:line||riding?24:h.grounded?12.71:7.94,dt)
    aim.z=damp(aim.z,anchor.z,carried,dt)
    if(!line)aim.y=clamp(aim.y,(run.spill?.at.y??p.y)+.31,p.y+1.57+1.2*encounter)
    if(aim.distanceToSquared(p)>8.7+encounter*70)aim.copy(anchor)
    const pitch=this.place(dt,yaw,rad,following,line?'rope':'outside')
    let over=0
    if(meet&&!aloft){
       const q=lens.position,gap=Math.hypot(q.x-jan.p.x,q.z-jan.p.z)-1.9
       over=smooth(2.7,1,gap)
       this.crowd=damp(this.crowd,over,over>this.crowd?9:2.2,dt)
    }else this.crowd=damp(this.crowd,0,2.2,dt)
    let down=0
    if(this.crowd>.004){
       // The same point stays in the middle, only from higher up.
       const q=lens.position,flat=Math.max(1,Math.hypot(q.x-aim.x,q.z-aim.z)),was=Math.atan2(q.y-aim.y,flat)
       q.y=Math.max(q.y,mix(q.y,jan.p.y+7.4,this.crowd))
       down=Math.atan2(q.y-aim.y,flat)-was
    }
    const speed=line?line.v/14.5:0
    let field=clamp(49+this.jump*1.86+encounter*(5+5*portrait)+9*this.flight*speed+3.6*this.zoom+4*this.upward+14*(1-smooth(.86,2.46,this.distance))+16*smooth(1.33,.49,aspect),45,81)
    // Where the ground keeps the lens from sinking far enough, it tilts.
    this.gaze=damp(this.gaze,Math.max(this.upward,Number(auto&&this.focus))*clamp(pitch-pitchTarget,0,.36),7,dt)
    if(above)this.gaze=Math.max(this.gaze,damp(this.gaze,clamp(rise*.62-.10,0,h.grounded?.62:.40),4,dt))
    field=Math.min(81,field+8*smooth(.05,.34,this.gaze)+6*smooth(.34,.6,this.gaze))
    let swivel=0
    if(encounter>.01){
       const {position:q}=lens,his=Math.atan2(jan.p.x-q.x,q.z-jan.p.z),mine=Math.atan2(p.x-q.x,q.z-p.z),half=Math.atan(Math.tan(field*Math.PI/360)*lens.aspect),apart=wrap(his-mine)
       // Half way between them, but never so far that Vooo leaves it.
       swivel=clamp(wrap(mine+clamp(apart*.5,.20-half,half-.20)-yaw-this.sidestep),-1.1,1.1)*encounter
    }
    this.swivel=damp(this.swivel,swivel,5,dt)
    if(encounter>.01){
       // Nor may Vooo drop out of it at the bottom.
       const q=lens.position,low=Math.atan2(q.y-p.y-.7,Math.max(.6,Math.hypot(q.x-p.x,q.z-p.z)))-(pitch+down-this.gaze)-field*Math.PI/360+.13
       this.dip=damp(this.dip,clamp(low,0,.7)*encounter,low>this.dip?12:3,dt)
    }else this.dip=damp(this.dip,0,3,dt)
    lens.rotation.set(this.gaze-pitch-down-this.dip,-yaw-this.sidestep-this.swivel,this.roll,'YXZ')
    if(run.spill)field=this.aboveDrop(run.spill,portrait)
    // ----------------------------------------------- the whole yard at once
    const {turned}=this,{crane}=docks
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
    // ------------------------------------------------------- through a tube
    // It flies along inside, a few steps behind him, and looks where he goes.
    this.air=damp(this.air,Number(!!trip),trip?5.2:6.5,dt);if(this.air<.002)this.air=0
    if(this.air&&this.tube){
       const w=smooth(0,1,this.air),q=lens.quaternion.clone(),c=this.tube,eye=c.point(Math.max(0,this.along-3.7),this.body),look=c.point(Math.min(c.long,this.along+2.4),this.between)
       if(this.along<3.7)eye.lerp(lens.position,1-this.along/3.7)
       eye.y+=.26;turned.position.copy(eye);turned.lookAt(look);turned.rotateZ(still()?0:.10*Math.sin(run.t*2.1))
       lens.position.lerp(eye,w);lens.quaternion.slerpQuaternions(q,turned.quaternion,w);field=mix(field,Math.min(84,field+20),w)
    }
    this.led=!!(trip||line||trail.scene||trail.manned||meet)||!own&&great
    if(trail.scene)field=this.cutaway(trail.scene,aspect,field)
    if(this.pan<1){
       this.pan=Math.min(1,this.pan+dt*(.34+.16*h.pace))
       // From the painting on the title page down to his shoulder.
       const a=smooth(0,1,this.pan),view=titleView(lens.aspect),q=lens.quaternion.clone(),from=this.body.copy(lookout)
       const way=this.between.set(mix(from.x,lens.position.x,a),mix(from.y,lens.position.y,a)+1.2*Math.sin(a*Math.PI),mix(from.z,lens.position.z,a))
       turned.rotation.set(-view.pitch,-view.yaw,0,'YXZ')
       lens.position.copy(way);lens.quaternion.slerpQuaternions(turned.quaternion,q,smooth(.05,1,this.pan))
       field=mix(view.fov,field,a)
    }
    return field
  }
}
void bays;void lane;void lowRun
