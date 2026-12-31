import {expect,it} from 'vitest'
import * as T from 'three'
import {flocksOf,Hands} from '../src/gpu/hands'
import type {View} from '../src/gpu/world'

// The plants of a meadow, some large, some small, on a hill of their own.
const meadow=(n:number,seed:number)=>{
   let s=seed;const r=()=>(s=(s*16807)%2147483647)/2147483647
   const o=new T.InstancedMesh(new T.BoxGeometry(1,2,1),undefined,n),m=new T.Matrix4()
   for(let i=0;i<n;i++)o.setMatrixAt(i,m.compose(new T.Vector3(r()*160-80,r()*12-3,r()*160-80),new T.Quaternion().setFromEuler(new T.Euler(0,r()*6,0)),new T.Vector3().setScalar(.1+r()*r()*3)))
   o.position.set(4,1,-3);o.updateMatrixWorld(true);return o
}
const camera=new T.PerspectiveCamera(50,1.7,.05,400);camera.position.set(3,4,40);camera.lookAt(-6,1,0);camera.updateMatrixWorld(true)
const frustum=new T.Frustum().setFromProjectionMatrix(new T.Matrix4().multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse))

it('puts everybody into one flock, inside its ball',()=>{
   const balls=Float32Array.from({length:4*501},(_,i)=>i%4===3?.3+(i%7)*.1:Math.sin(i*12.9898)*50),{order,flocks}=flocksOf(balls)
   expect([...order].sort((a,b)=>a-b)).toEqual(Array.from({length:501},(_,i)=>i))
   for(let i=0;i<501;i++){const f=Math.floor(i/24)*5,b=order[i]*4;expect(Math.hypot(balls[b]-flocks[f],balls[b+1]-flocks[f+1],balls[b+2]-flocks[f+2])+balls[b+3]).toBeLessThanOrEqual(flocks[f+3])}
})
it('chooses the same plants as if each were asked by itself',()=>{
   const far=new T.BoxGeometry(1,1,1)
   for(const [seed,data,view] of [[7,{viewDistance:60},{}],[11,{viewDistance:90,relativeRadius:.02,distant:far},{}],[13,{relativeRadius:.02,distant:far},{threshold:0}],[17,{viewDistance:70},{clip:1}],[19,{viewDistance:70},{clip:-1}]] as [number,object,Partial<View>][]){
      const o=meadow(1500,seed);Object.assign(o.userData,data)
      const hands=new Hands(),how={threshold:1e-5,clip:0,raised:0,wide:false,...view} as View;hands.begin(how,camera,frustum)
      const got=hands.pick(o).map(p=>Array.from({length:p.count},(_,i)=>{const at=(hands.picks[p.from+i]&0xffffff)*16;return [...o.instanceMatrix.array.slice(at+12,at+15)].join()}).sort())
      const {viewDistance=1e9,relativeRadius}=o.userData as {viewDistance?:number;relativeRadius?:number},sun=how.threshold===0,m=new T.Matrix4(),want:string[][]=[[],[]]
      o.geometry.computeBoundingSphere()
      for(let i=0;i<o.count;i++){
         o.getMatrixAt(i,m);const b=o.geometry.boundingSphere!.clone().applyMatrix4(m).applyMatrix4(o.matrixWorld),d=b.center.distanceTo(camera.position)
         if(!frustum.planes.every(p=>p.distanceToPoint(b.center)>=-b.radius)||!sun&&d>=viewDistance*(how.clip?.736:1)||how.clip&&how.clip*b.center.y<-b.radius)continue
         want[relativeRadius&&!sun&&b.radius/d<relativeRadius?1:0].push([...new Float32Array(m.elements.slice(12,15))].join())
      }
      expect(got.length).toBeGreaterThan(0);expect(got).toEqual(want.map(l=>l.sort()).filter(l=>l.length))
   }
})

it('joins only consecutive visible tiles and keeps their exact index order',()=>{
   const hands=new Hands(),g=new T.BufferGeometry(),o=new T.Mesh(g)
   o.userData.cells={width:Infinity,margin:.02}
   // 65 full clusters per tile. The third tile is outside the narrow view.
   const tile=65*124*3,indices=new Uint32Array(4*tile+9),points=[]
   for(let t=0;t<5;t++){
      const x=t===2?60:0
      points.push(x,0,0,x+1,0,0,x,1,0)
      for(let j=t*tile;j<Math.min((t+1)*tile,indices.length);j++)indices[j]=3*t+j%3
   }
   g.setAttribute('position',new T.Float32BufferAttribute(points,3))
   g.setIndex(new T.BufferAttribute(indices,1))
   const select=(x:number,w:number)=>{
      const c=new T.OrthographicCamera(-w,w,w,-w,.1,100)
      c.position.set(x,0,10);c.updateMatrixWorld()
      hands.begin({threshold:0,clip:0,raised:0,wide:false},c,new T.Frustum().setFromProjectionMatrix(new T.Matrix4().multiplyMatrices(c.projectionMatrix,c.matrixWorldInverse)))
      return hands.cut(o)
   }
   const all=select(0,80)!,split=select(0,5)!
   expect(select(60,5)?.spans).toEqual([2*tile,tile])
   expect(select(-60,5)?.spans).toEqual([])
   expect(all.spans).toEqual([0,indices.length])
   expect(split.spans).toEqual([0,2*tile,3*tile,tile+9])
   // Simulate a nonzero page offset and base vertex in drawIndexed.
   const page=new Uint32Array(indices.length+12);page.set(split.index.array,12)
   const actual=[]
   for(let j=0;j<split.spans.length;j+=2){
      const first=split.spans[j]+12
      for(let k=first;k<first+split.spans[j+1];k++)actual.push(page[k]+37)
   }
   expect(actual).toEqual([...indices.slice(0,2*tile),...indices.slice(3*tile)].map(i=>i+37))
   o.position.x++;o.updateMatrixWorld()
   expect(select(0,5)).toBeUndefined()
   o.position.x--;o.updateMatrixWorld();g.index!.needsUpdate=true
   expect(select(0,5)).toBeUndefined()
})

it('keeps near then far IDs and fade bytes across a buffer growth, including exact LOD boundaries',()=>{
   const h=new Hands(),c=new T.PerspectiveCamera(60,1,.1,200)
   c.updateMatrixWorld()
   const f=new T.Frustum().setFromProjectionMatrix(c.projectionMatrix)
   const distances=[8.01,8,7.99,18,19,20,5]
   const g=new T.BoxGeometry(),far=new T.BoxGeometry()
   g.boundingSphere=new T.Sphere(new T.Vector3(),1)
   const o=new T.InstancedMesh(g,new T.MeshBasicMaterial(),distances.length)
   distances.forEach((d,i)=>o.setMatrixAt(i,new T.Matrix4().makeTranslation(0,0,-d)))
   Object.assign(o.userData,{distant:far,viewDistance:20,relativeRadius:1/8})
   const view={threshold:.001,clip:0,raised:0,wide:false}
   h.begin(view,c,f)
   h.picks=new Uint32Array(14)
   const faded=(i:number)=>{
      const k=Math.min(1,(400-distances[i]**2)/144)
      return (i|Math.round(255*k*k*(3-2*k))<<24)>>>0
   }
   for(const from of [0,6]){
      const draws=h.pick(o)
      expect(draws.map(p=>[p.g===far,p.from,p.count])).toEqual([[false,from,3],[true,from+3,3]])
   }
   const ids=[1,2,6,0,3,4].map(faded)
   expect([...h.picks.slice(0,h.total)]).toEqual([...ids,...ids])
   for(const wide of [true,false]){
      h.begin({...view,threshold:0,wide},c,f)
      const draws=h.pick(o)
      expect(draws).toHaveLength(1)
      expect(draws[0].g).toBe(wide?far:g)
      expect([...h.picks.slice(0,h.total)]).toEqual(distances.map((_,i)=>(i|255<<24)>>>0))
   }
})
