import {Patrol,meetRoller} from '../../src/gameplay/enemies'
import {tick} from '../../shell/motion'
import {V} from '../../src/math'
import type {Fall} from '../../src/gameplay/company'
import {Quest,range,type Aim} from '../../src/gameplay/quest'
import { Floor } from './floor'
import type {Orders} from '../../src/gameplay/player'
import { available,place,start,heightAt,type Foe,type Place } from './places'
import { Journal } from '../../src/gameplay/journal'
import { Keeper } from './keeper'
import { atPalace,court } from '../stage/royal'
import { Trail } from './trail'
import {Gifts} from '../../src/gameplay/gifts'
import {Stall} from '../../src/gameplay/stall'
import {Tips} from '../../src/gameplay/nudge'
import {tips} from './tips'
import {Sling} from '../../src/gameplay/sling'
import {Glide,roadsOf,wayOf} from '../../src/gameplay/glide'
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
export {range,type Aim}
// Every road of the island, for the wind that takes him back to one.
const home=roadsOf([...areas.flatMap(a=>[a.route,...a.branches]),...[crestRoad,strand,divide,dell].map(wayOf),
  wayOf({length:41,at:s=>court(s,0)}),wayOf({length:37,at:s=>place(pathAt(s+5).x,s+5)})])
export class Enemy extends Patrol<Foe>{
  constructor(def:Foe,index:number){
    const {shelf}=def
    super(def,index,def.kind==='pod',shelf?(x,n)=>heightAt(shelf,x,n):undefined)
  }
}


export class Run extends Quest<Place,Floor>{
  readonly enemies:Enemy[]
  readonly trail:Trail
  readonly gifts:Gifts
  readonly stall=new Stall(this)
  // Slingshot and parasol, for whoever has been to the Cherry Sky already.
  private aloft=()=>!!(this.trail.ride||this.trail.prize||this.jan.story)
  readonly glide=new Glide(this,{has:()=>this.journal.carries('parasol'),sings:()=>this.journal.flags.has('container'),busy:this.aloft,home,
    says:(id,text)=>this.trail.once(id,text,4)})
  readonly sling=new Sling(this,{armed:()=>this.journal.carries('sling'),busy:this.aloft,
    marks:()=>this.enemies.filter(e=>e.hit<0).map(e=>({id:e.def.id,at:new V(e.p.x,e.p.y+e.heart,e.p.z),foe:e})),
    strike:({foe},at)=>{if(foe&&foe.hit<0){(foe as Enemy).bonk(this.hero.p,this.floor);this.kills++;this.cue('pebbleHit',at)}}})
  readonly tips=new Tips(this,tips,()=>!!(this.trail.ride||this.trail.prize||this.spill||this.down||this.trading||this.teaching||this.jan.story))
  readonly jan:Keeper
  private byCap=-2
  private chimes=[7.71,18.941,37.451].map(s=>woodland.at(s))
  private ford?:V
  constructor(floor:Floor,journal=new Journal()){
    super(floor,journal,available)
    const {book}=floor
    this.enemies=book.foes.map((f,i)=>new Enemy(f,i))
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
  // Start beside the lantern so holding forward or following Pip
  // doesn't immediately walk into the post.
  protected override readonly spawns={
     light1:[-1.392,-.68,.577],light2:[-1.064,.203,1.034],
     light3:[1.171,.735,-.019],light4:[-.054,-1.236,-2.012],
     light5:[-.432,1.128,-.861],light6:[1.273,.108,-2.802],
     keeper:[.836,1.54,-2.923]
  } as const
  protected override readonly beside=[-.68,-.68,1.136] as const
  protected override readonly stepIn=.4
  protected override readonly welcome={home:'Back at Bramble’s tree.',keeper:'Back with Jan and the little sprouts.'}
  protected override readonly tune=[64,67,72,64,67,72,74,71,72]
  protected override readonly shove=6.7
  protected override readonly notice=[5.3,2.9] as const
  protected override readonly reading=4.69
  protected override dawn(){return {at:start}}
  protected override stand(o:Place){
     if(o.id!=='light7')return super.stand(o)
     const at=court(31.011,.777)
     at.y=this.floor.surface(at.x,at.z,o.at.y+.4)
     return {at,yaw:Math.PI-1.786}
  }
  protected override settle(){
     this.trail.reset()
     this.sling.reset()
     this.glide.reset()
     this.jan.reset()
     this.gifts.reset()
     this.ford=undefined
  }
  protected override open(area:number){return area<=this.journal.completed}
  protected override passes(){return false}
  protected override rest({water}:Fall){return water?.76:.51}
  protected override landing(at:V){
     const h=this.hero,{completed}=this.journal
     // The feeder stream follows the slope of the upper water sheet.
     // An open highland crevasse is a wind fall, with no phantom lake.
     const river=completed>=4&&h.p.y>17.91&&inStream(at.x,-at.z)
     const water=river||at.y<2.21
     if(water)at.y=river?21.28+.19*(-at.z-116.32)/4.98:0
     const back=completed>=5&&cloudTop(h.safe)&&atWind(h.p)?this.book.get('down5').at:this.ford
     return {water,sound:water?'splash' as const:'hurt' as const,back}
  }
  protected override letGo(){this.trail.reset();this.ford=undefined}
  protected override sink({at}:Fall){this.cue('swim',at)}
  protected override fetch(fall:Fall){
     if(fall.back.y<.6)this.resume()
     else super.fetch(fall)
  }
  protected override get carried(){return !!(this.trail.ride||this.trail.prize||this.jan.story)}
  protected override threats(dt:number,input:Orders){
     const h=this.hero
     const turn=Math.round(this.t/tick)
     this.enemies.forEach((e,i)=>e.patrol(dt,this.floor,(turn+i)%8===0||Math.abs(e.p.x-h.p.x)+Math.abs(e.p.z-h.p.z)<44))
     for(const e of this.enemies)meetRoller(this,e,input.hold)
  }
  protected override after(dt:number){if(!this.down)this.jan.step(dt)}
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
    this.kindle(o,o.area+1===available?['All seven lanterns! The last gate knows our song.',4.28]:undefined)
  }
  protected override visit(){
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
    super.visit()
  }
  protected override greet(o:Place,distance:number,dy:number){
    const h=this.hero
    if(o.id==='fork'&&this.journal.completed===2&&!this.journal.flags.has('melodica')&&distance<2.64){
       this.trail.once('chestHint','Before we go, open the chest beside the house. Bramble left us something!')
       return true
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
    return false
  }
  protected override legible(o:Place){
    return !(this.sayFor>1&&(o.id==='podsign'&&this.hintId==='shield'||o.id==='fork'&&this.hintId==='melodica'))
  }
  protected override armLength(o:Place){return o.returnOf?1.216:o.kind==='tablet'?2.24:o.id==='songGate'?3.135:1.97}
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
  protected override before(){if(this.journal.completed>=2)this.crossingBank()}
  protected override perils(){
    const h=this.hero
    const ravine=this.ford&&this.ford.y>6&&h.p.y<2.04&&Math.abs(-h.p.z-ridgeTrack(h.p.x))<2.82
    const plunge=h.p.y<h.safe.y-6.34&&h.v.y< -12.1&&this.floor.surface(h.p.x,h.p.z,h.p.y+.2)<.36
    const current=this.ford&&this.ford.y>18&&h.p.y<22.174&&inStream(h.p.x,-h.p.z)
    if(h.p.y<.39||ravine||plunge||current||this.journal.completed>=5&&belowWind(h.p)){this.hurt(h.p,true);return true}
    if(h.grounded&&h.touchdown>.26&&h.p.y>1.66&&!h.immune){
       const y=this.floor.surface(h.p.x,h.p.z-.21,h.p.y+.25)
       if(Math.abs(h.p.y-y)<.117)h.safe.copy(h.p)
    }
    return false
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
