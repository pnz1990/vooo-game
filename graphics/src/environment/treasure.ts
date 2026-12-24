import * as T from 'three'
import {V,TAU,smooth} from '../math'
import type {Fields} from '../render/field'
import {celPaint} from '../cast/paint'
import {Draft} from '../art/mesh'
import {oval} from '../art/loft'
import {petal} from '../cast/form'
import {honey,wheat,bronze,teal} from '../art/filigree'

type Good='gem'|'heart'|'star'
interface Item {id:string;kind:Good;at:V;when?:string}
interface Collector {hero:{p:V};journal:{inventory:ReadonlySet<string>;flags?:ReadonlySet<string>}}

// Split the pavilion about alternate ridges. Each facet carries its own
// watercolour wash, with no dependence on a moving specular highlight.
export function gem(){
   const b=new Draft()
   const cuts=[0x39d092,0x5febad,0x0fa574,0x94f69d,0x18c386,0x56dfa8,0x0ba396,0x4bdb8f].map(c=>new T.Color(c))
   const deep=new T.Color(0x055d65),cool=new T.Color(0x0e9889),mint=new T.Color(0xccffc5)
   const point=(i:number,r:number,y:number,a=i*TAU/8)=>new V(r*Math.sin(a),y,r*Math.cos(a))
   function facet(a:V,c:T.Color,d:V,e:T.Color,f:V,g:T.Color){
      const k=b.count
      b.point(a,c);b.point(d,e);b.point(f,g);b.triangle(k,k+1,k+2)
   }
   const tip=new V(0,-.172,0),top=new V(0,.102,0)
   for(let i=0;i<8;i++){
      const l=point(i,.106,-.006),r=point(i+1,.106,-.006),a=point(i,.105,.014),d=point(i+1,.105,.014)
      const u=point(i+.5,.062,.093),v=point(i+1.5,.062,.093)
      const ridge=point(i+i%2,.075,-.079)
      const hue=cuts[i],grass=cuts[(i+2)%8],tint=grass.clone().lerp(mint,.64)
      const tail=hue.clone().lerp(deep,.79)
      if(i%2===0){
         facet(tip,cool,r,tail,ridge,grass)
         facet(ridge,hue,l,hue,r,deep)
      }else{
         facet(tip,deep,ridge,hue,l,grass)
         facet(ridge,cool,l,deep,r,hue)
      }
      facet(l,grass,r,hue,d,grass)
      facet(l,grass,d,grass,a,tint)
      facet(a,hue,d,grass,u,tint)
      facet(u,grass,d,cool,v,hue)
      facet(u,tint,v,hue,top,mint)
   }
   return b.geometry()
}

function outline(a:number,r:number,z:number){
   return new V(r*Math.sin(a)**3,r*(13*Math.cos(a)-5*Math.cos(2*a)-2*Math.cos(3*a)-Math.cos(4*a))/16,z)
}

// A ruby with a folded bevel, a deep garnet edge and a warm face. The same
// solid is used for healing, the prize close-up and the winged container.
function ruby(b:Draft,scale:number){
   const sides=40
   const profile=[[1,0,0x941f40],[.979,.031,0xce2343],[.886,.052,0xff6148],
      [.837,.055,0xb71e3d],[.779,.065,0xf82e40],[.59,.08,0xff4553],[.275,.094,0xff6572],[0,.096,0xff7b79]]
   const peach=new T.Color(0xffac70)
   for(const s of [-1,1]){
      const k=b.count
      for(const [r,z,paint] of profile){
         for(let i=0;i<sides;i++){
            const a=TAU*i/sides,p=outline(a,r*.191,z*s)
            const warmth=smooth(-.023,.152,p.y-.35*p.x)
            const c=new T.Color(paint).lerp(peach,warmth*.31).multiplyScalar(.82+.25*warmth)
            b.point(p.multiplyScalar(scale),c)
         }
      }
      for(let j=0;j<profile.length-1;j++)for(let i=0;i<sides;i++){
         const a=k+sides*j+i,q=k+sides*j+(i+1)%sides
         b.quad(a,q,q+sides,a+sides,s>0)
      }
   }
}
export function heart(){
   const b=new Draft()
   ruby(b,1)
   return b.geometry()
}

// Ten gently rounded corners, a rolled gold edge and a seed in the middle.
// A broad tonal break survives at a distance, including at noon.
export function star(){
   const b=new Draft(),sun=new T.Color(0xffef9b)
   const corners=Array.from({length:10},(_,i)=>{
      const r=i%2?.55:1
      return new V(r*Math.sin(i*TAU/10),r*Math.cos(i*TAU/10),0)
   })
   const loop=corners.flatMap((v,i)=>[v.clone().lerp(corners[(i+9)%10],.075),v.clone().lerp(corners[(i+1)%10],.075)])
   for(const s of [-1,1]){
      const k=b.count,n=loop.length
      for(const [r,z,tint] of [[.273,0,0xa64f1d],[.256,.039,0xffb625],[.19,.064,0xffdb51],[.164,.06,0xbd5b16],[.146,.064,0xd97919],[0,.094,0xfca626]]){
         for(const [i,v] of loop.entries()){
            const c=new T.Color(tint).lerp(sun,(i%4===1||i%4===2?.06:.29)*(.97+.55*v.y))
            b.point(new V(v.x*r,v.y*r,s*z),c)
         }
      }
      for(let j=0;j<5;j++)for(let i=0;i<n;i++){
         const a=k+j*n+i,q=k+j*n+(i+1)%n
         b.quad(a,q,q+n,a+n,s>0)
      }
      const seed=new V(0,-.013,s*.096)
      oval(b,seed,.032,.045,.025,0xffef99,{segments:7,steps:4})
      for(const x of [-1,1])petal(b,new V(0,.022,s*.096),new V(.077*x,.069,s*.089),new V(.011*x,-.022,0),0xfff4bc)
   }
   return b.geometry()
}

const washes={
   gem:'add=base*.38;rim=.104;wrap=.17;',
   star:'add=base*(.39+.08*sin(t*2.8));rim=.152;wrap=.19;',
   heart:'add=base*.32;rim=.157;wrap=.18;'
}
// Keep buffers scoped to the lighting fields. The actors in the reward
// scene and the inventory drops are separate nodes using the same paint.
const jewels=new WeakMap<Fields,Map<Good,T.Mesh<T.BufferGeometry,T.ShaderMaterial>>>()
export function jewel(u:Fields,kind:Good){
   let book=jewels.get(u)
   if(!book){book=new Map();jewels.set(u,book)}
   let model=book.get(kind)
   if(!model){
      model=new T.Mesh(({gem,heart,star})[kind](),celPaint(u,washes[kind]))
      model.name=kind
      model.userData.shared=kind
      book.set(kind,model)
   }
   return model.clone()
}

export function heartContainer(u:Fields){
   const b=new Draft()
   ruby(b,2.56)
   const first=b.count,n=56
   const moulding=[[.459,.094,0xa41c37],[.489,.077,0xe74a33],[.505,.104,wheat],[.518,.107,bronze],
      [.532,.108,honey],[.566,.078,0xffda73],[.58,.039,bronze],[.58,-.039,bronze],[.55,-.069,honey],[.46,-.094,0xb42536]]
   for(const [r,z,colour] of moulding)for(let i=0;i<n;i++){
      const a=i*TAU/n
      b.point(outline(a,r,z),new T.Color(colour).multiplyScalar(.91+.12*Math.cos(a*3)),0,0,1,1)
   }
   for(let j=0;j<moulding.length-1;j++)for(let i=0;i<n;i++){
      const a=first+j*n+i,q=first+j*n+(i+1)%n
      b.quad(a,q,q+n,a+n)
   }
   for(const s of [-1,1]){
      const root=new V(s*.423,-.111,-.025)
      for(let i=0;i<3;i++)petal(b,root,new V(s*(.645+.085*i),-.263+.243*i,-.05),
         new V(-.016*i,s*.069,0),i%2?wheat:honey,new V(.01*s,-.06,.052))
   }
   const crown=new V(0,.21,.004)
   for(const s of [-1,0,1])petal(b,crown,new V(s*.211,.60-.114*s*s,0),new V(.079,-s*.054,0),s?honey:wheat,new V(0,0,.07))
   oval(b,new V(0,.245,.077),.057,.073,.05,teal,{segments:10,steps:5})
   const m=b.mesh(celPaint(u,'add=C*(.34+.08*sin(t*3.)+.13*A.y);rim=.159;wrap=.19;'),'Heart Container')
   m.userData.shared='container'
   return m
}

export interface Keeper{
   readonly jan:{readonly gift:V;readonly picked:number}
   readonly journal:{readonly flags:{has(id:string):boolean}}
   readonly t:number
   readonly hero:{readonly p:V}
}
// Follow the camera gently so the heart never turns edge-on. The guardian
// owns the pickup time and the journal. Only their presentation is shared.
export function container(u:Fields,run:Keeper,scale=1){
   const root=new T.Group(),{jan,journal}=run
   root.userData.shared='container'
   root.add(heartContainer(u))
   const change=(t:number,eye:V)=>{
      const has=journal.flags.has('container'),age=run.t-jan.picked
      root.visible=journal.flags.has('memory')&&(!has||age<.946)
      if(!root.visible)return
      const amount=has?smooth(.011,.973,age):0,f=has?smooth(0,.322,age):0
      root.position.copy(jan.gift).lerp(run.hero.p,f)
      root.position.y+=scale*(1.042+.117*Math.cos(t*2.846))+1.686*f+.291*amount
      root.rotation.set(0,Math.atan2(eye.x-root.position.x,eye.z-root.position.z)+.372*Math.sin(t*2.421)+amount*TAU,.057*Math.cos(3.298*t))
      root.scale.setScalar(scale*(.896+.219*f-smooth(.548,.952,amount)))
   }
   return {root,change}
}

class Keepsakes{
  inst:T.InstancedMesh
  private readonly span={start:0,count:0}
  constructor(u:Fields,readonly kind:Good,readonly items:Item[]){
    const model=jewel(u,kind)
    this.inst=new T.InstancedMesh(model.geometry,model.material,Math.max(1,items.length))
    this.inst.userData.shared=kind
    this.inst.instanceMatrix.setUsage(T.DynamicDrawUsage)
    this.inst.name=kind+'s'
    this.inst.userData.loose=true
    this.inst.frustumCulled=false
  }
  update(run:Collector,eye:V,time:number,seen?:(at:V)=>boolean){
    let n=0
    const attr=this.inst.instanceMatrix,m=attr.array
    const near=run.hero.p.distanceTo(eye)
    for(let i=0;i<this.items.length;i++){
       const {id,at,when}=this.items[i]
       if(when&&!run.journal.flags?.has(when))continue
       const d=eye.distanceToSquared(at)
       if(d>=44*44||d<=near*near*.47*.47||run.journal.inventory.has(id)||seen?.(at)===false)continue
       const range=Math.sqrt(d),size=smooth(near*.47,near*.864,range)*Math.min(1,(44-range)*.2)
       const yaw=this.kind==='gem'?time*1.83+.479*i:Math.atan2(eye.x-at.x,eye.z-at.z)+.55*Math.sin(time*2.46)
       const roll=.043*Math.cos(.931*i+time*2.14)
       const a=Math.cos(yaw),b=Math.sin(yaw),c=Math.cos(roll)*size,s=Math.sin(roll)*size
       // Column-major R_y R_z with a uniform scale, no scratch Object3D.
       const k=n++*16
       m[k]=a*c;m[k+1]=s;m[k+2]=-b*c
       m[k+4]=-a*s;m[k+5]=c;m[k+6]=b*s
       m[k+8]=b*size;m[k+10]=a*size
       m[k+12]=at.x;m[k+13]=at.y+.087*Math.sin(time*2.56+i*.618);m[k+14]=at.z
    }
    this.inst.visible=n>0
    this.inst.count=n
    // Matrices beyond the prefix cannot be drawn. Only submit those in use.
    if(n){
       attr.clearUpdateRanges()
       this.span.count=n*16
       attr.updateRanges.push(this.span)
       attr.needsUpdate=true
    }
  }
}
export class Treasure {
  root=new T.Group()
  batch:Keepsakes[]
  constructor(u:Fields,items:Item[]){
     this.root.userData.shared='treasure'
     this.batch=(['gem','heart','star'] as const).map(k=>new Keepsakes(u,k,items.filter(i=>i.kind===k)))
     for(const group of this.batch)this.root.add(group.inst)
  }
  update(run:Collector,eye:V,time:number,seen?:(at:V)=>boolean){
     for(const group of this.batch)group.update(run,eye,time,seen)
  }
}
