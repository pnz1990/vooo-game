import {expect,it} from 'vitest'
import * as T from 'three'
import {settle,wake} from '../src/render/settle'

let s=5;const r=()=>(s=(s*16807)%2147483647)/2147483647
const tree=()=>{
   const root=new T.Scene(),all:T.Object3D[]=[root]
   for(let i=0;i<400;i++){const o=i%9?new T.Group():new T.Mesh();all[Math.floor(r()*all.length)].add(o);o.position.set(r()*9,r(),r());o.rotation.set(r(),r(),r());o.scale.setScalar(.5+r());all.push(o)}
   root.matrixWorldAutoUpdate=true;return {root,all}
}
it('leaves everything where three.js would, whatever is moved, tried, handed on or taken away',()=>{
   const {root,all}=tree();settle(root)
   for(let turn=0;turn<60;turn++){
      for(let k=0;k<5;k++){
         const o=all[1+Math.floor(r()*(all.length-1))]
         if(turn%4===0)o.position.x+=r();else if(turn%4===1)o.rotateY(r());else if(turn%4===2)o.scale.y*=1.1
         else{
            // Tried somewhere else for a moment, and put back.
            const was=o.position.clone();o.position.y+=3;o.updateWorldMatrix(true,true);o.position.copy(was)
            const lay=o.quaternion.clone();o.rotateX(.7);o.updateWorldMatrix(true,true);o.quaternion.copy(lay)
         }
      }
      const o=all[1+Math.floor(r()*(all.length-1))],to=all[Math.floor(r()*all.length)];let up:T.Object3D|null=to;while(up&&up!==o)up=up.parent
      if(!up)to.add(o)
      const fixed=all[7];fixed.matrixAutoUpdate=false;if(turn%5===0){fixed.matrix.makeTranslation(turn,1,2);fixed.matrixWorldNeedsUpdate=true}
      settle(root)
      const got=all.map(o=>o.matrixWorld.toArray());root.updateMatrixWorld(true)
      all.forEach((o,i)=>expect(got[i]).toEqual(o.matrixWorld.toArray()))
   }
})
it('lets the hidden sleep, and has them right again as soon as they are seen',()=>{
   const {root,all}=tree();settle(root)
   const o=all[3],child=new T.Mesh();o.add(child);settle(root)
   o.visible=false;settle(root);const was=child.matrixWorld.toArray();o.position.x+=5;o.parent!.position.y+=2;child.position.z=4;settle(root)
   expect(child.matrixWorld.toArray()).toEqual(was)
   o.visible=true;wake(o)
   const got=all.concat(child).map(o=>o.matrixWorld.toArray());root.updateMatrixWorld(true);all.concat(child).forEach((o,i)=>expect(got[i]).toEqual(o.matrixWorld.toArray()))
   o.visible=false;settle(root);o.rotateY(1);settle(root);o.visible=true;settle(root)
   const now=child.matrixWorld.toArray();root.updateMatrixWorld(true);expect(now).toEqual(child.matrixWorld.toArray())
})
it('does nothing at all where nothing has moved',()=>{
   const {root}=tree();settle(root);let worked=0
   const was=T.Matrix4.prototype.compose;T.Matrix4.prototype.compose=function(...a){worked++;return was.apply(this,a)}
   settle(root);T.Matrix4.prototype.compose=was;expect(worked).toBe(0)
})
