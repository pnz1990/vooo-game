import {glyph as icon,crest} from './emblems'
import {clockText,hourAt} from '../game/day'
import {areas} from '../game/route'
import type {Run} from '../game/run'
import type {Controller} from './controller'
import {drawChart,mapX,mapY} from './chart'
import {NAMES,type Line} from '../../../src/game/story'
import './screen.css'

import type {CameraMode} from '../actors/chase'
export type Screen='title'|'play'|'talk'|'pause'|'map'|'confirm'|'complete'|'music'
export function el<T extends HTMLElement=HTMLElement>(name:string){return document.getElementById(name)! as T}
export function put(name:string,str:string){
 const target=el(name)
 if(target.textContent!==str)target.textContent=str
}
export const key=(s:string)=>`<kbd>${s}</kbd>`
export const button=(op:string,text:string,style='',label='')=>`<button type="button" class="${style}" data-op="${op}"${label?' aria-label="'+label+'" title="'+label+'"':''}>${text}</button>`
const orb=(op:keyof typeof icon,label:string,style='')=>button(op,icon[op],'orb '+style,label)
const touch=(k:keyof typeof icon,label:string)=>`<button data-touch="${k}" class="orb touch ${k}" type="button" aria-label="${label}">${icon[k]}</button>`
const number=['I','II','III','IV','V','VI','VII']
function skin(){
 return `
 <div id="screen" hidden></div>
 <div id="journey" hidden>
   <header>
      <div id="vitals">
       <div id="hearts"></div>
       <div class="loot">${icon.gem}<b id="count">0</b><span id="stars">${icon.seed}<b id="total">0</b></span></div>
      </div>
      <button data-op="call" id="task" title="Ask Pip to lead the way (C)">
        <span id="needle">${icon.arrow}</span><span id="taskText"></span>
      </button>
      <nav>${orb('music','Play melodica (F)','reed')}${orb('map','Map (M)')}${orb('pause','Pause (Esc)')}</nav>
   </header>
   <div id="chapter"><span class="stamp" id="sequence"></span><h2 id="area"></h2></div>
   <div id="phrases" hidden>
      <span>Jan</span>
      ${['E G C','E G C','D B C'].map(s=>`<b>${s}</b>`).join('')}
   </div>
   <div id="ember" hidden></div>
   <div id="pipline" role="status">${icon.pip}<span id="say"></span></div>
   <button data-op="act" id="prompt"></button>
   <div id="keybar"></div>
   <div id="portable">
     <div id="stick"><i></i></div>
     ${touch('jump','Jump')}${touch('act','Interact')}${touch('dash','Sprint')}${touch('guard','Tap to bonk, hold to guard')}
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
  private lastControls=''
  constructor(readonly run:Run,send:(op:string)=>void){
     this.container.innerHTML=skin()
     this.container.onclick=e=>{
        const op=(e.target as Element).closest<HTMLElement>('[data-op]')?.dataset.op
        if(op)send(op)
     }
     this.show('title')
  }
  title(){
     const j=this.run.journal,again=j.clock>0||j.flags.has('awake')
     el('screen').innerHTML=`
       <div class="wind"></div><section class="letter">
       ${crest}
       <div class="stamp">Vooo’s Adventure</div>
       <h1>Berry Island</h1>
       <div>${button('begin',(again?'Continue':'Begin')+icon.forward,'gold')}</div>
       ${again?`<span class="saved">${j.checkpoint==='keeper'?'Jan’s little sprouts':areas[this.run.section].name}</span>`:''}
       </section>`
  }
  show(where:Screen){
     const {run}=this,{journal}=run
     this.screen=where
     this.container.dataset.view=where
     el('journey').hidden=where!=='play'
     const scene=el('screen')
     scene.hidden=where==='play'
     scene.innerHTML=''
     if(where==='title')this.title()
     if(where==='map'){
        scene.innerHTML=`<div id="paper"></div>
          <aside><span class="stamp">Berry Island · ${number[run.section]}</span>
          <h2>${areas[run.section].name}</h2><p>${areas[run.section].blurb}</p>
          <p class="goldtext">${run.objective().hint}</p>
          ${button('back','Back to Vooo','gold')}</aside>${orb('back','Close map','close')}`
        const seals=journal.completed<5?0:1+Number(journal.flags.has('sun'))*2+Number(journal.flags.has('moon'))*4
        if(!this.map||this.map.dataset.seals!==String(seals)){
           this.map=document.createElement('canvas')
           this.map.dataset.seals=String(seals)
           drawChart(this.map,seals)
        }
        const {x,z}=run.hero.p
        const pin=document.createElement('span')
        pin.id='pin';pin.style.left=mapX(x)/9.3+'%';pin.style.top=mapY(-z)/9.3+'%'
        el('paper').append(this.map,pin)
     }
     if(where==='pause'){
        scene.innerHTML=`<section class="page">
         <span class="stamp">Berry Island · ${number[run.section]} &nbsp;·&nbsp; ${clockText(hourAt(journal.clock))}</span><h2>${areas[run.section].name}</h2>
         <p class="goal">${run.objective().hint}</p>
         <div class="controls" id="guide"></div>
         <div class="buttons">
         ${button('back','Resume','gold')}${button('map','Map')}${button('restart',journal.checkpoint==='keeper'?'Back to Jan':'Last lantern')}
         </div><div class="buttons small">${button('camera','')}${button('mute','')}${button('quality','')}${button('new','Start over')}</div>
        </section>${orb('back','Resume','close')}`
        this.preferences()
     }
     if(where==='confirm'){
        scene.innerHTML=`<section class="page"><h2>Start again?</h2><p>Your Berry Island lanterns, treasures and progress will be cleared.</p>
        <div class="buttons">${button('cancel','Keep playing','gold')}${button('reset','Start over')}</div></section>`
     }
     if(where==='complete'){
        const gems=run.book.items.filter(o=>o.kind==='gem').length+run.book.places.reduce((n,v)=>n+run.trail.gold(v),0)
        scene.innerHTML=`<section class="page">
         ${crest}
         <div class="stamp">Berry Island · The Royal Garden</div>
         <h2>Jan remembers</h2>
         <p class="goldtext">“I was big so I could shelter the little sprouts.”</p>
         <div class="whole">${icon.heart.repeat(4)}</div>
         <div class="loot">${icon.gem} ${run.coins} / ${gems} ${icon.seed} ${run.seeds} / 3</div>
         <p>The Song of Sprouting is safe again.<br>${el('warning').hidden?'Your journey is saved at the little sprouts.':'The sprouts will keep your place for this visit.'}</p>
         <div class="buttons">${button('back','Keep exploring','gold')}${button('map','Map')}</div>
        </section>`
     }
     this.container.classList.toggle('equipped',journal.flags.has('shield'))
     this.container.classList.toggle('music',journal.flags.has('melodica'))
     if(where==='play')this.lastControls=''
     if(document.activeElement instanceof HTMLElement)document.activeElement.blur()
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
    const pad=ctrl.device==='pad',touch=ctrl.device==='touch'
    const list=touch?[
       ['Drag left','Move'],['Drag right','Look'],['Double arrow','Jump twice'],['Hold »','Sprint'],['Tap goal','Call Pip'],['Spark','Interact']
    ]:[
       [pad?'Left stick':'W A S D','Move'],[pad?'Right stick':'Drag / I J K L','Look'],
       [pad?'A':'Space','Jump twice'],[pad?'RB':'Shift','Sprint'],
       [pad?'L3':'C','Call Pip'],[pad?'X':'E','Interact'],
       [pad?'LB':'Q','Bonk / guard'],[pad?'Y':'F','Melodica']
    ]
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
    const health=String(journal.hearts)+'/'+journal.maxHearts
    if(health!==this.lastHeart){
       this.lastHeart=health
       el('hearts').innerHTML=Array.from({length:journal.maxHearts},(_,i)=>`<span class="${i>=journal.hearts?'empty':''}">${icon.heart}</span>`).join('')
       el('hearts').setAttribute('aria-label',health+' hearts')
    }
    put('count',String(run.coins))
    put('total',String(run.seeds))
    el('stars').hidden=!run.seeds
    const {jan}=run
    const music=el('phrases')
    music.hidden=!jan.battling
    if(jan.battling&&music.dataset.left!==String(jan.hp)){
       music.dataset.left=String(jan.hp)
       music.setAttribute('aria-label',`Jan remembers ${3-jan.hp} of 3 phrases`)
       music.querySelectorAll('b').forEach((b,i)=>b.classList.toggle('tuned',i<3-jan.hp))
    }
    const objective=run.objective()
    put('taskText',objective.hint)
    const diff=objective.at.clone().sub(hero.p)
    const angle=Math.atan2(diff.x,-diff.z)-ctrl.chase.angle
    el('needle').style.transform='rotate('+angle+'rad)'
    this.container.classList.toggle('equipped',journal.flags.has('shield'))
    this.container.classList.toggle('music',journal.flags.has('melodica'))
    const hot=run.trail.ember>0
    el('ember').hidden=!hot
    if(hot)put('ember','Ember  '+Math.ceil(run.trail.ember)+'s')
    const speech=run.sayFor>0
    if(speech){
       const shield=ctrl.device==='touch'?'the shield button':ctrl.device==='pad'?'LB':'Q'
       const music=ctrl.device==='touch'?'Tap the notes':ctrl.device==='pad'?'Press Y':'Press F'
       put('say',run.message.replace('[shield]',shield).replace('Play a few notes.',music+' to play.').replace('hold the shield up','hold '+shield).replace('Raise the shield','Hold '+shield))
    }
    el('pipline').classList.toggle('on',speech)
    const op=run.trail.prompt(run.near)
    el('prompt').hidden=!op
    if(op)put('prompt',(ctrl.device==='touch'?'':ctrl.device==='pad'?'X · ':'E · ')+op)
    if(run.chapter>0){
       put('area',areas[run.section].name)
       put('sequence','Berry Island  ·  '+number[run.section])
    }
    el('chapter').classList.toggle('on',run.chapter>0)
    const state=ctrl.device
    if(this.lastControls!==state){
       this.container.dataset.device=state
       this.lastControls=state
       const pad=state==='pad'
       el('keybar').innerHTML=[key(pad?'L':'WASD')+' Move',key(pad?'R':'Drag')+' Look',key(pad?'A':'Space')+' Jump twice',key(pad?'L3':'C')+' Call Pip'].map(a=>'<span>'+a+'</span>').join('')
    }
    el('keybar').hidden=!!run.spill||!!op||run.t>12||speech||journal.checkpoint==='keeper'
    const fall=run.spill
    const veil=el('veil')
    veil.className=fall&&fall.age<.734?fall.water?'wet':'windfall':run.down>0?'dark':hero.immune>1.52&&hero.launch==='hurt'?'red':''
    const strength=fall?Math.min(1,Math.max(0,(fall.age-(fall.water?.571:.321))/.17)):0
    if(fall||veil.style.opacity)veil.style.opacity=fall?String(.213+.787*strength):''
  }
}
