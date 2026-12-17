import {Vector3} from 'three';
import {arena,at,clamp,cos,damp,dist,floorAt,hypot,max,min,sin,tau,type Point,type Site,sites} from './land';
import type {BossKind,EnemyKind} from '../../src/sim/types';
import type {Sfx} from '../../src/audio/audio';
import type {Walker} from './travel';

type Species=EnemyKind|BossKind;
type Phase='sleep'|'track'|'warn'|'jump'|'charge'|'rest'|'peace';
export class Creature{
  pos=new Vector3();target=new Vector3();from=new Vector3();
  yaw=0;phase:Phase='sleep';timer=0;period=0;cycle=0;hit=0;exposed=0;hp=1;maxHP=1;respawn=0;
  constructor(readonly s:Site,readonly kind:Species,readonly home:Point,readonly id:number,readonly boss=false){
    this.maxHP=boss?(s.id===1?1:3):1;this.reset()
  }
  reset(){
    this.pos.set(this.home.x,floorAt(this.home),this.home.z);this.hp=this.maxHP;this.exposed=this.hit=this.cycle=0;
    this.set(this.boss?'sleep':'track',1+this.id%3*.3)
  }
  set(phase:Phase,time:number){this.phase=phase;this.timer=this.period=time}
  get fraction(){return clamp(1-this.timer/max(.01,this.period))}
  get radius(){return this.boss?(this.s.id===1?1.21:1.92):.69}
  get y(){return this.pos.y+this.radius}
}
export type Shot={pos:Vector3,v:Vector3,life:number,kind:'seed'|'bomb'|'bubble'|'jet'|'pebble'|'grape'|'sugar',source:Creature,friendly:boolean,target?:Creature};
export type Zone={pos:Vector3,age:number,life:number,r:number,type:'shock'|'sugar'|'burst'|'bomb'};
export interface CombatBus{
  sound:(s:Sfx,p?:Point)=>void;
  message:(text:string)=>void;
  damage:()=>void;
  victory:(s:Site)=>void;
  reward:()=>void;
}
export const strategies=[
  'Step out of the ring. Bop Jan when he lands!',
  'Hold Q to reflect the flying seeds.',
  'Shoot the crown with F, then bop Pitt.',
  'Cut the peel with X, then strike again.',
  'Dodge the grapes. Strike after the landing.',
  'Look for the pink ring. Bop when the visor opens.',
  '', 'Turn a golden valve with E, then strike.',
  'Swim aside! Strike after the shark hits the wall.',''
];
export class Battle{
  all:Creature[]=[];shots:Shot[]=[];zones:Zone[]=[];
  active:Site|null=null;
  constructor(readonly player:Walker,readonly bus:CombatBus){
    for(const s of sites){
      if(s.boss)for(let i=0;i<(s.id===1?3:1);i++)
        this.all.push(new Creature(s,s.boss,at(s,(s.id===1?i-1:0)*5,-35),i,true));
      for(let i=0;i<s.foes.length*3;i++){
        const p=at(s,...([[-13,4],[18,-5],[-29,25],[23,-16],[-25,-13],[41,27],[12,12],[-14,18],[4,-6]][i] as [number,number]));
        this.all.push(new Creature(s,s.foes[i%s.foes.length],p,i))
      }
    }
  }
  keepers(s:Site){return this.all.filter(e=>e.s===s&&e.boss)}
  start(s:Site){
    this.clear();this.active=s;
    for(const e of this.keepers(s)){e.reset();e.yaw=s.yaw;e.set('track',1+e.id*.74)}
    this.bus.sound('bossWake');this.bus.message(strategies[s.id])
  }
  clear(){
    if(this.active)for(const e of this.keepers(this.active))e.reset();
    this.active=null;this.shots=[];this.zones=[]
  }
  drain(){
    if(this.active?.id!==7)return;
    this.keepers(this.active)[0].exposed=9;
    this.bus.sound('gate');this.bus.message('The tide is out! Bop Neptune now.')
  }
  zone(pos:Vector3,type:Zone['type'],r:number,life:number){
    this.zones.push({pos:pos.clone(),age:0,life,r,type})
  }
  launch(e:Creature,kind:Shot['kind'],spread=0){
    const start=e.pos.clone();start.y=e.y;
    const diff=this.player.pos.clone().sub(start);diff.y+=.78;
    const flight=clamp(diff.length()/8,.86,1.65);
    const v=diff.clone().normalize().applyAxisAngle(up,spread);
    if(kind==='bomb'||kind==='sugar'){
      v.multiplyScalar(diff.length()/flight);v.y+=6*flight;
      const dest=start.clone().addScaledVector(v,flight);dest.y=floorAt(dest)+.08;
      this.zone(dest,'bomb',2.21,flight)
    }else v.multiplyScalar(kind==='bubble'?3.8:kind==='grape'?6:8);
    this.shots.push({pos:start,v,life:kind==='bomb'||kind==='sugar'?flight:3,source:e,kind,friendly:false})
  }
  damage(e:Creature,shot:boolean){
    const p=this.player;
    if(e.hit>0||e.hp<=0||e.phase==='peace'||e.phase==='sleep')return;
    if(e.boss){
      const id=e.s.id;
      if(id===2&&e.exposed<=0&&shot){
        e.exposed=6;e.set('rest',5);this.bus.sound('pebbleHit');this.bus.message('The crown is off! Get close and bop.');return
      }
      if(id===3&&e.exposed<=0&&!shot&&p.items.includes('sword')){
        e.exposed=5;e.set('rest',4);this.bus.sound('slash');this.bus.message('Peel open! Strike again.');return
      }
      if((id!==1&&shot)||(id!==1&&e.exposed<=0)){
        this.bus.sound('guard');this.bus.message(strategies[id]);return
      }
    }
    e.hp--;e.hit=.57;e.exposed=0;this.zone(e.pos,'burst',e.radius, .42);
    this.bus.sound(e.boss?'bossHit':'stomp',e.pos);
    if(e.hp===0){
      e.set('peace',0);e.respawn=38;
      if(!e.boss)this.bus.reward();
      else if(this.keepers(e.s).every(k=>k.hp===0)){
        this.active=null;this.shots=[];this.zones=[];this.bus.victory(e.s)
      }
    }else e.set('track',1.48)
  }
  strike(ranged:boolean){
    const m=this.player;
    if(m.attack>0)return;
    m.attack=.41;
    const sling=m.items.includes('slingshot');
    let target:Creature|undefined,best=Infinity;
    for(const e of this.all){
      if(e.hp===0||e.phase==='sleep'||e.phase==='peace')continue;
      const d=hypot(dist(e.pos,m.pos),e.y-m.pos.y-.8)-e.radius;
      if(d<best&&d<(sling?21:2.38)){target=e;best=d}
    }
    if(target)m.yaw=Math.atan2(target.pos.x-m.pos.x,target.pos.z-m.pos.z);
    if(sling&&(ranged||best>2.38)&&target){
      const pos=m.pos.clone();pos.y+=1;
      this.shots.push({pos,v:new Vector3(),kind:'pebble',friendly:true,source:target,target,life:1.2});
      this.bus.sound('sling')
    }else{
      this.bus.sound(m.items.includes('sword')?'slash':'swing');
      if(target)this.damage(target,false)
    }
  }
  step(dt:number,t:number){
    const m=this.player,p=m.pos;
    if(this.active&&dist(p,arena(this.active))>28){this.clear();this.bus.message('Return to the seal to try again.')}
    for(const e of this.all){
      if(e.phase==='sleep'||dist(e.home,p)>48)continue;
      if(e.phase==='peace'){
        if(!e.boss&&(e.respawn-=dt)<0&&dist(e.home,p)>10)e.reset();
        continue
      }
      e.hit=max(0,e.hit-dt);e.exposed=max(0,e.exposed-dt);e.timer-=dt;
      const d=dist(e.pos,p),dh=p.y-e.pos.y;
      if(m.vel.y< -2&&dh>e.radius*1.27&&dh<2.25*e.radius&&d<e.radius+.31){
        m.vel.y=7.2;this.damage(e,false);continue
      }
      if(e.boss)this.guardian(e,dt,t);
      else this.enemy(e,d,dt,t)
    }
    for(const b of this.shots){
      b.life-=dt;
      if(b.target){
        b.v.copy(b.target.pos).sub(b.pos);b.v.y+=b.target.radius;
        if(b.v.length()<.67+b.target.radius){this.damage(b.target,true);b.life=0;continue}
        b.v.setLength(25)
      }else if(b.kind==='bubble')b.v.lerp(p.clone().sub(b.pos).add(up).setLength(4.2),dt*1.5);
      if(b.kind==='bomb'||b.kind==='sugar')b.v.y-=dt*12;
      b.pos.addScaledVector(b.v,dt);
      if(b.life<=0&&(b.kind==='bomb'||b.kind==='sugar')){
        b.pos.y=floorAt(b.pos)+.04;
        this.zone(b.pos,b.kind==='sugar'?'sugar':'burst',2.27,b.kind==='sugar'?4:.48);
        if(dist(p,b.pos)<2.16&&p.y-b.pos.y<2.16)this.bus.damage()
      }else if(!b.friendly&&hypot(dist(b.pos,p),b.pos.y-p.y-.8)<.91){
        if(m.guard&&b.kind==='seed'){
          b.target=b.source;b.friendly=true;b.life=1.45;this.bus.sound('block')
        }else{
          if(!(m.attack>0&&b.kind==='bubble'))this.bus.damage();
          b.life=0
        }
      }
    }
    this.shots=this.shots.filter(b=>b.life>0);
    for(const z of this.zones){
      z.age+=dt;
      const d=dist(p,z.pos);
      if(z.type==='shock'&&Math.abs(z.r*z.age/z.life-d)<.47&&p.y-z.pos.y<.88)this.bus.damage();
      if(z.type==='sugar'&&d<z.r&&p.y-z.pos.y<.72)m.slow=.4
    }
    this.zones=this.zones.filter(z=>z.age<z.life)
  }
  enemy(e:Creature,d:number,dt:number,t:number){
    const p=this.player.pos,kind=e.kind;
    const shoot=['pod','floss','urchin','angler','puffer'].includes(kind);
    const sea=e.s.id>=7;
    const angle=t*.77+e.id,close=d<10&&dist(e.home,p)<16;
    const x=(close?p.x:e.home.x+2*sin(angle))-e.pos.x;
    const z=(close?p.z:e.home.z+2*cos(angle))-e.pos.z;
    e.yaw=Math.atan2(x,z);
    if(e.phase==='warn'){
      if(e.timer<=0){
        this.bus.sound('spit',e.pos);
        this.launch(e,kind==='floss'?'sugar':sea?'bubble':'seed');e.set('track',2.9)
      }
    }else if(shoot&&close&&e.timer<=0)e.set('warn',.79);
    else if(!shoot||!close){
      const v=min(hypot(x,z),dt*(close?kind==='zoomer'?5:2.08:1.47));
      e.pos.x+=sin(e.yaw)*v;e.pos.z+=cos(e.yaw)*v
    }
    const hop=['lolli','mallo','grape','cherry'].includes(kind)?max(0,sin(t*4+e.id))*1.34:0;
    e.pos.y=floorAt(e.pos)+hop+(kind==='floss'?1.34:0);
    if(sea&&kind!=='crab'&&kind!=='urchin')e.pos.y=max(e.pos.y,min(-1.42,damp(e.pos.y,p.y,2,.32)));
    if(d<1.01&&Math.abs(p.y-e.pos.y)<1.13){
      if(kind==='cherry'){this.zone(e.pos,'burst',1.9,.52);e.set('peace',0);e.respawn=28}
      this.bus.damage()
    }
  }
  guardian(e:Creature,dt:number,t:number){
    const p=this.player.pos,id=e.s.id,home=arena(e.s),f=e.fraction;
    const towards=()=>Math.atan2(p.x-e.pos.x,p.z-e.pos.z);
    const land=()=>{
      e.pos.y=floorAt(e.pos);
      this.bus.sound('bossLand',e.pos);
      if(dist(e.pos,p)<2.75&&Math.abs(e.pos.y-p.y)<2.4)this.bus.damage();
      if(id===0||id===4)this.zone(e.pos,'shock',11,1.38);
      if(id===4)for(let i=0;i<7;i++)this.launch(e,'grape',i*tau/7);
      e.set('rest',3.4);if([0,4,5,8].includes(id))e.exposed=3.4
    };
    switch(e.phase){
      case 'track':{
        const a=t*.72+e.id*2.1;
        const r=id===8?11:id===1?7:4.1;
        const x=home.x+r*sin(a),z=home.z+r*cos(a);
        e.pos.x=damp(e.pos.x,x,1.7,dt);e.pos.z=damp(e.pos.z,z,1.7,dt);
        e.pos.y=floorAt(e.pos)+(id===8?3.2+sin(a):id===7?1.5+sin(a):.2*Math.abs(sin(t*5)));
        e.yaw=id===8?a+1.57:towards();
        if(e.timer<=0){
          e.cycle++;e.set('warn',e.hp<2?.94:1.32);
          e.target.copy(p);e.yaw=towards();e.from.copy(e.pos);
          if(id===8){
            const dir=e.target.clone().sub(e.from);dir.y=0;dir.normalize();
            const offset=e.pos.clone().sub(new Vector3(home.x,e.pos.y,home.z)),b=offset.dot(dir);
            const end=-b+Math.sqrt(max(0,b*b+13**2-offset.lengthSq()));
            e.target.copy(e.from).addScaledVector(dir,end);e.target.y=clamp(p.y,-15,-2.5)
          }else{
            const d=dist(home,e.target);
            if(d>11){e.target.x=home.x+(p.x-home.x)*11/d;e.target.z=home.z+(p.z-home.z)*11/d}
            e.target.y=floorAt(e.target)
          }
          this.bus.sound('bossAttack',e.pos)
        }
        break
      }
      case 'warn':
        if(id===5)e.pos.y=e.from.y+12*f;
        if(e.timer<=0){
          if(id===8)e.set('charge',1.29);
          else if([0,4,5].includes(id)){
            if(id===5){this.launch(e,'sugar');e.from.copy(e.pos)}
            e.set('jump',id===5?.68:1.01)
          }else{
            if(id===1)for(let i=-1;i<=1;i++)this.launch(e,'seed',.28*i);
            if(id===2||id===3){
              this.launch(e,'bomb');if(e.hp<=2)this.launch(e,'bomb',.46)
            }
            if(id===7){
              for(let j=-3;j<=3;j++)if(j!==1)this.launch(e,'jet',j*.23);
              this.launch(e,'bubble')
            }
            e.set('rest',1.71)
          }
        }
        break;
      case 'jump':
        e.pos.lerpVectors(e.from,e.target,f);e.pos.y+=(id===5?1:id===4?9:5.8)*4*f*(1-f);
        if(e.timer<=0)land();
        break;
      case 'charge':
        e.pos.lerpVectors(e.from,e.target,f);
        if(hypot(dist(e.pos,p),p.y-e.pos.y)<2.4)this.bus.damage();
        if(e.timer<=0){land();e.exposed=6;e.set('rest',6)}
        break;
      case 'rest':
        if(e.timer<=0)e.set('track',id===1?1:1.72);
        break
    }
  }
}
const up=new Vector3(0,1,0);
