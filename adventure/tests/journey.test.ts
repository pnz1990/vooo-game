import {test,expect} from 'vitest';
import {Game,decode,type Save} from '../src/game';
import {Space} from '../src/collision';
import {still} from '../src/travel';
import {sites,at,floorAt,dist,arena} from '../src/land';
import {find,orders,places,type Place} from '../src/places';
import {SONGS,HUSH} from '../../src/audio/compose/songs';
import {Lesson} from '../../src/music/melodica/lesson';
import {keyboard} from '../src/music';

function setup(save:Save|null=null){
  const g=new Game(new Space(),{save:()=>{},chime:()=>{},sound:()=>{},warp:()=>{},page:()=>{},burst:()=>{}});
  g.start(save);return g
}
function talk(g:Game){if(g.mode==='dialog')g.next(true)}
function visit(g:Game,q:Place){
  g.warp(q);g.tick(still,0,1/60);talk(g);g.tick(still,0,1/60);
  expect(g.prompt?.key,q.key).toBe(q.key);
  g.use();talk(g)
}
function play(g:Game){
  expect(g.mode).toBe('music');
  const song=SONGS[g.song],l=new Lesson(song,'guided');
  expect(l.play(song.notes[0].m+1)).toBe('wrong');
  for(const n of song.notes)l.play(n.m);
  expect(l.done).toBe(true);g.songPlayed(1);talk(g)
}
test('new save through all eight Keeper encounters, summit, Rift and ending',()=>{
  const g=setup();
  visit(g,find(sites[0],'bramble'));visit(g,find(sites[0],'chest',1));
  for(const s of sites){
    const id=s.id;
    if(s.gear)visit(g,find(s,'chest'));
    visit(g,find(s,'tablet'));play(g);
    for(const n of orders[id]){
      const q=find(s,'bell',n);
      visit(g,q);
      if(id===1){g.tick({...still,guard:true},0,1/60);g.use(q)}
      if(id===3)for(let j=0;j<3&&!g.taken(q);j++)g.use(q);
      if(id===5||id===7)play(g);
      if(id===8)for(let j=0;j<120;j++)g.tick({...still,dive:true},0,1/60);
      expect(g.taken(q),q.key).toBeTruthy()
    }
    visit(g,find(s,'seal'));play(g);
    if(s.boss){
      expect(g.fight.active).toBe(s);
      const m=g.player;
      // Follow the target with ordinary movement and actions until a real vulnerability opens.
      for(let i=0;i<60*90&&g.fight.active;i++){
        const e=g.fight.keepers(s).find(k=>k.hp>0)!;
        const drain=id===7&&e.exposed<=0;
        const dest=drain?find(s,'valve'):e.pos;
        const d=dist(m.pos,dest);
        const yaw=Math.atan2(m.pos.x-dest.x,m.pos.z-dest.z);
        if(drain&&g.prompt?.kind==='valve')g.use();
        const aim=id===2&&e.exposed===0;
        const exposed=e.exposed>0||id===3||id===1;
        const hit=d<3.78&&exposed;
        g.tick({...still,forward:+(d>1.5),sprint:true,guard:!hit||id===1,dive:m.pos.y>dest.y+.3,held:id>=7&&m.pos.y<dest.y-.6,hit,fire:aim},yaw,1/60)
      }
      expect(g.save.recovered,JSON.stringify([id,g.player.pos,g.fight.keepers(s).map(e=>[e.phase,e.hp,e.pos]),g.health])).toContain(id);
      talk(g);visit(g,find(s,'heart'))
    }else if(id===9){
      expect(g.purpose).toBe('hush');expect([...HUSH.map(n=>n.m),60]).toEqual(SONGS[9].notes.slice(-6).map(n=>n.m));
      g.songPlayed(1);expect(g.mode).toBe('concert');g.homecoming();talk(g);talk(g);
      expect(g.mode).toBe('ending')
    }
    expect(g.save.complete).toContain(id);
    expect(decode(JSON.stringify(g.save))).toEqual(g.save);
    if(id<9)visit(g,find(s,'portal'))
  }
  expect(g.save.finished).toBe(true);expect(g.maxHP).toBe(11);
  expect(g.save.items).toHaveLength(6);
  expect(setup(g.save).save.finished).toBe(true)
});
test('32 physical keys and unique place ids',()=>{
  const html=keyboard();
  expect(html.match(/class="key white"/g)).toHaveLength(19);
  expect(html.match(/class="key black"/g)).toHaveLength(13);
  expect(new Set(places.map(p=>p.key)).size).toBe(places.length)
});
test('movement, extra jump, glide, and underwater surfacing',()=>{
  const g=setup(),m=g.player;
  for(let i=0;i<75;i++)g.tick({...still,held:true,jump:i===0||i===30},0,1/60);
  expect(m.glide).toBe(true);
  const q=arena(sites[8]);g.warp(q);g.tick(still,0,1/60);talk(g);
  for(let i=0;i<300;i++)g.tick({...still,held:true},0,1/60);
  expect(m.pos.y).toBeGreaterThan(-1.6);
  for(let i=0;i<95;i++)g.tick({...still,dive:true},0,1/60);
  expect(m.pos.y).toBeLessThan(-4);
  const ledge=at(sites[0],0,45);g.warp(ledge);
  for(let i=0;i<120;i++)g.tick({...still,forward:1},0,1/60);
  expect(m.pos.z).toBeLessThan(38);expect(m.pos.y).toBeGreaterThanOrEqual(floorAt(m.pos)-.002)
});
test('broken saves never replace defaults and checkpoints refill hearts',()=>{
  const g=setup();
  for(const raw of ['bad','{}',JSON.stringify({...g.save,checkpoint:10}),JSON.stringify({...g.save,bells:[1]})])expect(decode(raw)).toBeNull();
  visit(g,find(sites[0],'lantern'));
  for(let i=0;i<3;i++){g.player.hurt=0;g.hurt()}
  expect(g.health).toBe(3);expect(g.save.checkpoint).toBe(0)
})
