import {V,clamp} from '../../src/math'
import {key,type Scene} from '../../berry/game/scenes'
import type {Cut} from '../../berry/game/blade'
import type {Orders} from '../../src/gameplay/player'
import {floorY,indoors,upper} from '../stage/plan'
import {inTower,tower} from '../stage/tower'
import {backAt} from '../stage/emblem'
import {balcony,boards,camp,chamber,doorway,dovecote,east,flues,hub,inYardAir,moonflowers,palms,roofY,skylight,starDeck,stays,tank,ties,tip,wagon,whistleDeck,winch} from '../stage/roofs'
import {Breath} from './breath'
import {Cable} from './cable'
import {Hoist} from './hoist'
import {Shift} from './shift'
import {Vane} from './vane'
import type {Mover,Turntable} from './floor'
import type {Mark} from './trail'
import type {Place} from './places'
import type {Aim,Run} from './run'
import type {Trail} from './trail'

// The fifth section: the rooftops. The big clock stopped eighty years ago, in
// the middle of a shift, and nobody has gone home since. Vooo cuts it loose.
// From then on he has the day and the night in his hand, and nearly everything
// up here is only good for one of the two.
const at=(x:number,n:number,y:number)=>new V(x,y,-n)
export const scenes:Record<string,Omit<Scene,'age'>>={
   tick:{id:'tick',span:9.4,glide:true,cut:true,keys:[key(0,at(57.4,-60.4,83),at(50,-66,86),60,true),key(2.6,at(56.6,-59,84.4),at(50,-60,87),62),key(4.4,at(55,-57,85),at(50,-46,87.6),58),key(4.41,at(58,-22,88),at(50,-46,87),50,true),key(7.2,at(53,-20,85.6),at(50,-46,86),46),key(9.4,at(54.6,-28,82.6),at(56,-45,81.2),42)]},
   dusk:{id:'dusk',span:5.4,glide:true,keys:[key(0,at(57.6,-40.6,83.4),at(40,10,60),60,true),key(5.4,at(60.8,-42.8,86.6),at(37,14,58),64)]},
   free:{id:'free',span:6.6,glide:true,keys:[key(0,at(45,-3,66),at(30,21,63),52,true),key(3.4,at(42,-8,68),at(31,22,63),56),key(6.6,at(38,-10,69),at(31,24,63),58)]},
   draft:{id:'draft',span:6.2,glide:true,keys:[key(0,at(110,16,72),at(106,-6,58),56,true),key(2.4,at(106,14,74),at(98,-22,62),56),key(6.2,at(100,10,76),at(85,-49,86),46)]},
   whistle:{id:'whistle',span:10.4,glide:true,keys:[key(0,at(91,-40.6,87.4),at(84,-49,87.6),50,true),key(2.6,at(93,-38.4,88),at(84,-49,88),54),key(2.61,at(82,-13,66),at(97,0,56),52,true),key(6.4,at(86,-11,69),at(97,0,54),56),key(10.4,at(93,-8,74),at(97,0,40),58)]}
}
export type Spot='chamber'|'loft'|'balcony'|'roof'|'camp'|'palms'|'dove'|'mast'|'west'|'east'|'tank'|'whistle'|'star'|'hall'|'below'|'air'
const inside=(x:number,n:number,o:{x:number;n:number;r:number},pad=0)=>Math.hypot(x-o.x,n-o.n)<o.r+pad
export class Rooftops{
   readonly shift:Shift
   readonly vane:Vane
   readonly cable:Cable
   readonly breath:Breath
   readonly hoist:Hoist
   // Moonflowers hold him while they are open.
   readonly blooms:(Turntable&{open:number;id:string})[]
   // The door of the clock, and the one of the wagon.
   readonly doors:{clock:Mover&{open:number};wagon:Mover&{open:number}}
   // How long ago this was done, for whoever draws it.
   readonly since=new Map<string,number>()
   // How far the wings of the skylight are open, and how the pendulum swings.
   wings=0
   swing=0
   beat=0
   constructor(readonly r:Run,readonly trail:Trail){
      this.shift=new Shift(r);this.vane=new Vane(r,this.shift);this.cable=new Cable(r,this.shift);this.breath=new Breath(r,this.shift)
      this.hoist=new Hoist(r,{...winch,pace:6.4,near:6,awake:()=>r.journal.flags.has('roof')})
      this.blooms=moonflowers.map(o=>({id:o.id,x:o.x,n:o.n,r0:0,r1:o.r,y:o.y,thick:.2,spin:0,gone:true,open:0}))
      r.floor.rings.push(...this.blooms)
      const door=(x0:number,x1:number,n0:number,n1:number,y0:number,y1:number)=>({look:'none' as const,x0,x1,n0,n1,y0,y1,open:0})
      this.doors={clock:door(doorway.x0,doorway.x1,-46.02,-45.86,balcony.y,doorway.y1),wagon:door(73.1,74.9,wagon.n0,wagon.n0+.14,wagon.y,wagon.y+2.05)}
      r.floor.movers.push(this.doors.clock,this.doors.wagon)
      this.settle()
   }
   has(id:string){return this.r.journal.flags.has(id)}
   age(id:string){return this.since.get(id)??(this.has(id)?99:-1)}
   private settle(){
      this.wings=Number(this.has('whistle'));this.swing=Number(this.has('pendulum'))
      for(const o of this.blooms){o.open=Number(this.shift.on?this.shift.night:false);o.gone=o.open<.6}
      for(const [d,open] of [[this.doors.clock,this.has('pendulum')],[this.doors.wagon,this.shift.on&&this.shift.night]] as const){d.open=Number(open);d.gone=!!open}
      for(const e of this.r.enemies??[])if(e.def.shift)e.asleep=this.sleeps(e.def.shift)
   }
   reset(){this.shift.reset();this.vane.reset();this.cable.reset();this.breath.reset();this.hoist.reset();this.since.clear();this.settle()}
   private sleeps(shift:'day'|'night'){return this.has('whistle')||(shift==='day')===this.shift.night}
   // ------------------------------------------------------------- what is cut
   private untie(id:string,p:V){
      const {r,trail}=this,{flags}=r.journal
      if(flags.has(id))return
      flags.add(id);this.since.set(id,0);r.dirty=true;r.cue('slip',p);r.cue('swing',p)
      if(id==='tieLow'||id==='tieHigh'){
         if(!ties.every(o=>flags.has(o.id))){r.speak(id==='tieLow'?'One rope is off! The other one is up there, on the little gallery.':'One rope is off! The other one is down by the wall.',5);return}
         this.since.set('pendulum',0);this.shift.start()
         trail.show(scenes.tick,()=>r.speak('Tick. Tock! It goes again, after eighty years. And look, there is a door!',6))
         return
      }
      const left=stays.filter(o=>!flags.has(o.id)).length
      this.vane.tug=1
      if(left)r.speak(left===2?'One rope less! Two more hold the banana.':'One more rope, and the banana is free!',4.4)
      else trail.show(scenes.free,()=>r.speak(this.shift.night?'Now it turns with the wind! At night the wind blows out to sea.':'It is free! By day the wind lies along the roof. What does it do at night?',6.4))
   }
   cuts(){
      const list:Cut[]=[],{r}=this
      if(!r.journal.carries('sword'))return list
      if(r.journal.completed>=4)for(const o of [...ties,...stays])if(!this.has(o.id))list.push({id:o.id,at:at(o.x,o.n,o.y),far:o.id==='stayC'?3.3:2,tall:1.9,cut:()=>this.untie(o.id,at(o.x,o.n,o.y))})
      for(const o of r.book.places)if(o.kind==='punch'&&this.shift.on)list.push({id:o.id,at:o.at.clone().setY(o.at.y+1),far:1.7,tall:1.6,cut:()=>this.punch(o)})
      return list
   }
   // -------------------------------------------------------- the time clocks
   punch(o:Place){
      const {r,trail}=this,first=!this.has('shifted')
      if(!this.shift.punch(o))return
      if(first){
         r.journal.flags.add('shifted')
         trail.show(scenes.dusk,()=>r.speak('One blow, and it is night! These clocks start the next shift, all over the island.',6.4))
      }else trail.once(this.shift.night?'nightfall':'daybreak',this.shift.night?'Night shift! The Banana Patrol goes to sleep, and the baskets on the ropes start.':'Day shift! The fires are lit, and warm air comes out of the flues.',5.4)
   }
   marks(list:Mark[]){
      const {p}=this.r.hero
      if(p.y<upper+8||!this.shift.on)return
      this.cable.marks(list)
      if(this.shift.racing)return
      for(const o of this.r.book.places)if(o.kind==='punch'&&Math.abs(o.at.y-p.y)<9)list.push({id:o.id,at:o.at.clone().setY(o.at.y+1.25),hit:()=>this.punch(o),high:true,far:16})
   }
   // ------------------------------------------------------------ step by step
   step(dt:number){
      const {r,shift}=this,h=r.hero,{x,y,z}=h.p,n=-z
      for(const [k,v] of this.since)this.since.set(k,v+dt)
      shift.step(dt);this.vane.step(dt);this.cable.step(dt);this.breath.step(dt);this.hoist.step(dt)
      for(const [i,o] of this.blooms.entries()){
         const want=shift.dark&&(shift.since>1.9+i*.28)?1:0
         o.open=clamp(o.open+(want>o.open?dt/.8:want<o.open?-dt/.7:0));o.gone=o.open<.6
      }
      const slide=(d:Mover&{open:number},open:boolean)=>{const was=d.open;d.open=clamp(d.open+(open?dt/.7:-dt/.7));d.gone=d.open>.5;if(!was&&d.open)r.cue('gate',at((d.x0+d.x1)/2,(d.n0+d.n1)/2,d.y0+1))}
      const scene=r.trail.scene?.id
      slide(this.doors.clock,this.has('pendulum')&&scene!=='tick')
      // It never shuts on somebody who is in there.
      slide(this.doors.wagon,shift.dark||this.has('wagonChest')&&this.doors.wagon.open>.5||this.at==='roof'&&x>wagon.x0&&x<wagon.x1&&n>wagon.n0+.1&&n<wagon.n1&&y>wagon.y-.3)
      this.swing=clamp(this.swing+(this.has('pendulum')?dt/2.4:0))
      const was=Math.sin(this.beat);this.beat+=dt*Math.PI/1.25*this.swing
      if(this.swing>.4&&was*Math.sin(this.beat)<0&&Math.hypot(x-50,n+60)<24&&y>78)r.cue('tick',at(50,-60,86))
      const wide=this.has('whistle')&&!(scene==='whistle'&&r.trail.scene!.age<3)?1:0
      this.wings=clamp(this.wings+(wide-this.wings>0?dt/2.6:0))
      for(const e of r.enemies)if(e.def.shift)e.asleep=this.sleeps(e.def.shift)
      const {at:w}=this
      if(!this.has('roof')&&h.grounded&&(w==='roof'||w==='camp')){
         r.journal.flags.add('roof');r.dirty=true
         r.trail.once('roof','The roof of the great hall! And there are three ropes on that banana.',5.4)
      }
      // Nobody stands on a dome, on a pointed roof or on a chimney for long.
      if(h.grounded){
         const {ring}=r.floor.under(x,z,y)
         if(ring?.slick){
            const dx=x-ring.x,dn=n-ring.n,d=Math.hypot(dx,dn)||1
            h.stun=Math.max(h.stun,.2);h.guard=false;r.floor.move(h.p,(d>.05?dx/d:1)*4.6*dt,-(dn/d)*4.6*dt)
         }
         if(ring?.id==='car')r.trail.once('car','All aboard! Shoot at the round discs, and the arms go up. Or jump.',5.4)
      }
      if(w==='palms')r.trail.once('palms',shift.night?'Moonflowers! They open at night, and they are strong enough for us.':'Such big buds! They look as if they are waiting for something.',5)
   }
   lift(dt:number,orders:Orders){this.breath.lift(dt,Math.hypot(orders.east,orders.north)>.1)}
   // ------------------------------------------------------------------ hands
   pass(o:Place,distance:number,dy:number){
      const {trail}=this,near=distance<7&&Math.abs(dy)<2.4
      if(o.id==='light4'&&this.r.journal.completed>=4&&near&&!this.has('pendulum'))trail.once('stopped','Somebody has tied the pendulum down with two ropes. That is why it is always the same shift!',6)
      if(o.id==='balconyPunch'&&near&&!this.has('shifted')&&this.shift.on)trail.once('clockIn','A time clock! One blow starts the next shift. [shoot]!',5)
      if(o.id==='flap'&&near&&!this.has('draft'))trail.once('flap','This wheel opens the big flues. Then we could fly over to that chimney!',5)
      if(o.id==='tablet'&&near&&!this.has('tablet'))trail.once('hear','An Echo Tablet! The Gearwork March is on it, all ten notes.',4.8)
      if(o.id==='whistle'&&near&&this.has('tablet')&&!this.has('whistle'))trail.once('whistle','The whistle that says: you may go home now. It only knows one tune.',5)
   }
   prompt(o:Place){
      if(o.kind==='punch')return this.shift.on&&!this.shift.racing?'Start the next shift':''
      if(o.kind==='flap'&&!this.has('draft'))return 'Open the flues'
      if(o.kind==='tablet')return this.has('tablet')?'Play song':'Echo Tablet'
      if(o.kind==='songGate'&&!this.has('whistle'))return this.has('tablet')?'Play the march':''
      return ''
   }
   interact(o:Place){
      if(!this.prompt(o))return
      const {r,trail}=this
      if(o.kind==='punch')this.punch(o)
      if(o.kind==='flap'){
         r.journal.flags.add('draft');this.since.set('draft',0);r.dirty=true;r.cue('grind',o.at);r.cue('zoomRev',o.at)
         trail.show(scenes.draft,()=>r.speak(this.shift.night?'The flues are open! But at night there is no fire. We need the day shift.':'The flues are open! From one to the next, and up to the gallery on that chimney.',6.4))
      }
      if(o.kind==='tablet'){if(!this.has('tablet')){trail.unlock(o);r.cue('silverNote',o.at,74)}r.teaching=true}
      if(o.kind==='songGate')r.teaching=true
   }
   // Somebody has played the march, all of it.
   get inTune(){return this.at==='whistle'&&this.has('tablet')&&!this.has('whistle')}
   blow(){
      const {r,trail}=this,p=r.book.get('whistle').at
      r.journal.flags.add('whistle');this.since.set('whistle',0);r.dirty=true
      r.cue('zoomGo',p);r.cue('ignite',p);r.cue('explode',p)
      trail.show(scenes.whistle,()=>r.speak('Everybody may go home now! And there is a way down for us, right through the roof.',6.6))
   }
   // ------------------------------------------------------------- the way on
   get at():Spot{
      const {p,grounded}=this.r.hero,{x,y}=p,n=-p.z
      if(inTower(x,n,y))return y>tower.floor-1.3?y>84&&n<-74?'loft':'chamber':'below'
      if(y<44){return indoors(x,n,y)?y<floorY-2?'below':'hall':'below'}
      if(inside(x,n,{...whistleDeck,r:whistleDeck.r1},.4)&&y>whistleDeck.y-1)return 'whistle'
      if(inside(x,n,{...starDeck,r:starDeck.r1},.3)&&y>starDeck.y-1)return 'star'
      if(y>79&&n<-36&&n>-46&&x>42&&x<62)return 'balcony'
      if(inside(x,n,tank,.3)&&y>tank.y-1)return 'tank'
      const on=this.cable.here();if(on)return on.line?'east':'west'
      if(this.vane.here()!==undefined||inside(x,n,hub,.3)&&y>hub.y-.6)return 'mast'
      if(inside(x,n,dovecote)&&y>dovecote.y-.5&&y<dovecote.wall)return 'dove'
      if(inside(x,n,palms)&&y>palms.y-.4&&y<palms.wall+4)return 'palms'
      if(indoors(x,n,y))return 'hall'
      if(x>camp.x0&&x<camp.x1&&Math.abs(n)<camp.n&&y>camp.y-.5)return 'camp'
      if(!grounded&&(inYardAir(x,n)||y>roofY(n)+7))return 'air'
      return y>43?'roof':'below'
   }
   // The time clock that is closest, for whoever needs the other shift.
   private clock(hint:string):Aim{
      const {p}=this.r.hero
      let best=this.r.book.get('campPunch'),d=Infinity
      for(const id of ['campPunch','hubPunch','balconyPunch','tankPunch']){const o=this.r.book.get(id),e=Math.hypot(o.at.x-p.x,o.at.z-p.z)+(o.at.y>p.y+2.6?60:0);if(e<d){d=e;best=o}}
      return {at:best.at.clone().setY(best.at.y+.8),hint}
   }
   objective():Aim{
      const {r,shift}=this,w=this.at,{p}=r.hero,own=(id:string)=>this.has(id),x=p.x,n=-p.z
      const aim=(id:string,hint:string):Aim=>({at:r.book.get(id).at,hint}),to=(x_:number,n_:number,y_:number,hint:string):Aim=>({at:at(x_,n_,y_),hint})
      const flue=(id:string,hint:string)=>{const o=flues.find(f=>f.id===id)!;return to(o.x,o.n,o.y+1.2,hint)}
      if(r.journal.completed>=5)return aim('light5','The Shipping Hall opens soon')
      if(own('whistle')){
         if(w==='hall')return aim('light5','Light the lantern by the big gate')
         if(w==='below')return p.y<20&&indoors(x,n,p.y)?r.trail.deep.objective():aim('light5','Light the lantern by the big gate')
         return to((skylight.x0+skylight.x1)/2,0,roofY(0),'Down through the open roof')
      }
      if(!own('pendulum')){
         if(w!=='chamber'&&w!=='loft')return r.trail.tower.objective(true)
         if(!own('tieLow')&&w==='chamber')return to(ties[0].x,ties[0].n,ties[0].y,'Cut the rope of the pendulum')
         return own('tieHigh')?to(ties[0].x,ties[0].n,ties[0].y,'Cut the rope of the pendulum'):to(ties[1].x,ties[1].n,ties[1].y,'Up the old wheels to the other rope')
      }
      if(w==='chamber'||w==='loft')return to(58.5,-44,chamber.y,'Out of the door onto the balcony')
      if(!own('shifted'))return aim('balconyPunch','Strike the time clock')
      if(w==='below'||w==='hall'){
         if(inTower(x,n,p.y))return r.trail.tower.objective(true)
         return own('roof')?to((winch.x0+winch.x1)/2,(winch.n0+winch.n1)/2,upper,'Up to the roof with the big basket'):r.trail.tower.objective(true)
      }
      const free=stays.filter(o=>!own(o.id)).map(o=>o.id as string)
      if(free.length){
         if(w==='balcony')return to(balcony.x-6,6,boards.y,'Glide down to the roof')
         if(w==='dove'&&!own('stayB'))return to(stays[1].x,stays[1].n,stays[1].y,'Cut the rope of the banana')
         if(w==='palms'&&!own('stayC')){
            if(!shift.night)return this.clock('Strike a time clock, and it is night')
            const next=moonflowers.find(o=>o.y>p.y+.3);return next&&p.y<moonflowers[2].y-.2?to(next.x,next.n,next.y,'Up the moonflowers'):to(stays[2].x,stays[2].n,stays[2].y,'Cut the rope of the banana')
         }
         const list=[['stayA',()=>to(stays[0].x,stays[0].n,stays[0].y,'Cut the rope of the banana'),1],['stayB',()=>flue('doveFlue','Up to the pigeons with the warm air'),shift.night?0:1],['stayC',()=>to(palms.x,palms.n+palms.r,palms.y,'Into the house of glass'),shift.night?1:0]] as const
         const good=list.filter(([id,,ok])=>free.includes(id)&&ok).map(([id,f])=>({o:stays.find(s=>s.id===id)!,f})).sort((a,b)=>Math.hypot(a.o.x-x,a.o.n-n)-Math.hypot(b.o.x-x,b.o.n-n))[0]
         return good?good.f():this.clock(shift.night?'Strike a time clock, and it is day':'Strike a time clock, and it is night')
      }
      if(!own('draft')||w==='tank'&&shift.night){
         if(w==='tank')return own('draft')?aim('tankPunch','Strike a time clock, and it is day'):aim('flap','Open the big flues')
         if(w==='mast'){
            if(!shift.night)return aim('hubPunch','Strike a time clock, and it is night')
            const q=this.vane.at(tip);return to(q.x,q.n,backAt(tip),'Out along the banana, and into a basket')
         }
         if(w==='west'){
            // Over to the other line, where the two run side by side.
            const c=this.cable.cars.filter(o=>o.line===1&&Math.hypot(o.x-x,o.n-n)<7).sort((a,b)=>Math.hypot(a.x-x,a.n-n)-Math.hypot(b.x-x,b.n-n))[0]
            return c?to(c.x,c.n,c.y,'Jump over to the other line'):to(east.knots[0][0],east.knots[0][1],east.knots[0][2],'Ride along, and mind the arms')
         }
         if(w==='east')return to(tank.x,tank.n,tank.y,Math.hypot(tank.x-x,tank.n-n)<11?'Jump over to the water tank':'Ride along to the water tank')
         return shift.night?this.clock('Strike a time clock, and it is day'):flue('mastFlue','Up to the banana with the warm air')
      }
      if(w==='whistle')return own('tablet')?aim('whistle','Play the march for the whistle'):aim('tablet','Learn the Gearwork March')
      if(shift.night)return this.clock('Strike a time clock, and it is day')
      const next=p.y>74||w==='air'&&p.y>70?n<-14?p.y>80&&n<-29?undefined:flues[5]:flues[4]:flues[3]
      return next?to(next.x,next.n,Math.min(next.top-6,Math.max(next.y+2,p.y)),p.y>62?'On to the next flue':'Up with the warm air'):to(whistleDeck.x,whistleDeck.n,whistleDeck.y,'Over to the gallery on the chimney')
   }
}
void tip
