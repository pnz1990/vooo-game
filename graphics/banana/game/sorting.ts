import {V,clamp} from '../../src/math'
import {key,type Scene} from '../../src/camera/scenes'
import type {Cut} from '../../src/gameplay/blade'
import {deepIn,floorY,indoors,landingY,pit} from '../stage/plan'
import {arm,crown,dome,drip,eastLoft,gangway,inTower,ledgeA,northDeck,office,parcels,reception,ring,shelf,south,span,spine,stamps,steps,street,tower,upDoor,upY,westDeck,westLoft,type Label} from '../stage/tower'
import {Parcels} from './parcels'
import {Stamps} from './stamps'
import {Trays} from './trays'
import {Tubes} from './tubes'
import type {Mover} from './floor'
import type {Place} from './places'
import type {Aim,Run} from './run'
import type {Trail} from './trail'

// The fourth section: the sorting tower. In here Vooo is a parcel, and his
// label opens doors. A banana takes him west, a star east, a leaf south. He
// opens three valves, and then the chain of trays runs again, all the way up
// to the clock.
const at=(x:number,n:number,y:number)=>new V(x,y,-n)
export const scenes:Record<string,Omit<Scene,'age'>>={
   shaft:{id:'shaft',span:9.6,glide:true,keys:[key(0,at(50.9,-47.3,44.1),at(49.4,-62,44.6),62,true),key(2.4,at(52.6,-50.4,43.8),at(47,-66,51),68),key(5,at(57,-51.4,45),at(46,-65,62),68),key(7.2,at(56,-53,44.6),at(44.4,-56,45),58),key(9.6,at(50.4,-54.4,43.6),at(43,-49.7,42.2),50)]},
   airA:{id:'airA',span:4.2,glide:true,keys:[key(0,at(61.4,-62.6,50),at(63.6,-58.4,49.4),54,true),key(4.2,at(60.8,-61.4,49.7),at(63.2,-58.2,48.8),48)]},
   airB:{id:'airB',span:4.4,glide:true,keys:[key(0,at(52,-72.6,54.6),at(50,-77,53.6),56,true),key(4.4,at(51.6,-73.2,54.2),at(47,-77.4,55),52)]},
   // Three shots, for there is no way for the lens past the big wheel: over it, under it, and up with the trays.
   spine:{id:'spine',span:11,glide:true,keys:[key(0,at(60.0,-68.2,57.9),at(50,-62,49),62,true),key(3.4,at(58.9,-67.2,56.8),at(50,-62,47),62),
      key(3.42,at(59.2,-56.2,42.8),at(50,-62,45),62,true),key(6.4,at(59.4,-55.4,45.0),at(50,-62,47.4),62),
      key(6.42,at(59.8,-54.6,55.6),at(50,-62,58.6),62,true),key(11,at(60,-52.8,68.4),at(50.4,-62,72.4),58)]},
   clock:{id:'clock',span:7,glide:true,keys:[key(0,at(60.4,-64,82.4),at(50,-46,88),60,true),key(3.4,at(56,-68,83.6),at(50,-46,87.6),56),key(7,at(52,-69.6,83),at(50,-46,87),50)]}
}
export type Where='hall'|'deep'|'lift'|'landing'|'bridge'|'reception'|'west'|'gifts'|'ledge'|'east'|'ring'|'south'|'westDeck'|'northDeck'|'arrival'|'street'|'end'|'trays'|'crown'|'high'|'shelf'|'chamber'|'letters'|'office'|'gangway'
const within=(o:{x0:number;x1:number;n0:number;n1:number},x:number,n:number,pad=.3)=>x>o.x0-pad&&x<o.x1+pad&&n>o.n0-pad&&n<o.n1+pad
// A door in two leaves that opens for whoever comes, and shuts behind him.
export interface Leaf extends Mover{open:number;n:number}
export class Sorting{
   // What is written on him.
   label:Label=0
   labelled=9
   readonly stamps:Stamps
   readonly tubes:Tubes
   readonly parcels:Parcels
   readonly trays:Trays
   readonly doors:Leaf[]
   readonly since=new Map<string,number>()
   // How far the ring has turned.
   turned=0
   private soft=false
   constructor(readonly r:Run,readonly trail:Trail){
      this.stamps=new Stamps(r,(m,p)=>this.stamped(m,p),()=>this.label)
      this.tubes=new Tubes(r,()=>this.label)
      this.parcels=new Parcels(r,id=>this.unwrapped(id))
      this.trays=new Trays(r)
      r.floor.rings.push(ring)
      this.doors=[-30.9,-45.2].map(n=>({look:'none',x0:upDoor.x0,x1:upDoor.x1,n0:n-.12,n1:n+.12,y0:upY,y1:upDoor.y1,open:0,n}))
      r.floor.movers.push(...this.doors)
   }
   has(id:string){return this.r.journal.flags.has(id)}
   age(id:string){return this.since.get(id)??(this.has(id)?99:-1)}
   get valves(){return Number(this.has('airA'))+Number(this.has('airB'))+Number(this.has('airC'))}
   reset(){this.label=0;this.labelled=9;this.stamps.reset();this.tubes.reset();this.parcels.reset();this.trays.reset();this.since.clear();for(const d of this.doors){d.open=0;d.gone=false}}
   cuts(){const list:Cut[]=[];if(this.r.journal.carries('sword'))this.parcels.cuts(list);return list}
   // Somebody has put a stamp on him.
   stamped(mark:Label,p:V){
      const {r,trail}=this,h=r.hero,news=mark!==this.label
      if(trail.busy)return
      this.label=mark;this.labelled=0;trail.flat=0
      h.stun=Math.max(h.stun,.36);h.guard=false;h.v.set(0,Math.min(0,h.v.y),0)
      r.cue(news?'itemGet':'thud',p)
      if(news)trail.once('stamp'+mark,mark===1?'A banana! Now we are a parcel, and parcels may ride in the tubes.':mark===2?'A star! Where do the parcels with a star go?':'A leaf! It hopped on us, and now we belong to it. Which flap knows leaves?',5.4)
   }
   private unwrapped(id:string){
      const {r,trail}=this
      if(id==='gift1')trail.once('unwrap','It folds out, and now it is a floor! Who sends somebody a floor?',4.6)
      const guest=r.patrol.find(e=>e.def.when===id)
      if(guest){guest.wake();trail.once('guest','Somebody was in there! And he has been waiting for a while.',4)}
   }
   step(dt:number):boolean{
      const {r}=this,h=r.hero,{x,y,z}=h.p,n=-z
      for(const [k,v] of this.since)this.since.set(k,v+dt)
      this.labelled+=dt;this.turned+=ring.spin*dt
      for(const d of this.doors){
         const off=Math.abs(n-d.n),near=Math.abs(x-50)<6&&Math.abs(y-upY)<3&&(this.has('liftUp')||n<-36)&&off<(d.open>.5?7.4:5.6)
         const was=d.open
         d.open=clamp(d.open+(near?dt/.55:-dt/.55));d.gone=d.open>.5
         if(!was&&d.open)r.cue('gate',at(50,d.n,upY+1))
      }
      this.stamps.step(dt);this.parcels.step(dt);this.trays.step(dt)
      if(!inTower(x,n,y))return false
      if(!this.has('shaft')&&n<-47&&h.grounded&&!r.trail.busy){
         r.journal.flags.add('shaft');r.dirty=true
         r.trail.show(scenes.shaft,()=>r.speak('The Sorting Tower! Every parcel gets a label here, and the label says where it may go.',6.4))
      }
      // A dome of brass bars is round. Nobody stands on it for long, and nobody
      // leaps from it.
      if(h.grounded&&Math.abs(y-dome)<.12)for(const o of [south,westDeck,northDeck])if(within(o,x,n)){
         h.stun=Math.max(h.stun,.2);h.guard=false
         if(o===westDeck)h.p.z-=Math.sign(n-(o.n0+o.n1)/2||1)*4.4*dt;else h.p.x+=Math.sign(x-(o.x0+o.x1)/2||1)*4.4*dt
      }
      const deep=y<tower.foot+.4
      if(deep&&h.grounded&&!this.soft)r.trail.once('letters','A whole mountain of letters, and nobody ever got them. At least it is soft.',4.8)
      this.soft=deep&&h.grounded
      if(deep&&this.label&&Math.hypot(x-drip.x,n-drip.n)<drip.r&&!r.trail.busy){
         this.label=0;this.labelled=0;r.cue('splash',h.p);r.speak('The water washes our label off. Now nobody knows where we belong.',4.4)
      }
      if(y>tower.floor-.4&&h.grounded&&!this.has('clock')&&!r.trail.busy){
         r.journal.flags.add('clock');r.dirty=true
         r.trail.show(scenes.clock,()=>r.speak('The big clock! It stands still. It tells the whole island when the day is over.',6))
      }
      return this.tubes.step(dt)
   }
   private valve(o:Place){
      const {r,trail}=this
      trail.unlock(o);this.since.set(o.id,0);r.cue('gate',o.at);r.cue('zoomRev',o.at)
      if(o.id==='airA')trail.show(scenes.airA,()=>r.speak('Air! One lamp is on, and the star stamp is awake. Stand below it.',5.4))
      if(o.id==='airB')trail.show(scenes.airB,()=>r.speak('The second lamp! And now the tubes with the leaf breathe again.',5.2))
      if(o.id==='airC'){
         r.journal.flags.add('spineOn');this.since.set('spineOn',0);r.cue('grind',o.at)
         trail.show(scenes.spine,()=>r.speak('All three valves! The trays are running, from the letters right up to the clock.',6.4))
      }
   }
   pass(o:Place,distance:number,dy:number){
      const {trail}=this,close=distance<6&&Math.abs(dy)<2.4
      if(o.id==='westLight'&&distance<9&&Math.abs(dy)<2&&!this.has('gift1'))trail.once('gift','A present on a rope! The thorn would like that ribbon. [shoot]!',5)
      if(o.id==='airA'&&close&&!this.has('airA'))trail.once('airA','A valve! It lets the air into the tubes. There must be three of them.',4.8)
      if(o.id==='ringLight'&&close&&!this.has('airB'))trail.once('ringLight','Stamps with feet! They only want us to have a label. We could let them.',5.2)
      if(o.id==='streetLight'&&close&&!this.has('spineOn'))trail.once('street','A whole street of stamps! Each gate wants another label. Get the right one last.',5.6)
   }
   prompt(o:Place){return o.kind==='air'&&!this.has(o.id)?'Open the valve':''}
   interact(o:Place){if(o.kind==='air'&&!this.has(o.id))this.valve(o)}
   where():Where{
      const {x,y,z}=this.r.hero.p,n=-z
      if(!inTower(x,n,y)){
         if(within(span,x,n,.6)&&y>upY-2&&n<-29.2)return 'bridge'
         if(x>pit.x0&&x<pit.x1&&n>pit.n0-1.2&&n<pit.n1+.1&&Math.abs(y-this.r.trail.mill.lift.y1)<1.5)return 'lift'
         if(deepIn(x,n,y)||y<floorY-1&&indoors(x,n,y))return 'deep'
         return y>landingY-1&&x>21.6&&x<pit.x1&&n<-21?'landing':'hall'
      }
      if(y>tower.floor-1.2||within({x0:steps.x-1.4,x1:steps.x+1.4,n0:steps.n0,n1:steps.n1},x,n)&&y>shelf.y+.6)return 'chamber'
      if(within(shelf,x,n)&&y>shelf.y-.8)return 'shelf'
      const tray=Math.abs(n-spine.n)<1.6&&Math.abs(x-spine.x)<3.9
      if(within(crown,x,n)&&y>crown.y-.8&&y<crown.y+3&&!tray)return 'crown'
      if(tray&&(this.has('spineOn')||y>crown.y-6))return 'trays'
      if(y>68)return 'high'
      if(y>street.y-1.2){
         if(n<-71.2)return x<street.x0+.2?'arrival':x<street.x1?'street':'end'
         return 'end'
      }
      if(y>ring.y-.9){
         if(within(south,x,n,.05))return 'south'
         if(within(westDeck,x,n,.05))return 'westDeck'
         if(within(northDeck,x,n,.05))return 'northDeck'
         return within(eastLoft,x,n,.1)?'east':'ring'
      }
      if(within(ledgeA,x,n)&&y>ledgeA.y-.9)return 'ledge'
      if(within(westLoft,x,n)&&y>westLoft.y-.9)return 'west'
      if(y>45&&n<-60)return 'gifts'
      if(y>upY-1)return within(reception,x,n)?'reception':within(gangway,x,n)?'gangway':'letters'
      return within(office,x,n,0)&&y<office.top?'office':'letters'
   }
   // The next present in a row that is still shut, or where the last one leads.
   private presents(ids:string[],end:Aim):Aim{
      const {x,z}=this.r.hero.p
      for(const id of ids){
         const o=parcels.find(p=>p.id===id)!,g=this.parcels.list.find(p=>p.o.id===id)!
         if(!this.has(id))return {at:at(g.x,g.n,g.y+1.2),hint:'Cut the ribbon of the present'}
         void o
      }
      const next=ids.map(id=>this.parcels.list.find(p=>p.o.id===id)!)
      // Over those that are open already.
      let near=0,best=Infinity
      next.forEach((g,i)=>{const d=Math.hypot(g.x-x,g.n+z);if(d<best){best=d;near=i}})
      const on=best<3.9,to=next[on?near+1:near]
      return to?{at:at(to.x,to.n,to.y),hint:'On to the next present'}:end
   }
   // `up` for somebody who only wants to get back to the clock.
   objective(up=false):Aim{
      const {r,trail}=this,w=this.where(),{label}=this,own=(id:string)=>this.has(id)
      const aim=(id:string,hint:string):Aim=>({at:r.book.get(id).at,hint}),to=(x:number,n:number,y:number,hint:string):Aim=>({at:at(x,n,y),hint})
      const stamp=(id:string,hint:string):Aim=>{const o=stamps.find(s=>s.id===id)!;return to(o.x,o.n,o.y,hint)}
      if(r.journal.completed>=4&&!up)return aim('light4','The rooftops open soon')
      if(w==='deep')return trail.deep.objective()
      if(w==='hall')return trail.mill.toBoard()
      if(w==='landing')return trail.mill.board.pull<0?to(50,-25,landingY,'Up with the freight lift'):trail.mill.fourth()
      if(w==='lift')return r.hero.p.y>upY-1.4?to(50,-34,upY,'Out through the door'):trail.mill.board.pull<0?to(50,-25,trail.mill.lift.y1,'Up with the freight lift'):trail.mill.fourth()
      if(w==='bridge')return to(50,-49,upY,'Over the bridge into the tower')
      if(w==='chamber')return aim('light4','Light the lantern')
      if(w==='shelf')return to(steps.x,steps.n1+1,tower.floor,'Up the stairs to the clock')
      if(own('spineOn')){
         if(w==='crown'||w==='high')return this.presents(['gift4','gift5','gift6'],to(59,-71.6,shelf.y,'Over to the stairs'))
         if(w==='trays')return to(52.4,crown.n0+.6,crown.y,'Get off at the top')
         if(w==='end')return to(arm.x0+.4,-62,arm.y,'Hop on a tray')
         if(w==='reception'||w==='gangway')return to(52.4,gangway.n0+.4,upY,'Hop on a tray')
         if(w==='letters'||w==='office')return to(52.4,-62,tower.foot+2.4,'Hop on a tray')
         return to(52.4,-55,upY,'Down to the trays')
      }
      if(w==='letters'||w==='office'||w==='gangway')return to(42,-50.4,tower.foot,'Into the tube with the arrow up')
      if(w==='arrival'||w==='street'){
         const x=r.hero.p.x,i=street.gates.findIndex(g=>x<g)
         return to(street.gates[Math.max(0,i)]+.8,street.mid,street.y,'Through the gate with the '+['banana','star','leaf'][Math.max(0,i)])
      }
      if(w==='end')return aim('airC','Open the third valve')
      if(own('airB')){
         if(w==='south')return label===3?to(50,-76.2,south.y,'Into the tube with the leaf'):to(50,-70,ring.y,'Get a leaf on the east side')
         if(w==='reception'&&label===3)return to(60.4,-49.6,upY,'Into the big tube')
      }
      if(own('airA')){
         if(w==='south')return aim('airB','Open the second valve')
         if(w==='east'||w==='ring'){
            if(label!==3)return w==='east'?{at:this.leafy(),hint:'Let a walking stamp give you a leaf'}:to(eastLoft.x0+.8,-62,eastLoft.y,'Back to the walking stamps')
            return to(50,south.n1-.4,ring.y,'Round to the flap with the leaf')
         }
         if(w==='westDeck'||w==='northDeck')return to(eastLoft.x0+.8,-62,eastLoft.y,'Back onto the ring')
         if(w==='ledge')return label===2?to(50,-50.6,upY,'Back down to the reception'):stamp('stampStar','Get a star under the stamp')
         if(w==='reception')return label===2?to(60.4,-49.6,upY,'Into the big tube'):label===1?to(60.4,-49.6,upY,'Into the big tube, and get a star'):stamp('stampBanana','Get a label under the stamp')
      }
      if(w==='reception')return label===1?to(60.4,-49.6,upY,'Into the big tube'):stamp('stampBanana','Get a label under the stamp')
      if(w==='ledge')return own('airA')?stamp('stampStar','Get a star under the stamp'):aim('airA','Open the first valve')
      if(w==='west'||w==='gifts')return this.presents(['gift1','gift2','gift3'],to(61.4,-65.4,ledgeA.y,'Over to the ledge with the valve'))
      return to(50,-50.6,upY,'Back down to the reception')
   }
   // The nearest of those that give away leaves.
   private leafy(){
      const {p}=this.r.hero
      let best=this.r.stampers[0].p,d=Infinity
      for(const e of this.r.stampers)if(e.mark===3&&e.p.distanceTo(p)<d){d=e.p.distanceTo(p);best=e.p}
      return best.clone().setY(best.y+.4)
   }
}
