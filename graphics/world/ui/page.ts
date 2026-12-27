import {crest,glyph as icon,quarters} from '../../shell/ui/emblems'
import {button} from '../../shell/ui/kit'
import {pictures,type Settings} from '../../shell/settings'
import {handheld} from '../../src/render/quality'
import type {Thing} from '../../shell/bag'
import type {Account,Chapter} from '../../shell/ledger'
import '../../shell/ui/screen.css'
import './page.css'

export type Leaf='title'|'map'|'menu'|'confirm'|'pad'
export interface Traveller{hearts:number;most:number;petals:number;gems:number;seeds:number;of:number;things:Thing[]}
const roman=['I','II','III','IV','V','VI','VII','VIII','IX','X']
// The five that are still to be drawn, for the end of the line of notes.
const later=['Cotton Candy Caverns','Marshmallow Mountains','Bubble Bottom Bay','Challenger Deep','The Memory Rift']
const orb=(op:string,art:string,label:string)=>button(op,art,'orb',label)
export const settingText={
   camera:(s:Settings)=>s.camera==='auto'?'Camera · Auto':'Camera · Manual',
   mute:(s:Settings)=>s.mute?'Sound off':'Sound on',
   quality:(s:Settings)=>'Picture · '+pictures[s.quality]
}
const vitals=(v:Traveller)=>`<div id="vitals"><div id="hearts" class="${v.most>6?'many':''}" aria-label="${v.hearts} of ${v.most} hearts">${Array.from({length:v.most},(_,i)=>`<span class="${i>=v.hearts?'empty':''}">${icon.heart}</span>`).join('')}${v.petals%4?`<i class="charm" title="Heart Petals">${quarters(v.petals)}</i>`:''}</div>
   <div class="loot">${icon.gem}<b>${v.gems}</b><span id="stars">${icon.seed}<b>${v.seeds}</b><span>/ ${v.of}</span></span></div></div>`
export const title=(o:{begun:boolean;where:string;replay:boolean})=>`<div class="wind"></div><section class="letter voyageLetter">${crest}
   <div class="stamp">Music is memory</div><h1>Vooo’s Adventure</h1>
   <div>${button('continue',(o.begun?'Continue':'Begin')+icon.forward,'gold')}</div>
   ${o.begun?`<span class="saved">${o.where}</span>`:''}
   <div class="second">${o.begun?button('map',icon.world+'World map'):''}${button('menu','Settings')}</div></section>
   ${o.begun||o.replay?button('replay',o.replay?'Back to main save':'Replay · separate save','other-trip'):''}`
// The journey as a line of music. A world is a note, and it is filled in
// when its song is back.
const stave=(list:readonly Chapter[],at:string,state:(c:Chapter)=>Account)=>`<ol id="stave" aria-label="The ten worlds">${list.map((c,i)=>{
   const a=state(c),sort=a.healed?'sung':a.reachable?'open':c.building?'shut building':'shut'
   return `<li class="${sort}${c.name===at?' here':''}" style="--up:${[0,1,2,3,2][i]}">${button('to:'+c.name,'<i></i>','note',`${roman[i]} · ${c.title}${a.healed?' · song remembered':a.reachable?'':c.building?' · under construction':' · not open yet'}`)}</li>`}).join('')}${later.map((n,i)=>`<li class="far" style="--up:${[1,2,3,4,3][i]}" title="${roman[i+5]} · ${n} · another day"><span class="note"><i></i></span></li>`).join('')}</ol>`
export function map(o:{list:readonly Chapter[];at:Chapter;state:(c:Chapter)=>Account;traveller:Traveller;moving:boolean;says?:string;place:string}){
   const {list,at:c}=o,a=o.state(c),i=list.indexOf(c),prev=list[i-1],next=list[i+1]
   const words=o.says??(a.healed?c.sung:c.near)
   return `<header>${vitals(o.traveller)}<nav>${orb('menu',icon.pause,'Menu (Esc)')}</nav></header>
   <div id="journeyLine">${button('left',icon.arrow,'orb turn left'+(prev?'':' none'),prev?prev.title:'')}${stave(list,c.name,o.state)}${button('right',(next&&!o.state(next).reachable?icon.shut:icon.arrow),'orb turn right'+(next?'':' none')+(next&&!o.state(next).reachable?' locked':''),next?next.title:'')}</div>
   <section id="port" class="${o.moving?'moving':''}">
      <span class="stamp">World ${roman[i]} · ${c.song}</span><h2>${c.title}</h2>
         <p class="tally"><span title="Lanterns">${icon.lamp}<b>${a.lit}</b> / ${a.of}</span><span title="Star Seeds">${icon.seed}<b>${a.seeds}</b> / 3</span><span class="${a.healed?'done':''}" title="Heart Container">${icon.heart}${a.healed?c.guardian+' remembers':c.guardian}</span></p>
         <p class="pipsays">${icon.pip}<span role="status">${words}</span></p>
         ${button('ashore',(a.begun?'Continue':'Set foot ashore')+icon.forward,'gold')}${a.begun?`<small>${o.place}</small>`:''}
   </section>`
}
export const menu=(o:{begun:boolean;settings:Settings;things:Thing[];from:Leaf;replay:boolean})=>`<section class="page"><span class="stamp">${o.replay?'Separate save':'Vooo’s Adventure'}</span><h2>${o.from==='map'?'What Vooo carries':'Settings'}</h2>
   ${o.from==='map'?o.things.length?`<ul class="bag">${o.things.map(t=>`<li><b>${t.name}</b> ${t.does}</li>`).join('')}</ul>`:'<p>His melodica case, his scarf, and room for more. The hard chests hold things worth having.</p>':''}
   <div class="buttons">${button('back',o.from==='map'?'Back to the map':'Back','gold')}${o.from==='map'?button('title','Title page'):''}</div>
   <div class="buttons small">${(['camera','mute','quality'] as const).filter(k=>k!=='quality'||!handheld).map(k=>button(k,settingText[k](o.settings))).join('')}${button('pad','Controller')}${o.begun?button('new','Start over'):''}</div></section>${button('back',icon.back,'orb close','Back')}`
export const confirm=(replay:boolean)=>`<section class="page"><h2>Start the whole journey again?</h2>
   <p>${replay?'This clears the separate save on every island. Your main save is safe.':'This clears every island: lanterns, gems, hearts and everything Vooo carries.'}</p>
   <div class="buttons">${button('back','Keep my journey','gold')}${button('erase','Start over')}</div></section>`
