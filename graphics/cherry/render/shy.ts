// Small things that hang about make way for the lens: within a step of it
// they dissolve, or one tassel would hide half the picture.
export const shy='{float c=distance(cameraPosition,P);if(followTarget.w>0.&&c<1.6&&c<.6+fract(52.98*fract(dot(floor(gl_FragCoord.xy),vec2(.0671,.00584)))))discard;}'
// What stands between the lens and Vooo is wiped away with a dry brush, as
// long as it follows him and does not look at something else from afar.
export const aside=/*glsl*/`
   vec3 sight=followTarget.xyz-cameraPosition;
   float on=clamp(dot(P-cameraPosition,sight)/max(.01,dot(sight,sight)),0.,1.);
   float gone=followTarget.w*smoothstep(12.5,10.,length(sight))*smoothstep(1.3,.62,distance(P,cameraPosition+sight*on))*smoothstep(.98,.82,on);
   if(gone>.01&&texture(randomField,P.xz*.34+P.y*vec2(.29,.41)).g<mix(.24,1.02,gone))discard;
`
// Brackets, planks, posts and roofs do both, and the lens takes no notice of
// them: whoever is beside one may be seen right through it.
export const sheer=`{${aside}}`+shy
