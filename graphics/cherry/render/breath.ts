import * as T from 'three'
import {TAU,V,mix,rng} from '../../src/math'
import {Draft} from '../../src/art/mesh'
import {globals,type Fields} from '../../src/render/field'
import {beams} from './heartglow'

// The breath of the great tree. Petals climb the shaft on five strands of
// wind, dry-brushed ribbons go up between them, and the middle glows a
// little. It stands as high as breath.x says, and there it opens like a
// fountain and lets its petals fall.
const foot=45.9
const column=/*glsl*/`
 uniform float phase;
 // The heart of the tree sways a little on its way up.
 vec2 pith(float y){
   vec2 a=mix(vec2(0.),vec2(-.7,-.3),smoothstep(43.,56.,y));
   a=mix(a,vec2(.5,.2),smoothstep(56.,70.,y));a=mix(a,vec2(.9,-.2),smoothstep(70.,82.,y));
   return mix(a,vec2(.2,0.),smoothstep(82.,93.,y));
 }
 // Where the wind has taken something: s metres along its way, at bearing a,
 // so far out from the middle.
 vec3 lifted(float s,float a,float w){
   float high=breath.x-${foot.toFixed(1)}-1.2,e=clamp((s-high)/4.6,0.,1.),y=${foot.toFixed(1)}+min(s,high)+1.9*sin(e*1.9)-3.3*e*e;
   float r=w*smoothstep(-.4,2.2,s)*(1.+.10*sin(y*1.3+a*2.))+3.5*pow(e,1.15);
   a+=s*.46;
   vec2 c=pith(y);
   return vec3(c.x+sin(a)*r,y,c.y+cos(a)*r);
 }`
export function breathing(u:Fields){
   const root=new T.Group(),r=rng(5150),phase={value:0},uniforms={...u,phase}
   root.name='Breath of the tree'
   // ------------------------------------------------------------- petals
   const many=1500,seeds=new Float32Array(many*4)
   for(let i=0;i<seeds.length;i++)seeds[i]=r()
   const petals=new T.InstancedBufferGeometry()
   petals.setAttribute('position',new T.Float32BufferAttribute([-1,-1,0,1,-1,0,1,1,0,-1,1,0],3))
   petals.setIndex([0,1,2,0,2,3])
   petals.setAttribute('seed',new T.InstancedBufferAttribute(seeds,4))
   petals.instanceCount=many
   const petal=new T.Mesh(petals,new T.ShaderMaterial({uniforms,side:T.DoubleSide,vertexShader:globals+column+/*glsl*/`
      attribute vec4 seed;
      varying vec2 q;varying vec3 P,N;varying vec2 tint;
      void main(){
         float way=breath.x-${foot.toFixed(1)}+3.4,s=fract(phase/way*(.8+.4*seed.w)+seed.x)*way;
         float strand=floor(seed.y*5.),a=strand*1.2566+(fract(seed.y*5.)-.5)*1.0;
         float beat=t*(1.6+seed.w*1.7)+seed.x*40.;
         vec3 p=lifted(s,a,mix(.95,2.02,sqrt(seed.z)))+vec3(sin(beat),.4*sin(beat*1.7),cos(beat*.83))*.13;
         float gap=distance(p,cameraPosition);
         float size=mix(.045,.105,seed.w*seed.w)*smoothstep(0.,1.1,s)*smoothstep(way,way-1.8,s)*step(fract(seed.x*7.3+seed.w*3.1),.16+.84*way/54.)*smoothstep(.7,2.2,gap);
         size*=max(1.,gap*.034);
         float c=beat*1.4+seed.z*6.,d=beat*.9+seed.y*6.;
         vec3 x=vec3(cos(c),0.,-sin(c)),y=vec3(sin(c)*sin(d),cos(d),cos(c)*sin(d));
         p+=(x*position.x*.72+y*position.y+cross(x,y)*.34*(position.x*position.x-.5))*size;
         q=position.xy;P=p;N=cross(x,y);tint=vec2(seed.w,seed.z);
         gl_Position=size<.0005?vec4(2.,2.,2.,1.):projectionMatrix*viewMatrix*vec4(p,1.);
      }`,fragmentShader:globals+/*glsl*/`
      varying vec2 q;varying vec3 P,N;varying vec2 tint;
      void main(){
         float w=.80*sqrt(max(0.,1.-q.y*q.y))*(.80+.26*q.y),notch=.24*(1.-smoothstep(0.,.3,abs(q.x)));
         if(abs(q.x)>w||q.y>1.-notch)discard;
         vec3 n=normalize(N)*(gl_FrontFacing?1.:-1.);
         float key=.5+.5*dot(n,normalize(vec3(.3,1.,.2)));
         vec3 c=mix(vec3(.86,.50,.58),vec3(1.,.80,.78),smoothstep(.25,.75,key+.3*(tint.x-.5)));
         c=mix(c,vec3(1.04,.93,.84),.7*step(.7,tint.y));
         c=mix(c,c*vec3(1.05,.86,.80),smoothstep(.1,-.9,q.y)*.6);
         float level=smoothstep(47.,84.,P.y);
         c=dye(c)*mix(vec3(.60,.52,.72),mix(vec3(1.05,.92,.86),vec3(1.28,1.10,.94),level),day)*(1.+.5*breath.y);
         gl_FragColor=vec4(air(c,P),0.);
      }`}))
   petal.name='Petals in the shaft'
   // ------------------------------------------------------------ ribbons
   const strip=new T.BufferGeometry(),pos:number[]=[],who:number[]=[],index:number[]=[],cuts=44
   for(let k=0;k<15;k++){
      const first=pos.length/3,band=k<8,phase0=(k*.618)%1,angle=r(0,TAU),radius=band?r(1.35,1.95):r(1.1,2.1),wide=band?r(.24,.46):r(.012,.026)
      for(let i=0;i<=cuts;i++)for(const s of [-1,1]){pos.push(i/cuts,s,wide);who.push(phase0,angle,radius,0)}
      for(let i=0;i<cuts;i++){const a=first+2*i;index.push(a,a+1,a+3,a,a+3,a+2)}
   }
   strip.setAttribute('position',new T.Float32BufferAttribute(pos,3));strip.setAttribute('who',new T.Float32BufferAttribute(who,4));strip.setIndex(index)
   const ribbon=new T.Mesh(strip,new T.ShaderMaterial({uniforms,transparent:true,depthWrite:false,side:T.DoubleSide,vertexShader:globals+column+/*glsl*/`
      attribute vec4 who;varying vec2 q;varying vec3 brushed;varying float fade;
      void main(){
         float way=breath.x-${foot.toFixed(1)}+2.6,span=min(8.5,way*.62),s=fract(phase*1.12/(way+span)+who.x)*(way+span)-span+position.x*span;
         vec3 p=lifted(max(s,0.),who.y,who.z),on=lifted(max(s,0.)+.12,who.y,who.z)-p,view=p-cameraPosition;
         vec2 c=pith(p.y);
         float gap=length(view),broad=step(.1,position.z);
         vec3 out_=normalize(vec3(p.x-c.x,.001,p.z-c.y)),across=normalize(mix(cross(on,view),cross(on,out_),broad));
         float body=pow(sin(3.14159*min(.999,position.x)),.7)*(.35+.65*position.x);
         p+=across*position.y*max(position.z,gap*.0016)*body;
         q=vec2(position.x,position.y);brushed=vec3(broad,position.x*span*1.2+who.x*9.,who.y);
         fade=body*step(0.,s)*smoothstep(0.,1.,s)*smoothstep(way,way-2.4,s)*smoothstep(mix(.8,1.4,broad),mix(2.6,4.2,broad),gap);
         gl_Position=fade<.004?vec4(2.,2.,2.,1.):projectionMatrix*viewMatrix*vec4(p,1.);
      }`,fragmentShader:globals+/*glsl*/`
      varying vec2 q;varying vec3 brushed;varying float fade;
      void main(){
         float soft=1.-smoothstep(.25,1.,abs(q.y));
         if(brushed.x>.5){
            float hair=texture(randomField,vec2(brushed.y*.045,q.y*.23+brushed.z)).r,fine=texture(randomField,vec2(brushed.y*.03+.4,q.y*.71+brushed.z)).g;
            soft=(1.-smoothstep(.5,1.,abs(q.y)))*smoothstep(.38,.66,hair*.6+fine*.45);
         }
         vec3 c=mix(vec3(1.16,.96,.80),mix(vec3(.93,.50,.50),vec3(1.06,.78,.66),smoothstep(.2,.8,soft)),brushed.x)*mix(vec3(.55,.54,.82),vec3(1.),day);
         gl_FragColor=vec4(c,soft*fade*mix(.7,.52,brushed.x)*(1.+.6*breath.y));
      }`}))
   ribbon.name='Ribbons of wind';ribbon.renderOrder=33
   ;(ribbon.material as T.ShaderMaterial).forceSinglePass=true
   // -------------------------------------------------------------- light
   const tube=new T.CylinderGeometry(1,1,1,28,40,true)
   const core=new T.Mesh(tube,new T.ShaderMaterial({uniforms,transparent:true,depthWrite:false,blending:T.AdditiveBlending,side:T.BackSide,vertexShader:globals+column+/*glsl*/`
      varying vec3 P,N;varying float f;
      void main(){
         f=position.y+.5;
         float y=mix(${foot.toFixed(1)},breath.x,f);
         vec2 c=pith(y);
         P=vec3(c.x+position.x*1.9,y,c.y+position.z*1.9);N=vec3(position.x,0.,position.z);
         gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);
      }`,fragmentShader:globals+/*glsl*/`
      varying vec3 P,N;varying float f;uniform float phase;
      void main(){
         vec3 v=normalize(P-cameraPosition);
         float side=abs(dot(normalize(N.xz),normalize(v.xz+vec2(1e-4)))),a=atan(N.x,N.z);
         float flow=texture(randomField,vec2(a*.16,P.y*.021-phase*.011)).r*.6+texture(randomField,vec2(a*.41+.3,P.y*.05-phase*.03)).g*.4;
         float body=side*side*smoothstep(.34,.72,flow+.22*side)*smoothstep(0.,.02,f)*smoothstep(breath.x+.2,breath.x-3.,P.y);
         float root_=exp(-max(0.,P.y-46.)*.42);
         vec3 c=mix(vec3(.62,.34,.36),vec3(.92,.70,.50),smoothstep(47.,84.,P.y))*mix(vec3(.45,.45,.8),vec3(1.),day);
         gl_FragColor=vec4(c*(body*.26+side*root_*.36)*(1.+1.5*breath.y)*smoothstep(.6,3.4,distance(P,cameraPosition)),1.);
      }`}))
   core.name='Light in the shaft';core.renderOrder=32
   for(const m of [petal,ribbon,core]){m.frustumCulled=false;m.userData.noShade=m.userData.noClip=true;root.add(m)}
   return {root,step(dt:number,speed=6.2){phase.value+=dt*speed}}
}

// The day, as it hangs in the air behind an open window. How far a beam
// reaches before it meets the wood is known: they always fall the same way.
const reaches=[7.4,20.5,18.5,21.5,40]
export function rays(u:Fields){
   const b=new Draft(),c=new T.Color(),p=new V(),seg=30
   beams.forEach((o,k)=>{
      const x=new V(0,1,0).cross(o.way).lengthSq()<.01?new V(1,0,0):new V(0,1,0).cross(o.way).normalize(),z=o.way.clone().cross(x).normalize(),first=b.count,rows=9
      for(let j=0;j<=rows;j++)for(let i=0;i<=seg;i++){
         const a=i/seg*TAU,f=j/rows,n=x.clone().multiplyScalar(Math.cos(a)).addScaledVector(z,Math.sin(a)),grow=mix(1,1.32,f)
         b.point(p.copy(o.at).addScaledVector(o.way,f*reaches[k]-.4).addScaledVector(x,Math.cos(a)*o.wide*grow).addScaledVector(z,Math.sin(a)*mix(o.tall*.92,o.wide*grow,Math.min(1,f*2))),c,i/seg*4,f,reaches[k],k,0,n)
      }
      b.join(first,seg,rows)
   })
   const m=b.mesh(new T.ShaderMaterial({uniforms:u,transparent:true,depthWrite:false,side:T.BackSide,blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneFactor,vertexShader:globals+`
      attribute vec3 mask;varying vec3 P,side;varying vec3 q;varying float power;
      void main(){P=position;side=normal;int k=int(mask.y+.5);power=beamWay[k].w*(k==1?1.5:k==4?.30:1.);q=vec3(uv,mask.x);gl_Position=power<.01?vec4(2.,2.,2.,1.):projectionMatrix*viewMatrix*vec4(position,1.);}`,fragmentShader:globals+`
      varying vec3 P,side;varying vec3 q;varying float power;
      void main(){
         vec3 v=normalize(cameraPosition-P);
         float thick=abs(dot(normalize(side),v));
         vec4 a=texture(randomField,vec2(q.x*.35,q.y*q.z*.011-t*.006)),b=texture(randomField,vec2(q.x*1.3+t*.004,q.y*q.z*.006));
         float ray=.5+.85*smoothstep(.36,.7,a.g*.6+b.r*.5),body=pow(thick,1.6)*ray*smoothstep(0.,.05,q.y)*mix(1.,.12,smoothstep(.1,1.,q.y));
         gl_FragColor=vec4(air(lightColour()*vec3(1.,.93,.82),P)*body*power*smoothstep(.8,4.,distance(cameraPosition,P))*.62,1.);
      }`}),'Beams of day')
   m.renderOrder=32;m.frustumCulled=false
   return m
}
