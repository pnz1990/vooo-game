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
// A crown the lens has come into, or looks through. Every spray of leaves draws
// together towards its own middle, just as far as it takes to leave the line to
// him free and the lens some air: leaves cut off dot by dot would leave a round
// window with a rim. `uv` lies on the card, `middle` is its middle there and
// `reach` how far the card goes from it. The answer goes from 1, all of it, to 0.
// Where the middle is in space follows from how both change from dot to dot.
// One that turns its edge to the lens draws together too, wherever it is: all
// one would see of it is a bundle of smeared strokes.
export const sprays=/*glsl*/`
float spared(vec3 p,vec2 uv,vec2 middle,float reach){
   vec3 px=dFdx(p),py=dFdy(p),face=cross(px,py);vec2 ux=dFdx(uv),uy=dFdy(uv),q=middle-uv;
   float d=ux.x*uy.y-ux.y*uy.x;d=abs(d)<1e-14?1e-14:d;
   vec3 at=p+(px*(q.x*uy.y-q.y*uy.x)+py*(ux.x*q.y-ux.y*q.x))/d-cameraPosition;
   float turned=smoothstep(.12,.50,abs(dot(face,at))/max(1e-12,length(face)*length(at)));
   if(followTarget.w<=0.||isMirror!=0.)return turned;
   vec3 line=followTarget.xyz-cameraPosition;
   float size=length(px*uy.y-py*ux.y)*reach/abs(d),x=dot(at,line)/max(.001,dot(line,line));
   float free=(length(at)-1.30)/size;
   if(x<1.12)free=min(free,(length(at-line*clamp(x,0.,1.))-mix(.60,.36,clamp(x,0.,1.)))/size);
   return clamp(free,0.,turned);
}
`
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
/** Does a material make way for the lens by itself, so that nobody else has to? Leaves draw together, grass leans, a petal lies down, a veil thins out. */
export const givesWay=(m:{vertexShader?:string;fragmentShader?:string})=>/followTarget\.w>0\.&&isMirror==0\./.test(m.vertexShader??'')||/spared\(|parting\(/.test(m.fragmentShader??'')
