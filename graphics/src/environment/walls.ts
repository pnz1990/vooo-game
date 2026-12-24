import {ink,type Smith} from './smith'
import {V,up} from '../math'

// Half a column against a wall, and whatever else runs round it: a foot, a
// ring, a capital. `rings` go up from the foot, radius and height. `out` is the
// way into the room, and `flat` how far it comes out, against how wide it is.
export function halfColumn(d:Smith,foot:V,out:V,rings:readonly (readonly [number,number])[],colour:number,{flat=.86,sides=14,bricks=false,foot:dim=1}:{flat?:number;sides?:number;bricks?:boolean;foot?:number}={}){
   const first=d.count,side=new V(-out.z,0,out.x),tone=ink(colour),p=new V()
   let far=0
   rings.forEach(([r,y],j)=>{
      if(j)far+=Math.hypot(r-rings[j-1][0],y-rings[j-1][1])
      for(let i=0;i<=sides;i++){
         const g=(i/sides-.5)*Math.PI
         p.copy(foot).addScaledVector(side,Math.sin(g)*r).addScaledVector(out,Math.cos(g)*r*flat);p.y=y
         d.point(p,tone,g*r,bricks?y:far,j?1:dim,bricks?-2:0,0)
      }
   })
   d.join(first,sides,rings.length-1)
}
// The sides of a gate: dressed stones, one long and one short by turns. `x` is
// the way along the wall and `out` the way out of it, with half of each size.
export function jamb(d:Smith,foot:V,x:V,out:V,high:number,[along,deep]:readonly [number,number],tones:readonly number[],{every=.56,soft=.07,proud=.08}:{every?:number;soft?:number;proud?:number}={}){
   const r=d.dice,m=Math.max(1,Math.round(high/every)),h=high/m
   for(let i=0;i<m;i++){
      const k=i%2?0:proud,c=foot.clone();c.y+=h*(i+.5)
      d.solid(c,x,up,out,along+k+r(-.012,.016),h/2-.010,deep+k*.35+r(-.008,.012),pick(d,tones),{soft})
   }
}
const pick=(d:Smith,tones:readonly number[])=>ink(tones[Math.floor(d.dice(0,tones.length-.001))]).clone().multiplyScalar(d.dice(.88,1.10))
// Wedges round an arch, from one spring to the other, and a keystone that
// stands a little proud. `half` is half the opening, `rise` how high it goes.
export function voussoirs(d:Smith,mid:V,x:V,out:V,half:number,rise:number,tones:readonly number[],{many=11,thick=.52,deep=.4,key=1.22,soft=.08}:{many?:number;thick?:number;deep?:number;key?:number;soft?:number}={}){
   const at_=(g:number,r:number)=>new V().addScaledVector(x,-Math.cos(g)*(half+r)).addScaledVector(up,Math.sin(g)*(rise+r)).add(mid)
   for(let i=0;i<many;i++){
      const a=i/many*Math.PI,b=(i+1)/many*Math.PI,g=(a+b)/2,first=i===(many-1)/2,h=thick*(first?key:d.dice(.94,1.06)),p=at_(a,h/2),q=at_(b,h/2),t=new V().subVectors(q,p),long=t.length()
      t.multiplyScalar(1/long)
      const high=new V().crossVectors(out,t).normalize();if(high.y<0&&Math.abs(high.y)>.02||high.dot(at_(g,1).sub(at_(g,0)))<0)high.negate()
      d.solid(p.add(q).multiplyScalar(.5),t,high,new V().crossVectors(t,high),long/2-.010,h/2,deep/2*(first?1.18:d.dice(.94,1.06)),pick(d,tones),{soft})
   }
}
