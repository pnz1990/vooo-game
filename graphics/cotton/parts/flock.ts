import * as T from 'three'
import {oval} from '../../src/art/loft'
import {Draft} from '../../src/art/mesh'
import {key} from '../../src/camera/scenes'
import {celPaint} from '../../src/cast/paint'
import {flossOf,heap,stick} from '../../src/environment/floss'
import type {Part} from '../../src/gameplay/parts'
import {V,TAU,clamp,damp,mix,noise,smooth,wrap} from '../../src/math'
import type {Place} from '../game/places'
import type {Run} from '../game/run'
import type {Isle} from '../stage/island'
import {ground,meadow} from '../stage/land'
import {fold,gate,stool} from '../stage/village'

// Seven sheep of floss. Dame Dragée counts them to fall asleep, and has never got to the end, because they do not stand
// still. Six of them walk away from whoever comes near. The seventh is made of liquorice and does the opposite. And in the
// rain, when the floss clings to them, all seven would like to be with somebody.
export const flock=7,liquorice=6
const shy=3.6,out=9.4,numbers=['One.','Two.','Three …','Four … haaah …','Five … sheep …','Sih … hix …','Sev …']
export interface Sheep{readonly i:number;p:V;yaw:number;pace:number;hop:number;state:'free'|'over'|'in';age:number;turn:number;from:V;to:V;thin:number}
const inner=new V(Math.sin(fold.gate),0,-Math.cos(fold.gate))
const spot=(k:number)=>{const a=fold.gate+Math.PI+(k-3)*.62,q=k%2?2.3:1.35;return new V(fold.x+Math.sin(a)*q,0,-(fold.n+Math.cos(a)*q))}
export class Flock implements Part<Place>{
   readonly sheep:Sheep[]
   private readonly wool:T.InstancedMesh
   private readonly dark:T.Mesh
   private readonly faces:T.InstancedMesh
   private readonly legs:T.InstancedMesh
   private readonly pose=new T.Object3D()
   private readonly go=new V()
   private last=-9
   private told=new Set<string>()
   constructor(readonly r:Run,isle:Isle){
      const {site}=isle,{u}=site,fleece=(ink:readonly [number,number],seed:number)=>{const d=new Draft();heap(d,[{x:0,y:0,z:0,r:.34},{x:0,y:.05,z:.24,r:.27},{x:0,y:.04,z:-.26,r:.27},{x:-.18,y:.03,z:.04,r:.25},{x:.18,y:.03,z:-.02,r:.25},{x:0,y:.20,z:-.05,r:.25},{x:0,y:.17,z:.17,r:.20}],ink,{seed,from:2,rough:.8});return d.geometry()}
      const face=new Draft(),coal=0x46333f
      oval(face,new V(0,.10,.52),.135,.165,.17,coal,{segments:26,steps:18,pigment:(c,_a,y)=>c.lerp(new T.Color(0x7a5a68),.4*smooth(.0,.16,y))})
      for(const e of [-1,1]){oval(face,new V(e*.165,.155,.45),.090,.036,.055,0x6a4d5a,{segments:16,steps:10});oval(face,new V(e*.066,.140,.660),.032,.040,.020,0xfff4ea,{segments:16,steps:10});oval(face,new V(e*.062,.134,.677),.016,.022,.010,0x24161e,{segments:12,steps:8});oval(face,new V(e*.085,.060,.655),.026,.016,.012,0xe08aa4,{segments:12,steps:8})}
      oval(face,new V(0,.27,.44),.12,.085,.11,0xf0d8d4,{segments:20,steps:12});oval(face,new V(0,.09,-.55),.085,.075,.085,0xf0d8d4,{segments:18,steps:12})
      const leg=new Draft();stick(leg,[new V(0,0,0),new V(0,-.14,0),new V(0,-.29,.01)],[.040,.034,.044],coal,12)
      const cel=celPaint(u),floss=flossOf(u),many=(g:T.BufferGeometry,m:T.Material,n:number,name:string)=>{const o=new T.InstancedMesh(g,m,n);o.name=name;o.frustumCulled=false;o.instanceMatrix.setUsage(T.DynamicDrawUsage);o.userData.noClip=o.userData.loose=true;site.show(o,true);return o}
      this.wool=many(fleece([0xe6d2cb,0xfffaf2],31),floss,flock-1,'Sheep of floss');this.dark=new T.Mesh(fleece([0x3d2b3a,0x6e5268],33),floss);this.dark.name='The liquorice sheep';this.dark.userData.noClip=true;site.show(this.dark,true)
      this.faces=many(face.geometry(),cel,flock,'Faces of the sheep');this.legs=many(leg.geometry(),cel,flock*4,'Legs of the sheep')
      this.sheep=Array.from({length:flock},(_,i)=>({i,p:new V(),yaw:0,pace:0,hop:0,state:'free',age:0,turn:0,from:new V(),to:new V(),thin:0}));this.reset()
   }
   get counted(){return this.sheep.filter(s=>s.state!=='free').length}
   get done(){return this.r.journal.flags.has('counted')}
   reset(){
      const f=this.r.journal.flags;let k=0
      for(const s of this.sheep){
         s.pace=s.hop=s.age=0;s.thin=0
         if(this.done||f.has('sheep:'+s.i)){s.state='in';s.p.copy(spot(k++));s.yaw=s.i*1.3}
         else{s.state='free';const a=s.i*TAU/flock+.6,q=3.0+2.6*noise(s.i*3.1,2);s.p.set(meadow.x-1.6+Math.sin(a)*q,0,-(meadow.n-1+Math.cos(a)*q*.8));s.yaw=s.i*2.1}
         s.p.y=ground(s.p.x,-s.p.z)
      }
   }
   private once(id:string,text:string,time=3.6){if(this.told.has(id))return;this.told.add(id);this.r.speak(text,time)}
   step(dt:number){
      const {r,go}=this,h=r.hero.p,wet=r.weather.fall>.35,by=Math.hypot(h.x-meadow.x,h.z+meadow.n)
      if(by>40)return
      if(by<11&&!this.done){if(!r.journal.flags.has('saw:sheep')){r.journal.flags.add('saw:sheep');r.dirty=true}}
      for(const s of this.sheep){
         s.age+=dt;s.thin=damp(s.thin,wet?1:0,wet?1.2:.5,dt)
         if(s.state==='over'){
            // Over the bar, as sheep do when they are counted.
            const f=clamp(s.age/1.15);s.p.lerpVectors(s.from,s.to,smooth(0,1,f));s.p.y=ground(s.p.x,-s.p.z)+1.15*4*f*(1-f);s.yaw+=wrap(Math.atan2(s.to.x-s.from.x,s.to.z-s.from.z)-s.yaw)*(1-Math.exp(-9*dt));s.hop=0
            if(f>=1){s.state='in';s.age=0;s.from.copy(s.p);s.to.copy(spot(this.sheep.filter(o=>o.state==='in').length-1))}
            continue
         }
         if(s.state==='in'){
            const d=Math.hypot(s.to.x-s.p.x,s.to.z-s.p.z);if(s.to.lengthSq()&&d>.12){s.yaw+=wrap(Math.atan2(s.to.x-s.p.x,s.to.z-s.p.z)-s.yaw)*(1-Math.exp(-6*dt));s.p.x+=(s.to.x-s.p.x)/d*1.1*dt;s.p.z+=(s.to.z-s.p.z)/d*1.1*dt;s.pace=1.1}else s.pace=damp(s.pace,0,6,dt)
            s.hop+=dt*s.pace*5;s.p.y=ground(s.p.x,-s.p.z);continue
         }
         const dx=s.p.x-h.x,dz=s.p.z-h.z,d=Math.hypot(dx,dz)||1,friend=wet||s.i===liquorice;go.set(0,0,0)
         const quiet=r.trail.busy||!!r.chat
         if(!quiet&&friend&&d<(wet?13:8)&&d>1.5)go.set(-dx/d,0,-dz/d).multiplyScalar(Math.min(3.6,(d-1.3)*1.6))
         else if(!quiet&&!friend&&d<shy)go.set(dx/d,0,dz/d).multiplyScalar(3.5*smooth(shy,1.6,d)+.6)
         else{
            // Grazing: a few steps, and a long look at nothing.
            s.turn+=dt;const a=noise(s.i*7.7,Math.floor(s.turn/3.4)*1.7)*TAU*2;if(s.turn%3.4<1.1)go.set(Math.sin(a),0,Math.cos(a)).multiplyScalar(.55)
         }
         // They keep a little together, and none stands in another.
         for(const o of this.sheep)if(o!==s&&o.state==='free'){const x=s.p.x-o.p.x,z=s.p.z-o.p.z,q=Math.hypot(x,z)||1;if(q<1.05)go.add(new V(x/q,0,z/q).multiplyScalar((1.05-q)*3));else if(!friend&&d<shy+1&&q<6)go.add(new V(-x/q,0,-z/q).multiplyScalar(.35))}
         // Close to the gate and on the move they see the bar, and there is no holding them.
         const gx=gate.x-s.p.x,gz=-gate.n-s.p.z,g=Math.hypot(gx,gz)||1,lead=(-gx*inner.x-gz*inner.z)
         if(g<3.4&&lead>-.4&&(d<shy+1.2||friend&&d<5)&&!quiet)go.set(gx/g,0,gz/g).multiplyScalar(2.6)
         if(g<.85&&lead>-.5){s.state='over';s.age=0;s.from.copy(s.p);s.to.set(gate.x-inner.x*1.5,0,-gate.n-inner.z*1.5);this.count(s);continue}
         const l=go.length();s.pace=damp(s.pace,l,8,dt);if(l>.05)s.yaw+=wrap(Math.atan2(go.x,go.z)-s.yaw)*(1-Math.exp(-7*dt))
         s.p.x+=go.x*dt;s.p.z+=go.z*dt;s.hop+=dt*s.pace*(3.2+s.pace*.5)
         // The meadow has an end, and the fold a fence.
         const mx=s.p.x-meadow.x,mz=s.p.z+meadow.n,m=Math.hypot(mx,mz);if(m>out){s.p.x-=mx/m*(m-out);s.p.z-=mz/m*(m-out)}
         const fx=s.p.x-fold.x,fz=s.p.z+fold.n,fd=Math.hypot(fx,fz)||1,far=fold.r+.62;if(fd<far){s.p.x+=fx/fd*(far-fd);s.p.z+=fz/fd*(far-fd);if(g>.9){const side=Math.sign(gx*fz-gz*fx)||1;s.p.x+=fz/fd*side*dt*1.6;s.p.z-=fx/fd*side*dt*1.6}}
         const tx=s.p.x-stool.x,tz=s.p.z+stool.n,td=Math.hypot(tx,tz)||1;if(td<1){s.p.x+=tx/td*(1-td);s.p.z+=tz/td*(1-td)}
         s.p.y=ground(s.p.x,-s.p.z)
      }
      if(!this.done&&by<out&&this.sheep.some(s=>s.state==='free'&&s.i!==liquorice&&s.p.distanceTo(h)<2.4))this.once('shy','They walk away from us. So we have to stand behind them!')
   }
   private count(s:Sheep){
      const {r}=this,f=r.journal.flags,n=this.counted;f.add('sheep:'+s.i);r.dirty=true;r.cue('boing',s.p);r.cue('silverNote',s.p,[65,67,69,71,72,74,77][n-1])
      if(n<flock){r.speak(numbers[n-1]+(s.i===liquorice?' And a black one!':''),1.9);this.last=r.t;return}
      f.add('counted');const y=ground(stool.x,stool.n),e=(x:number,h:number,n:number)=>new V(stool.x+x,y+h,-(stool.n+n))
      r.trail.show({id:'counted',span:5.6,glide:true,keys:[key(0,e(-2.6,1.7,-2.4),e(0,1.0,0),40,true),key(5.6,e(-1.9,1.35,-1.9),e(.1,.95,0),36)],says:[{t:.2,time:2.2,text:'Sev …'},{t:2.6,time:3,text:'She is asleep! The first one in a hundred years.'}]},()=>{r.speak('And something has rolled out of her cap. A Star Seed!',4)})
   }
   draw(t:number){
      const {pose,wool,dark,faces,legs}=this
      for(const s of this.sheep){
         const asleep=s.state==='in'&&s.pace<.2,beat=s.state==='over'?0:Math.abs(Math.sin(s.hop))*clamp(s.pace)*.16,y=s.p.y+(asleep?.20:.42)+beat,thin=mix(1,.56,s.thin),nod=asleep?.03*Math.sin(t*1.6+s.i):.02*Math.sin(t*2+s.i*2),tilt=s.state==='over'?-.55*Math.cos(Math.PI*clamp(s.age/1.15)):0
         pose.rotation.set(tilt,s.yaw,asleep?0:.06*Math.sin(s.hop)*clamp(s.pace),'YXZ');pose.position.set(s.p.x,y,s.p.z);pose.scale.set(thin*(1+nod),thin*(1-nod),mix(1,.86,s.thin));pose.updateMatrix()
         if(s.i===liquorice){dark.position.copy(pose.position);dark.rotation.copy(pose.rotation);dark.scale.copy(pose.scale)}else wool.setMatrixAt(s.i,pose.matrix)
         pose.scale.setScalar(1);pose.position.y+=asleep?-.08:s.pace<.4&&s.state==='free'?-.10*smooth(.2,.8,Math.sin(t*.7+s.i*2)):0;pose.rotation.x+=asleep?.22:0;pose.updateMatrix();faces.setMatrixAt(s.i,pose.matrix)
         const c=Math.cos(s.yaw),q=Math.sin(s.yaw)
         for(let k=0;k<4;k++){const x=k%2?.15:-.15,z=k<2?.24:-.24,a=s.state==='over'?(k<2?-.9:.9):Math.sin(s.hop+(k===0||k===3?0:Math.PI))*.6*clamp(s.pace);pose.position.set(s.p.x+x*c+z*q,y-(asleep?.02:.10),s.p.z+z*c-x*q);pose.rotation.set(a,s.yaw,0,'YXZ');pose.scale.set(1,asleep?.4:1.1,1);pose.updateMatrix();legs.setMatrixAt(s.i*4+k,pose.matrix)}
      }
      wool.instanceMatrix.needsUpdate=faces.instanceMatrix.needsUpdate=legs.instanceMatrix.needsUpdate=true;void this.last
   }
}
