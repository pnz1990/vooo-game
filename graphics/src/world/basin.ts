import * as T from 'three'
import { Rocks, stone } from '../art/rock'
import {stage,pipPerch} from './layout'
import {V,rng,TAU,mix,fbm,noise,smooth,clamp,profile} from '../math'
import type {Fields} from '../render/field'
import {silverThreads} from './falls'
import {ground,landform,pathAt} from './land'

export interface Garden{
 center:V;rx:number;rz:number;density:number;scale:number;flower:number
}
export interface Obstacle {x:number;z:number;radius:number;bottom:number;top:number;meshed?:boolean}
export const plateau:Garden[]=[]
export const obstructions:Obstacle[]=[]

const quartz=0x89848a,limestone=0x9a9191,slate=0x747386

function span(blocks:Rocks){
 const top=[[682,306],[705,291],[727,277],[768,272],[811,282],[851,292],[875,299]]
 const inner=[[682,383],[710,389],[724,352],[733,319],[745,304],[765,295],[786,298],[802,303],[814,317],[822,352],[843,376],[883,374]]
 const face=new T.Color(limestone)
 const nu=68,ns=22,first=blocks.count
 for(let j=0;j<=nu;j++){
   const r=j/nu
   const u=mix(682,875,r)
   const crown=profile(top,u,1,.67),soffit=profile(inner,u,1,.94)
   for(let i=0;i<=ns;i++){
     const a=TAU*i/ns
     const h=Math.sign(Math.sin(a))*Math.abs(Math.sin(a))**.64
     const g=Math.sign(Math.cos(a))*Math.abs(Math.cos(a))**.7
     const rib=fbm(u*.086,3*h)
     const x=u+rib*1.47
     const v=mix(crown,soffit,.5-h*.5)+noise(u*.31,a)*1.87+rib*2.12
     const d=205+14*(r-.5)-g*(9+rib*2.9+3.32*Math.sin(8.1*r))
     blocks.point(stage(x,v,d),face,r,h*.5+.5,.67+.32*h,.53,1)
   }
 }
 blocks.join(first,ns,nu,true)
 for(const [u,v,w,h] of [[710,312,9,34],[723,339,8,29],[821,336,9,33],[857,337,16,49],[693,353,15,28],[855,316,12,31]]){
   const {x,y,z}=stage(u,v,194)
   blocks.add(x,y,z,w*.149,h*.151,4.78,{tilt:.2,size:11,moss:1,color:quartz})
 }
 plateau.push({center:stage(787,279,204),rx:11,rz:3,density:6,scale:1.09,flower:0})
}

// Each terrace has a turf core and a staggered row of vertical slabs around
// the perimeter. The same elevation anchors plant roots and tree shadows.
export function terrace(b:Rocks,x:number,z:number,h:number,rx:number,rz:number,density:number,scale:number,flower=0){
 const r=b.random
 const foot=-1.66
 const y=(foot+h)*.5,ry=(h-foot)*.5
 const pieces=Math.ceil(7+rx*.44)
 b.add(x,y,z,rx,ry,rz,{moss:1,tilt:.036,cut:.61,shape:.81,yaw:0,size:16,color:slate})
 for(let j=0;j<pieces;j++){
   const a=j*TAU/pieces+r(-.08,.08)
   const dx=Math.cos(a)*rx,dz=Math.sin(a)*rz
   const y1=h*r(.69,1.13)
   const w=Math.hypot(rx*Math.sin(a),rz*Math.cos(a))*Math.PI/pieces
   const sx=w*r(.69,1.52)
   const sz=Math.min(rx,rz)*r(.184,.399)
   b.add(x+dx*.915,(foot+y1)*.5,z+dz*.93,sx,(y1-foot)*.5,sz,{moss:r(.66,1.),size:h>10?12:8,yaw:a+Math.PI*.5+r(-.34,.34),color:r()>.6?limestone:quartz})
   if(j%2===0){
      const sy=Math.min(w,ry)*r(.1,.39)
      b.add(x+dx*1.18,sy*.13,z+dz*1.22,sy*1.45,sy,sy*.96,{size:8,moss:r(.36,1),color:slate})
   }
 }
 plateau.push({center:new V(x,h,z),rx:rx*.81,rz:rz*.83,density,scale,flower})
}

function shelves(b:Rocks){
 // Foreground islets between the mirroring column and the mouth of the falls.
 terrace(b,-4.26,-91,2.85,5.73,4.8,6,2.22)
 terrace(b,.11,-85,1.74,5.18,4.22,6,2.1)
 terrace(b,6.71,-82,.69,2.16,1.9,4,.92)
 terrace(b,1.01,-47,.64,1.88,1.59,6,.84)
 terrace(b,-19.3,-165,1.05,5.45,3.08,7,1.22)
 terrace(b,-27.6,-179,.51,4.72,3.63,4,.96)
 // Cascade wall and two levels of shoulders. Leave a notch for the river.
 terrace(b,51.92,-125,19.84,17.2,8.11,7,4.18)
 terrace(b,62.79,-124,23.33,8.42,12.,11,5.2,.17)
 terrace(b,44.11,-123,21.44,5.33,9.83,7,3.96)
 terrace(b,36.81,-126,17.68,4.8,9.14,7,3.87)
 terrace(b,69.33,-114,18.95,7.34,8.75,11,4.65,.39)
 terrace(b,62.31,-111,10.92,7.59,7.92,9,3.7)
 terrace(b,20.72,-132,7.27,10.56,11.98,12,3.54,.136)
 terrace(b,34.86,-125,4.57,8.41,8.53,7,3.47,.21)
 terrace(b,12.24,-141,3.47,14.94,13.9,13,4.2,.19)
 terrace(b,21.22,-178,23.68,18.4,10.,11,3.84)
 terrace(b,2.42,-169,13.64,10.61,10.93,9,3.32)
 terrace(b,2.5,-193,9.17,16.1,15.3,10,4.1)
 terrace(b,40.2,-174,26,15.3,15.1,10,3.31)
 terrace(b,9.23,-182,18.62,10.3,13.7,10,2.84)
 terrace(b,1.21,-215,8.5,21.15,11.36,11,3.17)
 terrace(b,-21.3,-207,3.76,12,9.63,9,2.83)
 terrace(b,-35.74,-219,4.33,12.38,7.33,10,2.65)
 span(b)
 // A saddle preserves the sun. Low slabs behind it compress with distance.
 const r=rng(32551)
 for(let i=0;i<17;i++){
    const x=-147+i*8.63
    const height=r(2.66,7.6)*(1-.56*smooth(38,5,Math.abs(x+48)))
    terrace(b,x,-233+r(-8,5),height,r(6.2,14.),r(6,13),7,r(1.7,3.5))
 }
 terrace(b,-76,-205,16.66,5.13,8.17,3,2.91)
 terrace(b,-72.27,-197,8.22,15.21,7.74,8,3.2)
 terrace(b,-61.51,-162,4.28,10.2,9.52,8,2.98)
 terrace(b,-85.88,-168,6.42,15.66,11.51,11,4.11)
 terrace(b,-88.59,-136,3.46,12.6,11.87,6,4.25)
 terrace(b,-43.52,-96,.84,4.16,4.59,4,2.24)
 terrace(b,-55.39,-79,5.45,11.2,6.84,12,3.37)
 terrace(b,-31.2,-33,3.18,8.48,6.59,7,3.39)
 terrace(b,-35.16,-22,1.83,6.68,9.84,8,3.14)
}

function channel(b:Rocks){
 const r=rng(846114)
 for(let j=0;j<=23;j++){
    const s=-j*.272
    const p=silverThreads.point(0,s)
    for(const side of [-1,1]){
      const bank=silverThreads.point(side*1.33,s)
      const x=bank.x+side*r(.22,1.99)
      b.add(x,p.y-2.61,p.z,2.54,r(2.58,4.65),2.33,{moss:1,color:quartz,size:11})
      if(j%5===0)plateau.push({center:new V(x,p.y+.14,p.z),rx:2,rz:3,density:4,scale:2.4,flower:.17})
    }
 }
 // Cut a single continuous raceway through every overlapping rocky shelf.
 for(let k=0;k<b.count;k++){
    const x=b.p[3*k],z=b.p[3*k+2]
    const d=-z-116.32, center=50.69+Math.max(-1.,d)*.584-.84*Math.sin(.269*d)
    const valid=smooth(-2.1,-.18,d)*smooth(33.,29.9,d)
    if(valid<=0||Math.abs(x-center)>7.4)continue
    const shift=valid*smooth(7.4,3.89,Math.abs(x-center))
    const y=b.p[3*k+1]
    const bed=20.62+.19*d/4.98
    b.p[3*k+1]=mix(y,Math.min(y,bed),shift)
 }
 // The bed curls underneath the sill. Intersections with the banks are wet.
 const start=b.count,stone=new T.Color(0x59636a)
 for(let j=0;j<=71;j++)for(let i=0;i<=36;i++){
    const a=(i-18)/18*1.81
    const p=silverThreads.point(a,-6.26+j*.09)
    const elevation=Math.abs(a)
    p.y+=mix(-.92,.72,smooth(.81,1.41,elevation))+.19*fbm(a*11,j*.174)
    if(j>=70)p.y-=(j-69)**3*1.26
    b.point(p,stone,i/36,elevation*.78,.73,.65,.77)
 }
 b.join(start,36,71,true)
}

function bluff(b:Rocks){
 const r=b.random
 for(let d=6.7;d<88;d+=r(.57,1.)){
   const path=pathAt(d),z=-d
   const x=path.lip-.38+r(-.25,.42)
   const y=ground(x+.87,z)
   const half=.5*(y-.1)
   if(half<.46)continue
   const widen=clamp(d/18,.41,1.7)
   b.add(x,half-.96,z,r(.58,1.37)*widen,half+r(.18,.71),r(.62,1.73)*widen,{moss:r(.52,.98),tilt:r(-.1,.1),size:11,color:r()>.4?slate:quartz})
   for(let j=0;j<2;j++)b.add(x-r(.51,1.77),r(-.32,.42),z+r(-.42,.69),r(.32,1.37),r(.44,2.81),r(.55,1.74),{size:7,color:quartz})
 }
 // Discontinuous exposed stone along the near escarpment.
 for(let x=-27;x<1;x+=r(.44,1.51)){
    const shift=r(-.27,.41),x0=x+r(-.24,.24),z=-6.74-(landform?.cape?.(x0)??0)+shift
    const h=ground(x0,z)
    b.add(x0,h*.51,z-.46,1.56,h*.49,1.1,{moss:.86,size:12,tilt:.045})
    b.add(x0,h*.37-1,z-2.2,1.31,h*.42,1.61,{moss:.58,size:9,color:slate})
    b.add(x0+r(-.53,.39),.78,z-3.68,r(.57,1.29),r(.638,1.69),1.16,{moss:.68,size:7,color:quartz})
 }
 if(!landform?.cape)return
 // And on to the west, in larger pieces the further away they are.
 const far=rng(60917)
 for(let x=-28;x>-72;x-=far(.9,1.7)*(1+(-28-x)*.022)){
    const z=-6.6-landform.cape(x)+far(-.5,.5),h=ground(x,z),w=1.5+(-28-x)*.03
    b.add(x,h*.51-.2,z-.5,w,h*.5,1.3,{moss:.86,size:10,tilt:far(-.05,.05),color:far()>.5?slate:limestone})
    b.add(x+far(-.6,.6),h*far(.22,.4)-1,z-2.4,w*.9,h*far(.3,.46),1.7,{moss:.6,size:8,color:far()>.5?slate:quartz})
    if(far()<.7)b.add(x+far(-.8,.8),.5,z-far(3.6,5.2),w*far(.4,.9),far(.6,1.9),1.3,{moss:.7,size:7,color:quartz})
 }
}

function lagoon(b:Rocks){
 const r=rng(847201)
 const add=(x:number,y:number,z:number,w:number,h:number,d:number,moss:number,size=10)=>{
   b.add(x,y,z,w,h,d,{moss,size,color:r()>.61?quartz:slate})
 }
 for(let i=0;i<259;i++){
   const x=r(-23.4,-4.47),z=r(-29,-9.32)
   const floor=ground(x,z)
   if(floor>1.8||floor<-6.6)continue
   const patch=Math.max(.065,fbm(x*.51,z*.51)+.217)
   const w=r(.067,.733)*patch
   if(w<.052)continue
   add(x,floor,z,w*r(1.1,2.),w*r(.59,1.52),w*1.25,r(.17,.76),8)
 }
 // Stepping stones flank an open sun track.
 for(const [x,z,w,h] of [[-17.31,-21.45,1.13,1.04],[-18.35,-20.26,1.24,1.12],[-17.94,-22.65,.98,.72],
    [-19.37,-23.5,.66,.66],[-10.55,-19.96,.59,.47],[-10.05,-21.69,.95,.73],[-8.96,-21.55,1.31,1.11],[-9.65,-22.65,1.24,.43],
    [-7.54,-22.1,1.2,.92],[-12.35,-19.3,.37,.31],[-15.81,-19.23,.361,.181]]){
    add(x,-.314,z,w,h,w*.83,r(.54,.95),15)
 }
}
function boulders(b:Rocks){
 const r=b.random
 const stoneAt=(x:number,z:number,w:number,h:number,d:number,moss=.57)=>{
   const y=ground(x,z)
   b.add(x,y,z,w,h,d,{moss,size:w>.45?15:9,color:r()>.53?quartz:slate})
   if(w>.32)obstructions.push({meshed:true,x,z,radius:Math.min(w,d)*.91,bottom:y-h,top:y+h})
 }
 const p=pipPerch
 b.add(p.x+.058,p.y-.289,p.z,.551,.295,.378,{moss:.38,yaw:-.11,size:19,tilt:.014,shape:.69,color:limestone})
 stoneAt(-2.61,-4.93,.743,.622,.51,.67)
 stoneAt(-2.38,-4.72,.53,.343,.46,.46)
 stoneAt(-.41,-3.48,.157,.123,.142)

 stoneAt(.42,-3.28,.174,.112,.165)
 stoneAt(3.122,-4.19,.514,.493,.564)
 stoneAt(-1.59,-2.876,.311,.162,.219)
 for(let j=0;j<86;j++){
   const d=r(8.1,76.),a=pathAt(d),side=r()>.58?1:-1
   const w=r(.18,.77)
   const x=a.x+side*(a.half+w+r(.42,4.61))
   if(x<a.lip+.37||Math.abs(x-a.x)<a.half+w*.95)continue
   if(landform?.open(x,d))continue
   stoneAt(x,-d,w,r(.43,1.16)*w,w*r(.78,1.493),r(.25,.91))
 }
}
export function basin(fields:Fields){
 const mat=stone(fields)
 const blocks=new Rocks(4182),margin=new Rocks(18136),near=new Rocks(54831)
 plateau.length=obstructions.length=0
 shelves(blocks);channel(blocks);bluff(margin);boulders(near);lagoon(near)
 near.add(3.863,ground(3.863,-14.6)-.153,-14.6,.647,.784,.696,{moss:.4,tilt:.176,size:14,color:slate})
 near.add(7.24,ground(7.24,-16.82)-.078,-16.82,.357,.386,.282,{moss:.19,tilt:.03,size:14,color:quartz})
 near.add(.017,10.332,-3.22,.243,.219,.256,{moss:.14,tilt:.16,size:15,color:slate})
 const group=new T.Group()
 group.name='Jointed cliffs'
 group.add(blocks.mesh(mat,'Limestone shelves'),margin.mesh(mat,'Lake margins'),near.mesh(mat,'Glacial erratics'))
 return group
}
