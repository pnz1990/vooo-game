import * as T from 'three'
import type {Painter} from '../../src/gpu/painter'
import {V,smooth} from '../../src/math'
import {colourTarget} from '../../src/render/film'
import {globals,type Fields} from '../../src/render/field'
import {penumbra} from '../../src/render/shadow'
import {litter} from '../../src/render/soils'
import {caveLight} from './dew'
import {skyPaint} from '../../src/render/firmament'
import {pond,streams} from '../stage/isles'

// Still water and brooks. They are laid over the finished picture and look
// into it: down to the pebbles, bent by every ripple, and up to the boughs,
// the lanterns and Vooo, who all stand on their heads in it.
const water=/*glsl*/`
varying vec3 P;varying vec2 q;varying vec4 F;
uniform sampler2D behind,behindZ,petals;
uniform mat4 lens;
uniform vec4 wake;
// A petal touches the water now and then, and rings run out from it.
vec2 touched(vec2 p,float cell,float salt){
   vec2 g=floor(p/cell);
   float h=rand(g*1.37+salt),beat=t*.21+h*7.,n=floor(beat),age=fract(beat)*4.4;
   vec2 d=p-(g+.5+.24*(vec2(rand(g+n*3.1+salt),rand(g+n*5.7+salt+9.))-.5))*cell;
   float r=length(d),front=r-.26*age;
   return d/max(.03,r)*sin(front*38.)*exp(-sq(front/(.05+.045*age)))*exp(-age*.95)*step(rand(vec2(n+salt,h*91.)),.55)*smoothstep(cell*.48,cell*.34,r);
}
vec2 around(vec2 d,float speed,float tight){
   float r=length(d);
   return d/max(.05,r)*sin(r*tight-t*speed)*exp(-r*1.25)*smoothstep(.12,.34,r);
}
// Sunlight that the ripples gather into a net on the bottom.
float net(vec2 p){
   vec4 a=texture(randomField,p*.23+vec2(t*.013,-t*.010)),b=texture(randomField,p*.29+vec2(-t*.011,t*.014)+.37);
   float k=1.-smoothstep(.0,.075,abs(a.g-b.b));
   return k*k*(.55+.9*a.r);
}
// Up from the water into the picture that has just been painted.
vec4 mirrored(vec3 p,vec3 r){
   // All rays keep step. Setting neighbours apart hides the steps, but it is grain.
   float len=.10;
   vec3 a=p;
   for(int i=0;i<24;i++){
      vec3 b=a+r*len;
      vec4 c=lens*vec4(b,1.);
      vec2 uv=.5+.5*c.xy/c.w;
      if(c.w<.1||uv.x<0.||uv.x>1.||uv.y<0.||uv.y>1.)break;
      float z=viewDepth(textureLod(behindZ,uv,0.).r);
      if(c.w>z&&c.w-z<len*2.4+.30){
         for(int k=0;k<5;k++){
            vec3 m=.5*(a+b);vec4 e=lens*vec4(m,1.);vec2 mid=.5+.5*e.xy/e.w;
            if(e.w>viewDepth(textureLod(behindZ,mid,0.).r)){b=m;uv=mid;}else a=m;
         }
         vec2 rest=min(uv,1.-uv);
         return vec4(textureLod(behind,uv,0.).rgb,smoothstep(0.,.07,min(rest.x,rest.y)));
      }
      a=b;len*=1.17;
   }
   return vec4(0.);
}
void main(){
   vec2 scr=gl_FragCoord.xy*pixel;
   vec3 v=P-cameraPosition;
   float along=length(v);v/=along;
   if(v.y>-.001)discard;
   float zP=-(viewMatrix*vec4(P,1.)).z,slant=along/zP;
   float path=max(0.,(viewDepth(texture(behindZ,scr).r)-zP)*slant),thick=path*-v.y;
   float run=F.z,flows=step(.01,run),fine=smoothstep(26.,7.,along);
   vec2 way=F.xy,side=vec2(way.y,-way.x);
   // A brook carries its ripples along. On a pond the air pushes them about.
   vec2 w=mix(P.xz,vec2(q.x*1.7,(q.y-t*run)*.62),flows),drift=mix(vec2(t*.016,-t*.021),vec2(0.),flows);
   vec2 a=texture(randomField,w*.11+drift).gb-.5,b=texture(randomField,w*.31+.05*a-drift*1.7).gb-.5,c=texture(randomField,w*.87+.05*b+drift*2.6).gb-.5;
   vec2 tilt=a*.13+b*mix(.13,.34,flows)+c*mix(.07,.22,flows)*fine;
   tilt=mix(tilt,tilt.x*side+tilt.y*way,flows);
   vec2 rings=(touched(P.xz,2.3,3.)+touched(P.xz+1.1,3.1,17.))*(1.-flows)*fine;
   // Whoever stands in it or swims through it makes waves of his own.
   float wades=followTarget.w*smoothstep(1.5,.7,abs(followTarget.y-P.y-.35));
   rings+=around(P.xz-followTarget.xz,7.,11.)*wades*.9+around(P.xz-wake.xy,6.,6.)*wake.z*1.4;
   vec2 slope=tilt+rings*.20;
   slope*=.35+.65*smoothstep(.0,.16,thick);
   vec3 n=normalize(vec3(-slope.x,1.,-slope.y));
   // Down to the bottom.
   vec2 bend=(mat3(viewMatrix)*vec3(slope.x,0.,slope.y)).xy*vec2(1.,1.35)*.30*min(1.,thick*1.6)*sat(3.4/along);
   vec2 at=clamp(scr+bend,.001,.999);
   float far=(viewDepth(texture(behindZ,at).r)-zP)*slant;
   if(far<0.){at=scr;far=path;}
   // Past the brink there is no bottom.
   far=mix(far,min(far,1.1),flows);thick=mix(thick,min(thick,.8),flows);
   vec3 bed=texture(behind,at).rgb;
   float deep=far*-v.y;
   vec3 floor1=P+v*far;
   #ifdef HALL
   vec3 l=caved(P+vec3(0.,.6,0.));
   float shade=1.;
   vec3 lit=l,fog=dye(vec3(.34,.30,.56))*l,K=vec3(.40,.37,.20);
   bed+=bed*net(floor1.xz*.8)*l*1.3*smoothstep(.03,.4,deep);
   #else
   float shade=shadeAt(P,vec3(0.,1.,0.));
   vec3 lit=mix(vec3(.10,.125,.27),mix(vec3(1.),vec3(1.12,.80,.68),gold),day)*(.52+.48*shade);
   vec3 fog=dye(vec3(.235,.505,.53))*lit,K=vec3(1.02,.33,.36);
   bed+=(bed*.9+.03)*net(floor1.xz+keyLight.xz*deep*.5)*lightColour()*shade*day*1.25*smoothstep(.02,.22,deep)*exp(-deep*.7);
   #endif
   bed*=mix(vec3(1.),vec3(.80,.89,.90),smoothstep(.0,.16,deep));
   vec3 through=exp(-far*K),colour=bed*through+(1.-through)*fog;
   // Up into the branches.
   // Far off the ripples are finer than a pixel. There they only blur.
   float calm=.62*mix(1.,.45,smoothstep(8.,30.,along));
   vec3 r=reflect(v,normalize(vec3(-slope.x*calm,1.,-slope.y*calm)));r.y=abs(r.y)+.015;r=normalize(r);
   vec4 seen=mirrored(P+vec3(0.,.02,0.),r);
   #ifdef HALL
   vec3 above=caved(P+r*vec3(7.,5.,7.)+vec3(0.,1.,0.))*dye(vec3(.62,.50,.58))*.55;
   for(int i=0;i<5;i++)if(spark[i].w>0.){vec3 s=spark[i].xyz-P;float d2=dot(s,s);above+=sparkInk[i]*spark[i].w*7.*pow(sat(dot(r,s)*inversesqrt(d2)),180.)*smoothstep(400.,40.,d2);}
   #else
   vec3 above=min(towers(r,heaven(r)),vec3(2.4));
   #endif
   above=mix(above,seen.rgb,seen.a);
   float F0=.03+.97*pow(1.-sat(dot(-v,n)),5.);
   colour=mix(colour,above,sat(F0*.92+.045)*smoothstep(.0,.05,thick));
   #ifdef HALL
   for(int i=0;i<3;i++){
      vec3 s=P-wellFoot[i].xyz,d=wellWay[i].xyz;float k=dot(s,d),e=length(s-d*k)+.8*a.x;
      colour+=(colour*.6+.05)*lightColour()*wellWay[i].w*smoothstep(wellFoot[i].w,wellFoot[i].w*.6,e)*step(-1.5,k);
   }
   #else
   vec3 h=normalize(sun-v),m=normalize(vec3(-slope.x*2.3,1.,-slope.y*2.3));
   float gap=dot(h.xz-m.xz,h.xz-m.xz);
   colour+=lightColour()*day*shade*(exp(-gap*1500.)*4.2+exp(-gap*130.)*.16)*step(.02,sun.y);
   #endif
   // White lace along the shore, and lines that creep up it and back.
   vec4 froth=texture(randomField,w*.33+slope*.25+drift);
   vec4 crumbs=texture(randomField,w*1.15-slope*.2+drift*2.);
   float rim=1.-smoothstep(.008,.05+.13*froth.r,thick),lace=smoothstep(.60,.76,froth.g*.52+crumbs.r*.30+rim*.27)*rim;
   lace=max(lace,smoothstep(.66,.97,sin(thick*46.-t*1.25+froth.b*9.))*smoothstep(.16,.04,thick)*smoothstep(.42,.62,crumbs.g*.6+froth.r*.4)*.7);
   lace=max(lace,smoothstep(.35,.9,length(rings)*3.)*wades*.5);
   // Where it hurries it is torn into threads.
   vec4 thread=texture(randomField,vec2(q.x*.52,(q.y-t*run*1.3)*.060)+.05*b),shred=texture(randomField,vec2(q.x*1.9,(q.y-t*run*1.5)*.13)+.04*c);
   float brink=sat(F.w),torn=flows*smoothstep(.63,.86,thread.g*.56+.48*shred.r+brink*.21)*(.55+.35*brink);
   float white=sat(max(lace,torn*.9));
   colour=mix(colour,vec3(1.,.952,.925)*lit,white*.86);
   // Petals ride on it, thicker where the air drives them together.
   vec2 ride=mix(P.xz*.43+vec2(t*.011,-t*.007)+slope*.06,vec2(q.x,q.y-t*run*.8)*.43+slope*.05,flows);
   vec4 petal=texture(petals,ride);
   float crowd=smoothstep(.50,.74,texture(randomField,mix(P.xz,vec2(q.x*1.6,(q.y-t*run*.8)*.5),flows)*.05+vec2(.31,.77)+drift*.12).r+.16*smoothstep(.5,.12,thick)),dens=.022+.30*crowd;
   #ifdef HALL
   dens*=.72;
   #endif

   float leaf=smoothstep(dens+.012,dens-.012,petal.g)*smoothstep(.34,.6,petal.a)*smoothstep(.03,.09,thick);
   vec3 pink=mix(vec3(.84,.50,.58),vec3(1.,.82,.81),petal.r);
   colour=mix(colour,dye(pink)*lit*1.12,mix(dens*.55,leaf,smoothstep(34.,15.,along)));
   // The last finger's breadth is only wet ground.
   float left=smoothstep(1.95,1.1,F.w+.5*(shred.r-.5)),wash=smoothstep(.0,.028+.05*crumbs.r,thick)*left;
   vec3 dry=texture(behind,scr).rgb;
   gl_FragColor=vec4(mix(dry*mix(1.,.80,smoothstep(0.,.012,thick)*left),air(colour,P),wash),1.);
}`
const vertex=`attribute vec4 flow;varying vec3 P;varying vec2 q;varying vec4 F;
void main(){P=position;q=uv;F=flow;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}`

export class Sheet{
   readonly at:number[]=[]
   readonly uv:number[]=[]
   readonly flow:number[]=[]
   readonly index:number[]=[]
   get count(){return this.at.length/3}
   // Which way it runs, how fast, and how close to the brink.
   point(p:V,u=0,v=0,wayX=0,wayZ=1,run=0,brink=0){this.at.push(p.x,p.y,p.z);this.uv.push(u,v);this.flow.push(wayX,wayZ,run,brink)}
   join(first:number,cols:number,rows:number,keep:(...k:number[])=>boolean=()=>true){
      for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){const a=first+j*(cols+1)+i,b=a+cols+1;if(keep(a,a+1,b,b+1))this.index.push(a,b,a+1,a+1,b,b+1)}
   }
   geometry(){
      const g=new T.BufferGeometry()
      g.setAttribute('position',new T.Float32BufferAttribute(this.at,3));g.setAttribute('uv',new T.Float32BufferAttribute(this.uv,2));g.setAttribute('flow',new T.Float32BufferAttribute(this.flow,4))
      g.setIndex(this.index);g.computeBoundingSphere()
      return g
   }
}
// The pond, and the brooks as far as the brink. One for each isle and side.
export const openWater=()=>streams.map(o=>{
   const s=new Sheet(),p=new V(),rings=10,seg=48
   if(o.id==='pond'){
   for(let j=0;j<=rings;j++)for(let i=0;i<=seg;i++){
      const a=i/seg*Math.PI*2,f=j/rings*1.2
      s.point(p.set(pond.x+Math.cos(a)*pond.w*f,pond.y,-(pond.n+Math.sin(a)*pond.d*f)))
   }
   s.join(0,seg,rings)
   }
   {
      const n=Math.round(o.bed.length/.4),first=s.count,cols=6,next=new V(),L=o.bed.length
      for(let j=0;j<=n;j++){
         const d=L*j/n,way=o.bed.at(Math.min(L,d+.3),0,next).clone().sub(o.bed.at(Math.max(0,d-.3),0,p)).setY(0).normalize()
         const y=o.bed.at(d,0,p).y+.06
         for(let i=0;i<=cols;i++){
            const u=(i/cols*2-1)*o.half*1.3
            // Out of the pond without a step.
            const level=o.id==='pond'?y+(pond.y-.012-y)*smooth(5.6,3.2,d):y
            next.copy(p).setY(level);next.x+=way.z*u;next.z-=way.x*u
            s.point(next,u,d-L,way.x,way.z,o.id==='pond'?.35+.75*smooth(3,8,d):1.15,smooth(L-1.9,L-.1,d))
         }
      }
      // It bends over the brink and is gone where the fall takes over.
      const end=o.bed.at(L,0,new V()),out=end.clone().sub(o.bed.at(L-.4,0,p)).setY(0).normalize(),over=6
      for(let j=1;j<=over;j++){
         const h=.9*(j/over)**2,far=.25*Math.min(1,j/2)+1.15*Math.sqrt(h/4.9)
         for(let i=0;i<=cols;i++){
            const u=(i/cols*2-1)*o.half*1.3
            next.copy(end).addScaledVector(out,far);next.y+=.06-h;next.x+=out.z*u;next.z-=out.x*u
            s.point(next,u,far+h,out.x,out.z,1.15,1+j/over)
         }
      }
      s.join(first,cols,n+over)
   }
   return s.geometry()
})
interface Body{mesh:T.Mesh<T.BufferGeometry,T.ShaderMaterial>;when:()=>boolean}
export class Mere{
   readonly scene=new T.Scene()
   readonly behind=colourTarget(1,1,true)
   private bodies:Body[]=[]
   private readonly shared:Fields
   private frustum=new T.Frustum()
   private readonly lens=new T.Matrix4()
   /** What the first of them does before it is painted. */
   private look?:()=>void
   constructor(readonly u:Fields,readonly bank:Fields,sky:Fields){
      u.petals??={value:litter()}
      this.shared={...u,...bank,quilt:sky.quilt,banks:sky.banks,behind:{value:this.behind.texture},behindZ:{value:this.behind.depthTexture},lens:{value:this.lens}}
   }
   lay(geometry:T.BufferGeometry,hall:boolean,when:()=>boolean,wake:T.IUniform={value:new T.Vector4(0,0,0,0)}){
      const paint=new T.ShaderMaterial({uniforms:{...this.shared,wake},vertexShader:vertex,defines:hall?{PETAL:1,HOLLOWS:1,INDOORS:1,HALL:1}:{PETAL:1},transparent:true,blending:T.NoBlending,
         fragmentShader:(hall?globals+penumbra+caveLight:skyPaint+penumbra)+water})
      const mesh=new T.Mesh(geometry,paint)
      mesh.name=hall?'Water of the hollows':'Water of the isles';mesh.renderOrder=-1e9
      mesh.onBeforeRender=()=>{this.look?.();this.look=undefined}
      this.scene.add(mesh);this.bodies.push({mesh,when})
      return mesh
   }
   resize(w:number,h:number){this.behind.setSize(w,h)}
   /** The `scene` with these waters in it: they look into the picture of all that is solid, and whatever one can see through,
    * spray and wind and the wings of Pip, hangs before them too and is painted after them. */
   draw(renderer:Painter,scene:T.Scene,camera:T.PerspectiveCamera,raw:T.WebGLRenderTarget){
      this.lens.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse)
      this.frustum.setFromProjectionMatrix(this.lens)
      for(const {mesh,when} of this.bodies)if(when()&&this.frustum.intersectsObject(mesh))scene.add(mesh)
      this.look=()=>{
         renderer.initRenderTarget(this.behind)
         renderer.copyTextureToTexture(raw.texture,this.behind.texture)
         renderer.copyTextureToTexture(raw.depthTexture!,this.behind.depthTexture!)
         renderer.setRenderTarget(raw)
      }
      renderer.setRenderTarget(raw)
      renderer.render(scene,camera)
      this.look=undefined
      for(const {mesh} of this.bodies)if(mesh.parent===scene)this.scene.add(mesh)
   }
}
