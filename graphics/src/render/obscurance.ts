// View-space obscurance. Use two radii in one spiral so a twig and the
// boulder behind it both ground. Reject off-screen taps instead of smearing.
// Every picture looks in other directions, and the afterimage lays together what they saw.
const pairs=2
export const obscurance=/*glsl*/`
// Evenly spread over neighbours and over pictures.
float dice(vec2 p){return fract(52.9829189*fract(dot(p+5.588238*frame,vec2(.06711056,.00583715))));}
vec3 viewPoint(vec2 uv){
   // What a lens does to a point, without the empty places of its matrix.
   vec2 q=(2.*uv-1.)*vec2(invProjection[0][0],invProjection[1][1])+invProjection[3].xy;
   return vec3(q,-1.)*viewDepth(texelFetch(sceneZ,ivec2(uv/pixel),0).r);
}
float shadeCavities(vec3 p,vec3 dx,vec3 dy){
   if(ambientOcclusion<.001||-p.z>143.)return 1.;
   float depthStep=-p.z*pixel.y*invProjection[1][1]*2.;
   // Where one thing ends in front of another, the step to the next pixel leads off it. Of both sides take the
   // one that is still the same thing: otherwise every outline is a row of bright dots in the shade behind it.
   if(max(abs(dx.z),abs(dy.z))>2.5*depthStep){
      vec3 right=viewPoint(tex+vec2(pixel.x,0.))-p,left=p-viewPoint(tex-vec2(pixel.x,0.));
      vec3 above=viewPoint(tex+vec2(0.,pixel.y))-p,below=p-viewPoint(tex-vec2(0.,pixel.y));
      dx=abs(right.z)<abs(left.z)?right:left;dy=abs(above.z)<abs(below.z)?above:below;
   }
   vec3 n=normalize(cross(dx,dy));
   float radius=min(6.,.316+.024*(-p.z));
   vec2 dir=normalize(vec2(.662,.327));
   vec2 here=floor(gl_FragCoord.xy);
   float a=dice(here)*3.14159265,far=dice(here.yx+17.);
   dir=mat2(cos(a),sin(a),-sin(a),cos(a))*dir;
   float total=.0;
   // Always two opposite ones at a time: beside an edge one of them meets it whichever way the pair is turned,
   // and a smooth pale wall gets its shade without a grain.
   for(int i=0;i<${pairs};i++){
     float t=(float(i)+far)/${pairs}.;
     vec2 step_=max(1.1,(.022+t*t)*radius/depthStep)*pixel*dir;
     dir=mat2(-.36238,.93204,-.93204,-.36238)*dir;
     for(int side=0;side<2;side++){
        vec2 uv=side==0?tex+step_:tex-step_;
        vec3 sep=viewPoint(uv)-p;
        float z=max(.00023,length(sep));
        // Close by, a shallow angle is only where two facets of one smooth thing meet: it must not draw a line there.
        float angle=max(0.,dot(n,sep)/z-mix(.36,.133,smoothstep(.02,.34,z/radius)));
        float edge=smoothstep(.0,.025,.5-max(abs(uv.x-.5),abs(uv.y-.5)));
        total+=angle*edge*(1.-smoothstep(.13,1.43,z/radius));
     }
   }
   float sampleArea=length(dx)*length(dy);
   float flatness=(1.-smoothstep(9.,35.,sampleArea/(depthStep*depthStep)));
   return max(.18,exp(-3.45*(1.-smoothstep(43.,143.,-p.z))*ambientOcclusion*flatness*total/${2*pairs}.));
}
`
