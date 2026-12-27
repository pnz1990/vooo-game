import {V,clamp} from '../../src/math'
import {key,type Scene} from '../../src/camera/scenes'
import type {Cut} from '../../src/gameplay/blade'
import {anchors,arch,at,cave,cellarY,chamber,cradle,eastEnd,far,floorY,gantryY,isle,knot,landingY,ledge,lobby,northBank,pit,plates,rafts,shore,side,sluice,southEnd,tide,tunnel,westEnd} from '../stage/plan'
import {Cradle} from './cradle'
import {Roots,bulbs} from './roots'
import {Swings} from './swings'
import {Tide,tetherAt} from './tide'
import type {Place} from './places'
import type {Aim,Run} from './run'
import type {Mark,Trail} from './trail'

// The third section. Under the hall lies a lake of syrup, and the roots of the
// jungle next door have grown into it. They hold a thorn, and they hold the
// machine's fourth wheel. With the first one he gets to the other.
export const scenes:Record<string,Omit<Scene,'age'>>={
   loosen:{id:'loosen',span:3.6,glide:true,keys:[key(0,at(66.6,-22.6,3.6),at(70.5,-18.5,1.6),50),key(3.6,at(67.4,-21.4,2.6),at(70.5,-18.5,1.7),44)]},
   reveal:{id:'reveal',span:9.4,glide:true,keys:[key(0,at(50,-6.4,2.6),at(52,8,2.6),56,true),key(2.4,at(51.4,.4,4.6),at(62,14,2.4),58),key(5.4,at(60,3.4,4.8),at(84,6,5.2),56),key(9.4,at(68.4,2.6,5.2),at(84,5.3,5.4),46)]},
   drain:{id:'drain',span:7.6,glide:true,keys:[key(0,at(27.8,-3.6,5),at(22.4,6.2,1),56,true),key(2.2,at(29.4,-2.4,5.4),at(24,7,-1),56),key(4.6,at(44,-2,7.4),at(58,12,-4),60),key(7.6,at(50,-1,6.4),at(64,8,-6),58)]},
   rise:{id:'rise',span:5.6,glide:true,keys:[key(0,at(29.4,-2.4,5.4),at(23,6.2,1),54,true),key(1.6,at(36,-2.6,5),at(43,5,-3),56),key(5.6,at(38.4,-3.4,4.6),at(46,6,-.4),54)]},
   severed:{id:'severed',span:3,glide:true,keys:[key(0,at(73.6,1.2,7),at(84,5.3,5.8),46,true),key(3,at(74.4,1.8,6.4),at(84,5.3,5.2),44)]},
   bloom:{id:'bloom',span:8.2,glide:true,keys:[key(0,at(72.4,-.4,6.2),at(84,5.3,6),48,true),key(3.4,at(75.4,.8,4.6),at(84,5.3,4),48),key(8.2,at(78.6,1.6,2.8),at(84,5.3,2.2),46)]},
   bridge:{id:'bridge',span:2.8,glide:true,keys:[key(0,at(90,-15.4,3.4),at(82,-16,2.2),54,true),key(2.8,at(88.8,-15.6,3),at(79,-16,1.2),52)]}
}
const near=(v:number,a:number,b:number)=>clamp(v,a,b)
type Where='lobby'|'chamber'|'tunnel'|'bank'|'bed'|'isle'|'north'|'ledge'|'mid'|'alley'|'west'|'east'|'south'|'far'|'lake'
export class Deep{
   readonly tide:Tide
   readonly cradle:Cradle
   readonly swings:Swings
   readonly roots:Roots
   // How long ago the briars were cut and the bridge fell, for whoever draws
   // them.
   readonly since=new Map<string,number>()
   constructor(readonly r:Run,readonly trail:Trail){
      this.tide=new Tide(r);this.cradle=new Cradle(r);this.swings=new Swings(r);this.roots=new Roots(r)
   }
   has(id:string){return this.r.journal.flags.has(id)}
   get armed(){return this.r.journal.carries('sword')}
   // How long ago a deed was done. Everything from before is long done.
   age(id:string){return this.since.get(id)??(this.has(id)?99:-1)}
   private mark(id:string){this.r.journal.flags.add(id);this.r.dirty=true;this.since.set(id,0)}
   reset(){this.tide.reset();this.cradle.reset();this.swings.reset();this.roots.reset();this.since.clear()}
   marks(list:Mark[]){
      const {r,roots}=this
      if(this.has('rootsOpen')||this.where()!=='chamber')return
      for(let i=0;i<3;i++)list.push({id:'bulb'+i,at:roots.bulb(i,this.spots[i]),bell:r.book.get('bulb'+i),high:true,live:i===1,hit:()=>roots.hit(i)})
   }
   private spots=[new V(),new V(),new V()]
   // Everything a thorn goes through.
   cuts():Cut[]{
      const {r,tide:lake,swings}=this,{x,z}=r.hero.p,n=-z,list:Cut[]=[]
      if(!this.armed)return list
      const one=(id:string,p:V,cut:()=>void,more:Partial<Cut>={})=>list.push({id,at:p,cut,...more})
      if(!this.has('doorCut'))one('doorCut',at(60.9,near(n,side.n0,side.n1),1.8),()=>{this.mark('doorCut');r.cue('briar',r.hero.p);r.trail.once('through','Briars always let a thorn through. That gate back there, too!',4.8)})
      if(!this.has('cageCut'))one('cageCut',at(near(x,64.2,66.6),near(n,-14.1,-11.5),1.6),()=>{this.mark('cageCut');r.cue('briar',r.hero.p)})
      if(!this.has('gateCut'))one('gateCut',at(near(x,47.4,52.6),lobby.n1+.5,1.8),()=>this.reveal())
      if(lake.up)one('rope',at(sluice.rope.x,sluice.rope.n,2),()=>this.chop())
      if(lake.low)for(const o of rafts)if(!this.has(o.id))one(o.id,tetherAt(o.id),()=>{this.mark(o.id);r.cue('briar',r.hero.p);const left=rafts.filter(q=>!this.has(q.id)).length;r.speak(left===2?'Loose! When the syrup rises, it will swim.':left?'Another one that will swim!':'All three are loose!',3.6)},{far:2.3})
      if(!this.has('basket')&&this.cradle.aboard_)one('basket',at((cradle.x0+cradle.x1)/2,cradle.n1-.2,cradle.low+1.2),()=>this.launch(),{far:3})
      if(!this.has('swingA'))one('swingA',at(68.9,22.1,gantryY+1),()=>{swings.let_go('swingA');this.since.set('swingA',0);r.speak('Down it comes, and how it swings! Jump when it is close.',4)})
      const [a]=swings.plates
      if(!this.has('swingB')&&this.has('swingA'))one('swingB',at(a.x-.9,a.n-.9,a.y1+1),()=>{swings.let_go('swingB');this.since.set('swingB',0)})
      anchors.forEach((o,i)=>{if(!this.has(o.id))one(o.id,at(o.x,o.n,gantryY+.9),()=>this.roots.strike(i),{far:2.4})})
      if(!this.has('tunnel')&&x>chamber.x1)one('tunnel',at(chamber.x1+1.1,near(n,tunnel.n0+.4,tunnel.n1-.4),1.8),()=>this.drop())
      return list
   }
   private reveal(){
      const {r,trail}=this
      this.mark('gateCut');r.cue('briar',r.hero.p)
      trail.show(scenes.reveal,()=>r.speak('A whole lake of banana syrup! And the roots over there hold the fourth wheel.',6))
   }
   private chop(){
      const {r,trail,tide:lake}=this
      lake.chop();this.since.set('rope',0)
      if(!this.has('risen')){this.mark('risen');trail.show(scenes.rise,()=>r.speak(rafts.some(o=>this.has(o.id))?'It rises again, and the rafts come along!':'It rises again. The rafts down there are still tied to the ground.',5))}
   }
   private launch(){
      const {r}=this
      this.cradle.let_go();this.since.set('basket',0)
      r.speak('Hold tight!',2)
   }
   private drop(){
      const {r,trail}=this
      this.mark('tunnel');r.cue('briar',r.hero.p);r.cue('grind',at(83,-16,4))
      trail.show(scenes.bridge,()=>r.speak('A bridge! Now this is the short way back.',4))
   }
   // The chamber lets go of its thorn.
   loosen(){this.since.set('rootsOpen',0);this.r.cue('zoomRev',at(70.5,-18.5,2));this.trail.show(scenes.loosen,()=>this.r.speak('The roots let go of something. Is that a thorn, or a sword?',5))}
   // One of the thick roots is through.
   severed(){
      const {r,trail,roots}=this
      r.cue('zoomRev',at(knot.x,knot.n,knot.y))
      if(roots.left){trail.show(scenes.severed,()=>r.speak(roots.left===2?'The knot is a little looser. Two more roots hold it.':'Only one more root!',4.4));return}
      trail.show(scenes.bloom,()=>r.speak('They never wanted to do any harm. The machine was hurting them, so they held on to it.',7.4))
   }
   step(dt:number){
      for(const [k,v] of this.since)this.since.set(k,v+dt)
      const {swings,tide:lake}=this
      lake.step(dt);this.cradle.step(dt);swings.step(dt,lake.low);this.roots.step(dt)
   }
   pass(o:Place,distance:number,dy:number){
      const {trail}=this,close=distance<6&&Math.abs(dy)<2.4
      if(o.id==='bulb0'&&distance<16&&!this.has('rootsOpen'))trail.once('chamber','Something shines in those roots. And up there are three bulbs. [shoot]!',5.4)
      if(o.id==='cageChest'&&this.keeps(o)&&distance<3.4&&Math.abs(dy)<2)trail.once('cage',this.armed?'Briars round a chest! [shoot] right in front of them.':'A chest, and briars all round it. We need something sharp for that.',4.6)
      if(o.id==='winch'&&close&&this.armed)trail.once('winch',this.tide.up?'This rope holds the gate. As long as it hangs, the lake stays empty.':'A winch for the big gate. What happens if we wind it up?',4.8)
   }
   // Nobody reaches through briars.
   keeps(o:{id:string}){return o.id==='cageChest'&&!this.has('cageCut')}
   prompt(o:Place){
      if(o.kind==='thorn'&&this.has('rootsOpen')&&!this.has('sword'))return 'Pull out the thorn'
      if(o.kind==='winch'&&!this.tide.up&&this.tide.gate===0)return 'Wind up the gate'
      if(o.id==='wheelF'&&!this.has('wheelF')&&this.roots.bloom>.94)return 'Take the fourth wheel'
      return ''
   }
   interact(o:Place){
      const {r,trail}=this
      if(o.kind==='thorn'&&this.has('rootsOpen')&&!this.has('sword')){
         trail.unlock(o);trail.prize=o;trail.revealAge=0;this.since.set('sword',0);r.cue('chestOpen',o.at)
         r.speak('A Thorn Sword, grown from the briars themselves! [shoot] when something is close, and it cuts.',8)
      }
      if(o.kind==='winch'&&!this.tide.up&&this.tide.gate===0){
         this.tide.wind()
         if(!this.has('drained')){this.mark('drained');trail.show(scenes.drain,()=>r.speak('The lake runs out! Look, there are paths on the ground. And three rafts, tied down.',6))}
      }
      if(o.id==='wheelF'&&!this.has('wheelF')&&this.roots.bloom>.94){
         trail.unlock(o);trail.prize=o;trail.revealAge=0;r.cue('chestOpen',o.at)
         r.speak('The fourth wheel! With this one the lift can turn the other way: up.',7)
      }
   }
   where():Where{
      const {x,y,z}=this.r.hero.p,n=-z
      if(n<cave.n0-.4)return x>chamber.x1?'tunnel':x>lobby.x1+1?'chamber':'lobby'
      if(y<tide.causeway+3.4)return 'bed'
      if(y>gantryY-.8)return x<westEnd.x1+.2&&n>westEnd.n0-.5?'west':x>eastEnd.x0-.2?'east':n<southEnd.n1+.6?'south':n>21&&x<66?'alley':'mid'
      if(x>far.x0-1&&n<far.n1+1&&x<shore.x0||x>=shore.x0&&n<shore.n1+1)return 'far'
      if(x>northBank.x0-.5&&n>northBank.n0-.5)return 'north'
      if(x>isle.x0-.5&&x<isle.x1+.5&&n>isle.n0-.5&&n<isle.n1+.5)return 'isle'
      if(x<ledge.x1+.5&&n>ledge.n0-.5)return 'ledge'
      return n<1.4&&x<60?'bank':'lake'
   }
   objective():Aim{
      const {r,roots}=this,w=this.where(),free=(id:string)=>this.has(id)
      const aim=(id:string,hint:string):Aim=>({at:r.book.get(id).at,hint}),to=(x:number,n:number,y:number,hint:string):Aim=>({at:at(x,n,y),hint})
      const {y,z,x}=r.hero.p
      // Still up in the hall, or in one of its pits. Nobody leaps this high from
      // the gantry, only the basket throws him for a moment.
      if(y>gantryY+3&&!(y<floorY-.5&&Math.hypot(x-(cradle.x0+cradle.x1)/2,z+(cradle.n0+cradle.n1)/2)<2.4))return -z<pit.n1+1&&y>landingY-1?to(50,-25,landingY,'Down with the freight lift'):r.trail.mill.objective()
      if(w==='lobby'&&-z<pit.n1+.9)return r.journal.completed>=3&&free('wheelF')?to(50,-25,r.trail.mill.lift.y1,'Up with the freight lift'):to(50,-17,cellarY,'Out into the cellar')
      if(!this.armed){
         if(w==='lobby')return to(60,-15.2,cellarY,'To where the roots come from')
         if(!free('rootsOpen')){let i=0;while(i<2&&roots.glow[i]>0)i++;return {at:bulbs[i].clone(),hint:'Make all three bulbs glow at once'}}
         return aim('sword','Pull out the thorn')
      }
      const out=to(99.4,-4,cellarY,'Out to the far shore')
      if(!free('wheelF')&&!roots.left)return w==='tunnel'?out:w==='far'?aim('wheelF','Take the fourth wheel'):y>gantryY-1?to(80,5.3,far.y,'Glide down to the fourth wheel'):w==='chamber'||w==='lobby'?free('tunnel')?to(92,-16,cellarY,'Through the tunnel to the fourth wheel'):this.back(w):this.over(w)
      if(free('wheelF')){
         if(r.journal.completed<3&&w==='far')return aim('light3','Light the lantern')
         if(w==='far'&&-z> -8)return to(99,-9,cellarY,free('tunnel')?'Back through the tunnel':'Into the tunnel')
         if(w==='far'||w==='tunnel')return free('tunnel')?to(50,-22,cellarY,'Back to the freight lift'):w==='far'?to(99,-9,cellarY,'Into the tunnel'):to(85.2,-16,1.6,'Cut the ropes of the bridge')
         // Everything is done down here. The lift is right behind the bank, and
         // nobody has to go round by the far shore again.
         if(r.journal.completed>=3){
            if(w==='bank')return to(50,-22,cellarY,'Back to the freight lift')
            if(w==='isle'||w==='lake'||w==='ledge')return to(45,-3,cellarY,'Back to the bank')
            if(w==='bed')return to(58.6,-4.6,cellarY,'Back up the stairs')
         }
         return w==='chamber'||w==='lobby'?to(50,-25,cellarY,'Back to the freight lift'):y>gantryY-1?to(96,2,cellarY,'Glide down to the far shore'):this.over(w)
      }
      if(w==='tunnel')return free('tunnel')?out:to(85.2,-16,1.6,'Cut the ropes of the bridge')
      if(w==='far')return free('tunnel')?to(80,-16,cellarY,'Round through the tunnel'):to(99,-9,cellarY,'Into the tunnel')
      if(w==='chamber')return free('doorCut')?this.back(w):to(60.9,-15.2,1.6,'Cut the briars')
      if(w==='lobby')return free('gateCut')?this.back(w):to(50,-8.1,1.8,'Cut the briars at the gate')
      if(y>gantryY-1){
         const next=(id:string)=>!free(id)
         if(next('rootW')&&w!=='east'&&w!=='south')return w==='west'?aim('rootW','Cut the root'):to(51,24.5,gantryY,'Past the swinging vats')
         if(next('rootE')&&w!=='south')return w==='east'?aim('rootE','Cut the root'):to(91,24.5,gantryY,'Over to the eastern walk')
         if(next('rootS')&&(w==='south'||w==='mid'||w==='alley')){
            if(w==='south')return aim('rootS','Cut the root')
            const p=r.hero.p,on=this.swings.plates.findIndex(b=>this.swings.on(b)||p.x>b.x0-.4&&p.x<b.x1+.4&&-p.z>b.n0-.4&&-p.z<b.n1+.4)
            if(!free('swingA'))return to(68.9,22.1,gantryY+1,'Cut the rope at the edge')
            if(on===0||on===1)return !free('swingB')?{at:at(this.swings.plates[0].x-.9,this.swings.plates[0].n-.9,gantryY+1),hint:'Cut the rope on the plate'}:on?to(61,-3,gantryY,'Over to the southern walk'):{at:at(plates[1].x,plates[1].n,gantryY),hint:'On to the next plate'}
            return {at:at(plates[0].x,plates[0].n,gantryY),hint:'Onto the swinging plate'}
         }
         return to(75,25.8,northBank.y,'Back to the middle of the gantry')
      }
      void x
      return this.over(w)
   }
   // From the first rooms out to the lake.
   private back(w:Where):Aim{return w==='chamber'?{at:at(57,-15.2,cellarY),hint:'Back to the first room'}:{at:at(50,-5,cellarY),hint:'Out to the lake'}}
   // Over the lake: loosen the rafts while it is low, and cross it while it is high.
   private over(w:Where):Aim{
      const {r,tide:lake}=this,free=(id:string)=>this.has(id),to=(x:number,n:number,y:number,hint:string):Aim=>({at:at(x,n,y),hint})
      const loose=free('raftA')&&free('raftB')
      if(w==='north')return free('basket')?{at:at(75,25.8,northBank.y),hint:'Up with the basket'}:this.cradle.aboard_?{at:at(75,27,northBank.y+1.4),hint:'Cut the rope'}:{at:at(75,25.8,northBank.y),hint:'Climb into the basket'}
      if(w==='bed'){
         if(!free('raftA'))return {at:tetherAt('raftA'),hint:'Cut the first raft loose'}
         if(!free('raftB'))return {at:tetherAt('raftB'),hint:'Cut the second raft loose'}
         return to(58.6,-4.6,cellarY,'Back up the stairs')
      }
      if(!lake.up&&!loose)return w==='isle'||w==='lake'||w==='ledge'?free('raftA')?to(45,-3,cellarY,'Back to the winch'):to(45,-3,cellarY,'Back to the bank'):{at:r.book.get('winch').at,hint:'Wind up the gate'}
      if(lake.up&&!loose)return to(59,-4.6,cellarY,'Down to the ground of the lake')
      if(lake.up)return to(sluice.rope.x,sluice.rope.n,1.8,'Cut the rope of the gate')
      if(w==='isle')return to(rafts[1].x,rafts[1].n,.4,'On to the second raft')
      if(w==='lake')return r.hero.p.x>52?to(northBank.x0+1,25,northBank.y,'Over to the north bank'):to(45,16.5,isle.y,'Over to the island')
      if(w==='ledge')return to(rafts[2].x,rafts[2].n,.4,'Back over the raft')
      return to(rafts[0].x,rafts[0].n,.4,'Hop onto the raft')
   }
}
void arch
