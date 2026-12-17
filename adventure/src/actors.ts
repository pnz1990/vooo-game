import {echoArt,Features} from './puzzleArt';
import * as T from 'three';
import {type Game} from './game';
import {type Place,places} from './places';
import {puppet} from './cast';
import {setAt} from './architecture';
import {contact} from './vooo';
import {aqua,arch,brambleTree,chest,gearWheel,glow,gold,lantern,note,slate,starSeed,tabletStone} from './props';
import {group,oval,bake,cyl,gem,hoop,lit,vector} from './forms';
import {cos,sin,clamp,dist,tau,random,floorAt,type Point} from './land';

function prop(p:Place){
  const g=group();
  switch(p.kind){
    case 'bramble':return brambleTree();
    case 'portal':
      hoop(g,gold,0,2.1,0,2,.133);
      for(let j=0;j<17;j++)gem(g,aqua,1.78*cos(j*tau/17),2.1+1.78*sin(j*tau/17),0,.111,.17,.121);
      note(g,0,2.1,0,3,glow);break;
    case 'lantern':return lantern();
    case 'chest':return chest();
    case 'tablet':return tabletStone();
    case 'seed':return starSeed();
    case 'gem':gem(g,lit(0x5dffef),0,0,0,.171,.351,.171);hoop(g,gold,0,0,0,.247,.022,12);break;
    case 'heart':
      for(const s of [-1,1])oval(g,0xf53150,.176*s,0,0,.259,.486,.214).rotation.z=-s*.635;
      oval(g,glow,-.239,.167,.201,.071,.081,.039);hoop(g,gold,0,0,0,.653,.049);break;
    case 'seal':return arch(p.s.accent);
    case 'bell':return echoArt(p);
    case 'valve':{
      const wheel=gearWheel();wheel.scale.setScalar(.55);wheel.position.y=1.35;g.add(wheel);break
    }
    case 'well':
      cyl(g,slate,0,.25,0,1.35,1,.82,9);
      cyl(g,aqua,0,.664,0,1.2,1.2,.054,9);
      hoop(g,gold,0,.69,0,1.26,.08,9).rotation.x=1.57;
      gem(g,glow,0,1.51,0,.28,.71,.28);break
  }
  return bake(g)
}
function ribbon(parent:T.Scene){
  const geo=new T.RingGeometry(.91,1,44).rotateX(-Math.PI/2);
  const mat=new T.MeshBasicMaterial({transparent:true,opacity:.87,depthWrite:false,side:T.DoubleSide});
  const m=new T.Mesh(geo,mat);parent.add(m);
  return (pos?:T.Vector3,r=1,color=0xff563d)=>{
    m.visible=!!pos;
    if(pos){m.position.copy(pos);m.position.y+=.097;m.scale.setScalar(r);mat.color.set(color)}
  }
}
function particles(scene:T.Scene,count:number,size:number,color:number){
  const geo=new T.BufferGeometry(),pos=new T.Float32BufferAttribute(new Float32Array(count*3),3);
  geo.setAttribute('position',pos);
  const mat=new T.PointsMaterial({size,color,transparent:true,depthWrite:false,opacity:.87});
  mat.onBeforeCompile=shader=>{
    shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
      vec2 delta=abs(gl_PointCoord-.5)*2.;
      if(delta.x+delta.y>.87)discard;
      #include <opaque_fragment>
    `)
  };
  const m=new T.Points(geo,mat);m.frustumCulled=false;scene.add(m);
  return {m,pos,mat,count}
}
export class Actors{
  features:Features;
  props=new Map<Place,T.Group>();
  cast:ReturnType<typeof puppet>[]=[];
  shadows:ReturnType<typeof contact>[]=[];
  markers:ReturnType<typeof ribbon>[]=[];
  orbs:T.Mesh<T.SphereGeometry,T.MeshBasicMaterial>[]=[];
  dust;burstFx;burstTime=-1;burstPos=vector();weatherFx;weatherSeeds:number[]=[];
  marker=group();
  constructor(readonly scene:T.Scene,readonly game:Game){
    this.features=new Features(game,scene);
    const templates=new Map<string,T.Group>();
    for(const p of places){
      const k=p.kind+(p.kind==='seal'||p.kind==='bell'?p.s.id+'-'+p.n:'');
      if(!templates.has(k))templates.set(k,prop(p));
      const g=templates.get(k)!.clone();
      scene.add(g);setAt(g,p,p.y,p.s.yaw);
      if(p.kind==='bramble')game.player.space.add(p,1.51,5.4);
      if(p.kind==='seal'){
        for(const s of [-1,1])game.player.space.add({x:p.x+s*2.73*cos(p.s.yaw),z:p.z-s*2.73*sin(p.s.yaw)},.67,5.65)
      }
      this.props.set(p,g)
    }
    for(const e of game.fight.all){
      const m=puppet(e);scene.add(m.g);this.cast.push(m);
      const update=contact(scene),shadow=scene.children.at(-1)!;
      this.shadows.push((p,size)=>{if(size)update(p,size);else shadow.visible=false})
    }
    this.markers=Array.from({length:26},()=>ribbon(scene));
    const ball=new T.SphereGeometry(1,12,8);
    for(let i=0;i<40;i++){const b=new T.Mesh(ball,lit(0xffffff));this.orbs.push(b);scene.add(b)}
    this.burstFx=particles(scene,98,.124,0xffe088);
    this.dust=particles(scene,266,.062,0xfff8bf);
    this.weatherFx=particles(scene,820,.081,0xe1f6ff);
    const rand=random(462);
    for(let i=0;i<820*3;i++)this.weatherSeeds.push(rand());
    gem(this.marker,glow,0,0,0,.171,.299,.176);hoop(this.marker,gold,0,0,0,.348,.039);
    scene.add(this.marker)
  }
  burst(pos:T.Vector3,color:number){
    this.burstTime=0;this.burstPos.copy(pos);this.burstFx.mat.color.set(color).lerp(new T.Color(0xfff2aa),.44)
  }
  update(t:number,dt:number,rain:number){
    const {game}=this,m=game.player,p=m.pos,goal=game.goal();
    this.features.update(t);
    for(const [q,g] of this.props){
      const {kind}=q;
      g.visible=dist(p,q)<(kind==='seal'||kind==='bramble'?117:62)&&
        (kind==='seal'||game.enabled(q)||kind==='bell');
      if(!g.visible)continue;
      if(kind==='gem'||kind==='seed'||kind==='heart'){
        g.rotation.y=t*1.61+q.n;g.position.y=q.y+1.11+.163*sin(t*3+q.n)
      }
      if(kind==='bell'){
        const done=game.taken(q);
        g.getObjectByName('asleep')!.visible=!done;
        g.getObjectByName('awake')!.visible=done;
        if(q.s.id===3)g.getObjectByName('wheel')!.rotation.z=done?t*.87:-game.trials.rotations[q.n]*Math.PI/2
      }
    }
    this.marker.visible=!!goal&&game.mode==='play'&&dist(p,goal)<70;
    if(goal){
      this.marker.position.set(goal.x,goal.y+(goal.kind==='bramble'?4.36:goal.kind==='seal'?3.74:3.11)+.17*sin(t*3),goal.z);
      this.marker.rotation.y=t*1.44
    }
    let ring=0;
    game.fight.all.forEach((e,i)=>{
      const {g,animate}=this.cast[i];
      g.visible=dist(e.pos,p)<(e.boss?91:39)&&(e.boss||e.hp>0);
      if(g.visible){
        if(e.boss&&game.save.recovered.includes(e.s.id))e.phase='peace';
        animate(t);
        if(e.phase==='warn'){
          this.markers[ring++]?.(e.boss?e.target:e.pos,e.boss?2.93:.94);
          if(e.kind==='shark')for(let j=1;j<6;j++)this.markers[ring++]?.(e.pos.clone().lerp(e.target,j/6),.98)
        }
        if(e.exposed>0)this.markers[ring++]?.(e.pos,e.radius*1.49,0x90ff94)
      }
      this.shadows[i](e.pos,g.visible?e.radius*1.66:0)
    });
    for(const z of game.fight.zones){
      const f=z.age/z.life;
      this.markers[ring++]?.(z.pos,z.r*(z.type==='sugar'||z.type==='bomb'?1:f),z.type==='sugar'?0xff9ee2:z.type==='burst'?0xffed88:0xff4627)
    }
    for(;ring<this.markers.length;ring++)this.markers[ring]();
    this.orbs.forEach((o,i)=>{
      const b=game.fight.shots[i];o.visible=!!b;
      if(!b)return;
      o.position.copy(b.pos);o.scale.setScalar(b.kind==='pebble'?.132:b.kind==='bubble'?.384:.246);
      o.material.color.set(b.friendly?0xfffdd2:b.kind==='bubble'||b.kind==='jet'?0x66f8ff:0xff894d)
    });
    const fx=this.burstFx;
    fx.m.visible=this.burstTime>=0&&this.burstTime<1.46;
    if(fx.m.visible){
      const f=this.burstTime+=dt;
      fx.mat.opacity=clamp(1.46-f);fx.m.position.copy(this.burstPos);
      for(let i=0;i<fx.count;i++){
        const a=i*2.41,r=(i%7+1)*.61*f;
        fx.pos.setXYZ(i,r*sin(a),.86+f*(2+i%6)-3.5*f*f,r*cos(a))
      }
      fx.pos.needsUpdate=true
    }
    const dust=this.dust,r=this.weatherSeeds;
    dust.mat.color.set(p.y<-.9?0x99f8ff:game.current.id===1?0xff9233:0xfff8c1);
    for(let i=0;i<dust.count;i++){
      const x=p.x+((r[i]*42+t*.39-p.x)%42+63)%42-21,z=p.z+((r[i+391]*42-p.z)%42+63)%42-21;
      const y=p.y<-.91?p.y+((r[i+870]*12+t*.39)%12)-6:floorAt({x,z})+.36+r[i+570]*4+.24*sin(t+i);
      dust.pos.setXYZ(i,x,y,z)
    }
    dust.pos.needsUpdate=true;
    const w=this.weatherFx;w.m.visible=rain>.06&&p.y>0;
    if(w.m.visible){
      w.mat.opacity=rain*.84;
      w.m.position.copy(p);
      for(let i=0;i<w.count;i++){
        const a=i*3,f=game.current.id===6?1.41:16;
        w.pos.setXYZ(i,r[a]*28-14+sin(i+t),15-((r[a+1]*17+t*f)%17),r[a+2]*28-14)
      }
      w.pos.needsUpdate=true
    }
  }
}
export function fromPoint(q:Point){return vector(q.x,floorAt(q),q.z)}
