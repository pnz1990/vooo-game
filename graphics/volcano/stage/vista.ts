import * as T from 'three'
import {V,TAU,clamp,fbm,mix,noise,profile} from '../../src/math'
import {Draft} from '../../src/art/mesh'
import {globals,type Fields} from '../../src/render/field'
import {surfaceVert,vSurface} from '../../src/render/surface'

// Three folded chains. The notch in the west stays open to the evening
// sun from the ferry landing and from the road on the far side of the ravine.
// Bearings are relative to the island, so the peaks separate on approach.
const teeth=[
   [-180,.12],[-145,.24],[-126,.089],[-105,.21],[-89,.125],[-80,.202],[-67,.067],[-54,.15],[-46,.09],[-39,.075],[-35,.015],
   [-29,.02],[-25,-.008],[-20,0],[-17,.003],[-12,.056],[-8,.02],[-5,.023],[4,.089],[11,.07],[22,.171],[28,.078],[35,.16],
   [48,.117],[56,.244],[63,.086],[72,.135],[99,.067],[107,.166],[124,.112],[140,.089],[150,.228],[165,.06],[180,.12]
]
function outline(a:number,layer:number){
   const x=Math.sin(a),z=Math.cos(a),d=layer*14
   const cliffs=fbm(x*21+d,z*21,5),crags=fbm(x*106,z*106+d,4)
   const ridge=profile(teeth,Math.atan2(x,z)*360/TAU,1,.48)
   const g=clamp(Math.abs(a+.345)*7,.29,1)
   return (ridge*(.81+.45*cliffs)+(cliffs*.044+crags*.018)*g)*[.74,.48,.33][layer]+[.006,-.012,-.023][layer]
}

export function vista(u:Fields){
   const root=new T.Group(),b=new Draft(),v=new V()
   root.name='Distant ridges'
   for(const [layer,away] of [930,598,336].entries()){
      const start=b.count,N=[1572,1472,1292][layer],rows=10
      for(let i=0;i<=N;i++){
         const a=i%N*TAU/N-Math.PI,si=Math.sin(a),co=Math.cos(a)
         const height=(outline(a,layer)+.018)*away
         const rib=noise(si*69+layer*7,co*69)-.5
         const base=away*(1+.163*fbm(si*4,co*4,3))
         const cut=noise(si*27,co*27+layer*16)
         const c=new T.Color(0x372c48).lerp(new T.Color(0x825252),cut*.76)
         for(let j=0;j<=rows;j++){
            const f=j/rows
            const fold=fbm(si*52+f,co*52+f*2,3)
            const r=base+away*(.083*rib+.043*fold-f*(.155+.15*cut+.027*fold))
            const h=mix(height,-23,Math.pow(f,.85))+away*.071*(fold+rib)*f*(1-f)
            const shift=f*(23*fold+4*layer)
            v.set(si*r+co*shift,h,-co*r-64+si*shift)
            b.point(v,c,si,co,1,layer,f)
         }
      }
      b.join(start,rows,N,true)
   }
   const m=b.mesh(new T.ShaderMaterial({uniforms:u,side:T.DoubleSide,vertexColors:true,vertexShader:surfaceVert,
   fragmentShader:globals+vSurface+`
   void main(){
      vec3 dir=normalize(P-cameraPosition);
      vec3 n=normalize(N);
      if(dot(n,dir)>0.)n=-n;
      vec3 paint=brush(vec2(P.x*.026+P.z*.013,P.y*.02));
      float g=smoothstep(.01,.35,dot(keyLight,n)+.26*paint.x);
      vec3 chalk=vec3(.216,.168,.179)*mix(vec3(1.),vec3(1.59,.91,.38),gold);
      vec3 col=(C*(.81+.39*paint.g)+chalk*g)*mix(.2,1.,day);
      float a=sunward(dir),f=exp(-a*a*7.);
      float layer=1.-A.y*.5;
      float up=smoothstep(.025,.24,dir.y);
      vec3 blue=mix(vec3(.13,.26,.501),vec3(.36,.199,.384),gold)*mix(.19,1.,day);
      vec3 mist=mix(blue,horizonTint(dir),sat(.24+.58*layer+.61*f-.31*up));
      mist+=vec3(.256,.096,.012)*gold*f;
      col=mix(col,mist,sat(.52+.36*layer+.41*A.z-.084*up));
      gl_FragColor=vec4(col,0.);
   }`}), 'Far fold')
   m.userData.noClip=m.userData.noShade=true
   m.frustumCulled=false
   root.add(m)
   return root
}
