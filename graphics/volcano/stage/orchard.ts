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
import {aeries} from './aerie'
import {spans} from './gardens'
import {indoors,lava,relief,trodden} from './mountain'

type Tree=[x:number,n:number,h:number,flower?:number,y?:number,spread?:number]
type Harvest=[x:number,n:number,s:number,y?:number]
type Instance={mat:T.Matrix4;ink?:T.Color}
const ink=new T.Color(0x475728),lime=new T.Color(0x9fae31)

// Fruit fed by a hot spring grows as tall as its pickers. The full serrated
// leaflets make a dark bed under it. The high heart-shaped leaves turn
// their brighter side toward the sky, with a web of yellow-green ribs.
function giant(seed:number,far=false){
   const b=new Draft(),r=rng(seed)
   const up=new V(r(-.12,.12),1,r(-.11,.11)).normalize(),origin=new V(0,.86,0)
   fieldBerry(b,origin,up,seed,far)
   for(let i=0;i<17;i++){
      const a=i*2.39996+r(-.17,.17),large=i>=12
      const out=new V(Math.sin(a),0,Math.cos(a)),across=new V(out.z,0,-out.x)
      const length=large?r(.7,1.21):r(.69,.99)
      const base=large?origin.clone().addScaledVector(up,.94):out.clone().multiplyScalar(.23).setY(-.1)
      const neck=base.clone().addScaledVector(out,large?.12:r(.43,.76)).setY(large?1.9:r(.18,.47))
      const head=neck.clone().addScaledVector(out,length).setY(neck.y+(large?r(.07,.4):r(-.29,.081)))
      const hue=large?lime.clone().lerp(ink,r(.09,.49)):ink.clone().multiplyScalar(.83)
      sweep(b,[ring(base,.037),ring(neck,.02)],ink,{sides:far?3:5})
      blade(b,neck,head,new V(0,length*.34,0),across.multiplyScalar(.26*length),
         ink,hue.clone().lerp(lime,r(.12,.68)),{rows:far?4:10,cols:far?2:4,weight:-1,crease:-.279,curl:.176})
   }
   return b.geometry()
}

// Draw each species in a handful of batches. The game still collides
// with the actual taper and forks of the trunks, never the crowns.
export function orchard(u:Fields,solids:Solids,onPad:(x:number,n:number)=>boolean){
   const wood=material(u,timber),leaf=leaves(u),plants=cropPaint(u),verge=new Verge(u)
   const root=new T.Group(),pose=new T.Object3D(),r=rng(9014)
   root.name='The hot spring orchards'
   const trees:Tree[]=[
      [-7.5,2.7,7.6],[-11.2,4.9,4.8,0],[-10.9,10.6,5.4],[11.4,1.4,5.9,0],[14.5,7.3,8],
      [17.2,9.2,5.1,0],[8.9,10.8,4.6],[-21.6,3,12,0],[-24.3,9.2,7.5],[-16.6,7,9],
      [-32,17.6,5.7],[-2.9,32,3.6],[-11.3,32,5.3,0],[-24.6,42.5,5.9,1,16.8],
      [-27.8,40,4.5,0,15.8],[15.9,31.4,5.8,0],[23.5,36.4,7.4],[28.4,39.8,5.9,0],
      [29.2,36.1,3.6],[36.1,31,11],[38.3,37.6,6,0],[33,29.4,5.9,0],
      [3.6,-12.3,4.4,0],[7.3,-8.6,5.1],[12.8,-12.5,7.7,0],[-12.61,-10.8,6.92],
      [-53.7,-90.8,4.7,1],[-61.75,-73.2,8.52,1],[-67.1,-76.6,6.74,0],[-60.8,-65.9,4.2,1],
      [-52.49,-86.9,3.4,1],[-15,-60.1,6.54,1],[-12.41,-66.7,4.42,0],[-14.9,-73.6,4.47,1],
      [-11.65,-70.4,3.3,1],[-7.17,-52.6,5.7,0],[-4.3,-58,5.9,1],[-34.8,-58.4,3.24,1],
      [-65.83,-41.7,5.93,1],[-78.72,-38.2,5.2,1],[-73.26,-48.7,3.26,1],
      [-7.23,-28.1,4.3,1],[-10.32,-22.17,4.06,1],[-4.3,-19.65,4.58,0],[6.1,-29.1,8,1],
      [7.22,-33.4,7.96,0],[-4.56,-15.57,3.82,0],[-55.9,-24.8,3.82,1],[-78,-15,8.8,1],
      [-33,-107.7,4.83,1],[-48,-108.7,6.4,1],[-46.38,-108.99,4.43,1]
   ]
   const harvest:Harvest[]=[
      [-4.7,1,1.23],[-4.9,2.3,.74],[9.9,4.7,1.51],[9.1,3.2,.76],[-.91,9.8,.89],[-14.8,11.6,1.73],
      [15.6,12.4,1.29],[21.7,10.1,2.14],[-6.3,31.5,1.06],[8.9,32.1,.91],[-21.8,39,1.66,16.75],
      [26.2,34.2,1.06],[32.6,36.5,1.8],[33.7,38.4,.86],[-16.6,-5,1.74],
      [-58.37,-68.26,1.12],[-49.76,-92.96,.56],[-26.7,-70.32,1.44],[-24.6,-71.28,.93],
      [-8.78,-50.41,1.54],[-35.85,-80.1,.56],[-37.22,-80.1,.71],[-18.41,-76.33,1.18],
      [-14.1,-70.71,.68],[-40.65,-56.02,.852],[-39.29,-56.47,.664],[-64.5,-50.44,1.14],
      [-54.9,-50.93,.532],[-78.5,-41.9,1.52],[-11.27,-23.42,1.15],[-4.71,-24.18,.96],
      [7.11,-20.1,2],[-33.28,-105.5,1.29],[-45.6,-103.22,.784]
   ]
   const gardenCount=harvest.length
   for(const {x,n,y,r} of aeries){
      trees.push([x-.42*r,n+.1*r,.48*r,1,y],[x-.57*r,n-.21*r,.31*r,0,y],[x+.7*r,n,.28*r,0,y])
      harvest.push([x+.18*r,n,.219*r,y],[x+.43*r,n-.3*r,.169*r,y],[x-.29*r,n-.26*r,.116*r,y])
   }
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
         if(y<2.36)continue
         const mat=locate(x,n,y-.08,h,h*spread)
         list.push({mat,ink:new T.Color(bloom,r(.166,.85),r(.1,.84))})
         if(Math.abs(x)<78&&y<26)body(stem,mat,'Orchard trunk')
      }
      stand('Forked stems',stem,wood,list)
      stand('Sprays of blossom',canopy,leaf.colour,list).customDepthMaterial=leaf.cutout
   }
   for(let k=0;k<2;k++){
      const berries=giant(172+k),list:Instance[]=[]
      for(let j=k;j<harvest.length;j+=2){
         const [x,n,s,y=relief(x,n)]=harvest[j],mat=locate(x,n,y,s)
         if(y<2.36)continue
         list.push({mat})
         if(j<gardenCount&&y>3&&x> -80)body(berries,mat,'Giant strawberry')
      }
      const fruit=stand('Hot spring strawberries',berries,plants,list)
      fruit.userData.distant=giant(172+k,true)
      fruit.userData.relativeRadius=.118
   }
   const sides:Instance[][]=[[],[],[]]
   const sow=(x:number,n:number,s:number,fruit=true)=>{
      const y=relief(x,n)
      if(n< -99&&x> -42&&x< -37.93&&n> -104)return
      if(indoors(x,n,y)||y<lava(x,n)+.45||trodden(x,n)<.27||Math.hypot(x+1.72,n-.4)<1.46)return
      if(Math.abs(y-relief(x+.48,n+.37))>.34)return
      if(spans.some(o=>o.road.near(x,n).distance<2.24))return
      const plot=sides[fruit?r()>.5?0:1:2],mat=locate(x,n,y,s)
      // Nothing grows through a vent or a ferry stop.
      if(!onPad(x,n))plot.push({mat})
   }
   for(const [x,n,s] of harvest.slice(0,gardenCount))for(let i=0;i<6;i++){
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
   root.add(verge.patch('The gardens',29210,relief,(plant,r)=>{
      for(const [px,pn,a,d] of [[-40.4,-105,9.8,5.7],[-19.8,-69.4,10.3,10.7],[-36.3,-53.7,6.97,6.6],
         [-67.83,-45.72,8.5,7.5],[-53.86,-49,3.8,3.6],[-7.3,-21,7.5,10.7],[-4,-13,5.6,5.4]]){
         for(let i=0;i<a*d*38;i++){
            const x=px+r(-a,a),n=pn+r(-d,d),gap=trodden(x,n)
            if(n< -99&&x> -41.42&&x< -38.07&&n> -104)continue
            if(gap<.06||relief(x,n)<6.4||spans.some(o=>o.road.near(x,n).distance<1.99))continue
            const field=noise(.39*x,.36*n),beds=noise(.63*x,.61*n)
            if(r()>field*.61+(gap<1.8?.55:.2))continue
            const type=beds>.55&&r()<.39?4:r()<.12?9:Math.floor(r()*4)
            const close=n< -99&&x< -42
            if(onPad(x,n))continue
            plant(x,n,r(.96,1.42)*(close?1.34:1),type)
            if(r()<.021&&gap>.576&&field>.44)sow(x,n,r(.65,1.3),r()>.65)
         }
      }
      for(const [x,n,s] of [[-44.16,-104.38,1.42],[-44.56,-104.75,1.54],[-44.61,-104.05,1.24],
         [-43.33,-103.11,1.26],[-43.87,-105.81,1.43],[-42.76,-102.16,.74],[-45.27,-106.46,1.21]])sow(x,n,s)
   }))
   for(let i=0;i<sides.length;i++){
      const m=stand('Wild fruit',bush(2409+i,i!==2),plants,sides[i],36)
      m.userData.noShade=true
   }
   return root
}
