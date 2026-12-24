import {InstancedMesh,Matrix4,Mesh,Vector3 as V,type Object3D} from 'three'

// Turns what one can see into what one can touch: plain boxes and round posts,
// a little smaller than the thing itself. For the parts that tools/flood.ts
// walked through. Run it with tools/solid-bake.mjs.
export interface Touch{mesh:Mesh;copy:number;face:number;spot:number[]}
export type Shape=[kind:'b',x0:number,x1:number,n0:number,n1:number,y0:number,y1:number]|[kind:'p',x:number,n:number,r:number,y0:number,y1:number]
interface Layer{y0:number;y1:number;x0:number;x1:number;n0:number;n1:number;cells:Set<string>}
let cell=.1,tall=.25
const parts=new WeakMap<object,Int32Array>()

// Which faces of a shape hang together.
function labels(mesh:Mesh){
   const g=mesh.geometry,old=parts.get(g)
   if(old)return old
   const {index,attributes:{position:p}}=g,n=index?index.count:p.count,root=new Int32Array(p.count).map((_,i)=>i)
   const find=(i:number)=>{while(root[i]!==i){root[i]=root[root[i]];i=root[i]}return i}
   const same=new Map<string,number>()
   for(let i=0;i<p.count;i++){
      const k=Math.round(p.getX(i)*500)+','+Math.round(p.getY(i)*500)+','+Math.round(p.getZ(i)*500),j=same.get(k)
      if(j===undefined)same.set(k,i);else root[find(i)]=find(j)
   }
   const at=(i:number)=>index?index.getX(i):i
   for(let i=0;i<n;i+=3){const a=find(at(i));root[find(at(i+1))]=a;root[find(at(i+2))]=a}
   const out=new Int32Array(n/3);for(let i=0;i<out.length;i++)out[i]=find(at(i*3))
   parts.set(g,out)
   return out
}
const clip=(poly:V[],y:number,keep:1|-1,axis:'x'|'y'|'z'='y')=>{
   const out:V[]=[]
   for(let i=0;i<poly.length;i++){
      const a=poly[i],b=poly[(i+1)%poly.length],da=(a[axis]-y)*keep,db=(b[axis]-y)*keep
      if(da>=0)out.push(a)
      if(da>=0!==db>=0)out.push(a.clone().lerp(b,da/(da-db)))
   }
   return out
}
// Which piece of the mesh it is, and of a very large one which stretch of it.
const near=2,large=9
const placed=(t:Touch)=>{const m=t.mesh.matrixWorld.clone();if(t.mesh instanceof InstancedMesh){const own=new Matrix4();t.mesh.getMatrixAt(t.copy,own);m.multiply(own)}return m}
const extents=new Map<string,boolean>()
function isLarge(t:Touch){
   const label=labels(t.mesh),mine=label[t.face],key=t.mesh.uuid+':'+t.copy+':'+mine,old=extents.get(key)
   if(old!==undefined)return old
   const {index,attributes:{position:p}}=t.mesh.geometry,m=placed(t),v=new V();let x0=1e9,x1=-1e9,z0=1e9,z1=-1e9
   for(let f=0;f<label.length;f++)if(label[f]===mine)for(let k=0;k<3;k++){v.fromBufferAttribute(p as never,index?index.getX(f*3+k):f*3+k).applyMatrix4(m);x0=Math.min(x0,v.x);x1=Math.max(x1,v.x);z0=Math.min(z0,v.z);z1=Math.max(z1,v.z)}
   const big=x1-x0>large||z1-z0>large
   extents.set(key,big)
   return big
}
const middle=(t:Touch)=>[Math.round(t.spot[0]/near)*near,Math.round(t.spot[1]/near)*near,-Math.round(t.spot[2]/near)*near]
export const partOf=(t:Touch)=>labels(t.mesh)[t.face]+(isLarge(t)?'@'+middle(t).join():'')
export const spread=(l:{x0:number;x1:number;n0:number;n1:number})=>[l.x1-l.x0,l.n1-l.n0]

function layersOf(touch:Touch):Layer[]{
   const {mesh,face}=touch,label=labels(mesh),mine=label[face],{index,attributes:{position:p}}=mesh.geometry
   const m=placed(touch),big=isLarge(touch),[cx,cy,cn]=middle(touch),wide=near*.75
   const rows=new Map<number,Layer>(),lid=new Set<string>(),side=new V(),other=new V(),v=(i:number)=>new V().fromBufferAttribute(p as never,index?index.getX(i):i).applyMatrix4(m)
   for(let f=0;f<label.length;f++){
      if(label[f]!==mine)continue
      let tri=[v(f*3),v(f*3+1),v(f*3+2)]
      if(big){
         for(const [axis,at,keep] of [['x',cx-wide,1],['x',cx+wide,-1],['z',-cn-wide,1],['z',-cn+wide,-1],['y',cy-1.5,1],['y',cy+3.5,-1]] as const)tri=clip(tri,at,keep,axis)
         if(!tri.length)continue
      }
      const flat=Math.abs(side.subVectors(tri[1],tri[0]).cross(other.subVectors(tri[2],tri[0])).normalize().y)>.8,low=Math.min(...tri.map(q=>q.y)),high=Math.max(...tri.map(q=>q.y))
      for(let k=Math.floor(low/tall+1e-6);k<=Math.floor(high/tall-1e-6)||k===Math.floor(low/tall+1e-6);k++){
         const poly=clip(clip(tri,k*tall,1),(k+1)*tall,-1)
         if(!poly.length)continue
         let l=rows.get(k)
         if(!l)rows.set(k,l={y0:1e9,y1:-1e9,x0:1e9,x1:-1e9,n0:1e9,n1:-1e9,cells:new Set()})
         let x0=1e9,x1=-1e9,n0=1e9,n1=-1e9
         for(const q of poly){x0=Math.min(x0,q.x);x1=Math.max(x1,q.x);n0=Math.min(n0,-q.z);n1=Math.max(n1,-q.z);l.y0=Math.min(l.y0,q.y);l.y1=Math.max(l.y1,q.y)}
         l.x0=Math.min(l.x0,x0);l.x1=Math.max(l.x1,x1);l.n0=Math.min(l.n0,n0);l.n1=Math.max(l.n1,n1)
         const put=(x:number,n:number)=>{const q=Math.floor(x/cell)+','+Math.floor(n/cell);l!.cells.add(q);if(flat)lid.add(q)}
         for(let i=0;i<poly.length;i++){
            const a=poly[i],b=poly[(i+1)%poly.length],s=Math.max(1,Math.ceil(Math.hypot(a.x-b.x,a.z-b.z)/.05))
            for(let j=0;j<=s;j++)put(a.x+(b.x-a.x)*j/s,-(a.z+(b.z-a.z)*j/s))
         }
         // The inside of a flat face.
         if(x1-x0>cell&&n1-n0>cell)for(let x=(Math.floor(x0/cell)+.5)*cell;x<x1;x+=cell)for(let n=(Math.floor(n0/cell)+.5)*cell;n<n1;n+=cell){
            let sign=0,inside=true
            for(let i=0;i<poly.length&&inside;i++){const a=poly[i],b=poly[(i+1)%poly.length],c=(b.x-a.x)*(n+a.z)-(-b.z+a.z)*(x-a.x);if(Math.abs(c)>1e-9){if(sign&&Math.sign(c)!==sign)inside=false;sign=Math.sign(c)}}
            if(inside)put(x,n)
         }
      }
   }
   const list=[...rows].sort((a,b)=>a[0]-b[0]).map(o=>o[1])
   if(!big)for(const l of list)fill(l,lid)
   return list
}
// What its outline encloses belongs to it, unless that is so large that one can
// stand in there: a railing goes round a landing, too. What has a lid is full.
const room=2.4
function fill(l:Layer,lid:Set<string>){
   const i0=Math.floor(l.x0/cell)-1,i1=Math.floor(l.x1/cell)+1,j0=Math.floor(l.n0/cell)-1,j1=Math.floor(l.n1/cell)+1
   if((i1-i0)*(j1-j0)>250000)return
   const out=new Set<string>(),q:[number,number][]=[[i0,j0]];out.add(i0+','+j0)
   while(q.length){
      const [i,j]=q.pop()!
      for(const [a,b] of [[i+1,j],[i-1,j],[i,j+1],[i,j-1]] as [number,number][]){
         const k=a+','+b
         if(a<i0||a>i1||b<j0||b>j1||out.has(k)||l.cells.has(k))continue
         out.add(k);q.push([a,b])
      }
   }
   for(let i=i0;i<=i1;i++)for(let j=j0;j<=j1;j++){
      const first=i+','+j
      if(out.has(first)||l.cells.has(first))continue
      const part=[first],seen=new Set(part)
      for(let k=0;k<part.length;k++){const [a,b]=part[k].split(',').map(Number);for(const o of [[a+1,b],[a-1,b],[a,b+1],[a,b-1]]){const q=o.join();if(!seen.has(q)&&!out.has(q)&&!l.cells.has(q)){seen.add(q);part.push(q)}}}
      if(part.length*cell*cell<room||part.filter(q=>lid.has(q)).length>.8*part.length)for(const q of part)l.cells.add(q);else for(const q of part)out.add(q)
   }
}
// Is there a gap in it that a pair of shoulders fits through?
function gap(cells:Set<string>,i0:number,i1:number,j0:number,j1:number){
   const wide=Math.ceil(.42/cell),a=Math.min(wide,i1-i0+1),b=Math.min(wide,j1-j0+1)
   if(i1-i0+1<wide&&j1-j0+1<wide)return false
   for(let i=i0;i<=i1-a+1;i++)for(let j=j0;j<=j1-b+1;j++){
      let free=true
      for(let p=0;p<a&&free;p++)for(let q=0;q<b;q++)if(cells.has((i+p)+','+(j+q))){free=false;break}
      if(free)return true
   }
   return false
}
const alike=(a:Layer,b:Layer)=>{
   if(Math.abs(a.x0-b.x0)>.07||Math.abs(a.x1-b.x1)>.07||Math.abs(a.n0-b.n0)>.07||Math.abs(a.n1-b.n1)>.07)return false
   let n=0;for(const k of a.cells)if(b.cells.has(k))n++
   return n>.86*Math.max(a.cells.size,b.cells.size)||a.cells.size+b.cells.size<24
}
const r3=(v:number)=>Math.round(v*100)/100
// What takes too many pieces is measured more coarsely.
export function shapesOf(touch:Touch,most=36):Shape[]{
   let out:Shape[]=[]
   for(const [c,t] of [[.1,.25],[.16,.5],[.25,.75]]){cell=c;tall=t;out=measure(touch);if(out.length<=most)break}
   return out
}
function measure(touch:Touch):Shape[]{
   const out:Shape[]=[],slabs:Layer[]=[]
   for(const l of layersOf(touch)){
      const last=slabs.at(-1)
      if(last&&l.y0-last.y1<.06&&alike(last,l)){last.y1=l.y1;last.x0=Math.min(last.x0,l.x0);last.x1=Math.max(last.x1,l.x1);last.n0=Math.min(last.n0,l.n0);last.n1=Math.max(last.n1,l.n1)}
      else slabs.push({...l,cells:l.cells})
   }
   for(const l of slabs){
      const [w,d]=spread(l),y1=r3(l.y1),y0=Math.min(r3(l.y0),y1-.05),x=(l.x0+l.x1)/2,n=(l.n0+l.n1)/2
      const area=l.cells.size*cell*cell,full=area/((Math.floor(l.x1/cell)-Math.floor(l.x0/cell)+1)*(Math.floor(l.n1/cell)-Math.floor(l.n0/cell)+1)*cell*cell)
      const is=[...l.cells].map(k=>k.split(',').map(Number)),i0=Math.min(...is.map(o=>o[0])),i1=Math.max(...is.map(o=>o[0])),j0=Math.min(...is.map(o=>o[1])),j1=Math.max(...is.map(o=>o[1]))
      // A sheet of it, with the openings that are in it.
      if(Math.min(w,d)<cell*1.2&&Math.max(w,d)>=.34){
         const k=w>d?0:1,on=new Set(is.map(o=>o[k])),a=k?j0:i0,z=k?j1:i1,side=k?[l.x0,l.x1]:[l.n0,l.n1],mid=(side[0]+side[1])/2,half=Math.max(.02,(side[1]-side[0])/2)
         for(let q=a;q<=z;q++){
            if(!on.has(q))continue
            let e=q;while(e<z&&(on.has(e+1)||on.has(e+2)&&cell<.2))e++
            const u=Math.max(q*cell,k?l.n0:l.x0),v=Math.min((e+1)*cell,k?l.n1:l.x1);q=e
            if(v-u>.02)out.push(k?['b',r3(mid-half),r3(mid+half),r3(u),r3(v),y0,y1]:['b',r3(u),r3(v),r3(mid-half),r3(mid+half),y0,y1])
         }
         continue
      }
      const open=gap(l.cells,i0,i1,j0,j1)
      // Something slender.
      if(w<.34&&d<.34){out.push(['p',r3(x),r3(n),r3(Math.max(.05,(w+d)/4)),y0,y1]);continue}
      if(Math.abs(w-d)<.13*Math.max(w,d)&&w>.34&&full<.92&&full>.66&&l.cells.has(Math.floor(x/cell)+','+Math.floor(n/cell))){
         const r=(w+d)/4;out.push(['p',r3(x),r3(n),r3(r-.02),y0,y1])
         // Big enough to stand on.
         if(r>.35)out.push(['b',r3(x-r*.68),r3(x+r*.68),r3(n-r*.68),r3(n+r*.68),y0,y1])
         continue
      }
      if(full>.8&&!open){out.push(['b',r3(l.x0),r3(l.x1),r3(l.n0),r3(l.n1),y0,y1]);continue}
      // Something long that lies askew: beads on a string.
      const pts=[...l.cells].map(k=>k.split(',').map(v=>(+v+.5)*cell)),mx=pts.reduce((a,b)=>a+b[0],0)/pts.length,mn=pts.reduce((a,b)=>a+b[1],0)/pts.length
      let xx=0,nn=0,xn=0;for(const [a,b] of pts){xx+=(a-mx)**2;nn+=(b-mn)**2;xn+=(a-mx)*(b-mn)}
      const an=.5*Math.atan2(2*xn,xx-nn),c=Math.cos(an),s=Math.sin(an);let u0=1e9,u1=-1e9,v0=1e9,v1=-1e9
      for(const [a,b] of pts){const u=(a-mx)*c+(b-mn)*s,v=-(a-mx)*s+(b-mn)*c;u0=Math.min(u0,u);u1=Math.max(u1,u);v0=Math.min(v0,v);v1=Math.max(v1,v)}
      const long=u1-u0+cell*.5,wide=v1-v0+cell*.5
      const bins=new Set(pts.map(([a,b])=>Math.floor(((a-mx)*c+(b-mn)*s-u0)/.14)));let holes=0,run=0;for(let i=0;i<=Math.floor((u1-u0)/.14);i++){run=bins.has(i)?0:run+1;holes=Math.max(holes,run)}
      if(wide<.75&&area>.62*long*wide&&holes<3){
         const r=Math.max(.06,wide/2-.02),m=Math.max(1,Math.ceil((long-2*r)/Math.max(.2,r)))
         for(let i=0;i<=m;i++){const u=u0+r+(long-2*r)*i/m,v=(v0+v1)/2;out.push(['p',r3(mx+u*c-v*s),r3(mn+u*s+v*c),r3(r),y0,y1])}
         continue
      }
      // Anything else, in as few rectangles as it takes.
      const left=new Set(l.cells)
      while(left.size){
         const [i,j]=left.values().next().value!.split(',').map(Number)
         let a=i,b=i,e=j,f=j
         const row=(q:number)=>{for(let k=a;k<=b;k++)if(!left.has(k+','+q))return false;return true},col=(q:number)=>{for(let k=e;k<=f;k++)if(!left.has(q+','+k))return false;return true}
         for(let grew=true;grew;){grew=false;if(col(b+1)){b++;grew=true}if(col(a-1)){a--;grew=true}if(row(f+1)){f++;grew=true}if(row(e-1)){e--;grew=true}}
         for(let p=a;p<=b;p++)for(let q=e;q<=f;q++)left.delete(p+','+q)
         out.push(['b',r3(a*cell),r3((b+1)*cell),r3(e*cell),r3((f+1)*cell),y0,y1])
      }
   }
   return out
}
// Where everything stands, to see afterwards what has moved.
export function poses(root:Object3D){
   const out=new Map<string,Float32Array>(),own=new Matrix4()
   root.updateMatrixWorld(true)
   root.traverse(o=>{
      if(!(o instanceof Mesh))return
      if(o instanceof InstancedMesh)for(let i=0;i<o.count;i++){o.getMatrixAt(i,own);out.set(o.uuid+':'+i,new Float32Array(own.premultiply(o.matrixWorld).elements))}
      else out.set(o.uuid+':0',new Float32Array(o.matrixWorld.elements))
   })
   return out
}
