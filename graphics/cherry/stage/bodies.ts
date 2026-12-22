import * as T from 'three'
import {V,rng} from '../../src/math'
import {Draft} from '../../src/art/mesh'
import {trunk} from './elder'
import {hull} from './crag'
import {heart,isleOf,isles,mouth,terrace,vestibule} from './isles'
import {aloft,gapSpot,gaps,sill} from './heartwood'
import {throat} from './hollow'

const plain=new T.MeshBasicMaterial({side:T.DoubleSide})
const box=(x0:number,x1:number,y0:number,y1:number,n0:number,n1:number)=>new T.Box3(new V(x0,y0,-n1),new V(x1,y1,-n0))
// Where a child can stand right beside a crag, the drawn blocks count.
const beside=():[string,T.Box3][]=>{
   const lamp=isleOf.get('lamp')!
   return [['heart',box(terrace.x-terrace.w-3,30,terrace.y-2.4,terrace.y+7.4,terrace.n-terrace.d-2,-23)],
      ['lamp',box(lamp.x-lamp.w-6,lamp.x-lamp.w+3.4,lamp.y-4.6,lamp.y+1,-82,-70)]]
}
export function pick(source:T.BufferGeometry,keep:(a:V,b:V,c:V)=>boolean){
   const {index,attributes:{position}}=source,points:number[]=[],a=new V(),b=new V(),c=new V()
   for(let i=0;i<index!.count;i+=3){
      a.fromBufferAttribute(position,index!.getX(i));b.fromBufferAttribute(position,index!.getX(i+1));c.fromBufferAttribute(position,index!.getX(i+2))
      if(keep(a,b,c))points.push(a.x,a.y,a.z,b.x,b.y,b.z,c.x,c.y,c.z)
   }
   const g=new T.BufferGeometry()
   g.setAttribute('position',new T.Float32BufferAttribute(points,3))
   g.setIndex(points.length?Array.from({length:points.length/3},(_,i)=>i):[])
   return g
}
// What a shoulder meets, besides the props that stand about: the isles in
// their smooth hulls, the bole and its feet, and the way in under it.
export function bodies(crags:T.Object3D){
   const root=new T.Group(),add=(g:T.BufferGeometry,name:string)=>{const m=new T.Mesh(g,plain);m.name=name;root.add(m)}
   for(const s of isles)if(!s.far)add(hull(s).geometry(),'Hull '+s.id)
   const hole=mouth.wide+1.9
   for(const [id,near] of beside()){
      const m=crags.getObjectByName('Crag '+id) as T.Mesh,t=new T.Box3()
      add(pick(m.geometry,(a,b,c)=>{
         t.makeEmpty().expandByPoint(a).expandByPoint(b).expandByPoint(c)
         // The way in has walls of its own.
         const dx=(a.x+b.x+c.x)/3-mouth.x,y=(a.y+b.y+c.y)/3
         return t.intersectsBox(near)&&!(id==='heart'&&Math.abs(dx)<hole&&y<mouth.y+mouth.high+.4&&y>mouth.y-3)
      }),'Beside '+id)
   }
   // Bole, roots and boughs as they are drawn, only with fewer corners, and a
   // finger's width under the bark: a way along a bough is laid on its back.
   const wood=trunk(rng(91),true,.6).bark.geometry()
   const deck=(p:V)=>p.y>94&&Math.abs(p.x-aloft.x)<aloft.w-.3&&Math.abs(-p.z-aloft.n)<aloft.d-.3
   // Nobody stubs a toe on the lip of a window. There is a floor in it.
   const m=new V(),lip=(a:V,b:V,c:V)=>{
      m.copy(a).add(b).add(c).multiplyScalar(1/3)
      return gaps.some(o=>{const u=m.y-sill(o),s=Math.abs(u)<.55?gapSpot(o,m.x,-m.z):undefined;return !!s&&s.out>4&&Math.abs(s.side)<o.half+.12})
   }
   const tree=pick(wood,(a,b,c)=>Math.max(a.y,b.y,c.y)>heart.y-3&&!deck(a)&&!deck(b)&&!deck(c)&&!lip(a,b,c))
   tree.translate(0,-.05,0)
   add(tree,'Wood')
   // The passage, a little smoother than it looks.
   const b=new Draft(),white=new T.Color()
   for(let j=0;j<=16;j++)for(let i=0;i<=12;i++)b.point(throat(j/16,i/12*Math.PI,.4),white)
   b.join(0,12,16)
   add(b.geometry(),'Throat')
   // And the face it opens in.
   const f=new Draft(),{x,y,high}=mouth,z=-(vestibule.from+.45),w=vestibule.wide+.1
   const wall=(x0:number,x1:number,y0:number,y1:number)=>{const k=f.count;for(const [px,py] of [[x0,y0],[x1,y0],[x1,y1],[x0,y1]])f.point(new V(px,py,z),white);f.quad(k,k+1,k+2,k+3)}
   wall(x-w-3,x-w,y-2,y+7);wall(x+w,x+w+3,y-2,y+7);wall(x-w,x+w,y+high,y+7)
   add(f.geometry(),'Face')
   root.updateMatrixWorld(true)
   return root
}
