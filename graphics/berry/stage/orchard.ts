import {rng,TAU} from '../../src/math'
import {fallsClear} from './cascade'
import {woodClear} from './canopy'
import {fieldTrack,ridgeTrack,reach} from './fields'

type Seed=[x:number,north:number,height:number,blossom:number]
export function orchard(){
   const r=rng(44289)
   const stands:Seed[]=[
      [43.71,66.18,5.54,0],[46.72,65.31,3.48,.45],[50.28,61.23,6.3,1],[49.371,63.24,5.1,.14],
      [49.1,75.12,5.46,1],[51.91,76.647,4.71,.05],[58.78,69.52,6.47,.21],
      [61.39,70.386,5.21,1],[62.89,69.7,4.15,.19],[63.81,59.23,5.13,0],[57.84,60.9,5.119,.19],
      [60.741,58.6,7.93,1],[64.812,58.12,3.88,.26],[63.33,79.26,6.12,1],
      [69.85,70.68,6.66,.09],[70.81,71.78,6.329,1],[70.31,61.65,5.94,.121],
      [73.44,65.242,4.46,1],[76.381,68.65,6.38,.276],[77.716,67.83,5.614,.16],
      [82.037,68.61,6.434,.067],[83.87,69.36,5.48,1],[80.07,83.82,5.26,.41],[79.126,82.797,6.31,1],
      [80.775,85.86,5.174,.09],[86.79,71.94,4.61,.6],[88.98,74.619,5.68,.06]
   ]
   // Paint the back of the valley in uneven groups. Each group has a
   // different height rhythm and a few outliers, with clear sky between.
   for(const [cx,n,sx,sz,h,amount,pink] of [
      [44,57.4,6,5,6,9,.154],[54.41,53,7,6,5.47,12,.013],[64.6,50.33,10,7,6.677,21,.22],
      [75.91,51.45,9,8,8.5,21,.06],[86.37,59.4,5,9,6.4,16,.184],[95,69,7,7,8.43,16,.21],
      [96.4,90,8,9,7.6,14,.46],[71.11,87.61,8,6,6.9,15,.051],[55,86,5,7,6.84,9,.031],
      [87,100,7,5,7.2,13,.357],[94.08,47.1,12,8,8.18,15,.036],[112.33,65,6,12,12.6,13,.02],
      [107.27,97.77,11,9,11.83,21,.134],[85.7,37.16,16,8,10.32,24,.033]
   ]){
      const angle=r(0,TAU)
      for(let i=0;i<amount;i++){
         const a=angle+i*2.399963+r(-.18,.18),q=Math.sqrt((i+.317)/amount)
         const x=cx+sx*Math.sin(a)*q,y=n+sz*Math.cos(a)*q
         if(Math.abs(y-fieldTrack(x))<3.88||Math.abs(y-ridgeTrack(x))<3.88)continue
         if(y>53&&y<84&&(Math.abs(x-reach(y,0))<2.91||Math.abs(x-reach(y,1))<2.91))continue
         if(x<42.5&&y<66||Math.hypot(x-41.58,y-56.93)<6.82)continue
         const tree:Seed=[x,y,h*r(.54,1.14)*(1.29-.413*q),r()<pink?1:0]
         if(!woodClear(x,y)&&!fallsClear(x,y))stands.push(tree)
      }
   }
   return stands
}
