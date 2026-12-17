import {test,expect} from 'vitest';
import {Scene} from 'three';
import {Space} from '../src/collision';
import {grove} from '../src/grove';
import {Architecture} from '../src/architecture';
import {Actors} from '../src/actors';
import {Game} from '../src/game';
import {still,type Axes} from '../src/travel';
import {sites,dist,ground,cos,sin,type Point} from '../src/land';
import {seatFinds,find,type Place} from '../src/places';
import {Lesson} from '../../src/music/melodica/lesson';
import {SONGS} from '../../src/audio/compose/songs';
import {echoPhrase} from '../src/trials';

// This solver uses only heading, controller inputs and prompts. No state edits or test warps.
function route(space:Space,from:Point,to:Point){
  type Node=Point&{score:number,cost:number,prev?:Node};
  const step=1.13;
  const start:Node={x:from.x,z:from.z,cost:0,score:0},queue=[start];
  const visited=new Set<number>();
  const cost=new Map<number,number>();
  const key=(p:Point)=>Math.round((p.x-from.x)/step)*10000+Math.round((p.z-from.z)/step);
  while(queue.length&&visited.size<12000){
    queue.sort((a,b)=>b.score-a.score);
    const q=queue.pop()!,k=key(q);
    if(visited.has(k))continue;
    visited.add(k);
    if(dist(q,to)<2.1){
      const trail:Point[]=[to];
      let p:Node|undefined=q;
      while(p?.prev){trail.unshift(p);p=p.prev}
      return trail
    }
    const y=ground(q.x,q.z);
    for(let j=0;j<8;j++){
      const a=j*Math.PI/4,d=step*(j%2?Math.SQRT2:1);
      const x=q.x+d*sin(a),z=q.z+d*cos(a),k=key({x,z});
      if(visited.has(k))continue;
      const h=ground(x,z),c=q.cost+d+Math.abs(h-y)*.6;
      if((cost.get(k)??Infinity)<=c)continue;
      if(space.near(x,z).some(o=>o.top>h+.4&&o.bottom<h+1.6&&Math.hypot(o.x-x,o.z-z)<o.r+.74))continue;
      cost.set(k,c);queue.push({x,z,score:c+dist({x,z},to)*1.18,cost:c,prev:q})
    }
  }
  return [to]
}
test('finish via controller movement and playable songwind routes in the generated world',()=>{
  const space=new Space(),scene=new Scene();
  for(const s of sites)grove(s,space);
  new Architecture(scene,space);seatFinds(space);
  const g=new Game(space,{save:()=>{},chime:()=>{},sound:()=>{},warp:()=>{},page:()=>{},burst:()=>{}});
  new Actors(scene,g);
  g.start(null);
  const m=g.player,p=m.pos;
  let frames=0,cleared=0;
  const step=(target:Point,a:Partial<Axes>={})=>{
    const yaw=Math.atan2(p.x-target.x,p.z-target.z);
    g.tick({...still,...a},yaw,1/60);frames++
  };
  const goto=(q:Place)=>{
    let points=route(space,p,q),prev=p.clone(),stuck=0;
    for(let i=0;i<60*45&&g.mode==='play';i++){
      if(g.prompt===q&&!(q.s.id===8&&q.kind==='bell')){g.use();return}
      if(i%72===71){
        if(dist(p,prev)<.8||stuck>0){
          points=route(space,p,q);stuck=dist(p,prev)<.8?stuck+1:0
        }
        prev=p.clone()
      }
      while(points.length>1&&dist(p,points[0])<1.03)points.shift();
      const dest=points[0],d=dist(p,q),dive=q.y< -1&&p.y>q.y+.44;
      step(dest,{forward:d<1?0:1,right:stuck%3===1?.81:stuck%3===2?-.86:0,sprint:true,
        guard:g.save.items.includes('shield'),jump:stuck>0&&i%36===0,held:!dive&&(stuck>0||m.swimming&&q.y>p.y+.34),dive});
      if(g.taken(q))return
    }
    if(g.mode==='play')throw Error('blocked '+JSON.stringify({q:q.key,at:p.toArray(),target:[q.x,q.y,q.z],d:dist(p,q),other:g.prompt?.key,hp:g.health,toast:g.toast}))
  };
  for(let turns=0;turns<330&&g.mode!=='ending';turns++){
    if(g.mode==='dialog'){g.next(true);continue}
    if(g.mode==='music'){
      const song=g.purpose==='echo'?echoPhrase(g.song,g.trials.waiting!.n):SONGS[g.song];
      const l=new Lesson(song,'guided');for(const n of song.notes)l.play(n.m);
      expect(l.done).toBe(true);g.songPlayed(1);continue
    }
    if(g.mode==='concert'){g.homecoming();continue}
    if(g.fight.active){
      const s=g.fight.active,id=s.id;
      for(let i=0;i<60*110&&g.fight.active;i++){
        const e=g.fight.keepers(s).find(k=>k.hp>0)!;
        const drain=id===7&&e.exposed<=0,target=drain?find(s,'valve'):e.pos;
        const d=dist(p,target);
        if(drain&&g.prompt?.kind==='valve')g.use();
        const strike=d<3.84&&(e.exposed>0||id===3||id===1);
        step(target,{forward:d>1.63?1:0,sprint:true,guard:!strike||id===1,dive:p.y>target.y+.2,held:id>=7&&p.y<target.y-.5,hit:strike,fire:id===2&&e.exposed<=0})
      }
      expect(g.save.recovered,'battle '+s.id).toContain(id);cleared++;continue
    }
    const q=g.goal()!;goto(q)
  }
  expect(g.save.finished,JSON.stringify({mode:g.mode,goal:g.goal()?.key,frames,done:g.save.complete})).toBe(true);
  expect(g.save.complete).toHaveLength(10);expect(cleared).toBe(8);
  console.log('Adventure completed in',frames,'simulation ticks')
},30000)
