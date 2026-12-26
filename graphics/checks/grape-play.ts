import type {Chapter} from '../grape/game/chapter'
import {landing,well} from '../grape/stage/hollow'
import {maroon} from './castaway'
import * as go from './jungle'
import {onFoot} from './reach'

// The whole jungle in one go, from the ledge over the lake to her nose. Played
// by grape-journey.spec.ts without a picture, and by tools/play.mjs with one.
export function journey(m:go.Goer,done:(name:string)=>void){
   const {run,bot}=m,{journal}=run
   bot.wait(1);done('start')
   go.kids(m);done('kids');go.learn(m);done('song')
   go.water(m);done('water');go.wind(m);done('breath');go.murals(m);done('walls');go.floor(m);done('stone')
   go.leaves(m);done('leaves');go.race(m);done('zip')
   go.upTheHill(m);done('hill');go.boots(m);done('boots')
   bot.go(0,-7,{near:.5}).go(.3,-4.1,{near:.3}).go(1.4,-3.3,{near:.4});go.hall(m);done('hall')
   bot.go(0,well.n1+.55,{near:.2}).go(0,well.n1-.6,{near:.3}).go(0,landing.n0-.6,{near:.3});go.ledge(m);go.meet(m);done('zilly')
   go.play(m);bot.until(()=>!run.trail.scene&&run.colossus.up,30).wait(1);done('she walks')
   go.knots(m);done('awake')
   const {gift}=run.colossus.home;bot.until(()=>journal.flags.has('container'),6,()=>bot.towards(gift.x,-gift.z)).until(()=>run.showEnd,9);done('end')
}
/** Somebody who has just landed, and all the ways there are on foot. */
export function ways(){const {run}=maroon();run.enemies.length=0;return onFoot(run,[run.hero.p.clone()])}
export function play({run,bot,island,said}:{run:go.Goer['run'];bot:go.Goer['bot'];island:Chapter;said(s:string):void}){
   const all=ways()
   // Nobody rolls about while he shows the way: the foes have checks of their own.
   run.enemies.length=0;island.works.grumblers.render=()=>{};island.works.grumblers.root.visible=false
   journey({run,bot,ways:all},name=>said(`${name}, ${(bot.seconds/60).toFixed(1)} min`))
}
