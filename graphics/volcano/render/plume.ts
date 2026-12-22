import * as T from 'three'
import {TAU} from '../../src/math'
import {globals,type Fields} from '../../src/render/field'

// Smoke rolls off a crater all day. It leans with the high wind and takes
// the colour of the fire on its lower side.
export interface Column {x:number;n:number;y:number;h:number;r0:number;r1:number;lean:number;near:boolean;seed:number}
let tube:T.BufferGeometry|undefined
export function plume(u:Fields,o:Column){
   tube??=new T.CylinderGeometry(1,1,1,40,30,true)
   const mat=new T.ShaderMaterial({uniforms:{...u,foot:{value:new T.Vector4(o.x,o.y,-o.n,o.h)},form:{value:new T.Vector4(o.r0,o.r1,o.lean,o.seed)}},
      transparent:true,depthWrite:false,side:o.near?T.DoubleSide:T.FrontSide,
      vertexShader:`uniform float t;uniform vec4 foot,form;varying vec2 q;varying float face;varying vec3 P;
      void main(){
         float h=position.y+.5,a=uv.x*${TAU.toFixed(5)},w=t+form.w*31.;
         float r=mix(form.x,form.y,pow(h,1.25))*(1.+.17*sin(a*3.+h*9.-w*.23)+.1*sin(a*7.-h*17.+w*.31));
         vec3 p=vec3(cos(a)*r+h*h*form.z+form.y*.11*sin(h*6.-w*.1),h*foot.w,sin(a)*r-h*h*form.z*.49)+foot.xyz;
         q=vec2(uv.x,h);P=p;
         vec4 v=viewMatrix*vec4(p,1.);
         vec3 out3=normalize(mat3(viewMatrix)*vec3(cos(a),.1,sin(a)));
         face=abs(dot(out3,normalize(v.xyz)));
         gl_Position=projectionMatrix*v;
      }`,
      fragmentShader:globals+`varying vec2 q;varying float face;varying vec3 P;uniform vec4 form;
      void main(){
         vec2 s=vec2(q.x*3.,q.y*2.1-t*${o.near?'.013':'.0045'}+form.w);
         vec4 a=texture(randomField,s*.42);
         vec4 b=texture(randomField,s*1.27+a.gb*.23-vec2(0.,t*.01));
         float puff=a.r*.62+b.r*.48;
         float alpha=smoothstep(.3,.62,puff+.24*(1.-q.y))*smoothstep(.05,.6,face)*smoothstep(0.,.05,q.y)*pow(1.-q.y,1.1);
         // From inside the crater it would be a wall. Thin it out up close.
         ${o.near?'alpha*=smoothstep(22.,58.,distance(P,cameraPosition));':''}
         vec3 smoke=mix(vec3(.2,.145,.15),vec3(.68,.47,.34),sat(puff*1.5-.42))*mix(.16,1.,day);
         smoke=dye(smoke)+vec3(1.6,.36,.05)*exp(-q.y*${o.near?'13.':'19.'})*(.4+.8*b.g);
         ${o.near?'':'smoke=mix(smoke,horizonTint(normalize(P-cameraPosition)),.36);'}
         gl_FragColor=vec4(smoke,alpha*${o.near?'.9':'.8'});
      }`})
   mat.forceSinglePass=true
   const mesh=new T.Mesh(tube,mat)
   mesh.name=o.near?'Crater smoke':'Far smoke';mesh.frustumCulled=false;mesh.renderOrder=o.near?20:19
   mesh.userData.noShade=mesh.userData.noClip=true
   return mesh
}
