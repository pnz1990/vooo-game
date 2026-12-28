import {clamp} from '../src/math'
import {neutral,type Orders} from '../src/gameplay/player'
import {Pad,Steps,holding,paging,playing} from './pad'
import {holdStill} from './fingers'

export interface Boom {
   readonly run:{trail:{prize?:unknown}}
   readonly angle:number
   // What the stick is read against, where that is not the picture itself.
   readonly frame?:number
   rotate(yaw:number,up:number):void
   dolly(amount:number):void
   centre():void
   steer(dt:number,forward:number,side:number):void
}

const bindings:Record<string,string>={
  ArrowUp:'up',ArrowDown:'down',ArrowLeft:'left',ArrowRight:'right',
  KeyW:'up',KeyA:'left',KeyS:'down',KeyD:'right',
  Space:'jump',KeyE:'act',Enter:'next',ShiftLeft:'dash',ShiftRight:'dash',
  KeyR:'tool',KeyT:'swap',KeyB:'bubble',KeyG:'lens',KeyQ:'guard',KeyF:'music',KeyC:'call',KeyM:'map',KeyP:'pause',Escape:'esc',
  KeyV:'centre',KeyJ:'lookLeft',KeyL:'lookRight',KeyI:'tiltUp',KeyK:'tiltDown',
  AltLeft:'soft',AltRight:'soft'
}
export type Device='pad'|'touch'|'keys'
export class Controller {
   device:Device=holding()?'pad':matchMedia('(pointer: coarse)').matches?'touch':'keys'
   active=false
   jump=false
   action=false
   bonk=false
   shoot=false
   private keys=new Set<string>()
   readonly pad=new Pad()
   private readonly steps=new Steps()
   private thumbs=new Set<string>()
   // What kind of page is up while he does not run about.
   page:()=>'talk'|'music'|'page'=()=>'page'
   // Is there a page that listens to the thumbs itself? There only the D-pad
   // goes from button to button, since the sticks are being tried out.
   bench?:(dt:number)=>boolean
   // He took something else into his hands, or pressed a button of the pad.
   changed:()=>void=()=>{}
   pressed:()=>void=()=>{}
   private joystick={x:0,y:0,id:-1}
   private look={x:0,y:0,id:-1}
   // How far a mouse went, and since when. A click that stays put is a shot.
   private click={way:0,at:0}
   private pointer=new Map<number,string>()
   private stick:HTMLElement
   private ax=[0,0,0,0]
   private command:Orders=neutral()
   constructor(readonly chase:Boom,readonly send:(name:string)=>void,readonly raw:(event:KeyboardEvent)=>boolean,
      // Does Vooo carry something for the other hand yet?
      readonly tool:()=>boolean=()=>false,readonly goggles:()=>boolean=()=>false){
      this.stick=document.querySelector('#stick')!
      holdStill()
      addEventListener('keydown',e=>{
         if(e.ctrlKey||e.metaKey)return
         if(this.raw(e))return
         const key=bindings[e.code]
         if(!key)return
         if(!this.active&&document.activeElement?.matches('button:focus-visible')&&['next','jump'].includes(key))return
         e.preventDefault()
         if(e.repeat)return
         this.use('keys')
         this.keys.add(key)
         this.press(key)
      })
      addEventListener('keyup',e=>{
         this.raw(e)
         this.keys.delete(bindings[e.code])
      })
      const field=document.querySelector<HTMLCanvasElement>('#game')!
      field.addEventListener('pointerdown',e=>{
         if(!this.active)return
         field.setPointerCapture(e.pointerId)
         const touch=e.pointerType!=='mouse'
         this.use(touch?'touch':'keys')
         if(touch&&e.clientX<innerWidth*.425&&this.joystick.id<0){
            this.joystick={id:e.pointerId,x:e.clientX,y:e.clientY}
            this.stick.style.left=e.clientX+'px';this.stick.style.top=e.clientY+'px'
            this.stick.classList.add('on')
         }else if(this.look.id<0){
            this.look={id:e.pointerId,x:e.clientX,y:e.clientY}
            this.click={way:touch?99:0,at:e.timeStamp}
         }
      })
      field.addEventListener('contextmenu',e=>e.preventDefault())
      field.addEventListener('pointermove',e=>{
         if(!this.active)return
         const {look,joystick}=this
         if(e.pointerId===look.id){
            const speed=e.pointerType==='mouse'?.0052:3.54/Math.min(innerWidth,innerHeight)
            if(!this.chase.run.trail.prize)this.chase.rotate((e.clientX-look.x)*speed,(e.clientY-look.y)*speed)
            this.click.way+=Math.abs(e.clientX-look.x)+Math.abs(e.clientY-look.y)
            look.x=e.clientX;look.y=e.clientY
         }
         if(e.pointerId===joystick.id){
            const x=e.clientX-joystick.x,y=e.clientY-joystick.y
            const radius=Math.min(43,this.stick.offsetWidth*.46)
            const k=1/Math.max(radius,Math.hypot(x,y))
            this.ax[0]=x*k;this.ax[1]=y*k
            this.stick.style.setProperty('--dx',x*k*radius+'px')
            this.stick.style.setProperty('--dy',y*k*radius+'px')
         }
      })
      for(const el of document.querySelectorAll<HTMLElement>('[data-touch]')){
         el.onpointerdown=e=>{
            e.preventDefault()
            if(!this.active)return
            el.setPointerCapture(e.pointerId)
            const key=el.dataset.touch!
            this.use('touch')
            this.pointer.set(e.pointerId,key)
            this.press(key)
         }
      }
      const lift=(e:PointerEvent)=>{
         this.pointer.delete(e.pointerId)
         if(e.pointerId===this.look.id){
            this.look.id=-1
            if(this.active&&e.type==='pointerup'&&this.tool()&&this.click.way<7&&e.timeStamp-this.click.at<300)this.shoot=true
         }
         if(e.pointerId===this.joystick.id)this.centre()
      }
      addEventListener('pointerup',lift)
      addEventListener('pointercancel',lift)
      addEventListener('blur',()=>this.clear())
      field.addEventListener('wheel',e=>{
         if(!this.active)return
         e.preventDefault()
         if(!this.chase.run.trail.prize)this.chase.dolly(Math.sign(e.deltaY)*.3)
      },{passive:false})
   }
   private centre(){
      this.joystick.id=-1
      this.stick.classList.remove('on')
      this.stick.removeAttribute('style')
      this.ax[0]=this.ax[1]=0
   }
   use(device:Device){
      if(device===this.device)return
      this.device=device
      holding(device==='pad'?this.pad.make:'')
      this.changed()
   }
   clear(){
      this.keys.clear();this.thumbs.clear()
      this.pad.turn();this.steps.settle(this.pad)
      this.pointer.clear()
      this.look.id=-1;this.centre()
      this.jump=this.action=this.bonk=this.shoot=false
   }
   press(key:string){
      if(this.active&&key==='jump')this.jump=true
      else if(this.active&&key==='guard')this.bonk=true
      else if(this.active&&key==='act')this.action=true
      // Pushing the right stick in puts the goggles on, for whoever has them; the shoulder button still turns the lens round.
      else if(key==='lens?'){if(this.goggles())this.send('lens');else this.press('centre')}
      else if(key==='centre'){if(this.active&&!this.chase.run.trail.prize)this.chase.centre()}
      else if(key==='tool'){if(this.active&&this.tool())this.shoot=true}
      else this.send(key)
   }
   poll(dt=1/60){
      const {pad}=this,make=pad.make,name=pad.name
      this.thumbs.clear()
      if(!pad.read()){
         if(this.device==='pad')this.ax[0]=this.ax[1]=0
         this.ax[2]=this.ax[3]=0;return
      }
      if(pad.moving||pad.fresh.length)this.use('pad')
      if(this.device!=='pad'){this.ax[2]=this.ax[3]=0;return}
      if(pad.make!==make||pad.name!==name){holding(pad.make);this.changed()}
      this.ax[0]=pad.left[0];this.ax[1]=pad.left[1];this.ax[2]=pad.right[0];this.ax[3]=pad.right[1]
      if(pad.fresh.length)this.pressed()
      if(!this.active&&this.bench?.(dt))return
      const armed=this.tool()
      // A button may turn the page. What else is down then belongs to the last one.
      for(const spot of [...pad.fresh]){
         if(!pad.holds(spot))continue
         if(this.active)this.press(playing(pad.make,spot,armed))
         else{
            const op=paging(pad.make,spot,this.page())
            if(op&&op!==spot)this.send(op)
         }
      }
      if(this.active)for(const spot of pad.down)if(pad.holds(spot))this.thumbs.add(playing(pad.make,spot,armed))
      if(this.active)return
      const way=this.steps.next(pad,dt)
      if(way&&(!this.bench||pad.holds(way)))this.send(way)
   }
   read(dt:number){
      const held=(k:string)=>{
         if(this.keys.has(k)||this.thumbs.has(k))return true
         for(const v of this.pointer.values())if(v===k)return true
         return false
      }
      const dir=(p:string,m:string)=>Number(held(p))-Number(held(m))
      const side=clamp(this.ax[0]+dir('right','left'),-1,1)
      const forward=clamp(-this.ax[1]+dir('up','down'),-1,1)
      const lens=this.chase
      if(!lens.run.trail.prize){
         lens.rotate((dir('lookRight','lookLeft')+this.ax[2])*2.76*dt,(dir('tiltDown','tiltUp')+this.ax[3])*1.87*dt)
         lens.steer(dt,forward,side)
      }
      const frame=lens.frame??lens.angle,sin=Math.sin(frame),cos=Math.cos(frame)
      const o=this.command
      o.east=sin*forward+cos*side
      o.north=cos*forward-sin*side
      o.dash=held('dash')
      o.soft=held('soft')
      o.jump=this.jump;o.hold=held('jump')
      o.interact=this.action;o.guard=held('guard');o.bonk=this.bonk
      o.shoot=this.shoot;o.look=lens.angle
      return o
   }
   finish(o:Orders){
      this.action=o.interact;this.jump=o.jump;this.bonk=!!o.bonk;this.shoot=!!o.shoot
   }
}
