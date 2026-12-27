import {Color,Group} from 'three'
import {at,noise,rng,smooth,V} from '../math'
import {Draft} from '../art/mesh'
import {soilOf} from '../render/soil'
import type {Fields} from '../render/field'
import {Grove} from '../environment/trees'
import {GardenRock} from '../environment/rocks'
import {Verge} from '../environment/verge'
import {trestles} from '../environment/trestles'
import type {Waterfall} from '../environment/waterfall'
import type {Coast} from './coast'

function terrain(u:Fields,floor:Coast){
   const tiles=new Group(),{banks}=floor.plan
   const xmin=Math.floor(Math.min(...banks.map(([x,,a])=>x-a*1.48)))
   const xmax=Math.ceil(Math.max(...banks.map(([x,,a])=>x+a*1.48)))
   const nmin=Math.floor(Math.min(...banks.map(([,n,,b])=>n-b*1.48)))
   const nmax=Math.ceil(Math.max(...banks.map(([,n,,b])=>n+b*1.48)))
   const b=new Draft(),white=new Color(0xffffff),p=new V()
   const nx=(xmax-xmin)*5,ny=(nmax-nmin)*5
   for(let i=0;i<=ny;i++)for(let j=0;j<=nx;j++){
      const x=xmin+j/5,n=nmin+i/5
      const y=floor.height(x,n)
      b.point(p.set(x,y,-n),white,floor.trail(x,n),0,1,.217+.61*noise(x*.24,n*.17))
   }
   b.join(0,nx,ny)
   const m=b.mesh(soilOf(u),'Coastal meadow and footpath')
   m.geometry.computeBoundingBox()
   tiles.add(m)
   return tiles
}

// The ledge follows the actual width, bearing and height of the sheet.
// A stepped, shaded back wall keeps daylight out of the falling water.
function limestone(stones:GardenRock,fall:Waterfall){
   const {rock,r}=stones,{sill:[x,y,z],width}=fall.plan
   const cos=Math.cos(fall.yaw),sin=Math.sin(fall.yaw)
   const point=(a:number,b:number,h:number)=>new V(x+cos*a+sin*b,h,z+cos*b-sin*a)
   const block=(a:number,b:number,h:number,w:number,d:number,colour:number)=>{
      const p=point(a,b,(h-2)*.5)
      rock.add(p.x,p.y,p.z,w,(h+2)*.5,d,{color:colour,yaw:fall.yaw,cut:.51,shape:.38,tilt:.03,moss:r(.4,.83),size:16})
   }
   block(0,-width*.95,y-.22,width*.9,width*.91,0x797279)
   block(0,-width*.21,y-.11,width*.6,width*.25,0x827979)
   for(const side of [-1,1]){
      for(let i=0;i<6;i++){
         const w=width*r(.24,.44),d=width*r(.31,.73)
         const a=side*(width*(.83+.263*i))
         const b=-i*.58+r(-1,1)
         const h=y*(.93+.3*Math.sin(i*.7)+r(-.12,.17))
         block(a,b-d*.62,h,w,d,0x96867e)
         block(a,b+.11,h*r(.46,.77),w*.93,d*.72,0x8f7a6f)
      }
      for(let i=0;i<6;i++){
         const p=point(side*width*r(.7,1.7),r(1.8,4.4),.21)
         rock.add(p.x,p.y,p.z,r(.4,1.37),r(.65,1.46),r(.49,1.6),{moss:.8})
      }
   }
   for(let i=0;i<22;i++){
      const p=point((i%2?1:-1)*width*r(.58,1.12),r(-.37,.29),y-r(.18,1.3))
      stones.spill(p,sin,cos,r(.93,3.74))
   }
}

export function landscape(u:Fields,floor:Coast,fall?:Waterfall){
   const {plan,height}=floor,{seed}=plan
   const land=terrain(u,floor),garden=new Group(),rockery=new GardenRock(seed)
   const grove=new Grove(u,{seed,variants:4,spreading:.76})
   const rand=rng(seed)
   for(const [x,n,h,flower] of plan.trees){
      const y=height(x,n)
      if(y>.05)floor.posts.push(grove.plant(rand,x,y,-n,h,flower))
   }
   grove.draw(garden)
   const verge=new Verge(u,{seed:seed+12,colours:plan.flowers})
   const density=(x:number,n:number)=>{
      const start=smooth(-.04,.43,floor.trail(x,n)+.21*(noise(x*.8,n*.79)-.5))
      const flux=noise(x*.51+3,n*.28)
      return start*(.37+flux*.98)
   }
   for(const [i,[x,n,rx,rn]] of plan.banks.entries()){
      const count=Math.ceil(Math.PI*rx*rn*10)
      garden.add(verge.drift('Buttercups on the bank '+i,seed+42*i,height,{x,n,rx,rn,count,density,flowers:.14}))
   }
   for(const [x,n,y,w,h,d] of plan.rocks){
      rockery.rock.add(x,y,-n,w,h,d,{color:0x908283,moss:rand(.4,.91),size:13})
      for(let i=0;i<16;i++){
         const a=rand(0,Math.PI*2)
         const dx=x+w*Math.sin(a),dn=n+d*Math.cos(a),base=height(dx,dn)
         if(base>.16)rockery.verge(at(dx,dn,base),rand(.23,.41),i%2===0)
      }
   }
   if(fall)limestone(rockery,fall)
   const stone=rockery.draw(u)
   floor.rock.add(stone)
   garden.add(stone,trestles(u,floor.spans,{seed}))
   return {land,garden}
}
