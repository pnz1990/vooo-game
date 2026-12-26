import * as T from 'three'
import {TAU,V,clamp,damp,mix,rng,smooth,wrap} from '../math'
import {Draft} from '../art/mesh'
import {loft,oval} from '../art/loft'
import {blade,flower} from '../art/petals'
import {petal,piping} from '../cast/form'
import {Carpenter,joinery} from '../art/joinery'
import {celPaint} from '../cast/paint'
import type {Fields} from '../render/field'
import {sheer} from '../render/shy'
import {wares} from '../gameplay/wares'
import {dewFlask} from '../environment/flask'

// Moss carries house and shop on one back, and stands on every island. The
// visitor is at +z and sees the snail from the side, the head bent round to
// whoever has come. In front of it a low counter with what there is to buy:
// it fills up as the journey goes on.
const skin=0xc9b88a,dark=0x8d7c54,belly=0xe9dcb4
type Joint=[p:V,w:number,h:number]
// A limb along a line of joints, flat underneath where it lies on the ground.
function limb(b:Draft,joints:Joint[],flat:number,ink:(c:T.Color,f:number,a:number)=>void,sides=18,rows=5){
   const curve=new T.CatmullRomCurve3(joints.map(o=>o[0])),n=(joints.length-1)*rows,p=new V(),t=new V(),x=new V(),y=new V(),c=new T.Color(),k=b.count
   for(let j=0;j<=n;j++){
      const f=j/n,q=f*(joints.length-1),i=Math.min(joints.length-2,Math.floor(q)),g=smooth(0,1,q-i),w=mix(joints[i][1],joints[i+1][1],g),h=mix(joints[i][2],joints[i+1][2],g)
      curve.getPoint(f,p);curve.getTangent(f,t);x.set(-t.z,0,t.x).normalize();if(x.lengthSq()<.1)x.set(0,0,1);y.crossVectors(x,t).normalize()
      for(let s=0;s<=sides;s++){
         const a=s/sides*TAU,sn=Math.sin(a),cs=Math.cos(a)
         ink(c.set(skin),f,a)
         b.point(new V().copy(p).addScaledVector(x,cs*w).addScaledVector(y,(sn<0?sn*flat:sn)*h),c,s/sides,f,1)
      }
   }
   b.join(k,sides,n,true)
}
const whorl=2.62*TAU,shrink=.150,heart=new V(.13,.70,-.04)
function shell(b:Draft){
   const p=new V(),out=new V(),c=new T.Color(),cream=new T.Color(0xf2dcb0),clay=new T.Color(0xb5583f),plum=new T.Color(0x7d3a45),k=b.count,n=150,m=20
   for(let j=0;j<=n;j++){
      // From the mouth, low behind the neck, back along the ground, up and over.
      const f=j/n,s=f*whorl,a=-2.55+s,q=Math.exp(-shrink*s),R=.315*q,r=.232*q*mix(1.10,1,smooth(0,.05,f))
      out.set(Math.cos(a),Math.sin(a),0)
      const mid=new V().copy(heart).addScaledVector(out,R);mid.z+=.205*(1-q)
      for(let i=0;i<=m;i++){
         const g=i/m*TAU,cs=Math.cos(g),sn=Math.sin(g)
         p.copy(mid).addScaledVector(out,cs*r);p.z+=sn*r*.98
         const band=Math.abs(wrap(g-1.05)),rib=.5+.5*Math.cos(s*17+1.6*Math.sin(g))
         c.copy(clay).lerp(plum,.55*smooth(.6,-.7,cs)*smooth(.2,-.8,sn)+.12*rib).lerp(cream,.92*smooth(.42,.30,band)+.5*smooth(.13,.05,Math.abs(wrap(g-1.72))))
         b.point(p,c,i/m,s,mix(.72,1,smooth(-.95,-.3,cs)))
      }
   }
   b.join(k,m,n)
   // The lip it was opened with, and the soft collar that fills it.
   const a=-2.55,mid=new V(heart.x+Math.cos(a)*.315,heart.y+Math.sin(a)*.315,heart.z)
   oval(b,mid.clone().add(new V(-.02,-.02,0)),.205,.205,.215,0xb9a679,{segments:22,steps:10})
   piping(b,Array.from({length:21},(_,i)=>{const g=i/20*TAU;return new V(mid.x+Math.cos(a)*Math.cos(g)*.256,mid.y+Math.sin(a)*Math.cos(g)*.256,mid.z+Math.sin(g)*.25)}),.030,0xf2dcb0,8,1)
}
// A point on the outside of the shell, at an angle over its back, and across.
function crest(a:number,z:number,lift=0){
   const s=a+2.55,q=Math.exp(-shrink*s),r=.232*q,g=Math.asin(clamp(z/r,-.95,.95)),R=.315*q+r*Math.cos(g)+lift
   return new V(heart.x+Math.cos(a)*R,heart.y+Math.sin(a)*R,heart.z+.205*(1-q)+z)
}
function garden(b:Draft,leaf:Draft){
   const r=rng(771)
   // Moss over the top of the shell, thick as a cushion.
   for(let i=0;i<26;i++){
      const a=r(.75,2.15),z=r(-.10,.075)*(1-.5*Math.abs(a-1.45))
      oval(leaf,crest(a,z,-.012),r(.040,.074),r(.024,.040),r(.036,.060),i%3?0x6f9a3e:0x8db24c,{segments:10,steps:4})
   }
   for(let i=0;i<20;i++){
      const a=r(.8,2.1),o=crest(a,r(-.08,.06)),d=r(0,TAU),h=r(.06,.13)
      blade(leaf,o,o.clone().add(new V(Math.cos(d)*.05,h,Math.sin(d)*.05)),new V(0,.02,0),new V(-Math.sin(d)*.013,0,Math.cos(d)*.013),new T.Color(0x456b2c),new T.Color(0xa9c25a),{rows:3,cols:2,wind:.12})
   }
   for(const [a,z,l,c] of [[2.0,.055,.050,0xfff3e4],[1.42,.075,.058,0xf6b8c4],[.92,.045,.046,0xfff3e4]] as const){
      const o=crest(a,z,.052)
      flower(b,o,new V(Math.cos(a)*.4,.7,.7).normalize(),l,5,0xe58aa0,c,.35,a);oval(b,o.clone().add(new V(0,.01,.012)),.014,.012,.014,0xe9b04a,{segments:8,steps:4})
   }
}
function face(b:Draft){
   // Neck and head, turning about the place where the shell lets them out.
   limb(b,[[new V(.10,-.10,-.02),.135,.125],[new V(-.05,.02,0),.128,.125],[new V(-.125,.17,.01),.112,.115],[new V(-.13,.31,.03),.118,.124]],1,(c,f,a)=>{c.lerp(new T.Color(belly),.75*smooth(.15,.8,Math.sin(a+2.6))).lerp(new T.Color(dark),.22*(1-f))})
   oval(b,new V(-.13,.39,.045),.158,.142,.150,0xd3c395,{segments:26,steps:12})
   for(const s of [-1,1])oval(b,new V(-.13+s*.098,.352,.165),.034,.022,.014,0xe79a86,{segments:12,steps:5})
   piping(b,[new V(-.185,.365,.181),new V(-.160,.341,.193),new V(-.13,.333,.197),new V(-.10,.341,.193),new V(-.075,.365,.181)],.0062,0x6a4630,6,3)
   // A knitted scarf, because it is draughty at the front of a shell.
   for(const [y,w] of [[.222,.142],[.256,.146]] as const)piping(b,Array.from({length:21},(_,i)=>{const g=i/20*TAU;return new V(-.127+Math.cos(g)*w,y+.012*Math.sin(g*3),.022+Math.sin(g)*w)}),.027,y<.24?0x2f7f86:0x3a98a0,8,2)
   for(const s of [0,1])petal(b,new V(-.04+.03*s,.245,.150),new V(.00+.05*s,.06+.03*s,.205),new V(.030,.008,0),s?0x2f7f86:0x3a98a0,new V(0,0,.02))
}
function eyes(b:Draft,lids:Draft){
   for(const s of [-1,1]){
      const x=-.13+s*.075
      piping(b,[new V(x,.50,.05),new V(x+s*.022,.58,.055),new V(x+s*.040,.655,.065)],.021,skin,8,4)
      oval(b,new V(x+s*.042,.705,.070),.066,.070,.064,0xfffaf0,{segments:28,steps:14})
      oval(lids,new V(x+s*.042,.705,.070),.069,.073,.067,0xc0ae7c,{segments:28,steps:14})
      // Round spectacles, for reading very small prices.
      piping(b,Array.from({length:33},(_,i)=>{const g=i/32*TAU;return new V(x+s*.042+Math.cos(g)*.066,.703+Math.sin(g)*.066,.136)}),.0060,0xd9a441,6,1)
   }
   piping(b,[new V(-.182,.71,.137),new V(-.13,.722,.143),new V(-.078,.71,.137)],.0055,0xd9a441,6,3)
}
function pupils(b:Draft){for(const s of [-1,1]){const x=-.13+s*.117;oval(b,new V(x,.700,.128),.030,.037,.012,0x2b2130,{segments:26,steps:10});oval(b,new V(x+.012,.716,.139),.010,.012,.005,0xffffff,{segments:14,steps:6})}}
function counter(wood:Carpenter,b:Draft,reach:number){
   const z=.60
   for(const s of [-1,1])for(const d of [-1,1])wood.beam(new V(s*.52,-.03,z+d*.12),new V(s*.50,.27,z+d*.11),.030,.030,0x8a5a36,.05,1)
   for(let i=0;i<3;i++)wood.beam(new V(-.62,.285,z-.13+i*.13),new V(.62,.285+.004*i,z-.13+i*.13),.020,.062,0xa6713f,.01,1)
   // A runner over the middle of it, hanging down in front.
   const c=new T.Color(),k=b.count,p=new V()
   for(let j=0;j<=12;j++)for(let i=0;i<=24;i++){
      const f=j/12,x=(i/24*2-1)*.46,hang=Math.max(0,f-.55)/.45
      p.set(x,.311-.19*hang+(hang>.98?-.012*Math.abs(Math.sin(i*Math.PI/4)):0),z-.18+.375*Math.min(1,f/.55)+.012*Math.sin(x*26)*hang)
      c.set(Math.abs(Math.abs(x)-.38)<.032?0xe9b04a:i%8<4?0xb8433f:0xf4e2c4);b.point(p,c,i/24,f,1)
   }
   b.join(k,24,12,true)
   // The pie, with a lattice and steam holes.
   const pie=new V(-.36,.318,z-.01)
   loft(b,[[0,.082,.082],[.012,.092,.092],[.042,.112,.112],[.050,.110,.110],[.046,.096,.096]],0xd89a4e,{segments:26,steps:2,origin:pie,deform:(v,a,y)=>{if(y>.03){const q=1+.05*Math.cos(a*13);v.x*=q;v.z*=q}}})
   loft(b,[[.044,.098,.098],[.053,.06,.06],[.055,0,0]],0xa51f36,{segments:20,steps:2,origin:pie})
   for(let i=-1;i<=1;i++){const w=.092*Math.sqrt(1-(i*.42)**2);piping(b,[new V(pie.x-w,pie.y+.056,pie.z+i*.040),new V(pie.x,pie.y+.066,pie.z+i*.040),new V(pie.x+w,pie.y+.056,pie.z+i*.040)],.0088,0xe9b468,5,2);piping(b,[new V(pie.x+i*.040,pie.y+.057,pie.z-w),new V(pie.x+i*.040,pie.y+.068,pie.z),new V(pie.x+i*.040,pie.y+.057,pie.z+w)],.0088,0xdca356,5,2)}
   // A chart, rolled up, and the whistle on its cord.
   loft(b,[[-.125,.026,.026],[-.120,.031,.031],[.120,.031,.031],[.125,.026,.026],[.122,0,0]],0xf3e3bd,{segments:16,steps:1,origin:new V(-.135,.345,z-.055),rotation:new T.Quaternion().setFromEuler(new T.Euler(0,.35,Math.PI/2))})
   oval(b,new V(-.135,.347,z-.055),.017,.036,.036,0x2f7f86,{segments:14,steps:5})
   if(reach>0){
   petal(b,new V(-.155,.322,z+.075),new V(-.02,.330,z+.055),new V(0,.004,.030),0x5d9a3f,new V(0,.030,0));petal(b,new V(-.155,.322,z+.075),new V(-.02,.330,z+.055),new V(0,.004,.022),0x9cc457,new V(0,.038,0))
   piping(b,[new V(-.155,.324,z+.075),new V(-.185,.326,z+.10),new V(-.17,.326,z+.135),new V(-.11,.326,z+.13)],.0042,0xb8433f,5,4)
   }
   // The scarves, rolled: three side by side, and one on top of them.
   const rolls=[[-.077,0],[0,0],[-.038,.064],[.077,0],[.038,.064],[0,.128]]
   for(const [i,o] of wares.filter(o=>o.tint&&o.from<=reach).entries())loft(b,[[-.066,.020,.020],[-.062,.036,.036],[.062,.036,.036],[.066,.020,.020],[.064,0,0]],o.tint![0],{segments:16,steps:2,origin:new V(.31+rolls[i][0],.352+rolls[i][1],z-.02),rotation:new T.Quaternion().setFromEuler(new T.Euler(Math.PI/2,0,0)),
      pigment:(c,_a,y)=>{if(Math.abs(y)>.046&&Math.abs(y)<.0615)c.lerp(new T.Color(o.tint![1]),.75)}})
}
export function stallKit(u:Fields,reach:number){
   const model=new T.Group(),body=new Draft(),leaf=new Draft(),goods=new Draft(),wood=new Carpenter(912),neck=new Draft(),stalks=new Draft(),lids=new Draft(),dots=new Draft(),lamp=new Draft(),flame=new Draft()
   model.name='Moss'
   limb(body,[[new V(.93,.022,-.06),.02,.018],[new V(.72,.055,-.05),.105,.07],[new V(.42,.10,-.04),.18,.12],[new V(.05,.12,-.03),.215,.15],[new V(-.28,.13,-.02),.205,.16],[new V(-.48,.115,.02),.165,.13],[new V(-.61,.085,.06),.09,.08],[new V(-.66,.06,.08),.02,.03]],.72,
      (c,f,a)=>{c.lerp(new T.Color(belly),smooth(-.05,-.5,Math.sin(a))).lerp(new T.Color(dark),.34*smooth(.55,1,Math.sin(a))*(1-.5*f)).multiplyScalar(.95+.07*Math.sin(f*52))},20,6)
   shell(body);garden(body,leaf);face(neck);eyes(stalks,lids);pupils(dots);counter(wood,goods,reach)
   // A crook with a lantern, and a string of flags from it to the shell.
   wood.beam(new V(.50,.30,-.26),new V(.60,1.52,-.24),.030,.030,0x7a4f30,.1,.86)
   piping(goods,[new V(.60,1.50,-.24),new V(.57,1.62,-.20),new V(.46,1.655,-.10),new V(.36,1.60,.0)],.016,0x7a4f30,7,4)
   const line=(f:number)=>new V(mix(.44,-.34,f),mix(1.64,1.06,f)-.12*Math.sin(f*Math.PI),mix(-.09,.02,f))
   piping(goods,Array.from({length:9},(_,i)=>line(i/8)),.0045,0xf4e2c4,5,2)
   for(let i=0;i<6;i++){const a=line(.10+i*.15),q=line(.10+i*.15+.10),c=new T.Color([0xb8433f,0xf4e2c4,0x3a98a0][i%3]),k=goods.count,low=a.clone().lerp(q,.5).add(new V(0,-.105,.014));for(const [p,o] of [[a,0],[q,0],[low,.8]] as const)goods.point(p,c,o,0,1);goods.triangle(k,k+1,k+2);goods.triangle(k,k+2,k+1)}
   loft(lamp,[[-.135,.0,.0],[-.13,.045,.045],[-.118,.052,.052],[-.112,.040,.040]],0x7a4f30,{segments:8,steps:1});loft(lamp,[[-.02,.044,.044],[-.012,.066,.066],[.016,.030,.030],[.034,.010,.010],[.036,0,0]],0x2f7f86,{segments:8,steps:1})
   for(let i=0;i<4;i++){const a=i*TAU/4+.4;piping(lamp,[new V(Math.cos(a)*.044,-.115,Math.sin(a)*.044),new V(Math.cos(a)*.044,-.015,Math.sin(a)*.044)],.005,0x7a4f30,5,1)}
   oval(flame,new V(0,-.066,0),.034,.043,.034,0xffc866,{segments:12,steps:6})
   const paint=(more:string)=>celPaint(u,sheer+more),skinPaint=paint('rim=.24;wrap=.24;add=base*.10*day;'),stuff=paint('rim=.2;wrap=.2;add=base*.10;')
   const head=new T.Group(),stare=new T.Group(),shut=lids.mesh(skinPaint,'Lids'),look=dots.mesh(paint('rim=.1;'),'Pupils'),hang=new T.Group(),bottle=dewFlask(u)
   head.position.set(-.40,.23,.03);stare.add(stalks.mesh(paint('rim=.2;wrap=.2;add=base*.12;'),'Eyes'),look,shut)
   head.add(neck.mesh(skinPaint,'Head'),stare)
   hang.position.set(.355,1.585,.0);hang.add(lamp.mesh(stuff,'Lantern'),flame.mesh(celPaint(u,'diffuseOnly=1.;add=base*(1.1+.12*sin(t*7.));'),'Light'))
   bottle.visible=reach>1;bottle.scale.setScalar(.56);bottle.position.set(.085,.395,.585)
   head.name='Moss gaze'
   stare.name='Stalks'
   hang.name='Moss lamp'
   model.add(body.mesh(skinPaint,'Snail'),leaf.mesh(celPaint(u,sheer+'rim=.2;wrap=.3;spice=.4;add=base*.10*day;',{},'P.xz+=A.y*vec2(sin(t*1.7+P.x*3.),cos(t*1.4+P.z*3.))*.5;'),'Garden'),goods.mesh(stuff,'Wares'),wood.mesh(joinery(u,sheer),'Counter'),head,hang,bottle)
   // One shell, stall, and selection of wares. Each copy has its own
   // transforms, blink timer and gaze, even when two kiosks are nearby.
   return ()=>{
      const root=model.clone()
      const snail=root.getObjectByName('Snail')!,head=root.getObjectByName('Moss gaze')!,hang=root.getObjectByName('Moss lamp')!
      const stare=head.getObjectByName('Stalks')!,look=stare.getObjectByName('Pupils')!,shut=stare.getObjectByName('Lids')!
      let turn=0,up=0,was=0,blink=2
      const r=rng(38)
      root.userData.live=(t:number,x:number,y:number,z:number,shade:boolean)=>{
         const dt=clamp(t-was,0,.1);was=t
         // It looks at whoever comes, as fast as a snail can.
         const near=Math.hypot(x,z)<9,to=near&&shade?clamp(Math.atan2(x+.5,z-.05),-.95,1.0):.25+.3*Math.sin(t*.31)
         turn=damp(turn,to,2.1,dt);up=damp(up,near?clamp((y-.3)*.16,-.1,.2):0,2,dt)
         head.rotation.set(-up+.025*Math.sin(t*1.3),turn,.03*Math.sin(t*.9))
         stare.position.set(0,.012*Math.sin(t*1.7),0);stare.rotation.set(.03*Math.sin(t*1.1),0,.05*Math.sin(t*.8))
         look.position.set(clamp(.022*(to-turn),-.014,.014)+.006*Math.sin(t*.7),.004*Math.sin(t*1.9),0)
         if((blink-=dt)<-.16)blink=r(1.8,5.2)
         shut.scale.setScalar(blink<0?1:.92);look.visible=blink>=-.01
         hang.rotation.set(.07*Math.sin(t*1.4),0,.10*Math.sin(t*1.1+1))
         snail.scale.set(1,1+.006*Math.sin(t*1.5),1)
      }
      return root
   }
}
export function moss(u:Fields,reach:number){return stallKit(u,reach)()}

interface Pitch{kind:string;at:V;angle?:number}
// One snail and many places to stand. Two of them in one picture would give
// the secret away, so then only the nearer one is there.
const line=new V(),ahead=new V()
export function twice(o:Pitch,places:Iterable<Pitch>,camera:T.Camera){
   const eye=camera.position,seen=(q:Pitch)=>{line.subVectors(q.at,eye);const d=line.length();return line.dot(ahead)>.42*d?d:Infinity}
   camera.getWorldDirection(ahead)
   const far=seen(o)
   if(far===Infinity)return false
   for(const q of places)if(q!==o&&q.kind==='stall'&&seen(q)<far)return true
   return false
}
// It turns to whoever is near, unless there is a fight going on.
export function attend(prop:T.Object3D,o:Pitch,p:V,t:number,calm:boolean){
   const dx=p.x-o.at.x,dz=p.z-o.at.z,s=Math.sin(o.angle??0),c=Math.cos(o.angle??0)
   prop.userData.live(t,dx*c-dz*s,p.y-o.at.y,dx*s+dz*c,calm)
}
