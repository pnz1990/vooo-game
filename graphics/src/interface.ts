import type {Gallery} from './render/gallery'
import type {Look} from './motion/look'
import {views} from './views'
import {clamp} from './math'
import {clockName,knobs,shotParams} from './controls'
import type {Knob} from './state'

const paths={
  berry:'M12 10C11 4 6 4 3 4Q5 11 12 10ZM12 9Q14 2 21 3Q20 9 12 9ZM11 9Q8 11 10 12M13 9Q17 10 17 11 M6 11a4 4 0 1 0 4 5 M14 12a4.2 4.2 0 1 1 2 6M13 14a4 4 0 1 0 .01 5.95M9 18l1-1 1 1M16 14l.7-1',
  down:'M5 9l7 7 7-7',up:'M5 15l7-7 7 7',
  sliders:'M3 6h4m4 0h10M3 12h11m4 0h3M3 18h5m4 0h9 M7 6a2 2 0 1 1 0 .01M14 12a2 2 0 1 1 0 .01M8 18a2 2 0 1 1 0 .01',
  full:'M9 4H4v5M15 4h5v5M4 15v5h5M15 20h5v-5',
  photo:'M4 7h3l2-3h6l2 3h3a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V9a2 2 0 0 1 2-2M8 13a4 4 0 1 1 0 .1',
  pause:'M8 5v14M16 5v14',play:'M6 4v16l13-8z',
  reset:'M3 10a9 9 0 1 1 1.5 7M3 4v6h6',
  pin:'M12 2v20M8 5H3v14h5M16 5h5v14h-5',
  graph:'M4 19V9M9 19V5M15 19v-7M20 19V8',
  link:'M10 13a5 5 0 0 1 1-6l3-3a5 5 0 0 1 7 7l-3 3M14 11a5 5 0 0 1-1 6l-3 3a5 5 0 0 1-7-7l3-3',
}
const icon=(key:keyof typeof paths)=>`<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${paths[key]}"/></svg>`
const item=(id:string,shape:keyof typeof paths,label:string,text='')=>`<button id="${id}" type="button" title="${label}" aria-label="${label}">${icon(shape)}${text?'<span>'+text+'</span>':''}</button>`
const byId=<E extends HTMLElement=HTMLElement>(key:string)=>document.getElementById(key) as E

export class Studio {
  root=document.querySelector('main')!
  pause=false
  touched=performance.now()
  measuring=false
  capture=false
  snap=false
  split=false
  toastUntil=0
  dirty=true
  lastMeter=0
  samples:number[]=[]
  inputs=new Map<Knob,HTMLInputElement>()
  constructor(readonly g:Gallery,readonly look:Look,params:URLSearchParams){
    this.root.innerHTML=`
     <canvas id="saved" hidden></canvas><div id="line" role="slider" aria-label="Comparison split" aria-valuemin="0" aria-valuemax="100" aria-valuenow="50" tabindex="0" hidden><span>A　↔　B</span></div>
     <header class="glass"><button id="choose" aria-controls="scenes" aria-expanded="false" title="Choose a scene">
      ${icon('berry')}<span><small>Berry Island</small><span id="title"></span></span>${icon('down')}</button></header>
     <nav id="actions" class="glass">
       ${item('reset','reset','Reset view (R)')}${item('pause','pause','Pause motion (P)')}${item('fullscreen','full','Full screen (F)')}${item('controls','sliders','Adjust the scene (G)','Studio')}
     </nav>
     <div id="guide" class="glass"></div>
     <div id="consume">
       <div id="stick"><div id="nub"></div></div>
       <div id="lift">${item('rise','up','Rise')}${item('sink','down','Descend')}</div>
     </div>
     <pre class="glass" hidden id="perf"></pre>
     <aside id="scenes" class="glass" aria-label="Scene list" hidden>
       ${views.map(v=>`<button data-view="${v.name}" title="${v.hint}">${v.title}<small>${v.family}</small></button>`).join('')}
     </aside>
     <aside id="settings" class="glass" aria-label="Rendering controls" hidden>
       ${Object.entries(knobs).map(([name,batch],i)=>`<details name="optics" ${i===0?'open':''}>
          <summary>${name}</summary>
          ${i===0?`<div id="time">${['Dawn','Day','Sunset','Night'].map((s,i)=>`<button data-hour="${[6.37,14,17.64,23][i]}">${s}</button>`).join('')}</div>`:''}
          ${batch.map(([id,title,min,max,step])=>`<label>${title}<output for="${id}" id="o-${id}"></output><input type="range" min="${min}" max="${max}" step="${step||.01}" id="${id}"></label>`).join('')}
       </details>`).join('')}
       <div id="exports">${item('compare','pin','Pin the current view on the left','Compare')}${item('meter','graph','Toggle frame timing','Profiler')}
         ${item('png','photo','Save an image without controls','Save PNG')}${item('copy','link','Copy this view','Copy link')}
       </div>
     </aside>
     <div role="status" id="toast" hidden class="glass"></div>`
    this.pause=params.has('pause')
    if(params.has('clean'))this.root.classList.add('clear')
    if(!document.fullscreenEnabled)byId('fullscreen').hidden=true
    this.change()
    this.connect()
    this.touch()
    this.setPause(this.pause)
  }
  change(){
    const {g}=this
    this.look.reset()
    byId('title').textContent=g.view.title
    byId('guide').innerHTML=g.room.active?'<b>Drag</b> orbit <b>W S</b> zoom <b>Q E</b> height <b>R</b> reset <b>H</b> hide':'<b>Drag</b> look <b>WASD</b> fly <b>Q E</b> down / up <b>Tap</b> ripple <b>H</b> hide'
    for(const el of this.root.querySelectorAll<HTMLElement>('[data-view]'))el.setAttribute('aria-pressed',String(el.dataset.view===g.view.name))
    for(const [key] of Object.values(knobs).flat()){
      const el=byId<HTMLInputElement>(key)
      el.value=String(g.state[key]);this.inputs.set(key,el)
      this.label(key)
    }
    this.dirty=true
  }
  label(key:Knob){
    const f=this.g.state[key]
    byId('o-'+key).textContent=key==='hour'?clockName(f):key==='aa'?f?'On':'Off':f.toFixed(2)
  }
  update(key:Knob){
    const {g}=this
    g.state[key]=this.inputs.get(key)!.valueAsNumber
    this.label(key);g.lake.last=-100
    if(key==='scale')g.resize()
    this.dirty=true
  }
  open(name:string){
    this.g.open(name)
    this.change();this.show()
    history.replaceState({},'','?view='+name)
    this.say(this.g.view.hint)
  }
  show(panel?:'controls'|'choose'){
    for(const [b,p] of [['controls','settings'],['choose','scenes']]){
      const visible=b===panel&&byId(p).hidden
      byId(b).setAttribute('aria-expanded',String(visible))
      byId(p).hidden=!visible
    }
    this.touched=performance.now()
  }
  say(message:string){
    byId('toast').textContent=message
    byId('toast').hidden=false
    this.toastUntil=performance.now()+3600
  }
  setPause(p:boolean){
    this.pause=p
    const el=byId('pause')
    el.innerHTML=icon(p?'play':'pause')
    el.ariaLabel=el.title=p?'Play motion (P)':'Pause motion (P)'
    el.setAttribute('aria-pressed',String(p))
  }
  async share(){
    const {g}=this
    const params=shotParams(g.view.name,g.state,g.camera,g.time)
    if(this.pause)params.set('pause','')
    const url=new URL('?'+params,location.href).href
    try{await navigator.clipboard.writeText(url);this.say('View link copied')}
    catch{window.prompt('Copy this view',url)}
  }
  connect(){
    const {g}=this
    for(const [k,el] of this.inputs)el.oninput=()=>this.update(k)
    for(const b of this.root.querySelectorAll<HTMLElement>('[data-hour]'))b.onclick=()=>{
      this.inputs.get('hour')!.value=b.dataset.hour!
      this.update('hour')
    }
    for(const b of this.root.querySelectorAll<HTMLElement>('[data-view]'))b.onclick=()=>this.open(b.dataset.view!)
    byId('reset').onclick=()=>this.open(g.view.name)
    byId('choose').onclick=()=>this.show('choose')
    byId('controls').onclick=()=>this.show('controls')
    byId('pause').onclick=()=>this.setPause(!this.pause)
    byId('copy').onclick=()=>this.share()
    byId('fullscreen').onclick=async()=>{
      try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}
      catch{this.say('Full screen is unavailable in this browser.')}
    }
    byId('png').onclick=()=>{this.snap=this.dirty=true}
    byId('meter').onclick=()=>{
       const enabled=g.meter.enabled=this.measuring=!this.measuring
       byId('perf').hidden=!enabled
       byId('guide').hidden=enabled
       byId('meter').setAttribute('aria-pressed',String(enabled))
       this.dirty=true
    }
    byId('compare').onclick=()=>this.compare(!this.split)
    const line=byId('line')
    const slide=(x:number)=>{
      const fraction=100*clamp(x,.02,.98)
      line.style.left=fraction+'%'
      line.setAttribute('aria-valuenow',String(Math.round(fraction)))
      byId('saved').style.clipPath='inset(0 '+(100-fraction)+'% 0 0)'
    }
    line.onpointerdown=e=>{line.setPointerCapture(e.pointerId);slide(e.clientX/innerWidth)}
    line.onpointermove=e=>{if(line.hasPointerCapture(e.pointerId))slide(e.clientX/innerWidth)}
    line.onkeydown=e=>{
      if(e.key==='ArrowLeft'||e.key==='ArrowRight'){slide((parseFloat(line.style.left||'50')+(e.key==='ArrowRight'?1:-1))/100);e.stopPropagation()}
    }
    g.canvas.addEventListener('pointerdown',()=>{this.show();(document.activeElement as HTMLElement)?.blur()})
    for(const type of ['pointermove','pointerdown','keydown','wheel'])addEventListener(type,()=>{
      this.touched=performance.now();this.root.classList.remove('quiet')
    },{passive:true})
    addEventListener('keydown',e=>{
      if(e.repeat||e.altKey||e.metaKey||e.ctrlKey)return
      if(e.code==='Escape'){
        this.root.classList.remove('clear')
        if(!byId('settings').hidden||!byId('scenes').hidden)this.show()
        else if(this.split)this.compare(false)
        return
      }
      if(e.code==='KeyH'){this.show();this.root.classList.toggle('clear');return}
      if(e.code==='Space'&&e.target===document.body){e.preventDefault();this.setPause(!this.pause)}
      const key=({KeyG:'controls',KeyR:'reset',KeyP:'pause',KeyF:'fullscreen'} as Record<string,string>)[e.code]
      if(key)byId(key).click()
    })
  }
  touch(){
    const stick=byId('stick')
    const pad=this.look.pad
    const move=(e:PointerEvent)=>{
       if(!stick.hasPointerCapture(e.pointerId))return
       const b=stick.getBoundingClientRect()
       pad.set((e.clientX-b.left-b.width/2)/36,(e.clientY-b.top-b.height/2)/36).clampLength(0,1)
       byId('nub').style.transform='translate('+pad.x*30+'px,'+pad.y*30+'px)'
    }
    stick.onpointerdown=e=>{stick.setPointerCapture(e.pointerId);move(e)}
    stick.onpointermove=move
    stick.onlostpointercapture=()=>{pad.set(0,0);byId('nub').style.transform='none'}
    for(const [id,key] of [['rise','KeyE'],['sink','KeyQ']]){
      const b=byId(id);b.classList.add('glass')
      b.onpointerdown=e=>{b.setPointerCapture(e.pointerId);this.look.keys.add(key)}
      b.onlostpointercapture=()=>this.look.keys.delete(key)
    }
  }
  compare(show:boolean){
    this.split=this.capture=show
    this.dirty=true
    byId('line').hidden=byId('saved').hidden=!show
    byId('compare').setAttribute('aria-pressed',String(show))
    if(show)this.say('A is pinned. Adjust B, then drag the divider. Esc closes the split.')
  }
  after(now:number,dt:number){
    this.dirty=false
    const {g}=this
    if(this.capture){
       const canvas=byId<HTMLCanvasElement>('saved')
       canvas.width=g.canvas.width;canvas.height=g.canvas.height
       canvas.getContext('2d')!.drawImage(g.canvas,0,0)
       this.capture=false
    }
    if(this.snap){
       this.snap=false
       g.canvas.toBlob(blob=>{
          if(!blob)return
          const a=document.createElement('a')
          a.download='vooo-'+g.view.name+'-'+Date.now()+'.png'
          a.href=URL.createObjectURL(blob);a.click()
          setTimeout(()=>URL.revokeObjectURL(a.href),10000)
       })
    }
    if(this.measuring&&dt>0){
       this.samples.push(dt*1000)
       if(this.samples.length>120)this.samples.shift()
       if(now-this.lastMeter>440){
         this.lastMeter=now
         const s=g.meter.report(),a=[...this.samples].sort((a,b)=>a-b)
         const frame=a[Math.floor((a.length-1)*.5)],slow=a[Math.floor((a.length-1)*.95)]
         const ms=(n?:number)=>n==null?'—':n.toFixed(1)
         byId('perf').innerText=[
           `${g.canvas.width} × ${g.canvas.height}   ${Math.round(1000/frame)} fps`,
           `Median ${ms(frame)} ms  p95 ${ms(slow)}`,
           `${s.calls} calls   ${(s.triangles/1e6).toFixed(2)}M tris`,
           `${s.geometries} meshes   ${s.textures} textures`,
           'Pass          CPU     GPU ms',
           ...Object.entries(s.passes).map(([k,v])=>k.padEnd(12)+ms(v.cpu).padStart(6)+ms(v.gpu).padStart(8)),
         ].join('\n')
       }
    }
    if(!byId('toast').hidden&&now>this.toastUntil)byId('toast').hidden=true
    this.root.classList.toggle('quiet',now-this.touched>5300&&byId('settings').hidden&&byId('scenes').hidden)
  }
}
