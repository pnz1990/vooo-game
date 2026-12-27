import {emboss} from './emboss'

// A floor of broken slabs that one can see the depth of: every slab lies a little higher or lower than the next, its edge
// takes the light, the gap lies in its shade, and from the side one looks into the gap. All of it out of the one picture
// that says how far the next gap is (`plates`, src/art/plates.ts), and only near the lens: farther off it is flat paint.
//   Slab s=slabsOf(plates,p*.0535+crook,.0535,P,n,.09);   in what place of the picture, how many of it to a metre, how deep
//   s.cell   what the picture says there, for the colours      s.high  0 in the gap, up to 1 on the highest slab
//   s.shade  how much the edge beside it keeps from the sun    s.metres  for the light:  n=emboss(n,P,s.metres);
// Where only some of it is to be seen, blend the two directions, never the height: a mask has edges, and they would stand out.
//
// It is for ground seen from above; on a wall the paint uses the picture the plain way. Stands before main.
export const slabs=emboss+/*glsl*/`
struct Slab{vec4 cell;float high,shade,metres;};
float slabHigh(vec4 c){return smoothstep(.012,.15,c.r)*(.58+.42*c.b);}
Slab slabsOf(sampler2D m,vec2 q,float many,vec3 p,vec3 n,float deep){
   vec2 x=dFdx(q),y=dFdy(q);Slab s;s.cell=textureGrad(m,q,x,y);s.high=slabHigh(s.cell);s.shade=0.;s.metres=0.;
   float close=near(p,9.,26.)*smoothstep(.62,.86,n.y)*detail;
   if(close<.01)return s;
   vec3 e=normalize(cameraPosition-p);vec2 look=e.xz/max(e.y,.34)*deep*close*many;
   // Twice: first where the eye would come out if all lay as deep as here, then from there.
   vec2 at_=q-look*(1.-s.high);float h=slabHigh(textureGrad(m,at_,x,y));at_=q-look*(1.-mix(s.high,h,.6));
   s.cell=textureGrad(m,at_,x,y);s.high=slabHigh(s.cell);
   // What stands between here and the sun, a hand's breadth away.
   vec2 way=keyLight.xz/max(length(keyLight.xz),.05)*many;
   float over=max(slabHigh(textureGrad(m,at_+way*.045,x,y))-.10,slabHigh(textureGrad(m,at_+way*.10,x,y))-.28);
   s.shade=sat((over-s.high)*1.7)*close;s.metres=s.high*deep*close;
   return s;
}
`
