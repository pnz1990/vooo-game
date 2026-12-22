import {expect,it} from 'vitest'
import {Draft} from '../src/art/mesh'
import {V} from '../src/math'
import {Color} from 'three'
import {profiles} from '../volcano/render/sight'

// Includes an off-grid cliff, a nonuniform axis, partial patches and enough
// flat ground for real compression. Every retained interior edge must have
// a partner with the opposite winding. Otherwise sunlight leaks at seams.
it.each([[57,57],[43,35],[16,16]])('keeps all boundaries watertight at %i x %i',(w,h)=>{
   const b=new Draft(),color=new Color(),stride=w+1
   for(let z=0;z<=h;z++)for(let x=0;x<=w;x++){
      const y=6+Math.sin(x*.3)*Math.cos(z*.15)*.12+(x<6&&z>7?4:0)
      b.point(new V(x+Math.max(0,x-11)*.2,y,-z),color)
   }
   b.join(0,w,h)
   const src=b.geometry(),idx=src.index!.count
   const {middle,far}=profiles(src)
   for(const g of [middle,far]){
      const t=g.index!.array
      expect(t.length).toBeLessThan(idx)
      expect(g.attributes.position).toBe(src.attributes.position)
      const edges=new Set<number>(),n=stride*(h+1)
      function edge(a:number,b:number){
         if(!edges.delete(b*n+a))edges.add(a*n+b)
      }
      let area=0,wrong=0
      for(let i=0;i<t.length;i+=3){
         const a=t[i],b=t[i+1],c=t[i+2]
         const ax=a%stride,ay=Math.floor(a/stride)
         const twice=(b%stride-ax)*(Math.floor(c/stride)-ay)-(c%stride-ax)*(Math.floor(b/stride)-ay)
         if(twice<=0)wrong++
         area+=twice
         edge(a,b);edge(b,c);edge(c,a)
      }
      expect(wrong).toBe(0)
      expect(area).toBe(2*w*h)
      for(let x=0;x<w;x++){edge(x+1,x);edge(h*stride+x,h*stride+x+1)}
      for(let y=0;y<h;y++){edge(y*stride,(y+1)*stride);edge((y+1)*stride+w,y*stride+w)}
      expect(edges.size).toBe(0)
   }
   expect(src.index!.count).toBe(idx)
   expect(far.index!.count).toBeLessThanOrEqual(middle.index!.count)
})
