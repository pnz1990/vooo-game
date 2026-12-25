import * as T from 'three'
import {Draft} from '../art/mesh'
import {V,rng} from '../math'
import {globals,type Fields} from '../render/field'

// Light that one can see: where it falls through a gap in the leaves, and where
// it dances in the air. Both only cost a few hundred triangles.
export interface Shaft{at:V;wide:number;high:number;power?:number}
/** Beams that lean with the sun and always turn their broad side to the eye. */
export function shafts(u:Fields,list:readonly Shaft[]){
   const b=new Draft(),r=rng(61),white=new T.Color(1,1,1)
   for(const o of list)for(let k=0;k<3;k++){
      const x=r(-.5,.5)*o.wide,z=r(-.5,.5)*o.wide,w=o.wide*r(.22,.52),first=b.count,phase=r()
      for(let j=0;j<=6;j++)for(const s of [-1,1])b.point(o.at.clone().add(new V(x,0,z)),white,s,j/6,w,o.high*r(.96,1),phase*.8+(o.power??1)*0)
      for(let i=first;i<b.count;i++)b.c[i*3]=o.power??1
      b.join(first,1,6)
   }
   const m=new T.ShaderMaterial({uniforms:u,vertexColors:true,transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneFactor,blendEquation:T.AddEquation,
      vertexShader:`attribute vec3 mask;varying vec3 P;varying vec2 st;varying vec3 info;uniform vec3 keyLight;uniform float t;
      void main(){
         vec3 up_=normalize(vec3(keyLight.x*.62,max(.62,keyLight.y),keyLight.z*.62));
         vec3 foot=position+up_*mask.y*uv.y/up_.y;
         vec3 side=normalize(cross(up_,cameraPosition-foot));
         P=foot+side*uv.x*mask.x*(1.+.35*(1.-uv.y));
         st=uv;info=vec3(mask.z,color.r,mask.y);
         gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);
      }`,
      fragmentShader:globals+`varying vec3 P,info;varying vec2 st;
      void main(){
         float edge=1.-st.x*st.x;edge*=edge;
         float ends=smoothstep(0.,.16,st.y)*smoothstep(1.,.62,st.y);
         float flick=.62+.38*sin(t*.23+info.x*41.);
         vec4 dust=texture(randomField,vec2(st.x*.21+info.x,P.y*.045-t*.006));
         float near_=smoothstep(1.2,4.5,distance(P,cameraPosition));
         float a=edge*ends*flick*(.42+.9*dust.r)*near_*info.y*day;
         vec3 ink=mix(vec3(.30,.27,.20),vec3(.42,.25,.12),gold);
         gl_FragColor=vec4(ink*a*.34*haze,0.);
      }`})
   const mesh=b.mesh(m,'Light between the leaves')
   mesh.renderOrder=40;mesh.userData.noShade=mesh.userData.noClip=true;mesh.frustumCulled=false
   return mesh
}
/** Fireflies by night, gold dust and petals by day. They drift about the eye,
 * so that a few hundred of them fill any wood. */
export function motes(u:Fields,{many=260,wide=26,high=9,ink='vec3(1.,.86,.36)',petal='vec3(.62,.40,.80)',floor=.4}:{many?:number;wide?:number;high?:number;ink?:string;petal?:string;floor?:number}={}){
   const b=new Draft(),r=rng(4177),white=new T.Color(1,1,1),p=new V()
   for(let i=0;i<many;i++){
      const first=b.count,kind=i%3===0?1:0,size=kind?r(.030,.055):r(.016,.034),phase=r()
      p.set(r(0,1),r(0,1),r(0,1))
      for(const [x,y] of [[-1,-1],[1,-1],[1,1],[-1,1]])b.point(p,white,x,y,size,phase,kind)
      b.quad(first,first+1,first+2,first+3)
   }
   const m=new T.ShaderMaterial({uniforms:u,transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneMinusSrcAlphaFactor,blendEquation:T.AddEquation,
      vertexShader:`attribute vec3 mask;varying vec3 P;varying vec2 st;varying vec4 info;uniform float t,wind;
      const vec3 span=vec3(${wide.toFixed(1)},${high.toFixed(1)},${wide.toFixed(1)});
      void main(){
         float ph=mask.y*6.283,petal=mask.z;
         vec3 drift=vec3(sin(t*.31+ph)*1.4+t*mix(.05,.34,petal),mix(sin(t*.43+ph*3.)*.7,-t*.42,petal),cos(t*.27+ph*2.)*1.4+t*mix(.02,.12,petal));
         vec3 q=position*span+drift,origin=vec3(cameraPosition.x,cameraPosition.y,cameraPosition.z)-span*vec3(.5,.36,.5);
         P=origin+mod(q-origin,span);
         vec3 e=abs(P-origin-span*.5)/(span*.5);
         float inside=1.-smoothstep(.72,1.,max(max(e.x,e.y),e.z));
         st=uv;info=vec4(ph,petal,inside,mask.x);
         vec4 v=viewMatrix*vec4(P,1.);
         float turn=t*(1.4+mask.y)+ph,s=sin(turn),c=cos(turn);
         vec2 k=mix(uv*2.6,mat2(c,s,-s,c)*vec2(uv.x,uv.y*.55*(.4+.6*abs(sin(turn*.7)))),petal);
         v.xy+=k*mask.x;
         gl_Position=projectionMatrix*v;
      }`,
      fragmentShader:globals+`varying vec3 P;varying vec2 st;varying vec4 info;
      void main(){
         if(P.y<${floor.toFixed(2)})discard;
         float d=dot(st,st),far=distance(P,cameraPosition),near_=smoothstep(.5,1.6,far);
         if(info.y>.5){
            float a=(1.-smoothstep(.72,1.,d))*info.z*near_;
            if(a<.01)discard;
            vec3 c=dye(${petal})*mix(vec3(.10,.10,.26),mix(vec3(1.1),vec3(1.35,.95,.72),gold),day);
            gl_FragColor=vec4(air(c,P)*a,a);return;
         }
         float blink=pow(.5+.5*sin(t*(1.1+fract(info.x)*1.3)+info.x*5.),3.);
         float core=exp(-d*9.),halo=exp(-d*2.6)-.074;
         float night=mix(1.7*blink,.30+.25*blink,day);
         gl_FragColor=vec4(${ink}*(core*1.5+max(0.,halo)*.34)*night*info.z*near_,0.);
      }`})
   const mesh=b.mesh(m,'Fireflies and petals')
   mesh.renderOrder=41;mesh.userData.noShade=mesh.userData.noClip=true;mesh.frustumCulled=false
   return mesh
}
