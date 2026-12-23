import * as T from 'three'
import {V,TAU} from '../../src/math'
import {Draft} from '../../src/art/mesh'
import {celPaint} from '../../src/cast/paint'
import type {Fields} from '../../src/render/field'
import type {Run} from '../game/run'
import {barrow,timekeeper} from '../stage/canopy'
import {deckOf} from '../stage/isles'

// Two little streams of gilded petals. They trace the leaps from the side
// of the bridge and the long descent around the outside of the bee ladder.
export class GoldLeaf{
   private readonly leaf=new T.Object3D()
   private readonly cloud:T.CatmullRomCurve3
   private readonly fall:T.CatmullRomCurve3
   readonly mesh:T.InstancedMesh
   constructor(u:Fields,private run:Run){
      const b=new Draft(),light=new T.Color(0xfff8bd),gold=new T.Color(0xff992c)
      for(const side of [-1,1]){
         const k=b.count
         for(let i=0;i<=10;i++){
            const f=i/10,w=Math.pow(Math.sin(Math.PI*f),.7)*(.32+.26*f)
            b.point(new V(0,0,f*1.9-.9),i>3?light:gold)
            b.point(new V(side*w,.32*w,f*2-.9),i>7?light:gold)
         }
         b.join(k,1,10)
      }
      const mat=celPaint(u,'add=base*.85;rim=.08;')
      mat.side=T.DoubleSide
      const m=this.mesh=new T.InstancedMesh(b.geometry(),mat,144)
      m.frustumCulled=false;m.name='Pitt’s petal trails'
      m.instanceMatrix.setUsage(T.DynamicDrawUsage)
      const road=deckOf.get('cloudWay')!.road
      const puff=run.book.slabs.find(s=>s.id==='puff1')!.home
      const takeoff=road.near(puff.x,-puff.z).station
      const points:V[]=[]
      for(let s=road.length;s>takeoff;s-=1.6)points.push(road.at(s).clone())
      points.push(road.at(takeoff).clone(),new V(54,41.8,60.8),puff.clone(),new V(58,43.4,58),new V(60,42.9,57))
      this.cloud=new T.CatmullRomCurve3(points)
      const y=timekeeper.at.y
      this.fall=new T.CatmullRomCurve3([timekeeper.at.clone(),new V(27,y+1.4,4),new V(32,y-2,-3),
         new V(32,y-7,-18),new V(26,y-12,-23),new V(19,y-17,-18),new V(17,barrow.y+10,-16),new V(19.35,barrow.y,-18.5)])
   }
   render(t:number){
      const {mesh,leaf,run}=this,{hero:{p},journal:j}=run
      mesh.visible=false
      if(!j.flags.has('home')||run.showEnd)return
      const cloud=!j.inventory.has('star1')&&p.distanceTo(run.book.get('pondLight').at)<29
      const fall=!j.inventory.has('star2')&&j.flags.has('barrow')&&p.distanceTo(run.book.get('barrowChest').at)<80
      if(!cloud&&!fall)return
      const curve=cloud?this.cloud:this.fall,n=cloud?46:144
      let count=0
      for(let i=0;i<n;i++){
         const f=(i+t*5)%n/n,a=f*TAU*(cloud?4:13)+t*.82
         curve.getPointAt(f,leaf.position)
         if(leaf.position.distanceToSquared(p)>32*32)continue
         const w=(cloud?.28:.85)*Math.sin(i*52.4)
         leaf.position.x+=Math.cos(a)*w;leaf.position.z+=Math.sin(a)*w
         leaf.position.y+=.57+.22*Math.cos(2*a)
         leaf.rotation.set(a,i+t*1.8,t+i*1.6)
         leaf.scale.setScalar((cloud?.085:.15)*(.78+.22*Math.sin(i*3.4))*Math.min(1,14*f,14*(1-f)))
         leaf.updateMatrix();mesh.setMatrixAt(count++,leaf.matrix)
      }
      mesh.visible=count>0;mesh.count=count;mesh.instanceMatrix.needsUpdate=true
   }
}
