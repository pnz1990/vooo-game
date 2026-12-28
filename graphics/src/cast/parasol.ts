import * as T from 'three'
import {V,TAU,clamp,damp,mix,smooth} from '../math'
import {Draft} from '../art/mesh'
import {loft,oval} from '../art/loft'
import {piping} from './form'
import {celPaint} from './paint'
import type {Vooo} from './vooo'
import type {Fields} from '../render/field'
import {reach,socket} from '../motion/arms'
import {held} from '../gameplay/hands'
import type {Journal} from '../gameplay/journal'

// Whoever hangs from it, and the wind that shakes him. Away from the Cherry
// Sky there is none.
interface Glider{
   readonly hero:{yaw:number;v:V;swim?:number;sled?:number}
   readonly glide?:{up:boolean;blown:number;age:number}
   readonly journal:Pick<Journal,'carries'|'flags'>
   readonly trail:{prize?:{id:string}}
}
const calm={x:0,z:0,flail:0,phase:0,on:0}

// The dancers' parasol: sixteen ribs of bamboo, oiled paper with the blossom
// of the island on it, and a red band. The origin is where the fist closes.
const ribs=16,span=.98,apex=.90
interface Stitch{f:number;a:number;mid:number;low:number;wide:number;runner?:boolean}
// Under a low red sun the paper would burn out. `shade` takes some of it back.
export function parasol(u:Fields,shade=0){
   const root=new T.Group(),paper=new Draft(),bones=new Draft(),stick=new Draft(),white=new T.Color(1,1,1),cane=new T.Color(0xb98a55),sewn:Stitch[]=[],spokes:Stitch[]=[],p=new V()
   const rows=10,cols=ribs*2
   for(let j=0;j<=rows;j++)for(let i=0;i<=cols;i++){paper.point(p,white,i/cols*TAU,j/rows,1,0,0);sewn.push({f:j/rows,a:i/cols*TAU,mid:i%2,low:0,wide:0})}
   paper.join(0,cols,rows)
   for(let i=0;i<ribs;i++){
      const a=i*TAU/ribs,k=bones.count
      for(let j=0;j<=6;j++)for(const s of [-1,1]){bones.point(p,cane,s,j/6,1,0,0);spokes.push({f:.02+.97*j/6,a,mid:0,low:.012,wide:s*.0075})}
      bones.join(k,1,6)
      const q=bones.count
      for(const runner of [true,false])for(const s of [-1,1]){bones.point(p,cane,s,0,1,0,0);spokes.push({f:.52,a,mid:0,low:.016,wide:s*.006,runner})}
      bones.join(q,1,1)
   }
   const place=(o:Stitch,w:number,out:V)=>{
      // From the stick a rib goes out nearly level and droops to its end.
      const first=mix(.055,1.40,w),bend=mix(.02,.62,w),n=6
      let r=0,y=0
      for(let i=0;i<n;i++){const g=first-bend*(i+.5)/n*o.f;r+=Math.sin(g)*o.f/n;y+=Math.cos(g)*o.f/n}
      r*=span;y=apex-y*span
      if(o.mid){r*=mix(.38,.972,w);y-=.012*w*o.f}
      if(o.runner){r=.022;y=mix(apex-span*.80,apex-.34,w)}
      const s=Math.sin(o.a),c=Math.cos(o.a)
      return out.set(s*(r+.012)+c*o.wide,y-o.low,c*(r+.012)-s*o.wide)
   }
   loft(stick,[[-.36,.010,.010],[-.35,.024,.024],[-.31,.026,.026],[-.29,.015,.015],[-.10,.0165,.0165],[-.09,.022,.022],[.09,.022,.022],[.10,.0155,.0155],[apex-.02,.014,.014],[apex,.034,.034],[apex+.035,.030,.030],[apex+.05,.012,.012],[apex+.12,.006,.006],[apex+.125,0,0]],0x4c2b2a,{segments:10,steps:1,
      pigment:(c,_a,y)=>{if(y>apex-.01||y<-.28)c.set(0xd9a94f);else if(Math.abs(y)<.095)c.set(0xb8433f)}})
   piping(stick,[new V(0,-.36,0),new V(.004,-.42,0),new V(.0,-.47,.004)],.006,0xb8433f,4,2)
   oval(stick,new V(0,-.49,.004),.020,.022,.020,0xd9a94f,{segments:8,steps:5})
   for(let i=0;i<7;i++){const a=i*TAU/7;piping(stick,[new V(Math.cos(a)*.008,-.50,Math.sin(a)*.008),new V(Math.cos(a)*.018,-.60,Math.sin(a)*.018)],.005,0xc4524c,4,1)}
   const sheet=paper.mesh(celPaint(u,/*glsl*/`
      float f=patchUV.y,a=patchUV.x,k=1.256637,s=abs(mod(a+.5*k,k)-.5*k);
      vec3 cream=dye(vec3(.965,.895,.79)),red=dye(vec3(.745,.27,.225)),pink=dye(vec3(.915,.60,.625)),gold_=dye(vec3(.875,.69,.39));
      float leaf=.585*pow(max(0.,1.-pow(s/.595,2.4)),.62)-.085*(1.-smoothstep(.0,.13,s));
      base=mix(cream,mix(pink,cream,.45*smoothstep(.22,.5,f)),smoothstep(.010,-.010,f-leaf));
      base=mix(base,pink*.72,smoothstep(.012,.004,abs(s-.0))*step(f,leaf)*step(.2,f)*.5);
      base=mix(base,red,max(smoothstep(.150,.138,f),smoothstep(.672,.682,f)*smoothstep(.876,.866,f)));
      base=mix(base,gold_,max(smoothstep(.012,.006,abs(f-.158)),max(smoothstep(.009,.004,abs(f-.656)),smoothstep(.009,.004,abs(f-.892)))));
      float fold=abs(fract(a*2.546479)-.5)*2.;
      base*=(.90+.12*fold)*${(1-.26*shade).toFixed(3)};
      float through=sat(dot(normalize(P-cameraPosition),keyLight));
      wrap=.36;rim=${(.22-.14*shade).toFixed(3)};spice=${(.3-.24*shade).toFixed(3)};
      add=base*(.13+.34*through*through)*${(1-.72*shade).toFixed(3)}*day*vec3(1.05,.95,.82);`),'Parasol paper')
   const frame=bones.mesh(celPaint(u,'rim=.12;wrap=.3;add=base*.12*day;'),'Parasol ribs'),pole=stick.mesh(celPaint(u,'rim=.18;'),'Parasol stick')
   for(const m of [sheet,frame]){m.frustumCulled=false;(m.geometry.getAttribute('position') as T.BufferAttribute).setUsage(T.DynamicDrawUsage)}
   root.add(sheet,frame,pole)
   let shown=-1
   const set=(w:number)=>{
      if(Math.abs(w-shown)<.002)return
      shown=w
      for(const [m,list] of [[sheet,sewn],[frame,spokes]] as const){
         const g=m.geometry,at=g.getAttribute('position') as T.BufferAttribute
         list.forEach((o,i)=>{place(o,w,p);at.setXYZ(i,p.x,p.y,p.z)})
         at.needsUpdate=true;g.computeVertexNormals()
      }
      // The seam has two rows of points. Give both the same light.
      const n=sheet.geometry.getAttribute('normal') as T.BufferAttribute
      for(let j=0;j<=rows;j++){const a=j*(cols+1),b=a+cols,x=n.getX(a)+n.getX(b),y=n.getY(a)+n.getY(b),z=n.getZ(a)+n.getZ(b),l=Math.hypot(x,y,z)||1;n.setXYZ(a,x/l,y/l,z/l);n.setXYZ(b,x/l,y/l,z/l)}
   }
   set(0)
   root.userData.set=set
   // Out of the chest it comes shut and upright. Then it swings back over his
   // shoulder and pops open behind his head.
   root.userData.show=(age:number)=>{
      const back=smooth(.94,1.34,age),w=smooth(1.31,1.47,age)
      root.rotation.set(-.98*back,0,-.24*back);root.position.set(-.10*back,-.10*(1-back),0)
      set(clamp(w*(1+.10*Math.exp(-Math.max(0,age-1.47)*7)*Math.sin(Math.max(0,age-1.44)*30)),0,1.08))
   }
   return root
}
const hand=new V(),sling=new V(-.215,.50,-.215),turn=new V(),centre=new V(0,.573,0),none=new T.Quaternion(),q0=new T.Quaternion(),q1=new T.Quaternion(),q2=new T.Quaternion(),e=new T.Euler()
const sway={x:0,z:0,spin:0,was:0,w:0,lies:0}
// Laid over the finished walk: one fist up, legs trailing, and a slow turn of
// the paper overhead. Shut, it hangs across his back if he wears it there, or it is in the satchel.
export function underParasol(node:T.Object3D,hero:Vooo,run:Glider,t:number,air=calm){
   const canopy=run.glide!,r=hero.rig,h=run.hero,dt=clamp(t-sway.was,0,.05)
   sway.was=t
   if(!(node.visible=run.journal.carries('parasol')&&run.trail.prize?.id!=='parasol'))return
   const worn=held(run.journal,'back')?.id==='parasol',w=sway.w=damp(sway.w,Number(canopy.up),canopy.up?16:13,dt),cs=Math.cos(h.yaw),sn=Math.sin(h.yaw)
   // Which way the air pushes, as he sees it.
   const on=clamp((h.v.x*sn+h.v.z*cs)/7.5,-1,1),off=clamp((h.v.x*cs-h.v.z*sn)/7.5,-1,1),rise=clamp(h.v.y/9,-1,1),bob=Math.sin(t*2.3)
   sway.x=damp(sway.x,on,3.6,dt);sway.z=damp(sway.z,off,3.6,dt);sway.spin+=dt*(canopy.up?.45+2.6*Math.max(0,rise)+1.7*canopy.blown:0)
   if(w>.003){
      // He hangs from his fist, so the wind swings him like a bell.
      const {x,z,flail,phase,on}=air
      r.root.rotation.x+=(.06+.36*sway.x+.03*bob+.9*x*on)*w
      r.root.rotation.z+=(-.30*sway.z+.03*Math.sin(t*1.7)+.95*z*on)*w
      r.root.position.x+=.10*z*on*w;r.root.position.y+=.045*Math.sin(t*2.6)*on*w;r.root.position.z-=.10*x*on*w
      r.waist.rotation.x+=(-.08-.10*sway.x-.4*x*on)*w;r.waist.rotation.z-=.4*z*on*w
      r.head.rotation.x-=(.12*sway.x+.24*Math.max(0,rise)-.10*Math.max(0,-rise))*w
      for(const limb of r.limbs){
         const {sign,hip,knee,ankle}=limb,step=phase*.7+sign*1.4,kick=Math.sin(step)*(1+2*flail*on)
         hip.quaternion.slerp(none,.92*w);knee.quaternion.slerp(none,.9*w);ankle.quaternion.slerp(none,.85*w)
         hip.rotation.x+=(-.12+.30*sway.x+.13*kick+.16*sign)*w;hip.rotation.z+=(sign*(.06+.12*flail*on)+.10*sway.z-.4*z*on)*w
         knee.rotation.x+=(.42+.16*Math.sin(step+.9)*(1+1.6*flail*on)-.10*sign)*w;ankle.rotation.x+=.55*w
      }
      // Both hands are measured in the moving hips.
      for(const limb of r.limbs){
         if(limb.sign<0)turn.set(-.105,1.50+.018*bob,.10)
         else turn.set(.44,1.00+.07*Math.sin(t*2.1+1)-.10*sway.z+(.7*z+.17*flail*Math.sin(phase))*on,.14+.15*flail*Math.cos(phase)*on)
         turn.sub(centre).applyQuaternion(r.root.quaternion).add(r.root.position)
         reach(r,limb,turn.x,turn.y,turn.z,(limb.sign<0?1:.85)*w)
      }
   }
   socket(r,0,hand)
   const g=worn?smooth(.02,.75,w):1
   if(!(node.visible=worn||w>.02))return
   node.position.lerpVectors(sling,hand,g)
   q0.setFromEuler(e.set(-.10,0,-.40,'YXZ'))
   q1.setFromEuler(e.set(.10+.26*sway.x+.03*bob,0,-.10-.30*sway.z+.025*Math.sin(t*1.9),'YXZ')).multiply(q2.setFromEuler(e.set(0,sway.spin,0)))
   // Swimming or on the sled he bends a long way forward, and it goes with his back.
   const lies=sway.lies=damp(sway.lies,h.swim||h.sled?1:0,9,dt)
   if(lies>.003){q2.identity().slerp(r.root.quaternion,lies);q0.premultiply(q2);turn.copy(sling).sub(centre).applyQuaternion(q2).addScaledVector(centre,1-lies).addScaledVector(r.root.position,lies);node.position.lerpVectors(turn,hand,g)}
   node.quaternion.slerpQuaternions(q0,q1,g)
   node.scale.setScalar(worn?mix(.80,1.06,g):1.06*smooth(0,.5,w))
   node.userData.set(smooth(.12,1,w)*(1+.045*Math.exp(-canopy.age*5)*Math.sin(canopy.age*26)))
}
