// Nothing makes way for the lens. The lens keeps clear of things, and what
// is thin may pass before it like a lamp post past the window of a train.
// Only what the lens is just about to touch goes, in the last hand's breadth,
// or one would look at the inside of it.
export const grain='fract(52.98*fract(dot(floor(gl_FragCoord.xy),vec2(.0671,.00584))))'
export const touching=(from=.16,to=.42)=>`{float c=distance(cameraPosition,P);if(followTarget.w>0.&&c<${to.toFixed(3)}&&c<${from.toFixed(3)}+${(to-from).toFixed(3)}*${grain})discard;}`
export const shy=touching()
// What is long and thick, and swings, needs more room than that.
export const shier=touching(.35,1.1)
// In a room hardly bigger than the lens is far, the wall before it goes as a
// whole, like the fourth wall of a stage: it is let down like a blind.
export const aside=`
   if(stageLow.w>0.&&all(greaterThan(P,stageLow.xyz))&&all(lessThan(P,stageHigh.xyz))&&P.y>mix(stageHigh.y,stageLow.y,min(1.,stageLow.w*1.03)))discard;
`
// A veil of petals or water has no brush to be wiped with. It thins out
// until whoever stands behind it can be seen: goes into its alpha.
export const thin=/*glsl*/`
float parting(){
   vec3 line=followTarget.xyz-cameraPosition;
   float k=clamp(dot(P-cameraPosition,line)/max(.01,dot(line,line)),0.,1.);
   return 1.-.93*followTarget.w*smoothstep(12.5,10.,length(line))*smoothstep(1.7,.7,distance(P,cameraPosition+line*k))*smoothstep(1.,.86,k);
}
`
export const sheer=`{${aside}}`+shy
// Grass, flowers and crops lean aside around the lens, like around a hand
// that is put into them. Goes before the projection in a vertex shader.
const parted=`
   if(followTarget.w>0.&&isMirror==0.){
      vec3 off=P-cameraPosition;float c=length(off);
      if(c<1.25){vec3 f=-vec3(viewMatrix[0][2],viewMatrix[1][2],viewMatrix[2][2]),l=off-f*dot(off,f);l.y-=.10;
         P+=normalize(l+vec3(0.,-1e-4,0.))*(1.25-c)*(1.25-c)*.62;}
   }
`
// A petal as long as a man does not lean, it lies down where he is looked at
// over it. For things that stand on `ground` and may be flattened towards it.
export function bow<M extends {vertexShader:string}>(m:M){
   m.vertexShader='uniform vec4 followTarget;uniform float isMirror;\n'+m.vertexShader.replace('gl_Position=projectionMatrix',`
   if(followTarget.w>0.&&isMirror==0.){
      vec3 line=followTarget.xyz-cameraPosition;float far=max(.01,dot(line.xz,line.xz)),k=clamp(dot(P.xz-cameraPosition.xz,line.xz)/far,-.12,1.);
      float over=P.y-(cameraPosition.y+line.y*max(0.,k)-mix(.95,.55,max(0.,k)));
      P.y-=max(0.,over)*smoothstep(1.9,.8,length(P.xz-cameraPosition.xz-line.xz*k))*smoothstep(9.,6.,sqrt(far));
   }
gl_Position=projectionMatrix`)
   return m
}
export function lean<M extends {vertexShader:string}>(m:M){
   m.vertexShader='uniform vec4 followTarget;uniform float isMirror;\n'+m.vertexShader.replace('gl_Position=projectionMatrix',parted+'gl_Position=projectionMatrix')
   return m
}
