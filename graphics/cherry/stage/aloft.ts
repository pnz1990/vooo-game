import * as T from 'three'
import {V,TAU,clamp,mix,noise,rng,smooth} from '../../src/math'
import {Draft} from '../../src/art/mesh'
import {oval} from '../../src/art/loft'
import {celPaint} from '../../src/cast/paint'
import type {Fields} from '../../src/render/field'
import {cliff} from '../../src/render/soils'
import {pillar} from './crag'
import {lookout,titleView} from './isles'

// The rocks that hang high up in the painted sky, left and right of the
// crown, each with its crumbs about it. They are measured in the painting:
// where they sit in the picture (−1…1), and how wide and tall they are in it.
const picture:[number,number,number,number][]=[
   [-.636,.599,.0734,.188],[-.682,.560,.0204,.054],[-.586,.597,.0135,.036],[-.571,.488,.0375,.098],
   [.643,.732,.0889,.215],[.581,.647,.0346,.0906],[.7205,.745,.0155,.036],[.692,.661,.0196,.047],[.606,.593,.0106,.0268]
]
// So far out that nobody under a parasol gets there, not even from the king's
// court. That is why they may be air to everything that moves.
export const beyond=380
const {pitch,fov}=titleView(16/9),high=Math.tan(fov*Math.PI/360),wide=high*16/9
export const aloft=picture.map(([x,y,w,h],i)=>{
   const away=beyond+(i%4)*9,n=Math.cos(pitch)+y*high*Math.sin(pitch),k=away/n
   return {at:new V(lookout.x+x*wide*k,lookout.y+(y*high*Math.cos(pitch)-Math.sin(pitch))*k,lookout.z-away),w:w*wide*k/2,h:h*high*k/2,big:h>.15}
})
// An egg that stands on its narrow end, from its crown (0) to its tip (1).
const girth=(v:number)=>mix(.52,1,smooth(-.16,.3,v))*(1-.82*smooth(.4,1.08,v)**1.15)
// Built like the crags of the isles: split blocks that lean on each other,
// tier below tier. Where it starts, how many go round, how wide and how long.
const tiers:[number,number,number,number][]=[[.02,8,.40,.42],[.2,9,.36,.44],[.42,7,.34,.42],[.62,5,.30,.36]]
export function skyRocks(u:Fields){
   const root=new T.Group(),rock=new Draft(),moss=new Draft(),r=rng(4417),p=new V(),leaf=new T.Color(),lean=new V()
   root.name='Rocks aloft'
   aloft.forEach(({at,w,h,big},o)=>{
      const top=at.y+h,turn=r(0,TAU),skew=r(.05,.12),askew=(a:number)=>1+skew*Math.sin(2*a+turn)+.05*Math.sin(3*a-turn)
      pillar(rock,p.set(at.x,0,at.z),top-.05*h,at.y-h*r(.9,1),w*.6,lean.set(Math.cos(turn),0,Math.sin(turn)).multiplyScalar(.03),r,1,r(),1.2)
      for(const [v,round,size,long] of big?tiers:tiers.slice(0,3)){
         const n=big?round:Math.ceil(round*.62)
         for(let i=0;i<n;i++){
            const a=(i+.37*v*9+r(-.24,.24))*TAU/n+turn,k=w*size*(big?1:1.3)*r(.78,1.2),lip=top-2*h*(v+r(-.03,.09)),deep=2*h*long*r(.72,1.16),low=clamp((top-lip+deep)/(2*h))
            const from=Math.max(.1,girth(v+.08)*askew(a)*w-k*.72),to=Math.max(0,girth(low)*w*.9-k*.6)
            pillar(rock,p.set(at.x+Math.cos(a)*from,0,at.z+Math.sin(a)*from),lip,Math.max(lip-deep,at.y-h*1.02),k,lean.set(-Math.cos(a),0,-Math.sin(a)).multiplyScalar((from-to)/deep),r,v<.1?1:.25,r(),r(1.02,1.36)*mix(1.05,.9,v))
         }
      }
      // Low shrubs all over the crown, ragged where they hang down the sides.
      const tufts=big?300:h>5?80:26
      for(let i=0;i<tufts;i++){
         const f=(i+.5)/tufts,a=i*2.39996+r(-.2,.2),reach=.10+.34*noise(Math.cos(a)*2.3+o*3.1,Math.sin(a)*2.3+5),over=clamp((f-.42)/.58),v=reach*over**.9
         const k=over>0?girth(v)*askew(a)*w*1.02:Math.sqrt(f/.42)*girth(0)*askew(a)*w,s=w*(big?r(.055,.115):r(.12,.2))*(1.1-.3*f)
         leaf.setHex(0x8f9c4d).lerp(new T.Color(i%3?0x6f8042:0xb0b362),r(0,1)).multiplyScalar(mix(1.1,.84,f))
         oval(moss,p.set(at.x+Math.cos(a)*k,top-2*h*v+(over>0?0:.09*h*(1-f/.42))+s*.1,at.z+Math.sin(a)*k),s*1.15,s*.85,s*1.15,leaf.getHex(),{segments:6,steps:4,from:99})
      }
   })
   const paint=celPaint(u,'vec3 g=brush(P.xz*.11+P.y*.13),h=brush(P.xy*.31+P.z*.17);base*=.66+.42*g.r+.36*h.g;wrap=.34;rim=.16;add=base*.06*day;')
   root.add(rock.mesh(cliff(u),'Rocks aloft'),moss.mesh(paint,'Moss aloft'))
   for(const m of root.children as T.Mesh<T.BufferGeometry,T.ShaderMaterial>[]){
      m.userData.noShade=m.userData.noClip=true
      // The air is thin up there. In the haze of the isles they would be gone.
      m.material.fragmentShader=m.material.fragmentShader.replace(/\bair\((\w+),\s*P\)/g,'air($1,mix(cameraPosition,P,.5))')
   }
   return root
}
