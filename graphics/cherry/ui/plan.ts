import {TAU,clamp,noise} from '../../src/math'
import type {Course} from '../../src/environment/course'
import {bearing,brackets,depth,hollow,ledges,lenses,limbs,polar,roofed,slide,spot,stump,sx,sn,wall,within,buds} from '../stage/hollows'
import {vestibule} from '../stage/isles'

// The hall under the tree lies below everything else on the chart, so it has
// a round window of its own, larger than life.
export const centre=[168,752] as const,scale=5.6,rim=124
const px=(x:number)=>centre[0]+x*scale,py=(n:number)=>centre[1]-n*scale
type Ink=CanvasRenderingContext2D
const plum='#4b2a48',paper='#fff3e4'
// Where on the chart somebody in the hall or its passage is.
export function under(x:number,n:number,y:number):[number,number]|undefined{
   if(!roofed(x,n,y)&&!hollow(x,n,y))return
   const f=Math.min(1,(rim+10)/scale/Math.max(.01,Math.hypot(x,n)))
   return [px(x*f),py(n*f)]
}
function dot(c:Ink,x:number,y:number,r:number,tint:string){c.fillStyle=tint;c.beginPath();c.arc(x,y,r,0,TAU);c.fill()}
function line(c:Ink,road:Course,tint:string,width:number,dash:number[]=[]){
   c.beginPath()
   for(let s=0;s<=road.length;s+=.5){const p=road.at(Math.min(s,road.length));s?c.lineTo(px(p.x),py(-p.z)):c.moveTo(px(p.x),py(-p.z))}
   c.strokeStyle=tint;c.lineWidth=width;c.setLineDash(dash);c.stroke();c.setLineDash([])
}
function bud(c:Ink,x:number,y:number,open:boolean,tint:string){
   dot(c,x,y,10.5,plum);dot(c,x,y,8.6,open?'#ffe6a4':paper)
   c.fillStyle=open?tint:'#a08fa6'
   for(let i=0;i<5;i++){const a=i*TAU/5-Math.PI/2;c.beginPath();c.ellipse(x+Math.cos(a)*3.5,y+Math.sin(a)*3.5,3.3,2,a,0,TAU);c.fill()}
}
export function drawPlan(c:Ink,flags:Set<string>){
   const awake=flags.has('bloom')
   c.save()
   dot(c,centre[0]+2,centre[1]+4,rim+7,'#4b2a4855');dot(c,centre[0],centre[1],rim+5,paper);dot(c,centre[0],centre[1],rim+1,plum)
   const size=2*rim,shot=document.createElement('canvas')
   shot.width=shot.height=size
   const pen=shot.getContext('2d')!,bits=pen.createImageData(size,size)
   for(let j=0;j<size;j++)for(let i=0;i<size;i++){
      const x=(i-rim)/scale,n=(rim-j)/scale,r=Math.hypot(x,n),d=bearing(x,n),k=4*(i+j*size)
      if(r>wall(d,34)-.2&&!(n<-15&&Math.abs(x-vestibule.x)<vestibule.wide))continue
      const grain=.94+.12*noise(x*1.7,n*1.7)
      let ink=[88,74,84],y=0
      const pool=depth(x,n)
      if(pool>0)ink=awake?[236,150,172]:[186,112,150]
      else if(pool>-.7)ink=[122,98,92]
      else ink=awake?[126,122,86]:[92,96,88]
      // A shelf lies above, and throws a shadow on what is below it.
      for(const o of ledges){
         const e=within(o,x,n)
         if(e>0){ink=awake?[178,176,104]:[142,150,112];y=1;if(e<.35)ink=[82,60,70]}
         else if(e>-1.1&&!y)ink=ink.map(q=>q*.78)
      }
      if(n<-15&&Math.abs(x-vestibule.x)<vestibule.wide&&r>18)ink=[196,170,150]
      for(let q=0;q<3;q++)bits.data[k+q]=clamp(ink[q]*grain,0,255)
      bits.data[k+3]=255*clamp((rim-1-Math.hypot(i-rim,j-rim))/1.5)
   }
   pen.putImageData(bits,0,0)
   c.drawImage(shot,centre[0]-rim,centre[1]-rim)
   c.beginPath();c.arc(centre[0],centre[1],rim,0,TAU);c.clip()
   for(const o of limbs)if(!o.needs||flags.has('sealLight')){const fern=!!o.needs;line(c,o.road,'#43303acc',fern?8:11);line(c,o.road,fern?'#a9c07a':'#b98c68',fern?5.4:8);line(c,o.road,paper,2.2,[1,5])}
   line(c,slide,'#43303acc',12);line(c,slide,'#a3765c',9);line(c,slide,'#f3a7ae',3.4)
   for(const [d,r] of brackets){const [x,n]=polar(d,r);dot(c,px(x),py(n),6,plum);dot(c,px(x),py(n),4.6,'#e9c49a')}
   // The stump, the taproot, and what sleeps at its foot.
   dot(c,px(sx),py(sn),stump.w*scale+2,plum);dot(c,px(sx),py(sn),stump.w*scale,'#b98c68')
   dot(c,px(0),py(0),21,plum);dot(c,px(0),py(0),18.6,'#a87c5e')
   for(let i=0;i<10;i++){const a=i*TAU/10+.2;c.fillStyle=awake?(i%2?'#ffd9dc':'#f19bb0'):(i%2?'#c9879c':'#a8657f');c.beginPath();c.ellipse(px(0)+Math.cos(a)*7,py(0)+Math.sin(a)*7,awake?8:5,awake?3.6:2.8,a,0,TAU);c.fill()}
   dot(c,px(0),py(0),awake?5:3,'#ffe6a4')
   for(const o of lenses){const x=px(o.at.x),y=py(-o.at.z);dot(c,x,y,7,plum);dot(c,x,y,5.4,'#bfeee6');dot(c,x-1.6,y-1.8,1.7,'#ffffff')}
   bud(c,px(buds.sealLight.x),py(-buds.sealLight.z),flags.has('sealLight'),'#e88a3c')
   bud(c,px(buds.sealGlow.x),py(-buds.sealGlow.z),flags.has('sealGlow'),'#3f9c8a')
   for(const [id,p] of [['farLight',spot(152.4,19.6,0)],['beachLight',spot(343.5,14.5,0)]] as const){const x=px(p.x),y=py(-p.z);dot(c,x,y,5.6,plum);dot(c,x,y,4,flags.has(id)?'#ffcf6a':'#cfc0c4')}
   c.restore()
}
