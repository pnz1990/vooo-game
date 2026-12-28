import type {Chapter} from '../cotton/game/chapter'
import {across,clouds_,cry,fight,herd,keys,lullaby,melt,out,seed,spring,wake,ways,wedges,type Goer} from './cavern'

// The whole of the sixth island in one go, as somebody would who does not miss a thing. Played by
// cotton-journey.spec.ts without a picture, and by tools/play.mjs with one.
export function journey(m:Goer,done:(name:string)=>void){
   const {run,bot,ways:all}=m,at=(id:string)=>run.book.get(id).at,to=(id:string,near=1.6)=>bot.walk(all,at(id),{near}),step=(name:string,f:()=>unknown)=>{f();done(name)}
   step('the landing',()=>{to('hubLight');bot.wait(.3)})
   step('the hill',()=>{to('hillLight');wedges(m);across(m)})
   step('the crying cloud',()=>{to('backLight');cry(m)})
   step('the clouds',()=>{const {weather}=run;bot.until(()=>!weather.raining&&weather.fall<.1,60);bot.walk(all,at('cloudSign'),{near:1.6}).go(-32.2,-10.2,{near:.5}).leap(-28.6,-9.2,{near:.6,wide:1.9});clouds_(m);seed(m,'star3')})
   step('Nonpareil',()=>{bot.go(-26,-14,{near:2.5,patience:15});to('nonpareil').act('nonpareil')})
   step('the Steps',()=>{to('stepsLight');keys(m)})
   step('the bale',()=>melt(m))
   step('Nod',()=>{to('nodLight');to('praline').act('praline');to('nougat').act('nougat');to('tablet').act('tablet');lullaby(m)})
   step('the sheep',()=>{to('meadowLight');to('dragee').act('dragee');herd(m);seed(m,'star1')})
   step('the Coil',()=>{spring(m);to('coilLight')})
   step('the stars',()=>{wake(m);seed(m,'star2')})
   step('the Lullaby',()=>{to('hubLight');bot.go(1.4,-19.6,{near:.8,patience:14}).wait(.2);run.remember();bot.until(()=>!run.trail.scene,20)})
   step('Sir Floofalot',()=>{out(m);fight(m)})
}
export function play({run,bot,island,said}:{run:Goer['run'];bot:Goer['bot'];island:Chapter;said(s:string):void}){
   const all=ways()
   // Nobody rolls about while he shows the way: the foes have checks of their own.
   run.enemies.length=0;island.works.hoppers.render=()=>{};island.works.hoppers.root.visible=false
   journey({run,bot,ways:all},name=>said(`${name}, ${(bot.seconds/60).toFixed(1)} min`))
}
