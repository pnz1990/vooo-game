import {SONGS,type MelodicaSong} from '../../src/audio/compose/songs';
import {puzzles,orders,find,type Place} from './places';
import type {Game} from './game';
import {at,clamp,cos,dist,floorAt,sin,type Site,sites,local,type Point} from './land';
import type {Axes} from './travel';

export const recollections=[
  'Here is the meadow before the grey wind. Jan is on his knees. He is teaching a seed to hear the rain.',
  'No belts. No whistles. Bannamageddon broke the first loaf into little pieces so everyone could taste the warm middle.',
  'The sea used to end here. The Great White would wait beside the last lamp until the very last boat got home.'
];

export const arcNames=['Bloom','Cool','Shoot','Turn','Cut','Answer','Blow','Listen','Kindle','Remember'];
export const keyboardTips=[
  'Wake the three flower bells in the order Pip heard them.',
  'Hold Q near a vent and press E to turn the heat back into the mountain.',
  'Get within 15 m of a chime and press F. The slingshot aims up for you.',
  'Turn each gear with E until its gold tooth points up.',
  'Cut the briars at the drum with X, then listen for the next beat.',
  'Each crystal remembers just part of the tune. Answer its little phrase.',
  'Use the striped springs and hold jump to glide to the horns.',
  'Dive with C. Answer the conches down among the coral.',
  'Stay near each lamp until Pip can light it.',
  'Each little island holds a memory. Step close enough to hear it.'
];
export function echoPhrase(id:number,n:number):MelodicaSong{
  const s=SONGS[id],start=orders[id].indexOf(n);
  return {...s,name:puzzles[id][n+1],verse:id===5?'Answer the crystal.':'Echo the conch.',
    notes:s.notes.slice(start,start+2+start)}
}
export const vents=[[-15,14,5],[-2,5,4.9],[19,-3,5],[-35,19,6],[37,26,6],[-39,-26,6.4]];
export const springs=[[-12,19],[4,6],[-18,9],[8,-9],[-11,-17],[28,13]];
export const conveyors=[[-11,6,12,3.4,1],[17,14,13,3.4,-1],[7,-11,13,3.4,1]];
export const updrafts=[[-14,7],[23,9],[-21,-22],[25,-29]];
export const privateTrails=[
  {site:0,x:37,z:-18,item:'sword',clue:'Slice the brambles behind the windmill',name:'A berry for winter'},
  {site:1,x:9,z:38,item:'windBoots',clue:'Use three jumps above the cooled cinders',name:'A fire that waits'},
  {site:2,x:-39,z:16,item:'bubble',clue:'Bring the Protection Bubble to the cloud spring',name:'The forgotten dance'}
] as const;
export const secretSites=privateTrails.map(t=>{
  const s=sites[t.site],p=at(s,t.x,t.z);
  return {...p,y:floorAt(p),info:t}
});
export const secrets=[
  'Jan tucked a summer berry into a hollow tree. When winter came, a whole family of field mice found it.',
  'The Triplets learned to wait for the smallest ember. Their first race back was a tie.',
  'One tiny bubble held the last waltz. Pip heard a second dancer who never needed a crown.'
];

export function ringOrder(s:Site){return orders[s.id].map(i=>puzzles[s.id][i+1]).join(' → ')}
export function nearestSecret(p:Point){return secretSites.find(q=>dist(q,p)<3)}
export class Trials{
  rotations=[2,3,1];hold=0;cooldown=0;lift=0;shimmer=0;
  waiting:Place|null=null;
  constructor(readonly game:Game){}
  reset(){this.hold=this.cooldown=this.lift=0;this.waiting=null;this.rotations=[2,3,1]}
  caption(p:Place){
    const id=p.s.id;
    return arcNames[id]+' · '+p.name+(id===3?' '+['↑','→','↓','←'][this.rotations[p.n]]:id===8?' '+Math.round(this.hold*100)+'%':'')
  }
  allow(p:Place){
    const g=this.game,id=p.s.id,m=g.player;
    if(id===1&&!m.guard){
      g.message('Hold Q and press E to cool the vent.');return false
    }
    if(id===2){
      m.attack=.41;m.yaw=Math.atan2(p.x-m.pos.x,p.z-m.pos.z);
      g.events.sound('sling');g.events.burst(m.pos.clone().set(p.x,p.y+4,p.z),0xffceaa)
    }
    if(id===3){
      this.rotations[p.n]=(this.rotations[p.n]+1)%4;g.events.sound('grind');
      if(this.rotations[p.n]!==0){g.message('Turn again until the tooth points up ↑');return false}
    }
    if(id===4){
      if(!m.items.includes('sword')){g.message('Find the Thorn Sword at the Banana Factory.');return false}
      m.attack=.41;g.events.sound('briar')
    }
    if(id===5||id===7){
      this.waiting=p;g.playSong(id,'echo');return false
    }
    if(id===8&&this.hold<1){
      g.message('Keep still for Pip’s light.');return false
    }
    if(id===9)g.talk([{who:'pip',text:recollections[p.n]}]);
    return true
  }
  step(a:Axes,s:Site,dt:number){
    const g=this.game,m=g.player,p=m.pos,id=s.id;
    this.cooldown=Math.max(0,this.cooldown-dt);this.lift=Math.max(0,this.lift-dt);
    this.shimmer=Math.max(0,this.shimmer-dt);
    const target=g.save.bells[id]<3?find(s,'bell',orders[id][g.save.bells[id]]):null;
    if(target&&g.save.songs.includes(id)){
      const d=Math.hypot(dist(p,target),p.y-target.y);
      if(id===8){
        this.hold=clamp(this.hold+(d<2.8?dt*.633:-dt*1.25));
        if(this.hold>=1){g.use(target);this.hold=0}
      }
      if((id===2&&a.fire&&d<15||id===4&&a.hit&&d<3.5)&&m.attack===0){
        g.use(target)
      }
    }
    const {x,z}=local(s,p.x,p.z);
    if(id===1&&m.onGround&&this.cooldown===0){
      for(const [cx,cz,r] of vents)if(Math.hypot(cx-x,cz-z)<r*.88){
        this.cooldown=1.37;
        if(!m.guard)g.hurt();
        m.vel.y=10;m.onGround=false;g.events.sound('ignite');break
      }
    }
    if(id===2)for(const [cx,cz] of updrafts)if(Math.hypot(cx-x,cz-z)<2.25&&p.y<floorAt(at(s,cx,cz))+19){
      m.vel.y=9;m.onGround=false;m.jumpCount=0;this.lift=.61
    }
    if(id===3&&m.onGround)for(const [cx,cz,w,d,dir] of conveyors)if(Math.abs(cx-x)<w*.5&&Math.abs(cz-z)<d*.5){
      m.vel.x+=44*dt*dir*cos(s.yaw);m.vel.z-=44*dt*dir*sin(s.yaw)
    }
    if(id===6&&m.onGround&&this.cooldown===0)
      for(const [cx,cz] of springs)if(Math.hypot(cx-x,cz-z)<1.48){
        this.cooldown=1.56;this.lift=1.1;g.events.sound('spring');
        m.vel.y=22;m.onGround=false;m.jumpCount=0;m.grace=.1;break
      }
  }
}
