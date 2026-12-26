import * as T from 'three'
import {expect,it} from 'vitest'
import {Draft} from '../src/art/mesh'
import {blade} from '../src/art/petals'
import {Mama} from '../grape/actors/mama'
import {V} from '../src/math'

const ink=new T.Color(1,1,1)

// Land that is seen from above. An edge that runs across the net must not become a row of teeth.
it('cuts every square of the land along the diagonal that is more level',()=>{
   const b=new Draft(),n=12,high=(x:number,z:number)=>Math.max(0,Math.min(1,x+z-n))
   for(let j=0;j<=n;j++)for(let i=0;i<=n;i++)b.point(new V(i,high(i,j),-j),ink,i,j)
   b.drape(n,n);const g=b.geometry(),p=g.attributes.position,index=g.index!
   expect(g.userData.across).toBe(n+1)
   expect(index.count).toBe(n*n*6)
   // The step runs from corner to corner. So does every cut beside it: no edge inside a square goes up it.
   for(let i=0;i<index.count;i+=3)for(const [a,c] of [[0,1],[1,2],[2,0]]){
      const A=index.getX(i+a),B=index.getX(i+c),dx=Math.abs(p.getX(A)-p.getX(B)),dz=Math.abs(p.getZ(A)-p.getZ(B))
      if(dx===1&&dz===1)expect(Math.abs(p.getY(A)-p.getY(B))).toBe(0)
   }
   // And all of it looks up.
   const A=new V(),B=new V(),C=new V()
   for(let i=0;i<index.count;i+=3){A.fromBufferAttribute(p,index.getX(i));B.fromBufferAttribute(p,index.getX(i+1));C.fromBufferAttribute(p,index.getX(i+2));expect(B.sub(A).cross(C.sub(A)).y).toBeGreaterThan(0)}
})
it('lets a big leaf grow on a stalk, and end in a point',()=>{
   const rows=24,cols=4,wide=(stalk:number)=>{const b=new Draft();blade(b,new V(),new V(0,4,0),new V(),new V(1,0,0),ink,ink,{rows,cols,stalk});return Array.from({length:rows+1},(_,j)=>Math.abs(b.p[(j*(cols+1)+cols)*3]-b.p[j*(cols+1)*3])/2)}
   const plain=wide(0),grown=wide(.15)
   expect(plain[3]).toBeGreaterThan(.4)
   expect(Math.max(...grown.slice(0,3))).toBeLessThan(.12);expect(Math.max(...grown)).toBeGreaterThan(.9);expect(grown[rows]).toBeLessThan(.03)
})
// She bends at three places of her tail. An open end would show there from the side.
it('hides every end of her tail inside the next piece of it, however far it swings',()=>{
   const m=new Mama({wind:{value:.5}}),at=new V(),ends:{x:number;wide:number}[][]=[]
   for(const g of m.tail){
      const p=(g.children.find(o=>o.name==='Tail') as T.Mesh).geometry.attributes.position,rows=new Map<number,{x:number;wide:number}>()
      for(let i=0;i<p.count;i++){at.fromBufferAttribute(p,i);const k=Math.round(at.x*8),o=rows.get(k)??{x:at.x,wide:0};o.wide=Math.max(o.wide,Math.abs(at.z));rows.set(k,o)}
      ends.push([...rows.values()].sort((a,b)=>b.x-a.x))
   }
   for(let i=0;i<2;i++){
      const last=ends[i][ends[i].length-1],here=-9.2,first=ends[i+1][0],wideAt=(o:{x:number;wide:number}[],x:number)=>Math.max(...o.filter(a=>Math.abs(a.x-x)<.6).map(a=>a.wide))
      expect(last.wide).toBeLessThan(wideAt(ends[i+1],last.x-here)-.2)
      expect(first.wide).toBeLessThan(wideAt(ends[i],first.x+here)-.2)
   }
})
