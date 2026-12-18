import type {WebGLRenderer} from 'three'

interface TimerHandle{
 TIME_ELAPSED_EXT:number
 GPU_DISJOINT_EXT:number
}
interface Pending{label:string;id:WebGLQuery}
export interface Cost {cpu:number;gpu?:number;draws:number;triangles:number}

export class Meter{
 private timer:TimerHandle|null
 private queue:Pending[]=[]
 private pending:Pending|null=null
 private gl:WebGL2RenderingContext
 private mark=0
 private tris=0
 private draws=0
 private gpu:Record<string,number>={}
 private label=''
 passes:Record<string,Cost>={}
 enabled=false
 constructor(readonly renderer:WebGLRenderer){
   this.gl=renderer.getContext() as WebGL2RenderingContext
   this.timer=this.gl.getExtension('EXT_disjoint_timer_query_webgl2')
 }
 start(){
   if(!this.enabled)return
   const {gl,timer}=this
   this.passes={}
   if(!timer)return
   const invalid=gl.getParameter(timer.GPU_DISJOINT_EXT)
   while(this.queue.length){
      const q=this.queue[0]
      if(!invalid&&!gl.getQueryParameter(q.id,gl.QUERY_RESULT_AVAILABLE))break
      if(!invalid)this.gpu[q.label]=gl.getQueryParameter(q.id,gl.QUERY_RESULT)*.000001
      gl.deleteQuery(q.id);this.queue.shift()
   }
   if(invalid)this.gpu={}
 }
 begin(label:string){
    if(!this.enabled)return
    const info=this.renderer.info.render
    this.mark=performance.now()
    this.tris=info.triangles
    this.draws=info.calls
    this.label=label
    if(!this.timer||this.queue.length>40)return
    const id=this.gl.createQuery()
    if(!id)return
    this.pending={label,id}
    this.gl.beginQuery(this.timer.TIME_ELAPSED_EXT,id)
 }
 end(){
   if(!this.enabled)return
   const info=this.renderer.info.render
   if(this.timer&&this.pending){
     this.gl.endQuery(this.timer.TIME_ELAPSED_EXT)
     this.queue.push(this.pending)
     this.pending=null
   }
   this.passes[this.label]={cpu:performance.now()-this.mark,gpu:this.gpu[this.label],draws:info.calls-this.draws,triangles:info.triangles-this.tris}
 }
 report(){
   const info=this.renderer.info
   return {calls:info.render.calls,triangles:info.render.triangles,...info.memory,programs:info.programs?.length,gpuTimer:Boolean(this.timer),passes:this.passes}
 }
}
