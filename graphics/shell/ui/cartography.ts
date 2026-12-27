import {TAU} from '../../src/math'
import type {Road} from '../../src/gameplay/atlas'

// What every painted chart needs: a survey of the land itself, roads, round
// marks, names one can read on any ground, a compass and a double frame.
export type Pen=CanvasRenderingContext2D
export interface Sheet{mapX(east:number):number;mapY(north:number):number}
export interface Dyes{ink:string;paper:string}
export interface Plot{x0:number;x1:number;n0:number;n1:number}
export const page=930
/** An empty chart of the usual size, and the pen for it. */
export function begin(canvas:HTMLCanvasElement){
   canvas.width=canvas.height=page
   const c=canvas.getContext('2d')!
   c.lineCap=c.lineJoin='round';c.textAlign='center'
   return c
}
/** A picture worked out point by point. The fourth number says how solid a point is, 255 unless told otherwise. */
export function raster(w:number,h:number,colour:(i:number,j:number,out:number[])=>void){
   const tile=document.createElement('canvas'),out=[0,0,0,255]
   tile.width=w;tile.height=h
   const pen=tile.getContext('2d')!,bits=pen.createImageData(w,h)
   for(let j=0,k=0;j<h;j++)for(let i=0;i<w;i++,k+=4){
      out[3]=255;colour(i,j,out)
      for(let q=0;q<4;q++)bits.data[k+q]=out[q]
   }
   pen.putImageData(bits,0,0)
   return tile
}
/** Asks the land for its colour, a third of a point at a time. */
export function survey(c:Pen,colour:(u:number,v:number,out:number[])=>void,fine=3){
   const size=Math.round(page/fine)
   c.imageSmoothingEnabled=true
   c.drawImage(raster(size,size,(i,j,out)=>colour(i*fine,j*fine,out)),0,0,page,page)
}
/** A line over the land. `soft` rounds its corners. */
export function road(c:Pen,{mapX,mapY}:Sheet,line:Road,tint:string,width:number,dash:number[]=[],soft=false){
   c.beginPath()
   line.forEach(([x,n],i)=>{
      const next=soft?line[i+1]:undefined
      if(!i)c.moveTo(mapX(x),mapY(n))
      else if(next)c.quadraticCurveTo(mapX(x),mapY(n),mapX((x+next[0])*.5),mapY((n+next[1])*.5))
      else c.lineTo(mapX(x),mapY(n))
   })
   c.strokeStyle=tint;c.lineWidth=width;c.setLineDash(dash);c.stroke();c.setLineDash([])
}
/** A room, a deck or a crate on a plan. */
export function box(c:Pen,{mapX,mapY}:Sheet,b:Plot,fill:string,line:string,wide=1.6){
   const x=mapX(b.x0),y=mapY(b.n1),w=mapX(b.x1)-x,h=mapY(b.n0)-y
   c.fillStyle=fill;c.fillRect(x,y,w,h)
   if(wide){c.strokeStyle=line;c.lineWidth=wide;c.strokeRect(x,y,w,h)}
}
export function dot(c:Pen,x:number,y:number,r:number,tint:string){c.fillStyle=tint;c.beginPath();c.arc(x,y,r,0,TAU);c.fill()}
export function patch(c:Pen,x:number,y:number,w:number,h:number,tint:string){c.fillStyle=tint;c.beginPath();c.ellipse(x,y,w,h,0,0,TAU);c.fill()}
/** Letters one can read on any ground: a halo first. Every island has its own two dyes for them. */
export const lettering=(ink:string,glow:string)=>(c:Pen,text:string,x:number,y:number,font:string,fill=ink,halo=glow,wide=6)=>{
   c.font=font;c.lineWidth=wide;c.strokeStyle=halo;c.strokeText(text,x,y);c.fillStyle=fill;c.fillText(text,x,y)
}
export function name(c:Pen,{ink,paper}:Dyes,text:string,x:number,y:number,font='bold 23px Georgia, serif',align:CanvasTextAlign='center'){
   c.textAlign=align;c.font=font;c.lineWidth=6;c.strokeStyle=ink;c.fillStyle=paper
   c.strokeText(text,x,y);c.fillText(text,x,y)
}
export function mark(c:Pen,{ink,paper}:Dyes,x:number,y:number,tint:string,sign=''){
   dot(c,x+1,y+2,19,'#1b0d1093');dot(c,x,y,17,paper);dot(c,x,y,14.5,ink);dot(c,x,y,12.6,tint)
   if(sign){c.textAlign='center';c.font='bold 19px Georgia, serif';c.fillStyle=paper;c.fillText(sign,x,y+7)}
}
/** Pale hands for dark ground. With `words` it is one for light paper: dark hands, and its letter in that hand. */
export function compass(c:Pen,{ink,paper}:Dyes,x:number,y:number,other:string,words?:ReturnType<typeof lettering>){
   c.save();c.translate(x,y)
   for(let i=0;i<8;i++){
      c.rotate(Math.PI/4)
      c.fillStyle=i%2?(words?ink:paper):other
      c.beginPath();c.moveTo(-6,0);c.lineTo(0,i%2?-38:-24);c.lineTo(6,0);c.fill()
   }
   dot(c,0,0,5,ink);dot(c,0,0,3,paper)
   const font='bold 17px Georgia, serif';c.textAlign='center'
   if(words)words(c,'N',0,-44,font)
   else{c.fillStyle=paper;c.font=font;c.fillText('N',0,-46)}
   c.restore()
}
export function frame(c:Pen,tint:string){
   c.strokeStyle=tint;c.lineWidth=2;c.strokeRect(12,12,906,906)
   c.lineWidth=1;c.strokeRect(17,17,896,896)
}
