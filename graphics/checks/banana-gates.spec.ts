import {describe,expect,it} from 'vitest'
import {Directory} from '../banana/game/places'
import {Floor} from '../banana/game/floor'
import {Journal} from '../banana/game/journal'
import {Run} from '../banana/game/run'
import {at,floorY,landingY,lowY,upper} from '../banana/stage/plan'
import {Hand} from './foreman'
import {flood,type Move} from './seek'

// Somebody very stubborn, with every tool he may have by now, tries to get
// past the machines without starting them.
const all:Move[]=[[true,0,.4],[true,2,2],[false,2,1.6],[true,4,5]]
const fresh=(...flags:string[])=>{const j=new Journal();for(const f of ['parasol','sling','shield',...flags])j.flags.add(f);return new Run(new Floor(new Directory()),j)}
describe('the gates of the high docks',()=>{
   it('has no way onto the crane house without a stair of containers',()=>{
      const run=fresh(),holes:string[]=[]
      const r=flood(run,at(19,50,upper),p=>p.y>upper-2&&-p.z>40&&p.x<44,p=>{const n=-p.z;if(n>71&&p.y>26.9&&run.hero.grounded&&holes.length<4)holes.push([p.x,n,p.y].map(v=>v.toFixed(1)).join())},{grid:2.6,turns:9,moves:all})
      expect(r.left).toBe(0);expect(r.patches).toBeGreaterThan(50);expect(holes).toEqual([])
   },150000)
   it('has no way up the first belt while it runs down',()=>{
      const run=fresh(),holes:string[]=[]
      const r=flood(run,at(42,37,upper),p=>p.x>33&&-p.z>30.5&&-p.z<46&&p.y>upper-3,p=>{if(p.x>62.2&&p.y>landingY-.3&&run.hero.grounded&&holes.length<4)holes.push([p.x,-p.z,p.y].map(v=>v.toFixed(1)).join())},{grid:1.6,turns:8,moves:all,settle:3})
      expect([r.left,r.patches>30,holes]).toEqual([0,true,[]])
   },150000)
   it('has no way up the second belt once the first one runs up',()=>{
      const run=fresh(),holes:string[]=[]
      run.trail.docks.belts.flip()
      const r=flood(run,at(66,39.6,landingY),p=>p.x>60&&p.x<71&&-p.z>32&&-p.z<69&&p.y>landingY-1,p=>{if(-p.z>59.2&&p.y>27.7&&run.hero.grounded&&holes.length<4)holes.push([p.x,-p.z,p.y].map(v=>v.toFixed(1)).join())},{grid:1.6,turns:8,moves:all,settle:3})
      expect([r.left,r.patches>30,holes]).toEqual([0,true,[]])
   },150000)
   it('lights nothing at the end of a belt that stands still',()=>{
      const run=fresh()
      run.hero.set(at(30.6,-24.6,landingY),0)
      for(let k=0;k<240;k++)run.step({east:0,north:0,dash:false,soft:false,guard:false,jump:false,hold:false,interact:false,bonk:false,shoot:false} as never)
      expect(run.journal.completed).toBe(0)
   })
   it('leads back up from the floor of the hall and out of the harbour',()=>{
      const h=new Hand();h.run.hero.set(at(60,14,floorY),0);h.wait(.3)
      expect([h.go(47.4,25.4),h.go(30,25.4)]).toEqual([true,true])
      expect(h.run.hero.grounded&&h.run.hero.p.y>upper-.1).toBe(true)
      h.run.hero.set(at(20,34.6,lowY),0);h.wait(.5)
      expect(h.run.hero.grounded).toBe(true)
   })
})
