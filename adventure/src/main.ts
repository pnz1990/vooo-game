import './style.css';
import * as T from 'three';
import {AudioEngine} from '../../src/audio/audio';
import {Hero,contact} from './vooo';
import {Ocean} from './water';
import {Light,air,type Weather} from './light';
import {Wilds} from './grove';
import {Space} from './collision';
import {start,sites,at,cos,sin,dist,clamp,ground,damp,local,smooth,type Point} from './land';
import {Architecture} from './architecture';
import {Actors} from './actors';
import {Game,decode,saveKey} from './game';
import {Follow} from './travel';
import {Interface} from './interface';
import {Controls} from './input';
import {score} from './music';
import {find,places,seatFinds} from './places';

const qa=import.meta.env.DEV&&location.search.includes('qa');
const canvas=document.querySelector('canvas')!;
const renderer=new T.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance'});
renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFShadowMap;
const scene=new T.Scene(),camera=new T.PerspectiveCamera(54,innerWidth/innerHeight,.055,800);
camera.userData.canvas=canvas;
const space=new Space(),light=new Light(scene),wilds=new Wilds(scene,space),ocean=new Ocean(scene),architecture=new Architecture(scene,space);
seatFinds(space);
const hero=new Hero(scene),shadow=contact(scene);
const engine=new AudioEngine();
function read(){try{return decode(localStorage.getItem(saveKey))}catch{return null}}
const game=new Game(space,{
  sound:(s,p)=>{
    const m=game.player.pos;
    const pan=p?clamp(((p.x-m.x)*cos(follow.yaw)-(p.z-m.z)*sin(follow.yaw))/12,-1,1):0;
    engine.play(s,{pan,volume:p?clamp(1.4-dist(m,p)/28,.11,1):.92})
  },
  chime:m=>engine.pip(m,.51),
  save:d=>{try{localStorage.setItem(saveKey,JSON.stringify(d))}catch{game.message('Saving unavailable in this browser.')}},
  warp:yaw=>{follow.yaw=yaw;follow.pitch=.24;follow.update(0,true);full=true},
  burst:(p,c)=>actors.burst(p,c),
  page:()=>{controls.reset();view.draw();score(game,engine)}
});
const actors=new Actors(scene,game),m=game.player,follow=new Follow(camera,m);
const view=new Interface(game,engine,document.querySelector('main')!);
const controls=new Controls(game,view,follow,act);
let full=true,weather:Weather|undefined,storm=0,elapsed=0,scale=1,lastMusic=-1;
function resize(){
  renderer.setPixelRatio(scale);renderer.setSize(innerWidth,innerHeight,false);
  camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix()
}
function quality(n:number){
  view.quality=n;scale=[.68,1,Math.min(1.5,devicePixelRatio)][n];
  renderer.shadowMap.enabled=n>0;resize();full=true
}
function title(){
  view.titleSave=read();game.warp(start);game.current=sites[0];game.page('title')
}
function act(id:string){
  const mode=game.mode;
  if(id==='begin'||id==='new'){
    if(id==='new'&&view.titleSave&&!confirm('Begin again and replace your saved journey?'))return;
    engine.unlock();game.start(id==='begin'?view.titleSave:null);game.persist()
  }else if(id==='title'){game.persist();title()}
  else if(id==='back'){
    if(mode==='title')return;
    if(mode==='play'){game.persist();game.page('pause')}
    else if(mode==='dialog')game.next(true);
    else if(mode==='concert')act('skip');
    else game.page('play')
  }else if(id==='skip'){
    if(mode==='dialog')game.next(true);if(mode==='concert')game.homecoming()
  }else if(id==='next')game.next();
  else if(id==='quality'){quality((view.quality+1)%3);view.draw()}
  else if(id==='sound'){
    view.muted=!view.muted;engine.setMuted(view.muted);view.draw()
  }else if(id==='use')game.use();
  else if(id==='orient'){
    const goal=game.fight.active?game.fight.keepers(game.fight.active).find(k=>k.hp>0)?.pos:game.goal();
    if(goal)follow.turnTo(goal)
  }else if(id==='map'||id==='journal')game.page(id);
  else if(id==='return'){game.respawn();game.page('play')}
  else if(id==='play'){
    if(game.save.items.includes('melodica'))game.playSong(game.current.id,'free');
    else{game.page('play');game.message('The blue melodica waits by Berry Island’s lantern.')}
  }else if(id==='demo')view.instrument.demo();
  else if(id==='mic')void view.instrument.toggleMic()
}

function compose(dt:number,snap=false){
  hero.root.visible=hero.pip.g.visible=true;
  const p=m.pos,title=game.mode==='title',playing=game.mode==='music'||game.mode==='concert';
  if(title){
    m.yaw=-.53;
    const swing=.41*sin(elapsed*.147);
    camera.position.set(p.x-1.14+swing,p.y+1.39+.096*sin(elapsed*.34),p.z+3.71);
    camera.lookAt(p.x-1.69,p.y+1.047,p.z);
    camera.fov=49;camera.updateProjectionMatrix()
  }else if(playing){
    const a=m.yaw-.32;
    camera.position.set(p.x+sin(a)*2.91,p.y+1.42,p.z+cos(a)*2.91);
    camera.lookAt(p.x,p.y+1.13,p.z)
  }else{
    follow.update(dt,snap);hero.root.visible=follow.distance>1.02
  }
}
function render(dt:number,override=false){
  const p=m.pos,s=game.current,t=elapsed;
  if(!override)compose(dt,full);
  const localP=local(s,p.x,p.z);
  const cave=s.id===5?smooth(30,17,Math.abs(localP.x))*smooth(28,9,localP.z)*smooth(-56,-40,localP.z)*smooth(24,16,p.y):0;
  const target=weather?weather==='clear'?0:1:s.id===6?.86:smooth(.79,.98,sin(game.time*.016-1.28));
  storm=damp(storm,target,1.2,full?100:dt);
  light.update(camera,p,t,game.mode==='title'?9.31:game.save.hour,storm,cave,clamp(game.resonance));
  wilds.update(p.x,p.z,full,[18,30,43][view.quality]);architecture.update(p.x,p.z,t);
  hero.update(m,t,full?1:dt,game.mode==='music'||game.mode==='concert'||game.mode==='dialog'&&!!game.lines[0].cue);
  hero.pip.g.lookAt(camera.position);shadow(p);
  actors.update(t,dt,storm);ocean.update(p,t);
  ocean.reflect(renderer,scene,camera,view.quality===2&&camera.position.y<19);
  renderer.render(scene,camera);full=false;view.hud(follow.yaw)
}
let previous=0,accum=0,running=!qa,frames=0,smoothed=16;
function frame(ms:number){
  if(!running)return;
  const delta=previous?(ms-previous)/1000:.016;
  const dt=Math.min(.116,delta);previous=ms;
  const input=controls.poll(dt);
  if(game.mode==='play'||game.mode==='title'||game.mode==='dialog'||game.mode==='concert'||game.mode==='music'){
    accum+=dt;
    while(accum>=1/60){
      game.tick(input,follow.yaw,1/60);input.jump=false;controls.pressed.clear();accum-=1/60
    }
    if(lastMusic!==game.current.id){lastMusic=game.current.id;score(game,engine)}
    elapsed+=dt;

    render(dt);
    smoothed=.93*smoothed+.07*delta*1000;
    if(++frames%120===0&&view.quality===1){
      const next=clamp(scale+(smoothed>23?-.1:smoothed<17?.05:0),.62,1);
      if(next!==scale){scale=next;resize()}
    }
  }else if(full)render(0);
  requestAnimationFrame(frame)
}
addEventListener('resize',()=>{resize();full=true});
addEventListener('pagehide',()=>{if(game.mode!=='title')game.persist();view.instrument.close()});
quality(1);title();
if(!qa)requestAnimationFrame(frame);

if(import.meta.env.DEV&&qa){
  const loadTime=performance.now();
  const lab=import('../tools/studio').then(({studio})=>studio(actors,game,hero,light,wilds,renderer,view.ui));
  controls.pauseOnBlur=false;
  function warp(p:Point,y=ground(p.x,p.z),yaw=0){game.warp(p,y,yaw);follow.update(.016,true)}
  function metrics(){return {loadTime,calls:renderer.info.render.calls,tri:renderer.info.render.triangles,geo:renderer.info.memory.geometries,
    textures:renderer.info.memory.textures,programs:renderer.info.programs?.length}}
  function shot(name:string){
    if(name.startsWith('asset-')){
      const [,key,degrees]=name.split('-');
      return lab.then(show=>show(key,Number(degrees??0)*Math.PI/180))
    }
    elapsed=3;weather='clear';quality(1);
    const index=Number(name.match(/\d+$/)?.[0]??0),s=sites[index];
    if(name==='title')title();
    else{
      game.start(null);game.toastTime=0;
      if(name.startsWith('island'))warp(at(s,0,43),undefined,s.yaw);
      if(name==='water'){quality(2);warp({x:32,z:9},-.97);follow.pitch=.134;follow.update(1,true)}
      if(name==='dive')warp({x:-313,z:-18},-10);
      if(name==='night')game.save.hour=.12;
      if(name==='sunset')game.save.hour=17.91;
      if(name==='storm')weather='rain';
      if(name==='hero'||name==='melodica'){
        m.yaw=.21;
        camera.position.set(m.pos.x-.51,m.pos.y+1.136,m.pos.z+2.53);
        camera.lookAt(m.pos.x,m.pos.y+.984,m.pos.z);
        if(name==='melodica')game.playSong(0,'tablet')
      }
      if(name.startsWith('echo')){
        const target=find(s,'bell',0);
        const p=at(s,0,5);
        warp({x:target.x+p.x-s.x,z:target.z+p.z-s.z},target.y,s.yaw);
        game.save.songs.push(index);game.save.taken.push('0-bramble-0');game.player.items.push('melodica');
        game.guide=target;
        follow.turnTo(target);follow.pitch=.136;follow.update(1,true)
      }
      if(name.startsWith('boss')){
        const q=find(s,'seal');warp(q,q.y,s.yaw);game.fight.start(s);
        const e=game.fight.keepers(s)[0];e.exposed=2;follow.turnTo(e.pos);follow.update(.05,true)
      }
    }
    if(name==='hero')view.ui.innerHTML='';
    if(name==='hero')game.mode='concert';
    render(.016,name==='hero');
    return metrics()
  }
  Object.assign(window,{qa:{wilds,architecture,ocean,places,game,view,controls,follow,hero,actors,light,air,scene,engine,renderer,camera,shot,warp,render,metrics,act,quality,
    set:(hour:number,sky:Weather,time=3)=>{game.save.hour=hour;weather=sky;elapsed=time;full=true},
    run:(on:boolean)=>{if(on&&!running){previous=0;running=true;requestAnimationFrame(frame)}else running=on}}})
}
