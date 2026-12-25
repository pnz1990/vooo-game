import {CameraRoutes} from '../../src/camera/routes'
import {FollowCamera,autoLead,aerialView} from '../../src/camera/follow'
import type {PerspectiveCamera} from 'three'
import {V,clamp,damp,smooth,mix,wrap} from '../../src/math'
import {Course} from '../../src/environment/course'
import {leafRoad} from '../game/places'
import {along,frame} from '../game/winds'
import type {Run} from '../game/run'
import {aloftFor} from '../game/terraces'
import {bees,east as eastern,gangway,gust,inKnot,knot,northEast,onStair,south,southEast,stair,standOf,stepAt,gateAt} from '../stage/canopy'
import type {Bough} from '../stage/crown'
import {aloft,balconyOf,boards,brackets,brittle,crown,floorY,fungus,gapOf,gullet,hollow,inGap,nest,off,plates,reachOf,scales,seat,vine,wayOf} from '../stage/heartwood'
import {crawl,limbOf,polar,slide} from '../stage/hollows'
import {deckOf,inside,isleOf,landing,lookout,paths,titleView} from '../stage/isles'
import {ball,carpet,onBall,ring as blossoms} from '../stage/court'
import {alight,court,grand,mount,roost,span as shores,spring as bounce,steps,upon,way as onward} from '../stage/terraces'

// The camera of the first two islands, taught to fly: it follows the petal
// stream like a kite on a string, turns with the leaf, rises with the breath
// of the great tree, and looks up when there is a bell to be shot. A touch on
// either look control hands it back.
const low=(...knots:[deg:number,r:number,y:number][])=>new Course(knots.map(([a,r,y])=>[...polar(a,r),y] as [number,number,number]),.4)
// Under the tree: off the end of the ramp to where somebody sleeps, over
// the beach to the flower, and round by the east to the spring mushroom.
const hollows=[...['ramp','spoke1','spoke2','spiral'].map(id=>limbOf.get(id)!.road),low([287,13.9,27.95],[296,12.6,27.7],[306,10.4,27.9]),low([318,9.4,27.8],[340,8.8,27.6],[357,8.2,27.5],[20,9.4,27.7],[44,12,28],[66,13.6,28.1],[86,13.4,28.1])]
// In the trunk: over the floor to the door, from ledge to ledge, out of one
// window and round on the bark to the other.
const spot=(p:V):[number,number,number]=>[p.x,-p.z,p.y],up=(...knots:(readonly [deg:number,r:number,y:number]|V)[])=>new Course(knots.map(k=>spot(k instanceof V?k:seat(k[0],k[1],k[2]))),.4)
const west=balconyOf.get('balconyWest')!,east=balconyOf.get('balconyEast')!,on=(o:typeof west,side:number,out:number)=>inGap(o.gap,side,out,o.y)
const trunk=[
   up([10,5,46.7],[346,5.4,46.7],[324,6.9,46.7],[312,8.6,46.8],[312,10.6,46.8]),
   up([48,6.1,54.7],[70,6.2,54.7],[90,6.1,54.7],...brackets.map(o=>[o[0],o[1],o[2]] as const),[164,6,61.3],[186,6,61.3],[208,6,61.3],...brittle.map(o=>[o[0],o[1],o[2]] as const),[282,5.9,64.9],[290,5,64.95],[scales.near.deg,scales.near.r,scales.y]),
   up([303,5.2,69.95],[315,5.7,69.95],[323.5,6.6,69.95],on(west,0,8.4),on(west,0,9.8)),
   up(on(west,.4,9.4),on(west,2.2,9.9),...boards.map(o=>[o.deg,9.9,o.y] as const),off(fungus),...plates.slice(0,3).map(off),off(nest)),vine.road,
   up(...plates.slice(3).map(off),on(east,-1.9,10.2),on(east,-.3,9.7),on(east,0,8.2),[38.5,5.6,71.15],[24,5.4,71.15]),
   up([96,6.3,79.4],[130,6.3,79.4],[164,6.3,79.4],[200,6.3,79.4],[238,6.4,79.4]),
   new Course([[aloft.x-2.95,aloft.n+3,aloft.y],[aloft.x-2.95,aloft.n-.4,aloft.y],[aloft.x-2,aloft.n-3.4,aloft.y],[aloft.x,aloft.n-5.4,aloft.y]],.4)]
// In the crown: along every bough to where it ends, over the bees, and
// through the door in the knot.
const bough=(b:Bough,from:[number,number],to:[number,number],...more:V[])=>{
   const a=b.near(...from).s,c=b.near(...to).s,n=Math.max(2,Math.round(Math.abs(c-a)/2.4))
   return up(...Array.from({length:n+1},(_,i)=>b.on(mix(a,c,i/n))),...more)
}
const pad=(id:string)=>{const o=standOf.get(id)!;return new V(o.x,o.y,-o.n)},ferry=up(eastern.on(eastern.near(24.6,-7).s),...bees.map(([x,n,y])=>new V(x,y+.5,-n)),northEast.on(northEast.near(19.4,13).s))
const crownWays=[up(new V(gangway.x,gangway.y,-gangway.n),south.on(south.near(1.2,-15).s),...[-18,-21,-24,-27,-30,-33,-36].map(n=>south.on(south.near(-3,n).s)),pad('perch')),bough(southEast,[14.4,-14.4],[31,-29],pad('window')),bough(eastern,[45.8,-8],[18.4,-6]),
   bough(northEast,[17.4,11.6],[26.4,18.8],inKnot(-4.4,0,knot.floor),inKnot(-1.4,0,knot.floor),inKnot(0,1.2,knot.floor)),ferry]
// On the terraces: over the first one to the stones, from the stones round to
// where one climbs on her back, through the bell house, and up the stair.
const over=(s:typeof steps,...knots:[number,number][])=>up(...knots.map(([x,n])=>upon(s,x,n))),ashore=(d:number)=>[steps.x+onward[0]*d,steps.n+onward[1]*d] as [number,number]
const terraceWays=[over(steps,[55.4,47.6],[57.4,50.4],[59.6,53.4],ashore(shores.from-.5)),
   over(roost,ashore(shores.to+.5),ashore(shores.to+3.4),[74.6,91.8],[mount.x-1.1,-mount.z-.4],[mount.x,-mount.z]),
   over(isleOf.get('belfry')!,[alight.x,-alight.z],[bounce.x+1.7,bounce.n+.8],[84.2,21.4]),over(isleOf.get('belfry')!,[84.2,17.6],[86,16.4],[87.6,15.7]),
   grand,over(isleOf.get('forecourt')!,[120.3,29.4],[120.7,32],[120.2,36.6]),carpet]
const roads:Course[]=[...Object.values(paths),...[...deckOf.values()].map(d=>d.road),...hollows,limbOf.get('fern')!.road,...trunk,...crownWays,...terraceWays]
const called=new Map([...deckOf.values()].filter(d=>d.needs).map(d=>[d.road,d.needs!]))
called.set(limbOf.get('fern')!.road,'fern');called.set(ferry,'dinnerBell');called.set(grand,'grandStair');called.set(carpet,'songGate')
// The Watcher's Door, and which way one goes in.
const doorway=inKnot(gateAt,0,knot.floor),inward=inKnot(gateAt+1,0,knot.floor).sub(doorway).normalize()
// What there is to see from the back of the crane, and from where to where.
const sights:[from:number,till:number,x:number,n:number,most:number][]=[[.44,.68,0,0,.5],[.76,.95,court.x,court.n,.45]]
const f0=frame(),still=()=>matchMedia('(prefers-reduced-motion:reduce)').matches

export class Chase extends FollowCamera<Run>{
  private encounter=0
  private duel=new V()
  private reach=0
  private cover=0
  private led=false
  private flight=0
  private upward=0
  private roll=0
  private over=0
  private porch=0
  private gaze=0
  private sight=0
  private wind=1
  private spiral=false
  private gale=0
  tower=0
  constructor(lens:PerspectiveCamera,run:Run){
     const routes=new CameraRoutes(roads,{open:c=>!called.has(c)||run.floor.done(called.get(c)!)})
     super(lens,run,{...aerialView,routes})
     this.reset()
  }
  protected override resetView(){
     this.cover=this.upward=this.roll=this.flight=this.tower=this.over=this.porch=this.gaze=this.gale=this.encounter=this.reach=0
     this.spiral=this.led=false
  }
  protected override recoverView(){this.flight=this.upward=this.roll=0}
  protected override get directed(){return this.led||this.run.trail.busy||this.run.jan.inside}
  protected override get airControl(){return this.run.trail.canopy.up?.8:.4}
  protected override get walkingPitch(){
     const {p}=this.run.hero
     return inside(p.x,-p.z,p.y)?.17:.255
  }
  protected override compose(dt:number){
    const {lens,run,aim,arm,anchor}=this,h=run.hero,p=h.p,{trail}=run
    const auto=this.mode==='auto'
    const aspect=clamp(lens.aspect,.41,2.6),portrait=smooth(1.15,.495,aspect)
    const assist=auto?smooth(this.rest,this.rest+.38,run.t):0
    const n=-p.z,vaulted=inside(p.x,n,p.y)
    // ------------------------------------------------ carried by the wind
    const ride=trail.ride,stream=ride?.vent.kind==='breeze'?ride:undefined,wing=trail.terraces.ride
    let widen=0,bank=0
    if(ride&&!stream&&auto&&assist>0){
       const f=clamp(ride.age/ride.span),to=ride.vent.target!
       this.heading+=wrap(Math.atan2(to.x-ride.from.x,ride.from.z-to.z)-this.heading)*(1-Math.exp(-dt*3.1*assist))
       this.pitch=damp(this.pitch,mix(-.06,.32,smooth(.2,.9,f)),5,dt)
       widen=1.5*Math.sin(f*Math.PI)
    }
    if(stream){
       const {way}=along(stream.vent,Math.min(1,stream.f+.012),f0)
       const incline=Math.asin(clamp(way.y,-1,1)),near=smooth(0,.05,stream.f)*smooth(1,.94,stream.f)
       if(auto&&assist>0){
          this.heading+=wrap(Math.atan2(way.x,-way.z)-this.heading)*(1-Math.exp(-dt*3.4*assist))
          this.pitch=damp(this.pitch,clamp(.2-incline*.8,-.12,.66),3.4*assist,dt)
       }
       widen=2.1*near
       if(!still())bank=clamp(-stream.vx*.016,-.09,.09)*near
    }
    // On the back of the crane it hangs far enough behind to have both of her
    // wings in the picture, and looks past her at the world.
    if(wing){
       const near=smooth(.4,3,wing.age)*smooth(aloftFor-.2,aloftFor-2.6,wing.age)
       if(auto&&assist>0){
          // It leans towards whatever there is to see: down there the tree in
          // all its height, and on the way up the king's rock.
          let toward=Math.PI-wing.yaw,low=0
          for(const [from,till,x,m,most] of sights){
             const k=smooth(from,from+.05,wing.f)*smooth(till,till-.05,wing.f)
             toward+=clamp(wrap(Math.atan2(x-p.x,m-n)-Math.PI+wing.yaw),-most,most)*k
             if(!x)low=k
          }
          this.heading+=wrap(toward-this.heading)*(1-Math.exp(-dt*2.7*assist))
          this.pitch=damp(this.pitch,clamp(.23+wing.pitch*.62-.13*low,-.06,.66),2.4*assist,dt)
       }
       widen=8.4*near
       if(!still())bank=-.20*wing.roll*near
    }
    // ---------------------------------------- down the root, over the pool
    const {depths:{surf,worm},climb}=trail,shaft=climb.live&&hollow(p.x,n,p.y),borne=shaft&&climb.borne>.12
    const flue=climb.live&&!climb.scene&&run.journal.flags.has('crownDoor')&&!h.grounded&&p.y>crown.y-10&&p.y<aloft.y+4&&Math.hypot(p.x-aloft.x,n-aloft.n)<gullet(p.y)+.5&&(climb.borne>.12||p.y>crown.y-1)
    if(surf){
       const q=slide.at(Math.min(slide.length,surf.s+3.6),0,this.target),way=surf.fly?.way
       const face=way?Math.atan2(way.x,-way.z):Math.atan2(q.x-p.x,p.z-q.z)
       if(auto&&assist>0){
          this.heading+=wrap(face-this.heading)*(1-Math.exp(-dt*4.6*assist))
          this.pitch=damp(this.pitch,surf.fly?.3:.37-.02*surf.hop,4*assist,dt)
       }
       widen=1.1
       if(!still())bank=-.085*surf.lean
    }else if(worm.carrying>.3&&Math.abs(worm.v)>.4&&auto&&assist>0&&h.pace<1.4){
       const q=crawl.at(clamp(worm.s+3.4,0,crawl.length),0,this.target)
       if(q.distanceToSquared(p)>1)this.heading+=clamp(wrap(Math.atan2(q.x-p.x,p.z-q.z)-this.heading)*1.5,-.95,.95)*dt*assist
       this.pitch=damp(this.pitch,.24,1.2*assist,dt)
    }
    // -------------------------------------------------- up with the petals
    if(borne&&!flue&&!climb.scene){
       // Round to the side he will want to leave it on, looking up as long as
       // there is a way to go, and across once there is none.
       const {at}=run.objective(),x=at.x-p.x,z=at.z-p.z,left=climb.top-p.y
       if(auto&&assist>0){
          if(x*x+z*z>5)this.heading+=clamp(wrap(Math.atan2(x,-z)-this.heading)*2.2,-1.5,1.5)*dt*assist
          this.pitch=damp(this.pitch,mix(.27,-.17,smooth(.8,6.5,left)),2.6*assist,dt)
       }
       widen=1.35
    }
    // Up the chimney the lens hangs under him, and he flies into the light.
    // Out over the deck it comes up behind him and looks to the way on.
    if(flue){
       const out=p.y>aloft.y+.35,{at}=run.objective(),x=at.x-p.x,z=at.z-p.z,k=smooth(crown.y-10,crown.y-2.4,p.y)
       if(auto&&assist>0){
          if(p.y>crown.y+2&&x*x+z*z>2)this.heading+=clamp(wrap(Math.atan2(x,-z)-this.heading)*2.6,-2.4,2.4)*dt*assist
          this.pitch=damp(this.pitch,out?.17:mix(-.17,-.88,k),4.4*assist,dt)
       }
       widen=out?.7:mix(1.35,-1.5,k)
    }
    // Up in the crown, where, and whether he hangs on his parasol.
    const {canopy}=trail,lofty=canopy.here&&!canopy.scene&&!flue,post=lofty?canopy.where():'',sail=lofty&&canopy.up
    // Along a wall, on a ledge in the shaft or out on the bark, it stays
    // behind him like anywhere else, but leans out over the drop. From there
    // it sees the next step past his shoulder, and has room to stand in.
    const where=climb.here&&!climb.scene?climb.where():'',bark=where==='bark'&&p.y>66&&p.y<82
    const ledge=bark||shaft&&!borne&&!climb.scene&&p.y>floorY+3&&reachOf(p.x,n,p.y)>2.2
    this.tower=damp(this.tower,Number(auto&&ledge),ledge?2.6:3.4,dt)
    const along_=this.tower>.001?Math.sin(this.heading+wayOf(p.x,n,p.y)*Math.PI/180)*(bark?-1:1):0
    this.over=damp(this.over,.34*this.tower*along_,5,dt)
    if(ledge&&auto&&assist>0)this.pitch=damp(this.pitch,bark?.25:.21,2.2*assist,dt)
    // A look up at something ends when he walks on.
    else if(auto&&assist>0&&this.pitch<.14&&h.pace>1&&!ride&&!surf&&!borne&&!climb.scene&&!trail.aim?.bell&&!sail&&post!=='stair')this.pitch=damp(this.pitch,.2,1.7*assist,dt)
    // --------------------------------------------------------- in the crown
    // Whoever turns away on purpose knows better than any of these.
    const own=this.behind.deliberate
    if(lofty&&auto){
       const {v}=h,turnTo=(x:number,z:number,rate:number,most:number)=>{this.heading+=clamp(wrap(Math.atan2(x,-z)-this.heading)*rate,-most,most)*dt*assist}
       if(sail&&canopy.blown>.25){
          // On the wind road it looks where the wind is going.
          const {f}=gust(p,this.target),way=this.target,incline=Math.asin(clamp(way.y,-1,1)),k=smooth(.99,.93,f)
          turnTo(way.x,way.z,2.7*k,1.9)
          this.pitch=damp(this.pitch,clamp(.17-incline*.7,-.05,.5),3*assist,dt)
          widen=1.9;this.gale=damp(this.gale,k,2,dt)
          if(!still())bank=clamp(wrap(Math.atan2(v.x,-v.z)-this.heading)*.22,-.10,.10)
       }else if(sail){
          const o=canopy.pillar
          if(o){
             // Up with a pillar, and round to where he will want to leave it.
             const {at}=run.objective(),x=at.x-p.x,z=at.z-p.z
             if(x*x+z*z>6)turnTo(x,z,1.7,1.25)
             this.pitch=damp(this.pitch,mix(.24,-.12,smooth(1,9,o.top-p.y)),2.4*assist,dt)
          }else{
             if(!this.focus)this.pitch=damp(this.pitch,.27,2*assist,dt)
          }
          widen=1.35
          if(!still())bank=-.07*clamp((v.x*Math.cos(this.heading)+v.z*Math.sin(this.heading))/7)
       }else if(post==='stair'){
          // Round and round under the red gates. It stays low behind him on
          // the way up and high on the way down, or it would be in the roof.
          const {f}=onStair(p.x,n,p.y),a=stair.start+f*stair.sweep,tx=-Math.sin(a),tn=Math.cos(a),pace=v.x*tx-v.z*tn
          if(!this.spiral)this.wind=Math.sin(this.heading)*tx+Math.cos(this.heading)*tn<-.3?-1:1
          else if(Math.abs(pace)>1.2)this.wind=Math.sign(pace)
          const b=a+.10*this.wind
          turnTo(-Math.sin(b)*this.wind,-Math.cos(b)*this.wind,5.2,3.6)
          const flat_=f<.06||f>.97
          this.pitch=damp(this.pitch,flat_?.12:this.wind>0?-.19:.62,3.6*assist,dt)
          widen=-1.05
       }else if(post==='knot'){
          const q=stepAt(.07)
          if(!own&&p.y>knot.floor-.2&&h.pace>1&&onStair(p.x,n,p.y).side<0)turnTo(q.x-p.x,q.z-p.z,2.6,2.6)
          this.pitch=damp(this.pitch,.24,2.4*assist,dt);widen=-1.5
       }else if(!own&&canopy.ajar>.4&&post!=='lookout'&&Math.abs(p.y-knot.floor)<9&&Math.hypot(p.x-doorway.x,p.z-doorway.z)<7){
          // In by the open door, not along the wall beside it, and low enough
          // to see through under the lintel.
          turnTo(inward.x,inward.z,3,2.6);this.pitch=damp(this.pitch,.16,5*assist,dt)
       }else if(post==='nest'&&!own&&!this.focus){
          // The whole sky, and the court of the king in it.
          if(h.pace<2&&!h.guard)turnTo(run.limit>4?70-p.x:116-p.x,run.limit>4?-52-p.z:-62-p.z,.9,.7)
          this.pitch=damp(this.pitch,.16,1.6*assist,dt);widen=1.5
       }
    }
    // With the dancing stones it does not turn. It looks on to the next pair,
    // from high enough to see what is on top of it.
    const {terraces}=trail,waltz=terraces.here&&!wing&&!terraces.scene?terraces.where():''
    if(auto&&assist>0&&(waltz==='stones'||waltz==='air'&&p.y>steps.y-1&&p.y<roost.y+4&&n>steps.n&&n<roost.n-14)){
       const {at}=run.objective(),x=at.x-p.x,z=at.z-p.z,d=wrap(Math.atan2(x,-z)-this.heading)
       if(!own&&x*x+z*z>4&&Math.abs(d)<2.7)this.heading+=clamp(d*1.7,-1.35,1.35)*dt*assist
       this.pitch=damp(this.pitch,.24,1.8*assist,dt);widen=1.1
    }
    // Face to face with the king. The lens keeps both of them in the picture
    // from the side of Vooo, and swings round only as fast as one can think.
    const {jan}=run,fight=auto&&(jan.battling||jan.phase==='settle')&&!trail.scene
    this.encounter=damp(this.encounter,Number(fight),fight?2.561:4.146,dt)
    const {encounter}=this,crouch=jan.phase==='fight'&&jan.figure==='crouch',leap=jan.phase==='fight'&&jan.figure==='leap'
    this.reach=damp(this.reach,leap?smooth(1,.58,jan.f):crouch?smooth(.2,.9,jan.f):0,leap||crouch?10.3:6.8,dt)
    const separation=Math.min(13.4,Math.hypot(p.x-jan.p.x,p.z-jan.p.z))
    if(fight){
       this.focus=false
       const d=wrap(Math.atan2(jan.p.x-p.x,p.z-jan.p.z)-this.heading)
       if(assist>0&&separation>1.6&&Math.abs(d)>.30)this.heading+=clamp((d-Math.sign(d)*.30)*1.5,-1.05,1.05)*dt*assist
    }
    // The last dance goes round, and the lens goes round with it.
    if(auto&&assist>0&&jan.phase==='dance'&&!trail.scene&&onBall(p.x,n)&&p.y<ball.y+3){
       const q=blossoms[Math.min(trail.court.row,blossoms.length-1)],x=q.at.x-p.x,z=q.at.z-p.z,a=Math.atan2(ball.x-p.x,p.z+ball.n),b=trail.court.row?wrap(Math.atan2(x,-z)-a):0
       this.heading+=clamp(wrap(a+.42*b-this.heading)*1.9,-1.5,1.5)*dt*assist
       this.pitch=damp(this.pitch,.50,1.6*assist,dt);widen=2.2;this.focus=false
    }
    this.spiral=post==='stair'
    if(!(sail&&canopy.blown>.25))this.gale=damp(this.gale,0,2.4,dt)
    widen+=(shaft?1.75:.95)*this.tower
    // On a balcony it stays above the boards: from underneath there would be
    // nothing but planks to see, and the rail would cut him in two.
    const deck=where==='windowWest'||where==='windowEast'?gapOf.get(where)!:undefined
    if(deck)this.sight=mix(this.focus?.11:.28,-.07,smooth(-.1,.75,Math.cos(this.heading-Math.PI+deck.deg*Math.PI/180)))
    this.porch=damp(this.porch,Number(auto&&!!deck&&reachOf(p.x,n,p.y)>7.4),4.6,dt)
    this.flight=damp(this.flight,stream?smooth(0,.06,stream.f)*smooth(1,.95,stream.f):wing?smooth(.5,3,wing.age)*smooth(aloftFor,aloftFor-2,wing.age):0,wing?2.2:3.6,dt)
    this.roll=damp(this.roll,bank,4.4,dt)
    this.sweep=damp(this.sweep,widen,wing?1.9:4.2,dt)
    if(trail.sailing&&auto&&assist>0){
       const s=clamp(trail.leafAt+trail.leafWay*4.4,0,leafRoad.length),q=leafRoad.at(s,0,this.target)
       if(q.distanceToSquared(p)>1.4)this.heading+=clamp(wrap(Math.atan2(q.x-p.x,p.z-q.z)-this.heading)*1.7,-1.1,1.1)*dt*assist
       this.pitch=damp(this.pitch,.2,1.4*assist,dt)
    }
    // Turn to what the slingshot has found, up in the air.
    const mark=trail.aim?.bell||trail.aim?.high||trail.aim?.pod!==undefined?trail.aim:undefined
    let raise=0,rise=0
    if(mark&&auto){
       rise=Math.atan2(mark.at.y-p.y-1.1,Math.max(3,Math.hypot(mark.at.x-p.x,mark.at.z-p.z)))
       raise=smooth(.1,.55,trail.aimAge)*smooth(.1,.3,rise)
    }
    this.upward=damp(this.upward,raise,3.6,dt)
    const follow=1-Math.exp(-dt*(this.focus?9.3:stream?9:wing?6:21.6))
    this.bearing+=wrap(this.heading-this.bearing)*follow
    const backX=p.x-3.32*Math.sin(this.bearing),backZ=p.z+3.32*Math.cos(this.bearing)
    const behind=!auto||!h.grounded?p.y:run.floor.land(backX,backZ,p.y+2.89)
    // Nothing but sky behind him: sink a little, and show more of it.
    const slope=auto&&h.grounded&&!vaulted&&post!=='stair'?clamp((behind-p.y)*.103,-.075,.22):0
    const d=clamp(h.pace/5.4)
    const following=assist*(1-encounter)*Number(!ride&&!wing&&!this.focus)
    this.cover=damp(this.cover,vaulted?following:0,4.61,dt)
    const surface=this.terrain(dt,following,slope,!vaulted&&post!=='stair',sail)
    const combat=this.combat(dt,following,surface,vaulted?.5:.72)
    const pitchTarget=mix(mix(combat,Math.min(combat,clamp(.2-rise*.74,-.62,.3)),this.upward),clamp(.325+.413*this.pitch-.02*this.reach,.30,1.033),encounter)
    // On the floor of the trunk it does not sink into the moss either. It
    // tilts instead.
    const low=auto&&shaft&&h.grounded&&p.y<floorY+1.2?Math.asin(clamp((p.y+.46-aim.y)/Math.max(2,this.distance),-.5,.2)):
       // Nor below the boards of a bough, whose ends would stand in the picture.
       auto&&lofty&&!sail&&post!=='stair'&&post!=='knot'?Math.asin(clamp((p.y+1.16-aim.y)/Math.max(2,this.distance),-.3,.2)):-9
    this.slope=damp(this.slope,Math.max(low,mix(pitchTarget,Math.max(pitchTarget,this.sight),this.porch)),this.rest>run.t?16:6.1,dt)
    const yaw=this.bearing+.364*this.defense+this.over
    this.zoom=damp(this.zoom,auto?smooth(3.54,6.41,h.pace)*Number(!ride):0,4,dt)
    const si=Math.sin(yaw),co=Math.cos(yaw)
    // Not through the paper overhead: that is the ceiling of this room.
    const width=Math.abs((jan.p.x-p.x)*co+(jan.p.z-p.z)*si),duel=1.15+.36*separation+1.5*this.reach+portrait*Math.max(0,width*1.07-1.3)
    const rad=mix(this.radius+this.zoom*.38+this.sweep+.639*this.jump-.6*this.cover+.5*this.upward,Math.min(this.radius+duel,7.6/Math.sin(Math.max(.35,this.slope))),encounter)
    const lateral=(co*h.v.x+si*h.v.z)*.179
    this.bias=damp(this.bias,clamp(lateral,-.843,.843)*following*(1-.66*this.cover),6.98,dt)
    const lift=clamp(h.v.y*.036,-.35,.36)*(1-this.flight)
    // Pace is tiny in the stream, because the feet are at rest there.
    const lead=(.157+autoLead(d,following,this.jump,portrait)+.343*this.defense)*(1-this.flight)+(wing?2.4:.9)*this.flight
    anchor.copy(p)
    anchor.x+=si*lead+co*this.bias;anchor.z+=si*this.bias-co*lead
    anchor.y+=.89+lift-.079*this.cover+.42*this.flight
    if(encounter>.001){
       const point=this.duel.copy(jan.p);if(crouch||leap)point.lerp(jan.target,.3)
       point.y=ball.y+1.4;anchor.lerp(point,.47*encounter);anchor.y+=encounter*(.1+.41*this.reach)
    }
    if(run.spill)anchor.y=mix(anchor.y,run.spill.at.y+.526,smooth(0,.24,run.spill.age))
    const carried=stream||wing?34:16.1
    aim.x=damp(aim.x,anchor.x,carried,dt)
    aim.y=damp(aim.y,anchor.y,stream||wing?30:h.grounded?12.71:7.94,dt)
    aim.z=damp(aim.z,anchor.z,carried,dt)
    if(!stream&&!wing)aim.y=clamp(aim.y,(run.spill?.at.y??p.y)+.31-.5*encounter,p.y+1.57+2.1*encounter)
    if(aim.distanceToSquared(p)>8.7+encounter*86)aim.copy(anchor)
    const hall=shaft||post==='knot'||n>-19.6&&Math.hypot(p.x,n)<23&&p.y<41&&p.y>24
    const space=stream||wing?'free':hall?'hall':sail?'glide':post==='stair'?'stairs':'outside'
    const pitch=this.place(dt,yaw,rad,following,space)
    const speed=stream?Math.sin(Math.PI*clamp(stream.f))**.6:wing?.75+.25*smooth(-.1,.5,wing.pitch):0
    let field=clamp(49+this.jump*1.86+encounter*(4.8+6.4*this.reach+5*portrait)+9*this.flight*speed+8*this.gale+3.6*this.zoom+4*this.upward+14*(1-smooth(.86,2.46,this.distance))+16*smooth(1.33,.49,aspect),45,81)
    // Where the ground keeps the lens from sinking far enough, it tilts.
    this.gaze=damp(this.gaze,Math.max(this.upward,Number(auto&&this.focus))*clamp(pitch-pitchTarget,0,.36),7,dt)
    field=Math.min(81,field+8*smooth(.05,.34,this.gaze))
    lens.rotation.set(this.gaze-pitch,-yaw-this.sidestep,this.roll,'YXZ')
    if(run.spill)field=this.aboveDrop(run.spill,portrait)
    this.led=!!(ride||wing||surf||flue||borne||trail.sailing||fight||jan.phase==='dance'||trail.scene)||worm.carrying>.3&&Math.abs(worm.v)>.4||
       sail&&(canopy.blown>.25||!!canopy.pillar)||post==='stair'||!own&&(post==='nest'&&h.pace<2||waltz==='stones')
    if(trail.scene)field=this.cutaway(trail.scene,aspect,field)
    if(this.pan<1){
       this.pan=Math.min(1,this.pan+dt*(.4+.184*h.pace))
       const a=smooth(0,1,this.pan)
       // Open on the whole tree, then settle behind Vooo, orbiting the
       // moving shoulder from the very first step.
       const dx=lookout.x-landing.x,dz=lookout.z-landing.z
       const entry=Math.atan2(-dx,dz),arc=entry+wrap(yaw+this.sidestep-entry)*a
       const reach=mix(Math.hypot(dx,dz),this.distance*Math.cos(pitch),a)
       const height=mix(lookout.y-landing.y-.941,Math.sin(pitch)*this.distance,a)
       arm.set(-Math.sin(arc)*reach,height,Math.cos(arc)*reach)
       const r=arm.length(),limit=run.floor.cameraDistance(aim,arm)
       lens.position.copy(aim).addScaledVector(arm,mix(1,Math.min(1,limit/r),smooth(0,.54,a)))
       const view=titleView(lens.aspect)
       lens.rotation.set(mix(-view.pitch,-pitch,a),-arc+(entry-view.yaw)*(1-a),0,'YXZ')
       field=mix(view.fov,field,a)
    }
    return field
  }
}
