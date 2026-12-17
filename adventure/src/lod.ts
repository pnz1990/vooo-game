import * as T from 'three';
import {div} from './land';

// Keep every perimeter vertex at every level. Interior cells meet the perimeter
// with a fan so neighbouring chunks can choose their own resolution without cracks.
export function terrainIndex(k:1|2|4|8){
  const ix:number[]=[],N=div+1;
  for(let z=0;z<div;z+=k)for(let x=0;x<div;x+=k){
    const a=z*N+x,b=a+k,c=a+k*N,d=c+k;
    if(k===1||x>0&&z>0&&x+k<div&&z+k<div){
      ix.push(a,c,b,b,c,d);continue
    }
    const center=a+(N+1)*k/2;
    const edge=(v:number,delta:number,outline:boolean)=>{
      if(!outline)ix.push(center,v,v+k*delta);
      else for(let i=0;i<k;i++)ix.push(center,v+delta*i,v+delta*(i+1))
    };
    edge(a,N,x===0);edge(c,1,z+k===div);edge(d,-N,x+k===div);edge(b,-1,z===0)
  }
  return new T.Uint16BufferAttribute(ix,1)
}
export const resolutions=[terrainIndex(1),terrainIndex(2),terrainIndex(4),terrainIndex(8)];

// Concentrate triangles at the swimmer, decay to broad patches at the horizon.
export function seaGrid(){
  const n=112,geo=new T.PlaneGeometry(2,2,n,n).rotateX(-Math.PI/2);
  const pos=geo.attributes.position;
  const extend=(u:number)=>u*(32+Math.pow(u,4)*265);
  for(let i=0;i<pos.count;i++)pos.setXYZ(i,extend(pos.getX(i)),0,extend(pos.getZ(i)));
  return geo
}
