import * as T from 'three';
import {Space} from './collision';
import {bake,box,cyl,gem,group,hoop,lit,oval,branch,shape,mesh,surface,quill,stroke} from './forms';
import {at,abs,cos,floorAt,random,sin,sites,tau,type Site,type Point,hypot,ground} from './land';
import {house,windmill,hangingRock,gearWheel,glow,oak,aqua,stone,gold,slate,cream} from './props';
import {cascade} from './light';

export function setAt(g:T.Object3D,p:Point,y=floorAt(p),yaw=0){
  g.position.set(p.x,y,p.z);g.rotation.y=yaw;return g
}
function palace(g:T.Group,r:number,roof:number,wall:number){
  cyl(g,wall,0,2,0,r,r*1.1,5,12);
  for(let j=0;j<3;j++){
    const h=j*4.3+3.9,k=1-.21*j;
    cyl(g,wall,0,h+1.7,0,r*k*.86,r*k,4,12);
    for(let i=0;i<12;i++){
      const a=(i+.5)*tau/12,x=sin(a)*r*k*.934,z=cos(a)*r*k*.934;
      box(g,glow,x,h+1.35,z,r*k*.342,1.52,.32).rotation.y=a;
      box(g,oak,x,h+1.35,z,.104,2,.4).rotation.y=a;
    }
    const tile=group(g,0,h+2.4,0);
    shape(tile,roof,[[0,r*1.38*k],[.29,r*1.49*k],[.48,r*1.51*k],[.52,r*1.29*k],[1.14,r*k],[2.1,r*.63*k]],12);
    cyl(tile,gold,0,.42,0,r*1.52*k,r*1.54*k,.143,12)
  }
  cyl(g,roof,0,18.04,0,.01,r*.58,5,12);
  gem(g,gold,0,20.73,0,.399,1.43,.399);
  hoop(g,gold,0,21,0,1.19,.088)
}

export class Architecture{
  roots:T.Group[]=[];spinners:T.Group[]=[];floaters:{g:T.Group,y:number}[]=[];
  constructor(scene:T.Scene,readonly space:Space){
    for(const s of sites){
      const root=group(scene);this.roots.push(root);this.region(s,root)
    }
  }
  region(s:Site,root:T.Group){
    const space=this.space,rand=random(557+s.id*73),detail=group(root);
    const spot=(x:number,z:number,r=0,h=1,turn=0)=>{
      const g=group(detail),p=at(s,x,z);setAt(g,p,floorAt(p),s.yaw+turn);
      if(r)space.add(p,r,h,floorAt(p)-1);
      return g
    };
    function tower(x:number,z:number,r:number,h:number,c:number){
      const g=spot(x,z,r*.82,h+1);
      shape(g,c,[[-4,r],[.54,r*1.3],[1.16,r],[h*.76,r*.78],[h*.83,r*.948],[h*.92,r*.94],[h*.96,r*.33],[h,.13]],9);
      for(const k of [.173,.72,.82])cyl(g,gold,0,h*k,0,r*.988,r*1.01,.35,9);
      gem(g,aqua,0,h+1,0,r*.428,2.72,r*.428);
      return g
    }
    if(s.id===0){
      const {g,rotor}=windmill();const p=at(s,23,18);
      setAt(g,p,ground(p.x,p.z),-.48);root.add(g);space.add(p,2.91,11);this.spinners.push(rotor);
      for(const [x,z,yaw] of [[-15,19,.63],[-22,15,.55],[-12,24,1.44],[35,-16,-.89]]){
        const hut=house();spot(x,z,2.54,6,yaw).add(hut)
      }
      const palaceHill=spot(-43,-25,4,24,.31);palace(palaceHill,4,0x3d9491,cream);
      for(const x of [-33,-50])tower(x,-30,1.45,x===-33?14:10,stone);
      for(let j=0;j<2;j++)for(let i=0;i<8;i++){
        const x=(j?1:-1)*4.64-1.82+sin(i*.42)*1.48,z=32-i*2;
        if(j===0&&i<4)continue;
        const p=spot(x,z);
        cyl(p,oak,0,.38,0,.091,.143,1.32,7);
        if(i<7)for(const h of [.39,.814]){
          const nextX=(j?1:-1)*4.64-1.82+sin((i+1)*.42)*1.48;
          branch(p,0x996240,[0,h,0],[nextX-x,h+ground(nextX,z-2)-ground(x,z),-2],.065)
        }
      }
      this.cascade(root,32,-4,8,4.3);
    }
    if(s.id===1){
      const lava=lit(0xff6329);
      for(let i=0;i<72;i++){
        const a=i*2.4,r=5+rand()*14;
        const p=spot(-39+sin(a)*r,-26+cos(a)*r);
        const h=rand()*5+1;
        cyl(p,i%3===0?0x482e40:0x543244,0,0,0,1.01,1.67,h*2,6);
        cyl(p,lava,0,h-.16,0,1.056,1.072,.174,6)
      }
      for(const [x,z] of [[26,7],[-16,-15],[-19,31],[36,-29]]){
        tower(x,z,2.9,12,0x4c3645);
        const g=spot(x,z);
        for(let j=0;j<4;j++)gem(g,lava,sin(j*1.57)*2.31,5.2,cos(j*1.57)*2.31,.414,4.64,.414)
      }
      const rim=spot(-39,-26);
      cyl(rim,lava,0,-.39,0,7.52,7.4,.52,32)
    }
    if(s.id===2||s.id===7){
      palace(spot(1,-54,4,23),5.2,s.id===2?0xd44761:0x19879c,s.id===2?0xffe1be:0xf3c397);
      for(let i=0;i<8;i++){
        const a=(i+.5)*tau/8;
        tower(sin(a)*46,cos(a)*44,1.6,7+4*(i%3),s.id===2?0xeb8c83:0x54abad)
      }
    }
    if(s.id===3){
      for(const [x,z] of [[-29,-17],[37,-22],[11,-52],[38,32],[-40,24]]){
        const g=spot(x,z,4.51,16);
        cyl(g,0xba6541,0,3.5,0,4.56,4.72,11,12);
        cyl(g,slate,0,9.42,0,1.83,5.18,2.69,12);
        for(let i=0;i<5;i++){
          const h=4+rand()*15,b=(i-2)*1.21;
          cyl(g,0x764555,b,10+h*.5,0,.62,.73,h);
          for(let j=0;j<4;j++)cyl(g,gold,b,10+h*(j/4+.22),0,.713,.713,.47)
        }
        for(const y of [1.7,6.87]){
          hoop(g,oak,0,y,0,4.72,.2).rotation.x=1.57;
          for(let j=0;j<12;j++)box(g,glow,4.49*sin(j*tau/12),y+1,4.49*cos(j*tau/12),1.66,1.18,.36).rotation.y=j*tau/12
        }
        const wheel=gearWheel();
        setAt(wheel,at(s,x,z+4.71),g.position.y+4,s.yaw);root.add(wheel);this.spinners.push(wheel)
      }
      for(const x of [-26,33]){
        const pipe=spot(x,0);
        stroke(pipe,0xcb733c,.69,[[0,-3,0],[0,8,0],[0,9,-2],[0,9,-13],[0,7,-16],[0,-2,-16]],20)
      }
    }
    if(s.id===4){
      const g=spot(-39,-26,5,14);
      for(let j=0;j<8;j++)box(g,j%2?0x465a58:0x85945b,0,j*1.38,0,17-j*1.57,1.66,16-j*1.57);
      hoop(g,gold,0,13,0,3,.49);gem(g,aqua,0,13,0,1,2.2,1);
      for(const x of [-10,10])for(const z of [-43,-27,-16]){
        const p=tower(x,z,1.83,10,0x536966);
        for(let i=0;i<6;i++)quill(p,0x2b6538,[[0,9,0],[2*sin(i),6,2*cos(i)],[2.37*sin(i),.7,2.37*cos(i)]],.237)
      }
    }
    if(s.id===5){
      // An open-ended vault of rock, with a passable upper ridge.
      for(let j=0;j<8;j++){
        const z=14-j*8;
        const g=spot(0,z);
        const h=24-g.position.y;
        for(let i=-5;i<=5;i++){
          const a=i*.306,r=34;
          const x=r*sin(a),y=cos(a)*h;
          const col=[0x785489,0x574674,0x976ca6][(i+6+j)%3];
          const b=oval(g,col,x,y,0,7.2,4,8.3,true);b.rotation.z=-a;
          if(i%2===0)gem(g,i%4?aqua:lit(0xffbcea),x,y-3.38,0,.86,1+rand()*5,.86);
          const p=at(s,x,z);space.add(p,5.47,7,24-h+y-3.8)
        }
      }
    }
    if(s.id===6){
      for(let i=0;i<46;i++){
        const a=i*2.4,r=31+rand()*24;
        if(abs(sin(a)*r)<8)continue;const g=spot(sin(a)*r,cos(a)*r,1.98,7.1);
        for(let j=0;j<3;j++)box(g,j%2?0xffcce1:0xfff8ee,0,j*2.2,0,4.3-j*.8,3.1,4.3-j*.8,.89).rotation.y=j*.7
      }
      for(const x of [-6,6])tower(x,-41,1.47,8,0xdecac5)
    }
    if(s.id===7||s.id===8){
      for(let i=0;i<134;i++){
        const x=rand()*116-58,z=rand()*112-56;
        if(hypot(x,z+34)<13)continue;
        const p=at(s,x,z);if(floorAt(p)>1)continue;
        const g=spot(x,z),c=[0xff7057,0xefad61,0x985ad6,0x2db8ab][i%4];
        const h=1.1+rand()*2.14;
        for(let j=-1;j<=1;j++)quill(g,c,[[0,-.2,0],[j*.6,h*.53,.19],[j*.92,h*(1.12-rand()*.42),0]],.205,.92,5,.42);
        if(i%2===0)oval(g,aqua,0,h*.82,.01,.178,.298,.178,true)
      }
      if(s.id===8){
        for(let i=0;i<11;i++){
          const a=.64+i*.495;
          tower(sin(a)*15,-34+cos(a)*15,1.23,13,0x3e3e6c)
        }
      }
    }
    if(s.id===9){
      for(let i=0;i<5;i++){
        const g=spot(0,-48-i*3);
        hoop(g,i%2?gold:aqua,0,8,0,9+i*2,.178,48);
        for(let j=0;j<12;j++)gem(g,glow,(9+i*2)*sin(j*tau/12),8+(9+i*2)*cos(j*tau/12),0,.345,.812,.345)
      }
      spot(-16,20).add(house());spot(33,4).add(gearWheel());
      for(const x of [-14,14])tower(x,-33,1.77,21,0x555282)
    }
    for(let i=0;i<4;i++){
      const p=at(s,(i%2?1:-1)*(39+rand()*44),-51+rand()*45),h=s.altitude+21+rand()*22;
      const r=3.55+rand()*5;
      const g=hangingRock(detail,[p.x,h,p.z],r);
      space.add(p,r*.93,r*1.06,h-r);
      if(i%2===0){const keep=group(g);keep.scale.setScalar(.43);palace(keep,3.4,s.leaf,cream)}
      else for(let j=0;j<3;j++)gem(g,s.accent,j*1.7-1.26,1.33,0,1.51,2+rand()*4,1.5)
    }
    bake(detail)
  }
  cascade(parent:T.Group,x:number,z:number,h:number,w:number){
    const g=group(parent,x,0,z);
    const mat=cascade.clone();mat.onBeforeCompile=cascade.onBeforeCompile;mat.customProgramCacheKey=()=> 'cascade';mat.vertexColors=false;mat.color.set(0x58d3eb);
    mesh(g,surface(18,20,(u,t)=>[(u-.5)*w*(1+.31*t),h*(1-t*t)-.52,4*t+.15*sin(u*21)]),mat);
    const foam=group(g);
    for(let i=0;i<28;i++)oval(foam,0xc9fffc,(i/28-.5)*w*1.44,.09,3.77+.34*sin(i),.61,.213+.124*cos(i),.48,true);
    bake(foam)
  }
  update(x:number,z:number,t:number){
    this.roots.forEach((r,i)=>r.visible=hypot(x-sites[i].x,z-sites[i].z)<227);
    this.spinners.forEach((m,i)=>m.rotation.z=t*(i%2?.35:-.29)+.31);
  }
}
