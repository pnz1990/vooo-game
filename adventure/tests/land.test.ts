import {test,expect} from 'vitest';
import {Space} from '../src/collision';
import {sites,at,local,ground,nearest,heights,step,span,div} from '../src/land';

test('ten island coordinate frames round trip',()=>{
  expect(sites).toHaveLength(10);
  for(const s of sites){
    const p=at(s,14,-31),l=local(s,p.x,p.z);
    expect(nearest(p.x,p.z)).toBe(s);
    expect(l.x).toBeCloseTo(14);expect(l.z).toBeCloseTo(-31);
  }
});
test('heightfield seams and triangle interiors',()=>{
  for(let k=-6;k<=6;k++){
    const a=heights(k,-k),b=heights(k+1,-k);
    for(let i=0;i<=div;i++)expect(a[(div+1)*i+div]).toBe(b[(div+1)*i]);
    const x=k*span,z=-k*span;
    expect(ground(x+step*.25,z+step*.25)).toBeCloseTo(.5*a[0]+.25*(a[1]+a[div+1]));
    expect(ground(x+step*.75,z+step*.75)).toBeCloseTo(.5*a[div+2]+.25*(a[1]+a[div+1]));
  }
});
test('push out of trunk across spatial cell boundary and shorten camera boom',()=>{
  const a=new Space(),p={x:12.1,z:0,y:20};
  a.add({x:11.9,z:0},1,6,19);
  a.push(p,0);expect(p.x).toBeCloseTo(13.23);
  expect(a.ray({x:15,y:21,z:0},-1,0,0,6)).toBeLessThan(2.1)
});

import {resolutions} from '../src/lod';
test('coarse terrain preserves full edge connectivity, area and winding',()=>{
  const N=div+1;
  for(const lod of resolutions){
    const a=lod.array,edges=new Set<number>();let area=0;
    for(let i=0;i<a.length;i+=3){
      const b=a[i],c=a[i+1],d=a[i+2];
      const twice=(d%N-b%N)*(Math.floor(c/N)-Math.floor(b/N))-(c%N-b%N)*(Math.floor(d/N)-Math.floor(b/N));
      expect(twice).toBeGreaterThan(0);area+=twice;
      edges.add(b);edges.add(c);edges.add(d)
    }
    expect(area).toBe(2*div*div);
    for(let i=0;i<=div;i++)for(const v of [i,div*N+i,i*N,i*N+div])expect(edges.has(v)).toBe(true)
  }
})
