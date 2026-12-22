import {FrameBudget} from '../berry/game/quality'
import {Chapter} from './game/chapter'
import {Ambience} from './game/ambience'
import {renderScale} from '../berry/game/day'
import {Journal,logKey,replayKey} from './game/journal'
import {tick} from './game/run'
import {lore,story,volcano} from './ui/edition'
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
if(replay){
   volcano.replay='Back to main save'
   volcano.clear='Clear this replay only? Your main save and Berry Island will stay as they are.'
}else if(log.flags.has('awake')||log.completed)volcano.replay='Replay · separate save'
const game=new Chapter(el('game'),log,qa)
const {run,g,lens}=game
const audio=new AudioEngine()
audio.setMusicLevel(2)
const air=new Ambience()
const hud=new Display(run,send,volcano)
const music=new MelodicaPanel(audio,()=>switchTo('play'),solo=>{
   run.remember(solo)
   save()
},lore)
const ctl=new Controller(lens,send,e=>music.key(e))
let lines:Line[]=[],line=0
let then:()=>void=()=>{}
let last=performance.now(),sinceSave=0
const budget=new FrameBudget()

// The ambience listens to the same heat plan the shaders read.
const plan=g.ash.lavaMap.value as {image:{data:Uint8Array;width:number;height:number}},box=g.ash.lavaSpan.value
const heat=(x:number,z:number)=>{
   const {data,width,height}=plan.image
   const i=clamp(Math.floor((x-box.x)/box.z*width),0,width-1),j=clamp(Math.floor((z-box.y)/box.w*height),0,height-1)
   return data[(i+j*width)*4]/255
}

function preferences(){
  lens.mode=hud.camera
  g.state.scale=qa&&params.has('native')?1:renderScale(hud.quality,budget.scale)
  g.resize()
  audio.setMuted(hud.mute)
  if(hud.mute)air.quiet()
  try{localStorage.setItem('vooo.volcano.light',JSON.stringify([hud.quality,hud.mute,hud.camera]))}catch{ /* private context */ }
}
function save(){
   if(qa&&!params.has('persist'))return
   el('warning').hidden=log.save()
   run.dirty=false;sinceSave=0
}
function switchTo(screen:Screen){
   if(hud.screen==='complete'){
      run.showEnd=false
      lens.render(.12)
   }
   if(hud.screen==='music')music.close()
   ctl.clear()
   ctl.active=screen==='play'
   if(!ctl.active)air.quiet()
   hud.show(screen)
   if(screen==='play'){budget.resume();hud.paint(ctl)}
   if(screen==='pause')hud.updateGuide(ctl)
   if(screen==='complete')audio.music('victory',.48)
   if(screen==='play')score()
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
   if(run.jan.story){
      run.jan.saying=0
      run.jan.sentence=line
   }
   const who=lines[line].who
   if(who==='pip'){
      audio.pip(76,.16)
      audio.pip(79,.21,audio.now+.17)
   }else if(who==='bramble'&&line===1)audio.hush(52,.66)
   else audio.play('uiMove')
   hud.line(lines[line++],line===lines.length)
}
function begin(){
   audio.music('ridge')
   log.flags.add('awake')
   game.start(log.checkpoint==='home')
   if(matchMedia('(prefers-reduced-motion:reduce)').matches)lens.render(1.2)
   run.chapter=log.checkpoint==='drum'?0:3.33
   switchTo('play')
}
function openMusic(teach=false){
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
      if(key==='replay'){
         const url=new URL(location.href)
         if(replay)url.searchParams.delete('replay')
         else url.searchParams.set('replay','1')
         location.assign(url)
         return
      }
      if(key==='beyond'||key==='further'){location.assign(new URL(hud.book[key]!.to,location.href));return}
      if(key!=='begin')return
      audio.play('uiSelect')
      if(log.flags.has('awake'))begin()
      else speak(story.intro,begin)
      return
   }
   if(screen==='confirm'){
      if(key==='reset'){
         try{localStorage.removeItem(replay?replayKey:logKey)}catch{ /* no local storage */ }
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
function score(){
   const {jan,hero:{p}}=run
   const track=jan.battling?(jan.hp===1?'bossPinch':'boss'):p.y>28&&run.where==='rim'?'peak':'ridge'
   audio.music(track,.64)
}
function sounds(){
   score()
   const p=run.hero.p
   for(const cue of run.sounds){
      if(cue.kind!=='itemGet'||!run.trail.prize)game.garden.sparks.emit(cue,game.clock)
      const {kind,at,tone}=cue
      const pan=((at.x-p.x)*Math.cos(lens.angle)+(at.z-p.z)*Math.sin(lens.angle))*.216
      const volume=1/(1+.026*at.distanceToSquared(p))
      audio.play(kind,{pan:clamp(pan,-.84,.84),volume:volume*(kind==='step'?.54:kind==='coin'?.46:1)})
      if(cue.phrase!==undefined){
         const song=songFor(2)!
         let time=audio.now+.085
         for(const note of song.notes.slice(cue.phrase*3,cue.phrase*3+3)){
            const duration=note.b*60/song.bpm
            audio.pip(note.m+12,duration*.79,time,.41)
            time+=duration
         }
      }
      if(tone)audio.pip(tone+12,.177,audio.now,.31*volume)
   }
   run.sounds.length=0
   if(!hud.mute)air.update(audio.context,run,lens.angle,heat)
}
function update(dt:number,draw=true){
   ctl.poll()
   if(hud.screen==='music'){music.update(dt);return}
   if(hud.screen==='play'){
      const orders=ctl.read(dt)
      game.move(orders,dt,false)
      ctl.finish(orders)
      sounds()
      sinceSave+=dt
      if(run.dirty||sinceSave>6)save()
      hud.paint(ctl)
      if(run.jan.story){
         const scene=run.jan.story
         speak(story[scene],()=>{
            run.jan.proceed()
            game.pip.reset(run)
            game.gait.reset(run.hero)
            game.lens.render(.32)
            switchTo('play')
         })
      }else if(run.teaching){
         run.teaching=false
         openMusic(true)
      }
      if(run.showEnd&&run.t-run.checkpointTime>1.936)switchTo('complete')
   }else if(hud.screen==='title'||hud.screen==='talk'){
      game.clock+=dt
      if(run.jan.story){
         run.jan.lines+=dt
         run.jan.saying+=dt
      }
   }
   else return
   if(draw)game.draw()
}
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
   update(Math.min(.104,dt))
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
   try{
      const [quality,mute,mode]=JSON.parse(localStorage.getItem('vooo.volcano.light')??'[]')
      if([0,1,2,3].includes(quality))hud.quality=quality
      if(mode==='manual')hud.camera=mode
      hud.mute=mute===true
   }catch{ /* defaults */ }
}
preferences()
if(qa){
   Object.assign(window,{volcano:game,island:game,lab:{g,renderer:g.renderer},stage:{hud,ctl,audio,music,musicMeter,update,send,tick}})
   if(!params.has('ui'))game.start(false)
   else game.draw()
}else{
   last=performance.now()
   requestAnimationFrame(frame)
   void g.warm(()=>!game.playing)
}
