import { ImprovedNoise } from 'three/addons/math/ImprovedNoise.js';
import type { MusicId } from '../../src/audio/audio';
import type { EnemyKind,ItemId,BossKind } from '../../src/sim/types';

export const tau = Math.PI*2;
export const {sin,cos,hypot,atan2,min,max,abs,sqrt} = Math;
export const clamp=(x:number,l=0,h=1)=>min(h,max(l,x));
export const mix=(a:number,b:number,t:number)=>a+(b-a)*t;
export function smooth(a:number,b:number,x:number){const t=clamp((x-a)/(b-a));return t*t*(3-2*t)}
export const damp=(a:number,b:number,k:number,dt:number)=>mix(a,b,1-Math.exp(-k*dt));
export const angle=(a:number,b:number)=>atan2(sin(b-a),cos(b-a));
export function random(seed:number){
  let s=seed|0;
  return ()=>{s=(Math.imul(1664525,s)+1013904223)|0;return (s>>>0)/4294967296}
}
const simplex=new ImprovedNoise();
export const noise=(x:number,z:number,f=1)=>simplex.noise(x*f,12.37,z*f);
export type Point={x:number,z:number}
export const dist=(p:Point,q:Point)=>hypot(p.x-q.x,p.z-q.z);
export type Site=Point & {id:number,name:string,keeper:string,boss?:BossKind,gear?:ItemId,
  music:MusicId,foes:EnemyKind[],grass:number,shade:number,rock:number,leaf:number,accent:number,
  altitude:number,peak:number,yaw:number};
function island(name:string,x:number,z:number,altitude:number,peak:number,yaw:number,
  grass:number,shade:number,rock:number,leaf:number,accent:number,music:MusicId,foes:EnemyKind[],
  keeper='',boss?:BossKind,gear?:ItemId){
  return {name,x,z,altitude,peak,yaw,grass,shade,rock,leaf,accent,music,foes,keeper,boss,gear}
}
export const sites:Site[]=([
  island('Berry Island',0,0,6,18,0,0x9dc655,0x548952,0x827677,0x74ad3d,0xff6472,'meadow',['pod','strawberry'],'Jan the Giant Strawberry','strawberry','shield'),
  island('Strawblaze Volcano',-157,-93,9,48,-.8,0xd88342,0x894746,0x604152,0xe45627,0xffb739,'ridge',['strawberry','zoomer'],'Speedy Strawberry Triplets','strawberry'),
  island('Cherry Sky Showdown',7,-182,23,36,.3,0xc1cf70,0x698e6c,0x817398,0xff9ea7,0xff638c,'peak',['cherry','zoomer'],'Cherry King Pitt','cherry','slingshot'),
  island('Banana Factory Mayhem',181,-140,9,19,1,0xbfad53,0x778147,0x706365,0xddaa27,0xffc449,'factory',['banana','pod'],'Bannamageddon','banana','sword'),
  island('Grape Jungle',183,31,10,30,2.8,0x62ab62,0x20635e,0x506369,0x208153,0xc484ff,'jungle',['grape','pod'],'Grapezilla','grape','windBoots'),
  island('Cotton Candy Caverns',120,197,6,25,3.55,0xcb90bd,0x8557a1,0x655887,0xfbb6e6,0x65f5ff,'caverns',['lolli','floss'],'Sir Floofalot','floof'),
  island('Marshmallow Mountains',-68,182,21,53,-2.5,0xfffff4,0xb5c8eb,0x817d9b,0xece8ff,0xff9365,'marshmallow',['mallo','floss'],'',undefined,'bubble'),
  island('Bubble Bottom Bay',-186,72,3,14,-1.1,0xf1d387,0x77bb7a,0x80696b,0x4db369,0xff8468,'bay',['crab','urchin','puffer'],'King Neptune Sponge','sponge'),
  island('Challenger Deep',-326,-33,-14,12,.2,0x34588c,0x19456e,0x353055,0x8767cf,0x39fedf,'deep',['angler','jelly','shrimp'],'Abyssal Great White','shark'),
  island('The Memory Rift',-312,-222,12,35,.5,0x96a4c9,0x514d87,0x55466d,0x94c1ec,0xffdc8d,'rift',[])
] as Omit<Site,'id'>[]).map((s,id)=>({...s,id}));
export function nearest(x:number,z:number){
  let best=Infinity,out=sites[0];
  for(const s of sites){const d=(x-s.x)**2+(z-s.z)**2;if(d<best){best=d;out=s}}
  return out
}
export function at(s:Site,x=0,z=0):Point{
  return {x:s.x+x*cos(s.yaw)+z*sin(s.yaw),z:s.z+z*cos(s.yaw)-x*sin(s.yaw)}
}
export function local(s:Site,x:number,z:number){
  x-=s.x;z-=s.z;return {x:x*cos(s.yaw)-z*sin(s.yaw),z:z*cos(s.yaw)+x*sin(s.yaw)}
}
export const start=at(sites[0],0,46);
export const arena=(s:Site)=>at(s,0,-34);
export const station=(s:Site)=>at(s,-4,27);
export const tablet=(s:Site)=>at(s,13,6);
export const treasure=(s:Site)=>at(s,-20,9);
export const peak=(s:Site)=>at(s,-39,-26);
export const bell=(s:Site,i:number)=>at(s,...([[-15,-7],[24,-12],[7,21]][i] as [number,number]));
export const seedAt=(s:Site,i:number)=>at(s,...([[-39,-26],[45,26],[-27,39]][i] as [number,number]));
export function path(x:number,z:number){
  const main=sin((z-45)*.106)*4+9*smooth(33,6,z)*smooth(-20,7,z);
  return min(abs(x-main),hypot(max(0,abs(x+6)-15),z-10-sin(x*.23)*2),hypot(max(0,abs(x)-22),z+9+cos(x*.16)*3))
}
function dome(x:number,z:number,rx:number,rz:number){return max(0,1-(x/rx)**2-(z/rz)**2)**2}
export function elevation(wx:number,wz:number){
  const s=nearest(wx,wz),{x,z}=local(s,wx,wz);
  const n=noise(wx,wz,.035),g=noise(wx,wz,.09),d=hypot(x,z);
  const shore=d+10*n+3*g+4*sin(atan2(x,z)*5);
  let h=s.altitude+3*n+g*.7+noise(wx,wz,.21)*.25;
  h+=s.peak*dome(x+39,z+26,34,39)+.48*s.peak*dome(x-44,z+34,23,33);
  h+=7*dome(x-38,z-27,20,21)+8*dome(x+29,z-39,18,22);
  if(s.id===0){
    h+=8*dome(x,z-48,28,24);
    h-=12*dome(x-32,z-5,17,22);
    h-=10*dome(x-57,z-9,30,11);
  }
  if(s.id===6)h+=24*dome(x,z+39,35,55);
  const a=hypot(x,z+34);
  h=mix(h,s.id===7?-6:s.id===6?46:s.altitude+1,smooth(25,13,a));
  if(s.id===7)h-=6*smooth(3,-15,z)*smooth(18,36,a);
  if(s.id===7)h-=6.5*dome(x-5,z+13,34,17)*smooth(12,20,a);
  if(s.id===8)h-=3*dome(x,z-5,40,36);
  if(s.id===1)h=min(h,39+n*3);
  const road=smooth(3,1,path(x,z))*smooth(55,46,d);
  h-=road*(.14+.45*g);
  return mix(h,-21+3*n,smooth(55,84,shore))
}

// Two triangles per square. The renderer, camera and feet sample exactly the same surface.
export const span=48, step=1.5, div=span/step;
const tiles=new Map<number,Float32Array>();
export function heights(i:number,j:number){
  const k=i*1000+j;
  let data=tiles.get(k);
  if(data)return data;
  data=new Float32Array((div+1)**2);
  for(let z=0;z<=div;z++)for(let x=0;x<=div;x++)
    data[z*(div+1)+x]=elevation(i*span+x*step,j*span+z*step);
  tiles.set(k,data);return data;
}
export function ground(x:number,z:number){
  const i=Math.floor(x/span),j=Math.floor(z/span),data=heights(i,j);
  const u=(x-i*span)/step,v=(z-j*span)/step;
  const a=min(div-1,Math.floor(u)),b=min(div-1,Math.floor(v)),k=a+(div+1)*b;
  const fx=u-a,fz=v-b,B=data[k+1],C=data[k+div+1];
  return fx+fz<1 ? data[k]*(1-fx-fz)+fx*B+fz*C : data[k+div+2]*(fx+fz-1)+(1-fx)*C+(1-fz)*B
}
export const floorAt=(p:Point)=>ground(p.x,p.z);
export function wave(x:number,z:number,t:number){
  return .13*sin(.45*x+.27*z+t*1.5)+.066*sin(-.43*x+.89*z+t*2.1)+.045*sin(1.24*x+.51*z-t*2.6)
}

export const bramble=at(sites[0],-6,38);
export const gift=at(sites[0],-.8,28);
export const seal=(s:Site)=>at(s,0,-21);
export const valve=(s:Site,i:number)=>at(s,(i?1:-1)*8,-34);
export const portal=(s:Site)=>at(s,s.id===6?0:5,-41);
export const route=(s:Site,i:number)=>{
  const a=i*tau/14;
  return at(s,31*cos(a),31*sin(a))
}
export const gearNames:Record<ItemId,string>={shield:'Acorn Shield',slingshot:'Slingshot',sword:'Thorn Sword',
  windBoots:'Wind Boots',bubble:'Protection Bubble',melodica:'Blue melodica'};
