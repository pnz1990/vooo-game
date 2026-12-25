import {V} from '../../src/math'
import {key,type Scene} from '../../src/camera/scenes'
import type {Orders} from '../../src/gameplay/player'
import {at,arch,floorY,highDeck,indoors,landingY,lowDeck,lowY,perch,pit,press,slabs,upper,vents} from '../stage/plan'
import {wallN} from '../stage/wheels'
import {Board} from './board'
import {onMain} from './belts'
import {Freight} from './freight'
import {Hoop} from './hoop'
import {Press} from './press'
import {Scales} from './scales'
import {Steam} from './steam'
import type {Place} from './places'
import type {Aim,Run} from './run'
import type {Mark,Trail} from './trail'

// The second section. The machine has lost three of its wheels. The small one
// lies behind the stamping line, the middle one hangs where the steam goes,
// and the big one stands under the roof. Hung up in the right places they set
// the freight lift going, and it goes down.
export const scenes:Record<string,Omit<Scene,'age'>>={
   // The big wheel goes its own way.
   roll:{id:'roll',span:4.9,glide:false,keys:[key(0,at(52.6,-6.6,36.4),at(48.4,-13.4,32.6),50,true),key(1.1,at(51.6,-9,33.2),at(45.4,-18.6,27.6),52),key(2.5,at(45.6,-20.8,28.4),at(38.6,-27.6,25.6),54),key(4.9,at(42.6,-21.8,27.6),at(37.4,-29,26),48)]},
   // Steam: the fires are up, and the first vent blows.
   steam:{id:'steam',span:5.2,glide:true,keys:[key(0,at(92,15,26),at(70,1,19),54,true),key(2.6,at(87,16.6,20),at(77,5,19),52),key(5.2,at(84.6,16,18.6),at(77.6,5.6,21.6),50)]},
   // The board turns, and then the lift lets go.
   geared:{id:'geared',span:8,glide:true,keys:[key(0,at(40.6,-24.4,27),at(41.4,wallN,26.9),50,true),key(3,at(42.4,-23.6,27.2),at(42.6,wallN,26.9),46),key(5,at(39.4,-20.4,28.6),at(48.6,-25,25.6),50),key(8,at(41.4,-21.6,27.4),at(49.6,-25,24.2),50)]},
   // And the other way: up the shaft, to a door nobody could reach.
   risen:{id:'risen',span:7,glide:true,keys:[key(0,at(40.6,-24.4,27),at(41.4,wallN,26.9),50,true),key(2.2,at(41.6,-20.6,28),at(48.6,-25,28),54),key(4.8,at(42.4,-15.4,34),at(50,-29,41.6),54),key(7,at(43.4,-14.8,36.4),at(50,-30,42.4),44)]}
}
const spot=new V()
export class Mill{
   readonly press:Press
   readonly scales:Scales
   readonly steam:Steam
   readonly hoop:Hoop
   readonly board:Board
   readonly lift:Freight
   constructor(readonly r:Run,readonly trail:Trail){
      this.press=new Press(r);this.scales=new Scales(r);this.steam=new Steam(r);this.hoop=new Hoop(r)
      this.board=new Board(r)
      this.lift=new Freight(r)
   }
   has(id:string){return this.r.journal.flags.has(id)}
   get awake(){return this.has('feed')}
   get wheels(){return Number(this.has('wheelS'))+Number(this.has('wheelM'))+Number(this.has('wheelL'))}
   reset(){this.press.reset();this.scales.reset();this.steam.reset();this.hoop.reset();this.board.reset();this.lift.reset()}
   marks(list:Mark[]){
      const {r}=this
      if(!this.awake)return
      for(const [i,id] of ['floorsA','floorsB'].entries())if(this.scales.still)list.push({id,at:r.book.get(id).at.clone(),bell:r.book.get(id),high:true,hit:()=>this.scales.swap(i)})
      if(this.has('steam'))for(const [i,o] of vents.entries())if(this.steam.turned[i]>.7){const p=r.book.get(o.id);list.push({id:o.id,at:p.at.clone().setY(p.at.y+1.75),bell:p,hit:()=>this.steam.turn(i)})}
   }
   step(dt:number,orders:Orders){
      this.board.step(dt,orders)
      this.press.step(dt);this.scales.step(dt);this.steam.step(dt);this.hoop.step(dt);this.lift.step(dt)
   }
   // The board shows that it runs. What follows is only a matter of time.
   geared(){
      const {r,trail}=this
      if(this.has('lift'))return
      r.journal.flags.add('lift');r.dirty=true
      this.board.leave()
      r.cue('gate',r.hero.p)
      trail.show(scenes.geared,()=>r.speak('The freight lift is awake! With three wheels it turns downwards. Hop on!',6.4))
   }
   // Four wheels, and it turns the other way.
   risen(){
      const {r,trail}=this
      this.board.leave()
      if(this.has('liftUp'))return
      r.journal.flags.add('liftUp');r.dirty=true;r.cue('gate',r.hero.p)
      trail.show(scenes.risen,()=>r.speak('Four wheels, and it turns the other way round. Up! There is a door under the roof.',6))
   }
   rolled(){
      const {r,trail}=this
      r.journal.flags.add('wheelL');r.dirty=true;this.board.gather()
      r.cue('zoomRev',this.hoop.p)
      trail.show(scenes.roll,()=>r.speak('What a ride! Now the big wheel waits by the gear board. Slide down after it!',5.4))
   }
   pass(o:Place,distance:number,dy:number){
      const {r,trail}=this,near=distance<6&&Math.abs(dy)<2.4
      if(o.id==='board'&&distance<7&&Math.abs(dy)<2&&r.journal.completed>0&&!this.wheels)trail.once('board','A gear board, and three wheels are missing! They must be somewhere in the hall.',5.4)
      if(o.id==='pressLever'&&near&&!this.has('press'))trail.once('press',this.awake?'A stamping line. As long as it sleeps, all its stamps are down.':'Nothing moves in here. First the great belt has to run.',4.6)
      if((o.id==='floorsA'||o.id==='floorsB')&&distance<14&&this.awake&&r.hero.p.y<floorY+8&&!r.journal.flags.has('steam'))trail.once('floors','These floors hang from one another! [shoot] at a target, and two of them change places.',6)
      if(o.id==='valveB'&&near&&this.has('steam')&&!this.steam.open[1])trail.once('valve','A second vent, and it is shut. Shall we turn the wheel?',4.4)
   }
   prompt(o:Place){
      if(this.board.manned)return o.kind==='board'?this.board.prompt:''
      if(o.kind==='board')return this.wheels&&this.awake?this.board.prompt:''
      if(o.kind==='wheel'&&!this.has(o.id))return o.text
      if(o.id==='pressLever'&&this.awake&&!this.has('press'))return 'Start the line'
      if(o.id==='steamSwitch'&&this.awake&&!this.has('steam'))return 'Light the boilers'
      if(o.kind==='valve'&&this.has('steam'))return this.steam.open[Number(o.id==='valveB')]?'Shut the valve':'Open the valve'
      return ''
   }
   interact(o:Place){
      const {r,trail}=this
      if(o.kind==='board'&&this.wheels&&!this.board.manned&&r.hero.grounded){
         this.board.gather();this.board.manned=true;r.hero.v.set(0,0,0);r.cue('uiSelect',o.at)
         r.speak(this.has('wheelF')&&!this.has('liftUp')?'The fourth wheel is on the rack. Get all four into one chain, and the lift goes up! [jump]: step back.':'Take a wheel off the rack and hang it on a peg. [jump]: step back.',6)
         return
      }
      if(o.kind==='wheel'&&!trail.unlocked(o)){
         trail.unlock(o);trail.prize=o;trail.revealAge=0;this.board.gather()
         r.cue('chestOpen',o.at)
         const left=3-this.wheels
         r.speak((o.id==='wheelS'?'The small wheel! ':'The middle wheel! ')+(left===2?'Two more to go.':left===1?'Only one more!':'That is all of them. Off to the gear board!'),6)
      }
      if(o.id==='pressLever'&&this.awake&&!this.has('press')){trail.docks.throw(o);r.journal.flags.add('press');this.press.start();r.speak('Left, right, and on! Run when a stamp goes up.',4.6)}
      if(o.id==='steamSwitch'&&this.awake&&!this.has('steam')){trail.docks.throw(o);r.journal.flags.add('steam');trail.show(scenes.steam,()=>r.speak('Steam! Jump into it and hold [jump]. The parasol will catch it.',6))}
      if(o.kind==='valve'&&this.has('steam')){
         const i=Number(o.id==='valveB');this.steam.turn(i)
         if(this.steam.open[0]&&this.steam.open[1])trail.once('share','Now both of them blow, and neither is strong. They share one boiler.',5)
      }
   }
   where(){
      const {x,y,z}=this.r.hero.p,n=-z
      if(!indoors(x,n,y))return 'out'
      if(y<floorY-3)return x>pit.x0-4&&x<pit.x1+4&&n<-8?'cellar':'well'
      if(x>pit.x0&&x<pit.x1&&n<pit.n1&&Math.abs(y-this.lift.y1)<1.5&&this.has('lift'))return 'lift'
      if(y>perch.y-1.4)return 'walk'
      if(x>21.6&&n< -21&&y>landingY-1&&x<pit.x1)return 'landing'
      if(Math.abs(x-35)<1.4&&y>19)return 'belt'
      if(x<32&&y>upper-1)return 'gallery'
      if(x>107.3&&y>22)return 'east'
      if(y>highDeck.y-1&&x<80&&x>66)return 'high'
      if(y>lowDeck.y-1&&x>75&&x<81.6&&n>-6&&n<6)return 'low'
      if(slabs.some((_,i)=>this.scales.on(i)&&y>floorY+1))return 'slab'
      if(x>press.x0+1&&x<press.x1&&n>press.n0&&n<press.n1&&y<press.roof-1)return 'line'
      return y<upper-1?'floor':'roof'
   }
   // What is left to do at the board, once the fourth wheel is here.
   fourth():Aim{return {at:this.r.book.get('board').at,hint:this.board.fourth?'Get all four wheels into one chain':'Hang the fourth wheel on the board'}}
   // From anywhere in the hall back to the landing.
   toBoard():Aim{
      const w=this.where(),{x,y,z}=this.r.hero.p
      // On the lower quay, where the basket hangs.
      if(w==='out'&&y<upper-1.4&&x<40&& -z<43)return {at:at(6.6,39.3,lowY),hint:'Back up with the basket'}
      if(w==='belt'){onMain(Math.min(86,57+this.r.hero.p.z+9),spot);return {at:spot.clone(),hint:'Ride the great belt to its end'}}
      if(w==='gallery'||w==='out')return {at:w==='out'?at(29.4,40.9,24):at(18.5,33,upper),hint:'Back in with the great belt'}
      if(w==='walk')return {at:at(50.6,-11.4,perch.y),hint:'Down the gutter to the landing'}
      return {at:at(29.6,0,14),hint:'Climb the crates, up to the belt'}
   }
   objective():Aim{
      const {r,steam,scales}=this,w=this.where(),{x}=r.hero.p,S=this.has('wheelS'),M=this.has('wheelM'),L=this.has('wheelL')
      const aim=(id:string,hint:string):Aim=>({at:r.book.get(id).at,hint}),toBoard=()=>this.toBoard()
      if(w==='out')return toBoard()
      if(this.has('lift')){
         if(w==='cellar')return aim('light2','Light the lantern')
         if(w==='lift')return {at:at(50,-25,this.lift.y1),hint:'Down with the freight lift'}
         return w==='landing'?{at:at(50,-25,landingY),hint:'Hop on the freight lift'}:toBoard()
      }
      if(S&&M&&L)return w==='landing'?aim('board','Hang the wheels on the board'):toBoard()
      if(w==='landing'||w==='gallery'||w==='belt')return {at:at(56,16,floorY),hint:'Down to the floor of the hall'}
      if(w==='line'&&!S)return aim('wheelS','Through the stamping line')
      if(!S&&(w==='floor'||w==='roof'))return this.has('press')?{at:at(press.x0+1,press.mid,press.y),hint:'Through the stamping line'}:aim('pressLever','Start the stamping line')
      if(!steam.on){
         if(w==='east')return aim('steamSwitch','Light the boilers')
         if(w==='slab'&&scales.on(2)&&scales.at[2]===2)return {at:at(110,-5,23),hint:'Over to the walk in the east'}
         return {at:r.book.get(scales.at[1]===2?'floorsB':'floorsA').at,hint:'Make the floors change places'}
      }
      if(w==='east')return aim('hallLine','Slide down to the boilers')
      if(w==='walk')return L?M?toBoard():{at:at(highDeck.x1-1,-6,highDeck.y),hint:'Glide down to the middle wheel'}:{at:this.hoop.p.clone(),hint:'Push the big wheel along the walk'}
      if(w==='high'&&!M)return aim('wheelM','Take the middle wheel')
      const [a,b]=steam.open
      if(w==='low'||w==='high'){
         if(!b)return aim('valveB','Open the second vent')
         if(M&&a)return aim('valveA','Shut the vent below')
         return {at:at(vents[1].x,vents[1].n,lowDeck.y),hint:'Up with the steam'}
      }
      if(x<30&&w!=='floor')return {at:at(56,16,floorY),hint:'Down to the floor of the hall'}
      if(!a)return aim('valveA','Open the vent on the floor')
      if(b)return aim('valveB','Shut the vent above')
      return {at:at(vents[0].x,vents[0].n,floorY),hint:'Up with the steam'}
   }
}
void arch
