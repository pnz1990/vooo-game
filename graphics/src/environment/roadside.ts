import * as T from 'three'
import { V, TAU, rng } from '../math'
import { Draft } from '../art/mesh'
import { Carpenter,joinery } from '../art/joinery'
import { loft,oval,axes } from '../art/loft'
import { blade,flower } from '../art/petals'
import { petal,piping } from '../cast/form'
import { celPaint } from '../cast/paint'
import type { Fields } from '../render/field'

const walnut=0x744325,flax=0xf4c669,cream=0xfff3c8,brass=0xf4a643,indigo=0x1e4865,slate=0x293a49

function woodSign(u:Fields,n:number){
 const board=new Carpenter(87381+n),marks=new Draft(),root=new T.Group()
 board.beam(new V(0,-.28,0),new V(.024,.982,0),.063,.065,walnut)
 board.lash(new V(.009,.516,0),.079,.012,4)
 board.beam(new V(-.377,.63,.093),new V(.38,.663,.093),.034,.086,0xb66f33,.031,1.03)
 board.beam(new V(-.412,.805,.09),new V(.369,.821,.09),.036,.082,0x955527,-.021,1.04)
 for(const side of [-1,1])for(const y of [.65,.8]){
    oval(marks,new V(.304*side,y+.015*side,.134),.015,.015,.011,slate,{segments:8,steps:4})
 }
 const ink=(a:number,h:number,x:number,y:number,r=.016)=>piping(marks,[new V(a,.724+h,.139),new V(x,.724+y,.139)],r,cream)
 // 0 right, 1 stomp, 2 jump twice, 3 left, 4 both ways, 5 three seals.
 if(n===0||n===3||n===4){
    const way=n===3?-1:1
    ink(-.164*way,-.011,.171*way,.007,.021)
    for(const s of n===4?[1,-1]:[way]){ink(.171*s,.007,.067*s,.101,.022);ink(.171*s,.007,.086*s,-.094,.022)}
 }else if(n===5){
    for(const x of [-.19,0,.19])for(let i=0;i<8;i++){
       const a=i*TAU/8,c=a+TAU/8
       ink(x+.058*Math.sin(a),.058*Math.cos(a),x+.058*Math.sin(c),.058*Math.cos(c),.017)
    }
 }else{
    const arrows=n===1?[0]:[-.114,.114]
    for(const x of arrows){
       const s=n===1?-1:1
       ink(x,-s*.099,x,s*.094,.022);ink(x,s*.101,x-.085,-s*.003);ink(x,s*.101,x+.085,-s*.003)
    }
 }
 flower(marks,new V(-.16,.057,.13),new V(-.1,.71,.63).normalize(),.088,9,0xd48430,0xffde7a,.17,.983)
 root.add(board.mesh(joinery(u),'Fingerpost'),marks.mesh(celPaint(u,'add=base*.271;'),'Waymark'))
 root.rotation.y=-.32
 return root
}

export function lanternKit(u:Fields){
 const wood=new Carpenter(629),body=new Draft(),flame=new Draft(),halo=new Draft()
 wood.beam(new V(0,-.49,0),new V(0,.911,0),.148,.141,walnut,.087,.774)
 wood.lash(new V(0,.311,0),.167,.026,4.91)
 loft(body,[[-.11,.315,.315],[.03,.282,.282],[.1,.233,.233],[.142,.177,.177]],0x776758,{segments:8,steps:1})
 loft(body,[[.654,.14,.14],[.676,.177,.177],[.771,.177,.177],[.791,.166,.166],
    [.866,.312,.312],[.914,.313,.313],[.969,.227,.227]],indigo,{segments:8,steps:1})
 loft(body,[[.759,.18,.18],[.793,.183,.183],[.8,.169,.169]],brass,{segments:8,steps:1})
 loft(flame,[[.936,.133,.133],[.983,.202,.202],[1.169,.233,.233],[1.291,.199,.199],[1.351,.147,.147]],0xffce6a,
   {segments:8,steps:2,pigment:(c,_a,y)=>c.multiplyScalar(1.42-Math.abs(y-1.132)*3.78)})
 for(let i=0;i<8;i++){
    const a=i*TAU/8
    piping(body,[.974,1.086,1.171,1.291,1.362].map((y,j)=>{
      const w=[.209,.235,.244,.211,.179][j]
      return new V(w*Math.sin(a),y,w*Math.cos(a))
    }),.0127,slate,6)
 }
 loft(body,[[1.296,.171,.171],[1.306,.348,.348],[1.363,.316,.316],[1.457,.198,.198],[1.598,.087,.087],[1.627,0,0]],indigo,
    {segments:8,steps:2,deform:(p,a,y)=>{p.y+=.093*Math.cos(a*4)*Math.max(1.445-y,0)}})
 loft(body,[[1.306,.349,.349],[1.329,.348,.348],[1.344,.311,.311]],brass,{segments:8})
 for(let i=0;i<3;i++){
    const a=i*TAU/3
    petal(body,new V(0,1.476,0),new V(.127*Math.sin(a),1.805,.127*Math.cos(a)),new V(.063*Math.cos(a),0,-.063*Math.sin(a)),flax,new V(.047*Math.sin(a),.114,.047*Math.cos(a)))
 }
 oval(halo,new V(0,1.74,0),.072,.11,.072,cream)
 const post=wood.mesh(joinery(u),'Hearth post'),copper=body.mesh(celPaint(u),'Copper and slate')
 const glass=flame.geometry(),bud=halo.geometry()
 return ()=>{
   const root=new T.Group()
   const lit={value:0}
   const wick=celPaint(u,'add=base*vec3(1.7,.918,.23)*(.87+1.4*lit+.14*sin(t*3.7));rim=.116;',{lit})
   wick.fragmentShader='uniform float lit;\n'+wick.fragmentShader
   const pane=new T.Mesh(glass,wick),bloom=new T.Mesh(bud,wick)
   pane.name='Lantern glass';bloom.name='Candle bud'
   root.add(post.clone(),copper.clone(),pane,bloom)
   root.userData.lit=lit
   return root
 }
}
function lantern(u:Fields){return lanternKit(u)()}

function spring(u:Fields){
 const b=new Draft(),dots=new Draft(),root=new T.Group(),r=rng(27812)
 loft(b,[[-.236,.351,.319],[.041,.367,.367],[.182,.279,.277],[.391,.213,.226],[.422,.239,.247],
   [.435,.377,.393],[.479,.779,.78],[.506,.849,.848],[.561,.836,.836]],0xffdf97,
 {segments:54,steps:2,pigment:(c,a,y)=>c.multiplyScalar(.78+.139*Math.cos(a*25)+.22*Math.cos(y*10))})
 loft(b,[[.49,.806,.806],[.505,.871,.871],[.552,.904,.904],[.607,.846,.846],
    [.691,.66,.66],[.751,.4,.4],[.77,0,0]],0xe94e29,
    {segments:56,steps:2,pigment:(c,a,y)=>c.multiplyScalar(.883+.11*Math.sin(7*a)+.26*Math.sin((y-.5)*6.04))})
 for(let j=0;j<2;j++)for(let i=0;i<(j?11:6);i++){
    const a=i*TAU/(j?11:6)+r(-.163,.163),radius=j?.713:.41
    const centre=new V(radius*Math.sin(a),j?.662:.745,radius*Math.cos(a))
    const w=r(.058,.106)
    oval(dots,centre,w,.015,w,cream,{steps:5,segments:14,rotation:axes(new V(centre.x*.594,1,centre.z*.594))})
 }
 for(let i=0;i<5;i++){
    const a=i*TAU/5
    petal(dots,new V(0,.776,0),new V(.263*Math.sin(a),.762,.263*Math.cos(a)),new V(.057*Math.cos(a),0,-.057*Math.sin(a)),cream)
 }
 for(let i=0;i<14;i++){
    const a=i*TAU/14
    blade(b,new V(0,0,0),new V(.757*Math.sin(a),.007,.757*Math.cos(a)),new V(0,.198,0),new V(.23*Math.cos(a),0,-.23*Math.sin(a)),new T.Color(0x375130),new T.Color(0xa1aa4f))
 }
 root.add(b.mesh(celPaint(u,'wrap=.172;rim=.179;'),'Spring cap'),dots.mesh(celPaint(u),'Inlaid stars'))
 return root
}

export const roadside={woodSign,lantern,spring}
