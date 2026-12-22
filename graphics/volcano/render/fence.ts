import * as T from 'three'
import {TAU} from '../../src/math'
import {globals,type Fields} from '../../src/render/field'
import {moat,ring} from '../stage/mountain'

// The moat burns man-high until the gate has heard the Ember Call. Three
// rings of tongues are cut out of one noise, so the Triplets can be seen
// running behind them, and there is never anything to sort.
const height=3.9
export function fence(u:Fields){
   const level={value:1},at:number[]=[],uv:number[]=[],ids:number[]=[],cols=132,rows=7
   for(const [k,r] of [13.95,13.45,12.8].entries()){
      const first=at.length/3
      for(let j=0;j<=rows;j++)for(let i=0;i<=cols;i++){
         const a=i/cols*TAU
         at.push(ring.x+Math.sin(a)*r,moat.level-.12+j/rows*height,-ring.n+Math.cos(a)*r)
         // Whole periods of the noise go round, or the ring would show a seam.
         uv.push(i/cols,j/rows+k*2)
      }
      for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){
         const p=first+i+j*(cols+1)
         ids.push(p,p+1,p+cols+2,p,p+cols+2,p+cols+1)
      }
   }
   const geo=new T.BufferGeometry()
   geo.setAttribute('position',new T.Float32BufferAttribute(at,3))
   geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
   geo.setIndex(ids)
   const mat=new T.ShaderMaterial({uniforms:{...u,level},side:T.DoubleSide,
      vertexShader:`uniform float t;varying vec2 q;varying float layer;varying vec3 P;
      void main(){
         layer=floor(uv.y*.5);q=vec2(uv.x,uv.y-layer*2.);P=position;
         float a=uv.x*${TAU.toFixed(5)},lean=q.y*q.y;
         P.xz+=vec2(sin(a),cos(a))*lean*(.26*sin(a*17.+t*2.7+layer*2.)+.16*sin(a*41.-t*4.3));
         gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);
      }`,
      fragmentShader:globals+`uniform float level;varying vec2 q;varying float layer;varying vec3 P;
      void main(){
         float shift=layer*.37,h=q.y;
         vec4 slow=texture(randomField,vec2(q.x*5.+shift,h*.115-t*.085));
         vec4 quick=texture(randomField,vec2(q.x*15.+shift*3.,h*.3-t*.27)+(slow.gb-.5)*.09);
         float gust=.8+.2*sin(q.x*50.27+t*.8+layer*2.1)*sin(q.x*25.13-t*.53);
         float f=slow.r*.74+quick.r*.66-.285-h/max(.02,level*gust)*.8;
         // The lens often hangs over the lava. Open a window for it.
         float near=smoothstep(2.4,7.6,distance(P,cameraPosition));
         float grain=fract(52.98*fract(dot(gl_FragCoord.xy,vec2(.0671,.00584))));
         if(f<0.||near<grain)discard;
         float w=fwidth(f)*1.4+.004;
         vec3 c=vec3(.86,.095,.012);
         c=mix(c,vec3(1.34,.31,.026),smoothstep(.07-w,.07+w,f));
         c=mix(c,vec3(1.58,.66,.085),smoothstep(.21-w,.21+w,f));
         c=mix(c,vec3(1.72,1.08,.3),smoothstep(.385-w,.385+w,f));
         gl_FragColor=vec4(c*(.86+.14*quick.g),1.);
      }`})
   const mesh=new T.Mesh(geo,mat)
   mesh.name='Wall of fire'
   mesh.userData.noShade=mesh.userData.noClip=true
   return {mesh,level}
}
