import * as T from 'three'
import {pass} from './film'

// Use the same viewing ray and depth convention as the water shader.
// Where only a few pixels of lake peek through a tree or a crack, the
// analytic sky probe is enough. The lake surface, refraction, light shafts,
// foam and wave motion still render at full resolution. WebGL can take
// several frames to return the answer, so a cut, a zoom, or a change of
// direction always opts into drawing the mirror. No readPixels or waiting.
class Observation {
   id:WebGLQuery|null=null
   position=new T.Vector3()
   orientation=new T.Quaternion()
   projection=new T.Matrix4()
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
}

export class LakeSight{
   private target=new T.WebGLRenderTarget(72,42,{depthBuffer:false})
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
   private hidden?:Observation
   private context:WebGL2RenderingContext
   constructor(private renderer:T.WebGLRenderer){
      this.context=this.renderer.getContext() as WebGL2RenderingContext
   }
   visible(camera:T.PerspectiveCamera){
      const gl=this.context
      while(this.stale.length){
         const p=this.stale[0]
         if(!gl.getQueryParameter(p.id!,gl.QUERY_RESULT_AVAILABLE))break
         const seen=gl.getQueryParameter(p.id!,gl.QUERY_RESULT)
         this.stale.shift()
         if(this.hidden)this.available.push(this.hidden)
         this.hidden=undefined
         if(seen)this.available.push(p)
         else this.hidden=p
      }
      return camera.position.y<=.514||!this.hidden?.recent(camera)
   }
   sample(camera:T.PerspectiveCamera,depth:T.DepthTexture){
      if(!this.available.length||camera.position.y<=.514)return
      const {context:gl,renderer}=this
      const p=this.available.pop()!
      p.id??=gl.createQuery()
      if(!p.id){this.available.push(p);return}
      p.record(camera)
      const f=this.probe.material.uniforms
      f.eye.value=camera.matrixWorld
      f.unproject.value=camera.projectionMatrixInverse
      f.depth.value=depth
      f.range.value.set(camera.near,camera.far)
      this.stale.push(p)
      renderer.setRenderTarget(this.target)
      gl.beginQuery(gl.ANY_SAMPLES_PASSED,p.id)
      renderer.render(this.probe,camera)
      gl.endQuery(gl.ANY_SAMPLES_PASSED)
   }
}
