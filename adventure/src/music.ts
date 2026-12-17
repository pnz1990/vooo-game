import {AudioEngine,type MusicId} from '../../src/audio/audio';
import {SONGS,HUSH,noteName,type SongNote,type MelodicaSong} from '../../src/audio/compose/songs';
import {Lesson,type LessonMode} from '../../src/music/melodica/lesson';
import {MelodicaMic} from '../../src/music/melodica/mic';
import type {Game} from './game';

import {echoPhrase} from './trials';

export const keyMap=['KeyA','KeyS','KeyD','KeyF','KeyG','KeyH','KeyJ','KeyK','KeyL','Semicolon'];
export const noteMap=[60,62,64,65,67,69,71,72,74,76];
const labels=['A','S','D','F','G','H','J','K','L',';'];
export function keyboard(){
  let keys='',n=0;
  for(let i=53;i<=84;i++){
    const name=noteName(i),black=name.includes('♯');
    const pos=black?n-.315:n++;const key=labels[noteMap.indexOf(i)]??'';
    keys+='<button aria-label="'+name+'" class="key '+(black?'black':'white')+'" data-note="'+i+
      '" style="left:'+pos*100/19+'%">'+(black?'':'<b>'+name+'</b><small>'+key+'</small>')+'</button>'
  }
  return '<div class="instrument"><div class="reed"><span>♫</span> BRAMBLE &nbsp; • &nbsp; 32</div><div class="keyboard">'+keys+'</div></div>'
}
export function score(game:Game,engine:AudioEngine){
  const s=game.current,mode=game.mode;
  const restored=game.save.recovered.includes(s.id);
  let track:MusicId|null=restored?'restored':s.music;
  if(mode==='title')track='title';
  if(game.fight.active)track='boss';
  if(mode==='music'||mode==='concert')track=null;
  if(mode==='ending'||(mode==='dialog'&&game.save.finished&&s.id===0))track='finale';
  engine.setMusicLevel(s.id+1);engine.music(track,.62);
  engine.setMusicLevel(s.id+1)
}
export class Instrument{
  mic=new MelodicaMic();lesson!:Lesson;song!:MelodicaSong;
  timers:number[]=[];pad=60;free=false;listening=false;trackStart=0;
  active=false;sequence=0;
  constructor(readonly game:Game,readonly engine:AudioEngine,readonly ui:HTMLElement){
    this.mic.onNote=e=>{if(e.t==='on'&&this.active)this.press(e.midi,true)};
    this.mic.onState=state=>{
      const b=ui.querySelector('#mic');
      if(!b)return;
      b.textContent=state==='off'?'Use microphone':state==='listening'?'Mic on · Stop':state==='asking'?'Allow microphone…':
        state==='calibrating-quiet'?'Listen to the room…':state==='calibrating-note'?'Hold one note · Skip':state==='denied'?'Mic denied · Retry':'Mic unavailable'
    }
  }
  later(fn:()=>void,ms:number){this.timers.push(window.setTimeout(fn,ms))}
  cancel(){this.timers.forEach(id=>clearTimeout(id));this.timers=[];this.listening=false}
  close(){this.sequence++;this.active=false;this.cancel();this.mic.stop()}
  async toggleMic(){
    this.engine.unlock();
    if(this.mic.state==='calibrating-note'){this.mic.finishCalibration();return}
    if(this.mic.state==='listening'||this.mic.state==='calibrating-quiet'){this.mic.stop();return}
    if(!this.engine.context||this.mic.state==='asking')return;
    const version=this.sequence;
    await this.mic.start(this.engine.context,true);
    if(!this.active||this.sequence!==version)this.mic.stop()
  }
  flash(m:number,ms=281){
    const btn=this.ui.querySelector('[data-note="'+m+'"]');
    btn?.classList.add('pressed');this.later(()=>btn?.classList.remove('pressed'),ms)
  }
  press(m:number,mic=false){
    if(!this.active||this.listening||this.lesson.done)return;
    this.pad=m;
    if(!mic)this.engine.melodicaOn(m,.79,undefined,.36);
    this.flash(m);
    if(this.free)return;
    const l=this.lesson;
    const verdict=l.mode==='follow'?l.playAt(m,(performance.now()-this.trackStart)/1000):l.play(m);
    if(verdict==='right'||verdict==='done'||verdict==='good'||verdict==='perfect'){
      if(!mic&&this.game.save.songs.length>1)this.engine.pip(m+(this.game.save.songs.length>=5?7:12),.26,undefined,.26)
    }
    this.refresh(verdict==='restart'?'Try from the first note.':verdict==='wrong'?'Almost. Try again.':verdict==='perfect'?'Beautiful timing!':'');
    if(l.done)this.finish()
  }
  finish(){
    const stars=this.lesson.mode==='solo'?3:this.lesson.mode==='follow'?2:1;
    this.hint('You found it!');
    this.later(()=>{this.close();this.game.songPlayed(stars)},614)
  }
  hint(text:string){const el=this.ui.querySelector('#hint');if(el)el.textContent=text}
  refresh(hint=''){
    const l=this.lesson,next=l.mode==='guided'?l.next:null;
    this.ui.querySelectorAll<HTMLElement>('[data-note]').forEach(btn=>{
      btn.classList.toggle('want',Number(btn.dataset.note)===next);
      btn.classList.toggle('selected',Number(btn.dataset.note)===this.pad)
    });
    const row=this.ui.querySelector('#phrase')!;
    row.innerHTML=this.free?'Play any key. The song is yours.':l.song.notes.map((n,i)=>{
      const done=l.timeline[i]?.result||(i<l.pos?'right':'');
      const cls=done||((i===l.pos&&l.mode!=='solo')?'now':'');
      return '<span class="'+cls+'">'+(l.mode==='solo'&&!done?'·':noteName(n.m))+'</span>'
    }).join('');
    this.hint(hint||(this.free?'Click the keys or play A through ;':l.mode==='solo'?'Play from memory.':l.mode==='follow'?'Play with Pip’s pulses.':next?'Find '+noteName(next)+' or tap Space to follow Pip.':''))
  }
  demo(){
    this.reset('guided');this.listening=true;this.hint('Listen for the shape of the song…');
    this.sequenceNotes(this.song.notes,60/this.song.bpm,()=>{
      this.listening=false;this.refresh()
    },true)
  }
  sequenceNotes(notes:SongNote[],beat:number,end:()=>void,preview=false){
    let ms=150;
    for(let i=0;i<notes.length;i++){
      const n=notes[i],dur=n.b*beat;
      this.later(()=>{
        this.engine.melodicaOn(n.m,.77,undefined,dur*.91);
        if(this.game.save.songs.length>=2)this.engine.pip(n.m+7,dur*.81,undefined,.26);
        if(preview){
          this.flash(n.m,dur*860);
          const spans=this.ui.querySelectorAll('#phrase span');
          spans.forEach((el,j)=>el.classList.toggle('now',i===j))
        }
      },ms);ms+=1000*dur
    }
    this.later(end,ms+200)
  }
  concert(){
    this.cancel();
    let i=0;
    const next=()=>{
      if(i>=SONGS.length){this.game.homecoming();return}
      const song=SONGS[i++];
      this.ui.innerHTML='<div class="concert"><div class="eyebrow">THE FIRST SONG &nbsp; / &nbsp; '+i+' of 10</div><h2>'+song.name+'</h2><p>'+song.verse+'</p><button data-act="skip">Skip</button></div>';
      this.sequenceNotes(i<10?song.notes.slice(0,3):song.notes,60/song.bpm,next)
    };
    next()
  }
  reset(mode:LessonMode){
    this.cancel();this.lesson=new Lesson(this.song,mode);
    this.ui.querySelectorAll('.pressed').forEach(el=>el.classList.remove('pressed'));
    this.ui.querySelectorAll<HTMLElement>('[data-lesson]').forEach(el=>el.classList.toggle('active',el.dataset.lesson===mode));
    this.refresh();
    if(mode==='follow'){
      this.trackStart=performance.now();
      const l=this.lesson;
      for(const [i,n] of l.timeline.entries()){
        this.later(()=>{l.pos=i;this.engine.pip(n.m,.15);this.refresh();this.flash(n.m)},n.at*1000)
      }
      this.later(()=>{
        l.tick(l.followLength);
        if(l.passed)this.finish();
        else{this.reset('guided');this.hint('Try at your own pace.')}
      },l.followLength*1000)
    }
  }
  open(){
    const {purpose,song}=this.game;
    this.close();this.active=true;
    this.free=purpose==='free';
    this.song=purpose==='echo'&&this.game.trials.waiting?echoPhrase(song,this.game.trials.waiting.n):purpose==='hush'?{...SONGS[9],name:'The missing note',verse:'A G F E D … and one more step home.',notes:[...HUSH,{m:60,b:4}]}:SONGS[song];
    this.ui.innerHTML='<section class="lesson panel"><div class="eyebrow">'+(this.free?'FREE PLAY':purpose==='seal'?'MEMORY SEAL':purpose==='hush'?'THE HUSH':'ECHO TABLET')+
      '</div><h2>'+(this.free?'Bramble’s melodica':this.song.name)+'</h2><p>'+(this.free?'F3 – C6 · 32 keys':this.song.verse)+'</p>'+
      '<div id="phrase"></div><div id="hint"></div>'+keyboard()+
      '<div class="actions">'+(this.free?'':'<button data-act="demo">Listen</button><button data-lesson="guided">Guided</button><button data-lesson="follow">Play along</button><button data-lesson="solo">Solo</button>')+
      '<button id="mic" data-act="mic">Use microphone</button><button data-act="back">Close</button></div></section>';
    this.reset('guided');
    if(purpose==='hush')this.demo()
  }
  padAction(i:number){
    if(i===0)this.press(this.lesson.mode==='guided'&&!this.free?this.lesson.next??60:this.pad);
    if(i===2&&!this.free)this.demo();
    if(i===14||i===15){this.pad=clampKey(this.pad+(i===14?-1:1));this.refresh()}
  }
  key(code:string){
    if(code==='Space'||code==='Enter')this.padAction(0);
    else if(code==='ArrowLeft')this.padAction(14);
    else if(code==='ArrowRight')this.padAction(15);
    else if(code==='KeyP'&&!this.free)this.demo();
    else if(keyMap.includes(code))this.press(noteMap[keyMap.indexOf(code)])
  }
}
function clampKey(m:number){return Math.max(53,Math.min(84,m))}
