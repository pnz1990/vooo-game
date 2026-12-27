import * as T from 'three'
import {key} from '../../src/camera/scenes'
import {leaves} from '../../src/art/foliage'
import {bough} from '../../src/environment/jungle'
import type {Mover} from '../../src/gameplay/matter'
import type {Part} from '../../src/gameplay/parts'
import {skirt,surge,veil} from '../../src/environment/spout'
import {steam} from '../../src/render/steam'
import {Yarn,type Tangle} from '../../src/gameplay/yarn'
import {V,clamp,damp,mix,smooth} from '../../src/math'
import {Mama,browAt,noseAt} from '../actors/mama'
import {tangles,type Place} from '../game/places'
import type {Run} from '../game/run'
import {Homecoming} from './homecoming'
import {violet} from '../render/paints'
import {giantBarkOf} from '../../src/render/wildwood'
import {roused} from '../render/hide'
import {crest,standing} from '../stage/hill'
import {drum} from '../stage/hollow'
import type {Isle} from '../stage/island'

// The song goes into the drum, and she gets up. But her eyes are shut: she walks
// in her sleep, with the temple on her back, and she walks towards the village.
// Something grey has tied five knots into her dream. He unravels them, one after
// the other, on her back, her tail, her neck, and at last between her eyes.
const pace=4.6,notes=[64,64,65,64,67]
/** So far she has to get up out of the lake until she stands on the bed of it, and so long one sees her there. */
const deep=13.4,lake=10.6,up=[1.0,6.0] as const,round=.72
/** Where he stands when it begins, and where whoever falls comes back to. */
export const stage=new V(0,crest.y+.05,7.4)
interface Bough{x:number;lane:number;spin:number;warned:boolean}
export class Colossus implements Part<Place>{
   readonly mama:Mama
   readonly yarn:Yarn<Place>
   readonly neck:Mover
   readonly tail:Mover[]
   readonly boughs:Bough[]
   private readonly branches:T.Group[]
   /** How far she has got up, how far her head is up, how wide her eyes are open. */
   rise=0;lift=0;open=0
   gone=0;stride=0;private toss=0;private shaken=false;thump=0;private drip=0;private drops=0
   private ending=false
   /** The water that runs off her when she gets up, and the waves she makes. */
   private readonly flood=new T.Group()
   private readonly off:ReturnType<typeof skirt>
   private readonly waves:ReturnType<typeof surge>[]
   private readonly threads:{at:V;of:T.Object3D;o:ReturnType<typeof veil>}[]
   private readonly spray={value:new Float32Array(16)}
   readonly home:Homecoming
   constructor(readonly r:Run,readonly isle:Isle){
      const {site}=isle,{u}=site,m=this.mama=new Mama(u)
      m.root.visible=false;m.root.traverse(o=>{o.userData.aloft=true;o.userData.loose=true});site.show(m.root,true)
      this.off=skirt(u,m.rim,17);m.root.add(this.off.mesh);this.waves=[surge(u,m.rim,.9),surge(u,m.rim,.55),surge(u,m.rim,.4,.14)];this.flood.add(...this.waves.map(w=>w.mesh));
      this.threads=([[m.neck,6,-1.2,2.6],[m.neck,10.5,1.9,2.4],[m.neck,14.8,4.9,2.2],[m.neck,18.6,7.2,1.6]] as const).map(([of,x,y,w])=>{const o=veil(u,15,w*1.5,.16,.42);this.flood.add(o.mesh);return {at:new V(x,y,0),of,o}})
      const n=this.spray.value.length;this.flood.add(steam(u,Array.from({length:n},(_,i)=>{const q=m.rim[Math.floor(i/n*m.rim.length)];return {at:new V(q.x*1.06,.2,q.z*1.08),rise:4.4+i%3,size:3.4,drift:new V(q.x*.16,0,q.z*.2),puffs:5,pace:.34,ink:0xe9f3fb,power:.34}}),'Spray round her',this.spray));this.flood.name='The waves she makes';m.root.userData.unmoved=this.flood.userData.unmoved=true;this.flood.visible=this.off.mesh.visible=false
      this.flood.traverse(o=>{o.userData.aloft=o.userData.loose=o.userData.noClip=true});site.show(this.flood,true)
      const flesh=/^(Neck|Plate|Head|Grapes)$/
      this.neck=site.matter.mover(m.neck,o=>flesh.test(o.name))
      this.tail=m.tail.map((g,i)=>site.matter.mover(g,o=>/^(Tail|Plate)$/.test(o.name)&&(o.parent===g||i===2)))
      const at=(o:T.Object3D,p:V)=>o.localToWorld(p.clone()),tip=new V(-6.4,2.1,0),nape=new V(13.4,11.95,0)
      // Round the outside of the four piers. Most of the points lie at the corners, where the rope bends. There the piers
      // themselves are in his way: a hand's breadth more, and he would not get past the stump beside the stairs.
      const round_=(x:number,z:number,sharp:number)=>(a:number)=>{const c=Math.cos(a),s=Math.sin(a),k=Math.pow(Math.pow(Math.abs(c/x),sharp)+Math.pow(Math.abs(s/z),sharp),-1/sharp);return new V(c*k,0,s*k)}
      const lies=round_(6.52,6.17,34),loop=(a:number)=>lies(a+.18*Math.sin(4*a)),stop=round_(6.55,6.1,7)
      const early=()=>this.up&&!r.trail.scene,three=()=>['knotDoor','knotTail','knotTemple'].every(k=>this.has(k))
      const knots:Tangle[]=[
         {id:'knotDoor',long:5,size:.52,at:()=>new V(0,crest.y+.62,8.7),when:early},
         {id:'knotTail',long:20,size:.60,at:()=>at(m.tail[2],tip),when:early},
         {id:'knotTemple',long:1.3,size:.62,at:()=>new V(0,crest.y+1.15,-.5),end:new V(-6.35,crest.y+.95,4.0),post:{at:new V(0,crest.y,-.5),radius:5.6,way:1,loop,stop,far:8.5},when:early},
         {id:'knotNeck',long:19,size:.62,at:()=>at(m.neck,nape),when:()=>early()&&three()&&this.lift>.95},
         {id:'knotBrow',long:10.4,size:.80,at:()=>at(m.head,browAt).setY(at(m.head,browAt).y+.45),when:()=>early()&&this.has('knotNeck')}
      ]
      this.yarn=r.trail.add(new Yarn<Place>(u,r,knots,{untied:(_k,i)=>this.untied(i),taken:k=>this.taken(k),there:()=>this.up}));site.show(this.yarn.root,true)
      // Nobody climbs in over the ropes in the door.
      for(let i=-5;i<=5;i++)r.floor.add({x:i*.34,z:5.72,radius:.12,bottom:crest.y-.3,top:crest.y+4,smallProp:true,when:()=>this.up&&!this.has('knotTemple')})
      const leaf=leaves(u,violet),limbs=[31,47].map(seed=>bough(seed))
      this.boughs=[{x:38,lane:7.9,spin:0,warned:false},{x:68,lane:-8.2,spin:1,warned:false}]
      this.branches=limbs.map(o=>{
         const g=new T.Group(),wood=new T.Mesh(o.wood,giantBarkOf(u)),green=new T.Mesh(o.leaves,leaf.colour);green.customDepthMaterial=leaf.cutout;g.add(wood,green);g.name='A bough that brushes over her back'
         g.traverse(m=>{m.userData.loose=m.userData.noClip=m.userData.aloft=true});g.visible=false;return site.show(g,true)
      })
      r.fires.full=()=>this.up
      this.home=r.trail.add(new Homecoming(r,isle,this))
      this.reset()
   }
   private has(id:string){return this.r.journal.flags.has(id)}
   /** She walks, and he is on her back. */
   get up(){return this.has('songGate')&&!this.has('mama')&&this.rise>0}
   get awake(){return this.has('mama')}
   get busy(){return false}
   get left(){return this.yarn.left}
   private solid(on:boolean){for(const m of [this.neck,...this.tail])m.on=on}
   private stand(on:boolean){standing.up=on;this.solid(on);this.mama.root.visible=on;roused.value=on?1:0;this.wade(0);this.flood.visible=this.off.mesh.visible=false}
   /** So many metres she has got up out of the lake, while the valley is still there round her. Her head is no rock on the shore any more. */
   private wade(high:number){const {heave,bed,hill}=this.isle;hill.head.visible=!high;this.mama.root.position.y=high;heave.raise(high);bed.raise(high?-9:0)}
   reset(){
      const on=this.has('songGate')&&!this.has('mama')
      this.rise=on?1:0;this.ending=false;this.open=0;this.toss=0
      this.lift=['knotDoor','knotTail','knotTemple'].every(k=>this.has(k))?1:0;this.boughs.forEach((b,i)=>{b.x=38+i*30;b.warned=false})
      this.stand(on);this.move(0);for(const m of [this.neck,...this.tail])m.place()
      if(on){const {hero}=this.r;hero.set(stage.clone(),0)}
   }
   get objective(){
      const {r}=this,{p}=r.hero,k=this.yarn.held
      if(k>=0){const id=this.yarn.knots[k].id;return {at:id==='knotTemple'?new V(p.z*1.2,p.y,-p.x*1.2):id==='knotBrow'?this.nose(6):id==='knotDoor'?new V(p.x<0?-9:9,crest.y,6.8):new V(id==='knotTail'?-9:8,crest.y,0),
         hint:id==='knotTemple'?'Round the temple with the thread':id==='knotBrow'?'Over the tip of her nose':'Pull, away from the knot'}}
      const next=tangles.filter(id=>!this.has(id)&&(this.yarn.knots.find(o=>o.id===id)!.when?.()??true)).map(id=>r.book.get(id).at).sort((a,b)=>a.distanceToSquared(p)-b.distanceToSquared(p))[0]
      return {at:next??this.mama.neck.localToWorld(new V(18,14,0)),hint:'Untie the knots in her dream'}
   }
   nose(more=0){return this.mama.head.localToWorld(noseAt.clone().add(new V(0,0,more)))}
   prompt(o:Place){return o.kind==='knot'?this.up?this.yarn.prompt(o):'':undefined}
   use(o:Place){return o.kind==='knot'&&this.up?this.yarn.use(o):false}
   private taken(k:Tangle){
      const {r}=this
      if(k.id==='knotTemple')r.speak('It is wound round the whole temple! Round we go, and mind the boughs.',4.6)
      else if(k.id==='knotNeck')r.speak('That tickles her. Hold up the shield when she shakes herself!',4.6)
      else if(k.id==='knotBrow')r.speak('The last one, and it is a tight one. Over her nose, and do not let go!',4.6)
      else r.trail.once('yarn','Now walk away with it, and it comes undone.',4)
   }
   private untied(i:number){
      const {r}=this,done=5-this.left
      r.cue('bossHit',this.yarn.knots[i].at(),notes[done-1],done-1);r.cue('heartbeat',r.hero.p)
      if(i===4){this.wake();return}
      if(done===3)r.speak('Boom… ba-boom! She lifts her head. Up her neck!',4.6)
      else if(i===3)r.speak('One left. Right between her eyes!',4.2)
      else r.speak(['','Something in her dream has come undone. Four more!','Boom. Three more!'][done]??'Boom!',3.6)
   }
   // ------------------------------------------------------- how she gets up
   rouse(){
      const {r}=this,{trail,hero:h}=r,d=new V(0,drum.y,-drum.n),at=(x:number,y:number,z:number)=>new V(x,y,z).add(d)
      r.cue('heartbeat',h.p);trail.ember=0;h.set(new V(-.9,drum.y+.02,-drum.n+2.5),Math.PI-.3)
      trail.show({id:'drum',span:4.2,glide:false,keys:[key(0,at(1.5,2.5,5.9),at(-.2,.75,.3),52,true,[at(1.5,2.5,5.9),at(-.8,.75,.3)]),key(4.2,at(1.1,1.7,4.7),at(-.2,.95,.2),46,false,[at(1.4,2.2,5.6),at(-.85,.85,.2)])],shake:t=>.02*Math.max(0,Math.sin(t*3.7))**6*(1+t)},()=>{
         r.cue('bossWake',new V(0,8,0));r.cue('grind',h.p)
         trail.show({id:'stir',span:4.0,glide:false,keys:[key(0,new V(13,2.7,43),new V(-1,8,2),50,true),key(4.0,new V(12.2,2.9,40),new V(-1,9.4,2),47)],shake:t=>.012+.05*smooth(.6,3.4,t)},()=>this.getUp())
      })
   }
   private getUp(){
      const {r}=this,{trail,hero:h}=r
      this.rise=.0001;this.mama.root.visible=this.flood.visible=this.off.mesh.visible=true;h.set(stage.clone(),0);r.cue('bossLand',h.p);r.cue('roar',h.p,.5)
      // First from the shore, where one has just been looking. Then her face. And then she is on her way.
      const shore=new V(12.2,2.9,40),off=new V(10.4,3.5,51),face=(x:number,y:number,z:number)=>new V(x,y,z).applyAxisAngle(new V(0,1,0),-round).add(new V(17.4+22.3*Math.cos(round),deep+1.3,22.3*Math.sin(round))),near=face(11.3,1.9,20),by=face(10.6,1.5,18.6)
      // On an upright screen her head comes first, and the hill behind it may leave the picture.
      trail.show({id:'rise',span:16.2,glide:false,keys:[
         key(0,shore,new V(-1,9.4,2),47,true),key(6.8,off,new V(11,16.5,0),68,false,[off,new V(19,15,0)]),
         key(6.82,near,face(-6.7,.3,0),46,true,[near,face(-2.6,.3,0)]),key(lake,by,face(-4.9,.5,0),44,false,[by,face(-1.6,.5,0)]),
         key(lake+.02,new V(-31,25,21),new V(24,3,-1),50,true),key(16.2,new V(-23,21,16),new V(32,4,-1),48,false,[new V(-24,21.6,17),new V(26,4,-1)])
      ],shake:t=>t<7?.012+.07*smooth(.4,1.6,t)*smooth(6.6,4.2,t):.05*this.thump},()=>{
         this.leave();r.journal.flags.add('seen:rise');r.dirty=true
         r.speak('She is walking! And her eyes are shut. She walks in her sleep, straight towards the village!',5.4)
      })
   }
   /** Out of the valley, up over the trees. */
   private leave(){this.rise=1;if(!standing.up)this.stand(true)}
   // ------------------------------------------------------------- every step
   private move(dt:number){
      const {r,mama}=this,scene=r.trail.scene?.id==='rise'?r.trail.scene.age:undefined
      if(scene!==undefined&&scene>=lake)this.leave()
      else if(scene!==undefined){
         const k=this.rise=Math.max(.0001,smooth(...up,scene));this.wade(deep*k)
         // The moss comes off her, and what looked like pebbles are scales.
         roused.value=smooth(1.6,5.6,scene)
         // The water runs off her on all sides, first in sheets, then in threads.
         this.off.thick.value=.17*smooth(up[0],up[0]+.6,scene)-.42*smooth(3.0,lake-1.2,scene);this.off.span.y=99
         this.waves.forEach((w,i)=>{const f=clamp((scene-up[0]-.1-i*1.5)/5.2);w.mesh.visible=f>0&&f<1;w.mesh.scale.set(1+.9*f,smooth(0,.12,f)*(1-f)*1.4,1+1.25*f);w.ebb.value=smooth(1,.35,f)})
         if(scene>up[0]&&scene<8){this.drip-=dt;if(this.drip<0){this.drip=.09;this.drops=(this.drops+1)%97;const a=this.drops*2.4;r.cue('splash',new V(Math.cos(a)*24*(.8+.2*Math.sin(a*7)),0,Math.sin(a)*17.5))}}
      }
      const valley=scene!==undefined&&scene<lake
      const go=scene!==undefined?smooth(lake-.6,lake+.9,scene):this.ending?0:1
      this.gone+=dt*pace*go;const was=this.stride;this.stride+=dt*1.42*go
      if(go&&Math.floor(this.stride/Math.PI*2)!==Math.floor(was/Math.PI*2)&&!r.trail.busy){this.thump=1;r.cue('thud',new V(r.hero.p.x,crest.y-14,r.hero.p.z))}
      this.thump=damp(this.thump,0,5,dt)
      this.lift=damp(this.lift,['knotDoor','knotTail','knotTemple'].every(k=>this.has(k))?1.0001:0,1.4,dt)
      const shake=this.shake
      if(valley){
         const {spray,threads}=this,s=scene!;spray.value.fill(smooth(1.2,2.6,s)*smooth(9.6,5.8,s))
         // It hangs straight down from her neck, whichever way that goes.
         threads.forEach(({at,of,o},i)=>{of.localToWorld(o.mesh.position.copy(at));o.mesh.rotation.y=-round;o.mesh.visible=o.mesh.position.y>.6;o.thick.value=.30*smooth(2.2,3.2,s)-.62*smooth(4.4+i*.5,lake-.6,s)})
      }
      mama.pose({t:r.t,stride:this.stride,step:go,up:this.lift*this.rise,open:this.open,sway:mix(.35,1,go),turn:valley?round:0,dive:valley?smooth(5.7,1.7,scene!):0,look:this.open>.3&&r.trail.scene?.id!=='wake'||(r.trail.scene?.age??0)>2.6?r.hero.p:undefined,lower:shake?.35*Math.sin(r.t*21):0,talk:r.chat?.line?.name==='Grapezilla'&&r.chat.saying<.4+r.chat.line.text.length*.034?1:0})
   }
   /** She shakes herself because it tickles: how hard just now, from 0 to 1. */
   private get shake(){return this.toss>4.2&&this.toss<5.1?Math.sin((this.toss-4.2)/.9*Math.PI):0}
   before(dt:number){
      if(standing.up||this.r.trail.scene?.id==='rise')this.move(dt)
   }
   step(dt:number){
      const {r,yarn}=this,{hero:h}=r;if(!this.up)return
      // While he pulls at her neck she shakes herself now and then. One sees it coming.
      if(yarn.held===3){
         const was=this.toss;this.toss+=dt
         if(was<3.1&&this.toss>=3.1){r.cue('tick',h.p);r.speak('She is about to shake herself. Shield!',1.6);this.shaken=false}
         if(this.shake>.4&&!this.shaken){this.shaken=true;r.cue('bossAttack',h.p);if(!h.guard&&h.p.x>19){yarn.drop();h.v.set(0,2.4,0);h.push.set(-3.2,0,(h.p.z<0?-1:1)*2.2);h.grounded=false;h.stun=.3;r.speak('She has shaken us off! It winds itself up again.',3)}}
         if(this.toss>5.6)this.toss=0
      }else this.toss=0
      if(!r.trail.busy)this.sweep(dt)
   }
   /** Boughs that come towards her as she walks, now on this side of the temple, now on that. */
   private sweep(dt:number){
      const {r}=this,{hero:h}=r
      // They are only in his way while he goes round with the thread.
      const on=this.yarn.held===2
      for(const [i,b] of this.boughs.entries()){
         if(!on&&b.x>30){b.x=Math.max(b.x,38+i*30);continue}
         b.x-=dt*(pace+3.2);b.spin+=dt
         if(b.x<-46){b.x=on?34+11*(i+1):60;b.lane=-b.lane;b.warned=false}
         if(!b.warned&&b.x<24&&Math.hypot(h.p.x,h.p.z)<11){b.warned=true;r.cue('swing',new V(14,crest.y+1,b.lane));r.trail.once('bough','A bough! Jump over it, or go to the other side of the temple.',3.6)}
         // A leap has a good quarter of a second to spare.
         if(Math.abs(h.p.x-b.x)<1.1&&Math.abs(h.p.z-b.lane)<2.4&&h.p.y<crest.y+.5&&h.p.y>crest.y-2&&h.immune<=0&&!h.guard){this.yarn.drop();r.hurt(new V(b.x+2,h.p.y,h.p.z))}
      }
   }
   // --------------------------------------------------------------- the end
   private wake(){this.ending=true;this.home.wake()}
   /** She lies in her lake again. */
   settle(){this.ending=false;this.rise=0;this.stand(false)}
   // ----------------------------------------------------------- the picture
   draw(_t:number,dt:number,eye:V){
      const {r,branches}=this;this.yarn.root.visible=this.up
      if(!standing.up){for(const b of branches)b.visible=false;return}
      this.mama.part(eye,dt)
      const scene=r.trail.scene
      this.open=scene?.id==='wake'?smooth(1.0,2.4,scene.age):this.ending?1:0
      this.boughs.forEach((b,i)=>{
         const g=branches[i];g.visible=!scene&&b.x<66;if(!g.visible)return
         // It bends as it drags along the stones, and springs up behind them.
         const near=Math.exp(-(((b.x-2)/9)**2));g.position.set(b.x,crest.y-.02+.10*Math.sin(b.spin*3.1)+.5*(1-near),b.lane);g.rotation.set(0,b.lane>0?0:Math.PI,(b.lane>0?1:-1)*(.10+.10*Math.sin(b.spin*2.3)));g.updateMatrixWorld()
      })
   }
}
