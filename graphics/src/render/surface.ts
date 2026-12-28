import * as T from 'three'
import {globals,type Fields} from './field'
import {emboss} from './emboss'
import {grit} from './grit'
import {penumbra} from './shadow'

export const surfaceVert=/*glsl*/`
 attribute vec3 mask;
 varying vec3 P,N,C,A;
 varying vec2 patchUV;
 uniform float t,wind;
 void main(){
   vec3 transformed=position;
   vec3 objectNormal=normal;
   #ifdef USE_SKINNING
    mat4 limb=skinning();
    transformed=(limb*vec4(transformed,1.)).xyz;
    objectNormal=mat3(limb)*objectNormal;
   #endif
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
  nearby();sheer(min(1.,thin*2.4));
  float visibility=shadeAt(p,n)*sunLeft;
  float occlusion=mix(1.,ao*skyLeft,ambientOcclusion);
  float backlit=sat(dot(key,-v));
  vec3 upper=ambientSky()*mix(.34,.82,skyOpen);
  vec3 bounce=mix(vec3(.18,.175,.128),vec3(.225,.152,.097),gold)*(.84-.54*n.y)*mix(.13,1.,day);
  #ifndef LID
  // Where the lattice knows better, the bounce that is the same everywhere makes way for it.
  vec4 around=lattice(p,n);upper*=mix(1.,mix(.34,1.08,around.a),knows);bounce=bounce*mix(1.,.30,knows)+around.rgb*lightColour()*latticeTune.x;
  #endif
  #ifdef ROOF
  bounce*=1.-.88*roofed;nook=occlusion;
  #endif
  #ifdef BRICK
  // The windows are high up, so a floor gets much more of them than a wall.
  float room=housedAt*(1.-sunken);
  bounce*=1.-.55*housedAt*(1.-knows);upper*=mix(1.,mix(.80,mix(1.62,1.36,knows),sq(skyOpen)),housedAt*day);
  // The best of them look north, and what turns its back on them is a good deal darker.
  upper*=mix(1.,.66+.62*smoothstep(-.9,.9,-n.z+.35*n.y),room*knows);
  #endif
  vec3 amb=((upper+bounce)*occlusion+neighbourGlow)*indirect;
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
 vertexShader:surfaceVert,fragmentShader:globals+penumbra+vSurface+BRDF+turf+emboss+grit+/*glsl*/`
 void main(){
   if(isMirror*(P.y-tide)<-.045)discard;
   vec3 n=normalize(N);
   if(!gl_FrontFacing)n=-n;
   vec3 base=C;
   // calm is for what is nearly white: in full sun it keeps its strokes and does not burn out.
   float ao=A.x,rough=.824,thin=0.,rim=.26,calm=0.;
   vec3 add=vec3(0.);
   ${body}
   vec3 colour=wash(base,n,P,ao,rough,thin,rim)+add;
   colour=paintedLight(colour,base,n,P);
   if(calm>0.){
      float most=max(colour.r,max(colour.g,colour.b))*exp2(exposure);
      if(most>.56)colour*=mix(1.,(.56+.28*(1.-exp(-(most-.56)*1.25)))/most,calm);
   }
   gl_FragColor=vec4(air(colour,P),0.);
 }`})
}
