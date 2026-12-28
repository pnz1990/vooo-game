import * as T from 'three'
import {V,TAU,clamp,fbm,mix,noise,rng,smooth,up} from '../../src/math'
import {Draft} from '../../src/art/mesh'
import {loft} from '../../src/art/loft'
import {ring,sweep} from '../../src/art/sweep'
import type {Course} from '../../src/environment/course'
import type {Fields} from '../../src/render/field'
import {bark,cliff,humus} from '../../src/render/soils'
import {rootlet,pillar} from './crag'
import {depth,ground,ledges,limbs,polar,shellAt,slide,spot,strands,sx,sn,taproot,turn,wall,within,type Ledge,type Limb} from './hollows'
import {vestibule} from './isles'

// A hall under the great tree. Its walls stand in split blocks like the
// cliffs outside, and the roots that hold it up spring from the taproot,
// arch over the ceiling and run down between them like the ribs of a vault.
type Dice=ReturnType<typeof rng>
const rad=Math.PI/180,white=new T.Color(1,1,1),wood=new T.Color(0x9a7355),pale=new T.Color(0xb08a68)
const doorway=(x:number,n:number,y:number,pad=0)=>n<-15&&Math.abs(x-vestibule.x)<vestibule.wide+.15+pad&&y>vestibule.y-.6&&y<vestibule.y+vestibule.high+.1+pad

function shell(b:Draft){
   const cols=150,rows=34,p=new V(),c=new T.Color()
   for(let j=0;j<=rows;j++)for(let i=0;i<=cols;i++){
      const deg=(i%cols)*360/cols,f=j/rows
      shellAt(deg,f,p,.95)
      const dark=mix(.62,1,smooth(0,.12,f))*mix(1,.7,smooth(.72,1,f))
      b.point(p,c.setScalar(mix(.9,.78,smooth(.5,.9,f))),Math.sin(i*2.1+j)*.6,.5,dark,.37,.35*smooth(.5,.8,noise(i*.21,j*.4)))
   }
   for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){
      const k=j*(cols+1)+i,m=k+cols+1,x=(b.p[3*k]+b.p[3*m+3])/2,y=(b.p[3*k+1]+b.p[3*m+4])/2,n=-(b.p[3*k+2]+b.p[3*m+5])/2
      if(doorway(x,n,y,.1))continue
      b.quad(k,k+1,m+1,m)
   }
}
function blocks(b:Draft,r:Dice){
   const at=new V(),lean=new V()
   const stand=(deg:number,top:number,foot:number,wide:number,back:number,moss:number,tint:number)=>{
      const [x1,n1]=polar(deg,wall(deg,top)+back),[x0,n0]=polar(deg,wall(deg,Math.max(foot,26.6))+back)
      if(doorway(x1,n1,(top+foot)/2,wide)||doorway(x1,n1,top-.4,wide)||doorway(x1,n1,foot+.6,wide))return
      at.set(x1,0,-n1);lean.set(x0-x1,0,-(n0-n1)).divideScalar(top-foot)
      pillar(b,at,top,foot,wide,lean,r,moss,r(),tint)
   }
   const row=(count:number,phase:number,make:(deg:number,wide:number)=>void,wide:[number,number])=>{for(let i=0;i<count;i++)make((i+phase+r(-.24,.24))*360/count,r(...wide))}
   // Four storeys. The lower ones are broken off and have moss on their heads.
   row(62,0,(d,w)=>stand(d,28.5+3.1*noise(d*.09,2.2)**1.4+r(-.3,.3),24.6,w,w*.86,.9,r(.92,1.1)),[1,1.5])
   row(56,.5,(d,w)=>stand(d,32+3.4*noise(d*.075,7.4)+r(-.4,.4),25.6,w,w*.92+.2,.7,r(.86,1.06)),[1.2,1.7])
   row(56,.1,(d,w)=>stand(d,36.4+3*noise(d*.08,12)+r(-.3,.3),30,w,w*.94+.1,.5,r(.82,1.02)),[1.2,1.75])
   row(54,.6,(d,w)=>stand(d,42.2,37.6+2.4*noise(d*.1,19)+r(-.3,.3),w,w*.78,.1,r(.76,.95)),[1.1,1.7])
   // Teeth in the ceiling between the ribs.
   const p=new V()
   for(let i=0;i<74;i++){
      const d=i*137.5+r(-6,6),f=r(.62,.86),w=r(.5,1.25)*(1-.3*smooth(.62,.86,f))
      shellAt(d,f,p)
      if(doorway(p.x,-p.z,p.y,1.4))continue
      at.set(p.x,0,p.z);lean.set(-p.x,0,-p.z).normalize().multiplyScalar(r(-.06,.12))
      pillar(b,at,p.y+1.4,p.y-r(.1,1)*w*1.5,w,lean,r,.2,r(),r(.72,.9))
   }
}
// Every vault rib keeps to one bearing and sways a little about it.
export const ribs=[41,66,122,146,190,212,238,276,300,327,349]
const centre=new V(0,34.4,0)
function rib(deg:number,r:Dice,b:Draft,thick:number,from=.89,to=-.02,fork=0){
   const line=[],n=16,phase=r(0,6),p=new V(),q=new V()
   // They spring from the taproot, well below the ceiling.
   // Over the shelves and the roots one walks on they start further up, and
   // leave room for a leap.
   const high=smooth(66,44,Math.abs(turn(82,deg)))
   thick*=1-.32*high
   if(!fork)for(const [k,y,w] of [[2.4,34.6,1.05],[3.3,36.7,1.12],[4.7,38.5,1.1]]){const [x,m]=polar(deg+3*Math.sin(phase+k),k-.5*high);line.push(ring(new V(x,y+(3.6-.28*k)*high,-m),thick*w,thick*w*.9))}
   for(let i=0;i<=n;i++){
      const f=mix(from,to,i/n),bow=(Math.sin(f*6.3+phase)*3.4+Math.sin(f*13+phase*2)*1.2)*smooth(1,.72,f),way=deg+bow+fork*smooth(from,to+.1,f)
      shellAt(way,Math.max(0,f),p)
      const w=thick*(fork?mix(1,.62,i/n):mix(1.06,.62,smooth(.95,.3,f))+.34*smooth(.13,0,f))
      p.add(q.copy(centre).setY(mix(centre.y,p.y,smooth(.45,.1,f))).sub(p).setLength(w*.34))
      if(f<0)p.y=25
      line.push(ring(p.clone(),w,w*.86))
   }
   sweep(b,line,wood,{sides:14,divisions:58,cavity:.6,offset:r(0,4),bend:.5,ribs:(a,v)=>1+.13*Math.sin(3*a+v*11+phase)+.06*Math.sin(8*a-v*17)})
}
function vault(b:Draft,r:Dice){
   for(const d of ribs){
      rib(d,r,b,r(.86,1.12))
      if(r()<.72)rib(d+r(-1,1),r,b,r(.4,.56),r(.66,.8),-.02,(r()<.5?-1:1)*r(9,15))
   }
   // The passage comes in under a lintel of root.
   for(const s of [-1,1]){
      const x=vestibule.x,y=vestibule.y,n=vestibule.to-.35
      sweep(b,[[.3,4.35,.5,.42],[1.5,4.2,.55,.5],[2.45,3.4,.6,.5],[2.75,2,.55,.46],[2.9,.7,.5,.5],[3.35,-.15,.35,.36],[4.2,-.35,.05,.18]].map(([a,h,d,w])=>ring(new V(x+s*a,y+h,-(n+d)),w)),wood,{sides:12,divisions:34,cavity:.6,bend:.5,offset:r(0,3),ribs:(a,v)=>1+.14*Math.sin(3*a+v*9+s)})
   }
}
function rootlets(b:Draft,r:Dice){
   const p=new V()
   for(let i=0;i<46;i++){
      const d=i*137.5+r(-8,8),f=r(.58,.97),long=r(1.2,3.4)*(1+.8*smooth(.7,.95,f))
      shellAt(d,f,p)
      if(doorway(p.x,-p.z,p.y,1.6))continue
      p.y+=.2
      rootlet(b,p,new V(r(-.5,.5),-1,r(-.5,.5)).normalize(),long,r(.07,.17),1,r,wood)
   }
}
// The taproot and the feet it stands on.
export function pillarOfRoot(r:Dice){
   const b=new Draft(),seg=96,rows=44,p=new V(),y0=30.7,y1=42.9
   // It splits into arches at its lower end, one leg for every strand.
   const leg=(a:number)=>Math.max(...strands.map(d=>Math.exp(-((Math.atan2(Math.sin(a-d*rad),Math.cos(a-d*rad))/.25)**2)))),rim=(a:number)=>31.9-1.75*leg(a)
   const round=(a:number,y:number)=>{const w=a+.05*(y-31);return (taproot(Math.max(31,y))+.85*smooth(35,30.6,y)*leg(a))*(1+.085*Math.sin(5*w+.8)+.05*Math.sin(9*w-y*.2)+.025*Math.sin(17*w+y*.4)+.05*(noise(a*4+9,y*.5)-.5))}
   for(let j=0;j<=rows;j++)for(let i=0;i<=seg;i++){
      const a=(i%seg)*TAU/seg,y=mix(rim(a),y1,j/rows),q=round(a,y),rib=q-(round(a-.1,y)+round(a+.1,y))/2
      b.point(p.set(Math.sin(a)*q,y,Math.cos(a)*q),pale,i/seg*5,y*.5,clamp(.82+.9*rib)*mix(1,.6,smooth(39,42.5,y)),1,.35)
   }
   b.join(0,seg,rows)
   // Its lower end is open. The way up into the trunk is knotted shut.
   const first=b.count
   for(let j=0;j<=7;j++)for(let i=0;i<=seg;i++){
      const a=(i%seg)*TAU/seg,f=j/7,y=mix(rim(a),y0+2.7,Math.sin(f*Math.PI/2)),q=round(a,rim(a))*Math.cos(f*Math.PI/2)**.8
      b.point(p.set(Math.sin(a)*q,y,Math.cos(a)*q),wood,i/seg*4,f*2,mix(.7,.16,f),1,0)
   }
   b.join(first,seg,7,true)
   for(const [i,d] of strands.entries()){
      const w=r(.82,1.04),line=[]
      for(const [q,y,k] of [[2.1,33.4,.5],[2.75,32.1,.72],[3.55,30.9,.92],[4.45,29.8,.94],[5.4,28.7,.8],[6.3,27.6,.72],[7.2,26.9,.6],[8.6,26.1,.36]] as const){
         const [x,n]=polar(d+3.4*Math.sin(q*1.3+i),q)
         line.push(ring(new V(x,y,-n),w*k,w*k*.9))
      }
      sweep(b,line,pale,{sides:15,divisions:40,cavity:.62,bend:.7,offset:i*.7,ribs:(a,v)=>1+.12*Math.sin(3*a+v*8+i)+.06*Math.sin(7*a-v*12)})
      // Side roots that touch down on their own.
      for(const s of [-1,1]){
         const a=polar(d+s*2,3.9),m=polar(d+s*r(12,17),6.2),e=polar(d+s*r(17,25),7.6)
         sweep(b,[ring(new V(a[0],30.4,-a[1]),w*.4),ring(new V(m[0],28,-m[1]),w*.3),ring(new V(e[0],26.4,-e[1]),w*.16)],pale,{sides:9,divisions:16,cavity:.6,bend:.6,ribs:(q,v)=>1+.12*Math.sin(3*q+v*7)})
      }
   }
   return b
}
// ------------------------------------------------------------------ ground
// Petals drift in through the wells and lie where the light falls.
export function litter(x:number,n:number){
   const drift=.5+fbm(x*.23+11,n*.23-4,3)
   const near=(a:[number,number],w:number)=>smooth(w,w*.25,Math.hypot(x-a[0],n-a[1]))
   return clamp(.86*Math.max(near(polar(338,12.6),3.6),near(polar(97.5,17.4),2.9),near(polar(14,19),3)*.6,near([0,0],5.4)*.62)*smooth(.34,.66,drift)+.34*smooth(.66,.88,drift))
}
function floor(dry:Draft,wet:Draft){
   const cols=170,rows=46,p=new V(),c=new T.Color(),deep:number[]=[]
   const put=(b:Draft)=>{for(let j=0;j<=rows;j++)for(let i=0;i<=cols;i++){
      const deg=(i%cols)*360/cols,f=j/rows,r=(wall(deg,28)+.9)*f**.94,[x,n]=polar(deg,r),y=ground(x,n),e=depth(x,n)
      if(b===dry)deep.push(e)
      const under=mix(1,.55,smooth(wall(deg,28)-2.2,wall(deg,28)+.2,r))*mix(1,.72,smooth(6.5,3,r))
      p.set(x,y,-n)
      if(b===dry)b.point(p,white,2+Math.max(0,-e),mix(2,.12,smooth(-.9,.1,e)),under,litter(x,n)*smooth(.1,-.8,e),.0)
      else b.point(p,c.setRGB(.98,.8,.86).multiplyScalar(mix(1,.6,smooth(.4,2.4,e))),Math.sin(i*1.7+j)*.6,.6,.8,.3,.2)
   }}
   put(dry);put(wet)
   for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){const k=j*(cols+1)+i,m=k+cols+1,d=Math.min(deep[k],deep[k+1],deep[m],deep[m+1]);(d>.35?wet:dry).quad(k,k+1,m+1,m,true)}
}
// The open edge of a ledge, from wall to wall.
export function brink(o:Ledge){
   const list:[number,number][]=[],inner=(deg:number)=>{let a=o.r0-.6,b=o.r0+3.2;for(let i=0;i<22;i++){const m=(a+b)/2,[x,n]=polar(deg,m);within(o,x,n)<0?a=m:b=m}return b}
   const e0=o.a0+.05,e1=o.a1-.05,far=(d:number)=>wall(d,o.y+.2)+.5
   for(let r=far(e0);r>inner(e0);r-=.4)list.push(polar(e0,r))
   const n=Math.round((o.a1-o.a0)*rad*16/.32)
   for(let i=0;i<=n;i++){const d=mix(e0,e1,i/n);list.push(polar(d,inner(d)))}
   for(let r=inner(e1)+.4;r<far(e1);r+=.4)list.push(polar(e1,r))
   return list
}
function outward(line:[number,number][],i:number):[number,number]{
   const a=line[Math.max(0,i-1)],b=line[Math.min(line.length-1,i+1)],l=Math.hypot(b[0]-a[0],b[1]-a[1])||1
   // The outline runs with growing bearings: the room is on its left.
   return [-(b[1]-a[1])/l,(b[0]-a[0])/l]
}
function shelf(o:Ledge,turf:Draft,rock:Draft,r:Dice){
   const cols=Math.round((o.a1-o.a0)*1.1),rows=16,p=new V(),line=brink(o),first=turf.count
   for(let j=0;j<=rows;j++)for(let i=0;i<=cols;i++){
      const d=mix(o.a0+.05,o.a1-.05,i/cols)
      let a=o.r0-.6,b=o.r0+3.2
      for(let k=0;k<18;k++){const m=(a+b)/2,[x,n]=polar(d,m);within(o,x,n)<0?a=m:b=m}
      const q=mix(b,wall(d,o.y+.3)+.7,(j/rows)**1.2),[x,n]=polar(d,q),e=Math.max(0,within(o,x,n)),y=o.y+.05*fbm(x*.5,n*.5,2)*smooth(0,1,e)-.16*smooth(.5,0,e)
      const paved=o.id==='balcony'?smooth(3.4,1.6,Math.abs(x-vestibule.x)):o.id==='dew'?smooth(2.6,1.5,Math.hypot(x-spot(97.5,18,0).x,n+spot(97.5,18,0).z)):smooth(2.4,1.4,Math.hypot(x-spot(181,18.4,0).x,n+spot(181,18.4,0).z))
      turf.point(p.set(x,y,-n),white,2,e,mix(1,.6,smooth(wall(d,o.y)-1.6,wall(d,o.y)+.3,q)),litter(x,n),paved)
   }
   turf.join(first,cols,rows,true)
   // The rolled lip, and what hangs below it.
   const lip=turf.count,long=line.map((q,i)=>(.3+.5*noise(q[0]*.8,q[1]*.8+o.y)**1.4+.5*smooth(.6,.9,noise(q[0]*.31,q[1]*.31)))*r(.86,1.14)*(i%2?.8:1.1))
   for(let j=0;j<6;j++)line.forEach((q,i)=>{
      const [ox,on]=outward(line,i),out=[-.5,-.14,.11,.17,.13,.05][j],l=long[i],y=o.y+[-.03,-.02,-.12,-.18-l*.34,-.18-l*.72,-.18-l][j]
      turf.point(p.set(q[0]+ox*out,y,-(q[1]+on*out)),white,9,j<2?-out:-l*[0,0,.12,.4,.8,1.2][j]-.02,j<2?1:mix(.98,.62,(j-2)/3),j<2?litter(q[0],q[1])*.5:0,0)
   })
   turf.join(lip,line.length-1,5,false)
   // Columns below. They stand just inside the outline a shoulder meets.
   let walked=0,last=line[0],next=0
   line.forEach((q,i)=>{
      walked+=Math.hypot(q[0]-last[0],q[1]-last[1]);last=q
      if(walked<next)return
      const w=r(.82,1.24),[ox,on]=outward(line,i)
      next=walked+w*r(1.05,1.3)
      pillar(rock,new V(q[0]-ox*w*.94,0,-(q[1]-on*w*.94)),o.y-.14,24.8,w,new V(),r,.6,r(),r(.9,1.12))
      if(r()<.45)pillar(rock,new V(q[0]-ox*w*.8,0,-(q[1]-on*w*.8)),o.y-r(.8,2.6),24.8,w*.8,new V(),r,.8,r(),r(.92,1.1))
   })
}
// ------------------------------------------------------------------- roots
const spotOn=(road:Course,f:number,side=0)=>{
   const L=road.length,s=clamp(f)*L,p=road.at(s,side)
   if(f<0||f>1){const t=road.at(Math.min(L,s+.2)).sub(road.at(Math.max(0,s-.2))).setY(0).normalize();p.addScaledVector(t,(f-clamp(f))*L)}
   return p
}
// The body of a root that is walked on. `pad` shrinks it for a shoulder.
function limbBody(b:Draft,o:Limb,reachIn=.06,pad=0,round=true){
   const {road,half,thick}=o,n=Math.max(14,Math.round(road.length/.9)),line=[]
   for(let i=0;i<=n;i++){
      const f=mix(-reachIn,1+reachIn,i/n),p=spotOn(road,f),over=Math.max(-f,f-1,0)*road.length
      p.y-=thick+pad*.5+over*.42
      line.push(ring(p,thick-pad*.5,half*1.27-pad))
   }
   sweep(b,line,wood,round?{sides:18,divisions:n*3,cavity:.72,bend:.6,offset:half,initial:up,level:true,ribs:(a,v)=>1+(.03+.05*Math.max(0,-Math.cos(a)))*Math.sin(4*a+v*17)+.03*Math.sin(9*a-v*23)}:{sides:10,divisions:n,initial:up,level:true})
}
function twins(b:Draft,o:Limb,r:Dice,list:[side:number,low:number,thick:number,wave:number][]){
   for(const [side,low,thick,wave] of list){
      const phase=r(0,6),n=Math.max(12,Math.round(o.road.length/1.1)),line=[]
      for(let i=0;i<=n;i++){
         const f=mix(-.05,1.05,i/n),p=spotOn(o.road,f,side*(o.half*1.16)+wave*Math.sin(f*o.road.length*.5+phase)),over=Math.max(-f,f-1,0)*o.road.length
         p.y-=low+.16*Math.sin(f*o.road.length*.62+phase*1.7)+over*.5
         line.push(ring(p,thick*(1+.2*Math.sin(f*9+phase))))
      }
      sweep(b,line,wood,{sides:10,divisions:n*3,cavity:.6,bend:.5,offset:phase,ribs:(a,v)=>1+.14*Math.sin(3*a+v*19)})
   }
}
// A half pipe worn smooth by rain, with a lip on either side.
const profileOf:[number,number,number][]=[[-.15,-1.02,.4],[-.85,-.86,.45],[-1.27,-.32,.6],[-1.3,.2,.82],[-1.12,.42,1],[-.86,.33,1],[-.55,.1,.9],[-.2,.01,.82],[.2,.01,.82],[.55,.1,.9],[.86,.33,1],[1.12,.42,1],[1.3,.2,.82],[1.27,-.32,.6],[.85,-.86,.45],[.15,-1.02,.4],[-.15,-1.02,.4]]
export function slideBody(b:Draft,lean=0){
   const L=slide.length,n=Math.round(L/.42),first=b.count,p=new V(),c=new T.Color()
   for(let i=0;i<=n;i++){
      const f=i/n,s=f*L,end=smooth(1.2,0,s),tip=smooth(L-1.4,L,s)
      profileOf.forEach(([x,y,ao],k)=>{
         const w=(1+.07*Math.sin(s*.7+k*.9))*(1-.16*tip),low=y<0?1-.55*tip:1
         slide.at(s,x*w-Math.sign(x)*lean,p)
         // It leaves the ledge level with the turf. The lips rise after that.
         p.y+=y*(y>0?smooth(.6,3.4,s):low)+(Math.abs(x)>.7&&y>0?.09*Math.sin(s*.9+x*2)*smooth(2,4,s):0)-end*.05-.36*smooth(2.35,1.5,s)
         b.point(p,c.copy(wood).lerp(pale,y>0&&Math.abs(x)<.9?.75:.2),k*.5,s,ao,s*.2,.12*Math.abs(x))
      })
   }
   b.join(first,profileOf.length-1,n,true)
   for(const at of [first,first+n*profileOf.length]){const k=b.count;for(let i=0;i<profileOf.length;i++)b.point(new V().fromArray(b.p,3*(at+i)),wood,0,0,.6);for(let i=1;i<profileOf.length-2;i++)b.triangle(k,k+i,k+i+1)}
}
export function stumpBody(b:Draft,r:Dice){
   loft(b,[[24.2,3.1,3.1],[26,2.75,2.75],[27.4,2.5,2.5],[29.4,2.34,2.34],[31.4,2.26,2.26],[33.1,2.26,2.26],[33.5,2.2,2.2],[33.56,2,2]],wood,{segments:44,steps:4,origin:new V(sx,0,-sn),
      deform:(p,a,y)=>{const k=1+.055*Math.sin(5*a+y*.5)+.035*Math.sin(9*a-y*.9)+.1*smooth(29,25,y)*Math.sin(4*a+1);p.x*=k;p.z*=k},mask:(a,y)=>[.62+.3*smooth(26,30,y)+.1*Math.sin(5*a+y*.5),.6,.4]})
   for(let i=0;i<7;i++){
      const a=i*TAU/7+r(-.2,.2),d=new V(Math.sin(a),0,Math.cos(a)),at=new V(sx,0,-sn)
      sweep(b,[ring(at.clone().addScaledVector(d,1.7).setY(28.1),.46),ring(at.clone().addScaledVector(d,2.5).setY(26.5),.42),ring(at.clone().addScaledVector(d,3.7).setY(25.1),.28),ring(at.clone().addScaledVector(d,5).setY(24.2),.14)],wood,{sides:9,divisions:14,cavity:.5,bend:.6,ribs:(q,v)=>1+.12*Math.sin(3*q+v*6)})
   }
}
// Low roots that crawl over the ground. Nobody trips over them.
function creepers(b:Draft,r:Dice){
   for(let i=0;i<34;i++){
      let d=i<14?strands[i%7]+r(-6,6):r(0,360),q=i<14?7.4:wall(d,28)-.2,way=i<14?1:-1
      const line=[],w=r(.1,.24),n=Math.round(r(6,11)),side=r(-3,3)
      for(let k=0;k<=n;k++){
         const [x,m]=polar(d,q),y=ground(x,m)
         if(depth(x,m)>.4&&k>1)break
         line.push(ring(new V(x,y+w*.12*Math.sin(k*2+i)-w*.35,-m),w*(1-k/n)**.7+.02))
         q+=way*r(.6,1);d+=side*r(.4,1.5)+r(-3,3)
      }
      if(line.length>3)sweep(b,line,wood,{sides:8,divisions:line.length*4,cavity:.55,bend:.5,offset:i,ribs:(a,v)=>1+.14*Math.sin(3*a+v*9)})
   }
}
// Boulders on the floor: bearing, reach, size, height.
export const rocks:[number,number,number,number][]=[[64,15.6,1.3,1.1],[72,14.4,.7,.5],[128,15.2,1.5,1.3],[137,13.7,.8,.6],[24,15.9,1.1,.9],[151,10.6,1,.7],[300,15.5,1,.6],[112,8.9,.8,.5],[47,8.4,.7,.45]]
function boulders(b:Draft,r:Dice){
   for(const [d,q,size,tall] of rocks){
      const [x,n]=polar(d,q),y=ground(x,n),at=new V(x,0,-n),t=r(0,TAU)
      pillar(b,at,y+tall*1.05,y-.5,size*.58,new V(Math.cos(t)*.1,0,Math.sin(t)*.1),r,.9,r(),r(1,1.14))
      for(let i=0;i<6;i++){const a=t+i*TAU/6+r(-.2,.2),k=i%3;pillar(b,at.clone().add(new V(Math.cos(a)*size*[.5,.62,.78][k],0,Math.sin(a)*size*[.5,.62,.78][k]*.88)),y+tall*[.76,.5,.24][k]*r(.88,1.14),y-.5,size*[.4,.33,.2][k],new V(-Math.cos(a)*.12,0,-Math.sin(a)*.12),r,.9,r(),r(.94,1.12))}
   }
}
// The room's own scenery. Everything in it stands still.
export function cavern(u:Fields){
   const root=new T.Group(),r=rng(6021),stone=new Draft(),shellRock=new Draft(),limb=new Draft(),vaults=new Draft(),turf=new Draft(),wet=new Draft(),shelves=new Draft(),stubs=new Draft(),boughs=new Draft(),fine=new Draft()
   root.name='Root Hollows'
   shell(shellRock);blocks(stone,r);vault(vaults,r);rootlets(fine,r)
   floor(turf,wet)
   for(const o of ledges)shelf(o,shelves,stone,r)
   for(const o of limbs)if(!o.needs)limbBody(limb,o,o.id==='spiral'?.02:.07)
   twins(limb,limbs[0],r,[[-1,.5,.42,.14],[1,.62,.34,.2],[1,1.15,.3,.3],[-1,1.35,.26,.3]])
   twins(limb,limbs[1],r,[[-1,.34,.26,.16],[1,.42,.22,.2]]);twins(limb,limbs[2],r,[[-1,.4,.24,.2],[1,.34,.26,.16]])
   twins(limb,limbs[3],r,[[1,.5,.22,.1]])
   slideBody(boughs)
   stumpBody(stubs,rng(77))
   creepers(fine,r);boulders(stone,rng(78))
   const wood1=bark(u),rock=cliff(u,{cave:true}),earth=humus(u)
   const trunk=pillarOfRoot(rng(88))
   root.add(shellRock.mesh(rock,'Hall'),stone.mesh(rock,'Hall blocks'),vaults.mesh(wood1,'Ribs'),trunk.mesh(wood1,'Taproot'),limb.mesh(wood1,'Hollow roots'),boughs.mesh(wood1,'Slide'),stubs.mesh(wood1,'Stump'),fine.mesh(wood1,'Rootlets'),
      turf.mesh(earth,'Hall floor'),shelves.mesh(earth,'Shelves'),wet.mesh(rock,'Pool bed'))
   return root
}

// The same hall for shoulders: smooth, and nothing juts out of it.
export function hallBodies(){
   const root=new T.Group(),plain=new T.MeshBasicMaterial({side:T.DoubleSide}),add=(b:Draft,name:string)=>{const m=b.mesh(plain,name);root.add(m)}
   const w=new Draft(),cols=120,rows=26,p=new V()
   for(let j=0;j<=rows;j++)for(let i=0;i<=cols;i++)w.point(shellAt((i%cols)*360/cols,j/rows,p,.05),white)
   for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){
      const k=j*(cols+1)+i,m=k+cols+1,q=(o:number)=>doorway(w.p[3*o],-w.p[3*o+2],w.p[3*o+1])
      if(q(k)&&q(k+1)||q(m)&&q(m+1)||q(k)&&q(m)||q(k+1)&&q(m+1))continue
      w.quad(k,k+1,m+1,m)
   }
   add(w,'Hall wall')
   // The rest of the wall round the way in, right up to its frame.
   const f=new Draft(),{x,y,wide,high,to}=vestibule,z=-(to-.55),quad=(x0:number,x1:number,y0:number,y1:number)=>{const k=f.count;for(const [a,b] of [[x0,y0],[x1,y0],[x1,y1],[x0,y1]])f.point(new V(a,b,z),white);f.quad(k,k+1,k+2,k+3)}
   quad(x-wide-2.6,x-wide-.02,y-1.5,y+5.4);quad(x+wide+.02,x+wide+2.6,y-1.5,y+5.4);quad(x-wide-.02,x+wide+.02,y+high-.1,y+5.4)
   add(f,'Hall face')
   const v=new Draft(),r=rng(6021);{const skip=new Draft();blocks(skip,r)}
   vault(v,r);add(v,'Hall ribs')
   add(pillarOfRoot(rng(88)),'Hall taproot')
   const side=new Draft()
   for(const o of ledges){
      const line=brink(o),first=side.count
      for(const h of [24.6,o.y-1.2,o.y-.2])line.forEach((q,i)=>{const [ox,on]=outward(line,i),out=h>o.y-.5?-.12:-.02;side.point(p.set(q[0]+ox*out,h,-(q[1]+on*out)),white)})
      side.join(first,line.length-1,2)
      // A lid under the turf, so that nobody jumps up through a ledge.
      const lid=side.count,c=Math.round((o.a1-o.a0)/3)
      for(const e of [0,.5,1])for(let i=0;i<=c;i++){const d=mix(o.a0+1.2,o.a1-1.2,i/c),[a,b]=polar(d,mix(o.r0+1.7,wall(d,o.y)+.4,e));side.point(p.set(a,o.y-.34,-b),white)}
      side.join(lid,c,2)
   }
   add(side,'Ledge sides')
   const l=new Draft()
   for(const o of limbs)if(!o.needs)limbBody(l,o,.05,.2,false)
   add(l,'Root bodies')
   const g=new Draft(),L=slide.length,n=Math.round(L/.8)
   for(let i=0;i<=n;i++)for(const [a,b] of [[-.7,-.94],[-1.2,-.3],[-1.16,.16],[1.16,.16],[1.2,-.3],[.7,-.94],[-.7,-.94]]){slide.at(L*i/n,a,p);const s=L*i/n;p.y+=b<0?b*(1-.5*smooth(L-1.4,L,s)):mix(-.16,b,smooth(1.9,3.6,s));g.point(p,white)}
   g.join(0,6,n);add(g,'Slide body')
   const t=new Draft();stumpBody(t,rng(77));add(t,'Stump body')
   const c=new Draft();boulders(c,rng(78));add(c,'Hall boulders')
   root.updateMatrixWorld(true)
   return root
}
