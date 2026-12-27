import * as T from 'three'
import {rng,V} from '../math'
import {Draft} from '../art/mesh'
import {globals,type Fields} from './field'

// Several rising lobes overlap at each height. Each one has a shaded body,
// a scalloped edge, a lit foot and a thin, cooler silhouette at the top.
// All displacements live in the vertex program. Hide the foot behind a rim. `foot` is where it rises, `size` how big: 1 is
// a column sixty metres high. From nearer than about twenty metres it is gone, so nobody ever stands in it.
export function plume(u:Fields,foot:readonly [x:number,y:number,z:number],size=1){
   const to=(v:number)=>v.toFixed(3)
   const root=new T.Group(),r=rng(3021),c=new T.Color(),p=new V()
   for(const sparks of [false,true]){
      const b=new Draft(),count=sparks?252:46
      for(let i=0;i<count;i++){
         const k=b.count
         p.set(r(-1,1),r(),r(-1,1))
         const s=r(.56,1.1),v=r(.66,1.24),a=r()
         for(const [x,y] of [[-1,-1],[1,-1],[1,1],[-1,1]])b.point(p,c,x,y,s,v,a)
         b.quad(k,k+1,k+2,k+3)
      }
      const mat=new T.ShaderMaterial({uniforms:u,transparent:true,depthWrite:false,
      blending:sparks?T.AdditiveBlending:T.NormalBlending,defines:sparks?{SPARKS:1}:{},
      vertexShader:`
      uniform float t,wind;
      attribute vec3 mask;
      varying vec2 q;varying vec3 seed;varying float rise,fade;
      void main(){
         q=uv;
         seed=mask;
         vec3 foot=vec3(${foot.map(to).join(',')});
         #ifdef SPARKS
         float life=fract(t*.34*mask.y+position.y);
         float large=smoothstep(.11,.9,mask.z);
         vec3 dx=vec3(position.x*7.,0.,position.z*6.);
         vec3 v=vec3(position.x*6.,(5.+19.*large)*(1.-2.*life),position.z*5.);
         vec3 p=foot+dx*(life+.12)+vec3(0.,(23.+50.*large)*life*(1.-life),0.);
         p=foot+(p-foot)*${to(size)};
         vec4 eye=viewMatrix*vec4(p,1.);
         vec2 along=normalize((mat3(viewMatrix)*v).xy+vec2(.001));
         eye.xy+=along*q.y*(.19+.035*length(v))*mask.x+vec2(along.y,-along.x)*q.x*.18*mask.x;
         rise=large;
         fade=1.-smoothstep(.66,1.,life);
         #else
         float life=fract(.024*t*mask.y+position.y);
         rise=life;
         float r=(6.9+life*20.)*mask.x;
         vec3 p=foot+vec3(position.x*r*.93+life*58.*(.28+wind)+life*life*14.,life*62.,position.z*r*.72-life*13.);
         p.x+=sin(life*12.+mask.z*5.)*.79;
         p=foot+(p-foot)*${to(size)};
         vec4 eye=viewMatrix*vec4(p,1.);
         eye.xy+=q*vec2(1.32,1.)*r*${to(size)};
         fade=smoothstep(0.,.087,life)*(1.-smoothstep(.44,1.,life));
         #endif
         fade*=smoothstep(23.,57.,distance(cameraPosition,foot));
         gl_Position=projectionMatrix*eye;
      }`,fragmentShader:globals+`
      varying vec2 q;varying vec3 seed;varying float rise,fade;
      void main(){
         #ifdef SPARKS
         float dotSize=dot(q,q);
         gl_FragColor=vec4(mix(vec3(3.7,.87,.019),vec3(1.75,.18,.004),rise),fade*(1.-smoothstep(.06,.69,dotSize)));
         #else
         vec2 s=q*.14+seed.yz;
         vec4 furrow=texture(randomField,s*.87+vec2(0.,-t*.002));
         vec4 lump=texture(randomField,s*2.2+furrow.gb*.046);
         vec4 streak=texture(randomField,s*6.5+lump.bg*.062);
         vec2 edge=q+vec2(.26,.31)*(furrow.gb-.5)+.096*(lump.gb-.5);
         float d=dot(edge,edge)*1.55+.21*(lump.g-.5)+.084*(streak.r-.5);
         float a=(1.-smoothstep(.83,1.03,d))*fade;
         float lobe=smoothstep(.22,.34,lump.g*.49+furrow.r*.38+streak.b*.16-.2);
         float rim=smoothstep(.67,.98,d);
         float back=sat(.26-.48*q.x+.29*q.y+.31*rim+.23*furrow.g);
         vec3 ash=mix(vec3(.26,.174,.255),vec3(.56,.339,.365),sat(.27*back+.3*furrow.r+.19*lobe+.32*rise));
         ash=mix(ash,vec3(.973,.484,.295),back*rim*(.4+.33*furrow.g));
         float low=rise+.053*q.y;
         vec3 burn=mix(vec3(.64,.059,.019),vec3(1.8,.39,.017),sat(.9-lobe+.43*rim));
         vec3 light=dye(ash)*mix(.33,1.,day)+burn*exp(-max(0.,low)*11.)*(.85+.48*streak.g);
         gl_FragColor=vec4(light,.841*a);
         #endif
      }`})
      const m=b.mesh(mat,sparks?'Cinders from the lip':'Orchard smoke')
      m.frustumCulled=false
      m.userData.noShade=m.userData.noClip=true
      m.renderOrder=sparks?24:20
      root.add(m)
   }
   return root
}
