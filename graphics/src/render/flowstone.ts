import {emboss} from './emboss'
import {faces} from './faces'

// The rock of caves, as a painter lays it in: great standing planes, each turned its own way and of one tone, smaller ones
// inside of them, a pale worn edge where two meet and a dark one below. Here and there a layer of something else runs
// through. Two colours come from whoever uses it, `third` is that of the layers.
//   Faces wall=facesOf(P,way,x,y);  Flow c=flowOf(P,way,x,y,warp,grain);
//   rock=mix(dark,light,c.tone)*c.worn;  rock=mix(rock,third,c.vein);  n=normalize(n+c.tilt);
export const flowstone=faces+emboss+/*glsl*/`
uniform sampler2D plates;
struct Flow{float tone,worn,vein;vec3 tilt;};
Flow flowOf(vec3 p,vec3 way,vec3 x,vec3 y,vec4 warp,vec4 grain){
   const vec3 tall=vec3(.34,.17,.34),half_=vec3(.72,.44,.72);
   // Bent out of line, or the cells would look like a honeycomb.
   vec4 big=lay(plates,facesOf(p*tall+.62*(warp.gbr-.5)+.05*(grain.gbr-.5),way,x*tall,y*tall),.046,vec2(.13));
   vec4 fine=lay(plates,facesOf(p*half_+.80*(warp.brg-.5)+.09*(grain.brg-.5),way,x*half_,y*half_),.046,vec2(.57));
   float edge=1.-smoothstep(.0,.075+.7*fwidth(big.r),big.r),rim_=smoothstep(.05,.11,big.r)*smoothstep(.24,.12,big.r),small=(1.-smoothstep(.0,.06+.7*fwidth(fine.r),fine.r))*smoothstep(.42,.60,grain.r+.5*(warp.b-.5));
   float s=p.y*.17+2.3*(warp.r-.5)+.30*(big.a-.5),k=floor(s),f=fract(s),own=rand(vec2(k*7.31,k*3.17+2.));
   Flow c;
   c.tone=sat(.46+.66*(big.a-.5)+.40*(fine.a-.5)+.42*(warp.g-.5)+.26*(grain.g-.5)+.14*(own-.5));
   c.worn=mix(1.,(1.-.36*edge*smoothstep(.34,.52,warp.b+.3*(grain.g-.5)))*(1.-.16*small)*(.93+.14*grain.r),detail)*(1.+.24*rim_*smoothstep(.40,.62,grain.b+.4*(warp.r-.5))*detail);
   c.vein=smoothstep(.86,.93,own)*smoothstep(.0,.10,f)*smoothstep(.46,.36,f+.2*(grain.g-.5))*.62*smoothstep(.36,.50,grain.b+.5*(warp.b-.5));
   c.tilt=((vec3(big.b,.55*big.a+.45*fine.b,fract(big.a*7.3+big.b*3.1))-.5)*1.15+(vec3(fine.b,fine.a,fract(fine.a*5.7))-.5)*.52)*detail+(grain.gbr-.5)*.20*detail;
   float close=near(p,12.,40.)*detail;
   if(close>.01)c.tilt-=clamp(slope(way,p,close*(.12*smoothstep(.0,.16,big.r)+.045*smoothstep(.0,.13,fine.r)+.012*grain.r)),-.8,.8);
   return c;
}
`
