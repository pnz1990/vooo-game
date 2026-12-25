import * as T from 'three'
import {oval} from '../art/loft'
import {Draft} from '../art/mesh'
import {blade} from '../art/petals'
import {ring,sweep} from '../art/sweep'
import {V,TAU,clamp,damp,mix,noise,smooth,wrap} from '../math'
import type {Fields} from '../render/field'
import {celPaint} from './paint'

// The people of the islands: one round fruit with a face, thin arms and short
// legs. What makes one of them somebody is said in one line each: how big,
// how wrinkled, what is on the head, and whether there is a beard.
export interface Fruit{
   /** Half the width of the body, and how much higher than wide it is. */
   r:number;tall?:number
   skin:number;light?:number;dark?:number
   /** 0 is as smooth as a grape, 1 is a raisin. */
   wrinkles?:number;seed?:number
   limb?:number;boot?:number;glove?:number
   eye?:number
   /** How far the lids hang: 0 wide awake, 1 asleep. */
   lids?:number
   brow?:number;brows?:number;moustache?:number;beard?:number;cheeks?:number;glasses?:number
   top?:'stem'|'leaf'|'straw'|'scarf'|'beret'|'none';ink?:number
   apron?:number;stick?:boolean;seated?:boolean
   /** See-through like a ripe white grape. */
   clear?:number
}
export interface Pose{
   t:number
   /** What they look at, in the world. */
   look?:V
   /** Is the mouth going? */
   talk?:number
   /** Phase of the steps, and how far the legs swing. */
   step?:number;stride?:number
   /** Off the ground, in metres. */
   hop?:number
   asleep?:number;wave?:number;glad?:number
}
const at=(r:number,tall:number,a:number,h:number,out=1)=>{const y=h*tall*r,w=Math.sqrt(Math.max(0,1-h*h))*r;return new V(Math.sin(a)*w*out,y*(h>0?1:1),Math.cos(a)*w*out*.98)}
export class Fruitling{
   readonly root=new T.Group()
   private readonly body=new T.Group()
   private readonly eyes:T.Object3D[]=[]
   private readonly lids:T.Object3D[]=[]
   private readonly brows:T.Object3D[]=[]
   private readonly arms:T.Object3D[]=[]
   private readonly legs:T.Object3D[]=[]
   private readonly mouth:T.Mesh
   private readonly leg:number
   private turn=0;private nod=0;private was=0
   constructor(u:Fields,readonly f:Fruit){
      const {r,tall=1,skin,wrinkles=0,seed=1,limb=0x5a3a2c,boot=0x4a7a4a,glove=0xf6e8cf,eye=1,top='stem',ink=0x5f9a44}=f,dark=new T.Color(f.dark??skin).multiplyScalar(f.dark?1:.62),light=new T.Color(f.light??skin).lerp(new T.Color(0xffffff),f.light?0:.22)
      this.leg=f.seated?r*.16:r*.42
      const flesh=celPaint(u,`wrap=.2;rim=${(.38-.12*wrinkles).toFixed(2)};float up_=sat(n.y*.5+.5);base*=.78+.34*up_;${f.clear?'float t_=1.-abs(dot(n,normalize(cameraPosition-P)));base=mix(base,base*1.25+vec3(.05,.06,.0),t_*.7);add=base*'+(.16*f.clear).toFixed(3)+'*(.5+t_);':''}`),plain=celPaint(u,'wrap=.12;rim=.3;')
      const b=new Draft(),d=new Draft(),line=(p:V[],w:number|number[],c:number|T.Color,sides=7)=>sweep(d,p.map((q,i)=>ring(q,Array.isArray(w)?w[i]:w)),c instanceof T.Color?c:new T.Color(c),{sides,divisions:Math.max(8,p.length*4)})
      const on=(a:number,h:number,out=1)=>at(r,tall,a,h,out)
      oval(b,new V(),r,r*tall,r*.98,skin,{segments:40,steps:28,
         deform:(p,a,y)=>{
            const h=y/(r*tall);let k=1-.05*smooth(.4,1,Math.abs(h))
            if(wrinkles){const fold=Math.sin(a*9+3*noise(a*1.7+seed,h*2)+seed)*.5+.5,deep=noise(a*2.3+seed*3,h*3.1);k+=wrinkles*(.075*(fold**.6-.6)*(1-h*h*.6)+.06*(deep-.5));if(Math.cos(a)>.5&&h>-.35&&h<.55)k=mix(k,1,.55)}
            p.multiplyScalar(k)
         },
         pigment:(c,a,y)=>{const h=y/(r*tall),fold=wrinkles?Math.sin(a*9+3*noise(a*1.7+seed,h*2)+seed)*.5+.5:.7;c.lerp(light,.62*smooth(-.1,.9,h+.3*(noise(a*2+seed,h*2)-.5))*fold).lerp(dark,.6*wrinkles*(1-fold)+.35*smooth(-.2,-.9,h))}})
      this.body.add(b.mesh(flesh,'Skin'))
      // The face. Eyes and mouth move, so they are pieces of their own.
      const E=r*.205*eye,ea=.40,eh=.13
      for(const s of [-1,1]){
         const g=new T.Group(),e=new Draft(),p=on(s*ea,eh,.955);g.position.copy(p);g.rotation.set(-.04,s*ea*.72,0)
         oval(e,new V(),E,E*1.16,E*.52,0xfffaf0,{segments:18,steps:12})
         oval(e,new V(-s*E*.10,-E*.06,E*.40),E*.50,E*.64,E*.19,0x2b1a2c,{segments:14,steps:9})
         oval(e,new V(-s*E*.10+E*.17,E*.20,E*.55),E*.15,E*.18,E*.06,0xffffff,{segments:8,steps:6})
         g.add(e.mesh(plain,'Eye'))
         const l=new Draft();oval(l,new V(0,0,0),E*1.10,E*1.24,E*.66,skin,{segments:18,steps:10,deform:v=>{if(v.y<0)v.y*=.04},pigment:c=>c.copy(light).lerp(dark,.25)})
         const lid=new T.Group();lid.add(l.mesh(flesh,'Lid'));lid.position.z=E*.02;g.add(lid)
         this.eyes.push(g);this.lids.push(lid);this.body.add(g)
         if(f.brow!==undefined){
            const w=new Draft(),c=new T.Color(f.brow),k=f.brows??1,hold=new T.Group();hold.position.copy(on(s*ea,eh+.26/tall,1.03));hold.rotation.y=s*ea*.7
            sweep(w,[ring(new V(-s*E*.95,-E*.10,0),E*.12*k),ring(new V(0,E*.14,E*.16),E*.34*k),ring(new V(s*E*1.05,-E*.18*k,-E*.1),E*.15*k)],c,{sides:8,divisions:10})
            if(k>1.2)for(let i=0;i<9;i++){const q=i/8*2-1;blade(w,new V(q*E*.9,E*.1,E*.1),new V(q*E*1.25,E*(.15-.75*k*.6)-Math.abs(q)*E*.2,E*.42),new V(0,E*.2,E*.1),new V(E*.14,0,0),c.clone().multiplyScalar(.86),c,{rows:3,cols:1})}
            hold.add(w.mesh(plain,'Brow'));this.brows.push(hold);this.body.add(hold)
         }
         if(f.cheeks)oval(d,on(s*.72,-.12,.985),r*.13,r*.085,r*.05,f.cheeks,{segments:12,steps:7})
      }
      const nose=on(0,.0,1.0);oval(d,nose,r*.085,r*.078,r*.085,new T.Color(skin).lerp(light,.5).lerp(new T.Color(0xe8806a),.22),{segments:14,steps:9})
      const m=new Draft();oval(m,new V(),r*.17,r*.10,r*.045,0x4b1830,{segments:18,steps:9,pigment:(c,_a,y)=>{if(y<-r*.03)c.set(0xd8607a)}})
      this.mouth=m.mesh(plain,'Mouth');this.mouth.position.copy(on(0,-.27/tall,.975));this.body.add(this.mouth)
      if(f.moustache!==undefined)for(const s of [-1,1]){const c=new T.Color(f.moustache),o=on(0,-.13/tall,1.03);sweep(d,[ring(o.clone().add(new V(s*r*.02,0,0)),r*.05),ring(on(s*.26,-.17/tall,1.07),r*.085),ring(on(s*.52,-.14/tall,1.08),r*.058),ring(on(s*.70,.02,1.10),r*.018)],c,{sides:8,divisions:14})}
      if(f.beard!==undefined){
         const c=new T.Color(f.beard),shade=c.clone().multiplyScalar(.78)
         for(let j=0;j<4;j++)for(let i=0;i<13;i++){
            const a=(i-6)*.135*(1-.10*j)+(j%2)*.06,h=-.30-.11*j,root=on(a,Math.max(-.92,h/tall),.99),l=r*(.42+.10*j)*(1-.35*Math.abs(i-6)/6),tip=root.clone().add(new V(Math.sin(a)*l*.25,-l,l*(.24-.05*j)))
            blade(d,root,tip,new V(Math.sin(a)*l*.14,l*.05,l*.20),new V(Math.cos(a),0,-Math.sin(a)).multiplyScalar(l*.20),shade,c.clone().multiplyScalar(.92+.12*((i*7+j*3)%5)/5),{rows:4,cols:2,taper:.7})
         }
      }
      if(f.glasses!==undefined){
         const c=new T.Color(f.glasses),R=E*1.42,mid:V[]=[]
         for(const s of [-1,1]){
            const o=on(s*ea,eh,1.10),x=new V(Math.cos(s*ea*.72),0,-Math.sin(s*ea*.72)),loop=[];for(let i=0;i<=20;i++){const a=i/20*TAU;loop.push(o.clone().addScaledVector(x,Math.cos(a)*R).add(new V(0,Math.sin(a)*R,0)))}
            line(loop,r*.019,c,6);mid.push(o.clone().addScaledVector(x,-s*R));line([o.clone().addScaledVector(x,s*R),on(s*1.35,eh+.05,1.02)],r*.016,c,5)
         }
         line([mid[0],on(0,eh+.06,1.13),mid[1]],r*.019,c,6)
      }
      this.hat(d,r,tall,top,ink)
      if(f.apron!==undefined){
         const c=new T.Color(f.apron),k=d.count,p=new V(),n=16,rows=8
         for(let j=0;j<=rows;j++)for(let i=0;i<=n;i++){const v=j/rows,a=(i/n*2-1)*mix(.70,1.0,smooth(0,.35,v))*Math.sqrt(Math.max(.02,1-Math.pow(v,5))),h=mix(-.36,-.93,v)/1;p.copy(on(a,h/Math.max(1,tall*.98),1.035+.02*Math.sin(a*22)*v));d.point(p,c.clone().multiplyScalar(j===rows||i===0||i===n?.84:.96+.06*Math.sin(a*22)),i/n,v,.95,0,0)}
         d.join(k,n,rows);line(Array.from({length:17},(_,i)=>on((i/16)*TAU-Math.PI,-.38/tall,1.03)),r*.028,c.clone().multiplyScalar(.85),6)
      }
      this.body.add(d.mesh(plain,'Trim'));this.body.position.y=this.leg+r*tall*.94;this.root.add(this.body)
      // Arms hang from the sides, legs from below.
      for(const s of [-1,1]){
         const g=new Draft(),h=new T.Group(),l=r*.86;h.position.copy(on(s*1.52,-.08,.95))
         sweep(g,[ring(new V(),r*.062),ring(new V(s*r*.14,-l*.42,r*.10),r*.052),ring(new V(s*r*.06,-l*.80,r*.28),r*.050)],new T.Color(limb),{sides:8,divisions:9})
         oval(g,new V(s*r*.05,-l*.88,r*.33),r*.125,r*.115,r*.135,glove,{segments:12,steps:8});oval(g,new V(-s*r*.05,-l*.82,r*.40),r*.05,r*.045,r*.07,glove,{segments:8,steps:6})
         if(f.stick&&s>0){sweep(g,[ring(new V(s*r*.05,-l*.88-this.leg-r*tall*.62,r*.42),r*.030),ring(new V(s*r*.05,-l*.88,r*.38),r*.036),ring(new V(s*r*.05,-l*.30,r*.37),r*.040),ring(new V(s*r*.12,-l*.14,r*.30),r*.046),ring(new V(s*r*.22,-l*.20,r*.24),r*.040)],new T.Color(0x8a5f3a),{sides:8,divisions:20})}
         h.add(g.mesh(plain,'Arm'));this.arms.push(h);this.body.add(h)
         const q=new Draft(),k=new T.Group();k.position.set(s*r*.34,this.leg+r*tall*.10,f.seated?r*.55:0)
         sweep(q,[ring(new V(),r*.075),ring(new V(0,-this.leg*.6-r*tall*.06,f.seated?r*.22:0),r*.066)],new T.Color(limb),{sides:8,divisions:4})
         oval(q,new V(0,-this.leg-r*tall*.10+r*.085,(f.seated?r*.30:0)+r*.08),r*.15,r*.10,r*.22,boot,{segments:14,steps:9,deform:v=>{if(v.y<0)v.y*=.7}})
         k.add(q.mesh(plain,'Leg'));this.legs.push(k);this.root.add(k)
      }
      this.root.traverse(o=>{o.castShadow=false})
   }
   private hat(d:Draft,r:number,tall:number,top:string,ink:number){
      const y=r*tall,c=new T.Color(ink),stem=new T.Color(0x7a5a34),s=(p:V[],w:number[],k:T.Color)=>sweep(d,p.map((q,i)=>ring(q,w[i])),k,{sides:8,divisions:p.length*4})
      const leaf=(a:number,l:number,droop:number,w=.42)=>{const dir=new V(Math.sin(a),0,Math.cos(a));blade(d,new V(0,y*.97,0),dir.clone().multiplyScalar(l).add(new V(0,y*.97-droop,0)),new V(0,l*.26,0),new V(dir.z,0,-dir.x).multiplyScalar(l*w),c.clone().multiplyScalar(.7),c,{rows:8,cols:4,taper:.62,crease:-.16})}
      if(top!=='none')s([new V(0,y*.92,0),new V(r*.05,y+r*.20,-r*.02),new V(r*.16,y+r*.36,-r*.05)],[r*.085,r*.06,r*.075],stem)
      if(top==='stem'){leaf(.9,r*.62,r*.02);leaf(-2.0,r*.44,r*.05)}
      if(top==='leaf')for(let i=0;i<5;i++)leaf(i*TAU/5+.3,r*1.02,r*.46,.50)
      if(top==='straw'||top==='beret'){
         const straw=top==='straw',k=d.count,n=32,rows=12
         for(let j=0;j<=rows;j++)for(let i=0;i<=n;i++){
            const v=j/rows,a=i%n/n*TAU,w=straw?(v<.5?mix(1.42,.70,v*2):.70*Math.sqrt(Math.max(0,1-((v-.5)*2)**2))):.94*Math.sin(Math.PI*Math.pow(v,.8)*.98+.02),h=straw?(v<.5?.62+.06*Math.sin(a*3)*(1-v*2):.64+.46*Math.sin((v-.5)*Math.PI)):.60+.42*v
            d.point(new V(Math.sin(a)*w*r+(straw?0:r*.14*v),h*y+(straw?0:-.10*r*Math.sin(a)*v),Math.cos(a)*w*r),c.clone().multiplyScalar((straw?.86+.16*(Math.sin(v*70)*.5+.5):.9+.1*v)*(straw&&v>.5&&v<.62?.55:1)),a*3,v,.9,0,0)
         }
         d.join(k,n,rows,true)
      }
      if(top==='scarf'){
         const k=d.count,n=36,rows=10
         for(let j=0;j<=rows;j++)for(let i=0;i<=n;i++){const v=j/rows,a=(i/n*2-1)*Math.PI,front=smooth(2.0,.85,Math.abs(a)),h=mix(mix(-.42,.56,front),.995,v),p=at(r,tall,a,h,1.045);d.point(p,c.clone().multiplyScalar(((Math.floor(a*4+20)+Math.floor(v*5))%2?.86:1)),i/n,v,.92,0,0)}
         d.join(k,n,rows)
         for(const e of [-1,1])blade(d,at(r,tall,0,-.62,1.02).multiplyScalar(1).add(new V(0,0,0)),at(r,tall,e*.22,-.92,1.10),new V(0,0,r*.12),new V(r*.09,0,0),c.clone().multiplyScalar(.8),c,{rows:4,cols:2})
      }
   }
   pose({t,look,talk=0,step=0,stride=0,hop=0,asleep=0,wave=0,glad=0}:Pose){
      const {f,body,root}=this,{r,tall=1,seed=1,lids=0}=f,dt=clamp(t-this.was,0,.1);this.was=t
      const own=t+seed*1.7,breath=Math.sin(own*(asleep?1.1:1.9))
      let turn=0,nod=.05*Math.sin(own*.7)
      if(look&&!asleep){const d=look.clone().sub(root.position);turn=clamp(wrap(Math.atan2(d.x,d.z)-root.rotation.y),-.9,.9)*.8;nod=clamp((root.position.y+r*1.5-look.y-1)*.30,-.42,.3)}
      this.turn=damp(this.turn,turn,6,dt);this.nod=damp(this.nod,asleep?.30:nod,5,dt)
      const squash=1+.018*breath-.06*Math.min(1,hop*5)*0+talk*.018*Math.sin(own*13),swing=Math.sin(step)
      body.scale.set(1/Math.sqrt(squash),squash,1/Math.sqrt(squash))
      body.rotation.set(this.nod+.05*glad*Math.sin(own*9),this.turn,(asleep?.08:.025)*Math.sin(own*.8)+.10*swing*stride)
      body.position.y=this.leg+r*tall*.94+hop+Math.abs(Math.cos(step))*stride*r*.10
      const blink=Math.max(smooth(.10,.03,Math.abs((own*.31)%1-.5)*3.2),asleep),shut=clamp(Math.max(blink,lids*(1-.5*glad)))
      for(const l of this.lids){l.visible=shut>.02;l.rotation.x=mix(-1.15,.0,Math.min(1,shut*1.15));l.scale.setScalar(1);const c=l.children[0];c.scale.y=shut>.9?-1:1;c.scale.z=1}
      for(const e of this.eyes)e.scale.y=1-.10*glad
      this.brows.forEach((b,i)=>{b.position.y=at(r,tall,.4,.13+.26/tall,1.03).y+r*(.05*talk*Math.sin(own*5+i)+.10*glad-.05*asleep);b.rotation.z=(i?1:-1)*(-.10*glad)})
      const open=talk*(.45+.55*Math.abs(Math.sin(own*11.3))*(.6+.4*Math.sin(own*4.1)));this.mouth.scale.set(1+.25*glad-.25*open,mix(.16+.35*glad,1.25,open),1)
      this.arms.forEach((a,i)=>{const s=i?1:-1;a.rotation.set(-.55*talk*Math.max(0,Math.sin(own*3.1+i*1.7))-.5*s*swing*stride-(i?0:2.3*wave)-.25*glad*Math.abs(Math.sin(own*9)),0,s*(.12+.20*talk*Math.sin(own*2.3+i))+(i?0:-.5*wave*Math.abs(Math.sin(own*7)))+(hop>.02?s*.8:0));if(f.stick&&i)a.rotation.set(-.06+.04*Math.sin(own*.8),0,.05)})
      this.legs.forEach((l,i)=>{const s=i?1:-1;l.position.y=this.leg+r*tall*.10+hop;l.rotation.x=f.seated?.14*Math.sin(own*2.1+i*2):-.75*s*swing*stride+(hop>.02?.4*s:0)})
   }
}
