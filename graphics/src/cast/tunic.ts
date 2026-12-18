import * as T from 'three'
import {Draft} from '../art/mesh'
import {loft,oval,type Lathe} from '../art/loft'
import {sweep,ring} from '../art/sweep'
import {V,TAU,profile,smooth} from '../math'
import {panel,piping} from './form'
import {celPaint,weave,softSkin} from './paint'
import type {Fields} from '../render/field'
import type {Rig} from './rig'
import {coat,silk,cream,indigo,hem} from './costume'

const leather=0x80502f,lining=0x472c20,brass=0xe3a358
const outline:Lathe[]=[
 [.455,.184,.153,0,.002],[.484,.181,.149,0,.002],[.516,.174,.142,0,.001],
 [.583,.156,.127,0,-.003],[.635,.132,.112,0,-.004],[.681,.126,.104],
 [.714,.129,.111,0,.004],[.773,.138,.115,0,.007],[.826,.144,.117,0,.005],
 [.868,.155,.117,0,.002],[.913,.157,.111],[.941,.141,.099],[.968,.071,.072],[.984,.047,.056]
]
const pattern=outline.map(([y,w,d,,z])=>[y,w,d,z||0])
function drape(p:V,a:number,y:number){
 const q=y-.5
 const folds=.0053*Math.cos(a*7.+q*.681)+.00293*Math.sin(a*12.-y*4.36)
 const pleats=.012*Math.sin(a*5.+q*2.66)*smooth(.648,.45,y)
 const tuck=.00394*Math.sin(y*99.+Math.sin(a*5.)*1.16)*Math.exp(-((y-.693)**2)*262.)
 const crease=folds+pleats+tuck
 p.x+=Math.sin(a)*crease
 p.z+=Math.cos(a)*crease
 p.y+=Math.sin(a*4.36-.33)*.0032+.0091*Math.cos(a+.512)*smooth(.65,.45,y)
}
function shell(a:number,y:number,out=0){
 const w=profile(pattern,y,1,.98),d=profile(pattern,y,2,.97)
 const p=new V(Math.sin(a)*(w+out),y,Math.cos(a)*(d+out)+profile(pattern,y,3,.95))
 drape(p,a,y)
 return p
}
function band(b:Draft,low:number,high:number,paint:number,offset:number){
 const width=68,k=b.count,c=new T.Color(paint)
 for(let j=0;j<=3;j++)for(let i=0;i<=width;i++){
    const a=TAU*(i/width-.5)
    const y=low+(high-low)*j/3
    b.point(shell(a,y,offset+(j%3?.0011:0)),c,i/width,j/3,.96)
 }
 b.join(k,width,3)
}
function crest(b:Draft,a:number,y:number,size:number){
  const c=new T.Color(silk)
  for(const side of [-1,0,1]){
    const start=b.count
    for(let j=0;j<=9;j++){
       const f=j/9,w=.46*Math.sin(Math.PI*f)**.811
       const h=.045*f*(side===0?1.13:.738)
       const turn=side*f*.217
       for(const z of [-1,0,1]){
          const p=shell(a+(turn+.106*z*w)*size,y+(h-.009*w*z*side+(side===0?.021:0))*size,.0037+.0012*w)
          b.point(p,c,z,f,1.)
       }
    }
    b.join(start,2,9)
  }
}
function strap(b:Draft,knots:V[],half:number,tint:number){
 const along=new T.CatmullRomCurve3(knots)
 const k=b.count,c=new T.Color(tint),width=new V(),azimuth=new V(0,0,1)
 const count=knots.length*5
 const seams:V[][]=[[],[]]
 for(let j=0;j<=count;j++){
    const t=j/count,p=along.getPoint(t)
    const tangent=along.getTangent(t)
    const side=new V().crossVectors(tangent,azimuth).normalize()
    if(j===0)width.copy(side)
    if(side.dot(width)<0)side.negate()
    width.lerp(side,.41).normalize()
    const n=new V().crossVectors(width,tangent).normalize()
    if(n.z*p.z<0)n.negate()
    for(let i=0;i<=4;i++){
       const f=i/2-1
       const q=p.clone().addScaledVector(width,f*half).addScaledVector(n,(1.-f*f)*.003)
       b.point(q,c.clone().multiplyScalar(i===0||i===4?.52:1),f,t,.94)
       if((i===0||i===4)&&j%2===0)seams[i===0?0:1].push(q.clone().addScaledVector(width,-f*.003).addScaledVector(n,.0029))
    }
 }
 b.join(k,4,count)
 for(const curve of seams)for(let j=0;j<curve.length-1;j+=2){
    const a=curve[j],t=a.clone().lerp(curve[j+1],.828)
    piping(b,[a,t],.00098,0xd19f61,4,1)
 }
}
export function tunic(rig:Rig,u:Fields){
 const b=new Draft(),neck=new Draft(),harness=new Draft()
 loft(neck,[[.91,.089,.07],[.962,.065,.066],[1.013,.059,.061],[1.053,.068,.068],[1.093,.087,.086]],0xf0af7d,
   {segments:27,pigment:(c,_,y)=>c.multiplyScalar(.83-.26*smooth(.988,1.06,y))})
 loft(b,[[.441,.168,.13],[.443,.182,.149],[.456,.181,.148],[.492,.173,.144],[.554,.147,.116]],cream,
   {segments:56,steps:2,deform:drape,pigment:(c,_,y)=>c.multiplyScalar(y<.456?.87:1.)})
 const robe=outline.slice(1)
 loft(b,robe,coat,{segments:68,steps:3,deform:drape,pigment:(c,a,y)=>{
    c.multiplyScalar(.97+.063*Math.cos(5.*a+y)+.103*smooth(.62,.488,y))
    if(Math.abs(a)<.08)c.lerp(new T.Color(indigo),.28)
 },mask:(a,y)=>[.81+.121*Math.cos(a*7)-.12*smooth(.86,.973,y),0,0]})
 band(b,.486,.495,0x25567f,.0016)
 band(b,.496,.499,hem,.0011)
 // Botanical motifs follow the same pattern as the fabric underneath.
 for(const a of [-2.536,-1.256,.422,1.684,2.614])crest(b,a,.55,1.12)
 for(const s of [-1,1]){
    const edge=Array.from({length:21},(_,j)=>shell(s*.069,.507+.0192*j,.003))
    piping(b,edge,.00197,0xb18b55,5,1)
 }
 for(let i=0;i<5;i++){
    const p=shell(.007,.721+.041*i,.006)
    oval(b,p,.0068,.0068,.0039,brass,{steps:5,segments:10})
 }
 band(b,.646,.693,leather,.0047)
 band(b,.642,.649,lining,.0054)
 band(b,.691,.696,lining,.0054)
 const belt=shell(.031,.67,.011)
 panel(harness,belt,.063,.049,.007,.009,.0017,brass)
 panel(harness,belt.clone().add(new V(0,0,.005)),.045,.031,.006,.006,.0017,leather)
 piping(harness,[belt.clone().add(new V(-.033,0,.009)),belt.clone().add(new V(.011,.004,.009))],.0032,brass)
 // Cross-body bag strap and the opposite instrument sling are distinct.
 strap(harness,[
   new V(.166,.609,.041),new V(.141,.692,.077),new V(.072,.758,.115),
   new V(.019,.803,.133),new V(-.042,.871,.124),new V(-.105,.929,.089),
   new V(-.125,.964,.055),new V(-.127,.976,.0),new V(-.127,.954,-.071),
   new V(-.067,.868,-.123),new V(.016,.779,-.124),new V(.103,.717,-.097),new V(.174,.663,-.079)
 ],.0187,leather)
 strap(harness,[
    new V(-.142,.668,.017),new V(-.098,.741,.089),new V(.019,.855,.132),new V(.099,.928,.082),
    new V(.121,.972,.036),new V(.112,.977,-.035),new V(.072,.904,-.102),new V(.032,.803,-.132),new V(-.071,.659,-.145)
 ],.0146,0xd1ae69)
 const clasp=new V(.018,.801,.139)
 oval(harness,clasp,.017,.017,.005,brass,{segments:18,steps:8})
 const bodyWeight=(_:number,y:number)=>y<.708?[rig.root,rig.waist,smooth(.616,.708,y)] as const:[rig.waist,rig.chest,smooth(.708,.881,y)] as const
 rig.skin(neck,celPaint(u,softSkin),'Neck',(_,y)=>[rig.chest,rig.head,smooth(.971,1.061,y)])
 // Follow the upper thighs below the belt so the linen releases over
 // the leading knee when the legs separate.
 rig.skin(b,celPaint(u,weave),'Embroidered lake coat and linen',(x,y)=>{
    if(y>.578)return bodyWeight(x,y)
    const hip=rig.limbs[x<0?0:1].hip
    return [rig.root,hip,smooth(.57,.427,y)*(.42+.42*smooth(.006,.09,Math.abs(x)))]
 })
 rig.skin(harness,celPaint(u,'rim=.193;'),'Cross-body straps and buckles',bodyWeight)
}

export function satchel(u:Fields){
 const b=new Draft(),seams=new Draft()
 loft(b,[[-.093,0,0],[-.092,.057,.043],[-.077,.083,.055],[-.045,.088,.056],[.047,.084,.052],[.08,.074,.039],[.084,.054,.029]],leather,
    {segments:32,flatten:.632,steps:2,pigment:(c,a,y)=>c.multiplyScalar(.816+.09*Math.cos(a*8)+.14*smooth(-.078,.043,y))})
 const k=b.count
 const tint=new T.Color(0x965b32)
 for(let j=0;j<=15;j++){
    const f=j/15
    const q=profile([[0,.047],[.13,.087],[.31,.094],[.46,.076],[.68,.037],[1,-.022]],f,1,.831)
    const z=profile([[0,-.048],[.13,-.041],[.31,.017],[.46,.051],[.68,.061],[1,.061]],f,1,.94)
    for(let i=0;i<=16;i++){
       const x=i/8-1
       const p=new V(.084*x,q+.026*x*x*f**4,z-.026*x**6+.007*Math.cos(x*2.971))
       b.point(p,tint,i/16,f,.97)
    }
 }
 b.join(k,16,15,true)
 const seam=Array.from({length:17},(_,i)=>new V().fromArray(b.p,(k+15*17+i)*3))
 piping(seams,seam,.0027,lining)
 for(let i=0;i<=15;i++){
   const p=seam[i],q=seam[i].clone().lerp(seam[i+1],.56)
   piping(seams,[p.clone().add(new V(0,.006,.002)),q.add(new V(0,.006,.002))],.00097,0xe2b076,4,1)
 }
 panel(seams,new V(0,-.016,.07),.026,.058,.006,.008,.0016,lining)
 oval(seams,new V(0,.001,.074),.01,.011,.004,brass,{steps:5,segments:10})
 for(const s of [-1,1]){
    const pts=[]
    for(let i=0;i<=10;i++){
       const a=i*TAU/10
       pts.push(ring(new V(.084*s,.063+.024*Math.cos(a),.017*Math.sin(a)),.003))
    }
    sweep(seams,pts,new T.Color(brass),{sides:6})
 }
 const purse=new T.Group()
 purse.name='Stitched satchel'
 purse.add(b.mesh(celPaint(u,weave),'Oiled hide'),seams.mesh(celPaint(u),'Gilt fastener'))
 return purse
}
