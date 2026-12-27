import {V,TAU} from '../../src/math'
import type {Current} from '../../src/render/currents'
import {aloft} from './heartwood'

// Where the wind goes. A curl is what a painter adds to a line of wind to
// show that it has nowhere in particular to be.
const at=(x:number,n:number,y:number)=>new V(x,y,-n)
function curl(line:V[],p:V,way:V,r:number,turns=1){
   const side=way.clone().setY(0).normalize(),steps=Math.round(8*turns)
   for(let i=0;i<=steps;i++){
      const a=-Math.PI/2+i/steps*TAU*turns
      line.push(p.clone().addScaledVector(side,Math.cos(a)*r+i/steps*r*.7).add(new V(0,(Math.sin(a)+1)*r,0)))
   }
   return line
}
function spiral(x:number,n:number,r0:number,r1:number,y0:number,y1:number,from:number,turns:number){
   const steps=Math.round(turns*12)
   return Array.from({length:steps+1},(_,i)=>{const f=i/steps,a=from+f*TAU*turns,r=r0+(r1-r0)*f;return at(x+Math.cos(a)*r,n+Math.sin(a)*r,y0+(y1-y0)*f)})
}
export const winds:Current[]=[
   // What the tree breathes out when its last door is open.
   {id:'breath',line:spiral(aloft.x,aloft.n,.7,3.2,93.5,150,.4,3.4),wide:1.5,petals:260,strokes:6,speed:.085,thick:.05,span:.12},
   // Past the overlook, over the meadow and up round the right of the tree.
   {id:'vista',line:[...curl([at(-46,-150,60),at(-24,-136,56)],at(-6,-124,50),new V(1,0,-.35),5.5),at(16,-108,53),at(38,-84,57),at(50,-52,66),at(48,-16,78),at(30,16,86)],wide:2.6,petals:120,strokes:6,speed:.034,thick:.09,span:.17},
   {id:'east',line:[...curl([at(4,-134,47),at(24,-122,46)],at(44,-108,46),new V(1,0,-.2),6),at(66,-94,52),at(92,-66,62),at(102,-30,78)],wide:2.4,petals:90,strokes:5,speed:.04,thick:.085,span:.18},
   {id:'west',line:[...curl([at(-22,-140,63),at(-40,-122,60)],at(-58,-106,60),new V(-1,0,-.4),6.5),at(-76,-80,68),at(-80,-46,78),at(-58,-24,84),at(-30,-20,82)],wide:2.6,petals:90,strokes:5,speed:.036,thick:.085,span:.18},
   // Rising round the trunk until it is lost under the crown. There are rooms
   // up there now, and nobody wants a draught in them.
   {id:'trunk',line:spiral(0,0,21,31.2,50,83.6,-2.4,1.02),wide:3.2,petals:110,strokes:6,speed:.05,thick:.1,span:.21},
   {id:'crown',line:spiral(0,0,64,56,72,98,.4,.92),wide:4,petals:110,strokes:5,speed:.026,thick:.12,span:.14}
]
