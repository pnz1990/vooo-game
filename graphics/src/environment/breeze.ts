import * as T from 'three'
import {V,TAU,mix,rng,smooth} from '../math'
import {globals,type Fields} from '../render/field'

// Wind one can see: dry-brushed ribbons and fine hairs that race along a
// stream of air, swell, thin out and curl at the end, and a few leaves that it
// takes along. `power` from 0 to 1 says how hard it blows just now: the
// strokes set off one after another, and the last ones run out by themselves.
// Its group may stand anywhere; the path is counted from there.
export interface Stream{
   /** Where it comes out, how it runs, and how wide it is on the way. */
   path:readonly V[]
   wide:readonly [from:number,to:number]
   many?:number
   /** Of three strokes so many are broad ones; the others are hairs. */
   bold?:number
   /** How many leaves it carries. */
   leaves?:number
}
const knots=14
export function breeze(u:Fields,streams:readonly Stream[],{seed=5,pace=9.5,ink=0x7d9c4e,tint=[.90,.95,.98]}:{seed?:number;pace?:number;ink?:number;tint?:readonly [number,number,number]}={}){
   const r=rng(seed),power={value:0},root=new T.Group(),cuts=30,uniforms={...u,power}
   const at:number[]=[],along:number[]=[],who:number[]=[],run:number[]=[],index:number[]=[],way:V[]=[],load:number[]=[]
   streams.forEach(({path,wide,many=16,bold=1,leaves=9},id)=>{
      const curve=new T.CatmullRomCurve3(path.map(p=>p.clone())),long=curve.getLength(),side=new V(),t=new V(),top=new V()
      // Across the whole of it, seen from above: a stream that goes straight up has no side of its own. Where one
      // rises, its strokes also stay level beside each other, or they would fold up on the inner side of the bend.
      const ahead=path[path.length-1].clone().sub(path[0]).setY(0);if(ahead.length()<.05)ahead.set(0,0,-1);ahead.normalize()
      const across=ahead.clone().cross(new V(0,1,0)),rises=curve.getTangentAt(0,t).y>.7
      for(let i=0;i<many;i++){
         const broad=i%3<bold,a=r(0,TAU),far=Math.sqrt(r(.02,1)),from=r(0,.22),to=r(.74,1),turns=r(-.7,.7),curl=r()<.4,phase=(i*.618+r(0,.1))%1,half=broad?r(.10,.21):r(.007,.014)
         const line=Array.from({length:cuts+1},(_,k)=>{
            const f=mix(from,to,k/cuts),p=curve.getPointAt(f);curve.getTangentAt(f,t);side.copy(across);if(rises)top.copy(ahead);else top.crossVectors(side.addScaledVector(t,-across.dot(t)).normalize(),t)
            const w=mix(wide[0],wide[1],f)*far,q=a+turns*f*2.4,c=curl?smooth(.72,1,k/cuts)*.42:0,z=smooth(.72,1,k/cuts)*5
            return p.addScaledVector(side,Math.cos(q)*w+c*Math.sin(z)).addScaledVector(top,Math.sin(q)*w+c*(1-Math.cos(z)))
         })
         const first=at.length/3
         line.forEach((p,k)=>{
            t.subVectors(line[Math.min(cuts,k+1)],line[Math.max(0,k-1)]).normalize()
            for(const s of [-1,1]){at.push(p.x,p.y,p.z);along.push(t.x,t.y,t.z);who.push(s,half,mix(from,to,k/cuts)*long,phase);run.push(long,Number(broad),k/cuts)}
         })
         for(let k=0;k<cuts;k++){const o=first+2*k;index.push(o,o+1,o+3,o,o+3,o+2)}
      }
      for(let k=0;k<knots;k++)way.push(curve.getPointAt(k/(knots-1)))
      for(let i=0;i<leaves;i++)load.push(id,(i+r(0,.7))/leaves,r(),long,r(0,TAU),Math.sqrt(r())*mix(wide[0],wide[1],.4),r(.05,.10),r())
   })
   const g=new T.BufferGeometry();g.setIndex(index)
   for(const [name,list,n] of [['position',at,3],['along',along,3],['who',who,4],['run',run,3]] as const)g.setAttribute(name,new T.Float32BufferAttribute(list,n))
   const strokes=new T.Mesh(g,new T.ShaderMaterial({uniforms,transparent:true,depthWrite:false,side:T.DoubleSide,forceSinglePass:true,vertexShader:globals+/*glsl*/`
      attribute vec3 along,run;attribute vec4 who;uniform float power;
      varying vec3 P,brushed;varying float edge,fade;
      void main(){
         // Where on its run this bit is: a stroke comes, head first, and is gone before the next.
         float f=fract((who.z-t*${pace.toFixed(2)})/(run.x*.68)+who.w),x=min(1.,f/.62),body=pow(max(0.,sin(3.14159*x)),.8)*(.4+.6*x);
         P=position+modelMatrix[3].xyz+vec3(sin(t*1.9+who.w*41.+who.z*.7),cos(t*2.3+who.w*29.+who.z*.6),sin(t*1.6+who.w*17.+who.z*.8))*.055;
         vec3 view=P-cameraPosition;float gap=length(view);
         // No hair is ever thinner than a dot of the picture, or it falls apart into dashes, and none is a rope before the lens.
         float px=1./(projectionMatrix[1][1]*540.)*gap,half_=who.y*body;
         P+=normalize(cross(along,view)+vec3(1e-5))*who.x*(run.y>.5?half_:clamp(half_,px*.75,px*2.1));
         edge=who.x;brushed=vec3(run.y,who.z*1.2+who.w*9.,who.w);
         fade=body*smoothstep(0.,.14,run.z)*smoothstep(1.,.80,run.z)*smoothstep(who.w*.45,who.w*.45+.5,power)*smoothstep(1.6,mix(6.5,4.4,run.y),gap);
         gl_Position=fade<.004?vec4(2.,2.,2.,1.):projectionMatrix*viewMatrix*vec4(P,1.);
      }`,fragmentShader:globals+/*glsl*/`
      varying vec3 P,brushed;varying float edge,fade;
      void main(){
         float soft=1.-smoothstep(.2,1.,abs(edge));
         if(brushed.x>.5){
            float hair=texture(randomField,vec2(brushed.y*.045,edge*.23+brushed.z)).r,fine=texture(randomField,vec2(brushed.y*.03+.4,edge*.71+brushed.z)).g;
            soft=(1.-smoothstep(.4,1.,abs(edge)))*smoothstep(.40,.68,hair*.6+fine*.45);
         }
         vec3 c=dye(vec3(${tint.map(v=>v.toFixed(3)).join()}))*(ambientSky()*1.25+lightColour()*.30);
         gl_FragColor=vec4(air(c,P),soft*fade*mix(.62,.40,brushed.x));
      }`}))
   strokes.name='Wind';strokes.renderOrder=22
   // ------------------------------------------------- what it takes along
   const leaf=new T.InstancedBufferGeometry()
   leaf.setAttribute('position',new T.Float32BufferAttribute([-1,-1,0,1,-1,0,-1,0,0,1,0,0,-1,1,0,1,1,0],3));leaf.setIndex([0,1,3,0,3,2,2,3,5,2,5,4])
   const seeds=new T.InstancedInterleavedBuffer(new Float32Array(load),8)
   leaf.setAttribute('go',new T.InterleavedBufferAttribute(seeds,4,0));leaf.setAttribute('own',new T.InterleavedBufferAttribute(seeds,4,4));leaf.instanceCount=load.length/8
   const leaves=new T.Mesh(leaf,new T.ShaderMaterial({uniforms:{...uniforms,way:{value:way},ink_:{value:new T.Color(ink)}},side:T.DoubleSide,vertexShader:globals+/*glsl*/`
      attribute vec4 go,own;uniform float power;uniform vec3 way[${way.length}];
      varying vec3 P,N;varying vec2 q;varying float tone;
      void main(){
         float f=fract(go.y+t*${(pace*.62).toFixed(2)}/go.w*(.8+.4*go.z)),x=f*${(knots-1).toFixed(1)};int i=int(go.x+.5)*${knots}+min(${knots-2},int(x));
         vec3 on=mix(way[i],way[i+1],x-floor(x)),d=normalize(way[i+1]-way[i]),s=normalize(cross(d,vec3(0.,1.,.02)));
         float a=own.x+f*3.+t*.7,w=own.y*(.4+1.4*f);
         on+=modelMatrix[3].xyz+s*cos(a)*w+cross(s,d)*sin(a)*w+vec3(0.,.12*sin(t*3.1+own.x*5.),0.);
         float size=own.z*smoothstep(0.,.08,f)*smoothstep(1.,.82,f)*smoothstep(go.z*.4+.05,go.z*.4+.5,power)*smoothstep(.7,1.9,distance(on,cameraPosition));
         float b=t*(4.+3.*go.z)+own.x*3.,c=t*(2.6+2.*own.w)+own.x*7.;
         vec3 X=vec3(cos(b),0.,-sin(b)),Y=vec3(sin(b)*sin(c),cos(c),cos(b)*sin(c));
         N=cross(X,Y);P=on+(X*position.x*.55+Y*position.y*1.25+N*.35*position.x*position.x)*size;q=position.xy;tone=own.w;
         gl_Position=size<.001?vec4(2.,2.,2.,1.):projectionMatrix*viewMatrix*vec4(P,1.);
      }`,fragmentShader:globals+/*glsl*/`
      uniform vec3 ink_;varying vec3 P,N;varying vec2 q;varying float tone;
      void main(){
         if(abs(q.x)>.92*sqrt(max(0.,1.-q.y*q.y))*(.78-.22*q.y))discard;
         vec3 n=normalize(N)*(gl_FrontFacing?1.:-1.);
         vec3 c=mix(ink_,ink_*vec3(1.45,1.05,.55),smoothstep(.55,.9,tone))*(1.-.22*smoothstep(.10,.0,abs(q.x)));
         gl_FragColor=vec4(air(c*(ambientSky()*(.75+.25*n.y)+lightColour()*(.25+.45*abs(dot(n,keyLight)))),P),.8);
      }`}))
   leaves.name='Leaves in the wind';leaves.frustumCulled=false
   root.name='A breeze';root.add(strokes);if(load.length)root.add(leaves);for(const m of root.children)m.userData.noShade=m.userData.noMirror=m.userData.noClip=true
   return {mesh:root,power}
}
