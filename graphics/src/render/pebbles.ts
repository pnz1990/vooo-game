// Stones trodden into the ground, for any paint of a floor: put `pebbles` before main() and ask it at a point laid
// flat, in cells. There is one stone to a cell at most and it stays inside of it, so that a point asks only once.
export const pebbles=/*glsl*/`
/** What an offset on the chart is on ground that leans, so that a round stone stays round on a slope. The chart is seen
    from above, or shifted by lean for every metre of height. */
mat2 lying(vec3 n,vec2 lean){
   float up_=max(n.y,.4);vec2 g=n.xz/up_,e=g/max(length(g),1e-4),h=lean/max(.4,1.-dot(g,lean));float s=1./up_-1.;
   return mat2(1.+s*e.x*e.x,s*e.x*e.y,s*e.x*e.y,1.+s*e.y*e.y)*mat2(1.+h.x*g.x,h.y*g.x,h.x*g.y,1.+h.y*g.y);
}
/** x: how much of a stone covers the point, y: how far that is turned to the light, z: its tone, w: the shadow beside it. */
vec4 pebbles(vec2 p,float many,mat2 lie){
   vec2 c=floor(p),f=fract(p)-.5;
   vec3 h=fract(sin(vec3(dot(c,vec2(127.1,311.7)),dot(c,vec2(269.5,183.3)),dot(c,vec2(419.2,371.9))))*43758.5453);
   if(h.x>many)return vec4(0.);
   float big=mix(.17,.33,fract(h.x*173.1)),w=fwidth(p.x)+fwidth(p.y),turn=h.y*6.283;
   vec2 d=lie*(f-(h.yz-.5)*(1.-2.2*big)),e=vec2(cos(turn),sin(turn)),q=vec2(dot(d,e),1.34*dot(d,vec2(-e.y,e.x)));
   float a=atan(q.y,q.x),edge=big*(1.+.11*sin(3.*a+h.z*9.)+.06*sin(5.*a+h.x*40.)),l=length(q)/edge,soft=.07+.6*w/big;
   float cover=smoothstep(1.+soft,1.-soft,l),lit=dot(d,vec2(-.72,-.69))/big*l;
   float shade=smoothstep(1.42+soft,.86,length(q-dot(vec2(.10,.095),vec2(1.))*vec2(dot(vec2(.72,.69),e),dot(vec2(.72,.69),vec2(-e.y,e.x))))/edge)*(1.-cover);
   return vec4(cover,lit,fract(h.z*57.7),shade)*smoothstep(.55,.20,w);
}
/** Trodden earth, off metres from the edge of the way (inside of it below zero): two tracks of carts and feet along
    it, drier beside them, and stones of three sizes trodden into it, lit from one side, from low to high. The three
    noises are those that every floor asks anyway, lie is lying(). */
vec3 trodden(vec3 trail,vec2 at,mat2 lie,float off,vec4 grit,vec4 paint,vec4 pattern,vec3 low,vec3 high,float detail){
   float way=abs(off+.95+.34*(paint.b-.5)),rut=smoothstep(.20,.03,way)*smoothstep(.30,.55,pattern.b+.4*(paint.r-.5));
   trail*=1.-.17*rut;trail=mix(trail,trail*vec3(1.13,1.09,1.03),smoothstep(.36,.22,way)*(1.-rut)*.6);
   mat2 turn=mat2(.8,.6,-.6,.8);
   vec4 big=pebbles(at*1.55+.7*paint.rg,.30+.34*(pattern.g-.5),lie),small=pebbles(turn*at*4.1+.5*paint.gb,.34,turn*lie*transpose(turn));
   // And gravel, a finger wide, which is gone a few strides away.
   mat2 turn_=mat2(.28,-.96,.96,.28);vec4 tiny=pebbles(turn_*at*10.7+.3*paint.br,.30+.5*(grit.b-.5),turn_*lie*transpose(turn_));
   trail*=1.-(.34*big.w+.26*small.w+.24*tiny.w)*detail;
   trail=mix(trail,mix(low,high-vec3(.02,.05,.07),sat(.30+.55*tiny.z+.40*tiny.y)),tiny.x*.55*detail);
   trail=mix(trail,mix(low+vec3(.02,-.02,-.06),high-vec3(.04,.08,.11),sat(.32+.5*small.z+.42*small.y)),small.x*.62*detail);
   return mix(trail,mix(low,high,sat(.26+.42*big.z+.46*big.y+.34*(grit.g-.5))),big.x*.86*detail);
}
`
