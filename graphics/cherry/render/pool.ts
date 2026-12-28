import * as T from 'three'
import {V,TAU,mix,rng} from '../../src/math'
import {Draft} from '../../src/art/mesh'
import {globals,type Fields} from '../../src/render/field'
import {thin} from '../../src/render/shy'
import {depth,fall,level,polar,shafts,slide,spot,wall} from '../stage/hollows'
import {caveLight} from './dew'
import {Sheet} from './mere'

// The water of the hollows: a still pool that keeps the colour of the petals
// that fell into it, the fall that feeds it, and the wells of light above.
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
// Light that hangs in the air of a well: gold by day, blue by night. It begins behind whoever is played: in front of him
// or round the lens it would be a grey veil over everything.
const beam=globals+/*glsl*/`
   varying vec3 P;varying vec2 q;varying vec3 side;
   void main(){
      vec3 v=normalize(cameraPosition-P);
      float thick=abs(dot(normalize(side),v));
      vec4 a=texture(randomField,vec2(q.x*.35,q.y*.045-t*.006));
      vec4 b=texture(randomField,vec2(q.x*1.3+t*.004,q.y*.03));
      float ray=.55+.75*smoothstep(.36,.7,a.g*.6+b.r*.5);
      float body=pow(thick,1.7)*ray*smoothstep(1.,.86,q.y)*mix(.42,1.,smoothstep(-.02,.75,q.y));
      float from_=mix(1.,min(distance(cameraPosition,followTarget.xyz),12.)+1.5,followTarget.w);
      float near=smoothstep(from_,from_+6.,distance(cameraPosition,P));
      gl_FragColor=vec4(lightColour()*mix(vec3(.62,.86,1.35),vec3(1.28,.94,.52),day)*body*near*.24*(1.-.25*woken),1.);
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
// The water itself, as far as the walls of the hall.
export function poolSurface(){
   const s=new Sheet(),p=new V(),cols=120,rows=30,deep:number[]=[]
   for(let j=0;j<=rows;j++)for(let i=0;i<=cols;i++){
      const deg=mix(160,292,i/cols),[x,n]=polar(deg,mix(4.2,wall(deg,27)+1.1,j/rows))
      deep.push(depth(x,n));s.point(p.set(x,level+.02,-n))
   }
   s.join(0,cols,rows,(...k)=>Math.max(...k.map(i=>deep[i]))>-.3)
   return s.geometry()
}
export function pool(u:Fields){
   const root=new T.Group(),c=new T.Color(),p=new V(),wake={value:new T.Vector4(0,0,0,0)},clear={value:new T.Vector4(0,-99,0,0)}
   root.name='Petal pool'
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
   for(const o of [sheet,spray,run])o.userData.noShade=o.userData.noClip=true
   root.add(sheet,spray,run,wells(u))
   root.userData.wake=wake;root.userData.clear=clear
   return root
}
