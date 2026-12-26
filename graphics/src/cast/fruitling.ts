import * as T from 'three'
import {oval} from '../art/loft'
import {Draft} from '../art/mesh'
import {blade,leaf as shaped,outlines} from '../art/petals'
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
   /** The dots on the scarf, or the ribbon round the hat. */
   second?:number
   apron?:number
   /** Sits, and so far in front of the middle of him the seat ends: there his knees are. */
   seated?:number
   /** Leans on a stick, and the ground lies so far below his seat. */
   stick?:number
   /** Knits with yarn of that colour. */
   yarn?:number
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
/** How far the lids turn until the eye is shut. */
const shutAt=1.42
const ink3=(ink:number)=>{const {r,g,b}=new T.Color(ink);return `vec3(${r.toFixed(3)},${g.toFixed(3)},${b.toFixed(3)})`}
/** The skin of a fruit: daubs of the brush, fine veins from the stalk down, and the pale bloom on top that rubs off in
 * patches. It is painted in the space of the body, so there is no seam down the back. */
const skinned=(u:Fields,{r,tall=1,wrinkles=0,clear=0,seed=1}:Fruit)=>{
   const m=celPaint(u,/*glsl*/`
      vec3 q_=vOwn/vec3(${r.toFixed(3)},${(r*tall).toFixed(3)},${r.toFixed(3)});vec2 lies_=q_.xz*.21+q_.y*vec2(.09,.16)+${(seed*.137%1).toFixed(3)};
      vec4 daub_=texture(randomField,lies_),fine_=texture(randomField,lies_*3.7+.3);
      float up_=sat(n.y*.5+.5),t_=1.-abs(dot(n,normalize(cameraPosition-P))),turn_=atan(q_.x,q_.z);
      float vein_=(1.-smoothstep(.03,.20,abs(sin(turn_*5.5+.9*(daub_.g-.5)+.5*(fine_.r-.5)))))*smoothstep(1.,.62,abs(q_.y))*smoothstep(.36,.58,fine_.b+.22);
      base*=.76+.34*up_+.30*(daub_.r-.5)+.12*(fine_.g-.5);
      base=mix(base,base*1.16+.018,vein_*${mixed(.30,.75,clear)});
      base=mix(base,mix(base,vec3(.80,.83,.80),.5),${mixed(.10,.34,clear)}*smoothstep(.50,.80,daub_.b+.34*q_.y+.12*(fine_.r-.5)));
      ${clear?`base=mix(base,base*vec3(1.22,1.24,1.02)+vec3(.03,.04,.0),t_*.8);add=base*${(.11*clear).toFixed(3)}*(.35+1.3*t_);`:''}
      wrap=.16;broad=.20;rim=${(.38-.12*wrinkles).toFixed(2)};`,{},'vOwn=position;')
   m.vertexShader='varying vec3 vOwn;\n'+m.vertexShader
   m.fragmentShader=m.fragmentShader.replace('void main(){','varying vec3 vOwn;\nvoid main(){')
   return m
}
const mixed=(a:number,b:number,k:number)=>mix(a,b,clamp(k)).toFixed(3)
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
      const {r,tall=1,skin,wrinkles=0,seed=1,limb=0x5a3a2c,boot=0x4a7a4a,glove=0xf6e8cf,eye=1}=f,dark=new T.Color(f.dark??skin).multiplyScalar(f.dark?1:.62),light=new T.Color(f.light??skin).lerp(new T.Color(0xffffff),f.light?0:.22)
      this.leg=f.seated!==undefined?r*.16:r*.42
      const flesh=skinned(u,f),plain=celPaint(u,'wrap=.12;broad=.08;rim=.3;')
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
         // The lid is half a ball that turns about the axis of the eye, from behind it over the top of it down to the lower rim.
         const l=new Draft();oval(l,new V(),1,1,1,skin,{segments:28,steps:16,deform:v=>{if(v.y<0)v.y*=.05},pigment:(c,_a,y)=>{c.copy(light).lerp(dark,.25);if(y<.10)c.lerp(dark,.75).multiplyScalar(.7)}})
         // A line that lies on top of it while it is open, and is the lashes when it is shut.
         sweep(l,Array.from({length:15},(_,i)=>{const a=(i/7-1)*1.18,x=.80*Math.sin(a),y=-.02-.46*Math.cos(a);return ring(new V(x,y,Math.sqrt(1-x*x-y*y)).multiplyScalar(1.004).applyAxisAngle(new V(1,0,0),-shutAt),.012+.030*Math.cos(a*1.2))}),dark.clone().multiplyScalar(.45),{sides:7,divisions:28})
         const lid=new T.Group();lid.scale.set(E*1.10,E*1.24,E*.66);lid.add(l.mesh(flesh,'Lid'));lid.position.z=E*.02;g.add(lid)
         this.eyes.push(g);this.lids.push(lid);this.body.add(g)
         if(f.brow!==undefined){
            const w=new Draft(),c=new T.Color(f.brow),k=f.brows??1,hold=new T.Group();hold.position.copy(on(s*ea,eh+.26/tall,1.03));hold.rotation.y=s*ea*.7
            if(k>1.2)for(const [i,q] of [0,.5,1,.25,.75].entries()){
               const m=Math.sqrt(k)*.86,far=1.22+.24*q-.9*(q-.5)**2
               sweep(w,[ring(new V(-s*E*(.86-.10*q),-E*(.02+.16*q),E*.02),E*.07*m),ring(new V(-s*E*.30,E*(.26-.30*q),E*(.17+.05*q)),E*.20*m),ring(new V(s*E*.42,E*(.40-.52*q),E*(.17+.06*q)),E*.19*m),ring(new V(s*E*far,E*(.52-1.02*q),-E*.02),E*.016)],c.clone().multiplyScalar(i<3?.93:1.03),{sides:10,divisions:18})
            }else sweep(w,[ring(new V(-s*E*.95,-E*.10,0),E*.12*k),ring(new V(0,E*.14,E*.16),E*.34*k),ring(new V(s*E*1.05,-E*.18*k,-E*.1),E*.15*k)],c,{sides:10,divisions:12})
            hold.add(w.mesh(plain,'Brow'));this.brows.push(hold);this.body.add(hold)
         }
         if(f.cheeks)oval(d,on(s*.72,-.12,.985),r*.13,r*.085,r*.05,f.cheeks,{segments:12,steps:7})
      }
      const nose=on(0,.0,1.0);oval(d,nose,r*.085,r*.078,r*.085,new T.Color(skin).lerp(light,.5).lerp(new T.Color(0xe8806a),.22),{segments:14,steps:9})
      const m=new Draft();oval(m,new V(),r*.17,r*.10,r*.045,0x4b1830,{segments:18,steps:9,pigment:(c,_a,y)=>{if(y<-r*.03)c.set(0xd8607a)}})
      this.mouth=m.mesh(plain,'Mouth');this.mouth.position.copy(on(0,-.27/tall,.975));this.body.add(this.mouth)
      if(f.moustache!==undefined)for(const s of [-1,1]){const c=new T.Color(f.moustache),o=on(0,-.13/tall,1.03);sweep(d,[ring(o.clone().add(new V(s*r*.02,0,0)),r*.05),ring(on(s*.26,-.17/tall,1.07),r*.085),ring(on(s*.52,-.14/tall,1.08),r*.058),ring(on(s*.70,.02,1.10),r*.018)],c,{sides:8,divisions:14})}
      if(f.beard!==undefined){
         const c=new T.Color(f.beard)
         // The long ones first, and over the gaps between them the short ones.
         for(const [many,low,fat,out] of [[19,1.03,.074,1.12],[14,.80,.060,1.185]] as const)for(let i=0;i<many;i++){
            const u=i/(many-1)*2-1,e=u*u,wave=((i*5+many)%4-1.5)*.021,from=on(u*(many>15?.90:.74),mix(-.39,-.13,Math.pow(Math.abs(u),1.5))/tall,.965),
               mid=on(u*.60+wave,mix(-.60,-.46,e)/tall,out),low_=new V((u*.40+wave*1.6)*r,-(low*.80-.16*e)*r*tall,(out-.17-.10*e)*r),tip=new V((u*.17-wave)*r,-(low-.24*e)*r*tall,(out-.33-.05*e)*r)
            sweep(d,[ring(from,r*.034),ring(mid,r*fat),ring(low_,r*fat*.76),ring(tip,r*.008)],c.clone().multiplyScalar((many>15?.88:1)*(.955+.09*((i*7)%3)/2)),{sides:9,divisions:22})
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
      this.hat(u,d,f)
      if(f.apron!==undefined){
         const c=new T.Color(f.apron),k=d.count,p=new V(),n=16,rows=8
         for(let j=0;j<=rows;j++)for(let i=0;i<=n;i++){const v=j/rows,a=(i/n*2-1)*mix(.70,1.0,smooth(0,.35,v))*Math.sqrt(Math.max(.02,1-Math.pow(v,5))),h=mix(-.36,-.93,v)/1;p.copy(on(a,h/Math.max(1,tall*.98),1.035+.02*Math.sin(a*22)*v));d.point(p,c.clone().multiplyScalar(j===rows||i===0||i===n?.84:.96+.06*Math.sin(a*22)),i/n,v,.95,0,0)}
         d.join(k,n,rows);line(Array.from({length:17},(_,i)=>on((i/16)*TAU-Math.PI,-.38/tall,1.03)),r*.028,c.clone().multiplyScalar(.85),6)
      }
      this.body.add(d.mesh(plain,'Trim'));this.body.position.y=this.leg+r*tall*.94;this.root.add(this.body)
      // Arms hang from the sides, legs from below.
      const hand=(g:Draft,p:V,s:number)=>{oval(g,p,r*.125,r*.115,r*.135,glove,{segments:18,steps:12});oval(g,p.clone().add(new V(-s*r*.10,r*.055,r*.06)),r*.05,r*.045,r*.07,glove,{segments:12,steps:9})}
      const sleeve=new T.Color(limb),middle=this.body.position.y
      for(const s of [-1,1]){
         const g=new Draft(),l=r*.86,shoulder=on(s*1.52,-.08,.95)
         if(f.stick!==undefined&&s>0){
            // His stick stands on the ground before the seat, and his hand rests on top of it. He may turn as he likes: a ball has a shoulder everywhere.
            const x=r*1.02,z=(f.seated??r)+r*.34,top=middle-r*.34,from=shoulder.clone().setY(shoulder.y+middle),grip=new V(x,top,z),cane=new T.Color(0x7a5434)
            sweep(g,[ring(from,r*.062),ring(new V(r*1.13,mix(from.y,top,.62)-r*.04,mix(from.z,z,.52)),r*.054),ring(new V(x+r*.015,top+r*.03,z-r*.07),r*.050)],sleeve,{sides:10,divisions:12});hand(g,grip,s)
            sweep(g,[ring(new V(x+r*.06,-f.stick-.02,z+r*.10),r*.030),ring(new V(x+r*.02,mix(-f.stick,top,.55),z+r*.03),r*.036),ring(new V(x,top-r*.05,z),r*.040),ring(new V(x,top+r*.12,z-r*.02),r*.044),ring(new V(x,top+r*.22,z-r*.13),r*.046),ring(new V(x,top+r*.17,z-r*.26),r*.044),ring(new V(x,top+r*.07,z-r*.29),r*.036)],cane,{sides:10,divisions:34})
            this.root.add(g.mesh(plain,'Arm and stick'));continue
         }
         const h=new T.Group();h.position.copy(shoulder)
         if(f.yarn!==undefined){
            const to=new V(s*r*.20,-r*.36,r*1.17).sub(shoulder),elbow=new V(s*r*1.04,-r*.40,r*.62).sub(shoulder),end=new V(-s*r*.24,-r*.10,r*1.30).sub(shoulder)
            sweep(g,[ring(new V(),r*.062),ring(elbow,r*.054),ring(to.clone().lerp(elbow,.12),r*.050)],sleeve,{sides:10,divisions:14});hand(g,to,s)
            sweep(g,[ring(to.clone().lerp(end,-.45),r*.017),ring(end,r*.013)],new T.Color(0xf0dfb0),{sides:7,divisions:3});oval(g,to.clone().lerp(end,-.47),r*.034,r*.034,r*.034,0xd86a6a,{segments:12,steps:8})
         }else{
            sweep(g,[ring(new V(),r*.062),ring(new V(s*r*.14,-l*.42,r*.10),r*.052),ring(new V(s*r*.06,-l*.80,r*.28),r*.050)],sleeve,{sides:10,divisions:12})
            hand(g,new V(s*r*.05,-l*.88,r*.33),s)
         }
         h.add(g.mesh(plain,'Arm'));this.arms.push(h);this.body.add(h)
      }
      if(f.yarn!==undefined)this.knitting(f.yarn,r,plain)
      for(const s of [-1,1]){
         const q=new Draft(),k=new T.Group(),ink=new Draft()
         if(f.seated!==undefined){
            // The thigh lies on the seat, and from the knee on the leg hangs over the edge of it.
            const knee=new V(s*r*.33,r*.25,f.seated+r*.10)
            sweep(ink,[ring(new V(s*r*.24,this.leg+r*.24,r*.22),r*.085),ring(new V(s*r*.31,r*.275,f.seated*.72),r*.080),ring(knee,r*.078)],sleeve,{sides:10,divisions:10});this.root.add(ink.mesh(plain,'Thigh'))
            k.position.copy(knee);oval(q,new V(),r*.080,r*.080,r*.080,limb,{segments:14,steps:9})
            sweep(q,[ring(new V(),r*.076),ring(new V(0,-r*.30,r*.045),r*.066),ring(new V(0,-r*.62,r*.01),r*.060)],sleeve,{sides:10,divisions:10})
            oval(q,new V(0,-r*.69,r*.09),r*.15,r*.115,r*.23,boot,{segments:20,steps:12,deform:v=>{if(v.y<0)v.y*=.7}})
         }else{
            k.position.set(s*r*.34,this.leg+r*tall*.10,0)
            sweep(q,[ring(new V(),r*.075),ring(new V(0,-this.leg*.6-r*tall*.06,0),r*.066)],sleeve,{sides:10,divisions:4})
            oval(q,new V(0,-this.leg-r*tall*.10+r*.085,r*.08),r*.15,r*.10,r*.22,boot,{segments:20,steps:12,deform:v=>{if(v.y<0)v.y*=.7}})
         }
         k.add(q.mesh(plain,'Leg'));this.legs.push(k);this.root.add(k)
      }
      this.root.traverse(o=>{o.castShadow=false})
   }
   /** What hangs from the needles, and the ball of yarn beside her on the bench. */
   private knitting(ink:number,r:number,plain:T.Material){
      const b=new Draft(),one=new T.Color(ink),two=new T.Color(0xf4e6c4),c=new T.Color(),p=new V(),cols=14,rows=26,w=r*.23,long=r*.60
      for(const back of [0,1]){
         const first=b.count
         for(let j=0;j<=rows;j++)for(let i=0;i<=cols;i++){
            // Row upon row of stitches, two colours taking turns, and the end rolls up a little.
            const v=j/rows,x=i/cols*2-1,row=j%2,stripe=Math.floor(v*6.5)%2
            p.set(x*w*(1+.03*(row-.5)),-r*.20-v*long,r*(1.24+.05*Math.sin(v*4+.4)*(1-v*.4)+.012*Math.sin(x*5+v*6))+r*.10*smooth(.80,1,v)**2-(back?r*.030:-r*.010*Math.abs(Math.sin(i*Math.PI/2))*(row?1:.3)))
            b.point(p,c.copy(stripe?two:one).multiplyScalar((back?.72:.90)+.12*row),i/cols,v,.92)
         }
         b.join(first,cols,rows,!back)
      }
      this.body.add(b.mesh(plain,'Knitting'))
      const ball=new Draft(),R=r*.24,at_=new V(-r*1.36,.05+R*.94,r*.42);oval(ball,at_,R*.95,R*.95,R*.95,one.clone().multiplyScalar(.80),{segments:20,steps:14})
      for(let k=0;k<7;k++){const q=new T.Quaternion().setFromEuler(new T.Euler(k*1.7,k*2.3,k*.9));sweep(ball,Array.from({length:19},(_,i)=>{const a=i/18*TAU;return ring(new V(Math.cos(a)*R*Math.cos(k*.13),R*Math.sin(k*.13),Math.sin(a)*R*Math.cos(k*.13)).applyQuaternion(q).add(at_),R*.075)}),one.clone().multiplyScalar(.92+.04*(k%4)),{sides:6,divisions:36})}
      sweep(ball,[ring(at_.clone().add(new V(R*.8,-R*.55,R*.3)),R*.055),ring(new V(-r*.86,.062,r*.80),R*.055),ring(new V(-r*.30,.075,r*.86),R*.055),ring(new V(-r*.10,.17,r*1.10),R*.055)],one,{sides:6,divisions:20})
      this.root.add(ball.mesh(plain,'Yarn'))
   }
   private hat(u:Fields,d:Draft,{r,tall=1,top='stem',ink=0x5f9a44,second}:Fruit){
      const y=r*tall,c=new T.Color(ink),stem=new T.Color(0x7a5a34),s=(p:V[],w:number[],k:T.Color)=>sweep(d,p.map((q,i)=>ring(q,w[i])),k,{sides:8,divisions:p.length*4})
      const leaf=(a:number,l:number,droop:number,w=.42)=>{const dir=new V(Math.sin(a),0,Math.cos(a));blade(d,new V(0,y*.97,0),dir.clone().multiplyScalar(l).add(new V(0,y*.97-droop,0)),new V(0,l*.26,0),new V(dir.z,0,-dir.x).multiplyScalar(l*w),c.clone().multiplyScalar(.7),c,{rows:12,cols:4,taper:.8,crease:-.16,fine:true})}
      if(top!=='none')s([new V(0,y*.92,0),new V(r*.05,y+r*.20,-r*.02),new V(r*.16,y+r*.36,-r*.05)],[r*.085,r*.06,r*.075],stem)
      if(top==='stem'){leaf(.9,r*.62,r*.02);leaf(-2.0,r*.44,r*.05)}
      // Five leaves that lie on the head and turn up at the tips.
      if(top==='leaf')for(let q=0;q<5;q++){
         const a=q*TAU/5+.3,long=q%2?1.02:1.18,k=d.count,rows=14,cols=6,p=new V(),dir=new V(Math.sin(a),0,Math.cos(a)),side=new V(dir.z,0,-dir.x),shade=c.clone().multiplyScalar(.62),tint=new T.Color()
         for(let j=0;j<=rows;j++)for(let i=0;i<=cols;i++){
            const v=.5-.5*Math.cos(Math.PI*j/rows),x=i/cols*2-1,g=long*v,w=.52*Math.pow(Math.sin(Math.PI*Math.pow(.03+.97*v,.74)),.85),mid=1-Math.abs(x)
            p.copy(dir).multiplyScalar(Math.sin(g)).setY(Math.cos(g)).addScaledVector(side,x*w).normalize().multiplyScalar(r*(1.045+.012*(q%2)+.17*v**3-.035*mid*Math.sin(Math.PI*v)));p.y*=tall
            d.point(p,tint.copy(shade).lerp(c,.25+.75*v).multiplyScalar(1+.30*mid**6),x,v,.62+.36*v)
         }
         d.join(k,cols,rows)
      }
      if(top==='straw'||top==='beret'||top==='scarf'){
         const e=new Draft(),lean=new T.Euler(top==='straw'?-.07:0,0,top==='straw'?.05:0),o=new V(0,y*.8,0),tilt=(p:V)=>p.sub(o).applyEuler(lean).add(o)
         // What goes round a head closes on itself, without a seam at the back.
         const hull=(to:Draft,n:number,rows:number,put:(a:number,v:number,p:V,k:T.Color)=>readonly [number,number,number,number])=>{
            const first=to.count,p=new V(),k=new T.Color()
            for(let j=0;j<=rows;j++)for(let i=0;i<n;i++){const [x,z,w,ao]=put(i/n*TAU,j/rows,p,k.copy(c));to.point(tilt(p),k,x,z,ao,0,w)}
            for(let j=0;j<rows;j++)for(let i=0;i<n;i++){const q=first+j*n+i,w=first+j*n+(i+1)%n;to.quad(q,w,w+n,q+n)}
         }
         // Its outline from the rim to the top: how wide, how high.
         const line=(points:readonly (readonly [number,number])[])=>{const l=new T.CatmullRomCurve3(points.map(([w,h])=>new V(w,h,0)),false,'centripetal'),q=new V();return (v:number)=>l.getPoint(v,q)}
         if(top==='straw'){
            const base=y*.70,h=(y*1.0-base)/r+.13,wave=(a:number,w:number)=>{const k=smooth(.80,1.47,w);return -.10*k*k+k*(.055*Math.sin(2*a+.6)+.03*Math.sin(3*a+2))}
            const out=line([[.72,-.03],[1.0,-.032],[1.25,-.032],[1.42,-.030],[1.47,-.012],[1.45,.008],[1.25,.010],[1.0,.012],[.84,.018],[.785,.06],[.775,h*.35],[.76,h*.60],[.70,h*.82],[.58,h*.95],[.40,h],[.20,h*.985],[0,h*.97]])
            hull(e,64,60,(a,v,p,k)=>{const {x:w,y:t}=out(v),under=v<.24;p.set(Math.sin(a)*w*r,base+(t+wave(a,w))*r,Math.cos(a)*w*r);k.multiplyScalar(under?.60:mix(.90,1.04,smooth(1.4,.2,w)));return [Math.sin(a)*w,Math.cos(a)*w,v*4.4,under?.6:.94]})
            const band=line([[.775,.012],[.803,.026],[.806,.075],[.800,.125],[.768,.140]]),k_=new T.Color(second??0x7c3f52)
            hull(d,48,8,(a,v,p,k)=>{const {x:w,y:t}=band(v);p.set(Math.sin(a)*w*r,base+t*r,Math.cos(a)*w*r);k.copy(k_).multiplyScalar(.88+.16*v);return [a,v,0,.92]})
            // And somebody has put a leaf behind the ribbon.
            for(const [g,l,q] of [[1.05,.34,.10],[1.42,.27,-.16]] as const){
               const dir=new V(Math.sin(g),0,Math.cos(g)),side=new V(dir.z,0,-dir.x),root=tilt(dir.clone().multiplyScalar(r*.80).setY(base+r*.07)),tip=tilt(dir.clone().multiplyScalar(r*.86).setY(base+r*(.10+l)).addScaledVector(side,q*r))
               shaped(d,root,tip,dir.clone().multiplyScalar(r*.05),side.multiplyScalar(r*l*.52),new T.Color(0x4a7a3c),new T.Color(0x8fb654),outlines.vine)
            }
         }
         if(top==='beret'){
            const out=line([[.74,.55],[.80,.575],[.93,.615],[1.05,.69],[1.085,.77],[1.02,.865],[.86,.95],[.62,1.005],[.36,1.03],[.14,1.035],[0,1.03]])
            hull(e,56,26,(a,v,p,k)=>{const {x,y:h}=out(v),w=x*(1+.014*Math.sin(9*a+2)*Math.sin(Math.PI*v)),q=v*v;p.set(Math.sin(a)*w*r+r*.15*q,h*y-.11*r*Math.sin(a)*Math.min(1,v*2),Math.cos(a)*w*r);k.multiplyScalar(v<.10?.62:.88+.16*v);const g=Math.sqrt(Math.max(0,1-(h/1.04)**2));return [Math.sin(a)*g,Math.cos(a)*g,h/1.04,v<.1?.7:.94]})
         }
         if(top==='scarf'){
            // Over the brow in front, down to the nape behind, and there it is tied.
            const edge=(a:number)=>mix(-.42,.56,smooth(2.0,.85,Math.abs(wrap(a))))
            hull(e,72,24,(a,v,p,k)=>{const g=mix(Math.asin(edge(a)),1.5,v),h=Math.sin(g),f=Math.cos(g);p.copy(at(r,tall,a,h,mix(1.0,1.05,Math.min(1,v*16))));k.multiplyScalar(v<.06?.74:.94+.08*v);return [Math.sin(a)*f,Math.cos(a)*f,h,v<.06?.8:.94]})
            const knot=at(r,tall,Math.PI,-.44,1.10),dark=c.clone().multiplyScalar(.80)
            oval(d,knot,r*.105,r*.085,r*.075,dark,{segments:14,steps:9})
            for(const q of [-1,1]){
               const down=at(r,tall,Math.PI+q*.22,-.80,1.16),wing=at(r,tall,Math.PI+q*.40,-.40,1.17)
               blade(d,knot,down,new V(0,0,-r*.05),new V(r*.105,0,0),dark,c,{rows:10,cols:4,taper:.62,crease:-.10,fine:true})
               blade(d,knot,wing,new V(0,r*.05,-r*.04),new V(0,r*.105,0),dark,c,{rows:10,cols:4,taper:.55,crease:-.12,fine:true})
            }
         }
         // Straw in plaits, one row over the other, or cloth with dots that are as round at the top as they are at the rim.
         const paint=top==='straw'?`float a_=atan(patchUV.x,patchUV.y)/6.28319,row_=A.z*9.,k_=mod(floor(row_),2.),f_=fract(row_)-.5,x_=a_*132.+(k_<.5?1.:-1.)*f_*.9+.5*k_;
            float clear_=smoothstep(.55,.2,fwidth(row_)),cord_=abs(fract(x_)-.5);base*=1.-(.24*smoothstep(.30,.5,abs(f_))+.17*smoothstep(.30,.5,cord_)*smoothstep(.6,.25,fwidth(patchUV.x*21.)+fwidth(patchUV.y*21.)))*clear_;
            base*=.92+.16*texture(randomField,patchUV*.31+A.z*.2).r;wrap=.14;broad=.12;rim=.3;`
            :`vec3 d_=normalize(vec3(patchUV.x,A.z,patchUV.y));base*=.88+.22*texture(randomField,d_.xz*.21+d_.y*.13).r;wrap=.14;broad=.18;rim=.36;`
             +(second===undefined?'':`float s_=.235,la_=asin(clamp(d_.y,-1.,1.)),row_=floor(la_/s_),mid_=(row_+.5)*s_,many_=max(1.,floor(6.28319*cos(mid_)/s_+.5));
             vec2 q_=vec2((fract(atan(d_.x,d_.z)/6.28319*many_+.5*mod(row_,2.))-.5)*6.28319*cos(mid_)/many_,la_-mid_);float w_=max(.004,fwidth(la_));
             base=mix(base,${ink3(second)}*(.80+.2*sat(n.y+.4)),1.-smoothstep(.058-w_,.058+w_,length(q_)));`)
         this.body.add(e.mesh(celPaint(u,paint),top==='straw'?'Straw hat':top==='beret'?'Beret':'Headscarf'))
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
      for(const l of this.lids){l.visible=shut>.02;l.children[0].rotation.x=mix(-1.25,shutAt,shut)}
      for(const e of this.eyes)e.scale.y=1-.10*glad
      this.brows.forEach((b,i)=>{b.position.y=at(r,tall,.4,.13+.26/tall,1.03).y+r*(.05*talk*Math.sin(own*5+i)+.10*glad-.05*asleep);b.rotation.z=(i?1:-1)*(-.10*glad)})
      const open=talk*(.45+.55*Math.abs(Math.sin(own*11.3))*(.6+.4*Math.sin(own*4.1)));this.mouth.scale.set(1+.25*glad-.25*open,mix(.16+.35*glad,1.25,open),1)
      const knits=f.yarn!==undefined
      this.arms.forEach((a,i)=>{
         const s=i?1:-1
         // The needles click, and slower while she talks.
         if(knits){const k=own*(6.5-3.5*talk);a.rotation.set(.030*Math.sin(k+i*Math.PI),.022*s*Math.sin(k*.5),0);return}
         a.rotation.set(-.55*talk*Math.max(0,Math.sin(own*3.1+i*1.7))-.5*s*swing*stride-(i?0:2.3*wave)-.25*glad*Math.abs(Math.sin(own*9)),0,s*(.12+.20*talk*Math.sin(own*2.3+i))+(i?0:-.5*wave*Math.abs(Math.sin(own*7)))+(hop>.02?s*.8:0))
      })
      this.legs.forEach((l,i)=>{
         const s=i?1:-1
         if(f.seated!==undefined){l.rotation.x=asleep?-.05:-.17+.15*Math.sin(own*1.7+i*2.1);return}
         l.position.y=this.leg+r*tall*.10+hop;l.rotation.x=-.75*s*swing*stride+(hop>.02?.4*s:0)
      })
   }
}
