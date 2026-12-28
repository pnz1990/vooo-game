import {fetchLattice,kindle} from '../src/render/lattice'
import type {Fields} from '../src/render/field'
import {baked,openBakery,oven} from '../src/render/bakery'
import {AudioEngine} from '../../src/audio/audio'
import {songFor} from '../../src/audio/compose/songs'
import type {MusicId} from '../../src/audio/music/tracks'
import type {Line} from '../../src/game/story'
import type {Island as Name,Journal} from '../src/gameplay/journal'
import {neutral,type Orders} from '../src/gameplay/player'
import {FrameBudget,paintedAt,seeks,settledOn,wonted} from '../src/render/quality'
import {Pace} from './pace'
import {musicMeter} from './sound/player'
import {Controller} from './controller'
import {MelodicaPanel} from './ui/melodica'
import {Display,el,type Edition,type Screen,type Tale} from './ui/screen'
import {anywhere,type Lore,type Tune} from './ui/song'
import {Shower} from '../src/gameplay/ambience'
import {held,hold,swap} from '../src/gameplay/hands'
import {clamp,type V} from '../src/math'
import {Readout} from '../src/render/readout'
import type {Meter} from '../src/render/meter'
import type {LightStudy} from '../src/state'
import type {Painter} from '../src/gpu/painter'
import {after,healed} from './ledger'
import {keep,settings} from './settings'
import {keepHere} from './offline'
import {arrived,depart,seen} from './voyage'
import {feel} from './feel'
import {step} from './focus'
import {hearing,keepAwake,padline,sayDeaf,watchPads} from './notice'
import {ears} from './ears'
import {Bench,askAgain,puzzled} from './bench'
import type {Chat} from '../src/gameplay/folk'

// Every island is played on the same page: the same keys, the same screens,
// the same way in and out. What only one of them has, it brings along.
export interface Cue{kind:string;at:V;tone?:number;phrase?:number}
export interface Journeyman extends Tale{
   weather:{readonly fall:number}
   journal:Journal
   dirty:boolean;t:number;checkpointTime:number;teaching:boolean;trading:boolean
   lesson?:Tune;sing(tune?:Tune):void
   readonly sight:Tale['sight']&{toggle():boolean}
   cast():boolean;readonly spell?:string
   sounds:Cue[]
   // Somebody on the way who has something to say.
   chat?:Chat
   jan:Tale['jan']&{story?:string;saying:number;sentence:number;lines:number;inTune:boolean;song:boolean;proceed():void}
   remember(solo:boolean):void
   speak(text:string,seconds?:number):void
   reset():void
}
export interface Stage<R extends Journeyman>{
   readonly run:R
   readonly g:{canvas:HTMLCanvasElement;renderer:Painter;state:LightStudy;meter:Meter;readonly raw:{width:number;height:number};resize():void;rehearse(draw:()=>void):Promise<unknown>}
   readonly lens:ConstructorParameters<typeof Controller>[0]&{mode:'auto'|'manual';render(seconds:number):void;point(at:V):void;readonly angle:number}
   readonly pip:{show(at:V):void;reset(run:R):void}
   readonly gait:{reset(hero:R['hero']):void}
   clock:number
   playing:boolean
   start(fresh:boolean):void
   align(fresh:boolean):void
   move(orders:Orders,dt:number,draw:boolean):void
   draw():void
   finishPrize():void
}
export interface Plan<R extends Journeyman>{
   name:Name
   game:Stage<R>
   edition:Edition
   lore:Lore
   story:Record<string,Line[]|undefined>&{intro:Line[]}
   song:number
   // The tune an island opens with, and how loud its band sits.
   opening:MusicId
   band:number
   score():[track:MusicId|null,fade:number]
   air:{quiet():void;update(ctx:AudioContext|null,angle:number):void|{tone:number;volume:number}}
   // Build what has not been seen yet while the travel page is up.
   warm(idle:()=>boolean):Promise<unknown>
   // The rest is what one island has and the others do not.
   begun?():void
   settled?(quality:number):void
   framed?():void
   before?():void
   each?(cue:Cue):void
   loudness?(cue:Cue,far:number):number
   // A sound that is a note itself, so that nobody sings along with it.
   sung?(cue:Cue):boolean
   answered?():boolean
   watching?():boolean
   // Goes on moving behind the last page.
   encore?():void
}
export async function play<R extends Journeyman>(make:(o:{qa:boolean;replay:boolean;persist:boolean;audio:AudioEngine;muted():boolean;canvas:HTMLCanvasElement})=>Plan<R>,extras:object={},light?:URL){
   const params=new URLSearchParams(location.search)
   // What the island throws back of the light, see src/render/lattice.ts. On its way while the island is being built.
   const thrown=light&&!params.has('unlit')?fetchLattice(light.href):undefined
   if(!params.has('qa'))await seen()
   const qa=params.has('qa'),replay=params.has('replay'),persist=!qa||params.has('persist')
   const audio=new AudioEngine()
   oven('shared',()=>new Worker(new URL('../src/render/oven-shared.ts',import.meta.url),{type:'module'}));openBakery()
   const plan=make({qa,replay,persist,audio,muted:()=>hud.mute,canvas:el<HTMLCanvasElement>('game')})
   await baked()
   const back=await thrown;if(back)kindle((plan.game.g as unknown as {u:Fields}).u,back)
   const {game,air,name}=plan,{run,g,lens}=game,log=run.journal,shower=new Shower(),hush=()=>{air.quiet();shower.quiet()}
   audio.setMusicLevel(plan.band)
   const next=after(name)
   const hud=new Display(run,send,plan.edition,next?.title)
   const music=new MelodicaPanel(audio,()=>switchTo('play'),(solo,tune)=>{if(tune==='own')run.remember(solo);else{run.sing(tune);showered=.01}save()},plan.lore)
   const ctl=new Controller(lens,send,e=>music.key(e),()=>run.sling.armed,()=>log.carries('goggles'))
   const budget=new FrameBudget(persist?wonted():undefined)
   ctl.page=()=>hud.screen==='talk'?'talk':hud.screen==='music'?'music':'page'
   // A left stick that does not arrive is seen to at once, wherever he is. If
   // he would rather play with the D-pad, nobody asks him again.
   const bench=new Bench()
   let came:Screen='pause'
   ctl.pressed=()=>{
      hearing(audio,()=>hud.mute)
      if(ctl.pad.raw?.direct){askAgain();return}
      if(!ears.settled||hud.screen!=='play'||run.spill||run.trail.prize||run.showEnd)return
      const why=puzzled(ctl.pad)
      if(why){tryOut('play');if(why==='stranger')bench.learn()}
      else if(ctl.pad.deaf)sayDeaf()
   }
   function tryOut(from:Screen){came=from;switchTo('pad');bench.open(el('screen'))}
   ctl.changed=()=>{
      document.documentElement.dataset.device=hud.container.dataset.device=ctl.device
      if(hud.screen==='pause')hud.updateGuide(ctl)
      if(hud.screen!=='play')atHand()
   }
   // Whoever holds a pad sees which button is chosen, and what the thumbs do.
   function atHand(){
      const s=hud.screen,pad=ctl.device==='pad',box=el('screen')
      padline(!pad||s==='play'||s==='music'||s==='pad'?'none':s==='talk'?'talk':s==='title'?'title':'page',ctl.pad.make,box)
      if(!pad||s==='play'||s==='talk'||s==='music'||s==='pad'||box.contains(document.activeElement))return
      (box.querySelector<HTMLElement>('.gold')??box.querySelector<HTMLElement>('button'))?.focus({preventScroll:true})
   }
   let lines:Line[]=[],line=0,then:()=>void=()=>{}
   let last=performance.now(),sinceSave=0,answered=0,showered=0,gone=false

   function preferences(store=true){
      lens.mode=hud.camera
      g.state.scale=qa&&params.has('native')?1:paintedAt(hud.quality,budget.scale)
      plan.settled?.(hud.quality)
      g.resize()
      audio.setMuted(hud.mute)
      if(hud.mute)hush()
      if(store&&persist)keep({quality:hud.quality,mute:hud.mute,camera:hud.camera})
   }
   function save(){
      if(!persist||gone)return
      log.gems=run.coins
      el('warning').hidden=log.save()
      run.dirty=false;sinceSave=0
   }
   function switchTo(screen:Screen){
      if(hud.screen==='music')music.close()
      if(hud.screen==='complete'){run.showEnd=false;lens.render(.12)}
      ctl.clear()
      ctl.active=screen==='play'
      if(!ctl.active)hush()
      hud.show(screen)
      ctl.bench=screen==='pad'?dt=>bench.busy(ctl.pad,dt):undefined
      if(screen==='play'){budget.resume();hud.paint(ctl)}
      if(screen==='pause')hud.updateGuide(ctl)
      atHand()
      if(screen==='complete')audio.music('victory',.48)
      if(screen==='play')score()
      audio.duckMusic(screen==='play'||screen==='complete'?1:screen==='music'?0:.47)
      if(game.playing)save()
      last=performance.now()
   }
   function speak(seq:Line[],done:()=>void){
      switchTo('talk')
      lines=seq;line=0;then=done
      follow()
   }
   function follow(){
      if(line>=lines.length){then();return}
      if(run.jan.story){run.jan.saying=0;run.jan.sentence=line}
      else if(run.chat){run.chat.saying=0;run.chat.line=lines[line]}
      const who=lines[line].who
      if(who==='pip'){
         audio.pip(76,.16)
         audio.pip(79,.21,audio.now+.17)
      }else if(run.chat?.tone)audio.hush(run.chat.tone,.5)
      else if(who==='bramble'&&line===1)audio.hush(52,.66)
      else audio.play('uiMove')
      hud.line(lines[line++],line===lines.length)
      atHand()
   }
   function begin(){
      audio.music(plan.opening)
      log.flags.add('awake')
      game.start(log.checkpoint==='home')
      if(matchMedia('(prefers-reduced-motion:reduce)').matches)lens.render(1.2)
      run.chapter=log.checkpoint===plan.edition.last?0:3.33
      plan.begun?.()
      switchTo('play')
   }
   const enter=()=>log.flags.has('awake')?begin():speak(plan.story.intro,begin)
   // Where the melodica is the key to something, it only opens for all the
   // notes in a row, with or without help.
   // His own songs: the one of this island, those that do something wherever they are played, and the one he is just being taught.
   function tunes(){
      const own=songFor(plan.lore.level)?.id
      return [...log.flags.has('tablet')?['own']:[],...anywhere.filter(t=>t!==own&&(log.carries(t)||run.lesson===t)),...run.lesson&&!(anywhere as readonly string[]).includes(run.lesson)?[run.lesson]:[]]
   }
   function openMusic(teach=false){
      answered=showered=0
      switchTo('music')
      const gate=run.jan.inTune&&!run.jan.song
      music.open(ctl.device==='pad'?ctl.pad.make:undefined,tunes(),teach||gate,gate,run.lesson??undefined)
      run.lesson=undefined
   }
   // Moss hands something over the counter, or does not. The page is written
   // anew, and the same button keeps the focus.
   function trade(key:string){
      const deal=run.stall.take(key.slice(4)),good=deal==='bought'||deal==='worn'
      audio.unlock();audio.play(good?deal==='bought'?'itemGet':'uiSelect':'pebbleTink')
      if(good)save()
      switchTo('stall')
      el('screen').querySelector<HTMLButtonElement>(`[data-op="${key}"]`)?.focus({preventScroll:true})
   }
   // Back to the little sea. After a guardian the leaf is off to the next one.
   function sail(onward=false){
      if(gone)return
      if(game.playing)save()
      gone=true
      hush();audio.duckMusic(.1);audio.play('uiSelect')
      depart('world',onward&&healed(name,replay)&&next?{replay,from:name}:{replay,at:name})
   }
   function send(key:string){
      const screen=hud.screen
      if(gone||screen==='play'&&run.showEnd)return
      if(screen==='music'){audio.unlock();music.command(key);return}
      if(key==='up'||key==='down'||key==='left'||key==='right'){
         if(screen==='play'||screen==='talk')return
         step(el('screen'),key)
         return
      }
      if(key.startsWith('buy:')){
         if(screen==='stall')trade(key)
         return
      }
      if(key.startsWith('fly:')){
         if(hud.screen==='map'&&run.gifts.fly(key.slice(4))){audio.unlock();switchTo('play');game.align(false);save()}
         return
      }
      if(['dash','guard','soft'].includes(key)||key.startsWith('look')||key.startsWith('tilt'))return
      audio.unlock()
      if(key==='world'||key==='onward'){sail(key==='onward');return}
      if(screen==='title'&&key==='esc'){sail();return}
      if(key==='next'||key==='act'||key==='jump'){
         if(screen==='talk'){follow();return}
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
         if(hud.replay(key)||key!=='begin')return
         audio.play('uiSelect')
         enter()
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
      if(screen==='pad'){
         if(key==='ears')void bench.hear()
         else if(key==='relearn')bench.learn()
         else if(key==='forgetpad')bench.forget()
         else if(['back','esc','pause'].includes(key)){audio.play('uiMove');switchTo(came)}
         return
      }
      // What he holds, out of the satchel or on the way.
      if(key.startsWith('hold:')){
         if(screen!=='pause'||!hold(log,key.slice(5)))return
         audio.play('uiSelect');save();switchTo('pause')
         el('screen').querySelector<HTMLButtonElement>(`[data-op="${key}"]`)?.focus({preventScroll:true})
         return
      }
      if(key==='swap'){
         if(screen!=='play'||run.spill||run.trail.prize||!swap(log))return
         audio.play('uiSelect');run.dirty=true;run.speak(held(log,'far')!.name+'!',1.3)
         return
      }
      if(key==='bubble'){if(screen==='play'&&!run.spill&&!run.trail.prize)run.cast();return}
      if(key==='lens'){if(screen==='play'&&!run.spill&&!run.trail.prize)run.sight.toggle();return}
      if(screen==='pause'){
         if(key==='pad'){audio.play('uiMove');tryOut('pause');return}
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
   function score(){audio.music(...plan.score())}
   function sounds(){
      score()
      const p=run.hero.p
      for(const cue of run.sounds){
         plan.each?.(cue)
         const {kind,at,tone}=cue,sung=plan.sung?.(cue)??false
         const pan=((at.x-p.x)*Math.cos(lens.angle)+(at.z-p.z)*Math.sin(lens.angle))*.216
         const far=1/(1+.026*at.distanceToSquared(p)),volume=plan.loudness?.(cue,far)??far
         if(ctl.device==='pad')feel(kind,far,ctl.pad.raw)
         audio.play(kind as never,{pan:clamp(pan,-.84,.84),volume:volume*(kind==='step'?.54:kind==='coin'?.46:1),pitch:sung&&tone!==undefined?2**((tone-79)/12):undefined})
         if(cue.phrase!==undefined){
            const song=songFor(plan.song)!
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
      shower.fall(audio.context,run.t,run.weather.fall)
      const touched=air.update(audio.context,lens.angle)
      if(touched)audio.pip(touched.tone,.9,audio.now+.02,touched.volume)
   }
   function update(dt:number,draw=true){
      ctl.poll(dt)
      if(hud.screen==='music'){
         music.update(dt)
         if(plan.answered?.()&&(answered+=dt)>1.5||showered&&(showered+=dt)>1.9)switchTo('play')
         return
      }
      if(hud.screen==='play'){
         plan.before?.()
         const orders=ctl.read(dt)
         game.move(orders,dt,false)
         ctl.finish(orders)
         sounds()
         sinceSave+=dt
         if(run.dirty||sinceSave>6)save()
         hud.paint(ctl)
         // Nothing but the picture while there is something to look at.
         el('journey').classList.toggle('watching',!!plan.watching?.())
         if(run.jan.story){
            speak(plan.story[run.jan.story]!,()=>{
               run.jan.proceed()
               game.pip.reset(run);game.gait.reset(run.hero);lens.render(.32)
               switchTo('play')
            })
         }else if(run.chat){
            const {chat}=run
            speak(chat.lines,()=>{
               run.chat=undefined;chat.then?.()
               game.pip.reset(run);game.gait.reset(run.hero);lens.render(.32)
               switchTo('play');save()
            })
         }else if(run.teaching){run.teaching=false;openMusic(true)}
         else if(run.trading){run.trading=false;run.stall.hello();audio.play('uiSelect');switchTo('stall')}
         if(run.showEnd&&run.t-run.checkpointTime>1.936)switchTo('complete')
      }else if(hud.screen==='title'||hud.screen==='talk'){
         game.clock+=dt
         if(run.jan.story){run.jan.lines+=dt;run.jan.saying+=dt}
         if(run.chat){run.chat.age+=dt;run.chat.saying+=dt}
      }else if(hud.screen==='complete'&&plan.encore){
         plan.encore()
         game.move(neutral(),dt,false)
         run.sounds.length=0
      }
      else return
      if(draw)game.draw()
   }
   const readout=params.has('speed')?new Readout(g.meter,()=>`${g.raw.width} x ${g.raw.height} for ${g.canvas.width} x ${g.canvas.height}`):undefined
   const pace=new Pace()
   function frame(t:number){
      requestAnimationFrame(frame)
      if(document.hidden||gone||!pace.ready(t))return
      const dt=(t-last)*.001
      if(dt<0)return
      if(hud.screen!=='play'&&dt<1/31)return
      last=t
      if(hud.screen==='play'&&seeks(hud.quality)&&budget.sample(pace.felt(dt))){preferences(false);if(persist)settledOn(budget.scale)}
      // Keep the sun on elapsed play time even if the physics catch-up
      // limit kicks in. Never integrate a hidden tab or a paused menu.
      if(hud.screen==='play'&&!run.trail.prize&&dt>.104)log.clock+=dt-.104
      const began=performance.now()
      update(Math.min(.104,dt))
      const spent=performance.now()-began
      budget.busy(spent)
      readout?.sample(dt,spent)
   }
   addEventListener('resize',()=>{preferences(false);plan.framed?.();game.draw()})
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
   // A page the browser has kept knows nothing of the other islands.
   addEventListener('pageshow',e=>{if(e.persisted)location.reload()})
   if(persist){
      log.watch()
      const s=settings()
      hud.quality=s.quality;hud.camera=s.camera;hud.mute=s.mute
   }
   preferences(false)
   if(qa){
      Object.assign(window,{island:game,[name]:game,lab:{g,renderer:g.renderer},stage:{hud,ctl,audio,music,musicMeter,update,send},...extras})
      if(!params.has('ui'))game.start(false)
      else game.draw()
      void arrived(true)
      return
   }
   ctl.changed()
   watchPads(()=>ctl.device==='pad',()=>{askAgain();if(hud.screen==='play')switchTo('pause')})
   keepAwake();keepHere()
   // What the first picture is painted with is ordered before it is painted.
   const first=()=>g.rehearse(()=>game.draw())
   const go=()=>arrived().then(()=>{
      last=performance.now()
      requestAnimationFrame(frame)
   })
   if(params.has('go')){
      // Straight from the little sea. The leaf waits until everything is
      // painted, and then he steps ashore without another page between.
      history.replaceState(null,'',location.pathname+(replay?'?replay=1':''))
      const patience=new Promise(done=>setTimeout(done,9000))
      performance.mark('built')
      void Promise.race([Promise.all([first(),plan.warm(()=>!game.playing)]),patience]).then(async()=>{
         performance.mark('warm')
         // Grown ahead of time, while he was still looking at the map.
         if((document as {prerendering?:boolean}).prerendering){
            await new Promise(done=>document.addEventListener('prerenderingchange',done,{once:true}))
            performance.mark('called')
            log.refresh()
            const s=settings()
            hud.quality=s.quality;hud.camera=s.camera;hud.mute=s.mute
            preferences(false)
         }
         enter();game.draw();performance.mark('ready');void go()
      })
   }else{
      // Only the title. What is behind the next corner can wait until it shows.
      void first().then(()=>{game.draw();return go()}).then(()=>plan.warm(()=>!game.playing))
   }
}
