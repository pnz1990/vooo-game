import * as T from 'three'
import {container} from '../../berry/render/court'
import {key} from '../../src/camera/scenes'
import {Eye} from '../../src/cast/gaze'
import type {Chat} from '../../src/gameplay/folk'
import {finishAt} from '../../src/gameplay/guardian'
import type {Part} from '../../src/gameplay/parts'
import {V,clamp,damp,mix,noise,smooth} from '../../src/math'
import {hide} from '../../src/render/scales'
import {ink} from '../actors/mama'
import type {Place} from '../game/places'
import type {Run} from '../game/run'
import {skull,standing} from '../stage/hill'
import type {Isle} from '../stage/island'
import {ground} from '../stage/land'
import {pot} from '../stage/village'
import type {Colossus} from './colossus'

// The last knot is undone, and she opens her eyes. She has one foot in the air
// just then, and under it is the soup. After that she carries him home and lies
// down where she has always lain, and from now on the Nodding Rock looks back.
const say=(text:string)=>({who:'grape' as const,name:'Grapezilla',text}),pip=(text:string)=>({who:'pip' as const,text})
const soup=new V(pot.x,ground(pot.x,pot.n),-pot.n)
/** On her nose, between the nostrils and the brows. */
const shade=new T.Color(ink.dark),snout={x:skull.x,n:skull.n+1.6}
export class Homecoming implements Part<Place>{
   readonly gift:V
   private readonly seat:V
   private readonly eyes:Eye[]=[]
   private readonly foot:T.Object3D
   private readonly prize:ReturnType<typeof container>
   private readonly wisp:T.InstancedMesh
   private readonly pose=new T.Object3D()
   private open=0
   private since=0
   private landed=false
   constructor(readonly r:Run,readonly isle:Isle,readonly c:Colossus){
      const {site}=isle,{u}=site,on=(x:number,n:number)=>new V(x,isle.floor.surface(x,-n,40),-n)
      this.seat=on(snout.x,snout.n+2.9);this.gift=on(snout.x,snout.n-.3);r.jan.gift.copy(this.gift)
      const lid=hide(u,{size:1.6,moss:.30})
      for(const e of [-1,1]){
         const eye=new Eye(u,{size:1.42,iris:[0x3f8f5a,0xf2cf62],wide:.62,lid,lids:[-1.12,.58],ink:(c,y)=>c.set(ink.skin).lerp(shade,.18+.3*smooth(.2,-.6,y))})
         eye.root.position.set(skull.x+e*2.95,4.62,-(skull.n-.25));eye.root.rotation.y=Math.PI-e*.52;eye.root.visible=false;this.eyes.push(eye);site.show(eye.root,true)
      }
      this.foot=c.mama.legs[0].clone(true);this.foot.visible=false;this.foot.traverse(o=>{o.userData.aloft=o.userData.loose=o.userData.noClip=true;o.layers.enable(0)});site.show(this.foot,true)
      this.prize=container(u,r as never);site.show(this.prize.root,true);this.prize.root.visible=false
      // What is left of the grey dream: a little cloud, and it goes quietly.
      const w=this.wisp=new T.InstancedMesh(new T.IcosahedronGeometry(1,3),new T.MeshBasicMaterial({color:0x9a93ab,transparent:true,opacity:.20,depthWrite:false}),9)
      w.name='The grey dream';w.frustumCulled=false;w.count=0;w.userData.loose=w.userData.noClip=w.userData.noShade=w.userData.noMirror=w.userData.aloft=true;site.show(w,true)
   }
   private has(id:string){return this.r.journal.flags.has(id)}
   get awake(){return this.has('mama')}
   get objective(){
      if(!this.has('container'))return {at:this.gift,hint:'A heart, on the tip of her nose!'}
      return {at:this.gift,hint:'She is awake'}
   }
   reset(){this.open=this.awake?1:0;this.landed=false;this.foot.visible=false;this.since=0;this.r.awe=undefined;if(this.has('container')&&!this.has('home'))this.r.jan.picked=this.r.t}
   // ------------------------------------------------------------ the waking
   wake(){
      const {r,c}=this,at=(x:number,y:number,z:number)=>c.mama.head.localToWorld(new V(x,y,z)),nose=c.nose(-1.2)
      r.hero.set(new V(nose.x,r.floor.surface(nose.x,nose.z,40),nose.z),-Math.PI/2);this.since=r.t
      r.trail.show({id:'wake',span:5.2,glide:false,keys:[key(0,at(8.6,4.6,11.4),at(2.4,2.9,2.6),36,true),key(5.2,at(6.6,4.3,9.8),at(2.4,3.0,2.6),33)]},()=>this.step_())
   }
   /** One foot is still in the air. */
   private step_(){
      const {r}=this
      standing.up=false;this.c.mama.root.visible=false;this.foot.visible=true;this.landed=false;r.awe=soup.clone().setY(soup.y+7)
      const e=(x:number,y:number,z:number)=>soup.clone().add(new V(x,y,z))
      r.trail.show({id:'foot',span:7.2,glide:false,keys:[key(0,e(-3.6,1.5,8.8),e(-.3,2.5,-.3),54,true),key(1.5,e(-3.6,1.5,8.8),e(-.3,2.1,-.3),54),key(4.2,e(-2.9,1.15,6.3),e(-.35,1.6,-.4),48),key(7.2,e(-3.5,1.5,8.2),e(-.2,3.2,-.3),56)],
         shake:t=>.05*Math.exp(-Math.max(0,t-1.1)*3)*smooth(.9,1.1,t)},()=>{
         standing.up=true;this.c.mama.root.visible=true;this.foot.visible=false;r.awe=undefined;this.thanks()
      })
   }
   private lift(age:number){
      // Down she comes, and stops a hand above the rim. Wiggles her toes. Then, very carefully, up and away.
      const down=smooth(0,1.12,age),up=smooth(3.9,6.6,age)
      return {y:mix(17,2.02,Math.pow(down,.7))+.10*Math.exp(-Math.max(0,age-1.12)*4)*Math.sin((age-1.12)*22)*smooth(1.1,1.2,age)+15*up*up,x:4.5*up,roll:.05*Math.sin(age*7)*smooth(1.5,2,age)*smooth(3.6,3,age)}
   }
   private thanks(){
      const {head}=this.c.mama,shot={eye:head.localToWorld(new V(2.6,4.9,15.2)),look:head.localToWorld(new V(.1,2.2,3.4)),fov:46}
      this.chat([say('Oh! … Is that the village? Did I step on anybody?'),pip('Nearly on the soup! You have been walking in your sleep, with a temple on your back.'),
         say('Too big… too loud… I could not hear the drum any more. It was all so grey.'),say('There it is again. Boom… ba-boom. The Vine Drum. Now I can sleep without dreaming of nothing.'),
         say('I remember the whole jungle singing along. Thank you, little drummer.'),say('The Hush fell into the caves under the pastel cliffs. The crystals live there. But first: hold on. I am carrying you home.')],shot,()=>this.home())
   }
   private chat(lines:Chat['lines'],shot:Chat['shot'],then:()=>void){const {r}=this;r.sayFor=0;r.chat={p:this.c.nose(-5),tall:2.6,tone:43,age:0,saying:0,lines,shot,then}}
   // ----------------------------------------------------------- back in the lake
   private home(){
      const {r}=this,{journal:j,trail,hero:h}=r
      j.flags.add('mama');j.flags.add('memory');r.dirty=true;this.c.settle();this.open=0
      h.set(this.seat.clone().setY(this.seat.y+.05),0);h.safe.copy(this.seat);r.cue('bossLand',new V(0,0,0));r.cue('splash',new V(0,0,-24))
      // From before her nose: further west the leaves go up and down in the wind.
      const s=(x:number,y:number,n:number)=>new V(skull.x+x,y,-(skull.n+n))
      trail.show({id:'home',span:10.6,glide:false,keys:[key(0,new V(29,2.6,-60),new V(1,8,-6),52,true),key(4.4,new V(26,2.4,-61),new V(3,6.4,-20),50),key(4.42,s(2.2,4.8,11.8),s(.1,3.9,1.5),50,true),key(10.6,s(1.7,5.0,9.7),s(.1,4.2,1.5),48)],shake:t=>.07*Math.exp(-t*1.3)},()=>{
         r.speak('She lies just where she has always lain. Only now the Nodding Rock looks back at us!',5)
      })
   }
   step(){
      const {r}=this,{hero:h,journal:j}=r
      if(!this.awake||standing.up)return
      if(!j.flags.has('container')){
         if(!r.trail.scene&&Math.abs(h.p.y-this.gift.y)<1.2&&Math.hypot(h.p.x-this.gift.x,h.p.z-this.gift.z)<1.2){
            j.flags.add('container');j.hearts=j.maxHearts;r.jan.picked=r.t;r.dirty=true;r.cue('heartContainer',h.p);r.speak('A whole new heart! And it beats like a drum.',4)
         }
      }else if(!j.flags.has('home')&&r.jan.picked>0&&r.t-r.jan.picked>4.2&&h.grounded)finishAt(r,'headLight',r.book.get('headLight').at)
   }
   // ----------------------------------------------------------- the picture
   draw(t:number,dt:number,eye:V){
      const {r,eyes,foot,wisp,pose}=this,{scene}=r.trail,awake=this.awake&&!standing.up
      this.open=damp(this.open,awake&&(scene?.id!=='home'||scene.age>5.6)?1:0,scene?.id==='home'?2.2:4,dt)
      eyes.forEach(e=>{e.root.visible=awake;if(awake)e.pose(dt,this.open*((t*.19)%1<.025?0:1),r.hero.p)})
      if(foot.visible&&scene?.id==='foot'){
         const f=this.lift(scene.age);foot.position.set(soup.x+f.x-.9,soup.y+f.y+17.1,soup.z);foot.rotation.set(0,-Math.PI/2-.25,f.roll)
         if(!this.landed&&scene.age>1.1){this.landed=true;r.cue('thud',soup);r.cue('block',soup)}
      }
      this.prize.change(t,eye)
      // It rises out of the last knot, and drifts away over the trees.
      const age=r.t-this.since,on=this.since>0&&age<16&&standing.up;wisp.count=on?9:0;wisp.visible=on
      if(on){
         const from=this.c.mama.head.localToWorld(new V(0,5.2,3.2)),fade=smooth(0,1,age)*smooth(16,11,age)
         for(let i=0;i<9;i++){const a=i*2.4+t*.35,k=.55+.35*noise(i*3.1,2);pose.position.set(from.x+age*.5+Math.cos(a)*k*(.8+.05*age),from.y+age*.55+.35*Math.sin(t*.9+i),from.z-age*1.5+Math.sin(a)*k);pose.scale.setScalar(clamp(fade)*(.55+.4*noise(i*5.3,7)));pose.updateMatrix();wisp.setMatrixAt(i,pose.matrix)}
         wisp.instanceMatrix.needsUpdate=true
      }
   }
}
