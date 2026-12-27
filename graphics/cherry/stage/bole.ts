import {TAU,noise,profile,smooth} from '../../src/math'

// The great tree. Its bole is a function, so that the bark one climbs on,
// the hollow inside it and the picture always agree.
export const bole={foot:43,fork:91}
const girth=[[43,14.6],[46,12.9],[50,11.1],[56,9.7],[64,8.9],[74,8.7],[82,9.4],[88,10.6],[93,11.4]]
const drift=[[43,0,0],[56,-.7,.3],[70,.5,-.2],[82,.9,.2],[93,.2,0]]
// Bearings of the buttress roots, in radians from east towards north, with
// how far each runs and how thick it leaves the bole.
export const buttress:[a:number,reach:number,thick:number][]=[
   [-2.62,1.12,3],[-2.12,.94,2.5],[-1.72,1.04,2.7],[-1.18,1.08,2.9],[-.72,.9,2.3],[-.24,1,2.8],[.33,.92,2.4],[.9,1,2.7],[1.5,.95,2.5],[2.1,1,2.8],[2.72,.9,2.4]]
export const turnOf=(a:number)=>a-TAU*Math.round(a/TAU)
// Whoever weaves the tree goes round it row by row and asks for the same height hundreds of times.
let axisY=NaN,axisX=0,axisN=0,girthY=NaN,girthR=0
export function axisAt(y:number):[number,number]{
   if(y!==axisY){axisX=profile(drift,y,1);axisN=profile(drift,y,2);axisY=y}
   return [axisX,axisN]
}
export function boleAt(a:number,y:number){
   if(y!==girthY){girthR=profile(girth,y);girthY=y}
   let r=girthR
   // This is asked for hundreds of thousands of times while the world is
   // built, and no root reaches higher than this.
   if(y<62){
      const low=smooth(62,44,y)
      let flare=0
      for(const [b,,w] of buttress){const q=turnOf(a-b)/(.17+.03*w);if(q*q<40)flare+=Math.exp(-q*q)}
      r*=1+.3*low*low*(flare-.55)
   }
   // Long muscles that wind a little on their way up.
   const wind=a+.013*(y-43)
   r*=1+.052*Math.sin(5*wind+1.2)*smooth(100,60,y)+.036*Math.sin(9*wind-y*.031)+.017*Math.sin(17*wind+y*.09)
   return r+.42*(noise(a*5+40,y*.22)-.5)
}
