import {Trials,keyboardTips,nearestSecret,ringOrder,secrets} from './trials';
import {Vector3} from 'three';
import {type ItemId} from '../../src/sim/types';
import {type Line,STORY,ITEM_STORY,AFTER_FINALE,ENDING,VISION_PIP} from '../../src/game/story';
import {SONGS} from '../../src/audio/compose/songs';
import {type Sfx} from '../../src/audio/audio';
import {Space} from './collision';
import {Walker,type Axes} from './travel';
import {at,clamp,dist,floorAt,hypot,nearest,sites,start,type Point,type Site} from './land';
import {Battle} from './battle';
import {places,find,key,puzzles,orders,type Place} from './places';

export const saveKey='vooo.archipelago.v1';
const fresh=()=>({v:1,taken:[] as string[],visited:[0],songs:[] as number[],stars:Array(10).fill(0) as number[],
  recovered:[] as number[],complete:[] as number[],bells:Array(10).fill(0) as number[],
  items:[] as ItemId[],checkpoint:-1,gems:0,seeds:0,extra:0,finished:false,hour:10});
export type Save=ReturnType<typeof fresh>;
export function decode(raw:string|null):Save|null{
  if(!raw)return null;
  try{
    const d=JSON.parse(raw);
    const valid=(x:unknown)=>Number.isInteger(x)&&Number(x)>=0&&Number(x)<=9;
    if(d.v!==1||![d.visited,d.songs,d.recovered,d.complete].every(a=>Array.isArray(a)&&a.every(valid))
      ||![d.bells,d.stars].every(a=>Array.isArray(a)&&a.length===10&&a.every(valid))
      ||!d.bells.every((i:number)=>i<=3)||!Array.isArray(d.items)||!d.items.every((i:string)=>Object.hasOwn(ITEM_STORY,i))
      ||!Array.isArray(d.taken)||!d.taken.every((k:string)=>typeof k==='string')
      ||![d.gems,d.seeds,d.extra].every(i=>Number.isInteger(i)&&i>=0&&i<10000)
      ||!(valid(d.checkpoint)||d.checkpoint===-1)||!Number.isFinite(d.hour)||typeof d.finished!=='boolean')return null;
    return d
  }catch{return null}
}
export type Page='title'|'play'|'dialog'|'music'|'map'|'pause'|'journal'|'ending'|'concert';
export type Purpose='echo'|'tablet'|'seal'|'hush'|'practice'|'free';
export interface Events{
  sound:(s:Sfx,p?:Point)=>void;
  save:(s:Save)=>void;
  chime:(midi:number)=>void;
  warp:(yaw:number)=>void;
  page:()=>void;
  burst:(p:Vector3,color:number)=>void
}
export class Game{
  trials=new Trials(this);
  save:Save=fresh();mode:Page='title';time=0;health=3;bubble=false;
  player:Walker;fight:Battle;
  current=sites[0];prompt:Place|null=null;
  toast='';toastTime=0;lines:Line[]=[];after:()=>void=()=>{};
  purpose:Purpose='free';song=0;resonance=0;guide:Place|null=null;
  constructor(space:Space,readonly events:Events){
    this.player=new Walker(space,s=>events.sound(s));
    this.fight=new Battle(this.player,{sound:events.sound,message:text=>this.message(text),
      damage:()=>this.hurt(),victory:s=>this.victory(s),reward:()=>{this.save.gems++;events.sound('coin')}})
  }
  get maxHP(){return 3+this.save.extra+this.save.complete.filter(i=>!!sites[i].boss).length}
  page(p:Page){this.mode=p;this.events.page()}
  persist(){this.events.save(this.save)}
  start(save:Save|null){
    this.trials.reset();this.save=save??fresh();this.player.items=this.save.items;
    for(const e of this.fight.all)e.reset();
    this.respawn();this.page('play');
    this.message(save?'Welcome back, Listener.':'Follow Pip to Grandmother Bramble.')
  }
  warp(p:Point,y=floorAt(p),yaw=0){
    this.fight.clear();this.player.warp(p,y,yaw+Math.PI);
    this.current=nearest(p.x,p.z);this.prompt=null;this.guide=null;
    this.events.warp(yaw)
  }
  respawn(){
    const s=sites[this.save.checkpoint];
    if(s){
      const p=at(s,-2,27);
      this.warp(p,floorAt(p),s.yaw)
    }else this.warp(start);
    this.health=this.maxHP;this.player.hurt=1.4;this.bubble=this.save.items.includes('bubble')
  }
  message(text:string){this.toast=text;this.toastTime=3.85}
  talk(lines:Line[],after=()=>this.page('play')){
    this.after=after;
    this.lines=lines.map(l=>({...l,text:l.text.replace('Down','Q').replace('press Action','press X')
      .replace('Press E (or Y)','Press R (or Y)')}));
    if(this.lines.length)this.page('dialog');else after()
  }
  next(skip=false){
    if(this.mode!=='dialog')return;
    this.lines.shift();
    if(skip||!this.lines.length){this.lines=[];this.after()}else this.events.page()
  }
  hurt(){
    const m=this.player;
    if(m.hurt>0||this.mode!=='play')return;
    if(m.guard){this.events.sound('block');m.hurt=.42;return}
    m.hurt=1.65;
    if(this.bubble){this.bubble=false;this.events.sound('bubblePop');return}
    this.events.sound('hurt');
    if(--this.health<=0){
      this.respawn();this.events.sound('respawn');this.message('Pip brought you back to safety.')
    }
  }
  taken(p:Place){return this.save.taken.includes(p.key)}
  enabled(p:Place){
    if(p.kind==='valve')return this.fight.active===p.s;
    if(p.kind==='heart')return this.save.recovered.includes(p.s.id)&&!this.taken(p);
    if(p.kind==='portal')return this.save.complete.includes(p.s.id);
    if(p.kind==='seal')return !this.save.recovered.includes(p.s.id)&&!this.fight.active;
    return !this.taken(p)||['bramble','lantern','tablet','well'].includes(p.kind)
  }
  goal():Place|null{
    const d=this.save,s=this.current,id=s.id;
    if(this.fight.active)return this.fight.active.id===7?find(s,'valve'):null;
    if(this.guide&&this.enabled(this.guide))return this.guide;
    if(!d.taken.includes(key(sites[0],'bramble')))return find(sites[0],'bramble');
    if(!d.items.includes('melodica'))return find(sites[0],'chest',1);
    if(d.complete.includes(id))return find(s,'portal');
    if(d.recovered.includes(id))return find(s,'heart');
    if(id===9&&d.complete.length<9)return find(sites.find(r=>!d.complete.includes(r.id))!,'lantern');
    if(id===1&&!d.items.includes('shield'))return find(sites[0],'chest');
    if(id===4&&!d.items.includes('sword'))return find(sites[3],'chest');
    if(s.gear&&!d.items.includes(s.gear))return find(s,'chest');
    if(!d.songs.includes(id))return find(s,'tablet');
    if(d.bells[id]<3)return find(s,'bell',orders[id][d.bells[id]]);
    return find(s,'seal')
  }
  get objective(){
    const p=this.goal();
    if(!p)return this.fight.active?.keeper??'Explore';
    const i=p.s.id;
    if(p.kind==='bell')return puzzles[i][0]+' · '+p.name+' '+(this.save.bells[i]+1)+'/3';
    if(p.kind==='chest')return 'Find the '+p.name;
    if(p.kind==='tablet')return 'Learn '+SONGS[i].name;
    if(p.kind==='seal')return i===9?'Finish the Hush’s song':'Play at the memory seal';
    if(p.s!==this.current)return 'Travel to '+p.s.name;
    return p.name
  }
  playSong(id:number,purpose:Purpose){
    this.song=id;this.purpose=purpose;this.page('music')
  }
  songPlayed(stars:number){
    const {save:d,song:id,purpose}=this,s=sites[id];
    if(purpose==='echo'&&this.trials.waiting){
      const p=this.trials.waiting;this.trials.waiting=null;this.page('play');this.wake(p);this.persist();return
    }
    d.stars[id]=Math.max(d.stars[id],stars);
    this.resonance=2.4;this.events.burst(this.player.pos,s.accent);this.events.sound('gate');
    this.page('play');
    if(purpose==='tablet'||purpose==='practice'){
      if(!d.songs.includes(id))d.songs.push(id);
      if(purpose==='tablet')this.talk([{who:'pip',text:keyboardTips[id]},{who:'pip',text:ringOrder(s)}]);
      else this.message(SONGS[id].name+' · added to your journal');
      this.persist();return
    }
    if(purpose==='seal'){
      if(s.boss){
        this.talk(STORY[id+1].before??[],()=>{this.page('play');this.fight.start(s)})
      }else if(id===6){
        this.restore(s);this.talk(STORY[7].outro??[])
      }else if(id===9){
        this.talk(STORY[10].outro??[],()=>this.playSong(9,'hush'))
      }
    }else if(purpose==='hush')this.page('concert');
    this.persist()
  }
  homecoming(){
    if(this.mode!=='concert')return;
    this.talk(AFTER_FINALE,()=>{
      this.restore(sites[9]);this.save.finished=true;this.save.checkpoint=0;
      this.warp(at(sites[0],-5,42));this.persist();
      this.talk(ENDING,()=>this.page('ending'))
    })
  }
  restore(s:Site){
    const d=this.save;
    if(!d.recovered.includes(s.id))d.recovered.push(s.id);
    if(!d.complete.includes(s.id))d.complete.push(s.id);
    this.health=this.maxHP;this.bubble=this.save.items.includes('bubble');
    this.resonance=3;this.events.sound(s.boss?'heartContainer':'levelComplete');
    this.events.burst(this.player.pos,s.accent);
    this.message(s.name+' remembers its song!');this.persist()
  }
  victory(s:Site){
    if(!this.save.recovered.includes(s.id))this.save.recovered.push(s.id);
    this.events.sound('bossDefeat');this.events.burst(this.player.pos,s.accent);this.persist();
    this.talk(STORY[s.id+1].after??[],()=>{this.page('play');this.message('Collect the Heart Container!')})
  }
  take(p:Place){
    if(!this.taken(p))this.save.taken.push(p.key);
    this.events.burst(this.player.pos,p.s.accent);
    if(p===this.guide)this.guide=null
  }
  wake(p:Place){
    const d=this.save,id=p.s.id;
    if(this.taken(p))return;
    this.take(p);this.events.sound('bellRing');this.events.chime(SONGS[id].notes[d.bells[id]].m);
    this.resonance=1.55;d.bells[id]++;
    this.message(d.bells[id]===3?'The memory seal is listening!':p.name+' · '+d.bells[id]+' / 3')
  }
  get secret(){
    const q=nearestSecret(this.player.pos);
    return q&&Math.abs(this.player.pos.y-q.y)<6.5&&!this.save.taken.includes('secret'+q.info.site)?q:null
  }
  use(p=this.prompt){
    if(!p&&this.secret){
      const {info:q,y}=this.secret;
      if(!this.save.items.includes(q.item)||q.site===1&&this.player.pos.y-y<3.25){
        this.message(q.clue);return
      }
      this.save.taken.push('secret'+q.site);this.save.gems+=15;
      this.events.burst(this.player.pos,0xffde63);this.events.sound('levelComplete');
      this.talk([{who:'pip',text:secrets[q.site]},{who:'pip',text:'A hidden memory! We found 15 gems.'}]);this.persist();return
    }
    if(!p||!this.enabled(p))return;
    this.prompt=null;
    const {s,n,kind}=p,d=this.save,id=s.id;
    if(p===this.guide)this.guide=null;
    switch(kind){
      case 'bramble':
        this.take(p);this.talk(d.finished?ENDING:STORY[1].intro);break;
      case 'lantern':
        this.health=this.maxHP;this.bubble=d.items.includes('bubble');
        d.checkpoint=id;
        this.events.sound('checkpoint');this.message('Lantern lit · Hearts filled');
        this.events.chime(d.songs.length?SONGS[d.songs.at(-1)!].notes[0].m:76);
        break;
      case 'chest':
        this.take(p);
        if(!d.items.includes(p.item!))d.items.push(p.item!);
        if(p.item==='bubble')this.bubble=true;
        this.events.sound('chestOpen');this.talk(ITEM_STORY[p.item!]);
        break;
      case 'tablet':
        if(!d.items.includes('melodica')){this.message('Find Bramble’s blue melodica on Berry Island.');break}
        if(id===9&&d.complete.length<9){this.message('First, restore the other nine songs.');break}
        d.checkpoint=id;
        if(d.songs.includes(id))this.playSong(id,'practice');
        else this.talk([{who:'pip',text:SONGS[id].memory},{who:'pip',text:VISION_PIP[id+1]}],()=>this.playSong(id,'tablet'));
        break;
      case 'bell':{
        if(!d.songs.includes(id)){this.message('Listen at the Echo Tablet first.');break}
        if(n!==orders[id][d.bells[id]]){this.message('Listen for '+puzzles[id][orders[id][d.bells[id]]+1]+'.');break}
        if(s.gear&&!d.items.includes(s.gear)){this.message('Open the island’s treasure chest first.');break}
        if(this.trials.allow(p))this.wake(p);
        break
      }
      case 'seal':
        if(d.bells[id]!==3){this.message('Listen to the tablet and wake all three echoes.');break}
        this.playSong(id,'seal');break;
      case 'heart':this.take(p);this.restore(s);break;
      case 'valve':this.fight.drain();break;
      case 'portal':this.travel(sites[(id+1)%10]);break;
      case 'seed':this.take(p);d.seeds++;this.events.sound('silverNote');this.message('Star Seed · '+d.seeds+' of 30');break;
      case 'gem':this.take(p);d.gems++;this.events.sound('coin');break;
      case 'well':
        if(this.taken(p)){this.message('The spring remembers your wish.');break}
        if(d.gems<5||d.seeds<=d.extra){this.message('Bring 5 gems and a new Star Seed for a heart.');break}
        this.take(p);d.extra++;d.gems-=5;this.health=this.maxHP;this.events.sound('oneUp');
        this.message('A wish has grown into a heart!');break
    }
    this.persist()
  }
  travel(s:Site){
    const p=at(s,-2,27);
    this.warp(p,floorAt(p),s.yaw);
    this.save.checkpoint=s.id;this.health=this.maxHP;this.bubble=this.save.items.includes('bubble');
    this.page('play');this.events.sound('checkpoint');
    this.visit(s);this.persist()
  }
  visit(s:Site){
    if(!this.save.visited.includes(s.id)){
      this.save.visited.push(s.id);
      this.talk(STORY[s.id+1].intro);
      this.persist()
    }
  }
  tick(a:Axes,yaw:number,dt:number){
    if(this.mode!=='play')return;
    this.time+=dt;this.save.hour=(this.save.hour+dt*.025)%24;
    this.toastTime-=dt;this.resonance=clamp(this.resonance-dt,0,4);
    this.player.move(a,yaw,dt,this.time);
    const p=this.player.pos,s=nearest(p.x,p.z);
    this.current=s;
    if(dist(p,s)<61)this.visit(s);
    if(this.mode!=='play')return;
    this.trials.step(a,s,dt);
    if(this.mode!=='play')return;
    if(a.hit||a.fire)this.fight.strike(a.fire);
    this.fight.step(dt,this.time);
    let closest=Infinity;this.prompt=null;
    for(const q of places){
      if(q.s!==s||!this.enabled(q))continue;
      const d=hypot(dist(p,q),p.y-q.y);
      if((q.kind==='seed'||q.kind==='gem')&&d<1.72)this.use(q);
      else if(q.kind!=='seed'&&q.kind!=='gem'&&d<closest&&d<(q.kind==='bramble'?4.9:3.3)){
        closest=d;this.prompt=q
      }
    }
  }
}
