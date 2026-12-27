import {describe,expect,it} from 'vitest'
import {isBox} from '../src/gameplay/bodies'
import {rng} from '../src/math'
import {drawn} from '../banana/stage/drawn'
import {at} from '../banana/stage/plan'
import {begin} from './foreman'

// Four thousand pillars, pipes, crates and beams stand about in the factory.
// Sooner or later somebody comes down in between two of them.
describe('Whoever ends up in the middle of things',()=>{
   it('gets out again, wherever that happens',()=>{
      const h=begin('lift' as never),{run}=h,{floor,hero}=run,r=rng(5),stuck:string[]=[]
      run.enemies.length=0
      let wedged=0
      for(let i=0;i<drawn.length;i+=2)for(let k=0;k<3;k++){
         const o=drawn[i]
         const [x,n]=isBox(o)?[r(o[0]-.3,o[1]+.3),r(o[2]-.3,o[3]+.3)]:[o[0]+r(-o[2]-.3,o[2]+.3),o[1]+r(-o[2]-.3,o[2]+.3)]
         // He comes down from as high as he can jump, if there is room for him.
         const top=floor.land(x,-n,isBox(o)?o[5]+.3:o[4]+.3)
         let from=0
         for(const up of [.5,.9,1.3,1.7])if(!from&&top>.5&&!floor.blocked(at(x,n,top+up))&&floor.ceiling(x,-n,top+up)>top+up+1.5)from=top+up
         // Between the vaults of the cellar and the floor of the hall is nothing.
         if(!from||top>8.4&&top<11.9)continue
         run.trail.reset();run.spill=undefined;run.down=0
         hero.set(at(x,n,from),0)
         for(let j=0;j<90&&!run.spill;j++)h.step()
         if(run.spill||!hero.grounded||[0,1,2,3,4,5,6,7].some(q=>!floor.blocked(hero.p.clone().add(at(Math.sin(q*.785)*.32,Math.cos(q*.785)*.32,0)))))continue
         // Does he get anywhere if he pushes on, and jumps now and then?
         const p=hero.p.clone()
         let free=false
         wedged++
         for(let t=0;t<6&&!free;t++){
            hero.set(p,0)
            for(let j=0;j<80&&!free;j++){h.step({east:Math.sin(t*1.047),north:Math.cos(t*1.047),jump:t>2&&j===20,hold:true});if(run.spill||hero.p.distanceTo(p)>.6&&!floor.blocked(hero.p))free=true}
            run.spill=undefined;run.down=0;run.journal.hearts=3
         }
         if(!free)stuck.push([p.x,-p.z,p.y].map(v=>v.toFixed(1)).join())
      }
      process.stderr.write(JSON.stringify({wedged,stuck:stuck.length,list:stuck.slice(0,60)})+'\n')
      expect(wedged).toBeGreaterThan(20)
      expect(stuck).toEqual([])
   },900_000)
})
