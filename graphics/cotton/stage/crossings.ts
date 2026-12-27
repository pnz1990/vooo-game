import {bridge,bridgeHeight} from '../../src/environment/span'
import {V} from '../../src/math'
import {ground,inlet,outlet,ring} from './land'

// Where the road round the lake goes over a stream there is a bridge. It is found by walking along the road, so that it
// lies over the water wherever road and stream may be moved to.
export const spans=[inlet,outlet].map((stream,i)=>{
   const p=new V(),wet:number[]=[]
   for(let s=0;s<ring.length;s+=.1){ring.at(s,0,p);if(stream.near(p.x,-p.z).distance<6&&ground(p.x,-p.z)<p.y-.10)wet.push(s)}
   const from=wet[0]-.7,to=wet.at(-1)!+.7,knots:[number,number,number][]=[]
   for(let k=0;k<=6;k++){const f=k/6;ring.at(from+(to-from)*f,0,p);knots.push([p.x,-p.z,p.y+[.35,.4][i]*4*f*(1-f)+.03])}
   return bridge(knots,1.35,false)
})
/** What he stands on: the land, or the planks over it. */
export const surface=(x:number,n:number)=>Math.max(ground(x,n),bridgeHeight(spans,x,n))
