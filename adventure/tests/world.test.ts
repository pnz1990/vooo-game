import {test,expect} from 'vitest';
import {Scene} from 'three';
import {Space} from '../src/collision';
import {Architecture} from '../src/architecture';
import {grove} from '../src/grove';
import {sites,cos,sin,tau,ground} from '../src/land';
import {places,seatFinds} from '../src/places';

test('no required interaction is enclosed in solid scenery',()=>{
  const space=new Space();
  for(const s of sites)grove(s,space);
  new Architecture(new Scene(),space);
  seatFinds(space);
  const blocked=[],clipped=[];
  for(const p of places){
    let clear=0;
    for(let j=0;j<12;j++){
      const r=p.kind==='gem'||p.kind==='seed'?.9:1.83;
      const x=p.x+r*sin(j/12*tau),z=p.z+r*cos(j/12*tau);
      if(!space.camera(x,p.y+.81,z)&&Math.abs(ground(x,z)-p.y)<1.73)clear++
    }
    if(!clear)blocked.push(p.key);
    if(space.camera(p.x,p.y+.84,p.z))clipped.push(p.key)
  }
  expect(blocked).toEqual([]);
  expect(clipped).toEqual([])
})
