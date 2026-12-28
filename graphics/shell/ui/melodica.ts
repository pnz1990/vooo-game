import type {AudioEngine} from '../../../src/audio/audio'
import {noteName,letter} from '../../../src/audio/compose/songs'
import {MelodicaMic} from '../../../src/music/melodica/mic'
import {reeds,naturals,isBlack} from '../../src/cast/melodica'
import {songFor} from '../../../src/audio/compose/songs'
import {SongSheet,tabs,tuneTabs,type Lore,type Tune} from './song'
import {glyph} from './emblems'
import {button,el,put} from './screen'
import {nameOf,type Make} from '../pad'
import './melodica.css'

// The same two rows of the computer keyboard as the original instrument.
const shortcuts:Record<string,number>={
  KeyA:60,KeyS:62,KeyD:64,KeyF:65,KeyG:67,KeyH:69,KeyJ:71,KeyK:72,KeyL:74,Semicolon:76,
  KeyW:61,KeyE:63,KeyT:66,KeyY:68,KeyU:70,KeyO:73,KeyP:75,
}
const hot=new Map(Object.entries(shortcuts).map(([code,n])=>[n,code==='Semicolon'?';':code.slice(-1)]))
const mouthpiece=`<svg viewBox="0 0 106 180" class="tube" aria-hidden="true">
 <path d="M109 136 H60 C-7 136 25 45 64 27" fill="none" stroke="#c5dfeb" stroke-width="23"/>
 <path d="M109 130 H60 C-1 130 29 43 65 24" fill="none" stroke="#fff9ec" stroke-width="12"/>
 <path d="M44 39L77 11L89 27L60 56Z" fill="#fffaed" stroke="#cfe8e9" stroke-width="4"/>
 <path d="M92 118V154M82 120V152" stroke="#d0f0fd" stroke-width="9"/>
 </svg>`

function drawKeys(){
   let white=0
   return reeds.map(m=>{
      const black=isBlack(m),x=white/naturals.length*100
      if(!black)white++
      return `<button class="piano-key ${black?'ebony':'ivory'}" data-note="${m}" aria-label="${noteName(m)}" aria-pressed="false" tabindex="-1" style="left:${x}%">
          ${black?'':'<b>'+letter(m)+'</b>'}<span>${hot.get(m)??''}</span></button>`
   }).join('')
}

// Whoever once played a melodica of their own finds it switched on next time.
const own='vooo.mic.v1'
const remember=(on:boolean)=>{try{if(on)localStorage.setItem(own,'1');else localStorage.removeItem(own)}catch{ /* asked again */ }}
async function welcome(){
   try{return localStorage.getItem(own)==='1'&&(await navigator.permissions.query({name:'microphone' as PermissionName})).state==='granted'}catch{return false}
}

export class MelodicaPanel{
   private mic?:MelodicaMic
   private voices=new Map<string,{m:number;voice:number}>()
   private keys=new Map<number,HTMLElement>()
   private cursor=64
   private active=false
   private padOff=0
   private sheet?:SongSheet
   private pad?:Make
   constructor(readonly audio:AudioEngine,readonly exit:()=>void,readonly finish:(solo:boolean,tune:Tune)=>void,readonly lore:Lore){
      addEventListener('blur',()=>{if(this.active)this.silence()})
   }
   /** `knows`: which songs he knows, or is about to learn. `first`: the one that lies open. */
   open(pad:Make|undefined,knows:readonly Tune[],teach=false,gate=false,first:Tune=knows[0]??'own'){
      const unlocked=knows.length>0
      this.active=true;this.pad=pad
      this.cursor=64
      el('screen').innerHTML=`
       <section id="musicSheet" aria-label="Blue melodica">
        <div class="stamp" id="musicLabel">${this.lore.island} · Free play</div>
        <h2 id="songName">Bramble’s melodica</h2>
        ${knows.length>1?tuneTabs(songFor(this.lore.level)?.name??'',knows):''}${unlocked?tabs():''}
        <div id="notation"><span id="played" aria-live="polite">♪</span></div>
        <p id="tutor">Play the keys or use your own melodica.</p>
        <div class="instrument">${mouthpiece}
          <div class="soundboard">${glyph.music}<i></i>${glyph.seed}</div>
          <div id="manual">${drawKeys()}</div>
        </div>
        <div id="musicActions">
          ${button('microphone','','audio-input')}
          ${button('back','Back to Vooo','gold')}
        </div>
        <small id="musicTip"></small>
       </section>${button('back',glyph.back,'orb close','Close melodica')}`
      this.keys.clear()
      const manual=el('manual')
      for(const key of manual.querySelectorAll<HTMLElement>('[data-note]'))this.keys.set(Number(key.dataset.note),key)
      const touch=(e:PointerEvent)=>{
         const id='pointer'+e.pointerId
         const key=document.elementFromPoint(e.clientX,e.clientY)?.closest<HTMLElement>('[data-note]')
         if(key)this.on(id,Number(key.dataset.note))
         else this.off(id)
      }
      manual.onpointerdown=e=>{
         e.preventDefault()
         manual.setPointerCapture(e.pointerId)
         this.audio.unlock()
         touch(e)
      }
      manual.onpointermove=e=>{if(manual.hasPointerCapture(e.pointerId))touch(e)}
      manual.onlostpointercapture=manual.onpointerup=manual.onpointercancel=e=>this.off('pointer'+e.pointerId)
      manual.oncontextmenu=e=>e.preventDefault()
      // Also respond to click events from assistive technology.
      manual.onclick=e=>{
         if(e.detail)return
         const key=(e.target as Element).closest<HTMLElement>('[data-note]')
         if(key)this.tap(Number(key.dataset.note))
      }
      if(unlocked){
          this.sheet=new SongSheet(this.audio,this.keys,this.finish,gate,this.lore,first,knows)
          this.sheet.select(teach?'guided':'free')
      }
      put('musicTip',pad?`Left and right pick · ${nameOf(pad,'ok')} plays · ${nameOf(pad,'back')} exits`+(unlocked?` · ${nameOf(pad,'listen')} listen · ${nameOf(pad,'guide')} show me · ${nameOf(pad,'heart')} by heart`:''):'F3 to C6  ·  32 keys')
      if(pad)this.move(0)
      this.label()
      void welcome().then(yes=>{if(yes&&this.active&&!this.mic)void this.microphone()})
   }
   close(){
      this.active=false
      this.sheet?.dispose()
      this.sheet=undefined
      this.stopMic()
      this.silence()
      this.keys.clear()
   }
   private silence(){
      for(const id of this.voices.keys())this.off(id)
   }
   private on(id:string,m:number){
      if(!this.active||this.voices.get(id)?.m===m||this.sheet?.mode==='listen')return
      this.off(id)
      const voice=id==='mic'?-1:this.audio.melodicaOn(m)
      this.voices.set(id,{m,voice})
      this.keys.get(m)?.setAttribute('aria-pressed','true')
      if(this.sheet)this.sheet.play(m,id==='mic')
      else put('played',noteName(m))
   }
   private off(id:string){
      const tone=this.voices.get(id)
      if(!tone)return
      if(tone.voice>=0)this.audio.melodicaOff(tone.voice)
      this.voices.delete(id)
      if(!Array.from(this.voices.values()).some(v=>v.m===tone.m)){
         this.keys.get(tone.m)?.setAttribute('aria-pressed','false')
      }
   }
   private stopMic(){
      const m=this.mic
      this.mic=undefined
      m?.stop()
      this.off('mic')
   }
   // With a pad in the hands it says which button does it.
   private label(){
      const b=document.querySelector<HTMLElement>('#musicActions .audio-input')
      if(b)b.innerHTML=(this.pad?`<kbd>${nameOf(this.pad,'mic')}</kbd> `:'')+(this.mic?'Turn the microphone off':'Play my own melodica')
   }
   private async microphone(){
      if(this.mic){
         this.stopMic();remember(false)
         this.label()
         put('musicTip','Microphone off')
         return
      }
      const ctx=this.audio.context
      if(!ctx||!MelodicaMic.supported()){
         put('musicTip','Microphone unavailable. You can play the keys here.')
         return
      }
      const mic=this.mic=new MelodicaMic()
      this.label()
      put('musicTip','If the browser asks, click Allow with the mouse. It is needed only once. Sound stays on your device.')
      mic.onNote=e=>{
         if(this.mic!==mic||!this.active)return
         if(e.t==='on')this.on('mic',e.midi)
         else this.off('mic')
      }
      const ok=await mic.start(ctx,false)
      // Permission can arrive after the instrument has been put away.
      if(!this.active||this.mic!==mic){mic.stop();return}
      if(!ok)this.stopMic()
      remember(ok);this.label()
      put('musicTip',ok?'Listening to your melodica · Play one note at a time':'Microphone unavailable. You can play the keys here.')
   }
   private move(dir:number){
      this.keys.get(this.cursor)?.classList.remove('cursor')
      this.cursor=Math.max(reeds[0],Math.min(reeds.at(-1)!,this.cursor+dir))
      this.keys.get(this.cursor)!.classList.add('cursor')
   }
   private tap(m:number){
      this.off('pad')
      this.on('pad',m)
      this.padOff=.29
   }
   update(dt:number){
      this.sheet?.update(dt)
      if(this.padOff>0&&(this.padOff-=dt)<=0)this.off('pad')
   }
   command(key:string){
      const selection=key==='act'?'listen':key==='guard'?'guided':key==='dash'?'solo':key
      if(this.sheet&&(selection==='listen'||selection==='guided'||selection==='solo'||selection==='free')){
          this.silence()
          this.sheet.select(selection)
          return
      }
      if(this.sheet&&key.startsWith('tune:')){this.silence();this.sheet.sing(key.slice(5) as Tune);return}
      if(['pause','back','esc','music','map'].includes(key))this.exit()
      else if(key==='microphone')void this.microphone()
      else if(key==='left'||key==='right'){
         const dir=key==='left'?-1:1
         this.move(isBlack(this.cursor+dir)?2*dir:dir)
      }
      else if(key==='up'||key==='down')this.move(key==='up'?1:-1)
      else if(key==='jump'||key==='next'||key==='act')this.tap(this.cursor)
   }
   key(e:KeyboardEvent){
      if(!this.active)return false
      const m=shortcuts[e.code]
      if(m===undefined){
         if(e.code==='Enter'||e.code==='Space'){
            const f=document.activeElement
            if(f instanceof HTMLButtonElement&&f.matches(':focus-visible'))return true
         }
         return false
      }
      e.preventDefault()
      if(e.type==='keyup')this.off(e.code)
      else if(!e.repeat){this.audio.unlock();this.on(e.code,m)}
      return true
   }
}
