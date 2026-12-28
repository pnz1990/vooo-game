import * as T from 'three'
import {cobble,cobblePaint} from '../../src/art/cobble'
import {Draft} from '../../src/art/mesh'
import {key} from '../../src/camera/scenes'
import {cavern} from '../../src/environment/cavern'
import {Mason} from '../../src/environment/masonry'
import type {Fires} from '../../src/gameplay/fire'
import type {Chat} from '../../src/gameplay/folk'
import {NightBells} from '../../src/gameplay/nightbells'
import type {Part} from '../../src/gameplay/parts'
import {Rockfall,warning} from '../../src/gameplay/rockfall'
import {Slider} from '../../src/gameplay/slider'
import {V,clamp,damp,mix,smooth} from '../../src/math'
import {Drawn} from '../../src/render/drawn'
import {fireBowl,rim} from '../../src/render/flames'
import {beats,pulse} from '../../src/render/pulse'
import {ShadowPlay} from '../../src/render/shadowplay'
import {material} from '../../src/render/surface'
import {Zilly} from '../../src/cast/keepers/zilly'
import type {Place} from '../game/places'
import type {Run} from '../game/run'
import {beat,caveOf,skinOf} from '../render/paints'
import {bronzeOf,giantBarkOf,ruinOf} from '../../src/render/wildwood'
import {body,crest,onBack} from '../stage/hill'
import {bed,below as under,den,denWood,drum,drumFrame,drumRopes,drumSkin,hearth,hollowPlates,hollowStones,landing,shelf,steps,walls,well} from '../stage/hollow'
import type {Isle} from '../stage/island'
import {likeness} from '../stage/likeness'
import type {Gate} from './gate'

// What is behind the temple door. Upstairs a fire and three flowers that only
// open in the dark teach him what a shadow can do. Downstairs there is one with
// teeth, as high as a house. And then he meets the one it belongs to.
export const hallFire=new V(0,crest.y,2.9)
const light=hallFire.clone().setY(crest.y+.98)
export const bells=[{id:'bellWest',at:new V(-2.75,crest.y+1.28,-4.96)},{id:'bellEast',at:new V(2.85,crest.y+1.42,-4.96)},{id:'bellHigh',at:new V(.15,crest.y+2.72,-4.96)}].map(o=>({...o,out:new V(0,0,1),size:.45}))
/** How the shadow behaves: it prowls, takes a deep breath, and roars. */
/** When her outline is drawn while the lens looks down at her. */
const mothered={span:13.6,from:3.6,to:7.8,fade:9.4}
export const round={span:6.6,breath:3.5,roar:4.6,end:6.0}
const say=(text:string)=>({who:'grape' as const,name:'Zilly',text}),pip=(text:string)=>({who:'pip' as const,text})
export class Hollow implements Part<Place>{
   readonly play:ShadowPlay
   readonly zilly:Zilly
   readonly bells:NightBells<Place>
   /** What she looks like, for whoever is high enough. */
   readonly likeness=new Drawn(likeness())
   readonly falls:Rockfall<Place>
   private readonly stones:T.InstancedMesh
   private readonly dust:T.InstancedMesh
   private readonly pose=new T.Object3D()
   private clock=0
   private readonly cave:T.Object3D[]
   /** The stair behind the temple door is the only way in, for the eye as well. From the shore there is nothing of the cave to
    * be seen, and only with the door open does somebody up in the air look down that stair. */
   seen(from:V){const far=from.y>crest.y-.5&&this.has('hallOpen')?120:20;for(const o of this.cave)o.userData.viewDistance=far}
   constructor(readonly r:Run,readonly isle:Isle,readonly fires:Fires<Place>,readonly gate:Gate){
      const {site}=isle,{u}=site,play=this.play=new ShadowPlay(u,{at:hearth,look:new V(0,5.0,8.6),fov:66,power:4.6}),cave=caveOf(u,play),stone=ruinOf(u,.8),y=crest.y
      // ------------------------------------------------------- walls and floors
      const shell=site.set(cavern({...walls,under:(x,n)=>body.at(x,n)-.95},cave,'The hollow of the hill'));shell.userData.indoors=true
      const floor=site.show(bed.mesh(cave,(_x,_n,_y,out)=>{out.u=0;out.v=0;out.mask=[.9,1,.3]},'Floor of the hollow',80,(x,n)=>Math.hypot(x/walls.ax,n/walls.an)>1.01))
      const m=new Mason(41,[0x8a7f98,0x978aa0,0x7d728e,0x90849c]);hollowStones(m)
      drumFrame(m)
      const upstairs=new Mason(43,[0x8a7f98,0x978aa0,0x7d728e,0x90849c])
      upstairs.block(new V(hallFire.x,y+.05,hallFire.z),new V(.42,.12,.42),{round:.06,cells:3})
      for(const [x,n] of [[-3.7,-1.0],[3.7,-1.0],[-3.7,2.6],[3.7,2.6]] as const)upstairs.column(new V(x,y-.06,-n),.33,3.76,{turn:x+n})
      site.set(upstairs.mesh(stone,'Pillars of the hall'))
      const inner=site.set(m.mesh(stone,'Inside the hill'));site.set(hollowPlates())
      const wood=new Draft();denWood(wood);site.set(wood.mesh(giantBarkOf(u),'The log he roars into'))
      const ropes=new Draft();drumRopes(ropes);const tied=site.show(ropes.mesh(bronzeOf(u),'Pegs and ropes'))
      site.set(drumSkin().mesh(skinOf(u),'The skin of the drum'))
      this.cave=[shell,floor,inner,tied];for(const o of this.cave)o.userData.viewBox=new T.Box3(new V(-12.6,-3,-9.4),new V(12.6,17.5,9.4))
      this.seen(new V())
      const bronze=new Draft();fireBowl(bronze,hallFire.clone().setY(y+.16),.95);site.set(bronze.mesh(bronzeOf(u),'Bowl in the hall'))
      fires.add({bowls:[{id:'hallFire',at:hallFire.clone().setY(y+.16+rim*.95),size:.95,source:true},{id:'denFire',at:new V(hearth.x,1.20,hearth.z),size:1.05,source:true,reach:1.0}]})
      // Two halves of a floor that slip under the rest of it.
      for(const s of [-1,1]){
         const half=new T.Group(),d=new Mason(70+s,[0x8a7f98,0x978aa0]),long=(well.n1-well.n0)/3
         for(let i=0;i<3;i++)d.block(new V(0,-.13,-(i-1)*long),new V(well.half/2-.008,.13,long/2-.006),{round:.045,cells:4,yaw:d.r(-.006,.006)})
         half.add(d.mesh(stone,'Slab'));half.name='Floor of the hall'
         const shut=new V(s*well.half/2,y+.05,-(well.n0+well.n1)/2)
         r.trail.add(new Slider<Place>(r,site.mover(half),{shut,open:shut.clone().add(new V(s*(well.half+.02),0,0)),sink:.36,when:()=>this.has('hallOpen'),seconds:3.4}))
      }
      this.bells=r.trail.add(new NightBells<Place>(u,r,light,bells,{tones:[64,67,71],all:()=>this.unlock()}));site.show(this.bells.root,true)
      // ------------------------------------------------------------- downstairs
      this.zilly=new Zilly(u);this.zilly.root.position.copy(den);this.zilly.root.scale.setScalar(1.04);site.show(this.zilly.root,true)
      play.cast(this.zilly.root,inner);site.show(this.likeness.mesh,true)
      this.falls=r.trail.add(new Rockfall<Place>(r,{many:4,top:at=>Math.min(walls.top-1.1,body.at(at.x,-at.z)-2.6),spot:(near,k)=>{
         // One where he is, and others where he may be going.
         const on=[...steps,...shelf],i=on.reduce((a,o,j)=>Math.hypot(o.x-near.x,-o.n-near.z)<Math.hypot(on[a].x-near.x,-on[a].n-near.z)?j:a,0),o=on[(i+[0,2,-1,3][k]+on.length)%on.length]
         if(!k&&Math.hypot(o.x-near.x,-o.n-near.z)>1.6)return
         return k?new V(o.x,o.y,-o.n):new V(near.x,o.y,near.z)
      }}))
      const many=(seed:number,detail:number,n:number,name:string)=>{const o=new T.InstancedMesh(cobble(seed,{detail}),loose,n);o.name=name;o.frustumCulled=false;o.count=0;o.userData.loose=o.userData.noClip=true;return site.show(o,true)},loose=material(u,cobblePaint)
      this.stones=many(4,6,10,'Loose stones');this.dust=many(9,1,48,'Dust')
      this.reset()
   }
   private has(id:string){return this.r.journal.flags.has(id)}
   get met(){return this.has('zilly')}
   /** Is he in the cave itself, with the hill over his head? The stairs outside lead up right above it. */
   get below(){const {p}=this.r.hero;return p.y<crest.y-1.2&&under(p.x,-p.z,p.y,onBack(p.x,-p.z))!==undefined}
   reset(){this.clock=0}
   private unlock(){
      const {r}=this,{hero:h,trail}=r
      r.cue('levelComplete',new V(0,crest.y,0));trail.ember=0
      // He steps aside while the lens looks at the flowers, and the floor goes from in front of him.
      h.set(new V(-2.9,crest.y+.05,-.4),Math.PI/2)
      trail.show({id:'hall',span:6.2,glide:true,cut:true,keys:[key(0,new V(2.6,crest.y+2.1,1.2),new V(-.1,crest.y+1.9,-4.9),52,true),key(1.7,new V(2.7,crest.y+2.3,1.5),new V(0,crest.y+1.7,-4.9),52),
         key(3.0,new V(3.0,crest.y+3.0,2.4),new V(-.4,crest.y-.3,-1.2),58),key(6.2,new V(1.7,crest.y+2.9,3.2),new V(-.2,crest.y-1.4,-1.0),58)]},()=>r.speak('A tiny flame, and a shadow as big as the wall! There is a stair under the floor.',4.8))
      r.journal.flags.add('hallOpen');r.dirty=true
   }
   /** 0 to 1: how wide the mouth is, and how big he makes himself. */
   private get roar(){const s=this.clock%round.span;return smooth(round.roar-.06,round.roar+.16,s)*smooth(round.end,round.end-.34,s)}
   private get big(){const s=this.clock%round.span;return smooth(round.breath,round.roar-.1,s)*smooth(round.span,round.end-.1,s)}
   get objective(){
      const {r}=this,{p}=r.hero,y=crest.y
      if(!this.has('hallOpen'))return p.z<4.4&&p.z>-5&&Math.abs(p.x)<5&&p.y>y-.5?{at:bells.find(b=>!this.has(b.id))!.at,hint:this.has('bellWest')&&this.has('bellEast')?'And now the highest one':'Let your shadow fall on the night bells'}:{at:new V(0,y,4.2),hint:'Into the temple'}
      if(!this.met){
         if(!this.below)return p.y>y-1&&(p.z>5||Math.abs(p.x)>5||p.z<-5)?{at:new V(0,y,4.2),hint:'Into the temple'}:{at:new V(0,landing.y,-landing.n0),hint:'Down the stair'}
         const high=r.hero.stood>3.4
         return {at:high&&p.x<4.5?new V(shelf.at(-1)!.x,shelf.at(-1)!.y,-shelf.at(-1)!.n):den,hint:high?'Along the wall, past the shadow':'Who is behind the shadow?'}
      }
      if(!this.has('vines'))return {at:r.book.get('tablet').at,hint:'Learn the song of the drum in the village'}
      if(!r.journal.carries('boots'))return {at:r.book.get('bootsChest').at,hint:'The little shrine beside the temple'}
      return {at:r.book.get('heartDrum').at,hint:'Play the Vine Drum'}
   }
   prompt(o:Place){
      if(o.kind!=='drum')return undefined
      return !this.met?'':this.r.jan.song?'':this.r.jan.inTune?'Play the Vine Drum':'Listen'
   }
   use(o:Place){
      if(o.kind!=='drum')return false
      const {r}=this
      if(r.jan.inTune)r.teaching=true
      else{r.cue('heartbeat',o.at);r.speak(this.has('vines')?'If somebody gets up when this drum sounds, I want wings on your feet. The little shrine beside the temple!':'Boom… ba-boom. So faint! It has a song, and the Echo Tablet in the village must know it.',5.4)}
      return true
   }
   step(dt:number){
      const {r}=this,{trail,hero:h}=r,{p}=h
      if(this.below&&!r.chat){
         const s=this.clock%round.span;this.clock+=dt;const n=this.clock%round.span
         if(!this.met&&s<round.roar&&n>=round.roar){
            r.cue('roar',den)
            if(p.y>2.1&&!trail.busy)this.falls.shake()
         }
      }
      if(this.below&&beats(r.t-dt,r.t))r.cue('heartbeat',new V(0,1,-drum.n))
      if(trail.busy||r.chat||r.down>0||r.spill)return
      if(this.below&&!this.has('seen:shadow')&&h.grounded&&p.z>3.2&&p.y>6.6){
         r.journal.flags.add('seen:shadow');r.dirty=true;this.clock=round.breath-1.2
         trail.show({id:'shadow',span:6.4,glide:true,cut:true,keys:[key(0,new V(-.9,10.2,.6),new V(-.2,7.6,7.6),58),key(2.6,new V(-1.7,8.95,1.3),new V(-.7,6.0,8.4),66),key(6.4,new V(-1.8,8.8,1.7),new V(-.7,5.9,8.4),66)]},()=>r.speak('T-t-that is the monster! As big as a house! … But it only ever stays on that wall.',5.4))
      }
      if(!this.met&&p.y<2&&p.z<4.4&&Math.hypot(p.x-den.x,p.z-den.z)<5.2&&h.grounded)this.reveal()
   }
   // Two shadows on one wall, and then the lens looks down.
   private reveal(){
      const {r}=this,{trail,hero:h}=r
      h.set(new V(-.80,bed.at(-.80,-.95),.95),Math.atan2(.8,-.97));this.clock=round.breath-.6;trail.ember=0
      trail.show({id:'zilly',span:10.4,glide:true,cut:true,keys:[key(0,new V(-.3,3.4,2.3),new V(-.5,5.6,8.6),68,true),key(2.6,new V(-.3,3.3,1.6),new V(-.5,5.4,8.6),68),
         key(5.6,new V(.75,3.5,-6.1),new V(-.05,3.9,5),60),key(7.2,new V(.8,3.3,-5.7),new V(-.1,3.6,5),58),key(8.6,new V(1.35,2.4,-2.2),new V(-.30,1.75,.5),52),key(10.4,new V(1.75,2.05,-.6),new V(-.36,1.70,.45),46)]},()=>this.talk())
   }
   private talk(){
      const {r}=this
      r.journal.flags.add('met:zilly');r.dirty=true
      this.chat([say('ROOOAAAR! I am HUGE! I have a thousand teeth! Go aw… eep.'),pip('You go up to his belt.'),
         say('…You looked behind the shadow. Nobody ever looks behind the shadow.'),say('I made myself big so that nobody would step on her.'),pip('On whom? Little one, where is your mama?'),say('You are standing on her.')],()=>this.mother())
   }
   private chat(lines:Chat['lines'],then:()=>void){const {r}=this;r.hero.yaw=Math.atan2(den.x-r.hero.p.x,den.z-r.hero.p.z);r.sayFor=0;r.chat={p:den.clone(),tall:1.0,tone:79,age:0,saying:0,lines,then}}
   // The hill from above, as nobody has seen it for a thousand years.
   private mother(){
      const {r}=this
      r.cue('heartbeat',r.hero.p)
      r.trail.show({id:'mother',span:mothered.span,glide:true,cut:true,keys:[key(0,new V(-6,24,40),new V(0,10,4),50,true),key(3.0,new V(-6,74,56),new V(1,0,-2),52),key(5.0,new V(0,128,34),new V(1,0,-3),54),key(9.4,new V(2,130,28),new V(1.5,0,-4),54),key(9.42,new V(13.4,6.0,-58.2),new V(8.8,3.5,-48.6),46,true),key(13.6,new V(8.7,3.2,-61.9),new V(8.4,3.4,-50),46)]},()=>
         this.chat([pip('The hill. The HILL is your mama?'),say('Grapezilla! She only lay down for a nap. Then somebody built a temple on her. She did not mind. She had the drum: boom… ba-boom.'),
            say('But then it got so quiet. Something grey and sad crept up to her to sleep as well, and it has tied knots into her dream. I can hardly hear her heart.'),
            say('This is the drum. It wants its song back. And all I can do is roar.')],()=>{
               r.journal.flags.add('zilly');r.dirty=true;r.cue('checkpoint',den)
               r.speak(this.has('vines')?'We know that song! To the big drum, behind the fire.':'A song for the drum… The elders in the village have an Echo Tablet!',5.4)
            }))
   }
   draw(t:number,dt:number,eye:V){
      const {zilly,r,falls,stones,dust,pose}=this,{p}=r.hero,met=this.met||this.has('met:zilly'),scene=r.trail.scene?.id==='zilly',near=eye.distanceToSquared(den)<30*30
      beat.value=pulse(r.t)
      const high=r.trail.scene?.id==='mother'?r.trail.scene.age:0
      this.likeness.show(high?smooth(mothered.from,mothered.to,high):0,high<mothered.fade?1:0,beat.value)
      zilly.root.visible=near
      if(near){
         // Before he is found out he stands sideways to the fire: that way his shadow has teeth.
         const found=met||scene&&r.trail.scene!.age>7.0,turn=met&&!r.chat&&p.distanceTo(den)<6?Math.atan2(p.x-den.x,p.z-den.z):r.chat||found?Math.atan2(p.x-den.x,p.z-den.z):-Math.PI/2+.16*Math.sin(t*.7)
         const now=zilly.root.rotation.y;zilly.root.rotation.y=found&&scene&&r.trail.scene!.age<0?turn:damp(now,now+Math.atan2(Math.sin(turn-now),Math.cos(turn-now)),found?7:4,dt)
         const talking=r.chat?.line?.name==='Zilly'&&r.chat.saying<.3+r.chat.line.text.length*.034?1:0,head=new V(p.x,p.y+1.0,p.z),song=r.jan.song
         zilly.pose({t,look:met||found?head:undefined,roar:found?0:this.roar,big:found?0:.35+.65*this.big,talk:talking,shy:scene&&found?smooth(9.4,7.0,r.trail.scene!.age):0,glad:song?1:met&&!r.chat?.18:0})
      }
      let n=0,k=0
      for(const s of falls.stones){
         const h=Rockfall.height(s),gone=s.landed>=0?clamp((s.age-s.landed)/1.2):0
         pose.position.copy(s.at);pose.position.y+=h+s.size*.6;pose.rotation.set(s.turn+s.age*3*(s.age>warning&&s.landed<0?1:0),s.turn*2,s.age);pose.scale.set(s.size*1.1,s.size*.85,s.size).multiplyScalar(s.age<0?0:1-gone);pose.updateMatrix();if(n<10)stones.setMatrixAt(n++,pose.matrix)
         const f=Rockfall.dust(s)
         for(let i=0;i<4&&k<48&&f>0;i++){const q=(s.age*.9+i*.27)%1,a=i*2.4+s.turn;if(s.landed<0)pose.position.set(s.at.x+.10*Math.cos(a),mix(s.top,s.at.y+.05,q*q),s.at.z+.10*Math.sin(a));else pose.position.set(s.at.x+Math.cos(a)*(.2+.7*(1-f)),s.at.y+.12+.28*(1-f),s.at.z+Math.sin(a)*(.2+.7*(1-f)));pose.rotation.set(a,a,0);pose.scale.setScalar((s.landed<0?.035+.02*(i%2):.10*f)*Math.min(1,f*3));pose.updateMatrix();dust.setMatrixAt(k++,pose.matrix)}
      }
      stones.count=n;dust.count=k;stones.visible=n>0;dust.visible=k>0;stones.instanceMatrix.needsUpdate=dust.instanceMatrix.needsUpdate=true
   }
   /** What of the fire reaches the wall and whoever walks along it. */
   glow(fires:readonly T.Vector4[],t:number){
      const {p}=this.r.hero;if(!this.below||p.z<3)return
      const f=fires[3];f.set(p.x*.45,Math.min(p.y+.2,7),p.z-2.6,2.6*(1+.08*Math.sin(t*7.3)))
   }
}
