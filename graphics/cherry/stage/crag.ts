import * as T from 'three'
import {V,TAU,clamp,fbm,mix,rng,smooth} from '../../src/math'
import {Draft} from '../../src/art/mesh'
import {ring,sweep} from '../../src/art/sweep'
import type {Fields} from '../../src/render/field'
import {bark,cliff} from '../../src/render/soils'
import {cap,heart,inset,isles,mouth,onCap,type Isle} from './isles'

type Dice=ReturnType<typeof rng>
// The share of the cap's width that is left at a share of its depth.
const waist=(v:number)=>.965*(1-Math.min(1,v)**1.5)**.6
// Some sides hang far lower than others, which gives each isle its teeth.
// The heart has to be deep everywhere. There is a hall inside it.
export const drop=(s:Isle,a:number)=>s.tail*clamp(.8+.95*fbm(Math.cos(a)*1.5+s.seed,Math.sin(a)*1.5,2),s===heart?.88:.45,1.16)

// One split block. Its sides do not share corners, so every face is a flat
// plane of its own tone. The foot is cut slantwise to a blunt wedge.
export function pillar(b:Draft,at:V,top:number,foot:number,wide:number,lean:V,r:Dice,moss:number,id:number,tint=1){
   const sides=Math.floor(r(5,7.6)),turn=r(0,TAU),flat=r(.72,1.2)
   const plan:[number,number][]=[]
   for(let i=0;i<sides;i++){
      const a=turn+(i+r(-.24,.24))*TAU/sides,k=wide*r(.86,1.1)
      plan.push([Math.cos(a)*k,Math.sin(a)*k*flat])
   }
   const tall=top-foot,cut=turn+r(0,TAU),bevel=Math.min(tall*.16,wide*r(.14,.34)),waist1=r(.3,.6),wedge=Math.min(tall*.34,wide*r(.35,1.15))
   const slant=(x:number,z:number)=>(Math.cos(cut)*x+Math.sin(cut)*z)/wide
   const rows:[number,number,number][]=[[top,.8,0],[top-bevel,1,.05],[top-tall*waist1,r(.96,1.05),.4],[foot+wedge,r(.86,.97),.78],[foot,r(.42,.72),1]]
   const p=new V(),c=new T.Color()
   const point=(x:number,z:number,row:number,u:number,shade:number)=>{
      const [y,s,v]=rows[row],low=row>=3?.5*wide*slant(x,z)*(row===3?.8:1):row===0?.12*wide*slant(x,z):0
      p.set(x*s,y+low,z*s).addScaledVector(lean,top-y).add(at).setY(y+low)
      return b.point(p,c.setScalar(shade),u,v,mix(.96,.62,v),id,moss*smooth(.75,.05,v))
   }
   for(let i=0;i<sides;i++){
      const [x0,z0]=plan[i],[x1,z1]=plan[(i+1)%sides],k=b.count,shade=tint*r(.86,1.1)
      for(let j=0;j<rows.length;j++){point(x0,z0,j,-1,shade);point(x1,z1,j,1,shade)}
      for(let j=0;j<rows.length-1;j++)b.quad(k+2*j,k+2*j+1,k+2*j+3,k+2*j+2)
   }
   const k=b.count
   for(const [x,z] of plan)point(x,z,0,0,tint*1.06)
   for(let i=1;i<sides-1;i++)b.triangle(k,k+i+1,k+i)
}
function gate(x:number,n:number,top:number,foot:number,pad:number){
   return Math.abs(x-mouth.x)<mouth.wide+pad&&n<-20&&top>mouth.y-.4&&foot<mouth.y+mouth.high+.5
}
function pillars(s:Isle,b:Draft,r:Dice){
   const girth=TAU*Math.sqrt((s.w*s.w+s.d*s.d)/2),wide=clamp(Math.min(s.w,s.d)*.135,.7,3)*(s.far?1.5:1)
   const tiers=s.far?[0,.24,.52,.78]:[0,.15,.32,.5,.68]
   const at=new V(),lean=new V(),q:[number,number]=[0,0]
   tiers.forEach((v,t)=>{
      const share=waist(v),size=wide*(1-.34*v)*(s.far?1.1:1),count=Math.max(4,Math.round(girth*share/(size*1.62)))
      for(let i=0;i<count;i++){
         const a=(i+.5*(t%2)+r(-.22,.22))*TAU/count,deep=drop(s,a)
         onCap(s,a,share*r(.93,1.005)-size*.55/Math.max(s.w,s.d),q)
         const lip=t?s.y-.3-v*deep+r(-.05,.05)*deep:cap(s,...onCap(s,a,.985),.05)-r(.12,.42)
         const long=deep*r(.16,.31)*(t?1:1.15)+size*.7,k=r(.78,1.22)*size
         if(s===heart&&(gate(q[0],q[1],lip,lip-long,k)||!t&&q[1]<-22&&q[0]>11&&q[0]<17.6))continue
         at.set(q[0],0,-q[1])
         lean.set(s.x-q[0],0,-(s.n-q[1])).normalize().multiplyScalar(r(.05,.22)+.2*v)
         pillar(b,at,lip,lip-long,k,lean,r,t?.32*smooth(.4,0,v):1,r(),mix(1.04,.82,v)*r(.9,1.08))
      }
   })
   // Teeth at the bottom of the cone.
   const teeth=s.far?3:Math.max(4,Math.round(Math.min(s.w,s.d)*.34))
   for(let i=0;i<teeth;i++){
      const a=i*2.4+r(-.4,.4),f=i?r(.12,.36):.02,deep=drop(s,a)
      onCap(s,a,f,q)
      at.set(q[0],0,-q[1]);lean.set(s.x-q[0],0,-(s.n-q[1])).normalize().multiplyScalar(.1)
      pillar(b,at,s.y-.62*deep,s.y-deep*r(.94,1.12)*(1-.4*f),wide*r(1.05,1.6),lean,r,0,r(),.84)
   }
}
// The rock behind the blocks, so that no gap ever shows the sky. From below one
// looks right at it: it is split in upright ridges as well, every side of its own tone.
function kernel(s:Isle,b:Draft){
   const sides=2*(s===heart?60:s.far?11:22),rows=9,q:[number,number]=[0,0],c=new T.Color(),r=rng(Math.round(s.seed*577)+3),bitten=new Set<V>(),wide=s===heart?[.93,.97]:[.87,.94]
   const lines=Array.from({length:sides},(_,i)=>{
      const a=(i+r(-.28,.28))*TAU/sides,out=i%2?mix(wide[0],wide[1],r()):wide[0]*r(.98,1.01),slip=r(-.35,.35)
      return Array.from({length:rows+1},(_,j)=>{
         const v=j&&j<rows?(j+slip)/rows:j/rows
         onCap(s,a,waist(v)*out,q)
         const p=new V(q[0],s.y-.55-v*drop(s,a)*.86,-q[1])
         // A brook digs deeper than that, and must not lay it bare.
         if(!s.far)for(const [dx,dn] of [[0,0],[1.1,0],[-1.1,0],[0,1.1],[0,-1.1]]){const x=q[0]+dx,n=q[1]+dn,e=inset(s,x,n);if(e>.12)p.y=Math.min(p.y,cap(s,x,n,e)-.3)}
         // The mouth of the hollows is bitten out of the south face.
         if(s===heart&&Math.abs(q[0]-mouth.x)<mouth.wide+.45&&q[1]<-20&&p.y>mouth.y-1&&p.y<mouth.y+mouth.high+.9)bitten.add(p)
         return {p,v}
      })
   })
   lines.forEach((l,i)=>{
      const m=lines[(i+1)%sides],k=b.count,id=r(),tone=r(.74,.98)
      for(let j=0;j<=rows;j++)for(const [o,u] of [[l[j],-1],[m[j],1]] as const)b.point(o.p,c.setScalar(tone),u,o.v,mix(.8,.58,o.v),id,0)
      // One can look through it into the hall. Its edge stays in the rock.
      for(let j=0;j<rows;j++)if(![l[j],m[j],l[j+1],m[j+1]].some(o=>bitten.has(o.p)))b.quad(k+2*j,k+2*j+1,k+2*j+3,k+2*j+2)
   })
}
export function crags(u:Fields){
   const root=new T.Group(),mat=cliff(u)
   root.name='Crags'
   for(const s of isles){
      const b=new Draft(),r=rng(Math.round(s.seed*971))
      pillars(s,b,r);kernel(s,b)
      const m=b.mesh(mat,'Crag '+s.id)
      if(s.far)m.userData.noClip=m.userData.noShade=true
      root.add(m)
   }
   return root
}

// The same isle for a shoulder: one smooth side that only leans inwards on
// its way down. The blocks one sees have ledges on which a child would be
// stranded. Whoever slips off an isle must fall free.
export function hull(s:Isle){
   const b=new Draft(),seg=Math.max(28,Math.round(Math.max(s.w,s.d)*3.4)),rows=12,q:[number,number]=[0,0],c=new T.Color(),p=new V()
   for(let j=0;j<=rows;j++)for(let i=0;i<=seg;i++){
      const a=(i%seg)*TAU/seg,v=j/rows
      onCap(s,a,(waist(v)+.03)*(1-.22/Math.min(s.w,s.d)),q)
      const y=j?s.y-.3-v*drop(s,a):cap(s,...onCap(s,a,.985),.05)-.16
      b.point(p.set(q[0],y,-q[1]),c)
   }
   const near=(k:number)=>{const x=b.p[3*k],y=b.p[3*k+1],n=-b.p[3*k+2];return s===heart&&Math.abs(x-mouth.x)<mouth.wide+1.5&&n<-20&&y<mouth.y+mouth.high+3.2&&y>mouth.y-3.2}
   for(let j=0;j<rows;j++)for(let i=0;i<seg;i++){
      const k=j*(seg+1)+i,m=k+seg+1
      if(near(k)&&near(k+1)||near(m)&&near(m+1))continue
      b.quad(k,k+1,m+1,m)
   }
   return b
}

// Roots that grew through the rock and found nothing below but air.
export function rootlet(b:Draft,at:V,way:V,long:number,thick:number,young:number,r:Dice,tint:T.Color){
   const line=[ring(at.clone(),thick)],p=at.clone(),d=way.clone(),steps=Math.max(4,Math.round(long/Math.max(.6,thick*4.4))),l=long/steps
   for(let i=1;i<=steps;i++){
      const f=i/steps
      d.x+=r(-.42,.42);d.z+=r(-.42,.42);d.y=mix(d.y,-1.05,.2)+r(-.2,.14)
      d.normalize()
      p.addScaledVector(d,l)
      line.push(ring(p.clone(),thick*(1-f)**.72+.008))
      if(young&&f>.22&&f<.86&&r()<.5){
         const w=d.clone();w.x+=r(-1.1,1.1);w.z+=r(-1.1,1.1);w.y+=r(-.25,.5)
         rootlet(b,p.clone(),w.normalize(),long*r(.26,.55),thick*(1-f)**.72*.68,young-1,r,tint)
      }
   }
   sweep(b,line,tint,{sides:young>1?7:young?5:4,divisions:Math.round(steps*1.5),cavity:.62,from:9,ribs:young?(a,v)=>1+.14*Math.sin(3*a+v*5):undefined})
}
export function roots(u:Fields){
   const root=new T.Group(),mat=bark(u)
   root.name='Hanging roots'
   for(const s of isles){
      const b=new Draft(),r=rng(Math.round(s.seed*613)+7),count=s.far?5:Math.round(6+Math.min(s.w,s.d)*.46)
      const q:[number,number]=[0,0],tint=new T.Color(0x93694d),size=Math.min(s.w,s.d)
      for(let i=0;i<count;i++){
         const a=(i+r(-.3,.3))*TAU/count,v=r(.04,.34)
         if(s===heart&&Math.abs(Math.atan2(Math.sin(a+Math.PI/2),Math.cos(a+Math.PI/2)))<.42)continue
         onCap(s,a,waist(v)*1.015,q)
         const at=new V(q[0],s.y-.5-v*drop(s,a),-q[1]),out=new V(q[0]-s.x,0,-(q[1]-s.n)).normalize()
         const back=at.clone().addScaledVector(out,-size*.09);back.y+=size*.05
         const thick=clamp(size*r(.02,.036),.1,.62)
         out.y=r(-.35,.35)
         sweep(b,[ring(back,thick*1.3),ring(at,thick*1.05)],tint,{sides:6,from:9})
         rootlet(b,at,out.normalize(),size*r(.42,.86)+1.2,thick*1.05,s.far?1:2,r,tint)
      }
      // They come out of the rock, and never up through the grass.
      for(let i=0;i<3*b.count;i+=3){
         const x=b.p[i],n=-b.p[i+2],e=inset(s,x,n)
         if(e>.12)b.p[i+1]=Math.min(b.p[i+1],cap(s,x,n,e)-.06-.5*Math.min(.5,e))
      }
      const m=b.mesh(mat,'Roots '+s.id)
      m.userData.noClip=true
      if(s.far)m.userData.noShade=true
      root.add(m)
   }
   return root
}
