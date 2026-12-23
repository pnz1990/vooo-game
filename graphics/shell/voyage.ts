import type {Island} from '../berry/game/journal'
import {voyage,type Port} from './voyage.html'

const screen=(to:Port)=>{
   document.getElementById('voyage')?.remove()
   document.body.insertAdjacentHTML('beforeend',voyage(to))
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
   const s=screen(to)
   s.style.opacity='0'
   s.getBoundingClientRect()
   s.style.opacity='1'
   // Long enough to be seen, short enough not to be waited for.
   setTimeout(()=>location.assign(address(to,options)),330)
}
// The page is ready and has drawn its first picture.
export function arrived(){
   const s=document.getElementById('voyage')
   if(!s)return
   s.classList.add('gone')
   setTimeout(()=>s.remove(),600)
}
// Someone came back with the browser's own button, to a page kept as it was.
addEventListener('pageshow',e=>{if(e.persisted)document.getElementById('voyage')?.remove()})
