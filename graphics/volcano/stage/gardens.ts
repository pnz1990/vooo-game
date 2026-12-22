import {V,clamp,fbm,mix,smooth} from '../../src/math'
import {Course,sample} from '../../berry/stage/course'

// Survey of the islands between Berry and the old road. Coordinates are
// east, north and elevation. A deck is a walkable surface above an empty
// ravine. It must never be baked into the stone below.
export const landing=new V(-41.92,21.29,103.18)
export const lookout=new V(-41.5,23.44,109)
export const landingView={yaw:.0331,pitch:.10548,fov:40.93}
export const gardenLane=new Course([
   [-41.92,-103.18,21.29],[-39.74,-103.67,20.93],[-37.6,-102.64,20.74],[-36.32,-99.84,20.64]
],.51)
export const market=new Course([
   [-24.9,-76.82,18.74],[-20,-74.1,18.95],[-18.86,-71,19.19],[-20.76,-68,19.52],[-24.1,-65.4,19.87]
],.57)
export const middle=new Course([
   [-34.7,-55.2,14.23],[-36.9,-53.6,14.4],[-38.5,-52.1,14.51],[-40.9,-51.9,14.6]
],.48)
export const duskPath=new Course([
   [-62.6,-47.5,17.1],[-64.9,-47.1,17.36],[-67.1,-45.62,17.96],[-69.42,-45.65,18.03],
   [-69.94,-47.23,17.69],[-67.84,-49.59,17.14]
],.45)
export const foundryLane=new Course([
   [-11.6,-26.6,11.6],[-8.4,-24.6,11.41],[-7.46,-21.3,10.4],[-9.1,-18.3,9.23],
   [-7.14,-14.71,8.14],[-3.1,-12.51,7.37],[-.6,-9,6.41],[0,-6.9,6]
],.68)

function bridge(knots:[number,number,number][],half:number,trestles:boolean){
   const road=new Course(knots,.39)
   const x=knots.map(k=>k[0]),n=knots.map(k=>k[1])
   return {road,half,trestles,west:Math.min(...x)-3,east:Math.max(...x)+3,south:Math.min(...n)-3,north:Math.max(...n)+3}
}
export const orchardBridge=bridge([
   [-36.32,-99.84,20.64],[-35.13,-95.64,19.88],[-35.11,-89.84,19.01],[-34.46,-86.91,18.57],
   [-32.9,-83.81,18.28],[-29.1,-80.05,18.39],[-24.9,-76.82,18.74]
],1.423,true)
export const orchardSwing=bridge([
   [-40.9,-51.9,14.6],[-44.54,-51.34,13.98],[-48.65,-50.1,14.7],[-52.72,-49.58,16.02]
],1.263,false)
export const spans=[orchardBridge,orchardSwing]
export const highPath=[gardenLane,orchardBridge.road,market]
export const bellPath=[middle,orchardSwing.road]
export const gardenRoads=[...highPath,...bellPath,duskPath,foundryLane]
export function lookAcross(road:Course,station:number,out:V){
   const chain=highPath.includes(road)?highPath:bellPath.includes(road)?bellPath:undefined
   if(!chain)return
   const next=chain[chain.indexOf(road)+(station<0?-1:1)]
   if(!next)return
   return next.at(station<0?next.length+station:station-road.length,0,out)
}

// Anchor, radii and the height of the cap. The lower spur nearest each
// bridge gives its first two planks a firm footing.
type Bluff=[x:number,n:number,w:number,d:number,y:number]
export const heads:Bluff[]=[
   [-40.5,-108.5,9.7,7.72,20.93],[-42,-104.7,3.1,3.09,21.25],[-36.42,-103.9,4.91,5.33,20.64],
   [-19.5,-70.1,9.6,10.94,18.78],[-24,-67.1,6.31,6.31,19.95],[-13.8,-64,5.6,7.13,20.3],
   [-36.8,-52.9,6.67,6.8,14.4],[-40.4,-53.87,3.1,3.4,14.65],
   [-54.2,-49.1,3.43,3.24,16.17],
   [-67.5,-46,6.41,7.7,17.16],[-70,-43,5.2,5.6,18.3],[-75.7,-39.8,4.74,5.9,21.9],
   [-9.6,-25.8,6.4,5.66,11.3],[-6.8,-20.7,5.06,5.84,9.9],[-3.1,-13.1,7.19,6.64,7.4],
   // Unwalked edges all around the gorge. Drops from their lips feed
   // the open lava below the trestles.
   [-53.6,-90.4,6.45,5.54,21.7],[-58.7,-84,5.8,9.67,22.7],[-65.6,-73.1,8.35,9.18,26.83],
   [-61,-66,5.13,5.71,24.6],[-75.4,-68.7,9.54,7.54,25.22],[-86.9,-95.5,21.4,15.4,30.6],
   [-76,-14,17.6,11.4,14.1],[-88.3,-8,18.6,17.6,23.8],[-57.7,-24.5,7.34,6.37,11.1],
   [-36.9,-80.1,1.78,1.95,15.42],[-27,-39.4,3.7,3.7,9.58],[-23.1,-26.5,2.1,2.37,7.27],
   [-2.7,-56.4,7.2,8.26,28.1],[-5,-49.4,6.4,8.13,24.5],[8.4,-47.9,10.7,9.9,24.2],
   [6.3,-38,10.6,11.9,16.69],[4,-19,8.2,8.79,13.46],[25.1,-28.3,17.3,19.61,20.88],
   [46.3,-42.7,16.79,21.6,28.82],[10,-100,15.35,13.67,23.4],[2,-91.6,12.3,12.53,19.21],
   [-15.21,-126.1,15.81,16.3,18.76],[-29.2,-149.5,16.52,15.5,32.1],[-63.25,-149.1,10.1,17.36,31.4]
]
const point=sample()
function track(n:number){
   return n< -96?gardenLane:n< -59?market:n< -44?middle:foundryLane
}
export function verge(x:number,n:number){
   if(x< -60&&n> -53&&n< -40)return duskPath.near(x,n,point).distance-.854
   if(n< -95||n> -82&&n< -59||n> -59&&n< -44&&x> -44||n> -34&&x> -18)
      return track(n).near(x,n,point).distance-(n< -96?.694:1.06)
   return 9
}

// A perched caldera catches the twin falls. The breach in the south
// rim spills into the sea. Both the heat and the geometry use this lip.
export const bowl={x:-39,n:-66,w:18.6,d:12.7,y:11.6}
export function bowlRadius(x:number,n:number){
   const a=(x-bowl.x)/bowl.w,b=(n-bowl.n)/bowl.d
   return Math.sqrt(a*a+b*b)+.055*Math.cos(x*.51+n*.19)+.027*Math.cos(n*1.04-x*.119)
}
export function promontory(x:number,n:number){
   // Erosion bites into the sides, almost none onto the level caps.
   const big=fbm(x*.28+77,n*.24,3),grain=fbm(x*1.17-44,n*1.29,3)
   let h=-4
   for(const [cx,cn,w,d,y] of heads){
      const a=(x-cx)/w,b=(n-cn)/d
      if(Math.abs(a)>1.6||Math.abs(b)>1.6)continue
      const r=Math.sqrt(a*a+b*b)+(.39*big+.16*grain)/Math.min(w,d)
      const cut=smooth(.879,1.009,r)*(.55+.14*big)+.55*smooth(.987,1.27,r)
      const crown=y+.41*big+.167*grain+.36*Math.sin(.43*x+.221*n)*(1-smooth(.73,.94,r))
      h=Math.max(h,mix(crown,-4,clamp(cut)))
   }
   if(n< -47&&n> -85&&x< -14&&x> -65){
      const r=bowlRadius(x,n),cut=smooth(2.1,.64,Math.abs(x+41.3))*smooth(-73,-77,n)
      const lip=mix(9,12.48+big+grain*.5,smooth(.816,.996,r))-cut*1.59
      h=Math.max(h,mix(lip,-4,smooth(1.043,1.279,r)))
   }
   if(n< -104||n> -34&&x> -21||n< -42&&x> -46){
      const s=track(n).near(x,n,point),edge=n> -34?3.17:2.1
      // Coves on the bridge abutments and a continuous descent on the
      // final mainland. Leave empty air underneath the timber spans.
      const full=n> -34||n< -100||n< -58&&n> -76||n< -44&&n> -58
      const f=smooth(full?edge+.96:1.4,full?1.4:.4,s.distance)
      h=mix(h,s.y+.059*grain,f)
   }
   if(x< -60&&n> -54&&n< -40){
      const s=duskPath.near(x,n,point)
      if(h>12)h=mix(h,s.y+.043*grain,smooth(2.61,1.26,s.distance))
   }
   // Bring the last boards into the bank, with the rock just below
   // their top face. A few tenths of a metre can stop a running child.
   for(const span of spans){
      if(x<span.west||x>span.east||n<span.south||n>span.north)continue
      const s=span.road.near(x,n,point)
      const end=Math.min(s.station,span.road.length-s.station)
      const cap=smooth(span.half+1.97,span.half,s.distance)*smooth(3.4,1.56,end)
      h=mix(h,Math.min(h,s.y-.067),cap)
   }
   if(n< -100){
      const d=Math.hypot(x-landing.x,n+landing.z)
      if(x> -41.76&&x< -37.21){
         // A notch below the overlook opens the view to the first pool.
         const bank=smooth(-41.76,-40,x)*smooth(-37.21,-39.69,x)
         h-=3.13*bank*smooth(-102.88,-101.15,n)*smooth(.56,1.59,gardenLane.near(x,n,point).distance)
      }
      h=mix(h,landing.y+grain*.024,smooth(1.87,.76,d))
   }
   return h
}

export function edgeOfGardens(x:number,n:number){
   // A few metres outside each vertical lip, leaving space for jumps.
   let d=Math.min(Math.hypot((x+40.6)*.9,n+107)-9.13,
      Math.hypot(x+19.6,n+69.6)-12.48,Math.hypot(x+37.1,n+52.5)-8.24,
      Math.hypot(x+54.5,n+49.1)-6.2,Math.hypot(x+68.1,n+45.7)-9.21,Math.hypot(x+75.7,n+39.7)-6.2)
   if(n> -36)d=Math.min(d,foundryLane.near(x,n,point).distance-7)
   for(const s of spans)if(n>s.south-3&&n<s.north+3)d=Math.min(d,s.road.near(x,n,point).distance-4.67)
   return d
}

export function crossTimber(x:number,n:number){
   for(const s of spans){
      if(x<s.west||x>s.east||n<s.south||n>s.north)continue
      const p=s.road.near(x,n,point)
      if(p.distance<=s.half+.16)return p.y
   }
   return -Infinity
}
export function walkable(x:number,n:number,rock:number){
   return n< -45?Math.max(crossTimber(x,n),rock):rock
}
