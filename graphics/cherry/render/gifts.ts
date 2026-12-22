import * as T from 'three'
import {V,TAU,clamp,mix,rng,smooth} from '../../src/math'
import {Draft} from '../../src/art/mesh'
import {loft,oval} from '../../src/art/loft'
import {petal,piping} from '../../src/cast/form'
import {celPaint} from '../../src/cast/paint'
import type {Vooo} from '../../src/cast/vooo'
import type {Fields} from '../../src/render/field'
import {shield} from '../../berry/render/heritage'
import {gem} from '../../berry/render/treasure'
import {squall} from '../game/gifts'
import type {Run} from '../game/run'

// The prizes themselves, as he holds them up out of the chest. All of them
// are about as big as his two hands.
const gold=0xe9b04a,pale=0xffe7a6,red=0xb8433f,wood=0x7a4a2c,fine={segments:14,steps:6}
const shiny='rim=.3;wrap=.2;add=base*.26;'
export const cloth=0xc9862b,lining=0xf2c35b
function star(b:Draft,at:V,size:number,colour:number,deep=.3){
   const c=new T.Color(colour)
   for(const s of [-1,1]){
      const k=b.point(at.clone().add(new V(0,0,s*size*deep)),c.clone().multiplyScalar(1.12))
      for(let i=0;i<10;i++){const a=i*TAU/10,r=size*(i%2?.46:1);b.point(at.clone().add(new V(Math.sin(a)*r,Math.cos(a)*r,0)),c)}
      for(let i=0;i<10;i++){const p=k+1+i,q=k+1+(i+1)%10;if(s>0)b.triangle(k,q,p);else b.triangle(k,p,q)}
   }
}
export function treasureBell(u:Fields){
   const b=new Draft()
   loft(b,[[-.105,.128,.128],[-.112,.140,.140],[-.095,.142,.142],[-.07,.122,.122],[-.02,.097,.097],[.045,.086,.086],[.088,.062,.062],[.108,.024,.024],[.112,0,0]],gold,{segments:32,steps:3,
      pigment:(c,a,y)=>{if(y<-.088)c.set(pale);else if(Math.abs(y+.045)<.008||Math.abs(y-.052)<.006)c.multiplyScalar(.62);else c.multiplyScalar(.93+.1*Math.cos(a*2))}})
   loft(b,[[-.098,.116,.116],[-.03,.088,.088],[.03,.07,.07]],0x6d4318,{segments:24,steps:2,reverse:true})
   piping(b,[new V(0,.02,0),new V(.006,-.06,.01),new V(.012,-.11,.02)],.007,0x8a5a22,5,2)
   oval(b,new V(.014,-.128,.022),.027,.03,.027,pale,fine)
   piping(b,Array.from({length:13},(_,i)=>{const a=i*Math.PI/12;return new V(Math.cos(a)*.034,.106+Math.sin(a)*.052,0)}),.0095,gold,7,1)
   // A blossom on the side of it, and a red bow on top.
   for(let i=0;i<5;i++){const a=i*TAU/5;petal(b,new V(0,-.012,.098),new V(Math.sin(a)*.045,-.012+Math.cos(a)*.045,.096),new V(Math.cos(a)*.015,-Math.sin(a)*.015,0),pale)}
   for(const s of [-1,1]){petal(b,new V(0,.112,.012),new V(s*.115,.146,.028),new V(0,.034,0),red,new V(0,0,.02));petal(b,new V(0,.108,.014),new V(s*.066,.018,.082),new V(s*.02,.006,0),red,new V(0,0,.012))}
   oval(b,new V(0,.112,.016),.019,.017,.016,0xd4625a,fine)
   return b.mesh(celPaint(u,shiny),'Treasure Bell')
}
export function magnetBlossom(u:Fields){
   const root=new T.Group(),b=new Draft(),pink=new T.Color(0xf39bb0),deep=new T.Color(0xc9405f),p=new V()
   for(let i=0;i<5;i++){
      const a=i*TAU/5,k=b.count
      for(let j=0;j<=9;j++)for(let q=-4;q<=4;q++){
         const t=j/9,s=q/4,w=.088*Math.sin(Math.PI*clamp(t*.86+.06))**.7,notch=.022*smooth(.8,1,t)*(1-Math.abs(s)),r=.018+.142*t-notch
         p.set(Math.sin(a)*r+Math.cos(a)*s*w,Math.cos(a)*r-Math.sin(a)*s*w,.045*t*t+.03*s*s*t)
         b.point(p,pink.clone().lerp(deep,smooth(.42,.02,t)),s,t,.98)
      }
      b.join(k,8,9)
   }
   for(let i=0;i<11;i++){const a=i*TAU/11,r=.043+.014*(i%2);piping(b,[new V(0,0,.01),new V(Math.sin(a)*r*.6,Math.cos(a)*r*.6,.05),new V(Math.sin(a)*r,Math.cos(a)*r,.07)],.0032,pale,4,1);oval(b,new V(Math.sin(a)*r,Math.cos(a)*r,.073),.0078,.0078,.0078,gold,{segments:8,steps:4})}
   oval(b,new V(0,0,.016),.028,.028,.022,gold,fine)
   const flower=b.mesh(celPaint(u,'rim=.26;wrap=.34;add=base*.3;'),'Magnet Blossom'),swarm=new T.Group(),stone=gem(),mat=celPaint(u,'rim=.24;add=.73*base+vec3(.016,.139,.074);')
   for(let i=0;i<4;i++){const m=new T.Mesh(stone,mat),a=i*TAU/4+.4;m.scale.setScalar(.36);m.position.set(Math.sin(a)*.205,Math.cos(a)*.205,.05);m.rotation.z=-a;swarm.add(m)}
   root.add(flower,swarm)
   // The gems circle round it, closer and closer.
   root.userData.show=(t:number)=>{swarm.rotation.z=-t*1.9;swarm.scale.setScalar(1-.22*Math.sin(t*2.6)**2)}
   return root
}
export function dewFlask(u:Fields){
   const root=new T.Group(),glass=new Draft(),b=new Draft()
   loft(glass,[[-.142,0,0],[-.14,.052,.052],[-.112,.094,.094],[-.064,.108,.108],[-.016,.088,.088],[.022,.046,.046],[.046,.044,.044],[.076,.062,.062],[.104,.057,.057],[.126,.030,.030],[.146,.022,.022]],0x86d8d2,{segments:30,steps:3,
      pigment:(c,a,y)=>{c.lerp(new T.Color(0xe9fff4),clamp(.24*smooth(.5,.95,Math.cos(a-.6))+.5*smooth(-.02,.08,y)));if(y<.03)c.lerp(new T.Color(0x3fb7c4),.42*smooth(.03,-.12,y))}})
   loft(b,[[.14,.026,.026],[.146,.029,.029],[.172,.027,.027],[.178,.019,.019],[.18,0,0]],wood,{segments:14,steps:2})
   for(const y of [.030,.041])piping(b,Array.from({length:19},(_,i)=>{const a=i*TAU/18;return new V(Math.sin(a)*.050,y,Math.cos(a)*.050)}),.0068,red,6,1)
   for(const s of [-1,1])piping(b,[new V(s*.01,.036,.052),new V(s*.03,-.004,.082),new V(s*.026,-.058,.118),new V(s*.034,-.096,.112)],.0052,red,5,3)
   oval(b,new V(0,.036,.056),.014,.012,.01,0xd4625a,fine)
   root.add(glass.mesh(celPaint(u,'rim=.5;wrap=.3;add=base*(.16+.07*sin(t*2.1+P.y*21.));'),'Dew'),b.mesh(celPaint(u,shiny),'Cord and cork'))
   return root
}
export function heartPetal(u:Fields){
   const b=new Draft(),inner=new T.Color(0xff6f7d),outer=new T.Color(0xffc3cc),p=new V()
   // One petal of a blossom, with the notch at its tip that makes a heart.
   for(const back of [0,1]){
      const k=b.count
      for(let j=0;j<=16;j++)for(let q=-8;q<=8;q++){
         const t=j/16,s=q/8,w=.128*Math.sin(Math.PI*clamp(.05+t*.80))**.82,y=-.15+.30*t-.062*smooth(.62,1,t)*Math.max(0,1-Math.abs(s)*1.5)-.05*smooth(.75,1,t)*s*s*s*s
         const thick=.026*Math.sqrt(Math.max(0,1-s*s))*Math.sin(Math.PI*clamp(t*.94+.03))
         p.set(s*w,y,(back?-1:1)*thick+.05*(t-.4)**2+.034*s*s)
         b.point(p,outer.clone().lerp(inner,clamp(smooth(.9,.1,t)*.9+.2*(1-Math.abs(s)))),s,t,.985)
      }
      b.join(k,16,16,!!back)
   }
   return b.mesh(celPaint(u,'rim=.3;wrap=.36;float vein=smoothstep(.10,.0,abs(patchUV.x-.0))*.5+.5*smoothstep(.06,.0,abs(abs(patchUV.x)-.42*patchUV.y));base*=1.-.10*vein*step(.06,patchUV.y);add=base*(.40+.12*sin(t*3.));'),'Heart Petal')
}
export function cherryTwins(u:Fields){
   const b=new Draft(),dark=new T.Color(0x7d1528)
   for(const s of [-1,1]){
      const at=new V(s*.079,-.062-.012*s,.01*s)
      loft(b,[[-.074,0,0],[-.070,.030,.030],[-.036,.071,.069],[.012,.079,.077],[.048,.062,.060],[.060,.030,.029],[.050,.008,.008]],0xd1273c,{segments:26,steps:3,origin:at,
         pigment:(c,a,y)=>{c.lerp(dark,.55*smooth(.03,-.07,y));c.lerp(new T.Color(0xff8f86),.7*smooth(.86,.99,Math.cos(a-.55*s+.3))*smooth(-.01,.02,y)*smooth(.052,.03,y))}})
      piping(b,[new V(at.x,at.y+.052,at.z),new V(s*.062,.045,.004),new V(s*.026,.118,0),new V(0,.158,0)],.0062,0x6f8a3a,6,4)
   }
   petal(b,new V(0,.156,0),new V(.135,.196,.02),new V(-.012,.043,0),0x5d9a3f,new V(0,.012,.016))
   petal(b,new V(0,.156,0),new V(-.096,.204,-.012),new V(.012,.030,0),0x7bb34d,new V(0,.010,.012))
   oval(b,new V(0,.160,0),.014,.011,.012,wood,fine)
   return b.mesh(celPaint(u,'rim=.34;wrap=.18;add=base*.24;'),'Cherry Twins')
}
// The buckler he has carried since the first island, with the storm let into
// it: the walnut has gone to blue slate, and three arms of a whirl run from
// the boss out to the rim.
export function gild(m:T.Mesh){
   if(m.userData.gilt)return m
   m.geometry=m.geometry.clone();m.userData.gilt=true
   const c=m.geometry.getAttribute('color') as T.BufferAttribute,at=m.geometry.getAttribute('position'),tint=new T.Color(),slate=new T.Color(0x2b6aa3),light=new T.Color(0xffd873)
   for(let i=0;i<c.count;i++){
      tint.fromBufferAttribute(c,i)
      const bright=Math.max(tint.r,tint.g,tint.b),r=Math.hypot(at.getX(i)/.37,at.getY(i)/.41)
      if(bright<.5&&r<.9)tint.copy(slate).multiplyScalar(.70+.42*r)
      else if(bright>=.35)tint.lerp(light,.6)
      c.setXYZ(i,tint.r,tint.g,tint.b)
   }
   const b=new Draft(),pearl=new T.Color(pale),p=new V()
   for(let k=0;k<3;k++){
      const q=b.count
      for(let j=0;j<=18;j++)for(let i=-1;i<=1;i++){
         const f=j/18,r=mix(.30,.86,f),a=k*TAU/3+.52+1.75*f+i*.21*Math.sin(Math.PI*clamp(f*1.02))**.8*(1-.45*f)
         // The shell is a shallow cup. Lie on it, a hair above the paint.
         const x=Math.sin(a),y=Math.cos(a),deep=r<.62?mix(.119,.074,r/.62):mix(.074,.046,(r-.62)/.223)
         p.set(x*.342*(1+.166*y)*r,(y*.399+.043*x*x-.041*smooth(.71,1,-y)**2)*r,deep+.005+(i?0:.004));b.point(p,pearl,i,f,.98)
      }
      b.join(q,2,18,true)
   }
   const whirl=b.mesh(m.material as T.Material,'Whirl');m.add(whirl)
   return m
}
export function stormBuckler(u:Fields){const m=gild(shield(u));m.visible=true;m.scale.setScalar(.746);const g=new T.Group();g.add(m);return g}
export function cometScarf(u:Fields){
   const b=new Draft(),body=new T.Color(cloth),edge=new T.Color(lining),night=new T.Color(0x8e4f1c),p=new V()
   // Folded three times over, with both ends left hanging out of it.
   const fold=(y:number,w:number,h:number,d:number,lean:number)=>{
      const k=b.count,n=30,m=10
      for(let j=0;j<=m;j++)for(let i=0;i<=n;i++){
         const s=j/m*2-1,a=i/n*TAU,c=Math.cos(a),q=Math.sin(a),soft=1-.16*s**6
         p.set(s*w*(1+.03*q),y+lean*s+q*h*soft*(1+.1*Math.sin(s*5+y*40)),Math.sign(c)*Math.abs(c)**.7*d*soft+.006*Math.sin(s*9+y*50))
         b.point(p,body.clone().lerp(night,.55*smooth(.35,-.9,q)).lerp(edge,.75*smooth(.86,.93,Math.abs(s))),s,i/n,.98)
      }
      b.join(k,n,m,true)
   }
   fold(-.058,.150,.033,.068,.004);fold(0,.156,.034,.072,-.005);fold(.058,.148,.033,.066,.006)
   const hang=(x:number,long:number,sway:number,z:number)=>{
      const k=b.count
      for(let j=0;j<=14;j++)for(let i=0;i<=8;i++){
         const f=j/14,s=i/4-1
         p.set(x+s*(.046+.010*f)+sway*f*f,.074-.02*Math.cos(f*3)-long*f,z+.016*Math.sin(f*8+s*1.4)+.02*smooth(0,.2,f))
         b.point(p,body.clone().lerp(edge,Math.max(smooth(.70,.8,Math.abs(s)),smooth(.86,.9,f)*smooth(.99,.95,f))),s,f,.98)
      }
      b.join(k,8,14,true)
      for(let i=0;i<5;i++){const at=new V(x+(i/2-1)*.050+sway,.094-long,z+.02);piping(b,[at,at.clone().add(new V((i/2-1)*.006,-.032,.002))],.0045,lining,4,1)}
   }
   hang(-.082,.21,-.02,.074);hang(.074,.262,.024,.078)
   star(b,new V(-.004,-.004,.079),.050,pale,.22);star(b,new V(-.096,-.070,.103),.026,pale,.22);star(b,new V(.094,-.100,.103),.030,pale,.22);star(b,new V(.02,.060,.074),.020,pale,.22)
   return b.mesh(celPaint(u,'rim=.3;wrap=.22;float knit=texture(daubs,patchUV*vec2(1.9,2.6)).r-.41;base*=1.+.10*knit;add=base*.16;'),'Comet Scarf')
}

function sparkle(){
   const b=new Draft(),white=new T.Color(0xfff0b8),k=b.point(new V(),white)
   for(let i=0;i<8;i++){const a=i*TAU/8;b.point(new V(Math.sin(a),Math.cos(a),0).multiplyScalar(i%2?.2:1),white)}
   for(let i=0;i<8;i++)b.triangle(k,k+1+(i+1)%8,k+1+i)
   return b.geometry()
}
interface Mote{at:V;v:V;born:number;life:number;size:number}
// What the prizes do that one can see: the ring of the storm, and the tail
// of the comet.
export class Boons{
   readonly root=new T.Group()
   private ring:T.Mesh
   private spent={value:9}
   private tail:T.InstancedMesh
   private motes:Mote[]=Array.from({length:110},()=>({at:new V(),v:new V(),born:-9,life:1,size:0}))
   private next=0
   private owed=0
   private last=new V()
   private tip=new V()
   private spin=new T.Object3D()
   private r=rng(4471)
   private worn='sky'
   constructor(u:Fields,readonly run:Run,readonly hero:Vooo,readonly buckler:T.Mesh){
      const b=new Draft(),white=new T.Color(0xffffff),p=new V()
      for(let j=0;j<=5;j++)for(let i=0;i<=72;i++){const a=i*TAU/72;p.set(Math.sin(a)*(.72+.28*j/5),.55*Math.sin(j/5*Math.PI)*.4,Math.cos(a)*(.72+.28*j/5));b.point(p,white,i/72,j/5,1,0,0)}
      b.join(0,72,5)
      this.ring=b.mesh(celPaint(u,/*glsl*/`
         float f=patchUV.y,a=patchUV.x*6.2831853,left=sat(1.-spent_/.5);
         float curl=sin(a*9.+f*7.-spent_*26.)*.5+.5;
         float body=smoothstep(0.,.5,f)*smoothstep(1.,.86,f)*(.42+.58*curl)*left;
         if(body<rand(gl_FragCoord.xy)*.96+.02)discard;
         base=mix(dye(vec3(.42,.72,.98)),dye(vec3(1.,.93,.70)),smoothstep(.5,.92,f));
         diffuseOnly=1.;add=base*.55;`.replaceAll('spent_','spentStorm'),{spentStorm:this.spent}),'The storm in the shield')
      const material=this.ring.material as T.ShaderMaterial
      material.fragmentShader='uniform float spentStorm;\n'+material.fragmentShader
      this.ring.frustumCulled=false;this.ring.visible=false
      this.tail=new T.InstancedMesh(sparkle(),celPaint(u,'diffuseOnly=1.;base=mix(base,dye(vec3(1.,.74,.32)),.5);add=base*1.15;'),this.motes.length)
      this.tail.name='Tail of the comet';this.tail.frustumCulled=false;this.tail.instanceMatrix.setUsage(T.DynamicDrawUsage);this.tail.visible=false
      this.root.add(this.ring,this.tail)
   }
   // The scarf he has chosen, or the one he came with.
   dress(){
      const {id,tint}=this.run.stall.scarf
      if(id===this.worn)return
      this.worn=id
      if(tint)this.hero.scarf.dye(...tint);else this.hero.scarf.plain()
   }
   render(t:number,dt:number,camera:T.Camera){
      const {run,ring,hero}=this,{gifts,hero:h}=run,{at,age}=gifts.burst
      if(gifts.has('storm'))gild(this.buckler)
      ring.visible=age<.5&&!run.trail.prize
      if(ring.visible){
         this.spent.value=age
         const w=squall*(1-(1-clamp(age/.42))**3)
         ring.position.copy(at).y+=.12+.3*age;ring.scale.set(Math.max(.2,w),1+1.4*clamp(age/.3),Math.max(.2,w))
      }
      if(run.trail.prize&&run.trail.revealAge<1.2)return
      this.dress()
      if(!gifts.has('comet')){this.last.copy(h.p);return}
      const {tail,motes,tip,spin,r}=this
      hero.scarf.end(tip)
      const pace=dt>0?tip.distanceTo(this.last)/dt:0
      if(!run.trail.prize&&pace>2.9&&pace<60&&dt>0){
         this.owed=Math.min(6,this.owed+dt*mix(22,62,smooth(3.4,7,pace)))
         for(;this.owed>=1;this.owed--){
            const m=motes[this.next=(this.next+1)%motes.length],f=r(0,1)
            m.at.lerpVectors(this.last,tip,f).add(new V(r(-.09,.09),r(-.09,.09),r(-.09,.09)))
            m.v.set(r(-.24,.24),r(-.05,.34),r(-.24,.24));m.born=t;m.life=r(.7,1.7);m.size=r(0,1)<.16?r(.11,.15):r(.035,.085)
         }
      }
      this.last.copy(tip)
      let n=0
      for(const m of motes){
         const f=(t-m.born)/m.life
         if(f<0||f>=1)continue
         spin.position.copy(m.at).addScaledVector(m.v,(t-m.born));spin.quaternion.copy(camera.quaternion);spin.rotateZ(t*1.6+m.size*90)
         spin.scale.setScalar(m.size*smooth(0,.035,f)*(1-f)**.8*(.8+.2*Math.sin(t*17+m.size*400)));spin.updateMatrix()
         tail.setMatrixAt(n++,spin.matrix)
      }
      tail.count=n;tail.visible=n>0;tail.instanceMatrix.needsUpdate=true
   }
}
