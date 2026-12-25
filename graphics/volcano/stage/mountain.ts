import {clamp,fbm,mix,noise,profile,smooth} from '../../src/math'
import {useLandscape,ground,type Landscape} from '../../src/world/land'
import {promontory,edgeOfGardens,verge,bowl,bowlRadius} from './gardens'
import {Course,sample} from '../../src/environment/course'

// One mountain. The trail winds once around it: the cinder slopes to the
// south, halls inside the southern flank, a steaming shoulder to the east,
// a mine under the north, and a rim road that turns in to the crater.
export const core={x:0,n:100}
export const floorOfCrater=30
export const ring={x:core.x,n:core.n,y:floorOfCrater,r:8.6}
export const moat={inner:10.3,outer:14.1,level:floorOfCrater-.92}
export const sea=1.35

const flank=[[0,30],[18.7,30],[20.6,36],[22.8,47],[25.4,53.4],[28,50.2],[32,43.2],[37.4,35.6],[43,31],[48.6,27.7],[53,22.6],
   [56.4,13.4],[59,10],[66,8.1],[80,5.4],[92,2.7],[112,-1.4],[400,-3]]

export const slopes=new Course([[0,-7,6],[1,0,6.2],[4,8,6.7],[3.4,14,7.1],[1,21,7.4],[-1,28.6,7.9],[0,34,8.5],[2.2,39.6,9.4],[3,43.6,9.9],[3,49,10]],.9)
export const westWay=new Course([[0,34,8.5],[-6,35.4,8.4],[-11.6,36.8,8.3],[-15,37.7,8.2]],.9)
export const eastWay=new Course([[0,34,8.5],[7.4,35.8,8.8],[13.4,37.4,9.1],[17.2,38.6,9.2]],.9)
export const shoulder=new Course([[37,69.6,22.3],[39.3,74,22.2],[41,79,22],[42.2,89,22],[42.6,99,22],[41.6,105.4,22.2],[37.8,111.2,22.4],
   [33,117.4,22.2],[28.4,123.6,21.8],[24.2,128.8,21.2]],.9)
export const rimRoad=new Course([[-25.8,133,20.3],[-29.4,127.8,21.7],[-31.6,121,23.6],[-32.2,114,25.7],[-31.1,106.6,28.2],[-28.2,100.8,30.7],[-24,98.4,32.2],[-19.8,98.8,31.2],[-15,100,30]],.9)
export const runs=[
   {path:new Course([[62,23,0],[34,20,0],[14,17.6,0],[4,17,0],[-8,17.8,0],[-34,14,0],[-62,11,0]],2),half:1.72,level:6.28},
   {path:new Course([[62,34,0],[34,31,0],[16,26.7,0],[1,25.4,0],[-10,26.2,0],[-34,25,0],[-62,27,0]],2),half:2.52,level:6.86}
]
// The gully on the western flank, crossed on a chain beneath an arch.
export const gully={from:107.4,to:113.5,x:-31.8,level:24.6}
export const lake={x:41.6,n:88.9,w:10.4,d:10.9,level:21.06}

const a=sample(),b=sample()
const near=(x:number,n:number,box:readonly [number,number,number,number])=>x>box[0]&&x<box[1]&&n>box[2]&&n<box[3]
const shelfOver=(h:number,y:number,d:number,half:number,reach:number)=>mix(y,h,smooth(half,half+reach,d))
export const inGully=(x:number,n:number)=>x> -42&&x< -24.6&&n>gully.from+.31*Math.sin(x*.9)&&n<gully.to+.28*Math.sin(x*.7+1)

// The skin of the mountain, before anything has been hollowed out of it.
export function skin(x:number,n:number){
   if(n< -12)return promontory(x,n)
   const dx=x-core.x,dn=n-core.n,r=Math.hypot(dx,dn)
   const west=smooth(.35,.92,-dx/Math.max(1,r)),north=smooth(.2,.87,dn/Math.max(1,r))
   const south=smooth(.42,.8,-dn/Math.max(1,r))
   let q=r*(1+.13*west*smooth(26,34,r)-.15*north*smooth(27,43,r))
   if(q>59)q=mix(q,59+(q-59)*.41,south*smooth(59,66,q))
   const steep=smooth(24,31,r)
   const large=fbm(x*.083+4,n*.083,3),small=fbm(x*.31,n*.29+9,3)
   q+=steep*(large*2.4+small*.62)
   let h=profile(flank,q,1,.9)
   h+=steep*(.9*large+.31*small)*smooth(100,70,q)
   if(r<24)h+=smooth(19,22,r)*(.8*small+1.3*large)
   if(r<18)h+=.03*small
   h=Math.max(h,mix(-6,h,smooth(132,104,q)))
   // Split the caldera into a pair of broken horns, with a saddle where
   // the southern spillway begins. The lava cut deep radial pleats into
   // the mantle. Keep enough rock over both the high gallery and the flue.
   if(r>19&&r<74){
      const sx=dx/r,sz=dn/r,along=dx-.204*dn
      const ridge=fbm(sx*17.43+r*.047,sz*17.43,4)
      const band=fbm(sx*6.68+32,sz*6.68-r*.035,3)
      const groove=1-Math.abs(ridge)
      const fold=(ridge*6.8+band*3.4+small*.68-groove*1.6)
      const shoulder=smooth(71,29,r)
      const shards=4.8*smooth(5,1,Math.abs(along-9))+5.9*smooth(6,1,Math.abs(along+8))
      const lip=47.5+shards-.94*Math.max(0,Math.abs(along)-10)-.173*Math.max(0,sz*18)
      const rim=Math.max(31.2,lip+.52*fold+small*.9)
      const toe=smooth(58,65,r)*south
      const seam=Math.max(0,1-Math.abs(dx+4+dn*.025)/5)
      const height=Math.min(h+fold*shoulder+.42*large,rim)+.32*large-2.6*seam*south
      const cap=Math.max(height,Math.min(h,30.86+.53*large))
      const stone=mix(h,cap,smooth(19.4,23,r)*smooth(63,49,r)*(1-toe))
      const spur=10.7*band+4.9*ridge+2.1*large
      h=stone+smooth(33,47,r)*smooth(73,55,r)*smooth(9,29,Math.abs(dx))*
         Math.max(0,spur+4.3-4.7*north)
   }
   // The cinder hill beside the trail is a small cone of its own.
   if(near(x,n,[-37,-8,24,56])){
      const d=Math.hypot(x+22.3,n-39.7)
      h=Math.max(h,mix(h,8.1+8.9*smooth(12.4,3.6,d+.7*small)+.35*small,smooth(14.5,10.2,d)))
   }
   // Lava runs keep their banks, wherever the plain falls away.
   if(near(x,n,[-64,64,6,41]))for(const run of runs){
      const t=run.path.near(x,n,a),bank=run.level+.66+.22*small
      if(t.distance<8)h=Math.max(h,mix(h,bank,smooth(8,4.4,t.distance)))
   }
   if(near(x,n,[-11,27,-20,57])){
      const s=slopes.near(x,n,a)
      const w=2.4+.4*Math.sin(s.station*.51)
      if(s.distance<12&&n<44.4)h=shelfOver(h,s.y+.05*small,s.distance,w,6.8)
      const e=eastWay.near(x,n,b)
      if(e.distance<9)h=shelfOver(h,e.y+.05*small,e.distance,2.2,3.4)
   }
   if(near(x,n,[-24,4,27,46])){
      const s=westWay.near(x,n,a)
      if(s.distance<6&&x> -14.2)h=shelfOver(h,s.y+.05*small,s.distance,1.9,3)
   }
   if(near(x,n,[-64,64,6,41]))for(const run of runs){
      const t=run.path.near(x,n,a),edge=run.half+.23*Math.sin(x*1.3+n)+.2*small
      if(t.distance<edge+.5)h=mix(run.level-1.5,h,smooth(edge-.12,edge+.42,t.distance))
   }
   // The shoulder is a ledge blown out of the eastern flank. Its outer
   // edge is a low lip, and beyond it the mountain drops to the plain.
   if(near(x,n,[18,66,58,138])){
      const s=shoulder.near(x,n,a)
      const width=s.station<9?5.4:s.station<37?9.8:mix(9.8,2.5,smooth(37,46,s.station))
      const outside=dx*(x-s.x)+dn*(n-s.n)>0
      if(s.distance<width+9){
         const base=s.y+.06*small
         const lip=outside?base+.9*smooth(width-.8,width+1,s.distance)-15*smooth(width+1.4,width+9,s.distance):
            shelfOver(h,base,s.distance,width-.6,2.6)
         h=outside&&s.station<38?mix(base,lip,smooth(width-1.2,width,s.distance)):outside?Math.max(shelfOver(h,base,s.distance,width-.4,2.4),0):lip
      }
      const l=Math.max(Math.abs((x-lake.x)/lake.w),Math.abs((n-lake.n)/lake.d))+.035*small
      const oval=Math.pow(Math.abs((x-lake.x)/lake.w)**4+Math.abs((n-lake.n)/lake.d)**6,.2)+.05*small
      if(l<1.1&&oval<1.08)h=mix(lake.level-1.6,h,smooth(.955,1.02,oval))
   }
   if(near(x,n,[-47,-11,90,141])){
      const s=rimRoad.near(x,n,a)
      const outside=dx*(x-s.x)+dn*(n-s.n)>0,base=s.y+.06*small
      const w=2.35+.3*Math.sin(s.station)
      if(s.distance<11&&r>16.4){
         if(outside&&s.station<33)h=mix(base,Math.min(h,base+.7-1.36*Math.max(0,s.distance-w-1)),smooth(w,w+1.1,s.distance))
         else h=shelfOver(h,base,s.distance,w,2.1)
      }
      if(inGully(x,n)&&s.distance<9.6)h=Math.min(h,gully.level-1.5+3.4*smooth(6.4,9.6,s.distance))
   }
   // The rim road runs down to the singing gate without a step.
   if(x> -21&&x< -13&&n>95&&n<103){
      const across=smooth(3.4,2.1,Math.abs(n-99.4))
      h=mix(h,mix(30.75,29.36,smooth(-19.4,-14.8,x)),across*smooth(-21,-19.4,x)*smooth(-13,-14.4,x))
   }
   // A ring of open lava keeps the arena apart until the song is played.
   if(r<18){
      const cause=smooth(1.36,1.92,Math.abs(dn))+(dx>0?1:0)
      const bed=smooth(moat.inner-.36,moat.inner+.3,r+.15*small)*smooth(moat.outer+.3,moat.outer-.32,r+.15*small)
      h=mix(h,moat.level-1.4,bed*clamp(cause))
   }
   return n< -6?mix(promontory(x,n),h,smooth(-12,-6,n)):h
}

// Capsule rooms, joined where they touch. Each has its own floor.
export interface Room {a:readonly [number,number];b:readonly [number,number];r:number;y:readonly [number,number];top:number}
export interface Hollow {
   readonly name:string
   readonly box:readonly [number,number,number,number]
   depth(x:number,n:number):number
   floor(x:number,n:number):number
   ceiling(x:number,n:number):number
   open?(x:number,n:number):boolean
}
const reach=(m:Room,x:number,n:number)=>{
   const dx=m.b[0]-m.a[0],dn=m.b[1]-m.a[1],l=dx*dx+dn*dn
   const f=l?clamp(((x-m.a[0])*dx+(n-m.a[1])*dn)/l):0
   return {d:Math.hypot(x-m.a[0]-f*dx,n-m.a[1]-f*dn)-m.r,f}
}
export class Warren implements Hollow {
   readonly box:readonly [number,number,number,number]
   constructor(readonly name:string,readonly rooms:Room[],readonly carve?:(x:number,n:number,y:number)=>number,readonly soft=.7){
      const e=(i:0|1,s:number)=>s*Math.max(...rooms.flatMap(m=>[s*m.a[i]+m.r+3,s*m.b[i]+m.r+3]))
      this.box=[e(0,-1),e(0,1),e(1,-1),e(1,1)]
   }
   private at(x:number,n:number){
      let one=Infinity,two=Infinity,y=0,z=0,c=0,e=0
      for(const m of this.rooms){
         const {d,f}=reach(m,x,n),level=mix(m.y[0],m.y[1],f)
         const arch=Math.sqrt(Math.max(0,1-((clamp(d+m.r,0,m.r+.7))/(m.r+.9))**2))
         const roof=level+m.top*(.47+.53*arch)
         if(d<one){two=one;z=y;e=c;one=d;y=level;c=roof}
         else if(d<two){two=d;z=level;e=roof}
      }
      const t=two===Infinity?1:.5+.5*clamp((two-one)/this.soft)
      return {d:one,y:mix(z,y,t),c:mix(e,c,t)}
   }
   depth(x:number,n:number){return this.at(x,n).d+.3*(noise(x*.71,n*.71+3)-.5)}
   floor(x:number,n:number){
      const y=this.at(x,n).y+.045*(noise(x*1.1,n*1.1)-.5)
      return this.carve?this.carve(x,n,y):y
   }
   ceiling(x:number,n:number){return this.at(x,n).c+.42*(noise(x*.62+7,n*.62)-.5)}
}

export const burrow=new Warren('The cinder cellar',[
   {a:[-9.6,36.3],b:[-17,38],r:1.95,y:[8.35,8.1],top:3.5},
   {a:[-22.3,39.7],b:[-22.3,39.7],r:5.3,y:[7.9,7.9],top:5.4}
])

// Three storeys of ledge wind up around the pool. The forge stands in the
// middle on a pillar, and its flue is the only way out through the vault.
export const hall={x:3,n:62,r:14.5,pool:8.9,pillar:4.1,level:8.2,forge:20.6,flue:2.5}
export const storeys=[10,15,20] as const
const deg=180/Math.PI
// Degrees walked clockwise from the door, as the sun goes.
export const bearing=(x:number,n:number)=>((Math.atan2(-(x-hall.x),-(n-hall.n))*deg)%360+360)%360
export function onHall(theta:number,r=11.7){
   const t=theta/deg
   return [hall.x-Math.sin(t)*r,hall.n-Math.cos(t)*r] as const
}
const pits=[[48,71],[101,134],[212,226],[241,255]]
function gallery(x:number,n:number){
   const r=Math.hypot(x-hall.x,n-hall.n)
   if(r<hall.pillar+.62)return mix(hall.forge,hall.level-1.6,smooth(hall.pillar,hall.pillar+.6,r))
   const t=bearing(x,n),edge=.55/Math.max(5,r)*deg
   const step=(at:number)=>smooth(at-edge,at+edge,t)
   let y:number=storeys[0]
   y=mix(y,storeys[1],step(182));y=mix(y,storeys[2],step(281));y=mix(y,storeys[0],step(335.5))
   for(const [from,to] of pits)y=mix(y,hall.level-1.5,step(from)*(1-step(to)))
   return mix(hall.level-1.6,y,smooth(hall.pool-.2,hall.pool+.5,r+.18*Math.sin(t*.21)+.12*Math.sin(t*.53)))
}
const porch:Room={a:[3,42.9],b:[3,48.6],r:2.55,y:[9.88,10],top:4.6}
const galleryHall:Hollow={
   name:'The Magma Halls',box:[-15,21,39,80],
   depth(x,n){return Math.min(Math.hypot(x-hall.x,n-hall.n)-hall.r+.5*(noise(x*.4,n*.4)-.5),reach(porch,x,n).d+.2*(noise(x*.7,n*.7)-.5))},
   floor(x,n){
      const r=Math.hypot(x-hall.x,n-hall.n)
      // Only the porch leaves through the wall. Everywhere else the ledge runs
      // right up to it, or a trench would open behind the upper storeys.
      const door=smooth(4.6,3.4,Math.abs(x-3))*(n<hall.n?1:0)
      return mix(gallery(x,n),mix(9.88,10,smooth(43,48,n)),smooth(hall.r-.9,hall.r+.2,r)*door)+.04*(noise(x,n)-.5)
   },
   ceiling(x,n){
      const r=Math.hypot(x-hall.x,n-hall.n)
      const dome=18.2+11.6*Math.sqrt(Math.max(0,1-(r/(hall.r+1.4))**2))+.7*(noise(x*.33,n*.33)-.5)
         // The south face is thin. The dome stoops, or it would open on the sky.
         -1.95*smooth(53.5,48.4,n)
      const tunnel=14.3-.16*(x-3)**2
      return mix(dome,tunnel,smooth(hall.r-.5,hall.r+.5,r))
   },
   open:(x,n)=>Math.hypot(x-hall.x,n-hall.n)<hall.flue
}

// The key chamber shares a mouth with the middle gallery. A tongue of
// solid rock reaches into the bowl so a missed jump never resets a lap.
export const organ={x:24,n:70.8,r:7.32,level:13.15}
const threshold:Room={a:[15.1,64.6],b:[19.3,64.6],r:1.98,y:[15,15],top:5.7}
const tongue:Room={a:threshold.b,b:[22.7,66.4],r:1.82,y:[15,15],top:6.6}
const keys=new Warren('The brass lung',[
   threshold,tongue,{a:[24,70.8],b:[24,70.8],r:organ.r,y:[15,15],top:12.4}
],(x,n,y)=>{
   const d=Math.hypot(x-organ.x,n-organ.n)
   const lip=Math.min(reach(tongue,x,n).d,reach(threshold,x,n).d)
   const wet=smooth(7.04,6.24,d)*smooth(-.24,.32,lip)
   return mix(y,organ.level-1.2,wet)
})
const sideRoom=(x:number,n:number)=>x>13.45&&n>61.7
export const halls:Hollow={
   name:galleryHall.name,box:[-15,35,39,82],
   depth(x,n){
      const d=galleryHall.depth(x,n)
      return sideRoom(x,n)?Math.min(d,keys.depth(x,n)):d
   },
   floor(x,n){
      if(!sideRoom(x,n))return galleryHall.floor(x,n)
      const f=smooth(.53,-.53,keys.depth(x,n)-galleryHall.depth(x,n))
      return mix(galleryHall.floor(x,n),keys.floor(x,n),f)
   },
   ceiling(x,n){
      if(!sideRoom(x,n))return galleryHall.ceiling(x,n)
      const f=smooth(16,17.74,x)*smooth(61.7,62.63,n)
      const roof=keys.ceiling(x,n)
      // Keep the low arch outside the old circle, including the full width
      // of the doorway where the original dome curves into rock.
      return mix(Math.max(galleryHall.ceiling(x,n),roof),roof,f)
   },
   open:galleryHall.open
}

export const crack={x:-11.4,n:148.2,level:17.1}
// Two metres into the last tunnel, square across it.
export const crucible={x:-14.38,n:138.24}
export const mine=new Warren('The Obsidian Mine',[
   {a:[25.6,127.2],b:[16,137],r:2.35,y:[21.1,19.4],top:4.4},
   {a:[16,137],b:[9.5,141.4],r:2.25,y:[19.4,18],top:4.3},
   {a:[4,143],b:[4,143],r:6.7,y:[18,18],top:10.6},
   {a:[8,146.4],b:[14.6,150],r:1.95,y:[18,15.3],top:3.5},
   {a:[14.6,150],b:[18.4,152.4],r:1.95,y:[15.3,13.5],top:3.5},
   {a:[20.6,153.4],b:[20.6,153.4],r:4.1,y:[13.4,13.4],top:4.6},
   {a:[-.6,135.9],b:[-7.6,130.3],r:2.15,y:[23.1,23.4],top:4.1},
   {a:[-10.2,128.7],b:[-10.2,128.7],r:3.3,y:[23.4,23.4],top:4.5},
   {a:[-1.4,146.2],b:[-6.4,148.2],r:2,y:[18,18.6],top:4},
   {a:[-9,148.5],b:[-15.6,149.2],r:3.5,y:[18.6,18.6],top:5.4},
   {a:[-1.6,140.9],b:[-12.4,139.2],r:2.2,y:[18,18.5],top:4.3},
   {a:[-12.4,139.2],b:[-26.4,132.4],r:2.3,y:[18.5,20.4],top:4.3}
],(x,n,y)=>{
   if(x> -15.8&&x< -7&&n>143&&n<154){
      const d=Math.max(Math.abs(x-crack.x)-2.65,0)
      return mix(crack.level-1.5,y,smooth(0,.4,d+.14*Math.sin(n*2.1)))
   }
   return y
},.62)

export const hollows:Hollow[]=[burrow,halls,mine]
export const roomAt=(x:number,n:number,margin=1)=>{
   for(const h of hollows){
      const [w,e,s,t]=h.box
      if(x>w&&x<e&&n>s&&n<t&&h.depth(x,n)<margin)return h
   }
}
// A vault is only roofed where there is rock enough above to carry it.
export function covered(h:Hollow,x:number,n:number,top=skin(x,n)){
   return !h.open?.(x,n)&&top>h.ceiling(x,n)+.42
}
export function relief(x:number,n:number){
   const top=skin(x,n),h=roomAt(x,n)
   if(!h)return top
   const d=h.depth(x,n),y=h.floor(x,n)
   return d<=0?y:mix(y,top,smooth(0,1,d))
}
export function indoors(x:number,n:number,y:number){
   const h=roomAt(x,n,.7)
   return !!h&&y<h.ceiling(x,n)&&covered(h,x,n)
}

// The level of open lava at a point in plan, or -Infinity on dry rock.
export function lava(x:number,n:number){
   if(n< -47&&n> -85&&x< -14&&x> -65&&bowlRadius(x,n)<1.034)return bowl.y
   const r=Math.hypot(x-core.x,n-core.n)
   if(r<moat.outer+.7&&r>moat.inner-.7)return moat.level
   if(x>16&&n>62&&Math.hypot(x-organ.x,n-organ.n)<organ.r+.1)return organ.level
   if(Math.hypot(x-hall.x,n-hall.n)<hall.r+.3)return hall.level
   if(Math.abs(x-crack.x)<3.2&&n>143&&n<154)return crack.level
   if(Math.abs(x-lake.x)<lake.w+1&&Math.abs(n-lake.n)<lake.d+1)return lake.level
   if(inGully(x,n)&&rimRoad.near(x,n,b).distance<9)return gully.level
   if(near(x,n,[-64,64,6,41]))for(const run of runs)if(run.path.near(x,n,b).distance<run.half+.7)return run.level
   return r>70?sea:-Infinity
}

export function trodden(x:number,n:number){
   if(n< -10)return verge(x,n)
   let d=n< -6?verge(x,n):9
   const add=(c:Course,w:number)=>{d=Math.min(d,c.near(x,n,a).distance-w)}
   if(near(x,n,[-10,24,-20,50])){add(slopes,1.24);add(eastWay,1)}
   if(near(x,n,[-24,2,30,44]))add(westWay,1)
   if(near(x,n,[18,56,60,136]))add(shoulder,1.35)
   if(near(x,n,[-40,-10,90,140]))add(rimRoad,1.2)
   if(Math.hypot(x-core.x,n-core.n)<18.6)d=Math.min(d,Math.hypot(x-core.x,n-core.n)-10)
   return d
}

// Where Vooo may walk. The drops around the ledges are real, so a fence
// a few steps outside each one is enough to hold the edge of the world.
const yards:Room[]=([
   [[0,-6.6],[2,22],8.8],[[1,22],[2,42],9.6],[[-8,36],[-20,39],5.4],[[6,37],[19,41],6.4],[[13,44],[23,47],7],
   [[7,14],[11.6,26],6.6],
   [[37.6,71],[41,80],9.4],[[42,80],[43,102],12.6],[[44,102],[38,111],9.6],[[38,111],[25,128],4.6],
   [[-25,133.6],[-31.6,121],4.4],[[-31.6,121],[-31.2,106],5],[[-31.2,106],[-24,98.4],4.6],[[-24,98.4],[-16,99.8],3.7]
] as const).map(([a,b,r])=>({a,b,r,y:[0,0],top:0}))
export function beyond(x:number,n:number){
   if(n< -14)return edgeOfGardens(x,n)
   let d=n<0?edgeOfGardens(x,n):Math.hypot(x-core.x,n-core.n)-19.6
   for(const m of yards)d=Math.min(d,reach(m,x,n).d)
   if(d>0){
      const h=roomAt(x,n,.95)
      if(h)return 0
   }
   return d
}

const land:Landscape={
   independent:true,
   sculpt:(x,n)=>relief(x,n),
   paint:(x,n)=>trodden(x,n),
   open:()=>true,
   woodland:[],
   crosslines:[[-330,9],[-110,1.12],[-80,.34],[-54,.24],[-45,.18],[-37,.24],[-14.5,.21],[20,.24],[56,.7],[70,3],[110,9],[330,0]],
   stations:[[-230,7],[-168,1.27],[-116,.38],[-108,.182],[-94,.424],[-83,.31],[-60,.256],[-40,.46],[-27,.275],[-14,.34],[10,.22],[50,.25],[78,.3],[96,.25],[156,.4],[166,2.4],[210,9],[400,0]]
}
export function raise(){useLandscape(land)}
export const level=(x:number,n:number)=>ground(x,-n)
