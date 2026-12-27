import * as T from 'three'
import {V,TAU,damp,mix,noise,rng} from '../../src/math'
import {Draft} from '../../src/art/mesh'
import {loft,oval} from '../../src/art/loft'
import {ring,sweep} from '../../src/art/sweep'
import {petal,piping} from '../../src/cast/form'
import {celPaint} from '../../src/cast/paint'
import type {Fields} from '../../src/render/field'
import {STILL} from '../../src/render/shadow'
import {Crane} from '../actors/crane'
import {Escort} from '../actors/escort'
import {FanSparrow,Gusts} from '../actors/fansparrow'
import {Roosting} from '../actors/roosting'
import type {Scene} from '../game/depths'
import type {Run} from '../game/run'
import type {Ride} from '../game/terraces'
import {chimeFrame} from '../stage/ballroom'
import {pillar} from '../stage/crag'
import {bar,beat,bells,byCrane,chime,court,crane,craneY,pairs,resting,step,stone,way} from '../stage/terraces'
import {Puffs} from './gales'
import {grandStair} from './grandstair'
import type {Heaven} from './heaven'
import {gilt,silverBell} from './props'
import {lit} from '../../src/render/glow'
import type {Realm} from './realm'
import {shy} from '../../src/render/shy'

// Everything on the King's Terraces that moves, and most of it in three-four
// time.

// --------------------------------------------------------- the dancing stones
// One stone, its worn top at the origin. Two of them make a pair: a rose one
// and one of honey, and what they wear lights up on every ONE.
const partner=[0xf08a9c,0xf2bd62]
function dancer(u:Fields,pulse:{value:number}){
   const rock=new Draft(),inlay=new Draft(),r=rng(4409),R=stone.r
   loft(rock,[[-.36,.90,.90],[-.27,R-.09,R-.09],[-.08,R+.01,R+.01],[-.012,R-.045,R-.045],[0,R-.14,R-.14],[-.018,.86,.86],[-.02,0,0]],0xcbbfae,{segments:44,steps:2,flatten:1,
      deform:(p,a,y)=>{const e=1+(y<-.02?.020*Math.sin(a*7+y*9)+.014*Math.sin(a*13+1):0);p.x*=e;p.z*=e},pigment:(c,a,y)=>c.multiplyScalar(mix(.82,1.05,noise(Math.cos(a)*4+y*6,Math.sin(a)*4))*(y<-.2?.72:1)),mask:(_a,y)=>[y<-.2?.7:1,2,.34]})
   for(let i=0;i<10;i++){const a=(i+r(-.2,.2))*TAU/10,q=r(.62,.86);pillar(rock,new V(Math.sin(a)*q,0,Math.cos(a)*q),-r(.22,.30),-r(.62,1.05),r(.24,.33),new V(-Math.sin(a)*.22,0,-Math.cos(a)*.22),r,.5,r(),r(.92,1.1))}
   for(let i=0;i<4;i++){const a=i*TAU/4+.4,q=i?.30:.06;pillar(rock,new V(Math.sin(a)*q,0,Math.cos(a)*q),-.5,-stone.deep*r(.84,1.12),r(.28,.36),new V(),r,0,r(),.86)}
   const flower=(n:number,r0:number,r1:number,w:number,c:number,turn=0)=>{for(let i=0;i<n;i++){const a=turn+i*TAU/n,d=new V(Math.sin(a),0,Math.cos(a));petal(inlay,d.clone().multiplyScalar(r0).setY(-.012),d.clone().multiplyScalar(r1).setY(-.004),new V(d.z,0,-d.x).multiplyScalar(w),c,new V(0,.020,0))}}
   // Round the edge as well, where it shows from below.
   {const k=inlay.count,c=new T.Color(0xffffff);for(let i=0;i<=48;i++)for(const y of [-.215,-.145]){const a=i*TAU/48,q=R+.022;inlay.point(new V(Math.sin(a)*q,y,Math.cos(a)*q),c,i/48,0,1,0,0)}inlay.join(k,1,48)}
   flower(8,.24,.70,.125,0xffffff);flower(8,.52,.80,.05,0xfff2dc,TAU/16)
   oval(inlay,new V(0,-.005,0),.15,.03,.15,0xfff2dc,{segments:18,steps:4})
   const band=(r0:number,w:number)=>{const k=inlay.count,c=new T.Color(0xffffff);for(let i=0;i<=48;i++)for(const s of [0,1]){const a=i*TAU/48,q=r0+s*w;inlay.point(new V(Math.sin(a)*q,.006,Math.cos(a)*q),c,i/48,s,1,0,0)}inlay.join(k,1,48,true)}
   band(.93,.045);band(1.02,.018)
   const paint=celPaint(u,/*glsl*/`
      // The blocks below are grey, and the slab on top is not.
      if(abs(C.r-C.b)<.002)base=dye(vec3(.565,.505,.475))*C.r;
      vec3 g=brush(P.xz*.0+N.xz*.7+vec2(A.y*3.7,P.y*.4)),h=brush(patchUV*1.3+A.y);
      base*=.78+.36*g.r+.16*h.g;
      base=mix(base,dye(vec3(.47,.50,.30))*(.75+.4*h.r),sat(A.z*1.3*smoothstep(.45,.8,h.b+.25*n.y)));
      rim=.15;wrap=.12;`)
   const light=lit(u,pulse,'add=C*heat*day_;rim=.12;wrap=.3;')
   light.vertexShader=light.vertexShader.replace('gl_Position=projectionMatrix','C*=instanceColor;\n gl_Position=projectionMatrix')
   light.fragmentShader=light.fragmentShader.replaceAll('day_','mix(1.5,.62,day)')
   return {rock:rock.geometry(),paint,inlay:inlay.geometry(),light}
}
// What the two of them leave in the air: petals on the ring that they walk.
// Where a petal belongs is worked out in the shader, from the same steps.
function trails(u:Fields,turn:{value:number}){
   const b=new Draft(),r=rng(808),lane:number[]=[],pivot:number[]=[],inks=[0xf6b3bd,0xffe3bd]
   pairs.forEach(o=>{
      for(const k of [0,1])for(let j=0;j<16;j++){
         const n=b.count,s=r(.075,.13)
         petal(b,new V(0,-s,0),new V(0,s,0),new V(s*.7,0,0),inks[k],new V(0,0,s*.3))
         const behind=.30+j*.145+r(-.05,.05),q=[behind,k*Math.PI,o.turn,r(-.34,.34)]
         for(let e=n;e<b.count;e++){lane.push(...q);pivot.push(o.at.x,o.at.y,o.at.z)}
      }
   })
   const m=celPaint(u,'wrap=.5;rim=.16;add=base*vec3(.22,.13,.11)*mix(.5,1.,day);',{turn},/*glsl*/`
      float a_=(turn*1.0471976+lane.y-lane.x)*lane.z,fade_=smoothstep(2.7,1.2,lane.x)*smoothstep(.2,.5,lane.x);
      vec3 c_=pivot+vec3((${way[0].toFixed(5)}*cos(a_)-${way[1].toFixed(5)}*sin(a_))*${stone.arm.toFixed(3)},cos(a_)*${(stone.rise/2).toFixed(3)}-.35+lane.w+.12*sin(t*2.+lane.x*9.),-(${way[1].toFixed(5)}*cos(a_)+${way[0].toFixed(5)}*sin(a_))*${stone.arm.toFixed(3)});
      float s_=t*(1.3+lane.w)+lane.x*17.,v_=t*.9+lane.w*30.;
      vec3 q_=P*fade_;
      q_=vec3(cos(s_)*q_.x+sin(s_)*q_.z,q_.y,cos(s_)*q_.z-sin(s_)*q_.x);
      q_=vec3(q_.x,cos(v_)*q_.y-sin(v_)*q_.z,sin(v_)*q_.y+cos(v_)*q_.z);
      P=q_+c_+vec3(lane.w*.5,0.,lane.w*.4);`)
   m.vertexShader='attribute vec4 lane;attribute vec3 pivot;uniform float turn;\n'+m.vertexShader
   const g=b.geometry();g.setAttribute('lane',new T.Float32BufferAttribute(lane,4));g.setAttribute('pivot',new T.Float32BufferAttribute(pivot,3))
   const mesh=new T.Mesh(g,m);mesh.name='Petals of the partners';mesh.frustumCulled=false;mesh.userData.noShade=mesh.userData.noClip=true
   return mesh
}
// ------------------------------------------------------------------ the chime
// Three pipes, the longest for the lowest note, and each shines while it
// sounds. The bell that is meant answers with the same light.
function pipes(u:Fields,heats:{value:V}){
   const b=new Draft(),y=chimeFrame.hang
   for(const [i,[x,long,r]] of ([[-.46,.66,.082],[0,.90,.098],[.46,1.18,.116]] as const).entries()){
      const o={segments:18,steps:1,origin:new V(x,y-.24,0),mask:():[number,number,number]=>[1,i,0]}
      loft(b,[[-long,r*.8,r*.8],[-long,r,r],[-long+.05,r*1.06,r*1.06],[-long+.08,r,r],[-.10,r,r],[-.07,r*1.08,r*1.08],[0,r*1.02,r*1.02],[0,0,0]],gilt,o)
      loft(b,[[-long,r*.8,r*.8],[-long*.6,r*.8,r*.8]],0x7a5230,{...o,reverse:true})
      for(const s of [-1,1])piping(b,[new V(x+s*r*.7,y-.25,0),new V(x,y,0)],.010,gilt,4,1)
      // As many blossoms as its place in the row.
      for(let j=0;j<=i;j++)for(let q=0;q<5;q++){const a=q*TAU/5,c=new V(x,y-.24-long*.52+(j-i/2)*.17,r+.012);petal(b,c,c.clone().add(new V(Math.sin(a)*.062,Math.cos(a)*.062,0)),new V(Math.cos(a)*.026,-Math.sin(a)*.026,0),0xf0a0ab,new V(0,0,.008))}
   }
   const m=celPaint(u,shy+/*glsl*/`
      float at_=P.x-${chime.x.toFixed(2)},hot=at_<-.23?heats.x:at_>.23?heats.z:heats.y;
      base*=.86+.24*brush(vec2(P.x*3.,P.y*.6)).r;
      rim=.18;wrap=.14;add=mix(vec3(1.,.90,.72),vec3(1.,.72,.55),.4)*hot*(.75+.25*n.z);`,{heats},/*glsl*/`
      float at_=P.x-${chime.x.toFixed(2)},hit_=at_<-.23?heats.x:at_>.23?heats.z:heats.y,low_=max(0.,${(chime.y+chimeFrame.hang-.1).toFixed(2)}-P.y);
      P.z+=low_*(.10*hit_*sin(t*11.)+.018*sin(t*1.3+at_*4.));`)
   m.vertexShader='uniform vec3 heats;\n'+m.vertexShader;m.fragmentShader='uniform vec3 heats;\n'+m.fragmentShader
   const mesh=b.mesh(m,'Pipes of the chime');mesh.position.set(chime.x,chime.y,-chime.n)
   mesh.userData.noClip=true
   return mesh
}
// How brightly each of the three notes still sounds, t seconds into a round.
const notes=[0,2,3]
const sounding=(k:number,t:number)=>{const a=t%chime.every-notes[k]*beat;return a<0?0:Math.exp(-a*1.9)}

// Her shadow, for as long as she lies there. What moves only throws one close
// to Vooo, and she is far too big for that. The lens never sees this, and it
// is well inside of her, or she would lie in a shadow of her own.
function couch(){
   const b=new Draft(),g=new T.Group(),mid=byCrane(0,0,resting),c=new T.Color(1,1,1),paint=new T.MeshBasicMaterial({colorWrite:false}),mesh=(d:Draft,name:string)=>{const m=new T.Mesh(d.geometry(),paint);m.name=name;m.frustumCulled=false;m.layers.disable(0);m.userData.noClip=true;m.position.copy(mid);m.rotation.y=Math.atan2(crane.face[0],-crane.face[1]);g.add(m);return m}
   oval(b,new V(0,-.05,-.3),1.02,.72,2.45,0xffffff,{segments:20,steps:12})
   mesh(b,'Shadow of the crane')
   const neck=new Draft();sweep(neck,Array.from({length:12},(_,i)=>{const f=i/11,q=1-f;return ring(new V(0,.62*q**3+3.05*3*q*q*f+2.45*3*q*f*f+.78*f**3,2.12*q**3+3.35*3*q*q*f+4.85*3*q*f*f+5.55*f**3),.15)}),c,{sides:8,divisions:22})
   oval(neck,new V(0,.72,5.85),.30,.32,.55,0xffffff,{segments:12,steps:8});mesh(neck,'Shadow of her neck')
   return g
}

const roostAt=new V(crane.x,craneY,-crane.n),stones=new V(pairs[1].at.x,pairs[1].at.y,pairs[1].at.z),yard=new V(chime.x,chime.y,-chime.n),kings=new V(court.x,court.y,-court.n)
export class Waltz{
   readonly root=new T.Group()
   readonly crane:Crane
   private roosting:Roosting
   private shade:T.Group
   private escort:Escort
   private floes:T.InstancedMesh
   private lights:T.InstancedMesh
   private trails:T.Mesh
   private pulse={value:.4}
   private turn={value:0}
   private heats={value:new V()}
   private pipes:T.Mesh
   private peal:T.Group[]
   private grand:T.Group
   private warm=.3
   private sparrows:FanSparrow[]
   private gusts:Gusts
   private puffs:Puffs
   private moods:string[]
   private pose=new T.Object3D()
   constructor(readonly g:Heaven,readonly run:Run,readonly realm:Realm){
      const {u,shades}=g,{root}=this,live=new T.Group(),still=new T.Group()
      root.name='Waltz'
      this.crane=new Crane(u);this.roosting=new Roosting(this.crane,run.trail.terraces)
      live.add(this.crane.root)
      this.shade=couch();still.add(this.shade)
      // -- the stones
      const d=dancer(u,this.pulse),n=pairs.length*2
      this.floes=new T.InstancedMesh(d.rock,d.paint,n);this.lights=new T.InstancedMesh(d.inlay,d.light,n)
      this.floes.name='Dancing stones';this.lights.name='Light on the dancing stones'
      for(let i=0;i<n;i++)this.lights.setColorAt(i,new T.Color(partner[i&1]))
      for(const m of [this.floes,this.lights]){m.frustumCulled=false;m.instanceMatrix.setUsage(T.DynamicDrawUsage)}
      this.lights.userData.noShade=true
      live.add(this.floes)
      this.trails=trails(u,this.turn)
      // -- the bells and the chime
      this.peal=bells.map(o=>{
         const s=o.size,g=silverBell(u,{id:o.id,kind:'bell',at:o.at,area:4,text:'',hung:{from:o.at.clone().add(o.from.clone().sub(o.at).multiplyScalar(1/s))}})
         g.position.copy(o.at);g.scale.setScalar(s);g.name='Bell of the waltz'
         return g
      })
      this.pipes=pipes(u,this.heats)
      still.add(...this.peal,this.pipes)
      // -- the stair, and who practises on it
      this.grand=grandStair(u);still.add(this.grand)
      this.sparrows=run.flurries.map(f=>new FanSparrow(u,f));this.moods=run.flurries.map(f=>f.mood)
      live.add(...this.sparrows.map(o=>o.root))
      this.gusts=new Gusts(u);this.puffs=new Puffs(u);this.escort=new Escort(u)
      root.add(still,live,this.lights,this.trails,this.gusts.mesh,this.puffs.mesh,this.escort.mesh)
      realm.open.add(root)
      shades.register(still,STILL);shades.register(live,2)
   }
   // The cranes come by once more, when the whole level comes into view.
   private flight:Ride={age:0,f:.5,x:0,y:0,vx:0,vy:0,at:new V(),yaw:-.41,pitch:-.05,roll:.06,beat:0,power:0}
   private homage(s?:Scene){
      const o=this.flight,k=(s?.age??0)-14.5
      if(s?.id!=='finale'||k<-4)return
      o.age=k+4
      o.at.set(145.4-3.9*k,130.4-.25*k,5.8+8.9*k)
      return o
   }
   render(t:number,dt:number){
      const {run,g,realm}=this,rules=run.trail.terraces,eye=g.camera.position,{hero}=run
      this.root.visible=run.limit>4&&realm.open.visible
      if(!this.root.visible)return
      this.crane.root.visible=!rules.home||eye.distanceTo(roostAt)<240
      if(this.crane.root.visible)this.roosting.render(t,dt,hero.p)
      this.escort.render(t,rules.ride??this.homage(run.trail.court.scene),!rules.ride)
      this.shade.visible=rules.home;this.shade.children[1].visible=!rules.awake
      // On ONE the stones shine, and a little on two and three.
      const near=eye.distanceTo(stones)<120
      this.floes.visible=this.lights.visible=this.trails.visible=near
      if(near){
         const b=(run.t%bar)/beat
         this.pulse.value=.26+1.05*Math.exp(-b*2.3)+.24*(b>1?Math.exp(-(b-1)*4):0)+.24*(b>2?Math.exp(-(b-2)*4):0)
         this.turn.value=step(run.t)%60
         rules.spots.forEach((p,i)=>{
            const {pose}=this,tilt=.022*Math.sin(t*1.1+i*2),here=rules.on===i
            pose.position.set(p.x,p.y-rules.dips[i],p.z);pose.rotation.set(tilt*Number(!here),pairs[i>>1].turn*step(run.t)*Math.PI/3+i,tilt*.8*Number(!here));pose.updateMatrix()
            this.floes.setMatrixAt(i,pose.matrix);this.lights.setMatrixAt(i,pose.matrix)
         })
         this.floes.instanceMatrix.needsUpdate=this.lights.instanceMatrix.needsUpdate=true
      }
      // The chime, and the bells that answer it.
      const close=eye.distanceTo(yard)<150
      for(const [i,b] of this.peal.entries()){
         b.visible=close
         if(!close)continue
         const o=bells[i],age=run.t-rules.struck[i],wave=age>=0?Math.exp(-age*1.1)*Math.sin(7.2*age/Math.sqrt(o.size)):0,rung=rules.row>i,echo=sounding(i,run.t)
         b.userData.heat.value=(rung?.75:.16+.05*Math.sin(t*1.6+i))+Math.abs(wave)*3.2+(rung?.2:.85)*echo
         const dx=o.at.x-hero.p.x,dz=o.at.z-hero.p.z,l=Math.max(1,Math.hypot(dx,dz)),idle=.03*Math.sin(t*1.25+o.at.x)
         ;(b.userData.swing as T.Object3D).rotation.set(.62*wave*dz/l+idle,0,-.62*wave*dx/l+idle*.6)
      }
      this.pipes.visible=eye.distanceTo(yard)<70
      this.heats.value.set(sounding(0,run.t),sounding(1,run.t),sounding(2,run.t)).multiplyScalar(1.5)
      // A wrong bell makes every slab shiver.
      const sour=run.t-rules.sour
      this.grand.visible=eye.distanceTo(kings)<150
      this.warm=damp(this.warm,rules.row===3?.55+.14*Math.sin(t*1.7):.30+.45*rules.row/3,2,dt)
      this.grand.userData.call(rules.called,rules.row,sour>=0&&sour<1.2?Math.exp(-sour*3):0,this.warm,dt)
      this.sparrows.forEach((o,i)=>{
         o.render(t,dt,eye)
         const {foe}=o
         if(foe.mood!==this.moods[i]){if(foe.mood==='tumble')this.puffs.burst(foe.p,t,14,.4,1.6);this.moods[i]=foe.mood}
         if(foe.hit>=0&&foe.hit<dt*1.5)this.puffs.burst(foe.p,t,22,.45,1.9)
         if(foe.mood==='tumble'&&Math.sin(foe.clock*26)>.8)this.puffs.burst(foe.p,t,1,.2,.7)
      })
      this.gusts.render(rules.gusts,1.3)
      if(rules.on>=0&&hero.touchdown<dt*1.5)this.puffs.burst(hero.p,t,7,.5,1)
      this.puffs.render(t)
   }
}
