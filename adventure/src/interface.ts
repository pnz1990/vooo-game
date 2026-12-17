import {NAMES,CLOSING} from '../../src/game/story';
import {SONGS,noteName} from '../../src/audio/compose/songs';
import type {AudioEngine} from '../../src/audio/audio';
import type {Game,Save} from './game';
import {strategies} from './battle';
import {angle,atan2,clamp,cos,dist,ground,sin,gearNames,sites,tau,nearest} from './land';
import {places} from './places';
import {Instrument} from './music';

const emblem=`<svg viewBox="0 0 330 72" class="emblem" fill="none" stroke="currentColor" stroke-width="1.6">
 <path d="M13 49Q80 63 141 37M317 49Q250 63 189 37M29 44Q81 55 121 44M301 44Q249 55 209 44"/>
 <path fill="currentColor" d="M164 0Q158 22 147 35L164 67 182 35Q171 22 164 0M135 37Q111 33 102 17Q127 18 135 37M193 37Q217 33 226 17Q201 18 193 37M83 49Q61 48 57 35Q78 37 83 49M245 49Q267 48 271 35Q250 37 245 49"/>
 <path fill="#214434" d="M163 21l5 14-5 18-6-18z"/>
 <circle cx="164" cy="35" r="25"/><circle cx="8" cy="48" r="3"/><circle cx="322" cy="48" r="3"/>
 </svg>`;
const heart=`<svg viewBox="0 0 32 30" class="hp"><path fill="currentColor" stroke="#5d2432" stroke-width="2" d="M16 28Q-6 13 4 4Q10 -1 16 6Q22 -1 28 4Q38 13 16 28Z"/><path d="M6 11Q6 6 11 6" fill="none" stroke="#ffe7ae" stroke-width="2.8" stroke-linecap="round"/></svg>`;
const diamond='<svg viewBox="0 0 24 28" class="icon"><path fill="#4ff7d7" stroke="#f7f9b0" stroke-width="1.6" d="M12 1 22 10 12 27 2 10Z"/><path fill="#e7fff6" d="M12 4 9 10 4 10Z"/><path fill="#207695" d="M19 11 12 24 14 11Z"/></svg>';
const seed='<svg viewBox="0 0 30 30" class="icon"><path fill="#ffce45" stroke="#fffac6" stroke-width="1.4" d="M15 2 19 10 29 12 21 19 23 28 15 23 6 28 9 19 1 12 11 10Z"/></svg>';
export const button=(id:string,label:string,extra='')=>'<button data-act="'+id+'" class="'+extra+'">'+label+'</button>';
const back=button('back','Back');
const tips=`<div class="tips"><p><kbd>WASD</kbd> Move &nbsp; <kbd>Shift</kbd> Sprint &nbsp; <kbd>Alt</kbd> Walk</p>
<p>Drag to look or use arrow keys. Scroll to zoom. <kbd>G</kbd> Face goal</p>
<p><kbd>Space</kbd> Jump again in air · Hold to glide, climb or surface</p>
<p><kbd>C</kbd> Dive &nbsp; <kbd>E</kbd> Interact &nbsp; <kbd>Q</kbd> Shield &nbsp; <kbd>X</kbd> Bop &nbsp; <kbd>F</kbd> Shoot</p>
<p><kbd>M</kbd> Map &nbsp; <kbd>J</kbd> Journal &nbsp; <kbd>R</kbd> Melodica &nbsp; <kbd>Esc</kbd> Pause</p>
<p>Gamepad · Sticks move and look. A jumps, B dives, X attacks, Y plays. LB guards, RB interacts, triggers sprint and shoot.</p></div>`;
function clock(h:number){return String(Math.floor(h)).padStart(2,'0')+':'+String(Math.floor(h*60)%60).padStart(2,'0')}

const left=-425,top=-306,w=710,h=602;
let paper:HTMLCanvasElement;
function chart(){
  if(paper)return paper;
  paper=document.createElement('canvas');paper.width=w;paper.height=h;
  const c=paper.getContext('2d')!;
  c.fillStyle='#214f5b';c.fillRect(0,0,w,h);
  for(let j=0;j<h;j+=2)for(let i=0;i<w;i+=2){
    const x=left+i,z=top+j,s=nearest(x,z),e=ground(x,z);
    if(e< -19)continue;
    const shade=clamp(.46+(e-ground(x-2,z-2))*.104+e*.005);
    c.fillStyle=e<0?'#387883':'#'+s.grass.toString(16).padStart(6,'0');
    c.fillRect(i,j,2,2);
    c.fillStyle=shade>.5?'#fff1bf':'#184954';c.globalAlpha=Math.abs(shade-.5)*1.41;
    c.fillRect(i,j,2,2);c.globalAlpha=1;
    if(Math.floor(e/6)!==Math.floor(ground(x+2,z+2)/6)){
      c.fillStyle=e<2?'#f7ebbd':'#14334138';c.fillRect(i,j,2,2)
    }
  }
  c.lineWidth=.85;c.strokeStyle='#fffbd722';
  for(let i=0;i<16;i++)c.strokeRect(i*48,0,48,h);
  for(let i=0;i<15;i++)c.strokeRect(0,i*48,w,48);
  return paper
}
export class Interface{
  instrument:Instrument;titleSave:Save|null=null;quality=1;muted=false;last='';lastMap=-100;
  focus=0;inputPad=false;
  constructor(readonly game:Game,readonly engine:AudioEngine,readonly ui:HTMLElement){
    this.instrument=new Instrument(game,engine,ui)
  }
  get buttons(){return [...this.ui.querySelectorAll<HTMLButtonElement>('button:not([disabled])')]}
  select(n:number){
    const buttons=this.buttons;
    if(!buttons.length)return;
    this.focus=(n+buttons.length)%buttons.length;
    buttons.forEach((el,i)=>el.classList.toggle('focused',this.focus===i));
    buttons[this.focus]?.scrollIntoView({block:'nearest'})
  }
  draw(){
    const g=this.game,d=g.save,mode=g.mode;
    this.focus=0;this.instrument.close();this.last='';this.lastMap=-100;
    let content='';
    if(mode==='title'){
      content=`<section class="title"><div class="brand">${emblem}
        <h1>VOOO<span>’S</span></h1><h2>ADVENTURE</h2>
        <div class="flourish">✦</div><p>The World That Forgot Its Song</p>
        <div class="start">${button('begin',this.titleSave?'Continue':'Begin adventure','primary')}
        ${this.titleSave?button('new','New journey','link'):''}</div></div>
        <div class="bottom"><span>✧ &nbsp; THE FIRST SONG</span>${button('sound',this.muted?'Sound off':'Sound on','link')}</div></section>`
    }
    if(mode==='play'){
      content=`<section id="hud"><div id="status"></div><div id="objective"></div>
        <div id="pointer"></div><div id="toast"></div><button id="prompt" data-act="use"></button>
        <div id="boss"></div><button class="minimap" data-act="map"><canvas id="mini" width="260" height="260"></canvas><b>N</b></button>
        <div class="keys">${this.inputPad?'A Jump · X Bop · RB Use · Y Play':'<kbd>WASD</kbd> Move &nbsp; <kbd>Space</kbd> Jump &nbsp; <kbd>X</kbd> Bop &nbsp; <kbd>G</kbd> Face goal &nbsp; <kbd>Esc</kbd> Help'}</div></section>`
    }
    if(mode==='dialog'){
      const l=g.lines[0];
      content='<div class="letterbox"></div><section class="speech panel"><strong>'+(l.name??NAMES[l.who])+'</strong><p>'+l.text+'</p><div>'+
        button('skip','Skip','link')+button('next','Next &nbsp; ▸','link')+'</div></section>';
      if(l.who==='pip')this.engine.pip(l.mood==='sad'?69:80);
      if(l.cue)this.engine.melodicaOn(l.cue==='together'?72:64,.8,undefined,1.21)
    }
    if(mode==='music'){this.ui.className=mode;this.instrument.open();return}
    if(mode==='concert'){this.ui.className=mode;this.instrument.concert();return}
    if(mode==='pause'){
      content='<section class="panel window"><div class="eyebrow">'+g.current.name+' · '+clock(d.hour)+'</div><h2>Take a breath</h2>'+
        '<div class="actions">'+button('back','Resume','primary')+button('map','Map')+button('journal','Journal')+button('play','Melodica')+'</div>'+tips+
        '<div class="actions">'+button('quality',['Performance','Balanced','High'][this.quality])+button('sound',this.muted?'Sound off':'Sound on')+
        button('return','Last lantern')+button('title','Save & title')+'</div></section>'
    }
    if(mode==='map'){
      content='<section class="panel window chart"><div><div class="eyebrow">THE ARCHIPELAGO</div><h2>Songwind routes</h2><canvas id="chart" width="'+w+'" height="'+h+'"></canvas></div><div><p>Travel to a visited island. A restored song opens the next route.</p>'+
        sites.map((s,i)=>'<button data-trip="'+i+'" '+(d.visited.includes(i)||d.complete.includes(i-1)?'':'disabled')+'>'+(d.complete.includes(i)?'♫':'◇')+' '+(i+1)+'. '+s.name+'</button>').join('')+
        back+'</div></section>'
    }
    if(mode==='journal'){
      content='<section class="panel window"><div class="eyebrow">MUSICAL JOURNAL &nbsp; / &nbsp; '+d.complete.length+' OF 10 RESTORED</div><h2>The First Song</h2><p>'+
        (d.items.map(i=>gearNames[i]).join(' · ')||'Your adventure begins on Berry Island.')+'</p><div class="songs">'+
        SONGS.map((s,i)=>'<button data-song="'+i+'" '+(d.songs.includes(i)?'':'disabled')+'><b>'+(d.songs.includes(i)?s.name:sites[i].name)+'</b><span>'+
          (d.songs.includes(i)?'★'.repeat(d.stars[i])+' · '+s.notes.map(n=>noteName(n.m)).join(' '):'Listen at the Echo Tablet')+'</span></button>').join('')+
        '</div><div class="actions">'+button('play','Free play')+back+'</div></section>'
    }
    if(mode==='ending')content='<section class="panel window ending">'+emblem+'<h2>Homecoming</h2><p>'+CLOSING.join('<br>')+'</p>'+button('back','Keep exploring','primary')+'</section>';
    this.ui.className=mode;this.ui.innerHTML=content;
    if(mode==='map'){
      const ctx=this.ui.querySelector<HTMLCanvasElement>('#chart')!.getContext('2d')!;
      ctx.drawImage(chart(),0,0);ctx.font='bold 19px system-ui';ctx.textAlign='center';
      sites.forEach((s,i)=>{
        ctx.fillStyle='#172e40';ctx.beginPath();ctx.arc(s.x-left,s.z-top,16,0,tau);ctx.fill();
        ctx.fillStyle='#ffe4a2';ctx.fillText(String(i+1),s.x-left,s.z-top+7)
      });
      const p=g.player.pos;ctx.fillStyle='#ff705c';ctx.beginPath();ctx.arc(p.x-left,p.z-top,8,0,tau);ctx.fill()
    }
  }
  hud(yaw:number){
    const g=this.game;if(g.mode!=='play')return;
    const $=(id:string)=>document.getElementById(id)!;
    const d=g.save,q=g.goal(),p=g.player.pos;
    const prompt=g.prompt?.kind==='bell'?g.trials.caption(g.prompt):g.prompt?.name??g.secret?.info.name;
    const signature=[prompt,g.health,g.maxHP,g.bubble,d.gems,d.seeds,g.current.id,g.objective,g.prompt?.key,g.fight.active?.id,g.toastTime>0?g.toast:'',Math.floor(d.hour*60)].join('/');
    if(signature!==this.last){
      this.last=signature;
      $('status').innerHTML='<div>'+Array.from({length:g.maxHP},(_,i)=>'<span style="color:'+(i<g.health?'#fb4c55':'#59494d')+'">'+heart+'</span>').join('')+(g.bubble?' ◯':'')+'</div><div>'+diamond+d.gems+seed+d.seeds+'</div>';
      $('objective').innerHTML='<b>'+g.current.name+'</b><small>'+g.objective+'</small>';
      $('toast').textContent=g.toastTime>0?g.toast:'';
      $('prompt').innerHTML=prompt?'<kbd>'+(this.inputPad?'RB':'E')+'</kbd> '+prompt:'';
    }
    const pointer=$('pointer');
    pointer.style.display=q?'':'none';
    if(q){
      const a=angle(yaw,atan2(p.x-q.x,p.z-q.z));
      pointer.style.left=clamp(.5-a*.56,.28,.72)*100+'%';
      pointer.textContent=(a>.41?'‹ ':a<-.41?'› ':'◇ ')+Math.round(dist(p,q))+' m'
    }
    const battle=g.fight.active;
    if(battle){
      const all=g.fight.keepers(battle),hp=all.reduce((sum,e)=>sum+e.hp,0);
      const hint=all.some(e=>e.exposed>0)?'Now! Get close and press X.':strategies[battle.id];
      $('boss').innerHTML='<b>'+battle.keeper+' &nbsp; '+'◆'.repeat(hp)+'</b><small>'+hint+'</small>'
    }else $('boss').textContent='';
    if(g.time-this.lastMap<.08)return;
    this.lastMap=g.time;
    const ctx=($('mini') as HTMLCanvasElement).getContext('2d')!;
    ctx.fillStyle='#153942';ctx.fillRect(0,0,260,260);
    ctx.save();ctx.translate(130,130);ctx.scale(2.46,2.46);
    ctx.drawImage(chart(),left-p.x,top-p.z);
    for(const a of places){
      if(!g.enabled(a)||dist(a,p)>51||a.kind==='gem')continue;
      ctx.fillStyle=a===q?'#fff07c':a.kind==='seed'?'#ffdd64':a.kind==='chest'?'#f69958':'#fff4df';
      ctx.beginPath();ctx.arc(a.x-p.x,a.z-p.z,a===q?3:1.84,0,tau);ctx.fill();ctx.strokeStyle='#24383c';ctx.lineWidth=.71;ctx.stroke()
    }
    if(q&&dist(q,p)>48){
      const a=atan2(q.x-p.x,q.z-p.z);ctx.beginPath();ctx.arc(48*sin(a),48*cos(a),3.2,0,tau);ctx.fillStyle='#ffdd41';ctx.fill()
    }
    ctx.rotate(-yaw);ctx.beginPath();ctx.moveTo(0,-7);ctx.lineTo(-4,4);ctx.lineTo(0,2);ctx.lineTo(4,4);ctx.closePath();
    ctx.fillStyle='white';ctx.fill();ctx.strokeStyle='#17374a';ctx.lineWidth=1;ctx.stroke();ctx.restore()
  }
}
