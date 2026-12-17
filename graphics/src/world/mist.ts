import * as T from 'three'
import { Draft } from '../art/mesh'
import { stage } from './layout'
import { rng,V } from '../math'
import {globals,type Fields} from '../render/field'

// Ribbons of mist intersect the front and back slopes at different elevations.
// Each contains uneven updrafts. Attenuation goes to zero as the observer nears.
export function valleyClouds(u:Fields){
 const rand=rng(15147),b=new Draft(),white=new T.Color()
 function tuft(x:number,y:number,z:number,w:number,h:number,o:number,roll:number,light:number){
    const start=b.count,position=stage(x,y,z)
    const gain=z/1260,phase=rand(0,100)
    for(const [i,j] of [[-1,-1],[1,-1],[1,1],[-1,1]]){
       const p=new V(position.x+i*w*gain,position.y+(j*h+i*w*roll)*gain,position.z)
       b.point(p,white,i,j,o,phase,light)
    }
    b.quad(start,start+1,start+2,start+3)
 }
 function ribbon(x:number,y:number,z:number,w:number,h:number,count:number,o:number,slope:number){
    tuft(x,y,z,w,h*.96,o*.63,slope,.4)
    for(let i=0;i<count;i++){
      const s=rand(-.91,.91),k=(1-s*s)
      const nw=rand(.106,.345)*w*(.49+k*.71)
      const nh=h*rand(.39,1.19)*(.46+k*.64)
      tuft(x+w*s,y-w*s*slope+rand(-.37,.37)*h,z-i*.24,nw,nh,o*rand(.55,1),slope*rand(.31,1.5),rand(.18,.81))
    }
 }
 ribbon(1349,179,437,245,35,14,.35,.357)
 ribbon(1204,114,422,92,16,8,.58,.166)
 ribbon(1008,166,395,123,23,11,.55,.177)
 ribbon(875,209,374,88,15,8,.24,.273)
 ribbon(1321,227,329,241,32,18,.54,.217)
 ribbon(1012,247,326,186,25,12,.49,.12)
 ribbon(762,297,306,171,16,11,.41,.321)
 ribbon(447,339,294,165,32,12,.27,.18)
 ribbon(324,327,259,111,19,7,.21,.18)
 ribbon(871,318,252,172,25,17,.66,.029)
 ribbon(737,350,230,89,9,6,.27,.18)
 ribbon(1198,291,227,180,22,11,.37,.11)
 const mesh=b.mesh(new T.ShaderMaterial({uniforms:u,transparent:true,depthWrite:false,side:T.DoubleSide,
 vertexShader:`
 attribute vec3 mask;
 varying vec3 P, data;
 varying vec2 plane;
 uniform float t,wind;
 void main(){
   data=mask; P=position;
   P.x+=sin(t*.052+.02*mask.y)*3.*wind;
   plane=uv;
   gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);
 }`,
 fragmentShader:globals+`
 varying vec3 P, data;
 varying vec2 plane;
 void main(){
   vec2 x=(P.xy-vec2(t*wind*.37,0.))*vec2(.019,.030)+data.y;
   vec4 a=texture(randomField,x*.73);
   vec4 b=texture(randomField,x*.24);
   vec2 q=plane+.385*(a.gb-.5)+.32*(b.gb-.5);
   float k=sat(1.-dot(q,q));
   float density=k*sat(2.*k)*(.38+.55*b.r+.49*a.r);
   if(density<.001)discard;
   float light=sat(.55+q.y*.68-q.x*.29+.72*(a.r-.5)+.57*(b.r-.5));
   vec3 dir=normalize(P-cameraPosition);
   float warmth=gold*exp(-8.*sq(sunward(dir)));
   vec3 blue=mix(vec3(.368,.501,.689),vec3(.94,.936,.999),light);
   vec3 base=mix(blue,vec3(1.,.734,.719),gold*.218+warmth*.50);
   base+=data.z*vec3(.125,.057,.023)*light;
   float m=smoothstep(8.,99.,distance(P,cameraPosition));
   vec3 rgb=dye(base)*mix(vec3(.052,.074,.219),vec3(1.),day);
   gl_FragColor=vec4(rgb,data.x*density*.91*min(1.,cloud)*m*atmosphere*min(1.,haze));
 }
 `}), 'Cloud inversions')
 mesh.material.forceSinglePass=true
 mesh.renderOrder=110
 return mesh
}
