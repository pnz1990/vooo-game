import * as T from 'three'
import {Visibility} from '../../src/render/visibility'
import {sea} from '../stage/mountain'

// Nested right triangles. Both sides of a hypotenuse consult the same
// midpoint, even when they belong to different eight-cell patches. The
// outermost row stays at full resolution so two neighbouring tiles can be
// viewed at different distances, including through a moving shadow cascade.
const patch=8,levels=6
const cuts=new Map<string,number[][]>()
function pattern(w:number,h:number){
   const key=w+'/'+h
   const saved=cuts.get(key)
   if(saved)return saved
   const rows=Array.from({length:levels+1},()=>[] as number[])
   function divide(a:number,b:number,c:number,d:number){
      if(!d)return
      rows[d].push(a,b,c)
      const m=(a+b)>>1
      divide(c,a,m,d-1)
      divide(b,c,m,d-1)
   }
   for(let j=0;j+patch<=h;j+=patch)for(let i=0;i+patch<=w;i+=patch){
      const p=i+j*(w+1),e=p+patch,s=p+patch*(w+1)
      divide(e,s,p,levels)
      divide(s,e,s+patch,levels)
   }
   cuts.set(key,rows)
   return rows
}

export function profiles(source:T.BufferGeometry){
   const stride=source.userData.across as number,w=stride-1
   const position=source.attributes.position,p=position.array
   const h=position.count/stride-1,right=w-w%patch,base=h-h%patch
   const table=pattern(w,h)
   const error=new Float32Array(position.count)
   for(let d=1;d<=levels;d++){
      const row=table[d]
      for(let k=0;k<row.length;k+=3){
         const a=row[k],b=row[k+1],c=row[k+2],m=(a+b)>>1
         const x=m%stride
         if(!x||x===right||m<stride||m>=base*stride){error[m]=Infinity;continue}
         // The axes change spacing at the rim, town and mine. Keep a vertex
         // at every change, so the vertical bound remains conservative.
         const offset=Math.abs(2*p[3*m]-p[3*a]-p[3*b])+Math.abs(2*p[3*m+2]-p[3*a+2]-p[3*b+2])
         const delta=offset>.00015?Infinity:Math.abs(p[3*m+1]-.5*(p[3*a+1]+p[3*b+1]))
         const child=d===1?0:Math.max(error[(a+c)>>1],error[(b+c)>>1])
         error[m]=Math.max(error[m],child+delta)
      }
   }
   function reduce(tolerance:number){
      const list:number[]=[]
      function face(a:number,b:number,c:number){
         if(p[3*a+1]<sea-.21&&p[3*b+1]<sea-.21&&p[3*c+1]<sea-.21)return
         list.push(a,b,c)
      }
      function draw(a:number,b:number,c:number,d:number){
         const m=(a+b)>>1
         if(d&&error[m]>tolerance){
            draw(c,a,m,d-1)
            draw(b,c,m,d-1)
         }else face(a,b,c)
      }
      const starts=table[levels]
      for(let i=0;i<starts.length;i+=3)draw(starts[i],starts[i+1],starts[i+2],levels)
      // Partial patches along the two outer edges of each grid.
      for(let j=0;j<h;j++)for(let i=j<base?right:0;i<w;i++){
         const a=i+j*stride
         face(a,a+1,a+stride)
         face(a+1,a+stride+1,a+stride)
      }
      const g=new T.BufferGeometry()
      for(const name in source.attributes)g.setAttribute(name,source.attributes[name])
      g.setIndex(list)
      g.boundingBox=source.boundingBox
      g.boundingSphere=source.boundingSphere
      return g
   }
   return {middle:reduce(.035),far:reduce(.097)}
}

// Collisions always ask the original mesh. These are only seen, from far away.
export class Sight extends Visibility{
   constructor(ground:T.Group){
      super(new T.Group(),ground)
      for(const mesh of ground.children){
         if(!(mesh instanceof T.Mesh)||mesh.geometry.index.count<2048)continue
         const {middle,far}=profiles(mesh.geometry as T.BufferGeometry)
         mesh.userData.levels=[{geometry:middle,from:43},{geometry:far,from:107}]
      }
   }
}
