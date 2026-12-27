import {emboss} from './emboss'
import {faces} from './faces'

// Rock that stands up out of the ground, the same on every island: broken into blocks by gaps and hair cracks, every
// block of a tone of its own and turned its own way, in layers that lie over each other. An island gives it two colours.
//   Faces wall=facesOf(P,way,x,y);  Crag c=cragOf(P,way,x,y,warp,grain,stroke.x);
//   rock=mix(dark,light,c.tone)*c.worn;  n=normalize(n+c.tilt);
// where way=facing(n,x,y), warp=lay(randomField,wall,.055,vec2(0.),6.) and grain=lay(randomField,wall,.43,vec2(0.)):
// the ground needs both of them for itself as well, and reads them once.
export const crag=faces+emboss+/*glsl*/`
uniform sampler2D plates;
struct Crag{float tone,worn;vec3 tilt;};
Crag cragOf(vec3 p,vec3 way,vec3 x,vec3 y,vec4 warp,vec4 grain,float stroke){
   const vec3 far=vec3(.60,1.05,.60);
   // Bent out of line: laid straight, the cracks would look like a honeycomb.
   Faces f=facesOf(p*far+.75*(warp.gbr-.5)+.10*(grain.gbr-.5),way,x*far,y*far);
   vec4 big=lay(plates,f,.046,vec2(0.)),fine=lay(plates,f,.19,vec2(.3));
   float gap=(1.-smoothstep(.02,.13+.7*fwidth(big.r),big.r))*smoothstep(.30,.50,grain.b+.5*(warp.r-.5)),hair=(1.-smoothstep(.015,.085+.7*fwidth(fine.r),fine.r))*smoothstep(.40,.58,grain.r+.3*(warp.b-.5));
   float row=fract(p.y*.40+1.7*(warp.r-.5)+.16*(big.a-.5)),under=smoothstep(.30,.0,row),over=smoothstep(.80,.97,row);
   Crag c;
   c.tone=sat(.40+.62*(big.a-.5)+.9*(warp.g-.5)+.55*(grain.g-.5)+.30*stroke+.22*over-.24*under);
   c.worn=mix(1.,(.90+.20*fine.b)*(1.-.55*gap)*(1.-.32*hair),detail)*(1.+.13*smoothstep(.12,.20,big.r)*smoothstep(.42,.20,big.r)*detail);
   c.tilt=(vec3(big.b,.6*big.a+.4*fine.b,fine.a)-.5)*.62*detail+(grain.gbr-.5)*.30*detail;
   // From near the blocks stand out of each other, the big ones by a hand's breadth and the splinters by a finger's.
   float close=near(p,12.,34.)*detail;
   if(close>.01)c.tilt-=clamp(slope(way,p,close*(.11*smoothstep(.0,.20,big.r)*(.6+.4*big.b)*smoothstep(.30,.50,grain.b+.5*(warp.r-.5))+.028*smoothstep(.0,.13,fine.r))),-.85,.85);
   return c;
}
`
