import * as T from 'three'
import {Draft} from '../art/mesh'
import {TAU,V,fbm,mix,rng,smooth,up} from '../math'
import {material} from '../render/surface'
import type {Fields} from '../render/field'
import {shy} from '../render/shy'
import {stand,type Instance} from './instances'

// Ivy. It climbs from a crack in the ground, or hangs down over an edge, and
// its rim is never a line: every tongue of it has got as far as it could.
export interface Patch{
   // A point of the wall, and the way out of it.
   at:(u:number,y:number)=>V;out:V
   u0:number;u1:number
   // Where it has its roots, and how far it may get. Less than the root: it hangs.
   root:number;reach:number
   // How closely it grows, 1 is a full coat, and its tones.
   full?:number;tones?:readonly number[]
   // Places it leaves alone, windows for example.
   free?:(u:number,y:number)=>boolean
}
const greens=[0x5c7a30,0x6f8e38,0x4a6a2c,0x869e44,0x3f5c2a] as const,autumn=[0xa8682e,0xb98a35] as const
export const ivyPaint=/*glsl*/`
   vec4 g=texture(randomField,P.xy*.43+P.z*.37);vec3 stroke=brush(patchUV*.9+g.gb*.2)*detail;
   float rib=smoothstep(.16,.03,abs(patchUV.x));
   base=C*(.62+.46*g.r+.34*stroke.x);base=mix(base,base*1.32+vec3(.025,.035,.006),rib*.45);
   thin=.62;rim=.26;rough=.88;ao=A.x;
`
export function ivyOf(u:Fields){
   const m=material(u,shy+ivyPaint)
   m.vertexShader=m.vertexShader.replace('C=color;','C=color;\n#ifdef USE_INSTANCING_COLOR\nC*=instanceColor;\n#endif\n').replace('P=(modelMatrix','transformed+=vec3(sin(t*1.1+position.y*3.),.4*sin(t*1.7+position.x*4.),cos(t*.9+position.x*3.))*.022*mask.y*(1.+wind);\n   P=(modelMatrix')
   return m
}
const sprigs:[T.BufferGeometry?,T.BufferGeometry?]=[]
// Seven leaves on one short stalk. Up is up, and z is the way out of the wall.
// From across the harbour each leaf is only a kite.
function sprig(far:0|1){
   const known=sprigs[far]
   if(known)return known
   const d=new Draft(),r=rng(41),c=new T.Color(),p=new V()
   for(let i=0;i<7;i++){
      const g=i*2.4,o=.07+.20*Math.sqrt(i/7),x=Math.cos(g)*o,y=Math.sin(g)*o-.03,turn=r(-.7,.7)+Math.PI,s=r(.115,.16),lift=.05+.075*(1-i/7)+r(0,.03),tilt=r(.25,.7)
      const X=new V(Math.cos(turn),Math.sin(turn),0),D=new V(-Math.sin(turn)*Math.cos(tilt),Math.cos(turn)*Math.cos(tilt),Math.sin(tilt)*.8),first=d.count
      const put=(u:number,v:number,z:number,ao:number)=>{p.set(x,y,lift).addScaledVector(X,u*s).addScaledVector(D,v*s);p.z+=z*s;d.point(p,c.setScalar(mix(.80,1.12,i/7)),u,v,ao,1,0)}
      // A heart with three points: middle, tip, and a shoulder on each side.
      put(0,-.25,.10,.55);put(0,.45,.20,.95);put(0,1.25,-.05,1);put(-.80,.12,-.06,.85);put(.80,.12,-.06,.85);put(-.42,-.52,-.10,.6);put(.42,-.52,-.10,.6)
      for(const [a,b,e] of far?[[0,2,3],[0,4,2]] as const:[[0,1,3],[1,2,3],[0,4,1],[1,4,2],[0,3,5],[0,6,4]] as const)d.triangle(first+a,first+b,first+e)
   }
   return sprigs[far]=d.geometry()
}
export function ivy(parent:T.Group,name:string,paint:T.Material,patches:readonly Patch[],{seed=7,distance=170,step=.30}:{seed?:number;distance?:number;step?:number}={}){
   const r=rng(seed*131+9),o=new T.Object3D(),basis=new T.Matrix4(),side=new V()
   for(const [k,q] of patches.entries()){
      const list:Instance[]=[],down=q.reach<q.root?-1:1,far=Math.abs(q.reach-q.root),full=q.full??1,tones=q.tones??greens
      side.crossVectors(up,q.out).normalize();basis.makeBasis(side,up,q.out)
      const wide=q.u1-q.u0,nu=Math.max(1,Math.round(wide/step)),ny=Math.max(1,Math.round(far/step))
      for(let i=0;i<nu;i++){
         const u0=q.u0+wide*(i+.5)/nu,shoulder=Math.sqrt(smooth(0,.24,(i+.5)/nu)*smooth(1,.76,(i+.5)/nu)),long=far*shoulder*(.24+.76*smooth(-.34,.42,fbm(u0*.55+seed*3.1+k*7.7,seed*1.7)))
         for(let j=0;j<ny;j++){
            const h=far*(j+.5)/ny
            if(h>long*r(.86,1.08))break
            const u=u0+r(-.5,.5)*step,y=q.root+down*(h+r(-.5,.5)*step),f=h/Math.max(.1,long)
            // Thinner towards its end, with a hole here and there.
            if(fbm(u*.8+k*3,y*.8+seed)<-.30+.34*f*f||r(0,1)>full*mix(1.05,.72,f*f)||q.free?.(u,y))continue
            o.position.copy(q.at(u,y)).addScaledVector(q.out,r(0,.05));o.quaternion.setFromRotationMatrix(basis);o.rotateZ(r(-.7,.7)+(r(0,1)<.2?TAU/2:0));o.rotateY(r(-.35,.35));o.scale.setScalar(r(.8,1.35)*mix(1.12,.72,f));o.updateMatrix()
            const tone=r(0,1)<.045?autumn[r(0,1)<.5?0:1]:tones[Math.floor(r(0,tones.length-.001))]
            list.push({mat:o.matrix.clone(),ink:new T.Color(tone).multiplyScalar(r(.86,1.16))})
         }
      }
      if(list.length){const m=stand(parent,name+' '+k,sprig(0),paint,list,distance);m.userData.distant=sprig(1);m.userData.relativeRadius=.026;m.computeBoundingSphere()}
   }
}
