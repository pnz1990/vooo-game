import {clamp,fbm,mix,noise,smooth} from '../../src/math'
import {begin,compass,frame,mark,name,road,survey,type Dyes} from '../../shell/ui/cartography'
import {three} from '../game/errands'
import {canes,stumps} from '../parts/roll'
import {comb,ground,inlet,meadow,nod,outside,roads,roll,stage} from '../stage/land'
import {clouds} from '../parts/climb'
import {stars} from '../parts/mobile'
import {fold,houses} from '../stage/village'
import type {Run} from '../game/run'

// Drawn after the land itself, and it came out with four corners. Whoever drew it thought the paper was to blame.
const scale=5.05
export const mapX=(east:number)=>465+east*scale
export const mapY=(north:number)=>470-north*scale
const dyes:Dyes={ink:'#3a1c40',paper:'#ffe9e4'}
const moss=[[132,84,122],[238,178,196]],mint=[[92,138,132],[180,222,198]],water=[[150,82,128],[236,166,190]],rock=[[82,58,84],[170,132,140]]
export function drawChart(canvas:HTMLCanvasElement,run:Run){
   const c=begin(canvas)
   survey(c,(u,v,out)=>{
      const x=(u-465)/scale,n=(470-v)/scale,e=outside(x,n),wash=.90+.16*fbm(x*.10,n*.10,3)+.05*noise(x*1.7,n*1.7)
      if(e>9){for(let q=0;q<3;q++)out[q]=[58,38,64][q]*wash;return}
      const y=ground(x,n),light=clamp((ground(x+.8,n)-y)*.16+(y-ground(x,n-.8))*.13,-.30,.30),contour=smooth(.12,.02,Math.abs(((y/2.4+100)%1)-.5))*.10*Number(y>1)
      if(y<.05){const f=smooth(-2.4,-.1,y),ripple=.05*Math.sin((Math.hypot(x-stage.x,n-stage.n)+3*noise(x*.1,n*.1))*1.9);for(let q=0;q<3;q++)out[q]=mix(water[0][q],water[1][q],clamp(f*.86+ripple*(1-f)))*wash;return}
      const high=smooth(5.5,10,y),green=smooth(.5,.64,fbm(x*.07+3,n*.07+8,2)),tuft=noise(x*.62+9,n*.62),k=clamp(.52+light*1.4+.5*(tuft-.5))
      for(let q=0;q<3;q++)out[q]=mix(mix(mix(moss[0][q],moss[1][q],k),mix(mint[0][q],mint[1][q],k),green*.8),mix(rock[0][q],rock[1][q],k),high)*wash*(1+light*.6-contour)
   })
   for(const o of Object.values(roads)){road(c,{mapX,mapY},o.road,'#3a1c40b0',9);road(c,{mapX,mapY},o.road,'#d49a78',6.2);road(c,{mapX,mapY},o.road,dyes.paper,3.4)}
   // The hill, with its stumps, and the keys, in their places.
   c.strokeStyle='#3a1c40dd';c.lineWidth=2.4;c.fillStyle='#f3b4c8'
   const x0=mapX(roll.x-roll.r),y0=mapY(roll.to),w=roll.r*2*scale,h=(roll.to-roll.from)*scale;c.beginPath();c.roundRect(x0,y0,w,h,16);c.fill();c.stroke()
   c.fillStyle='#c98050';for(const [z,a] of stumps)if(Math.cos(a)>.1){c.beginPath();c.arc(mapX(roll.x+Math.sin(a)*roll.r*.94),mapY(roll.from+z),2.7,0,7);c.fill()}
   c.fillStyle='#d8405f';canes.forEach((o,i)=>{if(!run.journal.flags.has('cane'+i)){c.beginPath();c.arc(mapX(o.x),mapY(o.n),4.6,0,7);c.fill();c.stroke()}})
   for(let i=0;i<comb.count;i++){c.fillStyle=['#f0a0b6','#f2b09c','#f0cc88','#dcda90','#a2d8ae','#90d0dc','#9ab4ec','#c0a2ea'][i];c.beginPath();c.roundRect(mapX(comb.x+i*comb.wide)+1.2,mapY(-41.7+8.7-.52*i),comb.wide*scale-2.4,(8.7-.52*i)*scale,4);c.fill();c.stroke()}
   // Five nightcaps, a ring of posts, seven stars once somebody has told of them, and the clouds one can climb.
   for(const h of houses){const x=mapX(h.x),y=mapY(h.n),r=h.r*9.4;c.fillStyle='#'+h.wall.toString(16);c.beginPath();c.arc(x,y,r,0,7);c.fill();c.stroke();c.fillStyle='#'+h.cap.toString(16);c.beginPath();c.moveTo(x-r,y-1);c.quadraticCurveTo(x-r*.3,y-r*2.1,x+h.lean*r*1.25,y-r*1.15);c.quadraticCurveTo(x+r*.7,y-r*.5,x+r,y-1);c.closePath();c.fill();c.stroke()}
   c.save();c.setLineDash([2,5]);c.lineWidth=3.4;c.beginPath();c.arc(mapX(fold.x),mapY(fold.n),fold.r*scale,0,7);c.stroke();c.restore()
   const know=run.journal.flags;if(know.has('met:nonpareil')||run.mobile.done)stars.forEach((q,i)=>mark(c,dyes,mapX(q.x),mapY(-q.z),run.mobile.done||run.mobile.left[i]>0?'#f0a23c':'#a08a6a','★'))
   if(run.errands.known().some(e=>e.id==='clouds'))for(const q of clouds){c.fillStyle='#fff2f6e0';c.lineWidth=1.6;c.beginPath();for(const [a,b,r] of [[-.5,.1,.62],[.5,.1,.62],[0,-.35,.72]] as const){c.moveTo(mapX(q.x)+(a+r)*q.r*scale,mapY(q.n)+b*q.r*scale);c.arc(mapX(q.x)+a*q.r*scale,mapY(q.n)+b*q.r*scale,r*q.r*scale,0,7)}c.fill()}
   const small='italic 19px Georgia, serif'
   name(c,dyes,'The Rolling Hill',mapX(roll.x),mapY(24.5));name(c,dyes,'The Singing Steps',mapX(50),mapY(-46));name(c,dyes,'Nod',mapX(nod.x),mapY(nod.n-7));name(c,dyes,'The Meadow',mapX(meadow.x),mapY(meadow.n+6))
   name(c,dyes,'The Coil',mapX(-62),mapY(45));name(c,dyes,'The Great Fall',mapX(4),mapY(44),small);name(c,dyes,'The Landing',mapX(0),mapY(-19),small);name(c,dyes,'The Keyhole',mapX(0),mapY(-52),small)
   const at={hill:[-54,20.5],steps:[62.8,-31],coil:[-64,36]} as const
   for(const [id] of three)mark(c,dyes,mapX(at[id][0]),mapY(at[id][1]),run.great.has(id)?'#f0a23c':'#7a4a90','✦')
   mark(c,dyes,mapX(stage.x),mapY(stage.n),run.great.all?'#f0a23c':'#7a4a90','♪')
   c.fillStyle=dyes.paper;c.textAlign='center';c.font='bold 28px Georgia, serif';c.fillText('C O T T O N   C A N D Y   C A V E R N S',465,824);c.fillStyle='#ffc6dc';c.font='italic 20px Georgia, serif';c.fillText('Lantern Lullaby',465,856)
   compass(c,dyes,92,98,'#d87aa6');frame(c,'#ffd0dc9e');void inlet
}
