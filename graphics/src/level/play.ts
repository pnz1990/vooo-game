import {AudioEngine} from '../../../src/audio/audio'
import {Controller} from '../../shell/controller'
import {tick} from '../../shell/motion'
import {clockText,secondsPerHour} from '../day'
import {clamp} from '../math'
import {renderScale} from '../render/style'
import {FrameBudget} from '../render/quality'
import type {Journey,StoragePort} from './journey'
import {Chapter,type Decorate} from './stage'
import './screen.css'

const el=(id:string)=>document.getElementById(id)!
const text=(id:string,label:string)=>{const tag=el(id);if(tag.textContent!==label)tag.textContent=label}
const controls=['Automatic','High','Medium','Low']
const settings=['Camera','Graphics','Light','Sound']
const times=[8.5,12,17.18,22]

function page(){
   document.body.insertAdjacentHTML('beforeend',`
      <canvas id="game" tabindex="0" aria-label="Adventure"></canvas>
      <main id="hud" hidden>
         <div id="damage"></div>
         <div id="health" aria-label="Hearts"></div>
         <div id="tools"><span id="clock"></span><button id="pause" aria-label="Pause and settings"><b></b><b></b></button></div>
         <div id="title"></div>
         <aside id="hint"></aside>
         <section id="brief"><div id="message"></div><button id="prompt" data-touch="act"></button>
            <div id="goal" aria-live="polite"></div></section>
         <div id="stick"></div>
         <div id="touch"><button data-touch="call">Pip</button><button data-touch="guard">Guard</button>
           <button data-touch="dash">Run</button><button data-touch="jump">Jump</button></div>
      </main>
      <dialog id="menu" aria-labelledby="name">
        <small>VOOO’S WORKSHOP</small><h1 id="name"></h1>
        <button id="resume" autofocus>Resume</button>
        ${settings.map(s=>'<button id="'+s+'">'+s+'<strong></strong></button>').join('')}
        <button id="retry">Return to checkpoint</button><button id="reset">Restart this practice</button>
        <p id="keys"></p>
      </dialog>`)
}

// Each draft gets a completely separate save. A deterministic browser run
// neither reads nor writes Web Storage, including on pause or pagehide.
export function play<R extends Journey>(create:(store?:StoragePort)=>R,decorate:Decorate<R>){
   const params=new URLSearchParams(location.search),test=params.has('qa')
   const audio=new AudioEngine()
   const unlock=()=>audio.unlock()
   for(const key of ['keydown','pointerdown'])addEventListener(key,unlock,{once:true,capture:true})
   let store:StoragePort|undefined
   if(!test)try{store=localStorage}catch{ /* local storage is optional */ }
   const run=create(store),{title}=run.map
   page()
   document.title=title+' · Vooo’s Workshop'
   const canvas=el('game') as HTMLCanvasElement,menu=el('menu') as HTMLDialogElement
   text('name',title);text('title',title)
   const boot=()=>{
      const game=new Chapter(canvas,run,decorate,test),{g,lens}=game
      const budget=new FrameBudget()
      let last=0,quality=0,muted=false,resetting=false,wipe=false
      const controller=new Controller(lens,command,()=>false)
      controller.active=true
      const keep=()=>{if(!wipe)run.save()}
      function command(key:string){
         if(key==='pause'||key==='esc')pause(!menu.open)
         else if(menu.open){
            const btns=Array.from(menu.querySelectorAll('button'))
            const at=btns.indexOf(document.activeElement as HTMLButtonElement)
            if(key==='down'||key==='up')btns[(at+(key==='up'?-1:1)+btns.length)%btns.length].focus()
            if(key==='jump'||key==='act')btns[at]?.click()
         }else if(key==='call'&&run.target){
            lens.point(run.target)
            game.pip.show(run.target)
         }else if(key==='next'&&run.prompt)controller.action=true
      }
      function hud(){
         const {device}=controller
         const touch=device==='touch',pad=device==='pad'
         const {journal:j}=run
         document.body.dataset.device=device
         el('title').hidden=run.t>4||!!run.prompt||run.sayFor>0
         text('goal',run.talking?'':run.goal)
         text('message',run.sayFor>0?run.message:run.talking?run.goal:'')
         text('clock',clockText(g.state.hour))
         const health=el('health'),hearts=j.hearts+'/'+j.maxHearts
         if(health.dataset.hearts!==hearts){
            health.dataset.hearts=hearts
            health.setAttribute('aria-label',hearts+' hearts')
            health.innerHTML=Array.from({length:j.maxHearts},(_,i)=>'<i class="'+(i<j.hearts?'full':'empty')+'"></i>').join('')
         }
         const flash=Math.max(0,1-(run.t-run.flash)/.45)
         el('damage').style.opacity=String(flash)
         const prompt=el('prompt')
         prompt.hidden=!run.prompt
         text('prompt',run.prompt?(touch?'':pad?'X   ':'E   ')+run.prompt:'')
         text('hint',touch||run.t>11||run.prompt?'':pad?'Left stick   Move     A   Jump     LB   Shield     L3   Pip':'WASD   Move     Space   Jump     Q   Shield     C   Pip')
      }
      function options(){
         const value=(key:string,value:string)=>{el(key).querySelector('strong')!.textContent=value}
         value('Camera',lens.mode==='auto'?'Auto':'Manual')
         value('Sound',muted?'Off':'On')
         value('Graphics',controls[quality])
         value('Light',clockText(g.state.hour))
         text('reset',resetting?'Confirm restart':'Restart this practice')
         text('keys',controller.device==='pad'?'Left stick to move, right stick to look. A jumps, X interacts, LB guards, RB runs and L3 calls Pip.':
            controller.device==='touch'?'Drag on the left to move. Drag on the right to look around. Tap Pip to see where to go.':
            'WASD or arrows to move. Shift to run. Space to jump, E to interact, Q to guard or bonk, C to call Pip. Drag to look and scroll to zoom.')
      }
      function pause(on:boolean){
         if(on===menu.open)return
         controller.clear();controller.active=!on
         resetting=false
         if(on){keep();options();menu.showModal()}
         else{menu.close();canvas.focus();last=0;budget.resume()}
      }
      function resize(){
         g.state.scale=params.has('native')?1:renderScale(quality,budget.scale)
         g.resize();lens.render(tick)
      }
      const redraw=()=>{game.draw();hud()}
      el('pause').onclick=()=>pause(true)
      el('resume').onclick=()=>pause(false)
      menu.oncancel=e=>{e.preventDefault();pause(false)}
      el('Camera').onclick=()=>{lens.mode=lens.mode==='auto'?'manual':'auto';options()}
      el('Graphics').onclick=()=>{quality=(quality+1)%controls.length;resize();redraw();options()}
      el('Sound').onclick=()=>{muted=!muted;audio.setMuted(muted);options()}
      el('Light').onclick=()=>{
         const hour=times.find(t=>t>g.state.hour+.08)??times[0]
         run.journal.clock+=((hour-g.state.hour+24)%24)*secondsPerHour
         g.state.hour=game.hourAt(run.journal.clock)
         g.shades.dirty();g.lake.last=-100
         redraw();options()
      }
      el('reset').onclick=()=>{
         if(!resetting){resetting=true;options();return}
         wipe=true;run.journal.erase();location.reload()
      }
      el('retry').onclick=()=>{run.retry();game.align();pause(false);redraw()}
      addEventListener('pagehide',keep)
      addEventListener('resize',()=>{resize();redraw()})
      document.addEventListener('visibilitychange',()=>{
         last=0
         if(document.hidden){controller.clear();keep();audio.suspend()}
         else audio.resume()
      })
      function update(dt:number){
         controller.poll()
         if(menu.open)return
         const o=controller.read(dt)
         game.move(o,dt);controller.finish(o)
         if(run.dirty)keep()
         const p=run.hero.p
         for(const {kind,at} of run.sounds){
            const pan=((at.x-p.x)*Math.cos(lens.angle)+(at.z-p.z)*Math.sin(lens.angle))*.216
            audio.play(kind,{pan:clamp(pan,-.84,.84),volume:1/(1+.026*at.distanceToSquared(p))})
         }
         run.sounds.length=0
      }
      function frame(now:number){
         const start=performance.now(),dt=last?(now-last)*.001:tick
         last=now
         if(!menu.open&&!quality&&budget.sample(dt))resize()
         update(clamp(dt,0,.075))
         if(!menu.open){redraw();budget.busy(performance.now()-start)}
         requestAnimationFrame(frame)
      }
      resize();redraw()
      el('hud').hidden=false
      el('arrival').remove()
      if(test)Object.assign(window,{lab:g,island:game,workshop:{update,redraw,controller}})
      else requestAnimationFrame(frame)
   }
   // Show the loading card before the first mesh is generated.
   requestAnimationFrame(()=>requestAnimationFrame(boot))
}
