import * as T from 'three'

// Where everything stands, once for every picture. three.js works it out anew for each thing, though of a few thousand on an
// island hardly any has moved. Here a thing is looked at first: only who stands elsewhere than in the last picture, or
// belongs to somebody who does, is worked out again. The result is the same, to the last digit (`checks/settle.spec.ts`).
//
// Whoever is hidden sleeps, and all that hangs from him: on some islands that is more than half of everything. He is worked
// out again when he is to be seen, by whoever comes first: this, or the painter (`wake`). `localToWorld` and its kind work
// it out by themselves. Only who reads `matrixWorld` of something hidden has to call `updateWorldMatrix` on it before.

/** How it stood within its parent (place, turn, size), and where that was in the world. */
interface Seen{px:number;py:number;pz:number;qx:number;qy:number;qz:number;qw:number;sx:number;sy:number;sz:number;x:number;y:number;z:number;a:number;b:number;c:number;parent:T.Object3D|null;asleep:boolean}
type Known=T.Object3D&{seen_?:Seen}
const usual=T.Object3D.prototype.updateMatrixWorld,boned=T.SkinnedMesh.prototype.updateMatrixWorld

export function settle(node:T.Object3D,force=false){
   const o=node as Known
   // A lens has more to work out, and does it by itself.
   if(o.updateMatrixWorld!==usual&&o.updateMatrixWorld!==boned){o.updateMatrixWorld(force);return}
   const {parent}=o,had=o.seen_
   if(had){
      if(!o.visible){had.asleep=true;return}
      if(had.asleep){had.asleep=false;force=true}
   }
   if(o.matrixAutoUpdate){
      const {position:p,scale:s,matrixWorld:{elements:e}}=o,q=o.quaternion;let k=had
      if(!k)k=o.seen_={px:NaN,py:0,pz:0,qx:0,qy:0,qz:0,qw:0,sx:0,sy:0,sz:0,x:0,y:0,z:0,a:0,b:0,c:0,parent:null,asleep:false}
      // Whoever has placed it for a moment to try something, and put it back, has left the world behind as it was then.
      if(force||k.px!==p.x||k.py!==p.y||k.pz!==p.z||k.qx!==q.x||k.qy!==q.y||k.qz!==q.z||k.qw!==q.w||k.sx!==s.x||k.sy!==s.y||k.sz!==s.z||k.x!==e[12]||k.y!==e[13]||k.z!==e[14]||k.a!==e[0]||k.b!==e[5]||k.c!==e[10]||k.parent!==parent||o.matrixWorldNeedsUpdate){
         o.updateMatrix();place(o,parent);force=true
         k.px=p.x;k.py=p.y;k.pz=p.z;k.qx=q.x;k.qy=q.y;k.qz=q.z;k.qw=q.w;k.sx=s.x;k.sy=s.y;k.sz=s.z;k.x=e[12];k.y=e[13];k.z=e[14];k.a=e[0];k.b=e[5];k.c=e[10];k.parent=parent
      }
   }else if(o.matrixWorldNeedsUpdate||force){place(o,parent);force=true}
   const {children}=o
   for(let i=0;i<children.length;i++)settle(children[i],force)
}
/** Shown only now, in the middle of a picture. */
export function wake(o:T.Object3D){if((o as Known).seen_?.asleep)settle(o,true)}
function place(o:T.Object3D,parent:T.Object3D|null){
   if(o.matrixWorldAutoUpdate){if(parent)o.matrixWorld.multiplyMatrices(parent.matrixWorld,o.matrix);else o.matrixWorld.copy(o.matrix)}
   o.matrixWorldNeedsUpdate=false
   const s=o as T.SkinnedMesh
   if(s.isSkinnedMesh)if(s.bindMode===T.AttachedBindMode)s.bindMatrixInverse.copy(s.matrixWorld).invert();else if(s.bindMode===T.DetachedBindMode)s.bindMatrixInverse.copy(s.bindMatrix).invert()
}
