import * as T from 'three'
import {Draft} from '../art/mesh'
import {ring,sweep} from '../art/sweep'
import {celPaint} from '../cast/paint'
import {V,TAU,mix,rng,smooth} from '../math'
import type {Fields} from '../render/field'

// Wind one can see: fine strokes that race along a stream of air, and curl at
// the end. `power` from 0 to 1 says how hard it blows just now.
export interface Stream{
   /** Where it comes out, how it runs, and how wide it is on the way. */
   path:readonly V[]
   wide:readonly [from:number,to:number]
   many?:number
}
export function breeze(u:Fields,streams:readonly Stream[],{seed=5,pace=9.5,size=.0125}:{seed?:number;pace?:number;size?:number}={}){
   const b=new Draft(),r=rng(seed),white=new T.Color(1,1,1),power={value:0}
   for(const {path,wide,many=16} of streams){
      const curve=new T.CatmullRomCurve3(path.map(p=>p.clone())),long=curve.getLength(),side=new V(),up=new V(0,1,0),t=new V()
      for(let i=0;i<many;i++){
         const a=r(0,TAU),far=Math.sqrt(r(.02,1)),from=r(0,.22),to=r(.72,1),turns=r(-.7,.7),curl=r()<.4,ph=r(),n=16,first=b.count
         const line=Array.from({length:n+1},(_,k)=>{
            const f=mix(from,to,k/n),p=curve.getPointAt(f);curve.getTangentAt(f,t);side.crossVectors(t,up).normalize();const top=new V().crossVectors(side,t)
            const w=mix(wide[0],wide[1],f)*far,q=a+turns*f*2.4,c=curl?smooth(.78,1,k/n)*.42:0,z=smooth(.78,1,k/n)*5
            return ring(p.addScaledVector(side,Math.cos(q)*w+c*Math.sin(z)).addScaledVector(top,Math.sin(q)*w+c*(1-Math.cos(z))),size*Math.sin(Math.PI*(.06+.88*k/n)))
         })
         sweep(b,line,white,{sides:4,divisions:n*3})
         // Where on its way each point is, in metres, and when this stroke sets off.
         for(let k=first;k<b.count;k++){b.uv[2*k+1]+=from*long;b.mask[3*k]=1;b.mask[3*k+1]=ph;b.mask[3*k+2]=long}
      }
   }
   const m=celPaint(u,`
      float run_=fract((patchUV.y-t*${pace.toFixed(2)})/(A.z*.62)+A.y),on_=smoothstep(.0,.06,run_)*(1.-smoothstep(.30,.52,run_))*power;
      if(on_<.12+.5*texture(randomField,vec2(patchUV.y*.5,A.y)).g*(1.-on_))discard;
      base=dye(vec3(.70,.80,.90));add=base*mix(.04,.10,day);rim=.1;`,{power})
   m.fragmentShader='uniform float power;\n'+m.fragmentShader
   const mesh=b.mesh(m,'Wind');mesh.userData.noShade=mesh.userData.noMirror=true
   return {mesh,power}
}
