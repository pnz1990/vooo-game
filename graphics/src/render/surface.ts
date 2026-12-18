import * as T from 'three'
import {globals,type Fields} from './field'
import {penumbra} from './shadow'

export const surfaceVert=/*glsl*/`
 attribute vec3 mask;
 varying vec3 P,N,C,A;
 varying vec2 patchUV;
 uniform float t,wind;
 #include <common>
 #include <skinning_pars_vertex>
 void main(){
   vec3 transformed=position;
   vec3 objectNormal=normal;
   #include <skinbase_vertex>
   #include <skinning_vertex>
   #include <skinnormal_vertex>
   C=color;A=mask;
   patchUV=uv;
   #ifdef USE_INSTANCING
    transformed=(instanceMatrix*vec4(transformed,1.)).xyz;
    objectNormal=mat3(instanceMatrix)*objectNormal;
   #endif
   P=(modelMatrix*vec4(transformed,1.)).xyz;
   N=normalize(mat3(modelMatrix)*objectNormal);
   gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);
 }
`
export const soil=/*glsl*/`
   vec2 p=P.xz;
   float slope=1.-smoothstep(.38,.76,n.y);
   vec2 plane=p+vec2(.449,.286)*P.y;
   vec4 grit=texture(randomField,plane*vec2(.86,.71));
   vec4 paint=texture(randomField,plane*.089+vec2(.475,.21));
   vec4 pattern=texture(randomField,plane*.021);
   float path=1.-smoothstep(-.057,.058,patchUV.x+(paint.g-.5)*.205+(grit.g-.5)*.092+(pattern.b-.5)*.262);
   path*=1.-smoothstep(72.,83.,patchUV.y);
   float sunMeadow=sat(.46+1.55*(pattern.r-.5)+.74*(paint.r-.5)+.94*(A.y-.5));
   vec3 grass=mix(vec3(.13,.207,.081),vec3(.598,.641,.163),sunMeadow);
   float lines=smoothstep(.54,.64,grit.r+.08*grit.a);
   vec3 trail=mix(vec3(.483,.308,.185),vec3(.776,.594,.418),sat(.51+1.2*(paint.g-.51)+.4*(pattern.r-.5)+.29*grit.g));
   trail=mix(trail,trail*.716,lines*.37*detail);
   vec3 shelf=mix(vec3(.318,.319,.372),vec3(.608,.561,.495),paint.r);
   vec3 land=mix(mix(grass,shelf,slope),trail,path);
   float gritPattern=smoothstep(.58,.64,paint.r+.19*(grit.g-.5));
   float fold=sin(P.z*29.4+P.x*5.71+7.*pattern.g+1.47*paint.r);
   vec3 sand=mix(vec3(.299,.352,.292),vec3(.861,.762,.528),pattern.g+gritPattern*.116);
   sand*=.88+.176*grit.a+.14*fold+.36*(grit.g-.5);
   vec3 ground=mix(sand,land,smoothstep(.09,.71,P.y+.43*(paint.g-.5)));
   base=dye(ground)*mix(1.,.435+.35*grit.r+.67*paint.b+.16*grit.a,detail);
   n=normalize(n+vec3(grit.g-.5,0.,grit.b-.5)*.298*detail+vec3(paint.g-.5,0.,paint.b-.5)*.239*detail);
   ao=mix(.64,.96,paint.r);
   rough=.89;
`
export const vSurface=/*glsl*/`
 varying vec3 P,N,C,A;
 varying vec2 patchUV;
`
export const BRDF=/*glsl*/`
vec3 wash(vec3 base,vec3 n,vec3 p,float ao,float rough,float thin,float rim){
  vec3 v=normalize(cameraPosition-p);
  vec3 key=keyLight;
  float facing=sat(dot(n,v));
  float direct=dot(n,key);
  float diffuse=mix(sat(.88*direct+.13),smoothstep(-.05,.52,direct),.36);
  float skyOpen=sat(.52+.47*n.y);
  float visibility=shadeAt(p,n);
  float occlusion=mix(1.,ao,ambientOcclusion);
  float backlit=sat(dot(key,-v));
  vec3 upper=ambientSky()*mix(.31,.78,skyOpen);
  vec3 bounce=mix(vec3(.205,.19,.114),vec3(.171,.128,.084),gold)*(.84-.54*n.y)*mix(.13,1.,day);
  vec3 amb=(upper+bounce)*occlusion*indirect;
  vec3 warm=lightColour();
  float wrap=thin*transmission*sat(-direct*.62+.47)*(.38+1.18*backlit);
  vec3 light=amb+warm*(diffuse*1.51+wrap)*visibility*mix(1.,occlusion,.54);
  vec3 halfV=normalize(v+key);
  float spec=pow(max(0.,dot(n,halfV)),mix(143.,9.,rough*rough));
  float edge=pow(1.-facing,3.6)*(.037+backlit*backlit*rim);
  vec3 colour=base*light+((1.-rough)*.231*spec+edge)*warm*visibility;
  return colour;
}
`
export function material(u:Fields,body:string,extra:Fields={},side:T.Side=T.DoubleSide){
 return new T.ShaderMaterial({uniforms:{...u,...extra},side,vertexColors:true,
 vertexShader:surfaceVert,fragmentShader:globals+penumbra+vSurface+BRDF+/*glsl*/`
 void main(){
   if(isMirror*P.y<-.045)discard;
   vec3 n=normalize(N);
   if(!gl_FrontFacing)n=-n;
   vec3 base=C;
   float ao=A.x,rough=.824,thin=0.,rim=.26;
   vec3 add=vec3(0.);
   ${body}
   vec3 colour=wash(base,n,P,ao,rough,thin,rim)+add;
   gl_FragColor=vec4(air(colour,P),0.);
 }`})
}
