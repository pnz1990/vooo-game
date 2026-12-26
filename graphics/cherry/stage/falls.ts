import * as T from 'three'
import {V,rng,smooth} from '../../src/math'
import {Draft} from '../../src/art/mesh'
import {globals,type Fields} from '../../src/render/field'
import {thin} from '../../src/render/shy'
import {isleOf,onCap,streams} from './isles'

// Petal-pink water. Threads of paint slide down with it and tear into
// drops, and long before the clouds the whole fall is only mist.
const water=/*glsl*/`
varying vec3 P,info;
varying vec2 river;varying float brook;
${thin}
void main(){
   float q=river.x,s=river.y,drop1=max(0.,s);
   float falls=smoothstep(-.15,.25,s);
   vec2 w=vec2(q,s-t*.78);
   vec4 body=texture(randomField,w*vec2(.14,.03)+info.y);
   vec4 grain=texture(randomField,w*vec2(.55,.052)+info.y);
   vec4 thread=texture(randomField,w*vec2(2.1,.04)+.02*grain.gr);
   float strand=sat(.42*thread.b+.5*grain.g+.6*body.g-.3);
   float froth=smoothstep(.46,.78,strand+.16*thread.r);
   vec3 deep=vec3(.80,.585,.655),mid=vec3(.935,.765,.775),white=vec3(1.02,.955,.94);
   vec3 c=mix(deep,mid,sat(.3+strand));
   c=mix(c,white,froth*.85);
   // Over the brink it is still the brook. The petals colour it on its way.
   float young=(1.-smoothstep(.5,4.2,s+1.4*(grain.r-.5)+1.1*(body.g-.5)))*step(.5,brook);
   c=mix(c,mix(vec3(.47,.625,.655),vec3(1.,.975,.955),smoothstep(.30,.62,strand+.18*thread.r)),young);
   vec2 f=P.xz*vec2(.31,.23)+vec2(0.,t*.1);
   vec4 run=texture(randomField,f);
   vec4 run2=texture(randomField,P.xz*.47+vec2(.03,.11)*t);
   // Up on the lawn it is the same water as in the brooks round the tree, with petals on it.
   vec3 pool=mix(vec3(.24,.43,.50),vec3(.52,.68,.70),sat(run.g*.9+run2.r*.45-.2));
   pool=mix(pool,vec3(1.,.80,.83),.8*smoothstep(.60,.70,run.r*.45+run2.g*.55));
   c=mix(pool,c,falls);
   float edge=1.-smoothstep(.74,1.,abs(info.x)+.32*(grain.r-.5)*falls);
   float fray=smoothstep(.12,.7,info.z);
   float a=edge*mix(.86,mix(1.,smoothstep(.3,.62,strand+.24*(1.-fray)),fray),falls)*(1.-smoothstep(.45,1.,info.z+.2*(body.r-.5)));
   if(a<.006)discard;
   vec3 lit=dye(c)*mix(vec3(.15,.165,.36),mix(vec3(1.03,.985,.95),vec3(1.14,.83,.72),gold),day);
   gl_FragColor=vec4(air(lit,P),a*parting());
}`
interface Fall{line:V[];half:number;long:number;seed:number;brook?:boolean}
function sheet(b:Draft,o:Fall,rows:number,cols:number,start:number){
   const c=new T.Color(o.brook?1:0,0,0),p=new V(),first=b.count,down=new V(),side=new V()
   for(let j=0;j<=rows;j++){
      const f=j/rows,k=Math.min(o.line.length-2,Math.floor(f*(o.line.length-1))),g=f*(o.line.length-1)-k
      down.subVectors(o.line[k+1],o.line[k])
      side.set(-down.z,0,down.x)
      if(side.lengthSq()<1e-6)side.set(1,0,0)
      side.normalize()
      // What begins above the lip is a spring: narrow at first, and it winds.
      const s=start+f*o.long,young=start<0?Math.sqrt(Math.sin(Math.PI/2*Math.min(1,f/.62))):1,bend=start<0?.62*Math.sin(f*5.2+o.seed)*(1-f):0
      for(let i=0;i<=cols;i++){
         const u=i/cols*2-1,wide=o.half*young*(1+.34*smooth(.1,1,f)*Math.max(0,s)*.05)
         p.lerpVectors(o.line[k],o.line[k+1],g).addScaledVector(side,u*wide+bend*o.half)
         p.addScaledVector(down.set(Math.sin(u*5+o.seed),0,Math.cos(u*4-o.seed)),.16*smooth(0,.2,f)*(s>0?1:0))
         b.point(p,c,u*o.half,s,u,o.seed*.13,Math.max(0,s)/Math.max(1,o.long+start))
      }
   }
   b.join(first,cols,rows)
}
export function falls(u:Fields){
   const root=new T.Group(),b=new Draft(),mist=new Draft(),r=rng(5512),white=new T.Color()
   root.name='Petal falls'
   const puff=(at:V,size:number,rise:number,bright:number)=>{
      const k=mist.count,seed=r()
      for(const [x,y] of [[-1,-1],[1,-1],[1,1],[-1,1]])mist.point(at,white,x,y,size,rise,seed*.98+Math.floor(bright*9))
      mist.quad(k,k+1,k+2,k+3)
   }
   const plunge=(lip:V,out:V,half:number,long:number,seed:number,far:boolean)=>{
      const line:V[]=[]
      for(let i=0;i<=16;i++){
         const h=long*(i/16)**1.5,s=Math.sqrt(h/4.9)
         line.push(lip.clone().addScaledVector(out,.25+1.15*s).setY(lip.y-h))
      }
      sheet(b,{line,half,long,seed,brook:!far},far?14:30,far?6:14,0)
      for(let i=0;i<(far?5:16);i++){
         const f=r(.05,.95)**.7,at=line[Math.floor(f*16)].clone()
         at.x+=r(-1,1)*half;at.z+=r(-1,1)*half*.6
         puff(at,half*r(.7,1.6)*(.6+f),-r(1.2,3),.35+.5*f)
      }
      for(let i=0;i<(far?2:7);i++)puff(lip.clone().add(new V(r(-1,1)*half,r(-.4,.5),r(-1,1)*half*.4)).addScaledVector(out,r(.2,1.2)),half*r(.35,.7),r(.2,.9),.5)
   }
   for(const [k,o] of streams.entries()){
      const n=40,line=Array.from({length:n+1},(_,i)=>o.bed.at(o.bed.length*i/n).setY(o.bed.at(o.bed.length*i/n).y+.06))
      const end=line[n],out=end.clone().sub(line[n-2]).setY(0).normalize()
      plunge(end,out,o.half*1.12,o.isle==='pond'?22:37,k*3.7,false)
   }
   for(const [id,a,half,long] of [['faraway1',-1.72,2.6,30],['faraway1',-1.36,1.5,27],['faraway2',-1.7,3,34],['faraway3',-1.2,3.4,38],['faraway4',-1.62,3.2,33],['faraway5',-1.9,2.8,40],['faraway6',-2.2,3.2,34]] as const){
      const s=isleOf.get(id)!,[x,n]=onCap(s,a,1.0),lip=new V(x,s.y-.15,-n),out=new V(Math.cos(a)*s.d,0,-Math.sin(a)*s.w).normalize()
      const back=lip.clone().addScaledVector(out,-s.d*.62)
      sheet(b,{line:[back.setY(s.y+.35),lip.clone().addScaledVector(out,-s.d*.3).setY(s.y+.3),lip.clone().setY(s.y+.05),lip.clone().addScaledVector(out,.3)],half:half*1.1,long:s.d*.6,seed:x},16,6,-s.d*.6)
      plunge(lip,out,half,long,x*.1,true)
   }
   const stream=b.mesh(new T.ShaderMaterial({uniforms:u,transparent:true,depthWrite:false,side:T.DoubleSide,vertexShader:`
      attribute vec3 mask,color;uniform float t,wind;varying vec2 river;varying vec3 P,info;varying float brook;
      void main(){
         float s=max(0.,uv.y),flow=(s-t*3.)*.9;
         vec3 p=position;
         float sway=min(s*.02,.5);
         p.x+=sway*(.5*sin(flow+uv.x*3.)+wind*1.4*sin(t*.7+s*.1));
         p.z+=sway*.5*cos(flow*.8+uv.x*4.);
         P=p;river=uv;info=mask;brook=color.r;
         gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
      }`,fragmentShader:globals+water}),'Petal water')
   ;(stream.material as T.ShaderMaterial).forceSinglePass=true
   stream.renderOrder=24
   const spray=mist.mesh(new T.ShaderMaterial({uniforms:u,transparent:true,depthWrite:false,vertexShader:`
      attribute vec3 mask;uniform float t,wind;varying vec2 q;varying float fade,seed;varying vec3 P;
      void main(){
         q=uv;seed=fract(mask.z);
         float bright=floor(mask.z)/9.,life=fract(t*.13+seed*7.);
         P=position+vec3(wind*3.*life,mask.y*life*2.4,0.);
         vec4 eye=viewMatrix*vec4(P,1.);
         eye.xy+=uv*mask.x*(.6+.9*life);
         fade=bright*sin(life*3.14159)*smoothstep(1.,5.,-eye.z);
         gl_Position=projectionMatrix*eye;
      }`,fragmentShader:globals+`
      varying vec2 q;varying float fade,seed;varying vec3 P;
      void main(){
         vec4 a=texture(randomField,q*.09+vec2(seed*5.,-t*.012));
         vec2 e=q+.6*(a.gb-.5);
         float body=1.-smoothstep(.1,1.,dot(e,e)+.4*(a.r-.5));
         vec3 c=mix(vec3(.115,.125,.29),dye(mix(vec3(1.,.90,.89),vec3(1.05,.79,.68),gold)),day);
         gl_FragColor=vec4(air(c,P),body*fade*.42);
      }`}),'Petal spray')
   spray.renderOrder=26
   for(const m of [stream,spray]){m.userData.noShade=m.userData.noClip=true;m.frustumCulled=false}
   root.add(stream,spray)
   return root
}
