import * as T from 'three'
import {V,clamp,fbm,mix,rng,smooth} from '../math'
import {Draft} from './mesh'

// One loose stone, about a metre in radius: broken by chance into a few broad
// faces, with its edges worn round and pale. The pattern lies in its uv, so it
// stays on the stone while that falls, rolls or is carried.
export function cobble(seed:number,{faces=13,round=.065,detail=6,ink=0xb9b2c4}:{faces?:number;round?:number;detail?:number;ink?:number}={}){
   const r=rng(seed),b=new Draft(),ball=new T.IcosahedronGeometry(1,detail).attributes.position as T.BufferAttribute
   // The faces are spread evenly round it and then pushed about a little.
   const cuts=Array.from({length:faces},(_,i)=>{const y=1-2*(i+.5)/faces,a=i*2.39996+r(-.35,.35),w=Math.sqrt(1-y*y);return {n:new V(Math.cos(a)*w,y+r(-.22,.22),Math.sin(a)*w).normalize(),d:r(.70,.98)}})
   const known=new Map<string,number>(),q=new V(),pale=new T.Color(),tone=new T.Color(ink)
   for(let i=0;i<ball.count;i++){
      q.fromBufferAttribute(ball,i).normalize();const id=`${q.x.toFixed(4)},${q.y.toFixed(4)},${q.z.toFixed(4)}`
      let k=known.get(id)
      if(k===undefined){
         // Where the way out meets the nearest cut. Near an edge two of them count.
         const far=cuts.map(c=>{const along=q.dot(c.n);return along>.05?c.d/along:9}).sort((a,b)=>a-b),least=far[0],sum=far.reduce((s,d)=>s+Math.exp((least-d)/round),0)
         const edge=1-smooth(0,.17,far[1]-far[0]),rough=fbm(q.x*3+seed,q.y*3+q.z*2.3,3)-.5
         q.multiplyScalar(Math.min(1.16,least-round*Math.log(sum))+.055*rough)
         pale.copy(tone).multiplyScalar(mix(.84,1.14,clamp(edge*.8+rough*.5)))
         k=b.point(q,pale,q.x*.9+q.z*.44,q.y*.9-q.z*.38,mix(.78,1,smooth(-.8,.3,q.y)),edge,seed*.137%1);known.set(id,k)
      }
      b.faces.push(k)
   }
   return b.geometry()
}
/** Its paint: broad strokes and a little grit. */
export const cobblePaint=/*glsl*/`
   vec4 a=texture(randomField,patchUV*.27+A.z),g=texture(randomField,patchUV*.92+A.z);
   vec3 stroke=brush(patchUV*.42)*detail;
   base*=.76+.44*a.r+.34*(g.g-.5)+.30*stroke.x;
   base*=1.-.30*smoothstep(.54,.68,g.r*.6+a.b*.45)*(1.-A.y);
   n=normalize(n+(g.rgb-.5)*.30*detail+(a.gbr-.5)*.18*detail);
   float pit=grit(patchUV,near(P,3.,12.)*detail);
   base*=1.+.62*pit;
   n=emboss(n,P,(.020*g.r*near(P,6.,20.)+.012*pit)*detail);
   ao=A.x;rim=.20;rough=.95;
`
