import {Box3,BufferGeometry,DoubleSide,Float32BufferAttribute,InstancedMesh,Matrix4,Mesh,Ray,Sphere,Vector3 as V,type BufferAttribute,type Object3D,type Scene} from 'three'
import {MeshBVH,CENTER} from 'three-mesh-bvh'

// One of everything that has a name of its own, and a place from which it can be seen freely. For tools/shelf.mjs.
export interface View{name:string;many:number;eye:number[];look:number[];wide:number;free:number}
interface Spot{c:V;r:number;n?:V}
interface Stand{mesh?:Mesh;source?:Float32Array;balls?:Float64Array;count?:number}
interface Wish{scene:Scene;visibility:object;places:number[][];sun:V;own:Object3D[];match?:RegExp;copies?:number}

export const family=(o:Object3D)=>{
   let name=o.name;for(let p=o.parent;p&&!name;p=p.parent)name=p.name
   return name.replace(/· reduced/g,'').replace(/[\d/·.,]+/g,' ').replace(/\s+/g,' ').trim()||'(no name)'
}
// Measured here: what is out of view right now carries a ball in which there is nothing.
const balls=new WeakMap<BufferGeometry,Sphere>()
const ball=(g:BufferGeometry)=>{let s=balls.get(g);if(!s)balls.set(g,s=new Box3().setFromBufferAttribute(g.attributes.position as BufferAttribute).getBoundingSphere(new Sphere()));return s}
export function shelf({scene,visibility,places,sun,own,match,copies=1}:Wish){
   const mine=new Set<Object3D>();for(const r of own)r.traverse(c=>{mine.add(c)})
   const stands=new Map<Mesh,Stand>();for(const s of Object.values(visibility).flat(3) as Stand[])if(s?.balls&&s.mesh)stands.set(s.mesh,s)
   const things=new Map<string,Spot[]>(),at:number[]=[],m=new Matrix4(),a=new V(),b=new V(),c=new V()
   const eat=(mesh:Mesh,mat:Matrix4)=>{
      const {index,attributes:{position:p}}=mesh.geometry,n=index?index.count:p.count
      for(let i=0;i<n;i+=3)for(let k=0;k<3;k++){a.fromBufferAttribute(p as never,index?index.getX(i+k):i+k).applyMatrix4(mat);at.push(a.x,a.y,a.z)}
   }
   scene.updateMatrixWorld(true)
   scene.traverse(o=>{
      if(!(o instanceof Mesh)||mine.has(o)||!o.geometry?.attributes?.position||o.renderOrder>=900||/· reduced$/.test(o.name))return
      const stand=stands.get(o);if(!stand)for(let p:Object3D|null=o;p;p=p.parent)if(!p.visible)return
      const name=family(o),list=things.get(name)??[],{geometry:g}=o,mat=Array.isArray(o.material)?o.material[0]:o.material,solid=!mat.transparent&&mat.depthWrite!==false
      if(!things.has(name))things.set(name,list)
      const size=(g.index?.count??g.attributes.position.count)/3
      if(stand||o instanceof InstancedMesh){
         const whole=ball(g),from=stand?.source??(o as InstancedMesh).instanceMatrix.array,n=stand?.count??(o as InstancedMesh).count,step=Math.max(1,Math.floor(n/900))
         for(let i=0;i<n;i+=step){m.fromArray(from,i*16).premultiply(o.matrixWorld);c.copy(whole.center).applyMatrix4(m);list.push({c:c.clone(),r:whole.radius*m.getMaxScaleOnAxis()})}
         // Grass hides nothing one would miss, and there is too much of it.
         if(solid&&whole.radius*m.getMaxScaleOnAxis()>.9&&n*size<9e5)for(let i=0;i<n;i++)eat(o,m.fromArray(from,i*16).premultiply(o.matrixWorld))
         return
      }
      const r=ball(g).radius*o.matrixWorld.getMaxScaleOnAxis()
      if(solid)eat(o,o.matrixWorld)
      if(r<4.5){list.push({c:ball(g).center.clone().applyMatrix4(o.matrixWorld),r});return}
      // Of what goes all over the island a piece as wide as a room will do.
      const p=g.attributes.position,every=Math.max(1,Math.floor(size/600))
      for(let i=0;i<size;i+=every){
         const [q,w,e]=[0,1,2].map(k=>new V().fromBufferAttribute(p as never,g.index?g.index.getX(i*3+k):i*3+k).applyMatrix4(o.matrixWorld)),n=new V().crossVectors(b.subVectors(w,q),c.subVectors(e,q))
         if(n.lengthSq()>1e-10)list.push({c:q.add(w).add(e).divideScalar(3),r:2.4,n:n.normalize()})
      }
   })
   const geo=new BufferGeometry();geo.setAttribute('position',new Float32BufferAttribute(at,3))
   const bvh=new MeshBVH(geo,{strategy:CENTER,indirect:true}),ray=new Ray(),d=new V(),eye=new V(),side=new V(),up=new V(),aim=new V()
   const near=(p:V)=>{let best=1e9;for(let i=0;i<places.length;i+=3){const [x,y,n]=places[i],q=(p.x-x)**2+(p.y-y-1)**2*2+(p.z+n)**2;if(q<best)best=q}return Math.sqrt(best)}
   // Where he walks the ground is known: whatever lies lower than that round about is under it, or under water.
   const low=new Map<string,number>(),cell=(x:number,n:number)=>Math.round(x/3)+','+Math.round(n/3)
   for(const [x,y,n] of places)for(let i=-1;i<2;i++)for(let j=-1;j<2;j++){const k=cell(x+i*3,n+j*3);low.set(k,Math.min(low.get(k)??1e9,y))}
   const views:View[]=[]
   for(const [name,list] of [...things].sort(([a],[b])=>a<b?-1:1)){
      if(match&&!match.test(name))continue
      const every=Math.max(1,Math.floor(list.length/160)),spots=list.filter((_,i)=>i%every===0).map(s=>({s,far:near(s.c)-s.r})).sort((a,b)=>a.far-b.far),found:(View&{score:number;c:V})[]=[]
      // The nearest few, but not all from one corner.
      for(const {s} of spots.slice(0,Math.max(6,copies*5))){
         const far=Math.min(16,Math.max(.75,s.r*2.35));let best:View&{score:number;c:V}|undefined
         for(let i=0;i<18;i++)for(const pitch of [.12,.38,.85]){
            const yaw=i/18*Math.PI*2;d.set(Math.sin(yaw)*Math.cos(pitch),Math.sin(pitch),Math.cos(yaw)*Math.cos(pitch))
            if(s.n&&d.dot(s.n)<.35)continue
            eye.copy(s.c).addScaledVector(d,far);side.set(d.z,0,-d.x).normalize();up.crossVectors(d,side)
            if(eye.y<(low.get(cell(eye.x,-eye.z))??.4)+.25)continue
            let free=0
            for(const [u,w] of [[0,0],[.6,.1],[-.6,.1],[.1,.6],[.1,-.45],[.4,.45],[-.4,.45]]){
               aim.copy(s.c).addScaledVector(side,u*s.r).addScaledVector(up,w*s.r);ray.origin.copy(eye);ray.direction.subVectors(aim,eye);const l=ray.direction.length();ray.direction.divideScalar(l)
               const hit=bvh.raycastFirst(ray,DoubleSide,0,l);if(!hit||hit.distance>l-Math.max(.12,s.r*(s.n?.35:1.05)))free++
            }
            // Free first, then with the sun behind one's shoulder, then not from above.
            const score=free/7*3+.7*d.dot(sun)-.5*Math.abs(pitch-.38)
            if(!best||score>best.score)best={name,many:list.length,eye:[eye.x,eye.y,eye.z],look:[s.c.x,s.c.y,s.c.z],wide:Math.min(70,2*Math.atan(s.r*1.12/far)*180/Math.PI),free:free/7,score,c:s.c}
         }
         if(best)found.push(best)
      }
      found.sort((a,b)=>b.score-a.score);const chosen:typeof found=[]
      for(const f of found){if(chosen.length>=copies)break;if(chosen.every(o=>o.c.distanceTo(f.c)>4))chosen.push(f)}
      views.push(...chosen.map(({score:_,c:__,...v})=>v))
   }
   return views
}
