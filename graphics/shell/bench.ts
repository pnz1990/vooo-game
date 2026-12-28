import {faceOf,holding,kinOf,layoutOf,lessons,nameOf,playing,spots,teach,type Deed,type Layout,type Make,type Pad,type Spot} from './pad'
import {ears} from './ears'
import {button} from './ui/kit'
import {glyph as icon} from './ui/emblems'
import './bench.css'

// The page where a controller is tried out. Every button lights up when it is
// pressed. If one of them is in the wrong place, the pad can be taught, and if
// the browser keeps the left stick to itself, the game can listen on its own.
const place:Record<Spot,[number,number]>={south:[302,118],east:[328,92],west:[276,92],north:[302,66],l:[110,27],r:[290,27],zl:[66,34],zr:[334,34],
   minus:[158,68],plus:[242,68],ls:[98,92],rs:[252,142],up:[148,126],down:[148,158],left:[132,142],right:[164,142]}
// What each of them does, told beside the drawing, from top to bottom.
const words:Partial<Record<Deed,string>>={jump:'Jump, twice in the air',act:'Interact',tool:'Slingshot and sword',music:'Melodica',guard:'Shield, tap to bonk',dash:'Sprint',map:'Island map',pause:'Pause',centre:'Reset camera'}
const sides:[string,Spot[]][][]=[
   [['',['zl']],['',['l']],['',['minus']],['Left stick',['ls']],['D-pad',['up','down','left','right']]],
   [['',['zr']],['',['r']],['',['plus']],['',['north']],['',['east']],['',['west']],['',['south']],['Right stick',['rs']]]]
const meaning=(make:Make,s:Spot)=>s==='ls'?'Walk. Push it in: ask Pip':s==='rs'?'Look round. Push it in: reset camera, or the goggles once you have them':s==='up'?'Walk, and choose on a page':
   (words[playing(make,s,true) as Deed]??'')+(faceOf(make,s)===nameOf(make,'ok')?' · Yes':faceOf(make,s)===nameOf(make,'back')?' · Back':'')
export const told=(make:Make)=>sides.map(side=>side.map(([name,at])=>({name:name||faceOf(make,at[0]),does:meaning(make,at[0]),at})))
// What is asked for, one after the other. Where the A lies tells whose letters
// they are, and nobody has to know the name of the pad.
type Ask={spot:Spot;words:string;push?:number;letter?:true}
const asks:Ask[]=[
   {spot:'ls',push:0,words:'Push the left stick to the right, and let go.'},{spot:'ls',push:1,words:'Push the left stick down, and let go.'},
   {spot:'rs',push:2,words:'Push the right stick to the right, and let go.'},{spot:'rs',push:3,words:'Push the right stick down, and let go.'},
   {spot:'south',words:'Press the lowest of the four round buttons.'},{spot:'east',letter:true,words:'Press the button with the letter A, even if it was that one.'},
   {spot:'west',words:'Press the round button on the left.'},{spot:'north',words:'Press the highest of the four round buttons.'},
   {spot:'plus',words:'Press the small button on the right (+).'},{spot:'minus',words:'Press the small button on the left (−).'},
   {spot:'l',words:'Press the left shoulder.'},{spot:'r',words:'Press the right shoulder.'},{spot:'zl',words:'Press the left trigger, behind the shoulder.'},{spot:'zr',words:'Press the right trigger, behind the shoulder.'},
   {spot:'up',words:'Press the D-pad, up.'},{spot:'down',words:'Press the D-pad, down.'},{spot:'left',words:'Press the D-pad, left.'},{spot:'right',words:'Press the D-pad, right.'}]
const right:Ask={spot:'east',words:'Press the round button on the right.'}
const patience=11
export class Bench{
   private box?:HTMLElement
   private step=-1
   private list:Ask[]=[]
   private rest:number[]=[]
   private keys:Layout=[]
   private axes:[number,number][]=[]
   private make?:Make
   private free=true
   private waited=0
   private tick=0
   // What came of asking the browser.
   private said=''
   // For how long nothing has come from it although it may be heard.
   private quiet=0
   open(box:HTMLElement){
      this.box=box;this.over=false;this.step=-1;this.last='';this.said=''
      box.innerHTML=`<section class="page bench"><span class="stamp" id="padName">No controller yet</span><h2>Controller</h2>
         <div class="padMap"><ul></ul><svg viewBox="0 0 400 244" aria-hidden="true"><path d="M96 42Q200 31 304 42Q350 46 365 104Q385 176 367 212Q350 240 321 225Q300 212 285 191Q276 180 258 180L142 180Q124 180 115 191Q100 212 79 225Q50 240 33 212Q15 176 35 104Q50 46 96 42Z"/><rect class="mute" x="171" y="86" width="12" height="12" rx="2.5"/><circle class="mute" cx="223" cy="92" r="7"/><rect class="hub" x="139" y="133" width="18" height="18"/>
         ${spots.map(s=>`<g data-spot="${s}" transform="translate(${place[s].join()})">${s==='ls'||s==='rs'?'<circle r="19"/><circle class="knob" r="11"/>':s==='l'||s==='r'||s==='zl'||s==='zr'?'<rect x="-19" y="-9" width="38" height="18" rx="7"/>':['up','down','left','right'].includes(s)?'<rect x="-8" y="-8" width="16" height="16" rx="3"/>':'<circle r="13"/>'}<text y="4.5"></text></g>`).join('')}</svg><ul></ul></div>
         <div id="padSays" role="status"><p>Connect it, and press any button.</p></div>
         <div class="buttons"><span id="padEars" hidden>${button('ears','Set up the left stick','gold')}</span><span id="padBack">${button('back','Back','gold')}</span></div>
         <div class="buttons small">${button('relearn','A button is in the wrong place')}${button('forgetpad','As it was')}</div><small id="padRaw"></small></section>${button('back',icon.back,'orb close','Back')}`
      this.map(holding()||'nintendo')
   }
   // Everything the thumbs can do, on both sides of the drawing.
   private map(make:Make,bare=false){
      const box=this.box!.querySelector('.padMap')!
      box.classList.toggle('bare',bare)
      this.box!.querySelectorAll<SVGTextElement>('[data-spot] text').forEach(t=>{const s=(t.parentNode as SVGElement).dataset.spot as Spot;t.textContent=this.step>=0||['ls','rs','up','down','left','right'].includes(s)?'':faceOf(make,s)})
      box.querySelectorAll('ul').forEach((ul,i)=>ul.innerHTML=told(make)[i].map(o=>`<li data-at="${o.at.join(' ')}"><b>${o.name}</b><span>${o.does}</span></li>`).join(''))
   }
   private last=''
   learn(){this.step=0;this.list=[...asks];this.keys=[];this.axes=[];this.make=undefined;this.free=false;this.waited=0;this.last=''}
   forget(){if(this.id){teach(this.id);this.step=-1;this.last=''}}
   // The browser asks him which one, in its own little window.
   async hear(){
      this.quiet=0
      const how=await ears.ask()
      this.said=how==='open'?'open':how==='none'?'none':'shut'
      this.last=''
   }
   private id=''
   // Draws what the pad says. True while a lesson has the buttons to itself.
   busy(pad:Pad,dt=1/60){
      const {box}=this,raw=pad.raw
      if(!box||!raw)return false
      const id=raw.id+!!raw.direct
      if(this.seen!==id){this.seen=id;this.id=raw.id;this.last='';this.rest=[...raw.axes]}
      const ask=this.list[this.step]
      for(const s of spots){const c=box.querySelector(`[data-spot=${s}]`)?.classList;c?.toggle('on',this.step<0&&pad.down.has(s));c?.toggle('ask',this.step>=0&&ask?.spot===s)}
      const tilt=(s:string,[x,y]:[number,number])=>box.querySelector(`[data-spot=${s}] .knob`)?.setAttribute('transform',`translate(${(x*8).toFixed(1)},${(y*8).toFixed(1)})`)
      tilt('ls',pad.left);tilt('rs',pad.right)
      box.querySelectorAll<HTMLElement>('.padMap li').forEach(li=>{
         const at=li.dataset.at!.split(' ') as Spot[]
         li.classList.toggle('on',at.some(s=>pad.down.has(s))||at[0]==='ls'&&!!(pad.left[0]||pad.left[1])||at[0]==='rs'&&!!(pad.right[0]||pad.right[1]))
      })
      if((this.tick+=dt)>.15){
         this.tick=0
         box.querySelector('#padRaw')!.textContent=`${raw.id} · ${raw.direct?'direct':raw.mapping||'raw'} · buttons ${raw.buttons.flatMap((b,i)=>b.pressed?[i]:[]).join(' ')||'–'} · axes ${raw.axes.map(v=>v.toFixed(2)).join(' ')} · heard ${ears.size} ${ears.last}`
      }
      this.quiet=this.said==='open'&&!raw.direct?this.quiet+dt:0
      const deaf=pad.deaf&&ears.settled,sort=[this.step,pad.make,id,deaf,this.said,pad.taught,pad.helped,this.quiet>5].join()
      if(sort!==this.last){
         this.last=sort
         box.querySelector('#padName')!.textContent=raw.id.replace(/\s*\(.*$/,'').replace(/^Unknown Gamepad$/,pad.make==='nintendo'?'Switch controller':'Controller').slice(0,48)
         this.map(pad.make,this.step>=0||deaf)
         const learning=this.step>=0
         const listen=box.querySelector<HTMLElement>('#padEars')!
         listen.hidden=learning||!pad.helped;listen.querySelector('button')!.className=deaf?'gold':''
         box.querySelector('#padBack')!.innerHTML=button('back',deaf&&!learning?'Play with the D-pad':learning?'Not now':raw.direct||this.said==='open'?'Ready to play':'Back',deaf&&!learning?'':'gold')
         const steps=deaf||this.said==='none'||this.said==='shut'
         box.querySelector('#padSays')!.innerHTML=learning?`<p>${ask?.words??''}</p>`:
            this.said==='open'&&!raw.direct?`<p>${this.quiet>5?'It is connected, but nothing is heard from it yet. Press a few buttons. If that does not help, switch the controller off and on again, or plug in its cable.':'It is connected. Push the left stick.'}</p>`:
            raw.direct?'<p>The left stick is on. Push both sticks, press everything: it lights up.</p>':
            steps?`<p>${this.said==='none'?'Nothing was chosen. Once more:':this.said==='shut'?'It could not be opened. Close Steam and other programs that use the controller, and try again:':'The left stick is still asleep. This browser has to allow it, with three clicks:'}</p>
               <ol><li><span>Press <b>Set up the left stick</b>.</span></li><li><span>Take the <b>mouse</b>. A little window opens at the top left: click the controller in its list.</span></li><li><span>Click <b>Connect</b>.</span></li></ol>`:
            `<p>${lessons()[raw.id]?'This controller has been taught by hand.':pad.helped?'Press a button, and it lights up. If the left stick stays still, set it up below.':'Press a button, and it lights up.'}</p>`
         if(!learning)(deaf?box.querySelector<HTMLElement>('#padEars button'):box.querySelector<HTMLElement>('#padBack button'))?.focus({preventScroll:true})
      }
      // The last button of a lesson is let go before it means anything.
      if(this.over)return this.over=raw.buttons.some(b=>b.pressed)||raw.axes.some((v,i)=>Math.abs(v-(this.rest[i]??0))>.3)
      if(this.step<0)return pad.fresh.some(s=>!['east','south','plus','left','right','up','down'].includes(s))
      this.listen(raw,dt)
      return true
   }
   private seen=''
   private over=false
   private listen(raw:Gamepad,dt:number){
      const hit=raw.buttons.findIndex(b=>b.pressed),lean=raw.axes.findIndex((v,i)=>Math.abs(v-(this.rest[i]??0))>.45&&Math.abs(v)<1.01),ask=this.list[this.step]
      // One thing at a time: everything has to be let go in between.
      if(!this.free){this.free=hit<0&&lean<0;return}
      this.waited+=dt
      const over=this.waited>patience
      // A cross that comes as one axis rests outside of what an axis can be.
      const hat=lean>=0&&Math.abs(this.rest[lean]??0)>1.05
      if(ask.push!==undefined){
         // Nothing comes from this stick. A button, or some patience, goes on.
         if(lean<0&&hit<0&&!over)return
         this.axes[ask.push]=lean>=0&&!hat?[lean,Math.sign(raw.axes[lean]-(this.rest[lean]??0))]:[ask.push,1]
      }else{
         if(hit<0&&lean<0&&!over)return
         const key=over?undefined:hit>=0?hit:hat?{hat:lean,way:['up','right','down','left'].indexOf(ask.spot)*2}:[lean,Math.sign(raw.axes[lean])] as [number,number]
         if(ask.letter&&hit>=0){
            const same=hit===this.keys[spots.indexOf('south')]
            this.make=same?'xbox':'nintendo'
            if(same)this.list.splice(this.step+1,0,right)
            else this.keys[spots.indexOf('east')]=hit
         }else this.keys[spots.indexOf(ask.spot)]=key
      }
      this.step++;this.free=false;this.waited=0
      if(this.step<this.list.length)return
      const plain=layoutOf(raw)
      for(const o of spots)this.keys[spots.indexOf(o)]??=o==='ls'||o==='rs'?plain[spots.indexOf(o)]:null
      teach(raw.id,{keys:this.keys,axes:this.axes,make:this.make});this.step=-1;this.over=true;this.last=''
   }
}
// A pad that needs a word before it can be played with.
const asked='vooo.pad.asked'
// It is heard, or it has gone to sleep. If its stick is lost once more, he is
// to be asked again: some browsers forget a pad as soon as it is away.
export function askAgain(){try{sessionStorage.removeItem(asked);sessionStorage.removeItem('vooo.pad.deaf')}catch{ /* asked every time */ }}
export function puzzled(pad:Pad){
   if(!pad.raw||pad.taught||!pad.raw.buttons.some(b=>b.pressed))return ''
   const why=pad.deaf?'deaf':kinOf(pad.raw)==='stranger'?'stranger':''
   if(!why)return ''
   try{if(sessionStorage.getItem(asked)===pad.raw.id)return '';sessionStorage.setItem(asked,pad.raw.id)}catch{ /* asked every time */ }
   return why
}
