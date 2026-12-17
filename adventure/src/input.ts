import type {Interface} from './interface';
import type {Game} from './game';
import {type Follow,type Axes} from './travel';
import {clamp,sites} from './land';

export class Controls{
  keys=new Set<string>();pressed=new Set<string>();previous:boolean[]=[];
  drag=false;pauseOnBlur=true;pad:Gamepad|null=null;
  constructor(readonly game:Game,readonly view:Interface,readonly cam:Follow,readonly action:(id:string)=>void){
    const canvas=cam.camera.userData.canvas as HTMLCanvasElement;
    canvas.addEventListener('pointerdown',e=>{
      if(game.mode==='dialog'){game.next();return}
      if(game.mode!=='play')return;
      this.drag=true;canvas.setPointerCapture(e.pointerId)
    });
    canvas.addEventListener('pointermove',e=>{
      if(this.drag&&game.mode==='play')cam.orbit(e.movementX*.004,e.movementY*.004)
    });
    canvas.addEventListener('lostpointercapture',()=>{this.drag=false});
    canvas.addEventListener('wheel',e=>cam.zoom=clamp(cam.zoom+e.deltaY*.005,2.4,9.2));
    canvas.oncontextmenu=e=>e.preventDefault();
    window.addEventListener('blur',()=>{
      this.reset();if(this.pauseOnBlur&&game.mode==='play')game.page('pause')
    });
    window.addEventListener('keydown',e=>{
      if(e.ctrlKey||e.metaKey||e.key==='Tab')return;
      if(e.code==='Enter'&&document.activeElement instanceof HTMLButtonElement)return;
      if(['Space','Enter','AltLeft','ArrowDown','ArrowUp','ArrowRight','ArrowLeft'].includes(e.code))e.preventDefault();
      if(e.repeat)return;
      view.inputPad=false;view.engine.unlock();this.key(e.code)
    });
    window.addEventListener('keyup',e=>this.keys.delete(e.code));
    view.ui.addEventListener('click',e=>{
      const b=(e.target as HTMLElement).closest('button');
      if(!b)return;
      view.engine.unlock();b.blur();
      const d=b.dataset;
      if(d.act)action(d.act);
      if(d.note)view.instrument.press(Number(d.note));
      if(d.lesson)view.instrument.reset(d.lesson as 'guided'|'solo'|'follow');
      if(d.song)game.playSong(Number(d.song),'practice');
      if(d.trip)game.travel(sites[Number(d.trip)])
    })
  }
  reset(){this.keys.clear();this.pressed.clear();this.drag=false}
  key(code:string){
    const {game:g,view:v,action}=this;
    const enter=['Enter','Space','KeyE'].includes(code);
    if(code==='Escape'){action('back');return}
    if(g.mode==='music'){v.instrument.key(code);return}
    if(g.mode==='dialog'){if(enter)g.next();return}
    if(g.mode==='concert'){if(enter)action('skip');return}
    if(g.mode==='ending'){if(enter)action('back');return}
    if(g.mode!=='play'){
      if(code==='ArrowDown'||code==='ArrowRight')v.select(v.focus+1);
      else if(code==='ArrowUp'||code==='ArrowLeft')v.select(v.focus-1);
      else if(enter)v.buttons[v.focus]?.click();
      else if(code==='KeyM'||code==='KeyJ'||code==='KeyP')action('back');
      return
    }
    const commands:Record<string,string>={KeyM:'map',KeyJ:'journal',KeyR:'play',KeyG:'orient',KeyE:'use',Enter:'use',KeyP:'back',KeyV:'sound'};
    if(commands[code])action(commands[code]);
    else{this.keys.add(code);this.pressed.add(code)}
  }
  poll(dt:number){
    const pad=this.pad=navigator.getGamepads?.().find(Boolean)??null;
    const {game:g,view:v}=this;
    if(pad){
      const buttons=pad.buttons.map(b=>b.pressed);
      buttons.forEach((down,i)=>{
        if(!down||this.previous[i])return;
        v.inputPad=true;v.engine.unlock();
        if(g.mode==='music'&&i!==1&&i!==9){v.instrument.padAction(i);return}
        if(g.mode==='play'){
          const map:Record<number,string>={3:'play',5:'use',8:'map',9:'back',11:'orient',12:'journal'};
          if(map[i])this.action(map[i]);
          if(i===0)this.pressed.add('Space')
        }else if(i===1||i===9)this.action('back');
        else if(i===0||i===5)this.key('Enter');
        else if(i>=12&&i<=15)v.select(v.focus+(i===12||i===14?-1:1))
      });this.previous=buttons
    }
    const axis=(i:number)=>{
      const a=pad?.axes[i]??0;return Math.sign(a)*clamp((Math.abs(a)-.17)/.83)
    };
    const k=(s:string)=>Number(this.keys.has(s));
    const b=(i:number)=>!!pad?.buttons[i]?.pressed;
    const rx=k('ArrowRight')-k('ArrowLeft')+axis(2),ry=k('ArrowDown')-k('ArrowUp')+axis(3);
    if(g.mode==='play'&&(rx||ry))this.cam.orbit(rx*dt*2.21,ry*dt*1.64);
    const axes:Axes={
      right:k('KeyD')-k('KeyA')+axis(0),forward:k('KeyW')-k('KeyS')-axis(1),
      walk:!!k('AltLeft'),sprint:!!(k('ShiftLeft')||k('ShiftRight')||b(6)||b(10)),
      held:!!k('Space')||b(0),jump:this.pressed.has('Space'),dive:!!k('KeyC')||b(1),
      guard:!!k('KeyQ')||b(4),hit:!!(k('KeyX')||this.pressed.has('KeyX')||b(2)),fire:!!(k('KeyF')||this.pressed.has('KeyF')||b(7))
    };
    return axes
  }
}
