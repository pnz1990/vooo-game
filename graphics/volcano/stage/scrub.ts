import * as T from 'three'
import {V,TAU,rng,smooth,noise} from '../../src/math'
import {Draft} from '../../src/art/mesh'
import {Rocks,stone} from '../../src/art/rock'
import {blade} from '../../src/art/petals'
import {celPaint} from '../../src/cast/paint'
import type {Fields} from '../../src/render/field'
import {charred,crystal} from '../render/props'
import {beyond,crack,crucible,floorOfCrater,indoors,lava,lake,mine,relief,trodden,burrow} from './mountain'

const sway=/*glsl*/`
   float gust=sin(P.x*1.4+P.z*.8-t*2.3)+.5*sin(P.z*3.1+t*3.7);
   P.x+=A.y*gust*.09*wind*2.;P.z+=A.y*gust*.05*wind*2.;
`
// Ash-gold grasses, and the ember bush that flowers only where it is hot.
function plants(u:Fields){
   const r=rng(661),kinds:{geo:T.BufferGeometry;mat:T.Material;name:string}[]=[]
   for(let k=0;k<3;k++){
      const b=new Draft()
      for(let i=0;i<(k===2?16:22);i++){
         const a=i*2.39996,f=Math.sqrt((i+.5)/22),h=r(.2,.5)*(k===2?.8:1.15)
         const root=new V(Math.sin(a)*f*.09,0,Math.cos(a)*f*.09)
         const tip=root.clone().add(new V(Math.sin(a)*f*.36,h,Math.cos(a)*f*.36))
         blade(b,root,tip,new V(0,h*.16,0),new V(Math.cos(a)*.018,0,-Math.sin(a)*.018),
            new T.Color(k===2?0x6b2a1c:0x5d4324),new T.Color(k===2?r()<.5?0xff7a24:0xffb03c:r()<.4?0xe9c25e:0xc79a45),{rows:3,cols:1,taper:-.8,crease:.3,wind:h})
      }
      if(k===2)for(let i=0;i<9;i++){
         const a=i*2.39996,p=new V(Math.sin(a)*.17,r(.18,.44),Math.cos(a)*.17)
         for(let j=0;j<5;j++){
            const q=j*TAU/5
            blade(b,p,p.clone().add(new V(Math.sin(q)*.075,.055,Math.cos(q)*.075)),new V(0,.012,0),new V(Math.cos(q)*.026,0,-Math.sin(q)*.026),new T.Color(0xffd257),new T.Color(0xff5c1e),{rows:2,cols:1,wind:.4})
         }
      }
      kinds.push({geo:b.geometry(),name:k===2?'Ember bush':'Ash grass '+k,mat:celPaint(u,k===2?'add=C*.36*patchUV.y;wrap=.14;ao=.55+.45*patchUV.y;':'wrap=.16;rim=.2;ao=.45+.55*patchUV.y;',{},sway)})
   }
   return kinds
}
export function scrub(u:Fields){
   const root=new T.Group(),r=rng(40417),kinds=plants(u)
   root.name='Scrub'
   const pose=new T.Object3D(),cell=16
   const bins=new Map<string,T.Matrix4[]>()
   for(let i=0;i<52000;i++){
      const x=r(-46,54),n=r(-14,146)
      const edge=beyond(x,n)
      if(edge>3.4||lava(x,n)>relief(x,n)-.12)continue
      const y=relief(x,n),bare=trodden(x,n)
      if(bare<.16||indoors(x,n,y)&&!(burrow.depth(x,n)<0&&r()<.05))continue
      const slope=Math.hypot(relief(x+.3,n)-y,relief(x,n+.3)-y)/.3
      if(slope>.78)continue
      const drift=noise(x*.23+4,n*.23)*.62+noise(x*.8,n*.8+7)*.38
      const lush=smooth(.36,.63,drift)*(y>floorOfCrater-3?.5:1)*(bare<1.6?1:.62)
      if(r()>lush*.93+.02)continue
      const warm=noise(x*.31+70,n*.31)>.66
      const k=warm&&r()<.42?2:r()<.5?0:1
      pose.position.set(x,y-.02,-n)
      pose.rotation.set(0,r(0,TAU),0)
      pose.scale.setScalar(r(.62,1.34)*(k===2?1.05:1))
      pose.updateMatrix()
      const key=k+'/'+Math.floor(x/cell)+'/'+Math.floor(n/cell)
      if(!bins.has(key))bins.set(key,[])
      bins.get(key)!.push(pose.matrix.clone())
   }
   for(const [key,items] of bins){
      const kind=kinds[Number(key[0])]
      const m=new T.InstancedMesh(kind.geo,kind.mat,items.length)
      items.forEach((q,i)=>m.setMatrixAt(i,q))
      m.name=kind.name
      m.userData.viewDistance=52;m.userData.noShade=true
      root.add(m)
   }
   return root
}

// Everything heavy: crags at the feet of the walls, obsidian, dead trees.
export function crags(u:Fields,taken:(x:number,n:number,r:number)=>boolean){
   const root=new T.Group(),r=rng(9917),b=new Rocks(2203),loose=new Rocks(71),glass=new Draft(),wood=new Draft()
   root.name='Crags'
   const violet=()=>new T.Color(0x6e4bb5).lerp(new T.Color(0xb57be8),r())
   const cluster=(x:number,n:number,y:number,s:number)=>{
      for(let i=0;i<6;i++){
         const a=r(0,TAU),d=r(0,.42)*s
         crystal(glass,new V(x+Math.sin(a)*d,y-.12*s,-n+Math.cos(a)*d),r(.55,1.5)*s,r(.1,.2)*s,new V(Math.sin(a)*r(.08,.5),0,Math.cos(a)*r(.08,.5)),violet())
      }
   }
   let trees=0,shards=0
   for(let i=0;i<9000;i++){
      const x=r(-44,56),n=r(-18,142),bare=trodden(x,n),out=beyond(x,n)
      if(bare<1.35||out>9)continue
      const y=relief(x,n)
      if(indoors(x,n,y)||lava(x,n)>y-.2)continue
      const g=Math.hypot(relief(x+.5,n)-relief(x-.5,n),relief(x,n+.5)-relief(x,n-.5))
      if(Math.hypot(x,n-100)<18.8||taken(x,n,2))continue
      if(Math.abs(x-lake.x)<lake.w+1.6&&n>76&&n<101.6)continue
      if(g>1.15&&r()<.34){
         const s=r(.6,1.75)
         b.add(x,y+s*.22,-n,s*r(.7,1.2),s*r(.7,1.5),s*r(.7,1.1),{moss:0,color:r()<.5?0x5f4c4c:0x7a5f55,cut:1.16,size:s>1.2?12:9})
      }else if(g<.5&&bare>2.1&&out>-.6&&r()<.13){
         const s=r(.35,1.2)
         b.add(x,y+s*.3,-n,s,s*r(.6,1.6),s*r(.7,1.1),{moss:0,color:0x6b5450,cut:1.1})
         if(shards<46&&r()<.5){shards++;cluster(x+r(-1,1)*s,n+r(-1,1)*s,y,r(.6,1.1))}
      }else if(g<.6&&r()<.05)loose.add(x,y+.03,-n,r(.09,.3),r(.08,.2),r(.09,.27),{moss:0,color:0x84675a,size:7})
      else if(trees<24&&g<.5&&bare>2.6&&y<24&&r()<.02){trees++;charred(wood,new V(x,y-.1,-n),r(2.2,4.3),()=>r())}
   }
   // The burning plain keeps its old lava plugs as flat-topped mesas.
   const far=new Rocks(6060)
   for(let i=0;i<26;i++){
      const a=TAU*(i+r(-.3,.3))/26,d=r(170,420),h=r(16,58)*(d/260),w=r(20,52)*(d/240)
      far.add(Math.sin(a)*d,h*.36-6,-90+Math.cos(a)*d,w,h*.8,w*r(.6,1.1),{moss:0,color:0x6e5049,cut:.62,tilt:.01,size:16,shape:.62})
   }
   // Crystals are the only light in the mine, so they stand where the
   // tunnels need reading: at the forks and round the great chamber.
   for(const room of mine.rooms){
      const l=Math.hypot(room.b[0]-room.a[0],room.b[1]-room.a[1]),count=Math.max(room.r>5?13:l<.1?6:0,Math.round(l/1.9))
      for(let i=0;i<count;i++){
         const f=l<.1?0:(i+.5)/count,side=i%2?1:-1
         const cx=room.a[0]+(room.b[0]-room.a[0])*f,cn=room.a[1]+(room.b[1]-room.a[1])*f
         const a=l<.1?TAU*i/count+.3:Math.atan2(room.b[1]-room.a[1],room.b[0]-room.a[0])+side*Math.PI/2
         const x=cx+Math.cos(a)*(room.r-.22),n=cn+Math.sin(a)*(room.r-.22)
         if(mine.depth(x,n)<-.75||Math.abs(x-crack.x)<3.1&&n>144||Math.hypot(x-crucible.x,n-crucible.n)<3.2)continue
         cluster(x,n,mine.floor(x,n),r(.55,1.05)*(room.r>5?1.35:1))
      }
   }
   for(let i=0;i<7;i++){const a=i*TAU/7+.4;cluster(burrow.rooms[1].a[0]+Math.cos(a)*4.9,burrow.rooms[1].a[1]+Math.sin(a)*4.9,7.9,r(.5,.8))}
   const rock=stone(u)
   for(const [d,name] of [[b,'Crags'],[loose,'Clinker'],[far,'Mesas']] as const){
      const m=d.mesh(rock,name)
      if(name!=='Crags')m.userData.noClip=true
      if(name==='Mesas')m.userData.noShade=true
      root.add(m)
   }
   const gems=glass.mesh(celPaint(u,`
      float facet=pow(sat(1.-abs(dot(n,normalize(cameraPosition-P)))),2.);
      base*=.7+.5*facet;rim=.5;
      add=C*(.34+.5*patchUV.y+.16*sin(t*1.3+P.x*2.+P.z))*mix(.38,1.35,sheltered(P,forge(P)));`),'Obsidian')
   root.add(gems,wood.mesh(celPaint(u,'rim=.3;'),'Charred trees'))
   return root
}
