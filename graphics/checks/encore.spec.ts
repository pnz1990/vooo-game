import {glide} from './wings'
import {barrow} from '../cherry/stage/canopy'
import {it,expect} from 'vitest'
import {highest} from './dancer'
import {fresh} from './orchard'
import {Drifter} from './drifter'
import {deckOf} from '../cherry/stage/isles'
import {east,timekeeper} from '../cherry/stage/canopy'
import {Journal} from '../cherry/game/journal'

const won=[...highest,'tablet','songGate','metPitt','foughtPitt','king','memory','container','danced','home']
it('Pitt only sends Vooo to safe trailheads after the last dance',()=>{
   const run=fresh('court',5,won,6),j=run.journal
   j.flags.delete('home')
   expect(run.gifts.fly('dance-pondLight')).toBe(false)
   j.flags.add('home')
   expect(run.gifts.fly('dance-light4')).toBe(false)
   run.hero.grounded=false
   expect(run.gifts.fly('dance-pondLight')).toBe(false)
   run.hero.grounded=true
   j.hearts=2
   expect(run.gifts.fly('dance-eastLight')).toBe(true)
   expect(run.objective().hint).toContain('drum')
   const c=new Drifter(run),d=timekeeper.at
   const a=east.on(east.near(d.x+1.1,-d.z-.5).s,-.1)
   c.wait(.4).go(a.x,-a.z,.23).wait(.3).interact().wait(5)
   expect(j.flags.has('barrow')).toBe(true)
   expect(run.objective().hint).toContain('barrow')
   glide(c,[19.35,18.5,barrow.y],{via:[[32,3],[32,18]],slack:6,limit:45})
   c.go(22,20.9,.23).wait(.4)
   expect(j.inventory.has('star2')).toBe(true)
   expect(run.gifts.fly('dance-court')).toBe(true)
   c.wait(.5)
   expect(run.jan.phase).toBe('friend')
   expect(j.hearts).toBe(2)
   expect(run.falls).toBe(0)
})
it('returns from the roof and earns the last heart over the cloud bridge',()=>{
   const run=fresh('court',5,won,6),j=run.journal,c=new Drifter(run)
   j.inventory.add('star3').add('star2')
   const before=j.maxHearts
   expect(run.objective().hint).toContain('pond')
   expect(run.gifts.fly('dance-pondLight')).toBe(true)
   expect(run.objective().hint).toContain('bridge')
   const road=deckOf.get('cloudWay')!.road
   c.wait(.5).go(45.6,-52.6).road(road,true,.5,road.near(56.3,-59.7).station,road.length)
   c.leap(56.3,-59.7,true,true).leap(60.4,-57.2).go(60.6,-57.1,.3).wait(.2)
   expect(run.seeds).toBe(3)
   expect(j.hearts).toBe(before+1)
   expect(run.objective().hint).toBe('Explore Cherry Sky')
   expect(new Journal({version:1,inventory:[...j.inventory],flags:[...j.flags]}).maxHearts).toBe(before+1)
   expect(run.falls).toBe(0)
})
