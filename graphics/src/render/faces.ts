// A pattern on something that turns: a cave, a cliff, a hill. Whoever picks east, north or up for every dot sees the
// pattern jump, in a ragged line, where the surface turns from one to the other. Here the two nearest are laid over
// each other in a narrow band, and everywhere else only one is read, which is also cheaper than to mix all three.
// The gradients come from the place itself, or there would be a thin line as well.
//   Faces f=facesOf(P,n);  vec4 a=lay(randomField,f,.083,vec2(.17));
// f.a and f.b are the two places, f.k is how much of b. The last number of the longer `lay` blurs: 2 is one mip more.
// Where a sharp fold is only shaded round, `facing` says which way the stone really looks: laid by the shade, the
// pattern would be smeared over the narrow side of the fold.
// `walling` is for land, a net seen from above. A wall that runs across the net is pleated there like a screen, and at
// its foot the corners still look up: shaded round, grass and earth climb every second pleat, and one sees a row of
// teeth. Where the triangle is steep it is steep all over, and takes the light from where all those around it look on the
// whole. For the pattern on it ask `facing` as well.
// It stands before main, so a material takes it in like the shadow play does. Inside an `if` hand it the gradients.
export const faces=/*glsl*/`
struct Faces{vec2 a,ax,ay,b,bx,by;float k;};
Faces facesOf(vec3 p,vec3 n,vec3 x,vec3 y){
   vec3 w=abs(n);Faces f;int one,two;
   if(w.y>=w.x&&w.y>=w.z){one=1;two=w.x>w.z?0:2;}else if(w.x>=w.z){one=0;two=w.y>w.z?1:2;}else{one=2;two=w.y>w.x?1:0;}
   f.a=one==1?p.xz:one==0?p.zy:p.xy;f.ax=one==1?x.xz:one==0?x.zy:x.xy;f.ay=one==1?y.xz:one==0?y.zy:y.xy;
   f.b=two==1?p.xz:two==0?p.zy:p.xy;f.bx=two==1?x.xz:two==0?x.zy:x.xy;f.by=two==1?y.xz:two==0?y.zy:y.xy;
   vec2 q=clamp((vec2(max(w.x,max(w.y,w.z)),two==1?w.y:two==0?w.x:w.z)-.5774)/.4226,0.,1.);q*=q*q;
   f.k=q.y/max(q.x+q.y,1e-6);
   return f;
}
vec3 facing(vec3 n,vec3 x,vec3 y){vec3 c=cross(x,y);float l=length(c);if(l<1e-12)return n;c*=sign(dot(c,n))/l;return normalize(mix(n,c,smoothstep(.24,.52,1.-dot(n,c))));}
vec3 walling(vec3 n,vec3 x,vec3 y){
   vec3 c=cross(x,y);float own=min(1.,abs(c.y)/max(1e-12,length(c))),s=length(n.xz),flat_=sqrt(1.-own*own);
   return own>.64||s<1e-4?n:normalize(mix(n,vec3(n.x/s*flat_,own,n.z/s*flat_),1.-smoothstep(.42,.64,own)));
}
Faces facesOf(vec3 p,vec3 n){vec3 x=dFdx(p),y=dFdy(p);return facesOf(p,facing(n,x,y),x,y);}
vec4 lay(sampler2D m,Faces f,vec2 s,vec2 o,float soft){
   vec2 g=s*soft;vec4 c=textureGrad(m,f.a*s+o,f.ax*g,f.ay*g);
   if(f.k>.004)c=mix(c,textureGrad(m,f.b*s+o,f.bx*g,f.by*g),f.k);
   return c;
}
vec4 lay(sampler2D m,Faces f,vec2 s,vec2 o){return lay(m,f,s,o,1.);}
vec4 lay(sampler2D m,Faces f,float s,vec2 o,float soft){return lay(m,f,vec2(s),o,soft);}
vec4 lay(sampler2D m,Faces f,float s,vec2 o){return lay(m,f,vec2(s),o,1.);}
`
