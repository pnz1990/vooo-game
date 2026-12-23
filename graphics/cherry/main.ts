import {Readout} from '../src/render/readout'
import {FrameBudget} from '../berry/game/quality'
import {neutral} from '../berry/game/player'
import {Chapter} from './game/chapter'
import {Ambience} from './game/ambience'
import {renderScale} from '../berry/game/day'
import {Journal} from './game/journal'
import {tick,type Orders} from './game/run'
import {cherry,lore,story} from './ui/edition'
import {songFor} from '../../src/audio/compose/songs'
import {musicMeter} from '../berry/sound/player'
import {AudioEngine} from '../../src/audio/audio'
import type {Line} from '../../src/game/story'
import {MelodicaPanel} from '../berry/ui/melodica'
import {Controller} from '../berry/ui/controller'
import {Display,el,type Screen} from '../berry/ui/screen'
import {clamp} from '../src/math'

const params=new URLSearchParams(location.search)
const qa=params.has('qa')
const replay=params.has('replay')
const log=qa&&!params.has('persist')?new Journal(undefined,replay):Journal.read(replay)
const game=new Chapter(el('game'),log,qa)
const {run,g,lens}=game
const audio=new AudioEngine()
audio.setMusicLevel(2)
const air=new Ambience()
const hud=new Display(run,send,cherry)
const music=new MelodicaPanel(audio,()=>switchTo('play'),solo=>{
   run.remember(solo)
   save()
},lore)
const ctl=new Controller(lens,send,e=>music.key(e),()=>run.trail.armed)
let lines:Line[]=[],line=0
let then:()=>void=()=>{}
let last=performance.now(),sinceSave=0,answered=0
const budget=new FrameBudget()

function preferences(){
  lens.mode=hud.camera
  g.state.scale=qa&&params.has('native')?1:renderScale(hud.quality,budget.scale)
  g.resize()
  audio.setMuted(hud.mute)
  if(hud.mute)air.quiet()
  try{localStorage.setItem('vooo.cherry.light',JSON.stringify([hud.quality,hud.mute,hud.camera]))}catch{ /* private context */ }
}
function save(){
   if(qa&&!params.has('persist'))return
   el('warning').hidden=log.save()
   run.dirty=false;sinceSave=0
}
function switchTo(screen:Screen){
   if(hud.screen==='music')music.close()
   if(hud.screen==='complete'){run.showEnd=false;lens.render(.12)}
   ctl.clear()
   ctl.active=screen==='play'
   if(!ctl.active)air.quiet()
   hud.show(screen)
   if(screen==='play'){budget.resume();hud.paint(ctl)}
   if(screen==='pause')hud.updateGuide(ctl)
   if(screen==='play')score()
   if(screen==='complete')audio.music('victory',.48)
   audio.duckMusic(screen==='play'||screen==='complete'?1:screen==='music'?0:.47)
   if(game.playing)save()
   last=performance.now()
}
function speak(seq:Line[],done:()=>void){
   switchTo('talk')
   lines=seq;line=0;then=done
   next()
}
function next(){
   if(line>=lines.length){then();return}
   if(run.jan.story){run.jan.saying=0;run.jan.sentence=line}
   const who=lines[line].who
   if(who==='pip'){
      audio.pip(76,.16)
      audio.pip(79,.21,audio.now+.17)
   }else audio.play('uiMove')
   hud.line(lines[line++],line===lines.length)
}
function begin(){
   audio.music('grove')
   log.flags.add('awake')
   game.start(log.checkpoint==='home')
   if(matchMedia('(prefers-reduced-motion:reduce)').matches)lens.render(1.2)
   run.chapter=log.checkpoint==='court'?0:3.33
   if(run.gifts.late())run.speak('The chests we opened had false bottoms! Everything we found is in our bag now.',8)
   switchTo('play')
}
// The gate only opens for all ten notes in a row, with or without help.
function openMusic(teach=false){
   answered=0
   switchTo('music')
   const gate=run.jan.inTune&&!run.jan.song
   music.open(ctl.device==='pad',log.flags.has('tablet'),teach||gate,gate)
}
function send(key:string){
   const screen=hud.screen
   if(screen==='play'&&run.showEnd)return
   if(screen==='music'){audio.unlock();music.command(key);return}
   if(key==='up'||key==='down'||key==='left'||key==='right'){
      if(screen==='play'||screen==='talk')return
      const buttons=Array.from(el('screen').querySelectorAll('button'))
      if(!buttons.length)return
      const i=buttons.findIndex(b=>b===document.activeElement)
      const change=key==='up'||key==='left'?-1:1
      buttons[i<0?0:(i+change+buttons.length)%buttons.length].focus()
      return
   }
   if(screen==='stall'&&key.startsWith('buy:')){
      const deal=run.stall.take(key.slice(4)),good=deal==='bought'||deal==='worn'
      audio.unlock();audio.play(good?deal==='bought'?'itemGet':'uiSelect':'pebbleTink')
      if(good){game.garden.boons.dress();save()}
      hud.show('stall');el('screen').querySelector<HTMLButtonElement>(`[data-op="${key}"]`)?.focus({preventScroll:true})
      return
   }
   if(screen==='map'&&key.startsWith('fly:')){
      if(!run.stall.fly(key.slice(4)))return
      audio.unlock();switchTo('play');game.align(false);sounds();save()
      return
   }
   if(['dash','guard','soft'].includes(key)||key.startsWith('look')||key.startsWith('tilt'))return
   audio.unlock()
   if(key==='next'||key==='act'||key==='jump'){
      if(screen==='talk'){next();return}
      if(screen==='play'){ctl.action=true;return}
      const button=el('screen').querySelector<HTMLButtonElement>('button:focus')??el('screen').querySelector('button')
      button?.click()
      return
   }
   if(screen==='talk'){
      if(key==='skip'||key==='esc')then()
      return
   }
   if(screen==='title'){
      if(hud.changeIsland(key))return
      if(key!=='begin')return
      audio.play('uiSelect')
      if(log.flags.has('awake'))begin()
      else speak(story.intro,begin)
      return
   }
   if(screen==='confirm'){
      if(key==='reset'){
         try{localStorage.removeItem(log.key)}catch{ /* no local storage */ }
         game.playing=false
         location.reload()
      }else if(['cancel','esc','back'].includes(key))switchTo('pause')
      return
   }
   if(screen==='pause'){
      if(key==='mute'||key==='quality'||key==='camera'){
         if(key==='camera')hud.camera=hud.camera==='auto'?'manual':'auto'
         else if(key==='mute')hud.mute=!hud.mute
         else hud.quality=(hud.quality+1)%4
         preferences()
         hud.preferences()
         game.draw()
         return
      }
      if(key==='new'){switchTo('confirm');return}
      if(key==='restart'){
         run.reset();game.align(log.checkpoint==='home')
         switchTo('play');return
      }
   }
   if(key==='map'){
      audio.play('uiMove')
      switchTo(screen==='map'?'play':'map')
      return
   }
   if(key==='pause'||key==='back'||key==='esc'){
      audio.play('pause')
      switchTo(screen==='play'?'pause':'play')
      return
   }
   if(screen!=='play'||run.spill)return
   if(key==='music'&&log.flags.has('melodica')&&!run.down){
      if(run.trail.prize){game.finishPrize();game.draw()}
      openMusic()
      return
   }
   if(key==='call'&&!run.trail.prize){
      const goal=run.objective()
      lens.point(goal.at)
      game.pip.show(goal.at);run.speak(goal.hint,3)
      audio.pip(76,.176);audio.pip(84,.225,audio.now+.159)
   }
}
// When the paper opens the island holds its breath. Then the king's own
// waltz, twice as fast as he remembers it, and after that nothing but the
// notes that somebody dances. The rest of the tune comes back with the last.
function score(){
   const {jan,trail:{court}}=run,{scene}=court
   const quiet=scene?.id==='arrive'||jan.phase==='settle'||jan.phase==='after'||jan.phase==='arrive'||jan.phase==='before'||court.king.awake&&!log.flags.has('danced')&&court.here
   const track=jan.battling?(jan.hp===1?'bossPinch':'boss'):scene?.id==='finale'||log.flags.has('home')&&court.here?'restored':quiet?null:'grove'
   audio.music(track,track==='boss'||track==='bossPinch'?.12:track===null?.9:.64)
}
// He dances to what one really hears, so the rules follow the band.
function count(){
   const {jan,trail:{court}}=run,ctx=audio.context
   if(!jan.battling&&court.scene?.id!=='finale'||!ctx||ctx.state!=='running'||hud.mute)return
   if(musicMeter.tune!==(jan.battling?jan.hp===1?'bossPinch':'boss':'restored'))return
   const late=ctx.currentTime-musicMeter.origin-(ctx.outputLatency||ctx.baseLatency||0)
   if(late>=0)court.hear(late/(jan.battling?jan.bar:180/122))
}
function sounds(){
   score()
   const p=run.hero.p
   for(const cue of run.sounds){
      if(cue.kind!=='itemGet'||!run.trail.prize)game.garden.sparks.emit(cue,game.clock)
      const {kind,at,tone}=cue
      const pan=((at.x-p.x)*Math.cos(lens.angle)+(at.z-p.z)*Math.sin(lens.angle))*.216
      const far=1/(1+.026*at.distanceToSquared(p)),volume=kind==='bellRing'||kind==='gate'||kind==='silverNote'?Math.max(.55,far):far
      // A silver note is a bell of its own. It takes its pitch from the tune.
      const sung=kind==='silverNote'&&tone!==undefined
      audio.play(kind,{pan:clamp(pan,-.84,.84),volume:volume*(kind==='step'?.54:kind==='coin'?.46:1),pitch:sung?2**((tone-79)/12):undefined})
      if(cue.phrase!==undefined){
         const song=songFor(3)!
         let time=audio.now+.085
         for(const note of song.notes.slice(cue.phrase*3,cue.phrase*3+3)){
            const duration=note.b*60/song.bpm
            audio.pip(note.m+12,duration*.79,time,.41)
            time+=duration
         }
      }
      if(tone&&!sung)audio.pip(tone+12,.177,audio.now,.31*volume)
   }
   run.sounds.length=0
   if(hud.mute)return
   // Now and then the wind finds a bell that has not been rung yet.
   const touched=air.update(audio.context,run,lens.angle)
   if(touched)audio.pip([86,83,79][touched.bell.phrase??0],.9,audio.now+.02,touched.volume)
}
function update(dt:number,draw=true){
   ctl.poll()
   if(hud.screen==='music'){
      music.update(dt)
      // The gate has heard all it wants to hear. Nobody should miss the answer.
      if(run.trail.scene?.id==='unroll'&&(answered+=dt)>1.5)switchTo('play')
      return
   }
   if(hud.screen==='play'){
      count()
      const orders=ctl.read(dt)
      game.move(orders,dt,false)
      ctl.finish(orders)
      sounds()
      sinceSave+=dt
      if(run.dirty||sinceSave>6)save()
      hud.paint(ctl)
      // Nothing but the picture while there is something to look at.
      el('journey').classList.toggle('watching',!!run.trail.scene||run.showEnd)
      if(run.jan.story){
         const scene=run.jan.story
         speak(story[scene],()=>{
            run.jan.proceed()
            game.pip.reset(run);game.gait.reset(run.hero);lens.render(.32)
            switchTo('play')
         })
      }else if(run.teaching){run.teaching=false;openMusic(true)}
      else if(run.trading){run.trading=false;run.stall.hello();audio.play('uiSelect');switchTo('stall')}
      if(run.showEnd&&run.t-run.checkpointTime>1.936)switchTo('complete')
   }else if(hud.screen==='title'||hud.screen==='talk'){
      game.clock+=dt
      if(run.jan.story){run.jan.lines+=dt;run.jan.saying+=dt}
   }else if(hud.screen==='complete'){
      // Behind the last page the king goes on dancing.
      game.move(neutral() as Orders,dt,false)
      run.sounds.length=0
   }
   else return
   if(draw)game.draw()
}
const readout=params.has('speed')?new Readout(g.meter,()=>`${g.canvas.width} x ${g.canvas.height}`):undefined
function frame(t:number){
   requestAnimationFrame(frame)
   if(document.hidden)return
   const dt=(t-last)*.001
   if(dt<0)return
   if(hud.screen!=='play'&&dt<1/31)return
   last=t
   if(hud.screen==='play'&&hud.quality===0&&budget.sample(dt))preferences()
   // Keep the sun on elapsed play time even if the physics catch-up
   // limit kicks in. Never integrate a hidden tab or a paused menu.
   if(hud.screen==='play'&&!run.trail.prize&&dt>.104)log.clock+=dt-.104
   const began=performance.now()
   update(Math.min(.104,dt))
   readout?.sample(dt,performance.now()-began)
}
addEventListener('resize',()=>{
   preferences();game.draw()
})
document.addEventListener('visibilitychange',()=>{
   if(document.hidden){
      if(hud.screen==='play'||hud.screen==='music')switchTo('pause')
      audio.suspend()
   }else{
      last=performance.now()
      audio.resume()
   }
})
addEventListener('pagehide',()=>{
   if(hud.screen==='music')music.close()
   if(game.playing)save()
})
if(!qa||params.has('persist')){
   log.watch()
   try{
      const [quality,mute,mode]=JSON.parse(localStorage.getItem('vooo.cherry.light')??'[]')
      if([0,1,2,3].includes(quality))hud.quality=quality
      if(mode==='manual')hud.camera=mode
      hud.mute=mute===true
   }catch{ /* defaults */ }
}
preferences()
if(qa){
   Object.assign(window,{cherry:game,island:game,lab:{g,renderer:g.renderer},stage:{hud,ctl,audio,music,musicMeter,update,send,tick}})
   if(!params.has('ui'))game.start(false)
   else game.draw()
}else{
   last=performance.now()
   requestAnimationFrame(frame)
   const {open,hall,trunk}=game.realm
   void g.warm(()=>!game.playing,{open,hall,trunk},log.completed===2?'trunk':log.completed===1?'hall':'open')
}
