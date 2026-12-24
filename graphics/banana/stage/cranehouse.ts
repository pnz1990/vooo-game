import * as T from 'three'
import {V} from '../../src/math'
import {ring,sweep} from '../../src/art/sweep'
import {quoins} from '../../src/environment/decks'
import {jamb,voussoirs} from '../../src/environment/walls'
import {brass,cream,dark,iron,type Smith} from './smith'
import {roofTop,upper} from './plan'

// The crane house stands at the end of the yard, straight ahead of whoever
// comes out of the great hall. So it has a gate worth looking at, two windows
// with shutters, and over it all the sign of the house.
const x0=13,x1=25,n=71.2,mid=19,along=new V(1,0,0),out=new V(0,0,1),up=new V(0,1,0)
const stones=[0xd9c497,0xcdb383,0xe3d3ab,0xc4a878] as const,teal=0x3f8379,frame=0x2f5f59
// A point on the front: along it, up, and out of the wall.
const p=(u:number,y:number,o=0)=>new V(mid+u,upper+y,-n+o)
export function craneHouse({slab,iron:s,board}:{slab:Smith;iron:Smith;board:Smith}){
   const tint=new T.Color(),shade=(c:number,k:number)=>tint.set(c).multiplyScalar(k).clone()
   for(const [x,k] of [[x0,-1],[x1,1]] as const)quoins(slab,x,n,upper+.02,roofTop-.62,k,-1,stones,{size:.55,every:.62,out:.12})
   // A course over the gate, and teeth of stone below the edge of the roof.
   slab.box(x0-.1,x1+.1,n-.16,n,upper+4.95,upper+5.18,0xd3bd8e,{skip:'n',soft:.07})
   for(let i=0;i<20;i++){const x=x0+.3+(x1-x0-.6)*(i+.5)/20;if(Math.abs(x-mid)>1.1)slab.box(x-.15,x+.15,n-.24,n,roofTop-.92,roofTop-.52,stones[i%4],{skip:'n',soft:.06})}
   // ------------------------------------------------------------- the gate
   const half=1.9,spring=2.75,rise=1.5,top=(u:number)=>spring+rise*Math.sqrt(Math.max(0,1-(u/half)**2))
   s.box(mid-half,mid+half,n-.03,n,upper,upper+spring+.6,0x20242a,{skip:'nb'})
   const planks=14
   for(let i=0;i<planks;i++){
      const w=2*half/planks,u=-half+w*(i+.5),h=Math.max(top(u-w*.5),top(u+w*.5))+.02,k=board.dice(.86,1.10)
      board.solid(p(u,h/2+.03,.07),along,up,out,w/2-.012,h/2-.03,.06,shade(teal,k),{soft:.03})
   }
   for(const side of [-1,1]){
      // Straps of iron that end in a curl, and a ring to pull at.
      for(const y of [.75,2.35]){
         s.solid(p(side*(half-.72),y,.15),along,up,out,.70,.075,.025,dark,{soft:.02})
         s.tube([p(side*.50,y,.15),p(side*.34,y+.05,.15),p(side*.26,y+.19,.15),p(side*.36,y+.28,.15),p(side*.45,y+.20,.15)],.034,dark,{turn:.05,sides:6,caps:true})
         for(const u of [.55,.95,1.35,1.72])s.drum(p(side*u,y,.15),p(side*u,y,.20),.04,brass,{sides:8})
      }
      const line:V[]=[];for(let i=0;i<=14;i++){const g=i/14*Math.PI*2;line.push(p(side*.24+Math.sin(g)*.13,1.42-.13+Math.cos(g)*.13,.18))}
      s.drum(p(side*.24,1.42,.12),p(side*.24,1.42,.20),.075,brass,{sides:12});s.tube(line,.024,brass,{turn:.04,sides:6,steps:1})
      jamb(slab,p(side*(half+.30),.02,.03),along,out,spring-.04,[.28,.19],stones,{every:.60,proud:.13})
      // Stones that keep the carts off the corners.
      slab.lathe(mid+side*(half+.52),n-.42,[[.30,upper],[.29,upper+.34],[.22,upper+.62],[.10,upper+.74],[0,upper+.76]],stones[1],12)
   }
   board.solid(p(0,2.1,.145),along,up,out,.05,2.02,.03,shade(frame,1),{soft:.02})
   voussoirs(slab,p(0,spring,.03),along,out,half+.02,rise+.02,stones,{many:13,thick:.56,deep:.40,key:1.4})
   slab.box(mid-half-.55,mid+half+.55,n-.75,n,upper+.002,upper+.05,0xb79f7c,{skip:'nb',soft:.03})
   // ------------------------------------------- two windows with shutters
   for(const c of [-4.15,4.15]){
      const w=.66,y0=1.55,y1=3.05,r=.55,arch=(u:number)=>y1+r*Math.sqrt(Math.max(0,1-(u/w)**2))
      s.box(mid+c-w,mid+c+w,n-.03,n,upper+y0,upper+y1+.2,0x20242a,{skip:'n'})
      for(const side of [-1,1]){
         const m=side*w/2,q=(u:number,y:number,o=.08)=>p(c+m+u,y,o)
         for(const u of [-w/2+.05,w/2-.05]){const h=arch(m+u)-.03;board.solid(q(u,(y0+h)/2),along,up,out,.05,(h-y0)/2,.045,shade(0xe0b04a,.96),{soft:.02})}
         for(let y=y0+.10;y<y1+r-.14;y+=.135){const edge=Math.min(w/2-.09,y<y1?9:w*Math.sqrt(Math.max(0,1-((y+.06-y1)/r)**2))-w/2);if(edge<-.12)break
            const a=side>0?-w/2+.09:-edge,b=side>0?edge:w/2-.09;if(b-a<.08)continue
            board.solid(q((a+b)/2,y,.075),along,new V(0,.86,.5),new V(0,-.5,.86),(b-a)/2,.066,.012,shade(0xe0b04a,board.dice(.80,.98)))}
      }
      for(const side of [-1,1])jamb(slab,p(c+side*(w+.20),y0,.03),along,out,y1-y0-.03,[.17,.14],stones,{every:.50,proud:.09})
      voussoirs(slab,p(c,y1,.03),along,out,w+.02,r+.02,stones,{many:9,thick:.36,deep:.30,key:1.35})
      slab.box(mid+c-w-.42,mid+c+w+.42,n-.30,n,upper+y0-.22,upper+y0,0xd3bd8e,{skip:'n',soft:.06})
      // Something green on the sill, in a box of its own.
      board.box(mid+c-.60,mid+c+.60,n-.34,n-.05,upper+y0,upper+y0+.26,0x8c5f3a,{soft:.03})
      for(let i=0;i<22;i++){const u=board.dice(-.52,.52),h=board.dice(.12,.34),g=board.dice(-.16,.16),z=board.dice(.12,.28),f=i%4===0
         sweep(board,[ring(p(c+u,y0+.22,z),.030),ring(p(c+u+g*.5,y0+.26+h*.7,z+.05),.046),ring(p(c+u+g,y0+.24+h,z+.12),.010)],shade(0x5f8f3a,board.dice(.8,1.25)),{sides:4,divisions:3})
         if(f)s.drum(p(c+u+g,y0+.25+h,z+.12),p(c+u+g*1.1,y0+.30+h,z+.14),.055,[0xf4d560,0xf08a6a,0xf3ead0][i%3],{sides:7,top:.07})}
   }
   // ------------------------------------- the sign, on a plate of enamel
   {
      const c=p(0,5.95,.10),disc=(r:number,a:number,b:number,colour:number)=>s.drum(c.clone().setZ(c.z+a),c.clone().setZ(c.z+b),r,colour,{sides:30})
      disc(.98,0,.12,frame);disc(.88,.05,.15,cream)
      const line:[number,number,number][]=[[-.52,.20,.03],[-.44,.02,.10],[-.24,-.18,.16],[.04,-.25,.18],[.32,-.14,.15],[.49,.10,.09],[.55,.30,.045]]
      sweep(s,line.map(([x,y,r])=>ring(c.clone().add(new V(x,y+.02,.17)),r,r)),new T.Color(0xf0b92e),{sides:8,divisions:16})
      s.drum(c.clone().add(new V(-.52,.22,.17)),c.clone().add(new V(-.57,.36,.17)),.04,0x6b4a24,{sides:7})
      for(const k of [-1,1])s.tube([p(k*.7,5.3,.08),p(k*1.25,5.36,.10),p(k*1.62,5.62,.10),p(k*1.5,5.95,.10),p(k*1.22,5.92,.10)],.045,iron,{turn:.12,sides:7,caps:true})
   }
}
