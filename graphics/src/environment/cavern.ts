import type * as T from 'three'
import {Color} from 'three'
import {Draft} from '../art/mesh'
import {V,TAU,clamp,fbm,mix,noise,smooth} from '../math'

// A hall in the rock: a wall that goes all the way round, and a vault that
// closes over it. Seen from inside only.
export interface Cavern{
   x:number;n:number
   /** Half as wide and half as long as it is. */
   ax:number;an:number
   foot:number;spring:number;top:number
   /** Nothing of it may come nearer to the open air than this height says. */
   under?(x:number,n:number):number
   /** Left out, where a way goes in or out. */
   gap?(x:number,y:number,n:number):boolean
   /** How rough the wall is where one looks to: 0 is a wall for shadows. */
   rough?(angle:number,y:number):number
   seed?:number
}
/** Is a point within the walls? Below one it is. */
export const depthIn=(o:Cavern,x:number,n:number)=>Math.hypot((x-o.x)/o.ax,(n-o.n)/o.an)
export function cavern(o:Cavern,paint:T.Material,name='Cavern'){
   const b=new Draft(),cols=240,rows=96,{seed=1}=o,p=new V(),c=new Color(),at:V[]=[],w_=cols+1
   const lie=(i:number,j:number)=>{
      const a=TAU*(i%cols)/cols,f=j/rows,k=Math.max(0,(f-.56)/.44),y=k?mix(o.spring,o.top,Math.sin(k*Math.PI/2)):mix(o.foot,o.spring,f/.56)
      const c_=Math.cos(a),s_=Math.sin(a),much=o.rough?.(a,y)??1
      // Layers that lean, folds that hang down, and what has broken off.
      const fold=fbm(c_*3+seed,s_*3+y*.10,3)-.5,ledge=noise(y*.9+1.3*c_+seed*3,s_*1.2+2)-.5,chip=fbm(c_*9+seed*5,s_*9+y*.8,2)-.5
      return {a,f,k,y,c_,s_,much,fold,chip,out:(.13*Math.max(-.2,fold)+.05*ledge+.045*chip)*much}
   }
   // What lies further back than the wall all round it gets less light, and what stands out a little more: without that
   // a room in which the light comes from everywhere has a wall of paper.
   const all=Array.from({length:(rows+1)*w_},(_,n)=>lie(n%w_,Math.floor(n/w_))),deep=all.map(q=>q.out*(o.ax+o.an)/2),blur=(from:number[],across:number,up:number)=>from.map((_,n)=>{
      const i=n%w_,j=Math.floor(n/w_);let sum=0,many=0
      for(let q=-4;q<=4;q++){const J=j+q*up;if(J<0||J>rows)continue;sum+=from[J*w_+((i+q*across)%cols+cols)%cols];many++}
      return sum/many
   }),mean=blur(blur(blur(deep,2,0),0,3),1,1)
   for(let j=0;j<=rows;j++)for(let i=0;i<=cols;i++){
      const n=j*w_+i,{a,f,k,y,c_,s_,much,fold,chip,out}=all[n],w=k?Math.pow(Math.max(0,Math.cos(k*Math.PI/2)),.72):1,stands=clamp((deep[n]-mean[n])*1.5,-.42,.30)
      const inward=1-.045-out-.02*smooth(.3,0,f)
      p.set(o.x+c_*o.ax*w*inward,y-(k?(1.1*Math.max(0,fold)+.55*chip)*k*much:0),-(o.n+s_*o.an*w*inward))
      if(o.under)p.y=Math.min(p.y,o.under(p.x,-p.z))
      c.setScalar((.80+.36*noise(c_*4+seed,y*.7+s_*4))*(1+stands))
      at.push(p.clone())
      b.point(p,c,a*o.ax*.5,y,clamp(.45+.55*smooth(o.foot,o.foot+2.4,y)-.30*Math.max(0,fold)*2*much+.6*Math.min(0,stands)),much,(seed*.37)%1)
   }
   for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){
      const k=j*w_+i,m=at[k],q=at[k+w_+1]
      if(o.gap?.((m.x+q.x)/2,(m.y+q.y)/2,-(m.z+q.z)/2))continue
      b.quad(k,k+w_,k+w_+1,k+1)
   }
   return b.mesh(paint,name)
}
