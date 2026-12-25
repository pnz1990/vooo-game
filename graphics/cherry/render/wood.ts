import {celPaint} from '../../src/cast/paint'
import type {Fields} from '../../src/render/field'
import {material} from '../../src/render/surface'
import {shy} from '../../src/render/shy'

// The inside of a tree. uv runs round the grain and up along it, in metres,
// so every stroke follows the wood round knots and windows. The mask holds
// the shade in the grooves, how much of a crest it is, and how old it is.
const heartwood=/*glsl*/`
   vec2 g=vec2(patchUV.x,patchUV.y*.075);
   vec4 wide=texture(randomField,g*vec2(.07,.24)+A.z*.37);
   vec4 line=texture(randomField,g*vec2(.34,.36)+wide.gb*.06);
   // Long strokes of a flat brush, and shorter ones across them.
   vec3 stroke=brush(vec2(patchUV.x*.17,patchUV.y*.024)+.07*wide.gb+A.z)*detail;
   vec3 dab=brush(vec2(patchUV.x*.41,patchUV.y*.085)+.05*line.gb)*detail;
   float tone=sat(.46+.9*(wide.r-.5)+.5*(line.r-.5)+.75*stroke.x+.35*dab.x+.40*(A.y-.5));
   // Plum in the grooves, umber on the flanks, honey on the backs.
   vec3 wood=mix(vec3(.335,.225,.285),vec3(.605,.425,.345),smoothstep(.04,.56,tone));
   wood=mix(wood,vec3(.825,.66,.485),smoothstep(.48,.96,tone));
   wood=mix(wood,vec3(.93,.81,.645),.55*smoothstep(.62,.92,line.g*.5+.5*A.y+.4*stroke.y));
   wood=mix(wood,vec3(.64,.395,.42),.34*smoothstep(.55,.8,wide.b+.35*stroke.z));
   // Moss where it is damp: low down, and in the lee of every flute.
   float lee=smoothstep(.54,.76,wide.g+.34*dab.y+.10*(1.-A.y)-.011*(P.y-50.));
   wood=mix(wood,mix(vec3(.30,.365,.285),vec3(.55,.565,.335),tone),.62*lee);
   // A few growth lines as wide as the tip of a brush.
   float close_=1.-smoothstep(7.,28.,distance(cameraPosition,P));
   float vein=1.-smoothstep(.015,.10,abs(line.b-.5));
   wood*=1.-.24*vein*(1.-.55*A.y)*mix(.45,1.,close_);
   wood+=vec3(.05,.036,.02)*smoothstep(.10,.17,abs(line.b-.5))*(1.-smoothstep(.17,.26,abs(line.b-.5)))*close_;
   base=dye(wood*C)*mix(1.,.90+.2*stroke.y+.14*dab.z,detail);
   ao=A.x;
   n=normalize(n+(vec3(line.g,wide.g,line.r)-.5)*.30*detail+(vec3(dab.x,dab.y,dab.z))*.16*detail);
   rim=.2;rough=.92;
`
export function grainwood(u:Fields,extra=''){return material(u,heartwood+extra)}

// Old brittle sap, as thick as a wall. It holds the day like a jar of honey,
// and what flew into it a hundred years ago. uv is the place in the pane,
// from edge to edge; the mask says which pane it is.
export const amberGlsl=/*glsl*/`
   vec2 q=patchUV;
   float r=length(q);
   vec4 cloudy=texture(randomField,q*.11+A.z*3.7),bubble=texture(randomField,q*.33+A.z*1.3);
   vec3 stroke=brush(q*.16+A.z)*detail;
   float deep=sat(.5+.9*(cloudy.r-.5)+.5*stroke.x+.35*q.y+.25*(1.-r));
   vec3 sap=mix(vec3(.52,.19,.045),vec3(1.,.63,.17),deep);
   sap=mix(sap,vec3(1.,.86,.46),smoothstep(.62,.95,deep+.3*stroke.y));
   sap*=1.-.45*smoothstep(.7,1.02,r);
   // Air that was caught in it.
   float bead=smoothstep(.70,.735,bubble.g)*(1.-smoothstep(.735,.80,bubble.g));
   sap+=vec3(.28,.2,.08)*bead;
   // Where it has been hit: a star that grows with every knock, dark lines
   // with the daylight in them, and between them splinters that no longer hold
   // together. What is caught in it stays whole.
   float hurt=crack[int(A.z+.5)]*step(.6,C.r);
   if(hurt>0.){
      vec2 from=(q-vec2(.1,-.05))*vec2(1.,1.35);
      float away=length(from),reach=1.-smoothstep(hurt*.95,hurt*1.35+.06,away);
      vec4 shard=texture(plates,q*.34+A.z*.31);
      float ray=abs(fract(atan(from.y,from.x)*1.4324+.16*sin(away*11.)+.09*sin(away*23.))-.5)*away;
      float gap=min(ray*1.5,shard.r*.8+.05*(1.-reach));
      float dark=(1.-smoothstep(.030,.062,gap))*reach,light=(1.-smoothstep(.010,.024,gap))*reach;
      sap*=1.+(.62*fract(shard.b*7.)-.36)*reach;
      sap=mix(sap,vec3(1.,.90,.66),.34*reach*step(.62,fract(shard.b*13.)));
      sap=mix(sap,vec3(.20,.055,.02),.92*dark);
      sap=mix(sap,vec3(1.25,1.12,.86),light);
   }
   base=dye(sap);
   ao=1.;wrap=.5;rim=.55;spice=1.;
   add=base*mix(.22,.62,day)*(.75+.4*deep)*shine;
`
// Fresh honey, still running.
export const honeyGlsl=/*glsl*/`
   float slow=texture(randomField,vec2(patchUV.x*.3,patchUV.y*.16+t*.02)).r;
   base*=.82+.5*slow;wrap=.45;rim=.6;spice=1.3;ao=1.;add=base*(.20+.16*slow);
`
export const honey=(u:Fields)=>celPaint(u,honeyGlsl)
// Windows of the small folk. Somebody left a night light in every third of
// them. The others go on when the wind reaches them.
export function hearth(u:Fields){
   const m=celPaint(u,'float lit=mix(.10+.34*step(.66,fract(A.z*7.7)),1.,smoothstep(1.2,-.6,P.y-breath.x))*(.86+.14*sin(t*1.7+A.z*40.));base=mix(base*.32,base,lit);add=C*vec3(1.,.74,.42)*1.35*lit;rim=.1;spice=.3;')
   m.fragmentShader=known+m.fragmentShader
   return m
}
// Paper lanterns of the shaft, asleep until then, too.
export function wakeful(u:Fields){
   const m=celPaint(u,shy+'float lamp=mix(.16,1.,smoothstep(1.6,-.8,P.y-breath.x))*mix(1.5,.95,day)*(.94+.06*sin(t*2.3+P.x*3.+P.z*2.));base*=.35+.65*min(1.,lamp);add=C*vec3(1.,.70,.36)*lamp;rim=.12;spice=.5;')
   m.fragmentShader=known+m.fragmentShader
   return m
}
const known='#ifndef HEART\nuniform vec2 breath;\n#endif\n'
