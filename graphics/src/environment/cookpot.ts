import * as T from 'three'
import {loft,oval} from '../art/loft'
import {Draft} from '../art/mesh'
import {ring,sweep} from '../art/sweep'
import {celPaint} from '../cast/paint'
import {V,TAU,mix,noise,rng,smooth} from '../math'
import type {Fields} from '../render/field'
import {steam} from '../render/steam'
import {ember,embers} from '../render/torch'

// A pot of soup over a small fire. It hangs from three poles that stand so wide
// that they pass it by, on a chain, and it simmers.
export interface Cookpot{
   at:V
   /** Where one of the three poles stands, as an angle from east to south. The other two follow by thirds. */
   turn?:number
   soup?:number
   /** How far out the poles stand, and how high they meet. */
   reach?:number;high?:number
}
const rim=.965,level=.885,wide=.475
/** Goes into the paint of the iron: the fire shines on the belly of the pot. */
export const fireShine='add+=A.y*mix(vec3(.62,.20,.045),vec3(.30,.11,.03),day)*(.86+.14*sin(t*7.3+P.x*5.)*sin(t*4.1+P.z*4.));'
/** Wood and iron go into the drafts of whoever builds the place; what glows, moves and rises comes back. */
export function cookpot(u:Fields,{at,turn=0,soup=0x8a3f8f,reach=1.26,high=2.16}:Cookpot,wood:Draft,iron:Draft){
   const o=(x:number,y:number,z:number)=>new V(x,y,z).add(at),bark=new T.Color(0x7a573d),black=new T.Color(0x3c3a48),rope=new T.Color(0xc9a468),r=rng(83)
   loft(iron,[[.27,.03,.03],[.285,.22,.22],[.36,.41,.41],[.50,.545,.545],[.64,.575,.575],[.78,.545,.545],[.87,.50,.50],[.915,.515,.515],[.945,.57,.57],[.975,.582,.582],[.995,.565,.565],[.985,.525,.525],[.93,.49,.49],[.80,.485,.485]],0x4c4a5c,
      {origin:at,segments:36,steps:3,pigment:(c,_a,y)=>{c.multiplyScalar(mix(.55,1,smooth(.28,.72,y)))},mask:(_a,y,v)=>[v>.93?mix(1,.45,(v-.93)/.07):1,v<.8?smooth(.66,.33,y):0,0]})
   // Where the poles meet they are tied together, and each goes on a little over the knot.
   const knot=high*.915
   for(let i=0;i<3;i++){
      const a=turn+i*TAU/3,x=Math.cos(a),z=Math.sin(a),lean=(y:number)=>reach*(1-y/knot),w=(y:number)=>.052-.011*y/high
      sweep(wood,[-.12,.45,1.1,1.6,knot,high+.05*i].map((y,k)=>ring(o(x*lean(y)+(k&&k<4?.022*(noise(k*3+i*7,1)-.5):0)-z*.045,y,z*lean(y)+(k&&k<4?.022*(noise(k*3+i*7,5)-.5):0)+x*.045),w(y))),bark,{sides:9,divisions:14})
   }
   sweep(wood,Array.from({length:61},(_,i)=>{const a=i/60*TAU*4.5,k=.108+.012*Math.sin(a*1.5+1);return ring(o(Math.cos(a)*k,knot-.052+.104*i/60,Math.sin(a)*k),.0135)}),rope,{sides:6,divisions:120})
   // The chain, link by link, and the bow it carries.
   const crown=rim+.50,top=knot-.03,links=Math.round((top-crown)/.062)
   for(let i=0;i<links;i++){
      const y=mix(crown+.012,top,(i+.5)/links),flat=i%2===0
      sweep(iron,Array.from({length:17},(_,k)=>{const a=k/16*TAU,s=Math.cos(a)*.017,c=Math.sin(a)*.040;return ring(o(flat?s:0,y+c,flat?0:s),.0075)}),black,{sides:6,divisions:20})
   }
   const e=turn+Math.PI/6,bx=Math.cos(e),bz=Math.sin(e)
   sweep(iron,Array.from({length:21},(_,i)=>{const a=i/20*Math.PI;return ring(o(bx*Math.cos(a)*.612,rim-.055+.555*Math.sin(a),bz*Math.cos(a)*.612),.0165)}),black,{sides:8,divisions:40})
   for(const s of [-1,1])oval(iron,o(bx*s*.594,rim-.055,bz*s*.594),.044,.050,.044,0x3c3a48,{segments:14,steps:8})
   // Wood under it, burnt at the inner ends, and stones around.
   for(let i=0;i<7;i++){const a=i*.9+turn,f=o(Math.cos(a)*.46,.045,Math.sin(a)*.46);sweep(wood,[ring(f,.058),ring(o(Math.cos(a+.1)*.24,.10,Math.sin(a+.1)*.24),.05),ring(o(Math.cos(a)*.05,.17,Math.sin(a)*.05),.034)],new T.Color(i%3?0x6b4a35:0x4a3630),{sides:9,divisions:5})}
   for(let i=0;i<13;i++){
      const a=(i+r(-.16,.16))/13*TAU,s=r(.85,1.18),seed=i*3.7
      oval(iron,o(Math.cos(a)*.80,.045,Math.sin(a)*.80),.150*s,.110*s,.130*s,new T.Color(0x8a8096).multiplyScalar(r(.84,1.12)),{segments:28,steps:16,mask:(b,y)=>[1,.8*smooth(-.2,.9,-Math.cos(b-Math.PI/2+a))*smooth(-.11,.05,y),0],deform:p=>{const l=Math.max(p.length(),.001),x=p.x/l,y=p.y/l,z=p.z/l;p.multiplyScalar(1+.40*(noise(x*.8+seed,y*.8+z*.9+seed)-.5)+.12*(noise(z*1.7+seed,x*1.5-y*1.6)-.5))}})
   }
   // A ladle leans in it.
   const la=turn+Math.PI/6+1.35,lx=Math.cos(la),lz=Math.sin(la)
   sweep(wood,[ring(o(lx*.12,level-.05,lz*.12),.016),ring(o(lx*.40,rim+.09,lz*.40),.017),ring(o(lx*.62,rim+.36,lz*.62),.019),ring(o(lx*.655,rim+.41,lz*.655),.024)],new T.Color(0xb98a55),{sides:8,divisions:10})
   const group=new T.Group(),broth=new Draft(),ink=new T.Color(soup)
   {const rows=6,cols=48;for(let j=0;j<=rows;j++)for(let i=0;i<=cols;i++){const f=j/rows,a=i/cols*TAU;broth.point(o(Math.sin(a)*wide*1.04*f,level,Math.cos(a)*wide*1.04*f),ink,Math.sin(a)*f*1.04,Math.cos(a)*f*1.04,1,0,0,new V(0,1,0))}broth.join(0,cols,rows)}
   // It is stirred by nobody and turns all the same. What was chopped into it goes round with it, and where it boils it
   // rises in bubbles: they swell, shine, and are gone.
   const surface=broth.mesh(celPaint(u,/*glsl*/`
      vec2 q_=patchUV;float r_=length(q_),a_=atan(q_.y,q_.x)-t*.32-1.7*(1.-r_);
      vec2 s_=r_*vec2(cos(a_),sin(a_));
      float m_=texture(randomField,s_*.17+.3).g,k_=texture(randomField,s_*.41+t*.004).r;
      float band_=sin(a_*2.+r_*9.+m_*7.);
      base=mix(base,base*1.45+vec3(.06,.035,.045),smoothstep(.15,.95,band_)*.55*smoothstep(1.,.55,r_));
      base*=.82+.38*k_;
      float shade_=smoothstep(.80,1.,r_);
      for(int i=0;i<9;i++){
         // Each goes round as fast as the soup does where it is, and stays as round as it was cut.
         float h_=float(i),d_=.20+.62*fract(h_*.618),w_=h_*2.4+.7*sin(h_*7.)+t*.32;
         vec2 c_=d_*vec2(cos(w_),sin(w_)),g_=q_-c_;float big_=.085+.03*fract(h_*.37),l_=length(vec2(dot(g_,c_)/d_*(1.+.4*fract(h_*.71)),dot(g_,vec2(-c_.y,c_.x))/d_));
         float on_=1.-smoothstep(big_-.012,big_,l_),bed_=(1.-smoothstep(big_,big_+.05,l_))*(1.-on_);
         vec3 piece_=i%3==0?vec3(.93,.45,.13):i%3==1?vec3(.36,.56,.20):vec3(.95,.83,.55);
         piece_*=.86+.22*smoothstep(big_*.35,big_*.55,l_)-.24*smoothstep(big_*.76,big_,l_);
         base=mix(base*(1.-.30*bed_),piece_,on_*.92);
      }
      for(int i=0;i<7;i++){
         float h_=float(i),c_=t*(.34+.05*h_)+h_*.37,n_=floor(c_),f_=c_-n_;
         float w_=rand(vec2(n_,h_*3.1))*6.283,d_=.78*sqrt(rand(vec2(h_+5.,n_*1.7))),b_=(.045+.075*rand(vec2(n_,h_)))*smoothstep(0.,.55,f_);
         vec2 g_=q_-d_*vec2(cos(w_),sin(w_));float l_=length(g_)/max(b_,.001),up_=1.-smoothstep(.88,.94,f_);
         float dome_=(1.-smoothstep(.93,1.,l_))*up_;
         n=normalize(n+vec3(g_.x,0.,g_.y)/max(b_,.001)*1.1*dome_);
         base=mix(base,base*1.18+.03,dome_*.7);
         add+=vec3(.30,.26,.30)*dome_*smoothstep(.34,.0,length(g_/max(b_,.001)-vec2(-.42,-.38)))*(.35+.65*day);
         float gone_=smoothstep(.90,1.,f_);
         base*=1.+.35*(1.-smoothstep(.05,.16,abs(l_-1.-gone_*.8)))*(1.-up_)*(1.-gone_);
      }
      ao=1.-.55*shade_;rim=.10;`),'Soup')
   // The flames are those of a torch, small ones that come out all round and lick at the pot. Sparks fly up beside it.
   const many=(one:T.Mesh,name:string,spots:readonly (readonly [bearing:number,out:number,y:number,size:number])[])=>{
      const m=new T.InstancedMesh(one.geometry,one.material,spots.length),q=new T.Object3D()
      spots.forEach(([b,out,y,size],i)=>{q.position.copy(o(Math.cos(b)*out,y,Math.sin(b)*out));q.rotation.y=b*2;q.scale.setScalar(size);q.updateMatrix();m.setMatrixAt(i,q.matrix)})
      m.name=name;m.userData.noShade=true;return m
   }
   const fire=many(ember(u),'Fire under the pot',Array.from({length:8},(_,i)=>[turn+i*TAU/8+.25*Math.sin(i*5),i%2?.35:.25,.13+.015*(i%3),i%2?.74+.10*Math.sin(i*3):.58] as const))
   const sparks=many(embers(u),'Sparks beside the pot',[[turn+.9,.52,.12,.9],[turn+3.6,.50,.12,1.05]])
   const glow=new Draft();for(let i=0;i<11;i++){const a=i*2.4,d=.07+.027*i;oval(glow,o(Math.cos(a)*d,.085,Math.sin(a)*d),.075,.045,.075,i%3?0xf0722c:0xffa24a,{segments:12,steps:6})}
   const coals=glow.mesh(celPaint(u,'add=C*(.85+.45*sin(t*2.3+P.x*31.+P.z*17.));rim=0.;'),'Coals');coals.userData.noShade=true
   const breath=steam(u,[{at:o(0,level+.05,0),rise:1.5,size:.34,drift:new V(.25,0,.12),puffs:8,pace:.21,power:.26,ink:0xf6e9ee}],'Steam of the soup')
   breath.geometry.boundingSphere=new T.Sphere(o(.1,1.7,.05),1.6);breath.frustumCulled=true
   for(const m of [fire,sparks,coals,surface,breath])m.userData.viewDistance=60
   surface.userData.noShade=true
   group.name='Cookpot';group.add(surface,coals,fire,sparks,breath)
   return group
}
