import * as T from 'three'

// What the finished picture shows of him, and how much of it is taken up by
// something right before the lens. It asks the depth of the picture, so it also
// knows of leaves, which nobody bumps into.
const heights=[1.2,.95,.7,.45,.2],wide=9,high=6,count=heights.length+wide*high
export class Sight{
   private readonly target=new T.WebGLRenderTarget(count,1,{type:T.FloatType,depthBuffer:false,minFilter:T.NearestFilter,magFilter:T.NearestFilter})
   private readonly at=Array.from({length:count},(_,i)=>{const k=i-heights.length;return new T.Vector2((k%wide+.5)/wide,(Math.floor(k/wide)+.5)/high)})
   private readonly plate=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({depthTest:false,depthWrite:false,toneMapped:false,
      uniforms:{zMap:{value:null},at:{value:this.at},clip:{value:new T.Vector2()}},
      vertexShader:'void main(){gl_Position=vec4(position.xy,0.,1.);}',
      fragmentShader:`uniform sampler2D zMap;uniform vec2 at[${count}],clip;
         void main(){vec2 p=at[int(gl_FragCoord.x)];float z=texture2D(zMap,p).r*2.-1.;
         gl_FragColor=vec4(any(lessThan(p,vec2(0.)))||any(greaterThan(p,vec2(1.)))?-1.:2.*clip.x*clip.y/(clip.x+clip.y-z*(clip.y-clip.x)),0.,0.,1.);}`}))
   private readonly pixels=new Float32Array(count*4)
   private readonly flat=new T.OrthographicCamera(-1,1,1,-1,0,1)
   look({renderer,camera,raw}:{renderer:T.WebGLRenderer;camera:T.PerspectiveCamera;raw:T.WebGLRenderTarget},hero:T.Vector3){
      const {uniforms}=this.plate.material as T.ShaderMaterial,p=new T.Vector3(),far=heights.map((h,i)=>{
         p.copy(hero).y+=h;const d=-p.clone().applyMatrix4(camera.matrixWorldInverse).z;p.project(camera);this.at[i].set(p.x*.5+.5,p.y*.5+.5);return d})
      uniforms.zMap.value=raw.depthTexture;(uniforms.clip.value as T.Vector2).set(camera.near,camera.far)
      renderer.setRenderTarget(this.target);renderer.render(this.plate,this.flat);renderer.readRenderTargetPixels(this.target,0,0,count,1,this.pixels);renderer.setRenderTarget(null)
      const z=(i:number)=>this.pixels[i*4];let hidden=0,near=0
      far.forEach((d,i)=>{if(z(i)>0&&z(i)<d-.5)hidden++})
      for(let i=heights.length;i<count;i++)if(z(i)<1.1)near++
      return {hidden:hidden/heights.length,near:near/(wide*high)}
   }
}
