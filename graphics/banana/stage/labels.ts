import * as T from 'three'
import {V,TAU,mix} from '../../src/math'
import type {Draft} from '../../src/art/mesh'
import {oval} from '../../src/art/loft'
import {ring,sweep} from '../../src/art/sweep'
import type {Label} from './tower'

// What the stamps say. The same three pictures are on the signs, on the
// stamps, on the flaps, and on the tag Vooo wears. They are cushions rather
// than plates, so that they catch the light from every side.
export const inkOf:Record<Label,[number,number]>={0:[0xb98d5e,0x8a6238],1:[0xf2b92f,0x8a5a1c],2:[0xe06a4f,0x8d2f26],3:[0x74b04f,0x2f6236]}
export type Spot=(x:number,y:number,z:number)=>V
export const flatOn=(c:V,x:V,y:V,z:V):Spot=>(a,b,d)=>c.clone().addScaledVector(x,a).addScaledVector(y,b).addScaledVector(z,d)
export function mark(d:Draft,m:Label,at:Spot,size:number,ink=inkOf[m][0],stem=inkOf[m][1]){
   const c=new T.Color(ink),e=new T.Color(stem),s=size
   if(m===1){
      const line=(f:number)=>{const a=mix(-1.25,1.05,f);return at(Math.sin(a)*s*.95,s*(.62-Math.cos(a)*.95)+.02*s,.02*s)}
      const part=(all:[number,number][],k:T.Color)=>sweep(d,all.map(([f,r])=>ring(line(f),r*s)),k,{sides:9,divisions:(all.length-1)*2,cavity:.9})
      part([[.03,.06],[.10,.15],[.28,.235],[.5,.26],[.72,.225],[.9,.12],[.97,.07]],c);part([[-.03,.045],[.05,.075]],e);part([[.94,.075],[1.03,.055],[1.08,.075]],e)
      return
   }
   if(m===2){
      const n=10,mid=d.point(at(0,0,s*.26),c,0,0,1),back=d.point(at(0,0,-.05*s),c,0,0,.7),rim:number[]=[]
      const line:[number,number][]=[]
      for(let i=0;i<n;i++){const a=i/n*TAU,r=i%2?.50:1;line.push([Math.sin(a)*r*s,Math.cos(a)*r*s])}
      // Every corner is cut off, and the edge is as thick as a biscuit.
      const soft:[number,number][]=[]
      line.forEach(([x,y],i)=>{const [a,b]=line[(i+n-1)%n],[p,q]=line[(i+1)%n],f=i%2?.10:.17;soft.push([mix(x,a,f),mix(y,b,f)],[mix(x,p,f),mix(y,q,f)])})
      for(const [k,z] of [[.94,.13],[1,.07],[.96,0]] as const)for(const [x,y] of soft)rim.push(d.point(at(x*k,y*k,z*s),z?c:e,0,0,.9))
      const w=soft.length
      for(let i=0;i<w;i++){const j=(i+1)%w;d.triangle(mid,rim[j],rim[i]);d.quad(rim[i],rim[j],rim[w+j],rim[w+i],true);d.quad(rim[w+i],rim[w+j],rim[2*w+j],rim[2*w+i],true);d.triangle(back,rim[2*w+i],rim[2*w+j])}
      return
   }
   if(m===3){
      const first=d.count,rows=12,cols=6
      for(let j=0;j<=rows;j++)for(let i=0;i<=cols;i++){
         const v=j/rows,u=i/cols*2-1,w=.56*s*Math.pow(Math.sin(Math.PI*Math.min(1,v*.93+.035)),.85)*(1-.12*v),x=u*w+.16*s*Math.sin(v*2.4),y=mix(-.86,1.02,v)*s
         d.point(at(x,y,s*(.05+.17*(1-u*u)*Math.sin(Math.PI*Math.min(1,v*.9+.05))-.05*Math.exp(-u*u*46))),Math.abs(u)<.1?e:c,u,v,1)
      }
      d.join(first,cols,rows)
      sweep(d,[ring(at(-.02*s,-1.16*s,.02*s),.06*s),ring(at(.02*s,-.6*s,.12*s),.05*s),ring(at(.14*s,.3*s,.18*s),.032*s),ring(at(.12*s,.86*s,.06*s),.012*s)],e,{sides:6,divisions:8})
      for(const k of [-1,1])for(const v of [.3,.48,.66]){const y=mix(-.86,1.02,v)*s,x=.16*s*Math.sin(v*2.4);sweep(d,[ring(at(x,y,.18*s),.02*s),ring(at(x+k*.30*s*Math.sin(v*3.1),y+.2*s,.09*s),.008*s)],e,{sides:5,divisions:2})}
      return
   }
   // Nothing at all: a tag that has been washed.
   oval(d,at(0,0,.02*s),.5*s,.5*s,.08*s,c,{segments:16,steps:6})
}
