// Small things that hang about make way for the lens: within a step of it
// they dissolve, or one tassel would hide half the picture.
export const shy='{float c=distance(cameraPosition,P);if(followTarget.w>0.&&c<1.6&&c<.6+fract(52.98*fract(dot(floor(gl_FragCoord.xy),vec2(.0671,.00584)))))discard;}'
// What is long and thick, and swings, needs more room than that.
export const shier='{float c=distance(cameraPosition,P);if(followTarget.w>0.&&c<5.6&&c<2.2+3.4*fract(52.98*fract(dot(floor(gl_FragCoord.xy),vec2(.0671,.00584)))))discard;}'
// What stands between the lens and Vooo is wiped away with a dry brush, as
// long as it follows him and does not look at something else from afar. The
// ground he walks on never hides him: a floor or a roof with him and the lens
// both over it stays whole. The gap is as wide as he is where he stands and
// narrows towards the lens, as a line of sight does: a post beside it, that hides
// nothing of him, is left alone.
export const aside=/*glsl*/`
   vec3 sight=followTarget.xyz-cameraPosition;
   float on=clamp(dot(P-cameraPosition,sight)/max(.01,dot(sight,sight)),0.,1.);
   float gone=followTarget.w*smoothstep(12.5,10.,length(sight))*smoothstep(.98,.70,distance(P,cameraPosition+sight*on)/mix(.46,1.,on))*smoothstep(.98,.82,on);
   vec3 face_=cross(dFdx(P),dFdy(P));face_*=sign(dot(face_,cameraPosition-P));
   if(face_.y>.6*length(face_)&&dot(followTarget.xyz-P,face_)>0.)gone=0.;
   // In a room hardly bigger than the lens is far, the wall before it goes as
   // a whole, like the fourth wall of a stage.
   if(stageLow.w>0.&&all(greaterThan(P,stageLow.xyz))&&all(lessThan(P,stageHigh.xyz)))gone=max(gone,stageLow.w);
   if(gone>.01&&texture(randomField,P.xz*.34+P.y*vec2(.29,.41)).g<mix(.24,1.02,gone))discard;
`
// A veil of petals or water has no brush to be wiped with. It thins out
// until whoever stands behind it can be seen: goes into its alpha.
export const thin=/*glsl*/`
float parting(){
   vec3 line=followTarget.xyz-cameraPosition;
   float k=clamp(dot(P-cameraPosition,line)/max(.01,dot(line,line)),0.,1.);
   return 1.-.93*followTarget.w*smoothstep(12.5,10.,length(line))*smoothstep(1.7,.7,distance(P,cameraPosition+line*k))*smoothstep(1.,.86,k);
}
`
// Brackets, planks, posts and roofs do both, and the lens takes no notice of
// them: whoever is beside one may be seen right through it.
export const sheer=`{${aside}}`+shy
