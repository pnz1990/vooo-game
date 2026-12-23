import * as T from 'three'
import {V,TAU,clamp,mix,smooth} from '../../src/math'
import {Draft} from '../../src/art/mesh'
import {loft,oval} from '../../src/art/loft'
import {piping} from '../../src/cast/form'
import {celPaint} from '../../src/cast/paint'
import type {Fields} from '../../src/render/field'
import {tuck,type Tin} from '../game/tin'
import {arm,body,face,leg,skin} from './patrol'

// A banana in a tin. It looks over the rim as long as nobody comes near.
const r0=.285,foot=.28,rim=.90,mid=(foot+rim)/2
const steel=new T.Color(0xb7bbb2),dull=new T.Color(0x7f857f),paper=new T.Color(0xf1dfb4),red=new T.Color(0xb5452f),gold=new T.Color(0xeab52e)
const label=(c:T.Color,a:number,y:number)=>{
   const h=(y-foot)/(rim-foot)
   if(h<.12||h>.88){c.copy(steel);return}
   c.copy(h<.24||h>.76?red:paper)
   // A banana on the front, painted by somebody in a hurry.
   const x=a*.62,v=(h-.5)*1.05,d=Math.abs(Math.hypot(x,v-.30)-.34)
   if(d<.075-.10*Math.abs(x)&&v<.16&&Math.abs(a)<.62)c.copy(gold)
}
function can(arc?:[number,number]){
   const b=new Draft(),line:[number,number][]=[[foot,.02],[foot+.004,r0-.02],[foot+.012,r0+.014],[foot+.034,r0+.014],[foot+.045,r0]]
   for(let i=1;i<=22;i++)line.push([foot+.045+(rim-foot-.09)*i/23,r0-(i%4===2?.006:0)])
   line.push([rim-.045,r0],[rim-.034,r0+.014],[rim-.008,r0+.014],[rim,r0-.004],[rim-.012,r0-.016],[foot+.05,r0-.018],[foot+.03,.02])
   loft(b,line.map(([y,r])=>[y,r,r]),steel,{segments:arc?28:56,steps:1,arc,pigment:(c,a,y,f)=>{if(f>.86)c.copy(dull).multiplyScalar(.62);else label(c,a,y)}})
   return b
}
function lid(){
   const b=new Draft()
   loft(b,[[-.008,0,0,0,r0],[-.008,r0-.01,r0-.01,0,r0],[.004,r0+.004,r0+.004,0,r0],[.012,r0-.012,r0-.012,0,r0],[.008,r0-.06,r0-.06,0,r0],[.012,r0-.10,r0-.10,0,r0],[.010,0,0,0,r0]],steel,{segments:36,steps:1})
   // The ring one pulls it open with.
   const ring:V[]=[];for(let i=0;i<=12;i++){const a=i/12*TAU;ring.push(new V(Math.cos(a)*.052,.028,r0+.10+Math.sin(a)*.062))}
   piping(b,ring,.010,0x9ba09a,6,1);oval(b,new V(0,.018,r0+.035),.022,.012,.026,0x9ba09a,{segments:10,steps:5})
   return b
}
function star(){
   const b=new Draft(),c=new T.Color(0xffd34a),k=[b.point(new V(0,0,.02),c),b.point(new V(0,0,-.02),c)]
   for(let i=0;i<10;i++){const a=i/10*TAU,r=i%2?.026:.062;b.point(new V(Math.sin(a)*r,Math.cos(a)*r,0),c)}
   for(let i=0;i<10;i++){const p=2+i,q=2+(i+1)%10;b.triangle(k[0],q,p);b.triangle(k[1],p,q)}
   return b
}
interface Body{root:T.Group;tilt:T.Group;spin:T.Group;banana:T.Group;arms:T.Group[];legs:T.Group[];lid:T.Mesh;tin:T.Mesh;stars:T.Group;halves:T.Group[];calm:T.Mesh;cross:T.Mesh}
export class Tins{
   readonly root=new T.Group()
   private bodies:Body[]
   constructor(u:Fields,readonly actors:readonly Tin[]){
      this.root.name='Bananas in tins'
      const paint=celPaint(u,skin),plain=celPaint(u,'rim=.14;wrap=.2;spice=.2;'),metal=celPaint(u,'rim=.34;wrap=.12;spice=.2;'),light=celPaint(u,'diffuseOnly=1.;add=base*.7;')
      const parts={body:body().geometry(),calm:face(false).geometry(),cross:face(true).geometry(),left:arm(-1).geometry(),right:arm(1).geometry(),leg:leg().geometry(),can:can().geometry(),lid:lid().geometry(),star:star().geometry(),half:[can([-Math.PI,0]).geometry(),can([0,Math.PI]).geometry()]}
      const mesh=(g:T.BufferGeometry,m:T.Material,name:string)=>{const o=new T.Mesh(g,m);o.name=name;return o}
      this.bodies=actors.map(a=>{
         const root=new T.Group(),tilt=new T.Group(),spin=new T.Group(),banana=new T.Group(),stars=new T.Group(),calm=mesh(parts.calm,plain,'Banana face'),cross=mesh(parts.cross,plain,'Banana scowl')
         banana.add(mesh(parts.body,paint,'Banana'),calm,cross)
         const tin=mesh(parts.can,metal,'Tin'),top=mesh(parts.lid,metal,'Lid');top.position.set(0,rim,-r0)
         const inner=new T.Group();inner.position.y=-mid;inner.add(banana,tin,top);spin.add(inner)
         const arms=[-1,1].map(s=>{const g=new T.Group();g.position.set(.27*s,.74,.02);g.add(mesh(s<0?parts.left:parts.right,paint,'Banana arm'));inner.add(g);return g})
         const legs=[-1,1].map(s=>{const g=new T.Group();g.position.set(.085*s,.36,0);g.add(mesh(parts.leg,paint,'Banana leg'));inner.add(g);return g})
         tilt.add(spin);root.add(tilt)
         for(let i=0;i<3;i++){const s=mesh(parts.star,light,'Star'),g=i/3*TAU;s.position.set(Math.cos(g)*.30,0,Math.sin(g)*.30);stars.add(s)}
         root.add(stars);root.name='Tin · '+a.def.id
         const halves=[0,1].map(i=>{const g=new T.Group(),m=mesh(parts.half[i],metal,'Half a tin');m.position.y=-foot;g.add(m);this.root.add(g);return g})
         this.root.add(root)
         return {root,tilt,spin,banana,arms,legs,lid:top,tin,stars,halves,calm,cross}
      })
   }
   update(t:number,eye:V,seen:(at:V)=>boolean){
      this.actors.forEach((e,i)=>{
         const b=this.bodies[i],{root,tilt,spin,banana,arms,legs,stars,halves}=b,gone=e.hit>=0,close=eye.distanceToSquared(e.p)<62*62&&seen(e.p)
         // The empty tin lies about for a while, in two halves.
         halves.forEach((h,k)=>{
            const f=e.opened;h.visible=e.bare&&f<4.6&&seen(e.left)
            if(!h.visible)return
            const s=k?1:-1,fall=smooth(0,.42,f),slide=.62*(1-Math.exp(-f*5))
            h.rotation.set(0,e.leftYaw,-s*fall*1.5);h.position.set(e.left.x+Math.cos(e.leftYaw)*s*slide,e.left.y+r0*.5*fall+.5*Math.max(0,f*2.4-f*f*7),e.left.z-Math.sin(e.leftYaw)*s*slide);h.scale.setScalar(smooth(4.6,4,f))
         })
         root.visible=close&&(!gone||e.hit<.34)
         if(!root.visible)return
         const {tucked,lying}=e,bare=e.bare,flat=gone?smooth(0,.1,e.hit):0,walk=e.mood==='walk',run=e.mood==='flee',step=e.walked*(run?4.4:6),beat=walk||run?1:0
         root.position.copy(e.p);root.position.y+=e.lift;root.rotation.set(0,e.yaw,0);root.scale.set(1+.8*flat,(1-.92*flat)*(gone?1-smooth(.18,.34,e.hit):1),1+.8*flat)
         const dizzy=e.mood==='dizzy'&&!bare?smooth(tuck,tuck+.5,e.clock)*0+1:0,sway=dizzy*(1-lying)
         tilt.position.y=mix(mid+beat*Math.abs(Math.sin(step))*.03-.24*tucked*(1-lying),r0+.012,lying)
         tilt.rotation.set(sway*.13*Math.sin(t*5.2)+(run?-.10:0),0,lying*Math.PI/2+.06*Math.sin(step)*beat+sway*.15*Math.cos(t*4.3))
         spin.rotation.y=e.rolled/r0
         b.tin.visible=b.lid.visible=!bare
         const squat=mix(1,.40,tucked);banana.position.y=(foot+.02-.27*squat)*smooth(0,.5,tucked);banana.scale.set(mix(1,.9,tucked),squat,mix(1,.9,tucked));banana.visible=tucked<.98
         b.calm.visible=walk||e.mood==='dizzy';b.cross.visible=!b.calm.visible
         b.lid.rotation.x=-mix(1.95+.05*Math.sin(t*3+i),0,smooth(.35,.95,tucked))
         const out=clamp(1-tucked*1.5)
         legs.forEach((l,k)=>{const s=k?1:-1;l.rotation.x=Math.sin(step)*s*(run?1.0:.6)*beat;l.scale.setScalar(Math.max(.001,out));l.visible=out>.01&&!flat})
         arms.forEach((l,k)=>{const s=k?1:-1;l.position.x=(bare?.185:.27)*s;l.position.y=bare?.84:.74;l.scale.setScalar(Math.max(.001,out));l.visible=out>.01
            if(run)l.rotation.set(0,0,s*(2.45+.35*Math.sin(t*19+k*2)));else l.rotation.set(-.5*Math.sin(step)*s*beat,0,dizzy?s*.5:s*.06)})
         stars.visible=dizzy>0&&lying<.5
         if(stars.visible){stars.position.set(0,1.42+.03*Math.sin(t*6),0);stars.rotation.y=t*4.2-e.yaw;for(const s of stars.children)s.rotation.y=-t*4.2}
      })
   }
}
