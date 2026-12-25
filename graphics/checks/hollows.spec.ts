import * as T from 'three'
import {describe,expect,it} from 'vitest'
import {neutral} from '../src/gameplay/player'
import {Chase} from '../cherry/actors/chase'
import type {Orders,Run} from '../cherry/game/run'
import {cavern} from '../cherry/stage/cavern'
import {bearing,depth,ground,hollow,level,limbOf,pods,polar,roofed,shore,wall} from '../cherry/stage/hollows'
import {V,rng} from '../src/math'
import {lights} from '../src/render/field'
import {Solids} from '../src/world/solids'
import {Drifter,lightRoad,rootHollows,surfDown,wakeFlower,wormRide} from './drifter'
import {fresh} from './orchard'

const came=['sling','cloudBell','pondBell','highBell','orchardGate','sawGate'],been=[...came,'sawHollows']
const down=(checkpoint='light1',flags=came,tame=true,veil?:Solids)=>fresh(checkpoint,1,flags,2,tame,veil)
const still=()=>neutral() as Orders,flags=(run:Run)=>run.journal.flags

describe('The Root Hollows',()=>{
   it('wakes the great flower with the light first and the glow second',()=>{
      const run=down(),c=new Drifter(run)
      rootHollows(c,{first:'light'})
      expect([...flags(run)]).toEqual(expect.arrayContaining(['sealLight','sealGlow','bloom']))
      expect(run.journal.completed).toBe(2)
      expect(run.journal.checkpoint).toBe('light2')
      expect(run.falls).toBe(0)
      expect(run.coins).toBeGreaterThan(30)
   })
   it('wakes it just as well the other way round, with the chest behind the fall',()=>{
      const run=down(),c=new Drifter(run)
      rootHollows(c,{first:'glow',chest:true})
      expect([...flags(run)]).toEqual(expect.arrayContaining(['denChest','sealLight','sealGlow','bloom']))
      expect(run.journal.completed).toBe(2)
      expect(run.falls).toBe(0)
   })
   it('can be crossed with every moth and bomb awake',()=>{
      const run=down('light1',came,false),h=run.hero
      let lost=0,hearts=run.journal.hearts
      const c=new Drifter(run,o=>{
         const foe=run.trail.aim?.foe
         if(foe)o.shoot=true
         const near=run.bombs.find(e=>e.hit<0&&e.p.distanceTo(h.p)<1.5&&e.mood!=='doze')
         if(near&&h.grounded&&h.immune<=0){o.jump=o.hold=true}
         run.step(o)
         if(run.journal.hearts<hearts)lost++
         hearts=run.journal.hearts
      })
      rootHollows(c)
      expect(run.journal.completed).toBe(2)
      expect(lost).toBeLessThan(3)
   })
   it('wakes beside each of its lamps with both feet on firm ground',()=>{
      for(const id of ['light1','farLight','beachLight','light2']){
         const run=down(id,id==='light2'?[...been,'sealLight','sealGlow','bloom']:been),h=run.hero
         if(id==='light2')run.journal.completed=2
         for(let i=0;i<80;i++)run.step(still())
         expect(h.grounded&&run.falls===0,id).toBe(true)
         expect(run.floor.haven(h.p,new V()),id).toBe(true)
         expect(h.p.distanceTo(run.book.get(id).at),id).toBeLessThan(2.6)
      }
   })
   it('goes on from every lamp, whatever has been done so far',()=>{
      // Up on the far ledge, with the light still to be sent.
      let run=down('farLight',[...been,'farLight']),c=new Drifter(run),{glass}=run.trail.depths
      c.wait(.6)
      while(glass[0].target!=='lens2')c.sling('lens1',glass[0].o.at,()=>glass[0].age<.2).wait(.8)
      c.go(...polar(174.5,18.2),.4)
      while(glass[1].target!=='sealLight')c.sling('lens2',glass[1].o.at,()=>glass[1].age<.2).wait(.8)
      c.until(()=>flags(run).has('sealLight'),4)
      surfDown(c);wormRide(c);wakeFlower(c)
      expect(run.falls).toBe(0)
      // On the beach, with the light sent and the worm asleep.
      run=down('beachLight',[...been,'sealLight','farLight','beachLight']);c=new Drifter(run)
      c.wait(.6);wormRide(c);wakeFlower(c)
      expect(run.falls).toBe(0)
      // On the beach again, with the worm at home and the light to be sent.
      run=down('beachLight',[...been,'sealGlow','beachLight']);c=new Drifter(run)
      c.wait(.6).go(...polar(357,10)).go(...polar(20,9.6)).go(...polar(50,11.8))
      lightRoad(c,{from:'floor'});wakeFlower(c)
      expect(run.falls).toBe(0)
      // Both are open, and the game was closed before the flower was.
      run=down('beachLight',[...been,'sealGlow','sealLight','beachLight']);c=new Drifter(run)
      c.wait(.6);wakeFlower(c)
      expect(flags(run).has('bloom')).toBe(true)
      // Or he asked for the last lantern in the middle of it.
      run=down('beachLight',[...been,'sealGlow','sealLight','beachLight']);c=new Drifter(run)
      c.until(()=>!!run.trail.depths.scene,6);run.resume();wakeFlower(c)
      expect(flags(run).has('bloom')).toBe(true)
   })
   it('sends light only where a dewdrop points',()=>{
      const run=down('farLight',[...been,'farLight']),{depths}=run.trail,[g1,g2]=depths.glass,c=new Drifter(run)
      const knock=(g:typeof g1,to:string)=>{while(g.target!==to){depths.turn(g);c.wait(.6)}}
      // The second one is turned to the bud, but nothing falls into it.
      knock(g2,'sealLight');c.wait(3)
      expect(flags(run).has('sealLight')).toBe(false)
      expect(depths.charge).toBe(0)
      // The fern reaches for light and rolls up again without it.
      knock(g1,'fern');c.wait(1.6)
      expect(depths.bridge).toBe(true)
      knock(g1,'lens2')
      c.wait(1.3)
      expect(flags(run).has('sealLight')).toBe(true)
      // A bud that has drunk its fill keeps the fern where it is.
      c.wait(14)
      expect(depths.bridge).toBe(true)
   })
   it('gives time to cross the fern, and never rolls it up underfoot',()=>{
      const run=down('farLight',[...been,'farLight']),{depths}=run.trail,[g1]=depths.glass,c=new Drifter(run),fern=limbOf.get('fern')!.road
      const knock=(to:string)=>{while(g1.target!==to){depths.turn(g1);c.wait(.6)}}
      expect(run.floor.surface(fern.at(6).x,fern.at(6).z,fern.at(6).y+.3)).toBeLessThan(30)
      knock('fern');c.wait(1.5);knock('root');c.wait(5)
      expect(depths.bridge).toBe(true)
      c.wait(6)
      expect(depths.bridge).toBe(false)
      expect(depths.fern).toBe(0)
      knock('fern');c.wait(1.6)
      const mid=fern.at(6);run.hero.set(new V(mid.x,run.floor.surface(mid.x,mid.z,mid.y+.3),mid.z),0)
      knock('root');c.wait(12)
      expect(depths.bridge).toBe(true)
      expect(run.hero.p.y).toBeGreaterThan(34)
   })
   it('never sails without him, and comes back when he falls off',()=>{
      const run=down('beachLight',[...been,'sealLight','beachLight']),{worm}=run.trail.depths,c=new Drifter(run)
      const asleep=worm.s
      c.wait(8)
      expect(worm.s).toBe(asleep)
      c.go(...polar(302,14.2),.6).sling('pod0',pods[0].at,()=>worm.awake).until(()=>worm.fed===1,8)
      // The next fruit is within reach from the beach. It waits for him all the same.
      c.sling('pod1',pods[1].at,()=>worm.ripe===2).wait(9)
      expect(worm.s).toBeLessThan(shore+.3)
      const j=worm.joints[3];c.leap(j.x,-j.z).until(()=>worm.s>shore+5,9)
      // Overboard.
      const h=run.hero,side=h.p.clone().setY(0).normalize(),o0=still()
      o0.jump=o0.hold=true;o0.east=side.x;o0.north=-side.z;run.step(o0)
      for(let i=0;i<120*3&&!run.spill;i++){const o=still();o.east=side.x;o.north=-side.z;o.dash=true;run.step(o)}
      expect(run.spill?.water).toBe(true)
      for(let i=0;i<120*3;i++)run.step(still())
      expect(run.falls).toBe(1)
      expect(depth(h.p.x,-h.p.z)).toBeLessThan(0)
      c.until(()=>Math.abs(worm.v)<.01&&worm.distance(h.p)<4,20)
      expect(worm.awake).toBe(true)
      c.go(...polar(302,14.2),.6)
      const k=worm.joints[3];c.leap(k.x,-k.z).until(()=>worm.fed===2,12)
      expect(worm.aboard).toBe(true)
   })
   it('puts everything where he can pick it up, and turns it towards him',()=>{
      const run=down('beachLight',[...been,'sealLight','sealGlow','bloom','caps','farLight','beachLight']),{floor,book}=run,contact=floor.contact!,lost:string[]=[],shut:string[]=[]
      new Drifter(run).wait(2)
      for(const o of book.items){
         // What hangs over the slide, the worm and the ride is met on the way.
         if(o.area!==1||/^(surf|ride|coil|lap)\d/.test(o.id))continue
         let near=false
         for(let r=0;r<=1.2&&!near;r+=.4)for(let k=0;k<(r?8:1)&&!near;k++){
            const x=o.at.x+Math.sin(k*Math.PI/4)*r,z=o.at.z+Math.cos(k*Math.PI/4)*r
            for(const y of [floor.surface(x,z,o.at.y+.6),o.at.y-.5,o.at.y-1])
               if(o.at.y-y<1.4&&contact.penetration(new V(x,y+.03,z))<.06){near=true;break}
         }
         if(!near||contact.penetration(new V(o.at.x,o.at.y-.4,o.at.z))>.12||floor.surface(o.at.x,o.at.z,o.at.y+1.3)>o.at.y)lost.push(o.id)
      }
      expect(lost).toEqual([])
      for(const o of book.places)if(o.area===1&&(o.kind==='chest'||o.kind==='sign')){
         expect(o.angle,o.id).toBeTypeOf('number')
         const x=o.at.x+Math.sin(o.angle!)*1.1,z=o.at.z+Math.cos(o.angle!)*1.1,y=floor.surface(x,z,o.at.y+.5)
         if(Math.abs(y-o.at.y)>.45||contact.penetration(new V(x,y+.03,z))>.06)shut.push(o.id)
      }
      expect(shut).toEqual([])
   })
   it('sends a moth after him only with a warning, and not at all once the flower is awake',()=>{
      const visit=(list:string[])=>{
         const run=down('farLight',list,false),h=run.hero,moth=run.moths.find(m=>m.def.id==='moth1')!
         run.enemies.length=0;run.enemies.push(moth)
         let stared=0,warned=99,swoops=0,hearts=run.journal.hearts
         for(let i=0;i<120*14;i++){
            const was=moth.mood
            run.step(still())
            if(moth.mood==='stare')stared+=1/120
            if(moth.mood==='swoop'&&was!=='swoop'){swoops++;warned=Math.min(warned,stared);stared=0}
            hearts=Math.min(hearts,run.journal.hearts)
         }
         void h
         return {swoops,warned,hearts}
      }
      const hostile=visit([...been,'farLight']),peaceful=visit([...been,'farLight','sealLight','sealGlow','bloom'])
      expect(hostile.swoops).toBeGreaterThan(0)
      expect(hostile.warned).toBeGreaterThan(.6)
      expect(peaceful.swoops).toBe(0)
      expect(peaceful.hearts).toBe(3)
   })
   it('leaves no dry spot in the pool from which there is no way back',()=>{
      // All dry ground hangs together. Even the hide-out behind the fall has
      // a narrow way along the wall.
      const size=.4,cells=new Map<string,[number,number]>(),dry=(x:number,n:number)=>Math.hypot(x,n)<wall(bearing(x,n),28)-.3&&ground(x,n)>level-.3
      for(let i=-55;i<=55;i++)for(let j=-55;j<=55;j++)if(dry(i*size,j*size))cells.set(`${i},${j}`,[i,j])
      const lands:[number,number][]=[]
      while(cells.size){
         const [,first]=[...cells][0],queue=[first],land:[number,number][]=[]
         cells.delete(first.join())
         while(queue.length){
            const [i,j]=queue.pop()!;land.push([i*size,j*size])
            for(const [a,b] of [[1,0],[-1,0],[0,1],[0,-1]] as const){const k=`${i+a},${j+b}`,next=cells.get(k);if(next){cells.delete(k);queue.push(next)}}
         }
         lands.push([land.length*size*size,Math.round(bearing(...land[0]))])
      }
      expect(lands.filter(([area])=>area<200),'[square metres, bearing]').toEqual([])
      expect(lands.length).toBe(1)
   })
   it('holds together, however he is pushed about in it',()=>{
      const r=rng(9),run=down('light1',[...been,'sealLight','sealGlow','bloom','caps','farLight','beachLight']),h=run.hero,rock=run.floor.contact!.world
      const spots:[number,number,number][]=[[10,18,37.2],[25,17,37.2],[98,17,34.8],[108,18,34.8],[170,17.5,34.9],[340,12,28],[320,14,28.2],[60,12,28],[100,13,28],[135,13,28],[20,5.5,27.4],[0,8,27.5],[70,6,36.2],[225,11,33.7]]
      const a=new V(),way=new V(),was=new V()
      for(let k=0;k<42;k++){
         const [deg,q,y]=spots[k%spots.length],[x,n]=polar(deg,q)
         run.trail.reset();run.spill=undefined;run.down=0;run.journal.hearts=3
         h.set(new V(x,run.floor.surface(x,-n,y+.6),-n),0);h.safe.copy(h.p);was.copy(h.p)
         let angle=r(-3,3),hung=0
         for(let i=0;i<120*8;i++){
            if(i%45===0)angle+=r(-.9,.9)
            run.step({...still(),east:Math.sin(angle),north:Math.cos(angle),dash:true,jump:i%62===0||i%62===34,hold:i%62<56})
            run.journal.hearts=3
            const p=h.p,label=p.toArray().map(v=>v.toFixed(2)).join(' '),d=p.distanceTo(was)
            hung=!h.grounded&&!run.trail.busy&&!run.spill&&d<1e-4?hung+1:0
            expect(hung,`hangs at ${label}`).toBeLessThan(130)
            if(!run.spill&&!run.trail.busy){
               expect(roofed(p.x,-p.z,p.y)||hollow(p.x,-p.z,p.y)||-p.z<-19,`outside at ${label}`).toBe(true)
               // His spine never slips through a skin of rock.
               if(d>1e-4&&d<.6){
                  a.copy(was).y+=.73;way.subVectors(p,was).multiplyScalar(1/d)
                  const hit=rock.hit(a,way,d)
                  expect(!!hit&&hit.distance<d-1e-6,`through the rock at ${label}`).toBe(false)
               }
            }
            was.copy(p)
         }
      }
   },60000)
   it('gives a good view from every ledge and from the beach',()=>{
      const hall=cavern(lights()),veil=new Solids(new T.Group());veil.add(new T.Mesh((hall.getObjectByName('Hall blocks') as T.Mesh).geometry))
      const run=down('light1',[...been,'sealLight','sealGlow','bloom'],true,veil),h=run.hero,lens=new T.PerspectiveCamera(49,16/9),c=new Chase(lens,run)
      const spots:[string,number,number,number][]=[]
      for(const [deg,q,y] of [[-8,18.4,37.6],[8,17,37.6],[24,18,37.6],[88,18,35],[98,16.6,35],[112,17.6,35],[156,18,35.3],[170,17.4,35.3],[182,18,35.3],[330,11,29],[344,12,29],[352,9,29],[8,9.4,29],[40,12,29],[70,12.4,29],[110,12.4,29],[135,13.4,29]] as const){
         const [x,n]=polar(deg,q);spots.push([`${deg}/${q}`,x,run.floor.surface(x,-n,y),-n])
      }
      let poor=0,all=0
      for(const [name,x,y,z] of spots)for(let k=0;k<8;k++){
         const heading=k*Math.PI/4
         h.p.set(x,y,z);h.v.set(0,0,0);h.grounded=true;h.yaw=Math.PI-heading
         c.reset();c.heading=heading;(c as unknown as {bearing:number}).bearing=heading
         for(let i=0;i<50;i++){run.t+=1/60;c.render(1/60)}
         const eye=lens.position,to=new V(x,y+.9,z).sub(eye),far=to.length()
         expect(veil.hit(eye,to.normalize(),far-.2),`a wall block hides him at ${name}, heading ${k*45}`).toBeNull()
         all++;if(-lens.rotation.x>.85||far<1.3)poor++
      }
      expect(poor/all).toBeLessThan(.06)
   },30000)
})
