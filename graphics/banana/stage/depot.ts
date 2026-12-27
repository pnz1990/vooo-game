import {TAU,clamp,mix,smooth} from '../../src/math'
import type {Shell,Turntable} from '../../src/gameplay/round'

// The Shipping Hall: a round house for the biggest machine of the factory, with
// a dome of glass over it. Five doors lead out of it, one to every place where
// somebody waits for something good. It lies behind the big gate in the east.
export const depot={x:139,n:4.5,y:12,r:20,wall:1.4,spring:27.4,top:41,eye:4.4}
// The way in: a short vault between the gate and the round wall.
export const vault={x0:113.2,x1:119.7,half:4.62,top:19.4}
// The floor is a disc, a ring that can turn, and the ground round it.
export const inner=6.2,outer=12.2
// The gallery goes all the way round.
export const loge={r:17.2,y:20.8}
export const place=(g:number,r:number)=>({x:depot.x+Math.sin(g)*r,n:depot.n+Math.cos(g)*r})
export const west=-Math.PI/2
// Doors and windows take turns, clockwise from the gate in the west.
export const gates=[1,2,3,4,5].map(k=>{const g=west+k*TAU/6;return {g,...place(g,depot.r)}})
export const lights=[0,1,2,3,4,5].map(k=>west+(k+.5)*TAU/6)
export const portal={half:2.5,spring:14.7,top:17.2}
export const pane={half:2.7,y0:21.9,spring:25.2,top:27.9}
// Where the cables come from: four from under the gallery, over a door each,
// and the thick one from the very top.
export const apex={y:38.6}
export const sockets=[0,1,3,4].map(i=>({door:i,...place(gates[i].g,loge.r-.25),y:20.1}))
// Warm air comes up through three grates, and only when all of it is let out.
export const vents=[0,1,2].map(k=>({...place(k*TAU/3+TAU/12,14.55),y:depot.y,r:1.7,top:depot.y+17.4}))
export const domeAt=(d:number)=>d<depot.eye?depot.top+1.2:mix(depot.top,depot.spring,Math.pow(clamp((d-depot.eye)/(depot.r+depot.wall+.5-depot.eye)),2.05))
export const inDepot=(x:number,n:number,y:number,pad=0)=>{
   const d=Math.hypot(x-depot.x,n-depot.n)
   return d<depot.r+.7+pad&&y<domeAt(d)+.2&&y>depot.y-4||inVault(x,n,y,pad)
}
export const inVault=(x:number,n:number,y:number,pad=0)=>x>vault.x0-1.2-pad&&x<vault.x1&&Math.abs(n-depot.n)<vault.half+.3+pad&&y<vault.top+.6&&y>depot.y-4
export const onFloor=(x:number,n:number,r=depot.r)=>Math.hypot(x-depot.x,n-depot.n)<r
// The hill makes room for it.
export const clearing=(x:number,n:number)=>smooth(30,23.4,Math.hypot(x-depot.x,n-depot.n))

type Box=(look:'none'|'stone'|'brick',x0:number,x1:number,n0:number,n1:number,y0:number,y1:number,more?:{thin?:boolean;id?:string;when?:string;unless?:string})=>unknown
export function shippingHall(box:Box,discs:Turntable[],shells:Shell[]){
   const {x,n,y,r,wall}=depot
   shells.push({id:'depot',x,n,r:r+wall/2,t:wall,y0:-3,y1:depot.spring,gaps:[{g:west,w:Math.asin((vault.half-.12)/r),y:vault.top,y0:y-.2}]})
   discs.push({x,n,r0:outer,r1:r+.3,y,thick:1,spin:0,firm:true},{x,n,r0:0,r1:inner,y,thick:1,spin:0,firm:true},{id:'loge',x,n,r0:loge.r,r1:r+.3,y:loge.y,thick:.45,spin:0,firm:true})
   // Somebody may come down on it from the roof of the hall. Nobody stays there.
   discs.push({id:'dome',x,n,r0:0,r1:r+wall+.5,y:depot.spring,thick:.5,spin:0,top:domeAt,slick:true})
   // The vault: a floor, two sides and a ceiling.
   const {x0,x1,half,top}=vault
   box('none',x0-1.3,x1,n-half-.4,n+half+.4,y-1,y);for(const s of [-1,1])box('none',x0-.1,x1-.2,s>0?n+half:n-half-1,s>0?n+half+1:n-half,y-1,top+.6)
   box('none',x0-.1,x1-.2,n-half-1,n+half+1,top,top+.8)
   // The rail of the gallery.
   shells.push({x,n,r:loge.r+.09,t:.08,y0:loge.y,y1:loge.y+1.04,thin:true})
}
