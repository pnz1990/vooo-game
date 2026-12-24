import {V,clamp,damp,smooth} from '../../src/math'
import {key,type Scene} from '../../berry/game/scenes'
import type {Orders} from '../../src/gameplay/player'
import {at,cells,feedY,indoors,landingY,lowRun,lowY,mouth,roofTop,shutter,slopeOf,towers,upper,yard} from '../stage/plan'
import {Barrels} from './barrels'
import {Belts,onMain} from './belts'
import {Crane} from './crane'
import {Hoist} from './hoist'
import {Lines} from './lines'
import type {Place} from './places'
import type {Aim,Run} from './run'
import type {Mark,Trail} from './trail'

// The first section. Outside, high over the harbour, two big switches start
// the great belt: one stands on the roof of the crane house, and one where the
// barrels come from.
const conveyor={id:'feed',needs:['westSwitch','eastSwitch']}
const lampView=at(34.6,41.4,25.6),lampLook=at(35,31.4,28)
export const scenes:Record<string,Omit<Scene,'age'>>={
   // One switch: a lamp comes on over the shutter.
   one:{id:'one',span:3.2,glide:false,keys:[key(0,at(30.4,46.8,25.8),lampLook,46,true),key(3.2,lampView.clone().setX(33),lampLook,42)]},
   // Both: the shutter goes up, and the great belt wakes. In with it, over the
   // heads of all the wheels, to where it ends.
   feed:{id:'feed',span:13.2,glide:true,keys:[
      key(0,at(30.8,46.8,26.6),at(35,31.4,26.4),46,true),key(3.3,at(33.6,44.6,26.2),at(35,30,25.6),46),key(5,at(35,36,26.2),at(35,18,24.4),54),
      key(6.4,at(34.6,24,26),at(35.4,6,21.4),58),key(8.6,at(31.4,11,25.6),at(36.4,-6,20.4),58),key(11,at(29,-3,24.8),at(35.4,-20,23.4),54),key(13.2,at(27.4,-13.6,27.4),at(33.6,-24.6,25),48)]},
   yard:{id:'yard',span:4.6,glide:true,keys:[key(0,at(19,46,26),at(20,62,24),52),key(2.3,at(22,56,34),at(19,75,27.6),50),key(4.6,at(19,46,26),at(20,62,24),52)]}
}
export class Docks{
   readonly belts:Belts
   readonly crane:Crane
   readonly barrels:Barrels
   readonly lines:Lines
   readonly hoist:Hoist
   // How far the shutter is up.
   gate=0
   // The lamp over it: one for each switch.
   readonly lights=[0,0]
   private thrown=new Map<string,number>()
   constructor(readonly r:Run,readonly trail:Trail){
      this.belts=new Belts(r);this.crane=new Crane(r);this.barrels=new Barrels(r);this.lines=new Lines(r);this.hoist=new Hoist(r)
      this.gate=Number(this.has('feed'))
      this.lights[0]=Number(this.has('westSwitch'));this.lights[1]=Number(this.has('eastSwitch'))
   }
   has(id:string){return this.r.journal.flags.has(id)}
   reset(){this.crane.reset();this.belts.reset();this.lines.reset();this.barrels.reset();this.hoist.reset()}
   // A chest with a container over it is no chest yet.
   buried(o:Place){return o.id==='yardChest'&&this.crane.boxes.some(b=>o.at.x>b.x0&&o.at.x<b.x1&&-o.at.z>b.n0&&-o.at.z<b.n1&&b.y0<upper+.5)}
   throw(o:Place){this.thrown.set(o.id,this.r.t);this.trail.unlock(o);this.r.cue('gate',o.at);this.r.cue('ignite',o.at)}
   // How long ago a switch was thrown.
   since(o:Place){return this.r.t-(this.thrown.get(o.id)??(this.has(o.id)?-9:Infinity))}
   marks(list:Mark[]){
      const o=this.r.book.get('paddle')
      if(this.belts.swung>.5)list.push({id:o.id,at:o.at.clone(),bell:o,high:true,hit:()=>this.belts.flip()})
   }
   step(dt:number,orders:Orders):boolean{
      const {r,crane,belts}=this
      crane.step(dt,orders)
      this.hoist.step(dt);belts.step(dt);this.barrels.step(dt,orders)
      const open=this.has('feed')?1:0,scene=this.trail.scene
      // While it is being shown, it opens when one can see it.
      const want=scene?.id==='feed'?smooth(1.1,3.2,scene.age):open
      this.gate=scene?.id==='feed'?want:damp(this.gate,want,3,dt)
      for(const [i,id] of conveyor.needs.entries())this.lights[i]=damp(this.lights[i],Number(this.has(id)&&!(scene&&scene.age<.7&&this.since(r.book.get(id))<4)),7,dt)
      if(scene)return false
      return this.lines.step(dt,orders)
   }
   after(dt:number){this.belts.after(dt)}
   pass(o:Place,distance:number,dy:number){
      const {r,trail}=this,near=distance<5&&Math.abs(dy)<2
      if(o.id==='console'&&near&&!this.has('westSwitch'))trail.once('yard','A crane! With those containers we could build a stair to the roof.',4.6)
      if(o.id==='paddle'&&distance<16&&!r.journal.flags.has('paddled')&&r.hero.p.x>38&&r.hero.p.x<48&&r.hero.p.y<upper+2&&!indoors(r.hero.p.x,-r.hero.p.z,r.hero.p.y))trail.once('paddle','The belt runs the wrong way. See the paddle on the wall? [shoot]!',5)
   }
   prompt(o:Place){
      if(o.area===0&&o.kind==='switch'&&!this.has(o.id))return 'Pull the switch'
      if(o.kind==='line'&&this.lines.ready(o)&&this.r.hero.grounded)return o.text
      return ''
   }
   interact(o:Place){
      const {r,trail}=this
      if(o.kind==='line'&&this.lines.ready(o))this.lines.take(o)
      if(o.kind==='console'){
         if(!this.crane.manned&&r.hero.grounded){
            this.crane.manned=true;r.hero.v.set(0,0,0);r.hero.yaw=Math.PI
            r.cue('uiSelect',o.at)
            r.speak('Steer the magnet over a container and lift it. [jump]: step back.',6)
         }
      }
      if(o.area===0&&o.kind==='switch'&&!this.has(o.id)){
         this.throw(o)
         const both=trail.ready(conveyor)
         if(!both){
            const text=o.id==='westSwitch'?'One switch is on! The other one is where the barrels come from.':'One switch is on, and no more barrels! The other one is on the crane house.'
            trail.show(scenes.one,()=>r.speak(text,5.2))
         }else{
            trail.trigger(conveyor)
            trail.show(scenes.feed,()=>r.speak('The great belt is running! Hop on, it takes us into the hall.',6))
         }
      }
   }
   // Where he is, as far as the way on is concerned.
   where(){
      const {x,y,z}=this.r.hero.p,n=-z
      if(indoors(x,n,y))return y<floorish?'floor':Math.abs(x-35)<1.4&&y<landingY+.2?'belt':x>21.6&&n< -21&&y>landingY-1?'landing':'gallery'
      if(n>70.6&&y>roofTop-1)return 'roof'
      if(x>yard.x0-.5&&x<yard.x1+.5&&n>42)return 'yard'
      if(y<upper-1.4&&x<40&&n<43)return 'below'
      if(x>91&&y>towers.east.y-2)return 'east'
      if(x>69.9)return 'lane'
      if(x>61&&n>58)return 'two'
      if(x>61&&n<42)return 'one'
      if(x>61)return 'beltB'
      if(x>44.4&&n<42)return 'beltA'
      if(y>upper+1.5&&x>23&&x<40.5)return 'feed'
      return 'quay'
   }
   objective():Aim{
      const {r,belts,crane}=this,w=this.has('westSwitch'),e=this.has('eastSwitch'),{x,z}=r.hero.p,at_=this.where()
      const aim=(id:string,hint:string)=>({at:r.book.get(id).at,hint})
      if(at_==='below')return {at:at(6.6,39.3,lowY),hint:'Back up with the basket'}
      if(w&&e){
         if(at_==='floor')return {at:at(29.6,0,14),hint:'Climb the crates, up to the belt'}
         if(at_==='landing')return aim('light1','Light the lantern')
         if(at_==='belt'){onMain(Math.min(86,57+z+9),spot);return {at:spot.clone(),hint:'Ride the great belt to its end'}}
         if(at_==='gallery')return {at:at(18.5,33,upper),hint:'Out to the great belt'}
         if(at_==='roof')return {at:at(19,60,upper),hint:'Back down to the quay'}
         if(at_==='east')return aim('eastLine','Slide down the line')
         return at_==='feed'?{at:at(35,43,feedY),hint:'Hop on the great belt'}:{at:at(29.4,40.9,feedY),hint:'Up the ramp to the great belt'}
      }
      if(at_==='floor')return {at:at(44,25.4,14),hint:'Up the stairs, and out to the quay'}
      if(at_==='gallery'||at_==='landing'||at_==='belt')return {at:at(18.5,33,upper),hint:'Out through the loading door'}
      if(at_==='roof')return w?{at:at(19,60,upper),hint:'Back down to the quay'}:aim('westSwitch','Pull the switch on the roof')
      if(at_==='yard'&&!w)return crane.stairs?{at:at(crane.boxes.find(b=>b.level===1)!.x0+1.4,(crane.boxes.find(b=>b.level===1)!.n0+1.4),25.4),hint:'Up over the containers, onto the roof'}:aim('console','Build a stair with the crane')
      if(!e){
         if(at_==='east')return aim('eastSwitch','Pull the switch by the barrels')
         if(at_==='lane'||at_==='two')return {at:slopeOf.get('lane')!.point(Math.min(22,Math.max(4,x-70+6))),hint:'Up the lane, past the barrels'}
         if(at_==='one')return belts.speed.B>0?{at:at(66,47,26),hint:'Up the second belt'}:aim('paddle','Turn the belts round again')
         if(at_==='beltB')return {at:at(66,60,28),hint:'Up the second belt'}
         if(at_==='beltA')return belts.speed.A>0?{at:at(63.4,37,landingY),hint:'Up to the tower'}:aim('paddle','Shoot the paddle on the wall')
         if(at_==='quay'&&x>33||w)return belts.speed.A>0?{at:at(47,37,22),hint:'Up to the tower'}:x<37?{at:at(42.6,37,upper),hint:'To the belts in the east'}:aim('paddle','Shoot the paddle on the wall')
      }
      if(at_==='east'&&!w)return aim('eastLine','Slide down the line')
      if(e&&!w)return at_==='two'||at_==='one'||at_==='lane'?{at:at(42,37,upper),hint:'Back to the quay'}:{at:at(19,48,upper),hint:'To the crane yard'}
      return {at:at(19,48,upper),hint:'To the crane yard'}
   }
}
const spot=new V(),floorish=19
void clamp;void cells;void lowRun;void mouth;void shutter
