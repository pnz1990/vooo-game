import * as T from 'three'
import {V,TAU,rng} from '../../src/math'
import {globals,type Fields} from '../../src/render/field'

// The air of the chapter. Petals travel in a box round the lens and in a
// much larger one behind it. Currents are real curves: strokes of light and
// strings of petals run along them, and some of them carry Vooo.
export interface Current{
   id:string
   line:V[]
   // How far petals stray from the curve, how many there are of each, and
   // the share of the curve a petal covers in a second.
   wide:number;petals:number;strokes:number;speed:number
   // A stroke's half width in metres, and the share of the curve it spans.
   thick?:number;span?:number
   // A stream one can ride keeps clear of its middle: nothing nearer than
   // this share of its width. Its strokes wind round it so many times, and
   // broad dry-brushed ribbons go with them.
   core?:number;turns?:number;ribbons?:number
}
const samples=288
function spool(list:readonly Current[]){
   const data=new Float32Array(samples*Math.max(1,list.length)*4)
   list.forEach((o,j)=>{
      const curve=new T.CatmullRomCurve3(o.line,false,'centripetal'),p=new V()
      curve.arcLengthDivisions=400
      for(let i=0;i<samples;i++){curve.getPointAt(i/(samples-1),p);data.set([p.x,p.y,p.z,o.wide],4*(j*samples+i))}
   })
   const map=new T.DataTexture(data,samples,Math.max(1,list.length),T.RGBAFormat,T.FloatType)
   map.minFilter=map.magFilter=T.NearestFilter
   map.needsUpdate=true
   return map
}
const along=/*glsl*/`
 uniform highp sampler2D spool;
 uniform highp sampler2D lively;
 vec4 along(float row,float f){
   float x=clamp(f,0.,1.)*${samples-1}.,i=min(floor(x),${samples-2}.);
   return mix(texelFetch(spool,ivec2(int(i),int(row)),0),texelFetch(spool,ivec2(int(i)+1,int(row)),0),x-i);
 }
 // The frame that travels with a curve. The z of the result is the way on.
 mat3 abreast(float row,float f){
   vec3 way=normalize(along(row,f+.012).xyz-along(row,f-.012).xyz);
   vec3 side=normalize(cross(way,vec3(.03,1.,.02)));
   return mat3(side,cross(side,way),way);
 }`

// Two of these can share the picture, one on either side of a gate: what is
// close to the lens is the same in both, petal for petal.
export function drift(u:Fields,list:readonly Current[],{near=300,far=720,motes=120}={}){
   const root=new T.Group(),r=rng(2707),lens={value:new V()},carry={value:new V()}
   root.name='Drift'
   // How strongly each current blows right now, so a bell or a switch can
   // wake one without touching the geometry.
   const strength=new Float32Array(Math.max(1,list.length)*4).fill(1)
   const lively=new T.DataTexture(strength,Math.max(1,list.length),1,T.RGBAFormat,T.FloatType)
   lively.needsUpdate=true
   const uniforms={...u,spool:{value:spool(list)},lively:{value:lively},lens,carry}

   // ------------------------------------------------------------- petals
   const petals=new T.InstancedBufferGeometry(),ids:number[]=[],seeds:number[]=[],cores:number[]=[]
   petals.setAttribute('position',new T.Float32BufferAttribute([-1,-1,0,1,-1,0,1,1,0,-1,1,0],3))
   petals.setIndex([0,1,2,0,2,3])
   const add=(kind:number,speed:number,size:number,core=0)=>{ids.push(kind,speed,size);cores.push(core);seeds.push(r(),r(),r(),r())}
   for(let i=0;i<near;i++)add(-1,0,r(.03,.058))
   for(let i=0;i<far;i++)add(-2,0,r(.09,.17))
   // Where the petals of each current end, so that a sleeping one costs nothing.
   const ends:number[]=[]
   list.forEach((o,j)=>{ends[j]=near+far+list.slice(0,j+1).reduce((s,q)=>s+q.petals,0);for(let i=0;i<o.petals;i++)add(j,o.speed*r(.75,1.3),o.core?r(.055,.125):r(.05,.1)*(o.wide>2.5?1.5:1),o.core)})
   petals.setAttribute('kind',new T.InstancedBufferAttribute(new Float32Array(ids),3))
   petals.setAttribute('seed',new T.InstancedBufferAttribute(new Float32Array(seeds),4))
   petals.setAttribute('core',new T.InstancedBufferAttribute(new Float32Array(cores),1))
   petals.instanceCount=ids.length/3
   const petal=new T.Mesh(petals,new T.ShaderMaterial({uniforms,side:T.DoubleSide,vertexShader:globals+along+/*glsl*/`
      attribute vec3 kind;attribute vec4 seed;attribute float core;
      uniform vec3 lens,carry;
      varying vec2 q;varying vec3 P,N;varying float tint;
      void main(){
         float size=kind.z,row=kind.x;
         vec3 p;
         // Every petal falls as a falling leaf does: it slides one way,
         // stalls, and slides back.
         float beat=t*(.9+seed.w*.9)+seed.x*40.;
         vec3 swing=vec3(sin(beat),.35*sin(beat*2.+.6),cos(beat*.81+seed.y*9.));
         if(row<-.5){
            bool close=row>-1.5;
            vec3 box=close?vec3(21.,12.,21.):vec3(170.,72.,170.);
            float pace=close?1.:2.6;
            p=seed.xyz*box+carry*pace*(.8+.4*seed.w)+vec3(0.,-t*(close?.42:.8)*(.6+.8*seed.w),0.)+swing*(close?.34:1.1);
            p=mod(p-lens+box*.5,box)-box*.5;
            float d=length(p/box*2.);
            size*=(1.-smoothstep(.72,1.,d))*smoothstep(close?.45:9.,close?1.3:22.,length(p));
            p+=lens;
         }else{
            float f=fract(t*kind.y+seed.x);
            float live=texelFetch(lively,ivec2(int(row),0),0).x;
            vec4 c=along(row,f);
            // Round a stream one can ride they twist into five loose strands.
            float a=core>0.?floor(seed.y*5.)*1.2566+(fract(seed.y*5.)-.5)*1.05+f*31.:seed.y*6.2832+f*(9.+7.*seed.z),w=c.w*mix(max(core,.25),1.,sqrt(seed.w));
            p=c.xyz+abreast(row,f)*vec3(cos(a)*w,sin(a)*w*.8,0.)+swing*.16;
            size*=smoothstep(0.,.05,f)*smoothstep(1.,.93,f)*step(seed.z,live);
            float gap=distance(p,cameraPosition);
            size*=(core>0.?smoothstep(.8,3.6,gap):smoothstep(.4,1.2,gap))*max(1.,gap*mix(.021,.027,step(.1,core)));
         }
         float a=beat*1.7+seed.z*6.,b=beat*1.13+seed.y*6.;
         vec3 x=vec3(cos(a),0.,-sin(a)),y=vec3(sin(a)*sin(b),cos(b),cos(a)*sin(b));
         // A petal is a shallow spoon.
         p+=(x*position.x*.72+y*position.y+cross(x,y)*.34*(position.x*position.x-.5))*size;
         q=position.xy;P=p;N=cross(x,y);tint=seed.w;
         gl_Position=size<.0005?vec4(2.,2.,2.,1.):projectionMatrix*viewMatrix*vec4(p,1.);
      }`,fragmentShader:globals+/*glsl*/`
      varying vec2 q;varying vec3 P,N;varying float tint;
      void main(){
         float w=.80*sqrt(max(0.,1.-q.y*q.y))*(.80+.26*q.y);
         float notch=.24*(1.-smoothstep(0.,.3,abs(q.x)));
         if(abs(q.x)>w||q.y>1.-notch)discard;
         vec3 n=normalize(N)*(gl_FrontFacing?1.:-1.);
         float key=.5+.5*dot(n,keyLight),through=pow(sat(dot(normalize(P-cameraPosition),keyLight)),2.);
         vec3 c=mix(vec3(.86,.555,.62),vec3(1.,.80,.79),smoothstep(.28,.72,key+.3*(tint-.5)));
         c=mix(c,vec3(1.03,.90,.86),.55*step(.72,tint));
         c=mix(c,c*vec3(1.05,.86,.80),smoothstep(.1,-.9,q.y)*.6);
         c+=vec3(.12,.05,.0)*through*day;
         c=dye(c)*mix(vec3(.17,.19,.42),mix(vec3(1.04,1.01,.98),vec3(1.13,.87,.78),gold),day);
         gl_FragColor=vec4(air(c,P),0.);
      }`}))
   petal.name='Petals in the air'

   // ------------------------------------------------------------ strokes
   const strokes=new T.BufferGeometry(),pos:number[]=[],who:number[]=[],how:number[]=[],index:number[]=[],drawn:number[]=[]
   list.forEach((o,j)=>{
      const broad=o.ribbons??0,calm=1-(o.core??0)
      for(let k=0;k<o.strokes+broad;k++){
         const band=k>=o.strokes,cuts=o.core?64:34
         const first=pos.length/3,phase=band?(k-o.strokes+r(.2,.8))/broad:(k+r(.2,.8))/o.strokes,angle=r(0,TAU),radius=o.wide*r(o.core??.15,1),speed=o.speed*r(.9,1.25)*1.2,wide=band?r(.34,.62):(o.thick??.05)*r(.6,1.4),span=(o.span??.2)*r(.7,1.3)*(band?1.9:1)
         for(let i=0;i<=cuts;i++)for(const s of [-1,1]){pos.push(i/cuts,s,wide);who.push(j,phase,angle,radius);how.push(speed,span,o.turns?o.turns*TAU:7,.4*calm)}
         for(let i=0;i<cuts;i++){const a=first+2*i;index.push(a,a+1,a+3,a,a+3,a+2)}
      }
      drawn[j]=index.length
   })
   strokes.setAttribute('position',new T.Float32BufferAttribute(pos,3))
   strokes.setAttribute('who',new T.Float32BufferAttribute(who,4))
   strokes.setAttribute('how',new T.Float32BufferAttribute(how,4))
   strokes.setIndex(index)
   const stroke=new T.Mesh(strokes,new T.ShaderMaterial({uniforms,transparent:true,depthWrite:false,side:T.DoubleSide,vertexShader:globals+along+/*glsl*/`
      attribute vec4 who,how;
      varying vec2 q;varying vec3 brushed;varying float fade;varying vec3 P;
      vec3 spot(float f){
         vec4 c=along(who.x,f);
         float a=who.z+f*how.z,lift=1.-how.w+how.w*sin(f*9.+who.y*20.);
         return c.xyz+abreast(who.x,f)*vec3(cos(a),sin(a)*.8,0.)*who.w*lift;
      }
      void main(){
         float span=how.y,f=fract(t*how.x+who.y)*(1.+span)-span*(1.-position.x);
         float live=texelFetch(lively,ivec2(int(who.x),0),0).x;
         vec3 p=spot(f),way=spot(f+.006)-spot(f-.006),view=p-cameraPosition;
         float gap=length(view);
         // A line always shows its width. A ribbon lies on the stream's side.
         float broad=step(.2,position.z);
         vec3 across=normalize(cross(way,view)+vec3(0.,1e-5,0.));
         across=normalize(mix(across,cross(normalize(way),normalize(p-along(who.x,f).xyz)),broad*.8));
         float body=pow(sin(3.14159*min(.999,position.x)),.7)*(.35+.65*position.x);
         p+=across*position.y*max(position.z,gap*.0016)*body;
         q=vec2(position.x,position.y);P=p;brushed=vec3(broad,position.x*span*28.+who.y*9.,who.z);
         fade=live*body*smoothstep(0.,.04,f)*smoothstep(1.,.95,f)*smoothstep(mix(.7,1.2,broad),mix(2.6,3.6,broad),gap)*(1.-smoothstep(190.,280.,gap));
         gl_Position=fade<.004?vec4(2.,2.,2.,1.):projectionMatrix*viewMatrix*vec4(p,1.);
      }`,fragmentShader:globals+/*glsl*/`
      varying vec2 q;varying vec3 brushed;varying float fade;varying vec3 P;
      void main(){
         float soft=1.-smoothstep(.25,1.,abs(q.y));
         if(brushed.x>.5){
            // Dry bristles: long hairs of paint with sky between them.
            float hair=texture(randomField,vec2(brushed.y*.045,q.y*.23+brushed.z)).r,fine=texture(randomField,vec2(brushed.y*.03+.4,q.y*.71+brushed.z)).g;
            soft=(1.-smoothstep(.5,1.,abs(q.y)))*smoothstep(.36,.62,hair*.6+fine*.45);
         }
         vec3 c=mix(vec3(.40,.47,.82),mix(vec3(1.24,1.13,1.06),vec3(1.38,1.02,.80),gold),day)*mix(vec3(1.),mix(vec3(.72,.42,.54),vec3(.80,.62,.70),smoothstep(.2,.8,soft)),brushed.x);
         gl_FragColor=vec4(c,soft*fade*mix(.42,mix(.66,.86,brushed.x),day));
      }`}))
   stroke.name='Wind strokes';stroke.renderOrder=33
   ;(stroke.material as T.ShaderMaterial).forceSinglePass=true

   // -------------------------------------------------------------- motes
   const gold=new T.InstancedBufferGeometry(),dust=new Float32Array(motes*4),grain=rng(88)
   gold.setAttribute('position',petals.getAttribute('position'));gold.setIndex([0,1,2,0,2,3])
   for(let i=0;i<dust.length;i++)dust[i]=grain()
   gold.setAttribute('seed',new T.InstancedBufferAttribute(dust,4));gold.instanceCount=motes
   const mote=new T.Mesh(gold,new T.ShaderMaterial({uniforms,transparent:true,depthWrite:false,blending:T.AdditiveBlending,vertexShader:globals+/*glsl*/`
      attribute vec4 seed;uniform vec3 lens;varying vec2 q;varying float fade;
      void main(){
         vec3 box=vec3(24.,11.,24.),p=seed.xyz*box+vec3(sin(t*.31+seed.y*30.)*1.1+t*.12,sin(t*.23+seed.x*20.)*.8+t*.06,cos(t*.27+seed.z*25.)*1.1);
         p=mod(p-lens+box*.5,box)-box*.5;
         float d=length(p/box*2.);
         fade=(1.-smoothstep(.55,1.,d))*smoothstep(.7,2.4,length(p))*(.45+.55*sin(t*(1.+seed.w*1.6)+seed.x*50.))*mix(1.25,.8,day);
         q=position.xy;
         vec4 eye=viewMatrix*vec4(p+lens,1.);
         eye.xy+=position.xy*(.022+.05*seed.w*seed.w);
         gl_Position=fade<.01?vec4(2.,2.,2.,1.):projectionMatrix*eye;
      }`,fragmentShader:globals+/*glsl*/`
      varying vec2 q;varying float fade;
      void main(){
         float d=dot(q,q);
         if(d>1.)discard;
         gl_FragColor=vec4(mix(vec3(.95,.75,.42),vec3(1.1,.72,.33),day)*(.32*sq(1.-d)+.9*smoothstep(.1,.0,d)),fade);
      }`}))
   mote.name='Golden motes';mote.renderOrder=34
   for(const m of [petal,stroke,mote]){m.frustumCulled=false;m.userData.noShade=m.userData.noClip=true;root.add(m)}
   let last=0
   return {root,uniforms,
      // Petals are carried by the same wind that moves the grass. Its travel
      // is summed up here, so a change of wind never makes them jump.
      step(at:V,t:number,wind:number){
         const dt=Math.min(.1,Math.max(0,t-last));last=t
         lens.value.copy(at)
         carry.value.x+=dt*(.35+wind*3.4);carry.value.z+=dt*(.1+wind*1.3)
      },
      blow(id:string,power:number){
         const i=list.findIndex(o=>o.id===id)
         if(i<0||strength[i*4]===power)return
         strength.fill(power,i*4,i*4+4);lively.needsUpdate=true
         let last=list.length-1
         while(last>=0&&strength[last*4]<=0)last--
         petals.instanceCount=last<0?near+far:ends[last];stroke.visible=last>=0
         strokes.setDrawRange(0,last<0?0:drawn[last])
      }}
}

// White cranes, a few at a time, that circle where the air rises.
export function cranes(u:Fields,flocks:{at:V;r:number;count:number;speed:number}[]){
   const g=new T.InstancedBufferGeometry(),pos:number[]=[],index:number[]=[],r=rng(515),seat:number[]=[],who:number[]=[]
   // Body, neck, trailing legs, and two wings of three panels each. The z of
   // every vertex tells the shader how far out on a wing it is.
   const quad=(a:number[],b:number[],c:number[],d:number[])=>{const k=pos.length/3;pos.push(...a,...b,...c,...d);index.push(k,k+1,k+2,k,k+2,k+3)}
   quad([-.05,.02,.34],[.05,.02,.34],[.035,0,-.34],[-.035,0,-.34])
   quad([-.018,.03,.8],[.018,.03,.8],[.04,.02,.32],[-.04,.02,.32])
   quad([-.012,0,-.3],[.012,0,-.3],[.012,-.03,-.78],[-.012,-.03,-.78])
   for(const s of [-1,1])for(let i=0;i<3;i++){
      const x0=s*(.04+.42*i),x1=s*(.04+.42*(i+1)),c=[[.2,-.16],[.24,-.17],[.13,-.22],[-.2,-.34]]
      quad([x0,.03,c[i][0]],[x1,.03,c[i+1][0]],[x1,.03,c[i+1][1]],[x0,.03,c[i][1]])
   }
   g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setIndex(index)
   for(const f of flocks)for(let i=0;i<f.count;i++){seat.push(f.at.x,f.at.y+r(-3,3),f.at.z,f.r*r(.8,1.2));who.push(r(0,.9)+i*.09,f.speed*r(.92,1.08),r(1.05,1.5),r())}
   g.setAttribute('seat',new T.InstancedBufferAttribute(new Float32Array(seat),4));g.setAttribute('who',new T.InstancedBufferAttribute(new Float32Array(who),4))
   g.instanceCount=who.length/4
   const m=new T.Mesh(g,new T.ShaderMaterial({uniforms:u,side:T.DoubleSide,vertexShader:/*glsl*/`
      attribute vec4 seat,who;uniform float t;varying vec3 P;varying float wing;
      void main(){
         float a=who.x+t*who.y,flap=t*5.4*who.z+who.w*20.,glide=smoothstep(-.1,.7,sin(t*.37+who.w*17.));
         vec3 p=position*1.5;
         float out1=abs(p.x);
         wing=out1;
         p.y+=out1*out1*.42*mix(sin(flap-out1*1.3),.36,glide);
         p.y+=.1*sin(flap+1.6)*(1.-glide);
         float bank=.34;
         p.xy=mat2(cos(bank),sin(bank),-sin(bank),cos(bank))*p.xy;
         float dirSign=sign(who.y);
         vec3 way=vec3(-sin(a),0.,cos(a))*dirSign,side=vec3(way.z,0.,-way.x);
         P=seat.xyz+vec3(cos(a)*seat.w,1.6*sin(a*2.+who.w*9.),sin(a)*seat.w*.82)+side*p.x+vec3(0.,p.y,0.)+way*p.z;
         gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);
      }`,fragmentShader:globals+/*glsl*/`
      varying vec3 P;varying float wing;
      void main(){
         vec3 c=mix(vec3(.93,.87,.90),vec3(1.05,1.,.95),smoothstep(.2,.8,wing));
         c=mix(c,vec3(.30,.27,.36),smoothstep(1.35,1.6,wing));
         gl_FragColor=vec4(air(dye(c)*mix(vec3(.17,.2,.42),mix(vec3(1.),vec3(1.1,.86,.74),gold),day),P),0.);
      }`}))
   m.name='Cranes';m.frustumCulled=false;m.userData.noShade=m.userData.noClip=true
   return m
}
