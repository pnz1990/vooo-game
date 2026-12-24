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
// The grass of every island. It wants the ground laid flat, two slow looks at
// the random field and a stroke of the brush, and how much the spot is lit up.
export const turf=/*glsl*/`
vec3 turf(vec4 paint,vec4 pattern,vec3 stroke,float lift){
   float value=sat(sat(.46+1.55*(pattern.r-.5)+.74*(paint.r-.5)+.94*lift)+.59*stroke.x-.18*stroke.z);
   vec3 grass=mix(vec3(.128,.224,.151),vec3(.568,.639,.285),value);
   grass=mix(grass,vec3(.71,.589,.316),.6*smoothstep(.446,.74,pattern.b+.59*stroke.y));
   return grass+vec3(.064,.069,.014)*stroke.y;
}
`
export const soil=/*glsl*/`
   vec2 p=P.xz;
   float slope=1.-smoothstep(.38,.76,n.y);
   vec2 plane=p+vec2(.449,.286)*P.y;
   vec4 grit=texture(randomField,plane*vec2(.86,.71));
   vec4 paint=texture(randomField,plane*.089+vec2(.475,.21));
   vec4 pattern=texture(randomField,plane*.021);
   float path=1.-smoothstep(-.057,.094,patchUV.x+(paint.g-.5)*.205+(grit.g-.5)*.092+(pattern.b-.5)*.262);
   path*=1.-smoothstep(72.,83.,patchUV.y);
   vec3 stroke=brush(plane*vec2(.214,.291)+.074*(pattern.gb-.5))*detail;
   vec3 grass=turf(paint,pattern,stroke,A.y-.5);
   float lines=smoothstep(.54,.64,grit.r+.08*grit.a);
   vec3 trail=mix(vec3(.493,.368,.29),vec3(.886,.727,.542),sat(.51+1.2*(paint.g-.51)+.4*(pattern.r-.5)+.29*grit.g));
   trail*=1.-lines*.089*detail+.27*stroke.x+.163*stroke.z;
   vec3 shelf=mix(vec3(.318,.319,.372),vec3(.608,.561,.495),paint.r);
   vec3 land=mix(mix(grass,shelf,slope),trail,path);
   float gritPattern=smoothstep(.58,.64,paint.r+.19*(grit.g-.5));
   float fold=sin(P.z*29.4+P.x*5.71+7.*pattern.g+1.47*paint.r);
   vec3 sand=mix(vec3(.299,.352,.292),vec3(.861,.762,.528),pattern.g+gritPattern*.116);
   sand*=.88+.176*grit.a+.14*fold+.36*(grit.g-.5);
   vec3 ground=mix(sand,land,smoothstep(.09,.71,P.y+.43*(paint.g-.5)));
   base=dye(ground)*mix(1.,.548+.31*grit.r+.47*paint.b+.078*grit.a+.37*stroke.y,detail);
   n=normalize(n+vec3(grit.g-.5,0.,grit.b-.5)*.186*detail+vec3(paint.g-.5,0.,paint.b-.5)*.151*detail);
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
  // Opaque paint has no reflected half-vector highlight. Two diffuse
  // transitions describe the form. Thin things catch a narrow transmitted edge.
  float face=.42*sat(.86*direct+.167)+.35*smoothstep(-.082,.28,direct)+.23*smoothstep(.49,.78,direct);
  float skyOpen=sat(.49+.482*n.y);
  float visibility=shadeAt(p,n);
  float occlusion=mix(1.,ao,ambientOcclusion);
  float backlit=sat(dot(key,-v));
  vec3 upper=ambientSky()*mix(.34,.82,skyOpen);
  vec3 bounce=mix(vec3(.18,.175,.128),vec3(.225,.152,.097),gold)*(.84-.54*n.y)*mix(.13,1.,day);
  #ifdef ROOF
  bounce*=1.-.88*roofed;nook=occlusion;
  #endif
  #ifdef BRICK
  // The windows are high up, so a floor gets much more of them than a wall.
  bounce*=1.-.55*housedAt;upper*=mix(1.,mix(.80,1.62,sq(skyOpen)),housedAt*day);
  #endif
  vec3 amb=(upper+bounce)*occlusion*indirect;
  vec3 warm=lightColour();
  float wrap=thin*transmission*sat(-direct*.59+.41)*(.33+.97*backlit);
  float edge=(1.-smoothstep(.015,.143,facing))*backlit*rim;
  vec3 light=amb+warm*((face*(1.21+.11*rough)+wrap)*visibility*mix(1.,occlusion,.54));
  vec3 shade=vec3(.71,.84,1.03)*base+vec3(.009,.013,.029);
  float shadowTint=(1.-smoothstep(.04,.71,face*visibility))*(.44+.41*gold);
  vec3 colour=mix(base,shade,shadowTint)*light;
  colour+=edge*(thin*.76+.086)*warm*visibility*mix(.38,1.,occlusion);
  return colour;
}
`
export function material(u:Fields,body:string,extra:Fields={},side:T.Side=T.DoubleSide){
 return new T.ShaderMaterial({uniforms:{...u,...extra},side,vertexColors:true,
 vertexShader:surfaceVert,fragmentShader:globals+penumbra+vSurface+BRDF+turf+/*glsl*/`
 void main(){
   if(isMirror*P.y<-.045)discard;
   vec3 n=normalize(N);
   if(!gl_FrontFacing)n=-n;
   vec3 base=C;
   float ao=A.x,rough=.824,thin=0.,rim=.26;
   vec3 add=vec3(0.);
   ${body}
   vec3 colour=wash(base,n,P,ao,rough,thin,rim)+add;
   colour=paintedLight(colour,base,n,P);
   gl_FragColor=vec4(air(colour,P),0.);
 }`})
}
