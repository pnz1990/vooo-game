import {areas} from '../game/route'
import {closest,type Road} from '../../src/gameplay/atlas'
import {clamp,fbm,noise,TAU,rng,smooth,mix} from '../../src/math'

export const mapX=(east:number)=>246+east*5
export const mapY=(north:number)=>848-north*5
type Ink=CanvasRenderingContext2D
const gold='#fff1b9',carbon='#102e34'
const coast:Road=[[-32,-14],[-22,-3],[-8,-1],[4,6],[16,24],[24,39],[36,53],[45,66],[61,70],[84,76],[92,91],[93,101],[86,104],[70,104],[58,106]]
const islands:number[][]=[
 [-13,1,18,8],[4,-3,16,14],[15,21,9,16],[24,37,8,12],[34,54,8,14],[45,67,11,8],
 [63,69,18,11],[88,85,12,23],[94,98,14,15],[63,100,15,7],[56,119,14,8],[49,126,13,11],
 [35,136,9,9],[25,142,6,7],[16,144,5,7],[4,145,9,10],[-6,140,8,9],[-11,127,9,8],
 [-11,115,7,6],[-3,107,7,5],[1,89,14,12],[1,48,3,2],[-27,42,9,5],[-23,33,3,4],[-36,65,4,3],
 [8,132,5,4],[74,136,8,12],[109,64,9,10],[110,27,7,9],[100,51,4,6],[-36,129,3,3],
 [-5,166,8,4],[36,162,12,5],[122,112,7,11],[6,111,2,2],[-33,94,3,7]
]
const palette=['#113341','#184356','#1e6078','#33858d','#90ccad','#ead392','#8a7958','#548767','#76a364','#b9ba73','#79a15e','#4f8656','#3e7559','#446c4e','#436953','#41654c']
const rgb=palette.map(h=>[1,3,5].map(x=>parseInt(h.slice(x,x+2),16)))

// How far a point lies behind the coast, in metres. Negative is water.
export function inland(x:number,y:number){
 let bank=8.21-closest(coast,x,y)
 for(const [a,b,w,h] of islands){
    const reach=1+18/Math.min(w,h)
    if(Math.abs(x-a)>w*reach||Math.abs(y-b)>h*reach)continue
    bank=Math.max(bank,(1-Math.sqrt(((x-a)/w)**2+((y-b)/h)**2))*Math.min(w,h))
 }
 return bank
}

function topography(c:Ink){
 const tile=document.createElement('canvas')
 tile.width=tile.height=620
 const pen=tile.getContext('2d')!,bitmap=pen.createImageData(620,620)
 const r=rng(1689)
 for(let j=0;j<620;j++)for(let i=0;i<620;i++){
    const x=(i*1.5-246)/5,y=(848-j*1.5)/5
    const flow=fbm(x*.081+41,y*.081,3)
    const warp=fbm(x*.136+1,y*.136,3)
    const bank=inland(x+flow*1.68,y+warp*1.43)
    const surf=bank+flow*1.72+warp*.72+.472*fbm(x*.722,y*.72,3)
    const strata=clamp(surf<0?5+surf*(.39+.28*smooth(-8,0,surf)):5+surf*.983,0,rgb.length-1.01)
    const depth=Math.floor(strata)
    const stroke=smooth(.046,.87,strata-depth)
    const contour=smooth(.17,0,Math.abs((surf+2)%2))*(surf> -9&&surf<2?.12:.029)
    const value=.928+flow*.066+warp*.092+contour+.052*noise(x*.63,y*.74)+r(-.048,.053)
    const k=(i+j*620)*4
    for(let q=0;q<3;q++)bitmap.data[k+q]=mix(rgb[depth][q],rgb[depth+1][q],stroke)*value
    bitmap.data[k+3]=255
 }
 pen.putImageData(bitmap,0,0)
 c.drawImage(tile,0,0,930,930)
}

function path(c:Ink,road:Road,tint:string,width:number,dash:number[]=[]){
 c.beginPath()
 for(let i=0;i<road.length;i++){
    const p=road[i],q=road[i+1]
    if(!i)c.moveTo(mapX(p[0]),mapY(p[1]))
    else if(q)c.quadraticCurveTo(mapX(p[0]),mapY(p[1]),mapX((p[0]+q[0])*.5),mapY((p[1]+q[1])*.5))
    else c.lineTo(mapX(p[0]),mapY(p[1]))
 }
 c.strokeStyle=tint;c.lineWidth=width;c.setLineDash(dash);c.stroke();c.setLineDash([])
}
function patch(c:Ink,x:number,y:number,w:number,h:number,ink:string){
 c.fillStyle=ink
 c.beginPath();c.ellipse(x,y,w,h,0,0,TAU);c.fill()
}
function grown(c:Ink){
 const r=rng(61481)
 // Pointed ridges, orchard hatching, woodland rosettes and clumps of blossom.
 for(const [a,b,radius,height,count,size] of [
   [4,-2,12,10,55,8],[9,11,5,9,18,7],[19,27,6,12,35,7],[34,57,7,10,27,7],[65,70,16,8,36,7],
   [91,95,11,16,137,10],[61,101,8,6,23,7],[56,124,8,6,32,8],[36,135,9,6,15,6],
   [4,145,7,7,18,6],[-9,117,5,5,17,6],[1,89,11,9,52,8],[-28,42,4,3,16,5],[75,136,4,9,24,8]
 ]){
   for(let i=0;i<count;i++){
      const q=TAU*i*.61803,d=Math.sqrt(r(.01,1.11))
      const x=mapX(a+Math.sin(q)*radius*d),y=mapY(b+Math.cos(q)*d*height)
      const h=r(.56,1.24)*size,red=a===1||a===65||r()<.039
      patch(c,x+1,y+2,h+.9,h,'#10393299')
      patch(c,x,y,h,h,red?'#a46057':'#285442')
      const pigment=red?'#e8a47a':r()<.52?'#57884d':'#3c774e'
      patch(c,x-h*.06,y-h*.216,h*.933,h*.8,pigment)
      patch(c,x-h*.28,y-h*.46,h*.581,h*.47,red?'#fccea1':'#91aa56')
      patch(c,x-h*.37,y-h*.556,h*.332,h*.21,'#f1d48086')
   }
 }
 const ground=c.getImageData(0,0,930,930).data
 for(let i=0;i<850;i++){
    const x=r(18,912),y=r(18,912)
    if(ground[(Math.round(x)+Math.round(y)*930)*4]>64)continue
    patch(c,x,y,r(1.86,7),.737,'#a5dbcc48')
    patch(c,x+4,y+3,2.7,.7,'#a5dbcc48')
 }
}
const river:Road=[[58,134],[58,131],[52,128],[54.4,124],[51.9,119],[50.6,116],[45.5,111.4],[42.8,109]]
const ridge:Road=[[77,143],[76,137],[74,135],[75,131],[78,128]]
const delta:Road=[[58,79],[59,77],[57.6,74],[55.8,72.1],[56.5,69],[58.4,66],[56.4,63],[56,60],[54,58]]

function mountain(c:Ink,x:number,y:number,s:number){
 c.save();c.translate(mapX(x),mapY(y));c.scale(s,s)
 c.strokeStyle='#704d39';c.lineWidth=1.36;c.fillStyle='#ad8e68'
 const mass=new Path2D('M-20 13 L-11 1 -8 2 0 -14 8 2 10 0 21 13 7 10 1 13 -8 11 Z')
 c.fill(mass);c.stroke(mass)
 c.fillStyle='#44625c';c.fill(new Path2D('M0 -12 L2 4 -1 3 3 11 8 9 19 12 10 2 8 5 Z'))
 c.fillStyle=gold;c.fill(new Path2D('M-6.5 -.5 L0 -13 6 1 1 -3 0 0 -3 -2 Z'));c.restore()
}

function compass(c:Ink){
 c.save()
 c.translate(92,94)
 for(let i=0;i<8;i++){
    c.rotate(Math.PI/4)
    const length=i%2?38:24
    c.fillStyle='#66ab9e'
    c.beginPath();c.moveTo(-6,0);c.lineTo(0,-length);c.lineTo(6,0);c.fill()
    c.fillStyle=gold
    c.beginPath();c.moveTo(0,0);c.lineTo(0,-length);c.lineTo(6,0);c.fill()
 }
 c.strokeStyle=gold;c.lineWidth=1;c.beginPath();c.arc(0,0,27,0,TAU);c.stroke()
 patch(c,0,0,5,5,carbon);patch(c,0,0,3,3,gold)
 c.fillStyle=gold;c.font='bold 17px Georgia, serif';c.textAlign='center';c.fillText('N',0,-46)
 c.restore()
}

function seal(c:Ink,x:number,n:number,sun:boolean,lit:boolean){
   c.save()
   c.translate(mapX(x),mapY(n))
   const colour=sun?'#ffb441':'#98e6ff'
   patch(c,1,2,14,14,'#11243088')
   patch(c,0,0,13,13,lit?gold:carbon)
   patch(c,0,0,11.2,11.2,lit?colour:'#1b4451')
   const ink=lit?carbon:colour
   if(sun){
      for(let k=0;k<8;k++){
         c.rotate(TAU/8)
         patch(c,0,7.13,1.17,2.041,ink)
      }
      patch(c,0,0,4.5,4.5,ink)
   }else{
      patch(c,0,0,8.16,8.16,ink)
      patch(c,3.71,-2.82,6.89,6.89,lit?colour:'#1b4451')
   }
   c.restore()
}

export function drawChart(canvas:HTMLCanvasElement,seals=0){
 canvas.width=canvas.height=930
 const c=canvas.getContext('2d')!
 c.lineCap=c.lineJoin='round'
 topography(c)
 grown(c)
 for(const course of [delta,river,ridge]){
   path(c,course,'#baecce',course===river?12:6)
   path(c,course,'#3e8a95',course===river?8:3)
 }
 for(let i=0;i<6;i++){
    path(c,[[50.6+i*.35,117],[49+i*.62,112.8],[42+i*1.48,108.7]],i%2===0?'#f7ffe1':'#78c0ae',2.9)
    patch(c,mapX(42+i*1.46),mapY(108.6+Math.sin(i)),5.2,2.7,'#edffdbcf')
 }
 for(const [x,y,s] of [[39,136,1.24],[51,131,1.13],[57,134,1.42],[75,142,1.86],[118,113,1.76],
    [5,157,1.18],[72,131,.84],[8,151,1.13],[-12,129,1.14],[45,55,1.08],[107,83,1.18],
    [19,14,1.1],[26,28,1.26],[32,32,.87],[111,65,1.22],[71,60,1.13]])mountain(c,x,y,s)
 const main=areas.flatMap(a=>a.route)
 path(c,main,'#413827a3',9.6)
 path(c,main,'#b2804b',7.2)
 path(c,main,'#ffda87',4.77)
 for(const a of areas)for(const line of a.branches)path(c,line,gold,3.17,[3,6.8])
 if(seals){
    seal(c,-.722,152.771,true,!!(seals&2))
    seal(c,1.037,139.183,false,!!(seals&4))
 }
 compass(c)
 // A compass, inked place names and seven wax seals. The player's cursor
 // is a separate element so the chart only needs to be painted once.
 c.textAlign='center';c.lineJoin='round'
 c.fillStyle='#d7eed7cd';c.font='italic 28px Georgia, serif'
 c.fillText('Lake of Echoes',mapX(-14),mapY(57))
 for(const [i,area] of areas.entries()){
    const x=mapX(area.mark[0]),y=mapY(area.mark[1])
    const lx=mapX(area.label[0]),ly=mapY(area.label[1])
    patch(c,x+1,y+2,20,20,'#12393993')
    patch(c,x,y,18,18,'#ffc979');patch(c,x,y,15,15,'#512d2a');patch(c,x,y,13,13,'#994938')
    c.font='bold 21px Georgia, serif';c.fillStyle=gold;c.fillText(String(i+1),x,y+7)
    c.lineWidth=6;c.strokeStyle='#13323cde';c.font='bold 23px Georgia, serif'
    c.strokeText(area.name,lx,ly);c.fillText(area.name,lx,ly)
 }
 c.fillStyle=gold;c.textAlign='center'
 c.font='bold 30px Georgia,serif';c.fillText('B E R R Y',662,800)
 c.font='bold 22px Georgia,serif';c.fillText('I S L A N D',662,832)
 c.fillStyle='#ffc178';c.font='italic 19px Georgia,serif';c.fillText('Song of Sprouting',662,869)
 for(const x of [519,805]){
    c.fillStyle=gold;c.fillRect(x-67,816,134,1)
    c.save();c.translate(x,816);c.rotate(TAU/8);c.fillRect(-4,-4,8,8);c.restore()
 }
 c.strokeStyle='#ffe09c9e';c.lineWidth=2;c.strokeRect(12,12,906,906)
 c.lineWidth=1;c.strokeRect(17,17,896,896)
}
