import * as T from 'three'
import {V,TAU,noise,rng,smooth,up} from '../../src/math'
import {Draft} from '../../src/art/mesh'
import {oval} from '../../src/art/loft'
import {blade as bladeDetail,flower as flowerDetail} from '../../src/art/petals'
import {meadowMaterial} from '../../src/art/meadow'
import {ring,sweep} from '../../src/art/sweep'
import {celPaint} from '../../src/cast/paint'
import type {Fields} from '../../src/render/field'
import {beyond,floorOfCrater,hall,indoors,lava,relief,trodden} from './mountain'

type Dice=ReturnType<typeof rng>
const ink=(c:number)=>new T.Color(c)
interface Species {geo:T.BufferGeometry[];mat:T.Material;name:string;reach:number;align:number}

// A cinder-star blossom is only a few pixels across beyond the verge. Keep
// each stem and its phase, centre, petal colour and sway. The small version
// is a shallow pleated cup, not a billboard.
const cup:typeof flowerDetail=(b,o,ray,r,count,base,end,rise,phase)=>{
   const u=new V(1,0,0).addScaledVector(ray,-ray.x).normalize()
   const v=new V().crossVectors(u,ray)
   const centre=b.point(o,ink(base),0,.28),c=ink(end),rim=2*count
   for(let i=0;i<rim;i++){
      const a=phase+i*TAU/rim,w=r*(i%2?.49:1)
      b.point(o.clone().addScaledVector(u,w*Math.cos(a)).addScaledVector(v,w*Math.sin(a)).addScaledVector(ray,w*rise),c,0,1)
      b.triangle(centre,centre+1+i,centre+1+(i+1)%rim)
   }
}
const shoot:typeof bladeDetail=(b,root,tip,arch,width,base,end,opt={})=>{
   const h=opt.wind??0,t=opt.weight??0
   const mid=root.clone().lerp(tip,.43).add(arch),taper=(opt.taper??0)<0
   const first=b.point(root.clone().addScaledVector(width,taper?-1:0),base,-1,0,.51,0,t)
   const other=taper?b.point(root.clone().add(width),base,1,0,.51,0,t):first
   const colour=base.clone().lerp(end,.67)
   const left=b.point(mid.clone().sub(width),colour,-1,.43,.84,h*.18,t)
   const right=b.point(mid.clone().add(width),colour,1,.43,.84,h*.18,t)
   const top=b.point(tip,end,0,1,1,h,t)
   if(taper)b.triangle(first,other,left)
   b.triangle(other,right,left)
   b.triangle(left,right,top)
}

// A fan of fine blades, dark at the crown and bleached at the tip.
function tussock(b:Draft,r:Dice,at:V,h:number,count:number,tips:number[],blade:typeof shoot){
   for(let i=0;i<count;i++){
      const a=i*2.39996+r(-.3,.3),f=Math.sqrt((i+.5)/count),tall=h*r(.62,1.2)*(1.1-.4*f)
      const root=at.clone().add(new V(Math.sin(a)*f*h*.16,0,Math.cos(a)*f*h*.16))
      const lean=f*r(.35,1.05)*tall,tip=root.clone().add(new V(Math.sin(a)*lean,tall,Math.cos(a)*lean))
      const w=h*r(.022,.04),roll=a+r(-.7,.7)
      blade(b,root,tip,new V(0,tall*.2*f,0),new V(Math.cos(roll)*w,0,-Math.sin(roll)*w),ink(0x4b3f22),ink(tips[Math.floor(r(0,tips.length))]).multiplyScalar(r(.85,1.2)),
         {rows:3,cols:1,taper:-.82,crease:.3,wind:tall,weight:.5+.5*f})
   }
}
function stemmed(b:Draft,from:V,to:V,w:number,tint:number,wind:number){
   const mid=from.clone().lerp(to,.55).add(new V((to.x-from.x)*-.22,0,(to.z-from.z)*-.22))
   sweep(b,[ring(from,w*1.3),ring(mid,w),ring(to,w*.6)],ink(tint),{sides:4,divisions:4,bend:wind})
}
function species(u:Fields,detail?:Record<string,Species>):Record<string,Species>{
   const blade=detail?shoot:bladeDetail,flower=detail?cup:flowerDetail
   const stem:typeof stemmed=detail?(b,root,head,w,c,h)=>{
      const k=b.count,tint=ink(c)
      for(let i=0;i<3;i++){
         const a=i*TAU/3
         b.point(root.clone().add(new V(Math.cos(a)*w*1.5,0,Math.sin(a)*w*1.5)),tint)
      }
      b.point(head,tint,0,1,1,h)
      for(let i=0;i<3;i++)b.triangle(k+i,k+3,k+(i+1)%3)
   }:stemmed
   const r=rng(661),leaf=detail?.grass.mat??meadowMaterial(u),bloom=detail?.star.mat??meadowMaterial(u,true)
   const make=(n:number,draw:(b:Draft,k:number)=>void)=>Array.from({length:n},(_,k)=>{const b=new Draft();draw(b,k);return b.geometry()})
   const solid=detail?.thorn.mat??celPaint(u,'ao=A.x;rim=.13;wrap=.1;')
   return {
      grass:{name:'Ash grass',mat:leaf,reach:44,align:1,geo:make(4,(b,k)=>{
         for(let i=0;i<3;i++)tussock(b,r,new V(r(-.13,.13),-.03,r(-.13,.13)),r(.15,.3),8,k%2?[0xd3ba41,0x8b9a35,0xf2cf59]:[0x8c9730,0xb69e32,0x6e8838],blade)
      })},
      feather:{name:'Feather grass',mat:leaf,reach:56,align:.4,geo:make(2,b=>{
         tussock(b,r,new V(0,-.04,0),.34,13,[0xbfa250,0xa89148],blade)
         for(let i=0;i<7;i++){
            const a=i*2.4+r(-.3,.3),h=r(.58,.98),tip=new V(Math.sin(a)*h*.42,h*.82,Math.cos(a)*h*.42),neck=tip.clone().multiplyScalar(.6).setY(h*.66)
            stem(b,new V(Math.sin(a)*.03,-.03,Math.cos(a)*.03),neck,.0055,0xa88c45,h*.55)
            for(const t of [-.7,.7])blade(b,neck,tip.clone().add(new V(Math.sin(a)*.09,-.05,Math.cos(a)*.09)),new V(0,.05,0),new V(Math.cos(a+t)*.034,.012,-Math.sin(a+t)*.034),ink(0xd9bd78),ink(0xffedc0),{rows:4,cols:1,taper:.62,crease:.4,wind:h*.8,weight:1})
         }
      })},
      lily:{name:'Ember lily',mat:bloom,reach:62,align:.7,geo:make(3,b=>{
         for(let i=0;i<8;i++){
            const a=i*2.39996,h=r(.13,.26)
            blade(b,new V(0,-.03,0),new V(Math.sin(a)*h*1.25,h*.55,Math.cos(a)*h*1.25),new V(0,h*.42,0),new V(Math.cos(a)*.036,0,-Math.sin(a)*.036),ink(0x2f2a20),ink(i%3?0x7d5a34:0x9a4a2c),{rows:4,cols:2,taper:.7,crease:.32,wind:h*.4})
         }
         for(let i=0;i<5;i++){
            const a=i*2.6+r(-.4,.4),h=r(.24,.5),head=new V(Math.sin(a)*r(.05,.2),h,Math.cos(a)*r(.05,.2))
            stem(b,new V(Math.sin(a)*.03,-.02,Math.cos(a)*.03),head,.007,0x6b5a30,h)
            const from=b.count,ray=new V(Math.sin(a)*.5,1,Math.cos(a)*.5).normalize()
            flower(b,head,ray,r(.078,.115),6,0xffd75e,r()<.62?0xff4a1c:0xff8a2a,.52,a)
            if(!detail)oval(b,head.clone().addScaledVector(ray,.022),.013,.02,.013,0xfff0a0,{segments:5,steps:3})
            for(let k=from;k<b.count;k++)b.mask[k*3+1]=h
         }
      })},
      star:{name:'Cinder stars',mat:bloom,reach:58,align:.8,geo:make(3,(b,k)=>{
         for(let i=0;i<9;i++){
            const a=i*2.39996,f=Math.sqrt((i+.5)/9),h=r(.12,.29),root=new V(Math.sin(a)*f*.24,-.03,Math.cos(a)*f*.24),head=root.clone().add(new V(r(-.05,.05),h,r(-.05,.05)))
            stem(b,root,head,.005,0x6f7040,h)
            blade(b,root,root.clone().add(new V(Math.sin(a)*.1,.07,Math.cos(a)*.1)),new V(0,.03,0),new V(Math.cos(a)*.016,0,-Math.sin(a)*.016),ink(0x3d4428),ink(0x8c8f4e),{rows:3,cols:1,taper:.6,wind:.08})
            const from=b.count,ray=new V(r(-.4,.4),1,r(-.4,.4)).normalize()
            flower(b,head,ray,r(.044,.066),6,0xffcb7a,k===2?0xf2b9d8:0xfff4dc,.14,a)
            if(!detail)oval(b,head.clone().addScaledVector(ray,.008),.014,.011,.014,0xffa62e,{segments:6,steps:3})
            for(let q=from;q<b.count;q++)b.mask[q*3+1]=h
         }
      })},
      rosette:{name:'Ash aloe',mat:bloom,reach:50,align:1,geo:make(2,(b,k)=>{
         for(let i=0;i<19;i++){
            const a=i*2.39996,f=1-i/24,h=.27*f+.05,tip=new V(Math.sin(a)*h,.07+.2*(1-f)+h*.34,Math.cos(a)*h)
            blade(b,new V(Math.sin(a)*.02,-.02,Math.cos(a)*.02),tip,new V(0,-.03*f,0),new V(Math.cos(a)*.052*f,0,-Math.sin(a)*.052*f),ink(k?0x1c4a4b:0x25504a),ink(k?0x86c7ad:0x74b79f),{rows:4,cols:2,taper:.52,crease:-.34,curl:.2})
         }
      })},
      spire:{name:'Fire spires',mat:bloom,reach:96,align:.2,geo:make(3,(b,k)=>{
         const tall=[.48,.77,1.2][k],wide=.083+.018*k
         for(let i=0;i<26;i++){
            const a=i*2.39996,l=r(.26,.46)
            blade(b,new V(Math.sin(a)*.05,r(-.03,.12),Math.cos(a)*.05),new V(Math.sin(a)*l,r(.02,.24),Math.cos(a)*l),new V(0,.14,0),new V(Math.cos(a)*.02,0,-Math.sin(a)*.02),ink(0x4d5a4a),ink(0xaebb9a),{rows:4,cols:1,taper:.5,crease:.3,wind:l*.3})
         }
         const n=48+14*k
         for(let i=0;i<n;i++){
            const f=(i/n)**.86,a=i*2.39996,y=.16+f*tall,w=wide*(1-f)**.6*(1+.12*Math.sin(f*11+k))*r(.82,1.1)+.012,s=(.074-.042*f)*r(.75,1.25)
            const p=new V(Math.sin(a)*w,y,Math.cos(a)*w),out=new V(Math.sin(a),.24,Math.cos(a)).normalize(),from=b.count
            flower(b,p,out,s,4,0xffc9a0,[0xe8354a,0xff5d4d,0xd42748,0xff8a72,0xf0465a][i%5],.55,a)
            for(let q=from;q<b.count;q++)b.mask[q*3+1]=y*.32
         }
         sweep(b,[ring(new V(0,-.05,0),wide*.3),ring(new V(0,tall*.5,0),wide*.34),ring(new V(0,tall*1.12,0),.006)],ink(0x5e2430),{sides:7,divisions:6,bend:tall*.3})
      })},
      thorn:detail?.thorn??{name:'Thorn and berry',mat:solid,reach:64,align:.5,geo:make(3,b=>{
         const limb=(from:V,dir:V,len:number,w:number,depth:number)=>{
            const pts=[from];let p=from.clone(),d=dir.clone()
            for(let i=1;i<=4;i++){
               d=d.clone().add(new V(r(-.42,.42),r(-.1,.28),r(-.42,.42))).normalize();p=p.clone().addScaledVector(d,len/4);pts.push(p)
               if(depth&&i>0)limb(p,d.clone().add(new V(r(-1.1,1.1),r(0,.6),r(-1.1,1.1))).normalize(),len*.6,w*.55,depth-1)
               if(!depth&&r()<.62)oval(b,p.clone().add(new V(0,-.018,0)),.021,.024,.021,r()<.8?0xe2321f:0xff8a2e,{segments:6,steps:4})
            }
            sweep(b,pts.map((q,i)=>ring(q,w*(1-i*.2))),ink(0x3f2c2b),{sides:depth?5:3,divisions:4})
         }
         for(let i=0;i<4;i++){const a=i*1.7+r(-.4,.4);limb(new V(Math.sin(a)*.04,-.05,Math.cos(a)*.04),new V(Math.sin(a)*.7,1,Math.cos(a)*.7).normalize(),r(.34,.56),.017,1)}
      })}
   }
}

// Flowers keep company with the road, grass drifts between, and nothing
// grows where the ash is still hot.
export function flora(u:Fields,taken:(x:number,n:number,r:number)=>boolean){
   const root=new T.Group(),r=rng(40417),kinds=species(u),small=species(u,kinds),pose=new T.Object3D(),normal=new V()
   root.name='Flora'
   const bins=new Map<string,T.Matrix4[]>(),big:number[][]=[]
   const plant=(kind:string,x:number,n:number,y:number,scale:number)=>{
      const s=kinds[kind],k=Math.floor(r(0,s.geo.length))
      normal.set(relief(x-.16,n)-relief(x+.16,n),.32,relief(x,n+.16)-relief(x,n-.16)).normalize().lerp(up,1-s.align).normalize()
      pose.position.set(x,y-.015,-n)
      pose.quaternion.setFromUnitVectors(up,normal)
      pose.rotateY(r(0,TAU))
      pose.scale.set(scale,scale*r(.82,1.2),scale)
      pose.updateMatrix()
      const key=kind+'/'+k+'/'+Math.floor((x+18)/42)+'/'+Math.floor(n/40)
      if(!bins.has(key))bins.set(key,[])
      bins.get(key)!.push(pose.matrix.clone())
   }
   for(let i=0;i<150000;i++){
      const x=r(-46,54),n=r(-15,146),pick=r(),dice=r()
      const edge=beyond(x,n)
      if(edge>4.4)continue
      const bare=trodden(x,n)
      if(bare<.1||n< -9)continue
      const y=relief(x,n),melt=lava(x,n)
      if(melt>y-.16||indoors(x,n,y)||Math.hypot(x-hall.x,n-hall.n)<hall.r+.6)continue
      const slope=Math.hypot(relief(x+.25,n)-y,relief(x,n+.25)-y)/.25
      if(slope>.8)continue
      // Everything green gives way to rock dust near the crater.
      const high=smooth(floorOfCrater-6,floorOfCrater+1,y),hot=melt>y-1.6?1:0
      const patch=noise(x*.19+4,n*.19)*.6+noise(x*.62,n*.62+7)*.4,other=noise(x*.27+70,n*.27)*.65+noise(x*.9+9,n*.9)*.35
      const border=Math.exp(-(((bare-.75)/.95)**2)),lush=smooth(.36,.58,patch+.13*border)
      const want=lush*(.34+.66*border)*(1-.55*high)
      if(dice>want*.95+.02)continue
      if(pick<.7)plant('grass',x,n,y,r(.81,1.4))
      else if(taken(x,n,.45))continue
      else if(pick<.79){if(other>.44)plant('star',x,n,y,r(.8,1.35));else plant('grass',x,n,y,r(.9,1.4))}
      else if(pick<.88){if(other<.5||hot)plant('lily',x,n,y,r(.8,1.35));else plant('star',x,n,y,r(.8,1.2))}
      else if(pick<.925)plant('feather',x,n,y,r(.7,1.2))
      else if(pick<.952)plant('rosette',x,n,y,r(.75,1.5))
      else if(bare>.7&&!taken(x,n,1.2)){
         const spire=pick>.976,room=spire?2.6:2.1
         if(spire&&bare<1.9||big.some(o=>Math.hypot(o[0]-x,o[1]-n)<room)||r()>.42)continue
         big.push([x,n])
         plant(spire?'spire':'thorn',x,n,y,spire?r(.72,1.02):r(.9,1.7))
         // A spire stands in a skirt of its own flowers.
         if(spire)for(let j=0;j<5;j++){
            const a=r(0,TAU),d=r(.3,.75),px=x+Math.sin(a)*d,pn=n+Math.cos(a)*d
            if(trodden(px,pn)>.1)plant(j%2?'star':'grass',px,pn,relief(px,pn),r(.7,1.1))
         }
      }
   }
   for(const [key,items] of bins){
      const [kind,k]=key.split('/'),s=kinds[kind],m=new T.InstancedMesh(s.geo[Number(k)],s.mat,items.length)
      items.forEach((q,i)=>m.setMatrixAt(i,q))
      m.name=s.name
      if(kind!=='thorn'){
         m.userData.distant=small[kind].geo[Number(k)]
         m.userData.relativeRadius=kind==='spire'?.028:kind==='grass'?.031:.035
      }
      m.userData.viewDistance=s.reach
      m.userData.noShade=kind!=='spire'&&kind!=='thorn'
      root.add(m)
   }
   return root
}
