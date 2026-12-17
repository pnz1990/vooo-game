import './style.css';
import * as T from 'three';
import {Hero,contact,type Motion} from './vooo';
import {Ocean} from './water';
import {Light} from './light';
import {Wilds} from './grove';
import {Space} from './collision';
import {ground,start,sites,at,cos,sin} from './land';
import {vector} from './forms';

const renderer=new T.WebGLRenderer({canvas:document.querySelector('canvas')!,antialias:true,powerPreference:'high-performance'});
renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFShadowMap;
renderer.setSize(innerWidth,innerHeight,false);
const scene=new T.Scene(),camera=new T.PerspectiveCamera(54,innerWidth/innerHeight,.055,800);
const space=new Space(),light=new Light(scene),wilds=new Wilds(scene,space),ocean=new Ocean(scene),hero=new Hero(scene),shadow=contact(scene);
const m:Motion={pos:vector(),yaw:Math.PI,vy:0,speed:0,phase:0,onGround:true,swimming:false,glide:false,climb:false,guard:false,attack:0,hurt:0,items:[]};
const ui=document.querySelector('main')!;
ui.innerHTML='';
const loadTime=performance.now();
function shot(name:string){
  const s=sites[name.startsWith('island')?Number(name.slice(6)):0],p=name.startsWith('island')?at(s,0,43):{...start};
  if(name==='water'||name==='dive'){p.x=32;p.z=9}
  const t=3;
  m.pos.set(p.x,ground(p.x,p.z),p.z);m.yaw=s.yaw+Math.PI;
  if(name==='water')m.pos.y=-.76;
  if(name==='dive')m.pos.y=-3.5;
  let dx=0,dy=3.23,dz=6.4,aim=1.53;
  if(name==='title'){dx=-2;dz=5;dy=1.76;aim=1.46;m.yaw=-.67}
  if(name==='hero'){dx=-.5;dz=2.35;dy=1.09;aim=.94;m.yaw=.21}
  if(name==='water'||name==='dive'){dy=1.72;aim=.84}
  camera.position.set(p.x+dx+dz*sin(s.yaw),m.pos.y+dy,p.z+dz*cos(s.yaw));
  camera.lookAt(p.x+(name==='title'?-1.45:0),m.pos.y+aim,p.z);
  hero.update(m,t,1,name==='hero');shadow(m.pos);
  wilds.update(p.x,p.z,true);ocean.update(m.pos,t);
  light.update(camera,m.pos,t,name==='night'?0:name==='sunset'?17.89:10,name==='storm'?1:0,0,0);
  ocean.reflect(renderer,scene,camera,name==='water');
  renderer.render(scene,camera);
  return {loadTime,calls:renderer.info.render.calls,tri:renderer.info.render.triangles,geo:renderer.info.memory.geometries}
}
if(import.meta.env.DEV&&location.search.includes('qa'))Object.assign(window,{qa:{shot}});
else shot('title')
