import * as T from 'three'
import {surfaceVert,vSurface} from '../render/surface'
import {penumbra} from '../render/shadow'
import {globals,type Fields} from '../render/field'

// Two graphic shadow boundaries, with a narrow sun-coloured terminator.
// No specular lobes or screen-space silhouette strokes. Cosmetics, garment
// inlays, hair and instrument all share this lighting convention.
export const figure=/*glsl*/`
uniform float display;
vec3 cel(vec3 base,vec3 n,vec3 p,float occlusion,float wrap,float edgeWidth,float spice) {
 vec3 toEye=normalize(cameraPosition-p);
 vec3 key=normalize(mix(keyLight,vec3(-.54,.73,.51),display));
 vec3 rimDir=normalize(mix(sun,vec3(.82,.43,-.5),display));
 float lambert=dot(n,key);
 float f=sat(dot(toEye,n));
 float opening=sat(.503+.497*n.y);
 float occ=mix(1.,sat(occlusion),ambientOcclusion);
 float visibility=shadeAt(p+n*.001,n);
 float light=smoothstep(.022-wrap,.123-wrap,lambert)*(.247+.753*visibility);
 float bounce=smoothstep(.24,.82,opening);
 float hot=light*smoothstep(.63,.87,lambert);
 float sky=indirect*(.412+.338*bounce);
 float sunThrough=underLeaf(p,n);
 vec3 daylight=mix(vec3(.27,.36,.66),vec3(1.),day);
 vec3 warm=mix(vec3(1.026,.973,.913),vec3(1.31,.878,.56),gold);
 float direct=sunlight*(1.-wetness*.7);
 vec3 ambient=mix(vec3(.787,.873,1.096),vec3(.977,.814,.821),spice)*sky;
 vec3 band=mix(ambient,ambient*.63+warm*.732*direct,light)+hot*warm*direct*.192;
 vec3 colour=base*band*daylight*occ;
 colour+=vec3(.013,.016,.031)*ambient*daylight*occ;
 float towards=sat(dot(-toEye,rimDir));
 float rimFace=dot(n,rimDir);
 float border=1.-smoothstep(.016,edgeWidth+.015,f);
 float terminator=smoothstep(-.21,.046,rimFace);
 float rim=sat(border*terminator);
 float glancing=smoothstep(-.13,.19,rimFace)*smoothstep(.49,.95,towards);
 vec3 honey=mix(vec3(1.,.906,.671),vec3(1.27,.661,.219),gold);
 colour+=honey*day*direct*(.336+.664*sunThrough)*occ*(rim*(.166+.977*towards)+glancing*(.25+.36*spice));
 return max(vec3(0.),colour);
}
`

export function celPaint(u:Fields,paint='',extra:Fields={},deform=''){
 const vertexShader=surfaceVert.replace('gl_Position=projectionMatrix',deform+'\n gl_Position=projectionMatrix')
 const fragmentShader=globals+penumbra+vSurface+figure+/*glsl*/`
 void main(){
   if(isMirror*P.y<-.054)discard;
   vec3 n=normalize(N)*(gl_FrontFacing?1.:-1.);
   vec3 base=C;
   float ao=A.x,wrap=.06,rim=.27,spice=.08;
   vec3 add=vec3(0.);
   ${paint}
   vec3 colour=cel(base,n,P,ao,wrap,rim,spice)+add;
   gl_FragColor=vec4(mix(air(colour,P),colour,display),.72);
 }`
 return new T.ShaderMaterial({vertexShader,fragmentShader,vertexColors:true,side:T.DoubleSide,uniforms:{...u,...extra}})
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
