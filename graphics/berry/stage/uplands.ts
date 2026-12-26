import * as T from 'three'
import {V,smooth,noise,TAU,rng} from '../../src/math'
import {Draft} from '../../src/art/mesh'
import {loft,type Lathe} from '../../src/art/loft'
import {meadowMaterial} from '../../src/art/meadow'
import {ground} from '../../src/world/land'
import type {Fields} from '../../src/render/field'
import {GardenRock} from '../../src/environment/rocks'
import {divide,dell,cut1,cleft,windGap,trackBreadth,windPaint} from './highlands'
import {Flags} from '../../src/environment/flags'
import type {Verge} from '../../src/environment/verge'

const land=(x:number,n:number)=>ground(x,-n)
const p=(s:number,d:number)=>{
   const v=divide.at(s,d)
   return v.setY(ground(v.x,v.z))
}

// Tall exposed ribs of stone on the leeward side, short sun-warmed
// outcrops on the near edge. Keep the whole width of the launch clear.
function fractures(g:GardenRock){
   const {rock,r}=g
   const colours=[0x636675,0x797380,0x898285,0x92847b,0x7d7175,0x706b76]
   const tint=()=>colours[Math.floor(r()*colours.length)]
   for(const [start,end] of [cut1,cleft]){
      for(const side of [-1,1]){
         const lip=side===1?start:end
         for(let d=-4.525;d<=4.7;d+=r(.517,.872)){
            const inner=p(lip-.481*side,d)
            const outer=divide.at(lip-.177*side,d)
            const dir=outer.clone().sub(inner).setY(0).normalize()
            const w=r(.397,.647),foot=inner.y
            if(foot<19)continue
            const h=r(1.82,3.47)
            const top=foot-r(.24,.53)-.263*smooth(2,4,Math.abs(d))
            rock.add(outer.x,top-h,outer.z,w,h,w*.948,
               {color:tint(),moss:r(.73,.956),shape:r(.42,.61),size:12,tilt:.029,cut:r(.667,.953)})
            for(let k=0;k<6;k++){
               const tuft=outer.clone().addScaledVector(dir,w*r(.77,.98))
               const offset=r(-.27,.27)
               tuft.z+=dir.x*offset;tuft.x-=dir.z*offset
               tuft.y=top-r(.13,.52)
               if(k%2===0)g.spill(tuft,dir.x,dir.z,r(.73,2.653))
               g.verge(tuft,r(.134,.326),true)
            }
         }
      }
   }
   for(let s=3.557;s<69.63;s+=r(.414,1.257)){
      if(windGap(s))continue
      const side=r()<.5?-1:1
      const v=p(s,side*r(2.573,4.112)),n=-v.z
      if(v.y<19.5||windPaint(v.x,n,8)<1.026||Math.hypot(v.x-31.362,n-142.871)<1.8)continue
      const w=r(.397,.983)
      const h=w*r(.623,1.483)
      rock.add(v.x,v.y-.479*h,v.z,w,h,w*1.141,{color:tint(),moss:r(.46,.9),size:12,cut:.79})
      for(let k=0;k<4;k++){
         const a=r(0,TAU),x=v.x+1.129*w*Math.cos(a),z=v.z+1.129*w*Math.sin(a)
         const y=ground(x,z)
         if(windPaint(x,-z,8)<.34||Math.abs(v.y-y)>1.09)continue
         const b=r(.08,.374)
         rock.add(x,y-.23*b,z,b,.67*b,1.12*b,{color:tint(),size:7,moss:.57})
      }
   }
   // Curtain wall behind the gate. Rutting and moss follow the two
   // mountain shoulders rather than stretching the soil over vertical rock.
   for(const side of [-1,1]){
      for(let k=0;k<18;k++){
         const d=3.385+r()**1.38*2.084
         const x=-8.68+side*d,z=-136.54+r(-.562,.922),w=r(.532,.971)
         const top=28.763-.856*(d-2.81)+r(-1.58,1.38)
         const h=(top-20)*.523
         rock.add(x,top-h,z,w,h,w*1.581,{color:tint(),moss:r(.749,1.126),tilt:.051,size:12,cut:.71})
         if(k%2===0){
            const a=new V(x,top-.47,z-w*1.36)
            g.spill(a,.026,-1,r(1.17,2.26))
            g.verge(a,.231)
         }
      }
   }
   // Laid stones along the hollow. Follow the ramp elevation rather
   // than exposing a sheer face at the low seal.
   for(let s=1.583;s<14.58;s+=r(.441,.642)){
      for(const side of [-1,1]){
         const shoulder=dell.at(s,r(1.67,2.01)*side)
         const {x,z,y}=shoulder
         if(windPaint(x,-z,8)<.316)continue
         const h=r(.391,.913),w=r(.43,.738)
         rock.add(x,y-.17,z,w,h,w*1.13,{color:tint(),moss:r(.51,.94),size:10,cut:.722})
         if(r()<.33)g.spill(shoulder.add(new V(0,.189,-.314)),0,-1,.9)
      }
   }
}

// A bell bends down on its own stem: round shoulders, a waist, and a lip with six points.
const bell:Lathe[]=[[-.150,.070,.070,.064],[-.138,.057,.057,.062],[-.112,.047,.047,.058],[-.078,.044,.044,.050],[-.044,.041,.041,.037],[-.018,.031,.031,.018],[-.003,.014,.014,.004],[0,0,0]]
function bluebells(u:Fields){
   const stalk=new T.Color(0x7a9847),pale=new T.Color(0xd8f6ff)
   const clump=(r:ReturnType<typeof rng>,near:boolean)=>{
      const b=new Draft()
      for(let j=0;j<4;j++){
         const dx=r(-.16,.16),dz=r(-.156,.156),h=r(.271,.456),neck=new V(dx,h,dz),stem=b.count
         for(let k=0;k<=4;k++){
            const f=k/4
            for(const i of [-1,1])b.point(new V(dx*f*i*.065+dx*f*f+i*.005,h*f-.019,dz*f),stalk,i,f,1,h*f*f)
         }
         b.join(stem,1,4)
         loft(b,near?bell:bell.filter((_,i)=>i%2<1||i===7),r()<.6?0x7588f6:0xaba2ff,{origin:neck,segments:near?12:6,steps:1,from:12,
            deform:(p,a,y)=>{p.y-=.017*Math.cos(6*a)*smooth(-.116,-.150,y)},
            pigment:(c,_,y)=>c.lerp(pale,smooth(-.116,-.150,y)),
            mask:()=>[1,h,0]})
      }
      return b.geometry()
   }
   const r=rng(57941),shape=clump(r,true)
   const matrix=new T.Object3D(),n=254
   const flowers=new T.InstancedMesh(shape,meadowMaterial(u,true),n)
   flowers.userData.distant=clump(rng(57941),false);flowers.userData.relativeRadius=shape.boundingSphere!.radius/11
   flowers.name='Woodland bells'
   flowers.userData.noShade=true
   flowers.userData.viewDistance=46
   for(let k=0;k<n;k++){
      const s=r(2.1,13.778)
      const v=dell.at(s,(r()<.5?-1:1)*r(.72,1.73))
      matrix.position.copy(v).y=ground(v.x,v.z)-.011
      matrix.rotation.y=r(0,TAU);matrix.scale.setScalar(r(.76,1.294))
      matrix.updateMatrix()
      flowers.setMatrixAt(k,matrix.matrix)
   }
   return flowers
}

export function uplands(u:Fields,verge:Verge){
   const group=new T.Group(),g=new GardenRock(6171),flag=new Flags(6891)
   fractures(g)
   const gold=0xc66a20
   for(const s of [6.211,9.898,23.612,34.257]){
      for(const side of [-1,1]){
         const v=p(s,side*1.564)
         const outward=divide.at(s,side*3.19).sub(v)
         flag.put(v,Math.atan2(outward.z,outward.x),s>21?2.62:1.981,s>21?gold:undefined)
      }
   }
   flag.put(p(42.198,-1.457),1.686,2.214,gold)
   flag.put(p(56.391,2.414),2.384,2.551,0x287576)
   group.add(g.draw(u),flag.group(u),bluebells(u))
   const flowers=verge.patch('Gold run',372273,land,(plant,r)=>{
      for(let k=0;k<5840;k++){
         const s=r(1.577,divide.length)
         if(windGap(s))continue
         const side=r()<.5?-1:1
         const d=(trackBreadth(s)-.117+3.98*r()**1.691+.157*Math.sin(s*3.26))*side
         const {x,z,y}=divide.at(s,d),n=-z
         if(windPaint(x,n,9)<-.286||Math.abs(land(x,n)-y)>2.062)continue
         const f=noise(s*.43,d*.49),grass=noise(x*.23,n*.357)
         const h=r(.563,1.632)*(.69+.74*f)*(.69+.43*smooth(1.24,2.057,Math.abs(d)))
         if(f<.38&&r()<.59)continue
         const colour=grass>.59?4:s<26?5:s<47?6:8
         plant(x,n,h,(f>.46&&r()<.292)||r()<.032?colour:r()<.088?9:r()<.719?3:undefined)
      }
      for(let j=0;j<1081;j++){
         const v=dell.at(r(.641,14.61),r(.852,2.451)*(r()<.5?-1:1))
         if(windPaint(v.x,-v.z,10)<-.246)continue
         plant(v.x,-v.z,r(.51,1.358),r()<.39?r()<.78?7:8:r()<.16?9:undefined)
      }
   })
   group.add(flowers)
   return group
}
