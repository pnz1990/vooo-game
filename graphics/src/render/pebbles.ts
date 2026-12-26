// Stones trodden into the ground, for any paint of a floor: put `pebbles` before main() and ask it at a point laid
// flat, in cells. There is one stone to a cell at most and it stays inside of it, so that a point asks only once.
export const pebbles=/*glsl*/`
/** x: how much of a stone covers the point, y: how far that is turned to the light, z: its tone, w: the shadow beside it. */
vec4 pebbles(vec2 p,float many){
   vec2 c=floor(p),f=fract(p)-.5;
   vec3 h=fract(sin(vec3(dot(c,vec2(127.1,311.7)),dot(c,vec2(269.5,183.3)),dot(c,vec2(419.2,371.9))))*43758.5453);
   if(h.x>many)return vec4(0.);
   float big=mix(.17,.33,fract(h.x*173.1)),w=fwidth(p.x)+fwidth(p.y),turn=h.y*6.283;
   vec2 d=f-(h.yz-.5)*(1.-2.2*big),e=vec2(cos(turn),sin(turn)),q=vec2(dot(d,e),1.34*dot(d,vec2(-e.y,e.x)));
   float a=atan(q.y,q.x),edge=big*(1.+.11*sin(3.*a+h.z*9.)+.06*sin(5.*a+h.x*40.)),l=length(q)/edge,soft=.07+.6*w/big;
   float cover=smoothstep(1.+soft,1.-soft,l),lit=dot(d,vec2(-.72,-.69))/big*l;
   float shade=smoothstep(1.42+soft,.86,length(q-dot(vec2(.10,.095),vec2(1.))*vec2(dot(vec2(.72,.69),e),dot(vec2(.72,.69),vec2(-e.y,e.x))))/edge)*(1.-cover);
   return vec4(cover,lit,fract(h.z*57.7),shade)*smoothstep(.55,.20,w);
}
`
