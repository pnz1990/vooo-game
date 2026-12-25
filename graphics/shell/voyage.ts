import type {Island} from '../src/gameplay/journal'
import {chapters,healed} from './ledger'
import {voyage,type Port} from './voyage.html'

declare global{interface Window{__vooLoader?:{done(instant?:boolean,then?:()=>void):void;fail(message:string):void}}}
// Leaving, the melodica is still without colour. The next page fills it.
const screen=(to:Port,replay=false)=>{
   document.getElementById('voyage')?.remove()
   document.body.insertAdjacentHTML('beforeend',voyage(to,to==='world'?chapters.some(o=>healed(o.name,replay)):healed(to,replay)))
   return document.getElementById('voyage')!
}
export interface Ticket{replay?:boolean;from?:Island;at?:Island;play?:boolean}
export function address(to:Port,options:Ticket={}){
   const url=new URL('../'+to+'/',location.href)
   if(options.replay)url.searchParams.set('replay','1')
   if(options.at)url.searchParams.set('at',options.at)
   if(options.from)url.searchParams.set('from',options.from)
   if(options.play)url.searchParams.set('go','1')
   return url
}
// An island takes a few seconds to grow. Where the browser can do that out of
// sight, it is told early where he is likely to go. The others ignore this,
// and a phone has no room for two islands at once.
let foreseen=''
const roomy=()=>((navigator as {deviceMemory?:number}).deviceMemory??8)>=8&&!matchMedia('(pointer:coarse)').matches
export function foresee(to?:Port,options?:Ticket){
   const url=to?address(to,options).href:''
   if(url===foreseen||!HTMLScriptElement.supports?.('speculationrules')||!roomy())return
   foreseen=url
   document.getElementById('foreseen')?.remove()
   if(!url)return
   const s=document.createElement('script')
   s.id='foreseen';s.type='speculationrules'
   s.textContent=JSON.stringify({prerender:[{urls:[url],eagerness:'immediate'}]})
   document.head.append(s)
}
// Leave this page for another. What has to be saved is saved by then.
export function depart(to:Port,options:Ticket={}){
   screen(to,options.replay).animate([{opacity:0},{opacity:1}],{duration:300,easing:'ease-out'})
   // Long enough to be seen, short enough not to be waited for.
   setTimeout(()=>location.assign(address(to,options)),330)
}
// Before the long work begins the melodica has to be on the screen, and its
// colour on the way. Only a picture that has really been shown counts: a frame
// alone may still be held back. A page grown out of sight shows none.
export const seen=()=>new Promise<void>(done=>{
   if((document as {prerendering?:boolean}).prerendering||document.hidden){setTimeout(done);return}
   const go=()=>requestAnimationFrame(()=>setTimeout(done)),shown=()=>performance.getEntriesByName('first-contentful-paint').length>0
   setTimeout(done,900)
   if(shown())go()
   else if(PerformanceObserver.supportedEntryTypes?.includes('paint')){
      const o=new PerformanceObserver(()=>{if(shown()){o.disconnect();go()}})
      o.observe({type:'paint',buffered:true})
   }else requestAnimationFrame(go)
})
// The page is ready and has drawn its first picture. Resolves when the last
// key has been lit and the place itself begins to show.
export const arrived=(instant=false)=>new Promise<void>(done=>{
   if(window.__vooLoader)window.__vooLoader.done(instant,done)
   else{document.getElementById('voyage')?.remove();done()}
})
// Someone came back with the browser's own button, to a page kept as it was.
addEventListener('pageshow',e=>{if(e.persisted)document.getElementById('voyage')?.remove()})
