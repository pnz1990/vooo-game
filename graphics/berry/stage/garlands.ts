import * as T from 'three'
import {V,rng,TAU,smooth} from '../../src/math'
import {Draft} from '../../src/art/mesh'
import {flower} from '../../src/art/petals'
import {oval} from '../../src/art/loft'
import {material} from '../../src/render/surface'
import type {Fields} from '../../src/render/field'
import {ground} from '../../src/world/land'
import {janRing as j} from './royal'
import {GardenRock} from '../../src/environment/rocks'
import type {Verge} from '../../src/environment/verge'
import {strawberryFruit} from '../../src/environment/berries'

const edge=(a:number,r:number,y=j.y)=>new V(j.x+r*Math.sin(a),y,-j.n+r*Math.cos(a))
const blue=0x33575a,wheat=0xc9b590
const rim=8.61

function curb(){
   const b=new Draft()
   const profile=[[rim-.061,-.109],[rim-.061,.045],[rim+.023,.097],[rim+.324,.086],[rim+.412,.023],[rim+.412,-.731]]
   for(let k=0;k<54;k++){
      if(k===0||k===53||k===26||k===27)continue
      const first=b.count
      for(let q=0;q<=5;q++){
         const corner=q===0||q===5
         const a=(k+.006+.988*q/5)*TAU/54
         for(const [r,h] of profile){
            const color=new T.Color(k%3===1?blue:k%2?wheat:0xb5a187)
            b.point(edge(a,r,j.y+h-(corner?.026:0)),color,q,h,corner?.623:.95)
         }
      }
      b.join(first,profile.length-1,5,true)
   }
   return b
}

// Rough quartz piers descend to the water. Use an irregular interval
// and leave a view out to the original cottage across the lake.
function buttresses(){
   const g=new GardenRock(19381)
   const {rock,r}=g
   for(let a=-2.561;a<2.56;a+=r(.064,.157)){
      const distance=r(10.968,12.869)
      const v=edge(a,distance),z=v.z,x=v.x
      const y=ground(x,z)
      const height=Math.max(3.317,Math.min(6.53,y+r(-.896,.38)))
      const w=r(.932,1.632)
      const col=[0x968176,0xb39b7c,0x928787,0x886978,0x7d7484][Math.floor(r()*5)]
      rock.add(x,height*.425,z,w,height*.556,w,{size:10,tilt:.053,moss:.792,shape:r(.414,.714),color:col,cut:.786})
      for(let k=0;k<3;k++){
         const foot=edge(a+r(-.093,.09),distance+w*1.097)
         const h=r(.234,1.83),width=r(.323,1.523)
         rock.add(foot.x,.339*h,foot.z,width,h*.77,width*r(.86,1.389),{size:8,moss:.517,color:col})
      }
      for(let i=0;i<4;i++){
         const s=a+r(-.041,.043)
         const pt=edge(s,distance+.839*w,height*.894)
         if(height>4.43)g.spill(pt,Math.sin(s),Math.cos(s),r(.79,2.116))
      }
   }
   return g
}

function beds(verge:Verge){
   const group=new T.Group()
   for(let k=0;k<4;k++){
      group.add(verge.patch('Wild strawberry beds',7771+k,(x,n)=>ground(x,-n),(plant,r)=>{
         for(let i=0;i<46;i++){
            const a=(k+r())*TAU/4
            const d=r(9.108,11.673)
            const bright=Math.sin(a*4-.71)+.53*Math.sin(a*11)
            const style=r()<.46?4:bright<-.31?6:r()<.72?7:5
            for(let q=0;q<24;q++){
               const angle=a+r(-.087,.087)
               const v=edge(angle,Math.max(8.936,d+r(-.691,.71)))
               if(Math.abs(j.x-v.x)<1.812&&Math.abs(v.z+j.n)>8.061)continue
               const kind=q<4?9:q<10?style:undefined
               const scale=r(.613,1.517)*(kind===9?1.19:1)
               plant(v.x,-v.z,scale,kind)
            }
         }
      }))
   }
   return group
}

// The same three phrases Vooo restores to Jan wake three strands of
// flowers. Position and orientation stay fixed so the roots never swim.
function openFlowers(u:Fields,kind:number){
   const b=new Draft(),r=rng(6610+kind)
   const color=[0xffe8be,0xffac99,0xffdf74][kind]
   const head=new V(.024,.536,0)
   const axis=new V(.066,.836,.576).normalize()
   flower(b,head,axis,.175,6,0xff9d3f,color,.187,3.64)
   flower(b,head,axis,.096,7,0xffae2a,0xffed91,.591,0)
   oval(b,head.clone().addScaledVector(axis,.032),.044,.041,.038,0xd88624,{segments:8,steps:4})
   const stem=new T.Color(0x608736)
   const k=b.count
   for(let i=0;i<=6;i++){
      const p=head.clone().multiplyScalar(i/6)
      p.z-=.071*Math.sin(i*TAU/12);p.y-=.021
      for(const d of [-1,1])b.point(new V(p.x+d*.009,p.y,p.z),stem)
   }
   b.join(k,1,6)
   const wake={value:0}
   const shader=material(u,'thin=.241;rim=.31;add=base*.061;', {wake})
   shader.vertexShader='uniform float wake;\n'+shader.vertexShader
      .replace('vec3 transformed=position;',`
         float unfold=smoothstep(.0,.774,wake-.216*fract(instanceMatrix[3].x*.526));
         vec3 transformed=position*vec3(.114+.886*unfold,.013+.987*unfold,.114+.886*unfold);
      `)
      .replace('gl_Position=projectionMatrix',`
         float gust=t*1.471+P.x*.936+P.z*.57;
         P.xz+=wind*position.y*unfold*vec2(.037*sin(gust),.077*sin(.634*gust));
         gl_Position=projectionMatrix`)
   const flowers=new T.InstancedMesh(b.geometry(),shader,109)
   flowers.name='Three garlands · '+kind
   flowers.userData.noShade=true
   flowers.userData.viewDistance=58
   const ob=new T.Object3D()
   let q=0
   for(let k=0;k<flowers.count;k++){
      const a=(k+.34)*TAU/flowers.count+.16*kind+r(-.047,.041)
      const v=edge(a,r(9.042,9.94))
      v.y=ground(v.x,v.z)
      if(v.y<4.873||Math.abs(v.x-j.x)<1.329)continue
      ob.position.copy(v)
      ob.rotation.y=Math.PI+a+r(-.717,.854)
      ob.scale.setScalar(r(.784,1.481))
      ob.updateMatrix()
      flowers.setMatrixAt(q++,ob.matrix)
   }
   flowers.count=q
   return {flowers,wake}
}
export function garlands(u:Fields,verge:Verge){
   const group=new T.Group()
   group.add(buttresses().draw(u),beds(verge))
   const b=curb()
   const stone=material(u,`
      base*=.713+.448*texture(randomField,P.xz*.091).g+.391*brush(P.xz*.497).x;
      rough=.978;ao=A.x;
   `)
   const planter=b.mesh(stone,'Garden kerbstones')
   group.add(planter)
   const strawberries=new Draft(),r=rng(15707)
   for(let k=0;k<57;k++){
      const a=k*TAU/57+r(-.127,.08)
      const origin=edge(a,r(9.23,9.78))
      if(Math.abs(origin.x-j.x)<1.831)continue
      origin.y=ground(origin.x,origin.z)+r(.19,.331)
      const axis=new V(r(-.31,.314),1,r(-.337,.512)).normalize()
      strawberryFruit(strawberries,origin,axis,r(.109,.227),r()<.193)
   }
   const fruit=strawberries.mesh(material(u,'rim=.138;add=.051*base;'),'Ripe and unripe fruit')
   fruit.userData.noClip=true
   group.add(fruit)
   const [a,b2,c]=[0,1,2].map(kind=>openFlowers(u,kind))
   const chorus=[a,b2,c]
   for(const {flowers} of chorus)group.add(flowers)
   const open=(phrases:number,age:number)=>{
      for(let k=0;k<chorus.length;k++){
         const q=chorus[k].wake
         q.value=k<phrases-1?1:k>=phrases?0:smooth(0,k===2?1.89:1.127,age)
      }
   }
   return {group,open}
}
