// View-space obscurance. Use two radii in one spiral so a twig and the
// boulder behind it both ground. Reject off-screen taps instead of smearing.
export const obscurance=/*glsl*/`
vec3 viewPoint(vec2 uv){
   float z=viewDepth(texture(sceneZ,uv).r);
   return (invProjection*vec4(2.*uv-1.,1.,1.)).xyz*z;
}
float shadeCavities(vec3 p){
   vec3 dx=dFdx(p),dy=dFdy(p);
   if(ambientOcclusion<.001||-p.z>143.)return 1.;
   vec3 n=normalize(cross(dx,dy));
   float radius=min(6.,.316+.024*(-p.z));
   float samples=12.;
   float depthStep=-p.z*pixel.y*invProjection[1][1]*2.;
   vec2 dir=normalize(vec2(.662,.327));
   float a=rand(floor(gl_FragCoord.xy))*.79;
   dir=mat2(cos(a),sin(a),-sin(a),cos(a))*dir;
   float total=.0;
   for(int i=0;i<12;i++){
     float t=(float(i)+.91)/samples;
     vec2 uv=tex+max(1.1,(.022+t*t)*radius/depthStep)*pixel*dir;
     dir=mat2(-.73737,.67549,-.67549,-.73737)*dir;
     vec3 sep=viewPoint(uv)-p;
     float z=max(.00023,length(sep));
     float angle=max(0.,dot(n,sep)/z-.133);
     float edge=smoothstep(.0,.025,.5-max(abs(uv.x-.5),abs(uv.y-.5)));
     total+=angle*edge*(1.-smoothstep(.13,1.43,z/radius));
   }
   float sampleArea=length(dx)*length(dy);
   float flatness=(1.-smoothstep(9.,35.,sampleArea/(depthStep*depthStep)));
   return max(.18,exp(-3.45*(1.-smoothstep(43.,143.,-p.z))*ambientOcclusion*flatness*total/samples));
}
`
