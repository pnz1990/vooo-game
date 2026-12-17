import {sites,at,station,treasure,tablet,arena,bramble,gift,bell,seedAt,route,seal,valve,portal,floorAt,gearNames,type Point,type Site} from './land';
import type {ItemId} from '../../src/sim/types';

export type Kind='bramble'|'lantern'|'chest'|'tablet'|'bell'|'seed'|'gem'|'seal'|'heart'|'valve'|'portal'|'well'|'memory';
export type Place=Point&{s:Site,kind:Kind,key:string,n:number,name:string,y:number,item?:ItemId};
export const places:Place[]=[];
export const key=(s:Site,k:Kind,n=0)=>s.id+'-'+k+'-'+n;
export const find=(s:Site,k:Kind,n=0)=>places.find(p=>p.key===key(s,k,n))!;
export const puzzles=[
  ['Wake the orchard','Dew bell','Petal bell','Sun bell'],
  ['Vent the crater','Cooling vent','Ember vent','Cinder vent'],
  ['Chime the sky bells','Low chime','Silver chime','High chime'],
  ['Restart the ovens','Flour wheel','Kneading wheel','Oven wheel'],
  ['Free the temple drums','Root drum','Vine drum','Canopy drum'],
  ['Light the crystal choir','Rose crystal','Sky crystal','Moon crystal'],
  ['Call to the peaks','Foothill horn','Ridge horn','Summit horn'],
  ['Guide the tide','Conch of foam','Conch of spray','Conch of pearls'],
  ['Follow the lanternfish','First light','Second light','Last light'],
  ['Gather the lost echoes','First Meadow','Quiet Factory','Shore of Light']
];
export const orders=[[2,0,1],[0,2,1],[0,1,2],[1,2,0],[2,1,0],[1,0,2],[2,0,1],[0,2,1],[2,1,0],[0,1,2]];
const offsets=[
  [[-15,-7],[24,-12],[7,21]],
  [[-29,-6],[21,-13],[5,22]],
  [[19,19],[33,-4],[-23,-8]],
  [[-14,-8],[25,19],[27,-13]],
  [[-32,-4],[29,-5],[5,23]],
  [[-17,-10],[18,20],[21,-12]],
  [[-24,1],[16,-17],[9,23]],
  [[-14,-18],[18,-21],[4,-10]],
  [[-16,-7],[26,-6],[6,23]],
  [[-14,14],[27,4],[-20,-12]]
];
export function puzzlePoint(s:Site,i:number){
  const [x,z]=offsets[s.id][i];
  return s.id===0?bell(s,i):at(s,x,z)
}
for(const s of sites){
  function add(kind:Kind,p:Point,name:string,n=0,item?:ItemId){
    places.push({s,kind,key:key(s,kind,n),name,n,item,x:p.x,z:p.z,y:floorAt(p)})
  }
  if(s.id===0){add('bramble',bramble,'Grandmother Bramble');add('chest',gift,gearNames.melodica,1,'melodica')}
  add('lantern',station(s),'Rest at lantern');
  if(s.gear)add('chest',treasure(s),gearNames[s.gear],0,s.gear);
  add('tablet',tablet(s),'Echo Tablet');
  add('seal',seal(s),s.id===9?'Listen to the Hush':s.id===6?'Sing to the peaks':'Memory seal');
  add('portal',portal(s),s.id===9?'Return home':'Ride the songwind');
  if(s.boss)add('heart',arena(s),'Heart Container');
  for(let i=0;i<3;i++){
    add('seed',seedAt(s,i),'Star Seed',i);
    add('bell',puzzlePoint(s,i),puzzles[s.id][i+1],i)
  }
  for(let i=0;i<14;i++)add('gem',route(s,i),'Gem',i);
  if(s.id===7)for(let i=0;i<2;i++)add('valve',valve(s,i),'Drain valve',i);
  add('well',at(s,-29,22),'Wishing spring');
}


// Resolve authored collectibles against the same generated solids the camera tests.
// A steep but visible hillside alone is not enough: leave room to stand next to the item.
export function seatFinds(space:import('./collision').Space){
  const clear=(x:number,z:number)=>{
    const y=floorAt({x,z});
    if(space.camera(x,y+.84,z))return false;
    let approaches=0;
    for(let i=0;i<12;i++){
      const a=i*Math.PI/6,px=x+Math.sin(a)*.9,pz=z+Math.cos(a)*.9;
      const h=floorAt({x:px,z:pz});
      if(Math.abs(y-h)<.91&&!space.camera(px,y+.81,pz)&&!space.camera(px,h+.45,pz))approaches++
    }
    return approaches>=7
  };
  for(const p of places){
    if(!['seed','well','gem'].includes(p.kind)||clear(p.x,p.z))continue;
    for(let i=0;i<380;i++){
      const r=.65*Math.sqrt(i+1),a=i*2.399963;
      const x=p.x+Math.sin(a)*r,z=p.z+Math.cos(a)*r;
      if(!clear(x,z)||places.some(q=>q!==p&&(q.x-x)**2+(q.z-z)**2<4))continue;
      p.x=x;p.z=z;p.y=floorAt(p);break
    }
  }
}
