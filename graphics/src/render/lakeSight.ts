import * as T from 'three'
import {pass} from './film'

// Fine enough for a pond between two bushes: whoever misses it takes the reflection away, and the water turns pale.
const width=168,height=98
const across=12,up=7
const strips=across+up

// Read the extents of the lake as separate horizontal and vertical strips.
// Only ask the driver for a result once the query is ready. No pixel
// readback, fences or waits. Idle cameras can reuse a recent observation.
class Observation {
   ids:WebGLQuery[]=[]
   position=new T.Vector3()
   orientation=new T.Quaternion()
   projection=new T.Matrix4()
   rect=new T.Vector4()
   wet=false
   record(camera:T.PerspectiveCamera){
      this.position.copy(camera.position)
      this.orientation.copy(camera.quaternion)
      this.projection.copy(camera.projectionMatrix)
   }
   recent(camera:T.PerspectiveCamera){
      const a=camera.projectionMatrix.elements,b=this.projection.elements
      return Math.abs(a[0]-b[0])+Math.abs(a[5]-b[5])<.082&&
         Math.abs(a[8]-b[8])+Math.abs(a[9]-b[9])<.024&&
         this.position.distanceToSquared(camera.position)<.527&&
         Math.abs(this.orientation.dot(camera.quaternion))>.99944
   }
   ready(gl:WebGL2RenderingContext){
      return gl.getQueryParameter(this.ids[strips-1],gl.QUERY_RESULT_AVAILABLE)
   }
   read(gl:WebGL2RenderingContext){
      const seen=(i:number)=>gl.getQueryParameter(this.ids[i],gl.QUERY_RESULT)
      let left=across,right=0,bottom=up,top=0
      for(let i=0;i<across;i++)if(seen(i)){
         left=Math.min(left,i);right=i+1
      }
      if(right)for(let k=0;k<up;k++)if(seen(across+k)){
         bottom=Math.min(bottom,k);top=k+1
      }
      this.rect.set(left/across,bottom/up,right/across,top/up)
      this.wet=right>0&&top>0
   }
   crop(eye:T.PerspectiveCamera,dest:T.Vector4){
      const p=eye.projectionMatrix.elements
      if(eye.position.y<3.5||Math.abs(p[8])+Math.abs(p[9])>.001)return
      const r=this.rect
      // The reflected eye is flipped in Y and has a wider lens. Reserve
      // guard bands for the moving surface, reprojection and edge mips.
      const x=.075+.101*p[0],y=.075+.101*p[5]
      const left=Math.max(0,.5+.796*(r.x-.5)-x),right=Math.min(1,.5+.796*(r.z-.5)+x)
      const bottom=Math.max(0,.5-.737*(r.w-.5)-y),top=Math.min(1,.5-.737*(r.y-.5)+y)
      if((right-left)*(top-bottom)<.76)dest.set(left,bottom,right,top)
   }
}

export class LakeSight{
   private target=new T.WebGLRenderTarget(width,height,{depthBuffer:false})
   private probe=pass(`
      uniform mat4 eye,unproject;
      uniform sampler2D depth;
      uniform vec2 range;
      varying vec2 tex;
      bool wet(vec2 uv){
          vec3 view=(unproject*vec4(2.*uv-1.,1.,1.)).xyz;
          float slope=dot(vec3(eye[0].y,eye[1].y,eye[2].y),view);
          float z=texture(depth,uv).r;
          float distance=range.x*range.y/(range.y-z*(range.y-range.x));
          return slope<0. && eye[3].y+.001+slope*min(390.,distance)<.091;
      }
      void main(){
          vec2 px=vec2(.0039,.0068);
          if(!wet(tex)||!wet(tex-px)||!wet(tex+px))discard;
          gl_FragColor=vec4(1.);
      }
   `,{eye:{value:null},unproject:{value:null},depth:{value:null},range:{value:new T.Vector2()}})
   private stale:Observation[]=[]
   private available=[new Observation(),new Observation(),new Observation()]
   private last?:Observation
   private still=0
   private context:WebGL2RenderingContext
   readonly rect=new T.Vector4(0,0,1,1)
   constructor(private renderer:T.WebGLRenderer){
      this.context=this.renderer.getContext() as WebGL2RenderingContext
   }
   visible(camera:T.PerspectiveCamera){
      const gl=this.context
      while(this.stale.length){
         const p=this.stale[0]
         if(!p.ready(gl))break
         this.stale.shift()
         if(this.last)this.available.push(this.last)
         p.read(gl)
         this.last=p
      }
      this.rect.set(0,0,1,1)
      if(camera.position.y<=.514||!this.last?.recent(camera))return true
      if(!this.last.wet)return false
      this.last.crop(camera,this.rect)
      return true
   }
   sample(camera:T.PerspectiveCamera,depth:T.DepthTexture){
      if(!this.available.length||camera.position.y<=.514)return
      const {context:gl,renderer}=this
      const last=this.last
      if(last&&last.position.distanceToSquared(camera.position)<.00019&&
         Math.abs(last.orientation.dot(camera.quaternion))>.999997&&last.projection.equals(camera.projectionMatrix)&&++this.still<7)return
      this.still=0
      const p=this.available.pop()!
      while(p.ids.length<strips){
         const id=gl.createQuery()
         if(!id){this.available.push(p);return}
         p.ids.push(id)
      }
      p.record(camera)
      const f=this.probe.material.uniforms
      f.eye.value=camera.matrixWorld
      f.unproject.value=camera.projectionMatrixInverse
      f.depth.value=depth
      f.range.value.set(camera.near,camera.far)
      renderer.setRenderTarget(this.target)
      const clear=renderer.autoClear
      renderer.autoClear=false
      renderer.setScissorTest(true)
      for(let i=0;i<strips;i++){
         if(i<across)renderer.setScissor(i*width/across,0,width/across,height)
         else renderer.setScissor(0,(i-across)*height/up,width,height/up)
         gl.beginQuery(gl.ANY_SAMPLES_PASSED,p.ids[i])
         renderer.render(this.probe,camera)
         gl.endQuery(gl.ANY_SAMPLES_PASSED)
      }
      renderer.setScissorTest(false)
      renderer.autoClear=clear
      this.stale.push(p)
   }
}
