import {expect,it,vi} from 'vitest'
import {PerspectiveCamera} from 'three'
import {Chase} from '../banana/actors/chase'
import {Journal} from '../banana/game/journal'
import {at,cellarY,chamber,lobby,side,tunnel,upper,vaultAt} from '../banana/stage/plan'
import {gate} from '../banana/stage/gate'
import {pylons,trunks} from '../banana/stage/roofs'
import {drawers,office,shelf} from '../banana/stage/tower'
import {Hand} from './foreman'

vi.stubGlobal('matchMedia',()=>({matches:false}))
// Puts him down somewhere, looks at him from there, and says where the lens is.
const studio=()=>{
   const j=new Journal();j.completed=5
   for(const id of ['light1','light2','light3','lift','sword','tunnel','doorCut','cageCut','liftUp','shaft'])j.flags.add(id)
   const h=new Hand(j),camera=new PerspectiveCamera(49,16/9,.045,1850),lens=new Chase(camera,h.run)
   return (x:number,n:number,y:number,bearing:number)=>{
      h.run.trail.reset();h.run.hero.set(at(x,n,y),Math.PI-bearing);h.wait(.1);lens.reset()
      // Where there is little room behind him, it takes a moment to climb over him.
      for(let i=0;i<48;i++){h.step({},2);lens.render(1/60)}
      const c=camera.position,p=h.run.hero.p
      // A root may lie there, or a heap: then he is beside it.
      expect(Math.hypot(p.x-x,p.z+n),'he is still where he was put').toBeLessThan(1.2)
      expect(c.distanceTo(p),'it follows him').toBeLessThan(7)
      expect(c.y,'and is over the floor').toBeGreaterThan(p.y)
      return {x:c.x,n:-c.z,y:c.y}
   }
}
it('keeps the lens out of the shoulders of the vaults',()=>{
   const look=studio(),wrong:string[]=[]
   for(const [name,x0,x1,n0,n1,spring,top] of [['side',lobby.x1+1.6,chamber.x0-.6,side.n0-.4,side.n1+.4,side.spring,side.top],['tunnel',tunnel.x0+1,tunnel.east-1,tunnel.n0,tunnel.n1,tunnel.spring,tunnel.top],['chamber',chamber.x0+1,chamber.brink-1,chamber.n0,chamber.n1,chamber.spring,chamber.top]] as const)
      for(const fx of [.1,.5,.9])for(const fn of [.2,.5,.8])for(let k=0;k<8;k++){
         const g=k*Math.PI/4,c=look(x0+(x1-x0)*fx,n0+(n1-n0)*fn,cellarY,g)
         // Only while it is under this vault: it may look in from the next room.
         if(c.x<x0||c.x>x1)continue
         const f=(c.n-n0)/(n1-n0)
         if(f<0||f>1||c.y>vaultAt(f,spring,top))wrong.push([name,fx,fn,g.toFixed(1),c.x.toFixed(1),c.n.toFixed(1),c.y.toFixed(1)].join())
      }
   expect(wrong).toEqual([])
},900_000)
it('keeps him and the lens out of the chests of drawers in the office',()=>{
   const look=studio(),wrong:string[]=[]
   const inside=(c:{x:number;n:number;y:number})=>drawers.some(([x,n])=>Math.abs(c.x-x)<.6&&Math.abs(c.n-n)<.3&&c.y<office.y+2.2)
   for(const x of [54,56.5,58.6])for(const n of [-51.6,-49.6])for(let k=0;k<12;k++){const c=look(x,n,office.y+.1,k*Math.PI/6);if(inside(c))wrong.push([x,n,k].join())}
   expect(wrong).toEqual([])
   const h=new Hand();h.run.hero.set(at(55.8,-49.4,office.y+.1),0);h.go(55.8,-46,{patience:3})
   expect(-h.run.hero.p.z).toBeLessThan(-47.2)
},900_000)
it('stops him at the leaves of the great gate as long as it is shut',()=>{
   const h=new Hand();h.run.hero.set(at(108,gate.n,gate.y),0);h.go(114,gate.n,{patience:4})
   expect(h.run.hero.p.x).toBeGreaterThan(110.8);expect(h.run.hero.p.x).toBeLessThan(111.6)
})
it('leads round the trunk that comes up through the quay, and not through it',()=>{
   expect(trunks.length).toBe(pylons.length)
   const o=trunks[0],n=o.n+o.dn*.375,x=o.x+o.dx*.375
   const h=new Hand();h.run.hero.set(at(x-2.4,n,upper),0);let near=9
   h.watch=()=>{near=Math.min(near,Math.hypot(h.run.hero.p.x-x,-h.run.hero.p.z-n))}
   h.go(x+2.4,n,{patience:3});expect(near).toBeGreaterThan(.7)
})
it('leaves the landing below the clock free to walk on',()=>{
   const h=new Hand();h.run.hero.set(at(59,-76.6,shelf.y),0)
   // The first look at the tower, which nobody may walk through.
   h.wait(.2);for(let i=0;i<4000&&h.run.trail.scene;i++)h.step()
   expect(h.run.hero.p.y).toBeCloseTo(shelf.y,1)
   for(const [x,n] of [[64.8,-76.8],[64.8,-71],[59.2,-71],[59,-76.6]] as const)expect(h.go(x,n,{patience:4})).toBe(true)
})
