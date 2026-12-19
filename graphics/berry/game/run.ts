import { V,clamp,mix,wrap } from '../../src/math'
import type { Sfx } from '../../../src/audio/audio'
import { Floor } from './floor'
import { Player,type Orders } from './player'
import { available,Directory,place,start,heightAt,type Foe,type Place } from './places'
import { Journal } from './journal'
import { Trail } from './trail'
import { insideHill,hillRoad } from '../stage/hill'
import { areas } from './route'

export const tick=1/120
export interface Cue {
 kind:Sfx
 at:V
 tone?:number
}
export interface Aim {at:V;hint:string}
export const range=(a:V,b:V)=>Math.hypot(a.x-b.x,a.z-b.z)
export class Enemy{
  p:V
  yaw=0
  phase:number
  hit=-1
  constructor(readonly def:Foe,number:number){
    this.phase=number*2.419+.091
    this.p=def.from.clone()
    this.yaw=Math.atan2(def.to.x-def.from.x,def.to.z-def.from.z)
  }
  patrol(dt:number,floor:Floor){
    if(this.hit>=0){this.hit+=dt;return}
    if(this.def.kind==='pod')return
    const {from,to,pace,shelf}=this.def
    this.phase+=pace*dt
    const k=.5+.5*Math.sin(this.phase)
    this.p.lerpVectors(from,to,k)
    this.p.y=shelf?heightAt(shelf,this.p.x,-this.p.z):floor.surface(this.p.x,this.p.z,Math.max(from.y,to.y)+.32)
    const heading=Math.atan2(to.x-from.x,to.z-from.z)+(Math.cos(this.phase)<0?Math.PI:0)
    this.yaw+=clamp(wrap(heading-this.yaw),-dt*9,dt*9)
  }
}

export class Run {
  readonly hero:Player
  readonly enemies:Enemy[]
  readonly trail:Trail
  readonly sounds:Cue[]=[]
  t=0
  dirty=false
  coins=0
  seeds=0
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
  down=0
  near?:Place
  private footsteps=0
  private lastStep=-1
  private byCap=-2
  private sights=new Set<string>()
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
      if(item.kind==='star')this.seeds++
    }
    this.floor.progress=()=>this.journal.completed
    this.trail=new Trail(this)
    this.resume()
  }
  get book():Directory{return this.floor.book}
  cue(kind:Sfx,at:V,tone?:number){
     this.sounds.push({kind,at:at.clone(),tone})
  }
  speak(text:string,time=4.6,id=''){
     this.message=text;this.sayFor=time;this.hintId=id
  }
  resume(){
     this.trail.reset()
     const o=this.book.named.get(this.journal.checkpoint)
     const at=o?.at
     if(o&&at){
        const lamp=place(at.x-(o.id==='light1'?1.392:.68),-at.z-.68)
        lamp.y=this.floor.surface(lamp.x,lamp.z,at.y+.4)
        this.hero.set(lamp,Math.PI-.577)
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
    this.speak(this.journal.checkpoint==='home'?'Back at Bramble’s tree.':'The lantern kept your place.',2.2)
  }
  hurt(source:V,fall=false){
     const h=this.hero
     if((!fall&&h.immune>0)||this.down>0)return
     this.journal.hearts--
     this.dirty=true
     this.cue(fall?'splash':'hurt',h.p)
     this.combo=0
     if(!this.journal.hearts){
        this.down=1.41
        this.cue('death',h.p)
        return
     }
     if(fall){
        this.trail.reset()
        const back=h.safe.clone()
        if(back.y<.6)this.resume()
        else h.set(back,h.yaw)
        this.falls++
     }else{
        h.push.copy(h.p).sub(source).setY(0).normalize().multiplyScalar(6.7)
        h.v.set(0,3.063,0);h.stun=.163
        h.grounded=false;h.launch='hurt';h.liftAge=0
     }
     h.immune=1.874
  }
  pick(){
     const h=this.hero.p
     for(const item of this.book.items){
        const {kind,id,at}=item
        if(Math.abs(at.z-h.z)>1.31||Math.abs(at.x-h.x)>1.31||this.journal.inventory.has(id))continue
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
           this.speak(refill?'One heart back!':'Every heart is full!',2.3)
        }else{
           this.seeds++
           this.cue('itemGet',at)
           this.speak('A Star Seed! We’ve found '+this.seeds+' of 3.')
        }
     }
  }
  threats(dt:number,input:Orders){
     const h=this.hero
     for(const e of this.enemies){
        e.patrol(dt,this.floor)
        if(e.hit>=0||Math.abs(e.p.z-h.p.z)>1.6)continue
        const dist=range(h.p,e.p)
        if(dist>.863)continue
        const rise=h.p.y-e.p.y
        if(rise>1.024||rise< -1.11)continue
        if(h.v.y<=.0&&!h.grounded&&h.last.y>e.p.y+.283&&rise<=.654&&dist<.773){
           e.hit=0
           this.kills++;this.combo++
           h.leap('stomp',input.hold?9.31:7.68)
           h.immune=Math.max(h.immune,.26)
           if(this.combo>1)this.cue('combo',h.p)
        }else if(dist<.494&&rise<.491&&rise>-.785)this.hurt(e.p)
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
    journal.checkpoint=o.id
    journal.completed=finished
    journal.hearts=journal.maxHearts
    this.checkpointTime=this.t
    this.section=Math.min(finished,available-1)
    this.cue('checkpoint',o.at)
    this.speak('A light to lead us home.',3.7)
    this.dirty=true
    if(finished===available)this.showEnd=true
    else this.chapter=3.43
  }
  visit(){
    const h=this.hero
    if(-h.p.z>42.71&&!this.journal.completed)this.trail.once('lamp1','The lantern by the blue flags will remember where we are.')
    let nearby:Place|undefined
    for(const o of this.book.places){
       const {at}=o
       if(Math.abs(at.z-h.p.z)>5.4)continue
       const distance=range(h.p,at),dy=h.p.y-at.y
       if(distance>5.3||Math.abs(dy)>2.9)continue
       this.trail.pass(o,distance,dy)
       if(o.kind==='lantern'&&distance<2.41&&Math.abs(dy)<1.24&&h.grounded)this.mark(o)
       if(o.kind==='sign'&&distance<3.18&&!this.sights.has(o.id)&&!(o.id==='podsign'&&this.hintId==='shield'&&this.sayFor>1)){
          this.sights.add(o.id)
          this.speak(o.text,4.69,o.id)
       }
       if(o.kind==='spring'){
          if(distance<2.48&&!this.sights.has(o.id)){
             this.sights.add(o.id)
             this.speak(o.text,4.4,o.id)
          }
          if(distance<1.012&&dy<.736&&dy>-.25&&h.v.y<=.1&&this.t-this.byCap>.341){
             this.byCap=this.t
             h.p.y=at.y+.692;h.leap('boing',13.63)
          }
       }
       if(this.trail.prompt(o)&&distance<1.97&&Math.abs(dy)<1.15&&(!nearby||range(h.p,nearby.at)>distance))nearby=o
    }
    this.near=nearby
  }
  step(input:Orders,dt=tick){
    this.t+=dt
    this.journal.clock+=dt
    this.sayFor=Math.max(0,this.sayFor-dt)
    this.chapter=Math.max(0,this.chapter-dt)
    const h=this.hero
    if(this.down>0){
       this.down-=dt
       if(this.down<=0){
          this.journal.hearts=this.journal.maxHearts
          this.reset();this.dirty=true
       }
       return
    }
    this.trail.stepOrders(dt,input)
    this.footsteps+=h.grounded?h.stride:0
    if(this.footsteps>mix(.522,1.017,clamp(h.pace*.174))&&this.t-this.lastStep>.154){
       this.cue('step',h.p);this.footsteps=0;this.lastStep=this.t
    }
    if(h.p.y<.39||h.p.y<h.safe.y-6.34&&h.v.y< -12.1&&this.floor.surface(h.p.x,h.p.z,h.p.y+.2)<.36){this.hurt(h.p,true);return}
    if(h.grounded&&h.touchdown>.26&&h.p.y>1.66&&!h.immune){
       const y=this.floor.surface(h.p.x,h.p.z-.21,h.p.y+.25)
       if(Math.abs(h.p.y-y)<.117)h.safe.copy(h.p)
    }
    this.threats(dt,input)
    this.pick()
    this.visit()
    if(input.interact&&this.near)this.trail.interact(this.near)
  }
  objective():Aim{
    const p=this.hero.p
    if(this.journal.completed>=1){
       const n=-p.z,j=this.journal
       const aim=(id:string,hint:string)=>({at:this.book.get(id).at,hint})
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
       if(j.completed===available){
          if(!j.inventory.has('seed1'))return aim('wind1','Find the secret under Hollow Hill')
          return aim('light2','Explore '+areas[this.section].name)
       }
       if(n<53.7&&!j.flags.has('cloud'))return aim('wind1','Find the flower on the crown')
       return aim('light2','Follow the path to the house')
    }
    if(p.x<1.1&&p.z> -7.6)return {at:place(2.54,5.5),hint:'Follow Pip to the trail'}
    if(-p.z<10.2)return {at:place(5.98,13.3),hint:'Follow the green gems'}
    if(-p.z<24.88)return {at:place(10.67,25.5),hint:'Climb the meadow ledge'}
    return {at:this.book.get('light1').at,hint:'Reach the lantern'}
  }
}
