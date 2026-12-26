import {AudioEngine} from '../../src/audio/audio'
import {Journal as BerryJournal,satchel,type Island} from '../src/gameplay/journal'
import {FrameBudget} from '../src/render/quality'
import {Pace} from '../shell/pace'
import {renderScale} from '../src/render/style'
import {el} from '../shell/ui/kit'
import {account,after,chapterOf,chapters,current,forget,healed,purse,started,type Chapter} from '../shell/ledger'
import {things} from '../shell/bag'
import {keep,settings} from '../shell/settings'
import {keepHere} from '../shell/offline'
import {arrived,depart,foresee,seen} from '../shell/voyage'
import {Atlas} from './atlas'
import {lampName} from './names'
import * as page from './ui/page'
import {Pad,Steps,holding,paging} from '../shell/pad'
import {step as choose} from '../shell/focus'
import {hearing,keepAwake,padline,watchPads} from '../shell/notice'
import {Bench,askAgain,puzzled} from '../shell/bench'
import {ears} from '../shell/ears'
import {holdStill} from '../shell/fingers'

const params=new URLSearchParams(location.search),qa=params.has('qa'),replay=params.has('replay')
if(!qa)await seen()
const known=(s:string|null)=>chapters.find(o=>o.name===s)?.name
const from=known(params.get('from')),given=known(params.get('at'))
const prefs=settings()
const atlas=new Atlas(el<HTMLCanvasElement>('game'),replay,from??given??current(replay),qa)
const {g}=atlas,hud=el('hud'),audio=new AudioEngine(),budget=new FrameBudget()
audio.setMusicLevel(1)
holdStill()
hud.innerHTML='<div id="screen"></div><div id="warning" role="alert" hidden>Saving is unavailable in this browser.</div>'
const bench=new Bench()
let leaf:page.Leaf='title',before:page.Leaf='title',met=false,says:string|undefined,quiet=0,leaving=false

// What he has with him, as the last island left it.
function traveller():page.Traveller{
   const j=BerryJournal.read(replay),bag=satchel(replay)
   const flags=new Set([...j.flags,...account('cherry',replay).flags])
   return {hearts:j.hearts,most:j.maxHearts,petals:j.petals,gems:purse(replay),seeds:chapters.reduce((n,c)=>n+account(c.name,replay).seeds,0),of:chapters.filter(c=>!c.building).length*3,
      things:bag||flags.size?things(flags):[]}
}
const placeOf=(c:Chapter)=>{const a=atlas.state(c.name);return a.checkpoint==='home'?c.home:lampName[c.name][a.checkpoint]??'Lantern '+Math.max(1,a.lit)}
function show(next:page.Leaf){
   const s=el('screen'),old=document.activeElement?.getAttribute('data-op')
   if(next==='menu'&&leaf!=='confirm'&&leaf!=='pad')before=leaf==='menu'?before:leaf
   leaf=next;hud.dataset.view=next
   const c=chapterOf(atlas.at),begun=started(replay)
   if(next==='title')s.innerHTML=page.title({begun,replay,where:begun?`${chapterOf(current(replay)).title} · ${placeOf(chapterOf(current(replay)))}`:''})
   if(next==='map')s.innerHTML=page.map({list:chapters,at:c,state:o=>atlas.state(o.name),traveller:traveller(),moving:atlas.sailing,says,place:placeOf(c)})
   if(next==='menu')s.innerHTML=page.menu({begun,settings:prefs,things:traveller().things,from:before,replay})
   if(next==='confirm')s.innerHTML=page.confirm(replay)
   if(next==='pad')bench.open(s)
   if(next==='title'||next==='map')atlas.view=next
   if(old&&old!=='left'&&old!=='right')s.querySelector<HTMLElement>(`[data-op="${old}"]`)?.focus({preventScroll:true})
   pad.turn();atHand()
}
function say(words?:string,seconds=0){says=words;quiet=seconds;if(leaf==='map')show('map')}
function preferences(){
   g.state.scale=qa&&params.has('native')?1:renderScale(prefs.quality,budget.scale)
   g.state.reflection=prefs.quality>=3?0:1
   g.resize()
   audio.setMuted(prefs.mute)
}
function sail(to?:Island){
   if(!to||atlas.sailing)return
   if(to===atlas.at){send('ashore');return}
   if(!atlas.can(to)){
      audio.play('pebbleTink');atlas.peek(to);say(chapterOf(to).far,4.5)
      return
   }
   // One leg after the other, so that nobody flies past an island.
   const way=Math.sign(chapters.findIndex(o=>o.name===to)-chapters.findIndex(o=>o.name===atlas.at)),step=atlas.neighbour(way)!
   says=undefined
   if(!atlas.can(step))return
   audio.play('uiMove')
   atlas.go(step,()=>{audio.pip(79,.18);if(step!==to)sail(to);show('map')})
   show('map')
}
function land(name:Island){
   if(leaving)return
   leaving=true
   audio.play('itemGet');audio.duckMusic(.2)
   depart(name,{replay,play:true})
}
function send(op:string){
   if(leaving)return
   audio.unlock();audio.music('title',.8)
   if(op.startsWith('to:')){sail(known(op.slice(3)));return}
   if(op==='camera'||op==='mute'||op==='quality'){
      if(op==='camera')prefs.camera=prefs.camera==='auto'?'manual':'auto'
      else if(op==='mute')prefs.mute=!prefs.mute
      else prefs.quality=(prefs.quality+1)%4
      if(!qa)keep(prefs)
      preferences();audio.play('uiMove');show('menu')
      return
   }
   if(op==='replay'){
      const url=new URL(location.pathname,location.href)
      if(!replay)url.searchParams.set('replay','1')
      location.assign(url);return
   }
   if(op==='erase'){forget(replay);location.assign(new URL(location.pathname+(replay?'?replay=1':''),location.href));return}
   if(op==='continue'){land(current(replay));return}
   if(op==='ashore'){if(leaf==='map'&&!atlas.sailing)land(atlas.at);return}
   if(op==='left'||op==='right'){if(leaf==='map')sail(atlas.neighbour(op==='left'?-1:1));return}
   audio.play(op==='menu'?'pause':'uiMove')
   if(op==='relearn'){bench.learn();return}
   if(op==='forgetpad'){bench.forget();return}
   if(op==='ears'){void bench.hear();return}
   if(op==='back'){const home=leaf==='confirm'||leaf==='pad'&&!met?'menu':before;met=false;show(home)}
   else if(op==='new')show('confirm')
   else if(op==='map'||op==='title'||op==='menu'||op==='pad')show(op)
}
hud.onclick=e=>{const op=(e.target as Element).closest<HTMLElement>('[data-op]')?.dataset.op;if(op)send(op)}
// One can also point at an island, or push the sea along with a finger.
let down:{x:number;y:number}|undefined
el('screen').addEventListener('pointerdown',e=>{down=(e.target as Element).closest('button')?undefined:{x:e.clientX,y:e.clientY}})
el('screen').addEventListener('pointerup',e=>{
   if(!down||leaf!=='map')return
   const dx=e.clientX-down.x
   down=undefined
   if(Math.abs(dx)>46)send(dx>0?'left':'right')
   else{const name=atlas.pick(e.clientX/innerWidth*2-1,1-e.clientY/innerHeight*2);if(name&&name!==atlas.at)sail(name)}
})
// Keys and pads. On the map left and right are the way of the journey. On a
// page they go from one button to the next.
function press(k:string){
   if(k==='left'||k==='right'||k==='up'||k==='down'){
      if(leaf==='map'&&(k==='left'||k==='right')){send(k);return}
      choose(el('screen'),k)
   }else if(k==='ok'){
      const held=document.activeElement?.closest<HTMLElement>('#screen button')
      if(held)held.click()
      else if(leaf==='map')send('ashore')
      else if(leaf==='title')send('continue')
      else el('screen').querySelector<HTMLElement>('.gold')?.click()
   }else if(k==='esc')send(leaf==='title'?'menu':leaf==='map'?'menu':'back')
}
const keys:Record<string,string>={ArrowLeft:'left',KeyA:'left',ArrowRight:'right',KeyD:'right',ArrowUp:'up',KeyW:'up',ArrowDown:'down',KeyS:'down',Enter:'ok',Space:'ok',KeyE:'ok',Escape:'esc'}
addEventListener('keydown',e=>{
   const k=keys[e.code]
   if(!k||e.metaKey||e.ctrlKey||e.altKey)return
   e.preventDefault()
   if(!e.repeat)press(k)
})
// Whoever holds a pad sees which button is chosen, and what the thumbs do.
const pad=new Pad(),steps=new Steps()
let thumbs=!!holding()
function hold(by:boolean){
   if(by===thumbs)return
   thumbs=by;holding(by?pad.make:'');document.documentElement.dataset.device=by?'pad':'keys'
   atHand()
}
function atHand(){
   const box=el('screen')
   padline(!thumbs||leaf==='pad'?'none':leaf==='map'?'map':leaf==='title'?'title':'page',pad.make,box)
   if(!thumbs||leaf==='map'||leaf==='pad'||box.contains(document.activeElement))return
   (box.querySelector<HTMLElement>('.gold')??box.querySelector<HTMLElement>('button'))?.focus({preventScroll:true})
}
for(const kind of ['keydown','pointermove','pointerdown'] as const)addEventListener(kind,e=>{if(!('movementX' in e)||e.movementX||e.movementY||kind==='pointerdown')hold(false)})
function grip(dt:number){
   if(!pad.read())return
   if(pad.fresh.length||pad.moving)hold(true)
   if(pad.raw!.direct&&pad.fresh.length)askAgain()
   // A pad the browser does not understand is seen to before the journey.
   if(leaf!=='pad'&&!atlas.sailing&&!leaving){
      if(pad.raw!.mapping!=='standard'&&!ears.settled)return
      const why=puzzled(pad)
      if(why){before=leaf==='menu'||leaf==='confirm'?before:leaf;show('pad');met=true;if(why==='stranger')bench.learn();return}
   }
   if(leaf==='pad'&&bench.busy(pad,dt))return
   for(const spot of [...pad.fresh]){
      if(!pad.holds(spot))continue
      hearing(audio,()=>prefs.mute)
      const op=leaf==='map'&&spot==='plus'?'esc':paging(pad.make,spot,'page')
      if(op==='next')press('ok')
      else if(op==='esc'&&leaf!=='title')press('esc')
      else if(op==='esc'&&spot==='plus')press('esc')
      else if((op==='left'||op==='right')&&leaf==='map'){press(op);steps.settle(pad)}
   }
   // Where the sticks are tried out only the D-pad goes from button to button.
   const way=steps.next(pad,dt,leaf!=='map')
   if(way&&(leaf!=='pad'||pad.holds(way)))press(way)
}
let clock=0,last=performance.now(),first=true,resting:Island|undefined,rested=0
function step(dt:number){
   clock+=dt
   if(quiet>0&&(quiet-=dt)<=0)say()
   atlas.update(clock,dt)
   g.draw(clock)
   // Whoever rests at an island is about to go ashore.
   const goal=leaf==='title'?current(replay):leaf==='map'&&!atlas.sailing?atlas.at:undefined
   rested=goal===resting?rested+dt:0;resting=goal
   if(goal&&rested>(leaf==='title'?.5:1.1)&&!qa)foresee(goal,{replay,play:true})
}
const pace=new Pace()
function frame(t:number){
   requestAnimationFrame(frame)
   if(document.hidden||!pace.ready(t))return
   const dt=(t-last)*.001
   if(dt<=0)return
   last=t
   grip(dt)
   if(prefs.quality===0&&budget.sample(pace.felt(dt)))preferences()
   step(Math.min(.05,dt))
   if(first){first=false;void arrived()}
}
addEventListener('resize',()=>{preferences();g.draw(clock)})
document.addEventListener('visibilitychange',()=>{if(document.hidden)audio.suspend();else{last=performance.now();audio.resume()}})
// A page that was kept alive while he was ashore knows nothing of it.
addEventListener('pageshow',e=>{if(e.persisted)location.reload()})

{
   const flags=new Set([...BerryJournal.read(replay).flags,...account('cherry',replay).flags])
   atlas.dress(flags,flags.has('cradleChest'))
   const next=from&&after(from)
   // Straight from a guardian: the clouds part, and the leaf is off.
   if(from&&next&&healed(from,replay)){
      atlas.refresh(true,next.name)
      show('map')
      says=chapterOf(from).sung;show('map')
      if(!qa)setTimeout(()=>sail(next.name),3400)
   }else show(from||given||params.has('map')?'map':'title')
}
preferences()
if(thumbs)document.documentElement.dataset.device='pad'
watchPads(()=>thumbs,askAgain);keepAwake();if(!qa)keepHere()
if(!qa||params.has('waves'))g.lake.bands.start()
if(qa){
   Object.assign(window,{atlas,pad:grip,lab:{g,renderer:g.renderer},stage:{send,step,show,audio}})
   step(.016);first=false;void arrived(true)
}else requestAnimationFrame(frame)
