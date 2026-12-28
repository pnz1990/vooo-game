import {clamp,mix,noise,smooth} from '../../src/math'
import {begin,compass,frame,road,survey,type Dyes} from '../../shell/ui/cartography'
import type {Run} from '../game/run'
import {ground,roads} from '../stage/land'

const scale=6.4
export const mapX=(east:number)=>465+east*scale
export const mapY=(north:number)=>480-north*scale
const dyes:Dyes={ink:'#2c3350',paper:'#f3f0e4'}
export function drawChart(canvas:HTMLCanvasElement,_run:Run){
   const c=begin(canvas)
   survey(c,(u,v,out)=>{
      const x=(u-465)/scale,n=(480-v)/scale,wash=.93+.1*noise(x*.4,n*.4),y=ground(x,n),light=clamp((ground(x+.8,n)-y)*.16,-.3,.3)
      const a=y<0?[70,120,160]:[176,190,160],b=y<0?[150,196,210]:[236,234,216],k=y<0?smooth(-7,0,y):smooth(0,16,y)
      for(let q=0;q<3;q++)out[q]=mix(a[q],b[q],k)*wash*(1+light)
   })
   for(const o of Object.values(roads))road(c,{mapX,mapY},o.road,dyes.paper,3.4)
   compass(c,dyes,92,98,'#5a7ab0');frame(c,'#dfe6ee9e')
}
