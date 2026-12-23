import {V,clamp,damp,smooth,wrap} from '../../src/math'
import {aboard,aloft,balconies,balconyOf,bark,core,crown,draught,floorY,gapOf,gaps,gapSpot,hollow,inGap,nest,off,reachOf,scales,seat,shelf,shelves,shelfOf,sill,vent,vine,wayOf,within,type Gap} from '../stage/heartwood'
import {flower} from '../stage/hollows'
import {pose,type Key,type Scene} from './depths'
import {holds,type Place,type Slab} from './places'
import type {Aim,Orders,Run} from './run'
import type {Mark} from './trail'

// What happens in the Hollow Trunk. The old tree holds its breath: its
// windows are shut with amber. Every one that is opened lets in a draught,
// and the column of wind and petals in the shaft rises by one storey.

// ----------------------------------------------------------------- amber
export class Pane{
   cracks=0
   // Seconds since the last blow, and since it burst.
   age=9
   burst=-1
   constructor(readonly gap:Gap,readonly need:number,readonly thick=false){}
   get id(){return this.gap.id}
   // Where the plug sits in the wall, and the way out through it.
   get at(){return inGap(this.gap,0,this.depth,this.gap.y)}
   get depth(){return (core(this.gap.deg,this.gap.y)+bark(this.gap.deg,this.gap.y))/2}
}
// ---------------------------------------------------------------- scales
export const pans={rest:66.9,honey:.62}
export class Scales{
   // 0: the near leaf is down. 1: it is up.
   f=0
   // How ripe the drop is, how long it has been falling, what lies in the pan.
   drop=1
   fall=-1
   load=0
   private hush=true
   constructor(readonly r:Run,readonly near:Slab,readonly far:Slab){this.hang()}
   get ripe(){return this.drop>=.99&&this.fall<0}
   readonly at=seat(scales.far.deg,scales.far.r,scales.honey)
   private hang(){
      const e=smooth(0,1,this.f)*scales.throw,{near,far}=this,a=near.y,b=far.y
      near.y=scales.y+e;far.y=pans.rest-e
      near.dy=near.y-a;far.dy=far.y-b
   }
   let(){
      if(!this.ripe)return
      this.fall=0;this.drop=0
      this.r.cue('bubblePop',this.at)
   }
   reset(){this.f=this.load=0;this.drop=1;this.fall=-1;this.hang()}
   step(dt:number){
      const {r}=this
      if(this.fall>=0){
         this.fall+=dt
         if(this.at.y-10*this.fall*this.fall<this.far.y+.2){this.fall=-1;this.load=1;this.hush=false;r.cue('splash',seat(scales.far.deg,scales.far.r,this.far.y));r.cue('bubbleOn',this.near.home)}
      }else if(this.load<=0&&this.f<=0)this.drop=Math.min(1,this.drop+dt/1.5)
      this.load=Math.max(0,this.load-dt/6.8)
      const up=this.load>.08
      this.f=clamp(this.f+(up?dt/1.7:-dt/3))
      if(!this.f&&!this.hush){this.hush=true;r.cue('land',this.near.home)}
      this.hang()
   }
}
// --------------------------------------------------------------- crumbling
export const brink=1.4,healed=2.6
export class Crumb{
   // Seconds since somebody stepped on it, or since it broke.
   age=-1
   constructor(readonly slab:Slab){}
   reset(){this.age=-1;this.slab.gone=false}
   step(r:Run,dt:number,on:boolean){
      const {slab}=this
      if(this.age<0){if(on){this.age=0;r.cue('tick',slab.home)}return}
      const was=this.age
      this.age+=dt
      // It lets one hear that it will not hold.
      if(!slab.gone)for(const t of [.45,.9])if(was<t&&this.age>=t)r.cue('tick',slab.home)
      if(!slab.gone&&this.age>brink){slab.gone=true;r.cue('crumble',slab.home)}
      if(slab.gone&&this.age>brink+healed&&r.hero.p.distanceTo(slab.home)>1.7)this.reset()
   }
}

// ---------------------------------------------------------------- scenes
const key=(t:number,eye:V,look:V,fov:number,cut=false):Key=>({t,eye,look,fov,cut})
const top=(y:number)=>seat(0,0,y)
export const cutAt=2.75,burstAt=3.25,landAt=4.75
const landing=()=>{const p=seat(350,4.5,floorY);return p}
export const scenes:Record<string,Omit<Scene,'age'>>={
   // Into the flower, up through the root, and out between its toes.
   ascent:{id:'ascent',span:9.2,glide:false,keys:[
      key(0,new V(-3.6,30.2,8.2),new V(0,28.6,0),52,true),key(1.5,new V(-3,29.9,8.6),new V(0,29.4,0),50),key(cutAt,new V(-3.6,29.6,9.6),new V(0,36,0),58),
      key(cutAt+.01,seat(330,8.6,47.9),top(48.4),58,true),key(4.4,seat(336,8.3,47.8),top(50),58),key(9.2,seat(344,7.4,47.7),seat(170,3,72),74)]},
   rootDoor:{id:'rootDoor',span:3.6,glide:false,keys:[key(0,seat(248,5.6,48.9),inGap(gapOf.get('rootDoor')!,0,11,48.2),56,true),key(1.1,seat(251,5.9,49),inGap(gapOf.get('rootDoor')!,0,10,48.4),56),key(1.11,seat(306,8.6,47.8),top(50),62,true),key(3.6,seat(300,8.4,47.7),top(57),68)]},
   crownDoor:{id:'crownDoor',span:6.2,glide:false,keys:[key(0,seat(200,2.6,76.4),top(86.4),58,true),key(2.6,seat(215,2.9,75.4),top(86.6),62),key(2.61,seat(352,8,48.2),seat(172,1.4,74),76,true),key(6.2,seat(12,7.7,47.8),seat(180,1.2,72),70)]}
}
// The notes the wind plays on the chimes when the crown opens.
const chimes=[67,71,74,79,78,83,86,91]

export class Climb{
   readonly panes:Pane[]
   readonly scales:Scales
   readonly crumbs:Crumb[]
   scene?:Scene
   // How high the column stands, and how strongly it blew just now.
   top=draught.tops[0]
   gust=0
   // Is Vooo in it, and since when.
   borne=0
   // From shut to open.
   readonly open=new Map<string,number>()
   private rung=-1
   private pending=''
   private wait=0
   private struck=false
   private from=new V()
   private pointed=false
   constructor(readonly r:Run){
      const {slabs}=r.book,slab=(id:string)=>slabs.find(s=>s.id===id)!
      this.panes=[new Pane(gapOf.get('rootDoor')!,4),new Pane(gapOf.get('paneNorth')!,2),new Pane(gapOf.get('windowWest')!,3),new Pane(gapOf.get('windowEast')!,1,true)]
      this.scales=new Scales(r,slab('panNear'),slab('panFar'))
      this.crumbs=slabs.filter(s=>s.kind==='bark').map(s=>new Crumb(s))
      // Amber is as good as a wall.
      for(const o of this.panes){
         const n=Math.ceil(o.gap.half/.17)
         for(let i=-n;i<=n;i++){const p=inGap(o.gap,i*o.gap.half/n,o.depth,o.gap.y);r.floor.add({x:p.x,z:p.z,radius:.3,bottom:sill(o.gap)-.4,top:o.gap.y+o.gap.tall+.4,when:()=>o.burst<0})}
      }
      const roof=r.floor.ceiling
      r.floor.ceiling=(x,z,y)=>y>78&&y<crown.y&&!this.has('crownDoor')&&reachOf(x,-z,crown.y)<crown.r+1.4?crown.y-.35:roof?.(x,z,y)??Infinity
      this.restore()
   }
   private has(id:string){return this.r.journal.flags.has(id)}
   get live(){return this.r.limit>2}
   // Everything as the deeds of the save left it.
   restore(){
      for(const o of this.panes){o.burst=this.has(o.id)?99:-1;o.cracks=0;o.age=9;this.open.set(o.id,Number(this.has(o.id)))}
      this.open.set('crownDoor',Number(this.has('crownDoor')))
      this.top=this.goal
      this.due()
   }
   private due(){if(this.has('trunkWest')&&this.has('trunkEast')&&!this.has('crownDoor')){this.pending='crownDoor';this.wait=1.6}}
   reset(){this.scene=undefined;this.borne=this.gust=0;this.scales.reset();for(const c of this.crumbs)c.reset();for(const o of this.panes)if(o.burst<0)o.cracks=0;this.due()}
   // How many storeys the breath may rise.
   get stage(){let n=0;while(n<this.panes.length&&this.has(this.panes[n].id))n++;return n}
   get goal(){const s=this.stage;return s===4&&this.has('crownDoor')?aloft.y+2.1:draught.tops[s]}
   // In the trunk at all? On its bark counts from the balconies up.
   get inside(){const {x,y,z}=this.r.hero.p;return this.live&&hollow(x,-z,y)}
   get here(){
      const {x,y,z}=this.r.hero.p
      return this.live&&aboard(x,-z,y)
   }
   play(id:keyof typeof scenes){
      this.scene={...scenes[id],age:0};this.r.hero.guard=false;this.rung=-1
      this.r.near=undefined
   }
   skip(){
      const s=this.scene
      if(!s||s.age<.5)return
      // The leap itself is over in a moment. What follows is only a view.
      if(s.id==='ascent'&&s.age<landAt)s.age=Math.max(s.age,cutAt);else s.age=Math.max(s.age,s.span-.02)
   }
   // ------------------------------------------------------------- targets
   marks(list:Mark[]){
      if(!this.here)return
      for(const o of this.panes)if(o.burst<0)list.push({id:o.id,at:o.at,close:true,hit:at=>this.crack(o,false,at)})
      if(this.scales.ripe&&this.inside)list.push({id:'honey',at:this.scales.at,high:true,hit:()=>this.scales.let()})
   }
   crack(o:Pane,hard:boolean,at=o.at){
      const {r}=this
      if(o.burst>=0)return
      o.age=0
      if(o.thick&&!hard){r.cue('pebbleTink',at);r.trail.once('thick'+o.id,'Not even a scratch! That wants something as hard as a horn.',4);return}
      o.cracks+=hard?o.need:1
      if(o.cracks<o.need){
         r.cue('slip',at);r.cue('pebbleHit',at)
         // Through the first crack one hears what is waiting outside.
         if(o.id==='rootDoor'&&o.cracks===1){r.cue('bubblePop',at);r.trail.once('hiss','It cracks! Hear the air whistle in? Again!',3.4)}
         return
      }
      o.burst=0
      r.trail.unlock({id:o.id})
      r.cue('gate',at);r.cue('zoomGo',at);r.cue('crumble',at)
      this.gust=1
      if(o.id==='rootDoor')this.play('rootDoor')
      const say:Record<string,string>={
         rootDoor:'Fresh air! Feel that? The tree breathes in!',
         paneNorth:'It breathes deeper! The petals rise a whole storey.',
         windowWest:'A window! Look how high the petals dance now. And out there...',
         windowEast:'All its windows are open! It has not breathed like this for a hundred years.'}
      r.speak(say[o.id],4.6)
      // Where to look now. The little pane lets the wind rise all round him.
      if(o.id!=='paneNorth')r.trail.guide=o.id==='windowWest'?inGap(o.gap,0,16,o.gap.y-.6):top(this.goal-1)
   }
   // Does somebody who runs this way have amber before the horn?
   rammed(p:V,sx:number,sz:number,reach:number){
      return this.panes.find(o=>{
         if(o.burst>=0||p.y>o.gap.y+o.gap.tall||p.y<sill(o.gap)-.9)return false
         const a=gapSpot(o.gap,p.x+sx*reach,-(p.z+sz*reach)),b=gapSpot(o.gap,p.x,-p.z),q=o.depth
         // A horn that is in the frame already shakes the pane, too. Nobody
         // charges quite straight.
         return Math.abs(a.side)<o.gap.half+.3&&(b.out<q?a.out>q-1.25:a.out<q+.95)
      })
   }
   // --------------------------------------------------------------- hands
   prompt(o:Place){
      if(o.kind==='breath'&&this.live&&this.has('bloom')&&this.r.journal.completed>1)return 'Climb into the flower'
      return ''
   }
   interact(o:Place){
      if(o.kind!=='breath')return
      this.from.copy(this.r.hero.p)
      this.play('ascent')
      this.r.cue('bubbleOn',o.at)
   }
   // -------------------------------------------------------------- draught
   private blow(dt:number,orders:Orders){
      const h=this.r.hero,{p,v}=h,r=reachOf(p.x,-p.z,p.y)
      const near=r<draught.r&&p.y>floorY-1.6&&p.y<this.top+.35
      if(!near){this.borne=0;return}
      if(h.grounded){
         if(r>vent.r||p.y>floorY+.6){this.borne=0;return}
         h.leap('spring',6.6)
         this.r.trail.once('draught','Whee! Steer to a ledge, and jump!',3.4)
      }
      const hold=smooth(draught.r,draught.r*.7,r),up=clamp((this.top-p.y)*2.6,-2.4,8.4+3.6*Number(this.has('crownDoor')))
      this.borne+=dt
      // The pull of the earth, given back, and then the speed of the air.
      v.y+=(v.y<0?27.2:21.88)*dt*hold
      v.y=damp(v.y,up,5.4*hold,dt)
      // He may always jump out of it.
      h.hops=Math.min(h.hops,1)
      if(Math.hypot(orders.east,orders.north)<.1){const c=top(p.y);v.x+=(c.x-p.x)*8*dt;v.z+=(c.z-p.z)*8*dt}
   }
   // One tick of everything. True if it has moved Vooo itself.
   step(dt:number,orders:Orders){
      const {r}=this,h=r.hero
      if(!this.live)return false
      this.top=damp(this.top,this.goal,this.goal>this.top?1.5:4,dt)
      this.gust=Math.max(0,this.gust-dt/2.6)
      for(const o of this.panes){o.age+=dt;if(o.burst>=0)o.burst+=dt;this.open.set(o.id,damp(this.open.get(o.id)!,Number(o.burst>=0),2.6,dt))}
      if(this.scene){
         const s=this.scene
         if(orders.jump||orders.interact||orders.shoot)this.skip()
         orders.east=orders.north=0;orders.dash=orders.jump=orders.hold=orders.guard=orders.interact=orders.shoot=false;orders.bonk=false
         const was=s.age
         s.age+=dt
         if(s.id==='crownDoor')this.unseal(s.age)
         if(s.age>=s.span)this.close(s)
         if(s.id==='ascent'){this.rise(s,was,dt);return true}
      }else{
         if(this.pending&&(this.wait-=dt)<=0&&!r.spill&&!r.down){const id=this.pending;this.pending='';this.play(id)}
         this.open.set('crownDoor',damp(this.open.get('crownDoor')!,Number(this.has('crownDoor')),3,dt))
      }
      if(!this.here&&h.p.y<62)return false
      // Out of the window, and there it hangs.
      const deck=balconies.find(o=>Math.abs(h.p.y-o.y)<.2),spot=deck&&h.grounded?gapSpot(deck.gap,h.p.x,-h.p.z):undefined
      if(!spot||spot.out<7||Math.abs(spot.side)>4)this.pointed=this.pointed&&!h.grounded
      else if(!this.pointed&&spot.out>10.8&&!this.scene){
         const west=deck===balconies[0],rammer=r.beetles.find(b=>b.def.breaks==='windowEast')!,bell=west?'trunkWest':'trunkEast'
         // Not while somebody with a horn is after him.
         if(west||rammer.peace||rammer.hit>=0){this.pointed=true;if(!this.has(bell)){r.trail.guide=r.book.get(bell).at;r.trail.aside=west?.4:-.45}}
      }
      if(!this.scene&&r.sayFor<.4&&h.grounded&&!this.has('rootDoor')&&h.p.distanceTo(this.panes[0].at)<7.5)r.trail.once('amber','Amber has grown over the way out. It looks brittle! Pebbles or the shield?',4.8)
      if(!this.scene&&spot&&deck===balconies[1]&&!this.has('windowEast')&&this.has('trunkEast')&&spot.out<10.6)r.trail.once('ram','This amber is thick. Let the beetle charge at it, and jump aside!',4.8)
      this.scales.step(dt)
      for(const c of this.crumbs)c.step(r,dt,h.grounded&&Math.abs(h.p.y-c.slab.y)<.12&&holds(c.slab,h.p.x,-h.p.z,.06))
      if(!this.scene&&this.crumbs.some(c=>c.age>=0&&c.age<.3))r.trail.once('crumbs','It is crumbling under you! Jump on, quick!',2.4)
      // The shield cracks thin amber as well as a pebble does.
      if(!h.striking)this.struck=false
      else if(!this.struck)for(const o of this.panes){
         if(o.burst>=0||h.p.y<sill(o.gap)-.5||h.p.y>o.gap.y+.4)continue
         const at=o.at,x=at.x-h.p.x,z=at.z-h.p.z,d=Math.hypot(x,z)
         if(d<1.7&&x*Math.sin(h.yaw)+z*Math.cos(h.yaw)>.3*d){this.struck=true;r.cue('block',at);this.crack(o,false,at)}
      }
      this.blow(dt,orders)
      return false
   }
   // Breathed in, and out again forty seconds' climb higher.
   private rise(s:Scene,was:number,dt:number){
      const h=this.r.hero,a=s.age,{depths}=this.r.trail
      h.last.copy(h.p)
      if(a<cutAt){
         h.p.lerpVectors(this.from,spot.set(flower.x,this.from.y,-flower.n),smooth(0,.7,a))
         h.p.y=Math.max(this.from.y+.55*smooth(.3,.7,a),this.from.y)+11*smooth(1.7,cutAt,a)**2
         depths.open.bloom=1-.9*smooth(.5,1.5,a)+.9*smooth(1.7,2.1,a)
         if(was<1.7&&a>=1.7){this.r.cue('zoomGo',h.p)}
         h.yaw+=wrap(0-h.yaw)*(1-Math.exp(-dt*5))
      }else{
         depths.open.bloom=1
         const f=clamp((a-burstAt)/(landAt-burstAt)),to=landing(),from=top(floorY-1.2)
         h.p.lerpVectors(from,to,smooth(.12,1,f))
         h.p.y=f<=0?floorY-3:from.y+(to.y-from.y)*f+4*4.6*f*(1-f)
         if(was<burstAt&&a>=burstAt){this.r.cue('zoomGo',top(floorY));this.r.cue('spring',top(floorY));this.gust=1}
         if(was<landAt&&a>=landAt){this.r.cue('land',h.p);this.r.speak('We are inside the great tree! But listen... it holds its breath.',4.8)}
         h.yaw=Math.atan2(to.x-from.x,to.z-from.z)+Math.PI*smooth(.9,1.6,a-landAt)
      }
      h.v.subVectors(h.p,h.last).multiplyScalar(1/dt)
      if(a>=landAt||was<cutAt&&a>=cutAt)h.v.setScalar(0)
      h.grounded=a>=landAt||a<.3;h.immune=.4;h.stride=0;h.pace*=.9
      h.air=h.grounded?0:h.air+dt;h.liftAge+=dt
      if(was<landAt&&a>=landAt){h.touchdown=0;h.shock=.5}
      h.touchdown+=dt
      if(a>=landAt)h.safe.copy(h.p)
   }
   private unseal(age:number){
      this.open.set('crownDoor',smooth(.7,2.9,age))
      if(age>.7&&!this.has('crownDoor')){this.r.trail.unlock({id:'crownDoor'});this.r.cue('gate',top(crown.y));this.gust=1}
      const note=Math.floor((age-.9)/.34)
      if(note>this.rung&&note<chimes.length){this.rung=note;this.r.cue('silverNote',seat(note*77,3.4,crown.y-3-3.2*note),chimes[note])}
   }
   private close(s:Scene){
      const {r}=this
      this.scene=undefined
      if(s.id==='ascent'){const j=r.journal;if(!j.flags.has('sawTrunk')){j.flags.add('sawTrunk');r.dirty=true}r.trail.guide=inGap(gapOf.get('rootDoor')!,0,9,48)}
      if(s.id==='crownDoor'){
         if(!this.has('crownDoor'))r.trail.unlock({id:'crownDoor'})
         r.speak('The Crown Door is open! Let it blow us all the way up.',5)
         r.trail.guide=top(this.goal)
      }
   }
   // -------------------------------------------------------------- where to
   where(){
      const {x,y,z}=this.r.hero.p,n=-z
      if(y>aloft.y-1.5)return 'aloft'
      if(hollow(x,n,y)){
         if(this.borne>.1)return 'draught'
         for(const o of shelves)if(Math.abs(y-o.y)<1.8&&within(o,x,n)>-.8)return o.id
         for(const s of [this.scales.near,this.scales.far])if(Math.abs(y-s.y)<1.6&&Math.hypot(x-s.x,n-s.n)<s.w+.4)return s.id
         const d=wayOf(x,n,y)
         if(y>55&&y<61&&d>96&&d<164)return 'brackets'
         if(y>61&&y<66&&d>216&&d<280)return 'brittle'
         return y<floorY+4?'heartwood':'shaft'
      }
      for(const o of gaps){const {out,side}=gapSpot(o,x,n);if(Math.abs(side)<(balconyOf.get(o.id.replace('window','balcony'))?.half??o.half)+.6&&out>6&&Math.abs(y-sill(o))<2.4)return o.id}
      return y>65?'bark':'orchard'
   }
   objective():Aim{
      const {r}=this,p=r.hero.p,at=this.where(),n=-p.z,open=(id:string)=>this.has(id)
      const gap=(id:string,out:number,hint:string)=>({at:inGap(gapOf.get(id)!,0,out,gapOf.get(id)!.y),hint})
      const mid=(o:{a0:number;a1:number;y:number;r0:number},hint:string,deg=(o.a0+o.a1)/2)=>({at:seat(deg,o.r0+1.2,o.y),hint})
      const place=(id:string,hint:string)=>({at:r.book.get(id).at,hint})
      const lift=(hint:string)=>({at:top(Math.max(p.y,Math.min(this.goal-1,floorY+2))),hint})
      if(at==='orchard')return gap('rootDoor',11,'Back into the trunk')
      if(at==='aloft')return place('light3','Light the lantern in the crown')
      if(open('crownDoor'))return this.stage<4?this.east(at,p,n):lift('Let the wind carry you up, out of the crown')
      if(!open('rootDoor'))return gap('rootDoor',9.6,'Break the amber in the doorway')
      if(!open('paneNorth')){
         if(at==='first')return {at:r.book.slabs.find(s=>s.id==='bracket0t')!.home,hint:'Up over the fungus shelves'}
         if(at==='brackets')return mid(shelfOf.get('walk')!,'Up over the fungus shelves',166)
         if(at==='walk')return gap('paneNorth',8,'Shoot the little amber pane')
         return at==='draught'?mid(shelfOf.get('first')!,'Over to the ledge'):lift('Step into the wind')
      }
      if(!open('windowWest')){
         if(at==='walk')return {at:r.book.slabs.find(s=>s.id==='brittle0')!.home,hint:'Quick, over the brittle bark'}
         if(at==='brittle')return mid(shelfOf.get('perch')!,'Quick, over the brittle bark')
         if(at==='perch')return {at:new V(this.scales.near.x,this.scales.near.y,-this.scales.near.n),hint:'Step onto the leaf'}
         if(at==='panNear')return this.scales.f>.5?mid(shelfOf.get('sillWest')!,'Over to the window',311):{at:this.scales.at,hint:'Shoot the drop of honey'}
         if(at==='sillWest'||at==='windowWest')return gap('windowWest',8,'Break the amber in the window')
         return at==='draught'?mid(shelfOf.get('walk')!,'Over to the gallery'):lift('Step into the wind')
      }
      return this.east(at,p,n)
   }
   private east(at:string,p:V,n:number):Aim{
      const {r}=this,west=this.has('trunkWest'),east=this.has('trunkEast'),bell=(id:string,hint:string)=>({at:r.book.get(id).at,hint})
      const balcony=(id:string,hint:string)=>{const o=balconyOf.get(id)!;return {at:inGap(o.gap,0,10.2,o.y),hint}}
      if(!west&&at==='windowWest'&&gapSpot(gapOf.get('windowWest')!,p.x,n).out>8.6)return bell('trunkWest','Shoot the bell under the bough')
      if(hollow(p.x,n,p.y)||at==='windowWest'&&!west)return at==='heartwood'||at==='shaft'&&p.y<66?{at:top(Math.min(this.goal,floorY+2)),hint:'Step into the wind'}:balcony('balconyWest','Out of the window')
      if(at==='windowEast'){
         if(!east)return bell('trunkEast','Shoot the second bell')
         if(!west)return balcony('balconyWest','Back to the first bell')
         return this.has('windowEast')?{at:top(p.y),hint:'Back in, and into the wind'}:{at:inGap(gapOf.get('windowEast')!,0,8,gapOf.get('windowEast')!.y),hint:'Get the beetle to run into the amber'}
      }
      // Along the bark, always a little further round.
      const d=wayOf(p.x,n,p.y),q=vine.road.near(p.x,n)
      if(d>264&&d<330)return {at:r.book.slabs.find(s=>s.id==='fungus')!.home,hint:'Round the tree, over the boards'}
      if(d>203)return {at:off(nest),hint:'Round the tree, over the loose bark'}
      if(d>94)return {at:vine.road.at(Math.min(vine.road.length,q.station+3.5)),hint:'Along the old wisteria'}
      return balcony('balconyEast','To the other balcony')
   }
}
const spot=new V()
export {pose,shelf}
