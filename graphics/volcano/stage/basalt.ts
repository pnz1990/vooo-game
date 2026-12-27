import type {Stop} from '../../src/gameplay/atlas'
import * as T from 'three'
import {V,TAU,clamp,mix,noise,rng,smooth} from '../../src/math'
import {Draft} from '../../src/art/mesh'
import {fracture} from '../../src/art/rock'
import {material} from '../../src/render/surface'
import type {Fields} from '../../src/render/field'
import {beyond,covered,hall,hollows,lava,relief,roomAt,skin,type Hollow} from './mountain'
import {H,W,cell,plot,survey} from './survey'

type Dice=ReturnType<typeof rng>
// One paint for every cooled column. A face is flat, so its normal comes
// from the triangle. patchUV counts faces round the shaft and metres up
// it, A.y is the seed of the shaft and A.z marks what hangs from a roof.
export const basalt=(u:Fields,close=true)=>{
   const m=material(u,`
   #ifdef CLOSE
   float close_=distance(P,cameraPosition);
   if(smoothstep(.12,.36,close_)<sift(gl_FragCoord.xy))discard;
   #endif
   vec3 facet=normalize(cross(dFdx(P),dFdy(P)));
   if(dot(facet,cameraPosition-P)<0.)facet=-facet;
   vec4 plan=forge(P);
   float cave=sheltered(P,plan);
   float cap=smoothstep(.62,.86,facet.y);
   vec4 grain=texture(randomField,vec2(patchUV.x*.17+A.y*7.,patchUV.y*.11));
   vec4 fine=texture(randomField,mix(vec2(patchUV.x*.62+A.y*3.,patchUV.y*.83),P.xz*.7,cap));
   vec3 stroke=(texture(daubs,mix(vec2(patchUV.x*.33+A.y,patchUV.y*.25),P.xz*.47,cap)).rgb-.425)*detail;
   float course=patchUV.y*mix(.38,.8,fract(A.y*7.13))+A.y*31.+.045*(grain.g-.5)+.06*step(.5,fract(patchUV.x*.5));
   float band=fract(course),mark=fract(sin(floor(course)*12.9+A.y*78.2)*437.5);
   float joint=(1.-smoothstep(.004,.021,min(band,1.-band)))*(1.-cap)*(1.-A.z);
   float edge=abs(fract(patchUV.x)-.5)*2.;
   float arris=smoothstep(.8,.96,edge+.16*(fine.g-.5))*(1.-cap);
   base=C*(.7+.62*grain.r+.42*(mark-.5)+.3*(fine.r-.5)+.72*stroke.x);
   base=mix(base,base*vec3(1.42,.82,.6),.34*smoothstep(.5,.64,.5*fract(A.y*3.7)+grain.b*.5));
   base*=1.-.62*joint;
   base+=vec3(.052,.041,.036)*arris*(.35+1.1*fine.b);
   float dust=cap*smoothstep(.3,.6,grain.r*.4+fine.g*.35+.25)*(1.-.75*cave);
   base=mix(base,dye(mix(vec3(.52,.4,.335),vec3(.86,.69,.51),sat(fine.r+.6*stroke.y))),dust*.86);
   base*=mix(vec3(1.),vec3(.88,.82,1.),cave);
   float low=max(0.,P.y-plan.g*50.);
   float warm=plan.r*(1.-cap);
   add=vec3(2.5,.46,.04)*warm*exp(-low*3.1)*(.5+.6*grain.b)*step(-.3,P.y-plan.g*50.);
   add+=vec3(2.9,.62,.06)*joint*warm*exp(-low*.42)*step(.52,mark)*(.7+.3*sin(t*1.3+A.y*40.));
   n=normalize(mix(n,facet,.9)+(fine.gbr-.5)*.16*detail);
   // Where the shaft cooled in courses there is a notch, and the skin between is full of bubbles.
   float pit=grit(cap>.5?P.xz:vec2(patchUV.x*.42+A.y*7.,patchUV.y),near(P,3.,14.)*detail);
   base*=1.+.66*pit;
   n=emboss(n,P,((.022*smoothstep(.0,.035,min(band,1.-band))*(1.-A.z)*(1.-cap)+.018*fine.r)*near(P,9.,30.)+.010*pit)*detail);
   ao=A.x*(1.-.4*joint)*mix(.82,1.,grain.r);
   rim=.2;rough=.9;`,{},T.FrontSide)
   if(close)m.defines={...m.defines,CLOSE:1}
   return m
}

// The underside of a vault is where the columns broke off: a honeycomb of
// ends, no two at the same height. Where it bends down into the walls the
// shafts show from the side.
export const soffit=(u:Fields)=>{
   u.plates??={value:fracture()}
   const m=material(u,`
   float close_=distance(P,cameraPosition);
   if(close_<.36&&smoothstep(.12,.36,close_)<sift(gl_FragCoord.xy))discard;
   vec4 wide=texture(randomField,P.xz*.041+P.y*.02);
   vec4 fine=texture(randomField,P.xz*.57+P.y*.31);
   float steep=1.-smoothstep(.5,.78,abs(n.y));
   float side=smoothstep(.42,.58,abs(n.z)/(abs(n.x)+abs(n.z)+.0001));
   vec2 crook=(fine.gb-.5)*.0045+(wide.gb-.5)*.011;
   vec4 comb=texture(plates,P.xz*.098+crook);
   vec4 stand=mix(texture(plates,vec2(P.z,P.y*.16)*.098+crook),texture(plates,vec2(P.x,P.y*.16)*.098+crook),side);
   comb=mix(comb,stand,steep);
   float seam=1.-smoothstep(.03,.13,comb.r);
   float lip=smoothstep(.12,.19,comb.r)*(1.-smoothstep(.19,.34,comb.r));
   vec3 stroke=brush(P.xz*.27+P.y*.1)*detail;
   base=C*(.46+.8*comb.b+.34*(fine.r-.5)+.4*stroke.x)*mix(.78,1.12,wide.r);
   base*=1.-.72*seam;
   base+=vec3(.036,.028,.03)*lip*(.4+fine.b);
   vec3 tilt=vec3(comb.b-.5,0.,comb.a-.5);
   n=normalize(n+tilt*mix(.95,.6,steep)+(fine.gbr-.5)*.16*detail);
   ao=A.x*mix(1.,.45,seam)*mix(.62,1.,comb.a);
   rim=.12;rough=.94;`)
   m.fragmentShader='uniform sampler2D plates;\n'+m.fragmentShader
   return m
}

// A shaft of six rough faces with a chipped, slightly tilted head.
export function shaft(b:Draft,at:V,r:number,foot:number,dice:Dice,tint:T.Color,ao=1,rough=1){
   const first=b.count,seed=dice(),turn=dice(0,TAU),tilt=dice(-.24,.24)*rough,lean=dice(0,TAU)
   const ring=Array.from({length:6},(_,i)=>[turn+(i+dice(-.16,.16))*TAU/6,r*dice(.86,1.13)] as const)
   const top=at.y,lip=Math.min(.075,r*.2)
   for(const [k,[y,s,v]] of [[foot,1.03,.6],[top-lip,1,1],[top,.9,1.22]].entries())for(let i=0;i<=6;i++){
      const [a,w]=ring[i%6],x=Math.sin(a)*w*s,z=Math.cos(a)*w*s
      const h=k?y+tilt*(x*Math.sin(lean)+z*Math.cos(lean)):y
      b.point(new V(at.x+x,h,at.z+z),tint.clone().multiplyScalar(v),i,h,k?ao:ao*clamp(.3+(top-foot)*.02,.3,.6),seed,0,new V(Math.sin(a),k===2?.5:0,Math.cos(a)))
   }
   b.join(first,6,2)
   const cap=b.count,up=new V(0,1,0)
   b.point(new V(at.x,top+.01,at.z),tint.clone().multiplyScalar(1.2),0,top,ao,seed,0,up)
   for(let i=0;i<6;i++){
      const p=3*(first+14+i)
      b.point(new V().fromArray(b.p,p),tint.clone().multiplyScalar(1.12),0,top,ao,seed,0,up)
   }
   for(let i=0;i<6;i++)b.triangle(cap,cap+1+i,cap+1+(i+1)%6)
}
// A knot of short columns that broke the surface by itself. These stand in
// the open where Vooo can climb them, so they are as solid as they look.
export function causeway(b:Draft,x:number,n:number,s:number,r:Dice){
   const wide=.3+.1*s,tall=s*r(.75,1.5),lean=r(0,TAU),count=Math.round(5+8*s)
   for(let i=0;i<count;i++){
      const a=i*2.39996+lean,d=Math.sqrt(i/count)*s*1.05,px=x+Math.sin(a)*d,pn=n+Math.cos(a)*d
      const y=relief(px,pn),rise=Math.max(.12,tall*(1-(d/(s*1.25))**1.7)*r(.7,1.15)+.3*Math.sin(a-lean)*d)
      shaft(b,new V(px,y+rise,-pn),wide*r(.86,1.12),y-.7,r,new T.Color(0x52454f).lerp(new T.Color(0x8d7871),r(.1,.9)),.9,.55)
   }
}
// Merged by district, so the lens only pays for the walls around it. The
// front rows go in first: what they cover is then never painted. A district
// thins out by the lens only while the lens is in it, because a paint that
// can skip pixels costs more everywhere else.
class Districts{
   private bins=new Map<string,{key:number;draw:(b:Draft)=>void}[]>()
   constructor(readonly name:string,readonly size:number){}
   put(x:number,n:number,key:number,draw:(b:Draft)=>void){
      const bin=Math.floor(x/this.size)+','+Math.floor(n/this.size)
      if(!this.bins.has(bin))this.bins.set(bin,[])
      this.bins.get(bin)!.push({key,draw})
   }
   build(root:T.Group,u:Fields,reach:number,from=0){
      const plain=basalt(u,false),close=basalt(u)
      for(const list of this.bins.values()){
         const b=new Draft()
         list.sort((p,q)=>p.key-q.key)
         for(const o of list)o.draw(b)
         const m=b.mesh(plain,this.name)
         m.geometry.computeBoundingBox()
         const box=m.geometry.boundingBox!.clone().expandByScalar(1.8)
         m.userData.viewDistance=reach;m.userData.viewFrom=from
         m.userData.noClip=m.userData.noShade=true
         m.onBeforeRender=(_r,_s,camera)=>{m.material=box.containsPoint(camera.position)?close:plain}
         m.userData.paints=[plain,close]
         root.add(m)
      }
   }
}

// Lava that cools slowly shrinks into columns. Wherever the mountain
// stands steep it shows them, packed like the cells of a comb: each head
// rises just over the rock behind it and hides the foot of the next, so a
// wall has no holes and nothing seems to hang. They follow the wall Vooo
// bumps into. Every one near the road has a body for his shoulders and none
// for his feet, or a wall would be a stair. So none may look like a step: a head beside level ground lies flush with it, and nothing
// stands free in the fire.
export function colonnades(u:Fields,taken:(x:number,n:number,r:number)=>boolean,bodies:Stop[]=[]){
   const root=new T.Group(),r=rng(33071),ground=survey()
   root.name='Colonnades'
   const near=new Districts('Columns',13),far=new Districts('Far columns',30),stand=new Districts('Columns from afar',13)
   const dark=new T.Color(0x413a48),pale=new T.Color(0x867478)
   const tone=(x:number,n:number,y:number,hot:boolean)=>dark.clone().lerp(pale,clamp(.2+.9*(noise(x*.21,n*.21+y*.13)-.3)+r(-.2,.2))*(hot?.75:1))
   const filled=new Set<number>()
   // Beyond the reach of the fine columns, coarse ones stand in for them.
   // The roof of a hollow is a slope of its own, over the floor inside.
   const comb=(into:Districts,over?:Hollow)=>{
      const height=over?skin:relief
      const slope=(x:number,n:number,e=.12)=>[(height(x+e,n)-height(x-e,n))/(2*e),(height(x,n+e)-height(x,n-e))/(2*e)] as const
      const coarse=into.name!=='Columns',proxy=into.name==='Columns from afar',pitch=proxy?1.36:coarse?1.72:.6,[x0,n1]=plot(2,2),[x1,n0]=plot(W-3,H-3),[west,east,south,north]=over?.box??[x0+16,x1,n0+108,n1]
      for(let row=0,no=south;no<north;no+=pitch*.866,row++)for(let xo=west+(row&1)*pitch*.5;xo<east;xo+=pitch){
         let x=xo+r(-.12,.12)*pitch,n=no+r(-.12,.12)*pitch
         const i=clamp(Math.round((x-x0)/cell)+2,1,W-2),j=clamp(Math.round((n1-n)/cell)+2,1,H-2),k=i+j*W
         if(!over&&Math.hypot(ground[k+1]-ground[k-1],ground[k-W]-ground[k+W])/(2*cell)<.95)continue
         // Columns only grew on rapidly cooled banks. At the crown,
         // folded rock and bright spillways should read as one surface.
         const y=over?skin(x,n):ground[k]
         if(n< -4||y>30.84||n>42&&n<80&&y>18+6*noise(x*.16,n*.16)&&!roomAt(x,n,1.2))continue
         if(over&&y>17.5)continue
         if(!over&&n>42&&n<83&&y>16&&x> -32&&x<26)continue
         const out=beyond(x,n)
         if(coarse&&!proxy?out<8.6||out>46:out>9.4)continue
         if((proxy||!coarse)&&taken(x,n,proxy?1.5:.35))continue
         const h=over??roomAt(x,n,1.3),under=!!h&&covered(h,x,n)
         if(over?!under||over.depth(x,n)>.95:under&&h!.depth(x,n)>-.1)continue
         let at=slope(x,n,coarse?.5:.12),g=Math.hypot(...at)
         if(g<.85&&!coarse&&!over){
            // A bank can be thinner than the comb is wide. Step onto it.
            const sx=ground[k+1]-ground[k-1],sn=ground[k-W]-ground[k+W],l=Math.hypot(sx,sn),x0=x,n0=n
            for(const d of [.18,-.18,.36,-.36,.54,-.54]){
               const p=slope(x0+sx/l*d,n0+sn/l*d),q=Math.hypot(...p)
               if(q>g){g=q;at=p;x=x0+sx/l*d;n=n0+sn/l*d}
               if(g>1.6)break
            }
         }
         // On a gentle slope the ash has drifted over half of them.
         if(g<.85||g<1.7&&noise(x*.33+40,n*.33)>smooth(.8,1.7,g)*.9+.12)continue
         const [gx,gn]=at,size=pitch*r(.6,.74),ux=gx/g,un=gn/g
         // The front row steps out to where the ground is level again.
         const toe=!coarse&&Math.hypot(...slope(x-ux*.55,n-un*.55))<.6
         const deep=(toe?.3:.74)*size,ax=x+ux*deep,an=n+un*deep
         const spot=Math.round(ax*2.6)*4096+Math.round(an*2.6)
         if(!coarse&&!over){
            if(filled.has(spot))continue
            filled.add(spot)
         }
         const rest=height(ax,an),above=height(x+ux*1.1,n+un*1.1),flat=Math.hypot(...slope(x+ux*1.1,n+un*1.1))<.7
         const back=height(ax+ux*size*.8,an+un*size*.8)
         let foot=height(x-ux*pitch*1.45,n-un*pitch*1.45)-.45
         let top=flat?Math.min(back+.03,above+.02):Math.min(back+size*Math.min(g,2.6)*r(-.12,.5),above+(coarse?size:.02))
         if(over)foot=Math.max(foot,h!.ceiling(x,n)+.25)
         else if(under)top=Math.min(top,h!.ceiling(x,n)+.7)
         if(top-foot<.3||!over&&lava(ax,an)>rest+.05)continue
         const ink=tone(x,n,rest,lava(x-ux,n-un)>foot-1.2)
         // The central pillar wears a fitted copper jacket. Keep the
         // deterministic fracture sequence without piercing the shutters.
         if(!over&&Math.hypot(ax-hall.x,an-hall.n)<5.54){
            shaft(new Draft(),new V(ax,top,-an),size,Math.min(foot,top-.3),r,ink,clamp(.62+.2*(top-foot),.55,1),flat?0:1)
            continue
         }
         if(!coarse&&!over&&top-foot>.8)bodies.push({x:ax,z:-an,radius:size*.9,bottom:foot,top:top-.5,smallProp:top-foot<2.6})
         into.put(x,n,foot,b=>shaft(b,new V(ax,top,-an),size,Math.min(foot,top-.3),r,ink,clamp(.62+.2*(top-foot),.55,1),flat?0:1))
      }
   }
   comb(near);comb(far);comb(stand)
   // Nobody under a vault can see the outside of it, so those stay apart.
   const roofs=new T.Group(),onRoof=[new Districts('Columns',13),new Districts('Far columns',30),new Districts('Columns from afar',13)] as const
   for(const h of hollows)for(const d of onRoof)comb(d,h)
   // Two rows stand round every room: the first broken off at any height,
   // the second carrying the roof.
   for(const h of hollows){
      const [w,e,s,t]=h.box,rows:number[][][]=[[],[]]
      for(let i=0;i<(e-w)*(t-s)*34;i++){
         const x=r(w,e),n=r(s,t),d=h.depth(x,n),row=d<.5?0:1
         if(d<.19||d>1.12||d>.47&&d<.62)continue
         const size=row?r(.34,.55):d/.97
         if(rows[row].some(o=>Math.hypot(o[0]-x,o[1]-n)<(o[2]+size)*.8)||taken(x,n,.2))continue
         // Where the skin is thin there is a mouth, and the road runs through it.
         const floor=h.floor(x,n),lid=h.ceiling(x,n)+.6
         if(!covered(h,x,n)||relief(x,n)<floor+(d>.35?.6:.2))continue
         rows[row].push([x,n,size])
         const q=noise(x*.42+5,n*.42)+r(-.22,.22),full=lid-floor
         let top=row?q>.3?lid:floor+full*r(.62,.95):q>.6?lid:floor+Math.min(full,r(.4,1.5)+full*.62*q)
         if(!row){
            // Tall enough to hide where the second row leaves the wall.
            const e=.1,gx=h.depth(x+e,n)-h.depth(x-e,n),gn=h.depth(x,n+e)-h.depth(x,n-e),g=Math.hypot(gx,gn)||1
            top=Math.max(top,relief(x+gx/g*(.56-d),n+gn/g*(.56-d))+r(.1,.8))
         }
         const hot=lava(x,n)>floor-4
         const head=Math.min(top,lid),ink=tone(x,n,floor,hot)
         bodies.push({x,z:-n,radius:size*.92,bottom:floor-.4,top:head-.3,smallProp:head-floor<2.6})
         near.put(x,n,row*60-30,b=>shaft(b,new V(x,head,-n),size,Math.min(floor,hot?floor-3:floor)-.4,r,ink,row?.72:.86))
      }
   }
   for(const [to,[a,b,c]] of [[root,[near,far,stand]],[roofs,onRoof]] as const){a.build(to,u,58);b.build(to,u,190);c.build(to,u,190,58)}
   return {root,roofs}
}

// The vaults drip. Teeth hang where there is height to spare, long ones
// over the fire and short ones over the road.
export function teeth(u:Fields,taken:(x:number,n:number,r:number)=>boolean){
   const root=new T.Group(),r=rng(90210),bins=new Districts('Stalactites',16)
   root.name='Stalactites'
   const tone=new T.Color(0x54424f)
   for(const h of hollows){
      const [w,e,s,t]=h.box
      for(let i=0;i<(e-w)*(t-s)*1.15;i++){
         const x=r(w,e),n=r(s,t),d=h.depth(x,n),big=r()
         if(d>-.25||d<-6&&big<.4||!covered(h,x,n)||h.open?.(x,n))continue
         const roof=h.ceiling(x,n),free=roof-Math.max(h.floor(x,n),lava(x,n))-3.35
         const long=Math.min(free,big**3*6.2+.35)
         if(long<.3||taken(x,n,1.5))continue
         const wide=.085+long*r(.075,.13),seed=r(),bend=r(-.09,.09),turn=r(0,TAU)
         const rows=long>1.6?6:4,tint=tone.clone().multiplyScalar(r(.8,1.35))
         bins.put(x,n,0,b=>{
            const first=b.count
            for(let j=0;j<=rows;j++){
               const f=j/rows,q=f<1?wide*(1-f)**.78*(1+.2*Math.sin(f*17+seed*9))+(j?0:wide*.7):.004
               for(let k=0;k<=6;k++){
                  const a=turn+k%6*TAU/6,m=q*(1+.17*Math.sin(k%6*2.4+seed*20))
                  b.point(new V(x+Math.sin(a)*m+bend*long*f*f,roof+.35-(long+.35)*f,-n+Math.cos(a)*m),tint.clone().multiplyScalar(mix(.75,1.4,f)),k,roof-long*f,mix(.55,1,f),seed,1,new V(Math.sin(a),-.2,Math.cos(a)))
               }
            }
            b.join(first,6,rows,true)
         })
      }
   }
   bins.build(root,u,46)
   return root
}
