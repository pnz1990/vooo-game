import {ears} from './ears'
import {faceOf,halfDeaf,makeFor,nameOf,type Make} from './pad'

// A word from the edge of the page: the pad is there, or it has gone to sleep.
let timer=0
export function notice(text:string,seconds=4){
   let box=document.getElementById('notice')
   if(!box){
      box=document.createElement('div');box.id='notice';box.setAttribute('role','status')
      document.body.append(box)
   }
   box.textContent=text
   clearTimeout(timer)
   requestAnimationFrame(()=>box.classList.add('on'))
   timer=setTimeout(()=>box.classList.remove('on'),seconds*1000) as unknown as number
}
const kind:Record<Make,string>={nintendo:'Pro Controller',sony:'PlayStation controller',xbox:'Controller'}
const said='vooo.pad.seen'
// `asleep` is what the page does when the pad in use goes away.
export function watchPads(inUse:()=>boolean,asleep:()=>void){
   void ears.start()
   addEventListener('gamepadconnected',e=>{
      const {id}=(e as GamepadEvent).gamepad
      let known=false
      try{known=sessionStorage.getItem(said)===id;sessionStorage.setItem(said,id)}catch{ /* then once on every page */ }
      if(known)return
      if(halfDeaf(id))notice('Firefox does not read all of this controller. Chrome, Edge and Safari do.',12)
      else notice(kind[makeFor(id)]+' connected')
   })
   addEventListener('gamepaddisconnected',()=>{
      if(!inUse())return
      try{sessionStorage.removeItem(said)}catch{ /* no store */ }
      notice('The controller has gone to sleep. Press any button on it to go on.',9)
      asleep()
   })
}
// On an island there is no room to set it up. He is told once where there is.
const hint='vooo.pad.deaf'
export function sayDeaf(){
   try{if(sessionStorage.getItem(hint))return;sessionStorage.setItem(hint,'1')}catch{ /* then again on the next page */ }
   notice('Walk with the D-pad for now. The left stick is set up on the title page: Settings, then Controller.',11)
}
// The line at the foot of a page, for whoever holds a pad.
export function padline(where:'talk'|'page'|'title'|'map'|'none',make:Make,host:HTMLElement){
   host.querySelector('#padline')?.remove()
   if(where==='none')return
   const key=(k:string,what:string)=>`<span><kbd>${k}</kbd>${what}</span>`
   const ok=nameOf(make,'ok'),back=nameOf(make,'back'),plus=faceOf(make,'plus')
   const text={talk:key(ok,'Next')+key(plus,'Skip'),page:key(ok,'Choose')+key(back,'Back'),title:key(ok,'Choose'),map:key('◀ ▶','Sail')+key(ok,'Go ashore')+key(plus,'Menu')}[where]
   host.insertAdjacentHTML('beforeend',`<div id="padline" aria-hidden="true">${text}</div>`)
}
// Somebody who only holds a pad does not touch the computer for an hour. The
// screen stays on all the same.
export function keepAwake(){
   const ask=()=>{if(!document.hidden)void (navigator as {wakeLock?:{request(k:'screen'):Promise<unknown>}}).wakeLock?.request('screen').catch(()=>{})}
   ask()
   document.addEventListener('visibilitychange',ask)
}
// Some browsers do not take a button of a pad for a sign of life, and keep the
// sound to themselves until there is another one.
let asked=false
export function hearing(audio:{unlock():void;readonly context:AudioContext|null},muted:()=>boolean){
   audio.unlock()
   if(asked||muted())return
   asked=true
   setTimeout(()=>{if(audio.context?.state!=='running'&&!document.hidden)notice('Click once, or press any key, and you hear the music.',7)},900)
}
