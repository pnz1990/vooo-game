import * as T from 'three'
import {Draft} from '../../src/art/mesh'
import {Rocks,stone} from '../../src/art/rock'
import {loft} from '../../src/art/loft'
import {ring,sweep} from '../../src/art/sweep'
import {celPaint} from '../../src/cast/paint'
import {answer,bunch,crystalOf,hues,type Hue} from '../../src/environment/crystals'
import {barleyOf,cushion,flossOf,flossTree} from '../../src/environment/floss'
import {stand,type Instance} from '../../src/environment/instances'
import {Verge} from '../../src/environment/verge'
import {V,TAU,mix,noise,rng,smooth,up} from '../../src/math'
import type {Fields} from '../../src/render/field'
import {floorOf} from '../render/paints'
import {lidAt} from './lid'
import {bale,clear,coil,ground,half,inlet,lanes,meadow,nod,outlet,outside,relief,roll,shore,start,stage,tables} from './land'

/** How deep in the shade of the walls a point lies: 0 in the light that falls through the sky, 1 in a corner. */
export const shadeAt=(x:number,n:number)=>smooth(-26,-2,outside(x,n))*.72+.28*noise(x*.09+4,n*.09)
/** Trees of floss: x, n, which kind, how big. */
export const trees:readonly (readonly [x:number,n:number,kind:number,size:number])[]=[
   [-9.5,-31,0,1.05],[7.6,-34.4,1,.95],[13.6,-29.4,0,.8],[-20.6,-29.9,2,1],[-26.8,-14.6,1,.95],[-33.6,-4,0,1.1],[-24.8,2.4,3,.9],[-33.4,15.4,2,1.05],[-20,24,0,.9],[-24,33.6,1,1.05],[-10.8,33.8,2,.85],[12.4,33,0,.95],
   [22.8,33.4,3,.9],[29,19.4,0,1.1],[37.6,8.4,1,1],[29.8,-2.6,2,.85],[36,-3.4,0,.95],[47.4,-7.8,3,1.05],[58.4,-9.8,0,.9],[64.6,-9.6,1,.9],[71.6,23.4,0,1.05],[50,37.8,2,1],[60.4,41.4,0,1.1],[72.6,37.4,3,1],[73.4,18.4,2,.8],
   [-43.8,34.2,3,.9],[-46.6,38.8,0,1.05],[-72,27.6,1,.95],[-67.4,-40.4,0,.95],[-44,-42,2,.95],[-59,-43.4,3,1.05],[27.4,-41.4,1,1.0],[70,-27.8,0,.95],[74.4,-18.6,2,.9]
]
/** Where the roof and the ground have grown together: x, n, how wide. */
export const pillars:readonly (readonly [x:number,n:number,r:number])[]=[[-21.4,-17,1.7],[-31,15.6,1.6],[30.4,20.6,1.7],[-13.4,35.4,1.5],[14.6,34.6,1.6],[-60.4,-44.6,1.9],[73.4,-28.8,1.7],[73.6,17.2,1.8],[45,33.4,1.7],[-45.6,40.6,1.7],[14.8,-33.4,1.4]]
export interface Flora{/** Crystals on the ground, big enough to stop somebody. */firm:{x:number;n:number;s:number}[];wood:T.Group;crowns:T.Group;low:T.Group;grass:T.Group;rocks:T.Group;crystals:T.Group;
   /** The larger crystals, for they light up what is near them. */
   lights:{x:number;y:number;n:number;size:number;hue:Hue}[];to:ReturnType<typeof answer>}
export function flora(u:Fields):Flora{
   const wood=new T.Group(),crowns=new T.Group(),low=new T.Group(),grass=new T.Group(),rocks=new T.Group(),crystals=new T.Group(),r=rng(60606),q=new T.Object3D(),to=answer()
   wood.name='Sticks';crowns.name='Floss';low.name='Undergrowth';grass.name='Grass';rocks.name='Rocks';crystals.name='Crystals'
   const put=(x:number,y:number,n:number,s:number,turn:number):Instance=>{q.position.set(x,y,-n);q.rotation.set(0,turn,0);q.scale.setScalar(s);q.updateMatrix();return {mat:q.matrix.clone()}}
   const floss=flossOf(u),barley=barleyOf(u)
   // ---- trees of floss
   const kinds=[flossTree(1,{ink:'rose'}),flossTree(2,{ink:'lilac',bark:0x9a78cf,tall:6}),flossTree(3,{ink:'mint',bark:0x5fae9e,tall:4.6}),flossTree(4,{ink:'cream',bark:0xe0945a,tall:5.6})]
   kinds.forEach((k,i)=>{
      const list=trees.filter(o=>o[2]===i).map(([x,n,,s],j)=>put(x,ground(x,n)-.06,n,s,j*2.1+i))
      const w=stand(wood,'Sticks '+i,k.wood,barley,list,120,false),c=stand(crowns,'Floss '+i,k.crown,floss,list,150,false);w.userData.noClip=true;void c
   })
   // ---- cushions of it on the ground, and where the walls begin
   const soft=[cushion(1,'rose'),cushion(2,'rose'),cushion(3,'lilac'),cushion(4,'mint')],beds:Instance[][]=soft.map(()=>[])
   for(let i=0;i<9000;i++){
      const x=r(-half.x,half.x),n=r(-half.n,half.n),y=ground(x,n);if(y<.5)continue
      const c=clear(x,n),edge=smooth(-7,-1,outside(x,n)),patch=noise(x*.12+40,n*.12)
      if(c<.7||relief.normal(x,n).y<.62||r()>(.012+.10*smooth(.52,.72,patch)+.16*edge))continue
      beds[Math.floor(noise(x*.07,n*.07+9)*3.99)].push(put(x,y-.12,n,r(.5,1.5),r(0,TAU)))
   }
   soft.forEach((g,i)=>{stand(low,'Cushions '+i,g,floss,beds[i],90,false)})
   // ---- buds on thin stalks, that light up when it gets dark
   const stalk=(seed:number)=>{const w=rng(seed),a=new Draft(),b=new Draft();for(let i=0;i<4;i++){const x=w(-.3,.3),z=w(-.3,.3),h=w(.7,1.5),l=w(-.22,.22),m=w(-.2,.2),top=new V(x+l,h,z+m);sweep(a,[ring(new V(x,-.05,z),.016),ring(new V(x+l*.3,h*.55,z+m*.3),.012),ring(top,.009)],new T.Color(0x6b4a86),{sides:6,divisions:8});loft(b,[[-.10,0,0],[-.06,.055,.055],[.02,.082,.082],[.09,.05,.05],[.13,.004,.004]],i%2?0xffd9a0:0xffb9c8,{origin:top,segments:14,steps:3})}return {a:a.geometry(),b:b.geometry()}}
   const buds=[3,8,13].map(stalk),stems=celPaint(u),glow=celPaint(u,'float l_=mix(1.35,.42,day)*(.86+.14*sin(t*1.3+P.x*.9+P.z));base*=.8;add=C*l_;'),patches:Instance[][]=buds.map(()=>[])
   for(let i=0;i<2600;i++){const x=r(-half.x,half.x),n=r(-half.n,half.n),y=ground(x,n);if(y<.4||clear(x,n)<.4||outside(x,n)>-2||relief.normal(x,n).y<.8||noise(x*.17+3,n*.17)<.60||r()>.30)continue;patches[i%3].push(put(x,y,n,r(.7,1.25),r(0,TAU)))}
   buds.forEach((k,i)=>{const a=stand(low,'Stalks '+i,k.a,stems,patches[i],60,false),b=stand(low,'Buds '+i,k.b,glow,patches[i],110,false);a.userData.noShade=b.userData.noShade=true})
   // ---- crystals, out of the walls, round the tables, and along the water
   const names=Object.keys(hues) as Hue[],shapes=names.flatMap((h,i)=>[0,1].map(k=>{const d=new Draft(),w=rng(70+i*5+k);bunch(d,w,new V(),up,1,k?[h,names[(i+1)%5]]:h,k?9:6);return d.geometry()})),lists:Instance[][]=shapes.map(()=>[])
   const lights:Flora['lights']=[],firm:Flora['firm']=[]
   const grow=(x:number,n:number,s:number,hue:number,lean=.5)=>{
      const y=ground(x,n),nor=relief.normal(x,n,.6),dir=nor.clone().lerp(up,nor.y<.5?.25:lean).normalize()
      q.position.set(x,y-.08*s,-n).addScaledVector(nor,-.10*s);q.quaternion.setFromUnitVectors(up,dir);q.rotateY(r(0,TAU));q.scale.setScalar(s);q.updateMatrix();lists[(hue%5)*2+Number(r()<.45)].push({mat:q.matrix.clone()});if(s>.55&&nor.y>.6)firm.push({x,n,s});if(s>1.25)lights.push({x:x+nor.x*s*.9,y:y+Math.max(.3,dir.y)*s*.6,n:n-nor.z*s*.9,size:s,hue:names[hue%5]})
   }
   for(let i=0;i<5200;i++){
      const x=r(-half.x-6,half.x+6),n=r(-half.n-6,half.n+6),e=outside(x,n),y=ground(x,n);if(y<.3||y>25)continue
      const wall=relief.normal(x,n).y<.55,c=clear(x,n),patch=noise(x*.10+80,n*.10+3),hue=Math.floor(noise(x*.045+5,n*.045+60)*6.99)
      if(c<.9||Math.hypot(x,n+46)<6)continue
      if(wall&&e>-4){if(r()<.10*smooth(.44,.62,patch)&&lights.every(o=>Math.hypot(o.x-x,o.n-n,o.y-y)>o.size*2.4))grow(x,n,r(1.7,4.4),hue)}
      else if(e>-6?r()<.13*patch:r()<.030*smooth(.5,.7,patch))grow(x,n,r(.4,1.35),hue)
   }
   for(const [x,n,rad] of tables)for(let i=0;i<3;i++){const a=r(0,TAU);grow(x+Math.cos(a)*(rad+.7),n+Math.sin(a)*(rad+.7),r(.6,1.5),Math.floor(r()*5))}
   // Great ones, where one looks: either side of the first view, by the fall, on the way to the Coil, in the corners.
   for(const [x,n,s,h] of [[-6.4,-48.4,2.6,1],[6.6,-48.2,3.1,0],[-3.6,40.6,3.2,1],[12.6,40.6,3.0,0],[-13.6,41.0,2.2,4],[22.6,40.4,2.4,3],[-76,42,4.2,1],[76,42,4.4,0],[75,-42,4.6,4],[-76,-44,4,2],[-41,-36.6,1.9,3],[21,-28.6,2.2,4],[-30.4,24,2.0,2],[40.6,31.8,2.1,1],[62.6,15.6,1.8,3],[76.4,-6,3.4,1],[-77,8,3.4,4],[-77,-22,3,1],[0,-36,1.8,2],[-46.6,-22,1.8,1]] as const)grow(x,n,s,h,.75)
   const prism=crystalOf(u,to);shapes.forEach((g,i)=>{const m=stand(crystals,'Crystals '+i,g,prism,lists[i],140,false);m.userData.plainShade=true})
   // ---- grass
   const verge=new Verge(u,{seed:661,thinFrom:15,unmirrored:true,grassDistance:40,flowerDistance:46,colours:[0xfff4e0,0xffc9a0,0xff9fc0,0xb8a6ff,0x9fe0e8],minHeight:.34,minNormalY:.62,blades:[0x7a5672,0xf4c6d6]})
   const mint=new Verge(u,{seed:662,thinFrom:15,unmirrored:true,grassDistance:40,flowerDistance:46,colours:[0xfff4e0,0xffc9a0,0xff9fc0,0xb8a6ff,0x9fe0e8],minHeight:.34,minNormalY:.62,blades:[0x3d6f66,0xc6efd0]})
   for(let j=0;j<4;j++)for(let i=0;i<6;i++){
      const x0=mix(-half.x,half.x,i/6),n0=mix(-half.n,half.n,j/4),wide=half.x/3,deep=half.n/2,green=(i*5+j*3)%4!==1
      grass.add((green?mint:verge).patch(`Meadow ${i}/${j}`,900+i+6*j,ground,(plant,d)=>{
         for(let k=0;k<4300;k++){
            const x=x0+d()*wide,n=n0+d()*deep,c=lanes.at(x,n).distance;if(c<-.3||outside(x,n)>1||shore(x,n)<.2)continue
            const patch=noise(x*.21,n*.21),fine=noise(x*.62+3,n*.62)
            if(d()>(.30+.75*patch)*smooth(-.45,.5,c)*(.45+.9*fine))continue
            const size=d(.72,1.35)*mix(.62,1,smooth(-.3,1.2,c));plant(x,n,size,d()<.04?9:undefined)
            if(noise(x*.33+7,n*.33)>.60&&d()<.30)plant(x,n,size*1.1,4+Math.floor(noise(x*.12+31,n*.12)*4.99))
         }
      }))
   }
   // ---- pillars: what has dripped down and grown up until it met
   const stone_=new Draft(),white=new T.Color(1,1,1)
   for(const [x,n,rad] of pillars){
      const y0=ground(x,n)-.8,y1=lidAt(x,n)+1,first=stone_.count,rows=46,sides=64,lean=r(-.9,.9),side=r(-.9,.9),turn=r(0,TAU),s0=r(0,50)
      for(let j=0;j<=rows;j++)for(let i=0;i<=sides;i++){
         const f=j/rows,a=i%sides/sides*TAU,ca=Math.cos(a+turn),sa=Math.sin(a+turn),wide=rad*(.74+1.15*Math.pow(1-f,5)+1.7*Math.pow(f,4)+.16*Math.sin(f*9+s0))
         const fold=noise(ca*2.6+s0,sa*2.6+f*1.3)-.5,rib=noise(ca*6+s0,sa*6+f*2.6+9)-.5,shelf_=.10*Math.abs(((f*7+.5*fold)%1+1)%1-.5),R=wide*(1.18+.95*fold+.10*rib+.6*shelf_)
         stone_.point(new V(x+ca*R+lean*Math.sin(f*Math.PI),mix(y0,y1,f),-n+sa*R+side*Math.sin(f*Math.PI)),white,9,.55,1,0,.5)
      }
      stone_.join(first,sides,rows,true)
   }
   const columns=stone_.mesh(floorOf(u),'Pillars');rocks.add(columns)
   // ---- boulders at the foot of the walls, on the shores, and round the tables
   const stones=new Rocks(6060),tones=[0x8c7078,0x9c8080,0x7d6a82]
   for(let i=0;i<2600;i++){
      const x=r(-half.x,half.x),n=r(-half.n,half.n),e=outside(x,n),s=shore(x,n),wet=Math.min(Math.abs(s),Math.abs(inlet.near(x,n).distance-3),Math.abs(outlet.near(x,n).distance-3)),y=ground(x,n)
      if(Math.hypot(x-stage.x,n-stage.n)<stage.r+2||clear(x,n)<.9)continue
      const wall=e>-4.5;if(!(wall?r()<.36:wet<1.4&&r()<.30))continue
      if(wall&&relief.normal(x,n).y<.62)continue
      const size=wall?r(.5,1.9):r(.24,.9);stones.boulder(x,Math.max(-.4,y)+size*.14,-n,size*r(.8,1.4),size*r(.55,1.05),size*r(.8,1.3),{moss:r(.10,.40),color:tones[i%3],size:size>1.2?30:size>.7?22:size>.4?16:12})
   }
   rocks.add(stones.mesh(stone(u),'Boulders'))
   void bale;void coil;void meadow;void nod;void roll;void start
   return {wood,crowns,low,grass,rocks,crystals,lights,firm,to}
}
