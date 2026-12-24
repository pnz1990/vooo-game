import {BufferGeometry,Float32BufferAttribute,InstancedMesh,Matrix4,Mesh,Ray,DoubleSide,Vector3 as V,type Object3D,type Scene} from 'three'
import {MeshBVH,CENTER} from 'three-mesh-bvh'

// What is drawn solid has to be solid. This goes everywhere a pair of legs can
// go, with every leap, and notes each place where it walks through something
// that one can see. Run it with tools/solid-audit.mjs.
interface Support{surface(x:number,z:number,limit?:number):number;move(p:V,dx:number,dz:number):void;ceiling?(x:number,z:number,y:number):number;resolve?(p:V,last:V):number;blocked?(p:V):boolean}
export interface Touched{mesh:Mesh;copy:number;face:number;name:string;count:number;spot:number[]}
export interface Report{nodes:number;triangles:number;through:[name:string,count:number,spots:number[][]][];touched:Touched[];places:number[][]}
export interface Wish{scene:Scene;floor:Support;seeds:V[];skip:RegExp;low:number;high?:number;radius?:number;grid?:number;own?:Object3D[];
   // It goes outwards from every seed at once, so it may be called off.
   seconds?:number}

export function flood(o:Wish):Report{
   const grid=o.grid??.3,reach=o.radius??1e9,own=new Set<Object3D>()
   for(const r of o.own??[])r.traverse(c=>{own.add(c)})
   let x0=1e9,x1=-1e9,z0=1e9,z1=-1e9
   for(const s of o.seeds){x0=Math.min(x0,s.x);x1=Math.max(x1,s.x);z0=Math.min(z0,s.z);z1=Math.max(z1,s.z)}
   x0-=30;x1+=30;z0-=30;z1+=30
   // ------------------------------------------------ everything one can see
   const at:number[]=[],who:number[]=[],copies:number[]=[],faces:number[]=[],names:string[]=[],meshes:Mesh[]=[],m=new Matrix4(),w=new Matrix4(),a=new V(),b=new V(),c=new V()
   const eat=(mesh:Mesh,mat:Matrix4,id:number,copy=0)=>{
      const {index,attributes:{position:p}}=mesh.geometry,n=index?index.count:p.count
      for(let i=0;i<n;i+=3){
         a.fromBufferAttribute(p as never,index?index.getX(i):i).applyMatrix4(mat)
         b.fromBufferAttribute(p as never,index?index.getX(i+1):i+1).applyMatrix4(mat)
         c.fromBufferAttribute(p as never,index?index.getX(i+2):i+2).applyMatrix4(mat)
         if(Math.max(a.x,b.x,c.x)<x0||Math.min(a.x,b.x,c.x)>x1||Math.max(a.z,b.z,c.z)<z0||Math.min(a.z,b.z,c.z)>z1)continue
         at.push(a.x,a.y,a.z,b.x,b.y,b.z,c.x,c.y,c.z);who.push(id);copies.push(copy);faces.push(i/3)
      }
   }
   o.scene.updateMatrixWorld(true)
   o.scene.traverse(q=>{
      if(!(q instanceof Mesh)||own.has(q)||!q.geometry?.attributes?.position||q.renderOrder>=900)return
      let name=q.name
      for(let p:Object3D|null=q.parent;p&&!name;p=p.parent)name=p.name
      let whole=name
      for(let p:Object3D|null=q.parent;p;p=p.parent)whole+=' < '+p.name
      if(o.skip.test(whole))return
      const mat=Array.isArray(q.material)?q.material[0]:q.material
      if(mat.transparent||mat.depthWrite===false||mat.visible===false)return
      const id=names.push(name)-1;meshes.push(q)
      if(q instanceof InstancedMesh)for(let i=0;i<q.count;i++){q.getMatrixAt(i,m);eat(q,w.multiplyMatrices(q.matrixWorld,m),id,i)}
      else eat(q,q.matrixWorld,id)
   })
   const geo=new BufferGeometry();geo.setAttribute('position',new Float32BufferAttribute(at,3))
   const bvh=new MeshBVH(geo,{strategy:CENTER,indirect:true}),ray=new Ray(),d=new V()
   const hits=new Map<string,Map<string,number[]>>(),touched=new Map<number,Touched>()
   const cross=(p:V,q:V,seed:number)=>{
      d.subVectors(q,p);d.y=0
      const l=d.length()
      if(l<.02)return
      d.multiplyScalar(1/l)
      // Knee, chest and chin: a sill or a leaf is not a wall.
      let n=0
      const met:number[]=[]
      for(const h of [.5,.8,1.1]){
         ray.origin.set(p.x,p.y+h,p.z);ray.direction.copy(d)
         const hit=bvh.raycastFirst(ray,DoubleSide,0,l)
         if(hit){n++;met.push(hit.faceIndex!)}
      }
      if(n<2)return
      for(const f of met){const t=touched.get(f);if(t)t.count++;else touched.set(f,{mesh:meshes[who[f]],copy:copies[f],face:faces[f],name:names[who[f]],count:1,spot:[p.x,p.y,p.z]})}
      const k=names[who[met[0]]],cell=[Math.round(p.x),Math.round(p.y),Math.round(p.z)].join()
      if(!hits.has(k))hits.set(k,new Map())
      const own=hits.get(k)!,old=own.get(cell)
      if(old)old[3]++
      else own.set(cell,[+((p.x+q.x)/2).toFixed(2),+(-(p.z+q.z)/2).toFixed(2),+p.y.toFixed(2),1,seed])
   }
   // ------------------------------------------------------- and everywhere
   const {floor}=o,been=new Set<string>(),queue:{p:V;s:number}[]=[]
   const key=(p:V)=>Math.round(p.x/grid)+','+Math.round(p.z/grid)+','+Math.round(p.y/.5)
   const places:number[][]=[]
   const visit=(p:V,s:number)=>{const k=key(p);if(been.has(k))return;been.add(k);places.push([p.x,p.y,-p.z]);queue.push({p:p.clone(),s})}
   o.seeds.forEach((s,i)=>{
      const p=s.clone(),g=floor.surface(p.x,p.z,p.y+.4)
      if(g<=p.y-3||g<=o.low)return;p.y=g
      // What lies inside of something is fetched from beside it.
      for(let k=0;k<4;k++)floor.move(p,0,0)
      if(!floor.blocked?.(p))visit(p,i)
   })
   const p=new V(),q=new V(),last=new V(),parts=3
   const until=performance.now()+(o.seconds??1e6)*1000
   for(let i=0;i<queue.length&&performance.now()<until;i++){
      const {p:from,s}=queue[i],root=o.seeds[s]
      // Off the ground as he does it, with whatever is overhead in the way.
      const tops=[from]
      for(const lift of [1.25,2.4]){
         const top=tops.at(-1)!.clone(),aim=from.y+lift
         while(top.y<aim-.01){
            last.copy(top);top.y=Math.min(aim,top.y+.16)
            const cap=floor.ceiling?.(top.x,top.z,last.y)??Infinity
            if(top.y>cap-1.369){top.y=Math.max(last.y,cap-1.369);break}
            floor.resolve?.(top,last)
            if(top.y<last.y+.05||Math.hypot(top.x-from.x,top.z-from.z)>.5)break
         }
         if(top.y>tops.at(-1)!.y+.4)tops.push(top)
      }
      for(let k=0;k<8;k++){
         const an=k*Math.PI/4,dx=Math.sin(an)*grid/parts*1.02,dz=-Math.cos(an)*grid/parts*1.02
         for(const [lift,top] of tops.entries()){
            p.copy(top)
            let up=lift>0
            for(let j=0;j<parts*(up?2:1);j++){
               last.copy(p);q.copy(p)
               floor.move(p,dx,dz)
               const g=floor.surface(p.x,p.z,p.y+.125)
               if(g>p.y||!up&&g>p.y-.13)p.y=g
               floor.resolve?.(p,last)
               cross(q,p,s)
            }
            // Down again.
            for(let j=0;j<200;j++){
               const g=floor.surface(p.x,p.z,p.y+.125)
               if(p.y<=g+.001){p.y=g;break}
               last.copy(p);p.y=Math.max(g,p.y-.2);floor.move(p,0,0)
               const y=p.y;floor.resolve?.(p,last)
               if(p.y>=last.y-.001&&y<last.y)break
               if(p.y<o.low)break
            }
            if(p.y<o.low||p.y>(o.high??1e9)||Math.hypot(p.x-root.x,p.z-root.z)>reach)continue
            visit(p,s)
         }
      }
   }
   const through=[...hits].map(([k,v])=>[k,[...v.values()].reduce((n,e)=>n+e[3],0),[...v.values()].sort((a,b)=>b[3]-a[3])] as [string,number,number[][]]).sort((a,b)=>b[2].length-a[2].length)
   return {nodes:been.size,triangles:who.length,through,touched:[...touched.values()],places}
}
