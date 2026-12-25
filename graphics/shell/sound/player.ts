// Berry's transport for the original composer's stereo blocks. Keep a
// reserve on the audio clock, independent of rAF, shader compilation and
// the speed of keyboard / controller polling. No changes to the 2D page.
import type {ScoreRef} from '../../../src/audio/compose/scores'

let worker:Worker|undefined
let failed=false
let serial=0
let current:OrchestraTrack|undefined
const ahead=12
// `origin` is when the first sample of the piece that plays now was heard,
// or would have been, had there been no gap. Whoever dances counts from it.
export const musicMeter={blocks:0,gaps:0,seconds:0,shortest:Infinity,tune:'',origin:Infinity}
type Answer={id:number;type:'chunk'|'end'|'error';l:Float32Array;r:Float32Array}

export function orchestraAvailable(){
   if(failed||typeof Worker==='undefined')return false
   if(!worker)try{
      worker=new Worker(new URL('../../../src/audio/orchestra/render-worker.ts',import.meta.url),{type:'module'})
      worker.onmessage=({data}:MessageEvent<Answer>)=>{
          if(current?.id===data.id)current.receive(data)
      }
      worker.onerror=()=>{failed=true;worker?.terminate();worker=undefined}
   }catch{failed=true}
   return !!worker
}

export class OrchestraTrack{
   readonly id=++serial
   private out:GainNode
   private sources=new Set<AudioBufferSourceNode>()
   private until=0
   private fade=.06
   private first=0
   private pending=0
   private ended=false
   private played=0
   disposeAt=Infinity
   constructor(private ctx:BaseAudioContext,dest:AudioNode,ref:ScoreRef){
      this.out=ctx.createGain()
      this.out.gain.value=0
      this.out.connect(dest)
      current=this
      musicMeter.tune=ref.kind+(ref.kind==='boss'&&ref.pinch?'Pinch':'');musicMeter.origin=Infinity
      worker!.postMessage({type:'start',id:this.id,ref,sr:ctx.sampleRate})
   }
   start(t:number,seconds:number){
      this.first=t
      this.fade=Math.max(.02,seconds)
      this.request(.47)
      this.request(1)
   }
   private request(duration:number){
      if(!worker||this.ended||this!==current)return
      this.pending++
      worker.postMessage({type:'more',id:this.id,frames:Math.round(this.ctx.sampleRate*duration)})
   }
   schedule(until:number){
      if(this.ended||this!==current)return
      musicMeter.seconds=Math.max(0,this.until-this.ctx.currentTime)
      if(this.pending<2&&this.until-until<ahead)this.request(1)
   }
   receive({type,l,r}:Answer){
      this.pending--
      if(type!=='chunk'){
         this.ended=true
         if(type==='error')failed=true
         return
      }
      const ctx=this.ctx,src=ctx.createBufferSource()
      const buf=ctx.createBuffer(2,l.length,ctx.sampleRate)
      buf.getChannelData(0).set(l)
      buf.getChannelData(1).set(r)
      src.buffer=buf
      src.connect(this.out)
      const now=ctx.currentTime
      if(!this.until||this.until<now){
         if(this.until)musicMeter.gaps++
         const gain=this.out.gain
         this.until=Math.max(this.first,now+.096)
         gain.cancelScheduledValues(now)
         gain.setValueAtTime(0,this.until)
         gain.linearRampToValueAtTime(.9,this.until+this.fade)
         if(this===current)musicMeter.origin=this.until-this.played
      }else musicMeter.shortest=Math.min(musicMeter.shortest,this.until-now)
      // A lead-in belongs to the first block only. Every subsequent
      // sample starts at the precise end of the preceding buffer.
      src.start(this.until)
      this.until+=buf.duration;this.played+=buf.duration
      this.sources.add(src)
      src.onended=()=>{src.disconnect();this.sources.delete(src)}
      musicMeter.blocks++
      this.schedule(now)
   }
   fadeOut(t:number,seconds:number){
      this.ended=true
      if(current===this)current=undefined
      const gain=this.out.gain
      gain.cancelScheduledValues(t)
      gain.setValueAtTime(gain.value,t)
      gain.linearRampToValueAtTime(0,t+Math.max(.02,seconds))
      this.disposeAt=t+seconds+.12
      worker?.postMessage({type:'stop',id:this.id})
   }
   dispose(){
      this.ended=true
      if(current===this)current=undefined
      for(const src of this.sources)src.stop()
      this.sources.clear()
      this.out.disconnect()
   }
}
