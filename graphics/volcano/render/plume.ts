import * as T from 'three'
import {TAU} from '../../src/math'
import {globals,type Fields} from '../../src/render/field'
import {core} from '../stage/mountain'

// Smoke rolls off the crater all day. It leans with the high wind and
// takes the colour of the fire on its lower side.
export function plume(u:Fields){
   const geo=new T.CylinderGeometry(1,1,1,48,40,true)
   const mat=new T.ShaderMaterial({uniforms:u,transparent:true,depthWrite:false,side:T.DoubleSide,
      vertexShader:`uniform float t;varying vec2 q;varying float face;varying vec3 P;
      void main(){
         float h=position.y+.5,a=uv.x*${TAU.toFixed(5)};
         float r=mix(9.,46.,pow(h,1.25))*(1.+.17*sin(a*3.+h*9.-t*.23)+.1*sin(a*7.-h*17.+t*.31));
         vec3 p=vec3(cos(a)*r+h*h*74.+5.*sin(h*6.-t*.1),44.+h*140.,sin(a)*r-h*h*36.);
         p.xz+=vec2(${core.x.toFixed(1)},${(-core.n).toFixed(1)});
         q=vec2(uv.x,h);P=p;
         vec4 v=viewMatrix*vec4(p,1.);
         vec3 out3=normalize(mat3(viewMatrix)*vec3(cos(a),.1,sin(a)));
         face=abs(dot(out3,normalize(v.xyz)));
         gl_Position=projectionMatrix*v;
      }`,
      fragmentShader:globals+`varying vec2 q;varying float face;varying vec3 P;
      void main(){
         vec2 s=vec2(q.x*3.,q.y*2.1-t*.013);
         vec4 a=texture(randomField,s*.42);
         vec4 b=texture(randomField,s*1.27+a.gb*.23-vec2(0.,t*.01));
         float puff=a.r*.62+b.r*.48;
         float alpha=smoothstep(.3,.62,puff+.24*(1.-q.y))*smoothstep(.05,.6,face)*smoothstep(0.,.05,q.y)*pow(1.-q.y,1.1);
         // From inside the crater it would be a wall. Thin it out up close.
         alpha*=smoothstep(22.,58.,distance(P,cameraPosition));
         vec3 smoke=mix(vec3(.2,.145,.15),vec3(.68,.47,.34),sat(puff*1.5-.42))*mix(.16,1.,day);
         smoke=dye(smoke)+vec3(1.6,.36,.05)*exp(-q.y*13.)*(.4+.8*b.g);
         gl_FragColor=vec4(smoke,alpha*.9);
      }`})
   const mesh=new T.Mesh(geo,mat)
   mesh.name='Crater smoke';mesh.frustumCulled=false;mesh.renderOrder=20
   mesh.userData.noShade=mesh.userData.noClip=true
   return mesh
}
