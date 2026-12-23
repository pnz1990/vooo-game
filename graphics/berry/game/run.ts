import {tick} from '../../shell/motion'
import {rewardSeed} from './rewards'
import { V,clamp,mix,wrap } from '../../src/math'
import type { Sfx } from '../../../src/audio/audio'
import { Floor } from './floor'
import { Player,type Orders } from './player'
import { available,Directory,place,start,heightAt,type Foe,type Place } from './places'
import { Journal } from './journal'
import { Keeper } from './keeper'
import { atPalace,court } from '../stage/royal'
import { Trail } from './trail'
import {Gifts,squall} from './gifts'
import {Stall} from './stall'
import {Tips} from './nudge'
import {tips} from './tips'
import {Sling} from './sling'
import {Glide,roadsOf,wayOf} from './glide'
import { insideHill,hillRoad } from '../stage/hill'
import { crossing,fieldTrack,ridgeTrack,lowBanks,ridgeBanks } from '../stage/fields'
import {woodland,limbs,inTreetops} from '../stage/canopy'
import {atWind,cloudTop,windAim,windBank,belowWind} from './highland'
import {atFalls,fallsAim,riverBank} from './waterfall'
import {inStream,crestRoad,strand} from '../stage/cascade'
import { areas } from './route'
import {pathAt} from '../../src/world/land'
import {divide,dell} from '../stage/highlands'

export {tick}
export interface Cue {
 kind:Sfx
 at:V
 tone?:number
 phrase?:number
}
export interface Spill {
   at:V
   back:V
   water:boolean
   age:number
   speed:number
}
export interface Aim {at:V;hint:string}
export const range=(a:V,b:V)=>Math.hypot(a.x-b.x,a.z-b.z)
// Every road of the island, for the wind that takes him back to one.
const home=roadsOf([...areas.flatMap(a=>[a.route,...a.branches]),...[crestRoad,strand,divide,dell].map(wayOf),
  wayOf({length:41,at:s=>court(s,0)}),wayOf({length:37,at:s=>place(pathAt(s+5).x,s+5)})])
export class Enemy{
  p:V
  // Where a pebble finds it.
  readonly heart=.42
  yaw=0
  phase:number
  hit=-1
  knock=new V()
  constructor(readonly def:Foe,number:number){
    this.phase=number*2.419+.091
    this.p=def.from.clone()
    this.yaw=Math.atan2(def.to.x-def.from.x,def.to.z-def.from.z)
  }
  // A shield strike sends the fruit rolling in the direction of the
  // blow. Stop the arc short of a solid wall, even in the narrow vault.
  bonk(from:V,floor:Floor){
    this.hit=0
    this.knock.subVectors(this.p,from).setY(0).normalize()
    if(this.knock.lengthSq()<.001)this.knock.set(1,0,0)
    const origin=this.p.clone();origin.y+=.61
    const edge=floor.rock?.hit(origin,this.knock,2.35)
    this.knock.multiplyScalar(edge?clamp(edge.distance-.328,.03,2.06):2.06)
  }
  get batted(){return this.knock.lengthSq()>0&&this.hit>=0}
  // Far off, where nobody can tell, the ground under it need not be looked
  // up with every tick.
  patrol(dt:number,floor:Floor,measure=true){
    if(this.hit>=0){this.hit+=dt;return}
    if(this.def.kind==='pod')return
    const {from,to,pace,shelf}=this.def
    this.phase+=pace*dt
    const k=.5+.5*Math.sin(this.phase)
    this.p.lerpVectors(from,to,k)
    const y=this.p.y
    this.p.y=!measure?y:shelf?heightAt(shelf,this.p.x,-this.p.z):floor.surface(this.p.x,this.p.z,Math.max(from.y,to.y)+.32)
    const heading=Math.atan2(to.x-from.x,to.z-from.z)+(Math.cos(this.phase)<0?Math.PI:0)
    this.yaw+=clamp(wrap(heading-this.yaw),-dt*9,dt*9)
  }
}

export class Run {
  readonly hero:Player
  readonly enemies:Enemy[]
  readonly trail:Trail
  readonly gifts:Gifts
  readonly stall=new Stall(this)
  trading=false
  // Slingshot and parasol, for whoever has been to the Cherry Sky already.
  private aloft=()=>!!(this.trail.ride||this.trail.prize||this.jan.story)
  readonly glide=new Glide(this,{has:()=>this.journal.carries('parasol'),sings:()=>this.journal.flags.has('container'),busy:this.aloft,home,
    says:(id,text)=>this.trail.once(id,text,4)})
  readonly sling=new Sling(this,{armed:()=>this.journal.carries('sling'),busy:this.aloft,
    marks:()=>this.enemies.filter(e=>e.hit<0).map(e=>({id:e.def.id,at:new V(e.p.x,e.p.y+e.heart,e.p.z),foe:e})),
    strike:({foe},at)=>{if(foe&&foe.hit<0){(foe as Enemy).bonk(this.hero.p,this.floor);this.kills++;this.cue('pebbleHit',at)}}})
  readonly tips=new Tips(this,tips,()=>!!(this.trail.ride||this.trail.prize||this.spill||this.down||this.trading||this.teaching||this.jan.story))
  readonly jan:Keeper
  readonly sounds:Cue[]=[]
  t=0
  dirty=false
  coins=0
  get seeds(){return this.journal.seeds}
  combo=0
  falls=0
  jumps=0
  kills=0
  section=0
  message=''
  sayFor=0
  hintId=''
  chapter=0
  checkpointTime=-9
  showEnd=false
  teaching=false
  down=0
  spill?:Spill
  private wound=-9
  near?:Place
  private footsteps=0
  private lastStep=-1
  private byCap=-2
  private reach=0
  private sights=new Set<string>()
  private chimes=[7.71,18.941,37.451].map(s=>woodland.at(s))
  private ford?:V
  constructor(readonly floor:Floor,readonly journal=new Journal()){
    const {book}=floor
    this.hero=new Player(floor,kind=>{
       if(kind==='jump'||kind==='doubleJump')this.jumps++
       if(kind==='land'){this.combo=0;this.lastStep=this.t}
       this.cue(kind,this.hero.p)
    })
    this.enemies=book.foes.map((f,i)=>new Enemy(f,i))
    for(const item of book.items){
      if(!journal.inventory.has(item.id))continue
      if(item.kind==='gem')this.coins++
    }
    this.floor.progress=()=>journal.completed
    this.floor.gardenClosed=()=>!journal.flags.has('garden')
    this.floor.thornsClosed=()=>journal.completed===3&&!journal.flags.has('sprout')
    this.trail=new Trail(this)
    this.jan=new Keeper(this)
    this.gifts=new Gifts(this,{
       open:area=>area<=journal.completed,
       lit:(o:Place)=>journal.completed>o.area,
       told:o=>o.id==='shield'||o.id==='melodica',
       blow:(e:Enemy,from)=>this.blown(e,from),
       busy:()=>this.jan.battling||!!this.jan.story||!!this.trail.ride,
       held:()=>this.jan.battling||!!this.jan.story||!!this.trail.ride||!!this.trail.prize||this.down>0||!!this.spill
    })
    this.floor.songClosed=()=>!this.jan.song
    this.floor.inRing=()=>this.jan.inside
    this.resume()
  }
  get book():Directory{return this.floor.book}
  cue(kind:Sfx,at:V,tone?:number,phrase?:number){
     this.sounds.push({kind,at:at.clone(),tone,phrase})
  }
  speak(text:string,time=4.6,id=''){
     this.message=text;this.sayFor=time;this.hintId=id
  }
  resume(){
     this.trail.reset()
     this.sling.reset()
     this.glide.reset()
     this.jan.reset()
     this.gifts.reset()
     this.showEnd=false
     this.spill=undefined
     this.wound=-9
     this.reach=0
     this.near=undefined
     this.ford=undefined
     const o=this.book.named.get(this.journal.checkpoint)
     const at=o?.at
     if(o&&at){
        // Start beside the lantern so holding forward or following Pip
        // doesn't immediately walk into the post.
        const spawns:Record<string,[number,number,number]>={
           light1:[-1.392,-.68,.577],light2:[-1.064,.203,1.034],
           light3:[1.171,.735,-.019],light4:[-.054,-1.236,-2.012],
           light5:[-.432,1.128,-.861],light6:[1.273,.108,-2.802],
           keeper:[.836,1.54,-2.923]
        }
        const [dx,dn,heading]=spawns[o.id]??[-.68,-.68,1.136]
        const lamp=o.id==='light7'?court(31.011,.777):place(at.x+dx,-at.z+dn)
        lamp.y=this.floor.surface(lamp.x,lamp.z,at.y+.4)
        this.hero.set(lamp,Math.PI-(o.id==='light7'?1.786:heading))
        this.section=Math.min(o.area+1,available-1)
     }else{
        this.hero.set(start)
        this.section=0
     }
     this.down=0
     this.combo=0
     this.hero.immune=1.6
  }
  reset(){
    this.resume()
    this.cue('respawn',this.hero.p)
    this.speak(this.journal.checkpoint==='home'?'Back at Bramble’s tree.':
       this.journal.checkpoint==='keeper'?'Back with Jan and the little sprouts.':'The lantern kept your place.',2.2)
  }
  hurt(source:V,fall=false){
     const h=this.hero
     if((!fall&&h.immune>0)||this.down>0||this.spill)return
     // A single knock that sends Vooo into the stream costs one heart.
     if(fall?this.t-this.wound>1.05&&!this.gifts.float():!this.gifts.ward())this.journal.hearts--
     this.wound=fall?-9:this.t
     this.dirty=true
     this.combo=0
     if(fall){
        const at=h.p.clone()
        // The feeder stream follows the slope of the upper water sheet.
        // An open highland crevasse is a wind fall, with no phantom lake.
        const river=this.journal.completed>=4&&h.p.y>17.91&&inStream(at.x,-at.z)
        const water=river||at.y<2.21
        if(water)at.y=river?21.28+.19*(-at.z-116.32)/4.98:0
        const back=this.journal.completed>=5&&cloudTop(h.safe)&&atWind(h.p)?
           this.book.get('down5').at.clone():(this.ford??h.safe).clone()
        this.spill={at,back,age:0,water,speed:clamp(-h.v.y/12,.57,1.26)}
        this.trail.reset()
        this.ford=undefined
        this.reach=this.sayFor=this.chapter=0
        this.near=undefined
        this.cue(water?'splash':'hurt',at)
        h.v.setScalar(0);h.push.setScalar(0)
        h.guard=false;h.pace=h.spin=0
     }else{
        this.cue('hurt',h.p)
        h.push.copy(h.p).sub(source).setY(0).normalize().multiplyScalar(6.7)
        h.v.set(0,3.063,0);h.stun=.163
        h.grounded=false;h.launch='hurt';h.liftAge=0
     }
     if(!this.journal.hearts&&!this.gifts.sip()){
        this.down=1.41
        this.cue('death',h.p)
     }
     h.immune=1.874
  }
  private rescue(spill:Spill,dt:number){
     if(spill.water&&spill.age<.22&&spill.age+dt>=.22)this.cue('swim',spill.at)
     spill.age+=dt
     if(this.down>0)this.down-=dt
     if(!this.journal.hearts){
        if(this.down>0)return
        this.falls++
        this.journal.hearts=this.journal.maxHearts
        this.reset();this.dirty=true
        return
     }
     if(spill.age<(spill.water?.76:.51))return
     this.spill=undefined
     this.falls++
     const h=this.hero
     if(spill.back.y<.6)this.resume()
     else h.set(spill.back,h.yaw)
     h.immune=1.874
     this.cue('respawn',h.p)
  }
  pick(){
     const h=this.hero.p
     for(const item of this.book.items){
        const {kind,id,at}=item
        if(item.area>this.journal.completed||Math.abs(at.z-h.z)>1.31||Math.abs(at.x-h.x)>1.31||this.journal.inventory.has(id))continue
        if(range(h,at)>(kind==='gem'?.739:.809)||h.y>at.y+.28||h.y+1.57<at.y)continue
        this.journal.inventory.add(id)
        this.dirty=true
        if(kind==='gem'){
           this.coins++
           this.cue('coin',at,[64,67,72,64,67,72,74,71,72][(this.coins-1)%9])
        }else if(kind==='heart'){
           const refill=this.journal.hearts<this.journal.maxHearts
           this.journal.hearts=Math.min(this.journal.hearts+1,this.journal.maxHearts)
           this.cue('heart',at)
           this.speak(refill?'One heart back!':this.gifts.post()?'Into the Love Letter with it, for later.':'Every heart is full!',2.3)
        }else{
           rewardSeed(this,at)
        }
     }
  }
  // The storm out of the shield reaches further than a bonk, but it does
  // not go through a wall either.
  private blown(e:Enemy,from:V){
     if(e.hit>=0||e.p.distanceTo(from)>=squall||Math.abs(e.p.y-from.y)>=1.9)return false
     const eye=from.clone(),ray=e.p.clone().sub(from).setY(0),dist=ray.length()
     eye.y+=.511
     if(dist>.12&&this.floor.rock?.hit(eye,ray.normalize(),dist-.08))return false
     e.bonk(from,this.floor)
     this.kills++
     return true
  }
  threats(dt:number,input:Orders){
     const h=this.hero
     const turn=Math.round(this.t/tick)
     this.enemies.forEach((e,i)=>e.patrol(dt,this.floor,(turn+i)%8===0||Math.abs(e.p.x-h.p.x)+Math.abs(e.p.z-h.p.z)<44))
     for(const e of this.enemies){
        if(e.hit>=0||Math.abs(e.p.z-h.p.z)>1.6)continue
        const dist=range(h.p,e.p)
        const rise=h.p.y-e.p.y
        if(dist<1.256&&h.striking&&Math.abs(rise)<.746){
           const dot=(e.p.x-h.p.x)*Math.sin(h.yaw)+(e.p.z-h.p.z)*Math.cos(h.yaw)
           if(dot>=.26*dist){
              const from=h.p.clone()
              from.y+=.511
              const ray=e.p.clone().sub(h.p).setY(0).normalize()
              if(dist>.12&&this.floor.rock?.hit(from,ray,dist-.08))continue
              e.bonk(h.p,this.floor)
              this.kills++
              this.cue('block',from.addScaledVector(ray,Math.min(dist,.697)))
              this.cue('stomp',e.p)
              continue
           }
        }
        if(dist>.863)continue
        if(rise>1.024||rise< -1.11)continue
        if(h.v.y<=.0&&!h.grounded&&h.last.y>e.p.y+.283&&rise<=.654&&dist<.773){
           e.hit=0
           this.kills++;this.combo++
           h.leap('stomp',input.hold?9.31:7.68)
           h.immune=Math.max(h.immune,.26)
           if(this.combo>1)this.cue('combo',h.p)
        }else if(dist<.494&&rise<.491&&rise>-.785){
           const braced=h.guard&&(e.p.x-h.p.x)*Math.sin(h.yaw)+(e.p.z-h.p.z)*Math.cos(h.yaw)>=.11*dist
           if(!braced)this.hurt(e.p)
           else if(!h.immune&&h.bashAge>.266){
              h.push.copy(h.p).sub(e.p).setY(0).normalize().multiplyScalar(3.949)
              h.immune=.439
              this.cue('block',h.p)
           }
        }
     }
  }
  remember(solo=false){
    const j=this.journal
    if(!j.flags.has('tablet')||!j.flags.has('melodica')||j.completed<3)return
    if(solo&&!j.flags.has('solo')){
       j.flags.add('solo')
       this.dirty=true
    }
    if(this.jan.inTune&&j.flags.has('sprout')&&!this.jan.song){
       const gate=this.book.get('songGate')
       this.trail.unlock(gate)
       this.cue('gate',gate.at)
       this.cue('silverNote',gate.at,undefined,2)
       this.trail.guide=gate.at
       this.speak('The roots are singing! Jan must be just ahead.',4.03)
    }else if(!j.flags.has('sprout')){
       const arch=this.book.get('sprout')
       this.trail.unlock(arch)
       this.cue('gate',arch.at)
       this.trail.guide=arch.at
       this.speak('Look! The vines remember. The song woke them up!',4.1)
    }
  }
  mark(o:Place){
    const {journal}=this
    const finished=o.area+1
    if(journal.completed!==o.area)return
    if(o.id==='light2'&&!journal.flags.has('shield')){
        this.trail.once('findShield','The Acorn Shield is still in the chest at the foot of Hollow Hill.')
        return
    }
    if(o.id==='light3'&&!journal.flags.has('melodica')){
       this.trail.once('instrument','Bramble left the blue melodica in a chest by the listening house.')
       return
    }
    if(o.id==='light4'&&!journal.flags.has('sprout')){
       this.trail.once('lostSong','Listen at the Echo Tablet beside the third lantern. The vines remember the tune.')
       return
    }
    if(o.id==='light5'&&!journal.flags.has('wind3')){
       this.trail.once('missedFlower','The wind flower is waiting for us at the foot of the falls.')
       return
    }
    if(o.id==='light6'&&(!journal.flags.has('garden')||!journal.flags.has('moon')||!journal.flags.has('sun'))){
       this.trail.once('lostSeals','Wake the sun and moon seals before lighting the lantern.')
       return
    }
    if(o.id==='light7'&&!journal.flags.has('garden'))return
    journal.checkpoint=o.id
    journal.completed=finished
    journal.hearts=journal.maxHearts
    this.checkpointTime=this.t
    this.section=Math.min(finished,available-1)
    this.cue('checkpoint',o.at)
    this.speak('A light to lead us home.',3.7)
    this.dirty=true
    if(finished===available)this.speak('All seven lanterns! The last gate knows our song.',4.28)
    else this.chapter=3.43
  }
  visit(){
    const h=this.hero
    if(-h.p.z>42.71&&!this.journal.completed)this.trail.once('lamp1','The lantern by the blue flags will remember where we are.')
    if(this.journal.flags.has('sprout')&&h.p.x>84&&h.p.z< -83&&h.p.y<8){
       for(let i=0;i<this.chimes.length;i++){
          const b=this.chimes[i]
          if(range(h.p,b)>1.48||this.sights.has('bell'+i))continue
          this.sights.add('bell'+i)
          this.cue('bellRing',b,undefined,i)
          if(i===1)this.speak('Jan used to sing to every little sprout. These bells still know his tune.',5.12,'memory')
       }
    }
    let nearby:Place|undefined
    for(const o of this.book.places){
       const {at}=o
       if(Math.abs(at.z-h.p.z)>5.4)continue
       const distance=range(h.p,at),dy=h.p.y-at.y
       if(distance>5.3||Math.abs(dy)>2.9)continue
       this.trail.pass(o,distance,dy)
       if(o.kind==='lantern'&&distance<2.41&&Math.abs(dy)<1.24&&h.grounded){this.mark(o);this.gifts.refill(o)}
       if(o.id==='fork'&&this.journal.completed===2&&!this.journal.flags.has('melodica')&&distance<2.64){
          this.trail.once('chestHint','Before we go, open the chest beside the house. Bramble left us something!')
          continue
       }
       if(o.kind==='sign'&&distance<3.18&&!this.sights.has(o.id)&&
          !(this.sayFor>1&&(o.id==='podsign'&&this.hintId==='shield'||o.id==='fork'&&this.hintId==='melodica'))){
          this.sights.add(o.id)
          this.speak(o.text,4.69,o.id)
       }
       if(o.kind==='spring'){
          if(distance<(o.id==='shroom'?1.25:2.48)&&!this.sights.has(o.id)){
             this.sights.add(o.id)
             this.speak(o.text,4.4,o.id)
          }
          if(distance<1.012&&dy<.736&&dy>-.25&&h.v.y<=.1&&this.t-this.byCap>.341){
             this.byCap=this.t
             // Give a walker the same apex as a jumper striking the cap.
             // Adding the missing potential energy avoids a one-frame step up.
             h.leap('boing',Math.sqrt(13.63**2+2*21.88*Math.max(0,.692-dy)))
          }
       }
       if(this.trail.prompt(o)&&distance<(o.returnOf?1.216:o.kind==='tablet'?2.24:o.id==='songGate'?3.135:1.97)&&Math.abs(dy)<1.15&&(!nearby||range(h.p,nearby.at)>distance))nearby=o
    }
    this.near=nearby
  }
  // Remember which bank we came from, even if a stomp carried us all
  // the way across the ridge without touching down. Both paths work in
  // either direction. Never return a swimmer to the mushroom or a cliff.
  private crossingBank(){
    const {x,y,z}=this.hero.p,n=-z
    if(this.journal.completed>=6&&atPalace(this.hero.p)){
       this.ford=undefined
       return
    }
    if(this.journal.completed>=5&&atWind(this.hero.p)){
       this.ford=windBank(this.hero.p,this.ford)
       return
    }
    if(n>112&&this.journal.completed>=4){
       this.ford=riverBank(this.hero.p,this.ford)
       return
    }
    if(x<49||x>73||n<61||n>80){
       this.ford=undefined
       return
    }
    const i=x<61?0:1
    const high=y>6.08&&Math.abs(n-ridgeTrack(x))<2.43
    const track=high?ridgeTrack:fieldTrack
    if(Math.abs(n-track(x))>2.43)return
    const banks=high?ridgeBanks[i]:lowBanks[i]
    const bank=x<=banks[0]?banks[0]:x>=banks[1]?banks[1]:undefined
    if(bank&&Math.abs(x-bank)<1.35&&this.ford?.x!==bank)this.ford=place(bank,track(bank))
  }
  step(input:Orders,dt=tick){
    this.t+=dt
    this.journal.clock+=dt
    if(this.showEnd)return
    this.sayFor=Math.max(0,this.sayFor-dt)
    this.chapter=Math.max(0,this.chapter-dt)
    const h=this.hero
    if(this.spill){this.rescue(this.spill,dt);return}
    if(this.down>0){
       this.down-=dt
       if(this.down<=0){
          this.journal.hearts=this.journal.maxHearts
          this.reset();this.dirty=true
       }
       return
    }
    if(this.journal.completed>=2)this.crossingBank()
    this.trail.stepOrders(dt,input)
    this.footsteps+=h.grounded?h.stride:0
    if(this.footsteps>mix(.522,1.017,clamp(h.pace*.174))&&this.t-this.lastStep>.154){
       this.cue('step',h.p);this.footsteps=0;this.lastStep=this.t
    }
    const ravine=this.ford&&this.ford.y>6&&h.p.y<2.04&&Math.abs(-h.p.z-ridgeTrack(h.p.x))<2.82
    const plunge=h.p.y<h.safe.y-6.34&&h.v.y< -12.1&&this.floor.surface(h.p.x,h.p.z,h.p.y+.2)<.36
    const current=this.ford&&this.ford.y>18&&h.p.y<22.174&&inStream(h.p.x,-h.p.z)
    if(h.p.y<.39||ravine||plunge||current||this.journal.completed>=5&&belowWind(h.p)){this.hurt(h.p,true);return}
    if(h.grounded&&h.touchdown>.26&&h.p.y>1.66&&!h.immune){
       const y=this.floor.surface(h.p.x,h.p.z-.21,h.p.y+.25)
       if(Math.abs(h.p.y-y)<.117)h.safe.copy(h.p)
    }
    this.threats(dt,input)
    if(!this.down)this.jan.step(dt)
    this.pick()
    this.gifts.step(dt);this.tips.step(dt)
    // Honour the prompt that was visible when the button went down.
    // Allow a slightly early tap when landing beside a chest after a stomp.
    const shown=input.interact?this.near:undefined
    this.reach=input.interact?.163:Math.max(0,this.reach-dt)
    this.visit()
    const target=shown&&this.trail.prompt(shown)&&range(h.last,shown.at)<2.28?shown:this.near
    if(target&&this.reach&&(input.interact||target.kind==='chest')){
       this.trail.interact(target)
       this.reach=0
       if(!this.trail.prompt(target))this.near=undefined
    }
  }
  objective():Aim{
    const p=this.hero.p
    if(this.journal.completed>=1){
       const n=-p.z,j=this.journal
       const aim=(id:string,hint:string)=>({at:this.book.get(id).at,hint})
       if(j.completed>=6&&(atPalace(p)||p.x< -3.91&&n<136.41&&n>130))return this.jan.objective()
       if(j.completed>=5&&atWind(p))return windAim(this)
       if(j.completed>=4&&atFalls(p))return fallsAim(this)
       if(j.completed>=3&&(p.x>81.433&&n>75.91||p.x>73.51&&n>85.11)){
          if(!j.flags.has('sprout'))return aim('tablet','Learn the Song of Sprouting')
          const s=woodland.near(p.x,n).station
          if(s<6.56)return aim('sprout','Walk through the singing vines')
          if(this.trail.ride||inTreetops(p)){
             const star=this.book.items.find(a=>a.id==='seed2')!
             if(j.inventory.has(star.id))return {at:woodland.at(17.43),hint:'Drop back to the forest floor'}
             let best=Infinity,branch=0
             for(const [i,path] of limbs.entries()){
                const t=path.near(p.x,n)
                const dist=t.distance+.17*Math.abs(t.y-p.y)
                if(dist<best){best=dist;branch=i}
             }
             if(branch===3)return {at:star.at,hint:'Reach the Star Seed'}
             return {at:limbs[branch+1].at(.815),hint:'Jump twice to branch '+(branch+2)+' of 4'}
          }
          if(j.completed===available&&!j.inventory.has('seed2'))return aim('wind2','Find the Star Seed above the trees')
          if(s<10.54&&!j.inventory.has('seed2'))return aim('wind2','Ride the flower or follow the trail')
          if(s>45.37)return aim('light4',j.completed===available?'Explore the old forest':'Reach the lantern by the falls')
          if(s>39.41&&s<44.52&&!j.flags.has('bounty'))return aim('bounty','Look for a chest in the flowers')
          return {at:woodland.at(Math.min(s+5.46,woodland.length)),hint:'Follow the path through the woods'}
       }
       if(j.completed>=2&&(p.x>=42.24||p.x>37.34&&n>=65.7)){
          if(!j.flags.has('melodica'))return aim('melodica','Find Bramble’s blue melodica')
          if(j.completed>=3){
             if(!j.inventory.has('seed1'))return aim('wind1','The hidden Star Seed is back at Hollow Hill')
             return aim('light3','Explore '+areas[this.section].name)
          }
          const x=p.x
          const high=x>46.81&&x<80.32&&Math.abs(n-ridgeTrack(x))<3.38&&p.y>5.17
          if(x<46.72)return {at:place(46.51,69.42),hint:'Choose a path through the fields'}
          if(high){
             if(x<56.998)return {at:place(58.64,ridgeTrack(58.64)),hint:'Jump across the two stones'}
             if(x<68.8)return {at:place(69.67,ridgeTrack(69.67)),hint:'Cross to the last ridge'}
             return {at:place(79.63,78.39),hint:'Follow the ridge down'}
          }
          for(const river of crossing){
             if(x<river+.91)return {at:place(river+1.81,fieldTrack(river+1.81)),hint:'Jump the '+(river===crossing[0]?'first':'second')+' stream'}
          }
          if(x<77.6)return {at:place(77.8,fieldTrack(77.8)),hint:'Follow the strawberries'}
          return aim('light3','Reach the lantern under the great tree')
       }
       if(insideHill(p.x,n,p.y)){
          if(j.inventory.has('seed1'))return aim('fire','Back to the mouth of the hill')
          if(!j.flags.has('cloud'))return aim('fire','Find the switch above the hill')
          if(!j.flags.has('veil2')&&this.trail.ember<=0)return aim('fire','Carry an ember to the webs')
          return {at:this.book.items.find(a=>a.id==='seed1')!.at,hint:'Find the Star Seed'}
       }
       if(this.trail.ride)return aim('cloud','Step on the cloud switch')
       if(!j.flags.has('shield'))return aim('shield','Open the royal chest')
       if(this.trail.ember>0&&n<49.3&&!j.flags.has('veil2'))return aim('veil2','Burn both webs')
       if(p.y>14.2&&!j.flags.has('cloud'))return aim('cloud','Step on the cloud switch')
       if(j.flags.has('cloud')&&!j.inventory.has('seed1')&&n<54.54)return aim('fire','Take an ember into the vault')
       if(n<48&&p.x<32)return {at:place(hillRoad(47.24),47.24),hint:'Climb the hill on the right'}
       if(n<58.11&&j.flags.has('cloud')&&!j.inventory.has('seed1'))return {at:place(hillRoad(53),53),hint:'Go back down for the ember'}
       if(j.completed>=2&&!j.inventory.has('seed1'))return aim('wind1','Find the secret under Hollow Hill')
       if(n<53.7&&!j.flags.has('cloud'))return aim('wind1','Find the flower on the crown')
       return aim('light2','Follow the path to the house')
    }
    if(p.x<1.1&&p.z> -7.6)return {at:place(2.54,5.5),hint:'Follow Pip to the trail'}
    if(-p.z<10.2)return {at:place(5.98,13.3),hint:'Follow the green gems'}
    if(-p.z<24.88)return {at:place(10.67,25.5),hint:'Climb the meadow ledge'}
    return {at:this.book.get('light1').at,hint:'Reach the lantern'}
  }
}
