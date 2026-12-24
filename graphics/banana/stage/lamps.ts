import {depot,gates,loge} from './depot'
import type {Lamp as Source} from '../../src/render/lamps'
// Whatever gives light in here by itself. Drawn where it says so, and poured
// into the picture of the light by the same list.
export interface Lamp extends Source{kind?:'shade'|'bulkhead'|'fire'|'post';drop?:number;turn?:number;
   // On a wall that looks east or west: which way it sticks out.
   side?:1|-1
   // Under the floor of the hall, where it is never day.
   deep?:boolean;
   // In the sorting tower, which has a picture of its own light.
   tower?:boolean
   // Over the hall, where the third picture is.
   roof?:boolean;
   // In the round Shipping Hall behind the big gate.
   depot?:boolean}
const warm:[number,number,number]=[1,.60,.24],fire:[number,number,number]=[1.15,.42,.10],milk:[number,number,number]=[1,.78,.46]
export const lamps:Lamp[]=[]
const shade=(x:number,n:number,y:number,drop:number,power=13,reach=15)=>lamps.push({x,n,y,reach,power,ink:warm,kind:'shade',drop})
// Enamel shades on long cords, along both sides of the hall.
for(const x of [21,49,63,77,91,105])shade(x,14,27,17.4,16)
for(const x of [14,42,56,84,98])shade(x,-9,28.4,16.2,15)
shade(35,2,24.4,20.2,12);shade(28,-26,30.6,15.4,9,11);shade(41,-26,30.6,15.4,9,11)
const wall=(x:number,n:number,y:number,turn:number,power=6,reach=9)=>lamps.push({x,n,y,reach,power,ink:milk,kind:'bulkhead',turn})
wall(14.4,29.7,25.2,0);wall(23.3,29.7,24.6,0,4,8);wall(12.6,-29.7,24.6,Math.PI,5);wall(31,29.7,29.6,0,4,8)
for(const x of [44,58,72,86,100])wall(x,29.7,16.4,0,6,10)
for(const x of [62,76,90,104])wall(x,-29.7,17,Math.PI,6,10)
// The fires below the landing.
export const fires=[{x:27,n:-29,y:13.6},{x:33,n:-29,y:13.6},{x:39,n:-29,y:13.6}]
for(const f of fires)lamps.push({...f,n:f.n+2.2,reach:15,power:21,ink:fire,kind:'fire'})
// Somewhere down in the well something is always burning.
lamps.push({x:7.2,n:-6.4,y:16.4,reach:9,power:11,ink:fire})
// Along the stamping line, on the decks between the boilers, and down in the
// first room of the cellar.
for(const x of [75.3,87.7])shade(x,19.2,17.4,1,9,8);shade(97,19.2,16.8,1.6,11,9)
shade(77.4,1.4,25.6,6,9,9);shade(72,-7.6,30.8,8,8,9);shade(80.6,-8.6,38.6,4.6,9,10);shade(110.2,-3,26.8,16,11,12)
// Two at the big gate, on arms of their own.
for(const n of [-1.04,10.04])lamps.push({x:110.6,n,y:14.9,reach:11,power:9,ink:warm})
wall(50,-29.7,4.2,Math.PI,7,10);lamps.push({x:45.6,n:-18.6,y:2,reach:7,power:7,ink:fire,deep:true})
// Round the lake of syrup: small lights in a large dark place.
const low=(x:number,n:number,y:number,more:Partial<Lamp>,power=8,reach=12)=>lamps.push({x,n,y,reach,power,ink:milk,kind:'bulkhead',deep:true,...more})
const southWall={turn:Math.PI},northWall={},eastWall={side:-1 as const},westWall={side:1 as const}
for(const x of [44.4,55.8])low(x,-7.3,6.2,southWall,9,12)
for(const x of [30,72,93.6])low(x,-7.3,5.8,southWall)
for(const x of [39,61.8,73,96])low(x,29.1,4.2,northWall,9,13)
for(const n of [-2,20])low(107.7,n,5.4,eastWall)
for(const n of [-2.6,14,26])low(22.3,n,5.4,westWall)
low(50,-13.4,5.2,{kind:'shade',drop:1.6,ink:warm},11,11)
for(const [x,n,power] of [[72.4,23,11],[41,25,10],[98,23.6,11],[61,-3.6,9]] as const)low(x,n,9.6,{kind:'shade',drop:1.2,ink:warm},power,13)
low(59.8,-13.2,3.4,northWall,5,8);low(92,-14.2,3.6,northWall,6,9);low(97.2,-11,3.6,westWall,6,9);low(62.3,-20.6,5.4,westWall,6,11);low(50,-8.8,4.4,northWall,4,8)
// And a little light of its own round what the roots hold on to.
lamps.push({x:84,n:5.3,y:5.6,reach:7,power:7,ink:[.80,.95,.34],deep:true},{x:70.5,n:-18.5,y:2.2,reach:6,power:5,ink:[.72,.95,.36],deep:true})
// Out on the quay: lamps on the wall and on posts.
wall(15,31.4,24.8,0,8,12);wall(22.4,31.4,24.8,0,8,12);wall(31.6,31.4,28.6,0,8,12)
const lantern=(x:number,n:number,y:number,power=11,reach=13)=>lamps.push({x,n,y,reach,power,ink:warm,kind:'post'})
for(const x of [15.6,22.4])wall(x,71.05,25.3,Math.PI,6,10)
lantern(4,41.2,24.6);lantern(43,41,24.6);lantern(9.2,58,24.6);lantern(28.8,62,24.6);lantern(63,40,28);lantern(63,60,31.6);lantern(100,67,37.6);lantern(24.4,79.4,30.8)
// The sorting tower. Shades on long cords over every loft, a warm one by
// every door, and one that swings low over the letters.
{
   const hang=(x:number,n:number,y:number,drop:number,power=11,reach=13)=>lamps.push({x,n,y,reach:reach+1,power:power*1.05,ink:warm,kind:'shade',drop,tower:true})
   const by=(x:number,n:number,y:number,power=7,reach=9)=>lamps.push({x,n,y,reach,power:power*1.3,ink:milk,tower:true})
   hang(45,-50.6,45.6,4.6,12,14);hang(57,-50.6,45.6,4.6,12,14);hang(37.4,-62.6,50.2,3.4,11,12);hang(63.4,-61.4,50.6,.9,9,10)
   hang(62.8,-65,56.2,1.2,10,11);hang(62.8,-58,56.2,1.2,9,11);hang(50,-66.6,61.6,17,8,12);hang(43.4,-62,60.4,18,9,13);hang(56.6,-55.4,58.6,8,9,12)
   hang(50,-73.6,55.8,1.4,8,8);hang(37.4,-62,55.8,3,8,9);hang(50,-49.4,55.8,3,8,9)
   for(const x of [41.6,46.6,51.6,56.6])by(x,-76.6,61.4,7,8)
   hang(63.6,-68,61.6,16,9,11);hang(52,-57.6,74,4.6,11,13);hang(39,-57,75.4,3.2,9,13);hang(44,-71,76.6,2,10,13);hang(61.6,-73.4,78.2,.4,9,9)
   hang(43,-66,32.4,40,13,17);hang(58.6,-66.4,33.6,24,12,16);hang(57,-50.4,29.6,.6,7,7)
   hang(43.4,-67,86,14,14,18);hang(57,-54,86,14,14,18);by(50,-49.4,87,9,12)
}
// The Shipping Hall: a lantern on every bracket, one in the gateway, and one
// at each door.
{
   const put=(g:number,r:number,y:number,power:number,reach:number,ink=warm)=>lamps.push({x:depot.x+Math.sin(g)*r,n:depot.n+Math.cos(g)*r,y,reach,power,ink,depot:true})
   for(let i=0;i<12;i++)put(-Math.PI/2+(i+.5)*Math.PI/6,loge.r+.1,18.9,11,12)
   for(const o of gates)put(o.g,depot.r-1.5,16.2,7,9,milk)
   for(let i=0;i<6;i++)put(-Math.PI/2+(i+.5)*Math.PI/3,depot.r-1.6,23,4,9,milk)
   lamps.push({x:116.4,n:depot.n,y:16,reach:10,power:11,ink:warm,depot:true})
}
export const lampPosts=lamps.filter(o=>o.kind==='post')
