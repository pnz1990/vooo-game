import * as T from 'three'
import {V,TAU,mix,rng,smooth} from '../../src/math'
import {Draft} from '../../src/art/mesh'
import {loft,oval} from '../../src/art/loft'
import {blade} from '../../src/art/petals'
import {ring,sweep} from '../../src/art/sweep'
import {piping} from '../../src/cast/form'
import {celPaint} from '../../src/cast/paint'
import {globals,type Fields} from '../../src/render/field'
import {lit} from '../../src/render/glow'
import {sheer} from '../../src/render/shy'

// How bright it is at a point of the hollows, for whatever is not painted
// with the paints of the chapter: water, dew, light itself.
export const caveLight=/*glsl*/`
   vec3 caved(vec3 p){
      vec3 cell=(p-glowMin)/glowSpan;
      vec3 a=texture(glowVolume,cell).rgb,b=texture(dawnVolume,cell).rgb;
      vec3 l=vec3(.20,.155,.33)+a*a*5.+b*b*5.*woken+vec3(.42,.27,.24)*woken;
      for(int i=0;i<5;i++)if(spark[i].w>0.){vec3 q=spark[i].xyz-p;l+=sparkInk[i]*spark[i].w*.6/(.7+dot(q,q));}
      // Eyes get used to a bright spot here as well.
      float glare=dot(l,vec3(.3333));
      return glare>.8?l*(.8+(glare-.8)*.24)/glare:l;
   }`
// Water that holds its own shape. The room stands on its head inside.
const water=globals+caveLight+/*glsl*/`
   varying vec3 P,N;
   uniform float lustre;
   uniform vec3 inward,outward;
   void main(){
   ${sheer}
      vec3 n=normalize(N),v=normalize(cameraPosition-P);
      float f=sat(dot(n,v)),edge=1.-f;
      vec3 r=refract(-v,n,.72),m=reflect(-v,n);
      vec4 slow=texture(randomField,r.xy*.35+vec2(r.z*.2,t*.004));
      vec3 here=caved(P+n*.6);
      // The far side of the room, upside down: posts, and lamps between them.
      float turned=atan(r.x,r.z);
      vec4 posts=texture(randomField,vec2(turned*.42,r.y*.11+.3)),lamps=texture(randomField,vec2(turned*.9,r.y*.8));
      vec3 room=(caved(P+r*7.5)*1.3+here*.7+.12)*mix(vec3(.20,.47,.55),vec3(.66,.98,.90),smoothstep(-.75,.75,-r.y+.35*(slow.r-.5)));
      room*=1.-.34*smoothstep(.50,.60,posts.g)*smoothstep(-.75,-.2,-r.y);
      room+=vec3(1.,.72,.46)*smoothstep(.70,.80,lamps.r)*.22;
      // A dark line runs just inside the bright one, as in every drop.
      vec3 c=room*mix(1.,.55,smoothstep(.40,.70,edge)*smoothstep(.95,.78,edge));
      c+=vec3(.50,.86,.88)*smoothstep(.70,.97,edge)*(.5+.45*lustre);
      vec3 cream=lightColour()*vec3(1.,.95,.84);
      // Where light comes in, and where it gathers on the other side.
      float in1=smoothstep(.90,.975,dot(m,inward)),in2=smoothstep(.985,.993,dot(m,normalize(inward+vec3(.35,-.12,.2))));
      c+=vec3(1.05,1.03,.98)*(in1*.9+in2*.8);
      float pool=smoothstep(.10,.98,dot(n,-inward)),beam=smoothstep(.55,.99,dot(n,outward));
      c+=(here+.25)*vec3(.40,.72,.70)*pool*.55;
      c+=cream*lustre*(.40*pool*pool+.85*beam*beam+.05+.14*smoothstep(.2,1.,f)*slow.g);
      // Full of light it still has to look like water.
      float full=dot(c,vec3(.3333));
      c*=full>.72?(.72+(full-.72)*.3)/full:1.;
      gl_FragColor=vec4(air(dye(c),P),0.);
   }`
export interface Drop{root:T.Group;collar:T.Object3D;body:T.Mesh;glow:{value:number};inward:{value:V};outward:{value:V}}
export const size=.7
export function dewdrop(u:Fields,foot:number,seed:number):Drop{
   const root=new T.Group(),green=new Draft(),stem=new Draft(),mark=new Draft(),r=rng(seed),glow={value:0},inward={value:new V(0,1,0)},outward={value:new V(0,0,1)}
   // A stump of old root that somebody planted a leaf cup on.
   sweep(stem,[ring(new V(0,-foot-.3,0),.52),ring(new V(.03,-foot+.2,.02),.34),ring(new V(-.02,-1.02,-.01),.25),ring(new V(0,-.72,0),.34),ring(new V(0,-.56,0),.4)],new T.Color(0x9a7355),{sides:14,divisions:20,cavity:.6,bend:.5,ribs:(a,v)=>1+.11*Math.sin(4*a+v*6)+.05*Math.sin(9*a-v*8)})
   const dark=new T.Color(0x2f5548),light=new T.Color(0x9cc08c)
   for(const [n,long,rise,k] of [[7,1.02,.32,0],[6,.8,.62,.4]] as const)for(let i=0;i<n;i++){
      const a=k+i*TAU/n+r(-.1,.1),d=new V(Math.sin(a),0,Math.cos(a)),l=long*r(.9,1.12)
      blade(green,new V(d.x*.1,-.72,d.z*.1),new V(d.x*l,-.72+rise*l,d.z*l),new V(d.x*.16,-.15,d.z*.16),new V(d.z,0,-d.x).multiplyScalar(.27*l),dark,light,{rows:7,cols:4,taper:.62,crease:-.14,curl:.12})
   }
   // The collar turns with the light, and a long petal says which way.
   const collar=new T.Group(),c=new Draft()
   piping(c,Array.from({length:33},(_,i)=>new V(Math.sin(i*TAU/32)*.62,-.44,Math.cos(i*TAU/32)*.62)),.045,0xd9a24b,7,1)
   for(let i=0;i<5;i++){
      const a=i*TAU/5,d=new V(Math.sin(a),0,Math.cos(a)),point=i===0,l=point?1.34:.86
      blade(point?mark:c,d.clone().multiplyScalar(.5).setY(-.46),d.clone().multiplyScalar(l).setY(point?-.2:-.36),new V(0,.05,0),new V(d.z,0,-d.x).multiplyScalar(point?.2:.15),new T.Color(point?0xffb27a:0xc45a72),new T.Color(point?0xfff0c4:0xf2b3b4),{rows:6,cols:4,taper:.66,crease:-.2,curl:.1})
   }
   oval(mark,new V(0,-.36,.62),.06,.05,.06,0xfff0c4,{segments:10,steps:5})
   collar.add(c.mesh(celPaint(u,sheer+'rim=.22;wrap=.16;'),'Collar'),mark.mesh(lit(u,glow,sheer+'add=C*(.14+.62*heat);rim=.2;wrap=.2;'),'Pointer'))
   const b=new Draft()
   loft(b,Array.from({length:19},(_,i)=>{const a=i/18*Math.PI,y=-Math.cos(a),w=Math.sin(a)*(1-.1*smooth(.1,1,y));return [size*(y+.05*smooth(.45,1,y)),size*w,size*w] as [number,number,number]}),0xffffff,{segments:34,steps:1})
   const body=b.mesh(new T.ShaderMaterial({uniforms:{...u,lustre:glow,inward,outward},vertexShader:'varying vec3 P,N;void main(){vec4 p=modelMatrix*vec4(position,1.);P=p.xyz;N=normalize(mat3(modelMatrix)*normal);gl_Position=projectionMatrix*viewMatrix*p;}',fragmentShader:water}),'Dew')
   root.add(stem.mesh(celPaint(u,sheer+'vec3 g=brush(patchUV*vec2(.8,3.));base*=.82+.4*g.r;rim=.18;'),'Dew stand'),green.mesh(celPaint(u,sheer+'rim=.24;wrap=.18;'),'Dew cup'),collar,body)
   for(const m of [body])m.userData.noShade=true
   root.traverse(o=>{o.userData.noClip=true})
   return {root,collar,body,glow,inward,outward}
}

// Light under way from one place to the next, and the bright spot it makes.
export function ray(u:Fields){
   const from={value:new V()},to={value:new V()},power={value:0},b=new Draft(),c=new T.Color(),seg=18
   for(let j=0;j<=14;j++)for(let i=0;i<=seg;i++){const a=i/seg*TAU;b.point(new V(Math.cos(a),Math.sin(a),j/14),c,i/seg,j/14)}
   b.join(0,seg,14)
   const uniforms={...u,from,to,power},blend={transparent:true,depthWrite:false,blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneFactor} as const
   const shaft=b.mesh(new T.ShaderMaterial({uniforms,...blend,side:T.DoubleSide,vertexShader:/*glsl*/`
      uniform vec3 from,to;varying vec3 P,S;varying vec2 q;varying float L;
      void main(){
         vec3 d=to-from;L=length(d);d/=L;
         vec3 x=normalize(cross(d,abs(d.y)>.9?vec3(1.,0.,0.):vec3(0.,1.,0.))),y=cross(x,d);
         S=x*position.x+y*position.y;q=uv;
         P=from+d*(position.z*L+.4*(1.-position.z))+S*mix(.17,.27,position.z);
         gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);
      }`,fragmentShader:globals+/*glsl*/`
      uniform float power;varying vec3 P,S;varying vec2 q;varying float L;
      void main(){
         vec3 v=normalize(cameraPosition-P);
         float thick=abs(dot(normalize(S),v));
         vec4 a=texture(randomField,vec2(q.x*.8,q.y*L*.03-t*.05)),b=texture(randomField,vec2(q.x*2.1,q.y*L*.11-t*.16));
         float ray=.62+.6*smoothstep(.35,.7,a.g)+.9*smoothstep(.70,.86,b.r);
         float near=smoothstep(.3,1.8,distance(cameraPosition,P));
         gl_FragColor=vec4(lightColour()*vec3(1.,.94,.80)*pow(thick,1.5)*ray*near*power*.34*smoothstep(1.,.97,q.y),1.);
      }`}),'Ray of light')
   const s=new T.PlaneGeometry(2,2),spot=new T.Mesh(s,new T.ShaderMaterial({uniforms,...blend,depthTest:true,vertexShader:/*glsl*/`
      uniform vec3 to;varying vec2 q;
      void main(){q=position.xy;vec4 e=viewMatrix*vec4(to,1.);e.xy+=position.xy*1.25;e.z+=.5;gl_Position=projectionMatrix*e;}`,fragmentShader:globals+/*glsl*/`
      uniform float power;varying vec2 q;
      void main(){
         float r=length(q),a=atan(q.y,q.x),star=.5+.5*sin(a*7.+t*.6)*sin(a*4.-t*.43);
         float f=.5*pow(max(0.,1.-r),2.6)+1.1*smoothstep(.20,.05,r)+.35*star*pow(max(0.,1.-r),3.);
         gl_FragColor=vec4(lightColour()*vec3(1.,.93,.78)*f*power*.62,1.);
      }`}))
   spot.name='Pool of light'
   const root=new T.Group()
   for(const m of [shaft,spot]){m.frustumCulled=false;m.renderOrder=34;m.userData.noShade=m.userData.noClip=true;root.add(m)}
   return {root,from,to,power}
}

// Where a knock would send the light next: dots that drift there, and a ring
// of dashes round the place. Then nobody has to guess what a dewdrop does.
export function omen(u:Fields){
   const from={value:new V()},to={value:new V()},power={value:0},count=34,g=new T.InstancedBufferGeometry(),plane=new T.PlaneGeometry(2,2)
   g.index=plane.index;g.setAttribute('position',plane.getAttribute('position'))
   g.setAttribute('turn',new T.InstancedBufferAttribute(Float32Array.from({length:count},(_,i)=>i),1));g.instanceCount=count
   const mesh=new T.Mesh(g,new T.ShaderMaterial({uniforms:{...u,from,to,power},transparent:true,depthWrite:false,vertexShader:/*glsl*/`
      attribute float turn;uniform vec3 from,to;uniform float t;varying vec2 q;varying float ring,shown;
      void main(){
         vec3 d=to-from;float L=length(d);d/=L;
         ring=step(${count-1}.-.5,turn);q=position.xy;
         float gap=max(.62,L/${count-2}.),s=(turn+fract(t*.55))*gap;
         vec3 at=mix(from+d*s,to-d*.25,ring);
         shown=mix(smoothstep(0.,1.1,s)*smoothstep(L,L-1.3,s),1.,ring);
         vec4 e=viewMatrix*vec4(at,1.);
         // Far away they do not shrink to nothing.
         float size=mix(.062+.0021*max(0.,-e.z-6.),.62+.05*sin(t*3.1),ring);
         e.xy+=position.xy*size;e.z+=.3*ring;
         // Nor do they get in the way of whoever looks past them.
         shown*=smoothstep(1.4,3.6,-e.z);
         gl_Position=projectionMatrix*e;
      }`,fragmentShader:globals+/*glsl*/`
      uniform float power;varying vec2 q;varying float ring,shown;
      void main(){
         float r=length(q),a=atan(q.y,q.x)+t*.5;
         float bead=smoothstep(1.,.62,r),dash=smoothstep(.11,.07,abs(r-.84))*smoothstep(-.25,.05,sin(a*8.));
         float k=mix(bead,dash,ring)*shown*power;
         if(k<.01)discard;
         gl_FragColor=vec4(mix(vec3(.95,.62,.24),vec3(1.5,1.32,.94),smoothstep(.95,.45,mix(r,0.,ring))),k*.92);
      }`}))
   mesh.name='Where the light goes next';mesh.frustumCulled=false;mesh.renderOrder=35;mesh.visible=false
   mesh.userData.noShade=mesh.userData.noClip=true
   return {mesh,from,to,power}
}

// The fern. Its mesh lies flat along z: across, up, and how far along the
// way. The paint bends it, and what is not yet unrolled is a crozier.
export function fernBridge(u:Fields,a:V,b:V,arch:number){
   const open={value:0},f=new Draft(),r=rng(88),L=a.distanceTo(b),dark=new T.Color(0x2c5140),light=new T.Color(0x8fbf7f),tip=new T.Color(0xd3dc9c)
   sweep(f,Array.from({length:24},(_,i)=>{const q=i/23;return ring(new V(0,.0+.01*Math.sin(q*9),q*L*1.02-.1),mix(.11,.05,q),mix(.12,.05,q))}),new T.Color(0xa9b56c),{sides:9,divisions:80,cavity:.6})
   const n=Math.round(L/.27),young=new T.Color(0xb9d27a)
   for(let i=0;i<n;i++){
      const q=(i+.5)/n,s=q*L,w=mix(1.26,1.04,q)*smooth(-.05,.06,q)*mix(1,.55,smooth(.93,1,q))
      for(const e of [-1,1]){
         // Every leaflet is a small feather of its own: a blade, and lobes
         // along either side of it that leave a little air in between.
         const tilt=r(-.03,.05),sweepOut=.40*w+r(-.05,.05),k=f.count,hue=light.clone().lerp(young,r(0,.55)).lerp(tip,.5*q)
         blade(f,new V(e*.04,.0,s),new V(e*w,-.10+tilt,s+sweepOut),new V(0,.085,0),new V(0,.012*e,.098),dark,hue,{rows:7,cols:2,taper:.36,crease:-.09,curl:-.05})
         for(let m=1;m<7;m++){
            const g=m/7.4,x=e*mix(.04,w,g),y=(-.10+tilt)*g+.085*4*g*(1-g),z=s+sweepOut*g,l=.15*Math.sin(Math.PI*(.22+.7*g))
            for(const t of [-1,1])blade(f,new V(x,y,z),new V(x+e*l*.55,y-.035,z+t*l*1.02),new V(0,.012,0),new V(l*.30,0,0),dark.clone().lerp(hue,.45),hue,{rows:2,cols:1,taper:.5})
         }
         for(let m=k;m<f.count;m++)f.mask[3*m]=mix(.55,1,Math.min(1,Math.abs(f.p[3*m])/.55))
      }
   }
   // Fiddleheads that stay curled along its edges.
   const uniforms={open,from:{value:a.clone()},to:{value:b.clone()}}
   const paint=celPaint(u,'rim=.26;wrap=.2;spice=.3;add=base*(.05+.10*woken);',uniforms,/*glsl*/`
      {
         vec3 d=to-from;float L=length(d.xz),s=position.z*L/${L.toFixed(3)},U=open*(L+.2),turn=.17;
         vec3 way=normalize(vec3(d.x,0.,d.z)),side=vec3(way.z,0.,-way.x);
         float q=min(s,U),k=q/L;
         vec3 T=normalize(vec3(way.x,d.y/L+${(arch*Math.PI).toFixed(3)}/L*cos(3.14159*min(1.,k)),way.z)),up=normalize(cross(side,T));up*=sign(up.y);
         vec3 base=from+way*q+vec3(0.,d.y*k+${arch.toFixed(3)}*sin(3.14159*min(1.,k)),0.);
         float narrow=1.,l=s-U;
         if(l>0.){
            float R=sqrt(max(0.,L+.2-U)*turn/3.1416)+.05,r=sqrt(max(R*R-l*turn/3.1416,.0009)),a=6.2832*(R-r)/turn;
            base+=up*R+(T*sin(a)-up*cos(a))*r;
            vec3 u2=up*cos(a)-T*sin(a);T=T*cos(a)+up*sin(a);up=u2;
            narrow=mix(1.,.30,smoothstep(0.,.9,l));
         }
         narrow*=mix(.62,1.,smoothstep(0.,2.2,U-s+.6));
         float sway=.02*sin(t*1.3+s*.9);
         P=base+side*position.x*narrow+up*(position.y+sway);
         N=normalize(side*normal.x+up*normal.y+T*normal.z);
      }`)
   paint.vertexShader='uniform float open;uniform vec3 from,to;\n'+paint.vertexShader
   paint.fragmentShader='uniform float open;\n'+paint.fragmentShader
   const m=f.mesh(paint,'Fern bridge')
   m.frustumCulled=false;m.userData.noShade=m.userData.noClip=true
   return {mesh:m,open}
}
