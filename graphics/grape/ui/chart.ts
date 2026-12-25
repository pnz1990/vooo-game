import {clamp,fbm,mix,noise,smooth} from '../../src/math'
import {compass,frame,mark,name,road,survey,type Dyes} from '../../shell/ui/cartography'
import {flames} from '../game/errands'
import {ground,neck,roads,tail} from '../stage/land'
import {giants} from '../stage/flora'
import {onBack,skull,spines} from '../stage/hill'
import type {Run} from '../game/run'

// Drawn after the land itself. Whoever drew it did not notice what lies in the
// middle of the lake. Whoever reads it may.
const scale=3.82
export const mapX=(east:number)=>465+east*scale
export const mapY=(north:number)=>462-north*scale
const dyes:Dyes={ink:'#2c1a3c',paper:'#ffe9bd'}
const wood=[[104,72,132],[176,120,190]],meadow=[[74,98,62],[196,196,108]],lake=[[52,58,112],[98,138,178]]
const trees=giants.map(o=>[o.x,o.n,4.6+o.girth*2] as const)
export function drawChart(canvas:HTMLCanvasElement,run:Run){
   canvas.width=canvas.height=930
   const c=canvas.getContext('2d')!,{flags}=run.journal
   c.lineCap=c.lineJoin='round'
   survey(c,(u,v,out)=>{
      const x=(u-465)/scale,n=(462-v)/scale,y=ground(x,n),b=onBack(x,n),h=Math.max(y,b),r=Math.hypot(x,n)
      const wash=.90+.16*fbm(x*.10,n*.10,3)+.05*noise(x*1.7,n*1.7)
      const east=Math.max(ground(x+.8,n),onBack(x+.8,n)),south=Math.max(ground(x,n-.8),onBack(x,n-.8)),light=clamp((east-h)*.20+(h-south)*.16,-.30,.30)
      const contour=smooth(.12,.02,Math.abs(((h/2.4+100)%1)-.5))*.10*Number(h>1)
      if(h<.05){
         // Pale where it is shallow.
         const f=smooth(-2.4,-.1,h),ripple=.05*Math.sin((r+3*noise(x*.1,n*.1))*1.9)
         for(let q=0;q<3;q++)out[q]=mix(lake[0][q],lake[1][q],clamp(f*.86+ripple*(1-f)))*wash
      }else{
         let deep=smooth(6.5,12,y)
         for(const [a,m,w] of trees)deep=Math.max(deep,.86*smooth(w,w*.72,Math.hypot(x-a,n-m)+1.3*noise(x*.9,n*.9)))
         const tuft=noise(x*.62+9,n*.62)
         for(let q=0;q<3;q++)out[q]=mix(mix(meadow[0][q],meadow[1][q],clamp(.52+light*1.4+.5*(tuft-.5))),mix(wood[0][q],wood[1][q],clamp(.38+.9*(tuft-.36)+light)),deep)*wash*(1+light*.5-contour)
      }
      const edge=smooth(108,120,Math.max(Math.abs(x),Math.abs(n)))
      for(let q=0;q<3;q++)out[q]=mix(out[q],[70,48,96][q]*wash,edge)
   })
   for(const o of Object.values(roads)){road(c,{mapX,mapY},o.road,'#2c1a3cb0',8.4);road(c,{mapX,mapY},o.road,'#c79a5e',5.8);road(c,{mapX,mapY},o.road,dyes.paper,3.2)}
   // Little signs for stones, as one draws them on maps.
   c.strokeStyle='#2c1a3ccc';c.fillStyle='#d9cfe4';c.lineWidth=2
   for(const [x,n,h] of spines){const u=mapX(x),v=mapY(n),s=3+h*1.7;c.beginPath();c.moveTo(u-s*.8,v+s*.4);c.lineTo(u+(x<0?-1:1)*s*.3,v-s*1.2);c.lineTo(u+s*.8,v+s*.4);c.closePath();c.fill();c.stroke()}
   for(let s=9.5;s<tail.length-2;s+=3.6){const p=tail.at(s);c.beginPath();c.arc(mapX(p.x),mapY(-p.z),4.6,0,7);c.fill();c.stroke()}
   void neck;void skull
   const small='italic 19px Georgia, serif'
   name(c,dyes,'The Stone Serpent',mapX(-29),mapY(-29),small);name(c,dyes,'The Leaning Stones',mapX(2),mapY(8),small);name(c,dyes,'The Nodding Rock',mapX(-14),mapY(47),small)
   name(c,dyes,'The Landing',mapX(17),mapY(-55));name(c,dyes,'Lantern Falls',mapX(-66),mapY(-19));name(c,dyes,'Village of the Elders',mapX(-50),mapY(63));name(c,dyes,'The Shrine of Breath',mapX(8),mapY(80),small)
   name(c,dyes,'The Treetops',mapX(68),mapY(60));name(c,dyes,'The Turning Court',mapX(75),mapY(-9));name(c,dyes,'Grape Terraces',mapX(57),mapY(-63));name(c,dyes,'The Dell',mapX(-52),mapY(-66),small)
   for(const [id,x,n,sign] of [['flameWater',-83,-2,'W'],['flameBreath',8,71,'N'],['flameStone',73,8,'E'],['flameLeaves',66,42,'♣']] as const)mark(c,dyes,mapX(x),mapY(n),flags.has(id)?'#f08a2c':'#5b3a80',sign)
   mark(c,dyes,mapX(0),mapY(-4),flames.every(([id])=>flags.has(id))?'#f08a2c':'#3f6a5a','♪')
   c.fillStyle=dyes.paper;c.textAlign='center'
   c.font='bold 28px Georgia, serif';c.fillText('G R A P E',790,846);c.font='bold 22px Georgia, serif';c.fillText('J U N G L E',790,876)
   c.fillStyle='#e6b9ff';c.font='italic 19px Georgia, serif';c.fillText('Vine Drum',790,902)
   compass(c,dyes,92,98,'#a071c8');frame(c,'#ffe0b09e')
}
