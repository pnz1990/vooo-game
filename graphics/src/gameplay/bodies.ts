import {BufferGeometry,Float32BufferAttribute,Group,Mesh} from 'three'

// Bodies for what is drawn, as tools/solid-bake.mjs takes them from the
// picture: a box is x0 x1 n0 n1 y0 y1, a round post is x n r y0 y1. North is
// minus z. An island keeps them in its stage/drawn.ts.
export type Box=readonly [x0:number,x1:number,n0:number,n1:number,y0:number,y1:number]
export type Pillar=readonly [x:number,n:number,r:number,y0:number,y1:number]
export type Drawn=readonly (Box|Pillar)[]
export const isBox=(o:Box|Pillar):o is Box=>o.length===6
// For an island whose floor asks a mesh. The lens looks past all of it.
export function bodiesOf(drawn:Drawn,name='Bodies of what is drawn',sides=10){
   const at:number[]=[],index:number[]=[],root=new Group()
   const prism=(ring:[number,number][],y0:number,y1:number)=>{
      const k=ring.length,o=at.length/3
      for(const y of [y0,y1])for(const [x,n] of ring)at.push(x,y,-n)
      for(let i=0;i<k;i++){const j=(i+1)%k;index.push(o+i,o+j,o+k+j,o+i,o+k+j,o+k+i);if(i>1)index.push(o,o+i,o+i-1,o+k,o+k+i-1,o+k+i)}
   }
   for(const o of drawn){
      if(isBox(o)){const [x0,x1,n0,n1,y0,y1]=o;prism([[x0,n0],[x1,n0],[x1,n1],[x0,n1]],y0,y1)}
      else{const [x,n,r,y0,y1]=o;prism(Array.from({length:sides},(_,i)=>{const a=i/sides*Math.PI*2;return [x+r*Math.cos(a),n+r*Math.sin(a)]}),y0,y1)}
   }
   const g=new BufferGeometry();g.setAttribute('position',new Float32BufferAttribute(at,3));g.setIndex(index)
   const m=new Mesh(g);m.name=name;m.userData.sheer=true;root.add(m)
   return root
}
