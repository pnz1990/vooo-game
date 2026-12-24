import {expect,it} from 'vitest'
import {Journal} from '../banana/game/journal'
import {at} from '../banana/stage/plan'
import {Hand} from './foreman'

// Whoever wanders off hears from Pip how to get back, and not what there is to
// do on another floor.
const hall1=['westSwitch','eastSwitch','feed','light1'],wheels=[...hall1,'press','steam','wheelS','wheelM','wheelL'],lit2=[...wheels,'lift','light2'],roots=[...lit2,'rootsOpen','sword','doorCut','gateCut','raftA','raftB','raftC','basket','rootW','rootE','rootS'],lit3=[...roots,'wheelF','light3','tunnel'],lit4=[...lit3,'liftUp','shaft','airA','airB','airC','spineOn','clock','light4'],roof=[...lit4,'pendulum','shifted','roof'],lit5=[...roof,'stayA','stayB','stayC','draft','tablet','whistle','light5']
const low:[number,number,number]=[8,35,15.5],floor:[number,number,number]=[56,16,12],bank:[number,number,number]=[40,-5,.7],pit:[number,number,number]=[50,-24,.94]
it.each([
   ['the lower quay',1,hall1,low,'Back up with the basket'],['the lower quay',3,lit3,low,'Back up with the basket'],
   ['the hall',2,lit2,floor,'Climb the crates, up to the belt'],['the hall',3,lit3,floor,'Climb the crates, up to the belt'],
   ['a pit in the hall',2,lit2,[88,-6,10],'Climb the crates, up to the belt'],
   ['the bank of the lake',2,lit2.concat('rootsOpen','sword','doorCut','gateCut'),bank,'Wind up the gate'],
   ['the bank of the lake',3,lit3,bank,'Back to the freight lift'],['the bank of the lake',4,roof,bank,'Back to the freight lift'],['the bank of the lake',5,lit5,bank,'Back to the freight lift'],
   ['the bottom of the shaft',4,roof,pit,'Up with the freight lift'],['the bottom of the shaft',5,lit5,pit,'Up with the freight lift'],
   ['the tunnel',2,roots,[90,-16,.7],'Out to the far shore'],['the far shore',3,lit3,[98.4,1,.7],'Back through the tunnel'],
   ['the hall',5,lit5,floor,'Through the big gate']
] as [string,number,string[],[number,number,number],string][])('in %s after lantern %i',(_,done,flags,where,hint)=>{
   const j=new Journal();j.completed=done;j.checkpoint='light'+done;for(const f of flags)j.flags.add(f)
   const h=new Hand(j);h.run.hero.set(at(...where),0);h.run.trail.reset();h.wait(.3)
   expect(h.run.objective().hint).toBe(hint)
})
