import {Errands} from '../../src/gameplay/errands'
import {meetRoller,runner} from '../../src/gameplay/enemies'
import {Gifts} from '../../src/gameplay/gifts'
import {roadsOf,wayOf} from '../../src/gameplay/glide'
import {Tips} from '../../src/gameplay/nudge'
import type {Brood} from '../../src/gameplay/brood'
import {Folk,type Chat} from '../../src/gameplay/folk'
import {Handiwork} from '../../src/gameplay/parts'
import type {Orders} from '../../src/gameplay/player'
import {Quest,range,type Aim} from '../../src/gameplay/quest'
import {Stall} from '../../src/gameplay/stall'
import {V} from '../../src/math'
import {standing,underfoot} from '../stage/hill'
import {bearingOf,roads,start} from '../stage/land'
import {errands} from './errands'
import {Dreamer} from './dreamer'
import {Grumbler} from './grumbler'
import {lanterns,type Journal} from './journal'
import {gold,presents,type Floor,type Place} from './places'
import {broodOf,people} from './people'
import {tips} from './tips'
import {Fires} from '../../src/gameplay/fire'
import {Boots} from '../parts/boots'
import {Gate} from '../parts/gate'
import {Hollow} from '../parts/hollow'
import {Colossus} from '../parts/colossus'
import {water} from '../parts/falls'
import {nose} from '../parts/nose'
import {turning} from '../parts/court'
import {treetops} from '../parts/leaves'
import {walls} from '../parts/walls'
import {racer,Zip} from '../parts/zip'
import {Press,vintner} from '../parts/press'
import type {Isle} from '../stage/island'

const calm={x:0,z:0,far:0}
const home=roadsOf(Object.values(roads).map(wayOf))
// While she walks there are no roads, only her: from the tip of her tail to her nose.
const spine=roadsOf([[[-40,-5.5],[-24,0],[49,0]]])
export class Trail extends Handiwork<Run,Place>{
   constructor(r:Run){super(r,{home:p=>r.zip?.flight.on?calm:standing.up?spine(p):home(p),sings:()=>r.journal.flags.has('container')||standing.up,lift:p=>Math.max(0,...r.air.map(f=>f(p))),presents,gold})}
   protected override carry(){this.r.floor.ride(this.r.hero)}
   protected override settle(){this.r.floor.settle(this.r.hero)}
   protected override use(o:Place){
      const {r}=this
      if(o.kind==='tablet'){this.unlock(o);r.teaching=true;return true}
      return false
   }
   protected override says(o:Place){return o.kind==='tablet'?this.r.journal.flags.has('vines')?'Play song':'Echo Tablet':undefined}
}
export class Run extends Quest<Place,Floor>{
   readonly enemies:Grumbler[]
   readonly trail:Trail
   readonly brood:Brood<Place>
   readonly fires:Fires<Place>
   readonly gate:Gate
   readonly vine:ReturnType<typeof treetops>
   readonly walls:ReturnType<typeof walls>
   readonly zip:Zip
   readonly press:Press
   readonly dials:ReturnType<typeof turning>
   readonly hollow:Hollow
   readonly colossus:Colossus
   /** Something so big that everybody looks up at it. */
   awe?:V
   /** Wherever the air rises. */
   readonly air:((p:V)=>number)[]=[]
   /** Somebody is telling him something. */
   chat?:Chat
   readonly gifts:Gifts
   readonly stall=new Stall(this)
   readonly jan:Dreamer
   readonly errands=new Errands<Run>(this,errands)
   readonly tips=new Tips(this,tips,()=>!!(this.trail.busy||this.spill||this.down||this.trading||this.teaching||this.jan.battling))
   constructor(readonly isle:Isle,journal:Journal){
      const {floor}=isle;super(floor,journal,8)
      this.enemies=floor.book.places.length?(floor.book as unknown as {foes:ConstructorParameters<typeof Grumbler>[0][]}).foes.map((f,i)=>new Grumbler(f,i)):[]
      this.gifts=new Gifts(this,{
         open:()=>true,lit:(o:Place)=>this.trail.unlocked(o),told:o=>o.id==='bootsChest',
         blow:(e:Grumbler,from)=>this.blown(e,from),
         scene:()=>!!this.trail.scene,busy:()=>this.trail.busy||this.jan.battling,held:()=>this.trail.busy||this.jan.battling||this.down>0||!!this.spill
      })
      this.jan=new Dreamer(this)
      this.trail=new Trail(this)
      this.trail.add(new Folk<Run,Place>(this,[...people,racer,vintner]))
      this.brood=this.trail.add(broodOf(this))
      const fires=this.fires=new Fires<Place>(this,this.trail,{}),gate=this.gate=this.trail.add(new Gate(this,isle,fires))
      water(this,isle,fires,gate);nose(this,isle,fires,gate);this.dials=turning(this,isle,fires,gate);this.vine=treetops(this,isle,fires,gate);this.walls=walls(this,isle,fires);this.zip=this.trail.add(new Zip(this,isle));this.press=this.trail.add(new Press(this,isle))
      this.trail.add(new Boots(this,isle,gate));this.hollow=this.trail.add(new Hollow(this,isle,fires,gate));this.colossus=this.trail.add(new Colossus(this,isle))
      // Last, when everything that can be wet or can burn has moved.
      this.trail.add(fires)
      this.resume()
   }
   get sling(){return this.trail.sling}
   get glide(){return this.trail.glide}
   protected override readonly tune=[64,64,65,64,67,65,64]
   protected override readonly beside=[-.9,.9,.6] as const
   protected override readonly welcome={home:'Back on the ledge over the lake.'}
   protected override dawn(){return {at:start.clone(),yaw:Math.PI}}
   protected override settle(){this.trail.reset();this.jan.reset();for(const e of this.enemies)e.calm()}
   protected override open(){return true}
   /** Her drum is as wide as a table, and it is played from its rim. */
   protected override armLength(o:Place){return o.id==='heartDrum'?2.9:super.armLength(o)}
   protected override passes(){return false}
   protected override landing(at:V){if(standing.up)return {water:false,sound:'fall' as const,cloud:true};at.y=0;return {water:true,sound:'splash' as const}}
   protected override letGo(){this.trail.ember=0}
   protected override rest({water}:{water?:boolean}){return water?.9:.6}
   protected override get airy(){return true}
   protected override get carried(){return !!this.trail.ride}
   protected override threats(dt:number,input:Orders){
      const h=this.hero
      for(const e of this.enemies){if(range(h.p,e.p)>44)continue;e.step(this,dt);meetRoller(this,e,input.hold,runner)}
   }
   protected override after(dt:number){this.jan.step(dt);this.section=this.where}
   /** Wading is fine. Where he cannot stand any more, the lake has him. */
   protected override perils(){
      const h=this.hero
      if(this.trail.ride)return false
      if(standing.up){if(h.p.y<-5||h.p.y<3&&!this.floor.stood&&underfoot(h.p.x,-h.p.z,h.p.y)<-2.4&&this.floor.matter.support(h.p.x,h.p.z,-9,h.p.y+.1)>h.p.y-.3){this.hurt(h.p,true);return true}if(h.grounded&&h.touchdown>.22&&!h.immune&&!this.floor.stood)this.floor.haven(h.p,h.safe);return false}
      if(h.p.y<-.46){this.hurt(h.p,true);return true}
      if(h.grounded&&h.touchdown>.22&&!h.immune&&h.p.y>.02)this.floor.haven(h.p,h.safe)
      return false
   }
   mark(o:Place){
      const {journal:j}=this
      if(j.checkpoint===o.id)return
      const fresh=!this.trail.unlocked(o)
      if(fresh)this.camp(o)
      else{j.checkpoint=o.id;if(j.hearts<j.maxHearts){j.hearts=j.maxHearts;this.cue('heart',o.at)}this.dirty=true}
      j.completed=Math.min(lanterns,this.book.places.filter(p=>p.kind==='lantern'&&this.trail.unlocked(p)).length)
   }
   remember(solo=false){
      const j=this.journal
      if(this.jan.inTune){this.jan.rouse();return}
      if(!j.flags.has('tablet'))return
      if(solo)j.flags.add('solo')
      if(!j.flags.has('vines')){j.flags.add('vines');this.speak('The Vine Drum! Did you hear that? Something answered. Very low.',4.6)}
      this.dirty=true
   }
   /** Which part of the island he is in. */
   get where(){
      const {x,z}=this.hero.p,n=-z,r=Math.hypot(x,n),b=(bearingOf(x,n)*180/Math.PI+360)%360
      if(r<31)return 7
      if(b>=158&&b<206)return 0
      if(b<290&&b>=206)return 1
      if(b<338&&b>=290)return 2
      if(b>=338||b<26)return 3
      return b<72?4:b<112?5:6
   }
   objective():Aim{return this.errands.aim()??{at:this.hero.p,hint:'Look around'}}
}
