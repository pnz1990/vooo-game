import type {AudioEngine} from '../../../src/audio/audio'
import {letter,noteName,songFor,songOf,type MelodicaSong} from '../../../src/audio/compose/songs'
import {Lesson,praise} from '../../../src/music/melodica/lesson'
import {button,el,put} from './screen'

export interface Lore {level:number;island:string;gate:string;opened:string;first:string;second:string;third?:string;last?:string}
const count=['no','one','two','three','four','five','six','seven','eight','nine','ten','eleven','twelve']
type Mode='guided'|'listen'|'solo'
const labels:Record<Mode,string>={listen:'Listen',guided:'Show me',solo:'By heart'}
export const tabs=()=>`<div id="modes">
  ${button('listen',labels.listen)}${button('guided',labels.guided)}${button('solo',labels.solo)}${button('free','Free play')}
</div>`

/** The song of the island, or any other by its name (songs.ts). */
export type Tune='own'|(string&{})
/** Those that do something wherever they are played, in the order in which he learns them. */
export const anywhere=['rain','summit','echo','tide','deep'] as const
export const tuneTabs=(own:string,knows:readonly Tune[])=>`<div id="tunes">${knows.map(t=>button('tune:'+t,t==='own'?own:songOf(t)!.name)).join('')}</div>`
type Words=Pick<Lore,'gate'|'opened'|'first'|'second'|'third'>
const heardOf:Record<string,Words>={
   rain:{gate:'Rain Song',opened:'',first:'Drip, drop! Put the melodica away and look up.',second:'Pit, pat …',third:'And now the two low ones …'},
   summit:{gate:'Summit Song',opened:'',first:'Hush. The wind is listening.',second:'Higher …',third:'And from up there one sees everything …'},
   echo:{gate:'Echo Song',opened:'',first:'Put the melodica away, and look who answers.',second:'Up it goes …',third:'And once more, higher …'},
   tide:{gate:'Tide Song',opened:'',first:'Did you hear that? The water is moving.',second:'In it comes …',third:'And out it goes …'},
   deep:{gate:'Hymn of the Deep',opened:'',first:'Something very old has heard us.',second:'Very slowly …',third:'And deeper …'}
}
const others:Words={gate:'A song we know',opened:'',first:'That is how it goes!',second:'I remember …',third:'Nearly …'}
const wordsOf=(t:Tune)=>heardOf[t]??others

// The notes, metre, octave tolerance and restart rules all come from the
// original lesson. The island only supplies the presentation and controls.
export class SongSheet{
   mode?:Mode
   private task?:Lesson
   private voice=-1
   private elapsed=0
   private index=-1
   private quiet=0
   private buds:HTMLElement[]=[]
   constructor(private audio:AudioEngine,private keys:Map<number,HTMLElement>,private finish:(solo:boolean,tune:Tune)=>void,private gate=false,private lore:Lore,private sings:Tune='own',private readonly knows:readonly Tune[]=['own']){}
   private get tune():MelodicaSong{return this.sings==='own'?songFor(this.lore.level)!:songOf(this.sings)!}
   private get words(){return this.sings==='own'?this.lore:{...this.lore,...wordsOf(this.sings),last:undefined}}
   private heard:number[]=[]
   /** Another song. How it is practised stays as it was. */
   sing(tune:Tune){this.sings=tune;this.select(this.mode??'guided')}
   private stopTone(){
      if(this.voice>=0)this.audio.melodicaOff(this.voice)
      this.voice=-1
   }
   dispose(){
      this.stopTone()
      this.task=undefined
      this.mode=undefined
      this.index=-1
      this.quiet=this.elapsed=0
      this.buds.length=0
   }
   select(mode:Mode|'free'){
      const defer=this.mode==='listen'
      this.dispose()
      if(defer)this.quiet=.36
      const free=mode==='free'
      el('notation').classList.remove('bloom')
      put('musicLabel',free?this.lore.island+' · Free play':this.sings!=='own'?(this.sings in heardOf?'It can be played anywhere':'From another island'):this.gate?this.lore.gate:'Echo Tablet  ·  '+this.lore.island)
      put('songName',free?'Bramble’s melodica':this.tune.name)
      for(const button of el('modes').querySelectorAll<HTMLButtonElement>('button')){
          button.setAttribute('aria-pressed',String(button.dataset.op===mode))
      }
      for(const button of document.querySelectorAll<HTMLButtonElement>('#tunes button'))button.setAttribute('aria-pressed',String(!free&&button.dataset.op==='tune:'+this.sings))
      for(const key of this.keys.values())key.classList.remove('glow')
      if(free){
         el('notation').innerHTML='<span id="played" aria-live="polite">♪</span>'
         put('tutor','Play the keys or use your own melodica.')
         return
      }
      this.mode=mode
      this.task=new Lesson(this.tune,mode,.88)
      const strip=el('notation')
      strip.innerHTML=this.tune.notes.map((note,i)=>`<span class="bud" aria-label="${mode==='solo'?'Note '+(i+1):noteName(note.m)}">${mode==='solo'?'·':letter(note.m)}</span>`).join('')
      this.buds=Array.from(strip.querySelectorAll('.bud'))
      put('tutor',mode==='listen'?this.tune.verse:mode==='solo'?'Play the '+(count[this.tune.notes.length]??'')+' notes from memory. Take your time.':'Play the golden keys, one at a time.')
      this.paint()
   }
   private paint(){
      const task=this.task!
      const listen=this.mode==='listen',hidden=this.mode==='solo'
      const pos=listen?this.index:task.pos
      const note=hidden||task.done||pos<0?null:this.tune.notes[pos]?.m
      for(const [m,key] of this.keys)key.classList.toggle('glow',m===note)
      this.buds.forEach((b,i)=>{
         b.classList.toggle('sung',i<pos)
         b.classList.toggle('next',!hidden&&i===pos)
         if(hidden)b.textContent=i<pos?letter(this.tune.notes[i].m):'·'
      })
   }
   play(m:number,mic:boolean){
      if(mic&&this.quiet>0)return
      if(!this.task){
         put('played',noteName(m))
         // Whoever knows the Rain Song need not say so first.
         this.heard.push(m%12);if(this.heard.length>16)this.heard.shift()
         for(const t of this.knows){
            if(t==='own')continue
            const want=songOf(t)!.notes.map(n=>n.m%12),from=this.heard.length-want.length
            if(from>=0&&want.every((n,i)=>n===this.heard[from+i])){this.heard=[];this.finish(true,t);put('tutor',wordsOf(t).first);break}
         }
         return
      }
      if(this.mode==='listen')return
      const task=this.task
      const answer=task.play(m)
      if(answer==='ignored')return
      if(answer==='done'){
         this.finish(this.mode==='solo',this.sings)
         put('tutor',this.sings!=='own'?this.words.first:this.gate?this.lore.opened:
            this.mode==='solo'?'You remembered every note!':this.lore.first)
         el('notation').classList.add('bloom')
      }else if(answer==='wrong'||answer==='restart')put('tutor',praise(answer,task.slips+1))
      else put('tutor',this.mode==='solo'?'Keep going…':task.pos===3?this.words.second:
         task.pos===6?this.words.third??'One last phrase…':task.pos===9?this.words.last??'One more…':praise('right',task.pos))
      this.paint()
   }
   update(dt:number){
      this.quiet=Math.max(0,this.quiet-dt)
      const task=this.task
      if(!task||this.mode!=='listen')return
      this.elapsed+=dt
      // Use the audio clock for the actual onset. Simulation time supplies
      // the same cue when muted or in a browser with audio suspended.
      const t=this.elapsed+task.countIn-.18
      const line=task.timeline
      if(this.index>=0){
         const end=line[this.index].at+this.tune.notes[this.index].b*task.spb
         if(t>end-.083)this.stopTone()
         if(this.index===line.length-1&&t>=end){
            this.select('guided')
            put('tutor','Your turn. Follow the golden keys.')
            return
         }
      }
      if(this.index+1<line.length&&t>=line[this.index+1].at){
         this.stopTone()
         const m=line[++this.index].m
         this.voice=this.audio.melodicaOn(m,.81,this.audio.now)
         this.paint()
      }
   }
}
