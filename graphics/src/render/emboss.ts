// Gives a painted height, in metres, its light and its shade: scales that stand out of a skin, stones out of a wall. It
// does not matter which way the pattern was laid on, for the slope is taken from the picture itself. Let the height go
// back to nothing where the pattern gets as small as a dot: `near` is one close by and nothing further off.
//   n=emboss(n,P,.08*smoothstep(0.,.4,seam)*near(P,14.,46.));
// Every paint made by `material` knows it.
// `along` turns any painted number into metres along the surface to where it is nothing. A seam between two cells in
// space is a wide smudge wherever it runs nearly level with the skin; measured like this it is a line of one width.
export const emboss=/*glsl*/`
#ifndef EMBOSS
#define EMBOSS
vec3 slope(vec3 n,vec3 p,float high){
   vec3 x=dFdx(p),y=dFdy(p),a=cross(y,n),b=cross(n,x);float d=dot(x,a);
   return (dFdx(high)*a+dFdy(high)*b)/(abs(d)+1e-9)*sign(d);
}
vec3 emboss(vec3 n,vec3 p,float high){
   // Where the surface turns away the picture is too narrow to take a slope from: there it stays as it is.
   vec3 e=normalize(cameraPosition-p),m=normalize(n-slope(n,p,high)*smoothstep(.12,.42,dot(n,e)));
   // Never turned away from the eye any further than the thing itself: every scale would have a bright rim of its own.
   return normalize(m+e*max(0.,dot(n,e)-dot(m,e)));
}
float along(vec3 n,vec3 p,float value,float least){return value/mix(least*1.6,max(least,length(slope(n,p,value))),smoothstep(.12,.42,dot(n,normalize(cameraPosition-p))));}
float near(vec3 p,float from,float to){return smoothstep(to,from,distance(cameraPosition,p));}
#endif
`
