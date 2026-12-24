import * as T from 'three'
import {V,TAU,clamp,damp,mix,smooth,wrap} from '../../src/math'
import {Draft} from '../../src/art/mesh'
import {loft} from '../../src/art/loft'
import {petal,piping} from '../../src/cast/form'
import {celPaint} from '../../src/cast/paint'
import type {Fields} from '../../src/render/field'
import {STILL} from '../../src/render/shadow'
import {heart} from '../../src/environment/treasure'
import {heartContainer} from '../../volcano/actors/flame'
import {cherry,type Bombs} from '../actors/bombs'
import {parasol} from '../../berry/actors/parasol'
import {Majesty} from '../actors/pitt'
import {blast,dangerRadius,type Bomblet} from '../game/pitt'
import type {Run} from '../game/run'
import {ball,entry,paper,ring} from '../stage/court'
import {courtyard} from '../stage/courtyard'
import {court} from '../stage/terraces'
import {danceFloor,type Glowing} from './ballfloor'
import {Puffs} from './gales'
import type {Heaven} from './heaven'
import {kingsParasol} from './pavilion'
import type {Realm} from './realm'
import {Carpet} from './welcome'

// Everything on the king's court that moves: his parasol, the carpet, the
// lights in the floor, he himself, and what he throws.

// ---------------------------------------------------------------- the parasol
// What it lets through and what not. Its paper is thin, so only the ribs and
// the painted bands fall onto the floor as a great wheel. Shut, it is dense.
function wheel(open:boolean){
   const b=new Draft(),c=new T.Color(1,1,1),{ribs,tall,long,shut,wide,rise}=paper,at=(f:number,a:number)=>{const th=open?wide+(f-.72)*.34:shut,r=long*f*Math.sin(th);return new V(Math.sin(a)*r,(open?rise:0)+tall-long*f*Math.cos(th)-(open?.03:.3),Math.cos(a)*r)}
   const band=(f0:number,f1:number,n=60)=>{const k=b.count;for(let i=0;i<=n;i++)for(const f of [f0,f1])b.point(at(f,i/n*TAU).multiplyScalar(open?1:.86),c);b.join(k,1,n)}
   if(open){
      for(const [f0,f1] of [[.03,.20],[.71,.80],[.948,1]] as const)band(f0,f1)
      for(let i=0;i<ribs;i++){const a=i/ribs*TAU,k=b.count;for(const [f,w] of [[.05,.05],[.5,.06],[1,.075]] as const)for(const s of [-1,1]){const p=at(f,a);b.point(p.add(new V(Math.cos(a)*s*w,0,-Math.sin(a)*s*w)),c)}b.join(k,1,2)}
   }else band(.04,.97,24)
   const m=new T.Mesh(b.geometry(),new T.MeshBasicMaterial({colorWrite:false,side:T.DoubleSide}))
   m.name=open?'Shadow of the open parasol':'Shadow of the shut parasol';m.frustumCulled=false
   m.position.set(court.x,paper.foot,-court.n)
   return m
}
// Ten lights that unfold under its rim, one at every other rib.
function bunting(u:Fields){
   const cloth=new Draft(),lamp=new Draft()
   piping(cloth,[new V(0,0,0),new V(0,-.62,0)],.014,0x6b4a35,4,1)
   loft(cloth,[[-.66,.05,.05],[-.645,.12,.12],[-.62,.075,.075]],0x3c3540,{segments:12,steps:1});loft(cloth,[[-1.12,.04,.04],[-1.10,.115,.115],[-1.07,.12,.12]],0x3c3540,{segments:12,steps:1})
   piping(cloth,[new V(0,-1.12,0),new V(0,-1.34,0)],.016,0xb8433f,4,1);loft(cloth,[[-1.52,.036,.036],[-1.38,.03,.03],[-1.33,.012,.012]],0xb8433f,{segments:7,steps:1})
   for(let i=0;i<12;i++){const a=i*TAU/12;piping(cloth,[.115,.205,.235,.205,.115].map((r,j)=>new V(Math.sin(a)*r,-1.09+j*.1125,Math.cos(a)*r)),.006,0xb8635a,3,2)}
   loft(lamp,[[-1.09,.11,.11],[-.99,.195,.195],[-.86,.23,.23],[-.73,.195,.195],[-.645,.10,.10]],0xffc262,{segments:18,steps:2,pigment:(c,a,y)=>c.multiplyScalar(1.22-Math.abs(y+.87)*1.5+.05*Math.cos(a*12))})
   const many=paper.ribs/2,a=new T.InstancedMesh(cloth.geometry(),celPaint(u,'rim=.16;'),many),b=new T.InstancedMesh(lamp.geometry(),celPaint(u,'float lamp=mix(1.9,.50,day)*(.94+.06*sin(t*2.3+P.x*3.+P.z*2.));add=C*vec3(1.,.70,.40)*lamp;rim=.12;spice=.5;'),many)
   a.name='Lantern frames under the parasol';b.name='Lanterns under the parasol'
   for(const m of [a,b]){m.frustumCulled=false;m.userData.noShade=m.userData.noClip=true}
   return [a,b] as const
}
// The petals that every shock drives before it over the floor.
const ripples=60
const place=new V(),kings=new V(ball.x,ball.y,-ball.n)
export class Revels{
   readonly root=new T.Group()
   readonly king:Majesty
   readonly parasol:T.Group
   private glow:Glowing
   private floor:T.Mesh
   private carpet:Carpet
   private shades:[T.Mesh,T.Mesh]
   private lights:readonly [T.InstancedMesh,T.InstancedMesh]
   private bombs:{node:T.Group;fuse:{value:number};flame:T.Mesh}[]
   private foam:T.InstancedMesh
   private gift:T.Object3D
   private drop=new T.Group()
   private puffs:Puffs
   private pose=new T.Object3D()
   private marks={impact:-9,phrase:-9,bloom:-9,picked:-9,roof:-1,laid:-1}
   private bearing=0
   private fight=0
   constructor(readonly g:Heaven,readonly run:Run,readonly realm:Realm,readonly blasts:Bombs,readonly gate:()=>T.Group|undefined){
      const {u,shades}=g,{root}=this,yard=courtyard(u,shades),{mesh,glow}=danceFloor(u),still=new T.Group(),live=new T.Group()
      root.name='Revels'
      this.glow=glow;this.floor=mesh
      this.parasol=kingsParasol(u)
      // The shader folds the paper, so the lens is told by hand on which side of
      // it it is, shut or open.
      run.floor.screens.push((from,ray,far)=>{
         if(Math.hypot(from.x-court.x,from.z+court.n)>paper.long+far)return far
         const at=mix(paper.shut,paper.wide,clamp((this.parasol.userData.open as {value:number}).value)),top=this.parasol.position.y+paper.tall,hem=paper.long*Math.cos(at),flare=Math.tan(at)
         let was=0
         for(let d=0;d<far+.2;d+=.12){
            const down=top-from.y-ray.y*d,side=down<0||down>hem?0:Math.hypot(from.x+ray.x*d-court.x,from.z+ray.z*d+court.n)<down*flare+.12?1:-1
            if(side&&was&&side!==was)return Math.min(far,Math.max(.09,d-.3))
            was=side||was
         }
         return far
      })
      this.shades=[wheel(false),wheel(true)]
      still.add(this.parasol,mesh,...this.shades)
      this.carpet=new Carpet(u);still.add(this.carpet.root)
      this.lights=bunting(u)
      this.king=new Majesty(u,run.trail.court)
      live.add(this.king.root)
      this.bombs=run.jan.bombs.map(()=>{const fuse={value:0},node=new T.Group(),{fruit,flame}=cherry(u,fuse);fruit.scale.setScalar(.80);node.add(fruit);node.name='Bomblet of the king';live.add(node);return {node,fuse,flame}})
      const b=new Draft();petal(b,new V(0,-.5,0),new V(0,.5,0),new V(.34,0,0),0xffffff,new V(0,0,.16))
      this.foam=new T.InstancedMesh(b.geometry(),celPaint(u,'wrap=.5;rim=.2;add=base*vec3(.30,.18,.15)*mix(.4,1.,day);',{},'C*=instanceColor;'),ripples)
      for(let i=0;i<ripples;i++)this.foam.setColorAt(i,new T.Color([0xf49cab,0xffd9d2,0xf6b9c0,0xfff0e2][i%4]))
      this.foam.name='Petals before the shock';this.foam.frustumCulled=false;this.foam.userData.noShade=this.foam.userData.noClip=true
      this.gift=new T.Group();this.gift.add(heartContainer(u));this.gift.name='Heart of the court'
      this.drop.name='A heart on a parasol'
      const small=parasol(u);small.scale.setScalar(.92);small.position.y=.62;this.drop.add(small);(small.userData.set as (f:number)=>void)(1)
      const m=new T.Mesh(heart(),celPaint(u,'rim=.3;add=C*.14;'));m.name='Heart';m.scale.setScalar(1.25);this.drop.add(m)
      this.puffs=new Puffs(u)
      root.add(still,live,...this.lights,this.foam,this.gift,this.drop,this.puffs.mesh)
      // These get about, so the box they were built in says nothing.
      for(const o of [live,this.gift,this.drop])o.traverse(m=>{m.frustumCulled=false})
      realm.open.add(yard,root)
      realm.g.visibility.register(yard)
      shades.register(still,STILL);shades.register(live,2)
      for(const s of this.shades)s.layers.disable(0)
   }
   // How the paper stands, and who dances behind it as long as it is shut.
   private canopy(t:number,dt:number){
      const {run,parasol:o,shades}=this,{court:c}=run.trail,open=c.roof,{open:f,glow,dance}=o.userData as {open:{value:number};glow:{value:number};dance:{value:T.Vector4}}
      const s=c.scene,burst=s?.id==='arrive'?Math.sin(clamp((s.age-2.72)/1.5)*Math.PI*3)*Math.exp(-(s.age-2.72)*3)*Number(s.age>2.72)*.10:0
      f.value=open+burst*open
      o.position.y=paper.foot+paper.rise*open
      const h=run.hero.p,near=Math.hypot(h.x-kings.x,h.z-kings.z)
      // The two of them turn to whoever comes, and they turn round each other.
      const to=wrap(Math.atan2(h.x-kings.x,h.z-kings.z)-Math.atan2(19.4,2.4)),q=run.t/(60/118*3)
      this.bearing+=wrap((near<60?to:0)-this.bearing)*(1-Math.exp(-dt*1.6))
      if(s?.id==='arrive'&&s.age<2.72){
         // Caught. Both of them stand as still as they can.
         if(s.age<.1)this.bearing=to
         dance.value.set(this.bearing,0,1,1)
      }else{
         const half=Math.floor(q/2),turn=half+smooth(.55,1,q/2-half),b=q%1,hop=Math.max(0,Math.sin(b*Math.PI*2))*.32*(b<.5?1:0)
         dance.value.set(this.bearing+.16*Math.sin(q*1.9),(Math.floor(q)%2?1:-1)*hop,Math.cos(turn*Math.PI),1)
      }
      glow.value=1
      const state=open>=1?1:open<=0?0:-1
      if(state!==this.marks.roof){this.marks.roof=state;shades[0].visible=state===0;shades[1].visible=state===1;this.g.shades.dirty()}
      const {pose}=this,[a,b]=this.lights,shown=open>.3
      a.visible=b.visible=shown
      if(shown){
         for(let i=0;i<a.count;i++){
            const az=(i*2+1)/paper.ribs*TAU,f_=.975,th=mix(paper.shut,paper.wide,open)+open*(f_-.72)*.34,r=paper.long*f_*Math.sin(th),e=smooth(.45+.03*i,.80+.02*i,open)
            pose.position.set(court.x+Math.sin(az)*r,o.position.y+paper.tall-paper.long*f_*Math.cos(th),-court.n+Math.cos(az)*r)
            pose.rotation.set(.09*Math.sin(t*1.1+i*1.9)+burst*2,az,.09*Math.cos(t*.9+i*2.3),'YXZ');pose.scale.setScalar(Math.max(.001,e*1.15));pose.updateMatrix()
            a.setMatrixAt(i,pose.matrix);b.setMatrixAt(i,pose.matrix)
         }
         a.instanceMatrix.needsUpdate=b.instanceMatrix.needsUpdate=true
      }
      this.glow.party.value=smooth(.6,1,open)
   }
   // What is about to happen, painted on the boards.
   private boards(t:number,dt:number){
      const {run,glow}=this,{court:c}=run.trail,j=c.king,f=j.f,fight=j.phase==='fight',now=run.t
      const sweep=(i:number,turn:typeof j.turn,strength:number,done:number)=>{glow.arcGlow.value[i].set(strength,done);if(turn)glow.arc.value[i].set(turn.at.x,turn.at.z,turn.a0,turn.dir*Math.max(.02,turn.sweep))}
      if(fight&&j.figure==='whirl'&&j.turn?.sweep)sweep(0,j.turn,1-smooth(.60,.72,f),smooth(.04,.66,f));else glow.arcGlow.value[0].x=0
      if(fight&&j.next?.turn?.sweep&&f>.45)sweep(1,j.next.turn,smooth(.45,.62,f)*(.75+.25*Math.sin(t*17)),-.4);else glow.arcGlow.value[1].x=0
      const aim=fight&&(j.figure==='crouch'||j.figure==='leap')
      glow.aimGlow.value=aim?j.figure==='crouch'?smooth(0,.12,f):1:0
      if(aim)glow.aim.value.set(j.target.x,j.target.z,dangerRadius,j.figure==='crouch'?.5*f:.5+.5*f)
      const wave=now-j.wave,on=wave>0&&wave<1.32
      glow.shock.value.set(j.quake.x,j.quake.z,.9+5.2*wave,on?smooth(0,.06,wave)*smooth(1.32,1.10,wave):0)
      this.foam.visible=on
      if(on){
         const {pose}=this,r=.9+5.2*wave
         for(let i=0;i<ripples;i++){
            const a=i*TAU/ripples+.05*Math.sin(i*7.1),out=r+.16*Math.sin(i*3.7),x=j.quake.x+Math.sin(a)*out,z=j.quake.z+Math.cos(a)*out,inside=Math.hypot(x-kings.x,z-kings.z)<ball.r
            pose.position.set(x,ball.y+.05+.26*Math.abs(Math.sin(wave*17+i*1.9))+.04*(i%3),z);pose.rotation.set(wave*11+i,a,wave*7+i*2)
            pose.scale.setScalar(inside?(.12+.05*(i%3))*smooth(1.25,.8,wave)*smooth(0,.08,wave)+.0001:.0001);pose.updateMatrix();this.foam.setMatrixAt(i,pose.matrix)
         }
         this.foam.instanceMatrix.needsUpdate=true
      }
      // The waltz in the floor: what has been danced, and where it goes on.
      const list=glow.heat.value,next=c.dancing&&!c.scene?c.row:-1,all=c.row>=ring.length
      list.forEach((_,i)=>{
         const age=now-c.struck[i],hot=age>=0&&age<3?1.35*Math.exp(-age*2.1):0,goal=(all?.42+.10*Math.sin(t*1.5-i*.63):i<c.row?.62:i===next?.80+.55*Math.sin(t*5.2):0)+hot
         list[i]+=(goal-list[i])*(1-Math.exp(-dt*(goal>list[i]?22:5)))
      })
      const way=all?1.01:c.row?(ring[c.row-1].angle-entry)/TAU:0
      glow.trace.value=damp(glow.trace.value,way,5,dt)
   }
   private missile(o:Bomblet,i:number,t:number){
      const {node,fuse,flame}=this.bombs[i],{glow}=this,bar=this.run.jan.bar
      const mark=glow.fuses.value[i]
      if(o.state==='fly')mark.set(o.to.x,o.to.z,blast,.34*clamp(o.age/.66));else if(o.state==='lie')mark.set(o.p.x,o.p.z,blast,.34+.66*clamp(o.age));else mark.z=0
      node.visible=o.state==='fly'||o.state==='lie'||o.state==='back'
      if(o.state==='burst')this.blasts.burst(o.p,o.age*bar)
      const shade=glow.balls.value[4+i]
      if(!node.visible){shade.set(0,-99,0,.01);return}
      const lie=o.state==='lie',hot=lie?clamp(o.age):0
      node.position.copy(o.p).setY(o.p.y+(lie?.30+.05*Math.abs(Math.sin(t*(9+18*hot)))*hot:.10))
      node.rotation.set(lie?0:t*13+i,lie?this.run.jan.yaw+i:i*2,lie?.10*Math.sin(t*(12+30*hot)):0,'YXZ')
      node.scale.setScalar(1+.16*hot*Math.abs(Math.sin(t*(7+17*hot))))
      fuse.value=1.1+.7*Math.sin(t*(20+30*hot)+i)
      flame.scale.setScalar(1)
      shade.set(node.position.x,node.position.y,node.position.z,.34)
   }
   // No crown of blossom may stand between the lens and the dance.
   private aside(eye:V,dt:number,on:boolean){
      const {run}=this,j=run.jan
      for(const o of this.realm.ghosts){
         let want=0
         if(on&&eye.distanceTo(o.at)<o.wide*1.45)want=1
         if(on)for(const p of j.battling||j.story?[run.hero.p,j.p]:[run.hero.p]){
            const k=o.wide/o.high,dx=p.x-eye.x,dy=(p.y+1-eye.y)*k,dz=p.z-eye.z,x=o.at.x-eye.x,y=(o.at.y-eye.y)*k,z=o.at.z-eye.z,f=clamp((x*dx+y*dy+z*dz)/Math.max(.01,dx*dx+dy*dy+dz*dz))
            if(Math.hypot(x-dx*f,y-dy*f,z-dz*f)<o.wide*1.22)want=1
         }
         o.ghost.value=damp(o.ghost.value,want,want?11:5,dt)
      }
   }
   render(t:number,dt:number){
      const {run,g,glow,marks}=this,{court:c}=run.trail,j=c.king,eye=g.camera.position,far=eye.distanceTo(kings),now=run.t
      this.root.visible=run.limit>4&&this.realm.open.visible&&far<240
      if(!this.root.visible)return
      this.parasol.visible=true
      this.canopy(t,dt)
      const live=run.limit>5,near=live&&far<130
      this.aside(eye,dt,far<34&&run.hero.p.distanceTo(kings)<17)
      this.floor.visible=far<200
      this.carpet.root.visible=live&&far<150
      if(this.carpet.root.visible){
         const settled=c.rolled>=1
         this.fight=damp(this.fight,Number(j.battling||j.phase==='settle'),4,dt);this.carpet.render(t,c.rolled,settled,this.fight)
         if(Number(settled)!==marks.laid){marks.laid=Number(settled);g.shades.dirty()}
      }
      // The gate: its buds repeat the tune, and then the doors swing in.
      const gate=this.gate()
      if(gate){
         const s=c.scene?.id==='unroll'?c.scene:undefined,wake=(gate.userData.wake as {value:number[]}).value
         gate.userData.move(c.open?s?smooth(2.9,4.5,s.age):1:0)
         wake.forEach((w,i)=>{
            const since=s?s.age-.25-.245*i:99,goal=!c.open?0:s?since<0?0:1+.9*Math.exp(-since*3):1
            wake[i]=w+(goal-w)*(s?1-Math.exp(-dt*24):1)
         })
      }
      const shown=near&&(c.scene?.id==='arrive'?c.scene.age>2.71:j.met)
      this.king.root.visible=shown
      if(shown)this.king.render(t,glow.balls.value);else for(let i=0;i<4;i++)glow.balls.value[i].y=-99
      if(!near){this.foam.visible=this.gift.visible=this.drop.visible=false;for(const b of this.bombs)b.node.visible=false;this.puffs.mesh.visible=false;return}
      this.boards(t,dt)
      j.bombs.forEach((b,i)=>this.missile(b,i,t))
      // Where he lands, dust and petals fly. Where he remembers something, more.
      const landed=now-j.impact
      if(landed>=0&&landed<1.05)this.blasts.burst(place.copy(j.quake).setY(ball.y),landed,dangerRadius*1.15,true)
      if(j.phraseAt!==marks.phrase){marks.phrase=j.phraseAt;if(now-j.phraseAt<.2)this.puffs.burst(place.copy(j.p).setY(ball.y+1.3),t,34,.7,2.4)}
      if(j.bloom!==marks.bloom){marks.bloom=j.bloom;if(now-j.bloom<.2)for(const h of j.heads)this.puffs.burst(place.copy(h.p).setY(ball.y+1.2),t,18,.8,3)}
      if(c.scene?.id==='finale'&&Math.random()<dt*9)this.puffs.burst(place.set(kings.x+(Math.random()-.5)*11,ball.y+7,kings.z+(Math.random()-.5)*11),t,2,.6,.3)
      this.puffs.render(t)
      const {flags}=run.journal
      this.gift.visible=flags.has('memory')&&!flags.has('container')
      if(this.gift.visible){this.gift.position.copy(j.gift).setY(j.gift.y+.75+.09*Math.sin(t*2.1));this.gift.rotation.y=t*.8}
      this.drop.visible=j.drop.alive
      if(j.drop.alive){const d=j.drop;this.drop.position.copy(d.p);this.drop.position.y+=.18;this.drop.rotation.set(.13*Math.sin(t*1.7),t*.5,.13*Math.cos(t*1.4),'YXZ')}
   }
}
