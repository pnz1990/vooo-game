import {Color} from 'three'
import {Draft} from '../art/mesh'
import {V,TAU,rng} from '../math'
import {type Fields} from '../render/field'
import {material} from '../render/surface'
import type {Slick} from '../gameplay/slick'

const paint=/*glsl*/`
   vec2 q=P.xz;q+=.55*vec2(sin(q.y*1.3+.7),sin(q.x*1.1+2.1));q+=.28*vec2(sin(q.y*2.7+q.x),sin(q.x*2.3-q.y));
   float in_=smoothstep(.0,.30,patchUV.x),w_=patchUV.x*1.25+.16*sin(q.x*1.2+q.y*.6)+.12*sin(q.y*1.7-q.x*.5);
   // A skin of oil: slow rings of violet, teal and gold over something dark, and the sky lying in it.
   vec3 skin=.5+.5*cos(6.2832*(w_*1.5+vec3(.02,.36,.70)));
   vec3 deep=C*mix(vec3(.74,.66,.62),vec3(.40,.33,.42),in_);
   base=mix(deep,deep*.7+skin*vec3(.34,.30,.36),.50*in_*smoothstep(-.7,.8,sin(q.x*.7+q.y*.9)));
   vec3 eye=normalize(cameraPosition-P);
   float low=1.-abs(eye.y);
   base=mix(base,vec3(.70,.78,.86)*(.35+.65*day),(.06+.40*low*low)*in_*smoothstep(-.25,.95,sin(q.x*1.05-q.y*1.5+1.)));
   rim=.16;ao=1.;`
/** What lies on the floor and wants to be seen from afar: a thick shape with a round rim and slow bands in it. */
export function puddles(u:Fields,list:readonly Slick[],ink=0x9a6a24,seed=5){
   const d=new Draft(),r=rng(seed),tone=new Color(ink),sides=72
   // A few drops that did not get as far as the rest.
   const drops=list.flatMap(o=>Array.from({length:4},(_,i)=>{const g=(i+r(.1,.9))/4*TAU,k=o.r*r(1.16,1.42),q=o.r*r(.07,.16),c=Math.cos(o.turn??0),s=Math.sin(o.turn??0),a=Math.cos(g)*k*(o.long??1),b=Math.sin(g)*k;return {x:o.x+a*c-b*s,n:o.n+a*s+b*c,y:o.y-.012,r:q,long:r(1,1.5),turn:g}}))
   for(const o of [...list,...drops]){
      const {turn=0,long=1}=o,p=[r(0,TAU),r(0,TAU),r(0,TAU)],wide=(g:number)=>.92+.10*Math.sin(2*g+p[0])+.10*Math.sin(3*g+p[1])+.055*Math.sin(5*g+p[2])+.03*Math.sin(8*g+p[0]+p[1]),c=Math.cos(turn),s=Math.sin(turn)
      const first=d.count,rows=[[1.0,-.01,0],[.985,.022,.03],[.95,.034,.09],[.86,.036,.2],[.5,.034,.6],[.001,.034,1]]
      for(const [f,y,t] of rows)for(let i=0;i<=sides;i++){
         const g=i/sides*TAU,w=wide(g)*f*o.r,a=Math.cos(g)*w*long,b=Math.sin(g)*w
         d.point(new V(o.x+a*c-b*s,o.y+y,-(o.n+a*s+b*c)),tone,t,g,1)
      }
      for(let j=0;j<rows.length-1;j++)for(let i=0;i<sides;i++){const q=first+j*(sides+1)+i;d.quad(q,q+1,q+sides+2,q+sides+1)}
   }
   const m=d.mesh(material(u,paint),'Slippery');m.userData.noShade=true
   return m
}
