import * as T from 'three';
import {type ItemId} from '../../src/sim/types';
import type {Sfx} from '../../src/audio/audio';
import {Space} from './collision';
import {angle,clamp,cos,damp,floorAt,ground,hypot,max,min,mix,sin,start,wave,type Point} from './land';

export interface Axes{
  right:number;forward:number;sprint:boolean;walk:boolean;
  jump:boolean;held:boolean;dive:boolean;guard:boolean;hit:boolean;fire:boolean;
}
export const still:Axes={right:0,forward:0,sprint:false,walk:false,jump:false,held:false,dive:false,guard:false,hit:false,fire:false};
export class Walker{
  pos=new T.Vector3();vel=new T.Vector3();yaw=Math.PI;speed=0;phase=0;
  onGround=true;swimming=false;glide=false;climb=false;guard=false;attack=0;hurt=0;
  items:ItemId[]=[];jumpCount=0;grace=0;buffer=0;lastStep=0;diveMode=false;slow=0;
  constructor(readonly space:Space,readonly sound:(s:Sfx)=>void=()=>{}){this.warp(start)}
  get vy(){return this.vel.y}
  warp(p:Point,y=floorAt(p),yaw=Math.PI){
    this.pos.set(p.x,y,p.z);this.yaw=yaw;this.vel.set(0,0,0);this.speed=0;
    this.onGround=y<=floorAt(p)+.05;this.swimming=y<-.65;this.diveMode=y<-1.5;
    this.glide=this.climb=this.guard=false;this.grace=this.buffer=this.attack=this.slow=this.hurt=this.jumpCount=0
  }
  move(a:Axes,view:number,dt:number,t:number){
    const p=this.pos,v=this.vel;
    this.hurt=max(0,this.hurt-dt);this.attack=max(0,this.attack-dt);this.slow=max(0,this.slow-dt);
    const x0=p.x,z0=p.z,y0=p.y;
    const len=hypot(a.right,a.forward);
    const dx=(a.right*cos(view)-a.forward*sin(view))/max(1,len);
    const dz=(-a.right*sin(view)-a.forward*cos(view))/max(1,len);
    this.guard=a.guard&&(this.items.includes('shield')||this.items.includes('bubble'));
    const wasWet=this.swimming,wasGround=this.onGround;
    const level=wave(p.x,p.z,t);
    const base=this.space.floor(p.x,p.z,p.y);
    this.swimming=base<level-.65&&(p.y<level-.61||(wasWet&&p.y<level-.32));
    if(!wasWet&&this.swimming){this.sound('splash');v.y=max(v.y,-3)}
    const canFly=this.items.includes('windBoots');
    const pace=(a.walk?2.45:a.sprint?canFly?11.6:9.35:5.85)*(this.swimming?1.05:1)*
      (this.guard?.52:1)*(this.slow>0?.44:1);
    const accel=this.onGround?len?17:22:this.swimming?8:this.glide?6:9;
    v.x=damp(v.x,dx*pace,accel,dt);v.z=damp(v.z,dz*pace,accel,dt);
    if(len>.07)this.yaw+=angle(this.yaw,Math.atan2(dx,dz))*(1-Math.exp(-dt*20));
    this.grace=this.onGround?.105:max(0,this.grace-dt);
    this.buffer=a.jump?.14:max(0,this.buffer-dt);
    if(this.swimming){
      this.jumpCount=0;this.buffer=0;this.glide=false;
      if(a.dive)this.diveMode=true;
      if(a.held&&p.y>level-1.2)this.diveMode=false;
      const swimY=a.dive?-5.5:a.held?6:this.diveMode?0:clamp((level-.94-p.y)*6,-3,4);
      v.y=damp(v.y,swimY,11,dt);
      if(a.held)v.y=min(v.y,max(0,(level-.72-p.y)*8));
      if(a.jump&&p.y>level-1.3&&base>level-3){this.swimming=false;v.y=7.8;this.sound('jump')}
      this.onGround=false
    }else{
      this.diveMode=false;
      if(this.buffer>0&&(this.grace>0||this.jumpCount<(canFly?3:2))){
        this.jumpCount=this.grace>0?1:this.jumpCount+1;
        v.y=this.jumpCount===1?8.35:7.8;
        this.sound(this.jumpCount===1?'jump':this.jumpCount===2?'doubleJump':'tripleJump');
        this.onGround=false;this.grace=this.buffer=0
      }
      this.glide=!this.onGround&&v.y<-.4&&a.held&&!this.climb;
      v.y=this.glide?damp(v.y,-2.22,18,dt):max(-27,v.y-dt*(v.y>0&&!a.held?29:19.8))
    }
    p.x=clamp(p.x+v.x*dt,-425,273);p.z=clamp(p.z+v.z*dt,-297,284);
    const rise=this.space.floor(p.x,p.z,p.y)-max(base,p.y);
    this.climb=false;
    if(rise>dt*max(2,this.speed*1.18)&&!this.swimming&&len>.1){
      const ratio=clamp(dt*(a.held?4.2:2.1)/rise);
      p.x=mix(x0,p.x,ratio);p.z=mix(z0,p.z,ratio);this.climb=true
    }
    p.y+=dt*v.y;
    const wall=this.space.push(p,p.y-y0);
    if(wall&&a.held&&len&&v.y<=1.4){
      this.climb=true;this.glide=false;
      p.y=min(wall.top,y0+dt*4.1);v.y=0;
      if(p.y>=wall.top-.35){p.y=wall.top;p.x+=dx*.24;p.z+=dz*.24}
    }
    const f=this.space.floor(p.x,p.z,max(p.y,y0));
    if(p.y<=f||(wasGround&&v.y<=0&&p.y-f<.32&&!this.swimming)){
      p.y=f;this.onGround=!this.swimming;
      if(this.onGround&&!wasGround&&v.y< -5)this.sound('land');
      v.y=max(0,v.y);this.jumpCount=0;this.glide=false
    }else this.onGround=false;
    this.speed=hypot(p.x-x0,p.z-z0)/dt;
    this.phase+=this.speed*dt*(a.sprint?1.99:2.47)+(this.swimming?dt:0);
    const step=Math.floor(this.phase/Math.PI);
    if(step!==this.lastStep&&this.onGround)this.sound('step');
    this.lastStep=step
  }
}

export class Follow{
  yaw=0;pitch=.24;zoom=5.7;distance=5.7;
  focus=new T.Vector3();target=new T.Vector3();free=0;
  constructor(readonly camera:T.PerspectiveCamera,readonly player:Walker){}
  orbit(x:number,y:number){this.yaw-=x;this.pitch=clamp(this.pitch+y,-.68,1.23);this.free=2.1}
  turnTo(p:Point){
    this.yaw=Math.atan2(this.player.pos.x-p.x,this.player.pos.z-p.z);
    this.pitch=.23;this.free=.82
  }
  update(dt:number,snap=false){
    const m=this.player,cam=this.camera;
    this.free=max(0,this.free-dt);
    this.target.copy(m.pos);this.target.y+=m.swimming?.96:1.17;
    const a=snap?1:1-Math.exp(-dt*23);
    this.focus.x=mix(this.focus.x,this.target.x,a);this.focus.z=mix(this.focus.z,this.target.z,a);
    this.focus.y=damp(this.focus.y,this.target.y,m.onGround?17:11,snap?1:dt);
    this.focus.y=max(this.focus.y,ground(this.focus.x,this.focus.z)+.38);
    const d=this.zoom+(m.glide?1.65:0)+.08*max(0,m.speed-5);
    const x=sin(this.yaw)*cos(this.pitch),y=sin(this.pitch),z=cos(this.yaw)*cos(this.pitch);
    const free=m.space.ray(this.focus,x,y,z,d);
    this.distance=snap?free:min(free,damp(this.distance,free,6,dt));
    cam.position.set(x,y,z).multiplyScalar(this.distance).add(this.focus);
    if(m.swimming){
      if(m.pos.y< -1.75)cam.position.y=min(cam.position.y,-.25);
      else if(!m.diveMode)cam.position.y=max(cam.position.y,.33)
    }
    cam.lookAt(this.focus.x,this.focus.y+.34*clamp(this.distance/4),this.focus.z);
    cam.fov=damp(cam.fov,m.glide?64:54+clamp(m.speed-6,0,5),5,snap?1:dt);cam.updateProjectionMatrix()
  }
}
