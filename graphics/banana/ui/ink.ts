import {TAU,fbm,mix,noise} from '../../src/math'
import {compass,dot,frame as border,lettering,survey,type Pen,type Sheet,box,type Plot} from '../../shell/ui/cartography'

// Brown ink on ochre paper: what all five plans of the factory are drawn with.
export const umber='#4a2f22',paper='#fbeccb',shut='#a98f6d'
export const words=lettering(umber,'#fbeccbe8')
export const rose=(c:Pen,x:number,y:number)=>compass(c,{ink:umber,paper},x,y,'#c0482f',words)
export const frame=(c:Pen)=>border(c,'#6f4a30aa')
export const rooms=(sheet:Sheet)=>(c:Pen,b:Plot,fill:string,line=umber,wide=1.6)=>box(c,sheet,b,fill,line,wide)
type Rgb=readonly [r:number,g:number,b:number]
/** Old paper between two tones, blotted a little and never quite even. */
export const blotted=(c:Pen,dark:Rgb,light:Rgb,wide:number,fine=3)=>survey(c,(u,v,out)=>{
   const i=u/fine,j=v/fine,f=fbm(i*wide,j*wide,4),grain=.975+.05*noise(i*.9,j*.9)
   for(let q=0;q<3;q++)out[q]=mix(dark[q],light[q],.5+f)*grain
},fine)
export function cog(c:Pen,x:number,y:number,r:number,tint:string){
   const n=Math.round(r*1.1);c.beginPath()
   for(let i=0;i<n*4;i++){const a=i/(n*4)*TAU,q=i%4<2?r+2.4:r-1.4;i?c.lineTo(x+Math.cos(a)*q,y+Math.sin(a)*q):c.moveTo(x+Math.cos(a)*q,y+Math.sin(a)*q)}
   c.closePath();c.fillStyle=tint;c.fill();c.strokeStyle=umber;c.lineWidth=1.4;c.stroke();dot(c,x,y,r*.28,umber)
}
