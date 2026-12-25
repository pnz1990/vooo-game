import * as T from 'three'
import {globals,type Fields} from './field'

// How far mountains are painted, on every island: ribs that catch a low light
// one by one, brush strokes along the strata, and haze that rises from their
// feet. `mask` says how deep in the haze a range stands, how far a rib comes
// forward, and how green it is.
const vertexShader=/*glsl*/`
 attribute vec3 mask;
 varying vec3 P, N, info;
 void main(){
  P=position; N=normal; info=mask;
  gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);
 }
`
const fragmentShader=globals+/*glsl*/`
 varying vec3 P,N,info;
 void main(){
   if(isMirror>.5&&P.y<-.05)discard;
   vec3 delta=P-cameraPosition;
   vec3 direction=normalize(delta);
   float distanceToEye=length(delta);
   float level=info.x;
   float front=info.y;
   float green=info.z;
   vec3 n=normalize(N);
   vec3 f=normalize(cross(dFdx(P),dFdy(P)));
   if(dot(n,direction)>.01)n*=-1.;
   #ifdef ROUND
   // The range stands all round: its strata run along with the bearing.
   vec2 along=vec2(atan(P.x,-P.z)*560.,P.y);
   vec2 q=along*vec2(.15,.035)+vec2(.052,.067)*length(P.xz)*.4;
   #else
   vec2 along=vec2(P.x-.31*P.z,P.y+P.z*.145);
   vec2 q=P.xy*vec2(.15,.035)+vec2(.052,.067)*P.z;
   #endif
   q.x-=q.y*.43;
   vec4 crag=texture(randomField,q*.06);
   vec4 drape=texture(randomField,q*.017);
   vec2 ridges=((crag.gb-.5)*.21+(drape.gb-.5)*.37)*detail;
   #ifdef ROUND
   vec3 beside=normalize(vec3(-P.z,0.,P.x));
   vec3 face=normalize(mix(n,f,.24)+beside*ridges.x+vec3(0.,ridges.y,0.));
   // Low light from the side, so that every rib has a bright flank.
   vec3 L=normalize(vec3(keyLight.x*1.3,abs(keyLight.y)*.5+.12,keyLight.z*1.3)+beside*(dot(beside,keyLight)<0.?-.62:.62)-normalize(vec3(P.x,0.,P.z))*.34);
   #else
   vec3 face=normalize(mix(n,f,.18)+vec3(ridges.x,ridges.y,0.));
   vec3 L=normalize(vec3(keyLight.x*1.53-.48*gold,keyLight.y*.5,-.54));
   #endif
   float diffuse=dot(face,L);
   float sunFace=smoothstep(.014,.36,diffuse);
   float rock=crag.r*.56+drape.r*.44;
   float base=dot(n,L);
   float strength=clamp((.61*sunFace+.42*max(0.,base))*(.72-rock*.36+front*.87)*smoothstep(-.43,.20,base),0.,1.);
   float sight=sunward(direction);
   float warmth=gold*exp(-sight*sight*12.9);
   float rim=exp(-sight*sight*45.)*gold;
   float dust=sat(1.-exp(-haze*.00285*distanceToEye))*(1.-.42*smoothstep(45.,150.,P.y));
   float fog=sat((dust*.186+.505*(1.-smoothstep(-.07,.152,direction.y)))*(.41+level*.62));
   float veins=clamp(rock*.73+max(0.,face.y)*.34+front*.1,0.,1.);
   vec3 shadowed=mix(vec3(.182,.237,.382),vec3(.374,.52,.686),veins);
   #ifdef ASH
   // Dust in the air: the shade is plum and the light copper.
   shadowed=mix(shadowed,mix(vec3(.212,.137,.268),vec3(.468,.312,.470),veins),gold*.86);
   #endif
   shadowed=mix(shadowed,vec3(.235,.405,.376),green*.36*smoothstep(.36,.75,face.y));
   vec3 bounce=vec3(.43,.544,.731)*(.45+.36*veins);
   vec3 lit=mix(vec3(.676,.726,.794),vec3(1.16,.613,.339),gold);
   #ifdef ASH
   lit=mix(lit,vec3(1.24,.575,.352),gold*.7);bounce=mix(bounce,vec3(.655,.402,.520)*(.62+.42*veins),gold*.82);
   #endif
   float sunShadow=smoothstep(.21,.81,front+rock*.84-.40)*(.04+.96*smoothstep(.37,.78,front));
   float factor=sunShadow*(.335+front*.323+.144*sunFace)*sunlight*(1.-.59*wetness);
   vec3 colour=mix(shadowed,lit,strength*factor);
   colour=mix(colour,bounce,dust*.428);
   colour=mix(colour,vec3(.928,.566,.491),.54*warmth);
   colour=mix(colour,vec3(1.,.676,.476),rim*.34);
   vec3 farLight=mix(vec3(.64,.735,.89),vec3(.971,.704,.636),warmth);
   #ifdef ASH
   farLight=mix(farLight,horizonTint(direction)*vec3(.93,.90,.95),.9);
   #endif
   colour=mix(colour,farLight,sat(fog*atmosphere));
   colour=mix(colour,farLight,smoothstep(.89,1.,level)*.73);
   colour=mix(vec3(.046,.076,.162)+colour*.095,colour,day);
   #ifdef MOOD
   // An island with a palette: the same light and shade, in its own colours.
   vec3 veil=mix(moodFar,moodNear,1.-smoothstep(.22,1.46,sight));
   colour=mix(mix(mix(moodZenith*.80,moodFar*.86,.25+.6*veins),mix(moodFar*.72,vec3(.33,.40,.32)*(.3+.7*day),.5),green*.6*smoothstep(.36,.75,face.y)),mix(moodFar,moodNear,.80)*1.04,strength*(.25+.75*factor));
   colour=mix(colour,veil,sat(fog*atmosphere*.9+dust*.34));
   colour=mix(colour,veil,smoothstep(.89,1.,level)*.6);
   #endif
   vec3 strokes=brush(vec2(along.x-P.y*.42,along.y*.47)*.036);
   colour+=detail*day*(strokes.rgb*.031+strokes.r*.133+strokes.b*.055)*(1.-fog)*.91;
   vec3 hdr=dye(colour);
   #ifdef MOOD
   hdr+=moodGlow*1.2*exp(-sight*3.4)*day;
   #else
   hdr+=vec3(.814,.217,.022)*gold*exp(-sight*30.)*(.85+.62*level);
   #endif
   gl_FragColor=vec4(hdr,1.);
 }
`
export interface Range{round?:boolean;ash?:boolean}
export const mountains=(u:Fields,{round=false,ash=false}:Range={})=>new T.ShaderMaterial({uniforms:u,side:T.DoubleSide,vertexShader,fragmentShader,defines:{...round?{ROUND:1}:{},...ash?{ASH:1}:{}}})
