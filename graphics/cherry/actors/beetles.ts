import * as T from 'three'
import {V,TAU,clamp,mix,rng,smooth} from '../../src/math'
import {Draft} from '../../src/art/mesh'
import {loft,oval} from '../../src/art/loft'
import {piping} from '../../src/cast/form'
import {ring,sweep} from '../../src/art/sweep'
import {celPaint} from '../../src/cast/paint'
import type {Fields} from '../../src/render/field'
import type {Beetle} from '../game/beetles'
import {blossom} from '../render/props'

// The rhinoceros beetles of the great tree. Wing cases like old lacquer with
// the island's blossom on them in gold, a horn like a forked bough, brows to
// match its temper, and under it all a belly like a festival drum.
const plum=new T.Color(0x4b2136),wine=new T.Color(0x8a3346),coral=new T.Color(0xc9635a),gold=0xe2ad57,ink=0x2a1524,horned=0x3a2030,skin=0xf3e2c2
const waist=.42
function shell(){
   const b=new Draft(),c=new T.Color()
   // Two wing cases with a seam between them, wider behind.
   loft(b,[[-1,.05,.05],[-.93,.42,.5],[-.7,.80,.82],[-.3,1,1],[.15,.97,1],[.55,.84,.92],[.86,.62,.74],[1,.40,.52]],0xffffff,{segments:44,steps:3,rotation:new T.Quaternion().setFromAxisAngle(new V(1,0,0),Math.PI/2),origin:new V(0,waist,-.17),
      deform:(p,a)=>{const top=smooth(-.2,.3,-p.z);p.x*=.585;p.y*=.47;p.z*=p.z<0?.40:.24;p.x*=1-.05*top*Math.exp(-((a/.14)**2));if(p.z<0)p.z*=1-.055*Math.exp(-((p.x/.03)**2))},
      pigment:(k,_a,y)=>k.copy(plum).lerp(wine,.45+.4*Math.sin(y*2.2+.6)),mask:()=>[1,.4,.2]})
   // Lighter where the light would rest, darker along the seam and the hem.
   for(let i=0;i<b.count;i++){const x=b.p[3*i],y=b.p[3*i+1]-waist,z=b.p[3*i+2],h=clamp(y/.4);c.setRGB(b.c[3*i],b.c[3*i+1],b.c[3*i+2]).lerp(coral,.34*smooth(.15,.75,h)*smooth(.02,.12,Math.abs(x))).lerp(plum,.7*Math.exp(-((x/.022)**2))*smooth(.1,.4,h));b.c[3*i]=c.r;b.c[3*i+1]=c.g;b.c[3*i+2]=c.b;b.uv[2*i]=x*1.4;b.uv[2*i+1]=z*1.4;b.mask[3*i]=mix(.6,1,smooth(-.22,.05,y))}
   const back=(x:number,z:number,o=0)=>{const l=Math.sqrt(Math.max(.02,1-(x/.60)**2-((z+.17)/.50)**2*.86));return new V(x,waist+.395*l+o,z)}
   for(const s of [-1,1]){
      const p=back(.27*s,-.20,.018),q=back(.27*s+.05*s,-.20,.018).sub(p).normalize(),f=back(.27*s,-.15,.018).sub(p).normalize()
      blossom(b,p,q.multiplyScalar(s),f,.155,gold,0xffe6b0)
      piping(b,Array.from({length:9},(_,i)=>{const a=mix(-.9,1.9,i/8);return new V(s*(.565+.03*Math.sin(a))*Math.cos(a*.62-.1),waist+.02+.05*Math.sin(i),-.2-.44*Math.sin(a*.62-.1))}),.018,gold,5,2)
   }
   // The collar behind the head, with a thorn of its own.
   loft(b,[[-1,.62,.66],[-.5,.92,.96],[.1,.98,1],[.6,.8,.86],[1,.42,.5]],0x5e2a3e,{segments:32,steps:3,rotation:new T.Quaternion().setFromAxisAngle(new V(1,0,0),Math.PI/2),origin:new V(0,waist-.01,.34),deform:p=>{p.x*=.50;p.y*=.17;p.z*=p.z<0?.36:.25},mask:(_a,y)=>[mix(.7,1,smooth(-1,-.2,y)),.4,.2]})
   sweep(b,[ring(new V(0,.70,.34),.085),ring(new V(0,.86,.44),.06),ring(new V(0,.93,.58),.032),ring(new V(0,.91,.66),.012)],new T.Color(horned),{sides:9,divisions:14})
   // The drum: skin, a red hoop, and studs all round it.
   const k=b.count,n=30,y0=.165
   b.point(new V(0,y0-.035,-.1),new T.Color(skin),0,0,1,1,.2)
   for(const [r,y] of [[.22,y0-.03],[.40,y0-.005]] as const)for(let i=0;i<=n;i++){const a=i*TAU/n;b.point(new V(Math.sin(a)*r,y,Math.cos(a)*r*1.12-.1),new T.Color(skin).multiplyScalar(r>.3?.93:1),r*3,a,1,1,.2)}
   for(let i=0;i<n;i++)b.triangle(k,k+2+i,k+1+i)
   b.join(k+1,n,1,true)
   piping(b,Array.from({length:n+1},(_,i)=>{const a=i*TAU/n;return new V(Math.sin(a)*.415,y0+.01,Math.cos(a)*.465-.1)}),.05,0xb8434a,8,1)
   for(let i=0;i<14;i++){const a=(i+.5)*TAU/14;oval(b,new V(Math.sin(a)*.42,y0-.045,Math.cos(a)*.47-.1),.024,.02,.024,gold,{segments:7,steps:3})}
   // Three swirls on the skin.
   for(let i=0;i<3;i++){const a=i*TAU/3;piping(b,Array.from({length:8},(_,j)=>{const f=j/7,g=a+f*2.1,q=.05+.2*f;return new V(Math.sin(g)*q,y0-.046,Math.cos(g)*q*1.1-.1)}),.026,0xb8434a,5,2)}
   return b
}
const headAt=new V(0,.40,.56)
function head(){
   const b=new Draft()
   loft(b,[[-1,.2,.2],[-.8,.6,.6],[-.3,.98,.98],[.25,1,1],[.7,.74,.76],[.95,.32,.34],[1,0,0]],0xffffff,{segments:28,steps:3,deform:p=>{p.x*=.30;p.y*=.225;p.z*=.24},pigment:(c,a,y)=>c.copy(plum).lerp(wine,.5+.5*smooth(-.4,.6,y)).lerp(coral,.25*Math.max(0,Math.cos(a))*smooth(.2,-.6,y)),mask:(_a,y)=>[mix(.7,1,smooth(-1,-.2,y)),.3,.2]})
   // The horn: out, up, and forked like a bough in spring.
   const root=[ring(new V(0,.10,.14),.105),ring(new V(0,.20,.27),.082),ring(new V(0,.33,.36),.066),ring(new V(0,.45,.42),.06)]
   sweep(b,root,new T.Color(horned),{sides:11,divisions:18,ribs:(a,v)=>1+.05*Math.sin(3*a+v*8)})
   for(const s of [-1,1]){
      sweep(b,[ring(new V(0,.42,.405),.058),ring(new V(.09*s,.52,.45),.048),ring(new V(.18*s,.58,.50),.036),ring(new V(.23*s,.67,.52),.02),ring(new V(.235*s,.72,.52),.006)],new T.Color(horned).lerp(coral,.18),{sides:9,divisions:14})
      sweep(b,[ring(new V(.13*s,.55,.47),.03),ring(new V(.17*s,.55,.55),.022),ring(new V(.18*s,.58,.60),.005)],new T.Color(horned).lerp(coral,.25),{sides:7,divisions:8})
      // Brows that mean it, and a moustache of whiskers.
      piping(b,[new V(.045*s,.055,.262),new V(.13*s,.115,.252),new V(.225*s,.155,.19)],.028,ink,7,4)
      piping(b,[new V(.05*s,-.10,.245),new V(.13*s,-.125,.262),new V(.2*s,-.10,.262),new V(.235*s,-.055,.26)],.02,0xd9a05c,6,4)
      sweep(b,[ring(new V(.17*s,.08,.17),.016),ring(new V(.27*s,.16,.24),.012),ring(new V(.34*s,.17,.32),.01)],new T.Color(horned),{sides:6,divisions:8})
      oval(b,new V(.355*s,.175,.345),.034,.03,.03,0xd98a5c,{segments:9,steps:5})
      oval(b,new V(.205*s,-.045,.20),.045,.028,.02,0xe58a83,{segments:10,steps:4})
   }
   return b
}
type Eyes='open'|'shut'|'spun'
function eyes(kind:Eyes){
   const b=new Draft()
   for(const s of [-1,1]){
      if(kind==='open'){oval(b,new V(.118*s,.02,.225),.066,.078,.035,0xfff3df,{segments:16,steps:8});oval(b,new V(.104*s,.008,.256),.034,.044,.018,ink,{segments:12,steps:6});oval(b,new V(.092*s,.032,.272),.011,.013,.007,0xffffff,{segments:7,steps:4})}
      else if(kind==='shut')piping(b,[new V(.055*s,.005,.258),new V(.115*s,-.03,.262),new V(.175*s,.0,.235)],.016,ink,6,5)
      else{oval(b,new V(.118*s,.02,.225),.072,.080,.035,0xfff3df,{segments:16,steps:8});piping(b,Array.from({length:15},(_,i)=>{const f=i/14,a=f*TAU*1.7*s;return new V(.118*s+Math.sin(a)*.056*f,.02+Math.cos(a)*.062*f,.262-.012*f)}),.0095,ink,5,2)}
   }
   return b
}
function leg(){
   const b=new Draft()
   sweep(b,[ring(new V(0,0,0),.062),ring(new V(.16,.07,0),.056),ring(new V(.27,-.05,.01),.046),ring(new V(.31,-.19,.02),.036)],new T.Color(horned),{sides:8,divisions:14})
   loft(b,[[-.045,.02,.03],[-.03,.058,.085],[.01,.062,.09],[.045,.04,.05],[.06,0,0]],0x6d3440,{segments:12,steps:2,origin:new V(.325,-.205,.035)})
   return b
}
export class Beetles{
   readonly root=new T.Group()
   private parts:Record<'shell'|'head'|Eyes|'legs'|'stars'|'dust',T.InstancedMesh>
   private body=new T.Matrix4()
   private pose=new T.Object3D()
   private m=new T.Matrix4()
   private seeds:number[]=[]
   constructor(u:Fields,readonly actors:readonly Beetle[]){
      const n=actors.length,r=rng(626),glaze=celPaint(u,'vec3 g=brush(patchUV*vec2(1.3,.9));base*=.9+.3*g.r;rim=.34;wrap=.14;spice=.3;'),flat=celPaint(u,'rim=.08;wrap=.3;spice=.1;'),star=new Draft(),ball=new Draft()
      this.root.name='Rhinoceros beetles'
      blossom(star,new V(),new V(1,0,0),new V(0,1,0),.12,0xffc0b8,0xffe9a8);blossom(star,new V(0,0,-.004),new V(-1,0,0),new V(0,1,0),.12,0xffc0b8,0xffe9a8)
      oval(ball,new V(),1,.86,1,0xffffff,{segments:12,steps:7})
      const make=(name:string,b:Draft,paint:T.ShaderMaterial,count:number)=>{const m=new T.InstancedMesh(b.geometry(),paint,count);m.name=name;m.count=0;m.frustumCulled=false;m.instanceMatrix.setUsage(T.DynamicDrawUsage);m.userData.noClip=true;this.root.add(m);return m}
      this.parts={shell:make('Beetle shells',shell(),glaze,n),head:make('Beetle heads',head(),glaze,n),open:make('Beetle eyes',eyes('open'),flat,n),shut:make('Beetle lids',eyes('shut'),flat,n),spun:make('Beetle swirls',eyes('spun'),flat,n),
         legs:make('Beetle legs',leg(),glaze,n*6),stars:make('Beetle stars',star,celPaint(u,'rim=.1;wrap=.4;add=base*.5;'),n*4),dust:make('Beetle dust',ball,celPaint(u,'float over=smoothstep(-.8,.7,n.y);base*=mix(dye(vec3(.62,.46,.42)),dye(vec3(.98,.88,.78)),over);wrap=.5;rim=.2;'),n*8)}
      for(const k of ['stars','dust','open','shut','spun'] as const)this.parts[k].userData.noShade=true
      for(let i=0;i<n*8;i++)this.seeds.push(r())
   }
   private stamp(k:keyof Beetles['parts'],local=true){const m=this.parts[k];this.pose.updateMatrix();m.setMatrixAt(m.count++,local?this.m.multiplyMatrices(this.body,this.pose.matrix):this.pose.matrix);this.pose.scale.setScalar(1)}
   update(t:number,eye:V,seen:(at:V)=>boolean){
      const {pose,parts}=this
      for(const m of Object.values(parts))m.count=0
      this.actors.forEach((e,i)=>{
         if(e.hit>.5||eye.distanceToSquared(e.p)>60*60||!seen(e.p))return
         const asleep=e.mood==='doze'&&e.run<.2||e.mood==='bask'&&e.run<.2,cross=e.mood==='spot',ph=e.phase*(9+13*Math.min(1,e.run/2.6)),tremble=cross?.012*Math.sin(t*63):0
         const over=e.over*Math.PI,rock=e.over*(.11*Math.sin(t*6.2+i)+.05*Math.sin(t*9.7)),breath=asleep?.022*Math.sin(t*1.9+i*2):0,gone=e.hit>=0?1-smooth(.1,.45,e.hit):1
         const bob=e.run>.1?.022*Math.abs(Math.sin(ph)):0,dizzy=e.stars*.09*Math.sin(t*5)
         // Turned over about its waist, belly up.
         pose.position.set(e.p.x+tremble,e.p.y+waist+bob+.02*e.over-.03*e.aim,e.p.z+tremble);pose.rotation.set((-.04*Number(asleep)+.10*e.aim)*(1-e.over),e.yaw,over+rock+dizzy,'YXZ');pose.scale.set(1+.1*e.give,(1-.22*e.give)*(1+breath),1+.1*e.give).multiplyScalar(gone);pose.updateMatrix()
         this.body.copy(pose.matrix).multiply(this.m.makeTranslation(0,-waist,0))
         pose.position.set(0,0,0);pose.rotation.set(0,0,0);pose.scale.setScalar(1)
         this.stamp('shell')
         // It lowers its horn when it means it, and lets it hang when it dozes.
         const nod=.72*e.aim+(asleep?.26+.03*Math.sin(t*1.9+i*2):0)+.12*e.stars*Math.sin(t*4.3),shake=e.over*.3*Math.sin(t*7)+e.stars*.22*Math.sin(t*3.1)
         const set=()=>{pose.position.copy(headAt);pose.rotation.set(nod,shake,0,'YXZ')}
         set();this.stamp('head');set();this.stamp(e.stars>.35?'spun':asleep?'shut':'open')
         for(let k=0;k<6;k++){
            const s=k%2?1:-1,row=Math.floor(k/2),gait=ph+(k%2)*Math.PI+row*2.1,on=clamp(e.run),kick=e.over
            const scrape=cross&&row===0&&s>0?.55*Math.max(0,Math.sin(t*15)):0
            pose.position.set(.40*s*(row===1?1.06:.94),.24,[.36,-.02,-.40][row])
            pose.rotation.set((.32*Math.sin(gait)*on*(1-kick)+.5*Math.sin(t*11+k*1.9)*kick)+scrape,(s<0?Math.PI:0)+s*[-.5,0,.45][row],(.16*Math.max(0,Math.cos(gait))*on+.35*kick*(1+Math.sin(t*13+k*2.3)*.5)),'YXZ')
            this.stamp('legs')
         }
         if(e.stars>.05)for(let k=0;k<4;k++){const a=t*3.4+k*TAU/4;pose.position.set(e.p.x+Math.sin(e.yaw)*.45+Math.sin(a)*.42,e.p.y+1.12+.06*Math.sin(t*5+k),e.p.z+Math.cos(e.yaw)*.45+Math.cos(a)*.42);pose.rotation.set(0,a+t,.4*Math.sin(t*4+k));pose.scale.setScalar(Math.max(.01,e.stars));this.stamp('stars',false)}
         // Snorts while it aims, and a trail of dust once it runs.
         const busy=e.mood==='charge'||e.mood==='skid'
         if(cross||busy)for(let k=0;k<8;k++){
            const q=this.seeds[i*8+k],f=((busy?e.clock*2.6:e.clock*2.1)+k/8)%1,sx=Math.sin(e.yaw),sz=Math.cos(e.yaw)
            if(busy&&e.clock<f*.38||cross&&k>3)continue
            const s=k%2?1:-1,back=busy?-.6-1.5*f:.92+.5*f,w=(busy?.13+.13*q:.05+.05*f)*Math.sin(Math.PI*Math.min(1,f*.9+.1))
            pose.position.set(e.p.x+sx*back+sz*s*(busy?.2+.3*q:.1+.3*f),e.p.y+(busy?.1+.34*f*q:.28+.1*f),e.p.z+sz*back-sx*s*(busy?.2+.3*q:.1+.3*f));pose.rotation.set(0,q*9,0);pose.scale.setScalar(Math.max(.002,w));this.stamp('dust',false)
         }
      })
      for(const m of Object.values(parts)){m.instanceMatrix.needsUpdate=true;m.visible=m.count>0}
   }
}
