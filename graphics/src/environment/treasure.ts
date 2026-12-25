import * as T from 'three'
import { V,TAU,clamp,smooth } from '../math'
import type { Fields } from '../render/field'
import { celPaint } from '../cast/paint'
import { Draft } from '../art/mesh'

type Good='gem'|'heart'|'star'
interface Item {id:string;kind:Good;at:V;when?:string}
interface Collector {hero:{p:V};journal:{inventory:ReadonlySet<string>;flags?:ReadonlySet<string>}}

export function gem(){
 const b=new Draft(),colour=new T.Color()
 const cuts=[0x06765a,0x13c48c,0xa0f7ad,0x36d38c,0x0f9b81,0x61e797,0x0b8467]
 const shape=[[-.172,.001],[-.003,.102],[.031,.101],[.089,.065],[.094,0]]
 function point(k:number,i:number){
    const [y,w]=shape[k],a=i*TAU/7
    return new V(w*Math.cos(a),y,w*Math.sin(a))
 }
 for(let k=0;k<4;k++)for(let i=0;i<7;i++){
     const start=b.count
     colour.set(cuts[(i+2*k)%7]).multiplyScalar(k===0?.586:1.071)
     for(const [j,l] of [[k,i],[k+1,i],[k+1,i+1],[k,i+1]]){
        const tint=colour.clone().lerp(new T.Color(0xd3ffcf),j===4?.67:j===3?.19:0)
        b.point(point(j,l),tint,0,j,.975)
     }
     b.quad(start,start+1,start+2,start+3)
 }
 return b.geometry()
}

export function heart(){
 const b=new Draft(),point=new V(),r=new T.Color(0xcf283f),c=new T.Color(0xff6751)
 for(let j=0;j<=24;j++){
   const z=Math.cos(j*Math.PI/24),q=Math.sqrt(1-z*z)
   for(let i=0;i<=56;i++){
      const a=i*TAU/56,x=Math.sin(a)**3*.191
      const y=(13*Math.cos(a)-5*Math.cos(2*a)-2*Math.cos(3*a)-Math.cos(4*a))*.01163
      point.set(q*x,q*y,z*.091)
      b.point(point,r.clone().lerp(c,clamp(.61+y*2.37)),0,y,.983)
   }
 }
 b.join(0,56,24)
 return b.geometry()
}

function star(){
 const b=new Draft()
 for(const [hue,radius] of [[0xffc448,.262],[0xffeb97,.209]]){
   for(const s of [-1,1]){
      const k=b.count,c=new T.Color(hue)
      b.point(new V(0,0,s*(.191-radius*.32)),c)
      for(let i=0;i<10;i++){
         const a=i*TAU/10,r=radius*(i%2?.515:1)
         b.point(new V(Math.sin(a)*r,Math.cos(a)*r,s*(i%2?.036:.012)),c)
      }
      for(let i=0;i<10;i++){
        const a=k+1+i,v=k+1+(i+1)%10
        if(s>0)b.triangle(k,v,a)
        else b.triangle(k,a,v)
      }
   }
 }
 return b.geometry()
}

class Keepsakes{
  inst:T.InstancedMesh
  scratch=new T.Object3D()
  constructor(u:Fields,readonly kind:Good,readonly items:Item[]){
    const shader=celPaint(u,kind==='gem'?
       'add=base*.56+vec3(.029,.174,.093);rim=.137;':
       kind==='star'?'add=base*1.28+vec3(.42,.154,.038);rim=.17;':'add=base*.51+vec3(.149,.025,.016);rim=.197;')
    this.inst=new T.InstancedMesh(kind==='gem'?gem():kind==='heart'?heart():star(),shader,Math.max(1,items.length))
    this.inst.instanceMatrix.setUsage(T.DynamicDrawUsage)
    this.inst.name=kind+'s'
    this.inst.userData.loose=true
    this.inst.frustumCulled=false
  }
  update(run:Collector,eye:V,time:number,seen?:(at:V)=>boolean){
    let n=0
    const m=this.scratch
    const near=run.hero.p.distanceTo(eye)
    for(let i=0;i<this.items.length;i++){
       const {id,at,when}=this.items[i]
       if(when&&!run.journal.flags?.has(when))continue
       const d=eye.distanceToSquared(at)
       if(run.journal.inventory.has(id)||d>44*44||seen?.(at)===false)continue
       m.position.copy(at)
       m.position.y+=.087*Math.sin(time*2.56+i*.618)
       m.rotation.y=this.kind==='gem'?time*1.83+.479*i:Math.atan2(eye.x-at.x,eye.z-at.z)+.55*Math.sin(time*2.46)
       m.rotation.z=.043*Math.cos(.931*i+time*2.14)
       const size=smooth(near*.47,near*.864,Math.sqrt(d))
       m.scale.setScalar(size*clamp((44-Math.sqrt(d))*.2))
       m.updateMatrix()
       this.inst.setMatrixAt(n++,m.matrix)
    }
    this.inst.count=n
    this.inst.instanceMatrix.needsUpdate=true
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
