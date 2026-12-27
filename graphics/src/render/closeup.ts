import {faces} from './faces'

// What a ground is made of, seen from near: crumbs and the shade between them. The finest
// pattern a floor has of its own is a metre wide, and with the lens a stride away that is a blur. This one is laid onto
// the ground from whichever side it faces, in two sizes that never fall into step, and it is gone a few strides on,
// where nobody could tell and nobody pays for it.
//   closeup(n,base,ao,how,x,y);   after the paint has its colour; how is 1 for earth and stone, less for grass,
//                                 x and y are how P runs across the picture, dFdx(P) and dFdy(P)
// A paint that has `faces` already (all with `crag`) takes `closeup`, any other `closeupAlone`.
export const closeup=/*glsl*/`
void closeup(inout vec3 n,inout vec3 base,inout float ao,float how,vec3 x,vec3 y){
   float near_=(1.-smoothstep(4.,15.,distance(cameraPosition,P)))*how*detail;
   if(near_<.01)return;
   Faces f=facesOf(P,n,x,y);
   vec4 bend=lay(randomField,f,.31,vec2(.13));
   f.a+=.16*(bend.gb-.5);f.b+=.16*(bend.gb-.5);
   vec4 crumb=lay(randomField,f,vec2(1.83,1.61),vec2(.37)),dust=lay(randomField,f,vec2(4.3,4.9),vec2(.71,.19));
   float high=.62*crumb.r+.38*dust.r-.5;
   // No step in it: patches with an edge look like the spots of a soldier's jacket.
   base*=1.+near_*.85*high;
   ao*=1.+near_*min(0.,.9*high);
   vec3 tilt=vec3(crumb.g-.5,0.,crumb.b-.5)*.26+vec3(dust.g-.5,0.,dust.b-.5)*.30;
   // Along the surface, whichever way that is.
   vec3 along=normalize(abs(n.y)<.9?cross(n,vec3(0.,1.,0.)):cross(n,vec3(0.,0.,1.))),up_=cross(along,n);
   n=normalize(n+(along*tilt.x+up_*tilt.z)*near_);
}
`
export const closeupAlone=faces+closeup
