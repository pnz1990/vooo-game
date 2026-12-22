import * as T from 'three'
import {V,TAU,mix,rng} from '../../src/math'
import {Draft} from '../../src/art/mesh'
import {globals,type Fields} from '../../src/render/field'
import {thin} from './shy'
import {depth,fall,level,polar,shafts,slide,spot,wall} from '../stage/hollows'
import {caveLight} from './dew'

// The water of the hollows: a still pool that keeps the colour of the petals
// that fell into it, the fall that feeds it, and the wells of light above.
const surface=globals+caveLight+/*glsl*/`
   varying vec3 P;varying vec2 shore;
   uniform vec4 wake;
   void main(){
      vec3 eye=normalize(cameraPosition-P);
      vec2 q=P.xz;
      vec4 slow=texture(randomField,q*.045+vec2(t*.004,-t*.006));
      vec4 run=texture(randomField,q*.21+.05*(slow.gb-.5)+vec2(-t*.013,t*.009));
      vec4 fine=texture(randomField,q*.62+.1*(run.gb-.5)+vec2(t*.02,t*.011));
      float d=shore.x;
      // Rings where the fall lands and round whatever swims.
      float plunge=length(q-vec2(${polar(fall.deg,fall.r-.5)[0].toFixed(2)},${(-polar(fall.deg,fall.r-.5)[1]).toFixed(2)}));
      float rings=sin(plunge*5.2-t*4.6+run.r*5.)*exp(-plunge*.42);
      vec2 w=q-wake.xy;float wr=length(w);
      rings+=wake.z*sin(wr*6.-t*6.+run.g*3.)*exp(-wr*.75);
      float body=sat(.5+1.1*(slow.r-.5)+.7*(run.g-.5)+.22*rings);
      vec3 deep=vec3(.42,.26,.36),mid=vec3(.78,.49,.55),lit=vec3(1.,.79,.76);
      vec3 c=mix(mix(deep,mid,sat(1.25-.32*d)),lit,smoothstep(.5,.9,body+.2*(fine.r-.5))*.75);
      // Brush strokes of light that lie across it, long and calm.
      vec4 stroke=texture(randomField,vec2(dot(q,vec2(.8,.6))*.055+t*.003,dot(q,vec2(-.6,.8))*.27)+.02*(run.gb-.5));
      float line=smoothstep(.60,.72,stroke.g*.75+.25*fine.r)*smoothstep(.42,.62,slow.g+.2*run.r);
      c=mix(c,vec3(1.,.86,.83),line*.55);
      float rim=smoothstep(.42+.3*(fine.r-.5),.1,d)+.6*smoothstep(.55,.95,rings+.3*(fine.g-.5));
      c=mix(c,vec3(1.,.90,.88),sat(rim)*.7);
      float graze=pow(1.-sat(eye.y),3.);
      vec3 l=caved(P+vec3(0.,.7,0.));
      // The far wall and the lights stand on their heads in it.
      vec3 mirror=caved(P+vec3(-eye.x,eye.y*.4,-eye.z)*5.+vec3(0.,1.5,0.));
      vec3 colour=dye(c)*l*1.5+mirror*vec3(.40,.30,.36)*graze*(.6+.5*run.r);
      for(int i=0;i<3;i++){
         vec3 a=P-wellFoot[i].xyz;vec3 v=wellWay[i].xyz;float s=dot(a,v),r=length(a-v*s)+.8*(run.r-.5);
         colour+=dye(c)*lightColour()*wellWay[i].w*.8*smoothstep(wellFoot[i].w,wellFoot[i].w*.6,r)*step(-1.5,s);
      }
      float alpha=mix(.66,.97,sat(d*.42+graze*.6))*smoothstep(-.12,.06,d+.1*(fine.r-.5));
      if(alpha<.01)discard;
      gl_FragColor=vec4(air(colour,P),alpha);
   }`
const curtain=globals+caveLight+/*glsl*/`
   varying vec3 P;varying vec2 q;varying float seed;
   uniform vec4 clear;${thin}
   void main(){
      vec2 w=vec2(q.x,q.y*.9-t*(1.05+.02*q.y));
      vec4 body=texture(randomField,w*vec2(.16,.045)+seed);
      vec4 grain=texture(randomField,w*vec2(.62,.07)+seed);
      vec4 thread=texture(randomField,w*vec2(2.3,.05)+.02*grain.gr);
      float strand=sat(.42*thread.b+.5*grain.g+.6*body.g-.3);
      float froth=smoothstep(.44,.76,strand+.16*thread.r);
      vec3 c=mix(vec3(.62,.42,.58),vec3(.95,.74,.78),sat(.25+strand));
      c=mix(c,vec3(1.03,.95,.95),froth*.85);
      float edge=1.-smoothstep(.70,1.,abs(q.x)/${fall.wide.toFixed(2)}+.36*(grain.r-.5));
      float fray=smoothstep(10.,14.,q.y);
      float a=edge*mix(1.,smoothstep(.28,.6,strand),.35+.5*fray)*smoothstep(0.,.5,q.y);
      // Where a ray of light meets it, one sees through to the other side.
      float lens=clear.w*smoothstep(4.4,1.2,length((P-clear.xyz)*vec3(1.,.55,1.))+1.2*(grain.g-.5));
      a*=1.-.86*lens;
      // Right in front of the lens it is a veil and not a wall.
      a*=mix(.24,1.,smoothstep(1.1,4.6,distance(cameraPosition,P)));
      if(a<.01)discard;
      vec3 l=caved(P+vec3(1.4,0.,.3))*1.7+vec3(.16,.11,.15)+lightColour()*lens*.5;
      gl_FragColor=vec4(air(dye(c)*l,P),a*.94*parting());
   }`
// Light that hangs in the air of a well: cream by day, silver by night.
const beam=globals+/*glsl*/`
   varying vec3 P;varying vec2 q;varying vec3 side;
   void main(){
      vec3 v=normalize(cameraPosition-P);
      float thick=abs(dot(normalize(side),v));
      vec4 a=texture(randomField,vec2(q.x*.35,q.y*.045-t*.006));
      vec4 b=texture(randomField,vec2(q.x*1.3+t*.004,q.y*.03));
      float ray=.55+.75*smoothstep(.36,.7,a.g*.6+b.r*.5);
      float body=pow(thick,1.7)*ray*smoothstep(1.,.86,q.y)*mix(.42,1.,smoothstep(-.02,.75,q.y));
      float near=smoothstep(.6,3.4,distance(cameraPosition,P));
      gl_FragColor=vec4(lightColour()*vec3(1.,.95,.86)*body*near*.21*(1.-.25*woken),1.);
   }`
export function wells(u:Fields){
   const b=new Draft(),c=new T.Color(),p=new V(),seg=28
   for(const s of shafts){
      const way=s.top.clone().sub(s.foot),L=way.length(),x=new V(1,0,0).cross(way).normalize(),z=way.clone().normalize().cross(x),first=b.count
      for(let j=0;j<=6;j++)for(let i=0;i<=seg;i++){
         const a=i/seg*TAU,f=mix(-.05,1,j/6),n=x.clone().multiplyScalar(Math.cos(a)).addScaledVector(z,Math.sin(a))
         b.point(p.copy(s.foot).addScaledVector(way,f).addScaledVector(n,s.wide*mix(1.02,.62,f)),c,i/seg*4,f,L,0,0,n)
      }
      b.join(first,seg,6)
   }
   const m=b.mesh(new T.ShaderMaterial({uniforms:u,transparent:true,depthWrite:false,side:T.BackSide,blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneFactor,vertexShader:`
      varying vec3 P,side;varying vec2 q;
      void main(){P=position;side=normal;q=uv;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}`,fragmentShader:beam}),'Wells of light')
   m.renderOrder=32
   return m
}
export function pool(u:Fields){
   const root=new T.Group(),b=new Draft(),c=new T.Color(),p=new V(),wake={value:new T.Vector4(0,0,0,0)},clear={value:new T.Vector4(0,-99,0,0)}
   root.name='Petal pool'
   const cols=120,rows=30,in0=4.2
   for(let j=0;j<=rows;j++)for(let i=0;i<=cols;i++){
      const deg=mix(160,292,i/cols),r=mix(in0,wall(deg,27)+1.1,j/rows),[x,n]=polar(deg,r)
      b.point(p.set(x,level+.02,-n),c,depth(x,n),0)
   }
   for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){const k=j*(cols+1)+i,m=k+cols+1;if(Math.max(b.uv[2*k],b.uv[2*k+2],b.uv[2*m],b.uv[2*m+2])>-.3)b.quad(k,k+1,m+1,m,true)}
   const water=b.mesh(new T.ShaderMaterial({uniforms:{...u,wake},transparent:true,depthWrite:false,side:T.DoubleSide,vertexShader:'varying vec3 P;varying vec2 shore;void main(){P=position;shore=uv;gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);}',fragmentShader:surface}),'Pool')
   water.renderOrder=20;water.userData.wake=wake
   // The fall slips out between two ribs and hangs free of the wall.
   const f=new Draft(),out=spot(fall.deg,1,0).normalize().negate(),across=new V(out.z,0,-out.x),lip=spot(fall.deg,fall.r+1.1,fall.top),n=34,long=fall.top-level
   for(const [layer,wide,push] of [[0,1,0],[1,.72,.22]])for(let j=0;j<=n;j++)for(let i=0;i<=10;i++){
      if(i===0&&j===0)f.uv.length
      const h=long*(j/n)**1.35,s=Math.sqrt(h/4.9),x=(i/10*2-1)*fall.wide*wide
      p.copy(lip).addScaledVector(out,.12+.62*s+push+.1*Math.sin(x*2.3+layer*2)).addScaledVector(across,x*(1+.012*h)+.08*Math.sin(h*.6+layer)).setY(lip.y-h)
      f.point(p,c,x,h,layer*.37)
   }
   for(const k of [0,1])f.join(k*(n+1)*11,10,n)
   const sheet=f.mesh(new T.ShaderMaterial({uniforms:{...u,clear},transparent:true,depthWrite:false,side:T.DoubleSide,vertexShader:`
      attribute vec3 mask;uniform float t;varying vec3 P;varying vec2 q;varying float seed;
      void main(){P=position;q=uv;seed=mask.x;P.x+=.03*uv.y*.2*sin(t*2.+uv.y*.7+uv.x*2.);P.z+=.03*uv.y*.2*cos(t*1.7+uv.y*.6);gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);}`,fragmentShader:curtain}),'Inner fall')
   ;(sheet.material as T.ShaderMaterial).forceSinglePass=true
   sheet.renderOrder=24
   // Mist where it lands, and a thin run of sap in the groove of the slide.
   const mist=new Draft(),r=rng(771),base=lip.clone().addScaledVector(out,1.2)
   for(let i=0;i<26;i++){
      const at=base.clone().addScaledVector(across,r(-1,1)*fall.wide*1.1).addScaledVector(out,r(-.4,1.1)).setY(level+r(0,.9)),k=mist.count,s=r(.7,1.7),seed=r()
      for(const [x,y] of [[-1,-1],[1,-1],[1,1],[-1,1]])mist.point(at,c,x,y,s,r(.5,1.4),seed)
      mist.quad(k,k+1,k+2,k+3)
   }
   const spray=mist.mesh(new T.ShaderMaterial({uniforms:u,transparent:true,depthWrite:false,vertexShader:`
      attribute vec3 mask;uniform float t;varying vec2 q;varying float fade,seed;varying vec3 P;
      void main(){q=uv;seed=mask.z;float life=fract(t*.16+seed*7.);P=position+vec3(0.,mask.y*life,0.);vec4 e=viewMatrix*vec4(P,1.);e.xy+=uv*mask.x*(.6+.8*life);fade=sin(life*3.14159)*smoothstep(1.4,6.,-e.z);gl_Position=projectionMatrix*e;}`,
      fragmentShader:globals+caveLight+`
      varying vec2 q;varying float fade,seed;varying vec3 P;
      void main(){vec4 a=texture(randomField,q*.09+vec2(seed*5.,-t*.012));vec2 e=q+.6*(a.gb-.5);float body=(1.-smoothstep(.1,1.,dot(e,e)+.4*(a.r-.5)))*smoothstep(1.,.45,length(q));
         gl_FragColor=vec4(air(vec3(.86,.66,.72)*(caved(P)*1.3+.1),P),body*fade*.34);}`}),'Inner mist')
   spray.renderOrder=26
   const sap=new Draft(),L=slide.length,m=Math.round(L/.5)
   for(let i=0;i<=m;i++)for(const k of [-1,0,1]){slide.at(L*i/m,k*(.42+.07*Math.sin(i*.8)),p);p.y+=k?.085:.035;sap.point(p,c,k,L*i/m,0)}
   sap.join(0,2,m,true)
   const run=sap.mesh(new T.ShaderMaterial({uniforms:u,transparent:true,depthWrite:false,side:T.DoubleSide,vertexShader:'varying vec3 P;varying vec2 q;void main(){P=position;q=uv;gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);}',fragmentShader:globals+caveLight+`
      varying vec3 P;varying vec2 q;
      void main(){
         vec4 a=texture(randomField,vec2(q.x*.12,q.y*.075-t*.21)),b=texture(randomField,vec2(q.x*.5+a.g*.1,q.y*.19-t*.5));
         float strand=smoothstep(.4,.72,a.r*.5+b.g*.55),edge=1.-smoothstep(.55,1.,abs(q.x)+.4*(b.r-.5));
         vec3 c=mix(vec3(.72,.38,.40),vec3(1.08,.86,.72),strand);
         gl_FragColor=vec4(air(dye(c)*(caved(P+vec3(0.,.6,0.))*1.5+vec3(.34,.21,.17)),P),edge*mix(.42,.92,strand)*smoothstep(1.9,3.6,q.y));
      }`}),'Sap')
   run.renderOrder=21
   for(const o of [water,sheet,spray,run]){o.userData.noShade=o.userData.noClip=true}
   root.add(water,sheet,spray,run,wells(u))
   root.userData.wake=wake;root.userData.clear=clear
   return root
}
