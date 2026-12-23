import * as T from 'three'
import {V,TAU,rng,smooth} from '../../src/math'
import {Draft} from '../../src/art/mesh'
import {celPaint} from '../../src/cast/paint'
import type {Fields} from '../../src/render/field'
import type {Cue} from '../game/run'

const mint=0x92ffbe,honey=0xffc75c,cream=0xffefb5,petal=0xff6979,seed=0xbdde58,wind=0x97e2e9
const sprays:Partial<Record<Cue['kind'],number[]>>={
  coin:[8,.55,.75,.035,mint,cream],heart:[13,.76,1,.05,cream,petal],
  stomp:[17,.48,1.83,.059,petal,seed],jump:[6,.34,1.13,.029,cream,seed],
  doubleJump:[21,.49,1.41,.044,cream,wind],boing:[19,.647,1.59,.054,cream,honey],
  spring:[24,.817,1.93,.066,wind,honey],land:[5,.243,1.57,.027,honey,cream],checkpoint:[56,1.54,1.87,.081,cream,honey],
  hurt:[12,.486,1.37,.053,petal,cream],combo:[12,.59,1.8,.047,seed,honey],
  itemGet:[48,1.38,1.83,.067,honey,mint],gate:[27,1.07,2,.096,mint,honey],
  bellRing:[21,1.65,1.09,.062,mint,cream],
  bossLand:[39,.71,3.1,.079,seed,honey],bossHit:[43,.87,2.81,.093,mint,honey],
  bossDefeat:[91,2.57,3.47,.096,petal,cream],heartContainer:[67,2.19,2.793,.09,petal,honey],
  levelComplete:[88,2.634,3.49,.097,honey,mint],silverNote:[25,1.896,1.63,.081,honey,mint],
  block:[16,.414,2.41,.066,wind,cream],webBurn:[45,1.22,1.3,.061,petal,honey],
  pebbleTink:[7,.3,1.1,.035,cream,honey],pebbleHit:[14,.42,1.9,.05,cream,petal],sling:[4,.2,.8,.024,cream,cream]
}

class Mote{
  p=new V()
  v=new V()
  c=new T.Color()
  size=0
  start=-18
  seconds=1
  gravity=1
  angle=0
}
export class Sparks {
  readonly mesh:T.InstancedMesh
  private pool=Array.from({length:190},()=>new Mote())
  private r=rng(971365)
  private next=0
  private temp=new T.Object3D()
  constructor(u:Fields,private extra:Partial<Record<Cue['kind'],number[]>>={}){
    const b=new Draft(),p=new V(),light=new T.Color(0xffffff)
    for(const s of [-1,1]){
       for(let j=0;j<8;j++){
          const angle=j*TAU/8
          const size=j%2?.273:1
          b.point(p.set(0,0,s*.277),light)
          b.point(p.set(size*Math.sin(angle),size*Math.cos(angle),0),light)
          b.point(p.set((j%2?1:.273)*Math.sin(angle+TAU/8),(j%2?1:.273)*Math.cos(angle+TAU/8),0),light)
          const c=b.count-3
          if(s>0)b.triangle(c,c+2,c+1)
          else b.triangle(c,c+1,c+2)
       }
    }
    const mat=celPaint(u,'add=base*.762;rim=.03;',{},'C*=instanceColor;')
    const mesh=this.mesh=new T.InstancedMesh(b.geometry(),mat,this.pool.length)
    mesh.setColorAt(0,light)
    mesh.count=0;mesh.frustumCulled=false
    mesh.name='Echoes'
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
    mesh.instanceColor!.setUsage(T.DynamicDrawUsage)
  }
  emit({at,kind}:Cue,t:number){
    const spray=this.extra[kind]??sprays[kind]
    if(!spray)return
    const [count,life,spread,size,a,b]=spray,r=this.r
    const circle=kind==='doubleJump'
    for(let i=0;i<count;i++){
       const m=this.pool[this.next++%this.pool.length]
       const angle=TAU*(i+r(0,.66))/count
       const w=spread*r(.53,1.263)
       m.start=t
       m.c.set(i%3?a:b);m.size=size*r(.63,1.36)
       m.p.copy(at).y+=circle?.028:r(.026,.148)
       m.v.set(w*Math.cos(angle),circle?r(-.79,.2):r(1.1,3.43)*Math.sqrt(life),w*Math.sin(angle))
       m.p.addScaledVector(m.v,circle?.061:r(0,.068))
       m.seconds=life*r(.6,1.11)
       m.gravity=circle?1.43:5.19
       m.angle=angle
    }
  }
  draw(t:number,camera:T.Camera){
     const {mesh,temp}=this
     mesh.count=0
     for(const m of this.pool){
        const age=t-m.start,f=age/m.seconds
        if(f>1||age<0)continue
        temp.position.copy(m.p).addScaledVector(m.v,age)
        temp.position.y-=age*age*m.gravity*.5
        temp.quaternion.copy(camera.quaternion)
        temp.rotateZ(m.angle*.124+age*4.17)
        const s=m.size*(1-smooth(.18,1,f))
        temp.scale.set(s*.712,s*1.52,s)
        temp.updateMatrix()
        mesh.setColorAt(mesh.count,m.c);mesh.setMatrixAt(mesh.count++,temp.matrix)
     }
     mesh.instanceMatrix.needsUpdate=true
     mesh.instanceColor!.needsUpdate=true
  }
}
