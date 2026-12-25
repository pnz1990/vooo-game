import {TAU} from '../../src/math'
import type {Road} from '../../src/gameplay/atlas'

// What every painted chart needs: a survey of the land itself, roads, round
// marks, names one can read on any ground, a compass and a double frame.
export type Pen=CanvasRenderingContext2D
export type Tint=readonly [r:number,g:number,b:number]
export interface Sheet{mapX(east:number):number;mapY(north:number):number}
export interface Dyes{ink:string;paper:string}
export const page=930
/** Asks the land for its colour, a third of a point at a time. */
export function survey(c:Pen,colour:(u:number,v:number,out:[number,number,number])=>void,fine=3){
   const size=Math.round(page/fine),tile=document.createElement('canvas'),out:[number,number,number]=[0,0,0]
   tile.width=tile.height=size
   const pen=tile.getContext('2d')!,bits=pen.createImageData(size,size)
   for(let j=0;j<size;j++)for(let i=0;i<size;i++){
      colour(i*fine,j*fine,out)
      const k=(i+j*size)*4
      for(let q=0;q<3;q++)bits.data[k+q]=out[q]
      bits.data[k+3]=255
   }
   pen.putImageData(bits,0,0)
   c.imageSmoothingEnabled=true
   c.drawImage(tile,0,0,page,page)
}
export function road(c:Pen,sheet:Sheet,line:Road,tint:string,width:number,dash:number[]=[]){
   c.beginPath()
   line.forEach(([x,n],i)=>i?c.lineTo(sheet.mapX(x),sheet.mapY(n)):c.moveTo(sheet.mapX(x),sheet.mapY(n)))
   c.strokeStyle=tint;c.lineWidth=width;c.setLineDash(dash);c.stroke();c.setLineDash([])
}
export function dot(c:Pen,x:number,y:number,r:number,tint:string){c.fillStyle=tint;c.beginPath();c.arc(x,y,r,0,TAU);c.fill()}
export function name(c:Pen,{ink,paper}:Dyes,text:string,x:number,y:number,font='bold 23px Georgia, serif',align:CanvasTextAlign='center'){
   c.textAlign=align;c.font=font;c.lineWidth=6;c.strokeStyle=ink;c.fillStyle=paper
   c.strokeText(text,x,y);c.fillText(text,x,y)
}
export function mark(c:Pen,{ink,paper}:Dyes,x:number,y:number,tint:string,sign=''){
   dot(c,x+1,y+2,19,'#1b0d1093');dot(c,x,y,17,paper);dot(c,x,y,14.5,ink);dot(c,x,y,12.6,tint)
   if(sign){c.textAlign='center';c.font='bold 19px Georgia, serif';c.fillStyle=paper;c.fillText(sign,x,y+7)}
}
export function compass(c:Pen,{ink,paper}:Dyes,x:number,y:number,other:string){
   c.save();c.translate(x,y)
   for(let i=0;i<8;i++){
      c.rotate(Math.PI/4)
      c.fillStyle=i%2?paper:other
      c.beginPath();c.moveTo(-6,0);c.lineTo(0,i%2?-38:-24);c.lineTo(6,0);c.fill()
   }
   dot(c,0,0,5,ink);dot(c,0,0,3,paper)
   c.textAlign='center';c.fillStyle=paper;c.font='bold 17px Georgia, serif';c.fillText('N',0,-46);c.restore()
}
export function frame(c:Pen,tint:string){
   c.strokeStyle=tint;c.lineWidth=2;c.strokeRect(12,12,906,906)
   c.lineWidth=1;c.strokeRect(17,17,896,896)
}
