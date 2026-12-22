import {Box3} from 'three'
import {describe,expect,it} from 'vitest'
import {V,TAU,rng} from '../src/math'
import {Ledge} from '../cherry/render/ledge'
import {cap,heart,inset,isleOf,isles,onCap} from '../cherry/stage/isles'

const near=isles.filter(s=>!s.far&&s!==heart)
describe('What the ground of an isle hides',()=>{
   it('is behind it, all of it, from wherever one looks',()=>{
      const r=rng(77),eye=new V(),box=new Box3(),p=new V()
      let hidden=0
      for(const s of near){
         const o=new Ledge(s),wide=s.w+s.d
         for(let i=0;i<260;i++){
            const a=r(0,TAU),d=r(0,wide),x=s.x+Math.cos(a)*d,n=s.n+Math.sin(a)*d
            eye.set(x,Math.max(s.y+r(.2,14),cap(s,x,n)+.2),-n)
            if(!o.under(eye))continue
            for(let j=0;j<24;j++){
               const b=r(0,TAU),l=r(0,3*wide),q=r(.1,9)
               p.set(s.x+Math.cos(b)*l,s.y-r(.3,70),-(s.n+Math.sin(b)*l))
               box.setFromCenterAndSize(p,new V(q*r(.3,2),q*r(.3,1),q*r(.3,2)))
               if(!o.hides(eye,box))continue
               hidden++
               for(let k=0;k<9;k++){
                  // Where the line of sight meets the lid there is turf above it.
                  const at=k<8?new V(k&1?box.max.x:box.min.x,k&4?box.max.y:box.min.y,k&2?box.max.z:box.min.z):p.clone(),f=(eye.y-o.y)/(eye.y-at.y)
                  at.sub(eye).multiplyScalar(f).add(eye)
                  if(inset(s,at.x,-at.z)<.2||cap(s,at.x,-at.z)<o.y||f>=1)expect.fail(`${s.id}: ${eye.toArray().map(v=>v.toFixed(2))} sees ${at.toArray().map(v=>v.toFixed(2))}`)
               }
            }
         }
      }
      expect(hidden).toBeGreaterThan(9000)
   })
   it('is the rock underfoot as well, because no line to the brink crosses a bay',()=>{
      const eye=new V(),rim:[number,number]=[0,0]
      for(const s of near){
         const o=new Ledge(s)
         for(let i=0;i<48;i++){
            // The furthest place from which the rock is left out.
            let f=.9;const a=i*TAU/48
            do{onCap(s,a,f-=.02,rim);eye.set(rim[0],s.y+3,-rim[1])}while(!o.beneath(eye))
            for(let j=0;j<72;j++){
               onCap(s,j*TAU/72,1,rim)
               for(let t=1;t<12;t++)if(inset(s,eye.x+(rim[0]-eye.x)*t/12,-eye.z+(rim[1]+eye.z)*t/12)<-.05)expect.fail(`${s.id}: over the bay at ${rim.map(v=>v.toFixed(1))}`)
            }
         }
      }
   })
   it('is most of the tree, when one stands on the dancing floor',()=>{
      const o=new Ledge(isleOf.get('court')!),eye=new V(108.7,161.1,-42.2)
      expect(o.under(eye)&&o.beneath(new V(106,161,-41))).toBe(true)
      let all=0,gone=0
      for(let x=-60;x<=60;x+=10)for(let n=-60;n<=60;n+=10){
         const y=130-.018*(x*x+n*n)
         if(y<80)continue
         all++;if(o.hides(eye,new Box3(new V(x-5,y-8,-n-5),new V(x+5,y+2,-n+5))))gone++
      }
      expect(gone/all).toBeGreaterThan(.9)
      // The forecourt next door is in plain sight from the brink.
      expect(o.hides(new V(112,159.8,-36),new Box3(new V(119,153,-36),new V(121,154,-34)))).toBe(false)
   })
})
