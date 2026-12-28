import * as T from 'three'
import {surfaceVert,vSurface} from '../render/surface'
import {penumbra} from '../render/shadow'
import {globals,type Fields} from '../render/field'

// Two graphic shadow boundaries, with a narrow sun-coloured terminator.
// No specular lobes or screen-space silhouette strokes. Cosmetics, garment
// inlays, hair and instrument all share this lighting convention.
export const figure=/*glsl*/`
uniform float display;
// How far the edge between light and shade spreads. On something as big as a house a sharp one is a stripe.
float broad=0.;
vec3 cel(vec3 base,vec3 n,vec3 p,float occlusion,float wrap,float edgeWidth,float spice,float softShadow) {
 vec3 toEye=normalize(cameraPosition-p);
 vec3 key=normalize(mix(keyLight,vec3(-.54,.73,.51),display));
 vec3 rimDir=normalize(mix(sun,vec3(.82,.43,-.5),display));
 float lambert=dot(n,key);
 float f=sat(dot(toEye,n));
 float opening=sat(.503+.497*n.y);
 nearby();
 float occ=mix(1.,sat(occlusion)*mix(1.,skyLeft,.55),ambientOcclusion);
 float visibility=mix(shadeAt(p+n*.001,n)*sunLeft,.93,softShadow*display);
 float light=smoothstep(.029-wrap-broad,.126-wrap+broad*1.4,lambert)*(.352+.648*visibility);
 float bounce=smoothstep(.24,.82,opening);
 float hot=light*smoothstep(.63-broad,.87,lambert);
 float sky=indirect*(.395+.325*bounce);
 #ifndef LID
 vec4 around=lattice(p,n);sky*=mix(1.,mix(.66,1.06,around.a),latticeTune.y);
 #endif
 float sunThrough=underLeaf(p,n);
 vec3 daylight=mix(vec3(.27,.36,.66),vec3(1.),day);
 vec3 warm=mix(vec3(1.026,.973,.913),vec3(1.31,.878,.56),gold);
 float direct=sunlight*(1.-wetness*.7);
 #ifdef ROOF
 #ifdef HEART
 vec3 gloom=mix(vec3(.44,.33,.45),vec3(.72,.56,.50),awake)*mix(.6,1.,day);
 #else
 const vec3 gloom=vec3(.41,.36,.60);
 #endif
 daylight=mix(daylight,gloom,roofed);direct*=1.-roofed;light*=1.-.8*roofed;sunThrough*=1.-roofed;nook=occ;
 #endif
 #ifdef BRICK
 daylight=mix(daylight,mix(vec3(.36,.31,.40),vec3(.80,.63,.50),day)*(.62+.62*hall.a),housedAt);
 if(sunken>0.){daylight=mix(daylight,mix(vec3(.40,.35,.46),vec3(.52,.43,.44),day),sunken);direct*=1.-sunken;light*=1.-.7*sunken;}
 #endif
 vec3 ambient=mix(vec3(.816,.91,1.017),vec3(1.036,.849,.734),spice)*sky;
 vec3 band=mix(ambient,ambient*.63+warm*.732*direct,light)+hot*warm*direct*.192+neighbourGlow*.6;
 #ifndef LID
 band+=around.rgb*warm*direct*day*latticeTune.x*.45;
 #endif
 vec3 colour=base*band*daylight*occ;
 colour+=vec3(.011,.013,.021)*ambient*daylight*occ;
 float towards=sat(dot(-toEye,rimDir));
 float rimFace=dot(n,rimDir);
 float border=1.-smoothstep(.029,edgeWidth+.059,f);
 float terminator=smoothstep(-.21,.046,rimFace);
 float rim=sat(border*terminator);
 float glancing=smoothstep(-.086,.167,rimFace)*smoothstep(.49,.95,towards);
 vec3 honey=mix(vec3(1.,.906,.671),vec3(1.27,.661,.219),gold);
 // Diffuse edge colour follows the weave or the skin. Very fine fittings
 // such as key bevels do not turn into a dotted line at game scale.
 float wool=smoothstep(.144,.309,edgeWidth);
 float pigment=.051+.284*wool+.073*spice;
 colour+=honey*day*direct*(.39+.61*sunThrough)*occ*pigment*(rim*(.322+.401*towards)+glancing*(.294+.716*spice));
 // Blue edge from the rising moon and warm fill from Pip keep the
 // traveller legible at night, even against similarly coloured moss.
 if(followTarget.w>0. && day<1.){
    vec3 toPip=pipLight.xyz-p;
    float d2=dot(toPip,toPip);
    float fill=pipLight.w*sat(.38+.62*dot(toPip,n)*inversesqrt(.02+d2))/(.71+d2);
    float moon=smoothstep(-.34,.42,dot(n,key));
    colour+=(1.-day)*occ*(vec3(.163,.239,.379)*border*(.267+.73*moon)*wool+
          (base+vec3(.025))*vec3(.626,.271,.069)*fill);
 }
 return max(vec3(0.),colour);
}
`

export function celPaint(u:Fields,paint='',extra:Fields={},deform=''){
 const vertexShader=surfaceVert.replace('gl_Position=projectionMatrix',deform+'\n gl_Position=projectionMatrix')
 const fragmentShader=globals+penumbra+vSurface+figure+/*glsl*/`
 void main(){
   if(isMirror*P.y<-.054)discard;
   #ifdef SELF
   if(followTarget.w>0.&&isMirror==0.){
      vec3 gap=cameraPosition-followTarget.xyz;gap.y=max(0.,abs(gap.y)-.5);
      if(smoothstep(.24,.44,length(gap))<sift(gl_FragCoord.xy)*.98+.01)discard;
   }
   #endif
   vec3 n=normalize(N)*(gl_FrontFacing?1.:-1.);
   vec3 base=C;
   float ao=A.x,wrap=.06,rim=.27,spice=.08,softShadow=.0,diffuseOnly=.0;
   vec3 add=vec3(0.);
   ${paint}
   vec3 colour=paintedLight(cel(base,n,P,ao,wrap,rim,spice,softShadow),base,n,P)+add;
   colour=mix(colour,base+add,diffuseOnly);
   // Reserve a band in alpha for the depth-resolved transmission pass.
   gl_FragColor=vec4(mix(air(colour,P),colour,display),mix(.65+.151*underLeaf(P,n),.97,diffuseOnly));
 }`
 return new T.ShaderMaterial({vertexShader,fragmentShader,vertexColors:true,side:T.DoubleSide,uniforms:{...u,...extra}})
}

// Vooo and whatever he carries dissolve as a whole before the lens can get
// inside of him. With a wall behind him there is no room for it, and his own
// hair from within is a black picture.
export function himself<N extends T.Object3D>(node:N){
 node.traverse(o=>{
  const m=(o as T.Mesh).material
  if(m instanceof T.ShaderMaterial&&m.fragmentShader.includes('ifdef SELF')&&m.defines?.SELF===undefined)m.defines={...m.defines,SELF:1}
 })
 return node
}

export const weave=/*glsl*/`
   float textile=texture(daubs,patchUV*vec2(2.772,1.92)).r-.41;
   base*=1.+.063*detail*textile;
   ao=max(.36,ao);
   rim=.238;
`
export const softSkin=/*glsl*/`
   wrap=.192;spice=.93;
   rim=.268;
   add=day*vec3(.069,.027,.007)*ao;
`
