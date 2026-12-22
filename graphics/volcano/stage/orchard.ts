import * as T from 'three'
import {TAU,V,noise,rng} from '../../src/math'
import {Draft} from '../../src/art/mesh'
import {blade} from '../../src/art/petals'
import {ring,sweep,timber} from '../../src/art/sweep'
import {leaves} from '../../src/art/foliage'
import {material} from '../../src/render/surface'
import type {Fields} from '../../src/render/field'
import type {Solids} from '../../src/world/solids'
import {specimen} from '../../src/world/grove'
import {fieldBerry} from './fruit'
import {bush,cropPaint} from '../../berry/stage/berries'
import {Verge} from '../../berry/stage/verge'
import {indoors,lava,relief,trodden} from './mountain'

type Tree=[x:number,n:number,h:number,flower?:number,y?:number,spread?:number]
type Harvest=[x:number,n:number,s:number,y?:number]
type Instance={mat:T.Matrix4;ink?:T.Color}
const ink=new T.Color(0x475728),lime=new T.Color(0x9fae31)

// Fruit fed by a hot spring grows as tall as its pickers. The full serrated
// leaflets make a dark bed under it. The high heart-shaped leaves turn
// their brighter side toward the sky, with a web of yellow-green ribs.
function giant(seed:number){
   const b=new Draft(),r=rng(seed)
   const up=new V(r(-.12,.12),1,r(-.11,.11)).normalize(),origin=new V(0,.86,0)
   fieldBerry(b,origin,up,seed)
   for(let i=0;i<17;i++){
      const a=i*2.39996+r(-.17,.17),large=i>=12
      const out=new V(Math.sin(a),0,Math.cos(a)),across=new V(out.z,0,-out.x)
      const length=large?r(.7,1.21):r(.69,.99)
      const base=large?origin.clone().addScaledVector(up,.94):out.clone().multiplyScalar(.23).setY(-.1)
      const neck=base.clone().addScaledVector(out,large?.12:r(.43,.76)).setY(large?1.9:r(.18,.47))
      const head=neck.clone().addScaledVector(out,length).setY(neck.y+(large?r(.07,.4):r(-.29,.081)))
      const hue=large?lime.clone().lerp(ink,r(.09,.49)):ink.clone().multiplyScalar(.83)
      sweep(b,[ring(base,.037),ring(neck,.02)],ink,{sides:5})
      blade(b,neck,head,new V(0,length*.34,0),across.multiplyScalar(.26*length),
         ink,hue.clone().lerp(lime,r(.12,.68)),{rows:10,cols:4,weight:-1,crease:-.279,curl:.176})
   }
   return b.geometry()
}

// Draw each species in a handful of batches. The game still collides
// with the actual taper and forks of the trunks, never the crowns.
export function orchard(u:Fields,solids:Solids){
   const wood=material(u,timber),leaf=leaves(u),plants=cropPaint(u),verge=new Verge(u)
   const root=new T.Group(),pose=new T.Object3D(),r=rng(9014)
   root.name='The hot spring orchards'
   const trees:Tree[]=[
      [-7.5,2.7,7.6],[-11.2,4.9,4.8,0],[-10.9,10.6,5.4],[11.4,1.4,5.9,0],[14.5,7.3,8],
      [17.2,9.2,5.1,0],[8.9,10.8,4.6],[-21.6,3,12,0],[-24.3,9.2,7.5],[-16.6,7,9],
      [-32,17.6,5.7],[-2.9,32,3.6],[-11.3,32,5.3,0],[-24.6,42.5,5.9,1,16.8],
      [-27.8,40,4.5,0,15.8],[15.9,31.4,5.8,0],[23.5,36.4,7.4],[28.4,39.8,5.9,0],
      [29.2,36.1,3.6],[36.1,31,11],[38.3,37.6,6,0],[33,29.4,5.9,0],
      [3.6,-12.3,4.4,0],[7.3,-8.6,5.1],[12.8,-12.5,7.7,0],[-13.4,-13.4,8.6]
   ]
   const harvest:Harvest[]=[
      [-4.7,1,1.23],[-4.9,2.3,.74],[9.9,4.7,1.51],[9.1,3.2,.76],[-.91,9.8,.89],[-14.8,11.6,1.73],
      [15.6,12.4,1.29],[21.7,10.1,2.14],[-6.3,31.5,1.06],[8.9,32.1,.91],[-21.8,39,1.66,16.75],
      [26.2,34.2,1.06],[32.6,36.5,1.8],[33.7,38.4,.86],[-16.6,-5,1.74]
   ]
   function stand(name:string,geo:T.BufferGeometry,mat:T.Material,list:Instance[],distance=Infinity){
      const m=new T.InstancedMesh(geo,mat,list.length)
      for(const [i,o] of list.entries()){
         m.setMatrixAt(i,o.mat)
         if(o.ink)m.setColorAt(i,o.ink)
      }
      m.name=name
      m.userData.viewDistance=distance
      root.add(m)
      return m
   }
   const locate=(x:number,n:number,y:number,s:number,w=s)=>{
      pose.rotation.set(r(-.039,.039),r(0,TAU),r(-.106,.106),'YXZ')
      pose.scale.set(w,s,w)
      pose.position.set(x,y,-n)
      pose.updateMatrix()
      return pose.matrix.clone()
   }
   function body(geo:T.BufferGeometry,mat:T.Matrix4,name:string){
      const m=new T.Mesh(geo,wood)
      m.name=name
      m.matrixAutoUpdate=false
      m.matrix.copy(mat)
      solids.add(m)
   }
   for(let k=0;k<3;k++){
      const {wood:stem,canopy}=specimen(49018+k*801,.967+.11*k)
      const list:Instance[]=[]
      for(let j=k;j<trees.length;j+=3){
         const [x,n,h,bloom=1,y=relief(x,n),spread=1.12]=trees[j]
         const mat=locate(x,n,y-.08,h,h*spread)
         list.push({mat,ink:new T.Color(bloom,r(.166,.85),r(.1,.84))})
         if(Math.abs(x)<54)body(stem,mat,'Orchard trunk')
      }
      stand('Forked stems',stem,wood,list)
      stand('Sprays of blossom',canopy,leaf.colour,list).customDepthMaterial=leaf.cutout
   }
   for(let k=0;k<2;k++){
      const berries=giant(172+k),list:Instance[]=[]
      for(let j=k;j<harvest.length;j+=2){
         const [x,n,s,y=relief(x,n)]=harvest[j],mat=locate(x,n,y,s)
         list.push({mat})
         if(Math.abs(x)<48)body(berries,mat,'Giant strawberry')
      }
      stand('Hot spring strawberries',berries,plants,list)
   }
   const sides:Instance[][]=[[],[],[]]
   const sow=(x:number,n:number,s:number,fruit=true)=>{
      const y=relief(x,n)
      if(indoors(x,n,y)||y<lava(x,n)+.45||trodden(x,n)<.27||Math.hypot(x+1.72,n-.4)<1.46)return
      if(Math.abs(y-relief(x+.48,n+.37))>.34)return
      sides[fruit?r()>.5?0:1:2].push({mat:locate(x,n,y,s)})
   }
   for(const [x,n,s] of harvest)for(let i=0;i<6;i++){
      const d=s*r(.93,2.3)
      sow(x+Math.cos(i*2.39)*d,n+Math.sin(i*2.39)*d,r(.75,1.5),i%3!==1)
   }
   // Tufts and tiny white flowers pool together along both banks,
   // interrupted by the start of the scree around the first lava run.
   root.add(verge.patch('Fire meadow',447,relief,(plant,r)=>{
      for(let i=0;i<4600;i++){
         const x=r(-11.5,15.4),n=r(-10,15),gap=trodden(x,n)
         if(gap<.04||relief(x,n)<lava(x,n)+.3)continue
         const field=noise(.29*x,.29*n)
         if(r()>field*.83+(gap<1?.49:.15))continue
         const kind=r()<.113?4:r()<.064?9:Math.floor(r()*4)
         plant(x,n,r(.8,1.24),kind)
         if(r()<.035&&gap>.5&&field>.55)sow(x,n,r(.64,1.14),r()>.62)
      }
   }))
   for(let i=0;i<sides.length;i++){
      const m=stand('Wild fruit',bush(2409+i,i!==2),plants,sides[i],36)
      m.userData.noShade=true
   }
   return root
}
