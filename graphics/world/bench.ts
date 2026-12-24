import {faceOf,layoutOf,lessons,nameOf,spots,teach,type Deed,type Layout,type Pad,type Spot} from '../shell/pad'
import {button} from '../berry/ui/kit'
import {glyph as icon} from '../berry/ui/emblems'

// The page where a controller is tried out. Every button lights up when it is
// pressed. If one of them is in the wrong place, the pad can be taught.
const place:Record<Spot,[number,number]>={south:[296,122],east:[322,96],west:[270,96],north:[296,70],l:[104,22],r:[296,22],zl:[62,22],zr:[338,22],
   minus:[164,70],plus:[236,70],ls:[104,96],rs:[246,150],up:[154,132],down:[154,168],left:[136,150],right:[172,150]}
const does:[Deed,string][]=[['jump','Jump, twice in the air'],['act','Interact, yes'],['tool','Slingshot and sword'],['music','Melodica'],['guard','Shield, tap to bonk'],['dash','Sprint'],['call','Ask Pip'],['map','Island map'],['pause','Pause']]
const order:Spot[]=['east','south','west','north','l','r','zl','zr','minus','plus','up','down','left','right']
const words:Partial<Record<Spot,string>>={east:'the button on the right',south:'the lowest button',west:'the button on the left',north:'the highest button',l:'the left shoulder',r:'the right shoulder',zl:'the left trigger',zr:'the right trigger',
   minus:'the small button on the left (−)',plus:'the small button on the right (+)',up:'the cross, up',down:'the cross, down',left:'the cross, left',right:'the cross, right'}
const pushes=['the left stick to the right','the left stick down','the right stick to the right','the right stick down']
export class Bench{
   private box?:HTMLElement
   private step=-1
   private rest:number[]=[]
   private keys:Layout=[]
   private axes:[number,number][]=[]
   private free=true
   open(box:HTMLElement){
      this.box=box;this.step=-1
      box.innerHTML=`<section class="page bench"><span class="stamp" id="padName">No controller yet</span><h2>Controller</h2>
         <svg viewBox="0 0 400 210" aria-hidden="true"><path d="M92 40Q200 26 308 40Q352 44 366 98Q386 176 356 192Q326 202 296 172Q276 156 200 156Q124 156 104 172Q74 202 44 192Q14 176 34 98Q48 44 92 40Z"/>
         ${spots.map(s=>`<g data-spot="${s}" transform="translate(${place[s].join()})">${s==='ls'||s==='rs'?'<circle r="19"/><circle class="knob" r="11"/>':s==='l'||s==='r'||s==='zl'||s==='zr'?'<rect x="-19" y="-9" width="38" height="18" rx="7"/>':['up','down','left','right'].includes(s)?'<rect x="-8" y="-8" width="16" height="16" rx="3"/>':'<circle r="13"/>'}<text y="4.5"></text></g>`).join('')}</svg>
         <p id="padSays" role="status">Connect it, and press any button.</p><ul class="bag" id="padDoes"></ul>
         <div class="buttons">${button('back','Back','gold')}</div><div class="buttons small">${button('relearn','A button is in the wrong place')}${button('forgetpad','As it was')}</div></section>${button('back',icon.back,'orb close','Back')}`
   }
   private last=''
   learn(){this.step=0;this.keys=[];this.axes=[];this.free=false;this.last=''}
   forget(){if(this.id){teach(this.id);this.step=-1;this.last=''}}
   private id=''
   // Draws what the pad says. True while a lesson has the buttons to itself.
   busy(pad:Pad){
      const {box}=this,raw=pad.raw
      if(!box||!raw)return false
      if(this.id!==raw.id){this.id=raw.id;this.last='';this.rest=[...raw.axes]}
      for(const s of spots)box.querySelector(`[data-spot=${s}]`)?.classList.toggle('on',pad.down.has(s))
      const tilt=(s:string,[x,y]:[number,number])=>box.querySelector(`[data-spot=${s}] .knob`)?.setAttribute('transform',`translate(${(x*8).toFixed(1)},${(y*8).toFixed(1)})`)
      tilt('ls',pad.left);tilt('rs',pad.right)
      const sort=this.step+pad.make+raw.id
      if(sort!==this.last){
         this.last=sort
         box.querySelector('#padName')!.textContent=raw.id.replace(/\s*\(.*$/,'').slice(0,48)
         box.querySelectorAll<SVGTextElement>('[data-spot] text').forEach(t=>{const s=(t.parentNode as SVGElement).dataset.spot as Spot;t.textContent=s==='ls'||s==='rs'||place[s][1]>126&&s!=='south'?'':faceOf(pad.make,s)})
         box.querySelector('#padDoes')!.innerHTML=this.step<0?does.map(([d,t])=>`<li><b>${nameOf(pad.make,d)}</b> ${t}</li>`).join(''):''
         const s=order[this.step],push=pushes[this.step-order.length]
         box.querySelector('#padSays')!.textContent=this.step<0?lessons()[raw.id]?'This controller has been taught by hand.':'Press a button, and it lights up.':s?`Press ${words[s]}.`:push?`Push ${push}, and let go.`:''
      }
      if(this.step<0)return pad.fresh.some(s=>!['east','south','plus'].includes(s))
      this.listen(raw)
      return true
   }
   private listen(raw:Gamepad){
      const hit=raw.buttons.findIndex(b=>b.pressed),lean=raw.axes.findIndex((v,i)=>Math.abs(v-(this.rest[i]??0))>.6&&Math.abs(v)>.5&&Math.abs(v)<1.01)
      // One thing at a time: everything has to be let go in between.
      if(!this.free){this.free=hit<0&&lean<0;return}
      const s=order[this.step]
      if(s){
         if(hit<0&&lean<0)return
         this.keys[spots.indexOf(s)]=hit>=0?hit:[lean,Math.sign(raw.axes[lean])]
      }else{
         if(lean<0)return
         this.axes[this.step-order.length]=[lean,Math.sign(raw.axes[lean])]
      }
      this.step++;this.free=false
      if(this.step<order.length+pushes.length)return
      const plain=layoutOf(raw)
      for(const o of ['ls','rs'] as const)this.keys[spots.indexOf(o)]=plain[spots.indexOf(o)]
      teach(raw.id,{keys:this.keys,axes:this.axes});this.step=-1;this.last=''
   }
}
