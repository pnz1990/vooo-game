import {Errands} from '../../src/gameplay/errands'
import {Folk,type Chat} from '../../src/gameplay/folk'
import {Gifts} from '../../src/gameplay/gifts'
import {roadsOf,wayOf} from '../../src/gameplay/glide'
import {Tips} from '../../src/gameplay/nudge'
import {Handiwork} from '../../src/gameplay/parts'
import {Quest,type Aim} from '../../src/gameplay/quest'
import {Stall} from '../../src/gameplay/stall'
import {V,smooth} from '../../src/math'
import type {Isle} from '../stage/island'
import {hollow,roads,start} from '../stage/land'
import {errands} from './errands'
import {lanterns,type Journal} from './journal'
import {Nobody} from './nobody'
import {people} from './people'
import {gold,presents,type Floor,type Place} from './places'
import {tips} from './tips'

const home=roadsOf(Object.values(roads).map(wayOf))
export class Trail extends Handiwork<Run,Place>{
   constructor(r:Run){super(r,{home:p=>home(p),sings:()=>true,lift:p=>Math.max(0,...r.air.map(f=>f(p))),presents,gold})}
   protected override carry(){this.r.floor.ride(this.r.hero)}
   protected override settle(){this.r.floor.settle(this.r.hero)}
   protected override use(o:Place){if(o.kind!=='tablet')return false;this.unlock(o);this.r.teaching=true;return true}
   protected override says(o:Place){return o.kind==='tablet'?'Echo Tablet':undefined}
}
interface Runner{readonly def:{id:string;area:number};readonly p:V;hit:number;readonly heart:number;pop(r:unknown):void;step(r:unknown,dt:number):void;calm():void}
export class Run extends Quest<Place,Floor>{
   readonly enemies:Runner[]=[]
   readonly trail:Trail
   /** Wherever the air rises. */
   readonly air:((p:V)=>number)[]=[]
   chat?:Chat
   readonly gifts:Gifts
   readonly stall=new Stall(this)
   readonly jan=new Nobody()
   readonly errands=new Errands<Run>(this,errands)
   readonly tips=new Tips(this,tips,()=>!!(this.trail.busy||this.spill||this.down||this.trading||this.teaching||this.jan.battling))
   /** How high the sea stands. */
   tide=0
   constructor(readonly isle:Isle,journal:Journal){
      const {floor}=isle;super(floor,journal,1)
      this.hero.sea={level:()=>this.tide}
      floor.glide=()=>.95
      this.gifts=new Gifts(this,{
         open:()=>true,lit:(o:Place)=>this.trail.unlocked(o),told:()=>false,blow:()=>false,
         scene:()=>!!this.trail.scene,busy:()=>this.trail.busy||this.jan.battling,held:()=>this.trail.busy||this.jan.battling||this.down>0||!!this.spill
      })
      this.trail=new Trail(this)
      this.trail.add(new Folk<Run,Place>(this,people))
      this.resume()
   }
   get sling(){return this.trail.sling}
   get glide(){return this.trail.glide}
   protected override readonly tune=[67,72,74,76,74,72,74]
   protected override readonly beside=[.9,-.9,.6] as const
   protected override dawn(){return {at:start.clone(),yaw:Math.PI}}
   protected override settle(){this.trail.reset();this.jan.reset();for(const e of this.enemies)e.calm()}
   protected override open(){return true}
   protected override passes(){return false}
   protected override landing(at:V){at.y=Math.min(at.y,this.tide);return {water:true,sound:'splash' as const}}
   protected override get airy(){return true}
   protected override get carried(){return !!(this.trail.ride||this.jan.story)}
   protected override gloom(){const {p}=this.hero;return smooth(hollow.r+4,hollow.r-2,Math.hypot(p.x-hollow.x,p.z+hollow.n))}
   protected override perils(){
      const h=this.hero
      if(h.grounded&&h.touchdown>.22&&!h.immune&&h.wet<.5&&!h.sled)this.floor.haven(h.p,h.safe,-99)
      return false
   }
   protected override heard(tune:string){if(tune==='tide'){this.tide=this.tide?0:1.8;this.cue('tide',this.hero.p)}}
   mark(o:Place){
      const {journal:j}=this
      if(j.checkpoint===o.id)return
      if(!this.trail.unlocked(o))this.camp(o)
      else{j.checkpoint=o.id;if(j.hearts<j.maxHearts){j.hearts=j.maxHearts;this.cue('heart',o.at)}this.dirty=true}
      j.completed=Math.min(lanterns,this.book.places.filter(p=>p.kind==='lantern'&&this.trail.unlocked(p)).length)
   }
   remember(solo=false){const j=this.journal;if(!j.flags.has('tablet'))return;if(solo)j.flags.add('solo');this.dirty=true}
   objective():Aim{return this.errands.aim()??{at:this.book.get('topSign').at,hint:'Look around'}}
}
