import type {Meter} from './meter'

// One line of numbers for whoever opens the page with ?speed: how fast it
// runs on this very machine, and what the time goes into.
export class Readout{
   private readonly line=document.createElement('output')
   private frames:number[]=[]
   private script=0
   private since=0
   constructor(private readonly meter:Meter,private readonly size:()=>string){
      meter.enabled=true
      this.line.style.cssText='position:fixed;left:8px;bottom:8px;z-index:99;padding:5px 9px;border-radius:6px;background:#1b1430c8;color:#fff3e4;font:12px/1.45 ui-monospace,monospace;white-space:pre;pointer-events:none;user-select:text'
      document.body.append(this.line)
   }
   // Seconds since the last picture, and the milliseconds the script took.
   sample(dt:number,script:number){
      this.frames.push(dt*1000);this.script+=script;this.since+=dt
      if(this.since<1)return
      const s=this.frames.sort((a,b)=>a-b),n=s.length,{passes,renderer}=this.meter,{calls,triangles}=renderer.info.render
      const card=Object.entries(passes).filter(([,p])=>p.gpu!==undefined).map(([name,p])=>`${name} ${p.gpu!.toFixed(1)}`)
      this.line.textContent=[
         `${(n/this.since).toFixed(0)} fps   slowest ${s[n-1].toFixed(0)} ms   script ${(this.script/n).toFixed(1)} ms`,
         `card ${card.length?card.join('   ')+' ms':'gives no times'}`,
         `${this.size()}   ${calls} draws   ${(triangles/1e6).toFixed(2)} M triangles`
      ].join('\n')
      this.frames=[];this.script=this.since=0
   }
}
