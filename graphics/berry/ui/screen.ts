import {glyph as icon,crest,flask,quarters} from './emblems'
import {clockText,hourAt} from '../game/day'
import {areas} from '../game/route'
import type {Company} from '../game/company'
import type {Section} from '../game/route'
import type {Controller} from './controller'
import {nameOf,type Deed} from '../../shell/pad'
import {drawChart,mapX,mapY} from './chart'
import {NAMES,type Line} from '../../../src/game/story'
import {button,el} from './kit'
import {legend} from './legend'
import {counter} from './counter'
import {spoken,toolOf} from './words'
import type {Stall} from '../game/stall'
import {spentIn} from '../game/wares'
import type {Gifts} from '../game/gifts'
import {things} from '../../shell/bag'
import type {V} from '../../src/math'
import './screen.css'

import type {CameraMode} from '../../src/camera/follow'
export {button,el}
export type Screen='title'|'play'|'talk'|'pause'|'map'|'confirm'|'complete'|'music'|'stall'|'pad'
export function put(name:string,str:string){
 const target=el(name)
 if(target.textContent!==str)target.textContent=str
}
export const key=(s:string)=>`<kbd>${s}</kbd>`
const orb=(op:keyof typeof icon,label:string,style='')=>button(op,icon[op],'orb '+style,label)
const touch=(k:keyof typeof icon,label:string)=>`<button data-touch="${k}" class="orb touch ${k}" type="button" aria-label="${label}">${icon[k]}</button>`
// The page is shared by every chapter. An edition names its places, its
// guardian and the closing words, and paints its own chart.
export interface Tale extends Company {
   section:number;coins:number;seeds:number;message:string;sayFor:number;chapter:number;showEnd:boolean
   down:number;near?:{id:string;at:Company['hero']['p'];text:string}
   jan:{battling:boolean;hp:number}
   readonly stall:Stall
   readonly sling:{readonly armed:boolean}
   readonly gifts:Pick<Gifts,'dew'|'marks'|'lit'|'grounded'|'owns'|'fly'>
   readonly trail:Company['trail']&{prompt(o?:unknown):string}
   objective():{at:Company['hero']['p'];hint:string}
}
export interface Edition {
   title:string
   areas:Section[]
   location?(run:Tale):Pick<Section,'name'|'blurb'>
   mapExtra?(run:Tale):string
   status?(run:Tale):string
   last:string
   rest:string
   again:string
   guardian:string
   phrases:string[]
   clear:string
   ending:{stamp:string;title:string;quote:string;words:string;saved:string;unsaved:string}
   treasure(run:Tale):number
   // What he found here that is no use anywhere else.
   bag?(run:Tale):{name:string;does:string}[]
   // What its lanterns are called.
   lamps?:Record<string,string>
   chart(canvas:HTMLCanvasElement,run:Tale):void
   stamp(run:Tale):string
   hour(clock:number):number
   mapX(east:number):number
   mapY(north:number):number
   // A place the chart shows in a window of its own.
   pin?(run:Tale,at:V):[x:number,y:number]|undefined
}
// Gems are gems, wherever they were found.
export const purse=({coins,journal}:Tale)=>Math.max(0,coins+journal.abroad-spentIn(journal.flags))
const sealsOf=({journal}:Tale)=>journal.completed<5?0:1+Number(journal.flags.has('sun'))*2+Number(journal.flags.has('moon'))*4
export const berryEdition:Edition={
   title:'Berry Island',areas,last:'keeper',rest:'Jan’s little sprouts',again:'Back to Jan',
   guardian:'Jan',phrases:['E G C','E G C','D B C'],
   clear:'Your Berry Island lanterns, treasures and progress will be cleared. The other islands are kept.',
   ending:{stamp:'Berry Island · The Royal Garden',title:'Jan remembers',
      quote:'“I was big so I could shelter the little sprouts.”',
      words:'The Song of Sprouting is safe again.',saved:'Your journey is saved at the little sprouts.',
      unsaved:'The sprouts will keep your place for this visit.'},
   treasure:run=>run.book.items.filter(o=>o.kind==='gem').length+
      ['treasury','bounty'].reduce((n,id)=>n+run.trail.gold({id,at:run.hero.p,text:''}),0),
   stamp:run=>String(sealsOf(run)),
   chart:(canvas,run)=>drawChart(canvas,sealsOf(run)),
   hour:hourAt,
   mapX,mapY,
   lamps:{light1:'Hollow Hill',light2:'Strawberry Fields',light3:'The Old Canopy',light4:'The waterfall',light5:'The highlands',light6:'The Royal Garden',light7:'Jan’s gate'}
}
const number=['I','II','III','IV','V','VI','VII']
function skin(book:Edition){
 return `
 <div id="screen" hidden></div>
 <div id="journey" hidden>
   <header>
      <div id="vitals">
       <div id="hearts"></div>
       <div class="loot">${icon.gem}<b id="count">0</b><span id="stars">${icon.seed}<b id="total">0</b><span>/ 3</span></span></div>
      </div>
      <button data-op="call" id="task" title="Ask Pip to lead the way (C)">
        <span id="needle">${icon.arrow}</span><span id="taskText"></span>
      </button>
      <nav>${orb('music','Play melodica (F)','reed')}${orb('map','Map (M)')}${orb('pause','Pause (Esc)')}</nav>
   </header>
   <div id="chapter"><span class="stamp" id="sequence"></span><h2 id="area"></h2></div>
   <div id="newHeart" role="status" hidden>
      <div class="heartBloom" aria-hidden="true">${icon.seed.repeat(3)}${icon.heart}</div>
      <div><span class="stamp" id="giftOf">Three Star Seeds</span><h2>Heart Container</h2>
      <div id="heartCount"></div></div>
   </div>
   <div id="phrases" hidden>
      <span>${book.guardian}</span>
      ${book.phrases.map(s=>`<b>${s}</b>`).join('')}
   </div>
   <div id="ember" hidden></div>
   <div id="pipline" role="status">${icon.pip}<span id="say"></span></div>
   <button data-op="act" id="prompt"></button>
   <div id="keybar"></div>
   <div id="portable">
     <div id="stick"><i></i></div>
     ${touch('jump','Jump')}${touch('act','Interact')}${touch('dash','Sprint')}${touch('guard','Tap to bonk, hold to guard')}${touch('tool','Slingshot')}
   </div>
   <button id="prize" data-op="act" hidden><span class="stamp">Found</span><strong id="prizeTitle"></strong></button>
   <div id="veil"></div>
 </div>
 <div id="warning" role="alert" hidden>Saving is unavailable in this browser.</div>`
}

export class Display{
  container=el('hud')
  screen:Screen='title'
  map?:HTMLCanvasElement
  mute=false
  quality=0
  camera:CameraMode='auto'
  private lastHeart=''
  private collected:number
  private quarters:number
  private giftUntil=-1
  private lastControls=''
  // `onward` is the island that comes after this one, if there is one.
  constructor(readonly run:Tale,send:(op:string)=>void,readonly book=berryEdition,readonly onward=''){
     this.collected=run.journal.restoredSeeds?2:run.seeds
     this.quarters=run.journal.petals
     this.container.innerHTML=skin(book)
     this.container.onclick=e=>{
        const op=(e.target as Element).closest<HTMLElement>('[data-op]')?.dataset.op
        if(op)send(op)
     }
     this.show('title')
  }
  // Over to the other save, and back.
  replay(key:string){
     if(key!=='replay')return false
     const url=new URL(location.href)
     if(!this.run.journal.replay)url.searchParams.set('replay','1')
     else url.searchParams.delete('replay')
     location.assign(url)
     return true
  }
  title(){
     const j=this.run.journal,again=j.clock>0||j.flags.has('awake')
     const area=this.book.location?.(this.run)??this.book.areas[this.run.section]
     const replay=j.replay?'Back to main save':again?'Replay · separate save':''
     el('screen').innerHTML=`
       <div class="wind"></div><section class="letter">
       ${crest}
       <div class="stamp">Vooo’s Adventure</div>
       <h1>${this.book.title}</h1>
       <div>${button('begin',(again?'Continue':'Begin')+icon.forward,'gold')}</div>
       ${again?`<span class="saved">${j.checkpoint===this.book.last?this.book.rest:area.name}</span>`:''}
       </section>${replay?button('replay',replay,'other-trip'):''}${button('world',icon.world+'World map','beyond')}`
  }
  show(where:Screen){
     const {run,book}=this,{journal}=run,area=book.location?.(run)??book.areas[run.section]
     this.screen=where
     this.container.dataset.view=where
     el('journey').hidden=where!=='play'
     const scene=el('screen')
     scene.hidden=where==='play'
     scene.innerHTML=where==='stall'?counter(run.stall):''
     if(where==='title')this.title()
     if(where==='map'){
        const spot=(at:V)=>book.pin?.(run,at)??[book.mapX(at.x),book.mapY(-at.z)] as [number,number]
        const {pins,words}=legend(run.gifts,spot,book.lamps)
        scene.innerHTML=`<div id="paper"></div>
          <aside><span class="stamp">${book.title} · ${number[run.section]}</span>
          <h2>${area.name}</h2><p>${area.blurb}</p>
          <p class="goldtext">${run.objective().hint}</p>${book.mapExtra?.(run)??''}${words}
          <div class="buttons">${button('back','Back to Vooo','gold')}${button('world',icon.world+'World map')}</div></aside>${orb('back','Close map','close')}`
        const seals=book.stamp(run)
        if(!this.map||this.map.dataset.seals!==seals){
           this.map=document.createElement('canvas')
           this.map.dataset.seals=seals
           book.chart(this.map,run)
        }
        const pin=document.createElement('span'),[left,top]=spot(run.hero.p)
        pin.id='pin';pin.style.left=left/9.3+'%';pin.style.top=top/9.3+'%'
        el('paper').append(this.map,pin)
        el('paper').insertAdjacentHTML('beforeend',pins)
     }
     if(where==='pause'){
        scene.innerHTML=`<section class="page">
         <span class="stamp">${book.title} · ${number[run.section]} &nbsp;·&nbsp; ${clockText(book.hour(journal.clock))}</span><h2>${area.name}</h2>
         <p class="goal">${run.objective().hint}</p>
         <div class="seedLine">${icon.seed} ${run.seeds} / 3 Star Seeds <span>·</span> ${run.seeds===3?'Heart Container earned':'Find all three for a heart'}</div>
         ${this.bag()}
         <div class="controls" id="guide"></div>
         <div class="buttons">
         ${button('back','Resume','gold')}${button('pad','Controller')}${button('map','Island map')}${button('world','World map')}
         </div><div class="buttons small">${button('camera','')}${button('mute','')}${button('quality','')}${button('restart',journal.checkpoint===book.last?book.again:'Last lantern')}${button('new','Start over')}</div>
        </section>${orb('back','Resume','close')}`
        this.preferences()
     }
     if(where==='confirm'){
        scene.innerHTML=`<section class="page"><h2>Start again?</h2><p>${journal.replay?'Clear this replay only? Your main save is safe.':book.clear}</p>
        <p>Heart Containers earned here will also leave this journey.</p>
        <div class="buttons">${button('cancel','Keep playing','gold')}${button('reset','Start over')}</div></section>`
     }
     if(where==='complete'){
        const gems=book.treasure(run),end=book.ending
        scene.innerHTML=`<section class="page">
         ${crest}
         <div class="stamp">${end.stamp}</div>
         <h2>${end.title}</h2>
         <p class="goldtext">${end.quote}</p>
         <div class="whole" aria-label="${journal.maxHearts} hearts">${icon.heart.repeat(journal.maxHearts)}</div>
         <div class="loot">${icon.gem} ${run.coins} / ${gems} ${icon.seed} ${run.seeds} / 3</div>
         <p>${end.words}<br>${el('warning').hidden?end.saved:end.unsaved}</p>
         <div class="buttons">${button('onward',this.onward?'Onward to '+this.onward:'Back to the world map','gold')}${button('back','Keep exploring')}</div>
        </section>`
     }
     this.container.classList.toggle('equipped',journal.flags.has('shield'))
     this.container.classList.toggle('music',journal.flags.has('melodica'))
     this.armed()
     if(where==='play')this.lastControls=''
     if(document.activeElement instanceof HTMLElement)document.activeElement.blur()
  }
  // Everything he has found that is good for something.
  private bag(){
     const list=[...things(this.run.journal.flags),...(this.book.bag?.(this.run)??[])]
     return list.length?`<ul class="bag">${list.map(o=>`<li><b>${o.name}</b> ${o.does}</li>`).join('')}</ul>`:''
  }
  private armed(){
     const has=this.run.sling.armed
     this.container.classList.toggle('armed',has)
     return has
  }
  preferences(){
    putByOp('camera',this.camera==='auto'?'Camera · Auto':'Camera · Manual')
    putByOp('mute',this.mute?'Sound off':'Sound on')
    putByOp('quality',['Auto · up to 1.6×','High · 1.6×','Balanced · 1×','Light · 0.75×'][this.quality])
    function putByOp(op:string,text:string){
       el('screen').querySelector('[data-op="'+op+'"]')!.textContent=text
    }
  }
  line(line:Line,last:boolean){
    el('screen').innerHTML=`<section id="voice" data-op="next"><span class="stamp">${line.name??NAMES[line.who]}</span>
      <p>${line.text}</p>${button('next',last?'Let’s go':'Next','advance')}</section>${button('skip','Skip','skip')}`
  }
  updateGuide(ctrl:Controller){
    const pad=ctrl.device==='pad',touch=ctrl.device==='touch',{make}=ctrl.pad,on=(deed:Deed)=>pad?nameOf(make,deed):undefined,shot=touch?'Fork':pad?toolOf(make)+(make==='nintendo'?' / ZR':''):'R / Click'
    const list=touch?[
       ['Drag left','Move'],['Drag right','Look'],['Double arrow','Jump twice'],['Hold »','Sprint'],['Tap goal','Call Pip'],['Spark','Interact']
    ]:[
       [pad?'Left stick':'W A S D','Move'],[pad?'Right stick':'Drag / I J K L','Look'],
       [on('jump')??'Space','Jump twice'],[on('dash')??'Shift','Sprint'],
       [pad?'Push left stick':'C','Call Pip'],[on('act')??'E','Interact'],
       [on('guard')??'Q','Bonk / guard'],[on('music')??'F','Melodica'],
       [on('centre')??'V','Reset camera']
    ]
    if(this.armed())list.push([shot,'Slingshot'])
    if(this.run.journal.carries('sword'))list.push([shot,'Sword, up close'])
    if(this.run.journal.carries('parasol'))list.push([touch?'Hold jump':'Hold '+(on('jump')??'Space'),'Parasol'])
    el('guide').innerHTML=list.map(([k,s])=>`<span>${key(k)} ${s}</span>`).join('')
  }
  paint(ctrl:Controller){
    const {run}=this,{hero,journal}=run
    el('journey').hidden=run.showEnd
    if(run.showEnd)return
    const prize=run.trail.prize,age=run.trail.revealAge
    const item=el('prize')
    el('journey').classList.toggle('discover',!!prize)
    item.hidden=!prize||age<.812||age>2.363
    if(prize){
       const gold=run.trail.gold(prize)
       put('prizeTitle',gold?gold+' gems':prize.id==='rest'?'A healing heart':prize.text)
       return
    }
    if(run.seeds!==this.collected){
       this.collected=run.seeds
       if(run.seeds===3){
          this.giftUntil=run.t+3.78
          put('giftOf','Three Star Seeds')
          put('heartCount',journal.maxHearts+' hearts · Health restored')
       }
    }
    if(journal.petals!==this.quarters){
       this.quarters=journal.petals
       if(journal.petals===4){
          this.giftUntil=run.t+3.78
          put('giftOf','Four Heart Petals')
          put('heartCount',journal.maxHearts+' hearts · Health restored')
       }
    }
    const growing=this.giftUntil>run.t
    el('newHeart').hidden=!growing
    const health=String(journal.hearts)+'/'+journal.maxHearts
    const charms=(journal.petals%4?`<i class="charm" title="Heart Petals">${quarters(journal.petals)}</i>`:'')+(journal.has('flask')||journal.flags.has('denChest')?`<i class="charm" title="Dew Flask">${flask(run.gifts.dew)}${run.gifts.dew>1?'<b>2</b>':''}</i>`:'')
    if(health+charms!==this.lastHeart){
       this.lastHeart=health+charms
       el('hearts').innerHTML=Array.from({length:journal.maxHearts},(_,i)=>`<span class="${i>=journal.hearts?'empty':''}">${icon.heart}</span>`).join('')+charms
       el('hearts').setAttribute('aria-label',health+' hearts')
       el('hearts').classList.toggle('many',journal.maxHearts>6)
    }
    put('count',String(purse(run)))
    put('total',String(run.seeds))
    el('stars').hidden=!run.seeds
    const {jan}=run
    const music=el('phrases')
    music.hidden=!jan.battling
    if(jan.battling&&music.dataset.left!==String(jan.hp)){
       music.dataset.left=String(jan.hp)
       music.setAttribute('aria-label',`${this.book.guardian}: ${this.book.phrases.length-jan.hp} of ${this.book.phrases.length} phrases remembered`)
       music.querySelectorAll('b').forEach((b,i)=>b.classList.toggle('tuned',i<this.book.phrases.length-jan.hp))
    }
    const objective=run.objective()
    put('taskText',objective.hint)
    const diff=objective.at.clone().sub(hero.p)
    const angle=Math.atan2(diff.x,-diff.z)-ctrl.chase.angle
    el('needle').style.transform='rotate('+angle+'rad)'
    this.container.classList.toggle('equipped',journal.flags.has('shield'))
    this.container.classList.toggle('music',journal.flags.has('melodica'))
    this.armed()
    const status=this.book.status?.(run)??(run.trail.ember>0?'Ember  '+Math.ceil(run.trail.ember)+'s':'')
    el('ember').hidden=!status
    if(status)put('ember',status)
    const speech=run.sayFor>0
    if(speech)put('say',spoken(run.message,ctrl.device,ctrl.pad.make))
    el('pipline').classList.toggle('on',speech)
    const op=run.trail.prompt(run.near)
    el('prompt').hidden=!op
    if(op)put('prompt',(ctrl.device==='touch'?'':ctrl.device==='pad'?nameOf(ctrl.pad.make,'act')+' · ':'E · ')+op)
    if(run.chapter>0){
       put('area',(this.book.location?.(run)??this.book.areas[run.section]).name)
       put('sequence',this.book.title+'  ·  '+number[run.section])
    }
    el('chapter').classList.toggle('on',run.chapter>0&&!growing)
    const state=ctrl.device+ctrl.pad.make
    if(this.lastControls!==state){
       this.container.dataset.device=ctrl.device
       this.lastControls=state
       const pad=ctrl.device==='pad',{make}=ctrl.pad
       el('keybar').innerHTML=[key(pad?'Left stick':'WASD')+' Move',key(pad?'Right stick':'Drag')+' Look',key(pad?nameOf(make,'jump'):'Space')+' Jump twice',pad?key(nameOf(make,'act'))+' Interact':key('C')+' Call Pip',key(pad?nameOf(make,'centre'):'V')+' Reset camera'].map(a=>'<span>'+a+'</span>').join('')
    }
    el('keybar').hidden=!!run.spill||!!op||run.t>12||speech||journal.checkpoint===this.book.last
    const fall=run.spill
    const veil=el('veil')
    veil.className=fall&&fall.age<.734?fall.water?'wet':'windfall':run.down>0?'dark':hero.immune>1.52&&hero.launch==='hurt'?'red':''
    const strength=fall?Math.min(1,Math.max(0,(fall.age-(fall.water?.571:.321))/.17)):0
    if(fall||veil.style.opacity)veil.style.opacity=fall?String(.213+.787*strength):''
  }
}
