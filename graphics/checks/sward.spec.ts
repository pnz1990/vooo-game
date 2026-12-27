import {expect,test} from 'vitest'
import {BoxGeometry,Color,Group,Mesh,MeshBasicMaterial} from 'three'
import {squares} from '../src/art/sward'
import {Draft} from '../src/art/mesh'
import {Solids} from '../src/gameplay/solids'
import {V} from '../src/math'

// A slope of twenty by twenty metres. Its `uv` says how far it is to a path along x = 0.
const slope=(x:number,z:number)=>.2*x-.1*z
function ground(){
   const b=new Draft(),white=new Color(1,1,1)
   for(let j=0;j<=40;j++)for(let i=0;i<=40;i++){const x=-10+i/2,z=10-j/2;b.point(new V(x,slope(x,z),z),white,Math.abs(x),z,1,.25)}
   b.join(0,40,40)
   return new Mesh(b.geometry(),new MeshBasicMaterial())
}
test('every square of the ground is found once, lies on it and knows what the ground has there',()=>{
   const all=squares({ground:[ground()]}),seen=new Set(all.map(o=>o[0].toFixed(3)+' '+o[2].toFixed(3)))
   expect(seen.size).toBe(all.length)
   expect(Math.abs(all.length*.56**2-400)).toBeLessThan(25)
   for(const [x,y,z,sx,sz,u,v,a,,ux] of all){
      expect(y).toBeCloseTo(slope(x,z),4);expect(sx).toBeCloseTo(.2,4);expect(sz).toBeCloseTo(-.1,4)
      expect(v).toBeCloseTo(z,4);expect(a).toBeCloseTo(.25,4)
      if(Math.abs(x)>.6){expect(u).toBeCloseTo(Math.abs(x),4);expect(ux).toBeCloseTo(Math.sign(x),4)}
   }
})
test('nothing grows through what lies on the ground, but it grows under a bridge and where somebody keeps it',()=>{
   const plank=new Mesh(new BoxGeometry(4,.1,4)),bridge=new Mesh(new BoxGeometry(4,.1,4)),g=new Group()
   plank.position.set(5,slope(5,5)+.2,5);plank.rotation.z=Math.atan(.2);bridge.position.set(-5,4,-5);g.add(plank,bridge)
   const all=squares({ground:[ground()],lying:new Solids(g),keep:(_x,_y,_z,way)=>way>1})
   const near=(x:number,z:number)=>all.filter(o=>Math.hypot(o[0]-x,o[2]-z)<1.2).length
   expect(near(5,5)).toBe(0);expect(near(-5,-5)).toBeGreaterThan(8);expect(near(0,3)).toBe(0);expect(near(5,-5)).toBeGreaterThan(8)
})
