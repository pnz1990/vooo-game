import * as T from 'three'
import {Draft} from '../../src/art/mesh'
import {flavours,flossOf,heap} from '../../src/environment/floss'
import {crystalOf,prism,type answer} from '../../src/environment/crystals'
import {V,TAU,mix,noise,rng,smooth} from '../../src/math'
import {material} from '../../src/render/surface'
import type {Fields} from '../../src/render/field'
import {floorOf} from '../render/paints'
import {half,outside} from './land'

// The sky in here. It is painted: evening blue on boards, with stars of brass, and a moon is missing from it. Through the
// hole it has left the day falls in. It hangs on the north wall.
export const height=31.5,hinge=new V(0,30.2,-(half.n+7.5))
export const moon={x:5.4,n:-5.6,r:7.4,in:6.5,ox:3.7,on:2.0}
/** Above nought where the moon has fallen out. */
export const gap=(x:number,n:number)=>Math.min(moon.r-Math.hypot(x-moon.x,n-moon.n),Math.hypot(x-moon.x-moon.ox,n-moon.n-moon.on)-moon.in)
/** A vault: it comes down to the walls, so that nowhere a gap is left between them. */
export const lidAt=(x:number,n:number)=>{const e=outside(x,n);return height+3.6*(1-(x/96)**2)*(1-(n/66)**2)-9*smooth(-17,4,e)-6*smooth(3,12,e)}
/** Some of the stars are not painted. They are holes, and the day looks in: x, n, how wide. */
export const holes:readonly (readonly [x:number,n:number,r:number])[]=[[-45,5,2.0],[-62,-25,1.7],[42,-29,2.1],[59,8,1.9],[53,31,1.6],[-41,33,1.8],[-6,-38,1.7]]
/** Seven stars that belong together, in the order in which one draws them. */
export const plough:readonly (readonly [x:number,n:number])[]=[[-22,9],[-17.4,13],[-12.2,11.8],[-7.4,8.4],[-6.4,3.0],[.4,4.6],[1.2,10.4]]
const paint=/*glsl*/`
   vec2 q_=P0.xz;vec4 g_=texture(randomField,q_*.021),h_=texture(randomField,q_*.17),f_=texture(randomField,q_*vec2(.9,.13));
   vec3 b_=brush(q_*vec2(.10,.16)+.2*(g_.gb-.5))*detail;
   float d1=moonAt.z-length(q_-moonAt.xy),d2=length(q_-moonAt.xy-moonOff.xy)-moonOff.z,open_=min(d1,d2);
   if(open_>0.)discard;
   float pin_=9.;for(int i=0;i<7;i++){vec2 e_=q_-holeAt[i].xy;float g=atan(e_.y,e_.x)*2.5+float(i);pin_=min(pin_,length(e_)-holeAt[i].z*mix(.62,1.12,pow(abs(cos(g)),1.6)));}
   if(pin_<0.)discard;
   open_=max(open_,-pin_);
   float edge_=smoothstep(-1.1,-.12,open_);
   // Dusk at the walls, night in the middle, and a road of milk and rose across it.
   float out_=length(q_/vec2(84.,54.));
   vec3 sky_=mix(vec3(.205,.190,.430),vec3(.560,.350,.560),smoothstep(.35,1.1,out_+.5*(g_.r-.5)));
   float milk_=exp(-pow((q_.y*.8+q_.x*.42+9.*(g_.g-.5)+4.*(h_.r-.5))/9.,2.));
   sky_=mix(sky_,vec3(.70,.55,.80),milk_*(.24+.62*smoothstep(.35,.7,h_.g)));
   sky_*=.84+.34*h_.r+.30*b_.x;
   // The boards it is painted on.
   float board_=abs(fract(q_.y*.31)-.5),seam_=smoothstep(.482,.497,board_);
   sky_*=1.-.45*seam_-.10*(f_.g-.5);
   // Little stars.
   vec2 cell_=floor(q_*.55),in_=fract(q_*.55)-.5;vec4 r_=texture(randomField,(cell_+.5)*.0371);
   vec2 o_=in_-(r_.gb-.5)*.7;float star_=step(.60,r_.r)*smoothstep(.10,.03,length(o_)+.05*abs(sin(atan(o_.y,o_.x)*2.5)));
   base=dye(sky_);base=mix(base,dye(vec3(.95,.76,.42)),max(star_*.9,edge_*(.55+.45*h_.g)));
   add=dye(vec3(1.,.82,.50))*star_*(.30+.35*sin(t*1.3+r_.g*40.))*.9+dye(vec3(1.,.80,.62))*edge_*.55*mix(.35,1.,day)+dye(sky_)*.16;
   n=normalize(n+(h_.gbr-.5)*.24*detail);ao=mix(.55,1.,smoothstep(1.02,.7,out_));rough=.95;rim=.05;
`
/** A star of brass, five points, a hand's breadth thick. */
function brass(d:Draft,at:V,r:number,turn:number,c=new T.Color(0xe8b95c)){
   const k=d.count,q=new V();for(let i=0;i<10;i++){const a=turn+i*TAU/10,s=i%2?r*.46:r;d.point(q.set(at.x+Math.cos(a)*s,at.y,at.z+Math.sin(a)*s),c,i/10,0,.8,0,at.x%1)}
   const m=d.point(q.copy(at).add(new V(0,-r*.32,0)),c,.5,1,1,1,at.x%1);for(let i=0;i<10;i++)d.triangle(m,k+(i+1)%10,k+i)
}
export function lid(u:Fields,to:ReturnType<typeof answer>,floss=flossOf(u)){
   // Everything hangs from the hinge, so that it can be lifted.
   const root=new T.Group(),inner=new T.Group();root.name='The sky';root.position.copy(hinge);inner.position.copy(hinge).negate();root.add(inner)
   const d=new Draft(),nx=94,nz=62,c=new T.Color(1,1,1),w=rng(4021)
   for(let j=0;j<=nz;j++)for(let i=0;i<=nx;i++){const x=mix(-94,94,i/nx),n=mix(-64,57.5,j/nz);d.point(new V(x,lidAt(x,n),-n),c,x,n,1,0,0)}
   d.join(0,nx,nz,true)
   const m=material(u,paint,{moonAt:{value:new T.Vector3(moon.x,-moon.n,moon.r)},moonOff:{value:new T.Vector3(moon.ox,-moon.on,moon.in)},holeAt:{value:holes.map(([x,n,r])=>new T.Vector3(x,-n,r))}},T.DoubleSide)
   m.vertexShader=m.vertexShader.replace('void main(){','varying vec3 P0;\nvoid main(){').replace('C=color;','C=color;P0=position;')
   m.fragmentShader='uniform vec3 moonAt,moonOff,holeAt[7];varying vec3 P0;\n'+m.fragmentShader
   const sky=d.mesh(m,'Painted sky');sky.userData.noShade=sky.userData.noClip=sky.userData.noMirror=true;inner.add(sky)
   // The rim of the hole, as thick as the boards.
   const gold=new Draft(),arc=(cx:number,cn:number,r:number,from:number,to:number)=>{const first=gold.count,many=60;for(let i=0;i<=many;i++){const a=mix(from,to,i/many),x=cx+Math.cos(a)*r,n=cn+Math.sin(a)*r,y=lidAt(x,n);for(const [o,h] of [[0,-.10],[.34,-.34],[.34,.7]] as const)gold.point(new V(cx+Math.cos(a)*(r+o*(r===moon.r?1:-1)),y+h,-(cn+Math.sin(a)*(r+o*(r===moon.r?1:-1)))),new T.Color(0xdca650),i/many,0,1)}gold.join(first,2,many)}
   const l=Math.hypot(moon.ox,moon.on),way=Math.atan2(moon.on,moon.ox),a1=Math.acos((moon.r**2+l*l-moon.in**2)/(2*moon.r*l)),a2=Math.acos((moon.in**2+l*l-moon.r**2)/(2*moon.in*l))
   arc(moon.x,moon.n,moon.r,way+a1,way+TAU-a1);arc(moon.x+moon.ox,moon.n+moon.on,moon.in,way+Math.PI-a2,way+Math.PI+a2)
   const stars=new Draft()
   for(let i=0;i<150;i++){const x=w(-76,76),n=w(-47,47);if(gap(x,n)>-1.6||outside(x,n)>-3||plough.some(([a,b])=>Math.hypot(a-x,b-n)<3))continue;brass(stars,new V(x,lidAt(x,n)-.05,-n),w(.22,.62),w(0,TAU))}
   const metal=material(u,'vec4 g_=texture(randomField,P.xz*.7);base=C*(.66+.5*g_.r);add=C*(.16+.10*sin(t*1.1+A.z*30.));rim=.3;rough=.9;ao=A.x;',{},T.DoubleSide)
   for(const [q,name] of [[gold,'Rim of the moon'],[stars,'Brass stars']] as const){const o=q.mesh(metal,name);o.userData.noShade=o.userData.noClip=o.userData.noMirror=true;inner.add(o)}
   // What has been spun over it since: clouds of floss where it comes down to the walls, and sugar that has dripped from it.
   const rich=['rose','lilac','rose','mint','cream'] as const,wool=rich.map(()=>new Draft()),ice=new Draft()
   const free=(x:number,n:number,far:number)=>gap(x,n)<-far&&holes.every(([a,b,r])=>Math.hypot(x-a,n-b)>r+far)&&plough.every(([a,b])=>Math.hypot(x-a,n-b)>far+2.4)
   const cloud=(x:number,n:number,r:number,i:number,sink:number)=>{
      const k=Math.floor(noise(x*.045+7,n*.045)*4.99),y=lidAt(x,n)+r*sink,balls=[{x,y,z:-n,r}]
      for(let q=0;q<5;q++){const a=w(0,TAU),o=r*w(.65,1.15);balls.push({x:x+Math.cos(a)*o,y:y+w(-.45,.15)*r,z:-n+Math.sin(a)*o,r:r*w(.36,.66)})}
      heap(wool[k],balls,flavours[rich[k]],{seed:i,rough:.9,from:9})
   }
   // All along the walls it has settled like snow in a gutter.
   {const X=half.x-1,N=half.n-1,round=4*(X+N);for(let s=0,i=0;s<round;s+=w(3.2,5.0),i++){const q=s%(2*(X+N)),o=s<2*(X+N)?1:-1,x=q<2*X?o*(q-X):o*X,n=q<2*X?o*N:o*(N-(q-2*X)),r=w(1.6,4.8),k=1-w(0,.10);if(noise(x*.055+31,n*.055+4)<.47||Math.abs(x-4)<9&&n>38||!free(x*k,n*k,r*.6))continue;cloud(x*k,n*k,r,i,-.12)}}
   for(let i=0;i<260;i++){const x=w(-74,74),n=w(-45,45),r=w(1.2,2.9);if(noise(x*.06+90,n*.06)<.63||!free(x,n,r+1.4)||Math.abs(x-4)<9&&n>34)continue;cloud(x,n,r,400+i,.30)}
   for(let i=0;i<230;i++){
      const x=w(-76,76),n=w(-46,46),near=noise(x*.07+40,n*.07+2);if(near<.52||!free(x,n,1.6))continue
      const y=lidAt(x,n),l=w(1.2,3.4)*(1+2.2*smooth(.55,.75,near))*mix(1,.5,smooth(-20,-3,outside(x,n))),r=l*w(.085,.12),hue=(['rose','lilac','mint','honey','sky'] as const)[Math.floor(noise(x*.045+5,n*.045+60)*4.99)]
      prism(ice,w,new V(x,y+.3,-n),new V(w(-.05,.05),-1,w(-.05,.05)).normalize(),l,r,hue)
      if(w()<.6)prism(ice,w,new V(x+w(-1,1)*r*3,y+.3,-n+w(-1,1)*r*3),new V(w(-.1,.1),-1,w(-.1,.1)).normalize(),l*w(.4,.7),r*.7,hue)
   }
   // Teeth of rock have grown through the boards from above.
   const teeth=new Draft(),bare=new T.Color(1,1,1)
   for(let i=0;i<150;i++){
      const x=w(-77,77),n=w(-47,47),e=outside(x,n),near=noise(x*.052+11,n*.052+77);if(near<mix(.40,.60,smooth(-6,-22,e))||!free(x,n,3.4)||Math.abs(x-4)<8&&n>34)continue
      const l=w(3.5,9)*mix(1.15,.8,smooth(-6,-22,e)),r=l*w(.17,.25),first=teeth.count,rows=12,sides=18,s0=w(0,60),bx=w(-.5,.5),bn=w(-.5,.5),top=lidAt(x,n)+1.2
      for(let j=0;j<=rows;j++)for(let k=0;k<=sides;k++){const f=j/rows,a=k%sides/sides*TAU,ca=Math.cos(a),sa=Math.sin(a),R=r*(1.5*Math.pow(1-f,2.2)+.62*(1-f)+.03)*(1+.7*(noise(ca*1.5+s0,sa*1.5+f*2)-.5));teeth.point(new V(x+ca*R+bx*f*f,top-l*f,-n+sa*R+bn*f*f),bare,9,.35,1,0,.5)}
      teeth.join(first,sides,rows)
   }
   {const o=teeth.mesh(floorOf(u),'Teeth of rock');o.userData.noShade=o.userData.noClip=true;inner.add(o)}
   wool.forEach((q,i)=>{if(q.count){const o=q.mesh(floss,'Floss under the sky '+i);o.userData.noShade=o.userData.noClip=true;inner.add(o)}})
   {const o=ice.mesh(crystalOf(u,to),'Icicles of sugar');o.userData.noShade=o.userData.noClip=true;inner.add(o)}
   return root
}
