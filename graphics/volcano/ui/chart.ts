import {clamp,fbm,mix,noise,smooth,TAU} from '../../src/math'
import type {Road} from '../../berry/game/route'
import {areas} from '../game/route'
import {lava,relief,roomAt} from '../stage/mountain'

const scale=4.6
export const mapX=(east:number)=>452+east*scale
export const mapY=(north:number)=>826-north*scale
type Ink=CanvasRenderingContext2D
const gold='#ffe9ad',ink='#2b161b'
const low=[74,42,44],high=[214,160,108],fire=[255,128,32],pale=[255,222,130]

// The chart is inked from the terrain itself, so it can never disagree
// with the mountain. Contours every two metres, hollows in violet.
function survey(c:Ink){
   const size=310,tile=document.createElement('canvas')
   tile.width=tile.height=size
   const pen=tile.getContext('2d')!,bits=pen.createImageData(size,size)
   for(let j=0;j<size;j++)for(let i=0;i<size;i++){
      const x=(i*3-452)/scale,n=(826-j*3)/scale,y=relief(x,n),k=(i+j*size)*4
      const r=Math.hypot(x,n-90),wash=.9+.16*fbm(x*.13,n*.13,3)+.05*noise(x*1.9,n*1.9)
      const light=clamp((relief(x+.7,n)-y)*.32+(y-relief(x,n+.7))*.2,-.36,.36)
      const contour=smooth(.13,.02,Math.abs((y/2+100)%1-.5))*.12
      const f=clamp(y/38),burn=lava(x,n)>y?1:0
      const cave=roomAt(x,n,.2)?.62:0
      const far=smooth(74,104,r)
      for(let q=0;q<3;q++){
         let v=mix(low[q],high[q],f)*(1+light-contour)
         v=mix(v,[104,78,142][q]*(.7+.5*f),cave)
         v=mix(v,mix([120,34,20][q],[176,58,24][q],noise(x*.21,n*.21)),far)
         if(burn&&far<.5)v=mix(fire[q],pale[q],noise(x*.9,n*.9)**2)
         bits.data[k+q]=v*wash
      }
      bits.data[k+3]=255
   }
   pen.putImageData(bits,0,0)
   c.imageSmoothingEnabled=true
   c.drawImage(tile,0,0,930,930)
}
function path(c:Ink,road:Road,tint:string,width:number,dash:number[]=[]){
   c.beginPath()
   road.forEach((p,i)=>i?c.lineTo(mapX(p[0]),mapY(p[1])):c.moveTo(mapX(p[0]),mapY(p[1])))
   c.strokeStyle=tint;c.lineWidth=width;c.setLineDash(dash);c.stroke();c.setLineDash([])
}
function dot(c:Ink,x:number,y:number,r:number,tint:string){c.fillStyle=tint;c.beginPath();c.arc(x,y,r,0,TAU);c.fill()}
export function drawChart(canvas:HTMLCanvasElement){
   canvas.width=canvas.height=930
   const c=canvas.getContext('2d')!
   c.lineCap=c.lineJoin='round'
   survey(c)
   for(const a of areas){
      path(c,a.route,'#2b161bb0',8.6);path(c,a.route,'#c98a4c',6);path(c,a.route,gold,3.6)
      for(const b of a.branches)path(c,b,gold,2.8,[3,6.4])
   }
   c.textAlign='center'
   for(const [i,a] of areas.entries()){
      const x=mapX(a.mark[0]),y=mapY(a.mark[1]),lx=mapX(a.label[0]),ly=mapY(a.label[1])
      dot(c,x+1,y+2,19,'#1b0d1093');dot(c,x,y,17,'#ffc979');dot(c,x,y,14.5,'#4a211f');dot(c,x,y,12.6,'#b4452a')
      c.font='bold 20px Georgia, serif';c.fillStyle=gold;c.fillText(String(i+1),x,y+7)
      c.lineWidth=6;c.strokeStyle='#2b161bde';c.font='bold 23px Georgia, serif'
      c.strokeText(a.name,lx,ly);c.fillText(a.name,lx,ly)
   }
   c.fillStyle=gold
   c.font='bold 28px Georgia,serif';c.fillText('S T R A W B L A Z E',740,812)
   c.font='bold 22px Georgia,serif';c.fillText('V O L C A N O',740,843)
   c.fillStyle='#ffc178';c.font='italic 19px Georgia,serif';c.fillText('Ember Call',740,876)
   c.save();c.translate(92,94)
   for(let i=0;i<8;i++){
      c.rotate(Math.PI/4)
      c.fillStyle=i%2?gold:'#c4622f'
      c.beginPath();c.moveTo(-6,0);c.lineTo(0,i%2?-38:-24);c.lineTo(6,0);c.fill()
   }
   dot(c,0,0,5,ink);dot(c,0,0,3,gold)
   c.fillStyle=gold;c.font='bold 17px Georgia, serif';c.fillText('N',0,-46);c.restore()
   c.strokeStyle='#ffe09c9e';c.lineWidth=2;c.strokeRect(12,12,906,906)
   c.lineWidth=1;c.strokeRect(17,17,896,896)
}
