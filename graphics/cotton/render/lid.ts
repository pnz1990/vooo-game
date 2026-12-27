import type {Fields} from '../../src/render/field'
import {underRoof} from '../../src/render/roof'
import type {Plan} from '../../src/render/bounce'
import {noise} from '../../src/math'
import {gap,height,holes,lidAt,moon} from '../stage/lid'
import {ground,lanes,outside} from '../stage/land'

// What the cave is made of, as numbers for the light that bounces about in it.
export function caveLight(key:readonly [number,number,number]):Fields&ReturnType<typeof underRoof>{
   const sheet={x:-92,z:-62,w:184,d:124,step:1},many=sheet.w*sheet.d,land=new Float32Array(many),roof=new Float32Array(many),sun=new Float32Array(many),open=new Float32Array(many),pigment=new Float32Array(many*3)
   const lit=(x:number,n:number)=>{let s=gap(x,n)>0?1:0;for(const [a,b,r] of holes)if(Math.hypot(x-a,n-b)<r)s=.8;return s}
   for(let k=0;k<sheet.d;k++)for(let i=0;i<sheet.w;i++){
      const q=i+k*sheet.w,x=sheet.x+i+.5,n=-(sheet.z+k+.5),y=ground(x,n),up=height+2-y
      land[q]=Math.max(0,y);roof[q]=lidAt(x,n);open[q]=lit(x,n)
      // Where the sun has come through is a little further on, and a little that has lost its way is everywhere.
      sun[q]=Math.max(lit(x+key[0]*up/key[1],n-key[2]*up/key[1]),.13+.25*Math.exp(-((x-moon.x)**2+(n-moon.n)**2)*.0011))
      const wall=outside(x,n)>-1||y>5,way=lanes.at(x,n).distance<.2,green=noise(x*.085+4,n*.085)>.5
      const c=y<0?[.86,.50,.62]:wall?[.44,.30,.36]:way?[.66,.52,.46]:green?[.36,.58,.48]:[.74,.44,.56];pigment.set(c,3*q)
   }
   const plan:Plan={box:{x:-86,y:-1,z:-56,w:72,h:15,d:47,cell:2.4},sheet,land,roof,sun,open,pigment,roofInk:[.20,.15,.34],key,rays:44}
   return underRoof({high:height+3.4,moon,stars:holes},plan)
}
