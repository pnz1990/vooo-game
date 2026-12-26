import * as T from 'three'
import {Draft} from '../art/mesh'
import {celPaint} from '../cast/paint'
import {V,TAU,mix,noise,rng,smooth} from '../math'
import {globals,type Fields} from '../render/field'
import {fallInk,spray} from './waterfall'

// Small falling water: a trickle, a gush out of something that tips over, a
// thin veil in front of a cave. Painted as the great falls are, with the same
// ink, only that one sees the single threads of it.
const paint=(u:Fields,thick:number,poured?:Record<string,T.IUniform>)=>{
   const span={value:new T.Vector2(-9,99)},much={value:thick}
   const m=new T.ShaderMaterial({uniforms:{...u,span,thick:much,...poured},defines:poured?{POURED:1}:{},side:poured?T.FrontSide:T.DoubleSide,transparent:true,depthWrite:false,vertexShader:/*glsl*/`
      attribute vec3 mask;
      uniform float t,wind;
      varying vec3 P,N,info;varying vec2 st;
      #ifdef POURED
      uniform vec3 lip,push;uniform float fall,wide;
      #endif
      void main(){
         vec3 at=position,out_=normal;st=uv;
         #ifdef POURED
         // Every piece of it flies as it left the edge: flat at first, then it draws together, and further down it falls apart.
         float f=position.y,q=f*fall;vec3 way=normalize(push-vec3(0.,9.81*q,0.)),over=normalize(cross(way,vec3(1.,0.,0.)));
         float apart=.55*smoothstep(.45,1.,f);
         out_=vec3(1.,0.,0.)*position.x+over*position.z;
         at=lip+push*q-vec3(0.,4.905*q*q,0.)+wide*(vec3(1.,0.,0.)*position.x*(mix(1.,.80,smoothstep(0.,.4,f))+apart)+over*position.z*(mix(.22,.66,smoothstep(0.,.5,f))+apart));
         st.y=lip.y-at.y;
         #endif
         vec4 p=modelMatrix*vec4(at,1.);
         float fallen=max(0.,st.y);
         p.xz+=.012*fallen*vec2(sin(uv.x*3.1+t*2.3+fallen),cos(uv.x*2.3+t*1.9))+wind*.03*fallen*vec2(sin(t*.7+uv.x),0.);
         P=p.xyz;N=normalize(mat3(modelMatrix)*out_);info=mask;
         gl_Position=projectionMatrix*viewMatrix*p;
      }`,fragmentShader:globals+fallInk+/*glsl*/`
      uniform vec2 span;uniform float thick;
      varying vec3 P,N,info;varying vec2 st;
      void main(){
         float s=st.y,x=st.x+info.z*7.;
         // It falls faster and faster, and its threads grow longer on the way.
         float q=(sqrt(2.2+19.62*max(s,0.))-1.483)/9.81+min(s,0.)*.67-t;
         // Where much comes down from high up they are longer still.
         float run=q*info.x;
         vec4 body=texture(randomField,vec2(x*.17,run*.34));
         vec4 grain=texture(randomField,vec2(x*.37+.03*body.g,run*.50));
         vec4 thread=texture(randomField,vec2(x*.86+.05*grain.r,run*.66));
         float much=.62*grain.r+.50*thread.g,ragged=(.6*body.r+.6*thread.r-.6)*1.3;
         float on=smoothstep(span.x-.25,span.x+.35,s+ragged)*(1.-smoothstep(span.y-.35,span.y+.25,s-ragged));
         // Between the eye and him it parts.
         vec3 v=P-cameraPosition,w=followTarget.xyz-cameraPosition;float k=dot(v,w)/dot(w,w);
         float part=step(.02,k)*(1.-smoothstep(.86,.98,k))*(1.-smoothstep(.55,1.5,length(v-w*k)));
         float strand=sat(.53*thread.b+.53*grain.g+.51*body.g-.34);
         float cover=smoothstep(.46,.80,much+thick+info.y-.34*part)*on;
         float head=1.-smoothstep(0.,.5,s),froth=smoothstep(.46,.86,strand+.30*cover-.12*head);
         float a=cover*sat(.36+.62*strand+.10*head);
         #ifdef POURED
         a*=smoothstep(.04,.62,abs(dot(normalize(N),normalize(v))));
         #endif
         if(a<.004)discard;
         vec3 col=fallLight(fallInk(strand,froth,head));
         #ifdef MOOD
         // Whoever comes with a torch sees the light of it run down the threads.
         col+=lampsNear(vec3(.30,.36,.44)*(.25+.9*froth),vec3(0.),P)*.8;
         #endif
         gl_FragColor=vec4(air(col,P),a);
      }`})
   m.forceSinglePass=true
   return {m,span:span.value,thick:much}
}
// Behind one another as the great falls are.
const wet=(m:T.Mesh)=>{m.renderOrder=24;m.userData.noShade=true;return m}
/** What runs over an edge, in a jet: from the `lip` with the speed `push` it has there down to where it lands after `fall`
 * seconds. All three may change while it pours. `span` says, in metres below the lip, from where to where there is water now. */
export function pour(u:Fields,wide:number,thick=.12){
   const b=new Draft(),white=new T.Color(1,1,1),p=new V(),rows=26,n=16,lip=new V(),push=new V(),fall={value:.7}
   for(const [k,w] of [[1,.62],[0,1]] as const){
      const first=b.count
      for(let j=0;j<=rows;j++)for(let i=0;i<=n;i++){const a=i%n/n*TAU;b.point(p.set(Math.cos(a)*w,j/rows,Math.sin(a)*w),white,i/n*wide*9,0,.95,0,k*.37)}
      b.join(first,n,rows)
   }
   const {m,span}=paint(u,thick,{lip:{value:lip},push:{value:push},fall,wide:{value:wide}}),mesh=wet(b.mesh(m,'Pouring water'));mesh.frustumCulled=false
   return {mesh,span,lip,push,fall}
}
/** A sheet, `wide` along x, from the origin down. `frayed` it falls apart towards its edges. */
export function veil(u:Fields,high:number,wide:number,thick=.02,frayed=0){
   const b=new Draft(),white=new T.Color(1,1,1),p=new V(),rows=Math.max(4,Math.round(high*3)),n=Math.max(6,Math.round(wide*8))
   for(const k of [0,1]){
      const first=b.count
      for(let j=0;j<=rows;j++)for(let i=0;i<=n;i++){
         const f=j/rows,a=i/n*2-1,x=a/2*wide,out=wide/2-Math.abs(x)
         // To the left and right it ends in single threads, here sooner and there later.
         const edge=-.62*smooth(.05+.30*noise(k*3+Math.sign(a)*5+9,f*high*.35+k),0,out)
         b.point(p.set(x*(1-.05*f),-f*high,.10*Math.sin(x*3+k*2)+k*.13),white,x*1.6,f*high,Math.max(.36,.98-high*.045),edge+(frayed?frayed*(noise(x*2.1+k*5,f*.8)-.62-.9*smooth(.55,1,Math.abs(a))):0),.2+k*.41)
      }
      b.join(first,n,rows)
   }
   const {m,span,thick:much}=paint(u,thick),mesh=wet(b.mesh(m,'Veil of water'))
   return {mesh,span,thick:much}
}
/** All round something that comes up out of the water: from its rim, a closed `line` where it is widest, straight down. `thick` says how much of it there still is. */
export function skirt(u:Fields,line:readonly V[],high:number,out=.3){
   const b=new Draft(),white=new T.Color(1,1,1),p=new V(),rows=Math.max(8,Math.round(high*1.3)),n=line.length,mid=line.reduce((m,q)=>m.addScaledVector(q,1/n),new V())
   for(const k of [0,1]){
      const first=b.count;let along=0
      for(let i=0;i<=n;i++){
         const q=line[i%n],d=p.copy(q).sub(mid).setY(0).normalize().clone(),turn=i%n/n*TAU;if(i)along+=q.distanceTo(line[i-1])
         // Here it gushes, there it is a thread, and between them there is none at all. It comes round to where it began.
         const much=.86*(noise(Math.cos(turn)*5.1+9,Math.sin(turn)*5.1+k*3)-.5)+.44*(noise(Math.cos(turn)*17+3,Math.sin(turn)*17+k*7)-.5)
         // It comes out from under the edge, for its own upper end would be a cut in the air. Then it shoots out a little, and falls.
         for(let j=0;j<=rows;j++){
            const f=Math.pow(j/rows,1.6),down=f*(high+.3),free=smooth(.15,1.3,down)
            const away=mix(-.30,.05+k*.10,smooth(0,.55,down))+out*free*(k*.4+(1.5+2.4*much)*Math.sqrt(f)+.25*Math.sin(turn*31+k*2))
            b.point(p.copy(q).addScaledVector(d,away).setY(q.y+.3-down),white,along*.62,down,.34,much,.2+k*.41)
         }
      }
      b.join(first,rows,n)
   }
   const {m,span,thick}=paint(u,.02),mesh=wet(b.mesh(m,'Water running off'))
   return {mesh,span,thick}
}
/** The wave that runs away from there on all sides: the same `line`, and it is scaled as it goes. */
export function surge(u:Fields,line:readonly V[],high=.8,wide=.20){
   const b=new Draft(),white=new T.Color(1,1,1),p=new V(),rows=12,n=line.length,mid=line.reduce((m,q)=>m.addScaledVector(q,1/n),new V());let along=0
   for(let i=0;i<=n;i++){
      const q=line[i%n];if(i)along+=q.distanceTo(line[i-1])
      for(let j=0;j<=rows;j++){const f=j/rows,x=f*2-1,up_=Math.pow(Math.max(0,1-x*x),1.5)*(.72+.28*Math.sin(along*.7)*Math.sin(along*.23+1));b.point(p.copy(q).sub(mid).multiplyScalar(1+wide*(f-.4)).setY(up_*high-.10),white,along*.3,f,.9,0,f)}
   }
   b.join(0,rows,n)
   const ebb={value:1},m=celPaint(u,/*glsl*/`
      float a_=texture(randomField,vec2(patchUV.x*.35,patchUV.y*.42-t*.10)).r,b_=texture(randomField,vec2(patchUV.x*1.1+t*.03,patchUV.y*1.3)).g;
      float foam_=smoothstep(.44,.62,.55*a_+.45*b_+.30*smoothstep(.95,.45,abs(patchUV.y*2.-1.))-.16-.5*(1.-ebb));
      // Only the lace of it. Between the threads one sees the lake.
      if(foam_<.12)discard;
      base=mix(dye(vec3(.46,.62,.74)),dye(vec3(.92,.97,1.)),foam_);
      add=base*mix(.02,.10,day)*foam_;wrap=.3;rim=.2;`,{ebb});m.fragmentShader='uniform float ebb;\n'+m.fragmentShader
   const mesh=b.mesh(m,'A wave that runs out');mesh.position.copy(mid).setY(0);mesh.userData.noShade=true
   return {mesh,ebb}
}
/** What it does where it lands: it is thrown up all round, here higher and there further, and falls apart into single threads
 * before it is down again. */
export function crown(u:Fields,wide=.8){
   const b=new Draft(),white=new T.Color(1,1,1),p=new V(),n=60,rows=12
   for(const k of [0,1,2]){
      const first=b.count
      for(let j=0;j<=rows;j++)for(let i=0;i<=n;i++){
         const f=j/rows,a=i%n/n*TAU,x=Math.cos(a),z=Math.sin(a),wild=noise(x*2.3+k*11+7,z*2.3+3),fine=noise(x*7+k*5+2,z*7+9)
         // Under it all it boils, and runs away over the ground.
         if(k===2){const r=wide*f*(.55+.5*wild);b.point(p.set(x*r,.045+.05*fine*(1-f),z*r),white,i/n*wide*9,f*1.1,.95,.34-.95*smooth(.30,1,f)+.5*(fine-.5),.43);continue}
         const r=wide*(.20+.10*k+f*(k?.52:.80)*(.55+.9*wild)),up=(k?.40:.25)*(.30+.95*wild+.35*fine)*4*f*(1-f)
         b.point(p.set(x*r,up-.03,z*r),white,i/n*wide*7,.10+f*1.5,.95,.42*(fine-.5)-.78*smooth(.42,1,f)+.12*smooth(.3,0,f),.7+k*.31)
      }
      b.join(first,n,rows,true)
   }
   const {m}=paint(u,.06),mesh=wet(b.mesh(m,'Splash')),fog=spray(u,rng(77),wide*.30,r=>{const a=r(0,TAU),q=wide*Math.sqrt(r(0,1));return new V(Math.cos(a)*q,r(-.05,.03),Math.sin(a)*q)},16,34,{around:true})
   fog.userData.noShade=true;mesh.add(fog)
   return mesh
}
/** Single drops, one after the other, from every point down to the ground under it: each of them swells at the edge, lets go,
 * falls faster and faster, and leaves a ring where it lands. */
export function drips(u:Fields,from:readonly {at:V;high:number}[],size=.0095){
   const top:number[]=[],corner:number[]=[],life:number[]=[],index:number[]=[],r=rng(from.length*7+3),room=new T.Box3(),p=new V()
   for(const {at,high} of from){
      room.expandByPoint(at).expandByPoint(p.copy(at).setY(at.y-high))
      const every=r(1.5,2.3),since=r(0,1),wide=size*r(.62,1.15)
      // Two from every point, taking turns; and for each a ring on the ground.
      for(const k of [0,.5])for(const ring of [0,2]){
         const n=top.length/3
         for(const [x,y] of [[-1,0],[1,0],[1,1],[-1,1]]){top.push(at.x,at.y,at.z);corner.push(x,y+ring);life.push(high,since+k,every,wide)}
         index.push(n,n+1,n+2,n,n+2,n+3)
      }
   }
   const g=new T.BufferGeometry(),has=(name:string,list:number[],n:number)=>g.setAttribute(name,new T.Float32BufferAttribute(list,n))
   has('position',top,3);has('corner',corner,2);has('life',life,4);g.setIndex(index);g.boundingBox=room;g.boundingSphere=room.getBoundingSphere(new T.Sphere())
   const m=new T.ShaderMaterial({uniforms:{...u},side:T.DoubleSide,transparent:true,depthWrite:false,vertexShader:/*glsl*/`
      attribute vec2 corner;attribute vec4 life;
      uniform float t;
      varying vec3 P;varying vec3 st;varying float much;
      void main(){
         vec3 p=(modelMatrix*vec4(position,1.)).xyz;
         float age=fract(t/life.z+life.y)*life.z,f=age-.42,fall=sqrt(life.x/4.905),far=distance(p,cameraPosition);
         st=vec3(corner,0.);much=0.;
         if(corner.y<1.5){
            // As long as the way it goes while one looks. Thinner than a pixel it only gets fainter.
            float grown=smoothstep(0.,.42,age),head=f>0.?4.905*f*f:0.,wide=max(life.w*grown,far*.00062),long_=life.w*2.7*grown+max(f,0.)*.20;
            vec3 to=cameraPosition-p,side=normalize(vec3(to.z,0.,-to.x)+vec3(1e-5,0.,0.));
            much=f<fall?min(1.,life.w*grown/wide)*smoothstep(.5,1.5,far):0.;
            p+=side*corner.x*wide;p.y-=min(life.x,head+life.w*2.7*grown-long_*(1.-corner.y));
            st.z=smoothstep(0.,.16,f);
         }else{
            float q=(f-fall)/.46,open=.02+.13*sqrt(sat(q));
            much=q>0.&&q<1.?(1.-q)*(1.-q):0.;
            p+=vec3(corner.x,0.,corner.y*2.-5.)*open;p.y+=.022-life.x;st.z=.004/open;
         }
         P=p;gl_Position=much>0.?projectionMatrix*viewMatrix*vec4(p,1.):vec4(2.,2.,2.,1.);
      }`.replace('uniform float t;','uniform float t;float sat(float x){return clamp(x,0.,1.);}'),fragmentShader:globals+fallInk+/*glsl*/`
      varying vec3 P;varying vec3 st;varying float much;
      void main(){
         float a,froth;
         if(st.y<1.5){
            // Drawn out behind, round before. Clear inside, bright along its edge and at the bottom, where the light goes through.
            float wide=mix(sqrt(sat(st.y*1.5)),pow(sat(st.y),.8),st.z)*sqrt(sat((1.-st.y)*7.)),d=abs(st.x)/max(wide,.02);
            a=(1.-smoothstep(.62,1.,d))*mix(.86,.20+.62*st.y*st.y,st.z);froth=.25+.45*smoothstep(.2,.8,d)+.5*smoothstep(.72,.95,st.y);
         }else{
            float d=abs(length(vec2(st.x,st.y*2.-5.))-.86);
            a=.62*(1.-smoothstep(st.z,st.z+.12,d));froth=.7;
         }
         a*=much;if(a<.01)discard;
         vec3 col=fallLight(fallInk(.55,sat(froth),0.));
         #ifdef MOOD
         col+=lampsNear(vec3(.34,.40,.48),vec3(0.),P)*.8;
         #endif
         gl_FragColor=vec4(air(col,P),a);
      }`})
   m.forceSinglePass=true
   const mesh=wet(new T.Mesh(g,m));mesh.name='Drops'
   return mesh
}
