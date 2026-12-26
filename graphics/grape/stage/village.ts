import * as T from 'three'
import {loft,oval} from '../../src/art/loft'
import {Draft} from '../../src/art/mesh'
import {ring,sweep} from '../../src/art/sweep'
import {celPaint} from '../../src/cast/paint'
import {lightStrings} from '../../src/environment/lightstring'
import {halfLog,logPaint} from '../../src/environment/logs'
import {cottage,type Cottage} from '../../src/environment/toadstool'
import {V,noise} from '../../src/math'
import type {Fields} from '../../src/render/field'
import {ground,village} from './land'

// Five houses that have grown in a ring, with their doors to the middle.
const rad=Math.PI/180
export interface House extends Cottage{x:number;n:number;y:number;yaw:number;r:number}
const house=(b:number,d:number,more:Cottage):House=>{
   const x=village.x+Math.sin(b*rad)*d,n=village.n+Math.cos(b*rad)*d
   return {x,n,y:ground(x,n)-.04,yaw:Math.atan2(village.x-x,-(village.n-n)),r:(more.radius??1.55)*1.25,...more}
}
export const houses:House[]=[
   house(354,10.4,{seed:3,radius:1.75,high:2.7,cap:3.5,roof:0x7b45a8}),
   house(40,10.6,{seed:5,radius:1.45,high:2.2,cap:2.8,roof:0xb04a78,door:0x3f7f8a}),
   house(88,10.8,{seed:8,radius:1.6,high:2.45,cap:3.1,roof:0x5a6fb4,door:0xb5573f,chimney:true}),
   house(262,10.8,{seed:11,radius:1.5,high:2.3,cap:3,roof:0xc07a3c,door:0x6a4a8a}),
   house(218,11,{seed:14,radius:1.35,high:2,cap:2.6,roof:0x8a50b4,door:0x5e8a4a,chimney:false})
]
export const nearHouse=(x:number,n:number)=>houses.reduce((d,o)=>Math.min(d,Math.hypot(x-o.x,n-o.n)-o.r),9)
/** The bench of those who know everything: the middle, and its seats. */
export const bench={x:village.x-.6,n:village.n+4.2,yaw:.42,high:.46}
export const seat=(i:number)=>{const s=(i-1)*1.22,c=Math.cos(bench.yaw),k=Math.sin(bench.yaw),x=bench.x+c*s,z=-bench.n-k*s;return new V(x,ground(bench.x,bench.n)+bench.high,z)}
export const pot={x:village.x+6.1,n:village.n-1.6}
export function village_(u:Fields){
   const solid=new T.Group(),light=new T.Group();solid.name='The village'
   for(const o of houses){const h=cottage(u,o);h.position.set(o.x,o.y,-o.n);h.rotation.y=o.yaw;solid.add(h)}
   const wood=new Draft(),iron=new Draft(),bark=new T.Color(0x7a573d)
   // Half a trunk on two stones.
   const y=ground(bench.x,bench.n),dir=new V(Math.cos(bench.yaw),0,-Math.sin(bench.yaw)),o=new V(bench.x,y,-bench.n)
   const L=2.05,seatOf=(e:number)=>o.clone().addScaledVector(dir,e*L).add(new V(0,bench.high,0));halfLog(wood,seatOf(-1),seatOf(1),{seed:4})
   for(const e of [-1,1])loft(iron,[[-.2,.32,.30],[.06,.31,.29],[.17,.26,.24],[.23,.12,.12]],0x8f8599,{origin:o.clone().addScaledVector(dir,e*1.3),segments:26,steps:3,deform:(p,a,y)=>{const k=1+.12*(noise(Math.cos(a)*2+e*3,Math.sin(a)*2+y*4)-.5);p.x*=k;p.z*=k}})
   // A pot over a small fire: there is always soup.
   const q=new V(pot.x,ground(pot.x,pot.n),-pot.n)
   loft(iron,[[.30,.05,.05],[.34,.40,.40],[.58,.56,.56],[.86,.50,.50],[.94,.56,.56],[.98,.55,.55],[.97,.47,.47],[.86,.45,.45],[.855,0,0]],0x4c4a5c,{origin:q,segments:26,steps:3,pigment:(c,_a,_y,v)=>{if(v>.93)c.set(0x9a4fc0)}})
   for(let i=0;i<3;i++){const a=i*2.09+.4,f=q.clone().add(new V(Math.cos(a)*.86,-.1,Math.sin(a)*.86));sweep(wood,[ring(f,.05),ring(q.clone().add(new V(-Math.cos(a)*.07,2.05,-Math.sin(a)*.07)),.04)],bark,{sides:7,divisions:4})}
   sweep(iron,[ring(q.clone().add(new V(0,1.96,0)),.014),ring(q.clone().add(new V(0,1.42,0)),.014)],new T.Color(0x3c3a48),{sides:5,divisions:2})
   sweep(iron,Array.from({length:13},(_,i)=>{const a=i/12*Math.PI;return ring(q.clone().add(new V(Math.cos(a)*.53,.94+.50*Math.sin(a),0)),.018)}),new T.Color(0x3c3a48),{sides:6,divisions:24})
   for(let i=0;i<7;i++){const a=i*.9,f=q.clone().add(new V(Math.cos(a)*.42,.05,Math.sin(a)*.42));sweep(wood,[ring(f,.06),ring(q.clone().add(new V(Math.cos(a)*.06,.18,Math.sin(a)*.06)),.045)],bark,{sides:7,divisions:3})}
   const embers=new Draft();for(let i=0;i<9;i++){const a=i*2.4,d=.05+.03*i;oval(embers,q.clone().add(new V(Math.cos(a)*d,.10,Math.sin(a)*d)),.09,.06,.09,0xff8a3a,{segments:8,steps:5})}
   for(let i=0;i<14;i++){const a=i/14*Math.PI*2;oval(iron,q.clone().add(new V(Math.cos(a)*.80,.04,Math.sin(a)*.80)),.15,.11,.13,0x8a8096,{segments:10,steps:6})}
   const paint=celPaint(u,'vec4 g_=texture(randomField,P.xz*1.3+P.y);base*=.80+.36*g_.r;rim=.24;'),log=celPaint(u,logPaint+'rim=.2;ao=A.x;')
   solid.add(iron.mesh(paint,'Pot and stones'))
   const fire=embers.mesh(celPaint(u,'add=C*(1.1+.5*sin(t*5.+P.x*30.));rim=0.;'),'Embers');fire.userData.noShade=true;light.add(fire)
   // From roof to roof.
   const top=(i:number,out=0)=>{const h=houses[i];return new V(h.x+(village.x-h.x)/11*(2.1+out),h.y+(h.high??2.35)+.85,-(h.n+(village.n-h.n)/11*(2.1+out)))}
   const pole=new V(village.x-4.6,village.y+4.5,-village.n-.4);sweep(wood,[ring(pole.clone().setY(1.6),.1),ring(pole,.07)],bark,{sides:9,divisions:4})
   solid.add(wood.mesh(log,'Bench, trestle and pole'))
   light.add(lightStrings(u,houses.map((_,i)=>[top(i),pole,.55] as const)))
   return {solid,light}
}
